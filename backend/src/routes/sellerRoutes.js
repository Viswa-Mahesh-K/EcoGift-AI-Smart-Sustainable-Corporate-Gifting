import { Router } from "express";
import { body, param } from "express-validator";
import {
  createSellerAiStory,
  getSellerDashboard,
  getSellerEarnings,
  getSellerGrowthAdvisor,
  getSellerOrders,
  getSellerPayouts,
  getSellerProductById,
  getSellerProducts,
  getSellerProfile,
  requestSellerPayout,
  updateSellerOrderDelivery,
  updateSellerOrderStatus,
  updateSellerProfile
} from "../controllers/sellerController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.use(authenticate, authorizeRoles("SELLER"));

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
    body("status")
      .isIn(["CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "CANCELLED"])
      .withMessage("Invalid seller fulfillment status.")
  ],
  validateRequest,
  updateSellerOrderStatus
);
router.patch(
  "/orders/:id/delivery",
  [param("id").isMongoId().withMessage("Invalid order ID.")],
  validateRequest,
  updateSellerOrderDelivery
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

router.post("/ai/story", createSellerAiStory);
router.get("/growth-advisor", getSellerGrowthAdvisor);

export default router;
