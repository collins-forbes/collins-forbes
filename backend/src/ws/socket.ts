import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import { env } from "../config/env.js";
import { state } from "../services/state.js";

export function createSocketServer(server: HttpServer) {
  const io = new Server(server, {
    cors: { origin: env.frontendOrigin, credentials: true },
  });

  io.on("connection", (socket) => {
    socket.emit("terminal:update", state);
  });

  return {
    broadcast(channel: string, payload: unknown) {
      io.emit("terminal:update", { channel, payload, emittedAt: new Date().toISOString() });
    },
  };
}
