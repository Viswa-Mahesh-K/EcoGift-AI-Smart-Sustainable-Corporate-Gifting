import "dotenv/config";
import app from "./src/app.js";
import { closeDB, connectDB, formatDbError } from "./src/config/db.js";

const PORT = Number(process.env.PORT) || 8080;

const server = app.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);

  try {
    const dbInfo = await connectDB();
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
