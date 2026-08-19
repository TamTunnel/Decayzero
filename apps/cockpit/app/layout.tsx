import type { Metadata } from "next";
import "./globals.css";
import { Navbar } from "@/components/navbar";

export const metadata: Metadata = {
  title: "DecayZero | Autonomous Software Portfolio Telemetry & Deprecation",
  description:
    "Autonomous AI-driven software portfolio management, telemetry assessment, and automated deprecation engine with HITL triage matrix.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased selection:bg-cyan-500/30 selection:text-cyan-200">
        <div className="relative min-h-screen bg-grid-pattern">
          {/* Subtle Cyber Gradient Blobs */}
          <div className="pointer-events-none fixed left-1/4 top-0 -z-10 h-96 w-96 rounded-full bg-cyan-500/10 blur-[120px]" />
          <div className="pointer-events-none fixed right-1/4 top-1/3 -z-10 h-96 w-96 rounded-full bg-indigo-500/10 blur-[140px]" />
          <div className="pointer-events-none fixed bottom-10 left-1/3 -z-10 h-96 w-96 rounded-full bg-rose-500/5 blur-[160px]" />

          <Navbar />
          <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
