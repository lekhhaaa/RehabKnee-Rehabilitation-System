"use client";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LiveMonitorPage() {
  const searchParams = useSearchParams();
  const monitorPatientId = searchParams.get("patientId") || "";

  const [username, setUsername] = useState("Physiotherapist");
  const [sessionData, setSessionData] = useState({
    knee_angle: 0,
    reps: 0,
    force_medial: 0,
    force_lateral: 0,
    symmetry: 0.5,
    exercise: "-",
    status: "inactive",
    timestamp: 0
  });

  useEffect(() => {
    setUsername(localStorage.getItem("username") || "Dr. Meena");
  }, []);

  useEffect(() => {
    if (!monitorPatientId) return;

    // Use Supabase Broadcast for high-frequency low-latency telemetry
    const channel = supabase.channel(`live-session-${monitorPatientId}`)
      .on(
        'broadcast', 
        { event: 'sensor-data' }, 
        (payload) => {
          if (payload.payload) {
             setSessionData({
                knee_angle: payload.payload.knee_angle || 0,
                reps: payload.payload.reps || 0,
                force_medial: payload.payload.force_medial || 0,
                force_lateral: payload.payload.force_lateral || 0,
                symmetry: payload.payload.symmetry || 0.5,
                exercise: payload.payload.exercise || "-",
                status: payload.payload.status || "inactive",
                timestamp: payload.payload.timestamp || Date.now()
             });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [monitorPatientId]);

  const isActive = sessionData.status === "active";

  return (
    <div style={{ padding: "2rem" }}>
      <div className="fade-in" style={{ maxWidth: "1000px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
              <h1 style={{ fontSize: "2rem", fontWeight: 800, color: "var(--text-primary)" }}>Live Monitoring Desk</h1>
              
              <div style={{ 
                display: "flex", 
                alignItems: "center", 
                gap: "0.5rem", 
                background: isActive ? "rgba(16, 185, 129, 0.1)" : "rgba(255,255,255,0.05)",
                border: isActive ? "1px solid rgba(16, 185, 129, 0.3)" : "1px solid rgba(255,255,255,0.1)",
                padding: "0.5rem 1rem",
                borderRadius: "20px"
              }}>
                <div style={{
                  width: "12px",
                  height: "12px",
                  borderRadius: "50%",
                  backgroundColor: isActive ? "var(--accent-green)" : "var(--text-muted)",
                  boxShadow: isActive ? "0 0 10px var(--accent-green)" : "none",
                  animation: isActive ? "pulse 2s infinite" : "none"
                }} />
                <span style={{ fontSize: "0.85rem", fontWeight: 700, color: isActive ? "var(--accent-green)" : "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px" }}>
                  {isActive ? "Live Connection" : "Waiting for Patient"}
                </span>
              </div>
            </div>

            <div className="glass-card" style={{ padding: "2rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: "1.5rem" }}>
                <div style={{ width: "60px", height: "60px", borderRadius: "50%", background: "linear-gradient(135deg, var(--accent-blue), var(--accent-purple))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.5rem", fontWeight: "bold", color: "#fff" }}>
                  P1
                </div>
                <div>
                  <h2 style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
                    {monitorPatientId ? `Patient: ${monitorPatientId.slice(0, 8)}...` : "No Patient Selected"}
                  </h2>
                  <p style={{ fontSize: "0.9rem", color: "var(--text-muted)", margin: 0 }}>Currently executing: <span style={{ color: "var(--accent-blue)", fontWeight: 600 }}>{sessionData.exercise}</span></p>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem" }}>
                
                {/* Live Knee Angle Card */}
                <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "16px", padding: "1.5rem", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", top: 0, right: 0, width: "100px", height: "100px", background: "radial-gradient(circle, var(--accent-blue) 0%, transparent 70%)", opacity: 0.1, transform: "translate(30%, -30%)" }} />
                  <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600, letterSpacing: "1px", marginBottom: "0.5rem" }}>Live Knee Angle</span>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", marginTop: "auto" }}>
                    <span style={{ fontSize: "3.5rem", fontWeight: 800, color: "var(--text-primary)", fontVariantNumeric: "tabular-nums" }}>{sessionData.knee_angle}</span>
                    <span style={{ fontSize: "1.5rem", fontWeight: 600, color: "var(--accent-blue)" }}>°</span>
                  </div>
                </div>

                {/* Repetitions Card */}
                <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "16px", padding: "1.5rem", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", top: 0, right: 0, width: "100px", height: "100px", background: "radial-gradient(circle, var(--accent-green) 0%, transparent 70%)", opacity: 0.1, transform: "translate(30%, -30%)" }} />
                  <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600, letterSpacing: "1px", marginBottom: "0.5rem" }}>Reps Completed</span>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem", marginTop: "auto" }}>
                    <span style={{ fontSize: "3.5rem", fontWeight: 800, color: "var(--text-primary)", fontVariantNumeric: "tabular-nums" }}>{sessionData.reps}</span>
                    <span style={{ fontSize: "1.2rem", fontWeight: 600, color: "var(--text-muted)" }}>reps</span>
                  </div>
                </div>

                {/* Status Card */}
                <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "16px", padding: "1.5rem", display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600, letterSpacing: "1px", marginBottom: "1rem" }}>Session Status</span>
                  
                  <div style={{ marginTop: "auto" }}>
                    {isActive ? (
                      <div style={{ display: "inline-flex", padding: "0.5rem 1rem", background: "rgba(16, 185, 129, 0.1)", borderRadius: "8px", border: "1px solid rgba(16, 185, 129, 0.2)" }}>
                        <span style={{ color: "var(--accent-green)", fontWeight: 700, fontSize: "1.2rem" }}>In Progress</span>
                      </div>
                    ) : (
                      <div style={{ display: "inline-flex", padding: "0.5rem 1rem", background: "rgba(255, 255, 255, 0.05)", borderRadius: "8px", border: "1px solid rgba(255, 255, 255, 0.1)" }}>
                        <span style={{ color: "var(--text-muted)", fontWeight: 700, fontSize: "1.2rem" }}>Idle / Offline</span>
                      </div>
                    )}
                  </div>
                  <div style={{ marginTop: "1rem" }}>
                     <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Last Sync: {sessionData.timestamp ? new Date(sessionData.timestamp).toLocaleTimeString() : "--:--:--"}</span>
                  </div>
                </div>

                {/* Loading Balance Card */}
                <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "16px", padding: "1.5rem", gridColumn: "span 2", display: "flex", flexDirection: "column" }}>
                  <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600, letterSpacing: "1px", marginBottom: "1.5rem" }}>Loading Balance (Symmetry)</span>
                  
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                    <div style={{ textAlign: "left" }}>
                      <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>MEDIAL</span>
                      <span style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--accent-blue)" }}>{sessionData.force_medial.toFixed(2)}</span>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ display: "block", fontSize: "0.75rem", color: "var(--text-muted)", fontWeight: 600 }}>LATERAL</span>
                      <span style={{ fontSize: "1.25rem", fontWeight: 800, color: "var(--accent-blue)" }}>{sessionData.force_lateral.toFixed(2)}</span>
                    </div>
                  </div>

                  <div style={{ height: "12px", background: "rgba(255,255,255,0.1)", borderRadius: "6px", position: "relative", overflow: "hidden" }}>
                    <div style={{ 
                      position: "absolute", 
                      left: 0, 
                      top: 0, 
                      height: "100%", 
                      width: `${sessionData.symmetry * 100}%`, 
                      background: "linear-gradient(90deg, var(--accent-blue), var(--accent-purple))",
                      transition: "width 0.3s ease-out"
                    }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "center", marginTop: "0.5rem" }}>
                    <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--text-primary)" }}>{ (sessionData.symmetry * 100).toFixed(0) }% Symmetry</span>
                  </div>
                </div>

              </div>

            </div>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
          70% { box-shadow: 0 0 0 10px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
      `}} />
    </div>
  );
}
