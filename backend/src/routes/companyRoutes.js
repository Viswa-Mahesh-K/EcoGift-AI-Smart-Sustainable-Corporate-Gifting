import { Router } from "express";
import { body, param } from "express-validator";
import {
  createCompany,
  getCompanyById,
  updateCompany
} from "../controllers/companyController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

const companyIdValidation = [
  param("id").isMongoId().withMessage("Invalid company ID format.")
];

const createCompanyValidation = [
  body("companyName")
    .trim()
    .notEmpty()
    .withMessage("Company name is required.")
    .isLength({ min: 2, max: 150 })
    .withMessage("Company name must be between 2 and 150 characters."),
  body("gstin")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 20 })
    .withMessage("GSTIN cannot exceed 20 characters."),
  body("contactEmail")
    .optional({ values: "falsy" })
    .trim()
    .isEmail()
    .withMessage("Contact email must be a valid email address."),
  body("contactPhone")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 25 })
    .withMessage("Contact phone cannot exceed 25 characters."),
  body("address")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Address cannot exceed 500 characters.")
];

const updateCompanyValidation = [
  ...companyIdValidation,
  body("companyName")
    .optional()
    .trim()
    .isLength({ min: 2, max: 150 })
    .withMessage("Company name must be between 2 and 150 characters."),
  body("gstin")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 20 })
    .withMessage("GSTIN cannot exceed 20 characters."),
  body("contactEmail")
    .optional({ values: "falsy" })
    .trim()
    .isEmail()
    .withMessage("Contact email must be a valid email address."),
  body("contactPhone")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 25 })
    .withMessage("Contact phone cannot exceed 25 characters."),
  body("address")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Address cannot exceed 500 characters.")
];

router.use(authenticate);

router.post("/", createCompanyValidation, validateRequest, createCompany);
router.get("/:id", companyIdValidation, validateRequest, getCompanyById);
router.put("/:id", updateCompanyValidation, validateRequest, updateCompany);

export default router;
