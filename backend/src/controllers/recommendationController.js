import { RecommendationHistory } from "../models/index.js";
import {
  calculateGiftEmotionScore,
  checkProductCompatibility,
  recommendByMoods,
  runGiftDetective,
  runPersonalShopperAssistant
} from "../services/aiEcosystemService.js";
import { getAIRecommendations } from "../services/aiService.js";

/**
 * POST /api/recommendations | POST /api/ai/recommendations
 * Recommend sustainable products & hamper combinations from live inventory.
 */
export const getRecommendations = async (req, res) => {
  const result = await getAIRecommendations(req.body, req.user?._id || null);

  res.status(200).json({
    success: true,
    source: result.source,
    ...(result.fallbackNote && { fallbackNote: result.fallbackNote }),
    ...(result.message && { message: result.message }),
    recommendations: result.recommendations,
    suggestedHampers: result.suggestedHampers,
    data: result
  });
};

/**
 * POST /api/recommendations/hampers
 * Return curated sustainable hamper combinations respecting budget and stock.
 */
export const getSuggestedHampers = async (req, res) => {
  const result = await getAIRecommendations(req.body, req.user?._id || null);

  res.status(200).json({
    success: true,
    source: result.source,
    ...(result.fallbackNote && { fallbackNote: result.fallbackNote }),
    hampers: result.suggestedHampers,
    suggestedHampers: result.suggestedHampers,
    recommendations: result.recommendations,
    data: result
  });
};

/**
 * GET /api/recommendations/search?query=...
 * Natural language product recommendation search (matches frontend Recommendations.jsx).
 */
export const smartSearchRecommendations = async (req, res) => {
  const requirements = {
    query: req.query.query || req.query.q || "",
    budgetPerHamper: req.query.budgetPerHamper ?? req.query.budget,
    recipientCount: req.query.recipientCount ?? req.query.recipients ?? 1,
    recipientType: req.query.recipientType || "",
    occasion: req.query.occasion || "",
    sustainabilityPreference: req.query.sustainabilityPreference || "",
    personalizationRequirements: req.query.personalizationRequirements || "",
    preferredCategories: req.query.preferredCategories
  };

  const result = await getAIRecommendations(requirements, req.user?._id || null);

  res.status(200).json({
    success: true,
    source: result.source,
    ...(result.fallbackNote && { fallbackNote: result.fallbackNote }),
    recommendations: result.recommendations,
    suggestedHampers: result.suggestedHampers,
    data: result
  });
};

/**
 * GET /api/recommendations/history
 * Retrieve the authenticated user's past AI recommendation queries.
 */
export const getRecommendationHistory = async (req, res) => {
  const history = await RecommendationHistory.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(20);

  const items = history.map((entry) => entry.toJSON());

  res.status(200).json({
    success: true,
    history: items,
    data: items
  });
};

export const getGiftDetectivePicks = async (req, res) => {
  const result = await runGiftDetective(req.body, req.user?._id || null);
  res.status(200).json({ success: true, ...result, data: result });
};

export const getMoodRecommendations = async (req, res) => {
  const result = await recommendByMoods(req.body, req.user?._id || null);
  res.status(200).json({ success: true, ...result, data: result });
};

export const personalShopperChat = async (req, res) => {
  const result = await runPersonalShopperAssistant(req.body, req.user?._id || null);
  res.status(200).json({ success: true, ...result, data: result });
};

export const getCompatibilityCheck = async (req, res) => {
  const result = await checkProductCompatibility(req.body);
  res.status(200).json({ success: true, ...result, data: result });
};

export const getGiftEmotionScore = async (req, res) => {
  const result = await calculateGiftEmotionScore(req.body);
  res.status(200).json({ success: true, ...result, data: result });
};
