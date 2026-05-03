import { Router } from "express";
import { db } from "@workspace/db";
import { candidatesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/candidates", async (req, res) => {
  try {
    const { state } = req.query;
    let rows;
    if (state) {
      rows = await db.select().from(candidatesTable).where(eq(candidatesTable.state, String(state)));
    } else {
      rows = await db.select().from(candidatesTable);
    }
    return res.json(rows);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/candidates/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, id)).limit(1);
    if (!candidate) return res.status(404).json({ error: "Candidate not found" });
    return res.json(candidate);
  } catch (err) {
    req.log.error(err);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
