"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import FormPanel from "@/components/FormPanel";

const SCHEDULE_OPTIONS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
];

const INTENSITY_OPTIONS = [
  { value: "Low", label: "Low (60% of Max ROM)" },
  { value: "Medium", label: "Medium (75% of Max ROM)" },
  { value: "High", label: "High (90% of Max ROM)" },
];

// Exercises will be loaded from the backend library
interface ExerciseLibraryItem {
  exercise_name: string;
  target_muscle: string;
  condition: string;
  difficulty: string;
  description: string;
  recommended_reps: number;
  recommended_sets: number;
}

export default function AssignExercisesPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [patients, setPatients] = useState<Record<string, unknown>[]>([]);
  const [exerciseLibrary, setExerciseLibrary] = useState<any[]>([]);
  
  const [exerciseForm, setExerciseForm] = useState<Record<string, any>>({
    patient_id: "", exercise_name: [], target_intensity: "Medium",
    reps: 10, sets: 3, hold_seconds: 5, rest_seconds: 10, schedule: "daily"
  });
  
  const [exerciseLoading, setExerciseLoading] = useState(false);
  const [exerciseError, setExerciseError] = useState("");
  const [exerciseSuccess, setExerciseSuccess] = useState("");

  const fetchLibrary = useCallback(async () => {
    try {
      const res = await axios.get("http://127.0.0.1:8001/api/exercises/library");
      const validData = (res.data || []).filter((e: any) => e.exercise_name && e.exercise_name !== "string");
      setExerciseLibrary(validData);
      // No longer auto-selecting the first one since it's an array now
    } catch (err) {
      console.error("Failed to fetch exercise library:", err);
    }
  }, []);

  const fetchPatients = useCallback(async () => {
    const email = localStorage.getItem("email");
    if (!email) return;

    try {
      const res = await axios.get("http://127.0.0.1:8001/api/patients", {
        params: { email }
      });
      setPatients(res.data);
      if (res.data && res.data.length > 0) {
        setExerciseForm(f => ({ ...f, patient_id: String(res.data[0].patient_id || res.data[0].id) }));
      }
    } catch { 
      setPatients([]); 
    }
  }, []);

  useEffect(() => {
    setUsername(localStorage.getItem("username") || "Physiotherapist");
    fetchPatients();
    fetchLibrary();
  }, [fetchPatients, fetchLibrary]);

  const handleAssignExercise = async () => {
    const selectedExercises = exerciseForm.exercise_name as string[];
    if (!selectedExercises || selectedExercises.length === 0) {
      setExerciseError("Please select at least one exercise.");
      return;
    }

    setExerciseLoading(true); 
    setExerciseError(""); 
    setExerciseSuccess("");
    
    try {
      // Seqential assignments for reliability
      for (const exName of selectedExercises) {
        await axios.post("http://127.0.0.1:8001/api/exercises/assign", {
          patient_id: exerciseForm.patient_id,
          exercise_name: exName,
          target_intensity: String(exerciseForm.target_intensity),
          reps: parseInt(String(exerciseForm.reps)),
          sets: parseInt(String(exerciseForm.sets)),
          hold_seconds: parseInt(String(exerciseForm.hold_seconds)),
          rest_seconds: parseInt(String(exerciseForm.rest_seconds)),
          schedule: exerciseForm.schedule,
        });
      }
      
      setExerciseSuccess(`${selectedExercises.length} exercise(s) assigned successfully`);
      setTimeout(() => {
        router.push("/physio/dashboard");
      }, 1500);
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response) {
        setExerciseError(err.response.data?.detail || "Failed to assign exercises.");
      } else {
        setExerciseError("Failed to assign exercises.");
      }
    } finally { 
      setExerciseLoading(false); 
    }
  };

  const patientOptions = patients.map((p) => ({
    value: String(p.patient_id || p.id),
    label: `${p.name} (${String(p.patient_id || p.id).substring(0, 6)}...)`,
  }));

  const exerciseOptions = exerciseLibrary.map((e) => ({
    value: e.exercise_name,
    label: e.exercise_name,
  }));

  const onFormChange = (k: string, v: any) => {
    setExerciseForm((f) => ({ ...f, [k]: v }));
  };

  return (
    <div className="flex flex-col justify-center items-center" style={{ minHeight: "calc(100vh - 100px)", padding: "2rem" }}>
      <div className="fade-in" style={{ width: "100%", maxWidth: 560 }}>
        <h1 className="text-center" style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "1.5rem" }}>
          Assign Exercises
        </h1>
        <FormPanel
          title="Exercise Assignment"
          fields={[
            { name: "patient_id", label: "Patient", type: "select", required: true, options: patientOptions },
            { name: "exercise_name", label: "Select Exercises", type: "multiselect", required: true, options: exerciseOptions },
            { name: "target_intensity", label: "Target Intensity (% of Calibrated ROM)", type: "select", required: true, options: INTENSITY_OPTIONS },
            { name: "reps", label: "Reps per Set", type: "number", required: true, min: 1 },
            { name: "sets", label: "Total Sets", type: "number", required: true, min: 1 },
            { name: "hold_seconds", label: "Hold Duration (sec)", type: "number", required: true },
            { name: "rest_seconds", label: "Rest Duration (sec)", type: "number", required: true },
            { name: "schedule", label: "Schedule", type: "select", required: true, options: SCHEDULE_OPTIONS },
          ]}
          values={exerciseForm}
          onChange={onFormChange}
          onSubmit={handleAssignExercise}
          loading={exerciseLoading}
          submitLabel="Assign Selected Exercises"
          error={exerciseError}
          success={exerciseSuccess}
        />
      </div>
    </div>
  );
}
