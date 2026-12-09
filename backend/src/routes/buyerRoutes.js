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
  updateAddress
} from "../controllers/buyerController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.use(authenticate);

// Cart endpoints
router.get("/cart", getCart);
router.put("/cart", syncCart);
router.post(
  "/cart/items",
  [
    body("productId").isMongoId().withMessage("Valid productId is required."),
    body("quantity").optional().isInt({ min: 1 }).withMessage("Quantity must be at least 1.")
  ],
  validateRequest,
  addCartItem
);
router.delete(
  "/cart/items/:productId",
  [param("productId").isMongoId().withMessage("Invalid productId.")],
  validateRequest,
  removeCartItem
);
router.delete("/cart", clearCart);

// Wishlist endpoints
router.get("/wishlist", getWishlist);
router.post(
  "/wishlist/:productId",
  [param("productId").isMongoId().withMessage("Invalid productId.")],
  validateRequest,
  addToWishlist
);
router.delete(
  "/wishlist/:productId",
  [param("productId").isMongoId().withMessage("Invalid productId.")],
  validateRequest,
  removeFromWishlist
);

// Saved delivery addresses
router.get("/addresses", getMyAddresses);
router.post(
  "/addresses",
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
  [param("id").isMongoId().withMessage("Invalid address ID.")],
  validateRequest,
  updateAddress
);
router.delete(
  "/addresses/:id",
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
