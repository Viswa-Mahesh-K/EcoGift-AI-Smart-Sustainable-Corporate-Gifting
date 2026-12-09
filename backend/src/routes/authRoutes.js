import { Router } from "express";
import rateLimit from "express-rate-limit";
import { body } from "express-validator";
import {
  adminLogin,
  getProfile,
  login,
  register,
  updateProfile
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Please try again later."
  }
});

const registerValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required.")
    .isLength({ min: 2, max: 120 })
    .withMessage("Name must be between 2 and 120 characters."),
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("Please provide a valid email address."),
  body("password")
    .notEmpty()
    .withMessage("Password is required.")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long."),
  body("companyName")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 150 })
    .withMessage("Company name cannot exceed 150 characters."),
  body("phone")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 25 })
    .withMessage("Phone number cannot exceed 25 characters.")
];

const loginValidation = [
  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("Please provide a valid email address."),
  body("password").notEmpty().withMessage("Password is required.")
];

const updateProfileValidation = [
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage("Name must be between 2 and 120 characters."),
  body("companyName")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 150 })
    .withMessage("Company name cannot exceed 150 characters."),
  body("phone")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 25 })
    .withMessage("Phone number cannot exceed 25 characters.")
];

router.post("/register", authLimiter, registerValidation, validateRequest, register);
router.post("/login", authLimiter, loginValidation, validateRequest, login);
router.post("/admin/login", authLimiter, loginValidation, validateRequest, adminLogin);

// Support both /api/auth/me (REST spec) and /api/auth/profile (existing React frontend)
router.get("/me", authenticate, getProfile);
router.get("/profile", authenticate, getProfile);
router.put("/me", authenticate, updateProfileValidation, validateRequest, updateProfile);
router.put("/profile", authenticate, updateProfileValidation, validateRequest, updateProfile);

export default router;
