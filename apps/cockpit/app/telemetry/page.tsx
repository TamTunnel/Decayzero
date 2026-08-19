"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  Activity,
  AlertTriangle,
  Clock,
  RefreshCw,
  DollarSign,
  Terminal,
  Zap,
} from "lucide-react";
import { TelemetryDataPoint, AuditLogEntry, api } from "@/lib/api";

export default function TelemetryPage() {
  const [timeseries, setTimeseries] = useState<TelemetryDataPoint[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [ts, logs] = await Promise.all([
        api.getTimeseries(),
        api.getAuditLogs(),
      ]);
      setTimeseries(ts);
      setAuditLogs(logs);
    } catch (e) {
      console.error("Failed to load telemetry data:", e);
    } finally {
      setLoading(false);
    }
  };

  // SVG Chart Dimensions
  const chartWidth = 540;
  const chartHeight = 220;
  const pad = { top: 20, right: 20, bottom: 30, left: 50 };
  const innerW = chartWidth - pad.left - pad.right;
  const innerH = chartHeight - pad.top - pad.bottom;

  // Chart 1 Scaling: Invocations & Friction
  const maxInvocations = timeseries.length
    ? Math.max(...timeseries.map((d) => d.invocations)) * 1.1
    : 80000;
  const minInvocations = timeseries.length
    ? Math.min(...timeseries.map((d) => d.invocations)) * 0.9
    : 60000;

  const getVolX = (idx: number) =>
    pad.left + (idx / Math.max(1, timeseries.length - 1)) * innerW;
  const getVolY = (val: number) =>
    pad.top +
    innerH -
    ((val - minInvocations) / Math.max(1, maxInvocations - minInvocations)) *
      innerH;

  const volumePath = timeseries
    .map(
      (d, i) =>
        `${i === 0 ? "M" : "L"} ${getVolX(i)} ${getVolY(d.invocations)}`,
    )
    .join(" ");
  const volumeAreaPath = timeseries.length
    ? `${volumePath} L ${getVolX(timeseries.length - 1)} ${pad.top + innerH} L ${pad.left} ${pad.top + innerH} Z`
    : "";

  // Chart 2 Scaling: Latency (ms) & Cost ($)
  const maxLatency = timeseries.length
    ? Math.max(...timeseries.map((d) => d.p99_latency_ms)) * 1.15
    : 60;
  const minLatency = timeseries.length
    ? Math.min(...timeseries.map((d) => d.p99_latency_ms)) * 0.85
    : 35;
  const getLatY = (val: number) =>
    pad.top +
    innerH -
    ((val - minLatency) / Math.max(1, maxLatency - minLatency)) * innerH;
  const latencyPath = timeseries
    .map(
      (d, i) =>
        `${i === 0 ? "M" : "L"} ${getVolX(i)} ${getLatY(d.p99_latency_ms)}`,
    )
    .join(" ");

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-cyan-400" />
            Telemetry & Autonomous Audit Stream
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Real-time APM invocation volume, PostHog friction signals, and
            deterministic audit trail
          </p>
        </div>

        <button
          onClick={loadData}
          className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-300 transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? "animate-spin text-cyan-400" : ""}`}
          />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Volume */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                Portfolio Invocations (Datadog APM)
              </h3>
              <p className="text-xs text-zinc-400">
                30-day aggregate rolling invocation volume
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-800/40 px-2.5 py-1 rounded-lg">
              ~68.5k/day
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-56"
            >
              <defs>
                <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid */}
              <line
                x1={pad.left}
                y1={pad.top}
                x2={chartWidth - pad.right}
                y2={pad.top}
                stroke="#27272a"
                strokeDasharray="3 3"
              />
              <line
                x1={pad.left}
                y1={pad.top + innerH / 2}
                x2={chartWidth - pad.right}
                y2={pad.top + innerH / 2}
                stroke="#27272a"
                strokeDasharray="3 3"
              />
              <line
                x1={pad.left}
                y1={pad.top + innerH}
                x2={chartWidth - pad.right}
                y2={pad.top + innerH}
                stroke="#3f3f46"
              />

              {/* Area & Line */}
              {volumeAreaPath && (
                <path d={volumeAreaPath} fill="url(#volGrad)" />
              )}
              {volumePath && (
                <path
                  d={volumePath}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="2.5"
                />
              )}

              {/* Y Axis Labels */}
              <text
                x={pad.left - 8}
                y={pad.top + 4}
                fill="#71717a"
                fontSize="10"
                fontFamily="monospace"
                textAnchor="end"
              >
                {(maxInvocations / 1000).toFixed(0)}k
              </text>
              <text
                x={pad.left - 8}
                y={pad.top + innerH + 4}
                fill="#71717a"
                fontSize="10"
                fontFamily="monospace"
                textAnchor="end"
              >
                {(minInvocations / 1000).toFixed(0)}k
              </text>
            </svg>
          </div>
        </div>

        {/* Chart 2: Latency */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-cyan-400" />
                p99 Latency & Compute COGS
              </h3>
              <p className="text-xs text-zinc-400">
                Endpoint latency (ms) vs daily compute tax ($)
              </p>
            </div>
            <span className="font-mono text-xs font-bold text-cyan-400 bg-cyan-950/40 border border-cyan-800/40 px-2.5 py-1 rounded-lg">
              p99: ~45ms
            </span>
          </div>

          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-56"
            >
              <defs>
                <linearGradient id="latGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <line
                x1={pad.left}
                y1={pad.top}
                x2={chartWidth - pad.right}
                y2={pad.top}
                stroke="#27272a"
                strokeDasharray="3 3"
              />
              <line
                x1={pad.left}
                y1={pad.top + innerH / 2}
                x2={chartWidth - pad.right}
                y2={pad.top + innerH / 2}
                stroke="#27272a"
                strokeDasharray="3 3"
              />
              <line
                x1={pad.left}
                y1={pad.top + innerH}
                x2={chartWidth - pad.right}
                y2={pad.top + innerH}
                stroke="#3f3f46"
              />

              {latencyPath && (
                <path
                  d={latencyPath}
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="2.5"
                />
              )}

              <text
                x={pad.left - 8}
                y={pad.top + 4}
                fill="#71717a"
                fontSize="10"
                fontFamily="monospace"
                textAnchor="end"
              >
                {maxLatency.toFixed(0)}ms
              </text>
              <text
                x={pad.left - 8}
                y={pad.top + innerH + 4}
                fill="#71717a"
                fontSize="10"
                fontFamily="monospace"
                textAnchor="end"
              >
                {minLatency.toFixed(0)}ms
              </text>
            </svg>
          </div>
        </div>
      </div>

      {/* Comprehensive Audit Logs Table */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
        <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-400" />
            Complete Autonomous Audit History
          </h3>
          <span className="text-xs font-mono text-zinc-500">
            {auditLogs.length} Events Recorded
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="border-b border-zinc-800 bg-zinc-900/60 uppercase text-zinc-400 text-[11px]">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target Feature</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-[11px]">
              {auditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-zinc-900/40 transition">
                  <td className="py-3 px-4 text-zinc-500 whitespace-nowrap">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-bold text-cyan-400">
                    {log.action}
                  </td>
                  <td className="py-3 px-4 text-zinc-300 font-bold">
                    {log.feature_id}
                  </td>
                  <td className="py-3 px-4 text-zinc-400">{log.actor}</td>
                  <td className="py-3 px-4 font-sans text-zinc-300 max-w-md truncate">
                    {log.details}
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
