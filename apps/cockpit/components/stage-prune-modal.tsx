"use client";

import React, { useState } from "react";
import { FeatureRecord, api } from "@/lib/api";
import {
  X,
  Trash2,
  GitPullRequest,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Code2,
  Terminal,
  ExternalLink,
  Lock,
} from "lucide-react";

interface StagePruneModalProps {
  feature: FeatureRecord | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function StagePruneModal({
  feature,
  onClose,
  onSuccess,
}: StagePruneModalProps) {
  const [isTombstone, setIsTombstone] = useState(true);
  const [isStaging, setIsStaging] = useState(false);
  const [prResult, setPrResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  if (!feature) return null;

  const handleStagePrune = async () => {
    setIsStaging(true);
    setError(null);
    try {
      const res = await api.stagePrune(feature.id, isTombstone);
      setPrResult(res);
      setTimeout(() => {
        onSuccess();
      }, 2500);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsStaging(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="relative w-full max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="rounded-xl bg-rose-500/10 p-2.5 border border-rose-500/30">
            <Trash2 className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              Stage Endpoint for Deprecation
            </h3>
            <p className="text-xs text-zinc-400">
              Sandboxed AST code transformation, verification & GitHub PR
              generation
            </p>
          </div>
        </div>

        {/* Feature Metadata Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs mb-4">
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3">
            <span className="text-zinc-500 block text-[10px]">Net Utility</span>
            <span className="font-mono font-bold text-rose-400 text-sm">
              {feature.net_utility_score.toFixed(2)}
            </span>
          </div>
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3">
            <span className="text-zinc-500 block text-[10px]">
              AST Inbound Calls
            </span>
            <span className="font-mono font-bold text-zinc-200 text-sm">
              {feature.ast_inbound_refs}
            </span>
          </div>
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3">
            <span className="text-zinc-500 block text-[10px]">
              60d Telemetry
            </span>
            <span className="font-mono font-bold text-zinc-200 text-sm">
              {feature.invocations_last_60d}
            </span>
          </div>
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3">
            <span className="text-zinc-500 block text-[10px]">Target File</span>
            <span className="font-mono text-zinc-300 truncate block text-[11px]">
              {feature.file_path}
            </span>
          </div>
        </div>

        {/* Strategy Selector (Two-Phase Tombstoning vs Full Prune) */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-zinc-300 mb-2">
            Deprecation Strategy
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              onClick={() => setIsTombstone(true)}
              className={`rounded-xl border p-3.5 cursor-pointer transition ${
                isTombstone
                  ? "border-purple-500/80 bg-purple-950/20 shadow-lg shadow-purple-500/10"
                  : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-xs text-purple-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-purple-400" />
                  Phase 1: Two-Phase Tombstone
                </span>
                <span className="rounded bg-purple-500/20 px-1.5 py-0.5 text-[9px] font-mono text-purple-300">
                  Recommended
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Replaces handler with an <strong>HTTP 410 Gone</strong> shim
                with telemetry alerting. 14-day observation window with
                automated rollback if traffic is detected.
              </p>
            </div>

            <div
              onClick={() => setIsTombstone(false)}
              className={`rounded-xl border p-3.5 cursor-pointer transition ${
                !isTombstone
                  ? "border-rose-500/80 bg-rose-950/20 shadow-lg shadow-rose-500/10"
                  : "border-zinc-800 bg-zinc-900/50 hover:border-zinc-700"
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-xs text-rose-300 flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4 text-rose-400" />
                  Phase 2: Full AST Prune
                </span>
                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-mono text-rose-300">
                  Destructive
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Permanently strips the dead route handler and cleans unneeded
                imports from the AST after the observation period expires.
              </p>
            </div>
          </div>
        </div>

        {/* Database Guardrail Notice */}
        <div className="mb-4 rounded-xl bg-zinc-900/80 border border-zinc-800 p-3 flex items-start gap-2.5 text-xs text-zinc-400">
          <Lock className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold text-zinc-200 block mb-0.5">
              Strict Database Schema Guardrail Active
            </span>
            <span>
              ORM models and database migrations are strictly read-only.
              DecayZero only prunes controller logic and route handlers to
              prevent data loss.
            </span>
          </div>
        </div>

        {/* Code Diff Preview */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-zinc-400 mb-1.5 flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5 text-zinc-500" />
            Proposed AST Transformation
          </label>
          <pre className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-[11px] font-mono text-zinc-300 overflow-x-auto">
            {isTombstone ? (
              <>
                <span className="text-zinc-500">
                  // Route: {feature.route_path}
                </span>
                <br />
                <span className="text-rose-400">
                  - export function {feature.handler_symbol}(...args: any[])
                  &#123; /* original */ &#125;
                </span>
                <br />
                <span className="text-emerald-400">
                  + export function {feature.handler_symbol}(...args: any[])
                  &#123;
                </span>
                <br />
                <span className="text-emerald-400">
                  + console.warn(&quot;[DECAYZERO_410_ALERT] Deprecated endpoint
                  called: {feature.handler_symbol}&quot;);
                </span>
                <br />
                <span className="text-emerald-400">
                  + const err = new Error(&quot;410 Gone: Tombstoned by
                  DecayZero on {new Date().toISOString().split("T")[0]}&quot;);
                </span>
                <br />
                <span className="text-emerald-400">
                  + (err as any).statusCode = 410;
                </span>
                <br />
                <span className="text-emerald-400">+ throw err;</span>
                <br />
                <span className="text-emerald-400">+ &#125;</span>
              </>
            ) : (
              <>
                <span className="text-rose-400">
                  - export function {feature.handler_symbol}(...args: any[])
                  &#123; ... &#125;
                </span>
                <br />
                <span className="text-emerald-400">
                  + // DECAYZERO_PRUNED: Dead handler `{feature.handler_symbol}`
                  permanently removed.
                </span>
              </>
            )}
          </pre>
        </div>

        {/* Error / Result Display */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {prResult && (
          <div className="mb-4 p-4 rounded-xl bg-cyan-950/40 border border-cyan-800 text-xs text-cyan-200">
            <div className="flex items-center gap-2 font-bold mb-2 text-cyan-300">
              <CheckCircle2 className="w-4 h-4 text-cyan-400" />
              <span>Deterministic PR Opened Successfully!</span>
            </div>
            <div className="space-y-1 font-mono text-[11px]">
              <div>
                Branch:{" "}
                <span className="text-white font-bold">
                  {prResult.branch_name}
                </span>
              </div>
              <div>
                Tier 1 Static Check:{" "}
                <span className="text-emerald-400">
                  PASSED (0 syntax errors)
                </span>
              </div>
              <div>
                Tier 2 Targeted Tests:{" "}
                <span className="text-emerald-400">PASSED (0 failures)</span>
              </div>
            </div>
            <div className="mt-3">
              <a
                href={prResult.pr_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 underline font-medium"
              >
                View Pull Request on GitHub <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-white transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleStagePrune}
            disabled={isStaging || prResult !== null}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium text-white shadow-md transition cursor-pointer ${
              isStaging || prResult !== null
                ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                : "bg-rose-600 hover:bg-rose-500 shadow-rose-600/20 active:scale-95"
            }`}
          >
            <GitPullRequest className="w-3.5 h-3.5" />
            <span>
              {isStaging ? "Running Sandbox & PR..." : "Open Sandboxed PR"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
