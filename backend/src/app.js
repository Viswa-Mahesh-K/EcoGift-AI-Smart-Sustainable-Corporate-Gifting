
import path from "node:path";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";

import { formatDbError, testConnection } from "./config/db.js";
import { errorHandler, notFoundHandler } from "./middleware/errorMiddleware.js";
import { buildOpenApiSpec, renderSwaggerHtml } from "./utils/openApiSpec.js";

import authRoutes from "./routes/authRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import buyerRoutes from "./routes/buyerRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import companyRoutes from "./routes/companyRoutes.js";
import customizationRoutes from "./routes/customizationRoutes.js";
import giftCustomizationRoutes from "./routes/giftCustomizationRoutes.js";
import hamperRoutes from "./routes/hamperRoutes.js";
import memoryRoutes from "./routes/memoryRoutes.js";
import negotiationRoutes from "./routes/negotiationRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import quotationRoutes from "./routes/quotationRoutes.js";
import recommendationRoutes from "./routes/recommendationRoutes.js";
import returnRoutes from "./routes/returnRoutes.js";
import roomRoutes from "./routes/roomRoutes.js";
import scheduledGiftRoutes from "./routes/scheduledGiftRoutes.js";
import sellerRoutes from "./routes/sellerRoutes.js";

const app = express();

// Configure allowed frontend origins
const allowedOrigins = (
  process.env.FRONTEND_URL ||
  "http://localhost:5173,http://localhost:5174"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const isLocalDevOrigin = (origin) => {
  if (process.env.NODE_ENV === "production") {
    return false;
  }

  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);
};

// CORS configuration - must be before API routes
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow Postman, curl and server-to-server requests
      if (
        !origin ||
        allowedOrigins.includes(origin) ||
        isLocalDevOrigin(origin)
      ) {
        return callback(null, true);
      }

      return callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Security HTTP headers (allow uploaded asset preview across local origins)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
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
      message: "Too many requests from this IP. Please try again later.",
    },
  })
);

// Parse incoming request bodies
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  const startedAt = Date.now();

  res.on("finish", () => {
    const durationMs = Date.now() - startedAt;

    console.log(
      `[HTTP] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`
    );
  });

  next();
});

// Serve validated local fallback uploads (images for products, customizations, returns, memories)
app.use("/uploads", express.static(path.resolve(process.cwd(), "uploads")));

// OpenAPI 3.0 & Swagger UI documentation
app.get("/api/docs.json", (req, res) => {
  const host = req.get("host") || `localhost:${process.env.PORT || 8081}`;
  res.status(200).json(buildOpenApiSpec(`${req.protocol}://${host}`));
});
app.get("/api/docs", (_req, res) => {
  res.setHeader("Content-Security-Policy", "default-src 'self' https://unpkg.com 'unsafe-inline'; img-src * data: blob:;");
  res.type("html").send(renderSwaggerHtml("/api/docs.json"));
});

// Root welcome route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "AI-Powered Sustainable Corporate Gifting Platform API",
    database: "MongoDB Atlas",
    healthCheck: "/api/health",
    databaseHealthCheck: "/api/health/db",
  });
});

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "OK",
    service: "corporate-gifting-backend",
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Database health check
app.get("/api/health/db", async (req, res) => {
  try {
    const dbInfo = await testConnection();

    res.status(200).json({
      success: true,
      status: "CONNECTED",
      database: dbInfo.database,
      host: dbInfo.host,
      pingOk: dbInfo.pingOk,
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: "DISCONNECTED",
      message: "Unable to connect to MongoDB Atlas.",
      error: formatDbError(error),
    });
  }
});

// Feature routes
app.use("/api/auth", authRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/products", productRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/ai/recommendations", recommendationRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/hampers", hamperRoutes);
app.use("/api/customizations", customizationRoutes);
app.use("/api/gift-customizer", giftCustomizationRoutes);
app.use("/api/quotations", quotationRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/negotiations", negotiationRoutes);
app.use("/api/returns", returnRoutes);
app.use("/api/rooms", roomRoutes);
app.use("/api/scheduled-gifts", scheduledGiftRoutes);
app.use("/api/memories", memoryRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/seller", sellerRoutes);
app.use("/api/buyer", buyerRoutes);
app.use("/api/admin", adminRoutes);

// 404 handler
app.use(notFoundHandler);

// Centralized error handler - must be last
app.use(errorHandler);

export default app;
