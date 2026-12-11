import { Router } from "express";
import { body, param } from "express-validator";
import { uploadMultipleImages } from "../config/cloudinary.js";
import {
  createGiftMemory,
  deleteGiftMemory,
  getMyGiftMemories,
  getSharedMemoryByToken,
  toggleMemoryShare
} from "../controllers/memoryController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

const optionalMemoryUpload = (req, res, next) => {
  if (req.is("multipart/form-data")) {
    return uploadMultipleImages(req, res, next);
  }
  return next();
};

// Public read-only access ONLY via explicit shared token
router.get("/shared/:shareToken", getSharedMemoryByToken);

router.use(authenticate, authorizeRoles("BUYER"));

router.get("/my", getMyGiftMemories);
router.post(
  "/",
  optionalMemoryUpload,
  [
    body("title").trim().notEmpty().withMessage("Memory title is required."),
    body("recipientName").trim().notEmpty().withMessage("recipientName is required."),
    body("occasion").trim().notEmpty().withMessage("occasion is required.")
  ],
  validateRequest,
  createGiftMemory
);
router.patch("/:id/share", [param("id").isMongoId()], validateRequest, toggleMemoryShare);
router.delete("/:id", [param("id").isMongoId()], validateRequest, deleteGiftMemory);

export default router;
