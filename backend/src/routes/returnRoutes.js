import { Router } from "express";
import { body, param } from "express-validator";
import { uploadMultipleImages } from "../config/cloudinary.js";
import {
  addSellerReturnNote,
  adminProcessReturnRequest,
  createReturnRequest,
  listReturnRequests
} from "../controllers/returnController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";
import { RETURN_REASONS, RETURN_STATUSES } from "../models/index.js";

const router = Router();

const optionalReturnUpload = (req, res, next) => {
  if (req.is("multipart/form-data")) {
    return uploadMultipleImages(req, res, next);
  }
  return next();
};

router.use(authenticate);

router.get("/my", listReturnRequests);
router.get("/", listReturnRequests);

router.post(
  "/",
  authorizeRoles("BUYER"),
  optionalReturnUpload,
  [
    body("orderId").isMongoId().withMessage("Valid orderId is required."),
    body("productId").isMongoId().withMessage("Valid productId is required."),
    body("reason").optional().isIn(RETURN_REASONS),
    body("description").trim().isLength({ min: 5, max: 1000 }).withMessage("Provide problem details (5-1000 chars).")
  ],
  validateRequest,
  createReturnRequest
);

router.patch(
  "/:id/seller-note",
  authorizeRoles("SELLER"),
  [
    param("id").isMongoId().withMessage("Invalid return ID."),
    body("sellerNote").trim().notEmpty().withMessage("sellerNote is required.")
  ],
  validateRequest,
  addSellerReturnNote
);

router.patch(
  "/:id/process",
  authorizeRoles("ADMIN"),
  [
    param("id").isMongoId().withMessage("Invalid return ID."),
    body("status").isIn(RETURN_STATUSES).withMessage("Invalid return status.")
  ],
  validateRequest,
  adminProcessReturnRequest
);

export default router;
