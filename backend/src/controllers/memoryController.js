import crypto from "node:crypto";
import { uploadImageBuffer } from "../config/cloudinary.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { GiftMemory, Order } from "../models/index.js";

export const createGiftMemory = async (req, res) => {
  const {
    title,
    recipientName,
    occasion,
    giftDate,
    personalMessage = "",
    orderId = null,
    itemsSummary = [],
    photoUrls = []
  } = req.body;

  let linkedOrder = null;
  if (orderId) {
    linkedOrder = await Order.findOne({ _id: orderId, userId: req.user._id });
    if (!linkedOrder) {
      throw new AppError("Order not found or does not belong to you.", 404);
    }
  }

  const uploadedUrls = [];
  const files = [];
  if (req.file?.buffer) files.push(req.file);
  if (Array.isArray(req.files?.images)) files.push(...req.files.images);
  for (const file of files) {
    const up = await uploadImageBuffer(file.buffer, "corporate-gifting/memories", file.mimetype);
    if (up?.imageUrl) uploadedUrls.push(up.imageUrl);
  }

  const cleanPhotoUrls = [
    ...uploadedUrls,
    ...(Array.isArray(photoUrls) ? photoUrls.map((u) => String(u).trim()).filter(Boolean) : [])
  ];

  const derivedItems = Array.isArray(itemsSummary) && itemsSummary.length
    ? itemsSummary.map((s) => String(s).trim()).filter(Boolean)
    : linkedOrder
      ? linkedOrder.items.map((i) => `${i.productName} × ${i.quantity}`)
      : [];

  const memory = await GiftMemory.create({
    userId: req.user._id,
    orderId: linkedOrder ? linkedOrder._id : null,
    title: title.trim(),
    recipientName: recipientName.trim(),
    occasion: occasion.trim(),
    giftDate: giftDate ? new Date(giftDate) : new Date(),
    personalMessage: String(personalMessage || "").trim(),
    photoUrls: cleanPhotoUrls,
    itemsSummary: derivedItems
  });

  const json = memory.toJSON();
  res.status(201).json({
    success: true,
    message: "Gift memory card added to your vault!",
    memory: json,
    data: json
  });
};

export const getMyGiftMemories = async (req, res) => {
  const [memoriesDocs, ordersDocs] = await Promise.all([
    GiftMemory.find({ userId: req.user._id }).sort({ giftDate: -1, createdAt: -1 }),
    Order.find({ userId: req.user._id, status: { $ne: "CANCELLED" } }).sort({ createdAt: -1 }).limit(30)
  ]);

  const memories = memoriesDocs.map((m) => m.toJSON());
  const purchasedOrders = ordersDocs.map((o) => o.toJSON());

  res.status(200).json({
    success: true,
    memories,
    purchasedOrders,
    data: { memories, purchasedOrders }
  });
};

export const toggleMemoryShare = async (req, res) => {
  const memory = await GiftMemory.findOne({ _id: req.params.id, userId: req.user._id });
  if (!memory) {
    throw new AppError("Gift memory card not found.", 404);
  }

  const enable = req.body.isPublicShared !== undefined ? Boolean(req.body.isPublicShared) : !memory.isPublicShared;
  memory.isPublicShared = enable;
  if (enable && !memory.shareToken) {
    memory.shareToken = crypto.randomBytes(8).toString("hex");
  }
  await memory.save();

  res.status(200).json({
    success: true,
    memory: memory.toJSON(),
    data: memory.toJSON()
  });
};

export const getSharedMemoryByToken = async (req, res) => {
  const token = String(req.params.shareToken || "").trim();
  const memory = await GiftMemory.findOne({ shareToken: token, isPublicShared: true });
  if (!memory) {
    throw new AppError("Shared gift memory not found or link is disabled.", 404);
  }

  const json = memory.toJSON();
  delete json.userId;
  res.status(200).json({ success: true, memory: json, data: json });
};

export const deleteGiftMemory = async (req, res) => {
  const deleted = await GiftMemory.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!deleted) {
    throw new AppError("Gift memory card not found.", 404);
  }
  res.status(200).json({ success: true, message: "Memory removed from vault." });
};
