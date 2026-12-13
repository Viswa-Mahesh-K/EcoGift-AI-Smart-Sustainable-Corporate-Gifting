import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import aiEcosystemService from "../services/aiEcosystemService";
import authService from "../services/authService";
import buyerService from "../services/buyerService";
import hamperService from "../services/hamperService";
import orderService from "../services/orderService";
import paymentService from "../services/paymentService";
import quotationService from "../services/quotationService";
import { resolveProductImage } from "../utils/productVisuals";
import { openRazorpayCheckout } from "../utils/razorpayCheckout";

export default function Cart() {
  const navigate = useNavigate();
  const {
    cart,
    cartSummary,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    showToast
  } = useStore();

  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [combinedShipping, setCombinedShipping] = useState([]);
  const [hamperName, setHamperName] = useState("Corporate Gift Selection");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authService.isLoggedIn()) return;
    let active = true;
    buyerService
      .getAddresses()
      .then((res) => {
        if (!active) return;
        const list = res.addresses || [];
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setDeliveryAddress(`${def.fullName}, ${def.street}, ${def.city}, ${def.state} - ${def.pincode} (${def.phone})`);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const ensureAuth = () => {
    if (!authService.isLoggedIn()) {
      showToast("Please sign in to proceed with quotations or checkout", "info");
      navigate("/login");
      return false;
    }
    return true;
  };

  useEffect(() => {
    if (!cart.length) {
      setTimeout(() => setCombinedShipping([]), 0);
      return;
    }
    let active = true;
    aiEcosystemService
      .checkCartCombinedShipping(cart.map((i) => ({ productId: i.id, quantity: i.quantity })))
      .then((res) => {
        if (active) setCombinedShipping(res.consolidatedGroups || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cart]);

  const buildOrderItemsPayload = () =>
    cart.map((item) => ({
      productId: item.id,
      quantity: item.quantity,
      ...(item.customizationId ? { customizationId: item.customizationId } : {})
    }));

  const handleSaveAsHamper = async () => {
    if (!ensureAuth()) return;
    setError("");
    setSubmitting(true);
    try {
      await hamperService.createHamper({
        name: hamperName.trim() || "Corporate Gift Selection",
        items: buildOrderItemsPayload()
      });
      showToast("Saved cart as a custom hamper!", "success");
      navigate("/my-hamper");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save hamper.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestQuotation = async () => {
    if (!ensureAuth()) return;
    setError("");
    setSubmitting(true);
    try {
      await quotationService.generateQuotation({ items: buildOrderItemsPayload() });
      clearCart();
      showToast("Formal quotation generated! Review and approve it anytime.", "success");
      navigate("/quotations");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to generate quotation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    if (!ensureAuth()) return;
    if (deliveryAddress.trim().length < 5) {
      setError("Please enter a valid delivery address (at least 5 characters).");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const qRes = await quotationService.generateQuotation({
        items: buildOrderItemsPayload()
      });
      const quotationId = qRes?.data?.id || qRes?.quotation?.id;
      await quotationService.acceptQuotation(quotationId);
      await orderService.placeOrder({
        quotationId,
        deliveryAddress: deliveryAddress.trim()
      });

      clearCart();
      showToast("Bulk order confirmed and inventory reserved!", "success");
      navigate("/my-orders");
    } catch (err) {
      setError(err.response?.data?.message || "Checkout could not be completed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRazorpayCheckout = async () => {
    if (!ensureAuth()) return;
    if (deliveryAddress.trim().length < 5) {
      setError("Please enter or select a valid delivery address.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const orderRes = await orderService.checkoutDirect({
        items: buildOrderItemsPayload(),
        deliveryAddress: deliveryAddress.trim(),
        paymentMethod: "RAZORPAY"
      });
      const order = orderRes.order || orderRes.data;

      const cfg = await paymentService.getConfig();
      if (!cfg?.configured) {
        if (cfg?.sandboxAvailable) {
          await paymentService.completeSandboxPayment({ orderId: order.id, method: "SANDBOX_TEST" });
          clearCart();
          showToast(
            "Order confirmed via Sandbox Test Mode (add Razorpay keys in backend/.env for live gateway).",
            "success"
          );
          navigate("/orders");
          return;
        }
        clearCart();
        showToast(
          "Order created! Razorpay keys are not configured yet — you can complete payment anytime from My Orders.",
          "info"
        );
        navigate("/orders");
        return;
      }

      const rzpInit = await paymentService.createRazorpayOrder(order.id);
      const user = authService.getCurrentUser();

      await openRazorpayCheckout({
        keyId: rzpInit.keyId,
        razorpayOrder: rzpInit.razorpayOrder,
        order,
        user,
        onSuccess: async (rzpResponse) => {
          await paymentService.verifyRazorpayPayment({
            orderId: order.id,
            razorpayOrderId: rzpResponse.razorpay_order_id,
            razorpayPaymentId: rzpResponse.razorpay_payment_id,
            razorpaySignature: rzpResponse.razorpay_signature
          });
          clearCart();
          showToast("Payment verified & order confirmed!", "success");
          navigate("/orders");
        },
        onFailure: async (errInfo) => {
          await paymentService
            .markPaymentFailure({
              orderId: order.id,
              razorpayOrderId: rzpInit.razorpayOrder.id,
              status: "FAILED",
              reason: errInfo?.description || "Payment failed in Razorpay checkout."
            })
            .catch(() => {});
          showToast("Payment failed. You can retry from My Orders.", "error");
          navigate("/orders");
        },
        onDismiss: async () => {
          await paymentService
            .markPaymentFailure({
              orderId: order.id,
              razorpayOrderId: rzpInit.razorpayOrder.id,
              status: "CANCELLED",
              reason: "Checkout dismissed by buyer."
            })
            .catch(() => {});
          clearCart();
          showToast("Payment cancelled — order saved in My Orders to pay later.", "info");
          navigate("/orders");
        }
      });
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Razorpay checkout failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="page-shell">
      <style>{`
        .cart-header {
          margin-bottom: 26px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          flex-wrap: wrap;
          gap: 14px;
        }

        .cart-grid {
          display: grid;
          grid-template-columns: 1.4fr 1fr;
          gap: 26px;
          align-items: start;
        }

        .cart-list {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .cart-item {
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 16px;
          display: grid;
          grid-template-columns: 100px 1fr auto;
          gap: 16px;
          align-items: center;
          box-shadow: var(--shadow-sm);
        }

        .cart-thumb {
          width: 100px;
          height: 86px;
          border-radius: 14px;
          object-fit: cover;
          background: var(--lavender-bg);
        }

        .cart-qty {
          display: inline-flex;
          align-items: center;
          border: 1px solid var(--border);
          border-radius: 10px;
          overflow: hidden;
        }

        .cart-qty button {
          width: 32px;
          height: 34px;
          border: none;
          background: var(--lavender-bg);
          font-weight: 800;
          cursor: pointer;
        }

        .cart-qty span {
          min-width: 36px;
          text-align: center;
          font-size: 13px;
          font-weight: 700;
        }

        .cart-summary-card {
          background: #ffffff;
          border: 1px solid rgba(79, 70, 229, 0.16);
          border-radius: 24px;
          padding: 26px;
          box-shadow: var(--shadow-md);
          position: sticky;
          top: 96px;
        }

        .summary-line {
          display: flex;
          justify-content: space-between;
          font-size: 14px;
          margin-bottom: 10px;
          color: var(--text-muted);
        }

        .summary-total {
          display: flex;
          justify-content: space-between;
          font-family: var(--font-display);
          font-size: 22px;
          font-weight: 800;
          color: var(--navy);
          padding-top: 14px;
          margin-top: 12px;
          border-top: 1.5px solid var(--border);
        }

        .checkout-field {
          width: 100%;
          padding: 12px 14px;
          border-radius: 12px;
          border: 1.5px solid var(--border);
          background: var(--cream);
          font-size: 14px;
          margin-top: 8px;
          margin-bottom: 14px;
        }

        @media (max-width: 960px) {
          .cart-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 580px) {
          .cart-item {
            grid-template-columns: 80px 1fr;
          }
        }
      `}</style>

      <div className="cart-header">
        <div>
          <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
            Gift Cart & Bulk Checkout
          </span>
          <h1 style={{ fontSize: 32 }}>Your Gift Cart ({cartSummary.itemCount} items)</h1>
        </div>
        <Link to="/products" className="btn btn-outline">
          + Continue Shopping
        </Link>
      </div>

      {error && <div className="alert-banner alert-error">{error}</div>}

      {cart.length === 0 ? (
        <div
          style={{
            background: "#ffffff",
            borderRadius: 24,
            padding: "60px 24px",
            textAlign: "center",
            border: "1px dashed var(--border)"
          }}
        >
          <div style={{ fontSize: 44, marginBottom: 12 }}>🛍️</div>
          <h2 style={{ fontSize: 24, marginBottom: 8 }}>Your gift cart is empty</h2>
          <p style={{ color: "var(--text-subtle)", marginBottom: 22 }}>
            Add sustainable products from our marketplace or build a curated hamper.
          </p>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/products" className="btn btn-primary">
              Browse Products
            </Link>
            <Link to="/hamper-builder" className="btn btn-accent">
              Open Hamper Studio
            </Link>
          </div>
        </div>
      ) : (
        <div className="cart-grid">
          <div className="cart-list">
            {cart.map((item) => (
              <article className="cart-item" key={item.id}>
                <img
                  src={resolveProductImage(item)}
                  alt={item.name}
                  className="cart-thumb"
                />
                <div>
                  <span style={{ fontSize: 11, fontWeight: 800, color: "var(--indigo)" }}>
                    {item.category}
                  </span>
                  <h3 style={{ fontSize: 17, margin: "4px 0" }}>{item.name}</h3>
                  <strong style={{ color: "var(--navy)" }}>
                    ₹{Number(item.price).toLocaleString("en-IN")} / unit
                  </strong>
                </div>

                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 10 }}>
                  <div className="cart-qty">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="1"
                      max={item.stock ?? 9999}
                      value={item.quantity}
                      aria-label={`Quantity for ${item.name}`}
                      onChange={(e) => {
                        const val = Math.floor(Number(e.target.value));
                        if (val >= 1) updateCartQuantity(item.id, val);
                      }}
                      style={{
                        width: 52,
                        border: "none",
                        textAlign: "center",
                        fontSize: 13,
                        fontWeight: 700,
                        background: "transparent"
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <strong>
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </strong>
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ padding: "6px 10px", fontSize: 12 }}
                      onClick={() => removeFromCart(item.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <aside className="cart-summary-card">
            <h2 style={{ fontSize: 22, marginBottom: 16 }}>Order Summary</h2>

            <div className="summary-line">
              <span>Subtotal ({cartSummary.itemCount} units)</span>
              <strong>₹{cartSummary.subtotal.toLocaleString("en-IN")}</strong>
            </div>
            <div className="summary-line">
              <span>
                Bulk Tier Discount ({Math.round(cartSummary.discountRate * 100)}%)
              </span>
              <strong style={{ color: "#059669" }}>
                − ₹{cartSummary.discount.toLocaleString("en-IN")}
              </strong>
            </div>
            <div className="summary-line">
              <span>Estimated GST (18%)</span>
              <strong>₹{cartSummary.taxAmount.toLocaleString("en-IN")}</strong>
            </div>
            <div className="summary-total">
              <span>Grand Total</span>
              <span>₹{cartSummary.grandTotal.toLocaleString("en-IN")}</span>
            </div>

            <form onSubmit={handleCheckout} style={{ marginTop: 22 }}>
              {savedAddresses.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-subtle)" }}>
                    Saved Addresses
                  </label>
                  <select
                    className="checkout-field"
                    style={{ margin: "4px 0 8px" }}
                    onChange={(e) => {
                      const found = savedAddresses.find((a) => a.id === e.target.value);
                      if (found) {
                        setDeliveryAddress(
                          `${found.fullName}, ${found.street}, ${found.city}, ${found.state} - ${found.pincode} (${found.phone})`
                        );
                      }
                    }}
                    defaultValue=""
                  >
                    <option value="">Choose a saved address...</option>
                    {savedAddresses.map((addr) => (
                      <option key={addr.id} value={addr.id}>
                        {addr.label}: {addr.fullName} — {addr.city}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <label style={{ fontSize: 13, fontWeight: 700 }}>
                Corporate Delivery Address
              </label>
              <textarea
                rows={3}
                className="checkout-field"
                placeholder="Building, street, city, pincode..."
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
              />

              {combinedShipping.length > 0 && (
                <div
                  style={{
                    marginBottom: 12,
                    padding: 12,
                    borderRadius: 12,
                    background: "#ecfdf5",
                    border: "1px solid #a7f3d0",
                    fontSize: 12.5,
                    color: "#065f46"
                  }}
                >
                  <strong>♻ Combined Eco Shipping Available:</strong> {combinedShipping[0].suggestion}
                </div>
              )}

              <button
                type="button"
                className="btn btn-accent"
                style={{ width: "100%", marginBottom: 10, padding: "13px 18px", fontSize: 15 }}
                onClick={() => {
                  if (!ensureAuth()) return;
                  navigate("/checkout");
                }}
              >
                Proceed to Checkout (Personalize Your Gift) →
              </button>

              <button
                type="button"
                className="btn btn-primary"
                style={{ width: "100%", marginBottom: 10 }}
                disabled={submitting}
                onClick={handleRazorpayCheckout}
              >
                {submitting ? "Processing..." : "Quick Pay Online (Skip 3D Gift Wrap)"}
              </button>

              <button
                type="submit"
                className="btn btn-outline"
                style={{ width: "100%", marginBottom: 10 }}
                disabled={submitting}
              >
                Place Corporate Order (Quotation Flow)
              </button>
            </form>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: "100%", marginBottom: 10 }}
              disabled={submitting}
              onClick={handleRequestQuotation}
            >
              Generate Formal Quotation Only
            </button>

            <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--border)" }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: "var(--text-subtle)" }}>
                Or Save Selection as Custom Hamper
              </label>
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <input
                  className="checkout-field"
                  style={{ margin: 0 }}
                  value={hamperName}
                  onChange={(e) => setHamperName(e.target.value)}
                  placeholder="Hamper title..."
                />
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={submitting}
                  onClick={handleSaveAsHamper}
                >
                  Save
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
