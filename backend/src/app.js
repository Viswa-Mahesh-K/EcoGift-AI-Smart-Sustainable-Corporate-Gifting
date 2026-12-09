import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { formatDbError, testConnection } from "./config/db.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";
import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import buyerRoutes from "./routes/buyerRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import companyRoutes from "./routes/companyRoutes.js";
import hamperRoutes from "./routes/hamperRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import quotationRoutes from "./routes/quotationRoutes.js";
import recommendationRoutes from "./routes/recommendationRoutes.js";
import sellerRoutes from "./routes/sellerRoutes.js";

const app = express();

// Security HTTP headers
app.use(helmet());

// Configure CORS for the existing React frontend (and local Vite ports in development)
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173,http://localhost:5174")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const isLocalDevOrigin = (origin) => {
  if (process.env.NODE_ENV === "production") return false;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
};

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without Origin header (Postman, curl, server-to-server)
      if (!origin || allowedOrigins.includes(origin) || isLocalDevOrigin(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true
  })
);

// General API rate limiter
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests from this IP. Please try again later."
    }
  })
);

// Parse incoming JSON and URL-encoded request bodies
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Lightweight request logging for development visibility
app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - startedAt;
    console.log(`[HTTP] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`);
  });
  next();
});

// Root welcome route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AI-Powered Sustainable Corporate Gifting Platform API",
    database: "MongoDB Atlas",
    healthCheck: "/api/health",
    databaseHealthCheck: "/api/health/db"
  });
});

// Health-Check Endpoints
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "OK",
    service: "corporate-gifting-backend",
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString()
  });
});

app.get("/api/health/db", async (req, res) => {
  try {
    const dbInfo = await testConnection();
    res.status(200).json({
      success: true,
      status: "CONNECTED",
      database: dbInfo.database,
      host: dbInfo.host,
      pingOk: dbInfo.pingOk
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: "DISCONNECTED",
      message: "Unable to connect to MongoDB Atlas.",
      error: formatDbError(error)
    });
  }
});

// Feature Routes
app.use("/api/auth", authRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/ai/recommendations", recommendationRoutes);
app.use("/api/hampers", hamperRoutes);
app.use("/api/quotations", quotationRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/seller", sellerRoutes);
app.use("/api/buyer", buyerRoutes);
app.use("/api/admin", adminRoutes);

// 404 & Centralized Error Handling Middleware (must be registered last)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
