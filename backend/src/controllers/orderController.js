import { Company, User } from "../models/index.js";
import {
  cancelCustomerOrder,
  createDirectOrder,
  createOrderFromQuotation,
  getOrderDetails,
  listCustomerOrders
} from "../services/orderService.js";
import { sendOrderPlacedEmail } from "../utils/emailService.js";
import { generateOrderInvoicePDF } from "../utils/generatePDF.js";

/**
 * POST /api/orders
 * Place a bulk order strictly from an approved quotation.
 */
export const placeOrder = async (req, res) => {
  const { quotationId, deliveryAddress, deliveryDate = null } = req.body;

  const order = await createOrderFromQuotation({
    user: req.user,
    quotationId,
    deliveryAddress,
    deliveryDate
  });

  const orderJson = order.toJSON();
  await sendOrderPlacedEmail({ user: req.user, order: orderJson });

  res.status(201).json({
    success: true,
    message: "Bulk order placed successfully.",
    order: orderJson,
    data: orderJson
  });
};

/**
 * POST /api/orders/checkout
 * Direct buyer checkout from cart items with stock reservation and Razorpay/order creation.
 */
export const checkoutDirectOrder = async (req, res) => {
  const {
    items,
    deliveryAddress,
    deliveryDate = null,
    paymentMethod = "RAZORPAY",
    isScheduled = false,
    occasion = "",
    recipientName = "",
    giftNote = "",
    giftCustomizationId = null
  } = req.body;

  const order = await createDirectOrder({
    user: req.user,
    items,
    deliveryAddress,
    deliveryDate,
    paymentMethod,
    isScheduled,
    occasion,
    recipientName,
    giftNote,
    giftCustomizationId
  });

  const orderJson = order.toJSON();
  await sendOrderPlacedEmail({ user: req.user, order: orderJson });

  res.status(201).json({
    success: true,
    message: "Order created successfully. Complete payment to confirm.",
    order: orderJson,
    data: orderJson
  });
};

/**
 * GET /api/orders/my | GET /api/orders/my-orders
 * List orders placed by the authenticated customer.
 */
export const getMyOrders = async (req, res) => {
  const orders = await listCustomerOrders(req.user._id);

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
 * GET /api/orders/:id
 * Retrieve full order details (owner or ADMIN).
 */
export const getOrderById = async (req, res) => {
  const order = await getOrderDetails({
    orderId: req.params.id,
    user: req.user
  });

  const orderJson = order.toJSON();
  res.status(200).json({
    success: true,
    order: orderJson,
    data: orderJson
  });
};

/**
 * GET /api/orders/:id/track
 * Track order status and milestone timeline.
 */
export const trackOrder = async (req, res) => {
  const order = await getOrderDetails({
    orderId: req.params.id,
    user: req.user
  });

  const orderJson = order.toJSON();
  const tracking = {
    orderId: orderJson.id,
    orderNumber: orderJson.orderNumber,
    status: orderJson.status,
    deliveryAddress: orderJson.deliveryAddress,
    deliveryDate: orderJson.deliveryDate,
    orderedAt: orderJson.createdAt,
    lastUpdatedAt: orderJson.updatedAt
  };

  res.status(200).json({
    success: true,
    tracking,
    data: tracking
  });
};

/**
 * PUT /api/orders/:id/cancel | PATCH /api/orders/:id/cancel
 * Cancel an eligible order and release reserved inventory.
 */
export const cancelOrder = async (req, res) => {
  const order = await cancelCustomerOrder({
    orderId: req.params.id,
    user: req.user
  });

  const orderJson = order.toJSON();
  res.status(200).json({
    success: true,
    message: "Order cancelled and reserved inventory released.",
    order: orderJson,
    data: orderJson
  });
};

/**
 * GET /api/orders/:id/invoice
 * Download GST tax invoice PDF for an order (owner or ADMIN).
 */
export const downloadOrderInvoicePDF = async (req, res) => {
  const order = await getOrderDetails({
    orderId: req.params.id,
    user: req.user
  });

  const customer = await User.findById(order.userId);
  const company = customer?.companyId ? await Company.findById(customer.companyId) : null;

  const pdfBuffer = await generateOrderInvoicePDF(
    order.toJSON(),
    customer ? customer.toJSON() : {},
    company ? company.toJSON() : null
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="invoice-${order.orderNumber || order._id}.pdf"`
  );
  res.setHeader("Content-Length", pdfBuffer.length);
  res.status(200).send(pdfBuffer);
};
