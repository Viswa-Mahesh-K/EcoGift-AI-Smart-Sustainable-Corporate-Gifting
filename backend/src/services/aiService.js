import { generateJsonWithGemini, isGeminiConfigured } from "../config/gemini.js";
import { Inventory, Product, RecommendationHistory } from "../models/index.js";

const STOP_WORDS = new Set([
  "for",
  "the",
  "and",
  "with",
  "gift",
  "gifts",
  "need",
  "looking",
  "some",
  "best",
  "good",
  "eco",
  "friendly"
]);

const extractKeywords = (text = "") => {
  return String(text)
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 2 && !STOP_WORDS.has(word));
};

const normalizeRequirements = (raw = {}) => {
  const budgetRaw = raw.budgetPerHamper ?? raw.budget;
  const budgetPerHamper =
    budgetRaw !== undefined && budgetRaw !== null && budgetRaw !== "" && !Number.isNaN(Number(budgetRaw))
      ? Math.max(0, Number(budgetRaw))
      : null;

  const recipientsRaw = raw.recipientCount ?? raw.recipients ?? raw.quantity ?? 1;
  const recipientCount = Math.max(1, parseInt(recipientsRaw, 10) || 1);

  const preferredCategories = Array.isArray(raw.preferredCategories)
    ? raw.preferredCategories.map((c) => String(c).trim()).filter(Boolean)
    : typeof raw.preferredCategories === "string" && raw.preferredCategories.trim()
      ? raw.preferredCategories.split(",").map((c) => c.trim()).filter(Boolean)
      : [];

  return {
    query: String(raw.query || raw.preferences || raw.productPreferences || raw.customRequirements || "").trim(),
    occasion: String(raw.occasion || "").trim(),
    recipientType: String(raw.recipientType || raw.recipient || "").trim(),
    preferredMaterials: String(raw.preferredMaterials || raw.material || "").trim(),
    sustainabilityPreference: String(raw.sustainabilityPreference || "").trim(),
    personalizationRequirements: String(raw.personalizationRequirements || raw.personalization || "").trim(),
    budgetPerHamper,
    recipientCount,
    preferredCategories
  };
};

/**
 * Retrieve active products from MongoDB Atlas enriched with real-time available stock.
 */
const fetchEligibleCatalog = async (recipientCount) => {
  const products = await Product.find({ isActive: true, approvalStatus: "APPROVED" }).sort({
    sustainabilityScore: -1,
    createdAt: -1
  });

  if (!products.length) return [];

  const inventories = await Inventory.find({
    productId: { $in: products.map((p) => p._id) }
  });
  const invMap = new Map(inventories.map((inv) => [String(inv.productId), inv]));

  return products
    .map((prod) => {
      const json = prod.toJSON();
      const inv = invMap.get(String(prod._id));
      const availableStock = inv ? inv.availableStock : 0;
      return {
        ...json,
        availableStock,
        stock: availableStock
      };
    })
    .filter((p) => p.availableStock >= recipientCount);
};

/**
 * Build a validated hamper combo from real catalog items without exceeding budgetPerHamper.
 */
const buildValidatedHamperFromIds = ({
  hamperName,
  items,
  reason,
  catalogMap,
  budgetPerHamper,
  recipientCount
}) => {
  const validatedItems = [];
  let perHamperTotal = 0;

  for (const item of items || []) {
    const product = catalogMap.get(String(item.productId));
    if (!product) continue;

    const requestedQty = Math.max(1, parseInt(item.quantity, 10) || 1);
    if (requestedQty * recipientCount > product.availableStock) continue;

    const lineCost = Number((product.price * requestedQty).toFixed(2));
    if (budgetPerHamper !== null && perHamperTotal + lineCost > budgetPerHamper) {
      continue;
    }

    validatedItems.push({
      productId: product.id,
      productName: product.name,
      category: product.category,
      quantity: requestedQty,
      unitPrice: product.price,
      lineTotal: lineCost,
      image: product.image,
      ecoFriendly: product.ecoFriendly
    });
    perHamperTotal = Number((perHamperTotal + lineCost).toFixed(2));
  }

  if (!validatedItems.length) return null;

  return {
    hamperName: hamperName || "Curated Sustainable Hamper",
    reason: reason || "Selected from verified eco-friendly inventory within budget.",
    items: validatedItems,
    perHamperPrice: perHamperTotal,
    recipientCount,
    estimatedBulkTotal: Number((perHamperTotal * recipientCount).toFixed(2))
  };
};

/**
 * Deterministic rule-based scorer used when Gemini is not configured or unavailable.
 */
const runRuleBasedFallback = (reqData, catalog) => {
  const keywords = extractKeywords(
    `${reqData.query} ${reqData.occasion} ${reqData.recipientType} ${reqData.preferredMaterials} ${reqData.sustainabilityPreference} ${reqData.personalizationRequirements}`
  );
  const preferredLower = reqData.preferredCategories.map((c) => c.toLowerCase());

  const scored = catalog
    .filter((p) => reqData.budgetPerHamper === null || p.price <= reqData.budgetPerHamper)
    .map((product) => {
      let score = product.isEcoFriendly ? 20 : 0;
      score += (product.sustainabilityScore || 0) * 0.4;

      if (reqData.personalizationRequirements && product.customizable) {
        score += 18;
      }

      const haystack =
        `${product.name} ${product.category} ${product.description} ${product.material} ${(product.tags || []).join(" ")}`.toLowerCase();

      const matchedWords = keywords.filter((word) => haystack.includes(word));
      score += matchedWords.length * 25;

      const categoryMatched = preferredLower.some(
        (cat) => product.category.toLowerCase().includes(cat) || cat.includes(product.category.toLowerCase())
      );
      if (categoryMatched) {
        score += 30;
      }

      const reasons = [];
      if (matchedWords.length > 0) {
        reasons.push(`Matches your requirements (${matchedWords.join(", ")})`);
      }
      if (reqData.recipientType) {
        reasons.push(`Curated for ${reqData.recipientType}`);
      }
      if (reqData.personalizationRequirements && product.customizable) {
        reasons.push(`Supports customization (${reqData.personalizationRequirements})`);
      }
      if (categoryMatched) {
        reasons.push(`In preferred category "${product.category}"`);
      }
      if (product.isEcoFriendly) {
        reasons.push(
          `Eco-friendly (${product.material || "sustainable materials"}, score ${product.sustainabilityScore}/100)`
        );
      }
      reasons.push(`${product.availableStock} units in stock (supports ${reqData.recipientCount} recipient(s))`);

      return {
        product,
        score,
        reason: reasons.join("; ")
      };
    })
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price);

  const topRecommendations = scored.slice(0, 6).map(({ product, reason }) => ({
    productId: product.id,
    product,
    reason,
    explanation: reason
  }));

  // Build up to 2 budget-respecting hamper combinations from top scored products
  const suggestedHampers = [];
  const catalogMap = new Map(catalog.map((p) => [p.id, p]));

  if (scored.length > 0) {
    const combo1Items = [];
    let runningCost = 0;
    const seenCategories = new Set();

    for (const { product } of scored) {
      if (combo1Items.length >= 3) break;
      const withinBudget =
        reqData.budgetPerHamper === null || runningCost + product.price <= reqData.budgetPerHamper;
      if (!withinBudget) continue;
      if (seenCategories.has(product.category) && scored.length > 3) continue;

      combo1Items.push({ productId: product.id, quantity: 1 });
      runningCost += product.price;
      seenCategories.add(product.category);
    }

    if (combo1Items.length === 0 && scored[0]) {
      combo1Items.push({ productId: scored[0].product.id, quantity: 1 });
    }

    const hamper1 = buildValidatedHamperFromIds({
      hamperName: reqData.occasion
        ? `${reqData.occasion} Eco Signature Hamper`
        : "Signature Sustainable Gift Hamper",
      items: combo1Items,
      reason: "Balanced eco-friendly gift combination curated within your per-hamper budget and available stock.",
      catalogMap,
      budgetPerHamper: reqData.budgetPerHamper,
      recipientCount: reqData.recipientCount
    });
    if (hamper1) suggestedHampers.push(hamper1);
  }

  return {
    source: "FALLBACK",
    recommendations: topRecommendations,
    suggestedHampers
  };
};

/**
 * Request recommendations from Gemini using ONLY real MongoDB catalog records,
 * then validate every returned product ID, budget constraint, and stock level.
 */
const runGeminiRecommendations = async (reqData, catalog) => {
  const compactCatalog = catalog.map((p) => ({
    productId: p.id,
    name: p.name,
    category: p.category,
    price: p.price,
    availableStock: p.availableStock,
    material: p.material,
    sustainabilityScore: p.sustainabilityScore,
    isEcoFriendly: p.isEcoFriendly,
    description: p.description
  }));

  const systemInstruction = [
    "You are a B2B sustainable corporate gifting advisor.",
    "STRICT RULE: You may ONLY select products from the provided catalog JSON using their exact productId strings.",
    "NEVER invent product IDs, product names, prices, or stock quantities.",
    "Respect budgetPerHamper (sum of unit prices in a hamper must not exceed budgetPerHamper when provided).",
    "Ensure each product's quantity * recipientCount does not exceed its availableStock.",
    "Return valid JSON only with keys: recommendations (array of { productId, reason }) and suggestedHampers (array of { hamperName, reason, items: [{ productId, quantity }] })."
  ].join(" ");

  const prompt = JSON.stringify({
    customerRequirements: reqData,
    catalog: compactCatalog
  });

  const aiResponse = await generateJsonWithGemini({ systemInstruction, prompt });
  const catalogMap = new Map(catalog.map((p) => [p.id, p]));

  const seenIds = new Set();
  const validatedRecommendations = [];

  for (const rec of aiResponse?.recommendations || []) {
    const prod = catalogMap.get(String(rec?.productId));
    if (!prod || seenIds.has(prod.id)) continue;
    if (reqData.budgetPerHamper !== null && prod.price > reqData.budgetPerHamper) continue;

    seenIds.add(prod.id);
    const reason =
      String(rec.reason || "").trim() ||
      `Recommended sustainable option (${prod.sustainabilityScore}/100 sustainability score).`;

    validatedRecommendations.push({
      productId: prod.id,
      product: prod,
      reason,
      explanation: reason
    });
  }

  const validatedHampers = (aiResponse?.suggestedHampers || [])
    .map((h) =>
      buildValidatedHamperFromIds({
        hamperName: h?.hamperName,
        items: h?.items,
        reason: h?.reason,
        catalogMap,
        budgetPerHamper: reqData.budgetPerHamper,
        recipientCount: reqData.recipientCount
      })
    )
    .filter(Boolean);

  if (validatedRecommendations.length === 0 && validatedHampers.length === 0) {
    throw new Error("Gemini returned no valid catalog matches within constraints.");
  }

  return {
    source: "GEMINI",
    recommendations: validatedRecommendations,
    suggestedHampers: validatedHampers
  };
};

/**
 * Generate validated AI product recommendations (with rule-based fallback if Gemini is unavailable).
 */
export const getAIRecommendations = async (rawRequirements, userId = null) => {
  const reqData = normalizeRequirements(rawRequirements);
  const catalog = await fetchEligibleCatalog(reqData.recipientCount);

  if (catalog.length === 0) {
    return {
      source: "FALLBACK",
      requirements: reqData,
      recommendations: [],
      suggestedHampers: [],
      message: `No active products currently have at least ${reqData.recipientCount} unit(s) in stock.`
    };
  }

  let result;
  let fallbackReason = null;

  if (isGeminiConfigured()) {
    try {
      result = await runGeminiRecommendations(reqData, catalog);
    } catch (error) {
      fallbackReason = error.message;
      console.warn(`[AI] Gemini unavailable, using rule-based fallback: ${error.message}`);
      result = runRuleBasedFallback(reqData, catalog);
    }
  } else {
    fallbackReason = "GEMINI_API_KEY is not configured; used rule-based sustainability matcher.";
    result = runRuleBasedFallback(reqData, catalog);
  }

  // Persist recommendation history (best-effort)
  await RecommendationHistory.create({
    userId: userId || null,
    query: reqData.query,
    budgetPerHamper: reqData.budgetPerHamper,
    recipientCount: reqData.recipientCount,
    occasion: reqData.occasion,
    sustainabilityPreference: reqData.sustainabilityPreference,
    preferredCategories: reqData.preferredCategories,
    source: result.source,
    recommendedProducts: result.recommendations.map((r) => ({
      productId: r.product._id,
      productName: r.product.name,
      price: r.product.price,
      reason: r.reason
    }))
  });

  return {
    source: result.source,
    ...(fallbackReason && result.source === "FALLBACK" && { fallbackNote: fallbackReason }),
    requirements: reqData,
    recommendations: result.recommendations,
    suggestedHampers: result.suggestedHampers
  };
};
