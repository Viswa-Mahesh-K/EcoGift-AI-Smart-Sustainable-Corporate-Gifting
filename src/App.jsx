
import { Routes, Route } from "react-router-dom";

// Common components
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

// User pages
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Products from "./pages/Products";
import ProductDetails from "./pages/ProductDetails";
import CreateHamper from "./pages/CreateHamper";
import MyHamper from "./pages/MyHamper";
import Quotations from "./pages/Quotation";
import MyOrders from "./pages/MyOrders";
import Profile from "./pages/Profile";
import Recommendations from "./pages/Recommendations";

// Admin pages
import AdminDashboard from "./admin/AdminDashboard";
import ManageProducts from "./admin/ManageProducts";
import ManageOrders from "./admin/Manageorders";

function App() {
  return (
    <>
      <Navbar cartCount={0} />

      <Routes>
  <Route path="/" element={<Home />} />
  <Route path="/login" element={<Login />} />
  <Route path="/register" element={<Register />} />

  <Route path="/products" element={<Products />} />
  <Route path="/products/:id" element={<ProductDetails />} />

  <Route path="/recommendations" element={<Recommendations />} />

  <Route path="/create-hamper" element={<CreateHamper />} />
  <Route path="/hamper-builder" element={<CreateHamper />} />
  <Route path="/my-hamper" element={<MyHamper />} />

  <Route path="/quotations" element={<Quotations />} />

  <Route path="/my-orders" element={<MyOrders />} />
  <Route path="/orders" element={<MyOrders />} />

  <Route path="/profile" element={<Profile />} />

  <Route path="/admin/dashboard" element={<AdminDashboard />} />
  <Route path="/admin/products" element={<ManageProducts />} />
  <Route path="/admin/orders" element={<ManageOrders />} />
  <Route path="/admin/quotations" element={<Quotations />} />

  <Route path="*" element={<h1>404 - Page Not Found</h1>} />
</Routes>

      <Footer />
    </>
  );
}

export default App;
