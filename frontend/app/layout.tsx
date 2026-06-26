import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SmartKnee – Knee Rehabilitation Platform",
  description: "AI-assisted knee rehabilitation system for patients and physiotherapists.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
