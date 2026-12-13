import { AppError } from "../middleware/errorMiddleware.js";
import { Notification, Product, ShoppingRoom } from "../models/index.js";
import { createDirectOrder } from "../services/orderService.js";
import { broadcastRoomUpdate } from "../services/roomSocketService.js";

const assertRoomMember = (room, userId) => {
  const isOwner = String(room.ownerId) === String(userId);
  const isParticipant = room.participants.some((p) => String(p.userId) === String(userId));
  if (!isOwner && !isParticipant) {
    throw new AppError("Access denied. Join this room via invite code first.", 403);
  }
};

export const createShoppingRoom = async (req, res) => {
  const title = String(req.body.title || "Collaborative Gifting Room").trim();
  const room = await ShoppingRoom.create({
    title,
    ownerId: req.user._id,
    ownerName: req.user.name,
    participants: [
      {
        userId: req.user._id,
        name: req.user.name,
        email: req.user.email
      }
    ]
  });

  const json = room.toJSON();
  res.status(201).json({
    success: true,
    message: "Collaborative shopping room created.",
    room: json,
    data: json
  });
};

export const getMyShoppingRooms = async (req, res) => {
  const rooms = await ShoppingRoom.find({
    $or: [{ ownerId: req.user._id }, { "participants.userId": req.user._id }]
  }).sort({ createdAt: -1 });

  const list = rooms.map((r) => r.toJSON());
  res.status(200).json({
    success: true,
    rooms: list,
    data: { rooms: list }
  });
};

export const joinShoppingRoomByCode = async (req, res) => {
  const code = String(req.params.code || "").trim().toUpperCase();
  const room = await ShoppingRoom.findOne({ roomCode: code });
  if (!room) {
    throw new AppError("Shopping room not found for this invite code.", 404);
  }

  if (room.status === "CLOSED") {
    throw new AppError("This collaborative room has been closed by the owner.", 400);
  }

  const already = room.participants.some((p) => String(p.userId) === String(req.user._id));
  if (!already) {
    if (room.isLocked) {
      throw new AppError("Room is currently locked by the owner; new members cannot join.", 403);
    }
    room.participants.push({
      userId: req.user._id,
      name: req.user.name,
      email: req.user.email
    });
    await room.save();
  }

  const json = room.toJSON();
  broadcastRoomUpdate(json);

  res.status(200).json({
    success: true,
    room: json,
    data: json
  });
};

export const modifyRoomItem = async (req, res) => {
  const { productId, action = "ADD", quantity = 1, wishlistOnly = false } = req.body;
  const room = await ShoppingRoom.findById(req.params.id);
  if (!room) throw new AppError("Shopping room not found.", 404);

  assertRoomMember(room, req.user._id);
  if (room.status !== "OPEN") {
    throw new AppError(`Room cannot be modified (status: ${room.status}).`, 400);
  }
  if (room.isLocked && String(room.ownerId) !== String(req.user._id)) {
    throw new AppError("Room items are locked by the room owner.", 403);
  }

  const act = String(action).toUpperCase();
  if (act === "REMOVE") {
    room.items = room.items.filter((i) => String(i.productId) !== String(productId));
  } else {
    const product = await Product.findOne({ _id: productId, isActive: true, approvalStatus: "APPROVED" });
    if (!product) throw new AppError("Approved product not found.", 404);

    const existing = room.items.find((i) => String(i.productId) === String(product._id));
    if (existing) {
      if (act === "TOGGLE_WISHLIST") {
        existing.wishlistOnly = !existing.wishlistOnly;
      } else {
        existing.quantity = Math.max(1, parseInt(quantity, 10) || 1);
        existing.wishlistOnly = Boolean(wishlistOnly);
      }
    } else {
      room.items.push({
        productId: product._id,
        productName: product.name,
        price: Number(product.effectivePrice ?? product.price),
        image: product.imageUrl || "",
        quantity: Math.max(1, parseInt(quantity, 10) || 1),
        wishlistOnly: Boolean(wishlistOnly),
        addedBy: req.user._id,
        addedByName: req.user.name,
        votes: [req.user._id]
      });
    }
  }

  await room.save();
  const json = room.toJSON();
  broadcastRoomUpdate(json);

  res.status(200).json({
    success: true,
    room: json,
    data: json
  });
};

export const voteRoomItem = async (req, res) => {
  const { productId } = req.body;
  const room = await ShoppingRoom.findById(req.params.id);
  if (!room) throw new AppError("Shopping room not found.", 404);
  assertRoomMember(room, req.user._id);

  const item = room.items.find((i) => String(i.productId) === String(productId));
  if (!item) throw new AppError("Item not found in room.", 404);

  const userIdStr = String(req.user._id);
  const idx = item.votes.findIndex((v) => String(v) === userIdStr);
  if (idx >= 0) item.votes.splice(idx, 1);
  else item.votes.push(req.user._id);

  await room.save();
  const json = room.toJSON();
  broadcastRoomUpdate(json);

  res.status(200).json({ success: true, room: json, data: json });
};

export const updateRoomOwnerControls = async (req, res) => {
  const room = await ShoppingRoom.findById(req.params.id);
  if (!room) throw new AppError("Shopping room not found.", 404);

  if (String(room.ownerId) !== String(req.user._id) && req.user.role !== "ADMIN") {
    throw new AppError("Only the room owner can change room controls.", 403);
  }

  if (typeof req.body.isLocked === "boolean") room.isLocked = req.body.isLocked;
  if (req.body.status && ["OPEN", "CLOSED"].includes(String(req.body.status).toUpperCase())) {
    room.status = String(req.body.status).toUpperCase();
  }
  await room.save();

  const json = room.toJSON();
  broadcastRoomUpdate(json);
  res.status(200).json({ success: true, room: json, data: json });
};

export const checkoutRoomSharedCart = async (req, res) => {
  const { deliveryAddress, splitEvenly = true } = req.body;
  const room = await ShoppingRoom.findById(req.params.id);
  if (!room) throw new AppError("Shopping room not found.", 404);

  if (String(room.ownerId) !== String(req.user._id)) {
    throw new AppError("Only the room owner can initiate shared room checkout.", 403);
  }

  const cartItems = room.items.filter((i) => !i.wishlistOnly);
  if (!cartItems.length) {
    throw new AppError("Room shared cart has no checkout items (wishlist-only items excluded).", 400);
  }

  const order = await createDirectOrder({
    user: req.user,
    items: cartItems.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    deliveryAddress,
    paymentMethod: "SANDBOX"
  });

  const participantCount = Math.max(1, room.participants.length);
  const perMemberShare = Number((order.totalAmount / participantCount).toFixed(2));
  if (splitEvenly) {
    room.participants.forEach((p) => {
      p.splitAmountPaid = perMemberShare;
    });
  }
  room.status = "CHECKED_OUT";
  room.orderId = order._id;
  await room.save();

  for (const p of room.participants) {
    await Notification.create({
      userId: p.userId,
      title: `Collaborative Order ${order.orderNumber} Placed`,
      message: `Room "${room.title}" checked out. Split share: ₹${perMemberShare} per participant.`,
      type: "ORDER",
      relatedId: String(order._id)
    });
  }

  const json = room.toJSON();
  broadcastRoomUpdate(json);

  res.status(201).json({
    success: true,
    message: "Collaborative shared cart order created with split breakdown.",
    order: order.toJSON(),
    splitDetails: { participantCount, perMemberShare, totalAmount: order.totalAmount },
    room: json
  });
};
