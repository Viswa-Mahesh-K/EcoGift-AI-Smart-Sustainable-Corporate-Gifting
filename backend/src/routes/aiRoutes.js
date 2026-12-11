import { Router } from "express";
import { body } from "express-validator";
import {
  getCompatibilityCheck,
  getGiftDetectivePicks,
  getGiftEmotionScore,
  getMoodRecommendations,
  personalShopperChat
} from "../controllers/recommendationController.js";
import { optionalAuthenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.use(optionalAuthenticate);

router.post("/gift-detective", getGiftDetectivePicks);
router.post("/moods", getMoodRecommendations);
router.post(
  "/assistant",
  [body("message").trim().notEmpty().withMessage("message is required.")],
  validateRequest,
  personalShopperChat
);
router.post(
  "/compatibility",
  [body("productIds").isArray({ min: 2 }).withMessage("Provide at least 2 productIds.")],
  validateRequest,
  getCompatibilityCheck
);
router.post(
  "/emotion-score",
  [body("productIds").isArray({ min: 1 }).withMessage("Provide at least 1 productId.")],
  validateRequest,
  getGiftEmotionScore
);

export default router;
