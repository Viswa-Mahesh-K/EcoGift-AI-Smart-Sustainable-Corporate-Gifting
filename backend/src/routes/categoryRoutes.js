import { Router } from "express";
import { body, param } from "express-validator";
import {
  createCategory,
  deleteCategory,
  getAllCategories,
  updateCategory
} from "../controllers/categoryController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

const categoryIdValidation = [
  param("id").isMongoId().withMessage("Invalid category ID format.")
];

const createCategoryValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Category name is required.")
    .isLength({ min: 2, max: 100 })
    .withMessage("Category name must be between 2 and 100 characters."),
  body("description")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Description cannot exceed 500 characters.")
];

const updateCategoryValidation = [
  ...categoryIdValidation,
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Category name must be between 2 and 100 characters."),
  body("description")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Description cannot exceed 500 characters.")
];

// Public category listing
router.get("/", getAllCategories);

// Admin category management
router.post(
  "/",
  authenticate,
  authorizeRoles("ADMIN"),
  createCategoryValidation,
  validateRequest,
  createCategory
);
router.put(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN"),
  updateCategoryValidation,
  validateRequest,
  updateCategory
);
router.delete(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN"),
  categoryIdValidation,
  validateRequest,
  deleteCategory
);

export default router;
