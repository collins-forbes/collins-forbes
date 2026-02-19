import express from "express";
import cors from "cors";
import helmet from "helmet";
import { createServer } from "http";
import { env } from "./config/env.js";
import authRoutes from "./routes/auth.js";
import favoriteRoutes from "./routes/favorites.js";
import terminalRoutes from "./routes/terminal.js";
import { createSocketServer } from "./ws/socket.js";
import { startSchedulers } from "./services/state.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: env.frontendOrigin, credentials: true }));
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true, at: new Date().toISOString() }));
app.use("/auth", authRoutes);
app.use("/favorites", favoriteRoutes);
app.use("/terminal", terminalRoutes);

const server = createServer(app);
const ws = createSocketServer(server);
startSchedulers((channel, payload) => ws.broadcast(channel, payload));

server.listen(env.port, () => {
  console.log(`FOREX FUNDAMENTALS backend listening on :${env.port}`);
});
