import { isRazorpayConfigured } from "../config/razorpay.js";
import { Payment } from "../models/index.js";
import {
  completeSandboxOrderPayment,
  createRazorpayOrderForOrder,
  isSandboxAllowed,
  recordPaymentFailureOrCancellation,
  verifyAndRecordRazorpayPayment
} from "../services/paymentService.js";

/**
 * GET /api/payments/config
 * Safe public gateway availability info (never exposes RAZORPAY_KEY_SECRET).
 */
export const getPaymentGatewayConfig = async (_req, res) => {
  res.status(200).json({
    success: true,
    configured: isRazorpayConfigured(),
    sandboxAvailable: isSandboxAllowed(),
    keyId: isRazorpayConfigured() ? process.env.RAZORPAY_KEY_ID : "",
    currency: "INR"
  });
};

/**
 * POST /api/payments/razorpay/order
 * Create a backend Razorpay order tied strictly to an existing Order ID.
 */
export const createRazorpayOrder = async (req, res) => {
  const { orderId } = req.body;
  const payload = await createRazorpayOrderForOrder({ orderId, user: req.user });

  res.status(201).json({
    success: true,
    message: "Razorpay payment order created.",
    ...payload,
    data: payload
  });
};

/**
 * POST /api/payments/razorpay/verify
 * Verify Razorpay signature and atomically confirm the order + credit seller earnings.
 */
export const verifyRazorpayPayment = async (req, res) => {
  const {
    orderId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    method = "RAZORPAY"
  } = req.body;

  const result = await verifyAndRecordRazorpayPayment({
    orderId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    method,
    user: req.user
  });

  res.status(200).json({
    success: true,
    message: "Payment verified and order confirmed.",
    ...result,
    data: result
  });
};

/**
 * POST /api/payments/razorpay/failure
 * Record a failed or user-cancelled payment attempt.
 */
export const markRazorpayPaymentFailed = async (req, res) => {
  const { orderId, razorpayOrderId, status = "FAILED", reason } = req.body;
  const result = await recordPaymentFailureOrCancellation({
    orderId,
    razorpayOrderId,
    status,
    reason,
    user: req.user
  });

  res.status(200).json({
    success: true,
    message: `Payment marked as ${result.payment.status}.`,
    ...result,
    data: result
  });
};

/**
 * POST /api/payments/sandbox/complete
 * Complete a test-mode sandbox payment when Razorpay credentials are unavailable.
 */
export const completeSandboxPayment = async (req, res) => {
  const { orderId, method = "SANDBOX_UPI" } = req.body;
  const result = await completeSandboxOrderPayment({
    orderId,
    method,
    user: req.user
  });

  res.status(200).json({
    success: true,
    sandbox: true,
    message: "Sandbox test payment verified and order confirmed.",
    ...result,
    data: result
  });
};

/**
 * GET /api/payments/my
 * Retrieve payment transaction history for the authenticated buyer.
 */
export const getMyPayments = async (req, res) => {
  const payments = await Payment.find({ userId: req.user._id })
    .populate("orderId", "orderNumber totalAmount status paymentStatus")
    .sort({ createdAt: -1 });

  const list = payments.map((p) => p.toJSON());

  res.status(200).json({
    success: true,
    payments: list,
    content: list,
    data: { payments: list }
  });
};
