import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useStore } from "../context/storeContextValue";
import authService from "../services/authService";
import productService from "../services/productService";
import roomService from "../services/roomService";

export default function CollaborativeRooms() {
  const navigate = useNavigate();
  const { showToast } = useStore();
  const user = authService.getCurrentUser();

  const [rooms, setRooms] = useState([]);
  const [activeRoom, setActiveRoom] = useState(null);
  const [products, setProducts] = useState([]);
  const [newRoomTitle, setNewRoomTitle] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [selectedProdId, setSelectedProdId] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [wsConnected, setWsConnected] = useState(false);

  const loadRooms = async (focusRoomId = null) => {
    if (!authService.isLoggedIn()) return;
    const res = await roomService.getMyRooms();
    const list = res.rooms || [];
    setRooms(list);
    if (focusRoomId) {
      setActiveRoom(list.find((r) => r.id === focusRoomId) || list[0] || null);
    } else if (!activeRoom && list[0]) {
      setActiveRoom(list[0]);
    }
  };

  useEffect(() => {
    let active = true;
    productService
      .getAllProducts({ limit: 80 })
      .then((res) => {
        if (!active) return;
        const list = res.products || res.content || res.data?.products || [];
        setProducts(list);
        if (list[0]) setSelectedProdId(list[0].id);
      })
      .catch(() => {});

    if (authService.isLoggedIn()) {
      roomService
        .getMyRooms()
        .then((res) => {
          if (!active) return;
          const list = res.rooms || [];
          setRooms(list);
          if (list[0]) setActiveRoom(list[0]);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, []);

  // Real-time WebSocket room updates
  useEffect(() => {
    if (!activeRoom?.roomCode) return undefined;
    const apiBase = import.meta.env.VITE_API_URL || "http://localhost:8081/api";
    const wsUrl = apiBase.replace(/^http/i, "ws").replace(/\/api\/?$/, "") + `/ws/rooms?roomCode=${activeRoom.roomCode}`;
    let ws;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => setWsConnected(true);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === "ROOM_UPDATED" && msg.room) {
            setActiveRoom(msg.room);
            setRooms((prev) => prev.map((r) => (r.id === msg.room.id ? msg.room : r)));
          }
        } catch {
          // ignore
        }
      };
      ws.onclose = () => setWsConnected(false);
    } catch {
      // graceful fallback to REST responses
    }
    return () => {
      ws?.close();
    };
  }, [activeRoom?.roomCode]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!authService.isLoggedIn()) return navigate("/login");
    try {
      const res = await roomService.createRoom(newRoomTitle || "Team Gift Room");
      const created = res.room || res.data;
      showToast(`Room created! Invite Code: ${created.roomCode}`, "success");
      setNewRoomTitle("");
      setActiveRoom(created);
      loadRooms(created.id);
    } catch (err) {
      showToast(err.response?.data?.message || "Unable to create room.", "error");
    }
  };

  const handleJoinRoom = async (e) => {
    e.preventDefault();
    if (!authService.isLoggedIn()) return navigate("/login");
    try {
      const res = await roomService.joinByCode(joinCode);
      const joined = res.room || res.data;
      showToast(`Joined "${joined.title}"!`, "success");
      setJoinCode("");
      setActiveRoom(joined);
      loadRooms(joined.id);
    } catch (err) {
      showToast(err.response?.data?.message || "Invalid invite code.", "error");
    }
  };

  const handleAddItem = async (wishlistOnly = false) => {
    if (!activeRoom || !selectedProdId) return;
    try {
      const res = await roomService.modifyItem(activeRoom.id, {
        productId: selectedProdId,
        action: "ADD",
        quantity: 1,
        wishlistOnly
      });
      setActiveRoom(res.room || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || "Cannot modify room.", "error");
    }
  };

  const handleVote = async (productId) => {
    try {
      const res = await roomService.voteItem(activeRoom.id, productId);
      setActiveRoom(res.room || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || "Vote failed.", "error");
    }
  };

  const handleRemove = async (productId) => {
    try {
      const res = await roomService.modifyItem(activeRoom.id, { productId, action: "REMOVE" });
      setActiveRoom(res.room || res.data);
    } catch (err) {
      showToast(err.response?.data?.message || "Remove failed.", "error");
    }
  };

  const handleToggleLock = async () => {
    try {
      const res = await roomService.updateControls(activeRoom.id, { isLocked: !activeRoom.isLocked });
      setActiveRoom(res.room || res.data);
      showToast(res.room.isLocked ? "Room locked by owner." : "Room unlocked.", "info");
    } catch (err) {
      showToast(err.response?.data?.message || "Control update failed.", "error");
    }
  };

  const handleSplitCheckout = async () => {
    if (deliveryAddress.trim().length < 5) {
      showToast("Enter delivery address before checkout.", "warning");
      return;
    }
    try {
      const res = await roomService.splitCheckout(activeRoom.id, deliveryAddress.trim());
      setActiveRoom(res.room);
      showToast(
        `Shared cart checked out! Split: ₹${res.splitDetails.perMemberShare} × ${res.splitDetails.participantCount} member(s).`,
        "success"
      );
    } catch (err) {
      showToast(err.response?.data?.message || "Checkout failed.", "error");
    }
  };

  const isOwner = activeRoom && user && String(activeRoom.ownerId) === String(user.id);
  const sharedCartTotal = (activeRoom?.items || [])
    .filter((i) => !i.wishlistOnly)
    .reduce((sum, i) => sum + Number(i.price) * i.quantity, 0);

  return (
    <main className="page-shell">
      <div style={{ marginBottom: 24 }}>
        <span className="pill-badge" style={{ background: "var(--lavender)", color: "var(--indigo)", marginBottom: 8 }}>
          Live Collaborative Shopping Rooms {wsConnected ? "· 🟢 Live WebSocket Sync" : ""}
        </span>
        <h1 style={{ fontSize: 32 }}>Shop & Vote Together in Real Time</h1>
        <p style={{ color: "var(--text-subtle)" }}>
          Create a group gifting room, invite friends or teammates with a code, vote on gifts, and split checkout seamlessly.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: 24, alignItems: "start" }}>
        <div style={{ display: "grid", gap: 16 }}>
          <form onSubmit={handleCreateRoom} className="surface-card" style={{ padding: 20, display: "grid", gap: 10 }}>
            <h2 style={{ fontSize: 18 }}>Create Shopping Room</h2>
            <input
              value={newRoomTitle}
              onChange={(e) => setNewRoomTitle(e.target.value)}
              placeholder="e.g., Priya's Farewell Gift Group"
              style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
            />
            <button type="submit" className="btn btn-primary btn-sm">Create Room →</button>
          </form>

          <form onSubmit={handleJoinRoom} className="surface-card" style={{ padding: 20, display: "grid", gap: 10 }}>
            <h2 style={{ fontSize: 18 }}>Join via Invite Code</h2>
            <input
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="Enter 6-char code"
              required
              style={{ padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
            />
            <button type="submit" className="btn btn-accent btn-sm">Join Room</button>
          </form>

          {rooms.length > 0 && (
            <div className="surface-card" style={{ padding: 18 }}>
              <h3 style={{ fontSize: 16, marginBottom: 10 }}>My Rooms</h3>
              <div style={{ display: "grid", gap: 8 }}>
                {rooms.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setActiveRoom(r)}
                    style={{
                      textAlign: "left",
                      padding: 10,
                      borderRadius: 10,
                      border: activeRoom?.id === r.id ? "2px solid var(--electric-blue)" : "1px solid var(--border)",
                      background: activeRoom?.id === r.id ? "#eff6ff" : "#fff",
                      cursor: "pointer"
                    }}
                  >
                    <strong>{r.title}</strong>
                    <div style={{ fontSize: 12, color: "var(--text-subtle)" }}>
                      Code: <strong>{r.roomCode}</strong> · {r.participants?.length || 1} member(s) · {r.status}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="surface-card" style={{ padding: 24 }}>
          {!activeRoom ? (
            <p style={{ color: "var(--text-subtle)" }}>Create or join a collaborative room to begin shopping together.</p>
          ) : (
            <div style={{ display: "grid", gap: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                <div>
                  <h2 style={{ fontSize: 22 }}>{activeRoom.title}</h2>
                  <div style={{ fontSize: 13, color: "var(--text-subtle)" }}>
                    Invite Code: <strong>{activeRoom.roomCode}</strong> · Participants:{" "}
                    {(activeRoom.participants || []).map((p) => p.name).join(", ")}
                  </div>
                </div>
                {isOwner && (
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleToggleLock}>
                    {activeRoom.isLocked ? "🔒 Locked (Unlock)" : "🔓 Lock Room"}
                  </button>
                )}
              </div>

              {activeRoom.status === "OPEN" && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <select
                    value={selectedProdId}
                    onChange={(e) => setSelectedProdId(e.target.value)}
                    style={{ flex: 1, minWidth: 220, padding: 9, borderRadius: 10, border: "1px solid var(--border)" }}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (₹{p.effectivePrice ?? p.price})
                      </option>
                    ))}
                  </select>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => handleAddItem(false)}>
                    + Add to Shared Cart
                  </button>
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => handleAddItem(true)}>
                    + Shared Wishlist
                  </button>
                </div>
              )}

              <div style={{ display: "grid", gap: 10 }}>
                {(activeRoom.items || []).length === 0 ? (
                  <p style={{ color: "var(--text-subtle)" }}>No items added yet.</p>
                ) : (
                  activeRoom.items.map((item) => (
                    <div
                      key={String(item.productId)}
                      style={{
                        padding: 12,
                        borderRadius: 12,
                        background: "var(--cream)",
                        border: "1px solid var(--border)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: 10
                      }}
                    >
                      <div>
                        <strong>{item.productName}</strong>{" "}
                        {item.wishlistOnly && (
                          <span className="pill-badge" style={{ background: "#fef3c7", color: "#92400e" }}>
                            Wishlist Idea
                          </span>
                        )}
                        <div style={{ fontSize: 12.5, color: "var(--text-subtle)" }}>
                          ₹{item.price} × {item.quantity} · Added by {item.addedByName}
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => handleVote(item.productId)}>
                          👍 {item.votes?.length || 0}
                        </button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => handleRemove(item.productId)}>
                          Remove
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {isOwner && activeRoom.status === "OPEN" && sharedCartTotal > 0 && (
                <div style={{ paddingTop: 14, borderTop: "1px solid var(--border)", display: "grid", gap: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16 }}>
                    <span>Shared Cart Subtotal ({activeRoom.participants?.length || 1} member split)</span>
                    <strong>
                      ₹{sharedCartTotal.toLocaleString("en-IN")} (~₹
                      {Math.round(sharedCartTotal / Math.max(1, activeRoom.participants?.length || 1))} each)
                    </strong>
                  </div>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <input
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Delivery address for group order..."
                      style={{ flex: 1, minWidth: 220, padding: 10, borderRadius: 10, border: "1px solid var(--border)" }}
                    />
                    <button type="button" className="btn btn-accent" onClick={handleSplitCheckout}>
                      Checkout & Split Share →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
