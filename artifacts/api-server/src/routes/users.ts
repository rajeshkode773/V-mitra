import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

function getUserFromAuth(req: any): number | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) return null;
  try {
    const token = authHeader.slice(7);
    const decoded = JSON.parse(Buffer.from(token, "base64").toString());
    return decoded.userId;
  } catch {
    return null;
  }
}

router.get("/users/profile", async (req, res) => {
  try {
    const userId = getUserFromAuth(req);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
    if (!user) return res.status(404).json({ error: "User not found" });
    const { passwordHash: _, ...safeUser } = user;
    return res.json(safeUser);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/users/profile", async (req, res) => {
  try {
    const userId = getUserFromAuth(req);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });
    const { fullName, age, phone, address, state, language, voterIdNumber, profileImageUrl } = req.body;
    const [user] = await db.update(usersTable)
      .set({ fullName, age, phone, address, state, language, voterIdNumber, profileImageUrl })
      .where(eq(usersTable.id, userId))
      .returning();
    if (!user) return res.status(404).json({ error: "User not found" });
    const { passwordHash: _, ...safeUser } = user;
    return res.json(safeUser);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
