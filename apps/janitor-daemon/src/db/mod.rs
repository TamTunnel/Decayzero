use rusqlite::{params, Connection, Result};
use serde::{Deserialize, Serialize};
use std::path::Path;
use std::sync::{Arc, Mutex};
use tracing::{error, info};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FeatureRecord {
    pub id: String,
    pub name: String,
    pub route_path: String,
    pub file_path: String,
    pub handler_symbol: String,
    pub language: String,
    pub category: String, // 'Core', 'Ignorance', 'Bloat', 'Whitelisted'
    pub invocations_last_60d: i64,
    pub manual_workarounds_detected: i64,
    pub task_completion_rate: f64,
    pub estimated_time_saved_hrs: f64,
    pub inference_cogs: f64,
    pub entropy_score: f64,
    pub verification_tax: f64,
    pub net_utility_score: f64,
    pub ast_inbound_refs: i64,
    pub gateway_trace_invocations: i64,
    pub is_ingress_route: bool,
    pub status: String, // 'Active', 'Friction_Flagged', 'Tombstoned', 'Prune_PR_Created', 'Archived'
    pub tombstone_injected_at: Option<String>,
    pub tombstone_observation_window_days: i64,
    pub tombstone_hits_detected: i64,
    pub pr_branch: Option<String>,
    pub pr_url: Option<String>,
    pub last_evaluated_at: String,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WhitelistRule {
    #[serde(default)]
    pub id: String,
    pub pattern: String,
    pub reason: String,
    #[serde(default = "default_created_by")]
    pub created_by: String,
    #[serde(default)]
    pub created_at: String,
}

fn default_created_by() -> String {
    "hitl-operator@enterprise.io".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuditLogEntry {
    pub id: String,
    pub feature_id: String,
    pub action: String,
    pub details: String,
    pub actor: String,
    pub timestamp: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct McpServerRecord {
    pub id: String,
    pub name: String,
    pub server_type: String,
    pub endpoint_url: String,
    pub auth_token_preview: Option<String>,
    pub status: String,
    pub latency_ms: i64,
    pub schema_json: Option<String>,
    pub last_pinged_at: String,
}

fn default_policy_id() -> String {
    "default".to_string()
}
fn default_autonomous_mode() -> String {
    "HITL_REVIEW_REQUIRED".to_string()
}
fn default_true() -> bool {
    true
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PolicyConfig {
    #[serde(default = "default_policy_id")]
    pub id: String,
    pub inactivity_threshold_days: i64,
    pub net_utility_cutoff: f64,
    #[serde(default = "default_autonomous_mode")]
    pub autonomous_mode: String,
    #[serde(default = "default_true")]
    pub require_two_phase_tombstone: bool,
    #[serde(default = "default_true")]
    pub protect_db_migrations: bool,
    #[serde(default)]
    pub updated_at: String,
}

#[derive(Clone)]
pub struct Database {
    conn: Arc<Mutex<Connection>>,
}

impl Database {
    pub fn new<P: AsRef<Path>>(db_path: P) -> Result<Self> {
        let path = db_path.as_ref();
        if let Some(parent) = path.parent() {
            let _ = std::fs::create_dir_all(parent);
        }
        let conn = Connection::open(path)?;
        let db = Database {
            conn: Arc::new(Mutex::new(conn)),
        };
        db.init_schema()?;
        Ok(db)
    }

    pub fn new_in_memory() -> Result<Self> {
        let conn = Connection::open_in_memory()?;
        let db = Database {
            conn: Arc::new(Mutex::new(conn)),
        };
        db.init_schema()?;
        Ok(db)
    }

    fn init_schema(&self) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        
        // Execute schema statements
        conn.execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS features (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                route_path TEXT NOT NULL,
                file_path TEXT NOT NULL,
                handler_symbol TEXT NOT NULL,
                language TEXT NOT NULL,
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
                action TEXT NOT NULL,
                details TEXT NOT NULL,
                actor TEXT DEFAULT 'DecayZero-Daemon',
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS mcp_servers (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                server_type TEXT NOT NULL,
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
            "#
        )?;

        // Check if features table is empty, seed initial data
        let mut count_stmt = conn.prepare("SELECT COUNT(*) FROM features")?;
        let count: i64 = count_stmt.query_row([], |r| r.get(0))?;
        if count == 0 {
            info!("Database features table is empty, loading default seeds...");
            self.seed_defaults(&conn)?;
        }

        Ok(())
    }

    fn seed_defaults(&self, conn: &Connection) -> Result<()> {
        conn.execute_batch(
            r#"
            INSERT OR REPLACE INTO policy_config (id, inactivity_threshold_days, net_utility_cutoff, autonomous_mode, require_two_phase_tombstone, protect_db_migrations)
            VALUES ('default', 60, 1.5, 'HITL_REVIEW_REQUIRED', 1, 1);

            INSERT OR REPLACE INTO whitelist_rules (id, pattern, reason, created_by, created_at)
            VALUES 
            ('wl-1', 'cron/annual-tax-close/*', 'Critical statutory fiscal year-end closing routine (runs annually in Q4)', 'security-compliance@enterprise.io', '2026-01-10 10:00:00'),
            ('wl-2', 'api/dr/failover/*', 'Disaster recovery automated multi-region failover switch', 'sre-leads@enterprise.io', '2026-02-01 14:30:00'),
            ('wl-3', 'compliance/gdpr/*', 'Mandatory GDPR/CCPA DSAR data purge and compliance exports', 'legal-tech@enterprise.io', '2026-02-15 09:15:00');

            INSERT OR REPLACE INTO mcp_servers (id, name, server_type, endpoint_url, auth_token_preview, status, latency_ms, schema_json, last_pinged_at)
            VALUES 
            ('mcp-ph', 'PostHog Analytics MCP', 'posthog', 'https://us.posthog.mcp.enterprise.internal/v1', 'ph_live_•••••••9a4', 'connected', 14, '{"version":"2024-11-05","tools":[{"name":"query_funnel_friction","description":"Analyze drop-off and manual workarounds"},{"name":"get_cohort_events","description":"Extract user-level event streams"}]}', CURRENT_TIMESTAMP),
            ('mcp-dd', 'Datadog APM / OTel MCP', 'datadog', 'https://api.datadoghq.mcp.enterprise.internal/v2', 'dd_app_•••••••7c2', 'connected', 19, '{"version":"2024-11-05","tools":[{"name":"get_service_invocations","description":"Query 60-day invocation counters"},{"name":"get_p99_latency_cogs","description":"Fetch CPU/Memory and LLM inference cost telemetry"}]}', CURRENT_TIMESTAMP),
            ('mcp-sl', 'Slack Governance MCP', 'slack', 'https://slack.com/api/mcp.enterprise', 'xoxb-•••••••3b1', 'connected', 28, '{"version":"2024-11-05","tools":[{"name":"send_enablement_nudge","description":"Post contextual rich card to channel with CTA"},{"name":"dispatch_tombstone_alert","description":"Alert engineering on unexpected 410 hits"}]}', CURRENT_TIMESTAMP),
            ('mcp-gh', 'GitHub Octocrab MCP', 'github', 'https://api.github.com/mcp/enterprise-org', 'ghp_•••••••e8f', 'connected', 42, '{"version":"2024-11-05","tools":[{"name":"create_sandboxed_branch","description":"Create decayzero/prune-* branch"},{"name":"open_deprecation_pr","description":"Submit PR with AST diff and telemetry justification"}]}', CURRENT_TIMESTAMP);

            INSERT OR REPLACE INTO features (
                id, name, route_path, file_path, handler_symbol, language, category, 
                invocations_last_60d, manual_workarounds_detected, task_completion_rate, 
                estimated_time_saved_hrs, inference_cogs, entropy_score, verification_tax, 
                net_utility_score, ast_inbound_refs, gateway_trace_invocations, is_ingress_route, 
                status, tombstone_injected_at, tombstone_observation_window_days, tombstone_hits_detected, 
                pr_branch, pr_url, last_evaluated_at
            ) VALUES 
            ('feat-core-1', 'Auth v2 Session Verification', '/api/auth/v2/session', 'apps/core-api/src/auth/session.ts', 'verifySessionToken', 'typescript', 'Core',
             1420000, 0, 0.99, 4.5, 0.01, 0.2, 0.1, 9.45, 48, 1420000, 1, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-core-2', 'Stripe Billing Checkout Hub', '/api/billing/checkout/stripe', 'apps/core-api/src/billing/checkout.ts', 'createCheckoutSession', 'typescript', 'Core',
             89200, 2, 0.98, 6.0, 0.02, 0.3, 0.15, 9.18, 22, 89200, 1, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-core-3', 'Vector Semantic Search Engine', '/api/v2/vector/search', 'services/search-py/api/search.py', 'handle_semantic_query', 'python', 'Core',
             450000, 15, 0.92, 3.2, 0.12, 0.4, 0.2, 7.85, 34, 450000, 1, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-ign-1', 'Automated Bulk CSV Exporter', '/api/v1/bulk-csv-exporter', 'apps/core-api/src/export/bulk_csv.ts', 'exportBulkDataset', 'typescript', 'Ignorance',
             12, 842, 0.94, 5.0, 0.04, 0.5, 0.3, 4.80, 4, 12, 1, 'Friction_Flagged', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-ign-2', 'Multi-Touch Funnel Builder', '/api/analytics/funnel-builder', 'services/analytics-rs/src/funnel.rs', 'build_conversion_funnel', 'rust', 'Ignorance',
             4, 610, 0.90, 4.2, 0.06, 0.4, 0.2, 5.20, 2, 4, 1, 'Friction_Flagged', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-ign-3', 'Auto Ledger Reconciliation', '/api/v1/auto-reconcile', 'apps/core-api/src/finance/reconcile.ts', 'reconcileAccountsBatch', 'typescript', 'Ignorance',
             8, 430, 0.88, 3.8, 0.05, 0.45, 0.25, 3.90, 3, 8, 1, 'Friction_Flagged', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-bloat-1', 'Legacy XML Sync Gateway', '/api/legacy/v0/xml-sync', 'apps/core-api/src/legacy/xml_sync.ts', 'syncXmlFeed', 'typescript', 'Bloat',
             0, 0, 0.10, 0.2, 0.35, 2.8, 0.9, 0.12, 0, 0, 0, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-bloat-2', 'Experimental Crypto Ledger Sync', '/api/experimental/crypto-ledger', 'services/ledger-py/api/crypto.py', 'sync_crypto_blocks', 'python', 'Bloat',
             0, 0, 0.05, 0.1, 0.42, 3.2, 1.2, 0.05, 0, 0, 0, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-bloat-3', 'SOAP Legacy Protocol Relay', '/api/deprecated/soap-relay', 'services/relay-rs/src/soap.rs', 'handle_soap_envelope', 'rust', 'Bloat',
             0, 0, 0.08, 0.15, 0.25, 2.4, 0.8, 0.08, 0, 0, 0, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-bloat-4', 'Beta WebRTC P2P Streamer', '/api/v1/beta-webrtc-stream', 'apps/core-api/src/media/webrtc.ts', 'initiateP2pSession', 'typescript', 'Bloat',
             0, 0, 0.12, 0.3, 0.20, 2.1, 0.7, 0.18, 0, 0, 0, 'Tombstoned', '2026-07-20 08:00:00', 14, 0, 'decayzero/prune-beta-webrtc', 'https://github.com/enterprise-org/core-repo/pull/842', CURRENT_TIMESTAMP),

            ('feat-wl-1', 'Annual Tax Close Engine', 'cron/annual-tax-close/*', 'services/tax-py/jobs/annual_close.py', 'execute_annual_tax_close', 'python', 'Whitelisted',
             1, 0, 1.0, 40.0, 0.02, 0.1, 0.1, 9.80, 1, 1, 0, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-wl-2', 'Disaster Recovery Failover Router', 'api/dr/failover/*', 'services/infra-rs/src/failover.rs', 'trigger_failover_routing', 'rust', 'Whitelisted',
             0, 0, 1.0, 50.0, 0.01, 0.1, 0.05, 9.90, 0, 0, 1, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP),

            ('feat-wl-3', 'GDPR DSAR Compliance Purge', 'compliance/gdpr/*', 'apps/core-api/src/compliance/dsar.ts', 'purgeSubjectData', 'typescript', 'Whitelisted',
             2, 0, 0.99, 12.0, 0.03, 0.2, 0.1, 8.50, 2, 2, 1, 'Active', NULL, 14, 0, NULL, NULL, CURRENT_TIMESTAMP);

            INSERT OR REPLACE INTO audit_log (id, feature_id, action, details, actor, timestamp)
            VALUES 
            ('log-1', 'feat-bloat-4', 'TOMBSTONED', 'Phase 1 Tombstone injected: replaced handler with HTTP 410 Gone log-and-alert shim. Observation window: 14 days.', 'DecayZero-Daemon', '2026-07-20 08:00:00'),
            ('log-2', 'feat-bloat-4', 'PR_OPENED', 'Deterministic static verification passed (tsc --noEmit: OK). Created branch decayzero/prune-beta-webrtc and PR #842.', 'DecayZero-Daemon', '2026-08-04 09:12:00'),
            ('log-3', 'feat-ign-1', 'NUDGE_SENT', 'Slack enablement nudge dispatched to #operations-growth targeting 842 users performing manual CSV workarounds.', 'DecayZero-HITL', '2026-08-15 11:30:00'),
            ('log-4', 'feat-wl-1', 'WHITELISTED', 'Matched whitelist pattern "cron/annual-tax-close/*". Feature protected from automated deprecation.', 'DecayZero-Daemon', '2026-08-16 14:00:00');
            "#
        )?;
        Ok(())
    }

    pub fn get_features(&self) -> Result<Vec<FeatureRecord>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            r#"
            SELECT id, name, route_path, file_path, handler_symbol, language, category,
                   invocations_last_60d, manual_workarounds_detected, task_completion_rate,
                   estimated_time_saved_hrs, inference_cogs, entropy_score, verification_tax,
                   net_utility_score, ast_inbound_refs, gateway_trace_invocations, is_ingress_route,
                   status, tombstone_injected_at, tombstone_observation_window_days,
                   tombstone_hits_detected, pr_branch, pr_url, last_evaluated_at, created_at
            FROM features
            ORDER BY net_utility_score DESC
            "#
        )?;

        let rows = stmt.query_map([], |r| {
            Ok(FeatureRecord {
                id: r.get(0)?,
                name: r.get(1)?,
                route_path: r.get(2)?,
                file_path: r.get(3)?,
                handler_symbol: r.get(4)?,
                language: r.get(5)?,
                category: r.get(6)?,
                invocations_last_60d: r.get(7)?,
                manual_workarounds_detected: r.get(8)?,
                task_completion_rate: r.get(9)?,
                estimated_time_saved_hrs: r.get(10)?,
                inference_cogs: r.get(11)?,
                entropy_score: r.get(12)?,
                verification_tax: r.get(13)?,
                net_utility_score: r.get(14)?,
                ast_inbound_refs: r.get(15)?,
                gateway_trace_invocations: r.get(16)?,
                is_ingress_route: r.get(17)?,
                status: r.get(18)?,
                tombstone_injected_at: r.get(19)?,
                tombstone_observation_window_days: r.get(20)?,
                tombstone_hits_detected: r.get(21)?,
                pr_branch: r.get(22)?,
                pr_url: r.get(23)?,
                last_evaluated_at: r.get(24)?,
                created_at: r.get(25)?,
            })
        })?;

        let mut list = Vec::new();
        for row in rows {
            list.push(row?);
        }
        Ok(list)
    }

    pub fn get_feature(&self, id: &str) -> Result<Option<FeatureRecord>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            r#"
            SELECT id, name, route_path, file_path, handler_symbol, language, category,
                   invocations_last_60d, manual_workarounds_detected, task_completion_rate,
                   estimated_time_saved_hrs, inference_cogs, entropy_score, verification_tax,
                   net_utility_score, ast_inbound_refs, gateway_trace_invocations, is_ingress_route,
                   status, tombstone_injected_at, tombstone_observation_window_days,
                   tombstone_hits_detected, pr_branch, pr_url, last_evaluated_at, created_at
            FROM features
            WHERE id = ?1
            "#
        )?;

        let mut rows = stmt.query_map([id], |r| {
            Ok(FeatureRecord {
                id: r.get(0)?,
                name: r.get(1)?,
                route_path: r.get(2)?,
                file_path: r.get(3)?,
                handler_symbol: r.get(4)?,
                language: r.get(5)?,
                category: r.get(6)?,
                invocations_last_60d: r.get(7)?,
                manual_workarounds_detected: r.get(8)?,
                task_completion_rate: r.get(9)?,
                estimated_time_saved_hrs: r.get(10)?,
                inference_cogs: r.get(11)?,
                entropy_score: r.get(12)?,
                verification_tax: r.get(13)?,
                net_utility_score: r.get(14)?,
                ast_inbound_refs: r.get(15)?,
                gateway_trace_invocations: r.get(16)?,
                is_ingress_route: r.get(17)?,
                status: r.get(18)?,
                tombstone_injected_at: r.get(19)?,
                tombstone_observation_window_days: r.get(20)?,
                tombstone_hits_detected: r.get(21)?,
                pr_branch: r.get(22)?,
                pr_url: r.get(23)?,
                last_evaluated_at: r.get(24)?,
                created_at: r.get(25)?,
            })
        })?;

        if let Some(row) = rows.next() {
            Ok(Some(row?))
        } else {
            Ok(None)
        }
    }

    pub fn upsert_feature(&self, f: &FeatureRecord) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            r#"
            INSERT INTO features (
                id, name, route_path, file_path, handler_symbol, language, category,
                invocations_last_60d, manual_workarounds_detected, task_completion_rate,
                estimated_time_saved_hrs, inference_cogs, entropy_score, verification_tax,
                net_utility_score, ast_inbound_refs, gateway_trace_invocations, is_ingress_route,
                status, tombstone_injected_at, tombstone_observation_window_days,
                tombstone_hits_detected, pr_branch, pr_url, last_evaluated_at
            ) VALUES (
                ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17, ?18, ?19, ?20, ?21, ?22, ?23, ?24, CURRENT_TIMESTAMP
            ) ON CONFLICT(id) DO UPDATE SET
                name = excluded.name,
                route_path = excluded.route_path,
                file_path = excluded.file_path,
                handler_symbol = excluded.handler_symbol,
                language = excluded.language,
                category = excluded.category,
                invocations_last_60d = excluded.invocations_last_60d,
                manual_workarounds_detected = excluded.manual_workarounds_detected,
                task_completion_rate = excluded.task_completion_rate,
                estimated_time_saved_hrs = excluded.estimated_time_saved_hrs,
                inference_cogs = excluded.inference_cogs,
                entropy_score = excluded.entropy_score,
                verification_tax = excluded.verification_tax,
                net_utility_score = excluded.net_utility_score,
                ast_inbound_refs = excluded.ast_inbound_refs,
                gateway_trace_invocations = excluded.gateway_trace_invocations,
                is_ingress_route = excluded.is_ingress_route,
                status = excluded.status,
                tombstone_injected_at = excluded.tombstone_injected_at,
                tombstone_observation_window_days = excluded.tombstone_observation_window_days,
                tombstone_hits_detected = excluded.tombstone_hits_detected,
                pr_branch = excluded.pr_branch,
                pr_url = excluded.pr_url,
                last_evaluated_at = CURRENT_TIMESTAMP
            "#,
            params![
                f.id, f.name, f.route_path, f.file_path, f.handler_symbol, f.language, f.category,
                f.invocations_last_60d, f.manual_workarounds_detected, f.task_completion_rate,
                f.estimated_time_saved_hrs, f.inference_cogs, f.entropy_score, f.verification_tax,
                f.net_utility_score, f.ast_inbound_refs, f.gateway_trace_invocations, f.is_ingress_route,
                f.status, f.tombstone_injected_at, f.tombstone_observation_window_days,
                f.tombstone_hits_detected, f.pr_branch, f.pr_url
            ],
        )?;
        Ok(())
    }

    pub fn update_feature_status(&self, id: &str, status: &str, pr_branch: Option<&str>, pr_url: Option<&str>) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            r#"
            UPDATE features 
            SET status = ?1, pr_branch = ?2, pr_url = ?3, last_evaluated_at = CURRENT_TIMESTAMP
            WHERE id = ?4
            "#,
            params![status, pr_branch, pr_url, id],
        )?;
        Ok(())
    }

    pub fn tombstone_feature(&self, id: &str, window_days: i64) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            r#"
            UPDATE features
            SET status = 'Tombstoned',
                tombstone_injected_at = CURRENT_TIMESTAMP,
                tombstone_observation_window_days = ?1,
                tombstone_hits_detected = 0,
                last_evaluated_at = CURRENT_TIMESTAMP
            WHERE id = ?2
            "#,
            params![window_days, id],
        )?;
        Ok(())
    }

    pub fn handle_tombstone_hit(&self, id: &str, caller_info: &str) -> Result<bool> {
        let conn = self.conn.lock().unwrap();
        // Increment hits and auto-revert to Active if traffic arrives
        conn.execute(
            r#"
            UPDATE features
            SET tombstone_hits_detected = tombstone_hits_detected + 1,
                status = 'Active',
                category = 'Core',
                last_evaluated_at = CURRENT_TIMESTAMP
            WHERE id = ?1
            "#,
            params![id],
        )?;

        // Log rollback event in audit log
        let log_id = format!("log-{}", uuid::Uuid::new_v4());
        let details = format!(
            "CRITICAL ALERT: Unexpected HTTP 410 traffic hit detected on tombstoned feature. Caller: {}. Auto-reverted state to Active to prevent production outage.",
            caller_info
        );
        conn.execute(
            r#"
            INSERT INTO audit_log (id, feature_id, action, details, actor, timestamp)
            VALUES (?1, ?2, 'REVERTED_TO_ACTIVE', ?3, 'DecayZero-Guardrail', CURRENT_TIMESTAMP)
            "#,
            params![log_id, id, details],
        )?;

        Ok(true)
    }

    pub fn get_whitelist_rules(&self) -> Result<Vec<WhitelistRule>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT id, pattern, reason, created_by, created_at FROM whitelist_rules ORDER BY created_at DESC")?;
        let rows = stmt.query_map([], |r| {
            Ok(WhitelistRule {
                id: r.get(0)?,
                pattern: r.get(1)?,
                reason: r.get(2)?,
                created_by: r.get(3)?,
                created_at: r.get(4)?,
            })
        })?;
        let mut list = Vec::new();
        for r in rows {
            list.push(r?);
        }
        Ok(list)
    }

    pub fn add_whitelist_rule(&self, rule: &WhitelistRule) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO whitelist_rules (id, pattern, reason, created_by, created_at) VALUES (?1, ?2, ?3, ?4, CURRENT_TIMESTAMP)",
            params![rule.id, rule.pattern, rule.reason, rule.created_by],
        )?;
        Ok(())
    }

    pub fn delete_whitelist_rule(&self, id: &str) -> Result<usize> {
        let conn = self.conn.lock().unwrap();
        conn.execute("DELETE FROM whitelist_rules WHERE id = ?1", params![id])
    }

    pub fn get_audit_logs(&self, limit: usize) -> Result<Vec<AuditLogEntry>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, feature_id, action, details, actor, timestamp FROM audit_log ORDER BY timestamp DESC LIMIT ?1"
        )?;
        let rows = stmt.query_map(params![limit as i64], |r| {
            Ok(AuditLogEntry {
                id: r.get(0)?,
                feature_id: r.get(1)?,
                action: r.get(2)?,
                details: r.get(3)?,
                actor: r.get(4)?,
                timestamp: r.get(5)?,
            })
        })?;
        let mut list = Vec::new();
        for r in rows {
            list.push(r?);
        }
        Ok(list)
    }

    pub fn add_audit_log(&self, entry: &AuditLogEntry) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            "INSERT INTO audit_log (id, feature_id, action, details, actor, timestamp) VALUES (?1, ?2, ?3, ?4, ?5, CURRENT_TIMESTAMP)",
            params![entry.id, entry.feature_id, entry.action, entry.details, entry.actor],
        )?;
        Ok(())
    }

    pub fn get_mcp_servers(&self) -> Result<Vec<McpServerRecord>> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare("SELECT id, name, server_type, endpoint_url, auth_token_preview, status, latency_ms, schema_json, last_pinged_at FROM mcp_servers")?;
        let rows = stmt.query_map([], |r| {
            Ok(McpServerRecord {
                id: r.get(0)?,
                name: r.get(1)?,
                server_type: r.get(2)?,
                endpoint_url: r.get(3)?,
                auth_token_preview: r.get(4)?,
                status: r.get(5)?,
                latency_ms: r.get(6)?,
                schema_json: r.get(7)?,
                last_pinged_at: r.get(8)?,
            })
        })?;
        let mut list = Vec::new();
        for r in rows {
            list.push(r?);
        }
        Ok(list)
    }

    pub fn update_mcp_server(&self, id: &str, status: &str, latency_ms: i64, schema_json: Option<&str>) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            r#"
            UPDATE mcp_servers 
            SET status = ?1, latency_ms = ?2, schema_json = COALESCE(?3, schema_json), last_pinged_at = CURRENT_TIMESTAMP
            WHERE id = ?4
            "#,
            params![status, latency_ms, schema_json, id],
        )?;
        Ok(())
    }

    pub fn get_policy_config(&self) -> Result<PolicyConfig> {
        let conn = self.conn.lock().unwrap();
        let mut stmt = conn.prepare(
            "SELECT id, inactivity_threshold_days, net_utility_cutoff, autonomous_mode, require_two_phase_tombstone, protect_db_migrations, updated_at FROM policy_config WHERE id = 'default'"
        )?;
        let config = stmt.query_row([], |r| {
            Ok(PolicyConfig {
                id: r.get(0)?,
                inactivity_threshold_days: r.get(1)?,
                net_utility_cutoff: r.get(2)?,
                autonomous_mode: r.get(3)?,
                require_two_phase_tombstone: r.get(4)?,
                protect_db_migrations: r.get(5)?,
                updated_at: r.get(6)?,
            })
        })?;
        Ok(config)
    }

    pub fn update_policy_config(&self, config: &PolicyConfig) -> Result<()> {
        let conn = self.conn.lock().unwrap();
        conn.execute(
            r#"
            INSERT INTO policy_config (id, inactivity_threshold_days, net_utility_cutoff, autonomous_mode, require_two_phase_tombstone, protect_db_migrations, updated_at)
            VALUES ('default', ?1, ?2, ?3, ?4, ?5, CURRENT_TIMESTAMP)
            ON CONFLICT(id) DO UPDATE SET
                inactivity_threshold_days = excluded.inactivity_threshold_days,
                net_utility_cutoff = excluded.net_utility_cutoff,
                autonomous_mode = excluded.autonomous_mode,
                require_two_phase_tombstone = excluded.require_two_phase_tombstone,
                protect_db_migrations = excluded.protect_db_migrations,
                updated_at = CURRENT_TIMESTAMP
            "#,
            params![
                config.inactivity_threshold_days,
                config.net_utility_cutoff,
                config.autonomous_mode,
                config.require_two_phase_tombstone,
                config.protect_db_migrations
            ],
        )?;
        Ok(())
    }
}
