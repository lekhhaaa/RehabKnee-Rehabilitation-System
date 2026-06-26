"use client";
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import DashboardCard from "@/components/DashboardCard";

const SIDEBAR_ITEMS = [
  { key: "dashboard", label: "My Exercises", icon: "💪", href: "/patient/dashboard" },
  { key: "session-history", label: "Session History", icon: "📂", href: "/patient/session-history" },
  { key: "progress", label: "My Progress", icon: "📈", href: "/patient/progress" },
];

export default function PatientProgressPage() {
  const [username, setUsername] = useState("");
  const [progress, setProgress] = useState<Record<string, unknown>[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchProgress = useCallback(async (pid: string) => {
    setLoading(true);
    try {
      const [progRes, analRes] = await Promise.all([
        axios.get(`http://127.0.0.1:8001/api/exercises/progress/${pid}`),
        axios.get(`http://127.0.0.1:8001/api/analytics/patient/${pid}`)
      ]);
      setProgress(progRes.data || []);
      setAnalytics(analRes.data || null);
    } catch (err) {
      console.error("Failed to fetch progress/analytics:", err);
      setProgress([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUsername(localStorage.getItem("username") || "Patient");
    const pid = localStorage.getItem("patientId") || "";
    if (pid) {
      fetchProgress(pid);
    } else {
      setLoading(false);
    }
  }, [fetchProgress]);

  const totalSessions = progress.length;
  const latestScore = analytics?.kpis?.latest_score || 0;
  const bestRom = analytics?.kpis?.best_rom || 0;
  
  // Progress % based on ROM vs target (assuming ~110 is a healthy max range for general knee flexion)
  const progressPercent = totalSessions > 0 ? Math.min(100, Math.round((bestRom / 110) * 100)) : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <Navbar role="patient" name={username} />
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <Sidebar items={SIDEBAR_ITEMS} active="progress" title="Patient Portal" />
        <main style={{ flex: 1, overflowY: "auto", padding: "2rem", background: "var(--bg-primary)" }}>
          <div className="fade-in">
            <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "1.5rem" }}>
              My Progress
            </h1>
            
            {loading ? (
               <div style={{ padding: "2rem 0", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1rem", marginBottom: "2rem" }}>
                 <div className="skeleton" style={{ height: 120, borderRadius: 12 }} />
                 <div className="skeleton" style={{ height: 120, borderRadius: 12 }} />
                 <div className="skeleton" style={{ height: 120, borderRadius: 12 }} />
                 <div className="skeleton" style={{ height: 120, borderRadius: 12 }} />
               </div>
            ) : totalSessions === 0 ? (
                <div className="glass-card" style={{ padding: "2rem", textAlign: "center", color: "var(--text-muted)" }}>
                  No progress tracking data available yet. Start your first session!
                </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
                <div className="bg-slate-900 border-b-4 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.15)]" style={{ padding: "1.5rem", borderRadius: "16px" }}>
                  <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "0.5rem" }}>REHAB SCORE</h3>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "0.5rem" }}>
                    <span className="text-4xl font-bold text-white font-mono">{Math.round(latestScore)}</span>
                    <span className="text-xl text-gray-500">/ 100</span>
                  </div>
                  <p style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.4)", marginTop: "0.5rem" }}>Calculated after each session</p>
                </div>

                <DashboardCard title="Best ROM" value={`${Math.round(bestRom)}°`} icon="📐" accent="#3b82f6" />
                <DashboardCard title="Total Sessions" value={totalSessions} icon="🏆" accent="#8b5cf6" />
                <DashboardCard title="Progress %" value={`${progressPercent}%`} icon="📈" accent="#10b981" />
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
