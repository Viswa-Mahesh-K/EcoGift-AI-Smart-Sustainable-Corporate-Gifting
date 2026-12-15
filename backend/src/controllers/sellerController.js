import crypto from "node:crypto";
import mongoose from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import {
  Notification,
  Order,
  Payout,
  Product,
  SellerEarning,
  User
} from "../models/index.js";
import { enrichProductsWithStock } from "./productController.js";
import { updateOrderDeliveryByAdmin, updateOrderStatusByAdmin } from "../services/orderService.js";
import {
  buildSellerGrowthAdvisor,
  generateSellerProductStory
} from "../services/sellerAiService.js";

const round2 = (value) => Number((Number(value) || 0).toFixed(2));

const generatePayoutNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `PAY-${datePart}-${randomPart}`;
};

const summarizeSellerEarnings = (earnings) => {
  let totalGrossSales = 0;
  let totalCommission = 0;
  let totalNetEarnings = 0;
  let pendingBalance = 0;
  let requestedBalance = 0;
  let paidBalance = 0;
  let totalUnitsSold = 0;

  for (const row of earnings) {
    totalGrossSales += Number(row.grossAmount) || 0;
    totalCommission += Number(row.commissionAmount) || 0;
    totalNetEarnings += Number(row.netEarning) || 0;
    totalUnitsSold += Number(row.quantity) || 0;
    if (row.payoutStatus === "PENDING") pendingBalance += Number(row.netEarning) || 0;
    else if (row.payoutStatus === "REQUESTED") requestedBalance += Number(row.netEarning) || 0;
    else if (row.payoutStatus === "PAID") paidBalance += Number(row.netEarning) || 0;
  }

  return {
    totalGrossSales: round2(totalGrossSales),
    totalCommission: round2(totalCommission),
    totalNetEarnings: round2(totalNetEarnings),
    pendingBalance: round2(pendingBalance),
    requestedBalance: round2(requestedBalance),
    paidBalance: round2(paidBalance),
    totalUnitsSold
  };
};

/**
 * GET /api/seller/dashboard
 * Overview metrics for authenticated seller.
 */
export const getSellerDashboard = async (req, res) => {
  const sellerId = req.user._id;

  const [
    totalProducts,
    pendingProducts,
    approvedProducts,
    rejectedProducts,
    sellerOrders,
    earnings,
    payouts
  ] = await Promise.all([
    Product.countDocuments({ sellerId, isActive: true }),
    Product.countDocuments({ sellerId, isActive: true, approvalStatus: "PENDING" }),
    Product.countDocuments({ sellerId, isActive: true, approvalStatus: "APPROVED" }),
    Product.countDocuments({ sellerId, isActive: true, approvalStatus: "REJECTED" }),
    Order.find({ "items.sellerId": sellerId }).sort({ createdAt: -1 }).limit(10),
    SellerEarning.find({ sellerId }).sort({ createdAt: -1 }),
    Payout.find({ sellerId }).sort({ createdAt: -1 }).limit(10)
  ]);

  const earningSummary = summarizeSellerEarnings(earnings);
  const recentOrders = sellerOrders.map((orderDoc) => {
    const json = orderDoc.toJSON();
    const sellerItems = json.items.filter((i) => String(i.sellerId) === String(sellerId));
    const sellerSubtotal = round2(sellerItems.reduce((sum, i) => sum + (Number(i.totalPrice) || 0), 0));
    return {
      ...json,
      items: sellerItems,
      sellerSubtotal
    };
  });

  const dashboard = {
    totalProducts,
    pendingProducts,
    approvedProducts,
    rejectedProducts,
    totalOrders: await Order.countDocuments({ "items.sellerId": sellerId }),
    ...earningSummary,
    recentOrders,
    recentEarnings: earnings.slice(0, 10).map((e) => e.toJSON()),
    recentPayouts: payouts.map((p) => p.toJSON())
  };

  res.status(200).json({
    success: true,
    ...dashboard,
    data: dashboard
  });
};

/**
 * GET /api/seller/profile
 */
export const getSellerProfile = async (req, res) => {
  const userJson = req.user.toJSON();
  res.status(200).json({
    success: true,
    profile: userJson,
    data: userJson
  });
};

/**
 * PUT /api/seller/profile
 */
export const updateSellerProfile = async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError("Seller account not found.", 404);

  const { name, phone, businessName, gstin, payoutDetails } = req.body;
  if (typeof name === "string" && name.trim()) user.name = name.trim();
  if (typeof phone === "string") user.phone = phone.trim();
  if (typeof businessName === "string") user.businessName = businessName.trim();
  if (typeof gstin === "string") user.gstin = gstin.trim().toUpperCase();
  if (payoutDetails && typeof payoutDetails === "object") {
    user.payoutDetails = {
      accountHolderName: String(payoutDetails.accountHolderName ?? user.payoutDetails?.accountHolderName ?? "").trim(),
      bankName: String(payoutDetails.bankName ?? user.payoutDetails?.bankName ?? "").trim(),
      accountNumber: String(payoutDetails.accountNumber ?? user.payoutDetails?.accountNumber ?? "").trim(),
      ifscCode: String(payoutDetails.ifscCode ?? user.payoutDetails?.ifscCode ?? "").trim().toUpperCase(),
      upiId: String(payoutDetails.upiId ?? user.payoutDetails?.upiId ?? "").trim()
    };
  }

  await user.save();
  const userJson = user.toJSON();

  res.status(200).json({
    success: true,
    message: "Seller profile updated.",
    profile: userJson,
    user: userJson,
    data: userJson
  });
};

/**
 * GET /api/seller/products
 * Retrieve all products belonging to the authenticated seller (any approvalStatus).
 */
export const getSellerProducts = async (req, res) => {
  const sellerId = req.user._id;
  const filter = { sellerId, isActive: true };
  if (req.query.approvalStatus) {
    filter.approvalStatus = String(req.query.approvalStatus).toUpperCase();
  }

  const products = await Product.find(filter).sort({ createdAt: -1 });
  const enriched = await enrichProductsWithStock(products);

  res.status(200).json({
    success: true,
    products: enriched,
    content: enriched,
    data: { products: enriched }
  });
};

/**
 * GET /api/seller/products/:id
 */
export const getSellerProductById = async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, sellerId: req.user._id });
  if (!product) {
    throw new AppError("Seller product not found.", 404);
  }
  const [enriched] = await enrichProductsWithStock([product]);

  res.status(200).json({
    success: true,
    product: enriched,
    data: enriched
  });
};

/**
 * GET /api/seller/orders
 * Retrieve orders containing items sold by the authenticated seller.
 */
export const getSellerOrders = async (req, res) => {
  const sellerId = req.user._id;
  const filter = { "items.sellerId": sellerId };
  if (req.query.status) {
    filter.status = String(req.query.status).toUpperCase();
  }

  const orders = await Order.find(filter).sort({ createdAt: -1 });
  const mapped = orders.map((orderDoc) => {
    const json = orderDoc.toJSON();
    const sellerItems = json.items.filter((item) => String(item.sellerId) === String(sellerId));
    const sellerSubtotal = round2(sellerItems.reduce((sum, i) => sum + (Number(i.totalPrice) || 0), 0));
    return {
      ...json,
      items: sellerItems,
      sellerSubtotal
    };
  });

  res.status(200).json({
    success: true,
    orders: mapped,
    content: mapped,
    data: { orders: mapped }
  });
};

/**
 * PATCH /api/seller/orders/:id/status
 * Seller updates fulfillment status (PROCESSING / SHIPPED) for orders containing their items.
 */
export const updateSellerOrderStatus = async (req, res) => {
  const sellerId = req.user._id;
  const nextStatus = String(req.body.status || "").toUpperCase();
  const allowedSellerStatuses = ["CONFIRMED", "PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "CANCELLED"];

  if (!allowedSellerStatuses.includes(nextStatus)) {
    throw new AppError(
      `Sellers may update fulfillment status to: ${allowedSellerStatuses.join(", ")}.`,
      400
    );
  }

  const existing = await Order.findOne({ _id: req.params.id, "items.sellerId": sellerId });
  if (!existing) {
    throw new AppError("Order not found for your seller products.", 404);
  }

  if (["SHIPPED", "OUT_FOR_DELIVERY"].includes(nextStatus) && existing.paymentStatus !== "PAID" && !existing.quotationId) {
    throw new AppError("Cannot dispatch unpaid direct orders.", 400);
  }

  const updated = await updateOrderStatusByAdmin({
    orderId: req.params.id,
    nextStatus
  });

  if (req.body.courierName || req.body.trackingNumber || req.body.deliveryDate || req.body.deliveryNotes) {
    await updateOrderDeliveryByAdmin({
      orderId: req.params.id,
      courierName: req.body.courierName,
      trackingNumber: req.body.trackingNumber,
      deliveryDate: req.body.deliveryDate,
      deliveryNotes: req.body.deliveryNotes
    });
  }

  await Notification.create({
    userId: updated.userId,
    title: "Order Fulfillment Updated",
    message: `Your order ${updated.orderNumber} is now ${updated.status}.`,
    type: "ORDER",
    relatedId: String(updated._id)
  });

  const refreshed = await Order.findById(req.params.id);
  res.status(200).json({
    success: true,
    message: `Order status updated to ${refreshed.status}.`,
    order: refreshed.toJSON(),
    data: refreshed.toJSON()
  });
};

/**
 * PATCH /api/seller/orders/:id/delivery
 * Seller updates dispatch courier, tracking number, and estimated delivery date.
 */
export const updateSellerOrderDelivery = async (req, res) => {
  const sellerId = req.user._id;
  const existing = await Order.findOne({ _id: req.params.id, "items.sellerId": sellerId });
  if (!existing) {
    throw new AppError("Order not found for your seller products.", 404);
  }

  const updated = await updateOrderDeliveryByAdmin({
    orderId: req.params.id,
    courierName: req.body.courierName,
    trackingNumber: req.body.trackingNumber,
    deliveryDate: req.body.deliveryDate,
    deliveryNotes: req.body.deliveryNotes
  });

  res.status(200).json({
    success: true,
    message: "Dispatch & delivery details updated.",
    order: updated.toJSON(),
    data: updated.toJSON()
  });
};

/**
 * GET /api/seller/earnings
 */
export const getSellerEarnings = async (req, res) => {
  const earningsDocs = await SellerEarning.find({ sellerId: req.user._id })
    .populate("orderId", "orderNumber status paymentStatus createdAt")
    .sort({ createdAt: -1 });

  const earnings = earningsDocs.map((e) => e.toJSON());
  const summary = summarizeSellerEarnings(earnings);

  res.status(200).json({
    success: true,
    summary,
    earnings,
    content: earnings,
    data: { summary, earnings }
  });
};

/**
 * GET /api/seller/payouts
 */
export const getSellerPayouts = async (req, res) => {
  const payoutsDocs = await Payout.find({ sellerId: req.user._id }).sort({ createdAt: -1 });
  const payouts = payoutsDocs.map((p) => p.toJSON());

  res.status(200).json({
    success: true,
    payouts,
    content: payouts,
    data: { payouts }
  });
};

/**
 * POST /api/seller/payouts/request
 * Request a manual payout from Admin for all currently PENDING SellerEarning rows.
 */
export const requestSellerPayout = async (req, res) => {
  const sellerId = req.user._id;
  const { paymentMode = "BANK_TRANSFER", notes = "" } = req.body;

  const session = await mongoose.startSession();
  try {
    let createdPayout;

    await session.withTransaction(async () => {
      const pendingEarnings = await SellerEarning.find({
        sellerId,
        payoutStatus: "PENDING"
      }).session(session);

      if (!pendingEarnings.length) {
        throw new AppError("No pending earnings available to request payout.", 400);
      }

      const amount = round2(
        pendingEarnings.reduce((sum, e) => sum + (Number(e.netEarning) || 0), 0)
      );
      if (amount <= 0) {
        throw new AppError("Pending payout balance must be greater than zero.", 400);
      }

      const earningIds = pendingEarnings.map((e) => e._id);

      const [payout] = await Payout.create(
        [
          {
            payoutNumber: generatePayoutNumber(),
            sellerId,
            earningIds,
            amount,
            status: "REQUESTED",
            paymentMode: String(paymentMode).toUpperCase(),
            notes: String(notes).trim()
          }
        ],
        { session }
      );

      await SellerEarning.updateMany(
        { _id: { $in: earningIds }, payoutStatus: "PENDING" },
        { $set: { payoutStatus: "REQUESTED", payoutId: payout._id } },
        { session }
      );

      createdPayout = payout;
    });

    const json = createdPayout.toJSON();
    res.status(201).json({
      success: true,
      message: "Payout request submitted for Admin review.",
      payout: json,
      data: json
    });
  } finally {
    await session.endSession();
  }
};

/**
 * POST /api/seller/ai/story
 * Feature 11: AI Product Story, Marketing Caption, SEO Keywords & Highlights Generator.
 */
export const createSellerAiStory = async (req, res) => {
  const result = await generateSellerProductStory(req.body);
  res.status(200).json({
    success: true,
    ...result,
    data: result
  });
};

/**
 * GET /api/seller/growth-advisor
 * Feature 14: AI Seller Growth Advisor grounded in real Seller MongoDB performance metrics.
 */
export const getSellerGrowthAdvisor = async (req, res) => {
  const report = await buildSellerGrowthAdvisor(req.user._id);
  res.status(200).json({
    success: true,
    ...report,
    data: report
  });
};
