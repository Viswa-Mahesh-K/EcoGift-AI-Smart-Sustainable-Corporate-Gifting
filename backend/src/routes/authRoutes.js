import { Router } from "express";
import rateLimit from "express-rate-limit";
import { body } from "express-validator";
import {
  adminLogin,
  getProfile,
  login,
  register,
  registerSeller,
  setupAdminAccount,
  updateProfile
} from "../controllers/authController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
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
  body("companyAddress")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 400 })
    .withMessage("Company address cannot exceed 400 characters."),
  body("phone")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 25 })
    .withMessage("Phone number cannot exceed 25 characters.")
];

const sellerRegisterValidation = [
  ...registerValidation,
  body("businessName")
    .trim()
    .notEmpty()
    .withMessage("Business / Store name is required.")
    .isLength({ min: 2, max: 150 })
    .withMessage("Business name must be between 2 and 150 characters."),
  body("businessAddress")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 400 })
    .withMessage("Business address cannot exceed 400 characters."),
  body("productCategory")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 120 })
    .withMessage("Product category cannot exceed 120 characters."),
  body("gstin")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 20 })
    .withMessage("GSTIN cannot exceed 20 characters.")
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
  body("businessName")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 150 })
    .withMessage("Business name cannot exceed 150 characters."),
  body("phone")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 25 })
    .withMessage("Phone number cannot exceed 25 characters.")
];

router.post("/register", authLimiter, registerValidation, validateRequest, register);
router.post(
  "/register/seller",
  authLimiter,
  sellerRegisterValidation,
  validateRequest,
  registerSeller
);
router.post("/login", authLimiter, loginValidation, validateRequest, login);
router.post("/admin/login", authLimiter, loginValidation, validateRequest, adminLogin);
router.post(
  "/admin/setup",
  authLimiter,
  [
    body("name").trim().notEmpty().withMessage("Administrator name is required."),
    body("email").trim().isEmail().withMessage("Valid administrator email is required."),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters long.")
  ],
  validateRequest,
  setupAdminAccount
);

router.get("/me", authenticate, getProfile);
router.get("/profile", authenticate, getProfile);
router.put("/me", authenticate, updateProfileValidation, validateRequest, updateProfile);
router.put("/profile", authenticate, updateProfileValidation, validateRequest, updateProfile);

export default router;
