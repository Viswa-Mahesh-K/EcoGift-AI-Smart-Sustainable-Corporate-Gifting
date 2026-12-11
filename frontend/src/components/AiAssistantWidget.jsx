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
      text: "Hi! Ask me anything like \"I need a birthday gift for my mother under ₹1500\" and I'll find verified in-stock gifts."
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
        { role: "assistant", text: "Sorry, I couldn't reach the catalog assistant right now." }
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
            background: "#ffffff",
            borderRadius: 22,
            boxShadow: "0 20px 50px rgba(15, 23, 42, 0.28)",
            border: "1px solid var(--border)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            marginBottom: 12
          }}
        >
          <div
            style={{
              background: "linear-gradient(135deg, #0f172a, #1e1b4b, #2563eb)",
              color: "#ffffff",
              padding: "14px 18px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center"
            }}
          >
            <div>
              <strong style={{ display: "block", fontSize: 15 }}>AI Personal Shopper</strong>
              <span style={{ fontSize: 11.5, color: "#cbd5e1" }}>Live Catalog & Hamper Assistant</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              style={{ background: "none", border: "none", color: "#fff", fontSize: 18, cursor: "pointer" }}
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
                  background: msg.role === "user" ? "#2563eb" : "var(--cream)",
                  color: msg.role === "user" ? "#ffffff" : "var(--navy)"
                }}
              >
                <div>{msg.text}</div>

                {msg.products?.length > 0 && (
                  <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                    {msg.products.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          background: "#ffffff",
                          padding: 8,
                          borderRadius: 10,
                          border: "1px solid var(--border)",
                          color: "var(--navy)"
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                          <Link to={`/products/${p.id}`} style={{ fontWeight: 700, fontSize: 12.5, color: "var(--navy)" }}>
                            {p.name}
                          </Link>
                          <strong style={{ fontSize: 12.5 }}>₹{p.effectivePrice ?? p.price}</strong>
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text-subtle)", margin: "3px 0 6px" }}>{p.reason}</div>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ padding: "4px 10px", fontSize: 11 }}
                          onClick={() => confirmAddProduct(p)}
                        >
                          Confirm & Add to Cart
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
                      background: "#eef2ff",
                      fontSize: 11.5,
                      color: "#1e1b4b"
                    }}
                  >
                    <strong>Quick Compare:</strong> {msg.comparison[0].name} (₹{msg.comparison[0].price}, Eco{" "}
                    {msg.comparison[0].sustainabilityScore}) vs {msg.comparison[1].name} (₹{msg.comparison[1].price}, Eco{" "}
                    {msg.comparison[1].sustainabilityScore})
                  </div>
                )}

                {msg.suggestedHamper && (
                  <div style={{ marginTop: 8 }}>
                    <button
                      type="button"
                      className="btn btn-accent btn-sm"
                      style={{ fontSize: 11.5 }}
                      onClick={() => confirmAddBundle(msg.suggestedHamper)}
                    >
                      + Add Bundle ({msg.suggestedHamper.name} · ₹{msg.suggestedHamper.totalPrice})
                    </button>
                  </div>
                )}
              </div>
            ))}
            {loading && <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>Searching verified inventory...</div>}
          </div>

          <form onSubmit={sendQuery} style={{ display: "flex", gap: 8, padding: 10, borderTop: "1px solid var(--border)" }}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for gifts, bundles, budgets..."
              style={{ flex: 1, padding: "9px 12px", borderRadius: 10, border: "1px solid var(--border)", fontSize: 13 }}
            />
            <button type="submit" className="btn btn-accent btn-sm" disabled={loading}>
              Send
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          padding: "13px 20px",
          borderRadius: 999,
          border: "none",
          background: "linear-gradient(135deg, #2563eb, #f97316)",
          color: "#ffffff",
          fontWeight: 800,
          fontSize: 14,
          boxShadow: "0 12px 28px rgba(37, 99, 235, 0.38)",
          cursor: "pointer"
        }}
      >
        {open ? "Close AI Assistant" : "✦ Ask AI Shopper"}
      </button>
    </div>
  );
}
