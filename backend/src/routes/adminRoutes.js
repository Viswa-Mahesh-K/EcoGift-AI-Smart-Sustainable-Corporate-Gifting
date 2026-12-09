import { Router } from "express";
import { body, param } from "express-validator";
import {
  getAdminDashboard,
  getAdminSalesAnalytics,
  getAllAdminOrders,
  getInventory,
  getLowStockInventory,
  getProductInventoryHistory,
  updateAdminOrderStatus,
  updateProductInventory
} from "../controllers/adminController.js";
import { ORDER_STATUSES } from "../models/index.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

// All admin routes require authenticated ADMIN role
router.use(authenticate, authorizeRoles("ADMIN"));

const inventoryUpdateValidation = [
  param("productId").isMongoId().withMessage("Invalid productId format."),
  body("quantity")
    .notEmpty()
    .withMessage("Quantity is required.")
    .isInt({ min: 0 })
    .withMessage("Quantity must be a non-negative integer."),
  body("movementType")
    .optional()
    .isIn(["RESTOCK", "DEDUCT", "ADJUSTMENT"])
    .withMessage("movementType must be RESTOCK, DEDUCT, or ADJUSTMENT."),
  body("reorderLevel")
    .optional()
    .isInt({ min: 0 })
    .withMessage("reorderLevel must be a non-negative integer.")
];

router.get("/dashboard", getAdminDashboard);
router.get("/analytics", getAdminSalesAnalytics);
router.get("/inventory", getInventory);
router.get("/inventory/low-stock", getLowStockInventory);
router.patch(
  "/inventory/:productId",
  inventoryUpdateValidation,
  validateRequest,
  updateProductInventory
);
router.get(
  "/inventory/:productId/movements",
  [param("productId").isMongoId().withMessage("Invalid productId format.")],
  validateRequest,
  getProductInventoryHistory
);

const orderStatusValidation = [
  param("id").isMongoId().withMessage("Invalid order ID format."),
  body("status")
    .notEmpty()
    .withMessage("status is required.")
    .isIn(ORDER_STATUSES)
    .withMessage(`status must be one of: ${ORDER_STATUSES.join(", ")}`)
];

router.get("/orders", getAllAdminOrders);
router.patch("/orders/:id/status", orderStatusValidation, validateRequest, updateAdminOrderStatus);
router.put("/orders/:id/status", orderStatusValidation, validateRequest, updateAdminOrderStatus);

export default router;
