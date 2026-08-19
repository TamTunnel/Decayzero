"use client";

import React, { useState, useEffect } from "react";
import {
  Sliders,
  ShieldCheck,
  Plus,
  Trash2,
  Save,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Zap,
} from "lucide-react";
import { PolicyConfig, WhitelistRule, api } from "@/lib/api";

export default function PoliciesPage() {
  const [policy, setPolicy] = useState<PolicyConfig>({
    id: "default",
    inactivity_threshold_days: 60,
    net_utility_cutoff: 1.5,
    autonomous_mode: "HITL_REVIEW_REQUIRED",
    require_two_phase_tombstone: true,
    protect_db_migrations: true,
    updated_at: "",
  });

  const [whitelistRules, setWhitelistRules] = useState<WhitelistRule[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // New Rule Form
  const [showAddRule, setShowAddRule] = useState(false);
  const [pattern, setPattern] = useState("");
  const [reason, setReason] = useState("");
  const [createdBy, setCreatedBy] = useState("admin@enterprise.io");

  useEffect(() => {
    loadPoliciesAndWhitelist();
  }, []);

  const loadPoliciesAndWhitelist = async () => {
    setLoading(true);
    try {
      const [pol, rules] = await Promise.all([
        api.getPolicies(),
        api.getWhitelist(),
      ]);
      setPolicy(pol);
      setWhitelistRules(rules);
    } catch (e) {
      console.error("Failed to load policy config:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePolicy = async () => {
    setIsSaving(true);
    setSavedSuccess(false);
    try {
      const updated = await api.updatePolicies(policy);
      setPolicy(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (e) {
      console.error("Failed to save policies:", e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pattern.trim() || !reason.trim()) return;
    try {
      await api.addWhitelistRule({
        pattern: pattern.trim(),
        reason: reason.trim(),
        created_by: createdBy.trim(),
      });
      setPattern("");
      setReason("");
      setShowAddRule(false);
      await loadPoliciesAndWhitelist();
    } catch (e) {
      console.error("Failed to add whitelist rule:", e);
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      await api.deleteWhitelistRule(id);
      await loadPoliciesAndWhitelist();
    } catch (e) {
      console.error("Failed to delete whitelist rule:", e);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Sliders className="w-6 h-6 text-cyan-400" />
            Policy & SLA Whitelist Editor
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Configure automated deprecation thresholds, HITL gates, and
            statutory compliance exemptions
          </p>
        </div>

        <button
          onClick={handleSavePolicy}
          disabled={isSaving}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-cyan-600/20 hover:from-cyan-500 hover:to-indigo-500 transition cursor-pointer self-start sm:self-auto"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? "Saving Config..." : "Save Policy Config"}</span>
        </button>
      </div>

      {savedSuccess && (
        <div className="rounded-xl border border-emerald-800 bg-emerald-950/60 p-3 text-xs text-emerald-300 font-mono flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Policy thresholds updated successfully and committed to SQLite state
            store.
          </span>
        </div>
      )}

      {/* Threshold Sliders & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Inactivity Threshold */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-white">
                Rolling Inactivity Window
              </h3>
              <p className="text-xs text-zinc-400">
                Endpoints with 0 calls within this period become deprecation
                candidates
              </p>
            </div>
            <span className="font-mono font-bold text-lg text-cyan-400 bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-xl">
              {policy.inactivity_threshold_days} Days
            </span>
          </div>

          <input
            type="range"
            min="14"
            max="180"
            step="1"
            value={policy.inactivity_threshold_days}
            onChange={(e) =>
              setPolicy({
                ...policy,
                inactivity_threshold_days: parseInt(e.target.value),
              })
            }
            className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-cyan-500"
          />
          <div className="flex justify-between text-[10px] font-mono text-zinc-500">
            <span>14 Days (Aggressive)</span>
            <span>60 Days (Default)</span>
            <span>180 Days (Conservative)</span>
          </div>
        </div>

        {/* Net Utility Cutoff Score */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-white">
                Net Utility Cutoff Score
              </h3>
              <p className="text-xs text-zinc-400">
                Features scoring below this threshold are classified as True
                Bloat
              </p>
            </div>
            <span className="font-mono font-bold text-lg text-rose-400 bg-zinc-900 border border-zinc-800 px-3 py-1 rounded-xl">
              {policy.net_utility_cutoff.toFixed(2)}
            </span>
          </div>

          <input
            type="range"
            min="0.5"
            max="4.0"
            step="0.1"
            value={policy.net_utility_cutoff}
            onChange={(e) =>
              setPolicy({
                ...policy,
                net_utility_cutoff: parseFloat(e.target.value),
              })
            }
            className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
          />
          <div className="flex justify-between text-[10px] font-mono text-zinc-500">
            <span>0.50 (Strict Bloat Only)</span>
            <span>1.50 (Recommended)</span>
            <span>4.00 (Aggressive Cleanup)</span>
          </div>
        </div>
      </div>

      {/* Autonomous Mode & Guardrails */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Mode Selector */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl space-y-3">
          <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
            Autonomous PR Execution Mode
          </h4>
          <div className="space-y-2">
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-zinc-800 bg-zinc-900/60 cursor-pointer">
              <input
                type="radio"
                name="autonomous_mode"
                checked={policy.autonomous_mode === "HITL_REVIEW_REQUIRED"}
                onChange={() =>
                  setPolicy({
                    ...policy,
                    autonomous_mode: "HITL_REVIEW_REQUIRED",
                  })
                }
                className="mt-0.5 text-cyan-500"
              />
              <div>
                <span className="font-bold text-xs text-zinc-200 block">
                  HITL Review Required
                </span>
                <span className="text-[11px] text-zinc-400">
                  Creates PRs and requires human approval before merge
                </span>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-zinc-800 bg-zinc-900/60 cursor-pointer">
              <input
                type="radio"
                name="autonomous_mode"
                checked={
                  policy.autonomous_mode === "AUTONOMOUS_MERGE_IF_CI_PASSES"
                }
                onChange={() =>
                  setPolicy({
                    ...policy,
                    autonomous_mode: "AUTONOMOUS_MERGE_IF_CI_PASSES",
                  })
                }
                className="mt-0.5 text-cyan-500"
              />
              <div>
                <span className="font-bold text-xs text-zinc-200 block">
                  Autonomous Merge (CI Gate)
                </span>
                <span className="text-[11px] text-zinc-400">
                  Auto-merges PRs once Tier 1-3 tests pass
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Two-Phase Tombstone Guardrail */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl space-y-3">
          <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
            Two-Phase Tombstoning
          </h4>
          <label className="flex items-start gap-3 p-3 rounded-xl border border-purple-900/40 bg-purple-950/20 cursor-pointer">
            <input
              type="checkbox"
              checked={policy.require_two_phase_tombstone}
              onChange={(e) =>
                setPolicy({
                  ...policy,
                  require_two_phase_tombstone: e.target.checked,
                })
              }
              className="mt-1"
            />
            <div>
              <span className="font-bold text-xs text-purple-300 block">
                Require HTTP 410 Phase 1
              </span>
              <span className="text-[11px] text-zinc-400 leading-relaxed block mt-1">
                Enforces a 14-day observation window with telemetry logging
                before permanently pruning code.
              </span>
            </div>
          </label>
        </div>

        {/* Database Migration Protection Guardrail */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl space-y-3">
          <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
            Database Schema Boundary
          </h4>
          <label className="flex items-start gap-3 p-3 rounded-xl border border-cyan-900/40 bg-cyan-950/20 cursor-pointer">
            <input
              type="checkbox"
              checked={policy.protect_db_migrations}
              onChange={(e) =>
                setPolicy({
                  ...policy,
                  protect_db_migrations: e.target.checked,
                })
              }
              className="mt-1"
            />
            <div>
              <span className="font-bold text-xs text-cyan-300 block">
                Lock ORM Models & Migrations
              </span>
              <span className="text-[11px] text-zinc-400 leading-relaxed block mt-1">
                Strict read-only lock on database models, preventing automated
                dropping of tables.
              </span>
            </div>
          </label>
        </div>
      </div>

      {/* Whitelist Rules Table */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-400" />
              SLA Whitelist Pattern Registry
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Exempt critical annual routines and compliance endpoints from
              automated deprecation regardless of zero telemetry
            </p>
          </div>

          <button
            onClick={() => setShowAddRule(!showAddRule)}
            className="flex items-center gap-1.5 rounded-xl border border-indigo-700/60 bg-indigo-950/40 hover:bg-indigo-900/60 px-3.5 py-2 text-xs font-bold text-indigo-300 transition cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Add Whitelist Rule</span>
          </button>
        </div>

        {/* Add Rule Form */}
        {showAddRule && (
          <form
            onSubmit={handleAddRule}
            className="rounded-xl border border-zinc-700/60 bg-zinc-900 p-4 space-y-3 animate-fadeIn"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Route / File Glob Pattern
                </label>
                <input
                  type="text"
                  placeholder="e.g. cron/annual-tax-close/* or api/dr/*"
                  value={pattern}
                  onChange={(e) => setPattern(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 font-mono focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">
                  Exemption Reason
                </label>
                <input
                  type="text"
                  placeholder="e.g. Statutory fiscal year-end tax compliance routine"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-indigo-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddRule(false)}
                className="rounded-lg px-3 py-1.5 text-xs text-zinc-400 hover:bg-zinc-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 text-xs font-bold text-white shadow"
              >
                Save Whitelist Pattern
              </button>
            </div>
          </form>
        )}

        {/* Whitelist Rules Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-900/60 font-mono uppercase text-zinc-400 text-[11px]">
              <tr>
                <th className="py-3 px-4">Pattern</th>
                <th className="py-3 px-4">Reason / Business Exemption</th>
                <th className="py-3 px-4">Created By</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 font-mono">
              {whitelistRules.map((rule) => (
                <tr key={rule.id} className="hover:bg-zinc-900/40 transition">
                  <td className="py-3 px-4 font-bold text-indigo-400">
                    {rule.pattern}
                  </td>
                  <td className="py-3 px-4 font-sans text-zinc-300">
                    {rule.reason}
                  </td>
                  <td className="py-3 px-4 text-zinc-500 text-[11px]">
                    {rule.created_by}
                  </td>
                  <td className="py-3 px-4 text-right font-sans">
                    <button
                      onClick={() => handleDeleteRule(rule.id)}
                      className="rounded p-1 text-zinc-500 hover:bg-rose-950/60 hover:text-rose-400 transition cursor-pointer"
                      title="Delete rule"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
