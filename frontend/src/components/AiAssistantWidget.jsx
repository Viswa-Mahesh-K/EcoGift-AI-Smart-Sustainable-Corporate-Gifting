import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import aiEcosystemService from "../services/aiEcosystemService";
import authService from "../services/authService";

export default function AiAssistantWidget() {
  const { addToCart, showToast } = useStore();
  const role = authService.getCurrentUser()?.role;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Welcome to GoldenGifts Atelier. Tell me who you're gifting — e.g. \"A birthday gift for my mother under ₹1500\" — and I will curate verified selections."
    }
  ]);

  const sendQuery = async (e) => {
    e.preventDefault();
    const q = input.trim();
    if (!q || loading) return;

    const historyPayload = messages.map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, { role: "user", text: q }]);
    setInput("");
    setLoading(true);

    try {
      const res = await aiEcosystemService.askPersonalShopper({
        message: q,
        conversationHistory: historyPayload
      });
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: res.reply,
          products: res.matchedProducts || [],
          comparison: res.comparison || null,
          suggestedHamper: res.suggestedHamper || null
        }
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: "Sorry, I couldn't reach our concierge catalog right now." }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const confirmAddProduct = (product) => {
    addToCart(product, 1);
  };

  const confirmAddBundle = (hamper) => {
    (hamper?.items || []).forEach((entry) => addToCart(entry.product, entry.quantity));
    showToast(`Added "${hamper.name}" items to your cart!`, "success");
  };

  if (role === "ADMIN" || role === "SELLER") {
    return null;
  }

  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 1200 }}>
      {open && (
        <div
          style={{
            width: 370,
            maxWidth: "calc(100vw - 32px)",
            height: 500,
            background: "#FFF8F1",
            borderRadius: 20,
            boxShadow: "0 20px 48px rgba(11, 56, 41, 0.22)",
            border: "1px solid #EADBC8",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            marginBottom: 12
          }}
        >
          <div
            style={{
              background: "#102038",
              color: "#FAF7F2",
              padding: "14px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              borderBottom: "1px solid rgba(200, 164, 93, 0.35)"
            }}
          >
            <div>
              <strong style={{ display: "block", fontSize: 15, fontFamily: "var(--font-display)" }}>
                Corporate Impressions Concierge
              </strong>
              <span style={{ fontSize: 11.5, color: "#E6C785" }}>AI Corporate Gift Concierge</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ background: "none", border: "none", color: "#C99A45", fontSize: 18, cursor: "pointer" }}
            >
              ✕
            </button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: 14, display: "flex", flexDirection: "column", gap: 12 }}>
            {messages.map((msg, idx) => (
              <div
                key={idx}
                style={{
                  alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                  maxWidth: "92%",
                  padding: "10px 13px",
                  borderRadius: 14,
                  fontSize: 13.5,
                  background: msg.role === "user" ? "#102038" : "#FFFFFF",
                  border: msg.role === "user" ? "none" : "1px solid #E5DDD0",
                  color: msg.role === "user" ? "#FAF7F2" : "#1B2330"
                }}
              >
                <div>{msg.text}</div>

                {msg.products?.length > 0 && (
                  <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                    {msg.products.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          background: "#FFF8F1",
                          padding: 9,
                          borderRadius: 10,
                          border: "1px solid #EADBC8",
                          color: "#252525"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                          <Link to={`/products/${p.id}`} style={{ fontWeight: 700, fontSize: 12.5, color: "#102038" }}>
                            {p.name}
                          </Link>
                          <strong style={{ fontSize: 12.5 }}>₹{p.effectivePrice ?? p.price}</strong>
                        </div>
                        <div style={{ fontSize: 11, color: "#6e6a63", margin: "3px 0 6px" }}>{p.reason}</div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ padding: "5px 10px", fontSize: 11 }}
                          onClick={() => confirmAddProduct(p)}
                        >
                          Add to Cart
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {msg.comparison?.length === 2 && (
                  <div
                    style={{
                      marginTop: 8,
                      padding: 8,
                      borderRadius: 10,
                      background: "#FAF7F2",
                      border: "1px solid #E5DDD0",
                      fontSize: 11.5,
                      color: "#102038"
                    }}
                  >
                    <strong>Compare:</strong> {msg.comparison[0].name} (₹{msg.comparison[0].price}) vs{" "}
                    {msg.comparison[1].name} (₹{msg.comparison[1].price})
                  </div>
                )}

                {msg.suggestedHamper && (
                  <div style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ fontSize: 11.5 }}
                      onClick={() => confirmAddBundle(msg.suggestedHamper)}
                    >
                      + Add Bundle ({msg.suggestedHamper.name} · ₹{msg.suggestedHamper.totalPrice})
                    </button>
                  </div>
                )}
              </div>
            ))}
            {loading && <div style={{ fontSize: 12.5, color: "#6e6a63" }}>Curating gift suggestions...</div>}
          </div>

          <form onSubmit={sendQuery} style={{ display: "flex", gap: 8, padding: 10, background: "#FFFFFF", borderTop: "1px solid #EADBC8" }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for gifts, occasions, budgets..."
              style={{ flex: 1, padding: "9px 12px", borderRadius: 10, border: "1px solid #EADBC8", fontSize: 13 }}
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
              Send
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          padding: "12px 20px",
          borderRadius: 999,
          border: "1px solid #C8A45D",
          background: "#102038",
          color: "#FAF7F2",
          fontWeight: 600,
          fontSize: 13.5,
          boxShadow: "0 10px 28px rgba(16, 32, 56, 0.28)",
          cursor: "pointer"
        }}
      >
        {open ? "Close Concierge" : "✦ Gift Concierge"}
      </button>
    </div>
  );
}
