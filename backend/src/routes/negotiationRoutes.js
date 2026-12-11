import { Router } from "express";
import { body, param } from "express-validator";
import {
  buyerRespondToCounter,
  createNegotiationOffer,
  getMyNegotiations,
  sellerRespondToNegotiation
} from "../controllers/negotiationController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.use(authenticate);

router.get("/my", getMyNegotiations);
router.post(
  "/",
  authorizeRoles("BUYER"),
  [
    body("productId").isMongoId().withMessage("Valid productId is required."),
    body("offerPrice").isFloat({ min: 1 }).withMessage("offerPrice must be positive."),
    body("quantity").optional().isInt({ min: 1 }).withMessage("quantity must be at least 1.")
  ],
  validateRequest,
  createNegotiationOffer
);

router.patch(
  "/:id/respond",
  authorizeRoles("SELLER", "ADMIN"),
  [param("id").isMongoId().withMessage("Invalid negotiation ID.")],
  validateRequest,
  sellerRespondToNegotiation
);

router.patch(
  "/:id/buyer-respond",
  authorizeRoles("BUYER"),
  [param("id").isMongoId().withMessage("Invalid negotiation ID.")],
  validateRequest,
  buyerRespondToCounter
);

export default router;
