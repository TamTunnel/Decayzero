"use client";

import React, { useState } from "react";
import { McpServerRecord, api } from "@/lib/api";
import {
  Activity,
  Radio,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Code2,
  Terminal,
  Server,
  Zap,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface McpCardProps {
  server: McpServerRecord;
  onReload: () => void;
}

export function McpCard({ server, onReload }: McpCardProps) {
  const [isPinging, setIsPinging] = useState(false);
  const [pingResult, setPingResult] = useState<any>(null);
  const [showSchema, setShowSchema] = useState(false);

  const handlePing = async () => {
    setIsPinging(true);
    try {
      const res = await api.pingMcpServer(server.id);
      setPingResult(res);
      onReload();
    } catch (e: any) {
      setPingResult({ error: e.message });
    } finally {
      setIsPinging(false);
    }
  };

  const getServerBadge = (type: string) => {
    switch (type) {
      case "posthog":
        return {
          label: "PostHog / Mixpanel",
          color: "text-amber-400 bg-amber-500/10 border-amber-500/30",
        };
      case "datadog":
        return {
          label: "Datadog / OTel APM",
          color: "text-purple-400 bg-purple-500/10 border-purple-500/30",
        };
      case "slack":
        return {
          label: "Slack Governance",
          color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
        };
      case "github":
        return {
          label: "GitHub Octocrab",
          color: "text-cyan-400 bg-cyan-500/10 border-cyan-500/30",
        };
      default:
        return {
          label: "Generic MCP",
          color: "text-zinc-400 bg-zinc-800 border-zinc-700",
        };
    }
  };

  const badge = getServerBadge(server.server_type);

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl hover:border-zinc-700 transition">
      {/* Top Header */}
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-2.5">
            <Radio className="w-5 h-5 text-cyan-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{server.name}</h3>
            <span
              className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-mono border ${badge.color}`}
            >
              {badge.label}
            </span>
          </div>
        </div>

        {/* Status Pill */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-xs">
          <span
            className={`w-2 h-2 rounded-full ${
              server.status === "connected"
                ? "bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]"
                : "bg-rose-400"
            }`}
          />
          <span className="font-mono text-[11px] text-zinc-300 capitalize">
            {server.status}
          </span>
        </div>
      </div>

      {/* Endpoint & Token Preview */}
      <div className="rounded-xl bg-zinc-900/60 border border-zinc-800/80 p-3 mb-4 space-y-1 text-xs">
        <div className="flex justify-between items-center text-zinc-400">
          <span className="text-[10px]">Endpoint:</span>
          <span className="font-mono text-zinc-200 truncate max-w-[240px]">
            {server.endpoint_url}
          </span>
        </div>
        <div className="flex justify-between items-center text-zinc-400">
          <span className="text-[10px]">Auth Token:</span>
          <span className="font-mono text-zinc-400">
            {server.auth_token_preview || "••••••••••••"}
          </span>
        </div>
        <div className="flex justify-between items-center text-zinc-400">
          <span className="text-[10px]">Ping Latency:</span>
          <span className="font-mono font-bold text-emerald-400">
            {server.latency_ms} ms
          </span>
        </div>
      </div>

      {/* Ping Runner & Schema Accordion */}
      <div className="flex items-center gap-2">
        <button
          onClick={handlePing}
          disabled={isPinging}
          className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 py-2 px-3 text-xs font-medium text-white transition cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isPinging ? "animate-spin text-cyan-400" : ""}`}
          />
          <span>{isPinging ? "Pinging MCP..." : "Ping Connection"}</span>
        </button>

        <button
          onClick={() => setShowSchema(!showSchema)}
          className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 py-2 px-3 text-xs text-zinc-300 transition cursor-pointer"
        >
          <Code2 className="w-3.5 h-3.5 text-cyan-400" />
          <span>Schema</span>
          {showSchema ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Ping Feedback */}
      {pingResult && (
        <div className="mt-3 p-2.5 rounded-lg bg-cyan-950/40 border border-cyan-800 text-[11px] text-cyan-200">
          {pingResult.error ? (
            <span className="text-rose-400">Error: {pingResult.error}</span>
          ) : (
            <div className="flex items-center justify-between">
              <span>{pingResult.message}</span>
              <span className="font-mono font-bold text-cyan-300">
                {pingResult.latency_ms}ms
              </span>
            </div>
          )}
        </div>
      )}

      {/* Schema Viewer Dropdown */}
      {showSchema && (
        <div className="mt-3 rounded-xl border border-zinc-800 bg-zinc-900 p-3">
          <span className="text-[10px] font-mono text-zinc-400 block mb-1">
            REGISTERED MCP TOOLS & CAPABILITIES
          </span>
          <pre className="text-[10px] font-mono text-zinc-300 overflow-x-auto max-h-48">
            {server.schema_json
              ? JSON.stringify(JSON.parse(server.schema_json), null, 2)
              : "No schema cached."}
          </pre>
        </div>
      )}
    </div>
  );
}
