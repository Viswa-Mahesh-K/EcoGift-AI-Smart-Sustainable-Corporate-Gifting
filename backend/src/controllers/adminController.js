import { Order, Product, Quotation, User } from "../models/index.js";
import {
  adjustStock,
  getInventoryMovements,
  getInventoryOverview
} from "../services/inventoryService.js";
import {
  listAllOrders,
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
    totalCustomers,
    totalProducts,
    totalQuotations,
    pendingQuotations,
    approvedQuotations,
    totalOrders,
    pendingOrders,
    revenueAgg,
    pipelineAgg,
    lowStockOverview,
    recentOrderDocs,
    salesAnalytics
  ] = await Promise.all([
    User.countDocuments({ role: "CUSTOMER" }),
    Product.countDocuments({ isActive: true }),
    Quotation.countDocuments(),
    Quotation.countDocuments({ status: { $in: ["DRAFT", "SENT", "REVISION_REQUESTED"] } }),
    Quotation.countDocuments({ status: "APPROVED" }),
    Order.countDocuments(),
    Order.countDocuments({ status: "PENDING" }),
    Order.aggregate([
      { $match: { status: "DELIVERED" } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]),
    Order.aggregate([
      { $match: { status: { $ne: "CANCELLED" } } },
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]),
    getInventoryOverview({ lowStockOnly: true }),
    Order.find().sort({ createdAt: -1 }).limit(5),
    buildSalesAnalytics()
  ]);

  const revenue = Number((revenueAgg[0]?.total || 0).toFixed(2));
  const activeOrderValue = Number((pipelineAgg[0]?.total || 0).toFixed(2));
  const recentOrders = recentOrderDocs.map((o) => o.toJSON());

  const dashboard = {
    totalCustomers,
    totalProducts,
    totalQuotations,
    pendingQuotations,
    approvedQuotations,
    totalOrders,
    pendingOrders,
    revenue,
    activeOrderValue,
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
