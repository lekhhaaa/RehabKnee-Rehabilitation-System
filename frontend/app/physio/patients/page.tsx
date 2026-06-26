"use client";
import { useState, useEffect, useCallback } from "react";
import axios from "axios";

export default function PatientsPage() {
  const [username, setUsername] = useState("");
  const [patients, setPatients] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPatients = useCallback(async () => {
    const email = localStorage.getItem("email");
    if (!email) return;
    
    setLoading(true);
    try {
      // Use the email filter for the specific physio
      const res = await axios.get("http://127.0.0.1:8001/api/patients", {
        params: { email }
      });
      setPatients(res.data);
    } catch (error) {
      console.error("Failed to fetch patients:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setUsername(localStorage.getItem("username") || "Physiotherapist");
    fetchPatients();
  }, [fetchPatients]);

  const handleDeletePatient = async (id: string) => {
    if (!confirm("Delete this patient?")) return;
    try {
      await axios.delete(`http://127.0.0.1:8001/api/patients/${id}`);
      fetchPatients();
    } catch (error) { 
      console.error("Failed to delete patient:", error);
      alert("Failed to delete patient."); 
    }
  };

  return (
    <div className="fade-in" style={{ padding: "2rem" }}>
      <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "1.5rem" }}>
        Patients
      </h1>
      <div className="bg-slate-900 border-b-4 border-orange-300" style={{ 
        padding: "1.5rem",
        borderRadius: "18px",
        boxShadow: "0 12px 20px rgba(255, 170, 120, 0.12), 0 8px 15px rgba(255, 170, 120, 0.08)"
      }}>
        {loading ? (
          <div style={{ padding: "2rem 0" }}>
            {[...Array(4)].map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 44, marginBottom: 8, borderRadius: 8 }} />
            ))}
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr className="bg-slate-800 border-b-2 border-orange-500">
                  <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Name</th>
                  <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Email</th>
                  <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Age</th>
                  <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Gender</th>
                  <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Condition</th>
                  <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Assigned To</th>
                  <th className="text-white font-semibold uppercase tracking-wider text-sm py-3 px-6 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {patients.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-gray-100" style={{ textAlign: "center", padding: "2rem" }}>
                      No patients found.
                    </td>
                  </tr>
                ) : (
                  patients.map((patient, idx) => (
                    <tr key={String(patient.patient_id) || String(patient.id) || idx} className="text-gray-100">
                      <td>{String(patient.name)}</td>
                      <td>{String(patient.email || "N/A")}</td>
                      <td>{String(patient.age)}</td>
                      <td>{String(patient.gender)}</td>
                      <td>{String(patient.condition)}</td>
                      <td>{String(patient.assigned_physio)}</td>
                      <td style={{ display: "flex", gap: "0.5rem" }}>
                        <button 
                          className="bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded transition" 
                          style={{ padding: "0.3rem 0.75rem", fontSize: "0.78rem" }}
                          onClick={() => window.location.href = `/physio/calibrate/${String(patient.patient_id) || String(patient.id)}`}
                        >
                          Calibrate
                        </button>
                        <button 
                          className="bg-purple-600 hover:bg-purple-500 text-white font-semibold rounded transition" 
                          style={{ padding: "0.3rem 0.75rem", fontSize: "0.78rem" }}
                          onClick={() => window.location.href = `/physio/patient/${String(patient.patient_id) || String(patient.id)}/analytics`}
                        >
                          Analytics
                        </button>
                        <button 
                          className="btn-danger" 
                          style={{ padding: "0.3rem 0.75rem", fontSize: "0.78rem" }}
                          onClick={() => handleDeletePatient(String(patient.patient_id) || String(patient.id))}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
