
import { useEffect, useState } from "react";
import authService from "../services/authService";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    authService.getProfile()
      .then((res) => setUser(res.data))
      .catch(() => setError("Unable to load profile. Please login again."));
  }, []);

  const handleLogout = () => {
    authService.logout();
    navigate("/login");
  };

  return (
    <main style={{ padding: "40px 15px", minHeight: "65vh", background: "#f4f8f3", fontFamily: "Arial" }}>
      <style>{`
        .profile-card { max-width:480px; margin:auto; padding:30px; background:white; border-radius:14px; box-shadow:0 8px 25px #173d2012; }
        .profile-card h2 { color:#205c3b; }
        .profile-card button { padding:12px 18px; border:0; border-radius:7px; background:#23734a; color:white; cursor:pointer; }
      `}</style>

      <div className="profile-card">
        <h2>My Profile</h2>

        {error && <p>{error}</p>}
        {!user && !error && <p>Loading profile...</p>}

        {user && (
          <>
            <p><strong>Name:</strong> {user.name}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Company:</strong> {user.companyName || "Not provided"}</p>
            <button onClick={handleLogout}>Logout</button>
          </>
        )}
      </div>
    </main>
  );
}
