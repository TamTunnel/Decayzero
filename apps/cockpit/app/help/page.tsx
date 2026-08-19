"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Sparkles,
  AlertTriangle,
  Trash2,
  ShieldCheck,
  Zap,
  Layers,
  Radio,
  Sliders,
  CheckCircle2,
  HelpCircle,
  ArrowRight,
  Calculator,
  Workflow,
  Cpu,
  GitPullRequest,
  Bell,
  Search,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export default function HelpPage() {
  const [activeTab, setActiveTab] = useState<"guide" | "calculator" | "faq">(
    "guide",
  );

  // Interactive Net Utility Simulator State
  const [taskRate, setTaskRate] = useState<number>(0.85);
  const [timeSaved, setTimeSaved] = useState<number>(4.0);
  const [cogs, setCogs] = useState<number>(0.05);
  const [entropy, setEntropy] = useState<number>(0.3);
  const [tax, setTax] = useState<number>(0.15);

  // Compute Net Utility
  const denominator = cogs + entropy + tax;
  const simulatedScore =
    denominator > 0 ? (taskRate * timeSaved) / denominator : 0;

  // Simulator Quadrant Classification
  let simQuadrant = "Q1: Core Value";
  let simColor = "text-emerald-400 border-emerald-800/60 bg-emerald-950/40";
  let simDesc =
    "High utility and value to the organization. Keep active and monitor.";

  if (simScore() < 1.5) {
    simQuadrant = "Q3: True Bloat";
    simColor = "text-rose-400 border-rose-800/60 bg-rose-950/40";
    simDesc =
      "Cost and maintenance burden exceed utility. Recommended for Two-Phase Tombstone PR.";
  } else if (taskRate > 0.8 && timeSaved > 3.0 && entropy > 0.4) {
    simQuadrant = "Q2: Discovery Friction";
    simColor = "text-amber-400 border-amber-800/60 bg-amber-950/40";
    simDesc =
      "Valuable feature with high utility, but manual user friction detected. Send enablement nudge.";
  }

  function simScore() {
    return simulatedScore;
  }

  // FAQ Accordion State
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: "What is the difference between 'Bloat' and 'Discovery Friction'?",
      a: "Bloat refers to code that delivers zero value, has zero callers, and nobody needs anymore (true dead code). Discovery Friction (or Ignorance) means the feature is very valuable, but users either don't know it exists or struggle to find it, causing them to perform manual workarounds. DecayZero helps you PR-delete Bloat while sending Slack nudges to solve Discovery Friction.",
    },
    {
      q: "How does Two-Phase Tombstoning prevent accidental outages?",
      a: "Instead of deleting code immediately, DecayZero injects an HTTP 410 Gone log-and-alert shim for a 14-day observation window. If an obscure background script or third-party partner tries calling the endpoint during those 14 days, DecayZero catches the hit, immediately cancels the deletion, reverts the code to Active, and alerts the engineering team on Slack.",
    },
    {
      q: "Will DecayZero accidentally delete our annual tax or disaster recovery routines?",
      a: "No. You can add wildcard rules (like 'cron/annual-tax-close/*' or 'services/infra-rs/src/failover.rs') in the Policy & SLA Whitelist tab. Any endpoint matching an SLA rule is classified in Quadrant IV and completely protected from automated deprecation.",
    },
    {
      q: "How does DecayZero determine inbound references across microservices?",
      a: "DecayZero combines static AST parsing (Tree-sitter) with live runtime APM trace logs (Datadog / OpenTelemetry). An endpoint is only marked as Bloat if BOTH the static source code inbound call count is zero AND the live API Gateway / APM traces confirm zero invocations over the last 60 days.",
    },
    {
      q: "Does DecayZero modify our database schema or SQL migrations?",
      a: "Never. DecayZero maintains a strict read-only boundary over database models, schemas, and migrations (files under 'models/', 'schema/', 'migrations/'). Automated PRs are restricted exclusively to controller functions and route handlers.",
    },
  ];

  return (
    <div className="space-y-8 animate-fadeIn max-w-6xl mx-auto pb-16">
      {/* Header */}
      <div className="rounded-3xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-zinc-900/60 to-zinc-950 p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-12 -top-12 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-800/60 text-cyan-300 text-xs font-mono mb-4">
            <BookOpen className="w-3.5 h-3.5" />
            <span>DecayZero Operator & User Handbook</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Autonomous Portfolio Governance Guide
          </h1>
          <p className="mt-3 text-sm text-zinc-300 leading-relaxed">
            Everything you need to know about how DecayZero monitors codebases,
            calculates feature Net Utility, safeguards critical SLAs, and
            autonomously automates software deprecation without breaking
            production.
          </p>

          {/* Navigation Tabs */}
          <div className="mt-6 flex flex-wrap items-center gap-2 pt-4 border-t border-zinc-800/80">
            <button
              onClick={() => setActiveTab("guide")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeTab === "guide"
                  ? "bg-cyan-600 text-white shadow-lg shadow-cyan-600/30"
                  : "bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800"
              }`}
            >
              <Workflow className="w-3.5 h-3.5" />
              <span>How It Works & Operator Guide</span>
            </button>
            <button
              onClick={() => setActiveTab("calculator")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeTab === "calculator"
                  ? "bg-cyan-600 text-white shadow-lg shadow-cyan-600/30"
                  : "bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800"
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Interactive Net Utility Simulator</span>
            </button>
            <button
              onClick={() => setActiveTab("faq")}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                activeTab === "faq"
                  ? "bg-cyan-600 text-white shadow-lg shadow-cyan-600/30"
                  : "bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800"
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Frequently Asked Questions</span>
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: HOW IT WORKS & OPERATOR GUIDE */}
      {activeTab === "guide" && (
        <div className="space-y-10">
          {/* Section 1: The Core Mission */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-cyan-400" />
              1. What is DecayZero and Why Does It Exist?
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">
              Modern engineering teams accumulate hundreds of features and
              microservice endpoints every year. Over time, traffic on some
              endpoints drops to near-zero.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800">
                <span className="font-mono text-xs font-bold text-rose-400 block mb-1">
                  Scenario A: Zero-Substance Utility (Bloat)
                </span>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  The feature was an old beta experiment or obsolete sync
                  gateway. Nobody uses it, no other code imports it, but it
                  continues wasting cloud server compute, polluting the
                  codebase, and slowing down test suites.
                </p>
              </div>
              <div className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-800">
                <span className="font-mono text-xs font-bold text-amber-400 block mb-1">
                  Scenario B: Discovery Friction (Ignorance)
                </span>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  The feature is extremely helpful, but users don&apos;t know
                  where to find it. Instead, they do tedious manual work (like
                  exporting spreadsheets one-by-one). The feature doesn&apos;t
                  need deletion—it needs user awareness!
                </p>
              </div>
            </div>
            <p className="text-xs text-zinc-400 pt-1">
              <strong>DecayZero continuously solves this dilemma:</strong> It
              identifies friction and automatically surfaces Slack/in-app
              enablement tips for Scenario B, while opening test-verified GitHub
              PRs to delete Scenario A.
            </p>
          </div>

          {/* Section 2: The 4-Quadrant Framework */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              2. The 4-Quadrant Portfolio Framework
            </h2>
            <p className="text-xs text-zinc-400">
              Every route, controller, and feature is mathematically classified
              into one of four quadrants based on its Net Utility Score and user
              friction signals:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Q1 */}
              <div className="p-5 rounded-2xl border border-emerald-800/40 bg-emerald-950/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-900/40 text-emerald-300 text-xs font-bold font-mono">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                    Quadrant I: Core Value
                  </span>
                  <span className="text-[11px] text-emerald-400 font-mono">
                    Action: Active Monitor
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Essential endpoints with high invocation frequency, high Net
                  Utility, and healthy usage. These are the backbone of your
                  business and require ongoing uptime monitoring.
                </p>
              </div>

              {/* Q2 */}
              <div className="p-5 rounded-2xl border border-amber-800/40 bg-amber-950/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-900/40 text-amber-300 text-xs font-bold font-mono">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    Quadrant II: Discovery Friction
                  </span>
                  <span className="text-[11px] text-amber-400 font-mono">
                    Action: Slack Nudge CTA
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Features where PostHog analytics detect high volumes of manual
                  user workarounds. DecayZero creates a Slack Block Kit card
                  with direct documentation and in-app enable links.
                </p>
              </div>

              {/* Q3 */}
              <div className="p-5 rounded-2xl border border-rose-800/40 bg-rose-950/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-900/40 text-rose-300 text-xs font-bold font-mono">
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                    Quadrant III: True Bloat
                  </span>
                  <span className="text-[11px] text-rose-400 font-mono">
                    Action: Two-Phase Deprecation
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Confirmed dead code with 0 callers, 0 gateway traces, and low
                  utility. DecayZero stages a sandboxed Pull Request with
                  Two-Phase Tombstoning (HTTP 410) and full AST diffs.
                </p>
              </div>

              {/* Q4 */}
              <div className="p-5 rounded-2xl border border-indigo-800/40 bg-indigo-950/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-900/40 text-indigo-300 text-xs font-bold font-mono">
                    <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                    Quadrant IV: Whitelisted SLA
                  </span>
                  <span className="text-[11px] text-indigo-400 font-mono">
                    Action: Protected by Policy
                  </span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Critical low-frequency routines such as annual statutory tax
                  closes, disaster recovery failover routers, and GDPR purges.
                  Protected permanently from automated pruning.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Step-by-Step Operator Walkthrough */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-6">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Cpu className="w-5 h-5 text-cyan-400" />
              3. How to Use the Cockpit (Operator Step-by-Step)
            </h2>

            <div className="space-y-4 text-xs text-zinc-300">
              <div className="flex gap-4 items-start p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/80">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-400 font-bold font-mono">
                  1
                </span>
                <div>
                  <strong className="text-white block text-sm mb-0.5">
                    Trigger a Portfolio AST Scan
                  </strong>
                  Click the{" "}
                  <span className="text-cyan-400 font-semibold">
                    &quot;Trigger Scan&quot;
                  </span>{" "}
                  button in the top navbar. DecayZero will scan all TypeScript,
                  Python, and Rust source files in your repositories, count
                  inbound function references, query APM metrics, and compute
                  updated Net Utility scores.
                </div>
              </div>

              <div className="flex gap-4 items-start p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/80">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-400 font-bold font-mono">
                  2
                </span>
                <div>
                  <strong className="text-white block text-sm mb-0.5">
                    Explore the HITL Triage Matrix
                  </strong>
                  Navigate to the{" "}
                  <Link href="/matrix" className="text-cyan-400 underline">
                    HITL Triage Matrix
                  </Link>
                  . Click on any colored bubble in the 4-Quadrant Scatter Plot
                  to open the slide-over inspector. Review the inbound AST
                  callers, gateway invocation count, and estimated annual
                  compute waste.
                </div>
              </div>

              <div className="flex gap-4 items-start p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/80">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-400 font-bold font-mono">
                  3
                </span>
                <div>
                  <strong className="text-white block text-sm mb-0.5">
                    Send a Slack Nudge for Discovery Friction
                  </strong>
                  For features in Quadrant II (Amber), click the{" "}
                  <span className="text-amber-400 font-semibold">
                    &quot;Nudge&quot;
                  </span>{" "}
                  button. Review the Slack Block Kit card preview showing the
                  target channel and friction user count, then click
                  &quot;Dispatch Slack Enablement Nudge&quot;.
                </div>
              </div>

              <div className="flex gap-4 items-start p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/80">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-400 font-bold font-mono">
                  4
                </span>
                <div>
                  <strong className="text-white block text-sm mb-0.5">
                    Stage a Safe Two-Phase Tombstone PR
                  </strong>
                  For dead endpoints in Quadrant III (Rose), click{" "}
                  <span className="text-rose-400 font-semibold">
                    &quot;Stage for Deprecation&quot;
                  </span>
                  . Select{" "}
                  <strong>Phase 1: Two-Phase Tombstone (HTTP 410)</strong>.
                  DecayZero will inject an alert shim, run static syntax and
                  targeted unit tests, and open a GitHub PR with complete diffs
                  and telemetry justifications.
                </div>
              </div>

              <div className="flex gap-4 items-start p-3 rounded-xl bg-zinc-900/50 border border-zinc-800/80">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-400 font-bold font-mono">
                  5
                </span>
                <div>
                  <strong className="text-white block text-sm mb-0.5">
                    Protect Critical Routes in Policies & SLA
                  </strong>
                  Navigate to{" "}
                  <Link
                    href="/settings/policies"
                    className="text-cyan-400 underline"
                  >
                    Policies & SLA
                  </Link>
                  . Use the sliders to adjust your organization&apos;s rolling
                  inactivity threshold (default: 60 days) or Net Utility cutoff
                  (default: 1.50). Add wildcard patterns (e.g.{" "}
                  <code>cron/billing/*</code>) to prevent specific jobs from
                  ever being flagged.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INTERACTIVE NET UTILITY CALCULATOR */}
      {activeTab === "calculator" && (
        <div className="space-y-8">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Calculator className="w-5 h-5 text-cyan-400" />
              Interactive Net Utility Formula Simulator
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              DecayZero scores every feature using a balance of delivered value
              versus maintenance cost:
            </p>

            {/* Formula Banner */}
            <div className="p-4 rounded-xl bg-zinc-900/80 border border-zinc-800 text-center font-mono text-xs text-cyan-300">
              Net Utility = (Task Completion Rate × Estimated Hours Saved) ÷
              (Compute COGS + Entropy Score + Verification Tax)
            </div>

            {/* Interactive Sliders Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
              {/* Task Completion Rate */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300 font-medium">
                    Task Completion Rate:
                  </span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {(taskRate * 100).toFixed(0)}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={taskRate}
                  onChange={(e) => setTaskRate(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <span className="text-[11px] text-zinc-500 block">
                  Percentage of user sessions completing without error
                </span>
              </div>

              {/* Hours Saved */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300 font-medium">
                    Estimated Time Saved (Hours):
                  </span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {timeSaved.toFixed(1)} hrs
                  </span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="20.0"
                  step="0.5"
                  value={timeSaved}
                  onChange={(e) => setTimeSaved(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <span className="text-[11px] text-zinc-500 block">
                  Hours saved per user compared to manual workflow
                </span>
              </div>

              {/* Inference / Compute COGS */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300 font-medium">
                    Inference & Server Compute COGS ($):
                  </span>
                  <span className="font-mono text-cyan-400 font-bold">
                    ${cogs.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.01"
                  max="1.0"
                  step="0.02"
                  value={cogs}
                  onChange={(e) => setCogs(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <span className="text-[11px] text-zinc-500 block">
                  Direct server, GPU, or API cost per transaction
                </span>
              </div>

              {/* Entropy / Complexity Score */}
              <div className="space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300 font-medium">
                    Codebase Entropy & Complexity Score:
                  </span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {entropy.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="2.5"
                  step="0.05"
                  value={entropy}
                  onChange={(e) => setEntropy(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
                <span className="text-[11px] text-zinc-500 block">
                  Cyclomatic complexity, cyclomatic depth & dependencies
                </span>
              </div>
            </div>

            {/* Simulation Result Card */}
            <div className="mt-6 p-6 rounded-2xl border bg-zinc-900/60 border-zinc-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs text-zinc-400 block">
                    Computed Net Utility Score:
                  </span>
                  <span className="text-3xl font-extrabold font-mono text-cyan-400">
                    {simulatedScore.toFixed(2)}
                  </span>
                </div>
                <div
                  className={`px-4 py-2 rounded-xl border text-xs font-bold font-mono ${simColor}`}
                >
                  {simQuadrant}
                </div>
              </div>
              <p className="text-xs text-zinc-300">{simDesc}</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: FAQS */}
      {activeTab === "faq" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-cyan-400" />
              Frequently Asked Questions (FAQ)
            </h2>
            <p className="text-xs text-zinc-400">
              Clear answers to the most common questions about safety,
              automation, and configurations:
            </p>

            <div className="space-y-3 pt-2">
              {faqs.map((faq, index) => {
                const isOpen = openFaq === index;
                return (
                  <div
                    key={index}
                    className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 overflow-hidden transition"
                  >
                    <button
                      onClick={() => setOpenFaq(isOpen ? null : index)}
                      className="w-full flex items-center justify-between p-4 text-left text-xs font-semibold text-zinc-200 hover:bg-zinc-800/40 transition cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-cyan-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 pt-1 text-xs text-zinc-400 leading-relaxed border-t border-zinc-800/50">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Footer Quick Links */}
      <div className="p-6 rounded-2xl border border-zinc-800 bg-zinc-950 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-white">
            Ready to inspect your software portfolio?
          </h3>
          <p className="text-xs text-zinc-400">
            Jump directly into the Triage Matrix or configure your SLA policies.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/matrix"
            className="flex items-center gap-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 px-4 py-2 text-xs font-bold text-white transition shadow-lg shadow-cyan-600/20"
          >
            <span>Open HITL Matrix</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            href="/settings/policies"
            className="flex items-center gap-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 px-4 py-2 text-xs font-medium text-zinc-200 transition"
          >
            <span>Policy Settings</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
