"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Activity,
  Layers,
  Sparkles,
  AlertTriangle,
  Trash2,
  ShieldCheck,
  ArrowRight,
  TrendingDown,
  DollarSign,
  Cpu,
  RefreshCw,
  Clock,
  Terminal,
  Zap,
  CheckCircle2,
} from "lucide-react";
import { FeatureRecord, AuditLogEntry, api } from "@/lib/api";
import { QuadrantBadge, StatusBadge } from "@/components/quadrant-badge";

export default function DashboardPage() {
  const [features, setFeatures] = useState<FeatureRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [featList, logs] = await Promise.all([
        api.getFeatures(),
        api.getAuditLogs(),
      ]);
      setFeatures(featList);
      setAuditLogs(logs);
    } catch (e) {
      console.error("Failed to load dashboard data:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleScan = async () => {
    setIsScanning(true);
    try {
      await api.triggerScan();
      await loadData();
    } catch (e) {
      console.error(e);
    } finally {
      setIsScanning(false);
    }
  };

  const coreFeatures = features.filter((f) => f.category === "Core");
  const ignoranceFeatures = features.filter((f) => f.category === "Ignorance");
  const bloatFeatures = features.filter((f) => f.category === "Bloat");
  const whitelistedFeatures = features.filter(
    (f) => f.category === "Whitelisted",
  );

  const totalInvocations = features.reduce(
    (acc, f) => acc + f.invocations_last_60d,
    0,
  );
  const totalWorkarounds = features.reduce(
    (acc, f) => acc + f.manual_workarounds_detected,
    0,
  );
  const avgNetUtility = features.length
    ? (
        features.reduce((acc, f) => acc + f.net_utility_score, 0) /
        features.length
      ).toFixed(2)
    : "0.00";

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-zinc-800 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 p-8 shadow-2xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-cyan-500/10 border border-cyan-500/30 px-3 py-1 text-xs text-cyan-400 font-mono mb-3">
              <Zap className="w-3.5 h-3.5" />
              Autonomous Portfolio Telemetry & Deprecation System
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Decay<span className="text-cyan-400">Zero</span> Governance
              Cockpit
            </h1>
            <p className="mt-2 text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Continuously evaluating enterprise endpoints to differentiate{" "}
              <strong className="text-amber-300">
                Discovery Friction (Ignorance)
              </strong>{" "}
              from{" "}
              <strong className="text-rose-300">
                Zero-Substance Utility (Bloat)
              </strong>
              . Auto-surfacing enablement nudges for friction and opening
              deterministic, test-verified PRs for bloat.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              onClick={handleScan}
              disabled={isScanning}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-5 py-3 text-xs font-bold text-white shadow-lg shadow-cyan-600/20 hover:from-cyan-500 hover:to-indigo-500 transition cursor-pointer active:scale-95"
            >
              <RefreshCw
                className={`w-4 h-4 ${isScanning ? "animate-spin" : ""}`}
              />
              <span>
                {isScanning
                  ? "Scanning Portfolio..."
                  : "Run Portfolio AST Scan"}
              </span>
            </button>
            <Link
              href="/matrix"
              className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-5 py-3 text-xs font-bold text-zinc-200 transition"
            >
              <span>HITL Triage Matrix</span>
              <ArrowRight className="w-4 h-4 text-cyan-400" />
            </Link>
          </div>
        </div>
      </div>

      {/* 4 Quadrant KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Core Value */}
        <div className="rounded-2xl border border-emerald-900/40 bg-emerald-950/20 p-5 shadow-lg relative overflow-hidden group hover:border-emerald-700/60 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-emerald-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Quadrant I: Core Value
            </span>
            <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-mono text-emerald-300">
              Active Monitoring
            </span>
          </div>
          <div className="text-3xl font-extrabold text-white font-mono mt-1">
            {coreFeatures.length}
          </div>
          <p className="text-xs text-zinc-400 mt-2">
            High invocation rate & high net utility. Essential business critical
            services.
          </p>
          <div className="mt-4 pt-3 border-t border-emerald-900/30 flex justify-between text-[11px] font-mono text-emerald-400/80">
            <span>60d Volume:</span>
            <span>{totalInvocations.toLocaleString()} calls</span>
          </div>
        </div>

        {/* Card 2: Discovery Friction */}
        <div className="rounded-2xl border border-amber-900/40 bg-amber-950/20 p-5 shadow-lg relative overflow-hidden group hover:border-amber-700/60 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-amber-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              Quadrant II: Friction / Ignorance
            </span>
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-mono text-amber-300">
              Enablement Nudge
            </span>
          </div>
          <div className="text-3xl font-extrabold text-amber-400 font-mono mt-1">
            {ignoranceFeatures.length}
          </div>
          <p className="text-xs text-zinc-400 mt-2">
            Low feature invocations despite high manual user workarounds
            detected in PostHog.
          </p>
          <div className="mt-4 pt-3 border-t border-amber-900/30 flex justify-between text-[11px] font-mono text-amber-400/80">
            <span>Manual Workarounds:</span>
            <span>{totalWorkarounds} spikes</span>
          </div>
        </div>

        {/* Card 3: True Bloat */}
        <div className="rounded-2xl border border-rose-900/40 bg-rose-950/20 p-5 shadow-lg relative overflow-hidden group hover:border-rose-700/60 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-rose-400 flex items-center gap-1.5">
              <Trash2 className="w-4 h-4" />
              Quadrant III: True Bloat
            </span>
            <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-mono text-rose-300">
              Stage Deprecation
            </span>
          </div>
          <div className="text-3xl font-extrabold text-rose-400 font-mono mt-1">
            {bloatFeatures.length}
          </div>
          <p className="text-xs text-zinc-400 mt-2">
            0 invocations in 60d & 0 AST dependents. Staged for Two-Phase
            Tombstoning.
          </p>
          <div className="mt-4 pt-3 border-t border-rose-900/30 flex justify-between text-[11px] font-mono text-rose-400/80">
            <span>Est. COGS Waste:</span>
            <span>${bloatFeatures.length * 540}/yr</span>
          </div>
        </div>

        {/* Card 4: Whitelisted */}
        <div className="rounded-2xl border border-indigo-900/40 bg-indigo-950/20 p-5 shadow-lg relative overflow-hidden group hover:border-indigo-700/60 transition">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-indigo-400 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              Quadrant IV: Whitelisted
            </span>
            <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-mono text-indigo-300">
              Protected SLA
            </span>
          </div>
          <div className="text-3xl font-extrabold text-indigo-400 font-mono mt-1">
            {whitelistedFeatures.length}
          </div>
          <p className="text-xs text-zinc-400 mt-2">
            Exempted annual routines (statutory tax close, disaster recovery,
            GDPR purges).
          </p>
          <div className="mt-4 pt-3 border-t border-indigo-900/30 flex justify-between text-[11px] font-mono text-indigo-400/80">
            <span>Protected Endpoints:</span>
            <span>100% Policy Lock</span>
          </div>
        </div>
      </div>

      {/* Portfolio Governance Summary & Audit Trail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Priority Action Items */}
        <div className="lg:col-span-2 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-400" />
              High Priority Deprecation & Enablement Queue
            </h2>
            <Link
              href="/matrix"
              className="text-xs text-cyan-400 hover:text-cyan-300 font-medium"
            >
              View Matrix →
            </Link>
          </div>

          <div className="divide-y divide-zinc-800/60">
            {features
              .filter(
                (f) => f.category === "Ignorance" || f.category === "Bloat",
              )
              .slice(0, 5)
              .map((feature) => (
                <div
                  key={feature.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-zinc-200">
                        {feature.name}
                      </span>
                      <QuadrantBadge category={feature.category} size="sm" />
                      <StatusBadge status={feature.status} />
                    </div>
                    <p className="font-mono text-[11px] text-zinc-400">
                      {feature.route_path}
                    </p>
                    <div className="text-[11px] text-zinc-500 flex gap-3">
                      <span>
                        Net Utility:{" "}
                        <strong className="text-zinc-300">
                          {feature.net_utility_score.toFixed(2)}
                        </strong>
                      </span>
                      <span>
                        Invocations:{" "}
                        <strong className="text-zinc-300">
                          {feature.invocations_last_60d}
                        </strong>
                      </span>
                      <span>
                        AST Callers:{" "}
                        <strong className="text-zinc-300">
                          {feature.ast_inbound_refs}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div>
                    <Link
                      href={`/matrix?feature=${feature.id}`}
                      className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 text-xs text-zinc-200 font-medium transition whitespace-nowrap"
                    >
                      Triage →
                    </Link>
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Right Col: Live Autonomous Audit Trail */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-400" />
              Autonomous Audit Trail
            </h2>
            <span className="text-[10px] font-mono text-zinc-500">
              Live Daemon Feed
            </span>
          </div>

          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-cyan-400 text-[11px]">
                    {log.action}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">
                    {new Date(log.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="text-zinc-300 text-[11px] leading-relaxed">
                  {log.details}
                </p>
                <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono pt-1">
                  <span>Actor: {log.actor}</span>
                  <span>Target: {log.feature_id}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
