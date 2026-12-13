import { Router } from "express";
import { body, param } from "express-validator";
import {
  addCartItem,
  addToWishlist,
  clearCart,
  createAddress,
  deleteAddress,
  getCart,
  getMyAddresses,
  getMyNotifications,
  getWishlist,
  markAllNotificationsRead,
  markNotificationRead,
  removeCartItem,
  removeFromWishlist,
  syncCart,
  updateAddress,
  updateCartItemQuantity
} from "../controllers/buyerController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.use(authenticate);

// Cart endpoints (BUYER only)
router.get("/cart", authorizeRoles("BUYER"), getCart);
router.put("/cart", authorizeRoles("BUYER"), syncCart);
router.post(
  "/cart/items",
  authorizeRoles("BUYER"),
  [
    body("productId").isMongoId().withMessage("Valid productId is required."),
    body("quantity").optional().isInt({ min: 1 }).withMessage("Quantity must be at least 1.")
  ],
  validateRequest,
  addCartItem
);
router.put(
  "/cart/items/:productId",
  authorizeRoles("BUYER"),
  [
    param("productId").isMongoId().withMessage("Invalid productId."),
    body("quantity").isInt({ min: 0 }).withMessage("Quantity must be a non-negative integer.")
  ],
  validateRequest,
  updateCartItemQuantity
);
router.patch(
  "/cart/items/:productId",
  authorizeRoles("BUYER"),
  [
    param("productId").isMongoId().withMessage("Invalid productId."),
    body("quantity").isInt({ min: 0 }).withMessage("Quantity must be a non-negative integer.")
  ],
  validateRequest,
  updateCartItemQuantity
);
router.delete(
  "/cart/items/:productId",
  authorizeRoles("BUYER"),
  [param("productId").isMongoId().withMessage("Invalid productId.")],
  validateRequest,
  removeCartItem
);
router.delete("/cart", authorizeRoles("BUYER"), clearCart);

// Wishlist endpoints (BUYER only)
router.get("/wishlist", authorizeRoles("BUYER"), getWishlist);
router.post(
  "/wishlist/:productId",
  authorizeRoles("BUYER"),
  [param("productId").isMongoId().withMessage("Invalid productId.")],
  validateRequest,
  addToWishlist
);
router.delete(
  "/wishlist/:productId",
  authorizeRoles("BUYER"),
  [param("productId").isMongoId().withMessage("Invalid productId.")],
  validateRequest,
  removeFromWishlist
);

// Saved delivery addresses (BUYER only)
router.get("/addresses", authorizeRoles("BUYER"), getMyAddresses);
router.post(
  "/addresses",
  authorizeRoles("BUYER"),
  [
    body("fullName").trim().notEmpty().withMessage("Recipient full name is required."),
    body("phone").trim().notEmpty().withMessage("Phone number is required."),
    body("street").trim().notEmpty().withMessage("Street address is required."),
    body("city").trim().notEmpty().withMessage("City is required."),
    body("state").trim().notEmpty().withMessage("State is required."),
    body("pincode").trim().notEmpty().withMessage("Pincode is required.")
  ],
  validateRequest,
  createAddress
);
router.put(
  "/addresses/:id",
  authorizeRoles("BUYER"),
  [param("id").isMongoId().withMessage("Invalid address ID.")],
  validateRequest,
  updateAddress
);
router.delete(
  "/addresses/:id",
  authorizeRoles("BUYER"),
  [param("id").isMongoId().withMessage("Invalid address ID.")],
  validateRequest,
  deleteAddress
);

// Notifications (available to any authenticated user)
router.get("/notifications", getMyNotifications);
router.patch("/notifications/read-all", markAllNotificationsRead);
router.patch(
  "/notifications/:id/read",
  [param("id").isMongoId().withMessage("Invalid notification ID.")],
  validateRequest,
  markNotificationRead
);

export default router;
