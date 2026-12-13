import { Router } from "express";
import { body, param } from "express-validator";
import {
  approveSellerApplication,
  approveSellerProduct,
  createDirectManualPayout,
  getAdminAiActivity,
  getAdminDashboard,
  getAdminPayments,
  getAdminPayouts,
  getAdminProducts,
  getAdminSalesAnalytics,
  getAdminSellerEarnings,
  getAdminUsers,
  getAllAdminOrders,
  getInventory,
  getLowStockInventory,
  getPendingProducts,
  getPlatformSettings,
  getProductInventoryHistory,
  getSellerApplications,
  markPayoutAsPaid,
  refundAdminPayment,
  rejectPayoutRequest,
  rejectSellerApplication,
  rejectSellerProduct,
  updateAdminOrderDelivery,
  updateAdminOrderStatus,
  updatePlatformSettings,
  updateProductInventory,
  updateUserAccountStatus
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
router.patch(
  "/orders/:id/delivery",
  [param("id").isMongoId().withMessage("Invalid order ID format.")],
  validateRequest,
  updateAdminOrderDelivery
);

// User management
router.get("/users", getAdminUsers);
router.patch(
  "/users/:id/status",
  [
    param("id").isMongoId().withMessage("Invalid user ID."),
    body("isActive").isBoolean().withMessage("isActive boolean is required.")
  ],
  validateRequest,
  updateUserAccountStatus
);

// Product approvals
router.get("/products", getAdminProducts);
router.get("/products/pending", getPendingProducts);
router.patch(
  "/products/:id/approve",
  [param("id").isMongoId().withMessage("Invalid product ID.")],
  validateRequest,
  approveSellerProduct
);
router.patch(
  "/products/:id/reject",
  [
    param("id").isMongoId().withMessage("Invalid product ID."),
    body("rejectionReason").optional().trim()
  ],
  validateRequest,
  rejectSellerProduct
);

// Payments & Refunds
router.get("/payments", getAdminPayments);
router.post(
  "/payments/:id/refund",
  [param("id").isMongoId().withMessage("Invalid payment ID.")],
  validateRequest,
  refundAdminPayment
);

// Seller earnings & Admin-controlled manual payouts
router.get("/earnings", getAdminSellerEarnings);
router.get("/payouts", getAdminPayouts);
router.post(
  "/payouts/manual",
  [
    body("sellerId").isMongoId().withMessage("Valid sellerId is required."),
    body("transferReference").trim().notEmpty().withMessage("transferReference is required.")
  ],
  validateRequest,
  createDirectManualPayout
);
router.patch(
  "/payouts/:id/pay",
  [
    param("id").isMongoId().withMessage("Invalid payout ID."),
    body("transferReference").trim().notEmpty().withMessage("transferReference is required.")
  ],
  validateRequest,
  markPayoutAsPaid
);
router.patch(
  "/payouts/:id/reject",
  [param("id").isMongoId().withMessage("Invalid payout ID.")],
  validateRequest,
  rejectPayoutRequest
);

// Seller registration approvals
router.get("/sellers", getSellerApplications);
router.get("/sellers/pending", (req, res, next) => {
  req.query.sellerStatus = "PENDING";
  return getSellerApplications(req, res, next);
});
router.patch(
  "/sellers/:id/approve",
  [param("id").isMongoId().withMessage("Invalid seller ID.")],
  validateRequest,
  approveSellerApplication
);
router.patch(
  "/sellers/:id/reject",
  [param("id").isMongoId().withMessage("Invalid seller ID.")],
  validateRequest,
  rejectSellerApplication
);

// AI monitoring
router.get("/ai-activity", getAdminAiActivity);

// Commission & Platform Settings
router.get("/settings", getPlatformSettings);
router.put("/settings", updatePlatformSettings);
router.patch("/settings", updatePlatformSettings);

export default router;
