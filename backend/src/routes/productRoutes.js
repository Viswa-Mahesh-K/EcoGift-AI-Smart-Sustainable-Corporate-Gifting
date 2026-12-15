import { Router } from "express";
import { body, param, query } from "express-validator";
import { uploadMultipleImages } from "../config/cloudinary.js";
import {
  checkCartCombinedShipping,
  createProduct,
  deleteProduct,
  getAllProducts,
  getProductById,
  getProductSustainability,
  resubmitProduct,
  searchProducts,
  updateProduct,
  uploadProductImage
} from "../controllers/productController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

/**
 * Only run Multer when the incoming request uses multipart/form-data.
 */
const optionalImageUpload = (req, res, next) => {
  if (req.is("multipart/form-data")) {
    return uploadMultipleImages(req, res, next);
  }
  return next();
};

const productIdValidation = [
  param("id").isMongoId().withMessage("Invalid product ID format.")
];

const listProductsValidation = [
  query("page").optional().isInt({ min: 1 }).withMessage("page must be a positive integer."),
  query("limit").optional().isInt({ min: 1, max: 500 }).withMessage("limit must be between 1 and 500."),
  query("minPrice").optional().isFloat({ min: 0 }).withMessage("minPrice cannot be negative."),
  query("maxPrice").optional().isFloat({ min: 0 }).withMessage("maxPrice cannot be negative.")
];

const createProductValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Product name is required.")
    .isLength({ min: 2, max: 160 })
    .withMessage("Product name must be between 2 and 160 characters."),
  body("price")
    .notEmpty()
    .withMessage("Product price is required.")
    .isFloat({ min: 0 })
    .withMessage("Product price cannot be negative."),
  body("categoryId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("Invalid categoryId format."),
  body("category")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Category name must be between 2 and 100 characters."),
  body("stock")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Stock must be a non-negative integer."),
  body("sustainabilityScore")
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage("Sustainability score must be between 0 and 100.")
];

const updateProductValidation = [
  ...productIdValidation,
  body("name")
    .optional()
    .trim()
    .isLength({ min: 2, max: 160 })
    .withMessage("Product name must be between 2 and 160 characters."),
  body("price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Product price cannot be negative."),
  body("categoryId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("Invalid categoryId format."),
  body("stock")
    .optional()
    .isInt({ min: 0 })
    .withMessage("Stock must be a non-negative integer."),
  body("sustainabilityScore")
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage("Sustainability score must be between 0 and 100.")
];

// Public catalog endpoints (keep /search & /sustainability before /:id)
router.get("/", listProductsValidation, validateRequest, getAllProducts);
router.get("/search", listProductsValidation, validateRequest, searchProducts);
router.post("/sustainability/cart-check", checkCartCombinedShipping);
router.get("/:id/sustainability", productIdValidation, validateRequest, getProductSustainability);
router.get("/:id", productIdValidation, validateRequest, getProductById);

// Seller product & image creation endpoints (Admins review/approve, Sellers create)
router.post(
  "/upload",
  authenticate,
  authorizeRoles("SELLER"),
  uploadMultipleImages,
  uploadProductImage
);
router.post(
  "/",
  authenticate,
  authorizeRoles("SELLER"),
  optionalImageUpload,
  createProductValidation,
  validateRequest,
  createProduct
);
router.put(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN", "SELLER"),
  optionalImageUpload,
  updateProductValidation,
  validateRequest,
  updateProduct
);
router.patch(
  "/:id/resubmit",
  authenticate,
  authorizeRoles("SELLER"),
  productIdValidation,
  validateRequest,
  resubmitProduct
);
router.delete(
  "/:id",
  authenticate,
  authorizeRoles("ADMIN", "SELLER"),
  productIdValidation,
  validateRequest,
  deleteProduct
);

export default router;
