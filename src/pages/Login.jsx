
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import authService from "../services/authService";

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await authService.login(form);
      if (data?.user?.role === "ADMIN") {
        navigate("/admin/dashboard");
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Login failed. Check your details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-page">
      <style>{`
        .auth-page { min-height: 75vh; display:grid; place-items:center; padding:30px 15px; background:#f3f7f2; font-family:Arial; }
        .auth-card { width:100%; max-width:410px; background:white; padding:32px; border-radius:14px; box-shadow:0 8px 30px #173d2012; }
        .auth-card h2 { color:#205c3b; margin-top:0; }
        .auth-card input { width:100%; box-sizing:border-box; padding:13px; margin:8px 0 17px; border:1px solid #d5e1d7; border-radius:7px; }
        .auth-card button { width:100%; padding:13px; background:#23734a; color:white; border:0; border-radius:7px; cursor:pointer; }
        .auth-card a { color:#23734a; }
        .error { color:#c0392b; }
      `}</style>

      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Welcome Back</h2>
        <p>Sign in to your EcoGifts account.</p>

        <label>Email</label>
        <input name="email" type="email" value={form.email}
          onChange={handleChange} placeholder="Enter your email" required />

        <label>Password</label>
        <input name="password" type="password" value={form.password}
          onChange={handleChange} placeholder="Enter your password" required />

        {error && <p className="error">{error}</p>}

        <button disabled={loading}>
          {loading ? "Signing in..." : "Login"}
        </button>

        <p>Don't have an account? <Link to="/register">Register</Link></p>
      </form>
    </main>
  );
}
