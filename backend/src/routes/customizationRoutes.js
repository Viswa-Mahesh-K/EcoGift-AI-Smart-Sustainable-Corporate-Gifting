import { Router } from "express";
import { body, param } from "express-validator";
import { uploadSingleImage } from "../config/cloudinary.js";
import {
  createCustomization,
  deleteCustomization,
  getMyCustomizations
} from "../controllers/customizationController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

const optionalSingleUpload = (req, res, next) => {
  if (req.is("multipart/form-data")) {
    return uploadSingleImage(req, res, next);
  }
  return next();
};

router.use(authenticate, authorizeRoles("BUYER"));

router.get("/my", getMyCustomizations);
router.post(
  "/",
  optionalSingleUpload,
  [body("productId").isMongoId().withMessage("Valid productId is required.")],
  validateRequest,
  createCustomization
);
router.delete(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid customization ID.")],
  validateRequest,
  deleteCustomization
);

export default router;
