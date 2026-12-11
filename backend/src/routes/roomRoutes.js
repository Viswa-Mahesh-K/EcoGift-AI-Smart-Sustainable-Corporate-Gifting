import { Router } from "express";
import { body, param } from "express-validator";
import {
  checkoutRoomSharedCart,
  createShoppingRoom,
  getMyShoppingRooms,
  joinShoppingRoomByCode,
  modifyRoomItem,
  updateRoomOwnerControls,
  voteRoomItem
} from "../controllers/roomController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validateRequest } from "../middleware/validateMiddleware.js";

const router = Router();

router.use(authenticate, authorizeRoles("BUYER"));

router.get("/my", getMyShoppingRooms);
router.post("/", [body("title").optional().trim()], validateRequest, createShoppingRoom);
router.post("/join/:code", joinShoppingRoomByCode);
router.get("/join/:code", joinShoppingRoomByCode);

router.post(
  "/:id/items",
  [param("id").isMongoId(), body("productId").isMongoId()],
  validateRequest,
  modifyRoomItem
);
router.post(
  "/:id/vote",
  [param("id").isMongoId(), body("productId").isMongoId()],
  validateRequest,
  voteRoomItem
);
router.patch(
  "/:id/controls",
  [param("id").isMongoId()],
  validateRequest,
  updateRoomOwnerControls
);
router.post(
  "/:id/split-checkout",
  [
    param("id").isMongoId(),
    body("deliveryAddress").trim().isLength({ min: 5 }).withMessage("Valid deliveryAddress required.")
  ],
  validateRequest,
  checkoutRoomSharedCart
);

export default router;
