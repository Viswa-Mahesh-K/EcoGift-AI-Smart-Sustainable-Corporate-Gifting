import mongoose from "mongoose";
import { Notification, ScheduledGift, User } from "../models/index.js";
import { createDirectOrder } from "./orderService.js";

let schedulerTimer = null;

/**
 * Process due reminders and scheduled gift dispatches.
 * Exported directly so integration tests can verify reminder/dispatch execution deterministically.
 */
export const runDueScheduledGiftSweep = async (now = new Date()) => {
  if (mongoose.connection.readyState !== 1) {
    return { remindersDispatched: 0, ordersCreated: 0, skipped: "DB_DISCONNECTED" };
  }

  const activeSchedules = await ScheduledGift.find({
    status: { $in: ["SCHEDULED", "REMINDER_SENT"] }
  });

  let remindersDispatched = 0;
  let ordersCreated = 0;

  for (const gift of activeSchedules) {
    const schedMs = new Date(gift.scheduledDate).getTime();
    const reminderAtMs = schedMs - (gift.reminderDaysBefore || 2) * 24 * 60 * 60 * 1000;

    if (gift.status === "SCHEDULED" && now.getTime() >= reminderAtMs) {
      await Notification.create({
        userId: gift.userId,
        title: `Upcoming Gift Reminder: ${gift.occasion}`,
        message: `Scheduled gift for ${gift.recipientName} (${gift.occasion}) is set for ${new Date(gift.scheduledDate).toLocaleDateString("en-IN")}.`,
        type: "SYSTEM",
        relatedId: String(gift._id)
      });
      gift.status = "REMINDER_SENT";
      gift.reminderSentAt = now;
      await gift.save();
      remindersDispatched += 1;
    }

    if (now.getTime() >= schedMs && !gift.orderId && gift.items?.length) {
      try {
        const buyer = await User.findById(gift.userId);
        if (buyer) {
          const order = await createDirectOrder({
            user: buyer,
            items: gift.items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
            deliveryAddress: gift.deliveryAddress,
            deliveryDate: gift.scheduledDate,
            isScheduled: true,
            occasion: gift.occasion,
            recipientName: gift.recipientName,
            giftNote: gift.giftMessage,
            paymentMethod: "SANDBOX"
          });
          gift.orderId = order._id;
          gift.status = "ORDER_CREATED";
          await gift.save();
          ordersCreated += 1;
        }
      } catch (err) {
        console.warn(`[Scheduler] Could not auto-convert ScheduledGift ${gift._id}: ${err.message}`);
      }
    }
  }

  return { remindersDispatched, ordersCreated };
};

export const startGiftScheduler = () => {
  if (schedulerTimer || process.env.NODE_ENV === "test") return;
  schedulerTimer = setInterval(() => {
    runDueScheduledGiftSweep().catch((err) => {
      console.error("[Scheduler] Error during sweep:", err.message);
    });
  }, 60 * 1000);
  if (typeof schedulerTimer.unref === "function") {
    schedulerTimer.unref();
  }
};

export const stopGiftScheduler = () => {
  if (schedulerTimer) {
    clearInterval(schedulerTimer);
    schedulerTimer = null;
  }
};
