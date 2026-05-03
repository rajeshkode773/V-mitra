import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db";
import { eq, or, isNull } from "drizzle-orm";
import { ai } from "@workspace/integrations-gemini-ai";

const router = Router();

const languageMap: Record<string, string> = {
  en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil",
  kn: "Kannada", ml: "Malayalam", bn: "Bengali", mr: "Marathi",
  gu: "Gujarati", pa: "Punjabi",
};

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

router.get("/notifications", async (req, res) => {
  try {
    const userId = getUserFromAuth(req);
    const rows = await db.select().from(notificationsTable)
      .where(userId ? or(eq(notificationsTable.userId, userId), isNull(notificationsTable.userId)) : isNull(notificationsTable.userId))
      .orderBy(notificationsTable.createdAt);
    return res.json(rows);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notifications", async (req, res) => {
  try {
    const userId = getUserFromAuth(req);
    const { message, type = "info" } = req.body;
    if (!message) return res.status(400).json({ error: "Message required" });
    const [notif] = await db.insert(notificationsTable).values({
      userId: userId ?? undefined,
      message,
      type,
    }).returning();
    return res.status(201).json(notif);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/notifications/:id/read", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [notif] = await db.update(notificationsTable)
      .set({ isRead: true })
      .where(eq(notificationsTable.id, id))
      .returning();
    if (!notif) return res.status(404).json({ error: "Notification not found" });
    return res.json(notif);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/notifications/generate", async (req, res) => {
  try {
    const userId = getUserFromAuth(req);
    const { language = "en" } = req.body;
    const langName = languageMap[language] || "English";

    const now = new Date();
    const hour = now.getHours();
    const timeContext = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";

    const prompt = `Generate 3 realistic, helpful election-related notifications for Indian voters in ${langName} language.
Context: It is ${timeContext} time.
Each notification should be relevant, urgent, and actionable.
Examples: registration deadlines, polling day reminders, voter ID issues, campaign rules, booth locations.
Return ONLY a JSON array with 3 objects, each having "message" (string) and "type" ("info"|"alert"|"success").
No extra text, only valid JSON.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 1024 },
    });

    const text = response.text || "";
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      return res.status(500).json({ error: "Failed to parse AI response" });
    }

    const notifications: { message: string; type: string }[] = JSON.parse(jsonMatch[0]);

    const inserted = await Promise.all(
      notifications.map(n =>
        db.insert(notificationsTable).values({
          userId: userId ?? undefined,
          message: n.message,
          type: (n.type === "alert" || n.type === "success") ? n.type : "info",
        }).returning()
      )
    );

    return res.json(inserted.map(r => r[0]));
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
