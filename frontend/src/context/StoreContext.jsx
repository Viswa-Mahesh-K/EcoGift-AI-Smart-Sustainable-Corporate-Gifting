import { useCallback, useEffect, useMemo, useState } from "react";
import { StoreContext } from "./storeContextValue";

const CART_STORAGE_KEY = "ecogifts_cart_v1";
const WISHLIST_STORAGE_KEY = "ecogifts_wishlist_v1";

const readStoredJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => readStoredJson(CART_STORAGE_KEY, []));
  const [wishlist, setWishlist] = useState(() => readStoredJson(WISHLIST_STORAGE_KEY, []));
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
  }, [wishlist]);

  const showToast = useCallback((message, type = "success") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToCart = useCallback(
    (product, quantity = 1) => {
      if (!product?.id) return;
      const qty = Math.max(1, Number(quantity) || 1);

      setCart((prev) => {
        const custId = product.customizationId || null;
        const existing = prev.find(
          (item) => item.id === product.id && (item.customizationId || null) === custId
        );
        if (existing) {
          return prev.map((item) =>
            item.id === product.id && (item.customizationId || null) === custId
              ? { ...item, quantity: item.quantity + qty }
              : item
          );
        }
        return [
          ...prev,
          {
            id: product.id,
            name: product.name,
            price: Number(product.effectivePrice ?? product.price) || 0,
            category: product.category || "Curated Gift",
            image: product.customImageUrl || product.image || product.imageUrl || "",
            ecoFriendly: product.ecoFriendly ?? true,
            stock: product.stock ?? 50,
            customizationId: custId,
            customizationSummary: product.customizationSummary || "",
            customImageUrl: product.customImageUrl || "",
            quantity: qty
          }
        ];
      });

      showToast(`Added "${product.name}" to your gift cart`, "success");
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((productId, nextQty) => {
    const qty = Number(nextQty);
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === productId ? { ...item, quantity: qty } : item))
    );
  }, []);

  const removeFromCart = useCallback(
    (productId) => {
      setCart((prev) => prev.filter((item) => item.id !== productId));
      showToast("Item removed from cart", "info");
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    (product) => {
      const id = typeof product === "string" ? product : product?.id;
      if (!id) return;
      setWishlist((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id];
        showToast(
          exists ? "Removed from wishlist" : "Saved to wishlist",
          exists ? "info" : "success"
        );
        return next;
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback((id) => wishlist.includes(id), [wishlist]);

  const cartSummary = useMemo(() => {
    const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const discountRate =
      itemCount >= 100 ? 0.12 : itemCount >= 50 ? 0.08 : itemCount >= 20 ? 0.05 : 0;
    const discount = Number((subtotal * discountRate).toFixed(2));
    const taxable = Math.max(0, subtotal - discount);
    const taxAmount = Number((taxable * 0.18).toFixed(2));
    const grandTotal = Number((taxable + taxAmount).toFixed(2));

    return {
      itemCount,
      subtotal: Number(subtotal.toFixed(2)),
      discountRate,
      discount,
      taxable: Number(taxable.toFixed(2)),
      taxAmount,
      grandTotal
    };
  }, [cart]);

  const value = {
    cart,
    wishlist,
    toasts,
    cartSummary,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    isWishlisted,
    showToast,
    dismissToast
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((toast) => (
            <div key={toast.id} className={`toast-pill toast-${toast.type}`}>
              <span className="toast-dot" />
              <span>{toast.message}</span>
              <button
                type="button"
                className="toast-close"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </StoreContext.Provider>
  );
}
