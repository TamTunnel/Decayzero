use crate::ast::AstEngine;
use crate::db::{Database, FeatureRecord, PolicyConfig, WhitelistRule};
use crate::evaluator::PortfolioEvaluator;
use crate::git::GitSandboxEngine;
use crate::mcp::{McpHub, McpPingRequest, SlackNudgePayload};
use crate::telemetry::TelemetryEngine;
use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    response::IntoResponse,
    routing::{delete, get, post},
    Json, Router,
};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::sync::Arc;
use tower_http::cors::{Any, CorsLayer};
use tracing::{error, info};

#[derive(Clone)]
pub struct AppState {
    pub db: Database,
    pub ast_engine: Arc<AstEngine>,
    pub evaluator: Arc<PortfolioEvaluator>,
    pub mcp_hub: Arc<McpHub>,
    pub repo_root: PathBuf,
}

#[derive(Debug, Deserialize)]
pub struct ScanRequest {
    pub repo_path: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct FeatureFilterQuery {
    pub category: Option<String>,
    pub status: Option<String>,
    pub language: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct StagePruneRequest {
    pub is_tombstone: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct SimulateHitRequest {
    pub caller_info: Option<String>,
}

pub fn create_router(state: AppState) -> Router {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    Router::new()
        .route("/api/health", get(health_handler))
        .route("/api/scan", post(scan_handler))
        .route("/api/features", get(get_features_handler))
        .route("/api/features/:id", get(get_feature_handler))
        .route("/api/features/:id/nudge", post(feature_nudge_handler))
        .route("/api/features/:id/stage-prune", post(feature_stage_prune_handler))
        .route("/api/features/:id/simulate-410-hit", post(feature_simulate_hit_handler))
        .route("/api/features/:id/whitelist", post(feature_whitelist_handler))
        .route("/api/matrix", get(matrix_handler))
        .route("/api/whitelist", get(get_whitelist_handler).post(add_whitelist_handler))
        .route("/api/whitelist/:id", delete(delete_whitelist_handler))
        .route("/api/policies", get(get_policies_handler).post(update_policies_handler))
        .route("/api/mcp/servers", get(get_mcp_servers_handler))
        .route("/api/mcp/ping", post(ping_mcp_handler))
        .route("/api/audit", get(get_audit_logs_handler))
        .route("/api/telemetry/timeseries", get(get_timeseries_handler))
        .layer(cors)
        .with_state(state)
}

async fn health_handler() -> impl IntoResponse {
    Json(serde_json::json!({
        "status": "healthy",
        "service": "DecayZero Janitor Daemon",
        "version": "1.0.0",
        "timestamp": chrono::Utc::now().to_rfc3339()
    }))
}

async fn scan_handler(
    State(state): State<AppState>,
    Json(payload): Json<ScanRequest>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    let target_path = payload
        .repo_path
        .map(PathBuf::from)
        .unwrap_or_else(|| state.repo_root.clone());

    info!("Triggering AST & Telemetry scan on: {:?}", target_path);

    let ast_graph = state.ast_engine.scan_repository(&target_path);
    match state.evaluator.evaluate_portfolio(&ast_graph) {
        Ok(summary) => Ok(Json(serde_json::json!({
            "status": "SUCCESS",
            "summary": summary,
            "ast_stats": {
                "files_scanned": ast_graph.total_files_scanned,
                "routes_identified": ast_graph.total_routes_identified,
                "orphaned_symbols": ast_graph.orphaned_symbols.len()
            }
        }))),
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn get_features_handler(
    State(state): State<AppState>,
    Query(params): Query<FeatureFilterQuery>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    match state.db.get_features() {
        Ok(features) => {
            let filtered: Vec<FeatureRecord> = features
                .into_iter()
                .filter(|f| {
                    if let Some(ref cat) = params.category {
                        if cat != "All" && &f.category != cat {
                            return false;
                        }
                    }
                    if let Some(ref st) = params.status {
                        if st != "All" && &f.status != st {
                            return false;
                        }
                    }
                    if let Some(ref lang) = params.language {
                        if lang != "All" && &f.language != lang {
                            return false;
                        }
                    }
                    true
                })
                .collect();
            Ok(Json(filtered))
        }
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn get_feature_handler(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    match state.db.get_feature(&id) {
        Ok(Some(feature)) => Ok(Json(feature)),
        Ok(None) => Err((StatusCode::NOT_FOUND, "Feature not found".into())),
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn feature_nudge_handler(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    let feature = state.db.get_feature(&id).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| (StatusCode::NOT_FOUND, "Feature not found".into()))?;

    let nudge = SlackNudgePayload {
        feature_id: feature.id.clone(),
        feature_name: feature.name.clone(),
        route_path: feature.route_path.clone(),
        channel: "#general-growth".into(),
        target_audience_count: feature.manual_workarounds_detected.max(1),
        friction_description: "High manual workaround frequency detected in PostHog analytics.".into(),
        quick_action_url: format!("https://app.enterprise.internal/tool/{}", feature.id),
    };

    let result = state.mcp_hub.dispatch_slack_nudge(&nudge).await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let _ = state.db.update_feature_status(&feature.id, "Friction_Flagged", None, None);

    Ok(Json(result))
}

async fn feature_stage_prune_handler(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(payload): Json<StagePruneRequest>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    let feature = state.db.get_feature(&id).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| (StatusCode::NOT_FOUND, "Feature not found".into()))?;

    let is_tombstone = payload.is_tombstone.unwrap_or(true);
    let git_engine = GitSandboxEngine::new(&state.repo_root);

    let pr_result = git_engine.stage_deprecation(
        &feature.id,
        &feature.name,
        &feature.route_path,
        &feature.file_path,
        &feature.handler_symbol,
        is_tombstone,
        feature.net_utility_score,
        feature.ast_inbound_refs,
    ).map_err(|e| (StatusCode::BAD_REQUEST, e.to_string()))?;

    let new_status = if is_tombstone { "Tombstoned" } else { "Prune_PR_Created" };
    state.db.update_feature_status(&feature.id, new_status, Some(&pr_result.branch_name), Some(&pr_result.pr_url))
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let audit_entry = crate::db::AuditLogEntry {
        id: format!("pr-{}", uuid::Uuid::new_v4()),
        feature_id: feature.id.clone(),
        action: if is_tombstone { "TOMBSTONED".into() } else { "PR_OPENED".into() },
        details: format!(
            "Stage Deprecation ({}): Created branch '{}' and opened PR {}. Verified static gates: Tier 1 OK, Tier 2 OK.",
            pr_result.mode, pr_result.branch_name, pr_result.pr_url
        ),
        actor: "DecayZero-HITL".into(),
        timestamp: "".into(),
    };
    let _ = state.db.add_audit_log(&audit_entry);

    Ok(Json(pr_result))
}

async fn feature_simulate_hit_handler(
    State(state): State<AppState>,
    Path(id): Path<String>,
    Json(payload): Json<SimulateHitRequest>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    let caller = payload.caller_info.unwrap_or_else(|| "192.168.1.42 (Legacy ETL Cron Service)".into());
    match state.db.handle_tombstone_hit(&id, &caller) {
        Ok(_) => Ok(Json(serde_json::json!({
            "status": "REVERTED_TO_ACTIVE",
            "message": format!("Guardrail triggered! Traffic detected from {}. Feature reverted to Active and engineering alerted.", caller)
        }))),
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn feature_whitelist_handler(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    let feature = state.db.get_feature(&id).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?
        .ok_or_else(|| (StatusCode::NOT_FOUND, "Feature not found".into()))?;

    let rule = WhitelistRule {
        id: format!("wl-{}", uuid::Uuid::new_v4()),
        pattern: feature.route_path.clone(),
        reason: format!("Manual HITL whitelist protection for {}", feature.name),
        created_by: "hitl-operator@enterprise.io".into(),
        created_at: "".into(),
    };

    state.db.add_whitelist_rule(&rule).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;
    state.db.update_feature_status(&feature.id, "Active", None, None).map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    let audit_entry = crate::db::AuditLogEntry {
        id: format!("wl-log-{}", uuid::Uuid::new_v4()),
        feature_id: feature.id.clone(),
        action: "WHITELISTED".into(),
        details: format!("Added whitelist rule '{}': {}", rule.pattern, rule.reason),
        actor: "DecayZero-HITL".into(),
        timestamp: "".into(),
    };
    let _ = state.db.add_audit_log(&audit_entry);

    Ok(Json(serde_json::json!({ "status": "WHITELISTED", "rule": rule })))
}

async fn matrix_handler(State(state): State<AppState>) -> Result<impl IntoResponse, (StatusCode, String)> {
    match state.db.get_features() {
        Ok(features) => {
            let mut q1 = Vec::new();
            let mut q2 = Vec::new();
            let mut q3 = Vec::new();
            let mut q4 = Vec::new();

            for f in &features {
                match f.category.as_str() {
                    "Core" => q1.push(f.clone()),
                    "Ignorance" => q2.push(f.clone()),
                    "Bloat" => q3.push(f.clone()),
                    "Whitelisted" => q4.push(f.clone()),
                    _ => q1.push(f.clone()),
                }
            }

            Ok(Json(serde_json::json!({
                "quadrants": {
                    "q1_core": { "title": "Core Value", "action": "Monitor", "features": q1 },
                    "q2_ignorance": { "title": "Ignorance / Friction", "action": "One-Click Enablement Nudge", "features": q2 },
                    "q3_bloat": { "title": "True Bloat", "action": "Stage for Deprecation", "features": q3 },
                    "q4_whitelisted": { "title": "High Risk / Whitelist", "action": "Protected", "features": q4 },
                },
                "total_count": features.len(),
                "all_features": features
            })))
        }
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn get_whitelist_handler(State(state): State<AppState>) -> Result<impl IntoResponse, (StatusCode, String)> {
    match state.db.get_whitelist_rules() {
        Ok(rules) => Ok(Json(rules)),
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn add_whitelist_handler(
    State(state): State<AppState>,
    Json(rule): Json<WhitelistRule>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    let mut new_rule = rule;
    if new_rule.id.is_empty() {
        new_rule.id = format!("wl-{}", uuid::Uuid::new_v4());
    }
    match state.db.add_whitelist_rule(&new_rule) {
        Ok(_) => Ok(Json(new_rule)),
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn delete_whitelist_handler(
    State(state): State<AppState>,
    Path(id): Path<String>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    match state.db.delete_whitelist_rule(&id) {
        Ok(deleted) => Ok(Json(serde_json::json!({ "deleted": deleted }))),
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn get_policies_handler(State(state): State<AppState>) -> Result<impl IntoResponse, (StatusCode, String)> {
    match state.db.get_policy_config() {
        Ok(policy) => Ok(Json(policy)),
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn update_policies_handler(
    State(state): State<AppState>,
    Json(policy): Json<PolicyConfig>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    match state.db.update_policy_config(&policy) {
        Ok(_) => {
            let audit_entry = crate::db::AuditLogEntry {
                id: format!("pol-{}", uuid::Uuid::new_v4()),
                feature_id: "POLICY_UPDATE".into(),
                action: "POLICY_UPDATED".into(),
                details: format!(
                    "Updated policy: Inactivity Threshold: {} days, Net Utility Cutoff: {:.2}, Mode: {}",
                    policy.inactivity_threshold_days, policy.net_utility_cutoff, policy.autonomous_mode
                ),
                actor: "DecayZero-Admin".into(),
                timestamp: "".into(),
            };
            let _ = state.db.add_audit_log(&audit_entry);
            Ok(Json(policy))
        }
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn get_mcp_servers_handler(State(state): State<AppState>) -> Result<impl IntoResponse, (StatusCode, String)> {
    match state.db.get_mcp_servers() {
        Ok(servers) => Ok(Json(servers)),
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn ping_mcp_handler(
    State(state): State<AppState>,
    Json(payload): Json<McpPingRequest>,
) -> Result<impl IntoResponse, (StatusCode, String)> {
    match state.mcp_hub.ping_server(&payload.server_id).await {
        Ok(res) => Ok(Json(res)),
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn get_audit_logs_handler(State(state): State<AppState>) -> Result<impl IntoResponse, (StatusCode, String)> {
    match state.db.get_audit_logs(50) {
        Ok(logs) => Ok(Json(logs)),
        Err(e) => Err((StatusCode::INTERNAL_SERVER_ERROR, e.to_string())),
    }
}

async fn get_timeseries_handler() -> impl IntoResponse {
    let telemetry = TelemetryEngine::new();
    let points = telemetry.generate_timeseries();
    Json(points)
}
