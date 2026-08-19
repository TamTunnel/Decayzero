//! Demo Rust Services

pub fn build_conversion_funnel(steps: Vec<String>) -> Vec<f64> {
    // Ignorance feature: high friction
    steps.iter().enumerate().map(|(i, _)| 100.0 / (i as f64 + 1.0)).collect()
}

pub fn handle_soap_envelope(payload: &str) -> Result<String, String> {
    // True Bloat: Dead SOAP handler
    println!("Dead SOAP endpoint received: {}", payload);
    Ok("<response>200</response>".to_string())
}

pub fn trigger_failover_routing(region: &str) -> bool {
    // Whitelisted: Disaster Recovery failover
    println!("Executing DR failover to region: {}", region);
    true
}
