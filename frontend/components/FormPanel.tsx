"use client";
import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface FieldConfig {
  name: string;
  label: string;
  type?: "text" | "number" | "select" | "email" | "password" | "multiselect";
  required?: boolean;
  options?: { value: string; label: string }[];
  min?: number;
  max?: number;
}

interface FormPanelProps {
  title: string;
  fields: FieldConfig[];
  values: Record<string, string | number | string[]>;
  onChange: (name: string, value: string | number | string[]) => void;
  onSubmit: () => void;
  loading?: boolean;
  submitLabel?: string;
  error?: string;
  success?: string;
  className?: string;
}

export default function FormPanel({ title, fields, values, onChange, onSubmit, loading, submitLabel = "Submit", error, success, className }: FormPanelProps) {
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  return (
    <div className={`bg-slate-900 border-b-4 border-orange-300 fade-in mx-auto ${className || ""}`} style={{ 
      padding: "1.75rem", 
      maxWidth: 560,
      borderRadius: "18px",
      boxShadow: "0 12px 20px rgba(255, 170, 120, 0.12), 0 8px 15px rgba(255, 170, 120, 0.08)"
    }}>
      <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "1.25rem" }}>
        {title}
      </h2>

      {error && (
        <div style={{ background: "rgba(244,63,94,0.1)", border: "1px solid rgba(244,63,94,0.3)", borderRadius: 10, padding: "0.75rem 1rem", marginBottom: "1rem", color: "#fb7185", fontSize: "0.85rem" }}>
          {error}
        </div>
      )}
      {success && (
        <div style={{ background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)", borderRadius: 10, padding: "0.75rem 1rem", marginBottom: "1rem", color: "#4ade80", fontSize: "0.85rem" }}>
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {fields.map((field) => (
          <div key={field.name}>
            <label style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "0.4rem" }}>
              {field.label}{field.required && <span style={{ color: "#f43f5e" }}> *</span>}
            </label>
            {field.type === "select" ? (
              <select
                className="input-field"
                value={String(values[field.name] ?? "")}
                onChange={(e) => onChange(field.name, e.target.value)}
                required={field.required}
              >
                <option value="">Select {field.label}</option>
                {field.options?.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            ) : field.type === "multiselect" ? (
              <div style={{ position: "relative" }}>
                <div 
                  className="input-field" 
                  style={{ 
                    display: "flex", 
                    justifyContent: "space-between", 
                    alignItems: "center", 
                    cursor: "pointer",
                    minHeight: "44px"
                  }}
                  onClick={(e) => {
                    const dropdown = e.currentTarget.nextElementSibling as HTMLElement;
                    dropdown.style.display = dropdown.style.display === "none" ? "block" : "none";
                  }}
                >
                  <span style={{ fontSize: "0.9rem", color: (values[field.name] as string[])?.length > 0 ? "var(--text-primary)" : "var(--text-muted)" }}>
                    {(values[field.name] as string[])?.length > 0 
                      ? `${(values[field.name] as string[]).length} exercises selected` 
                      : `Select ${field.label}`}
                  </span>
                  <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>▼</span>
                </div>
                <div 
                  style={{ 
                    display: "none",
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    right: 0,
                    zIndex: 100,
                    background: "#0f172a", // Match slate-900 
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "12px",
                    marginTop: "4px",
                    padding: "0.5rem",
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.5)",
                    maxHeight: "200px",
                    overflowY: "auto"
                  }}
                >
                  {field.options?.map((opt) => {
                    const currentValues = Array.isArray(values[field.name]) ? (values[field.name] as unknown as string[]) : [];
                    const isChecked = currentValues.includes(opt.value);
                    return (
                      <label 
                        key={opt.value} 
                        style={{ 
                          display: "flex", 
                          alignItems: "center", 
                          gap: "0.75rem", 
                          padding: "0.6rem 0.75rem", 
                          cursor: "pointer", 
                          borderRadius: "8px",
                          transition: "background 0.2s",
                          background: isChecked ? "rgba(249,115,22,0.1)" : "transparent"
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = isChecked ? "rgba(249,115,22,0.15)" : "rgba(255,255,255,0.05)"}
                        onMouseLeave={(e) => e.currentTarget.style.background = isChecked ? "rgba(249,115,22,0.1)" : "transparent"}
                      >
                        <input 
                          type="checkbox" 
                          checked={isChecked}
                          onChange={(e) => {
                            const newValues = e.target.checked 
                              ? [...currentValues, opt.value]
                              : currentValues.filter(v => v !== opt.value);
                            onChange(field.name, newValues);
                          }}
                          style={{ accentColor: "var(--accent-primary)", width: "16px", height: "16px" }}
                        />
                        <span style={{ fontSize: "0.85rem", color: isChecked ? "var(--text-primary)" : "var(--text-muted)" }}>
                          {opt.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div style={{ position: "relative" }}>
                <input
                  className="input-field"
                  type={field.type === "password" ? (showPassword ? "text" : "password") : (field.type || "text")}
                  value={(!Array.isArray(values[field.name]) ? String(values[field.name] ?? "") : "")}
                  onChange={(e) =>
                    onChange(field.name, field.type === "number" ? Number(e.target.value) : e.target.value)
                  }
                  required={field.required}
                  min={field.min}
                  max={field.max}
                  placeholder={field.label}
                  style={{ paddingRight: field.type === "password" ? "2.5rem" : "1rem" }}
                />
                {field.type === "password" && (
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: "absolute",
                      right: "0.75rem",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      color: "var(--text-muted)",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: "4px"
                    }}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                )}
              </div>
            )}
          </div>
        ))}

        <button 
          className="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold transition-all" 
          type="submit" 
          disabled={loading} 
          style={{ 
            marginTop: "0.5rem", 
            padding: "0.75rem", 
            borderRadius: "10px", 
            border: "none", 
            cursor: loading ? "not-allowed" : "pointer" 
          }}
        >
          {loading ? "Processing..." : submitLabel}
        </button>
      </form>
    </div>
  );
}
