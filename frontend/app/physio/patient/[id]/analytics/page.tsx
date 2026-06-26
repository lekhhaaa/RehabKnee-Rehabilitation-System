"use client";
import { useState, useEffect } from "react";
import axios from "axios";
import { useParams } from "next/navigation";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

export default function AnalyticsPage() {
  const params = useParams();
  const patientId = params.id as string;
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (patientId) {
      axios.get(`http://127.0.0.1:8001/api/analytics/patient/${patientId}`)
        .then(res => setData(res.data))
        .catch(err => console.error("Failed to fetch analytics:", err));
    }
  }, [patientId]);

  if (!data) {
    return (
      <div className="fade-in" style={{ padding: "4rem", textAlign: "center" }}>
        <h2 style={{ color: "var(--text-muted)" }}>Loading clinical diagnostics...</h2>
      </div>
    );
  }

  const kpi = data.kpis;
  const history = data.history || [];

  // Helper for Rehab Score Label
  const getScoreLabel = (score: number) => {
    if (score < 40) return { label: "Poor", color: "#f43f5e" };
    if (score < 70) return { label: "Moderate", color: "#fbbf24" };
    if (score < 85) return { label: "Good", color: "#34d399" };
    return { label: "Excellent", color: "#10b981" };
  };

  const scoreInfo = getScoreLabel(kpi.latest_score);

  // Chart Setup
  const labels = data.trends.scores.map((t: any) => new Date(t.date).toLocaleDateString());

  const progressVsQualityData = {
    labels,
    datasets: [
      {
        label: 'Rehab Score',
        data: data.trends.scores.map((t: any) => t.value),
        borderColor: '#f97316',
        backgroundColor: 'rgba(249, 115, 22, 0.2)',
        tension: 0.3,
        yAxisID: 'y',
      },
      {
        label: 'ROM (°)',
        data: data.trends.roms.map((t: any) => t.value),
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.2)',
        tension: 0.3,
        yAxisID: 'y1',
      }
    ]
  };

  const mechanicalSafetyData = {
    labels,
    datasets: [
      {
        label: 'Symmetry (0.5=Bal)',
        data: data.trends.symmetries.map((t: any) => t.value),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.2)',
        tension: 0.3,
        yAxisID: 'y',
      },
      {
        label: 'Fatigue Score',
        data: data.trends.fatigues.map((t: any) => t.value),
        borderColor: '#ef4444',
        backgroundColor: 'rgba(239, 68, 68, 0.2)',
        tension: 0.3,
        yAxisID: 'y1',
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index' as const, intersect: false },
    scales: {
      y: { type: 'linear' as const, display: true, position: 'left' as const, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
      y1: { type: 'linear' as const, display: true, position: 'right' as const, grid: { drawOnChartArea: false }, ticks: { color: '#94a3b8' } },
      x: { grid: { display: false }, ticks: { color: '#94a3b8' } }
    },
    plugins: { legend: { labels: { color: '#fff', boxWidth: 12 } } }
  };

  // Status Badge Logic
  const getStatusBadge = (session: any) => {
    const symmetry = parseFloat(session.symmetry || 0.5);
    const fatigue = parseFloat(session.fatigue_score || session.fatigue || 100);
    const smoothness = parseFloat(session.smoothness || session.mq_score || 100);
    
    const isImbalanced = Math.abs(symmetry - 0.5) > 0.1;
    
    if (smoothness > 70 && !isImbalanced && fatigue > 70) {
      return <span className="px-2 py-1 rounded-full text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">🟢 Good</span>;
    }
    if (fatigue < 65) {
      return <span className="px-2 py-1 rounded-full text-[10px] bg-amber-500/20 text-amber-400 border border-amber-500/30">🟡 Fatigue</span>;
    }
    if (isImbalanced || smoothness < 60) {
      return <span className="px-2 py-1 rounded-full text-[10px] bg-rose-500/20 text-rose-400 border border-rose-500/30">🔴 Risk</span>;
    }
    return <span className="px-2 py-1 rounded-full text-[10px] bg-slate-700 text-slate-400">Stable</span>;
  };

  return (
    <div className="fade-in" style={{ padding: "2rem", minHeight: "100vh" }}>
      <h1 style={{ fontSize: "1.75rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "1.5rem" }}>
        Patient Analytics
      </h1>

      {/* 🧩 1. CLINICAL SUMMARY HEADER */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2.5rem", marginTop: "1.5rem" }}>
        
        {/* CARD 1: REHAB SCORE */}
        <div className="bg-slate-900 border-b-4 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.15)] hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "1.5rem", borderRadius: "16px" }}>
          <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "1rem" }}>REHAB SCORE</h3>
          <div className="text-4xl font-bold text-white font-mono">{Math.round(kpi.latest_score)} <span className="text-sm font-normal text-slate-500">/ 100</span></div>
          <div className="inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase mt-2" style={{ backgroundColor: `${scoreInfo.color}20`, color: scoreInfo.color, border: `1px solid ${scoreInfo.color}40` }}>
            {scoreInfo.label}
          </div>
        </div>

        {/* CARD 2: RECOVERY PROGRESS */}
        <div className="bg-slate-900 border-b-4 border-blue-400 shadow-[0_0_20px_rgba(96,165,250,0.12)] hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "1.5rem", borderRadius: "16px" }}>
          <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "1rem" }}>RECOVERY PROGRESS</h3>
          <div className="flex justify-between items-end mb-2">
            <div className="text-3xl font-bold text-blue-400 font-mono">{Math.round(kpi.best_rom)}°</div>
            <div className="text-xs text-slate-500 mb-1">Target: {Math.round(kpi.target_rom)}°</div>
          </div>
          <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div 
              className="bg-blue-400 h-full transition-all duration-1000" 
              style={{ width: `${Math.min(100, (kpi.best_rom / (kpi.target_rom || 1)) * 100)}%` }}
            />
          </div>
        </div>

        {/* CARD 3: SAFETY STATUS */}
        <div className="bg-slate-900 border-b-4 border-emerald-400 shadow-[0_0_20px_rgba(52,211,153,0.12)] hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "1.5rem", borderRadius: "16px" }}>
          <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "1rem" }}>SAFETY STATUS</h3>
          <div className="text-4xl font-bold text-emerald-400 font-mono">{(kpi.latest_symmetry || 0.5).toFixed(2)}</div>
          <div className={`text-xs font-bold mt-2 ${Math.abs((kpi.latest_symmetry || 0.5) - 0.5) <= 0.1 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {Math.abs((kpi.latest_symmetry || 0.5) - 0.5) <= 0.1 ? "✅ Balanced" : "⚠ Imbalance Detected"}
          </div>
        </div>

        {/* CARD 4: ADHERENCE */}
        <div className="bg-slate-900 border-b-4 border-fuchsia-400 shadow-[0_0_20px_rgba(232,121,249,0.12)] hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "1.5rem", borderRadius: "16px" }}>
          <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "1rem" }}>ADHERENCE</h3>
          <div className="text-4xl font-bold text-fuchsia-400 font-mono">{kpi.total_sessions}</div>
          <div className="text-xs text-slate-400 mt-2">
            <span className="text-fuchsia-400 font-bold">{kpi.weekly_adherence}</span> this week
          </div>
        </div>
      </div>

      {/* 🧠 2. CLINICAL AI INSIGHTS */}
      <div className="bg-slate-900 border-l-4 border-orange-500" style={{ padding: "1.5rem 2rem", borderRadius: "16px", marginBottom: "2.5rem", boxShadow: "0 8px 15px rgba(0,0,0,0.2)" }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "#fff", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <span style={{ fontSize: "1.25rem" }}>💡</span> Clinical AI Insights
        </h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          {data.insights?.map((insight: string, idx: number) => (
            <div key={idx} style={{ 
              background: "rgba(255,255,255,0.03)", 
              padding: "0.75rem 1rem", 
              borderRadius: "10px", 
              border: "1px solid rgba(255,255,255,0.05)",
              color: insight.includes("⚠") ? "#fb7185" : "var(--text-secondary)",
              fontWeight: 500,
              fontSize: "0.85rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem"
            }}>
              <span style={{ color: insight.includes("⚠") ? "#f43f5e" : "#10b981" }}>●</span>
              {insight}
            </div>
          ))}
          {(!data.insights || data.insights.length === 0) && (
            <div className="text-slate-500 text-xs italic p-2">Awaiting more session data for trend analysis...</div>
          )}
        </div>
      </div>

      {/* 📈 3. CLINICAL RELATIONSHIP GRAPHS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8" style={{ marginBottom: "2.5rem" }}>
        <div className="bg-slate-900 border-b-4 border-orange-500" style={{ padding: "1.5rem", borderRadius: "16px", height: "350px", boxShadow: "0 8px 15px rgba(0,0,0,0.2)" }}>
          <h2 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "1rem", letterSpacing: "0.5px" }}>Progress vs Quality</h2>
          <div style={{ position: "relative", height: "calc(100% - 2rem)" }}>
            <Line data={progressVsQualityData} options={chartOptions} />
          </div>
        </div>
        <div className="bg-slate-900 border-b-4 border-red-500" style={{ padding: "1.5rem", borderRadius: "16px", height: "350px", boxShadow: "0 8px 15px rgba(0,0,0,0.2)" }}>
          <h2 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "1rem", letterSpacing: "0.5px" }}>Mechanical Safety</h2>
          <div style={{ position: "relative", height: "calc(100% - 2rem)" }}>
            <Line data={mechanicalSafetyData} options={chartOptions} />
          </div>
        </div>
      </div>

      {/* 📋 4. SESSION HISTORY */}
      <div className="bg-slate-900 border-b-4 border-orange-300" style={{ padding: "1.5rem", borderRadius: "18px", boxShadow: "0 12px 20px rgba(255, 170, 120, 0.12)" }}>
        <h2 style={{ fontSize: "1.25rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "1.5rem" }}>Session History</h2>
        <div className="overflow-x-auto">
          <table className="data-table" style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr className="bg-slate-800 border-b-2 border-orange-500">
                <th style={{ padding: "1rem", color: "#fff", fontWeight: 600, textAlign: "left", textTransform: "uppercase", fontSize: "0.85rem", letterSpacing: "1px" }}>Date</th>
                <th style={{ padding: "1rem", color: "#fff", fontWeight: 600, textAlign: "left", textTransform: "uppercase", fontSize: "0.85rem", letterSpacing: "1px" }}>Exercise</th>
                <th style={{ padding: "1rem", color: "#fff", fontWeight: 600, textAlign: "center", textTransform: "uppercase", fontSize: "0.85rem", letterSpacing: "1px" }}>ROM</th>
                <th style={{ padding: "1rem", color: "#fff", fontWeight: 600, textAlign: "center", textTransform: "uppercase", fontSize: "0.85rem", letterSpacing: "1px" }}>Score</th>
                <th style={{ padding: "1rem", color: "#fff", fontWeight: 600, textAlign: "center", textTransform: "uppercase", fontSize: "0.85rem", letterSpacing: "1px" }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {history.slice().reverse().map((session: any, i: number) => (
                <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                  <td style={{ padding: "1rem", color: "var(--text-muted)", fontSize: "0.85rem" }}>{new Date(session.created_at || session.start_time).toLocaleDateString()}</td>
                  <td style={{ padding: "1rem", color: "var(--text-primary)", fontSize: "0.85rem", fontWeight: 700 }}>{session.exercise_name || "Unknown"}</td>
                  <td style={{ padding: "1rem", color: "#60a5fa", textAlign: "center", fontFamily: "monospace" }}>{Math.round(session.rom || 0)}°</td>
                  <td style={{ padding: "1rem", color: "var(--accent-orange)", textAlign: "center", fontWeight: 700 }}>{Math.round(session.final_score || 0)}</td>
                  <td style={{ padding: "1rem", textAlign: "center" }}>
                    {getStatusBadge(session)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
