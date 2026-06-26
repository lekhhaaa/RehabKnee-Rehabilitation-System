"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { loginUser } from "@/services/api";

type Role = "Physiotherapist" | "Patient";

export default function LoginPage() {
  const router = useRouter();

  const [selectedRole, setSelectedRole] = useState<Role>("Physiotherapist");
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await loginUser(form);
      const { role, token, patient_id } = res.data;

      // Role mismatch check
      const backendIsPhysio = role === "Physiotherapist" || role?.toLowerCase() === "physio";
      const backendIsPatient = role === "Patient" || role?.toLowerCase() === "patient";

      if (selectedRole === "Physiotherapist" && !backendIsPhysio) {
        setError("Incorrect role selected. Please choose Patient.");
        return;
      }
      if (selectedRole === "Patient" && !backendIsPatient) {
        setError("Incorrect role selected. Please choose Physiotherapist.");
        return;
      }

      localStorage.setItem("token", token);
      localStorage.setItem("email", form.email);

      if (backendIsPhysio) {
        localStorage.setItem("userRole", "physio");
        router.push("/physio");
      } else if (backendIsPatient) {
        localStorage.setItem("userRole", "patient");
        if (patient_id) {
          localStorage.setItem("patientId", patient_id);
          router.push("/patient");
        } else {
          setError("Patient profile not linked. Contact your physiotherapist.");
        }
      } else {
        setError("Invalid user role.");
      }
    } catch (err: any) {
      const msg = err.response?.data?.detail || "Invalid email or password";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const isPhysio = selectedRole === "Physiotherapist";

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-primary)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}>
      {/* Background glows */}
      <div style={{ position: "fixed", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
        <div style={{ position: "absolute", top: "-20%", right: "-10%", width: 500, height: 500, background: "radial-gradient(circle, rgba(249,115,22,0.1) 0%, transparent 70%)", borderRadius: "50%" }} />
        <div style={{ position: "absolute", bottom: "-15%", left: "-10%", width: 400, height: 400, background: "radial-gradient(circle, rgba(139,92,246,0.08) 0%, transparent 70%)", borderRadius: "50%" }} />
      </div>

      <div className="glass-card fade-in" style={{ width: "100%", maxWidth: 440, padding: "2.5rem" }}>
        {/* Logo + title */}
        <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
          <img
            src="/logo.png"
            alt="RehabKnee Logo"
            style={{ width: "150px", height: "auto", objectFit: "contain", margin: "0 auto 0.75rem", display: "block" }}
          />
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-primary)" }}>RehabKnee</h1>
          <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "0.25rem" }}>Knee Rehabilitation Platform</p>
        </div>

        {/* ── Role toggle ─────────────────────────────────────────────────── */}
        <div style={{
          display: "grid", gridTemplateColumns: "1fr 1fr",
          background: "rgba(255,255,255,0.04)",
          border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: "12px",
          padding: "4px",
          marginBottom: "1.5rem",
          gap: "4px",
        }}>
          {(["Physiotherapist", "Patient"] as Role[]).map((role) => {
            const active = selectedRole === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => { setSelectedRole(role); setError(""); }}
                style={{
                  padding: "0.6rem 0.5rem",
                  borderRadius: "9px",
                  border: "none",
                  cursor: "pointer",
                  fontWeight: 700,
                  fontSize: "0.82rem",
                  letterSpacing: "0.02em",
                  transition: "all 0.2s ease",
                  background: active ? "#f97316" : "transparent",
                  color: active ? "#fff" : "var(--text-muted)",
                  boxShadow: active ? "0 4px 12px rgba(249,115,22,0.35)" : "none",
                }}
              >
                {role === "Physiotherapist" ? "🩺 Physiotherapist" : "🦿 Patient"}
              </button>
            );
          })}
        </div>

        {/* ── Subtitle under toggle ────────────────────────────────────────── */}
        <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "1.25rem", textAlign: "center" }}>
          Sign in as <strong style={{ color: "var(--text-secondary)" }}>{selectedRole}</strong>
        </p>

        {/* ── Error banner ─────────────────────────────────────────────────── */}
        {error && (
          <div style={{ background: "rgba(244,63,94,0.1)", border: "1px solid rgba(244,63,94,0.3)", borderRadius: 10, padding: "0.75rem 1rem", marginBottom: "1rem", color: "#fb7185", fontSize: "0.85rem" }}>
            {error}
          </div>
        )}

        {/* ── Form ─────────────────────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
              Email
            </label>
            <input
              className="input-field"
              type="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
              Password
            </label>
            <div style={{ position: "relative" }}>
              <input
                className="input-field"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                style={{ paddingRight: "2.5rem" }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: "absolute",
                  right: "0.75rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "var(--text-muted)",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "4px"
                }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg transition duration-200"
            style={{ marginTop: "0.25rem", width: "100%", padding: "0.85rem", border: "none", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.75 : 1 }}
          >
            {loading ? "Signing in..." : `Sign In as ${selectedRole}`}
          </button>
        </form>

        {/* ── Physio-only register link ─────────────────────────────────────── */}
        {isPhysio && (
          <div className="fade-in" style={{ marginTop: "1.25rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "1rem" }}>
              <div style={{ flex: 1, height: "1px", background: "rgba(255,255,255,0.08)" }} />
              <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>New here?</span>
              <div style={{ flex: 1, height: "1px", background: "rgba(255,255,255,0.08)" }} />
            </div>
            <Link href="/register" style={{ textDecoration: "none" }}>
              <button
                type="button"
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  borderRadius: "10px",
                  border: "1px solid rgba(249,115,22,0.4)",
                  background: "rgba(249,115,22,0.08)",
                  color: "#f97316",
                  fontWeight: 700,
                  fontSize: "0.875rem",
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(249,115,22,0.15)"; e.currentTarget.style.borderColor = "rgba(249,115,22,0.6)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(249,115,22,0.08)"; e.currentTarget.style.borderColor = "rgba(249,115,22,0.4)"; }}
              >
                🩺 Register as Physiotherapist
              </button>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

