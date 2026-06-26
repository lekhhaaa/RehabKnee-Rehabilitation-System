"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PhysioRoot() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/physio/dashboard");
  }, [router]);
  return null;
}
