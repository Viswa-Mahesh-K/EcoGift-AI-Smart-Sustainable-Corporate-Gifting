import "dotenv/config";
import mongoose from "mongoose";

let connectionPromise = null;

/**
 * Resolve the MongoDB Atlas connection string from environment variables.
 * Supports MONGO_URI, MONGODB_URI, or DATABASE_URL.
 */
const getMongoUri = () => {
  const uri = (
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    process.env.DATABASE_URL ||
    ""
  ).trim();

  if (!uri) {
    throw new Error(
      "MONGO_URI / MONGODB_URI is not set in backend environment variables. Paste your MongoDB Atlas connection string."
    );
  }

  if (!uri.startsWith("mongodb://") && !uri.startsWith("mongodb+srv://")) {
    throw new Error(
      "Invalid MONGODB_URI format. It must start with 'mongodb+srv://' or 'mongodb://'."
    );
  }

  if (uri.includes("<username>") || uri.includes("<password>") || uri.includes("<cluster-url>")) {
    throw new Error(
      "MONGODB_URI still contains placeholder values (<username>, <password>, or <cluster-url>)."
    );
  }

  return uri;
};

mongoose.connection.on("disconnected", () => {
  console.warn("[DB] MongoDB disconnected.");
});

mongoose.connection.on("error", (err) => {
  console.error("[DB] MongoDB connection error:", err.message);
});

/**
 * Connect to MongoDB Atlas using Mongoose (reuses in-flight connection attempts).
 */
export const connectDB = async () => {
  if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
    return {
      host: mongoose.connection.host,
      database: mongoose.connection.name
    };
  }

  if (!connectionPromise) {
    const uri = getMongoUri();
    const hasDbNameInPath = /^mongodb(?:\+srv)?:\/\/[^/]+\/[^?]+/.test(uri);
    connectionPromise = mongoose
      .connect(uri, {
        serverSelectionTimeoutMS: 25000,
        connectTimeoutMS: 20000,
        family: 4,
        ...(!hasDbNameInPath && { dbName: process.env.MONGODB_DB_NAME || "corporate_gifting_db" })
      })
      .finally(() => {
        connectionPromise = null;
      });
  }

  const conn = await connectionPromise;

  if (conn.connection.readyState !== 1 || !conn.connection.db) {
    throw new Error("MongoDB connection did not reach ready state.");
  }

  return {
    host: conn.connection.host,
    database: conn.connection.name
  };
};

/**
 * Verify live connectivity by pinging MongoDB Atlas.
 */
export const testConnection = async () => {
  await connectDB();

  const pingResult = await mongoose.connection.db.admin().command({ ping: 1 });
  return {
    host: mongoose.connection.host,
    database: mongoose.connection.name,
    pingOk: pingResult?.ok === 1
  };
};

/**
 * Extract a clear, readable error message from MongoDB/Mongoose errors.
 */
export const formatDbError = (error) => {
  if (!error) return "Unknown database error";
  if (error.message) return error.message;
  if (Array.isArray(error.errors) && error.errors.length > 0) {
    return error.errors.map((e) => e.message || e.code).join("; ");
  }
  return error.code || String(error);
};

/**
 * Gracefully close the Mongoose connection during server shutdown.
 */
export const closeDB = async () => {
  connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
};

export default mongoose;
