mod api;
mod ast;
mod db;
mod evaluator;
mod git;
mod mcp;
mod telemetry;

use api::{create_router, AppState};
use ast::AstEngine;
use db::Database;
use evaluator::PortfolioEvaluator;
use mcp::McpHub;
use std::net::SocketAddr;
use std::path::PathBuf;
use std::sync::Arc;
use tracing::info;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "janitor_daemon=info,tower_http=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    println!(r#"
  ██████╗ ███████╗ ██████╗ █████╗ ██╗   ██╗███████╗███████╗██████╗  ██████╗ 
  ██╔══██╗██╔════╝██╔════╝██╔══██╗╚██╗ ██╔╝╚══███╔╝██╔════╝██╔══██╗██╔═══██╗
  ██║  ██║█████╗  ██║     ███████║ ╚████╔╝   ███╔╝ █████╗  ██████╔╝██║   ██║
  ██║  ██║██╔══╝  ██║     ██╔══██║  ╚██╔╝   ███╔╝  ██╔══╝  ██╔══██╗██║   ██║
  ██████╔╝███████╗╚██████╗██║  ██║   ██║   ███████╗███████╗██║  ██║╚██████╔╝
  ╚═════╝ ╚══════╝ ╚═════╝╚═╝  ╚═╝   ╚═╝   ╚══════╝╚══════╝╚═╝  ╚═╝ ╚═════╝ 
  Autonomous Portfolio Telemetry, AST Analysis & Deprecation Engine v1.0.0
    "#);

    // Resolve directories with environment variable overrides and automatic fallbacks
    let current_dir = std::env::current_dir()?;
    let repo_root = if let Ok(custom_root) = std::env::var("TARGET_REPO_ROOT") {
        PathBuf::from(custom_root)
    } else if current_dir.join("demo-repo").exists() {
        current_dir.join("demo-repo")
    } else if current_dir.join("../../demo-repo").exists() {
        current_dir.join("../../demo-repo")
    } else {
        current_dir.clone()
    };

    let db_path = if let Ok(custom_db) = std::env::var("DECAYZERO_DB_PATH") {
        PathBuf::from(custom_db)
    } else if current_dir.join("data/decayzero.db").exists() || current_dir.join("data").exists() {
        current_dir.join("data/decayzero.db")
    } else if current_dir.join("../../data").exists() {
        current_dir.join("../../data/decayzero.db")
    } else {
        current_dir.join("decayzero.db")
    };

    info!("Initializing DecayZero database at: {:?}", db_path);
    let db = Database::new(&db_path)?;

    let ast_engine = Arc::new(AstEngine::new());
    let evaluator = Arc::new(PortfolioEvaluator::new(db.clone()));
    let mcp_hub = Arc::new(McpHub::new(db.clone()));

    let app_state = AppState {
        db,
        ast_engine,
        evaluator,
        mcp_hub,
        repo_root: repo_root.clone(),
    };

    let router = create_router(app_state);

    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(8088);

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    info!("DecayZero Janitor Daemon listening on http://{}", addr);
    info!("Target Codebase Sandbox Root: {:?}", repo_root);

    let listener = tokio::net::TcpListener::bind(addr).await?;
    axum::serve(listener, router).await?;

    Ok(())
}
