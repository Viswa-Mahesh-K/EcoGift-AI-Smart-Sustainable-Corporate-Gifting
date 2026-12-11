import { generateJsonWithGemini, isGeminiConfigured } from "../config/gemini.js";
import { Inventory, Order, Product, SellerEarning } from "../models/index.js";

/**
 * FEATURE 11: AI PRODUCT STORY GENERATOR
 * Generates title options, rich story, highlights, SEO keywords, and social media copy
 * strictly based on seller-supplied product attributes.
 */
export const generateSellerProductStory = async ({
  name = "",
  category = "Sustainable Gift",
  material = "Eco-certified materials",
  price = 0,
  features = ""
}) => {
  const cleanName = String(name || "").trim() || "Artisan Sustainable Gift";
  const cleanCat = String(category || "Corporate Gift").trim();
  const cleanMat = String(material || "Natural sustainable material").trim();
  const cleanFeatures = String(features || "").trim();

  if (isGeminiConfigured()) {
    try {
      const aiResp = await generateJsonWithGemini({
        systemInstruction:
          "You are an ethical luxury copywriter for EcoGifts. Craft engaging product copy from ONLY the seller-provided product attributes.",
        prompt: JSON.stringify({
          product: { name: cleanName, category: cleanCat, material: cleanMat, price, features: cleanFeatures },
          schema: {
            suggestedTitles: ["3 compelling eco-product titles"],
            description: "2-sentence clear e-commerce product description",
            story: "3-sentence artisan sustainability origin & gifting story",
            marketingCaption: "short punchy social caption with emojis",
            highlights: ["4 bullet highlights"],
            seoKeywords: ["6 comma-ready keywords"],
            socialDescription: "short social post copy"
          }
        })
      });
      if (aiResp?.story && aiResp?.description) {
        return { source: "GEMINI", ...aiResp };
      }
    } catch (err) {
      console.warn("[SellerStoryAI] Gemini fallback:", err.message);
    }
  }

  return {
    source: "FALLBACK",
    suggestedTitles: [
      cleanName,
      `${cleanName} — Handcrafted ${cleanMat} Edition`,
      `Eco-Signature ${cleanName} (${cleanCat})`
    ],
    description: `${cleanName} combines thoughtful ${cleanCat.toLowerCase()} utility with ${cleanMat} craftsmanship${cleanFeatures ? `, featuring ${cleanFeatures}` : ""}. Designed for modern corporate and celebratory gifting.`,
    story: `Crafted using responsibly sourced ${cleanMat}, ${cleanName} replaces disposable gifting with lasting everyday utility. Each piece ships in recyclable plastic-free packaging ready to leave a memorable impression.`,
    marketingCaption: `Celebrate meaningfully with ${cleanName} ✨ Crafted from ${cleanMat} at ₹${Number(price) || 0}.`,
    highlights: [
      `Made with ${cleanMat}`,
      `Ideal for ${cleanCat} & eco gifting`,
      cleanFeatures || "Zero-plastic recyclable presentation packaging",
      "Ready for individual & bulk corporate orders"
    ],
    seoKeywords: [
      cleanName.toLowerCase(),
      `sustainable ${cleanCat.toLowerCase()}`,
      `${cleanMat.toLowerCase()} gift`,
      "eco friendly corporate gift",
      "green gifting india",
      "conscious luxury gift"
    ],
    socialDescription: `Upgrade your gifting with ${cleanName}. Consciously crafted from ${cleanMat} for thoughtful celebrations and corporate milestones.`
  };
};

/**
 * FEATURE 14: AI SELLER GROWTH ADVISOR
 * Computes real sales, revenue, top sellers, slow-moving stock, low-stock warnings,
 * and pricing/bundling advice strictly from real Seller MongoDB collections.
 */
export const buildSellerGrowthAdvisor = async (sellerId) => {
  const [products, orders, earnings] = await Promise.all([
    Product.find({ sellerId, isActive: true }),
    Order.find({ "items.sellerId": sellerId, status: { $ne: "CANCELLED" } }).sort({ createdAt: -1 }),
    SellerEarning.find({ sellerId })
  ]);

  const invs = products.length
    ? await Inventory.find({ productId: { $in: products.map((p) => p._id) } })
    : [];
  const invMap = new Map(invs.map((i) => [String(i.productId), i]));

  const unitsByProduct = new Map();
  const revenueByProduct = new Map();
  let totalOrders = orders.length;
  let totalGrossSales = 0;

  for (const order of orders) {
    for (const item of order.items || []) {
      if (String(item.sellerId) !== String(sellerId)) continue;
      const pid = String(item.productId);
      unitsByProduct.set(pid, (unitsByProduct.get(pid) || 0) + (Number(item.quantity) || 0));
      revenueByProduct.set(pid, (revenueByProduct.get(pid) || 0) + (Number(item.totalPrice) || 0));
      totalGrossSales += Number(item.totalPrice) || 0;
    }
  }

  const totalNetEarnings = Number(
    earnings.reduce((s, e) => s + (Number(e.netEarning) || 0), 0).toFixed(2)
  );

  const productPerf = products.map((p) => {
    const pid = String(p._id);
    const inv = invMap.get(pid);
    const availableStock = inv ? inv.availableStock : 0;
    const reorderLevel = inv ? inv.reorderLevel : 15;
    const unitsSold = unitsByProduct.get(pid) || 0;
    const productRevenue = Number((revenueByProduct.get(pid) || 0).toFixed(2));
    return {
      productId: pid,
      name: p.name,
      category: p.category,
      price: p.price,
      discountPercentage: p.discountPercentage || 0,
      approvalStatus: p.approvalStatus,
      availableStock,
      reorderLevel,
      unitsSold,
      revenue: productRevenue
    };
  });

  const bestSellingProducts = [...productPerf]
    .filter((p) => p.unitsSold > 0)
    .sort((a, b) => b.unitsSold - a.unitsSold)
    .slice(0, 5);

  const slowMovingProducts = productPerf
    .filter((p) => p.approvalStatus === "APPROVED" && p.unitsSold === 0 && p.availableStock > 10)
    .slice(0, 5);

  const lowStockWarnings = productPerf.filter((p) => p.availableStock <= p.reorderLevel);

  const suggestions = [];
  if (lowStockWarnings.length) {
    suggestions.push(
      `Restock ${lowStockWarnings.length} product(s) near or below reorder threshold (${lowStockWarnings.map((p) => p.name).slice(0, 2).join(", ")}).`
    );
  }
  if (slowMovingProducts.length) {
    suggestions.push(
      `Consider adding a 10%–15% seasonal discount or Gift Hamper tag on ${slowMovingProducts[0].name} to stimulate demand on ${slowMovingProducts[0].availableStock} idle units.`
    );
  }
  if (bestSellingProducts.length) {
    suggestions.push(
      `Your top performer "${bestSellingProducts[0].name}" has ${bestSellingProducts[0].unitsSold} units ordered—feature it in Wedding Gifts or Eco Deskware bundles.`
    );
  }
  const pendingApprovalCount = products.filter((p) => p.approvalStatus === "PENDING").length;
  if (pendingApprovalCount > 0) {
    suggestions.push(`${pendingApprovalCount} submitted product(s) are awaiting Admin review.`);
  }
  if (!suggestions.length) {
    suggestions.push("Keep catalog photography crisp, eco scores above 85, and inventory replenished for peak corporate gifting cycles.");
  }

  let aiNarrative = "";
  let source = "FALLBACK";
  if (isGeminiConfigured() && productPerf.length) {
    try {
      const aiResp = await generateJsonWithGemini({
        systemInstruction:
          "You are an AI Seller Growth Advisor. Base advice strictly on the actual metrics provided. Never invent sales numbers.",
        prompt: JSON.stringify({
          metrics: { totalOrders, totalGrossSales, totalNetEarnings, bestSellingProducts, slowMovingProducts, lowStockWarnings },
          schema: {
            executiveInsight: "2-sentence strategic summary grounded in provided figures",
            actionItems: ["3 concrete recommendations"]
          }
        })
      });
      if (aiResp?.executiveInsight) {
        aiNarrative = aiResp.executiveInsight;
        if (Array.isArray(aiResp.actionItems)) {
          suggestions.push(...aiResp.actionItems.slice(0, 3));
        }
        source = "GEMINI";
      }
    } catch {
      // keep factual DB advisor output
    }
  }

  return {
    source,
    summary: {
      totalProducts: products.length,
      totalOrders,
      totalGrossSales: Number(totalGrossSales.toFixed(2)),
      totalNetEarnings
    },
    bestSellingProducts,
    slowMovingProducts,
    lowStockWarnings,
    executiveInsight:
      aiNarrative ||
      `Analyzed ${products.length} active listing(s) across ${totalOrders} order(s) totaling ₹${totalGrossSales.toLocaleString("en-IN")} gross sales.`,
    suggestions: Array.from(new Set(suggestions))
  };
};
