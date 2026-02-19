import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import { pgPool } from "../db/clients.js";

const router = Router();
const schema = z.object({ email: z.string().email(), password: z.string().min(10) });

router.post("/signup", async (req, res) => {
  if (!pgPool) return res.status(500).json({ error: "POSTGRES_URL required" });
  const input = schema.parse(req.body);
  const hash = await bcrypt.hash(input.password, 10);
  const verificationToken = crypto.randomUUID();
  await pgPool.query(
    "insert into users(email,password_hash,verification_token,verified) values($1,$2,$3,false) on conflict (email) do nothing",
    [input.email, hash, verificationToken],
  );
  res.json({ message: "User created. Verify email before login.", verificationToken });
});

router.post("/verify-email", async (req, res) => {
  if (!pgPool) return res.status(500).json({ error: "POSTGRES_URL required" });
  const token = z.string().parse(req.body.token);
  await pgPool.query("update users set verified=true where verification_token=$1", [token]);
  res.json({ message: "Email verified" });
});

router.post("/login", async (req, res) => {
  if (!pgPool) return res.status(500).json({ error: "POSTGRES_URL required" });
  const input = schema.parse(req.body);
  const result = await pgPool.query("select id,email,password_hash,verified from users where email=$1", [input.email]);
  const user = result.rows[0];
  if (!user || !user.verified || !(await bcrypt.compare(input.password, user.password_hash))) {
    return res.status(401).json({ error: "Invalid credentials or unverified email" });
  }
  const token = jwt.sign({ id: user.id, email: user.email }, env.jwtSecret, { expiresIn: "1d" });
  res.json({ token });
});

router.post("/password-reset", async (req, res) => {
  if (!pgPool) return res.status(500).json({ error: "POSTGRES_URL required" });
  const email = z.string().email().parse(req.body.email);
  const resetToken = crypto.randomUUID();
  await pgPool.query("update users set reset_token=$1 where email=$2", [resetToken, email]);
  res.json({ message: "Reset token issued", resetToken });
});

router.post("/password-reset/confirm", async (req, res) => {
  if (!pgPool) return res.status(500).json({ error: "POSTGRES_URL required" });
  const body = z.object({ token: z.string(), password: z.string().min(10) }).parse(req.body);
  const hash = await bcrypt.hash(body.password, 10);
  await pgPool.query("update users set password_hash=$1, reset_token=null where reset_token=$2", [hash, body.token]);
  res.json({ message: "Password reset" });
});

export default router;
