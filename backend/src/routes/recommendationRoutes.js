import { Router } from "express";
import { body, query } from "express-validator";
import {
  getRecommendationHistory,
  getRecommendations,
  getSuggestedHampers,
  smartSearchRecommendations
} from "../controllers/recommendationController.js";
import { authenticate, optionalAuthenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

const recommendationBodyValidation = [
  body("budgetPerHamper")
    .optional({ values: "falsy" })
    .isFloat({ min: 0 })
    .withMessage("budgetPerHamper must be a non-negative number."),
  body("budget")
    .optional({ values: "falsy" })
    .isFloat({ min: 0 })
    .withMessage("budget must be a non-negative number."),
  body("recipientCount")
    .optional({ values: "falsy" })
    .isInt({ min: 1 })
    .withMessage("recipientCount must be at least 1."),
  body("recipients")
    .optional({ values: "falsy" })
    .isInt({ min: 1 })
    .withMessage("recipients must be at least 1.")
];

const smartSearchValidation = [
  query("query")
    .optional()
    .trim()
    .isLength({ max: 300 })
    .withMessage("Search query cannot exceed 300 characters.")
];

router.post(
  "/",
  optionalAuthenticate,
  recommendationBodyValidation,
  validateRequest,
  getRecommendations
);

router.post(
  "/hampers",
  optionalAuthenticate,
  recommendationBodyValidation,
  validateRequest,
  getSuggestedHampers
);

router.get(
  "/search",
  optionalAuthenticate,
  smartSearchValidation,
  validateRequest,
  smartSearchRecommendations
);

router.get("/history", authenticate, getRecommendationHistory);

export default router;
