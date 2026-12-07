
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import authService from "../services/authService";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "", email: "", password: "", companyName: ""
  });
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
      await authService.register(form);
      navigate("/login");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="register-page">
      <style>{`
        .register-page { min-height:75vh; display:grid; place-items:center; padding:30px 15px; background:#f3f7f2; font-family:Arial; }
        .register-card { width:100%; max-width:430px; padding:32px; background:white; border-radius:14px; box-shadow:0 8px 30px #173d2012; }
        .register-card h2 { color:#205c3b; }
        .register-card input { width:100%; box-sizing:border-box; padding:13px; margin:8px 0 16px; border:1px solid #d5e1d7; border-radius:7px; }
        .register-card button { width:100%; padding:13px; background:#23734a; color:white; border:0; border-radius:7px; cursor:pointer; }
        .register-card a { color:#23734a; }
        .error { color:#c0392b; }
      `}</style>

      <form className="register-card" onSubmit={handleSubmit}>
        <h2>Create Account</h2>
        <p>Join EcoGifts for sustainable corporate gifting.</p>

        <label>Full Name</label>
        <input name="name" value={form.name} onChange={handleChange} required />

        <label>Company Name</label>
        <input name="companyName" value={form.companyName} onChange={handleChange} required />

        <label>Email</label>
        <input name="email" type="email" value={form.email} onChange={handleChange} required />

        <label>Password</label>
        <input name="password" type="password" value={form.password}
          onChange={handleChange} minLength="6" required />

        {error && <p className="error">{error}</p>}

        <button disabled={loading}>
          {loading ? "Creating account..." : "Register"}
        </button>

        <p>Already registered? <Link to="/login">Login</Link></p>
      </form>
    </main>
  );
}
