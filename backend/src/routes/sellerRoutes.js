import { Router } from "express";
import { body, param } from "express-validator";
import {
  getSellerDashboard,
  getSellerEarnings,
  getSellerOrders,
  getSellerPayouts,
  getSellerProductById,
  getSellerProfile,
  requestSellerPayout,
  updateSellerOrderStatus,
  updateSellerProfile
} from "../controllers/sellerController.js";
import { getSellerProducts } from "../controllers/sellerController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.use(authenticate, authorizeRoles("SELLER", "ADMIN"));

router.get("/dashboard", getSellerDashboard);
router.get("/profile", getSellerProfile);
router.put("/profile", updateSellerProfile);

router.get("/products", getSellerProducts);
router.get(
  "/products/:id",
  [param("id").isMongoId().withMessage("Invalid product ID.")],
  validateRequest,
  getSellerProductById
);

router.get("/orders", getSellerOrders);
router.patch(
  "/orders/:id/status",
  [
    param("id").isMongoId().withMessage("Invalid order ID."),
    body("status").isIn(["PROCESSING", "SHIPPED"]).withMessage("Status must be PROCESSING or SHIPPED.")
  ],
  validateRequest,
  updateSellerOrderStatus
);

router.get("/earnings", getSellerEarnings);
router.get("/payouts", getSellerPayouts);
router.post(
  "/payouts/request",
  [
    body("paymentMode")
      .optional()
      .isIn(["BANK_TRANSFER", "UPI", "NEFT", "IMPS", "RTGS"])
      .withMessage("Invalid paymentMode.")
  ],
  validateRequest,
  requestSellerPayout
);

export default router;
