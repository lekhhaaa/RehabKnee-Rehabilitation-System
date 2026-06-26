"use client";
import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

const SIDEBAR_ITEMS = [
  { key: "dashboard", label: "My Exercises", icon: "💪", href: "/patient/dashboard" },
  { key: "session-history", label: "Session History", icon: "📂", href: "/patient/session-history" },
  { key: "progress", label: "My Progress", icon: "📈", href: "/patient/progress" },
];

export default function SessionHistoryPage() {
  const [username, setUsername] = useState("");
  const [history, setHistory] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchHistory = useCallback(async (pid: string) => {
    setLoading(true);
    try {
      const res = await axios.get(`http://127.0.0.1:8001/api/exercises/session-history/${pid}`);
      setHistory(res.data || []);
    } catch {
      setHistory([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUsername(localStorage.getItem("username") || "Patient");
    const pid = localStorage.getItem("patientId") || "";
    if (pid) {
      fetchHistory(pid);
    } else {
      setLoading(false);
    }
  }, [fetchHistory]);

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
      <Navbar role="patient" name={username} />
      <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
        <Sidebar items={SIDEBAR_ITEMS} active="session-history" title="Patient Portal" />
        <main style={{ flex: 1, overflowY: "auto", padding: "2rem", background: "var(--bg-primary)" }}>
          <div className="fade-in">
            <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "1.5rem" }}>
              Session History
            </h1>
            <div className="bg-slate-900 border-b-4 border-orange-300" style={{ 
              padding: "1.5rem",
              borderRadius: "18px",
              boxShadow: "0 12px 20px rgba(255, 170, 120, 0.12), 0 8px 15px rgba(255, 170, 120, 0.08)"
            }}>
              {loading ? (
                <div style={{ padding: "2rem 0" }}>
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="skeleton" style={{ height: 44, marginBottom: 8, borderRadius: 8 }} />
                  ))}
                </div>
              ) : (
                <div style={{ overflowX: "auto" }}>
                  <table className="data-table">
                    <thead>
                      <tr className="bg-slate-800 border-b-2 border-orange-500">
                        <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Exercise Name</th>
                        <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Reps Completed</th>
                        <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Duration</th>
                        <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.length === 0 ? (
                        <tr>
                          <td colSpan={4} style={{ textAlign: "center", padding: "2rem", color: "var(--text-muted)" }}>
                            No sessions completed yet.
                          </td>
                        </tr>
                      ) : (
                        history.map((session, idx) => (
                          <tr key={String(session.session_id || session.id || Math.random()) || idx}>
                            <td>{String(session.exercise_name)}</td>
                            <td>{String(session.reps_completed)}</td>
                            <td>{String(session.session_duration)}</td>
                            <td>{new Date(String(session.created_at)).toLocaleDateString()}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
