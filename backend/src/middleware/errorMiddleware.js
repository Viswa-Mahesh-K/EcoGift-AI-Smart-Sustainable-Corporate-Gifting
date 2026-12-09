/**
 * Custom application error with an explicit HTTP status code.
 */
export class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Fallback middleware for any route that does not match an existing endpoint.
 */
export const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

/**
 * Map common Mongoose, MongoDB, and JSON parsing errors to user-safe HTTP responses.
 */
const resolveErrorDetails = (err) => {
  if (err.type === "entity.parse.failed" || err instanceof SyntaxError) {
    return { statusCode: 400, message: "Invalid JSON request body." };
  }

  // MongoDB duplicate key error
  if (err.code === 11000) {
    const duplicateField = err.keyPattern ? Object.keys(err.keyPattern)[0] : "field";
    return {
      statusCode: 409,
      message: `A record with this ${duplicateField} already exists.`
    };
  }

  // Mongoose schema validation error
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return {
      statusCode: 400,
      message: messages.join(", ") || "Validation error."
    };
  }

  // Mongoose invalid ObjectId / type cast error
  if (err.name === "CastError") {
    return {
      statusCode: 400,
      message: `Invalid ${err.path || "identifier"} format.`
    };
  }

  const statusCode = err.statusCode || err.status || 500;
  const message =
    statusCode >= 500 && process.env.NODE_ENV === "production"
      ? "Internal server error."
      : err.message || "Internal server error.";

  return { statusCode, message };
};

/**
 * Centralized Express error handling middleware.
 */
export const errorHandler = (err, req, res, _next) => {
  const { statusCode, message } = resolveErrorDetails(err);

  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack })
  });
};
