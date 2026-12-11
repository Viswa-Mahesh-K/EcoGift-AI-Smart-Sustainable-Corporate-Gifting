export const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve(true));
      existing.addEventListener("error", () => resolve(false));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const openRazorpayCheckout = async ({
  keyId,
  razorpayOrder,
  order,
  user,
  onSuccess,
  onFailure,
  onDismiss
}) => {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    throw new Error("Unable to load Razorpay Checkout SDK. Check your internet connection.");
  }

  return new Promise((resolve) => {
    const rzp = new window.Razorpay({
      key: keyId,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency || "INR",
      name: "EcoGifts Platform",
      description: `Payment for Order ${order.orderNumber}`,
      order_id: razorpayOrder.id,
      prefill: {
        name: user?.name || "",
        email: user?.email || "",
        contact: user?.phone || ""
      },
      theme: {
        color: "#1e1b4b"
      },
      handler: async (response) => {
        if (onSuccess) await onSuccess(response);
        resolve({ status: "PAID", response });
      },
      modal: {
        ondismiss: async () => {
          if (onDismiss) await onDismiss();
          resolve({ status: "CANCELLED" });
        }
      }
    });

    rzp.on("payment.failed", async (errResponse) => {
      if (onFailure) await onFailure(errResponse?.error || {});
      resolve({ status: "FAILED", error: errResponse?.error });
    });

    rzp.open();
  });
};
