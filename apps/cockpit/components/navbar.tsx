"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Layers,
  Sliders,
  Radio,
  BarChart3,
  Cpu,
  RefreshCw,
  CheckCircle2,
  BookOpen,
  Terminal,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";

export function Navbar() {
  const pathname = usePathname();
  const [daemonStatus, setDaemonStatus] = useState<
    "online" | "checking" | "offline"
  >("checking");
  const [isScanning, setIsScanning] = useState(false);
  const [scanMessage, setScanMessage] = useState<string | null>(null);

  useEffect(() => {
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  const checkHealth = async () => {
    try {
      await api.getHealth();
      setDaemonStatus("online");
    } catch {
      setDaemonStatus("offline");
    }
  };

  const handleTriggerScan = async () => {
    setIsScanning(true);
    setScanMessage("Running AST parse & telemetry ingestion...");
    try {
      const res = await api.triggerScan();
      setScanMessage(
        `Scan complete: ${res.summary.total_features_evaluated} features analyzed.`,
      );
      setTimeout(() => {
        setScanMessage(null);
        window.location.reload();
      }, 1800);
    } catch (e: any) {
      setScanMessage(`Scan failed: ${e.message}`);
      setTimeout(() => setScanMessage(null), 3000);
    } finally {
      setIsScanning(false);
    }
  };

  const navItems = [
    { label: "Overview", href: "/", icon: Activity },
    { label: "HITL Triage Matrix", href: "/matrix", icon: Layers },
    { label: "Telemetry & Logs", href: "/telemetry", icon: BarChart3 },
    { label: "MCP Hub", href: "/settings/mcp", icon: Radio },
    { label: "Policies & SLA", href: "/settings/policies", icon: Sliders },
    { label: "Docs & Help", href: "/help", icon: BookOpen },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-indigo-600 p-0.5 shadow-lg shadow-cyan-500/20 group-hover:shadow-cyan-500/40 transition-all">
              <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-zinc-950">
                <Zap className="h-5 w-5 text-cyan-400 fill-cyan-400/20" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-white font-mono">
                  DECAY<span className="text-cyan-400">ZERO</span>
                </span>
                <span className="rounded bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-mono text-cyan-400 border border-cyan-500/20">
                  DAEMON v1.0
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 hidden sm:block">
                Autonomous Portfolio Telemetry & AST Deprecation
              </p>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center space-x-1 pl-4 border-l border-zinc-800">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                    isActive
                      ? "bg-zinc-800/90 text-cyan-400 shadow-sm border border-zinc-700/60"
                      : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${isActive ? "text-cyan-400" : "text-zinc-400"}`}
                  />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          {/* Daemon Status Indicator */}
          <div className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/60 px-2.5 py-1 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                daemonStatus === "online"
                  ? "bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse"
                  : daemonStatus === "checking"
                    ? "bg-amber-400"
                    : "bg-rose-400"
              }`}
            />
            <span className="font-mono text-[11px] text-zinc-300 hidden sm:inline">
              {daemonStatus === "online"
                ? "Engine: 8088 Active"
                : daemonStatus === "checking"
                  ? "Connecting..."
                  : "Engine Offline"}
            </span>
          </div>

          {/* Trigger Scan Button */}
          <button
            onClick={handleTriggerScan}
            disabled={isScanning}
            className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
              isScanning
                ? "bg-zinc-800 text-zinc-400 cursor-not-allowed"
                : "bg-gradient-to-r from-cyan-600 to-indigo-600 text-white hover:from-cyan-500 hover:to-indigo-500 shadow-md shadow-cyan-500/20 active:scale-95"
            }`}
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isScanning ? "animate-spin text-cyan-400" : ""}`}
            />
            <span>{isScanning ? "Scanning..." : "Trigger Scan"}</span>
          </button>
        </div>
      </div>

      {/* Global Notification Banner */}
      {scanMessage && (
        <div className="w-full bg-cyan-950/80 border-t border-cyan-800/60 px-4 py-1.5 text-center text-xs text-cyan-200 font-mono transition-all animate-fadeIn">
          ⚡ {scanMessage}
        </div>
      )}
    </header>
  );
}
