import { Link, Route, Routes } from "react-router-dom";

// Common components
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

// User pages
import Cart from "./pages/Cart";
import CreateHamper from "./pages/CreateHamper";
import Home from "./pages/Home";
import Login from "./pages/Login";
import MyHamper from "./pages/MyHamper";
import MyOrders from "./pages/MyOrders";
import ProductDetails from "./pages/ProductDetails";
import Products from "./pages/Products";
import Profile from "./pages/Profile";
import Quotations from "./pages/Quotation";
import Recommendations from "./pages/Recommendations";
import Register from "./pages/Register";
import SellerRegister from "./pages/SellerRegister";
import Wishlist from "./pages/Wishlist";

// Seller pages
import SellerDashboard from "./seller/SellerDashboard";
import SellerEarnings from "./seller/SellerEarnings";
import SellerOrders from "./seller/SellerOrders";
import SellerProducts from "./seller/SellerProducts";
import SellerProfile from "./seller/SellerProfile";

// Admin pages
import AdminDashboard from "./admin/AdminDashboard";
import AdminPayments from "./admin/AdminPayments";
import AdminPayouts from "./admin/AdminPayouts";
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
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/register/seller" element={<SellerRegister />} />

          <Route path="/products" element={<Products />} />
          <Route path="/products/:id" element={<ProductDetails />} />

          <Route path="/cart" element={<Cart />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/recommendations" element={<Recommendations />} />

          <Route path="/create-hamper" element={<CreateHamper />} />
          <Route path="/hamper-builder" element={<CreateHamper />} />
          <Route path="/my-hamper" element={<MyHamper />} />

          <Route path="/quotations" element={<Quotations />} />
          <Route path="/quotation" element={<Quotations />} />

          <Route path="/my-orders" element={<MyOrders />} />
          <Route path="/orders" element={<MyOrders />} />

          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />

          <Route
            path="/seller/dashboard"
            element={
              <ProtectedRoute allowedRoles={["SELLER", "ADMIN"]}>
                <SellerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/products"
            element={
              <ProtectedRoute allowedRoles={["SELLER", "ADMIN"]}>
                <SellerProducts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/orders"
            element={
              <ProtectedRoute allowedRoles={["SELLER", "ADMIN"]}>
                <SellerOrders />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/earnings"
            element={
              <ProtectedRoute allowedRoles={["SELLER", "ADMIN"]}>
                <SellerEarnings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/seller/profile"
            element={
              <ProtectedRoute allowedRoles={["SELLER", "ADMIN"]}>
                <SellerProfile />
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

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>

      <Footer />
    </>
  );
}

export default App;
