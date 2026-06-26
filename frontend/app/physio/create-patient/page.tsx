"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import FormPanel from "@/components/FormPanel";

const GENDER_OPTIONS = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "Other", label: "Other" },
];
const CONDITION_OPTIONS = [
  { value: "OA", label: "OA" },
  { value: "TKR", label: "TKR" },
  { value: "ACL/PCL", label: "ACL/PCL" },
  { value: "TRAUMA RECOVERY", label: "TRAUMA RECOVERY" },
  { value: "RA", label: "RA" },
];

export default function CreatePatientPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");

  const [form, setForm] = useState<Record<string, string | number>>({
    name: "", age: "", gender: "Male", condition: "OA",
    assigned_physio: "",
    email: "", password: "",
  });
  const [patientLoading, setPatientLoading] = useState(false);
  const [patientError, setPatientError] = useState("");
  const [patientSuccess, setPatientSuccess] = useState("");
  const [createdCredentials, setCreatedCredentials] = useState<{ email: string; password: string } | null>(null);

  useEffect(() => {
    setUsername(localStorage.getItem("username") || "Physiotherapist");
    setForm((f) => ({ 
      ...f, 
      assigned_physio: localStorage.getItem("username") || "",
      assigned_physio_email: localStorage.getItem("email") || ""
    }));
  }, []);

  const handleCreatePatient = async () => {
    setPatientLoading(true);
    setPatientError("");
    setPatientSuccess("");
    setCreatedCredentials(null);

    const emailVal = String(form.email).trim();
    const passwordVal = String(form.password);
    const physioEmailVal = String(form.assigned_physio_email).trim();

    // Basic client-side validation
    if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setPatientError("Please enter a valid email address.");
      setPatientLoading(false);
      return;
    }
    if (!passwordVal || passwordVal.length < 6) {
      setPatientError("Password must be at least 6 characters.");
      setPatientLoading(false);
      return;
    }

    try {
      await axios.post("http://127.0.0.1:8001/api/patients/create-with-account", {
        name: form.name,
        age: parseInt(String(form.age)),
        gender: form.gender,
        condition: form.condition,
        assigned_physio: form.assigned_physio,
        assigned_physio_email: physioEmailVal,
        email: emailVal,
        password: passwordVal,
      });

      setPatientSuccess("Patient created successfully");
      setCreatedCredentials({ email: emailVal, password: passwordVal });

      // Reset form fields (keep assigned_physio)
      setForm((f) => ({
        ...f,
        name: "", age: "", gender: "Male", condition: "OA",
        email: "", password: "",
      }));
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response) {
        setPatientError(err.response.data?.detail || "Failed to create patient.");
      } else {
        setPatientError("Failed to create patient.");
      }
    } finally {
      setPatientLoading(false);
    }
  };

  return (
    <div className="flex flex-col justify-center items-center" style={{ minHeight: "calc(100vh - 100px)", padding: "2rem" }}>
      <div className="fade-in" style={{ width: "100%", maxWidth: 560 }}>
        <h1 className="text-center" style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "1.5rem" }}>
          Create Patient
        </h1>

        <FormPanel
          title="New Patient Record + Login Account"
          fields={[
            { name: "name", label: "Full Name", required: true },
            { name: "age", label: "Age", type: "number", required: true, min: 1, max: 120 },
            { name: "gender", label: "Gender", type: "select", required: true, options: GENDER_OPTIONS },
            { name: "condition", label: "Condition", type: "select", required: true, options: CONDITION_OPTIONS },
            { name: "assigned_physio", label: "Assigned Physiotherapist Name", required: true },
            { name: "assigned_physio_email", label: "Assigned Physiotherapist Email", type: "email", required: true },
            { name: "email", label: "Patient Login Email", type: "email", required: true },
            { name: "password", label: "Patient Login Password", type: "password", required: true },
          ]}
          values={form}
          onChange={(k, v) => setForm((f) => ({ ...f, [k]: v }))}
          onSubmit={handleCreatePatient}
          loading={patientLoading}
          submitLabel="Create Patient + Account"
          error={patientError}
          success={patientSuccess}
        />

        <p className="text-center text-sm font-medium mt-6" style={{ color: "var(--text-muted)" }}>
           ℹ️ ROM and movement parameters will be set during calibration
        </p>

        {/* Credentials card shown after successful creation */}
        {createdCredentials && (
          <div
            className="fade-in"
            style={{
              marginTop: "1.5rem",
              background: "rgba(34,197,94,0.06)",
              border: "1px solid rgba(34,197,94,0.3)",
              borderRadius: "14px",
              padding: "1.25rem 1.5rem",
            }}
          >
            <p style={{ fontWeight: 700, color: "#4ade80", marginBottom: "0.75rem", fontSize: "0.9rem" }}>
              ✅ Patient credentials to share:
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", minWidth: 70 }}>Email:</span>
                <code style={{ background: "rgba(255,255,255,0.06)", borderRadius: 6, padding: "0.2rem 0.6rem", color: "var(--text-primary)", fontSize: "0.85rem" }}>
                  {createdCredentials.email}
                </code>
              </div>
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", minWidth: 70 }}>Password:</span>
                <code style={{ background: "rgba(255,255,255,0.06)", borderRadius: 6, padding: "0.2rem 0.6rem", color: "var(--text-primary)", fontSize: "0.85rem" }}>
                  {createdCredentials.password}
                </code>
              </div>
            </div>
            <button
              onClick={() => router.push("/physio/patients")}
              className="bg-orange-500 hover:bg-orange-600 text-white font-semibold transition-all"
              style={{ marginTop: "1rem", width: "100%", padding: "0.65rem", borderRadius: 10, border: "none", cursor: "pointer" }}
            >
              View All Patients →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
