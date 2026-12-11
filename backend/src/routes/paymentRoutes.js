import { Router } from "express";
import { body } from "express-validator";
import {
  completeSandboxPayment,
  createRazorpayOrder,
  getMyPayments,
  getPaymentGatewayConfig,
  markRazorpayPaymentFailed,
  verifyRazorpayPayment
} from "../controllers/paymentController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.get("/config", getPaymentGatewayConfig);

router.use(authenticate);

router.get("/my", getMyPayments);

router.post(
  "/razorpay/order",
  [body("orderId").notEmpty().isMongoId().withMessage("Valid orderId is required.")],
  validateRequest,
  createRazorpayOrder
);

router.post(
  "/razorpay/verify",
  [
    body("orderId").notEmpty().isMongoId().withMessage("Valid orderId is required."),
    body("razorpayOrderId").trim().notEmpty().withMessage("razorpayOrderId is required."),
    body("razorpayPaymentId").trim().notEmpty().withMessage("razorpayPaymentId is required."),
    body("razorpaySignature").trim().notEmpty().withMessage("razorpaySignature is required.")
  ],
  validateRequest,
  verifyRazorpayPayment
);

router.post(
  "/razorpay/failure",
  [
    body("orderId").notEmpty().isMongoId().withMessage("Valid orderId is required."),
    body("status").optional().isIn(["FAILED", "CANCELLED"])
  ],
  validateRequest,
  markRazorpayPaymentFailed
);

router.post(
  "/sandbox/complete",
  [body("orderId").notEmpty().isMongoId().withMessage("Valid orderId is required.")],
  validateRequest,
  completeSandboxPayment
);

export default router;
