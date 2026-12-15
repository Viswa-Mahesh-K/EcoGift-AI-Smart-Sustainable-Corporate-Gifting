import { Link, Route, Routes } from "react-router-dom";

// Common components
import AiAssistantWidget from "./components/AiAssistantWidget";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ProtectedRoute, { BuyerOnlyRoute } from "./components/ProtectedRoute";

// User pages
import BuyerDashboard from "./pages/BuyerDashboard";
import Cart from "./pages/Cart";
import CheckoutPersonalize from "./pages/CheckoutPersonalize";
import CollaborativeRooms from "./pages/CollaborativeRooms";
import CompatibilityChecker from "./pages/CompatibilityChecker";
import CreateHamper from "./pages/CreateHamper";
import GiftDetective from "./pages/GiftDetective";
import GiftMemories from "./pages/GiftMemories";
import GiftPreview from "./pages/GiftPreview";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MoodShopping from "./pages/MoodShopping";
import MyHamper from "./pages/MyHamper";
import MyOrders from "./pages/MyOrders";
import Negotiations from "./pages/Negotiations";
import ProductDetails from "./pages/ProductDetails";
import Products from "./pages/Products";
import ProductStudio from "./pages/ProductStudio";
import Profile from "./pages/Profile";
import Quotations from "./pages/Quotation";
import Recommendations from "./pages/Recommendations";
import Register from "./pages/Register";
import Returns from "./pages/Returns";
import ScheduledGifts from "./pages/ScheduledGifts";
import SellerRegister from "./pages/SellerRegister";
import VirtualUnboxing from "./pages/VirtualUnboxing";
import Wishlist from "./pages/Wishlist";

// Seller pages
import SellerDashboard from "./seller/SellerDashboard";
import SellerEarnings from "./seller/SellerEarnings";
import SellerGrowthAdvisor from "./seller/SellerGrowthAdvisor";
import SellerNegotiations from "./seller/SellerNegotiations";
import SellerOrders from "./seller/SellerOrders";
import SellerProducts from "./seller/SellerProducts";
import SellerProfile from "./seller/SellerProfile";
import SellerQuotations from "./seller/SellerQuotations";
import SellerReturns from "./seller/SellerReturns";

// Admin pages
import AdminAiMonitor from "./admin/AdminAiMonitor";
import AdminCategories from "./admin/AdminCategories";
import AdminDashboard from "./admin/AdminDashboard";
import AdminInventory from "./admin/AdminInventory";
import AdminPayments from "./admin/AdminPayments";
import AdminPayouts from "./admin/AdminPayouts";
import AdminRegister from "./pages/AdminRegister";
import AdminReturns from "./admin/AdminReturns";
import ManageOrders from "./admin/Manageorders";
import ManageProducts from "./admin/ManageProducts";
import ManageUsers from "./admin/ManageUsers";
import PendingApprovals from "./admin/PendingApprovals";

function NotFoundPage() {
  return (
    <main className="page-shell" style={{ textAlign: "center", padding: "80px 5%" }}>
      <h1 style={{ fontSize: 44, marginBottom: 12 }}>404 — Page Not Found</h1>
      <p style={{ color: "var(--text-subtle)", marginBottom: 24 }}>
        The page you're looking for doesn't exist or has been moved.
      </p>
      <Link to="/" className="btn btn-primary">
        Return Home →
      </Link>
    </main>
  );
}

function App() {
  return (
    <>
      <Navbar />

      <div className="app-main">
        <Routes>
          <Route path="/" element={<BuyerOnlyRoute><Home /></BuyerOnlyRoute>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register/seller" element={<SellerRegister />} />
          <Route path="/admin/register" element={<AdminRegister />} />

          <Route path="/gift-preview/:shareToken" element={<GiftPreview />} />
          <Route path="/memory/shared/:shareToken" element={<GiftMemories />} />

          <Route path="/products" element={<BuyerOnlyRoute><Products /></BuyerOnlyRoute>} />
          <Route path="/products/:id" element={<BuyerOnlyRoute><ProductDetails /></BuyerOnlyRoute>} />

          <Route path="/cart" element={<BuyerOnlyRoute><Cart /></BuyerOnlyRoute>} />
          <Route path="/wishlist" element={<BuyerOnlyRoute><Wishlist /></BuyerOnlyRoute>} />
          <Route path="/recommendations" element={<BuyerOnlyRoute><Recommendations /></BuyerOnlyRoute>} />
          <Route path="/gift-detective" element={<BuyerOnlyRoute><GiftDetective /></BuyerOnlyRoute>} />
          <Route path="/shop-by-mood" element={<BuyerOnlyRoute><MoodShopping /></BuyerOnlyRoute>} />
          <Route path="/compatibility" element={<BuyerOnlyRoute><CompatibilityChecker /></BuyerOnlyRoute>} />
          <Route path="/3d-unboxing" element={<BuyerOnlyRoute><VirtualUnboxing /></BuyerOnlyRoute>} />
          <Route path="/customize" element={<BuyerOnlyRoute><ProductStudio /></BuyerOnlyRoute>} />
          <Route path="/customize/:productId" element={<BuyerOnlyRoute><ProductStudio /></BuyerOnlyRoute>} />
          <Route path="/rooms" element={<BuyerOnlyRoute><CollaborativeRooms /></BuyerOnlyRoute>} />
          <Route path="/create-hamper" element={<BuyerOnlyRoute><CreateHamper /></BuyerOnlyRoute>} />
          <Route path="/hamper-builder" element={<BuyerOnlyRoute><CreateHamper /></BuyerOnlyRoute>} />

          <Route path="/checkout" element={<BuyerOnlyRoute requireAuth><CheckoutPersonalize /></BuyerOnlyRoute>} />
          <Route path="/personalize-gift" element={<BuyerOnlyRoute requireAuth><CheckoutPersonalize /></BuyerOnlyRoute>} />
          <Route path="/scheduled-gifts" element={<BuyerOnlyRoute requireAuth><ScheduledGifts /></BuyerOnlyRoute>} />
          <Route path="/negotiations" element={<BuyerOnlyRoute requireAuth><Negotiations /></BuyerOnlyRoute>} />
          <Route path="/returns" element={<BuyerOnlyRoute requireAuth><Returns /></BuyerOnlyRoute>} />
          <Route path="/memories" element={<BuyerOnlyRoute requireAuth><GiftMemories /></BuyerOnlyRoute>} />
          <Route path="/my-hamper" element={<BuyerOnlyRoute requireAuth><MyHamper /></BuyerOnlyRoute>} />
          <Route path="/quotations" element={<BuyerOnlyRoute requireAuth><Quotations /></BuyerOnlyRoute>} />
          <Route path="/quotation" element={<BuyerOnlyRoute requireAuth><Quotations /></BuyerOnlyRoute>} />
          <Route path="/my-orders" element={<BuyerOnlyRoute requireAuth><MyOrders /></BuyerOnlyRoute>} />
          <Route path="/orders" element={<BuyerOnlyRoute requireAuth><MyOrders /></BuyerOnlyRoute>} />
          <Route path="/profile" element={<BuyerOnlyRoute requireAuth><Profile /></BuyerOnlyRoute>} />
          <Route path="/buyer/dashboard" element={<BuyerOnlyRoute requireAuth><BuyerDashboard /></BuyerOnlyRoute>} />

          <Route
            path="/seller/dashboard"
            element={
              <ProtectedRoute allowedRoles={["SELLER"]}>
                <SellerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/products"
            element={
              <ProtectedRoute allowedRoles={["SELLER"]}>
                <SellerProducts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/quotations"
            element={
              <ProtectedRoute allowedRoles={["SELLER"]}>
                <SellerQuotations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/orders"
            element={
              <ProtectedRoute allowedRoles={["SELLER"]}>
                <SellerOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/earnings"
            element={
              <ProtectedRoute allowedRoles={["SELLER"]}>
                <SellerEarnings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/profile"
            element={
              <ProtectedRoute allowedRoles={["SELLER"]}>
                <SellerProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/negotiations"
            element={
              <ProtectedRoute allowedRoles={["SELLER"]}>
                <SellerNegotiations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/returns"
            element={
              <ProtectedRoute allowedRoles={["SELLER"]}>
                <SellerReturns />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/growth"
            element={
              <ProtectedRoute allowedRoles={["SELLER"]}>
                <SellerGrowthAdvisor />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <ManageUsers />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/approvals"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <PendingApprovals />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/products"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <ManageProducts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/inventory"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminInventory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/orders"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <ManageOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payments"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminPayments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payouts"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminPayouts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/quotations"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <Quotations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminCategories />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/returns"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminReturns />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/ai-monitor"
            element={
              <ProtectedRoute allowedRoles={["ADMIN"]}>
                <AdminAiMonitor />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>

      <AiAssistantWidget />
      <Footer />
    </>
  );
}

export default App;
