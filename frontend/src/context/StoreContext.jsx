import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import authService from "../services/authService";
import buyerService from "../services/buyerService";
import { StoreContext } from "./storeContextValue";

const CART_STORAGE_KEY = "ecogifts_cart_v1";
const WISHLIST_STORAGE_KEY = "ecogifts_wishlist_v1";
const DELIVERY_DATE_STORAGE_KEY = "ecogifts_delivery_date_v1";

const readStoredJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const isBuyerSession = () => {
  if (!authService.isLoggedIn()) return false;
  const user = authService.getCurrentUser();
  return user?.role === "BUYER" || user?.role === "CUSTOMER";
};

const mapServerCartItem = (item) => ({
  id: item.productId || item.id,
  name: item.name,
  price: Number(item.effectivePrice ?? item.unitPrice ?? item.price) || 0,
  category: item.category || "Curated Gift",
  image: item.customImageUrl || item.image || item.imageUrl || "",
  ecoFriendly: item.ecoFriendly ?? item.isEcoFriendly ?? true,
  stock: item.availableStock ?? item.stock ?? 50,
  customizationId: item.customizationId || null,
  customizationSummary: item.customizationSummary || "",
  customImageUrl: item.customImageUrl || "",
  quantity: Math.max(1, Number(item.quantity) || 1)
});

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(() => readStoredJson(CART_STORAGE_KEY, []));
  const [wishlist, setWishlist] = useState(() => readStoredJson(WISHLIST_STORAGE_KEY, []));
  const [deliveryDate, setDeliveryDate] = useState(
    () => localStorage.getItem(DELIVERY_DATE_STORAGE_KEY) || ""
  );
  const [toasts, setToasts] = useState([]);
  const hydrationDoneRef = useRef(false);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (deliveryDate) {
      localStorage.setItem(DELIVERY_DATE_STORAGE_KEY, deliveryDate);
    } else {
      localStorage.removeItem(DELIVERY_DATE_STORAGE_KEY);
    }
  }, [deliveryDate]);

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

  const hydrateBuyerCart = useCallback(async () => {
    if (!isBuyerSession()) return;
    try {
      const localItems = readStoredJson(CART_STORAGE_KEY, []);
      const res = await buyerService.getCart();
      const serverItems = (res?.items || []).map(mapServerCartItem);

      if (serverItems.length === 0 && localItems.length > 0) {
        const synced = await buyerService.syncCart(
          localItems.map((i) => ({ productId: i.id, quantity: i.quantity }))
        );
        setCart((synced?.items || []).map(mapServerCartItem));
      } else if (serverItems.length > 0) {
        setCart(serverItems);
      }
      hydrationDoneRef.current = true;
    } catch {
      // keep local cart if offline or unavailable
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    hydrateBuyerCart();
    const onAuthChange = () => {
      if (isBuyerSession()) {
        hydrateBuyerCart();
      }
    };
    window.addEventListener("storage", onAuthChange);
    return () => window.removeEventListener("storage", onAuthChange);
  }, [hydrateBuyerCart]);

  const syncSingleItemToServer = useCallback((productId, quantity) => {
    if (!isBuyerSession() || !productId) return;
    buyerService.updateCartItemQuantity(productId, quantity).catch(() => {});
  }, []);

  /**
   * Manual addition: increments existing item quantity or adds a new item.
   */
  const addToCart = useCallback(
    (product, quantity = 1) => {
      if (!product?.id) return false;
      const qty = Math.floor(Number(quantity));
      if (!Number.isFinite(qty) || qty < 1) {
        showToast("Quantity must be at least 1 unit.", "error");
        return false;
      }

      const maxStock = Number(product.availableStock ?? product.stock ?? 9999);
      if (maxStock <= 0) {
        showToast(`"${product.name}" is currently out of stock.`, "error");
        return false;
      }

      let blockedByStock = false;
      let finalQty = qty;

      setCart((prev) => {
        const custId = product.customizationId || null;
        const existing = prev.find(
          (item) => item.id === product.id && (item.customizationId || null) === custId
        );
        const targetQty = existing ? existing.quantity + qty : qty;
        if (targetQty > maxStock) {
          blockedByStock = true;
          return prev;
        }
        finalQty = targetQty;

        if (existing) {
          return prev.map((item) =>
            item.id === product.id && (item.customizationId || null) === custId
              ? { ...item, quantity: targetQty, stock: maxStock }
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
            ecoFriendly: product.ecoFriendly ?? product.isEcoFriendly ?? true,
            stock: maxStock,
            customizationId: custId,
            customizationSummary: product.customizationSummary || "",
            customImageUrl: product.customImageUrl || "",
            quantity: qty
          }
        ];
      });

      if (blockedByStock) {
        showToast(`Only ${maxStock} unit(s) of "${product.name}" available in stock.`, "error");
        return false;
      }

      if (!product.customizationId) {
        syncSingleItemToServer(product.id, finalQty);
      }
      showToast(`Added ${qty} × "${product.name}" to your gift cart`, "success");
      return true;
    },
    [showToast, syncSingleItemToServer]
  );

  /**
   * Automatic / Exact quantity sync: sets exact quantity in cart without duplicate additions.
   */
  const setCartItemQuantity = useCallback(
    (product, exactQty, { silentToast = false } = {}) => {
      if (!product?.id) return { ok: false, error: "Invalid product." };
      const qty = Math.floor(Number(exactQty));
      if (!Number.isFinite(qty) || qty < 1) {
        return { ok: false, error: "Quantity must be at least 1." };
      }

      const maxStock = Number(product.availableStock ?? product.stock ?? 9999);
      if (maxStock <= 0) {
        return { ok: false, error: `"${product.name}" is out of stock.` };
      }
      if (qty > maxStock) {
        return {
          ok: false,
          error: `Only ${maxStock} unit(s) available in stock for "${product.name}".`
        };
      }

      const custId = product.customizationId || null;
      setCart((prev) => {
        const existing = prev.find(
          (item) => item.id === product.id && (item.customizationId || null) === custId
        );
        if (existing) {
          return prev.map((item) =>
            item.id === product.id && (item.customizationId || null) === custId
              ? { ...item, quantity: qty, stock: maxStock }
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
            ecoFriendly: product.ecoFriendly ?? product.isEcoFriendly ?? true,
            stock: maxStock,
            customizationId: custId,
            customizationSummary: product.customizationSummary || "",
            customImageUrl: product.customImageUrl || "",
            quantity: qty
          }
        ];
      });

      if (!custId) {
        syncSingleItemToServer(product.id, qty);
      }

      if (!silentToast) {
        showToast(`Cart updated: ${qty} × "${product.name}"`, "success");
      }
      return { ok: true, quantity: qty };
    },
    [showToast, syncSingleItemToServer]
  );

  const updateCartQuantity = useCallback(
    (productId, nextQty) => {
      const qty = Math.floor(Number(nextQty));
      if (!Number.isFinite(qty) || qty <= 0) {
        setCart((prev) => prev.filter((item) => item.id !== productId));
        if (isBuyerSession()) {
          buyerService.removeCartItem(productId).catch(() => {});
        }
        return;
      }

      let exceededStock = null;
      setCart((prev) =>
        prev.map((item) => {
          if (item.id !== productId) return item;
          const maxStock = Number(item.stock ?? 9999);
          if (qty > maxStock) {
            exceededStock = maxStock;
            return item;
          }
          return { ...item, quantity: qty };
        })
      );

      if (exceededStock !== null) {
        showToast(`Maximum available stock is ${exceededStock} units.`, "error");
        return;
      }

      syncSingleItemToServer(productId, qty);
    },
    [showToast, syncSingleItemToServer]
  );

  const removeFromCart = useCallback(
    (productId) => {
      setCart((prev) => prev.filter((item) => item.id !== productId));
      if (isBuyerSession()) {
        buyerService.removeCartItem(productId).catch(() => {});
      }
      showToast("Item removed from cart", "info");
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    if (isBuyerSession()) {
      buyerService.clearCart().catch(() => {});
    }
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
    deliveryDate,
    setDeliveryDate,
    toasts,
    cartSummary,
    addToCart,
    setCartItemQuantity,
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
