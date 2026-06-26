"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

const SIDEBAR_ITEMS = [
  { key: "dashboard", label: "My Exercises", icon: "💪", href: "/patient/dashboard" },
  { key: "session-history", label: "Session History", icon: "📂", href: "/patient/session-history" },
  { key: "progress", label: "My Progress", icon: "📈", href: "/patient/progress" },
];

export default function PatientDashboard() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [patientId, setPatientId] = useState("");
  const [plans, setPlans] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [startingSession, setStartingSession] = useState<string | null>(null);

  const fetchPlans = useCallback(async (pid: string) => {
    if (!pid) return;
    setLoading(true);
    try {
      const res = await axios.get(`http://127.0.0.1:8001/api/exercises/patient/${pid}`);
      setPlans(res.data || []);
    } catch {
      setPlans([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = localStorage.getItem("username") || "Patient";
    const pid = localStorage.getItem("patientId") || "";
    setUsername(u);
    setPatientId(pid);
    
    if (pid) {
      fetchPlans(pid);
    } else {
      setLoading(false);
    }
  }, [fetchPlans]);

  const handleStartSession = async (planId: string) => {
    if (!patientId || !planId) return;
    setStartingSession(planId);

    try {
      const res = await axios.post("http://127.0.0.1:8001/api/exercises/start-session", {
        patient_id: patientId,
        plan_id: planId,
      });
      localStorage.setItem("current_session_id", res.data.session_id);
      router.push("/patient/session");
    } catch (error: any) {
      console.error("Failed to start session:", error);
      const msg = error.response?.data?.detail || "Failed to start session. Please try again.";
      alert(typeof msg === 'string' ? msg : JSON.stringify(msg));
    } finally {
      setStartingSession(null);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <Navbar role="patient" name={username} />
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <Sidebar items={SIDEBAR_ITEMS} active="dashboard" title="Patient Portal" />
        <main style={{ flex: 1, overflowY: "auto", padding: "2rem", background: "var(--bg-primary)" }}>
          <div className="fade-in">
            <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "0.4rem" }}>
              My Assigned Exercises
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginBottom: "1.75rem" }}>
              Your personalized rehabilitation plan.
            </p>
            

            {loading ? (
               <div style={{ padding: "2rem 0" }}>
                 <div className="skeleton" style={{ height: 120, marginBottom: 16, borderRadius: 12 }} />
                 <div className="skeleton" style={{ height: 120, marginBottom: 16, borderRadius: 12 }} />
               </div>
            ) : plans.length === 0 && patientId ? (
              <div className="glass-card" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
                No exercise plans assigned yet.
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}>
                {plans.map((plan) => (
                  <div 
                    key={String(plan.plan_id) || Math.random()} 
                    className="bg-slate-900 border-b-4 border-orange-300 hover:-translate-y-1 transition duration-200" 
                    style={{ 
                      padding: "1.5rem", 
                      display: "flex", 
                      flexDirection: "column",
                      borderRadius: "18px",
                      boxShadow: "0 12px 20px rgba(255, 170, 120, 0.12), 0 8px 15px rgba(255, 170, 120, 0.08)"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
                      <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)" }}>
                        {String(plan.exercise_name)}
                      </h3>
                      <span className="badge badge-blue" style={{ textTransform: "capitalize" }}>{String(plan.schedule).replace("_", " ")}</span>
                    </div>
                    
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "1.25rem", flex: 1 }}>
                      <div style={{ background: "rgba(255,255,255,0.03)", padding: "0.75rem", borderRadius: 8 }}>
                        <span style={{ display: "block", fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Target Limit</span>
                        <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--text-primary)" }}>
                          {(() => {
                            const intensity = String(plan.target_intensity || "Medium");
                            const map: Record<string, string> = { "Low": "60", "Medium": "75", "High": "90" };
                            if (map[intensity]) return map[intensity];
                            const num = parseFloat(intensity);
                            return isNaN(num) ? "75" : (num * 100).toFixed(0);
                          })()}% of Max
                        </span>
                      </div>
                      <div style={{ background: "rgba(255,255,255,0.03)", padding: "0.75rem", borderRadius: 8 }}>
                        <span style={{ display: "block", fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Sets & Reps</span>
                        <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--text-primary)" }}>{String(plan.sets)} sets × {String(plan.reps)} reps</span>
                      </div>
                      <div style={{ background: "rgba(255,255,255,0.03)", padding: "0.75rem", borderRadius: 8 }}>
                        <span style={{ display: "block", fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Hold</span>
                        <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--text-primary)" }}>{String(plan.hold_seconds)} seconds</span>
                      </div>
                      <div style={{ background: "rgba(255,255,255,0.03)", padding: "0.75rem", borderRadius: 8 }}>
                        <span style={{ display: "block", fontSize: "0.7rem", color: "var(--text-muted)", textTransform: "uppercase", fontWeight: 600 }}>Rest</span>
                        <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--text-primary)" }}>{String(plan.rest_seconds)} seconds</span>
                      </div>
                    </div>

                    <button 
                      className="bg-orange-500 hover:bg-orange-600 text-white font-bold py-3 rounded-[10px] transition-all shadow-[0_4px_12px_rgba(249,115,22,0.25)] hover:shadow-[0_8px_20px_rgba(249,115,22,0.35)] flex items-center justify-center gap-2" 
                      onClick={() => handleStartSession(String(plan.plan_id))}
                      disabled={startingSession === String(plan.plan_id)}
                      style={{ width: "100%", padding: "0.75rem", marginTop: "auto", border: "none", cursor: startingSession === String(plan.plan_id) ? "not-allowed" : "pointer" }}
                    >
                      {startingSession === String(plan.plan_id) ? "Starting..." : "▶ Start Session"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
