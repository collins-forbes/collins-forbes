import { Router } from "express";
import { z } from "zod";
import { pgPool } from "../db/clients.js";
import { authMiddleware, AuthenticatedRequest } from "../middleware/auth.js";

const router = Router();
router.use(authMiddleware);

router.get("/", async (req: AuthenticatedRequest, res) => {
  if (!pgPool) return res.status(500).json({ error: "POSTGRES_URL required" });
  const { rows } = await pgPool.query("select pair from favorites where user_id=$1 order by created_at desc", [req.user?.id]);
  res.json(rows.map((r) => r.pair));
});

router.post("/", async (req: AuthenticatedRequest, res) => {
  if (!pgPool) return res.status(500).json({ error: "POSTGRES_URL required" });
  const pair = z.string().regex(/^[A-Z]{3}\/[A-Z]{3}$/).parse(req.body.pair);
  await pgPool.query("insert into favorites(user_id,pair) values($1,$2) on conflict do nothing", [req.user?.id, pair]);
  res.json({ ok: true });
});

router.delete("/:pair", async (req: AuthenticatedRequest, res) => {
  if (!pgPool) return res.status(500).json({ error: "POSTGRES_URL required" });
  const pair = z.string().parse(req.params.pair).toUpperCase();
  await pgPool.query("delete from favorites where user_id=$1 and pair=$2", [req.user?.id, pair]);
  res.json({ ok: true });
});

export default router;
