"use client";
import { useRouter } from "next/navigation";

interface NavbarProps {
  role: "physio" | "patient";
  name?: string;
  onToggleSidebar?: () => void;
}

export default function Navbar({ role, name, onToggleSidebar }: NavbarProps) {
  const router = useRouter();
  const label = role === "physio" ? "Physiotherapist" : "Patient";
  const initials = (name || label).slice(0, 2).toUpperCase();

  const handleLogout = () => {
    localStorage.removeItem("userRole");
    localStorage.removeItem("patientId");
    localStorage.removeItem("token");
    localStorage.removeItem("email");
    router.push("/login");
  };

  return (
    <header style={{
      background: "var(--bg-secondary)",
      borderBottom: "1px solid var(--border)",
      height: "60px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 1.5rem",
      position: "sticky",
      top: 0,
      zIndex: 50,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        <button 
          onClick={onToggleSidebar}
          style={{ 
            background: "none", 
            border: "none", 
            color: "var(--text-primary)", 
            fontSize: "1.5rem", 
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            padding: 0
          }}
        >
          ☰
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <img 
            src="/logo.png" 
            alt="Logo" 
            style={{ height: "40px", width: "auto", objectFit: "contain" }} 
          />
          <span style={{ fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)" }}>
            RehabKnee
          </span>
        </div>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        <span className="badge badge-orange" style={{ background: "rgba(249, 115, 22, 0.15)", color: "#f97316" }}>{label}</span>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
          <div style={{
            width: 34, height: 34,
            background: "#f97316",
            borderRadius: "50%",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "0.75rem", fontWeight: 700, color: "#fff",
          }}>
            {initials}
          </div>
          <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>{name || label}</span>
        </div>
        <button
          onClick={handleLogout}
          className="bg-orange-500 hover:bg-orange-600 text-white"
          style={{ 
            padding: "0.4rem 1.5rem", 
            fontSize: "0.875rem", 
            borderRadius: "8px", 
            border: "none", 
            fontWeight: 600, 
            cursor: "pointer",
            transition: "all 0.2s"
          }}
        >
          Logout
        </button>
      </div>
    </header>
  );
}
