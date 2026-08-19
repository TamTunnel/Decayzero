-- DecayZero Enterprise Database Schema
-- Embedded SQLite / LibSQL

CREATE TABLE IF NOT EXISTS features (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    route_path TEXT NOT NULL,
    file_path TEXT NOT NULL,
    handler_symbol TEXT NOT NULL,
    language TEXT NOT NULL CHECK(language IN ('typescript', 'python', 'rust', 'go')),
    category TEXT CHECK(category IN ('Core', 'Ignorance', 'Bloat', 'Whitelisted')) DEFAULT 'Core',
    invocations_last_60d INTEGER DEFAULT 0,
    manual_workarounds_detected INTEGER DEFAULT 0,
    task_completion_rate REAL DEFAULT 0.85,
    estimated_time_saved_hrs REAL DEFAULT 2.5,
    inference_cogs REAL DEFAULT 0.08,
    entropy_score REAL DEFAULT 1.2,
    verification_tax REAL DEFAULT 0.4,
    net_utility_score REAL DEFAULT 1.0,
    ast_inbound_refs INTEGER DEFAULT 0,
    gateway_trace_invocations INTEGER DEFAULT 0,
    is_ingress_route BOOLEAN DEFAULT 0,
    status TEXT CHECK(status IN ('Active', 'Friction_Flagged', 'Tombstoned', 'Prune_PR_Created', 'Archived')) DEFAULT 'Active',
    tombstone_injected_at TIMESTAMP,
    tombstone_observation_window_days INTEGER DEFAULT 14,
    tombstone_hits_detected INTEGER DEFAULT 0,
    pr_branch TEXT,
    pr_url TEXT,
    last_evaluated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_features_category ON features(category);
CREATE INDEX IF NOT EXISTS idx_features_status ON features(status);
CREATE INDEX IF NOT EXISTS idx_features_route ON features(route_path);

CREATE TABLE IF NOT EXISTS whitelist_rules (
    id TEXT PRIMARY KEY,
    pattern TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_by TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_log (
    id TEXT PRIMARY KEY,
    feature_id TEXT NOT NULL,
    action TEXT NOT NULL, -- 'NUDGE_SENT', 'PR_OPENED', 'WHITELISTED', 'SCAN_COMPLETED', 'TOMBSTONED', 'REVERTED_TO_ACTIVE', 'POLICY_UPDATED'
    details TEXT NOT NULL,
    actor TEXT DEFAULT 'DecayZero-Daemon',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_log(timestamp DESC);

CREATE TABLE IF NOT EXISTS mcp_servers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    server_type TEXT NOT NULL, -- 'posthog', 'datadog', 'slack', 'github'
    endpoint_url TEXT NOT NULL,
    auth_token_preview TEXT,
    status TEXT CHECK(status IN ('connected', 'degraded', 'disconnected', 'error')) DEFAULT 'connected',
    latency_ms INTEGER DEFAULT 15,
    schema_json TEXT,
    last_pinged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS policy_config (
    id TEXT PRIMARY KEY DEFAULT 'default',
    inactivity_threshold_days INTEGER DEFAULT 60,
    net_utility_cutoff REAL DEFAULT 1.5,
    autonomous_mode TEXT CHECK(autonomous_mode IN ('HITL_REVIEW_REQUIRED', 'AUTONOMOUS_MERGE_IF_CI_PASSES')) DEFAULT 'HITL_REVIEW_REQUIRED',
    require_two_phase_tombstone BOOLEAN DEFAULT 1,
    protect_db_migrations BOOLEAN DEFAULT 1,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
