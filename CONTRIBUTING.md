# Contributing to DecayZero

Thank you for your interest in contributing to DecayZero!

DecayZero is an open-source autonomous software portfolio governance and automated deprecation system. We welcome contributions of all kinds: new Tree-sitter language parsers, telemetry connectors, UI improvements, bug fixes, and documentation updates.

---

## Code of Conduct

We are committed to providing a welcoming, inclusive, and harassment-free environment for everyone. Please be respectful and constructive in all interactions.

---

## Development Setup

### 1. Prerequisites

- **Rust toolchain** (1.80+)
- **Node.js** (v18+ or v20+)
- **Git**

### 2. Fork & Clone

```bash
git clone https://github.com/TamTunnel/Decayzero.git
cd Decayzero
```

### 3. Running Locally

```bash
# Start Backend Janitor Daemon
cargo run --manifest-path apps/janitor-daemon/Cargo.toml

# Start Cockpit Frontend
npm --prefix apps/cockpit run dev
```

---

## Testing & Quality Assurance

Before submitting a Pull Request, please ensure all checks pass:

```bash
# 1. Check Rust compiler warnings & tests
cargo check --manifest-path apps/janitor-daemon/Cargo.toml
cargo test --manifest-path apps/janitor-daemon/Cargo.toml

# 2. Build Next.js Cockpit
npm --prefix apps/cockpit run build
```

---

## Pull Request Guidelines

1. Create a descriptive branch name (e.g. `feat/go-ast-parser`, `fix/tombstone-rollback-log`).
2. Follow conventional commit messages (`feat:`, `fix:`, `docs:`, `refactor:`, `perf:`).
3. Ensure no secrets, private credentials, or large binary files are committed.
4. Reference any relevant issues in your PR description.

---

## Questions or Ideas?

Open an Issue or start a Discussion on GitHub. We appreciate your feedback and support!
