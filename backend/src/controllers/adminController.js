import mongoose from "mongoose";
import { AppError } from "../middleware/errorMiddleware.js";
import { isGeminiConfigured } from "../config/gemini.js";
import {
  Notification,
  Order,
  Payment,
  Payout,
  PlatformConfig,
  Product,
  Quotation,
  RecommendationHistory,
  SellerEarning,
  User
} from "../models/index.js";
import { enrichProductsWithStock } from "./productController.js";
import { refundRazorpayPayment } from "../services/paymentService.js";
import crypto from "node:crypto";
import {
  adjustStock,
  getInventoryMovements,
  getInventoryOverview
} from "../services/inventoryService.js";
import {
  listAllOrders,
  updateOrderDeliveryByAdmin,
  updateOrderStatusByAdmin
} from "../services/orderService.js";
import { sendOrderStatusUpdatedEmail } from "../utils/emailService.js";

/**
 * Compute real-time sales analytics from MongoDB orders collection.
 */
const buildSalesAnalytics = async () => {
  const [ordersByStatus, monthlySales, topSellingProducts] = await Promise.all([
    Order.aggregate([
      {
        $group: {
          _id: "$status",
          orderCount: { $sum: 1 },
          totalAmount: { $sum: "$totalAmount" }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    Order.aggregate([
      { $match: { status: { $ne: "CANCELLED" } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          orderCount: { $sum: 1 },
          revenue: { $sum: "$totalAmount" }
        }
      },
      { $sort: { _id: 1 } }
    ]),
    Order.aggregate([
      { $match: { status: { $ne: "CANCELLED" } } },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.productId",
          productName: { $first: "$items.productName" },
          unitsSold: { $sum: "$items.quantity" },
          revenue: { $sum: "$items.totalPrice" }
        }
      },
      { $sort: { unitsSold: -1, revenue: -1 } },
      { $limit: 5 }
    ])
  ]);

  return {
    ordersByStatus: ordersByStatus.map((row) => ({
      status: row._id,
      orderCount: row.orderCount,
      totalAmount: Number(row.totalAmount.toFixed(2))
    })),
    monthlySales: monthlySales.map((row) => ({
      month: row._id,
      orderCount: row.orderCount,
      revenue: Number(row.revenue.toFixed(2))
    })),
    topSellingProducts: topSellingProducts.map((row) => ({
      productId: String(row._id),
      productName: row.productName,
      unitsSold: row.unitsSold,
      revenue: Number(row.revenue.toFixed(2))
    }))
  };
};

/**
 * GET /api/admin/dashboard
 * Retrieve live platform KPIs, low-stock alerts, recent orders, and sales analytics.
 */
export const getAdminDashboard = async (_req, res) => {
  const [
    totalUsers,
    totalBuyers,
    totalSellers,
    totalProducts,
    pendingProducts,
    approvedProducts,
    rejectedProducts,
    totalQuotations,
    pendingQuotations,
    approvedQuotations,
    totalOrders,
    pendingOrders,
    revenueAgg,
    pipelineAgg,
    commissionAgg,
    pendingPayoutAgg,
    platformConfig,
    lowStockOverview,
    recentOrderDocs,
    salesAnalytics
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: { $in: ["BUYER", "CUSTOMER"] } }),
    User.countDocuments({ role: "SELLER" }),
    Product.countDocuments({ isActive: true }),
    Product.countDocuments({ isActive: true, approvalStatus: "PENDING" }),
    Product.countDocuments({ isActive: true, approvalStatus: "APPROVED" }),
    Product.countDocuments({ isActive: true, approvalStatus: "REJECTED" }),
    Quotation.countDocuments(),
    Quotation.countDocuments({ status: { $in: ["DRAFT", "SENT", "REVISION_REQUESTED"] } }),
    Quotation.countDocuments({ status: "APPROVED" }),
    Order.countDocuments(),
    Order.countDocuments({ status: "PENDING" }),
    Order.aggregate([
      {
        $match: {
          status: { $ne: "CANCELLED" },
          $or: [{ paymentStatus: "PAID" }, { status: "DELIVERED" }]
        }
      },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]),
    Order.aggregate([
      { $match: { status: { $ne: "CANCELLED" } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]),
    SellerEarning.aggregate([
      { $group: { _id: null, total: { $sum: "$commissionAmount" } } }
    ]),
    SellerEarning.aggregate([
      { $match: { payoutStatus: { $in: ["PENDING", "REQUESTED"] } } },
      { $group: { _id: null, total: { $sum: "$netEarning" } } }
    ]),
    PlatformConfig.findOne({ key: "default" }),
    getInventoryOverview({ lowStockOnly: true }),
    Order.find()
      .populate("userId", "name email companyName")
      .sort({ createdAt: -1 })
      .limit(5),
    buildSalesAnalytics()
  ]);

  const revenue = Number((revenueAgg[0]?.total || 0).toFixed(2));
  const activeOrderValue = Number((pipelineAgg[0]?.total || 0).toFixed(2));
  const platformCommission = Number((commissionAgg[0]?.total || 0).toFixed(2));
  const pendingPayouts = Number((pendingPayoutAgg[0]?.total || 0).toFixed(2));
  const commissionRate = platformConfig?.commissionRate ?? (Number(process.env.PLATFORM_COMMISSION_RATE) || 0.1);
  const recentOrders = recentOrderDocs.map((o) => o.toJSON());

  const dashboard = {
    totalUsers,
    totalBuyers,
    totalSellers,
    totalCustomers: totalBuyers,
    totalProducts,
    pendingProducts,
    approvedProducts,
    rejectedProducts,
    totalQuotations,
    pendingQuotations,
    approvedQuotations,
    totalOrders,
    pendingOrders,
    revenue,
    activeOrderValue,
    platformCommission,
    pendingPayouts,
    commissionRate,
    lowStockCount: lowStockOverview.lowStockCount,
    lowStockProducts: lowStockOverview.items,
    recentOrders,
    salesAnalytics
  };

  res.status(200).json({
    success: true,
    ...dashboard,
    data: dashboard
  });
};

/**
 * GET /api/admin/analytics
 * Retrieve sales analytics aggregations.
 */
export const getAdminSalesAnalytics = async (_req, res) => {
  const salesAnalytics = await buildSalesAnalytics();

  res.status(200).json({
    success: true,
    salesAnalytics,
    data: salesAnalytics
  });
};

/**
 * GET /api/admin/inventory
 * Retrieve stock overview across all active products, including low-stock flags.
 */
export const getInventory = async (req, res) => {
  const lowStockOnly = req.query.lowStock === "true";
  const overview = await getInventoryOverview({ lowStockOnly });

  res.status(200).json({
    success: true,
    content: overview.items,
    ...overview,
    data: overview
  });
};

/**
 * GET /api/admin/inventory/low-stock
 * Retrieve products whose availableStock is at or below reorderLevel.
 */
export const getLowStockInventory = async (_req, res) => {
  const overview = await getInventoryOverview({ lowStockOnly: true });

  res.status(200).json({
    success: true,
    content: overview.items,
    ...overview,
    data: overview
  });
};

/**
 * PATCH /api/admin/inventory/:productId
 * Adjust stock (RESTOCK, DEDUCT, or ADJUSTMENT) and record an InventoryMovement.
 */
export const updateProductInventory = async (req, res) => {
  const { productId } = req.params;
  const { quantity, movementType = "RESTOCK", reorderLevel, note = "" } = req.body;

  const updated = await adjustStock({
    productId,
    quantity,
    movementType,
    reorderLevel,
    note
  });

  res.status(200).json({
    success: true,
    message: "Inventory updated successfully.",
    inventory: updated.toJSON(),
    data: updated.toJSON()
  });
};

/**
 * GET /api/admin/inventory/:productId/movements
 * View movement audit history for a specific product.
 */
export const getProductInventoryHistory = async (req, res) => {
  const { productId } = req.params;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));

  const history = await getInventoryMovements({ productId, page, limit });

  res.status(200).json({
    success: true,
    ...history,
    data: history
  });
};

/**
 * GET /api/admin/orders
 * List all corporate orders for admin management.
 */
export const getAllAdminOrders = async (req, res) => {
  const orders = await listAllOrders({ status: req.query.status });

  res.status(200).json({
    success: true,
    content: orders,
    orders,
    data: {
      orders
    }
  });
};

/**
 * PATCH /api/admin/orders/:id/status | PUT /api/admin/orders/:id/status
 * Update an order's fulfillment status (Admin only) and email customer.
 */
export const updateAdminOrderStatus = async (req, res) => {
  const order = await updateOrderStatusByAdmin({
    orderId: req.params.id,
    nextStatus: req.body.status
  });

  const orderJson = order.toJSON();

  // Best-effort email notification to customer
  const customer = await User.findById(order.userId);
  await sendOrderStatusUpdatedEmail({ user: customer, order: orderJson });

  res.status(200).json({
    success: true,
    message: `Order status updated to ${orderJson.status}.`,
    order: orderJson,
    data: orderJson
  });
};

/**
 * PATCH /api/admin/orders/:id/delivery
 * Update an order's delivery address, courier, tracking number, date, or notes.
 */
export const updateAdminOrderDelivery = async (req, res) => {
  const order = await updateOrderDeliveryByAdmin({
    orderId: req.params.id,
    deliveryAddress: req.body.deliveryAddress,
    deliveryDate: req.body.deliveryDate,
    courierName: req.body.courierName,
    trackingNumber: req.body.trackingNumber,
    deliveryNotes: req.body.deliveryNotes
  });

  const orderJson = order.toJSON();
  res.status(200).json({
    success: true,
    message: "Order delivery details updated.",
    order: orderJson,
    data: orderJson
  });
};

/* ---------------- USER MANAGEMENT ---------------- */

export const getAdminUsers = async (req, res) => {
  const filter = {};
  if (req.query.role) {
    const r = String(req.query.role).toUpperCase();
    filter.role = r === "BUYER" ? { $in: ["BUYER", "CUSTOMER"] } : r;
  }
  if (req.query.search && req.query.search.trim()) {
    const regex = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: regex }, { email: regex }, { businessName: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 });
  const mapped = users.map((u) => u.toJSON());

  res.status(200).json({
    success: true,
    users: mapped,
    content: mapped,
    data: { users: mapped }
  });
};

export const updateUserAccountStatus = async (req, res) => {
  const { id } = req.params;
  if (String(id) === String(req.user._id)) {
    throw new AppError("You cannot deactivate your own admin account.", 400);
  }

  const user = await User.findById(id);
  if (!user) {
    throw new AppError("User not found.", 404);
  }

  user.isActive = req.body.isActive === true || req.body.isActive === "true";
  await user.save();

  res.status(200).json({
    success: true,
    message: `User account ${user.isActive ? "activated" : "deactivated"}.`,
    user: user.toJSON(),
    data: user.toJSON()
  });
};

/* ---------------- PRODUCT APPROVAL WORKFLOW ---------------- */

export const getAdminProducts = async (req, res) => {
  const filter = {};
  if (req.query.includeInactive !== "true") {
    filter.isActive = true;
  }
  if (req.query.approvalStatus) {
    filter.approvalStatus = String(req.query.approvalStatus).toUpperCase();
  }
  if (req.query.search && req.query.search.trim()) {
    const regex = new RegExp(req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: regex }, { category: regex }, { sellerName: regex }];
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

export const getPendingProducts = async (req, res) => {
  req.query.approvalStatus = "PENDING";
  return getAdminProducts(req, res);
};

export const approveSellerProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  if (product.sellerId) {
    const seller = await User.findById(product.sellerId);
    if (seller && seller.sellerStatus && seller.sellerStatus !== "APPROVED") {
      throw new AppError(
        `Seller "${seller.businessName || seller.name}" must be approved before publishing their products (current status: ${seller.sellerStatus}).`,
        400
      );
    }
  }

  product.approvalStatus = "APPROVED";
  product.rejectionReason = "";
  product.approvedBy = req.user._id;
  product.approvedAt = new Date();
  await product.save();

  if (product.sellerId) {
    await Notification.create({
      userId: product.sellerId,
      title: "Product Approved",
      message: `Your product "${product.name}" has been approved and is now live on the storefront.`,
      type: "PRODUCT_APPROVAL",
      relatedId: String(product._id)
    });
  }

  const [enriched] = await enrichProductsWithStock([product]);
  res.status(200).json({
    success: true,
    message: "Product approved and published to storefront.",
    product: enriched,
    data: enriched
  });
};

export const rejectSellerProduct = async (req, res) => {
  const reason = String(req.body.rejectionReason || req.body.reason || "").trim();
  if (!reason) {
    throw new AppError("A rejection reason is required when rejecting a seller product.", 400);
  }

  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError("Product not found.", 404);
  }

  product.approvalStatus = "REJECTED";
  product.rejectionReason = reason;
  product.approvedBy = req.user._id;
  product.approvedAt = null;
  await product.save();

  if (product.sellerId) {
    await Notification.create({
      userId: product.sellerId,
      title: "Product Rejected",
      message: `Your product "${product.name}" was rejected: ${reason}`,
      type: "PRODUCT_APPROVAL",
      relatedId: String(product._id)
    });
  }

  const [enriched] = await enrichProductsWithStock([product]);
  res.status(200).json({
    success: true,
    message: "Product rejected with reason saved.",
    product: enriched,
    data: enriched
  });
};

/* ---------------- PAYMENTS & REFUNDS ---------------- */

export const getAdminPayments = async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status).toUpperCase() } : {};
  const docs = await Payment.find(filter)
    .populate("orderId", "orderNumber status paymentStatus totalAmount")
    .populate("userId", "name email")
    .sort({ createdAt: -1 });

  const payments = docs.map((p) => p.toJSON());

  res.status(200).json({
    success: true,
    payments,
    content: payments,
    data: { payments }
  });
};

export const refundAdminPayment = async (req, res) => {
  const { amount = null, reason = "Refund issued by Admin" } = req.body;
  const result = await refundRazorpayPayment({
    paymentId: req.params.id,
    amount,
    reason
  });

  res.status(200).json({
    success: true,
    message: "Payment refunded successfully.",
    ...result,
    data: result
  });
};

/* ---------------- SELLER EARNINGS & MANUAL PAYOUTS ---------------- */

export const getAdminSellerEarnings = async (_req, res) => {
  const [earningsDocs, sellers] = await Promise.all([
    SellerEarning.find()
      .populate("sellerId", "name email businessName payoutDetails")
      .populate("orderId", "orderNumber status createdAt")
      .sort({ createdAt: -1 }),
    User.find({ role: "SELLER" }).select("name email businessName payoutDetails")
  ]);

  const sellerMap = new Map(
    sellers.map((s) => [
      String(s._id),
      {
        sellerId: String(s._id),
        sellerName: s.businessName || s.name,
        sellerEmail: s.email,
        payoutDetails: s.payoutDetails || {},
        grossSales: 0,
        platformCommission: 0,
        netEarnings: 0,
        pendingBalance: 0,
        requestedBalance: 0,
        paidBalance: 0
      }
    ])
  );

  for (const row of earningsDocs) {
    const sid = String(row.sellerId?._id || row.sellerId);
    if (!sellerMap.has(sid)) {
      sellerMap.set(sid, {
        sellerId: sid,
        sellerName: row.sellerId?.businessName || row.sellerId?.name || "Seller",
        sellerEmail: row.sellerId?.email || "",
        payoutDetails: row.sellerId?.payoutDetails || {},
        grossSales: 0,
        platformCommission: 0,
        netEarnings: 0,
        pendingBalance: 0,
        requestedBalance: 0,
        paidBalance: 0
      });
    }
    const bucket = sellerMap.get(sid);
    bucket.grossSales = Number((bucket.grossSales + row.grossAmount).toFixed(2));
    bucket.platformCommission = Number((bucket.platformCommission + row.commissionAmount).toFixed(2));
    bucket.netEarnings = Number((bucket.netEarnings + row.netEarning).toFixed(2));
    if (row.payoutStatus === "PENDING") bucket.pendingBalance = Number((bucket.pendingBalance + row.netEarning).toFixed(2));
    else if (row.payoutStatus === "REQUESTED") bucket.requestedBalance = Number((bucket.requestedBalance + row.netEarning).toFixed(2));
    else if (row.payoutStatus === "PAID") bucket.paidBalance = Number((bucket.paidBalance + row.netEarning).toFixed(2));
  }

  const earnings = earningsDocs.map((e) => e.toJSON());
  const sellerSummaries = Array.from(sellerMap.values());

  res.status(200).json({
    success: true,
    earnings,
    sellerSummaries,
    content: earnings,
    data: { earnings, sellerSummaries }
  });
};

export const getAdminPayouts = async (req, res) => {
  const filter = req.query.status ? { status: String(req.query.status).toUpperCase() } : {};
  const docs = await Payout.find(filter)
    .populate("sellerId", "name email businessName payoutDetails")
    .sort({ createdAt: -1 });

  const payouts = docs.map((p) => p.toJSON());

  res.status(200).json({
    success: true,
    payouts,
    content: payouts,
    data: { payouts }
  });
};

export const markPayoutAsPaid = async (req, res) => {
  const transferReference = String(req.body.transferReference || "").trim();
  const { paymentMode = "BANK_TRANSFER", notes = "" } = req.body;

  if (!transferReference) {
    throw new AppError(
      "A non-empty transferReference (UTR/NEFT/UPI reference) is required to mark payout as paid.",
      400
    );
  }

  const session = await mongoose.startSession();
  try {
    let updatedPayout;

    await session.withTransaction(async () => {
      const payout = await Payout.findById(req.params.id).session(session);
      if (!payout) {
        throw new AppError("Payout request not found.", 404);
      }

      if (payout.status === "PAID") {
        throw new AppError("Duplicate payout rejected: this payout is already marked as PAID.", 409);
      }
      if (payout.status === "REJECTED") {
        throw new AppError("Rejected payout requests cannot be marked as paid.", 400);
      }

      payout.status = "PAID";
      payout.transferReference = transferReference;
      payout.paymentMode = String(paymentMode).toUpperCase();
      if (notes) payout.notes = String(notes).trim();
      payout.processedBy = req.user._id;
      payout.paidAt = new Date();
      await payout.save({ session });

      if (payout.earningIds?.length) {
        await SellerEarning.updateMany(
          { _id: { $in: payout.earningIds } },
          { $set: { payoutStatus: "PAID", payoutId: payout._id } },
          { session }
        );
      }

      await Notification.create(
        [
          {
            userId: payout.sellerId,
            title: "Payout Completed",
            message: `Payout ${payout.payoutNumber} of ₹${payout.amount.toFixed(2)} marked paid (Ref: ${transferReference}).`,
            type: "PAYOUT",
            relatedId: String(payout._id)
          }
        ],
        { session }
      );

      updatedPayout = payout;
    });

    res.status(200).json({
      success: true,
      message: "Payout marked as PAID with recorded manual transfer reference.",
      payout: updatedPayout.toJSON(),
      data: updatedPayout.toJSON()
    });
  } finally {
    await session.endSession();
  }
};

export const rejectPayoutRequest = async (req, res) => {
  const reason = String(req.body.notes || req.body.reason || "Rejected by Admin").trim();
  const session = await mongoose.startSession();

  try {
    let updatedPayout;

    await session.withTransaction(async () => {
      const payout = await Payout.findById(req.params.id).session(session);
      if (!payout) {
        throw new AppError("Payout request not found.", 404);
      }
      if (payout.status !== "REQUESTED") {
        throw new AppError(`Only REQUESTED payouts can be rejected (current status: ${payout.status}).`, 400);
      }

      payout.status = "REJECTED";
      payout.notes = reason;
      payout.processedBy = req.user._id;
      await payout.save({ session });

      if (payout.earningIds?.length) {
        await SellerEarning.updateMany(
          { _id: { $in: payout.earningIds }, payoutStatus: "REQUESTED" },
          { $set: { payoutStatus: "PENDING", payoutId: null } },
          { session }
        );
      }

      await Notification.create(
        [
          {
            userId: payout.sellerId,
            title: "Payout Request Rejected",
            message: `Payout ${payout.payoutNumber} was rejected: ${reason}. Earnings returned to pending balance.`,
            type: "PAYOUT",
            relatedId: String(payout._id)
          }
        ],
        { session }
      );

      updatedPayout = payout;
    });

    res.status(200).json({
      success: true,
      message: "Payout rejected and earnings restored to seller pending balance.",
      payout: updatedPayout.toJSON(),
      data: updatedPayout.toJSON()
    });
  } finally {
    await session.endSession();
  }
};

export const createDirectManualPayout = async (req, res) => {
  const { sellerId, transferReference, paymentMode = "BANK_TRANSFER", notes = "" } = req.body;
  const cleanRef = String(transferReference || "").trim();
  if (!cleanRef) {
    throw new AppError("transferReference is required to record a manual payout.", 400);
  }

  const session = await mongoose.startSession();
  try {
    let createdPayout;

    await session.withTransaction(async () => {
      const pendingEarnings = await SellerEarning.find({
        sellerId,
        payoutStatus: "PENDING"
      }).session(session);

      if (!pendingEarnings.length) {
        throw new AppError("No unpaid pending earnings found for this seller.", 400);
      }

      const amount = Number(
        pendingEarnings.reduce((sum, e) => sum + (Number(e.netEarning) || 0), 0).toFixed(2)
      );
      const earningIds = pendingEarnings.map((e) => e._id);
      const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();

      const [payout] = await Payout.create(
        [
          {
            payoutNumber: `PAY-${datePart}-${randomPart}`,
            sellerId,
            earningIds,
            amount,
            status: "PAID",
            paymentMode: String(paymentMode).toUpperCase(),
            transferReference: cleanRef,
            notes: String(notes).trim(),
            processedBy: req.user._id,
            paidAt: new Date()
          }
        ],
        { session }
      );

      await SellerEarning.updateMany(
        { _id: { $in: earningIds }, payoutStatus: "PENDING" },
        { $set: { payoutStatus: "PAID", payoutId: payout._id } },
        { session }
      );

      createdPayout = payout;
    });

    res.status(201).json({
      success: true,
      message: "Manual seller payout recorded as PAID.",
      payout: createdPayout.toJSON(),
      data: createdPayout.toJSON()
    });
  } finally {
    await session.endSession();
  }
};

/* ---------------- PLATFORM COMMISSION SETTINGS ---------------- */

export const getPlatformSettings = async (_req, res) => {
  let config = await PlatformConfig.findOne({ key: "default" });
  if (!config) {
    config = await PlatformConfig.create({
      key: "default",
      commissionRate: Number(process.env.PLATFORM_COMMISSION_RATE) || 0.1,
      gstRate: Number(process.env.GST_RATE) || 0.18
    });
  }

  res.status(200).json({
    success: true,
    settings: config.toJSON(),
    data: config.toJSON()
  });
};

export const updatePlatformSettings = async (req, res) => {
  const { commissionRate, gstRate } = req.body;
  const update = { updatedBy: req.user._id };

  if (commissionRate !== undefined) {
    const rate = Number(commissionRate);
    if (Number.isNaN(rate) || rate < 0 || rate > 0.5) {
      throw new AppError("commissionRate must be between 0 and 0.5 (0% to 50%).", 400);
    }
    update.commissionRate = rate;
  }

  if (gstRate !== undefined) {
    const gst = Number(gstRate);
    if (Number.isNaN(gst) || gst < 0 || gst > 0.5) {
      throw new AppError("gstRate must be between 0 and 0.5.", 400);
    }
    update.gstRate = gst;
  }

  const config = await PlatformConfig.findOneAndUpdate(
    { key: "default" },
    { $set: update },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  res.status(200).json({
    success: true,
    message: "Platform commission settings updated.",
    settings: config.toJSON(),
    data: config.toJSON()
  });
};

/* ---------------- SELLER REGISTRATION APPROVAL ---------------- */

export const getSellerApplications = async (req, res) => {
  const filter = { role: "SELLER" };
  if (req.query.sellerStatus) {
    filter.sellerStatus = String(req.query.sellerStatus).toUpperCase();
  }

  const sellers = await User.find(filter).sort({ createdAt: -1 });
  const mapped = sellers.map((s) => s.toJSON());

  res.status(200).json({
    success: true,
    sellers: mapped,
    content: mapped,
    data: { sellers: mapped }
  });
};

export const approveSellerApplication = async (req, res) => {
  const seller = await User.findOne({ _id: req.params.id, role: "SELLER" });
  if (!seller) {
    throw new AppError("Seller account not found.", 404);
  }

  seller.sellerStatus = "APPROVED";
  seller.sellerRejectionReason = "";
  seller.sellerApprovedAt = new Date();
  seller.isActive = true;
  await seller.save();

  await Notification.create({
    userId: seller._id,
    title: "Seller Application Approved",
    message: "Your seller store has been approved by Admin. Submitted products can now be published.",
    type: "SYSTEM",
    relatedId: String(seller._id)
  });

  res.status(200).json({
    success: true,
    message: "Seller application approved.",
    seller: seller.toJSON(),
    data: seller.toJSON()
  });
};

export const rejectSellerApplication = async (req, res) => {
  const reason = String(req.body.reason || req.body.sellerRejectionReason || "").trim() || "Incomplete seller verification details.";
  const seller = await User.findOne({ _id: req.params.id, role: "SELLER" });
  if (!seller) {
    throw new AppError("Seller account not found.", 404);
  }

  seller.sellerStatus = "REJECTED";
  seller.sellerRejectionReason = reason;
  await seller.save();

  await Notification.create({
    userId: seller._id,
    title: "Seller Application Rejected",
    message: `Your seller registration requires attention: ${reason}`,
    type: "SYSTEM",
    relatedId: String(seller._id)
  });

  res.status(200).json({
    success: true,
    message: "Seller application rejected.",
    seller: seller.toJSON(),
    data: seller.toJSON()
  });
};

/* ---------------- AI ACTIVITY MONITORING ---------------- */

export const getAdminAiActivity = async (_req, res) => {
  const [totalRecommendations, recentLogs] = await Promise.all([
    RecommendationHistory.countDocuments(),
    RecommendationHistory.find()
      .populate("userId", "name email role")
      .sort({ createdAt: -1 })
      .limit(25)
  ]);

  const logs = recentLogs.map((row) => row.toJSON());
  const providerCounts = logs.reduce((acc, item) => {
    const src = item.source || "FALLBACK";
    acc[src] = (acc[src] || 0) + 1;
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    geminiConfigured: isGeminiConfigured(),
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    totalRecommendations,
    providerCounts,
    logs,
    data: {
      geminiConfigured: isGeminiConfigured(),
      totalRecommendations,
      providerCounts,
      logs
    }
  });
};
