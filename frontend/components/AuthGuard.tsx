"use client";
import React, { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";

interface AuthGuardProps {
  children: React.ReactNode;
  allowedRole?: "Patient" | "Physiotherapist" | "physio" | "patient";
}



export default function AuthGuard({ children, allowedRole }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const userRole = localStorage.getItem("userRole");

    if (!token) {
      router.push("/login");
      return;
    }

    if (allowedRole) {
      const normAllowed = allowedRole.toLowerCase();
      const needsPhysio = normAllowed === "physiotherapist" || normAllowed === "physio";
      const needsPatient = normAllowed === "patient";

      if (needsPhysio && userRole !== "physio") {
        router.push("/login");
        return;
      }
      if (needsPatient && userRole !== "patient") {
        router.push("/login");
        return;
      }
    }

    setAuthorized(true);
  }, [router, pathname, allowedRole]);

  if (!authorized) {
    return (
      <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-primary)" }}>
        <div className="loader">Loading...</div>
      </div>
    );
  }

  return <>{children}</>;
}
