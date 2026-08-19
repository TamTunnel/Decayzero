-- Seeds for DecayZero Portfolio Governance

-- 1. Policy Config
INSERT OR REPLACE INTO policy_config (id, inactivity_threshold_days, net_utility_cutoff, autonomous_mode, require_two_phase_tombstone, protect_db_migrations)
VALUES ('default', 60, 1.5, 'HITL_REVIEW_REQUIRED', 1, 1);

-- 2. Whitelist Rules
INSERT OR REPLACE INTO whitelist_rules (id, pattern, reason, created_by, created_at)
VALUES 
('wl-1', 'cron/annual-tax-close/*', 'Critical statutory fiscal year-end closing routine (runs annually in Q4)', 'security-compliance@enterprise.io', '2026-01-10 10:00:00'),
('wl-2', 'api/dr/failover/*', 'Disaster recovery automated multi-region failover switch', 'sre-leads@enterprise.io', '2026-02-01 14:30:00'),
('wl-3', 'compliance/gdpr/*', 'Mandatory GDPR/CCPA DSAR data purge and compliance exports', 'legal-tech@enterprise.io', '2026-02-15 09:15:00');

-- 3. MCP Servers
INSERT OR REPLACE INTO mcp_servers (id, name, server_type, endpoint_url, auth_token_preview, status, latency_ms, schema_json, last_pinged_at)
VALUES 
('mcp-ph', 'PostHog Analytics MCP', 'posthog', 'https://us.posthog.mcp.enterprise.internal/v1', 'ph_live_•••••••9a4', 'connected', 14, '{"version":"2024-11-05","tools":[{"name":"query_funnel_friction","description":"Analyze drop-off and manual workarounds"},{"name":"get_cohort_events","description":"Extract user-level event streams"}]}', CURRENT_TIMESTAMP),
('mcp-dd', 'Datadog APM / OTel MCP', 'datadog', 'https://api.datadoghq.mcp.enterprise.internal/v2', 'dd_app_•••••••7c2', 'connected', 19, '{"version":"2024-11-05","tools":[{"name":"get_service_invocations","description":"Query 60-day invocation counters"},{"name":"get_p99_latency_cogs","description":"Fetch CPU/Memory and LLM inference cost telemetry"}]}', CURRENT_TIMESTAMP),
('mcp-sl', 'Slack Governance MCP', 'slack', 'https://slack.com/api/mcp.enterprise', 'xoxb-•••••••3b1', 'connected', 28, '{"version":"2024-11-05","tools":[{"name":"send_enablement_nudge","description":"Post contextual rich card to channel with CTA"},{"name":"dispatch_tombstone_alert","description":"Alert engineering on unexpected 410 hits"}]}', CURRENT_TIMESTAMP),
('mcp-gh', 'GitHub Octocrab MCP', 'github', 'https://api.github.com/mcp/enterprise-org', 'ghp_•••••••e8f', 'connected', 42, '{"version":"2024-11-05","tools":[{"name":"create_sandboxed_branch","description":"Create decayzero/prune-* branch"},{"name":"open_deprecation_pr","description":"Submit PR with AST diff and telemetry justification"}]}', CURRENT_TIMESTAMP);

-- 4. Features Registry
INSERT OR REPLACE INTO features (
    id, name, route_path, file_path, handler_symbol, language, category, 
    invocations_last_60d, manual_workarounds_detected, task_completion_rate, 
    estimated_time_saved_hrs, inference_cogs, entropy_score, verification_tax, 
    net_utility_score, ast_inbound_refs, gateway_trace_invocations, is_ingress_route, 
    status, tombstone_injected_at, tombstone_observation_window_days, tombstone_hits_detected, 
    pr_branch, pr_url, last_evaluated_at
) VALUES 
-- Quadrant I: Core Value
('feat-core-1', 'Auth v2 Session Verification', '/api/auth/v2/session', 'apps/core-api/src/auth/session.ts', 'verifySessionToken', 'typescript', 'Core',
 1420000, 0, 0.99, 4.5, 0.01, 0.2, 0.1, 9.45, 48, 1420000, 1, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

('feat-core-2', 'Stripe Billing Checkout Hub', '/api/billing/checkout/stripe', 'apps/core-api/src/billing/checkout.ts', 'createCheckoutSession', 'typescript', 'Core',
 89200, 2, 0.98, 6.0, 0.02, 0.3, 0.15, 9.18, 22, 89200, 1, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

('feat-core-3', 'Vector Semantic Search Engine', '/api/v2/vector/search', 'services/search-py/api/search.py', 'handle_semantic_query', 'python', 'Core',
 450000, 15, 0.92, 3.2, 0.12, 0.4, 0.2, 7.85, 34, 450000, 1, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

-- Quadrant II: Ignorance / Discovery Friction (Low usage, high manual workarounds)
('feat-ign-1', 'Automated Bulk CSV Exporter', '/api/v1/bulk-csv-exporter', 'apps/core-api/src/export/bulk_csv.ts', 'exportBulkDataset', 'typescript', 'Ignorance',
 12, 842, 0.94, 5.0, 0.04, 0.5, 0.3, 4.80, 4, 12, 1, 'Friction_Flagged', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

('feat-ign-2', 'Multi-Touch Funnel Builder', '/api/analytics/funnel-builder', 'services/analytics-rs/src/funnel.rs', 'build_conversion_funnel', 'rust', 'Ignorance',
 4, 610, 0.90, 4.2, 0.06, 0.4, 0.2, 5.20, 2, 4, 1, 'Friction_Flagged', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

('feat-ign-3', 'Auto Ledger Reconciliation', '/api/v1/auto-reconcile', 'apps/core-api/src/finance/reconcile.ts', 'reconcileAccountsBatch', 'typescript', 'Ignorance',
 8, 430, 0.88, 3.8, 0.05, 0.45, 0.25, 3.90, 3, 8, 1, 'Friction_Flagged', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

-- Quadrant III: True Bloat (Low usage, zero AST references, zero dynamic traces)
('feat-bloat-1', 'Legacy XML Sync Gateway', '/api/legacy/v0/xml-sync', 'apps/core-api/src/legacy/xml_sync.ts', 'syncXmlFeed', 'typescript', 'Bloat',
 0, 0, 0.10, 0.2, 0.35, 2.8, 0.9, 0.12, 0, 0, 0, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

('feat-bloat-2', 'Experimental Crypto Ledger Sync', '/api/experimental/crypto-ledger', 'services/ledger-py/api/crypto.py', 'sync_crypto_blocks', 'python', 'Bloat',
 0, 0, 0.05, 0.1, 0.42, 3.2, 1.2, 0.05, 0, 0, 0, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

('feat-bloat-3', 'SOAP Legacy Protocol Relay', '/api/deprecated/soap-relay', 'services/relay-rs/src/soap.rs', 'handle_soap_envelope', 'rust', 'Bloat',
 0, 0, 0.08, 0.15, 0.25, 2.4, 0.8, 0.08, 0, 0, 0, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

('feat-bloat-4', 'Beta WebRTC P2P Streamer', '/api/v1/beta-webrtc-stream', 'apps/core-api/src/media/webrtc.ts', 'initiateP2pSession', 'typescript', 'Bloat',
 0, 0, 0.12, 0.3, 0.20, 2.1, 0.7, 0.18, 0, 0, 0, 'Tombstoned', '2026-07-20 08:00:00', 14, 0, 'decayzero/prune-beta-webrtc', 'https://github.com/enterprise-org/core-repo/pull/842', CURRENT_TIMESTAMP),

-- Quadrant IV: Whitelisted / Compliance / Annual Routines
('feat-wl-1', 'Annual Tax Close Engine', 'cron/annual-tax-close/*', 'services/tax-py/jobs/annual_close.py', 'execute_annual_tax_close', 'python', 'Whitelisted',
 1, 0, 1.0, 40.0, 0.02, 0.1, 0.1, 9.80, 1, 1, 0, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

('feat-wl-2', 'Disaster Recovery Failover Router', 'api/dr/failover/*', 'services/infra-rs/src/failover.rs', 'trigger_failover_routing', 'rust', 'Whitelisted',
 0, 0, 1.0, 50.0, 0.01, 0.1, 0.05, 9.90, 0, 0, 1, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

('feat-wl-3', 'GDPR DSAR Compliance Purge', 'compliance/gdpr/*', 'apps/core-api/src/compliance/dsar.ts', 'purgeSubjectData', 'typescript', 'Whitelisted',
 2, 0, 0.99, 12.0, 0.03, 0.2, 0.1, 8.50, 2, 2, 1, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP);

-- 5. Audit Log Seed Records
INSERT OR REPLACE INTO audit_log (id, feature_id, action, details, actor, timestamp)
VALUES 
('log-1', 'feat-bloat-4', 'TOMBSTONED', 'Phase 1 Tombstone injected: replaced handler with HTTP 410 Gone log-and-alert shim. Observation window: 14 days.', 'DecayZero-Daemon', '2026-07-20 08:00:00'),
('log-2', 'feat-bloat-4', 'PR_OPENED', 'Deterministic static verification passed (tsc --noEmit: OK, jest: OK). Created branch decayzero/prune-beta-webrtc and PR #842.', 'DecayZero-Daemon', '2026-08-04 09:12:00'),
('log-3', 'feat-ign-1', 'NUDGE_SENT', 'Slack enablement nudge dispatched to #operations-growth targeting 842 users performing manual CSV workarounds.', 'DecayZero-HITL', '2026-08-15 11:30:00'),
('log-4', 'feat-wl-1', 'WHITELISTED', 'Matched whitelist pattern "cron/annual-tax-close/*". Feature protected from automated deprecation.', 'DecayZero-Daemon', '2026-08-16 14:00:00');
