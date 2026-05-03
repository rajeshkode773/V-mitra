import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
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

const languageMap: Record<string, string> = {
  en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil",
  kn: "Kannada", ml: "Malayalam", bn: "Bengali", mr: "Marathi",
  gu: "Gujarati", pa: "Punjabi", od: "Odia", ur: "Urdu",
};

router.post("/chat/agent", async (req, res) => {
  try {
    const { message, language = "en", userId } = req.body;
    if (!message) return res.status(400).json({ error: "Message required" });

    const langName = languageMap[language] || "English";

    let userProfile = "";
    const authUserId = getUserFromAuth(req) || userId;
    if (authUserId) {
      const [user] = await db.select().from(usersTable).where(eq(usersTable.id, authUserId)).limit(1);
      if (user) {
        userProfile = `\nSaved user profile: Name=${user.fullName}, Age=${user.age || "unknown"}, Phone=${user.phone}, Address=${user.address || "unknown"}, State=${user.state || "unknown"}`;
      }
    }

    const agentPrompt = `You are V Mitra, an AI election agent for India. You help citizens with election-related tasks.

DETECT USER INTENT:
1. "apply for voter ID" or voter registration → Guide through voter ID application
2. "send complaint" or "report issue" → Help file election complaint
3. "find booth" or "where to vote" → Help find polling booth
4. General questions → Answer simply and clearly

RESPONSE RULES:
- ALWAYS respond in ${langName} language
- Use very simple language for illiterate users
- Ask for missing details ONE BY ONE, not all at once
- Use saved profile data if available to auto-fill
- Be encouraging and patient
- For applications: collect details step by step, then confirm before submitting

${userProfile}

When collecting information for voter ID application, ask for: full name, age, address, mobile number (one at a time, use saved data when available).
When collecting complaint details, ask for: type of violation, location, date, description.

Always structure your response in ${langName} language.

User message: ${message}`;

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");

    const stream = await ai.models.generateContentStream({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: agentPrompt }] }],
      config: { maxOutputTokens: 8192 },
    });

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ content: text })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (err) {
    req.log.error(err);
    res.write(`data: ${JSON.stringify({ error: "Agent failed" })}\n\n`);
    res.end();
  }
});

export default router;
