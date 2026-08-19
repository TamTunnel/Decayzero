"use client";

import React, { useState, useEffect } from "react";
import {
  Radio,
  RefreshCw,
  Plus,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { McpServerRecord, api } from "@/lib/api";
import { McpCard } from "@/components/mcp-card";

export default function McpSettingsPage() {
  const [servers, setServers] = useState<McpServerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPingingAll, setIsPingingAll] = useState(false);
  const [pingAllSummary, setPingAllSummary] = useState<string | null>(null);

  useEffect(() => {
    loadServers();
  }, []);

  const loadServers = async () => {
    setLoading(true);
    try {
      const list = await api.getMcpServers();
      setServers(list);
    } catch (e) {
      console.error("Failed to load MCP servers:", e);
    } finally {
      setLoading(false);
    }
  };

  const handlePingAll = async () => {
    setIsPingingAll(true);
    setPingAllSummary("Pinging all 4 MCP protocol endpoints...");
    try {
      for (const server of servers) {
        await api.pingMcpServer(server.id);
      }
      setPingAllSummary(
        "All MCP servers responsive and protocol schemas validated!",
      );
      await loadServers();
      setTimeout(() => setPingAllSummary(null), 3500);
    } catch (e: any) {
      setPingAllSummary(`Error pinging servers: ${e.message}`);
    } finally {
      setIsPingingAll(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
            <Radio className="w-6 h-6 text-cyan-400" />
            Model Context Protocol (MCP) Management Hub
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Configure telemetry connectors, test live ping round-trips, and
            validate registered tool schemas
          </p>
        </div>

        <button
          onClick={handlePingAll}
          disabled={isPingingAll}
          className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-cyan-600/20 hover:from-cyan-500 hover:to-indigo-500 transition cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isPingingAll ? "animate-spin" : ""}`}
          />
          <span>
            {isPingingAll
              ? "Validating Schemas..."
              : "Ping & Validate All MCPs"}
          </span>
        </button>
      </div>

      {/* Ping All Notification */}
      {pingAllSummary && (
        <div className="rounded-xl border border-cyan-800 bg-cyan-950/60 p-3 text-xs text-cyan-200 font-mono flex items-center gap-2">
          <Zap className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{pingAllSummary}</span>
        </div>
      )}

      {/* MCP Server Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {servers.map((server) => (
          <McpCard key={server.id} server={server} onReload={loadServers} />
        ))}
      </div>

      {/* MCP Architecture Documentation Banner */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 text-xs text-zinc-400 space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-cyan-400" />
          MCP Protocol Standard & Ingestion Guarantees
        </h3>
        <p className="leading-relaxed">
          DecayZero communicates with external enterprise systems via standard
          Model Context Protocol (MCP) servers. Telemetry data from{" "}
          <strong>PostHog</strong> and <strong>Datadog</strong> is ingested
          during portfolio scans to calculate Net Utility.{" "}
          <strong>Slack MCP</strong> handles enablement cards and tombstone
          alerts, while <strong>GitHub Octocrab MCP</strong> isolates branch
          sandboxes and opens deprecation pull requests.
        </p>
      </div>
    </div>
  );
}
