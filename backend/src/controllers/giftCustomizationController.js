import mongoose from "mongoose";
import { generateJsonWithGemini, isGeminiConfigured } from "../config/gemini.js";
import { AppError } from "../middleware/errorMiddleware.js";
import {
  BOX_SIZES,
  CARD_STYLES,
  DECORATION_TYPES,
  FONT_STYLES,
  GiftCustomization,
  Product,
  WRAP_STYLES
} from "../models/index.js";

const OCCASION_THEMES = {
  Birthday: {
    boxColor: "#4f46e5",
    ribbonColor: "#f97316",
    wrapStyle: "Celebration",
    cardStyle: "FESTIVE",
    fontStyle: "SCRIPT",
    decorations: ["Stars", "Confetti"],
    greetingTitle: "Happy Birthday!",
    suggestedMessage: "Wishing you a joyful year ahead filled with thoughtful, sustainable moments!"
  },
  Anniversary: {
    boxColor: "#be123c",
    ribbonColor: "#fbbf24",
    wrapStyle: "Luxury",
    cardStyle: "ELEGANT",
    fontStyle: "SERIF",
    decorations: ["Hearts", "Flowers"],
    greetingTitle: "Happy Anniversary",
    suggestedMessage: "Celebrating every milestone together with timeless appreciation and warmth."
  },
  Wedding: {
    boxColor: "#7c2d12",
    ribbonColor: "#fbbf24",
    wrapStyle: "Premium",
    cardStyle: "ELEGANT",
    fontStyle: "SERIF",
    decorations: ["Flowers", "Leaves"],
    greetingTitle: "Warmest Wedding Wishes",
    suggestedMessage: "Wishing you both a lifetime of harmony, joy, and sustainable prosperity."
  },
  "Valentine's Day": {
    boxColor: "#9f1239",
    ribbonColor: "#f472b6",
    wrapStyle: "Floral",
    cardStyle: "ELEGANT",
    fontStyle: "SCRIPT",
    decorations: ["Hearts", "Flowers"],
    greetingTitle: "With All My Love",
    suggestedMessage: "Every moment with you is a treasure. Thank you for making every day brighter."
  },
  "Mother's Day": {
    boxColor: "#ec4899",
    ribbonColor: "#fbbf24",
    wrapStyle: "Floral",
    cardStyle: "BOTANICAL",
    fontStyle: "SCRIPT",
    decorations: ["Flowers", "Hearts"],
    greetingTitle: "For Dear Mom",
    suggestedMessage: "Thank you for everything. You make every day special. With love!"
  },
  "Father's Day": {
    boxColor: "#0f172a",
    ribbonColor: "#cbd5e1",
    wrapStyle: "Classic",
    cardStyle: "MODERN",
    fontStyle: "MODERN",
    decorations: ["Stars", "Leaves"],
    greetingTitle: "For the Best Dad",
    suggestedMessage: "Grateful for your guidance, strength, and endless support every single day."
  },
  Graduation: {
    boxColor: "#1e3a8a",
    ribbonColor: "#fbbf24",
    wrapStyle: "Premium",
    cardStyle: "MODERN",
    fontStyle: "SERIF",
    decorations: ["Stars", "Confetti"],
    greetingTitle: "Congratulations Graduate!",
    suggestedMessage: "So proud of your achievement—here is to your next bold chapter!"
  },
  Festival: {
    boxColor: "#065f46",
    ribbonColor: "#f59e0b",
    wrapStyle: "Celebration",
    cardStyle: "FESTIVE",
    fontStyle: "SERIF",
    decorations: ["Stars", "Flowers"],
    greetingTitle: "Festive Greetings",
    suggestedMessage: "May this festive season bring peace, abundance, and eco-conscious joy."
  },
  Friendship: {
    boxColor: "#6d28d9",
    ribbonColor: "#38bdf8",
    wrapStyle: "Minimal",
    cardStyle: "MINIMAL",
    fontStyle: "MODERN",
    decorations: ["Stars", "Confetti"],
    greetingTitle: "Cheers to Friendship!",
    suggestedMessage: "Thank you for being a constant spark of positivity and laughter."
  }
};

const sanitizeText = (text = "", maxLen = 400) =>
  String(text || "")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);

const calculatePackagingCharge = ({ boxSize, wrapStyle, decorations, greetingMessage, recipientName }) => {
  const sizeCharges = { SMALL: 49, MEDIUM: 99, LARGE: 149 };
  const wrapCharges = { Classic: 0, Minimal: 0, Floral: 30, Celebration: 50, Luxury: 50, Premium: 50 };
  const base = sizeCharges[boxSize] ?? 99;
  const wrapFee = wrapCharges[wrapStyle] ?? 0;
  const decoFee = Array.isArray(decorations) && decorations.length > 0 ? 49 : 0;
  const cardFee = greetingMessage || recipientName ? 29 : 0;
  return Number((base + wrapFee + decoFee + cardFee).toFixed(2));
};

const validateSizeForItems = (boxSize, totalUnits) => {
  if (boxSize === "SMALL" && totalUnits > 3) {
    throw new AppError("SMALL box supports up to 3 total units. Choose MEDIUM or LARGE box size.", 400);
  }
  if (boxSize === "MEDIUM" && totalUnits > 8) {
    throw new AppError("MEDIUM box supports up to 8 total units. Choose LARGE box size.", 400);
  }
};

/**
 * POST /api/gift-customizer/ai-suggest
 * Feature 7A: AI Gift Wrapping Designer (Gemini + themed fallback).
 */
export const suggestGiftWrappingTheme = async (req, res) => {
  const { occasion = "Birthday", recipientName = "", preferences = "" } = req.body;
  const fallback = OCCASION_THEMES[occasion] || OCCASION_THEMES.Birthday;

  if (isGeminiConfigured()) {
    try {
      const aiResp = await generateJsonWithGemini({
        systemInstruction:
          "You are the EcoGifts Gift Wrapping Designer. Suggest boxColor (hex), ribbonColor (hex), wrapStyle (Classic|Luxury|Minimal|Floral|Celebration|Premium), cardStyle (ELEGANT|BOTANICAL|MODERN|FESTIVE|MINIMAL), fontStyle (SERIF|SCRIPT|MODERN), decorations (from Flowers,Hearts,Stars,Confetti,Leaves,Occasion), greetingTitle, and suggestedMessage.",
        prompt: JSON.stringify({
          occasion,
          recipientName,
          preferences,
          schema: {
            boxColor: "#hex",
            ribbonColor: "#hex",
            wrapStyle: "string",
            cardStyle: "string",
            fontStyle: "string",
            decorations: ["array of allowed decoration names"],
            greetingTitle: "string",
            suggestedMessage: "warm 1-2 sentence greeting"
          }
        })
      });
      if (aiResp?.boxColor && aiResp?.ribbonColor) {
        return res.status(200).json({
          success: true,
          source: "GEMINI",
          suggestion: {
            boxColor: aiResp.boxColor,
            ribbonColor: aiResp.ribbonColor,
            wrapStyle: WRAP_STYLES.includes(aiResp.wrapStyle) ? aiResp.wrapStyle : fallback.wrapStyle,
            cardStyle: CARD_STYLES.includes(String(aiResp.cardStyle).toUpperCase())
              ? String(aiResp.cardStyle).toUpperCase()
              : fallback.cardStyle,
            fontStyle: FONT_STYLES.includes(String(aiResp.fontStyle).toUpperCase())
              ? String(aiResp.fontStyle).toUpperCase()
              : fallback.fontStyle,
            decorations: Array.isArray(aiResp.decorations)
              ? aiResp.decorations.filter((d) => DECORATION_TYPES.includes(d))
              : fallback.decorations,
            greetingTitle: sanitizeText(aiResp.greetingTitle || fallback.greetingTitle, 80),
            suggestedMessage: sanitizeText(aiResp.suggestedMessage || fallback.suggestedMessage, 300)
          }
        });
      }
    } catch {
      // fallback cleanly
    }
  }

  return res.status(200).json({
    success: true,
    source: "THEMED_PRESET",
    suggestion: fallback
  });
};

/**
 * POST /api/gift-customizer
 * Save full 3D gift box, ribbon, wrapping, greeting card, decorations, and surprise reveal config before payment.
 */
export const createGiftCustomization = async (req, res) => {
  const {
    items = [],
    productIds = [],
    hamperId = null,
    designName = "Personalized Gift Box",
    saveToLibrary = false,
    boxColor = "#1e1b4b",
    ribbonColor = "#f97316",
    wrapStyle = "Classic",
    boxSize = "MEDIUM",
    occasion = "Custom Occasion",
    recipientName = "",
    senderName = "",
    greetingTitle = "A Special Gift For You",
    greetingMessage = "",
    cardStyle = "ELEGANT",
    fontStyle = "SERIF",
    decorations = [],
    surpriseReveal = {}
  } = req.body;

  const qtyByProd = new Map();
  if (Array.isArray(items) && items.length) {
    for (const row of items) {
      const pid = String(row.productId || row.id || "").trim();
      if (mongoose.Types.ObjectId.isValid(pid)) {
        qtyByProd.set(pid, (qtyByProd.get(pid) || 0) + Math.max(1, parseInt(row.quantity, 10) || 1));
      }
    }
  } else if (Array.isArray(productIds)) {
    for (const rawId of productIds) {
      const pid = String(rawId || "").trim();
      if (mongoose.Types.ObjectId.isValid(pid)) {
        qtyByProd.set(pid, (qtyByProd.get(pid) || 0) + 1);
      }
    }
  }

  const resolvedIds = Array.from(qtyByProd.keys());
  if (!resolvedIds.length) {
    throw new AppError("Select at least one approved product to personalize a gift box.", 400);
  }

  const products = await Product.find({
    _id: { $in: resolvedIds },
    isActive: true,
    approvalStatus: "APPROVED"
  });
  if (products.length !== resolvedIds.length) {
    throw new AppError("One or more selected products are unavailable.", 400);
  }

  const totalUnits = Array.from(qtyByProd.values()).reduce((s, q) => s + q, 0);
  const normalizedSize = BOX_SIZES.includes(String(boxSize).toUpperCase())
    ? String(boxSize).toUpperCase()
    : "MEDIUM";
  validateSizeForItems(normalizedSize, totalUnits);

  const normalizedWrap = WRAP_STYLES.includes(wrapStyle) ? wrapStyle : "Classic";
  const cleanDecorations = Array.isArray(decorations)
    ? Array.from(new Set(decorations.filter((d) => DECORATION_TYPES.includes(d))))
    : [];

  const cleanMsg = sanitizeText(greetingMessage, 400);
  const cleanRecip = sanitizeText(recipientName, 80);
  const packagingCharge = calculatePackagingCharge({
    boxSize: normalizedSize,
    wrapStyle: normalizedWrap,
    decorations: cleanDecorations,
    greetingMessage: cleanMsg,
    recipientName: cleanRecip
  });

  const productSnapshots = products.map((p) => ({
    productId: p._id,
    productName: p.name,
    category: p.category,
    unitPrice: Number(p.effectivePrice ?? p.price),
    quantity: qtyByProd.get(String(p._id)) || 1,
    imageUrl: p.imageUrl || ""
  }));

  const saved = await GiftCustomization.create({
    buyerId: req.user._id,
    productIds: products.map((p) => p._id),
    productSnapshots,
    hamperId: hamperId && mongoose.Types.ObjectId.isValid(String(hamperId)) ? hamperId : null,
    designName: sanitizeText(designName, 120) || "Personalized Gift Box",
    saveToLibrary: Boolean(saveToLibrary),
    boxColor: sanitizeText(boxColor, 30) || "#1e1b4b",
    ribbonColor: sanitizeText(ribbonColor, 30) || "#f97316",
    wrapStyle: normalizedWrap,
    boxSize: normalizedSize,
    occasion: sanitizeText(occasion, 80) || "Custom Occasion",
    recipientName: cleanRecip,
    senderName: sanitizeText(senderName || req.user.name, 80),
    greetingTitle: sanitizeText(greetingTitle, 80) || "A Special Gift For You",
    greetingMessage: cleanMsg,
    cardStyle: CARD_STYLES.includes(String(cardStyle).toUpperCase()) ? String(cardStyle).toUpperCase() : "ELEGANT",
    fontStyle: FONT_STYLES.includes(String(fontStyle).toUpperCase()) ? String(fontStyle).toUpperCase() : "SERIF",
    decorations: cleanDecorations,
    surpriseReveal: {
      enabled: Boolean(surpriseReveal?.enabled),
      teaserMessage: sanitizeText(
        surpriseReveal?.teaserMessage || "Something sustainable and special awaits inside!",
        200
      ),
      revealDate: surpriseReveal?.revealDate ? new Date(surpriseReveal.revealDate) : null
    },
    packagingCharge
  });

  const json = saved.toJSON();
  res.status(201).json({
    success: true,
    message: "Gift customization saved!",
    customization: json,
    data: json
  });
};

export const getBuyerGiftDesignLibrary = async (req, res) => {
  const filter = { buyerId: req.user._id };
  if (req.query.savedOnly === "true") filter.saveToLibrary = true;

  const docs = await GiftCustomization.find(filter).sort({ createdAt: -1 }).limit(30);
  const designs = docs.map((d) => d.toJSON());

  res.status(200).json({
    success: true,
    designs,
    data: { designs }
  });
};

export const getGiftCustomizationById = async (req, res) => {
  const doc = await GiftCustomization.findById(req.params.id);
  if (!doc) throw new AppError("Gift customization not found.", 404);

  const isBuyerOwner = String(doc.buyerId) === String(req.user._id);
  const isAdmin = req.user.role === "ADMIN";
  let isAssignedSeller = false;
  if (req.user.role === "SELLER" && doc.productIds?.length) {
    const ownsProduct = await Product.exists({ _id: { $in: doc.productIds }, sellerId: req.user._id });
    isAssignedSeller = Boolean(ownsProduct);
  }

  if (!isBuyerOwner && !isAdmin && !isAssignedSeller) {
    throw new AppError("Access denied. You do not have permission to view this gift customization.", 403);
  }

  const json = doc.toJSON();
  res.status(200).json({ success: true, customization: json, data: json });
};

export const deleteGiftDesign = async (req, res) => {
  const deleted = await GiftCustomization.findOneAndDelete({
    _id: req.params.id,
    buyerId: req.user._id
  });
  if (!deleted) throw new AppError("Gift customization not found.", 404);
  res.status(200).json({ success: true, message: "Gift design removed from library." });
};

/**
 * GET /api/gift-customizer/preview/:shareToken
 * Feature 7B & 7C: Recipient-safe Digital Gift Preview Link.
 * NEVER exposes buyer email, buyerId, address, or payment/order amounts.
 */
export const getPublicGiftPreview = async (req, res) => {
  const token = String(req.params.shareToken || "").trim();
  const doc = await GiftCustomization.findOne({ shareToken: token });
  if (!doc) {
    throw new AppError("Gift preview link not found or invalid.", 404);
  }

  const now = new Date();
  const revealScheduledFuture =
    doc.surpriseReveal?.revealDate && new Date(doc.surpriseReveal.revealDate) > now;
  const surpriseActive = Boolean(doc.surpriseReveal?.enabled);

  const preview = {
    id: doc.id,
    designName: doc.designName,
    boxColor: doc.boxColor,
    ribbonColor: doc.ribbonColor,
    wrapStyle: doc.wrapStyle,
    boxSize: doc.boxSize,
    occasion: doc.occasion,
    recipientName: doc.recipientName,
    senderName: doc.senderName,
    greetingTitle: doc.greetingTitle,
    greetingMessage: doc.greetingMessage,
    cardStyle: doc.cardStyle,
    fontStyle: doc.fontStyle,
    decorations: doc.decorations,
    surpriseReveal: {
      enabled: surpriseActive,
      teaserMessage: doc.surpriseReveal?.teaserMessage || "A thoughtful surprise awaits!",
      revealDate: doc.surpriseReveal?.revealDate || null,
      lockedUntilDate: Boolean(surpriseActive && revealScheduledFuture)
    },
    productsHiddenBySurprise: Boolean(surpriseActive && revealScheduledFuture),
    productSnapshots:
      surpriseActive && revealScheduledFuture
        ? []
        : (doc.productSnapshots || []).map((s) => ({
            productName: s.productName,
            category: s.category,
            quantity: s.quantity,
            imageUrl: s.imageUrl
          }))
  };

  res.status(200).json({ success: true, preview, data: preview });
};
