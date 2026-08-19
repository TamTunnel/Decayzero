"use client";

import React, { useState, useEffect } from "react";
import {
  Layers,
  Sparkles,
  AlertTriangle,
  Trash2,
  ShieldCheck,
  Search,
  Filter,
  RefreshCw,
  Code2,
  ExternalLink,
  Zap,
} from "lucide-react";
import { FeatureRecord, api } from "@/lib/api";
import { QuadrantBadge, StatusBadge } from "@/components/quadrant-badge";
import { ScatterMatrix } from "@/components/scatter-matrix";
import { NudgeModal } from "@/components/nudge-modal";
import { StagePruneModal } from "@/components/stage-prune-modal";
import { FeatureDrawer } from "@/components/feature-drawer";

export default function MatrixPage() {
  const [features, setFeatures] = useState<FeatureRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");

  // Modal / Drawer States
  const [selectedFeature, setSelectedFeature] = useState<FeatureRecord | null>(
    null,
  );
  const [nudgeFeature, setNudgeFeature] = useState<FeatureRecord | null>(null);
  const [stagePruneFeature, setStagePruneFeature] =
    useState<FeatureRecord | null>(null);

  useEffect(() => {
    loadFeatures();
  }, []);

  const loadFeatures = async () => {
    setLoading(true);
    try {
      const list = await api.getFeatures();
      setFeatures(list);
    } catch (e) {
      console.error("Failed to load features:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickWhitelist = async (feature: FeatureRecord) => {
    try {
      await api.quickWhitelist(feature.id);
      await loadFeatures();
      if (selectedFeature?.id === feature.id) {
        setSelectedFeature(null);
      }
    } catch (e) {
      console.error("Failed to whitelist feature:", e);
    }
  };

  const filteredFeatures = features.filter((f) => {
    if (selectedCategory !== "All" && f.category !== selectedCategory)
      return false;
    if (selectedStatus !== "All" && f.status !== selectedStatus) return false;
    if (
      searchQuery &&
      !f.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !f.route_path.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !f.handler_symbol.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Layers className="w-6 h-6 text-cyan-400" />
            HITL Triage & Entropy Matrix
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            4-Quadrant portfolio evaluation: Net Utility Formula vs. System
            Entropy & AST Callers
          </p>
        </div>

        <button
          onClick={loadFeatures}
          className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-300 transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin text-cyan-400" : ""}`}
          />
          <span>Refresh Matrix</span>
        </button>
      </div>

      {/* Interactive 4-Quadrant Scatter Plot */}
      <ScatterMatrix
        features={features}
        onSelectFeature={(feat) => setSelectedFeature(feat)}
        onNudge={(feat) => setNudgeFeature(feat)}
        onStagePrune={(feat) => setStagePruneFeature(feat)}
      />

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-950 p-4 shadow-xl">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search routes, symbols, files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-zinc-800 bg-zinc-900 pl-9 pr-4 py-2 text-xs text-zinc-200 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Category Filter Pills */}
          <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-800 p-1 rounded-xl text-xs">
            {["All", "Core", "Ignorance", "Bloat", "Whitelisted"].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg transition font-medium cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-cyan-600 text-white shadow-sm"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 focus:border-cyan-500 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Friction_Flagged">Friction Flagged</option>
            <option value="Tombstoned">Tombstoned (410)</option>
            <option value="Prune_PR_Created">PR Created</option>
          </select>
        </div>
      </div>

      {/* Feature Table / Grid */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 shadow-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-800 bg-zinc-900/80 font-mono uppercase text-zinc-400 text-[11px]">
              <tr>
                <th className="py-3 px-4">Feature / Route</th>
                <th className="py-3 px-4">Quadrant</th>
                <th className="py-3 px-4 text-right">Net Utility</th>
                <th className="py-3 px-4 text-right">60d Calls</th>
                <th className="py-3 px-4 text-right">Workarounds</th>
                <th className="py-3 px-4 text-right">AST Refs</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 font-mono">
              {filteredFeatures.map((f) => (
                <tr key={f.id} className="hover:bg-zinc-900/40 transition">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-white font-sans text-xs">
                      {f.name}
                    </div>
                    <div className="text-cyan-400 text-[11px] font-mono truncate max-w-xs">
                      {f.route_path}
                    </div>
                    <div className="text-zinc-500 text-[10px] truncate max-w-xs">
                      {f.file_path}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-sans">
                    <QuadrantBadge category={f.category} size="sm" />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <span
                      className={`font-bold ${
                        f.net_utility_score >= 5.0
                          ? "text-emerald-400"
                          : f.net_utility_score >= 1.5
                            ? "text-amber-400"
                            : "text-rose-400"
                      }`}
                    >
                      {f.net_utility_score.toFixed(2)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right text-zinc-300">
                    {f.invocations_last_60d.toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <span
                      className={
                        f.manual_workarounds_detected > 0
                          ? "text-amber-400 font-bold"
                          : "text-zinc-500"
                      }
                    >
                      {f.manual_workarounds_detected}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right text-indigo-400">
                    {f.ast_inbound_refs}
                  </td>
                  <td className="py-3.5 px-4 font-sans">
                    <StatusBadge status={f.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right font-sans">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setSelectedFeature(f)}
                        className="rounded-lg bg-zinc-800 hover:bg-zinc-700 p-1.5 text-zinc-300 transition cursor-pointer"
                        title="Inspect AST & Telemetry"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                      </button>

                      {f.category === "Ignorance" && (
                        <button
                          onClick={() => setNudgeFeature(f)}
                          className="rounded-lg bg-amber-600 hover:bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-white transition shadow-sm cursor-pointer"
                        >
                          Nudge
                        </button>
                      )}

                      {f.category === "Bloat" && (
                        <button
                          onClick={() => setStagePruneFeature(f)}
                          className="rounded-lg bg-rose-600 hover:bg-rose-500 px-2.5 py-1 text-[11px] font-bold text-white transition shadow-sm cursor-pointer"
                        >
                          Stage PR
                        </button>
                      )}

                      {f.category !== "Whitelisted" && (
                        <button
                          onClick={() => handleQuickWhitelist(f)}
                          className="rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 p-1.5 text-zinc-400 hover:text-indigo-400 transition cursor-pointer"
                          title="Quick Whitelist"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals & Drawers */}
      <NudgeModal
        feature={nudgeFeature}
        onClose={() => setNudgeFeature(null)}
        onSuccess={() => {
          setNudgeFeature(null);
          loadFeatures();
        }}
      />

      <StagePruneModal
        feature={stagePruneFeature}
        onClose={() => setStagePruneFeature(null)}
        onSuccess={() => {
          setStagePruneFeature(null);
          loadFeatures();
        }}
      />

      <FeatureDrawer
        feature={selectedFeature}
        onClose={() => setSelectedFeature(null)}
        onNudge={(feat) => setNudgeFeature(feat)}
        onStagePrune={(feat) => setStagePruneFeature(feat)}
        onWhitelist={(feat) => handleQuickWhitelist(feat)}
        onReload={loadFeatures}
      />
    </div>
  );
}
