import { useEffect, useState } from "react";
import { useStore } from "../context/storeContextValue";
import sellerService from "../services/sellerService";
import SellerLayout from "./SellerLayout";

export default function SellerProfile() {
  const { showToast } = useStore();
  const [form, setForm] = useState({
    name: "",
    businessName: "",
    phone: "",
    gstin: "",
    accountHolderName: "",
    bankName: "",
    accountNumber: "",
    ifscCode: "",
    upiId: ""
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    sellerService
      .getProfile()
      .then((res) => {
        if (!active) return;
        const p = res.profile || res.data || {};
        setForm({
          name: p.name || "",
          businessName: p.businessName || "",
          phone: p.phone || "",
          gstin: p.gstin || "",
          accountHolderName: p.payoutDetails?.accountHolderName || "",
          bankName: p.payoutDetails?.bankName || "",
          accountNumber: p.payoutDetails?.accountNumber || "",
          ifscCode: p.payoutDetails?.ifscCode || "",
          upiId: p.payoutDetails?.upiId || ""
        });
      })
      .catch(() => {
        if (active) showToast("Unable to load seller profile.", "error");
      });
    return () => {
      active = false;
    };
  }, [showToast]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await sellerService.updateProfile({
        name: form.name,
        businessName: form.businessName,
        phone: form.phone,
        gstin: form.gstin,
        payoutDetails: {
          accountHolderName: form.accountHolderName,
          bankName: form.bankName,
          accountNumber: form.accountNumber,
          ifscCode: form.ifscCode,
          upiId: form.upiId
        }
      });
      showToast("Seller profile & bank details saved!", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to update profile.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SellerLayout
      title="Seller Profile & Payout Account"
      subtitle="Keep your business GSTIN and bank transfer details updated for manual payouts."
    >
      <form onSubmit={handleSubmit} className="surface-card" style={{ padding: 26, maxWidth: 820, display: "grid", gap: 16 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Contact Name</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Business / Store Name</label>
            <input
              name="businessName"
              value={form.businessName}
              onChange={handleChange}
              required
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Phone</label>
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>GSTIN</label>
            <input
              name="gstin"
              value={form.gstin}
              onChange={handleChange}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>
        </div>

        <h3 style={{ fontSize: 17, marginTop: 6 }}>Bank / UPI Payout Details</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Account Holder Name</label>
            <input
              name="accountHolderName"
              value={form.accountHolderName}
              onChange={handleChange}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Bank Name</label>
            <input
              name="bankName"
              value={form.bankName}
              onChange={handleChange}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>Account Number</label>
            <input
              name="accountNumber"
              value={form.accountNumber}
              onChange={handleChange}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>IFSC Code</label>
            <input
              name="ifscCode"
              value={form.ifscCode}
              onChange={handleChange}
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>
          <div>
            <label style={{ fontSize: 13, fontWeight: 700 }}>UPI ID</label>
            <input
              name="upiId"
              value={form.upiId}
              onChange={handleChange}
              placeholder="brand@upi"
              style={{ width: "100%", padding: 11, borderRadius: 10, border: "1px solid var(--border)", marginTop: 4 }}
            />
          </div>
        </div>

        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Seller Profile"}
          </button>
        </div>
      </form>
    </SellerLayout>
  );
}
