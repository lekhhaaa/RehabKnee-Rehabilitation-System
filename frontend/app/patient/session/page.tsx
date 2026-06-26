"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

const SIDEBAR_ITEMS = [
  { key: "dashboard", label: "My Exercises", icon: "💪", href: "/patient/dashboard" },
  { key: "session-history", label: "Session History", icon: "📂", href: "/patient/session-history" },
  { key: "progress", label: "My Progress", icon: "📈", href: "/patient/progress" },
];

export default function ExerciseSessionPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [patientId, setPatientId] = useState("");

  const [isActive, setIsActive] = useState(false);
  const [sessionTime, setSessionTime] = useState(0);
  const [kneeAngle, setKneeAngle] = useState(0);
  const [repsCompleted, setRepsCompleted] = useState(0);
  const [feedback, setFeedback] = useState("Ready to start");
  
  const [sensorData, setSensorData] = useState({
    knee_angle: 0,
    fsr: 0,
    emg: 0
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef("");
  
  // Realtime Channel Ref
  const channelRef = useRef<any>(null);

  // Dynamic Session Details
  const [exerciseName, setExerciseName] = useState("Loading...");
  const [targetRom, setTargetRom] = useState("0–0°");
  const [repsTarget, setRepsTarget] = useState(0);

  const [targetRomMax, setTargetRomMax] = useState(120);
  const [backendFeedbackData, setBackendFeedbackData] = useState<any>(null);

  const [cvAngle, setCvAngle] = useState<number | null>(null);
  const [isSideProfileVisible, setIsSideProfileVisible] = useState(false);

  const [sessionMetrics, setSessionMetrics] = useState<any>(null);
  const [overlayFeedback, setOverlayFeedback] = useState<{text: string, color: string}>({text: "", color: ""});

  // 1. BIOMECHANICS PROCESSING (AI Insights)
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isActive && patientId) {
      interval = setInterval(async () => {
        try {
          const res = await axios.post("http://127.0.0.1:8001/api/biomechanics/process-session", {
            patient_id: patientId,
            limit: 150
          });
          setSessionMetrics(res.data);
          if (res.data.feedback_data) {
             setBackendFeedbackData(res.data.feedback_data);
          }
        } catch (err) {}
      }, 400);
    }
    return () => { if (interval) clearInterval(interval); };
  }, [isActive, patientId]);

  // 2. HARDWARE LISTENER (ESP32 via Supabase Realtime)
  useEffect(() => {
    if (!isActive || !patientId) return;

    console.log("Hardware Sync: Listening for ESP32 telemetry...");
    const sensorChannel = supabase
      .channel(`telemetry-${patientId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'sensor_telemetry',
          filter: `patient_id=eq.${patientId}`
        },
        (payload) => {
          const data = payload.new;
          // THE CORE DATA LINK
          setKneeAngle(data.knee_angle);
          setSensorData(prev => ({
            ...prev,
            knee_angle: data.knee_angle,
            fsr: (data.force_medial || 0) + (data.force_lateral || 0),
          }));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(sensorChannel);
    };
  }, [isActive, patientId]);

  // 3. AI FEEDBACK EVALUATOR
  useEffect(() => {
    if (!isActive) return;

    let fbText = "GOOD";
    let fbColor = "rgba(34, 197, 94, 0.85)"; // Green

    const thresholdRom = targetRomMax * 0.8;

    if (backendFeedbackData) {
      const { velocity, safe_velocity, load_diff, load_threshold } = backendFeedbackData;
      if (velocity > safe_velocity) {
          fbText = "TOO FAST";
          fbColor = "rgba(239, 68, 68, 0.85)";
      } else if (load_diff > load_threshold) {
          fbText = "UNEVEN LOAD";
          fbColor = "rgba(239, 68, 68, 0.85)";
      } else if (kneeAngle < thresholdRom) {
          fbText = "BEND MORE";
          fbColor = "rgba(234, 179, 8, 0.85)";
      } else if (kneeAngle > targetRomMax) {
          fbText = "TOO MUCH";
          fbColor = "rgba(239, 68, 68, 0.85)";
      }
    } else {
      if (kneeAngle < thresholdRom) {
          fbText = "BEND MORE";
          fbColor = "rgba(234, 179, 8, 0.85)";
      } else if (kneeAngle > targetRomMax) {
          fbText = "TOO MUCH";
          fbColor = "rgba(239, 68, 68, 0.85)";
      }
    }

    setOverlayFeedback({ text: fbText, color: fbColor });
  }, [kneeAngle, backendFeedbackData, isActive, targetRomMax]);

  const [isInitializing, setIsInitializing] = useState(true);

  // 4. METADATA FETCH
  useEffect(() => {
    const u = localStorage.getItem("username") || "Patient";
    const sid = localStorage.getItem("current_session_id") || "";
    const email = localStorage.getItem("email") || "";
    
    setUsername(u);
    setSessionId(sid);
    setIsInitializing(true);

    if (email) {
      supabase.from("patients").select("patient_id").eq("email", email).single()
        .then(res => {
          if (res.data) {
            const freshPid = res.data.patient_id;
            setPatientId(freshPid);
            localStorage.setItem("patientId", freshPid);
            setIsInitializing(false);

            if (sid) {
              axios.get(`http://127.0.0.1:8001/api/exercises/session/${sid}`)
                .then(sres => {
                  setExerciseName(sres.data.exercise_name);
                  setTargetRom(`${sres.data.rom_min}–${sres.data.rom_max}°`);
                  setTargetRomMax(sres.data.rom_max || 120);
                  setRepsTarget(sres.data.target_reps);
                })
                .catch(err => console.error("Session Details Fail:", err));
            }
          } else {
            setIsInitializing(false);
          }
        });
    } else {
      setIsInitializing(false);
    }
  }, []);

  // 5. SESSION TIMER
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;
    if (isActive) {
      interval = setInterval(() => {
        setSessionTime((prev) => prev + 1);
      }, 1000);
    } else if (!isActive && sessionTime !== 0) {
      if (interval) clearInterval(interval);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, sessionTime]);

  // 6. BROADCAST TO PHYSIO MONITOR
  useEffect(() => {
    if (!patientId) return;
    channelRef.current = supabase.channel(`live-session-${patientId}`);
    channelRef.current.subscribe();
    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [patientId]);

  useEffect(() => {
    if (!patientId || !channelRef.current || !isActive) return;
    channelRef.current.send({
      type: 'broadcast',
      event: 'sensor-data',
      payload: {
        knee_angle: kneeAngle,
        reps: repsCompleted,
        exercise: exerciseName,
        status: isActive ? "active" : "inactive",
        force_medial: sensorData.fsr / 2, // Approximation for live visual
        force_lateral: sensorData.fsr / 2,
        symmetry: sessionMetrics ? sessionMetrics.symmetry : 0.5,
        timestamp: Date.now()
      }
    }).catch((err: any) => console.warn("Supabase Broadcast error:", err));
  }, [kneeAngle, repsCompleted, exerciseName, isActive, patientId]);

  // 7. MEDIAPIPE OVERLAY (Visual only, hardware takes priority for numbers)
  useEffect(() => {
    if (!isActive || !videoRef.current || !canvasRef.current) return;

    let camera: any = null;
    let pose: any = null;
    let isUnmounted = false;

    const initMediaPipe = async () => {
      try {
        const { Pose, POSE_CONNECTIONS } = await import("@mediapipe/pose");
        const { Camera } = await import("@mediapipe/camera_utils");
        const { drawConnectors, drawLandmarks } = await import("@mediapipe/drawing_utils");

        if (isUnmounted) return;

        pose = new Pose({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`
        });

        pose.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5
        });

        pose.onResults((results: any) => {
          if (isUnmounted || !videoRef.current || !canvasRef.current || !pose) return;
          const canvas = canvasRef.current;
          const ctx = canvas.getContext("2d");
          if (!ctx) return;

          canvas.width = videoRef.current.videoWidth || 640;
          canvas.height = videoRef.current.videoHeight || 480;
          ctx.save();
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          if (results.image) ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
          if (results.poseLandmarks) {
            drawConnectors(ctx, results.poseLandmarks, POSE_CONNECTIONS, { color: "#00FF00", lineWidth: 4 });
            drawLandmarks(ctx, results.poseLandmarks, { color: "#FF0000", lineWidth: 2 });
            
            // DYNAMIC SIDE SELECTION: Check both left and right sides
            const leftSide = { 
              h: results.poseLandmarks[23], 
              k: results.poseLandmarks[25], 
              a: results.poseLandmarks[27],
              vis: ((results.poseLandmarks[23]?.visibility || 0) + (results.poseLandmarks[25]?.visibility || 0) + (results.poseLandmarks[27]?.visibility || 0)) / 3
            };
            const rightSide = { 
              h: results.poseLandmarks[24], 
              k: results.poseLandmarks[26], 
              a: results.poseLandmarks[28],
              vis: ((results.poseLandmarks[24]?.visibility || 0) + (results.poseLandmarks[26]?.visibility || 0) + (results.poseLandmarks[28]?.visibility || 0)) / 3
            };

            // Pick the side with better visibility
            const bestSide = leftSide.vis > rightSide.vis ? leftSide : rightSide;

            if (bestSide.h && bestSide.k && bestSide.a && bestSide.vis > 0.5) {
              const calculateAngle = (a: any, b: any, c: any) => {
                const ab = Math.atan2(a.y - b.y, a.x - b.x);
                const cb = Math.atan2(c.y - b.y, c.x - b.x);
                let angle = Math.abs(ab - cb) * (180 / Math.PI);
                if (angle > 180) angle = 360 - angle;
                return angle;
              };
              
              const angle = Math.floor(calculateAngle(bestSide.h, bestSide.k, bestSide.a));
              setCvAngle(angle);
              setIsSideProfileVisible(true);
              
              // REP LOGIC: PURELY CAMERA DRIVEN
              // Relaxed thresholds for better responsiveness
              const thresholdRom = 110; 
              if (angle < thresholdRom) { 
                if (stageRef.current !== "bending") {
                  console.log("Rep State: BENDING triggered at", angle);
                  stageRef.current = "bending";
                }
              } else if (angle > 150) { 
                if (stageRef.current === "bending") {
                  console.log("Rep State: STRAIGHT (Rep Counted) at", angle);
                  setRepsCompleted((prev) => prev + 1);
                  stageRef.current = "straight";
                }
              }
            } else {
              setIsSideProfileVisible(false);
              setCvAngle(null);
            }
          }
          ctx.restore();
        });

        if (!videoRef.current) return;
        camera = new Camera(videoRef.current, {
          onFrame: async () => {
            if (isUnmounted || !pose) return;
            try {
              if (videoRef.current) {
                await pose.send({ image: videoRef.current });
              }
            } catch (e) {
              // Frame dropped safely
            }
          },
          width: 640, height: 480
        });
        
        if (!isUnmounted) {
           await camera.start();
        }
      } catch (err) {
        console.error("MediaPipe Init Fail:", err);
      }
    };

    initMediaPipe();
    return () => {
      isUnmounted = true;
      if (camera) {
        try { camera.stop(); } catch(e) {}
        camera = null;
      }
      if (pose) {
        try { pose.close(); } catch(e) {}
        pose = null;
      }
    };
  }, [isActive]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, "0");
    const s = (seconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleStartExercise = async () => {
    setIsActive(true);
    // Tell the ESP32 that this patient is now using the hardware
    if (patientId) {
      await supabase.from("active_hardware").upsert(
        { device_id: "esp32_brace_1", patient_id: patientId },
        { onConflict: "device_id" }
      );
    }
  };

  const handleEndSession = async () => {
    setIsActive(false);
    try {
      if (sessionId) {
        await axios.post(`http://127.0.0.1:8001/api/exercises/session/${sessionId}/update`, {
          reps_completed: repsCompleted,
          current_angle: kneeAngle
        });
        await axios.post(`http://127.0.0.1:8001/api/exercises/session/${sessionId}/complete`);
      }
      if (channelRef.current) {
        channelRef.current.send({
          type: 'broadcast',
          event: 'sensor-data',
          payload: { status: "inactive" }
        });
      }
      alert("Session completed successfully!");
      localStorage.removeItem("current_session_id");
      router.push("/patient/session-history");
    } catch (err: any) {
      console.error("Failed to end session:", err);
      const msg = err.response?.data?.detail || err.message || "Unknown error";
      alert(`Failed to complete session: ${typeof msg === 'object' ? JSON.stringify(msg) : msg}`);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100vh", background: "#000" }}>
      <Navbar role="patient" name={username} />
      <div style={{ display: "flex", flex: 1, overflow: "hidden", position: "relative" }}>
        <Sidebar items={SIDEBAR_ITEMS} active="dashboard" title="Patient Portal" />
        
        <main style={{ flex: 1, position: "relative", background: "#000", display: "flex", justifyContent: "center", alignItems: "center", overflow: "hidden" }}>
          <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", justifyContent: "center", alignItems: "center" }}>
            <div style={{ position: "relative", width: "100%", height: "100%", maxWidth: "100vw", maxHeight: "100vh", overflow: "hidden" }}>
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)", display: isActive ? "block" : "none" }} 
              />
              <canvas 
                ref={canvasRef}
                style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)", display: isActive ? "block" : "none" }}
              />

              {!isActive && (
                <div style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", background: "rgba(0,0,0,0.85)", zIndex: 100 }}>
                  <div className="bg-slate-900 border-b-4 border-orange-300" style={{ padding: "3rem", borderRadius: "24px", maxWidth: "500px", width: "90%", boxShadow: "0 12px 20px rgba(255,170,120,0.12)" }}>
                    <h1 style={{ fontSize: "2.25rem", fontWeight: 800, color: "#fff", marginBottom: "0.5rem" }}>{exerciseName}</h1>
                    <div className="flex items-center gap-2 mb-4" style={{ color: "var(--accent-orange)", fontSize: "0.9rem", fontWeight: 600 }}>
                      <span style={{ fontSize: "1.2rem" }}>ℹ</span>
                      <span>Clinical Recommendation: Stand sideways to the camera.</span>
                    </div>
                    <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "1.1rem", marginBottom: "2.5rem" }}>
                      {isInitializing ? "Verifying hardware link..." : "Turn to your side and align your Hip, Knee, and Ankle."}
                    </p>
                    <button 
                      onClick={handleStartExercise} 
                      disabled={isInitializing}
                      style={{ padding: "1.25rem 3rem", fontSize: "1rem", borderRadius: "100px", border: "none", cursor: isInitializing ? "not-allowed" : "pointer", background: isInitializing ? "#334155" : "var(--accent-orange)", color: "#fff", fontWeight: "bold", width: "100%" }}
                    >
                      {isInitializing ? "Initializing..." : "▶ START EXERCISE"}
                    </button>
                  </div>
                </div>
              )}

              {isActive && (
                <>
                  <div style={{ position: "absolute", top: "1.5rem", left: "1.5rem", right: "1.5rem", display: "flex", justifyContent: "space-between", zIndex: 10 }}>
                    <div style={{ display: "flex", gap: "0.75rem" }}>
                      <div className="glass-metric" style={{ background: "rgba(15, 23, 42, 0.85)", padding: "0.75rem 1rem", borderRadius: "12px", borderBottom: "3px solid var(--accent-orange)" }}>
                        <span style={{ display: "block", fontSize: "0.6rem", color: "rgba(255,255,255,0.7)", fontWeight: 700 }}>Angle</span>
                        <span style={{ color: "#fff", fontSize: "1.5rem", fontWeight: 800 }}>{kneeAngle.toFixed(1)}°</span>
                      </div>
                      <div className="glass-metric" style={{ background: "rgba(15, 23, 42, 0.85)", padding: "0.75rem 1rem", borderRadius: "12px", borderBottom: "3px solid var(--accent-orange)" }}>
                        <span style={{ display: "block", fontSize: "0.6rem", color: "rgba(255,255,255,0.7)", fontWeight: 700 }}>Reps (AI Counted)</span>
                        <span style={{ color: "#fff", fontSize: "1.5rem", fontWeight: 800 }}>
                          {repsCompleted} <span style={{fontSize: "0.80rem", opacity: 0.5}}>/ {repsTarget}</span>
                        </span>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "0.75rem" }}>
                       <div className="glass-metric" style={{ background: "rgba(15, 23, 42, 0.85)", padding: "0.75rem 1rem", borderRadius: "12px", minWidth: "120px" }}>
                         <span style={{color:"rgba(255,255,255,0.5)", fontSize: "0.6rem"}}>SYMMETRY</span>
                         <div style={{fontSize: "1rem", fontWeight: 800, color: "#fff"}}>
                           {sessionMetrics ? (sessionMetrics.symmetry * 100).toFixed(0) + "%" : "--"}
                         </div>
                       </div>
                       <button onClick={handleEndSession} style={{ padding: "0.5rem 1.5rem", borderRadius: "8px", background: "#ef4444", color: "#fff", fontWeight: "bold", border: "none", cursor: "pointer" }}>End Session</button>
                    </div>
                  </div>

                  {overlayFeedback.text && (
                    <div style={{ position: "absolute", bottom: "30px", right: "30px", background: overlayFeedback.color, padding: "1rem 2rem", borderRadius: "12px", color: "#fff", fontWeight: 800, fontSize: "1.2rem", boxShadow: "0 8px 32px rgba(0,0,0,0.3)" }}>
                      {overlayFeedback.text}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
