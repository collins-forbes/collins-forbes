import { io } from "socket.io-client";

export const socket = io(process.env.NEXT_PUBLIC_BACKEND_WS || "http://localhost:8080", {
  transports: ["websocket"],
});
