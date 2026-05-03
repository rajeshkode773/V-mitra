import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";

const router = Router();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "vmitra_salt").digest("hex");
}

function generateAppUserId(): string {
  return "VM" + Date.now().toString(36).toUpperCase() + crypto.randomBytes(3).toString("hex").toUpperCase();
}

router.post("/auth/signup", async (req, res) => {
  try {
    const { fullName, email, phone, password, language = "en" } = req.body;
    if (!fullName || !email || !phone || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (existing.length > 0) {
      return res.status(409).json({ error: "User already exists" });
    }
    const [user] = await db.insert(usersTable).values({
      appUserId: generateAppUserId(),
      fullName,
      email,
      phone,
      passwordHash: hashPassword(password),
      language,
    }).returning();
    const { passwordHash: _, ...safeUser } = user;
    const token = Buffer.from(JSON.stringify({ userId: user.id, email: user.email })).toString("base64");
    req.session = req.session || {};
    (req as any).session.userId = user.id;
    return res.status(201).json({ user: safeUser, token });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user || user.passwordHash !== hashPassword(password)) {
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const { passwordHash: _, ...safeUser } = user;
    const token = Buffer.from(JSON.stringify({ userId: user.id, email: user.email })).toString("base64");
    (req as any).session = { userId: user.id };
    return res.json({ user: safeUser, token });
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/auth/logout", (req, res) => {
  (req as any).session = null;
  return res.json({ message: "Logged out successfully" });
});

router.get("/auth/me", async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Not authenticated" });
    }
    const token = authHeader.slice(7);
    const decoded = JSON.parse(Buffer.from(token, "base64").toString());
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, decoded.userId)).limit(1);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    const { passwordHash: _, ...safeUser } = user;
    return res.json(safeUser);
  } catch (err) {
    return res.status(401).json({ error: "Invalid token" });
  }
});

export default router;
