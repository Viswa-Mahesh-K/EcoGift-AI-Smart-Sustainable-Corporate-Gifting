import { WebSocketServer } from "ws";
import { isOriginAllowed } from "../config/cors.js";

const roomClients = new Map(); // roomCode -> Set<WebSocket>

let wss = null;

export const attachRoomWebSocketServer = (httpServer) => {
  if (wss) return wss;

  wss = new WebSocketServer({
    server: httpServer,
    path: "/ws/rooms",
    verifyClient: (info, done) => {
      done(isOriginAllowed(info?.origin));
    }
  });

  wss.on("connection", (ws, req) => {
    const reqUrl = new URL(req.url || "/ws/rooms", "http://localhost");
    const roomCode = String(reqUrl.searchParams.get("roomCode") || "")
      .trim()
      .toUpperCase();

    if (roomCode) {
      if (!roomClients.has(roomCode)) roomClients.set(roomCode, new Set());
      roomClients.get(roomCode).add(ws);
    }

    ws.on("message", (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg.type === "JOIN" && msg.roomCode) {
          const code = String(msg.roomCode).trim().toUpperCase();
          if (!roomClients.has(code)) roomClients.set(code, new Set());
          roomClients.get(code).add(ws);
          ws.send(JSON.stringify({ type: "JOINED", roomCode: code }));
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    ws.on("close", () => {
      for (const clients of roomClients.values()) {
        clients.delete(ws);
      }
    });

    ws.send(JSON.stringify({ type: "CONNECTED", roomCode: roomCode || null }));
  });

  return wss;
};

export const broadcastRoomUpdate = (roomJson) => {
  if (!roomJson?.roomCode) return;
  const code = String(roomJson.roomCode).toUpperCase();
  const clients = roomClients.get(code);
  if (!clients || clients.size === 0) return;

  const payload = JSON.stringify({
    type: "ROOM_UPDATED",
    room: roomJson
  });

  for (const client of clients) {
    if (client.readyState === 1) {
      client.send(payload);
    }
  }
};
