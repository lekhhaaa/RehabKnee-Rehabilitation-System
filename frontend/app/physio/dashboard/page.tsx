"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

interface ActiveSession {
  session_id: string;
  patient_id: string;
  exercise_name: string;
  status: string;
  start_time: string;
  patient_name?: string; // We'll mock or fetch this
}

export default function Dashboard() {
  const [username, setUsername] = useState<string>("Physiotherapist");
  const [activeSessions, setActiveSessions] = useState<Record<string, ActiveSession>>({});
  const [stats, setStats] = useState({ total: 0, pending: 0, completed: 0 });

  useEffect(() => {
    const email = localStorage.getItem("email");
    setUsername(localStorage.getItem("username") || "Physiotherapist");

    const fetchDashboardData = async () => {
      if (!email) return;

      // 1. Fetch Active Sessions (Filtered)
      const { data: activeData } = await supabase
        .from("exercise_sessions")
        .select(`
          session_id, patient_id, exercise_name, status, start_time,
          patients!inner (name, assigned_physio_email)
        `)
        .eq("status", "active")
        .eq("patients.assigned_physio_email", email);

      if (activeData) {
        const sessionMap: Record<string, ActiveSession> = {};
        activeData.forEach((session: any) => {
          sessionMap[session.patient_id] = {
            session_id: session.session_id,
            patient_id: session.patient_id,
            exercise_name: session.exercise_name,
            status: session.status,
            start_time: session.start_time,
            patient_name: session.patients?.name || `Patient ${session.patient_id.substring(0,6)}`
          };
        });
        setActiveSessions(sessionMap);
      }

      // 2. Fetch Stats
      // Total Patients
      const { count: totalCount } = await supabase
        .from("patients")
        .select("*", { count: 'exact', head: true })
        .eq("assigned_physio_email", email);

      // Completed Today
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { count: completedCount } = await supabase
        .from("exercise_sessions")
        .select("*, patients!inner(*)", { count: 'exact', head: true })
        .eq("status", "completed")
        .eq("patients.assigned_physio_email", email)
        .gte("created_at", today.toISOString());

      // Pending (Patients with no exercise plans yet)
      const { data: patientsWithPlans } = await supabase
        .from("exercise_plans")
        .select("patient_id");
      const planPatientIds = new Set((patientsWithPlans || []).map(p => p.patient_id));
      
      const { data: myPatients } = await supabase
        .from("patients")
        .select("patient_id")
        .eq("assigned_physio_email", email);
      
      const pendingCount = (myPatients || []).filter(p => !planPatientIds.has(p.patient_id)).length;

      setStats({
        total: totalCount || 0,
        pending: pendingCount || 0,
        completed: completedCount || 0
      });
    };

    fetchDashboardData();

    const channel = supabase.channel('dashboard-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'exercise_sessions' }, () => fetchDashboardData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'patients' }, () => fetchDashboardData())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const sessionList = Object.entries(activeSessions);

  return (
    <div className="fade-in bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800" style={{ padding: "2rem", minHeight: "100%" }}>
      <h1 className="text-3xl font-bold" style={{ color: "var(--text-primary)", marginBottom: "1.5rem" }}>
        Physiotherapist Dashboard
      </h1>
      
      <p style={{ color: "var(--text-muted)", marginBottom: "2rem" }}>
        Welcome back, {username}. Here is the real-time status of your patients.
      </p>

      <div style={{ marginBottom: "2rem" }}>
        <div className="bg-slate-900 border-b-4 border-orange-300 hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "2rem", borderRadius: "18px", boxShadow: "0 12px 20px rgba(255, 170, 120, 0.12), 0 8px 15px rgba(255, 170, 120, 0.08)" }}>
          <h2 className="text-lg font-semibold" style={{ color: "var(--text-primary)", marginBottom: "1.5rem", display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <span style={{ fontSize: "1.5rem" }}>🕒</span> ACTIVE PATIENT SESSIONS
          </h2>

          {sessionList.length === 0 ? (
            <div style={{ textAlign: "center", padding: "3rem", background: "rgba(255,255,255,0.02)", borderRadius: "12px", border: "1px dashed rgba(255,255,255,0.1)" }}>
              <p className="text-white font-medium" style={{ fontSize: "1rem", marginBottom: "0.5rem" }}>No active patient sessions</p>
              <p className="text-gray-400 text-sm">Assign exercises to patients to start monitoring sessions.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1.5rem" }}>
              {sessionList.map(([id, session]) => (
                <div key={id} className="hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ 
                  background: "rgba(255,255,255,0.03)", 
                  border: "1px solid rgba(255,255,255,0.05)", 
                  borderRadius: "16px", 
                  padding: "1.5rem",
                  position: "relative",
                  overflow: "hidden"
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1rem" }}>
                    <div>
                      <span className="text-xs uppercase tracking-wide text-gray-400" style={{ display: "block", fontWeight: 600, marginBottom: "0.25rem" }}>Patient</span>
                      <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)" }}>{session.patient_name}</h3>
                    </div>
                    <div style={{ 
                      background: "rgba(34, 197, 94, 0.1)", 
                      color: "#22c55e", 
                      padding: "0.25rem 0.75rem", 
                      borderRadius: "20px", 
                      fontSize: "0.75rem", 
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: "0.4rem"
                    }}>
                      <span style={{ width: "6px", height: "6px", background: "#22c55e", borderRadius: "50%", display: "inline-block", boxShadow: "0 0 8px #22c55e" }}></span>
                      LIVE
                    </div>
                  </div>

                  <div style={{ marginBottom: "1rem" }}>
                    <span className="text-xs uppercase tracking-wide text-gray-400" style={{ display: "block", fontWeight: 600, marginBottom: "0.25rem" }}>Current Exercise</span>
                    <p style={{ color: "var(--text-primary)", fontWeight: 500 }}>{session.exercise_name}</p>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "1rem", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                    <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      Started {new Date(session.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <button 
                      onClick={() => window.location.href = `/physio/live-monitor?patientId=${id}`}
                      className="transition hover:brightness-110"
                      style={{ 
                        background: "#f97316", 
                        color: "white", 
                        border: "none", 
                        padding: "0.5rem 1rem", 
                        borderRadius: "8px", 
                        fontSize: "0.8rem", 
                        fontWeight: 600,
                        cursor: "pointer"
                      }}
                    >
                      Monitor Live
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem" }}>
        <div className="bg-slate-900 border-t-4 border-orange-300 shadow-[0_0_20px_rgba(255,170,120,0.15)] hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "1.5rem", borderRadius: "16px" }}>
          <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "1rem" }}>TOTAL PATIENTS</h3>
          <div className="text-3xl font-bold text-white">{stats.total}</div>
        </div>
        <div className="bg-slate-900 border-t-4 border-yellow-300 shadow-[0_0_20px_rgba(255,220,120,0.12)] hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "1.5rem", borderRadius: "16px" }}>
          <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "1rem" }}>PENDING ASSIGNMENTS</h3>
          <div className="text-3xl font-bold text-white">{stats.pending}</div>
        </div>
        <div className="bg-slate-900 border-t-4 border-green-300 shadow-[0_0_20px_rgba(140,255,180,0.12)] hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "1.5rem", borderRadius: "16px" }}>
          <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "1rem" }}>COMPLETED TODAY</h3>
          <div className="text-3xl font-bold text-white">{stats.completed}</div>
        </div>
      </div>
    </div>
  );
}
