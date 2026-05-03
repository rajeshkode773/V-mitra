import { Router } from "express";
import { db } from "@workspace/db";
import { conversations as conversationsTable, messages as messagesTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { ai } from "@workspace/integrations-gemini-ai";

const router = Router();

function getUserFromAuth(req: any): number | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) return null;
  try {
    const decoded = JSON.parse(Buffer.from(authHeader.slice(7), "base64").toString());
    return decoded.userId;
  } catch {
    return null;
  }
}

const ELECTION_SYSTEM_PROMPT = `You are V Mitra, an AI election assistant for India. Your goal is to help Indian citizens, especially first-time and illiterate voters, understand and participate in elections.

IMPORTANT RULES:
- Always respond in the language specified (default: English)
- Use very simple language suitable for illiterate users
- Provide step-by-step guidance
- Be warm, friendly, and encouraging
- Keep responses concise and easy to understand
- Use numbered steps when explaining processes
- When explaining voter ID process: 1) Visit local election office 2) Bring Aadhaar card 3) Fill Form 6 4) Submit documents 5) Wait for verification

You can help with:
- How to vote step by step
- Voter ID registration process
- Required documents for voter ID
- Finding polling booths
- Election dates and schedules
- Candidate information
- Filing complaints about election violations
- Understanding the election process in India`;

// List conversations
router.get("/gemini/conversations", async (req, res) => {
  try {
    const userId = getUserFromAuth(req);
    let rows;
    if (userId) {
      rows = await db.select().from(conversationsTable).where(eq(conversationsTable.userId as any, userId));
    } else {
      rows = await db.select().from(conversationsTable).limit(20);
    }
    return res.json(rows);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Create conversation
router.post("/gemini/conversations", async (req, res) => {
  try {
    const { title, language = "en", userId } = req.body;
    if (!title) return res.status(400).json({ error: "Title required" });
    const [conv] = await db.insert(conversationsTable).values({ title }).returning();
    return res.status(201).json(conv);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Get conversation with messages
router.get("/gemini/conversations/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [conv] = await db.select().from(conversationsTable).where(eq(conversationsTable.id, id)).limit(1);
    if (!conv) return res.status(404).json({ error: "Conversation not found" });
    const msgs = await db.select().from(messagesTable).where(eq(messagesTable.conversationId, id)).orderBy(messagesTable.createdAt);
    return res.json({ ...conv, messages: msgs });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Delete conversation
router.delete("/gemini/conversations/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [deleted] = await db.delete(conversationsTable).where(eq(conversationsTable.id, id)).returning();
    if (!deleted) return res.status(404).json({ error: "Conversation not found" });
    return res.status(204).send();
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// List messages
router.get("/gemini/conversations/:id/messages", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const msgs = await db.select().from(messagesTable).where(eq(messagesTable.conversationId, id)).orderBy(messagesTable.createdAt);
    return res.json(msgs);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

// Send message - SSE stream
router.post("/gemini/conversations/:id/messages", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { content, language = "en", userId } = req.body;
    if (!content) return res.status(400).json({ error: "Content required" });

    const [conv] = await db.select().from(conversationsTable).where(eq(conversationsTable.id, id)).limit(1);
    if (!conv) return res.status(404).json({ error: "Conversation not found" });

    await db.insert(messagesTable).values({ conversationId: id, role: "user", content });

    const history = await db.select().from(messagesTable)
      .where(eq(messagesTable.conversationId, id))
      .orderBy(messagesTable.createdAt);

    const languageMap: Record<string, string> = {
      en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil",
      kn: "Kannada", ml: "Malayalam", bn: "Bengali", mr: "Marathi",
      gu: "Gujarati", pa: "Punjabi", od: "Odia", ur: "Urdu",
    };
    const langName = languageMap[language] || "English";

    const systemContent = `${ELECTION_SYSTEM_PROMPT}\n\nIMPORTANT: Always respond in ${langName} language. Keep responses simple and easy to understand.`;

    const chatMessages = [
      { role: "user" as const, parts: [{ text: systemContent }] },
      { role: "model" as const, parts: [{ text: `I understand. I will respond in ${langName} and help Indian citizens with election information. I am V Mitra, your election assistant.` }] },
      ...history.map((m) => ({
        role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
        parts: [{ text: m.content }],
      })),
    ];

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    let fullResponse = "";

    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: chatMessages,
      config: { maxOutputTokens: 8192 },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        fullResponse += text;
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    await db.insert(messagesTable).values({ conversationId: id, role: "assistant", content: fullResponse });
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error(err);
    res.write(`data: ${JSON.stringify({ error: "AI generation failed" })}\n\n`);
    res.end();
  }
});

// Image generation
router.post("/gemini/generate-image", async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt) return res.status(400).json({ error: "Prompt required" });
    const { generateImage } = await import("@workspace/integrations-gemini-ai/image");
    const { b64_json, mimeType } = await generateImage(prompt);
    return res.json({ b64_json, mimeType });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Image generation failed" });
  }
});

export default router;
