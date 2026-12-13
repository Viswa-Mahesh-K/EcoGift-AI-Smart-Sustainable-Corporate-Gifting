import { AppError } from "../middleware/errorMiddleware.js";
import { Inventory, Notification, Product, ScheduledGift } from "../models/index.js";
import { runDueScheduledGiftSweep } from "../services/schedulerService.js";

export const createScheduledGift = async (req, res) => {
  const {
    recipientName,
    recipientEmail = "",
    occasion,
    scheduledDate,
    reminderDaysBefore = 2,
    deliveryAddress,
    giftMessage = "",
    items = []
  } = req.body;

  const targetDate = new Date(scheduledDate);
  if (Number.isNaN(targetDate.getTime()) || targetDate <= new Date()) {
    throw new AppError("scheduledDate must be a valid future date.", 400);
  }

  if (!Array.isArray(items) || !items.length) {
    throw new AppError("Select at least 1 product for your scheduled gift.", 400);
  }

  const productIds = items.map((i) => i.productId);
  const [products, inventories] = await Promise.all([
    Product.find({ _id: { $in: productIds }, isActive: true, approvalStatus: "APPROVED" }),
    Inventory.find({ productId: { $in: productIds } })
  ]);

  const prodMap = new Map(products.map((p) => [String(p._id), p]));
  const invMap = new Map(inventories.map((i) => [String(i.productId), i]));

  const validatedItems = [];
  let estimatedTotal = 0;

  for (const entry of items) {
    const prod = prodMap.get(String(entry.productId));
    if (!prod) throw new AppError("One or more products are unavailable.", 404);
    const qty = Math.max(1, parseInt(entry.quantity, 10) || 1);
    const inv = invMap.get(String(prod._id));
    const stock = inv ? inv.availableStock : 0;
    if (stock < qty) {
      throw new AppError(`Insufficient stock for "${prod.name}" (available: ${stock}).`, 400);
    }
    const unitPrice = Number(prod.effectivePrice ?? prod.price);
    estimatedTotal += unitPrice * qty;
    validatedItems.push({
      productId: prod._id,
      productName: prod.name,
      quantity: qty,
      unitPrice
    });
  }

  const gift = await ScheduledGift.create({
    userId: req.user._id,
    recipientName: recipientName.trim(),
    recipientEmail: recipientEmail.trim(),
    occasion: occasion.trim(),
    scheduledDate: targetDate,
    reminderDaysBefore: Math.max(0, Math.min(30, parseInt(reminderDaysBefore, 10) || 2)),
    deliveryAddress: deliveryAddress.trim(),
    giftMessage: giftMessage.trim(),
    items: validatedItems,
    estimatedTotal: Number(estimatedTotal.toFixed(2)),
    status: "SCHEDULED"
  });

  await Notification.create({
    userId: req.user._id,
    title: "Future Gift Scheduled",
    message: `Scheduled "${occasion}" surprise for ${recipientName} on ${targetDate.toLocaleDateString("en-IN")}.`,
    type: "ORDER",
    relatedId: String(gift._id)
  });

  const json = gift.toJSON();
  res.status(201).json({
    success: true,
    message: "Future surprise gift scheduled!",
    scheduledGift: json,
    data: json
  });
};

export const getMyScheduledGifts = async (req, res) => {
  const docs = await ScheduledGift.find({ userId: req.user._id }).sort({ scheduledDate: 1 });
  const list = docs.map((d) => d.toJSON());
  res.status(200).json({
    success: true,
    scheduledGifts: list,
    data: { scheduledGifts: list }
  });
};

export const cancelScheduledGift = async (req, res) => {
  const gift = await ScheduledGift.findOne({ _id: req.params.id, userId: req.user._id });
  if (!gift) throw new AppError("Scheduled gift not found.", 404);
  if (gift.status === "ORDER_CREATED") {
    throw new AppError("Scheduled gift already dispatched to an order.", 400);
  }
  gift.status = "CANCELLED";
  await gift.save();
  res.status(200).json({ success: true, message: "Scheduled gift cancelled.", scheduledGift: gift.toJSON() });
};

export const triggerSchedulerSweep = async (_req, res) => {
  const result = await runDueScheduledGiftSweep();
  res.status(200).json({ success: true, ...result });
};
