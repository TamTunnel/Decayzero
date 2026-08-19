use crate::ast::AstDependencyGraph;
use crate::db::{Database, FeatureRecord, PolicyConfig, WhitelistRule};
use crate::telemetry::TelemetryEngine;
use glob::Pattern;
use serde::{Deserialize, Serialize};
use tracing::{info, warn};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EvaluationSummary {
    pub total_features_evaluated: usize,
    pub core_count: usize,
    pub ignorance_count: usize,
    pub bloat_count: usize,
    pub whitelisted_count: usize,
    pub estimated_cogs_savings_usd: f64,
    pub potential_ast_entropy_reduction: f64,
}

pub struct PortfolioEvaluator {
    db: Database,
    telemetry: TelemetryEngine,
}

impl PortfolioEvaluator {
    pub fn new(db: Database) -> Self {
        PortfolioEvaluator {
            db,
            telemetry: TelemetryEngine::new(),
        }
    }

    /// Calculate Net Utility score based on formal specification:
    /// Net_Utility = (Task_Completion_Rate * Estimated_Time_Saved) / (Inference_COGS + Entropy_Score + Verification_Tax)
    pub fn compute_net_utility(
        task_completion_rate: f64,
        time_saved_hrs: f64,
        inference_cogs: f64,
        entropy_score: f64,
        verification_tax: f64,
    ) -> f64 {
        let denominator = inference_cogs + entropy_score + verification_tax;
        if denominator <= 0.0001 {
            return 0.0;
        }
        let score = (task_completion_rate * time_saved_hrs) / denominator;
        (score * 100.0).round() / 100.0
    }

    /// Match a route path against whitelist glob patterns
    pub fn is_whitelisted(&self, route_path: &str, rules: &[WhitelistRule]) -> Option<String> {
        for rule in rules {
            if let Ok(pattern) = Pattern::new(&rule.pattern) {
                if pattern.matches(route_path) || route_path.contains(&rule.pattern.replace('*', "")) {
                    return Some(rule.reason.clone());
                }
            }
        }
        None
    }

    /// Full evaluation run integrating AST graph, Telemetry, Whitelist rules, and Policy thresholds
    pub fn evaluate_portfolio(&self, ast_graph: &AstDependencyGraph) -> anyhow::Result<EvaluationSummary> {
        info!("Executing portfolio evaluation across {} AST symbols...", ast_graph.symbols.len());

        let whitelist_rules = self.db.get_whitelist_rules()?;
        let policy = self.db.get_policy_config().unwrap_or(PolicyConfig {
            id: "default".into(),
            inactivity_threshold_days: 60,
            net_utility_cutoff: 1.5,
            autonomous_mode: "HITL_REVIEW_REQUIRED".into(),
            require_two_phase_tombstone: true,
            protect_db_migrations: true,
            updated_at: "".into(),
        });

        let mut total_cogs_savings = 0.0;
        let mut total_entropy_reduction = 0.0;

        // Process all symbols from AST
        for (_sym_key, sym) in &ast_graph.symbols {
            // Focus on route handlers or exported service functions
            if sym.symbol_type != "route_handler" && !sym.is_exported {
                continue;
            }

            // Exclude database models and ORM entities from pruning
            if sym.is_database_model && policy.protect_db_migrations {
                continue;
            }

            let route_name = if sym.name.starts_with('/') {
                sym.name.clone()
            } else {
                format!("/api/{}", sym.name.to_lowercase().replace('_', "-"))
            };

            let posthog = self.telemetry.get_posthog_friction(&route_name);
            let datadog = self.telemetry.get_datadog_metrics(&route_name);

            let is_ingress = !datadog.upstream_caller_services.is_empty() || sym.file_path.contains("/api/");

            // Whitelist Check
            let whitelist_match = self.is_whitelisted(&route_name, &whitelist_rules)
                .or_else(|| self.is_whitelisted(&sym.file_path, &whitelist_rules));

            let (category, status, task_rate, time_saved, cogs, entropy, tax) = if let Some(_reason) = whitelist_match {
                ("Whitelisted", "Active", 0.99, 30.0, 0.02, 0.1, 0.1)
            } else if posthog.adjacent_manual_events >= 50 && datadog.invocations_last_60d < 100 {
                // Quadrant II: Ignorance / Discovery Friction
                ("Ignorance", "Friction_Flagged", 0.90, 4.5, 0.05, 0.45, 0.25)
            } else if datadog.invocations_last_60d <= 5
                && posthog.adjacent_manual_events == 0
                && sym.inbound_references == 0
                && datadog.upstream_caller_services.is_empty()
            {
                // Quadrant III: True Bloat (0 invocations, 0 AST callers, 0 upstream callers)
                total_cogs_savings += 45.0; // Estimated compute/maintenance savings
                total_entropy_reduction += 2.5;
                ("Bloat", "Active", 0.10, 0.2, 0.35, 2.5, 0.8)
            } else {
                // Quadrant I: Core Value
                ("Core", "Active", 0.95, 4.0, 0.02, 0.25, 0.15)
            };

            let net_utility = Self::compute_net_utility(task_rate, time_saved, cogs, entropy, tax);

            let feature_id = format!("feat-{}", sym.name.to_lowercase().replace('_', "-"));

            let record = FeatureRecord {
                id: feature_id,
                name: format!("Handler: {}", sym.name),
                route_path: route_name,
                file_path: sym.file_path.clone(),
                handler_symbol: sym.name.clone(),
                language: if sym.file_path.ends_with(".py") {
                    "python".into()
                } else if sym.file_path.ends_with(".rs") {
                    "rust".into()
                } else {
                    "typescript".into()
                },
                category: category.into(),
                invocations_last_60d: datadog.invocations_last_60d,
                manual_workarounds_detected: posthog.adjacent_manual_events,
                task_completion_rate: task_rate,
                estimated_time_saved_hrs: time_saved,
                inference_cogs: cogs,
                entropy_score: entropy,
                verification_tax: tax,
                net_utility_score: net_utility,
                ast_inbound_refs: sym.inbound_references as i64,
                gateway_trace_invocations: datadog.invocations_last_60d,
                is_ingress_route: is_ingress,
                status: status.into(),
                tombstone_injected_at: None,
                tombstone_observation_window_days: 14,
                tombstone_hits_detected: 0,
                pr_branch: None,
                pr_url: None,
                last_evaluated_at: "".into(),
                created_at: "".into(),
            };

            let _ = self.db.upsert_feature(&record);
        }

        // Re-read current total counts from DB
        let all_features = self.db.get_features()?;
        let total_count = all_features.len();
        let core = all_features.iter().filter(|f| f.category == "Core").count();
        let ign = all_features.iter().filter(|f| f.category == "Ignorance").count();
        let bloat = all_features.iter().filter(|f| f.category == "Bloat").count();
        let wl = all_features.iter().filter(|f| f.category == "Whitelisted").count();

        // Record scan audit log
        let log_entry = crate::db::AuditLogEntry {
            id: format!("scan-{}", uuid::Uuid::new_v4()),
            feature_id: "PORTFOLIO_SCAN".into(),
            action: "SCAN_COMPLETED".into(),
            details: format!(
                "Scanned {} features. Core: {}, Ignorance: {}, Bloat: {}, Whitelisted: {}. Staged potential annual savings: ${:.2}",
                total_count, core, ign, bloat, wl, total_cogs_savings * 12.0
            ),
            actor: "DecayZero-Daemon".into(),
            timestamp: "".into(),
        };
        let _ = self.db.add_audit_log(&log_entry);

        Ok(EvaluationSummary {
            total_features_evaluated: total_count,
            core_count: core,
            ignorance_count: ign,
            bloat_count: bloat,
            whitelisted_count: wl,
            estimated_cogs_savings_usd: total_cogs_savings * 12.0,
            potential_ast_entropy_reduction: total_entropy_reduction,
        })
    }
}
