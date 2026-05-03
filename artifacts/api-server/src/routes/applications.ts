import { Router } from "express";
import { db } from "@workspace/db";
import { applicationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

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

router.get("/applications", async (req, res) => {
  try {
    const userId = getUserFromAuth(req);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });
    const rows = await db.select().from(applicationsTable)
      .where(eq(applicationsTable.userId, userId))
      .orderBy(applicationsTable.createdAt);
    return res.json(rows);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/applications", async (req, res) => {
  try {
    const userId = getUserFromAuth(req);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });
    const { type, data } = req.body;
    if (!type || !data) return res.status(400).json({ error: "Type and data required" });
    const [app] = await db.insert(applicationsTable).values({
      userId,
      type,
      data,
      status: "draft",
    }).returning();
    return res.status(201).json(app);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/applications/:id/submit", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const userId = getUserFromAuth(req);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });
    const [app] = await db.update(applicationsTable)
      .set({ status: "submitted" })
      .where(eq(applicationsTable.id, id))
      .returning();
    if (!app) return res.status(404).json({ error: "Application not found" });
    return res.json(app);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
