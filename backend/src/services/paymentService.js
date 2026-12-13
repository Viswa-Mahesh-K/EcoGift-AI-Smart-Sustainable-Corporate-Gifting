import crypto from "node:crypto";
import mongoose from "mongoose";
import {
  getRazorpayClient,
  getRazorpayKeyId,
  isRazorpayConfigured,
  verifyRazorpaySignature
} from "../config/razorpay.js";
import { AppError } from "../middleware/errorMiddleware.js";
import {
  Notification,
  Order,
  Payment,
  PlatformConfig,
  Product,
  SellerEarning
} from "../models/index.js";

const round2 = (value) => Number((Number(value) || 0).toFixed(2));

/**
 * Pure helper to calculate platform commission and seller net earning.
 */
export const calculateCommissionBreakdown = (grossAmount, commissionRate = 0.1) => {
  const gross = round2(grossAmount);
  const rate = Number(commissionRate);
  const safeRate = Number.isNaN(rate) ? 0.1 : Math.min(0.5, Math.max(0, rate));
  const commissionAmount = round2(gross * safeRate);
  const netEarning = round2(Math.max(0, gross - commissionAmount));
  return {
    grossAmount: gross,
    commissionRate: safeRate,
    commissionAmount,
    netEarning
  };
};

export const getPlatformCommissionRate = async (session = null) => {
  const config = await PlatformConfig.findOne({ key: "default" }).session(session);
  if (config && typeof config.commissionRate === "number") {
    return config.commissionRate;
  }
  const envRate = Number(process.env.PLATFORM_COMMISSION_RATE);
  return Number.isNaN(envRate) ? 0.1 : envRate;
};

/**
 * Create SellerEarning rows for each seller-owned item in a paid order.
 * Compound unique index + existence check prevents duplicate earnings.
 */
export const recordSellerEarningsForPaidOrder = async ({
  order,
  paymentId = null,
  commissionRate,
  session = null
}) => {
  const rate = commissionRate !== undefined ? commissionRate : await getPlatformCommissionRate(session);
  const productIds = order.items.map((item) => item.productId);
  const productDocs = await Product.find({ _id: { $in: productIds } }).session(session);
  const productSellerMap = new Map(productDocs.map((p) => [String(p._id), p.sellerId || null]));

  const createdEarnings = [];
  const notifiedSellerIds = new Set();

  for (const item of order.items) {
    const resolvedSellerId = item.sellerId || productSellerMap.get(String(item.productId)) || null;
    if (!resolvedSellerId) continue;

    const alreadyRecorded = await SellerEarning.exists({
      orderId: order._id,
      productId: item.productId
    }).session(session);

    if (alreadyRecorded) continue;

    const breakdown = calculateCommissionBreakdown(item.totalPrice, rate);

    const [earning] = await SellerEarning.create(
      [
        {
          sellerId: resolvedSellerId,
          orderId: order._id,
          paymentId,
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
          grossAmount: breakdown.grossAmount,
          commissionRate: breakdown.commissionRate,
          commissionAmount: breakdown.commissionAmount,
          netEarning: breakdown.netEarning,
          payoutStatus: "PENDING"
        }
      ],
      { session }
    );

    createdEarnings.push(earning);
    notifiedSellerIds.add(String(resolvedSellerId));
  }

  for (const sellerId of notifiedSellerIds) {
    await Notification.create(
      [
        {
          userId: sellerId,
          title: "New Paid Order Received",
          message: `Order ${order.orderNumber} was paid. Earnings have been credited to your pending balance.`,
          type: "PAYMENT",
          relatedId: String(order._id)
        }
      ],
      { session }
    );
  }

  return createdEarnings;
};

/**
 * Step 1 of Razorpay checkout: create gateway order from authoritative DB order total.
 */
export const createRazorpayOrderForOrder = async ({ orderId, user }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError("Order not found.", 404);
  }

  if (user.role !== "ADMIN" && String(order.userId) !== String(user._id)) {
    throw new AppError("Access denied. You do not own this order.", 403);
  }

  if (order.status === "CANCELLED") {
    throw new AppError("Cancelled orders cannot be paid.", 400);
  }

  if (order.paymentStatus === "PAID") {
    throw new AppError("This order has already been paid.", 409);
  }

  const client = getRazorpayClient();
  if (!client || !isRazorpayConfigured()) {
    throw new AppError(
      "Razorpay gateway is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.",
      503
    );
  }

  const amountPaise = Math.round(Number(order.totalAmount) * 100);
  if (amountPaise < 100) {
    throw new AppError("Order amount must be at least ₹1.00 for Razorpay payment.", 400);
  }

  const rzpOrder = await client.orders.create({
    amount: amountPaise,
    currency: "INR",
    receipt: order.orderNumber,
    notes: {
      orderId: String(order._id),
      orderNumber: order.orderNumber,
      userId: String(user._id)
    }
  });

  const payment = await Payment.findOneAndUpdate(
    { orderId: order._id },
    {
      $set: {
        userId: order.userId,
        gateway: "RAZORPAY",
        razorpayOrderId: rzpOrder.id,
        amount: order.totalAmount,
        currency: rzpOrder.currency || "INR",
        status: "CREATED",
        failureReason: ""
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return {
    keyId: getRazorpayKeyId(),
    razorpayOrder: rzpOrder,
    payment: payment.toJSON(),
    order: order.toJSON()
  };
};

/**
 * Step 2 of Razorpay checkout: verify HMAC signature on the backend, mark order PAID,
 * confirm order, and record seller earnings inside a single atomic transaction.
 */
export const verifyAndRecordRazorpayPayment = async ({
  orderId,
  razorpayOrderId,
  razorpayPaymentId,
  razorpaySignature,
  method = "RAZORPAY",
  user,
  secretOverride = null
}) => {
  const session = await mongoose.startSession();
  try {
    let result;

    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (!order) {
        throw new AppError("Order not found.", 404);
      }

      if (user.role !== "ADMIN" && String(order.userId) !== String(user._id)) {
        throw new AppError("Access denied. You cannot verify payment for another user's order.", 403);
      }

      if (order.status === "CANCELLED") {
        throw new AppError("Cannot verify payment for a cancelled order.", 400);
      }

      if (order.paymentStatus === "PAID") {
        throw new AppError("Duplicate payment rejected: order is already marked as PAID.", 409);
      }

      let payment = await Payment.findOne({ orderId: order._id }).session(session);
      if (payment && payment.status === "PAID") {
        throw new AppError("Duplicate payment rejected: transaction already completed.", 409);
      }

      if (payment && payment.razorpayOrderId && payment.razorpayOrderId !== razorpayOrderId) {
        throw new AppError("Razorpay order ID does not match this order's payment session.", 400);
      }

      const isValid = verifyRazorpaySignature({
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        secretOverride
      });

      if (!isValid) {
        throw new AppError("Payment signature verification failed.", 400);
      }

      const paidAt = new Date();
      if (!payment) {
        const [created] = await Payment.create(
          [
            {
              orderId: order._id,
              userId: order.userId,
              gateway: "RAZORPAY",
              razorpayOrderId,
              razorpayPaymentId,
              razorpaySignature,
              amount: order.totalAmount,
              currency: "INR",
              method,
              status: "PAID",
              paidAt
            }
          ],
          { session }
        );
        payment = created;
      } else {
        payment.razorpayOrderId = razorpayOrderId;
        payment.razorpayPaymentId = razorpayPaymentId;
        payment.razorpaySignature = razorpaySignature;
        payment.method = method;
        payment.status = "PAID";
        payment.failureReason = "";
        payment.paidAt = paidAt;
        await payment.save({ session });
      }

      order.paymentStatus = "PAID";
      order.paymentMethod = "RAZORPAY";
      order.paymentId = payment._id;
      if (order.status === "PENDING") {
        order.status = "CONFIRMED";
      }
      await order.save({ session });

      const commissionRate = await getPlatformCommissionRate(session);
      const earnings = await recordSellerEarningsForPaidOrder({
        order,
        paymentId: payment._id,
        commissionRate,
        session
      });

      await Notification.create(
        [
          {
            userId: order.userId,
            title: "Payment Successful",
            message: `Payment of ₹${order.totalAmount.toFixed(2)} confirmed for order ${order.orderNumber}.`,
            type: "PAYMENT",
            relatedId: String(order._id)
          }
        ],
        { session }
      );

      result = {
        payment: payment.toJSON(),
        order: order.toJSON(),
        earningsCount: earnings.length
      };
    });

    return result;
  } finally {
    await session.endSession();
  }
};

export const isSandboxAllowed = () => {
  return !isRazorpayConfigured() || process.env.ALLOW_SANDBOX_PAYMENT === "true";
};

/**
 * Sandbox/Test Mode payment completion when Razorpay gateway credentials are not yet configured.
 * Explicitly records gateway="SANDBOX" and clearly marks the record as a test-mode transaction.
 */
export const completeSandboxOrderPayment = async ({
  orderId,
  method = "SANDBOX_TEST",
  user
}) => {
  if (!isSandboxAllowed()) {
    throw new AppError("Sandbox payment is disabled when live Razorpay gateway is enforced.", 403);
  }

  const testSecret = "sandbox_internal_hmac_secret";
  const sandboxOrderId = `sandbox_order_${crypto.randomBytes(6).toString("hex")}`;
  const sandboxPaymentId = `sandbox_pay_${crypto.randomBytes(6).toString("hex")}`;
  const sandboxSig = crypto
    .createHmac("sha256", testSecret)
    .update(`${sandboxOrderId}|${sandboxPaymentId}`)
    .digest("hex");

  const verified = await verifyAndRecordRazorpayPayment({
    orderId,
    razorpayOrderId: sandboxOrderId,
    razorpayPaymentId: sandboxPaymentId,
    razorpaySignature: sandboxSig,
    method,
    user,
    secretOverride: testSecret
  });

  await Payment.findByIdAndUpdate(verified.payment.id, {
    $set: { gateway: "SANDBOX" }
  });
  verified.payment.gateway = "SANDBOX";
  verified.sandbox = true;

  return verified;
};

/**
 * Record failed or cancelled Razorpay checkout attempt cleanly.
 */
export const recordPaymentFailureOrCancellation = async ({
  orderId,
  razorpayOrderId = null,
  status = "FAILED",
  reason = "Payment failed or cancelled by user.",
  user
}) => {
  const normalizedStatus = status === "CANCELLED" ? "CANCELLED" : "FAILED";
  const order = await Order.findById(orderId);
  if (!order) {
    throw new AppError("Order not found.", 404);
  }

  if (user.role !== "ADMIN" && String(order.userId) !== String(user._id)) {
    throw new AppError("Access denied.", 403);
  }

  if (order.paymentStatus === "PAID") {
    throw new AppError("Completed payments cannot be marked as failed.", 409);
  }

  const payment = await Payment.findOneAndUpdate(
    { orderId: order._id },
    {
      $set: {
        userId: order.userId,
        gateway: "RAZORPAY",
        ...(razorpayOrderId ? { razorpayOrderId } : {}),
        amount: order.totalAmount,
        status: normalizedStatus,
        failureReason: String(reason).slice(0, 300)
      }
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  order.paymentStatus = "FAILED";
  order.paymentId = payment._id;
  await order.save();

  return { payment: payment.toJSON(), order: order.toJSON() };
};

/**
 * Issue a Razorpay refund (Admin only) and update Payment + Order records.
 */
export const refundRazorpayPayment = async ({
  paymentId,
  amount = null,
  reason = "Refund processed by Admin"
}) => {
  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new AppError("Payment record not found.", 404);
  }

  if (payment.status === "REFUNDED") {
    throw new AppError("This payment has already been refunded.", 409);
  }

  if (payment.status !== "PAID" || !payment.razorpayPaymentId) {
    throw new AppError("Only completed Razorpay payments can be refunded.", 400);
  }

  const client = getRazorpayClient();
  if (!client || !isRazorpayConfigured()) {
    throw new AppError(
      "Razorpay gateway is not configured to issue live refunds.",
      503
    );
  }

  const refundAmount = amount ? Math.min(payment.amount, Number(amount)) : payment.amount;
  const rzpRefund = await client.payments.refund(payment.razorpayPaymentId, {
    amount: Math.round(refundAmount * 100),
    notes: { reason: String(reason).slice(0, 200) }
  });

  payment.status = "REFUNDED";
  payment.refundId = rzpRefund.id;
  payment.refundAmount = refundAmount;
  payment.refundedAt = new Date();
  await payment.save();

  const order = await Order.findById(payment.orderId);
  if (order) {
    order.paymentStatus = "REFUNDED";
    await order.save();
  }

  return { payment: payment.toJSON(), refund: rzpRefund };
};
