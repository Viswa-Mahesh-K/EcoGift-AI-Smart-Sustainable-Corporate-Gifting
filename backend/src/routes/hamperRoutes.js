import { Router } from "express";
import { body, param } from "express-validator";
import {
  addProductToHamper,
  createHamper,
  deleteHamper,
  getHamperById,
  getMyHampers,
  removeProductFromHamper,
  updateHamper
} from "../controllers/hamperController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

// Buyer-only hamper management
router.use(authenticate, authorizeRoles("BUYER"));

const idParamValidation = [
  param("id").isMongoId().withMessage("Invalid hamper ID format.")
];

const createHamperValidation = [
  body("items")
    .isArray({ min: 1 })
    .withMessage("items must be a non-empty array of { productId, quantity }."),
  body("items.*.productId")
    .isMongoId()
    .withMessage("Each item must contain a valid productId."),
  body("items.*.quantity")
    .isInt({ min: 1 })
    .withMessage("Each item quantity must be at least 1.")
];

const updateHamperValidation = [
  ...idParamValidation,
  body("items")
    .optional()
    .isArray({ min: 1 })
    .withMessage("items must be a non-empty array when provided."),
  body("items.*.productId")
    .optional()
    .isMongoId()
    .withMessage("Each item must contain a valid productId."),
  body("items.*.quantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Each item quantity must be at least 1.")
];

const addItemValidation = [
  param("hamperId").isMongoId().withMessage("Invalid hamperId format."),
  body("productId").isMongoId().withMessage("Valid productId is required."),
  body("quantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Quantity must be at least 1.")
];

const removeItemValidation = [
  param("hamperId").isMongoId().withMessage("Invalid hamperId format."),
  param("productId").isMongoId().withMessage("Invalid productId format.")
];

// Keep /my before /:id
router.get("/", getMyHampers);
router.get("/my", getMyHampers);
router.post("/", createHamperValidation, validateRequest, createHamper);
router.get("/:id", idParamValidation, validateRequest, getHamperById);
router.put("/:id", updateHamperValidation, validateRequest, updateHamper);
router.delete("/:id", idParamValidation, validateRequest, deleteHamper);

// Hamper item sub-routes (used by frontend hamperService.js)
router.post("/:hamperId/items", addItemValidation, validateRequest, addProductToHamper);
router.delete(
  "/:hamperId/items/:productId",
  removeItemValidation,
  validateRequest,
  removeProductFromHamper
);

export default router;
