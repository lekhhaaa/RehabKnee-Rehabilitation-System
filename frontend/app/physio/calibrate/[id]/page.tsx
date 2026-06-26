"use client";
import { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function CalibratePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { id: patientId } = use(params);

  const [patientName, setPatientName] = useState("Loading...");

  // ─── SENSOR PREVIEW (Phase 1) ─────────────────────────────────────────────
  const [phase, setPhase] = useState<"preview" | "calibrating">("preview");
  const [liveAngle, setLiveAngle] = useState<number | null>(null);
  const [liveThigh, setLiveThigh] = useState<number | null>(null);
  const [liveShin, setLiveShin] = useState<number | null>(null);
  const [liveForceMedial, setLiveForceMedial] = useState<number | null>(null);
  const [liveForceLaternal, setLiveForceLateral] = useState<number | null>(null);
  const [isHardwareConnected, setIsHardwareConnected] = useState(false);

  // ─── CALIBRATION (Phase 2) ────────────────────────────────────────────────
  const [liveHistory, setLiveHistory] = useState<{ time: string; angle: number }[]>([]);
  const [romMax, setRomMax] = useState(-999);
  const [romMin, setRomMin] = useState(999);
  const [targetRom, setTargetRom] = useState(0);
  const [speed, setSpeed] = useState("Normal");
  const [load, setLoad] = useState("Medium");
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");

  const romMaxRef = useRef(-999);
  const romMinRef = useRef(999);

  // ─── HARDWARE HANDSHAKE ───────────────────────────────────────────────────
  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.from("patients").select("name").eq("patient_id", patientId).single();
      if (data) setPatientName(data.name);
      await supabase.from("active_hardware").upsert(
        { device_id: "esp32_brace_1", patient_id: patientId },
        { onConflict: "device_id" }
      );
    };
    init();

    // Listen for ALL incoming telemetry (preview + calibration)
    const channel = supabase
      .channel(`calibrate-${patientId}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "sensor_telemetry",
        filter: `patient_id=eq.${patientId}`,
      }, (payload) => {
        const d = payload.new;
        setIsHardwareConnected(true);
        setLiveAngle(parseFloat(d.knee_angle ?? 0));
        setLiveThigh(parseFloat(d.thigh_x ?? 0));
        setLiveShin(parseFloat(d.shin_x ?? 0));
        setLiveForceMedial(parseFloat(d.force_medial ?? 0));
        setLiveForceLateral(parseFloat(d.force_lateral ?? 0));

        // Only track ROM min/max during Phase 2
        if (phase === "calibrating") {
          const angle = parseFloat(d.knee_angle ?? 0);
          if (angle > romMaxRef.current) {
            romMaxRef.current = angle;
            setRomMax(angle);
            setTargetRom(parseFloat((romMaxRef.current * 0.8).toFixed(1)));
          }
          if (angle < romMinRef.current) {
            romMinRef.current = angle;
            setRomMin(angle);
          }
          setLiveHistory((prev) => {
            const next = [...prev, { time: new Date().toLocaleTimeString(), angle }];
            if (next.length > 200) next.shift();
            return next;
          });
        }
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [patientId, phase]);

  // ─── SAVE ─────────────────────────────────────────────────────────────────
  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    setSaveStatus("");

    let safe_velocity = 40;
    if (speed === "Slow") safe_velocity = 20;
    if (speed === "Fast") safe_velocity = 60;

    let max_load = 0.7;
    if (load === "Low") max_load = 0.4;
    if (load === "High") max_load = 1.0;

    const threshold_angle = (romMax + romMin) / 2;

    const { error } = await supabase.from("patient_config").upsert({
      patient_id: patientId,
      rom_max: romMax,
      rom_min: romMin,
      target_rom: targetRom,
      threshold_angle: parseFloat(threshold_angle.toFixed(1)),
      safe_velocity,
      max_load,
    }, { onConflict: "patient_id" });

    setIsSaving(false);
    setSaveStatus(error ? "Error: " + error.message : "Configuration Saved Successfully!");
  };

  // ─── CHART ────────────────────────────────────────────────────────────────
  const chartData = {
    labels: liveHistory.map((d) => d.time),
    datasets: [{
      label: "Knee Angle (°)",
      data: liveHistory.map((d) => d.angle),
      borderColor: "#f97316",
      backgroundColor: "rgba(249, 115, 22, 0.1)",
      pointRadius: 0,
      borderWidth: 2,
      tension: 0.3,
      fill: true,
    }],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false as const,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: -20, max: 150, grid: { color: "rgba(255,255,255,0.05)" }, ticks: { color: "#94a3b8" } },
      x: { display: false, grid: { display: false } },
    },
  };

  // ─── RENDER ───────────────────────────────────────────────────────────────
  return (
    <div className="fade-in bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800" style={{ padding: "2rem", minHeight: "100vh" }}>

      {/* Header */}
      <div className="flex justify-between items-start" style={{ marginBottom: "2.5rem" }}>
        <div>
          <h1 className="text-3xl font-bold" style={{ color: "var(--text-primary)", marginBottom: "0.5rem" }}>Calibration Panel</h1>
          <p style={{ color: "var(--text-muted)" }}>
            Recording baseline mechanics for <span className="font-bold text-orange-400">{patientName}</span>
          </p>
        </div>
        <button onClick={() => router.push("/physio/patients")}
          className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold transition"
          style={{ padding: "0.5rem 1rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.1)" }}>
          ← Back
        </button>
      </div>

      {/* ═══════════ PHASE 1: SENSOR PREVIEW ═══════════ */}
      {phase === "preview" && (
        <div className="bg-slate-900 border-t-4 border-blue-400" style={{ padding: "2rem", borderRadius: "18px", marginBottom: "2rem", boxShadow: "0 0 25px rgba(96,165,250,0.1)" }}>
          <div className="flex justify-between items-center" style={{ marginBottom: "1.5rem" }}>
            <div>
              <h2 className="text-xl font-bold text-white">Sensor Preview</h2>
              <p className="text-sm text-slate-400 mt-1">Wait until values are stable, then click <strong className="text-orange-400">Start Calibration</strong></p>
            </div>
            {/* Hardware Status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full"
              style={{ background: isHardwareConnected ? "rgba(16,185,129,0.1)" : "rgba(255,255,255,0.05)", border: `1px solid ${isHardwareConnected ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.1)"}` }}>
              <div style={{
                width: 10, height: 10, borderRadius: "50%",
                background: isHardwareConnected ? "#10b981" : "#64748b",
                boxShadow: isHardwareConnected ? "0 0 8px #10b981" : "none",
                animation: isHardwareConnected ? "pulse 2s infinite" : "none"
              }} />
              <span className="text-xs font-bold" style={{ color: isHardwareConnected ? "#10b981" : "#64748b" }}>
                {isHardwareConnected ? "Hardware Connected" : "Waiting for Hardware..."}
              </span>
            </div>
          </div>

          {/* Live Sensor Tiles */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
            {[
              { label: "Knee Angle", value: liveAngle?.toFixed(1) ?? "--", unit: "°", color: "#f97316" },
              { label: "Thigh IMU (X)", value: liveThigh?.toFixed(2) ?? "--", unit: "°", color: "#60a5fa" },
              { label: "Shin IMU (X)", value: liveShin?.toFixed(2) ?? "--", unit: "°", color: "#a78bfa" },
              { label: "Force Medial", value: liveForceMedial?.toFixed(3) ?? "--", unit: "N", color: "#34d399" },
              { label: "Force Lateral", value: liveForceLaternal?.toFixed(3) ?? "--", unit: "N", color: "#f472b6" },
            ].map((item) => (
              <div key={item.label} className="bg-slate-800" style={{ padding: "1rem", borderRadius: "12px", borderLeft: `3px solid ${item.color}` }}>
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">{item.label}</div>
                <div className="text-2xl font-mono font-bold" style={{ color: item.color }}>
                  {item.value}<span className="text-sm ml-1 font-normal text-slate-500">{item.unit}</span>
                </div>
              </div>
            ))}
          </div>


          {/* Start Calibration Button */}
          <button
            disabled={!isHardwareConnected}
            onClick={() => { setPhase("calibrating"); romMaxRef.current = -999; romMinRef.current = 999; }}
            className="bg-orange-500 hover:bg-orange-600 text-white font-bold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ padding: "0.85rem 2.5rem", borderRadius: "12px", border: "none", fontSize: "1rem", cursor: isHardwareConnected ? "pointer" : "not-allowed" }}>
            {isHardwareConnected ? "▶ Start Calibration" : "Waiting for Hardware..."}
          </button>
        </div>
      )}

      {/* ═══════════ PHASE 2: CALIBRATION ═══════════ */}
      {phase === "calibrating" && (
        <>
          {/* KPI Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "1.5rem", marginBottom: "2rem" }}>
            <div className="bg-slate-900 border-t-4 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.15)] hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "1.5rem", borderRadius: "16px" }}>
              <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "1rem" }}>CURRENT ANGLE</h3>
              <div className="text-4xl font-bold text-white font-mono">{liveAngle?.toFixed(1) ?? "--"}°</div>
            </div>
            <div className="bg-slate-900 border-t-4 border-orange-400 shadow-[0_0_20px_rgba(251,146,60,0.12)] hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "1.5rem", borderRadius: "16px" }}>
              <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "1rem" }}>ROM MAX (EXTENSION)</h3>
              <div className="text-4xl font-bold text-orange-400 font-mono">{romMax === -999 ? "--" : romMax.toFixed(1)}°</div>
            </div>
            <div className="bg-slate-900 border-t-4 border-blue-400 shadow-[0_0_20px_rgba(96,165,250,0.12)] hover:shadow-xl hover:-translate-y-1 transition duration-200" style={{ padding: "1.5rem", borderRadius: "16px" }}>
              <h3 className="text-xs uppercase tracking-wide text-gray-400" style={{ fontWeight: 600, marginBottom: "1rem" }}>ROM MIN (FLEXION)</h3>
              <div className="text-4xl font-bold text-blue-400 font-mono">{romMin === 999 ? "--" : romMin.toFixed(1)}°</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Graph */}
            <div className="flex flex-col h-full">
              <div className="bg-slate-900 border-b-4 border-orange-300 shadow-[0_12px_20px_rgba(255,170,120,0.12)] flex-1" style={{ padding: "1.75rem", borderRadius: "18px" }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "1.25rem" }}>Live Trajectory</h2>
                <div style={{ height: "300px", width: "100%", background: "var(--bg-card)", padding: "10px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <Line data={chartData} options={chartOptions} />
                </div>
                <p className="text-sm mt-4" style={{ color: "var(--text-muted)" }}>
                  Instruct patient to perform full extensions and flexions to capture absolute limits.
                </p>
                <button onClick={() => setPhase("preview")}
                  className="mt-4 text-xs text-slate-500 hover:text-slate-300 underline transition">
                  ← Back to Sensor Preview
                </button>
              </div>
            </div>

            {/* Parameters Form */}
            <div className="flex flex-col h-full">
              <div className="bg-slate-900 border-b-4 border-orange-300 shadow-[0_12px_20px_rgba(255,170,120,0.12)] flex-1" style={{ padding: "1.75rem", borderRadius: "18px" }}>
                <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "1.25rem" }}>Protocol Parameters</h2>

                {saveStatus && (
                  <div style={{ background: saveStatus.includes("Error") ? "rgba(244,63,94,0.1)" : "rgba(34,197,94,0.1)", border: `1px solid ${saveStatus.includes("Error") ? "rgba(244,63,94,0.3)" : "rgba(34,197,94,0.3)"}`, borderRadius: 10, padding: "0.75rem 1rem", marginBottom: "1.25rem", color: saveStatus.includes("Error") ? "#fb7185" : "#4ade80", fontSize: "0.85rem" }}>
                    {saveStatus}
                  </div>
                )}

                <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Target ROM Goal (°)</label>
                    <div style={{ display: "flex", gap: "0.5rem" }}>
                      <input type="number" className="input-field" style={{ flex: 1 }} value={targetRom} onChange={(e) => setTargetRom(parseFloat(e.target.value))} />
                      <button type="button" onClick={() => setTargetRom(parseFloat((romMax * 0.8).toFixed(1)))} disabled={romMax === -999}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors disabled:opacity-50"
                        style={{ padding: "0 1rem", borderRadius: "10px", fontSize: "0.85rem", fontWeight: 600, border: "1px solid rgba(255,255,255,0.1)", cursor: romMax === -999 ? "not-allowed" : "pointer" }}>
                        Auto 80%
                      </button>
                    </div>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Movement Speed Limit</label>
                    <select className="input-field" style={{ width: "100%" }} value={speed} onChange={(e) => setSpeed(e.target.value)}>
                      <option value="Slow">Slow (20°/s)</option>
                      <option value="Normal">Normal (40°/s)</option>
                      <option value="Fast">Fast (60°/s)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Weight Bearing Limit</label>
                    <select className="input-field" style={{ width: "100%" }} value={load} onChange={(e) => setLoad(e.target.value)}>
                      <option value="Low">Low Load (0.4)</option>
                      <option value="Medium">Medium Load (0.7)</option>
                      <option value="High">High Load (1.0)</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>Calculated Threshold Midpoint</label>
                    <input type="text" className="input-field" style={{ width: "100%", opacity: 0.6, cursor: "not-allowed" }} readOnly
                      value={romMax !== -999 && romMin !== 999 ? ((romMax + romMin) / 2).toFixed(1) + "°" : "--"} />
                  </div>
                  <button className="bg-orange-500 hover:bg-orange-600 text-white font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed" type="submit"
                    disabled={isSaving || romMax === -999}
                    style={{ marginTop: "0.75rem", width: "100%", padding: "0.75rem", borderRadius: "10px", border: "none", cursor: (isSaving || romMax === -999) ? "not-allowed" : "pointer" }}>
                    {isSaving ? "Saving..." : "Save Calibration"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </>
      )}

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes pulse {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
          70% { box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
        }
      `}} />
    </div>
  );
}
