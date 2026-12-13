import { Router } from "express";
import { body, param } from "express-validator";
import {
  cancelOrder,
  checkoutDirectOrder,
  downloadOrderInvoicePDF,
  getMyOrders,
  getOrderById,
  placeOrder,
  trackOrder
} from "../controllers/orderController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.use(authenticate);

const orderIdValidation = [
  param("id").isMongoId().withMessage("Invalid order ID format.")
];

const placeOrderValidation = [
  body("quotationId")
    .notEmpty()
    .withMessage("quotationId is required.")
    .isMongoId()
    .withMessage("Invalid quotationId format."),
  body("deliveryAddress")
    .trim()
    .notEmpty()
    .withMessage("deliveryAddress is required.")
    .isLength({ min: 5, max: 500 })
    .withMessage("deliveryAddress must be between 5 and 500 characters."),
  body("deliveryDate")
    .optional({ values: "falsy" })
    .isISO8601()
    .withMessage("deliveryDate must be a valid ISO-8601 date.")
];

const checkoutValidation = [
  body("items")
    .isArray({ min: 1 })
    .withMessage("items must be a non-empty array."),
  body("items.*.productId")
    .notEmpty()
    .isMongoId()
    .withMessage("Each item requires a valid productId."),
  body("items.*.quantity")
    .isInt({ min: 1 })
    .withMessage("Each item quantity must be at least 1."),
  body("deliveryAddress")
    .trim()
    .notEmpty()
    .withMessage("deliveryAddress is required.")
    .isLength({ min: 5, max: 500 })
    .withMessage("deliveryAddress must be between 5 and 500 characters."),
  body("deliveryDate")
    .optional({ values: "falsy" })
    .isISO8601()
    .withMessage("deliveryDate must be a valid ISO-8601 date.")
];

// Keep /my, /my-orders and /checkout before /:id
router.get("/my", authorizeRoles("BUYER"), getMyOrders);
router.get("/my-orders", authorizeRoles("BUYER"), getMyOrders);
router.post("/checkout", authorizeRoles("BUYER"), checkoutValidation, validateRequest, checkoutDirectOrder);
router.post("/", authorizeRoles("BUYER"), placeOrderValidation, validateRequest, placeOrder);

router.get("/:id", orderIdValidation, validateRequest, getOrderById);
router.get("/:id/track", orderIdValidation, validateRequest, trackOrder);
router.get("/:id/invoice", orderIdValidation, validateRequest, downloadOrderInvoicePDF);
router.put("/:id/cancel", authorizeRoles("BUYER", "ADMIN"), orderIdValidation, validateRequest, cancelOrder);
router.patch("/:id/cancel", authorizeRoles("BUYER", "ADMIN"), orderIdValidation, validateRequest, cancelOrder);

export default router;
