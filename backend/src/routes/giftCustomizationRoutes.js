import { Router } from "express";
import { param } from "express-validator";
import {
  createGiftCustomization,
  deleteGiftDesign,
  getBuyerGiftDesignLibrary,
  getGiftCustomizationById,
  getPublicGiftPreview,
  suggestGiftWrappingTheme
} from "../controllers/giftCustomizationController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

// Public safe Digital Gift Preview Link (recipient experience, hides buyer account/payment data)
router.get("/preview/:shareToken", getPublicGiftPreview);

router.use(authenticate);

router.post("/ai-suggest", authorizeRoles("BUYER"), suggestGiftWrappingTheme);
router.post("/", authorizeRoles("BUYER"), createGiftCustomization);
router.get("/designs", authorizeRoles("BUYER"), getBuyerGiftDesignLibrary);
router.get("/:id", [param("id").isMongoId()], validateRequest, getGiftCustomizationById);
router.delete("/:id", authorizeRoles("BUYER"), [param("id").isMongoId()], validateRequest, deleteGiftDesign);

export default router;
