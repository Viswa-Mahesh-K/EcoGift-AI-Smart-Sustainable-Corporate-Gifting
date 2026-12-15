import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import ThreeGiftBox from "../components/ThreeGiftBox";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import buyerService from "../services/buyerService";
import giftCustomizationService from "../services/giftCustomizationService";
import orderService from "../services/orderService";
import paymentService from "../services/paymentService";
import { resolveProductImage } from "../utils/productVisuals";
import { openRazorpayCheckout } from "../utils/razorpayCheckout";
import {
  formatDeliveryDate,
  formatOrderDate,
  formatOrderTime,
  getTodayDateInputMin,
  validateDeliveryDateValue
} from "../utils/dateFormat";

const STEPS = [
  { id: 1, label: "1. Delivery & Recipient" },
  { id: 2, label: "2. Personalize Your Gift" },
  { id: 3, label: "3. Review Order" },
  { id: 4, label: "4. Payment" },
  { id: 5, label: "5. Confirmed" }
];

const BOX_COLOR_PRESETS = [
  { name: "Royal Red", hex: "#be123c" },
  { name: "Midnight Blue", hex: "#1e1b4b" },
  { name: "Emerald Green", hex: "#065f46" },
  { name: "Lavender Purple", hex: "#6d28d9" },
  { name: "Rose Pink", hex: "#ec4899" },
  { name: "Golden Luxury", hex: "#b45309" },
  { name: "Pearl White", hex: "#f8fafc" },
  { name: "Black Premium", hex: "#0f172a" }
];

const RIBBON_PRESETS = [
  { name: "Gold", hex: "#fbbf24" },
  { name: "Silver", hex: "#e2e8f0" },
  { name: "Red", hex: "#dc2626" },
  { name: "Pink", hex: "#ec4899" },
  { name: "Blue", hex: "#2563eb" },
  { name: "Purple", hex: "#7c3aed" },
  { name: "White", hex: "#ffffff" },
  { name: "Black", hex: "#0f172a" }
];

const WRAP_STYLES = [
  { id: "Classic", fee: 0 },
  { id: "Luxury", fee: 50 },
  { id: "Minimal", fee: 0 },
  { id: "Floral", fee: 30 },
  { id: "Celebration", fee: 50 },
  { id: "Premium", fee: 50 }
];

const BOX_SIZES = [
  { id: "SMALL", label: "Small (up to 3 units)", maxUnits: 3, fee: 49 },
  { id: "MEDIUM", label: "Medium (up to 8 units)", maxUnits: 8, fee: 99 },
  { id: "LARGE", label: "Large (9+ / spacious)", maxUnits: 999, fee: 149 }
];

const CARD_STYLES = ["ELEGANT", "BOTANICAL", "MODERN", "FESTIVE", "MINIMAL"];
const FONT_STYLES = ["SERIF", "SCRIPT", "MODERN"];
const DECORATIONS = ["Flowers", "Hearts", "Stars", "Confetti", "Leaves", "Occasion"];
const OCCASIONS = [
  "Birthday",
  "Anniversary",
  "Wedding",
  "Valentine's Day",
  "Mother's Day",
  "Father's Day",
  "Graduation",
  "Festival",
  "Friendship",
  "Custom occasion"
];

export default function CheckoutPersonalize() {
  const { cart, cartSummary, deliveryDate, setDeliveryDate, clearCart, showToast } = useStore();
  const user = authService.getCurrentUser();

  const totalUnits = useMemo(
    () => cart.reduce((sum, item) => sum + Math.max(1, Number(item.quantity || 1)), 0),
    [cart]
  );

  const [step, setStep] = useState(1);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [senderName, setSenderName] = useState(user?.name || "");
  const [occasion, setOccasion] = useState("Birthday");

  // 3D Personalization Config
  const [designLibrary, setDesignLibrary] = useState([]);
  const [designName, setDesignName] = useState("Personalized Gift Box");
  const [saveToLibrary, setSaveToLibrary] = useState(false);
  const [boxColor, setBoxColor] = useState("#102038");
  const [ribbonColor, setRibbonColor] = useState("#C8A45D");
  const [wrapStyle, setWrapStyle] = useState("Luxury");
  const [boxSize, setBoxSize] = useState(() => (totalUnits <= 3 ? "SMALL" : totalUnits <= 8 ? "MEDIUM" : "LARGE"));
  const [greetingTitle, setGreetingTitle] = useState("A Special Gift For You");
  const [greetingMessage, setGreetingMessage] = useState("Wishing you joy, warmth, and memorable moments!");
  const [cardStyle, setCardStyle] = useState("ELEGANT");
  const [fontStyle, setFontStyle] = useState("SERIF");
  const [decorations, setDecorations] = useState(["Stars", "Leaves"]);
  const [surpriseEnabled, setSurpriseEnabled] = useState(false);
  const [teaserMessage, setTeaserMessage] = useState("A thoughtful sustainable surprise awaits you!");
  const [revealDate, setRevealDate] = useState("");

  const [animationStep, setAnimationStep] = useState(1);
  const [aiLoading, setAiLoading] = useState(false);
  const [savingCustom, setSavingCustom] = useState(false);
  const [savedCustomization, setSavedCustomization] = useState(null);
  const [skippedCustomization, setSkippedCustomization] = useState(false);

  const [placingOrder, setPlacingOrder] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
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

    giftCustomizationService
      .getDesignLibrary()
      .then((res) => {
        if (active) setDesignLibrary(res.designs || res.data?.designs || []);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  // Automatically promote boxSize if cart exceeds selected size capacity
  useEffect(() => {
    setTimeout(() => {
      if (boxSize === "SMALL" && totalUnits > 3) {
        setBoxSize(totalUnits <= 8 ? "MEDIUM" : "LARGE");
      } else if (boxSize === "MEDIUM" && totalUnits > 8) {
        setBoxSize("LARGE");
      }
    }, 0);
  }, [boxSize, totalUnits]);

  const estimatedPackagingCharge = useMemo(() => {
    if (skippedCustomization) return 0;
    const sizeFee = BOX_SIZES.find((b) => b.id === boxSize)?.fee ?? 99;
    const wrapFee = WRAP_STYLES.find((w) => w.id === wrapStyle)?.fee ?? 0;
    const decoFee = decorations.length > 0 ? 49 : 0;
    const cardFee = greetingMessage || recipientName ? 29 : 0;
    return sizeFee + wrapFee + decoFee + cardFee;
  }, [skippedCustomization, boxSize, wrapStyle, decorations, greetingMessage, recipientName]);

  const toggleDecoration = (dec) => {
    setDecorations((prev) => (prev.includes(dec) ? prev.filter((d) => d !== dec) : [...prev, dec]));
  };

  const handleApplyAiDesign = async (pickedOccasion = occasion) => {
    setAiLoading(true);
    try {
      const res = await giftCustomizationService.suggestTheme({
        occasion: pickedOccasion,
        recipientName,
        items: cart.map((c) => ({ productId: c.id, name: c.name, quantity: c.quantity }))
      });
      const sug = res.suggestion || {};
      if (sug.boxColor) setBoxColor(sug.boxColor);
      if (sug.ribbonColor) setRibbonColor(sug.ribbonColor);
      if (sug.wrapStyle) setWrapStyle(sug.wrapStyle);
      if (sug.cardStyle) setCardStyle(sug.cardStyle);
      if (sug.fontStyle) setFontStyle(sug.fontStyle);
      if (Array.isArray(sug.decorations)) setDecorations(sug.decorations);
      if (sug.greetingTitle) setGreetingTitle(sug.greetingTitle);
      if (sug.suggestedMessage) setGreetingMessage(sug.suggestedMessage);
      setAnimationStep(5);
      showToast(`Applied AI Gift Wrapping Theme for ${pickedOccasion}!`, "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Could not load AI wrap theme.", "error");
    } finally {
      setAiLoading(false);
    }
  };

  const handleLoadLibraryDesign = (design) => {
    if (!design) return;
    setDesignName(design.designName || "Saved Gift Design");
    setBoxColor(design.boxColor || "#1e1b4b");
    setRibbonColor(design.ribbonColor || "#fbbf24");
    setWrapStyle(design.wrapStyle || "Classic");
    if (BOX_SIZES.some((b) => b.id === design.boxSize && totalUnits <= b.maxUnits)) {
      setBoxSize(design.boxSize);
    }
    setOccasion(design.occasion || "Custom occasion");
    setRecipientName(design.recipientName || "");
    setSenderName(design.senderName || user?.name || "");
    setGreetingTitle(design.greetingTitle || "A Special Gift For You");
    setGreetingMessage(design.greetingMessage || "");
    setCardStyle(design.cardStyle || "ELEGANT");
    setFontStyle(design.fontStyle || "SERIF");
    setDecorations(Array.isArray(design.decorations) ? design.decorations : []);
    setAnimationStep(6);
    showToast(`Loaded "${design.designName}" from your Gift Design Library!`, "success");
  };

  const handleNextFromDelivery = (e) => {
    e.preventDefault();
    setError("");
    if (deliveryAddress.trim().length < 5) {
      setError("Please enter a complete delivery address (minimum 5 characters).");
      return;
    }
    const deliveryCheck = validateDeliveryDateValue(deliveryDate);
    if (!deliveryCheck.valid) {
      setError(deliveryCheck.message);
      return;
    }
    setStep(2);
  };

  const handleSaveCustomization = async () => {
    setError("");
    setSavingCustom(true);
    try {
      const payload = {
        items: cart.map((c) => ({ productId: c.id, quantity: c.quantity })),
        designName: designName.trim() || "Personalized Gift Box",
        saveToLibrary,
        boxColor,
        ribbonColor,
        wrapStyle,
        boxSize,
        occasion,
        recipientName,
        senderName,
        greetingTitle,
        greetingMessage,
        cardStyle,
        fontStyle,
        decorations,
        surpriseReveal: {
          enabled: surpriseEnabled,
          teaserMessage,
          revealDate: surpriseEnabled && revealDate ? revealDate : null
        }
      };
      const res = await giftCustomizationService.createCustomization(payload);
      const customDoc = res.customization || res.data;
      setSavedCustomization(customDoc);
      setSkippedCustomization(false);
      if (saveToLibrary) {
        giftCustomizationService.getDesignLibrary().then((r) => {
          setDesignLibrary(r.designs || r.data?.designs || []);
        }).catch(() => {});
      }
      showToast("Personalization saved! Review your order before payment.", "success");
      setStep(3);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save gift personalization.");
    } finally {
      setSavingCustom(false);
    }
  };

  const handleSkipCustomization = () => {
    setSavedCustomization(null);
    setSkippedCustomization(true);
    setError("");
    setStep(3);
  };

  const handleCompletePayment = async () => {
    setError("");
    setPlacingOrder(true);
    try {
      const itemsPayload = cart.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
        ...(item.customizationId ? { customizationId: item.customizationId } : {})
      }));
      const deliveryCheck = validateDeliveryDateValue(deliveryDate);
      if (!deliveryCheck.valid) {
        setError(deliveryCheck.message);
        setPlacingOrder(false);
        return;
      }

      const orderRes = await orderService.checkoutDirect({
        items: itemsPayload,
        deliveryAddress: deliveryAddress.trim(),
        deliveryDate,
        paymentMethod: "RAZORPAY",
        ...(!skippedCustomization && savedCustomization?.id
          ? { giftCustomizationId: savedCustomization.id }
          : {})
      });
      const order = orderRes.order || orderRes.data;

      const cfg = await paymentService.getConfig();
      if (!cfg?.configured) {
        if (cfg?.sandboxAvailable) {
          const sbRes = await paymentService.completeSandboxPayment({ orderId: order.id, method: "SANDBOX_TEST" });
          setConfirmedOrder(sbRes.order || order);
          clearCart();
          showToast("Gift customization & order confirmed via Sandbox Test Payment!", "success");
          setStep(5);
          return;
        }
        setConfirmedOrder(order);
        clearCart();
        showToast("Order placed! Complete payment from My Orders once gateway keys are added.", "info");
        setStep(5);
        return;
      }

      const rzpInit = await paymentService.createRazorpayOrder(order.id);
      await openRazorpayCheckout({
        keyId: rzpInit.keyId,
        razorpayOrder: rzpInit.razorpayOrder,
        order,
        user,
        onSuccess: async (rzpResponse) => {
          const verifyRes = await paymentService.verifyRazorpayPayment({
            orderId: order.id,
            razorpayOrderId: rzpResponse.razorpay_order_id,
            razorpayPaymentId: rzpResponse.razorpay_payment_id,
            razorpaySignature: rzpResponse.razorpay_signature
          });
          setConfirmedOrder(verifyRes.order || order);
          clearCart();
          showToast("Payment verified & personalized order confirmed!", "success");
          setStep(5);
        },
        onFailure: async (errInfo) => {
          await paymentService
            .markPaymentFailure({
              orderId: order.id,
              reason: errInfo?.reason || "Payment cancelled"
            })
            .catch(() => {});
          setError(errInfo?.reason || "Payment was not completed. Please retry.");
        }
      });
    } catch (err) {
      setError(err.response?.data?.message || "Order placement failed.");
    } finally {
      setPlacingOrder(false);
    }
  };

  if (cart.length === 0 && step < 5) {
    return (
      <main className="page-shell">
        <div className="surface-card" style={{ padding: 48, textAlign: "center", maxWidth: 580, margin: "24px auto" }}>
          <h1 style={{ fontSize: 28, marginBottom: 10 }}>Your Cart Is Empty</h1>
          <p style={{ color: "var(--text-subtle)", marginBottom: 22 }}>
            Add products first, then come here to personalize your 3D gift box before payment.
          </p>
          <Link to="/products" className="btn btn-primary">Browse Catalogue →</Link>
        </div>
      </main>
    );
  }

  const previewUrl = savedCustomization?.shareToken
    ? `${window.location.origin}/gift-preview/${savedCustomization.shareToken}`
    : "";

  const displayPackagingFee = !skippedCustomization
    ? Number(savedCustomization?.packagingCharge ?? estimatedPackagingCharge)
    : 0;

  return (
    <main className="page-shell">
      <div style={{ marginBottom: 20 }}>
        <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
          Personalized Checkout Workflow
        </span>
        <h1 style={{ fontSize: 32 }}>Checkout & Personalize Your Gift</h1>
      </div>

      {/* Stepper */}
      <div
        className="surface-card"
        style={{
          padding: 14,
          marginBottom: 22,
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          justifyContent: "space-between"
        }}
      >
        {STEPS.map((st) => {
          const active = step === st.id;
          const done = step > st.id;
          return (
            <div
              key={st.id}
              style={{
                flex: "1 1 150px",
                padding: "10px 12px",
                borderRadius: 12,
                fontSize: 12.5,
                fontWeight: 700,
                textAlign: "center",
                background: active
                  ? "#102038"
                  : done
                    ? "#EEF5F0"
                    : "#FAF7F2",
                color: active ? "#FAF7F2" : done ? "#102038" : "#6E7480",
                border: active ? "1px solid #C8A45D" : "1px solid #E5DDD0"
              }}
            >
              {done ? "✓ " : ""}{st.label}
            </div>
          );
        })}
      </div>

      {error && (
        <div
          style={{
            marginBottom: 18,
            padding: 14,
            borderRadius: 12,
            background: "#fee2e2",
            color: "#991b1b",
            fontWeight: 600
          }}
        >
          {error}
        </div>
      )}

      {/* STEP 1: DELIVERY & RECIPIENT */}
      {step === 1 && (
        <form onSubmit={handleNextFromDelivery} className="surface-card" style={{ padding: 28, maxWidth: 760 }}>
          <h2 style={{ fontSize: 22, marginBottom: 14 }}>Step 1 · Delivery & Recipient Details</h2>

          {savedAddresses.length > 0 && (
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Use Saved Delivery Address</label>
              <select
                onChange={(e) => {
                  const found = savedAddresses.find((a) => a.id === e.target.value);
                  if (found) {
                    setDeliveryAddress(`${found.fullName}, ${found.street}, ${found.city}, ${found.state} - ${found.pincode} (${found.phone})`);
                    if (!recipientName) setRecipientName(found.fullName);
                  }
                }}
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              >
                <option value="">Select saved address...</option>
                {savedAddresses.map((addr) => (
                  <option key={addr.id} value={addr.id}>
                    {addr.label} — {addr.fullName}, {addr.city}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Full Delivery Address *</label>
            <textarea
              rows={3}
              required
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Recipient building, street, city, state, pincode, phone..."
              style={{ width: "100%", padding: 12, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>

          <div style={{ marginBottom: 16, padding: 14, borderRadius: 12, background: "#FAF7F2", border: "1px solid rgba(200, 164, 93, 0.45)" }}>
            <label style={{ fontSize: 13.5, fontWeight: 700, color: "#102038", display: "block", marginBottom: 6 }}>
              When do you need this to be delivered? *
            </label>
            <input
              type="date"
              required
              min={getTodayDateInputMin()}
              value={deliveryDate}
              onChange={(e) => setDeliveryDate(e.target.value)}
              style={{
                width: "100%",
                maxWidth: 280,
                padding: "10px 12px",
                borderRadius: 10,
                border: "1px solid var(--border)",
                background: "#FFFFFF",
                fontWeight: 600,
                color: "#1B2330"
              }}
            />
            {deliveryDate && (
              <div style={{ marginTop: 6, fontSize: 12.5, color: "#9E7B3B", fontWeight: 600 }}>
                Required Delivery Date: {formatDeliveryDate(deliveryDate)}
              </div>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12, marginBottom: 20 }}>
            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Recipient Name</label>
              <input
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Dear Mom"
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>
            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Sender Name</label>
              <input
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="Your name"
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              />
            </div>
            <div>
              <label style={{ fontSize: 13, fontWeight: 700 }}>Occasion</label>
              <select
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                style={{ width: "100%", padding: 10, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
              >
                {OCCASIONS.map((occ) => (
                  <option key={occ} value={occ}>{occ}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <button type="submit" className="btn btn-primary">
              Continue to Personalize Your Gift ✨ →
            </button>
            <Link to="/cart" className="btn btn-outline">
              ← Back to Cart
            </Link>
          </div>
        </form>
      )}

      {/* STEP 2: PERSONALIZE YOUR GIFT (3D + AI + GREETING CARD + SURPRISE REVEAL) */}
      {step === 2 && (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.15fr) minmax(0, 1fr)", gap: 22, alignItems: "start" }}>
          {/* Left: Live 3D Gift Box */}
          <div className="surface-card" style={{ padding: 20, position: "sticky", top: 20, minWidth: 0 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
              <strong style={{ fontSize: 15 }}>Live 3D Gift Preview ({cart.length} product types · {totalUnits} units)</strong>
              <span className="pill-badge" style={{ background: "#fef3c7", color: "#92400e" }}>
                Packaging: ₹{estimatedPackagingCharge}
              </span>
            </div>

            <ThreeGiftBox
              isOpen={animationStep >= 3}
              animationStep={animationStep}
              onStepChange={setAnimationStep}
              boxColor={boxColor}
              ribbonColor={ribbonColor}
              wrapStyle={wrapStyle}
              boxSize={boxSize}
              items={cart}
              recipientName={recipientName}
              senderName={senderName}
              greetingTitle={greetingTitle}
              greetingMessage={greetingMessage}
              occasion={occasion}
              cardStyle={cardStyle}
              fontStyle={fontStyle}
              decorations={decorations}
              hideProductsForSurprise={false}
              height={460}
            />
          </div>

          {/* Right: Customization Controls */}
          <div className="surface-card" style={{ padding: 22, display: "grid", gap: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <h2 style={{ fontSize: 20, margin: 0 }}>Personalize Your Gift</h2>
              <button
                type="button"
                className="btn btn-accent btn-sm"
                disabled={aiLoading}
                onClick={() => handleApplyAiDesign(occasion)}
              >
                {aiLoading ? "Designing..." : "✨ AI Gift Wrapping Designer"}
              </button>
            </div>

            {/* Occasion Themes */}
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>Occasion Theme</label>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                {OCCASIONS.map((occ) => (
                  <button
                    key={occ}
                    type="button"
                    className={`btn btn-sm ${occasion === occ ? "btn-primary" : "btn-outline"}`}
                    onClick={() => {
                      setOccasion(occ);
                      handleApplyAiDesign(occ);
                    }}
                  >
                    {occ}
                  </button>
                ))}
              </div>
            </div>

            {/* Design Library Loader */}
            {designLibrary.length > 0 && (
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 700 }}>Reuse Saved Gift Design</label>
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const found = designLibrary.find((d) => d.id === e.target.value);
                    if (found) handleLoadLibraryDesign(found);
                  }}
                  style={{ width: "100%", padding: 9, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
                >
                  <option value="">Choose from Gift Design Library...</option>
                  {designLibrary.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.designName} ({d.occasion} · {d.wrapStyle})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* A. Gift Box Color */}
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>A. Gift Box Colour</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 6 }}>
                {BOX_COLOR_PRESETS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.name}
                    onClick={() => setBoxColor(c.hex)}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      background: c.hex,
                      border: boxColor === c.hex ? "3px solid #f97316" : "1px solid #cbd5e1",
                      cursor: "pointer"
                    }}
                  />
                ))}
                <input
                  type="color"
                  title="Custom Box Colour"
                  value={boxColor}
                  onChange={(e) => setBoxColor(e.target.value)}
                  style={{ width: 42, height: 30, cursor: "pointer" }}
                />
              </div>
            </div>

            {/* B. Ribbon Color */}
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>B. Ribbon Colour</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                {RIBBON_PRESETS.map((r) => (
                  <button
                    key={r.hex}
                    type="button"
                    title={r.name}
                    onClick={() => setRibbonColor(r.hex)}
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: "50%",
                      background: r.hex,
                      border: ribbonColor === r.hex ? "3px solid #1e1b4b" : "1px solid #cbd5e1",
                      cursor: "pointer"
                    }}
                  />
                ))}
              </div>
            </div>

            {/* C. Gift Wrapping Style & F. Box Size */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12.5, fontWeight: 700 }}>C. Wrapping Style</label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 6 }}>
                  {WRAP_STYLES.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      className={`btn btn-sm ${wrapStyle === w.id ? "btn-primary" : "btn-outline"}`}
                      onClick={() => setWrapStyle(w.id)}
                    >
                      {w.id} {w.fee ? `(+₹${w.fee})` : ""}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12.5, fontWeight: 700 }}>F. Gift Box Size ({totalUnits} units)</label>
                <div style={{ display: "grid", gap: 6, marginTop: 6 }}>
                  {BOX_SIZES.map((b) => {
                    const incompatible = totalUnits > b.maxUnits;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={incompatible}
                        className={`btn btn-sm ${boxSize === b.id ? "btn-primary" : "btn-outline"}`}
                        onClick={() => setBoxSize(b.id)}
                        style={{ opacity: incompatible ? 0.45 : 1, justifyContent: "space-between" }}
                      >
                        <span>{b.label}</span>
                        <strong>₹{b.fee}</strong>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* D. Personalized Greeting Card */}
            <div style={{ padding: 14, borderRadius: 12, background: "var(--cream)", display: "grid", gap: 10 }}>
              <strong style={{ fontSize: 13 }}>D. Personalized Greeting Card (+₹29)</strong>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input
                  value={recipientName}
                  maxLength={80}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="To: Recipient Name"
                  style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)" }}
                />
                <input
                  value={senderName}
                  maxLength={80}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="From: Sender Name"
                  style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)" }}
                />
              </div>
              <input
                value={greetingTitle}
                maxLength={80}
                onChange={(e) => setGreetingTitle(e.target.value)}
                placeholder="Greeting Title"
                style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)" }}
              />
              <textarea
                rows={3}
                maxLength={400}
                value={greetingMessage}
                onChange={(e) => setGreetingMessage(e.target.value)}
                placeholder="Write a personal note for your recipient..."
                style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)" }}
              />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <select value={cardStyle} onChange={(e) => setCardStyle(e.target.value)} style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)" }}>
                  {CARD_STYLES.map((c) => <option key={c} value={c}>Card: {c}</option>)}
                </select>
                <select value={fontStyle} onChange={(e) => setFontStyle(e.target.value)} style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)" }}>
                  {FONT_STYLES.map((f) => <option key={f} value={f}>Font: {f}</option>)}
                </select>
              </div>
            </div>

            {/* E. Decorations */}
            <div>
              <label style={{ fontSize: 12.5, fontWeight: 700 }}>E. Box Decorations (+₹49 when selected)</label>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                {DECORATIONS.map((dec) => (
                  <button
                    key={dec}
                    type="button"
                    className={`btn btn-sm ${decorations.includes(dec) ? "btn-primary" : "btn-outline"}`}
                    onClick={() => toggleDecoration(dec)}
                  >
                    {dec}
                  </button>
                ))}
              </div>
            </div>

            {/* Surprise Reveal Mode & Save Design Library */}
            <div style={{ padding: 14, borderRadius: 12, background: "#FAF7F2", border: "1px solid #E5DDD0", display: "grid", gap: 10 }}>
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={surpriseEnabled}
                  onChange={(e) => setSurpriseEnabled(e.target.checked)}
                />
                Enable Surprise Reveal Mode (Hide products in recipient preview link until reveal date)
              </label>

              {surpriseEnabled && (
                <div style={{ display: "grid", gap: 8 }}>
                  <input
                    value={teaserMessage}
                    onChange={(e) => setTeaserMessage(e.target.value)}
                    placeholder="Teaser note shown while locked..."
                    style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)" }}
                  />
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 600 }}>Scheduled Reveal Date (Optional)</label>
                    <input
                      type="datetime-local"
                      value={revealDate}
                      onChange={(e) => setRevealDate(e.target.value)}
                      style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid var(--border)", marginTop: 2 }}
                    />
                  </div>
                </div>
              )}

              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={saveToLibrary}
                  onChange={(e) => setSaveToLibrary(e.target.checked)}
                />
                Save this design to my Gift Design Library
              </label>
              {saveToLibrary && (
                <input
                  value={designName}
                  onChange={(e) => setDesignName(e.target.value)}
                  placeholder="Design title in your library..."
                  style={{ padding: 8, borderRadius: 8, border: "1px solid var(--border)" }}
                />
              )}
            </div>

            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", paddingTop: 6 }}>
              <button type="button" className="btn btn-outline" onClick={() => setStep(1)}>
                ← Back
              </button>
              <button type="button" className="btn btn-outline" onClick={handleSkipCustomization}>
                Skip Customization →
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={savingCustom}
                onClick={handleSaveCustomization}
              >
                {savingCustom ? "Saving 3D Gift..." : "Save Personalization & Review →"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: REVIEW ORDER */}
      {step === 3 && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.9fr", gap: 22, alignItems: "start" }}>
          <div className="surface-card" style={{ padding: 24, display: "grid", gap: 16 }}>
            <h2 style={{ fontSize: 22, margin: 0 }}>Step 3 · Review Order & Personalization</h2>

            <div style={{ padding: 14, borderRadius: 12, background: "var(--cream)", display: "grid", gap: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text-subtle)" }}>Delivery Details</div>
              <div style={{ fontSize: 14 }}>{deliveryAddress}</div>
              <div style={{ fontSize: 13, color: "#102038", fontWeight: 700 }}>
                Required Delivery Date: {formatDeliveryDate(deliveryDate)}
              </div>
            </div>

            <div>
              <strong style={{ fontSize: 14, display: "block", marginBottom: 8 }}>Selected Items ({cart.length})</strong>
              <div style={{ display: "grid", gap: 8 }}>
                {cart.map((item) => (
                  <div key={`${item.id}:${item.customizationId || "std"}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <img src={resolveProductImage(item)} alt={item.name} style={{ width: 46, height: 46, borderRadius: 8, objectFit: "cover" }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>{item.name}</div>
                        <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>Qty {item.quantity} × ₹{item.price}</div>
                      </div>
                    </div>
                    <strong>₹{(Number(item.price) * Number(item.quantity)).toLocaleString()}</strong>
                  </div>
                ))}
              </div>
            </div>

            {!skippedCustomization && savedCustomization ? (
              <div style={{ padding: 16, borderRadius: 14, background: "#FAF7F2", border: "1px solid rgba(200, 164, 93, 0.45)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                  <strong style={{ color: "#102038" }}>Personalized 3D Gift Box Saved ✓</strong>
                  <button type="button" className="btn btn-sm btn-outline" onClick={() => setStep(2)}>Edit Wrap</button>
                </div>
                <div style={{ fontSize: 13.5, display: "grid", gap: 4 }}>
                  <div>Style: <strong>{savedCustomization.wrapStyle}</strong> · Size: <strong>{savedCustomization.boxSize}</strong></div>
                  <div>Occasion: <strong>{savedCustomization.occasion}</strong> · Card: <strong>{savedCustomization.cardStyle}</strong> ({savedCustomization.fontStyle})</div>
                  <div>To: <strong>{savedCustomization.recipientName || "—"}</strong> · From: <strong>{savedCustomization.senderName || "—"}</strong></div>
                  <div>Message: “{savedCustomization.greetingMessage}”</div>
                  {savedCustomization.decorations?.length > 0 && (
                    <div>Decorations: {savedCustomization.decorations.join(", ")}</div>
                  )}
                </div>
                {previewUrl && (
                  <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px dashed #C8A45D", fontSize: 12.5 }}>
                    Digital Gift Preview Link:{" "}
                    <a href={previewUrl} target="_blank" rel="noreferrer" style={{ color: "#9E7B3B", fontWeight: 700 }}>
                      Open 3D Recipient Preview ↗
                    </a>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ padding: 14, borderRadius: 12, background: "#f8fafc", border: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13.5, color: "var(--text-subtle)" }}>Standard sustainable packaging selected (Gift personalization skipped).</span>
                <button type="button" className="btn btn-sm btn-outline" onClick={() => setStep(2)}>Personalize Instead ✨</button>
              </div>
            )}
          </div>

          <div className="surface-card" style={{ padding: 24, display: "grid", gap: 12 }}>
            <h3 style={{ fontSize: 19, margin: 0 }}>Order Total</h3>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
              <span>Products Subtotal</span>
              <span>₹{cartSummary.subtotal.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
              <span>Bulk Discount</span>
              <span style={{ color: "#059669" }}>-₹{cartSummary.discount.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
              <span>Gift Box & Personalization</span>
              <span>₹{displayPackagingFee.toLocaleString()}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14 }}>
              <span>GST + Eco Shipping</span>
              <span>₹{(cartSummary.tax + (cartSummary.shippingFee || 0)).toLocaleString()}</span>
            </div>
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12, display: "flex", justifyContent: "space-between", fontSize: 19, fontWeight: 800 }}>
              <span>Est. Payable</span>
              <span>₹{(cartSummary.grandTotal + displayPackagingFee).toLocaleString()}</span>
            </div>

            <button type="button" className="btn btn-accent" style={{ width: "100%", marginTop: 6 }} onClick={() => setStep(4)}>
              Proceed to Payment →
            </button>
            <button type="button" className="btn btn-outline" style={{ width: "100%" }} onClick={() => setStep(2)}>
              ← Modify Personalization
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: PAYMENT */}
      {step === 4 && (
        <div className="surface-card" style={{ padding: 30, maxWidth: 620, margin: "0 auto", textAlign: "center", display: "grid", gap: 16 }}>
          <h2 style={{ fontSize: 24, margin: 0 }}>Step 4 · Complete Payment</h2>
          <p style={{ color: "var(--text-subtle)", margin: 0 }}>
            Final totals including verified packaging & GST are calculated securely on the backend. Your saved 3D gift customization stays attached to your order.
          </p>
          <div style={{ fontSize: 28, fontWeight: 800, color: "var(--indigo)" }}>
            ₹{(cartSummary.grandTotal + displayPackagingFee).toLocaleString()}
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <button type="button" className="btn btn-outline" disabled={placingOrder} onClick={() => setStep(3)}>
              ← Back to Review
            </button>
            <button type="button" className="btn btn-accent" disabled={placingOrder} onClick={handleCompletePayment}>
              {placingOrder ? "Processing Verified Payment..." : "Pay & Confirm Order →"}
            </button>
          </div>
        </div>
      )}

      {/* STEP 5: CONFIRMED */}
      {step === 5 && confirmedOrder && (
        <div className="surface-card" style={{ padding: 34, maxWidth: 680, margin: "0 auto", textAlign: "center", display: "grid", gap: 16 }}>
          <span className="pill-badge" style={{ background: "#dcfce7", color: "#166534", margin: "0 auto" }}>
            ✓ Order Confirmed
          </span>
          <h2 style={{ fontSize: 28, margin: 0 }}>Thank You! Order #{confirmedOrder.orderNumber || confirmedOrder.id}</h2>
          <p style={{ color: "var(--text-subtle)", margin: 0 }}>
            Total Charged: <strong>₹{Number(confirmedOrder.totalAmount || 0).toLocaleString()}</strong>
            {confirmedOrder.packagingCharge > 0 ? ` (includes ₹${confirmedOrder.packagingCharge} 3D Gift Packaging)` : ""}
          </p>
          <div style={{ display: "flex", gap: 16, justifyContent: "center", flexWrap: "wrap", fontSize: 13.5, color: "#102038", background: "#FAF7F2", padding: "10px 16px", borderRadius: 12, border: "1px solid rgba(200, 164, 93, 0.4)" }}>
            <span><strong>Order Date:</strong> {formatOrderDate(confirmedOrder.orderDate || confirmedOrder.createdAt)}</span>
            <span><strong>Order Time:</strong> {formatOrderTime(confirmedOrder.orderDate || confirmedOrder.createdAt)}</span>
            <span><strong>Required Delivery:</strong> {formatDeliveryDate(confirmedOrder.deliveryDate || deliveryDate)}</span>
          </div>

          {(confirmedOrder.giftCustomizationSnapshot?.shareToken || previewUrl) && (
            <div style={{ padding: 16, borderRadius: 14, background: "#FAF7F2", border: "1px solid #C8A45D" }}>
              <strong style={{ display: "block", marginBottom: 6, color: "#102038" }}>
                Shareable Digital 3D Gift Preview Link
              </strong>
              <p style={{ fontSize: 13, color: "var(--text-subtle)", margin: "0 0 10px" }}>
                Share this link with {confirmedOrder.giftCustomizationSnapshot?.recipientName || "your recipient"} to open their 3D gift box!
              </p>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                <Link
                  to={`/gift-preview/${confirmedOrder.giftCustomizationSnapshot?.shareToken || savedCustomization?.shareToken}`}
                  className="btn btn-primary btn-sm"
                >
                  Open 3D Preview 🎁
                </Link>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => {
                    const link = `${window.location.origin}/gift-preview/${confirmedOrder.giftCustomizationSnapshot?.shareToken || savedCustomization?.shareToken}`;
                    navigator.clipboard?.writeText(link);
                    showToast("Digital gift preview link copied!", "success");
                  }}
                >
                  Copy Preview Link
                </button>
              </div>
            </div>
          )}

          <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
            <Link to="/orders" className="btn btn-accent">View My Orders & Track Delivery →</Link>
            <Link to="/products" className="btn btn-outline">Continue Shopping</Link>
          </div>
        </div>
      )}
    </main>
  );
}
