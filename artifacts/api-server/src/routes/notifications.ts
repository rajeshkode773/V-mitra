import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db";
import { eq, or, isNull } from "drizzle-orm";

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

export default router;
