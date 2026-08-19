// DecayZero Typed Backend API Client

export interface FeatureRecord {
  id: string;
  name: string;
  route_path: string;
  file_path: string;
  handler_symbol: string;
  language: "typescript" | "python" | "rust" | "go";
  category: "Core" | "Ignorance" | "Bloat" | "Whitelisted";
  invocations_last_60d: number;
  manual_workarounds_detected: number;
  task_completion_rate: number;
  estimated_time_saved_hrs: number;
  inference_cogs: number;
  entropy_score: number;
  verification_tax: number;
  net_utility_score: number;
  ast_inbound_refs: number;
  gateway_trace_invocations: number;
  is_ingress_route: boolean;
  status:
    | "Active"
    | "Friction_Flagged"
    | "Tombstoned"
    | "Prune_PR_Created"
    | "Archived";
  tombstone_injected_at: string | null;
  tombstone_observation_window_days: number;
  tombstone_hits_detected: number;
  pr_branch: string | null;
  pr_url: string | null;
  last_evaluated_at: string;
  created_at: string;
}

export interface WhitelistRule {
  id: string;
  pattern: string;
  reason: string;
  created_by: string;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  feature_id: string;
  action: string;
  details: string;
  actor: string;
  timestamp: string;
}

export interface McpServerRecord {
  id: string;
  name: string;
  server_type: "posthog" | "datadog" | "slack" | "github";
  endpoint_url: string;
  auth_token_preview: string | null;
  status: "connected" | "degraded" | "disconnected" | "error";
  latency_ms: number;
  schema_json: string | null;
  last_pinged_at: string;
}

export interface PolicyConfig {
  id: string;
  inactivity_threshold_days: number;
  net_utility_cutoff: number;
  autonomous_mode: "HITL_REVIEW_REQUIRED" | "AUTONOMOUS_MERGE_IF_CI_PASSES";
  require_two_phase_tombstone: boolean;
  protect_db_migrations: boolean;
  updated_at: string;
}

export interface TelemetryDataPoint {
  timestamp: string;
  invocations: number;
  friction_workarounds: number;
  p99_latency_ms: number;
  compute_cost_usd: number;
}

export interface ScanResponse {
  status: string;
  summary: {
    total_features_evaluated: number;
    core_count: number;
    ignorance_count: number;
    bloat_count: number;
    whitelisted_count: number;
    estimated_cogs_savings_usd: number;
    potential_ast_entropy_reduction: number;
  };
  ast_stats: {
    files_scanned: number;
    routes_identified: number;
    orphaned_symbols: number;
  };
}

export interface MatrixData {
  quadrants: {
    q1_core: { title: string; action: string; features: FeatureRecord[] };
    q2_ignorance: { title: string; action: string; features: FeatureRecord[] };
    q3_bloat: { title: string; action: string; features: FeatureRecord[] };
    q4_whitelisted: {
      title: string;
      action: string;
      features: FeatureRecord[];
    };
  };
  total_count: number;
  all_features: FeatureRecord[];
}

const BACKEND_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8088";

async function fetchJson<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const url = `${BACKEND_BASE}${endpoint}`;
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });
    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(
        `API Error [${res.status}]: ${errorText || res.statusText}`,
      );
    }
    return res.json();
  } catch (err: any) {
    console.error(`Failed request to ${url}:`, err);
    throw err;
  }
}

export const api = {
  // Health
  getHealth: () =>
    fetchJson<{ status: string; service: string; version: string }>(
      "/api/health",
    ),

  // Scan
  triggerScan: (repo_path?: string) =>
    fetchJson<ScanResponse>("/api/scan", {
      method: "POST",
      body: JSON.stringify({ repo_path }),
    }),

  // Features & Matrix
  getFeatures: (params?: {
    category?: string;
    status?: string;
    language?: string;
  }) => {
    const query = new URLSearchParams(params as any).toString();
    return fetchJson<FeatureRecord[]>(
      `/api/features${query ? `?${query}` : ""}`,
    );
  },
  getFeature: (id: string) => fetchJson<FeatureRecord>(`/api/features/${id}`),
  getMatrix: () => fetchJson<MatrixData>("/api/matrix"),

  // Actions
  dispatchNudge: (id: string) =>
    fetchJson<any>(`/api/features/${id}/nudge`, { method: "POST" }),
  stagePrune: (id: string, is_tombstone = true) =>
    fetchJson<any>(`/api/features/${id}/stage-prune`, {
      method: "POST",
      body: JSON.stringify({ is_tombstone }),
    }),
  simulateTombstoneHit: (id: string, caller_info?: string) =>
    fetchJson<any>(`/api/features/${id}/simulate-410-hit`, {
      method: "POST",
      body: JSON.stringify({ caller_info }),
    }),
  quickWhitelist: (id: string) =>
    fetchJson<any>(`/api/features/${id}/whitelist`, { method: "POST" }),

  // Whitelist Rules
  getWhitelist: () => fetchJson<WhitelistRule[]>("/api/whitelist"),
  addWhitelistRule: (rule: {
    pattern: string;
    reason: string;
    created_by: string;
  }) =>
    fetchJson<WhitelistRule>("/api/whitelist", {
      method: "POST",
      body: JSON.stringify(rule),
    }),
  deleteWhitelistRule: (id: string) =>
    fetchJson<{ deleted: number }>(`/api/whitelist/${id}`, {
      method: "DELETE",
    }),

  // Policies
  getPolicies: () => fetchJson<PolicyConfig>("/api/policies"),
  updatePolicies: (policy: PolicyConfig) =>
    fetchJson<PolicyConfig>("/api/policies", {
      method: "POST",
      body: JSON.stringify(policy),
    }),

  // MCP Hub
  getMcpServers: () => fetchJson<McpServerRecord[]>("/api/mcp/servers"),
  pingMcpServer: (server_id: string) =>
    fetchJson<any>("/api/mcp/ping", {
      method: "POST",
      body: JSON.stringify({ server_id }),
    }),

  // Audit Logs & Telemetry
  getAuditLogs: () => fetchJson<AuditLogEntry[]>("/api/audit"),
  getTimeseries: () =>
    fetchJson<TelemetryDataPoint[]>("/api/telemetry/timeseries"),
};
