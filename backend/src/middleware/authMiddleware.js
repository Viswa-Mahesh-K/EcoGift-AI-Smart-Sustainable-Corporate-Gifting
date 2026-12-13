import jwt from "jsonwebtoken";
import { User } from "../models/index.js";

const normalizeRole = (role) => {
  const upper = String(role || "").toUpperCase();
  return upper === "CUSTOMER" ? "BUYER" : upper;
};

/**
 * Verify JWT Bearer token and attach the active authenticated user to req.user.
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please provide a Bearer token."
      });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is missing."
      });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return res.status(500).json({
        success: false,
        message: "Server authentication configuration error (JWT_SECRET missing)."
      });
    }

    const decoded = jwt.verify(token, jwtSecret);
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User associated with this token no longer exists."
      });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        success: false,
        message: "Your account has been deactivated. Contact support."
      });
    }

    user.role = normalizeRole(user.role);
    req.user = user;
    req.auth = decoded;
    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please log in again."
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token."
      });
    }

    next(error);
  }
};

/**
 * Attach req.user when a valid Bearer JWT is provided, or continue as guest otherwise.
 */
export const optionalAuthenticate = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const jwtSecret = process.env.JWT_SECRET;

    if (!authHeader.startsWith("Bearer ") || !jwtSecret) {
      req.user = null;
      return next();
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, jwtSecret);
    const user = await User.findById(decoded.id);
    if (user && user.isActive !== false) {
      user.role = normalizeRole(user.role);
      req.user = user;
      req.auth = decoded;
    } else {
      req.user = null;
    }
  } catch {
    req.user = null;
  }
  next();
};

export default authenticate;
