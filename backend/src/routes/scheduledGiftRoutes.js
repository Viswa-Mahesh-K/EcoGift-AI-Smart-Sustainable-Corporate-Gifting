import { Router } from "express";
import { body, param } from "express-validator";
import {
  cancelScheduledGift,
  createScheduledGift,
  getMyScheduledGifts,
  triggerSchedulerSweep
} from "../controllers/scheduledGiftController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.use(authenticate);

router.get("/my", authorizeRoles("BUYER"), getMyScheduledGifts);
router.post(
  "/",
  authorizeRoles("BUYER"),
  [
    body("recipientName").trim().notEmpty().withMessage("recipientName is required."),
    body("occasion").trim().notEmpty().withMessage("occasion is required."),
    body("scheduledDate").isISO8601().withMessage("Valid ISO scheduledDate is required."),
    body("deliveryAddress").trim().isLength({ min: 5 }).withMessage("Valid deliveryAddress is required."),
    body("items").isArray({ min: 1 }).withMessage("At least 1 product item is required.")
  ],
  validateRequest,
  createScheduledGift
);
router.patch("/:id/cancel", authorizeRoles("BUYER"), [param("id").isMongoId()], validateRequest, cancelScheduledGift);
router.post("/sweep", authorizeRoles("ADMIN"), triggerSchedulerSweep);

export default router;
