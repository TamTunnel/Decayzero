use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tracing::info;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TelemetryDataPoint {
    pub timestamp: String,
    pub invocations: i64,
    pub friction_workarounds: i64,
    pub p99_latency_ms: f64,
    pub compute_cost_usd: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PostHogFrictionSignal {
    pub route_path: String,
    pub drop_off_rate: f64,
    pub adjacent_manual_events: i64, // e.g. CSV dumps, manual spreadsheets
    pub affected_users_count: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DatadogMetricsSignal {
    pub route_path: String,
    pub invocations_last_60d: i64,
    pub p99_latency_ms: f64,
    pub cpu_cogs_usd: f64,
    pub upstream_caller_services: Vec<String>,
}

pub struct TelemetryEngine;

impl TelemetryEngine {
    pub fn new() -> Self {
        TelemetryEngine
    }

    /// Fetch mock or live PostHog friction signals for a route
    pub fn get_posthog_friction(&self, route_path: &str) -> PostHogFrictionSignal {
        match route_path {
            r if r.contains("csv-export") || r.contains("bulk_csv") => PostHogFrictionSignal {
                route_path: route_path.to_string(),
                drop_off_rate: 0.72,
                adjacent_manual_events: 842,
                affected_users_count: 310,
            },
            r if r.contains("funnel") => PostHogFrictionSignal {
                route_path: route_path.to_string(),
                drop_off_rate: 0.65,
                adjacent_manual_events: 610,
                affected_users_count: 195,
            },
            r if r.contains("reconcile") => PostHogFrictionSignal {
                route_path: route_path.to_string(),
                drop_off_rate: 0.58,
                adjacent_manual_events: 430,
                affected_users_count: 120,
            },
            _ => PostHogFrictionSignal {
                route_path: route_path.to_string(),
                drop_off_rate: 0.05,
                adjacent_manual_events: 0,
                affected_users_count: 0,
            },
        }
    }

    /// Fetch mock or live Datadog / OTel APM invocation and COGS metrics
    pub fn get_datadog_metrics(&self, route_path: &str) -> DatadogMetricsSignal {
        match route_path {
            r if r.contains("session") || r.contains("auth") => DatadogMetricsSignal {
                route_path: route_path.to_string(),
                invocations_last_60d: 1420000,
                p99_latency_ms: 12.4,
                cpu_cogs_usd: 14.50,
                upstream_caller_services: vec!["web-client".into(), "mobile-app".into(), "internal-bff".into()],
            },
            r if r.contains("checkout") || r.contains("stripe") => DatadogMetricsSignal {
                route_path: route_path.to_string(),
                invocations_last_60d: 89200,
                p99_latency_ms: 145.0,
                cpu_cogs_usd: 32.10,
                upstream_caller_services: vec!["web-storefront".into(), "pos-gateway".into()],
            },
            r if r.contains("vector") || r.contains("search") => DatadogMetricsSignal {
                route_path: route_path.to_string(),
                invocations_last_60d: 450000,
                p99_latency_ms: 85.0,
                cpu_cogs_usd: 128.00,
                upstream_caller_services: vec!["search-bar-ui".into(), "recommendation-worker".into()],
            },
            r if r.contains("csv") || r.contains("export") => DatadogMetricsSignal {
                route_path: route_path.to_string(),
                invocations_last_60d: 12,
                p99_latency_ms: 450.0,
                cpu_cogs_usd: 1.20,
                upstream_caller_services: vec!["admin-console".into()],
            },
            r if r.contains("funnel") => DatadogMetricsSignal {
                route_path: route_path.to_string(),
                invocations_last_60d: 4,
                p99_latency_ms: 320.0,
                cpu_cogs_usd: 0.80,
                upstream_caller_services: vec!["growth-dashboard".into()],
            },
            r if r.contains("annual-tax") || r.contains("tax_close") => DatadogMetricsSignal {
                route_path: route_path.to_string(),
                invocations_last_60d: 1,
                p99_latency_ms: 2400.0,
                cpu_cogs_usd: 4.50,
                upstream_caller_services: vec!["cron-scheduler".into()],
            },
            r if r.contains("failover") => DatadogMetricsSignal {
                route_path: route_path.to_string(),
                invocations_last_60d: 0,
                p99_latency_ms: 0.0,
                cpu_cogs_usd: 0.0,
                upstream_caller_services: vec!["sre-control-plane".into()],
            },
            _ => DatadogMetricsSignal {
                route_path: route_path.to_string(),
                invocations_last_60d: 0,
                p99_latency_ms: 0.0,
                cpu_cogs_usd: 0.0,
                upstream_caller_services: vec![],
            },
        }
    }

    /// Generate 30-day historical timeseries data for Cockpit visualization
    pub fn generate_timeseries(&self) -> Vec<TelemetryDataPoint> {
        let mut points = Vec::new();
        let days = 30;
        for i in (0..days).rev() {
            let date = chrono::Utc::now() - chrono::Duration::days(i);
            let date_str = date.format("%Y-%m-%d").to_string();
            let base_invocations = 65000 + ((i as i64 * 37) % 5000);
            let base_friction = 120 + ((i as i64 * 13) % 40);
            
            points.push(TelemetryDataPoint {
                timestamp: date_str,
                invocations: base_invocations,
                friction_workarounds: base_friction,
                p99_latency_ms: 42.0 + ((i as f64 * 1.5) % 8.0),
                compute_cost_usd: 18.5 + ((i as f64 * 0.4) % 3.0),
            });
        }
        points
    }
}
