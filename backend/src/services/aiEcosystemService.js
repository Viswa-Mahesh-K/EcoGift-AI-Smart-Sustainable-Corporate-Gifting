import mongoose from "mongoose";
import { generateJsonWithGemini, isGeminiConfigured } from "../config/gemini.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { Inventory, Product, RecommendationHistory } from "../models/index.js";

const MOOD_PROFILES = {
  Happiness: {
    keywords: ["bright", "tea", "candle", "coffee", "bamboo", "tote", "planter", "cheerful", "gift"],
    categories: ["Gift Hampers", "Home Products", "Reusable Drinkware", "Eco Deskware"]
  },
  Romance: {
    keywords: ["couple", "rose", "jasmine", "attar", "silk", "candle", "wedding", "keepsake", "chocolate"],
    categories: ["Wedding Gifts", "Beauty & Wellness", "Organic Wellness", "Watches"]
  },
  Celebration: {
    keywords: ["wedding", "hamper", "copper", "festive", "gift", "watch", "brass", "party", "audio"],
    categories: ["Wedding Gifts", "Gift Hampers", "Watches", "Electronics"]
  },
  Relaxation: {
    keywords: ["tea", "spa", "bath", "soy", "candle", "calm", "aromatherapy", "cotton", "herbal"],
    categories: ["Beauty & Wellness", "Organic Wellness", "Home Products"]
  },
  Luxury: {
    keywords: ["chronograph", "rosewood", "brass", "copper", "anc", "silk", "leather", "noir", "executive"],
    categories: ["Watches", "Wedding Gifts", "Electronics", "Fashion"]
  },
  Surprise: {
    keywords: ["hamper", "seed", "plantable", "mystery", "combo", "kit", "curated", "artisan"],
    categories: ["Gift Hampers", "Artisan Packaging", "Receptionist & Front Desk"]
  },
  Friendship: {
    keywords: ["sneaker", "flask", "tote", "notebook", "audio", "earbud", "travel", "sleeve"],
    categories: ["Reusable Drinkware", "Shoes", "Accessories", "Eco Deskware"]
  },
  Motivation: {
    keywords: ["desk", "wireless", "riser", "planner", "journal", "fitness", "organizer", "lamp"],
    categories: ["Receptionist & Front Desk", "Eco Deskware", "Electronics", "Watches"]
  }
};

const fetchApprovedInStockCatalog = async () => {
  const products = await Product.find({ isActive: true, approvalStatus: "APPROVED" }).sort({
    sustainabilityScore: -1,
    createdAt: -1
  });
  if (!products.length) return [];

  const inventories = await Inventory.find({ productId: { $in: products.map((p) => p._id) } });
  const invMap = new Map(inventories.map((inv) => [String(inv.productId), inv]));

  return products
    .map((p) => {
      const json = p.toJSON();
      const inv = invMap.get(String(p._id));
      const availableStock = inv ? inv.availableStock : 0;
      return { ...json, availableStock, stock: availableStock };
    })
    .filter((p) => p.availableStock > 0);
};

const scoreKeywords = (text, product) => {
  const words = String(text || "")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3);
  const haystack = `${product.name} ${product.category} ${product.description} ${product.material} ${(product.tags || []).join(" ")} ${(product.moodTags || []).join(" ")}`.toLowerCase();
  return words.filter((w) => haystack.includes(w));
};

/* ============================================================
 * FEATURE 1: AI SMART GIFT DETECTIVE
 * ============================================================ */
export const runGiftDetective = async (payload = {}, userId = null) => {
  const {
    recipient = "",
    occasion = "",
    ageGroup = "",
    interests = "",
    personality = "",
    budgetMin = 0,
    budgetMax = null,
    preferredCategory = ""
  } = payload;

  const catalog = await fetchApprovedInStockCatalog();
  const minB = Math.max(0, Number(budgetMin) || 0);
  const maxB =
    budgetMax !== null && budgetMax !== undefined && budgetMax !== "" && !Number.isNaN(Number(budgetMax))
      ? Number(budgetMax)
      : null;

  const affordable = catalog.filter((p) => {
    const unit = Number(p.effectivePrice ?? p.price);
    if (unit < minB) return false;
    if (maxB !== null && unit > maxB) return false;
    return true;
  });

  const pool = affordable.length ? affordable : catalog;
  const catalogMap = new Map(pool.map((p) => [String(p.id), p]));
  let source = "FALLBACK";
  let recommendations = [];
  let giftCombination = null;
  let detectiveSummary = "";

  if (isGeminiConfigured() && pool.length) {
    try {
      const aiResp = await generateJsonWithGemini({
        systemInstruction:
          "You are the EcoGifts Smart Gift Detective. Recommend ONLY existing product IDs from the provided catalog. Never invent products, prices, or stock.",
        prompt: JSON.stringify({
          questionnaire: { recipient, occasion, ageGroup, interests, personality, budgetMin: minB, budgetMax: maxB, preferredCategory },
          catalog: pool.slice(0, 45).map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            price: p.effectivePrice ?? p.price,
            material: p.material,
            sustainabilityScore: p.sustainabilityScore,
            description: p.description?.slice(0, 120)
          })),
          schema: {
            detectiveSummary: "short analysis paragraph",
            picks: [{ productId: "exact id", reason: "personalized why" }],
            combinationName: "string",
            combinationProductIds: ["2-3 ids within max budget if possible"],
            combinationReason: "string"
          }
        })
      });

      const seen = new Set();
      for (const pick of aiResp?.picks || []) {
        const prod = catalogMap.get(String(pick.productId));
        if (prod && !seen.has(prod.id)) {
          seen.add(prod.id);
          recommendations.push({ product: prod, reason: pick.reason || "Matched by Gift Detective AI." });
        }
      }

      const comboItems = [];
      let running = 0;
      for (const cid of aiResp?.combinationProductIds || []) {
        const prod = catalogMap.get(String(cid));
        if (!prod) continue;
        const unit = Number(prod.effectivePrice ?? prod.price);
        if (maxB !== null && running + unit > maxB && comboItems.length > 0) continue;
        running += unit;
        comboItems.push({ product: prod, quantity: 1 });
      }
      if (comboItems.length) {
        giftCombination = {
          name: aiResp.combinationName || `${occasion || "Signature"} Detective Box`,
          reason: aiResp.combinationReason || "Tailored eco-friendly pairing from live inventory.",
          totalPrice: Number(running.toFixed(2)),
          items: comboItems
        };
      }
      if (recommendations.length) {
        detectiveSummary = aiResp.detectiveSummary || "";
        source = "GEMINI";
      }
    } catch (err) {
      console.warn("[GiftDetective] Gemini fallback:", err.message);
    }
  }

  if (!recommendations.length) {
    const queryText = `${recipient} ${occasion} ${ageGroup} ${interests} ${personality} ${preferredCategory}`;
    const scored = pool
      .map((p) => {
        const matched = scoreKeywords(queryText, p);
        const catBonus =
          preferredCategory && p.category.toLowerCase().includes(preferredCategory.toLowerCase()) ? 35 : 0;
        const score = matched.length * 22 + catBonus + (p.sustainabilityScore || 80) * 0.3;
        return {
          product: p,
          score,
          reason:
            [
              matched.length ? `Matches interests/occasion (${matched.slice(0, 3).join(", ")})` : null,
              catBonus ? `In preferred "${p.category}" category` : null,
              `Verified stock (${p.availableStock}) · Eco score ${p.sustainabilityScore}/100`
            ]
              .filter(Boolean)
              .join(" · ")
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    recommendations = scored.map(({ product, reason }) => ({ product, reason }));

    const comboItems = [];
    let running = 0;
    for (const r of recommendations.slice(0, 3)) {
      const unit = Number(r.product.effectivePrice ?? r.product.price);
      if (maxB !== null && running + unit > maxB && comboItems.length > 0) continue;
      running += unit;
      comboItems.push({ product: r.product, quantity: 1 });
    }
    if (comboItems.length) {
      giftCombination = {
        name: `${occasion || "Personalized"} Gift Set for ${recipient || "Recipient"}`,
        reason: "Curated combination respecting recipient interests and budget constraints.",
        totalPrice: Number(running.toFixed(2)),
        items: comboItems
      };
    }
    detectiveSummary = `Analyzed preferences for ${recipient || "your recipient"} (${occasion || "special occasion"}, interests: ${interests || "curated eco gifts"}).`;
  }

  await RecommendationHistory.create({
    userId: userId || null,
    query: `GiftDetective: ${recipient} | ${interests} | ${personality}`.trim(),
    budgetPerHamper: maxB,
    occasion,
    preferredCategories: preferredCategory ? [preferredCategory] : [],
    source,
    recommendedProducts: recommendations.map((r) => ({
      productId: r.product.id,
      productName: r.product.name,
      price: r.product.effectivePrice ?? r.product.price,
      reason: r.reason
    }))
  }).catch(() => {});

  return { source, detectiveSummary, recommendations, giftCombination };
};

/* ============================================================
 * FEATURE 3: AI MOOD-BASED SHOPPING
 * ============================================================ */
export const recommendByMoods = async ({ moods = [], budget = null, limit = 12 } = {}, userId = null) => {
  const selectedMoods = (Array.isArray(moods) ? moods : [moods])
    .map((m) => String(m || "").trim())
    .filter((m) => MOOD_PROFILES[m]);

  const activeMoods = selectedMoods.length ? selectedMoods : ["Happiness", "Celebration"];
  const catalog = await fetchApprovedInStockCatalog();
  const maxB = budget !== null && budget !== "" && !Number.isNaN(Number(budget)) ? Number(budget) : null;
  const filtered = maxB !== null ? catalog.filter((p) => (p.effectivePrice ?? p.price) <= maxB) : catalog;
  const pool = filtered.length ? filtered : catalog;
  const catalogMap = new Map(pool.map((p) => [String(p.id), p]));

  let source = "FALLBACK";
  let collections = [];

  if (isGeminiConfigured() && pool.length) {
    try {
      const aiResp = await generateJsonWithGemini({
        systemInstruction:
          "You curate mood-based sustainable gift collections using ONLY product IDs from the supplied catalog.",
        prompt: JSON.stringify({
          moods: activeMoods,
          catalog: pool.slice(0, 45).map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            price: p.effectivePrice ?? p.price,
            description: p.description?.slice(0, 100)
          })),
          schema: {
            collections: [
              {
                mood: "mood name",
                title: "curated collection title",
                explanation: "why these fit the mood",
                productIds: ["3-4 catalog ids"]
              }
            ]
          }
        })
      });

      const built = [];
      for (const col of aiResp?.collections || []) {
        const items = (col.productIds || []).map((id) => catalogMap.get(String(id))).filter(Boolean);
        if (items.length) {
          built.push({
            mood: col.mood || activeMoods[0],
            title: col.title || `${col.mood} Curated Edit`,
            explanation: col.explanation || "Selected from live sustainable inventory.",
            products: items
          });
        }
      }
      if (built.length) {
        collections = built;
        source = "GEMINI";
      }
    } catch (err) {
      console.warn("[MoodShopping] Gemini fallback:", err.message);
    }
  }

  if (!collections.length) {
    collections = activeMoods.map((mood) => {
      const profile = MOOD_PROFILES[mood];
      const ranked = pool
        .map((p) => {
          let score = 0;
          if (profile.categories.includes(p.category)) score += 35;
          if ((p.moodTags || []).some((t) => t.toLowerCase() === mood.toLowerCase())) score += 45;
          const matches = scoreKeywords(profile.keywords.join(" "), p);
          score += matches.length * 15 + (p.sustainabilityScore || 80) * 0.2;
          return { p, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, Math.max(3, Math.floor(limit / activeMoods.length)))
        .map((x) => x.p);

      return {
        mood,
        title: `${mood} Inspired Sustainable Collection`,
        explanation: `Curated from ${profile.categories.slice(0, 2).join(" & ")} products matching your "${mood}" mood.`,
        products: ranked
      };
    });
  }

  await RecommendationHistory.create({
    userId: userId || null,
    query: `Moods: ${activeMoods.join(", ")}`,
    budgetPerHamper: maxB,
    source,
    recommendedProducts: collections
      .flatMap((c) => c.products)
      .slice(0, 8)
      .map((p) => ({ productId: p.id, productName: p.name, price: p.effectivePrice ?? p.price, reason: "Mood match" }))
  }).catch(() => {});

  return {
    source,
    availableMoods: Object.keys(MOOD_PROFILES),
    selectedMoods: activeMoods,
    collections
  };
};

/* ============================================================
 * FEATURE 5: AI PERSONAL SHOPPER ASSISTANT
 * ============================================================ */
export const runPersonalShopperAssistant = async ({ message = "", conversationHistory = [] } = {}, userId = null) => {
  const promptText = String(message || "").trim();
  if (!promptText) {
    throw new AppError("Please enter a question or gift request for the AI Personal Shopper.", 400);
  }

  // Extract price ceiling like "under 1500", "below ₹2,000", "max 3000"
  const budgetMatch = promptText.match(/(?:under|below|max|within|less than|upto)\s*(?:₹|rs\.?|inr)?\s*([\d,]+)/i);
  const parsedBudget = budgetMatch ? Number(budgetMatch[1].replace(/,/g, "")) : null;

  const catalog = await fetchApprovedInStockCatalog();
  const candidates = parsedBudget !== null ? catalog.filter((p) => (p.effectivePrice ?? p.price) <= parsedBudget) : catalog;
  const pool = candidates.length ? candidates : catalog;
  const catalogMap = new Map(pool.map((p) => [String(p.id), p]));

  let source = "FALLBACK";
  let reply = "";
  let matchedProducts = [];
  let suggestedHamper = null;
  let comparison = null;

  if (isGeminiConfigured() && pool.length) {
    try {
      const aiResp = await generateJsonWithGemini({
        systemInstruction:
          "You are the EcoGifts Personal Shopping Assistant. Use ONLY exact product IDs from the provided live inventory. Never fabricate products, prices, or stock.",
        prompt: JSON.stringify({
          userMessage: promptText,
          recentMessages: (conversationHistory || []).slice(-4),
          parsedBudget,
          catalog: pool.slice(0, 40).map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            price: p.effectivePrice ?? p.price,
            stock: p.availableStock,
            material: p.material,
            sustainabilityScore: p.sustainabilityScore
          })),
          schema: {
            reply: "helpful friendly natural-language assistant message",
            recommendedProductIds: ["up to 4 exact ids"],
            reasonsById: { "<id>": "short reason" },
            hamperName: "optional hamper idea",
            hamperProductIds: ["2-3 exact ids"]
          }
        })
      });

      const seen = new Set();
      for (const pid of aiResp?.recommendedProductIds || []) {
        const prod = catalogMap.get(String(pid));
        if (prod && !seen.has(prod.id)) {
          seen.add(prod.id);
          matchedProducts.push({
            ...prod,
            reason: aiResp?.reasonsById?.[pid] || "Recommended for your request."
          });
        }
      }
      const comboProducts = (aiResp?.hamperProductIds || []).map((id) => catalogMap.get(String(id))).filter(Boolean);
      if (comboProducts.length >= 2) {
        suggestedHamper = {
          name: aiResp.hamperName || "AI Suggested Gift Combo",
          items: comboProducts.map((p) => ({ product: p, quantity: 1 })),
          totalPrice: Number(comboProducts.reduce((s, p) => s + (p.effectivePrice ?? p.price), 0).toFixed(2))
        };
      }
      if (matchedProducts.length) {
        reply = aiResp.reply || "Here are curated matches from our live catalog.";
        source = "GEMINI";
      }
    } catch (err) {
      console.warn("[Assistant] Gemini fallback:", err.message);
    }
  }

  if (!matchedProducts.length) {
    const scored = pool
      .map((p) => {
        const kw = scoreKeywords(promptText, p);
        const ecoBoost = /eco|green|sustain|bamboo|organic/i.test(promptText) ? (p.sustainabilityScore || 0) * 0.4 : 0;
        return { p, score: kw.length * 28 + ecoBoost + (p.rating || 4.5) * 4, kw };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    matchedProducts = scored.map(({ p, kw }) => ({
      ...p,
      reason:
        kw.length > 0
          ? `Matches "${kw.join(", ")}" · ₹${p.effectivePrice ?? p.price} · ${p.availableStock} in stock`
          : `Top sustainable option (${p.sustainabilityScore}/100 eco score) · ₹${p.effectivePrice ?? p.price}`
    }));

    if (matchedProducts.length >= 2) {
      const topTwo = matchedProducts.slice(0, 2);
      const comboTotal = Number(topTwo.reduce((s, p) => s + (p.effectivePrice ?? p.price), 0).toFixed(2));
      if (parsedBudget === null || comboTotal <= parsedBudget * 1.15) {
        suggestedHamper = {
          name: "Custom Personal Shopper Bundle",
          items: topTwo.map((p) => ({ product: p, quantity: 1 })),
          totalPrice: comboTotal
        };
      }
    }

    reply =
      matchedProducts.length > 0
        ? `I found ${matchedProducts.length} in-stock options${parsedBudget ? ` under ₹${parsedBudget}` : ""} that fit "${promptText}". Review them below or confirm to add to your cart!`
        : "No exact catalog matches fit that budget ceiling right now—try widening your price range.";
  }

  if (matchedProducts.length >= 2) {
    const [a, b] = matchedProducts;
    comparison = [
      {
        name: a.name,
        price: a.effectivePrice ?? a.price,
        sustainabilityScore: a.sustainabilityScore,
        material: a.material || "Eco-certified",
        stock: a.availableStock
      },
      {
        name: b.name,
        price: b.effectivePrice ?? b.price,
        sustainabilityScore: b.sustainabilityScore,
        material: b.material || "Eco-certified",
        stock: b.availableStock
      }
    ];
  }

  await RecommendationHistory.create({
    userId: userId || null,
    query: `Assistant: ${promptText.slice(0, 180)}`,
    budgetPerHamper: parsedBudget,
    source,
    recommendedProducts: matchedProducts.map((p) => ({
      productId: p.id,
      productName: p.name,
      price: p.effectivePrice ?? p.price,
      reason: p.reason
    }))
  }).catch(() => {});

  return {
    source,
    reply,
    parsedBudget,
    matchedProducts,
    comparison,
    suggestedHamper,
    requiresConfirmationForCart: true
  };
};

/* ============================================================
 * FEATURE 7: AI PRODUCT COMPATIBILITY CHECKER
 * ============================================================ */
export const checkProductCompatibility = async ({ productIds = [] } = {}) => {
  const validIds = Array.from(new Set(productIds.filter((id) => mongoose.Types.ObjectId.isValid(String(id)))));
  if (validIds.length < 2) {
    throw new AppError("Select at least 2 products to analyze compatibility.", 400);
  }

  const products = await Product.find({
    _id: { $in: validIds },
    isActive: true,
    approvalStatus: "APPROVED"
  });
  if (products.length < 2) {
    throw new AppError("At least 2 approved products are required for compatibility verification.", 400);
  }

  const items = products.map((p) => p.toJSON());
  const pairs = [];
  const incompatibilities = [];

  for (let i = 0; i < items.length; i += 1) {
    for (let j = i + 1; j < items.length; j += 1) {
      const a = items[i];
      const b = items[j];
      const textA = `${a.name} ${a.category} ${a.description}`.toLowerCase();
      const textB = `${b.name} ${b.category} ${b.description}`.toLowerCase();

      let compatible = true;
      let status = "COMPATIBLE";
      let note = `Complementary pairing across ${a.category} & ${b.category}.`;

      const hasLaptopSleeve = /sleeve|laptop/.test(textA) || /sleeve|laptop/.test(textB);
      const hasOversizeLampOrChair = /chair|lamp|planter/.test(textA) || /chair|lamp|planter/.test(textB);
      const hasHotBeverage = /tea|coffee|honey/.test(textA) || /tea|coffee|honey/.test(textB);
      const hasLeatherShoeCare = /shoe|sneaker/.test(textA) && /shoe|sneaker/.test(textB);

      if (!a.category || !b.category || (!a.description && !b.description)) {
        status = "INSUFFICIENT_DATA";
        note = "Insufficient product specification attributes to guarantee technical compatibility.";
      } else if (hasLeatherShoeCare) {
        compatible = false;
        status = "REDUNDANT_OR_CONFLICT";
        note = "Two footwear items rarely pair inside a single gift box due to sizing & weight constraints.";
      } else if (hasLaptopSleeve && hasOversizeLampOrChair) {
        compatible = false;
        status = "SIZE_MISMATCH";
        note = "Oversized furniture/lamp items do not fit standard tech-sleeve hamper dimensions cleanly.";
      } else if (
        (/wireless|usb-c|charger|power bank|tech|desk/i.test(textA) && /wireless|usb-c|charger|notebook|desk/i.test(textB)) ||
        hasHotBeverage
      ) {
        note = "Strong functional & thematic synergy for a cohesive unboxing experience.";
      }

      if (!compatible) incompatibilities.push({ items: [a.name, b.name], issue: note });
      pairs.push({
        productA: { id: a.id, name: a.name, category: a.category },
        productB: { id: b.id, name: b.name, category: b.category },
        compatible,
        status,
        explanation: note
      });
    }
  }

  let aiNarrative = "";
  let source = "FALLBACK";
  if (isGeminiConfigured()) {
    try {
      const aiResp = await generateJsonWithGemini({
        systemInstruction:
          "Analyze gifting & functional compatibility across ONLY the provided approved products. Do not claim technical compatibility when product specifications lack details.",
        prompt: JSON.stringify({
          products: items.map((p) => ({
            id: p.id,
            name: p.name,
            category: p.category,
            material: p.material,
            description: p.description
          })),
          schema: {
            summary: "concise compatibility assessment",
            pairNotes: ["note per pairing"]
          }
        })
      });
      if (aiResp?.summary) {
        aiNarrative = aiResp.summary;
        source = "GEMINI";
      }
    } catch {
      // keep rule-based check
    }
  }

  // Suggest compatible alternatives if incompatibilities were detected
  let suggestedAlternatives = [];
  if (incompatibilities.length) {
    const alts = await Product.find({
      _id: { $nin: validIds },
      isActive: true,
      approvalStatus: "APPROVED",
      category: { $in: ["Gift Hampers", "Artisan Packaging", "Eco Deskware", "Reusable Drinkware"] }
    }).limit(3);
    suggestedAlternatives = alts.map((p) => p.toJSON());
  }

  const allConfirmed = pairs.every((p) => p.compatible && p.status !== "INSUFFICIENT_DATA");
  return {
    source,
    overallCompatible: incompatibilities.length === 0,
    confidenceStatus: allConfirmed ? "VERIFIED" : incompatibilities.length ? "CONFLICT_DETECTED" : "PARTIAL_DATA",
    summary:
      aiNarrative ||
      (incompatibilities.length
        ? `${incompatibilities.length} pairing issue(s) found. Consider replacing oversized or duplicate items.`
        : "All selected items complement one another across category, size, and gifting theme."),
    pairs,
    incompatibilities,
    suggestedAlternatives
  };
};

/* ============================================================
 * FEATURE 9: AI GIFT EMOTION SCORE (0-100)
 * ============================================================ */
export const calculateGiftEmotionScore = async ({
  productIds = [],
  occasion = "",
  personalizationText = "",
  recipientInterests = "",
  budgetPerHamper = null
} = {}) => {
  const validIds = Array.from(new Set(productIds.filter((id) => mongoose.Types.ObjectId.isValid(String(id)))));
  if (!validIds.length) {
    throw new AppError("Select at least 1 product to calculate a Gift Emotion Score.", 400);
  }

  const products = await Product.find({ _id: { $in: validIds }, isActive: true, approvalStatus: "APPROVED" });
  if (!products.length) {
    throw new AppError("No valid approved products found for Emotion Score calculation.", 404);
  }

  const items = products.map((p) => p.toJSON());
  const totalCost = items.reduce((s, p) => s + Number(p.effectivePrice ?? p.price), 0);

  // Sub-scores (0-20 each -> total 0-100)
  const occasionMatches = occasion
    ? items.filter((p) => scoreKeywords(occasion, p).length > 0).length
    : 0;
  const occasionRelevance = occasion
    ? Math.min(20, 10 + Math.round((occasionMatches / items.length) * 10))
    : 10;

  const cleanNote = String(personalizationText || "").trim();
  const personalizationScore = cleanNote.length >= 25 ? 20 : cleanNote.length > 0 ? 14 : 6;

  const interestMatches = recipientInterests
    ? items.filter((p) => scoreKeywords(recipientInterests, p).length > 0).length
    : 0;
  const interestAlignment = recipientInterests
    ? Math.min(20, 8 + Math.round((interestMatches / items.length) * 12))
    : 12;

  let budgetFit = 16;
  if (budgetPerHamper && Number(budgetPerHamper) > 0) {
    const ratio = totalCost / Number(budgetPerHamper);
    if (ratio >= 0.7 && ratio <= 1.0) budgetFit = 20;
    else if (ratio > 1.0 && ratio <= 1.15) budgetFit = 13;
    else if (ratio > 1.15) budgetFit = 7;
    else budgetFit = 15;
  }

  const distinctCategories = new Set(items.map((p) => p.category)).size;
  const avgEco = items.reduce((s, p) => s + (p.sustainabilityScore || 80), 0) / items.length;
  const combinationHarmony = Math.min(20, Math.round(distinctCategories * 5 + (avgEco / 100) * 8));

  const totalScore = Math.min(
    100,
    occasionRelevance + personalizationScore + interestAlignment + budgetFit + combinationHarmony
  );

  const improvementTips = [];
  if (personalizationScore < 18) {
    improvementTips.push("Add a personalized greeting card message (25+ characters) or recipient name engraving.");
  }
  if (distinctCategories < 2) {
    improvementTips.push("Combine items from at least 2 complementary categories (e.g., drinkware + artisan card/wellness).");
  }
  if (occasion && occasionMatches === 0) {
    improvementTips.push(`Include an item tailored specifically for "${occasion}".`);
  }
  if (budgetPerHamper && totalCost > Number(budgetPerHamper)) {
    improvementTips.push("Swap one premium item to stay comfortably within target budget.");
  }
  if (!improvementTips.length) {
    improvementTips.push("Strong balance across personalization, occasion theme, eco-quality, and budget.");
  }

  return {
    score: totalScore,
    maxScore: 100,
    grade: totalScore >= 85 ? "Exceptional Gift" : totalScore >= 70 ? "Thoughtful Match" : "Needs Personal Touch",
    breakdown: {
      occasionRelevance,
      personalization: personalizationScore,
      interestAlignment,
      budgetFit,
      combinationHarmony
    },
    totalProductsPrice: Number(totalCost.toFixed(2)),
    improvementTips,
    disclaimer:
      "Illustrative AI-generated recommendation score for gifting guidance only, not a scientifically measured emotional value."
  };
};
