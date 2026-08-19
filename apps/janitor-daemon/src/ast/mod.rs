use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use tracing::{debug, info, warn};
use tree_sitter::{Language, Parser, Query, QueryCursor};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AstSymbol {
    pub name: String,
    pub symbol_type: String, // 'function', 'class', 'route_handler', 'type'
    pub file_path: String,
    pub line_number: usize,
    pub is_exported: bool,
    pub is_dynamic_route: bool,
    pub is_database_model: bool,
    pub inbound_references: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AstDependencyGraph {
    pub symbols: HashMap<String, AstSymbol>,
    pub file_to_symbols: HashMap<String, Vec<String>>,
    pub call_edges: Vec<(String, String)>, // (caller_symbol_id, callee_symbol_id)
    pub total_files_scanned: usize,
    pub total_routes_identified: usize,
    pub orphaned_symbols: Vec<String>,
}

pub struct AstEngine {
    ts_language: Language,
    py_language: Language,
    rs_language: Language,
}

impl AstEngine {
    pub fn new() -> Self {
        let ts_language = tree_sitter_typescript::language_typescript();
        let py_language = tree_sitter_python::language();
        let rs_language = tree_sitter_rust::language();

        AstEngine {
            ts_language,
            py_language,
            rs_language,
        }
    }

    /// Recursively scan a target repository path, build an AST dependency graph
    pub fn scan_repository<P: AsRef<Path>>(&self, repo_path: P) -> AstDependencyGraph {
        let root = repo_path.as_ref();
        info!("Beginning Tree-sitter AST scan across repository: {:?}", root);

        let mut source_files = Vec::new();
        self.collect_source_files(root, &mut source_files);

        let mut symbols: HashMap<String, AstSymbol> = HashMap::new();
        let mut file_to_symbols: HashMap<String, Vec<String>> = HashMap::new();
        let mut raw_references: HashMap<String, HashSet<String>> = HashMap::new(); // symbol_name -> set of files where it appears

        // Pass 1: Parse all symbols and declarations
        for file in &source_files {
            let relative_path = file.strip_prefix(root).unwrap_or(file).to_string_lossy().to_string();
            let is_db_file = self.is_database_model_or_migration(&relative_path);

            if let Ok(content) = fs::read_to_string(file) {
                let parsed_symbols = self.parse_file_symbols(file, &relative_path, &content, is_db_file);
                let mut sym_ids = Vec::new();
                for sym in parsed_symbols {
                    let key = format!("{}::{}", sym.file_path, sym.name);
                    sym_ids.push(key.clone());
                    symbols.insert(key, sym);
                }
                file_to_symbols.insert(relative_path, sym_ids);
            }
        }

        // Pass 2: Search for call sites and references across all source files
        for file in &source_files {
            let relative_path = file.strip_prefix(root).unwrap_or(file).to_string_lossy().to_string();
            if let Ok(content) = fs::read_to_string(file) {
                for (sym_key, sym) in &symbols {
                    // Check if file is not the definition file and mentions the symbol name
                    if sym.file_path != relative_path {
                        // Regex or simple token matching for reference
                        if content.contains(&sym.name) {
                            raw_references
                                .entry(sym_key.clone())
                                .or_default()
                                .insert(relative_path.clone());
                        }
                    }
                }
            }
        }

        // Pass 3: Populate inbound reference counts and identify orphaned nodes
        let mut orphaned_symbols = Vec::new();
        let mut call_edges = Vec::new();

        for (sym_key, sym) in symbols.iter_mut() {
            let ref_count = raw_references.get(sym_key).map(|s| s.len()).unwrap_or(0);
            sym.inbound_references = ref_count;

            if let Some(callers) = raw_references.get(sym_key) {
                for caller_file in callers {
                    call_edges.push((caller_file.clone(), sym_key.clone()));
                }
            }

            // Orphaned heuristic: 0 inbound references and not a dynamic framework root
            if ref_count == 0 && !sym.is_dynamic_route && !sym.is_database_model {
                orphaned_symbols.push(sym_key.clone());
            }
        }

        let total_routes = symbols.values().filter(|s| s.symbol_type == "route_handler").count();

        info!(
            "AST scan complete. Scanned {} files. Identified {} symbols ({} routes, {} orphaned)",
            source_files.len(),
            symbols.len(),
            total_routes,
            orphaned_symbols.len()
        );

        AstDependencyGraph {
            symbols,
            file_to_symbols,
            call_edges,
            total_files_scanned: source_files.len(),
            total_routes_identified: total_routes,
            orphaned_symbols,
        }
    }

    fn collect_source_files(&self, dir: &Path, files: &mut Vec<PathBuf>) {
        if let Ok(entries) = fs::read_dir(dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                let filename = path.file_name().and_then(|f| f.to_str()).unwrap_or("");

                // Skip node_modules, target, .git, etc.
                if filename.starts_with('.') || filename == "node_modules" || filename == "target" || filename == "dist" || filename == "build" || filename == ".venv" {
                    continue;
                }

                if path.is_dir() {
                    self.collect_source_files(&path, files);
                } else if path.is_file() {
                    if let Some(ext) = path.extension().and_then(|e| e.to_str()) {
                        if matches!(ext, "ts" | "tsx" | "js" | "jsx" | "py" | "rs") {
                            files.push(path);
                        }
                    }
                }
            }
        }
    }

    fn is_database_model_or_migration(&self, file_path: &str) -> bool {
        let lower = file_path.to_lowercase();
        lower.contains("model")
            || lower.contains("migration")
            || lower.contains("schema")
            || lower.contains("entity")
            || lower.contains("entities")
            || lower.contains("prisma")
            || lower.contains("alembic")
    }

    fn parse_file_symbols(&self, _full_path: &Path, rel_path: &str, content: &str, is_db_file: bool) -> Vec<AstSymbol> {
        let mut symbols = Vec::new();
        let mut parser = Parser::new();

        let ext = Path::new(rel_path).extension().and_then(|e| e.to_str()).unwrap_or("");

        let language = match ext {
            "ts" | "tsx" | "js" | "jsx" => self.ts_language.clone(),
            "py" => self.py_language.clone(),
            "rs" => self.rs_language.clone(),
            _ => return symbols,
        };

        if parser.set_language(&language).is_err() {
            warn!("Failed to set language for tree-sitter parser on file {}", rel_path);
            return symbols;
        }

        let tree = match parser.parse(content, None) {
            Some(t) => t,
            None => return symbols,
        };

        let is_dynamic_framework_route = rel_path.contains("route.ts")
            || rel_path.contains("page.tsx")
            || rel_path.contains("/pages/api/")
            || rel_path.contains("/app/api/");

        // Tree-sitter query extraction or manual walk
        let root_node = tree.root_node();
        let mut cursor = root_node.walk();

        for child in root_node.children(&mut cursor) {
            let kind = child.kind();

            // TypeScript / JS function / export
            if kind == "export_statement" || kind == "function_declaration" || kind == "lexical_declaration" {
                let node_text = child.utf8_text(content.as_bytes()).unwrap_or("");
                let line = child.start_position().row + 1;

                if let Some(fn_name) = self.extract_ts_function_name(&child, content) {
                    let is_route = fn_name.starts_with("handle")
                        || fn_name.contains("Route")
                        || fn_name.contains("Session")
                        || fn_name.contains("Feed")
                        || fn_name.contains("Export")
                        || fn_name.contains("Stream")
                        || rel_path.contains("/api/")
                        || is_dynamic_framework_route;

                    symbols.push(AstSymbol {
                        name: fn_name,
                        symbol_type: if is_route { "route_handler".to_string() } else { "function".to_string() },
                        file_path: rel_path.to_string(),
                        line_number: line,
                        is_exported: node_text.contains("export"),
                        is_dynamic_route: is_dynamic_framework_route,
                        is_database_model: is_db_file,
                        inbound_references: 0,
                    });
                }
            }

            // Python def
            if kind == "function_definition" {
                let line = child.start_position().row + 1;
                if let Some(name_node) = child.child_by_field_name("name") {
                    let fn_name = name_node.utf8_text(content.as_bytes()).unwrap_or("").to_string();
                    let is_route = fn_name.starts_with("handle_")
                        || fn_name.starts_with("sync_")
                        || fn_name.starts_with("execute_")
                        || rel_path.contains("/api/");

                    symbols.push(AstSymbol {
                        name: fn_name,
                        symbol_type: if is_route { "route_handler".to_string() } else { "function".to_string() },
                        file_path: rel_path.to_string(),
                        line_number: line,
                        is_exported: true,
                        is_dynamic_route: is_dynamic_framework_route,
                        is_database_model: is_db_file,
                        inbound_references: 0,
                    });
                }
            }

            // Rust fn
            if kind == "function_item" {
                let line = child.start_position().row + 1;
                let node_text = child.utf8_text(content.as_bytes()).unwrap_or("");
                if let Some(name_node) = child.child_by_field_name("name") {
                    let fn_name = name_node.utf8_text(content.as_bytes()).unwrap_or("").to_string();
                    let is_route = fn_name.contains("route")
                        || fn_name.contains("handle")
                        || fn_name.contains("funnel")
                        || fn_name.contains("failover");

                    symbols.push(AstSymbol {
                        name: fn_name,
                        symbol_type: if is_route { "route_handler".to_string() } else { "function".to_string() },
                        file_path: rel_path.to_string(),
                        line_number: line,
                        is_exported: node_text.starts_with("pub "),
                        is_dynamic_route: false,
                        is_database_model: is_db_file,
                        inbound_references: 0,
                    });
                }
            }
        }

        symbols
    }

    fn extract_ts_function_name(&self, node: &tree_sitter::Node, content: &str) -> Option<String> {
        let text = node.utf8_text(content.as_bytes()).unwrap_or("");
        // Check for function declaration
        if let Some(name_node) = node.child_by_field_name("name") {
            return Some(name_node.utf8_text(content.as_bytes()).unwrap_or("").to_string());
        }

        // Regex / text fallback for complex exports
        let words: Vec<&str> = text.split_whitespace().collect();
        for i in 0..words.len() {
            if (words[i] == "function" || words[i] == "const" || words[i] == "let") && i + 1 < words.len() {
                let candidate = words[i + 1].trim_matches(|c| c == ':' || c == '(' || c == '=' || c == ';');
                if !candidate.is_empty() && candidate.chars().next().map(|c| c.is_alphabetic()).unwrap_or(false) {
                    return Some(candidate.to_string());
                }
            }
        }
        None
    }
}
