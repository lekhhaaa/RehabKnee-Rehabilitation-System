"use client";
import { useState, useEffect, useCallback } from "react";
import DataTable from "@/components/DataTable";
import { getPatients, getSessionHistory } from "@/services/api";

export default function ProgressPage() {
  const [username, setUsername] = useState("");
  const [patients, setPatients] = useState<Record<string, unknown>[]>([]);
  const [selectedPatient, setSelectedPatient] = useState("");
  const [sessionHistory, setSessionHistory] = useState<Record<string, unknown>[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchPatients = useCallback(async () => {
    const email = localStorage.getItem("email");
    if (!email) return;

    try {
      const res = await getPatients(email);
      setPatients(res.data);
    } catch { setPatients([]); }
  }, []);

  useEffect(() => {
    setUsername(localStorage.getItem("username") || "Physiotherapist");
    fetchPatients();
  }, [fetchPatients]);

  const handleLoadHistory = async () => {
    if (!selectedPatient) return;
    setLoadingHistory(true);
    try {
      const res = await getSessionHistory(selectedPatient);
      setSessionHistory(res.data);
    } catch { setSessionHistory([]); }
    finally { setLoadingHistory(false); }
  };

  const historyColumns = [
    { header: "Exercise", accessor: "exercise_name" as const },
    { header: "Reps Done", accessor: "reps_completed" as const },
    { header: "Max ROM", accessor: (row: Record<string, unknown>) => `${row.max_rom_achieved}°` },
    { header: "Duration", accessor: "session_duration" as const },
    { header: "Date", accessor: (row: Record<string, unknown>) => new Date(String(row.created_at)).toLocaleDateString() },
  ];

  return (
    <div className="fade-in" style={{ padding: "2rem" }}>
      <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "1.5rem" }}>Progress Monitoring</h1>
      <div className="bg-slate-900 border-b-4 border-orange-300 w-full" style={{ padding: "1.5rem", marginBottom: "1.5rem", borderRadius: "18px", boxShadow: "0 12px 20px rgba(255, 170, 120, 0.12), 0 8px 15px rgba(255, 170, 120, 0.08)" }}>
        <h3 style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "0.95rem", marginBottom: "1rem" }}>Load Patient Session History</h3>
        <div className="flex items-end gap-4">
          <div style={{ flex: 1 }}>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Select Patient</label>
            <select className="input-field h-11 w-full" value={selectedPatient} onChange={(e) => setSelectedPatient(e.target.value)}>
              <option value="">— Choose a patient —</option>
              {patients.map((p) => (
                <option key={String(p.patient_id)} value={String(p.patient_id)}>{String(p.name)}</option>
              ))}
            </select>
          </div>
          <button 
            className="bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition-all h-11 rounded-lg w-36 flex items-center justify-center whitespace-nowrap" 
            onClick={handleLoadHistory} 
            disabled={!selectedPatient || loadingHistory}
            style={{ border: "none", cursor: (!selectedPatient || loadingHistory) ? "not-allowed" : "pointer", opacity: (!selectedPatient || loadingHistory) ? 0.6 : 1 }}
          >
            {loadingHistory ? "Loading..." : "Load"}
          </button>
        </div>
      </div>
      {sessionHistory.length > 0 && (
        <div className="glass-card" style={{ padding: "1.5rem", borderRadius: "18px", boxShadow: "0 -4px 0 rgba(255,145,77,0.9) inset, 0 8px 24px rgba(255,140,0,0.15), 0 0 25px rgba(255,140,0,0.08)" }}>
          <h3 style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "0.95rem", marginBottom: "1rem" }}>Session History</h3>
          <DataTable columns={historyColumns as any} data={sessionHistory} emptyMessage="No history found." />
        </div>
      )}
    </div>
  );
}
