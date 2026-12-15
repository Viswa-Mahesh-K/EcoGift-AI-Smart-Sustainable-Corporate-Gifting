import { Router } from "express";
import { body, param } from "express-validator";
import {
  downloadQuotationPDF,
  generateQuotation,
  getMyQuotations,
  getQuotationById,
  handleAdminUpdateQuotationStatus,
  handleApproveQuotation,
  handleRejectQuotation,
  handleRequestRevision,
  handleSellerRespondQuotation
} from "../controllers/quotationController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.use(authenticate);

const idValidation = [
  param("id").isMongoId().withMessage("Invalid quotation ID format.")
];

const generateQuotationValidation = [
  body("hamperId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("Invalid hamperId format."),
  body("items")
    .optional()
    .isArray({ min: 1 })
    .withMessage("items must be a non-empty array when provided."),
  body("items.*.productId")
    .optional()
    .isMongoId()
    .withMessage("Each item must contain a valid productId."),
  body("items.*.quantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Each item quantity must be at least 1."),
  body("hamperCount")
    .optional()
    .isInt({ min: 1 })
    .withMessage("hamperCount must be at least 1."),
  body("recipientCount")
    .optional()
    .isInt({ min: 1 })
    .withMessage("recipientCount must be at least 1."),
  body("validDays")
    .optional()
    .isInt({ min: 1, max: 60 })
    .withMessage("validDays must be between 1 and 60.")
];

const revisionValidation = [
  ...idValidation,
  body("items")
    .optional()
    .isArray({ min: 1 })
    .withMessage("items must be a non-empty array when provided."),
  body("items.*.productId")
    .optional()
    .isMongoId()
    .withMessage("Each item must contain a valid productId."),
  body("items.*.quantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Each item quantity must be at least 1.")
];

// Keep /my before /:id
router.get("/", getMyQuotations);
router.get("/my", getMyQuotations);
router.post("/", generateQuotationValidation, validateRequest, generateQuotation);
router.post("/generate", generateQuotationValidation, validateRequest, generateQuotation);

router.get("/:id", idValidation, validateRequest, getQuotationById);
router.get("/:id/pdf", idValidation, validateRequest, downloadQuotationPDF);

// Support both PATCH .../approve (REST spec) and PUT .../accept (existing frontend)
router.patch("/:id/approve", idValidation, validateRequest, handleApproveQuotation);
router.put("/:id/accept", idValidation, validateRequest, handleApproveQuotation);

router.patch("/:id/reject", idValidation, validateRequest, handleRejectQuotation);
router.put("/:id/reject", idValidation, validateRequest, handleRejectQuotation);

router.patch("/:id/revision", revisionValidation, validateRequest, handleRequestRevision);
router.put("/:id/revision", revisionValidation, validateRequest, handleRequestRevision);

router.patch(
  "/:id/respond",
  authorizeRoles("SELLER", "ADMIN"),
  [
    ...idValidation,
    body("status").optional().isString()
  ],
  validateRequest,
  handleSellerRespondQuotation
);

router.patch(
  "/:id/status",
  authorizeRoles("ADMIN"),
  [
    ...idValidation,
    body("status").notEmpty().withMessage("status is required.")
  ],
  validateRequest,
  handleAdminUpdateQuotationStatus
);

export default router;
