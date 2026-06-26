"use client";
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import AuthGuard from "@/components/AuthGuard";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";

const SIDEBAR_ITEMS = [
  { key: "dashboard", label: "Dashboard", href: "/physio/dashboard" },
  { key: "patients", label: "Patients", href: "/physio/patients" },
  { key: "create-patient", label: "Create Patient", href: "/physio/create-patient" },
  { key: "assign-exercises", label: "Assign Exercises", href: "/physio/assign-exercises" },
  { key: "progress", label: "Progress Monitoring", href: "/physio/progress" },
];

export default function PhysioLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [username, setUsername] = useState("");

  useEffect(() => {
    setUsername(localStorage.getItem("username") || "Physiotherapist");
  }, []);

  const activeKey = SIDEBAR_ITEMS.find(item => pathname.startsWith(item.href))?.key || "dashboard";

  return (
    <AuthGuard allowedRole="Physiotherapist">
      <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
        <div className="border-b border-slate-800 bg-gradient-to-r from-slate-900 to-slate-800">
          <Navbar 
            role="physio" 
            name={username} 
            onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} 
          />
        </div>
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
          <Sidebar 
            items={SIDEBAR_ITEMS.map(i => ({ ...i, icon: "" }))} 
            active={activeKey} 
            title="Physio Portal" 
            isCollapsed={!isSidebarOpen}
          />
          <main style={{ flex: 1, overflowY: "auto", background: "var(--bg-primary)" }}>
            {children}
          </main>
        </div>
      </div>
    </AuthGuard>
  );
}
