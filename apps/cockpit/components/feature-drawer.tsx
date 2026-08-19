"use client";

import React, { useState } from "react";
import { FeatureRecord, api } from "@/lib/api";
import { QuadrantBadge, StatusBadge } from "@/components/quadrant-badge";
import {
  X,
  Sparkles,
  AlertTriangle,
  Trash2,
  ShieldCheck,
  Code2,
  Activity,
  Layers,
  Clock,
  DollarSign,
  Cpu,
  RefreshCw,
  Zap,
} from "lucide-react";

interface FeatureDrawerProps {
  feature: FeatureRecord | null;
  onClose: () => void;
  onNudge: (feature: FeatureRecord) => void;
  onStagePrune: (feature: FeatureRecord) => void;
  onWhitelist: (feature: FeatureRecord) => void;
  onReload: () => void;
}

export function FeatureDrawer({
  feature,
  onClose,
  onNudge,
  onStagePrune,
  onWhitelist,
  onReload,
}: FeatureDrawerProps) {
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationResult, setSimulationResult] = useState<string | null>(null);

  if (!feature) return null;

  const handleSimulateHit = async () => {
    setIsSimulating(true);
    setSimulationResult(null);
    try {
      const res = await api.simulateTombstoneHit(
        feature.id,
        "10.0.4.12 (Legacy Analytics Cron Pipeline)",
      );
      setSimulationResult(res.message);
      setTimeout(() => {
        onReload();
      }, 2000);
    } catch (e: any) {
      setSimulationResult(`Simulation failed: ${e.message}`);
    } finally {
      setIsSimulating(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-xl bg-zinc-950 border-l border-zinc-800 shadow-2xl overflow-y-auto p-6 animate-slideLeft">
      {/* Top Controls */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-6">
        <div className="flex items-center gap-2">
          <QuadrantBadge category={feature.category} size="md" />
          <StatusBadge status={feature.status} />
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Feature Title */}
      <div className="mb-6">
        <h2 className="text-xl font-bold text-white mb-1">{feature.name}</h2>
        <p className="font-mono text-xs text-cyan-400">{feature.route_path}</p>
        <p className="font-mono text-[11px] text-zinc-500 mt-1">
          {feature.file_path} :: {feature.handler_symbol}()
        </p>
      </div>

      {/* Net Utility Calculation Formula Breakdown */}
      <div className="mb-6 rounded-2xl bg-zinc-900/70 border border-zinc-800 p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold text-zinc-200 flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-cyan-400" />
            Net Utility Formula Breakdown
          </span>
          <span className="font-mono font-bold text-lg text-cyan-400">
            {feature.net_utility_score.toFixed(2)}
          </span>
        </div>

        <div className="text-[11px] font-mono text-zinc-400 bg-zinc-950/80 p-2.5 rounded-lg border border-zinc-800 mb-3 text-center">
          (Task_Completion × Time_Saved) / (Inference_COGS + Entropy +
          Verification_Tax)
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          <div className="rounded-lg bg-zinc-950/50 p-2 border border-zinc-800/60">
            <span className="text-zinc-500 block text-[10px]">
              Task Completion Rate
            </span>
            <span className="font-mono font-bold text-zinc-200">
              {(feature.task_completion_rate * 100).toFixed(0)}%
            </span>
          </div>
          <div className="rounded-lg bg-zinc-950/50 p-2 border border-zinc-800/60">
            <span className="text-zinc-500 block text-[10px]">
              Time Saved (hrs)
            </span>
            <span className="font-mono font-bold text-zinc-200">
              {feature.estimated_time_saved_hrs}h
            </span>
          </div>
          <div className="rounded-lg bg-zinc-950/50 p-2 border border-zinc-800/60">
            <span className="text-zinc-500 block text-[10px]">
              Inference COGS
            </span>
            <span className="font-mono font-bold text-amber-400">
              ${feature.inference_cogs.toFixed(2)}
            </span>
          </div>
          <div className="rounded-lg bg-zinc-950/50 p-2 border border-zinc-800/60">
            <span className="text-zinc-500 block text-[10px]">
              Entropy Score
            </span>
            <span className="font-mono font-bold text-zinc-200">
              {feature.entropy_score.toFixed(2)}
            </span>
          </div>
          <div className="rounded-lg bg-zinc-950/50 p-2 border border-zinc-800/60">
            <span className="text-zinc-500 block text-[10px]">
              Verification Tax
            </span>
            <span className="font-mono font-bold text-zinc-200">
              {feature.verification_tax.toFixed(2)}
            </span>
          </div>
          <div className="rounded-lg bg-zinc-950/50 p-2 border border-zinc-800/60">
            <span className="text-zinc-500 block text-[10px]">Language</span>
            <span className="font-mono font-bold uppercase text-indigo-400">
              {feature.language}
            </span>
          </div>
        </div>
      </div>

      {/* Telemetry & AST Signals */}
      <div className="mb-6">
        <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-3">
          Telemetry & Graph Diagnostics
        </h3>
        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 border border-zinc-800">
            <div className="flex items-center gap-2 text-zinc-300">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Datadog 60-Day Invocations</span>
            </div>
            <span className="font-mono font-bold text-white">
              {feature.invocations_last_60d.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 border border-zinc-800">
            <div className="flex items-center gap-2 text-zinc-300">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>PostHog Manual Workarounds</span>
            </div>
            <span className="font-mono font-bold text-amber-400">
              {feature.manual_workarounds_detected}
            </span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 border border-zinc-800">
            <div className="flex items-center gap-2 text-zinc-300">
              <Code2 className="w-4 h-4 text-indigo-400" />
              <span>Tree-sitter AST Inbound Callers</span>
            </div>
            <span className="font-mono font-bold text-indigo-400">
              {feature.ast_inbound_refs}
            </span>
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 border border-zinc-800">
            <div className="flex items-center gap-2 text-zinc-300">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              <span>Ingress Boundary Status</span>
            </div>
            <span className="font-mono text-xs text-zinc-300">
              {feature.is_ingress_route
                ? "Exposed Public Route"
                : "Internal Microservice"}
            </span>
          </div>
        </div>
      </div>

      {/* Two-Phase Tombstone Observation Section */}
      {feature.status === "Tombstoned" && (
        <div className="mb-6 rounded-2xl bg-purple-950/20 border border-purple-800/60 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-purple-300 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-purple-400" />
              Two-Phase Tombstone Active (HTTP 410)
            </span>
            <span className="text-[10px] font-mono text-purple-300 bg-purple-900/60 px-2 py-0.5 rounded">
              Observation: {feature.tombstone_observation_window_days} Days
            </span>
          </div>
          <p className="text-xs text-zinc-300 mb-3 leading-relaxed">
            Injected at{" "}
            <code>{feature.tombstone_injected_at || "2026-07-20"}</code>. Zero
            traffic hits detected. If any downstream client calls this route,
            the daemon will auto-revert state to Active.
          </p>

          <button
            onClick={handleSimulateHit}
            disabled={isSimulating}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-purple-600/80 hover:bg-purple-500 py-2 px-3 text-xs font-medium text-white transition cursor-pointer"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isSimulating ? "animate-spin" : ""}`}
            />
            <span>
              {isSimulating
                ? "Simulating Ingress..."
                : "Simulate Unexpected 410 Traffic Hit"}
            </span>
          </button>

          {simulationResult && (
            <div className="mt-3 p-2.5 rounded bg-zinc-950 border border-purple-700/60 text-[11px] text-purple-200 font-mono">
              {simulationResult}
            </div>
          )}
        </div>
      )}

      {/* Action Bar */}
      <div className="border-t border-zinc-800 pt-4 flex flex-wrap gap-2">
        {feature.category === "Ignorance" && (
          <button
            onClick={() => onNudge(feature)}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-500 py-2.5 px-4 text-xs font-bold text-white transition shadow-lg shadow-amber-600/20 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Dispatch Slack Nudge</span>
          </button>
        )}

        {feature.category === "Bloat" && (
          <button
            onClick={() => onStagePrune(feature)}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-500 py-2.5 px-4 text-xs font-bold text-white transition shadow-lg shadow-rose-600/20 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Stage for Deprecation PR</span>
          </button>
        )}

        {feature.category !== "Whitelisted" && (
          <button
            onClick={() => onWhitelist(feature)}
            className="flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 py-2.5 px-4 text-xs font-medium text-zinc-300 transition cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            <span>Whitelist</span>
          </button>
        )}
      </div>
    </div>
  );
}
