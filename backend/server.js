import "dotenv/config";
import app from "./src/app.js";
import { closeDB, connectDB, formatDbError } from "./src/config/db.js";
import { attachRoomWebSocketServer } from "./src/services/roomSocketService.js";
import { startGiftScheduler, stopGiftScheduler } from "./src/services/schedulerService.js";

const PORT = Number(process.env.PORT) || 8080;

const server = app.listen(PORT, async () => {
  attachRoomWebSocketServer(server);
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`WebSocket rooms enabled at ws://localhost:${PORT}/ws/rooms`);
  console.log(`API Docs (Swagger/OpenAPI) available at http://localhost:${PORT}/api/docs`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);

  try {
    const dbInfo = await connectDB();
    startGiftScheduler();
    console.log(
      `[DB] Connected to MongoDB Atlas database "${dbInfo.database}" on host "${dbInfo.host}"`
    );
  } catch (error) {
    console.error(`[DB] MongoDB Atlas connection failed: ${formatDbError(error)}`);
    console.error(
      "[DB] Add your MongoDB Atlas URI to MONGODB_URI in backend/.env and ensure your IP is allowed in Atlas Network Access."
    );
  }
});

const shutdown = async (signal) => {
  console.log(`\n[SERVER] Received ${signal}. Shutting down gracefully...`);
  stopGiftScheduler();
  server.close(async () => {
    try {
      await closeDB();
      console.log("[DB] MongoDB connection closed.");
    } catch (error) {
      console.error("[DB] Error closing MongoDB connection:", formatDbError(error));
    }
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
