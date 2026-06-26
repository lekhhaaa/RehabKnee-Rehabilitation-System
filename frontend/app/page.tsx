"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function LandingPage() {
  const router = useRouter();

  return (
    <div style={{ 
      minHeight: "100vh", 
      background: "linear-gradient(135deg, #020617 0%, #0f172a 50%, #172554 100%)", 
      color: "var(--text-primary)",
      fontFamily: "'Inter', sans-serif"
    }}>
      {/* Top Header / Navigation */}
      <header style={{ 
        width: "100%", 
        padding: "1.5rem 3rem", 
        display: "flex", 
        justifyContent: "space-between", 
        alignItems: "center" 
      }}>
        <img 
          src="/logo.png" 
          alt="RehabKnee Logo" 
          style={{ width: "192px", height: "auto", objectFit: "contain" }} 
        />
        <Link href="/login" style={{ textDecoration: "none" }}>
          <button className="bg-orange-500 hover:bg-orange-600 text-white" style={{ 
            padding: "0.6rem 1.75rem", 
            fontSize: "1rem", 
            fontWeight: 600, 
            borderRadius: "10px", 
            border: "none", 
            cursor: "pointer", 
            transition: "all 0.3s ease",
            boxShadow: "0 4px 12px rgba(249, 115, 22, 0.25)"
          }}>
            Sign In
          </button>
        </Link>
      </header>

      {/* Main Section */}
      <main style={{ 
        padding: "0.25rem 2rem 5rem", 
        display: "flex", 
        flexDirection: "column", 
        alignItems: "center", 
        textAlign: "center" 
      }}>
        <div className="fade-in">
          <div 
            className="animate-pulse"
            style={{ 
              display: "inline-block", 
              padding: "0.4rem 1.5rem", 
              borderRadius: "99px", 
              background: "rgba(30, 41, 59, 0.4)", 
              border: "1px solid rgba(249, 115, 22, 0.3)", 
              marginBottom: "1.5rem",
              filter: "drop-shadow(0 0 8px rgba(249, 115, 22, 0.3))"
            }}
          >
            <p style={{ color: "#f97316", fontSize: "1.05rem", textTransform: "uppercase", letterSpacing: "0.4em", fontWeight: 700, margin: 0 }}>
              Welcome to RehabKnee
            </p>
          </div>
          <h1 style={{ fontSize: "4.5rem", fontWeight: 800, marginBottom: "1rem", lineHeight: 1.1 }}>
            Rehab<span style={{ color: "#f97316" }}>Knee</span>
          </h1>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 500, color: "#94a3b8", marginBottom: "4rem", maxWidth: "600px" }}>
            Intelligent Wearable Rehabilitation System
          </h2>
        </div>

        {/* Feature Cards Section */}
        <div className="fade-in" style={{ 
          display: "grid", 
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", 
          gap: "2rem", 
          maxWidth: "1100px", 
          width: "100%",
          marginBottom: "5rem" 
        }}>
          {/* Card 1 */}
          <div className="glass-card" style={{ 
            padding: "2.5rem", 
            background: "rgba(30, 41, 59, 0.7)", 
            border: "1px solid rgba(71, 85, 105, 0.5)",
            transition: "all 0.2s ease"
          }} 
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(30, 41, 59, 0.9)"; e.currentTarget.style.transform = "translateY(-5px)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(30, 41, 59, 0.7)"; e.currentTarget.style.transform = "translateY(0)"; }}
          >
            <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "1rem", color: "var(--text-primary)" }}>Real-Time Monitoring</h3>
            <p style={{ color: "#94a3b8", lineHeight: "1.6", fontSize: "0.95rem" }}>
              Track knee range of motion and joint stability using high-precision wearable sensors.
            </p>
          </div>

          {/* Card 2 */}
          <div className="glass-card" style={{ 
            padding: "2.5rem", 
            background: "rgba(30, 41, 59, 0.7)", 
            border: "1px solid rgba(71, 85, 105, 0.5)",
            transition: "all 0.2s ease"
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(30, 41, 59, 0.9)"; e.currentTarget.style.transform = "translateY(-5px)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(30, 41, 59, 0.7)"; e.currentTarget.style.transform = "translateY(0)"; }}
          >
            <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "1rem", color: "var(--text-primary)" }}>Computer Vision Tracking</h3>
            <p style={{ color: "#94a3b8", lineHeight: "1.6", fontSize: "0.95rem" }}>
              Advanced computer vision validates exercise form and posture in real-time.
            </p>
          </div>

          {/* Card 3 */}
          <div className="glass-card" style={{ 
            padding: "2.5rem", 
            background: "rgba(30, 41, 59, 0.7)", 
            border: "1px solid rgba(71, 85, 105, 0.5)",
            transition: "all 0.2s ease"
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(30, 41, 59, 0.9)"; e.currentTarget.style.transform = "translateY(-5px)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(30, 41, 59, 0.7)"; e.currentTarget.style.transform = "translateY(0)"; }}
          >
            <h3 style={{ fontSize: "1.25rem", fontWeight: 700, marginBottom: "1rem", color: "var(--text-primary)" }}>Remote Physiotherapy</h3>
            <p style={{ color: "#94a3b8", lineHeight: "1.6", fontSize: "0.95rem" }}>
              Clinicians track patient progress and adjust rehabilitation plans remotely via a secure cloud portal.
            </p>
          </div>
        </div>

      </main>

      {/* Footer Area */}
      <footer style={{ 
        padding: "2rem", 
        textAlign: "center", 
        borderTop: "1px solid rgba(255,255,255,0.05)",
        color: "#475569",
        fontSize: "0.85rem"
      }}>
        © 2026 RehabKnee. Leading Intelligent Rehabilitation.
      </footer>
    </div>
  );
}
