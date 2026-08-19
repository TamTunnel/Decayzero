"use client";

import React, { useState } from "react";
import { FeatureRecord } from "@/lib/api";
import {
  Sparkles,
  AlertTriangle,
  Trash2,
  ShieldCheck,
  Zap,
} from "lucide-react";

interface ScatterMatrixProps {
  features: FeatureRecord[];
  onSelectFeature: (feature: FeatureRecord) => void;
  onNudge: (feature: FeatureRecord) => void;
  onStagePrune: (feature: FeatureRecord) => void;
}

export function ScatterMatrix({
  features,
  onSelectFeature,
  onNudge,
  onStagePrune,
}: ScatterMatrixProps) {
  const [hoveredFeature, setHoveredFeature] = useState<FeatureRecord | null>(
    null,
  );
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case "Core":
        return {
          fill: "#10b981",
          stroke: "#34d399",
          glow: "rgba(16,185,129,0.3)",
        };
      case "Ignorance":
        return {
          fill: "#f59e0b",
          stroke: "#fbbf24",
          glow: "rgba(245,158,11,0.3)",
        };
      case "Bloat":
        return {
          fill: "#f43f5e",
          stroke: "#fb7185",
          glow: "rgba(244,63,94,0.3)",
        };
      case "Whitelisted":
        return {
          fill: "#6366f1",
          stroke: "#818cf8",
          glow: "rgba(99,102,241,0.3)",
        };
      default:
        return {
          fill: "#71717a",
          stroke: "#a1a1aa",
          glow: "rgba(113,113,122,0.3)",
        };
    }
  };

  // SVG Chart Dimensions
  const width = 900;
  const height = 480;
  const padding = { top: 40, right: 40, bottom: 50, left: 60 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  // Coordinate scales:
  // X: 0.0 -> 10.0 (Net Utility)
  // Y: 0.0 -> 100.0 (Entropy / Friction)
  const getX = (score: number) =>
    padding.left + (Math.max(0, Math.min(10, score)) / 10) * innerWidth;
  const getY = (entropy: number) =>
    padding.top +
    innerHeight -
    (Math.max(0, Math.min(100, entropy)) / 100) * innerHeight;

  // Process features to coordinates
  const points = features.map((f) => {
    let yValue = f.entropy_score * 20.0;
    if (f.category === "Ignorance") {
      yValue = Math.min(95, 45 + f.manual_workarounds_detected / 15.0);
    } else if (f.category === "Bloat") {
      yValue = Math.min(90, 60 + f.entropy_score * 10.0);
    } else if (f.category === "Whitelisted") {
      yValue = 25.0;
    } else {
      yValue = Math.max(12, 35.0 - f.net_utility_score * 2.0);
    }

    const radius = Math.max(
      8,
      Math.min(22, Math.log10(f.invocations_last_60d + 10) * 3.5),
    );
    const cx = getX(f.net_utility_score);
    const cy = getY(yValue);

    return {
      feature: f,
      cx,
      cy,
      radius,
      colors: getCategoryColor(f.category),
    };
  });

  return (
    <div className="relative w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Zap className="w-5 h-5 text-cyan-400" />
            HITL Triage & Entropy Matrix
          </h2>
          <p className="text-xs text-zinc-400 mt-0.5">
            4-Quadrant portfolio distribution: Net Utility Score vs. System
            Inactivity & Friction
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950/40 border border-emerald-800/40 text-emerald-300">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
            <span>Q1: Core Value</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-950/40 border border-amber-800/40 text-amber-300">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_6px_#fbbf24]" />
            <span>Q2: Ignorance / Friction</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-950/40 border border-rose-800/40 text-rose-300">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shadow-[0_0_6px_#fb7185]" />
            <span>Q3: True Bloat</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-950/40 border border-indigo-800/40 text-indigo-300">
            <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 shadow-[0_0_6px_#818cf8]" />
            <span>Q4: Whitelist</span>
          </div>
        </div>
      </div>

      {/* SVG Canvas Container */}
      <div className="relative w-full overflow-x-auto rounded-xl bg-zinc-900/40 border border-zinc-800/60 p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-[460px] select-none"
          onMouseLeave={() => setHoveredFeature(null)}
        >
          {/* Grid lines */}
          {[0, 2, 4, 6, 8, 10].map((tick) => (
            <g key={`x-grid-${tick}`}>
              <line
                x1={getX(tick)}
                y1={padding.top}
                x2={getX(tick)}
                y2={padding.top + innerHeight}
                stroke="#27272a"
                strokeDasharray="3 3"
              />
              <text
                x={getX(tick)}
                y={padding.top + innerHeight + 20}
                fill="#71717a"
                fontSize="11"
                fontFamily="monospace"
                textAnchor="middle"
              >
                {tick}.0
              </text>
            </g>
          ))}

          {[0, 25, 50, 75, 100].map((tick) => (
            <g key={`y-grid-${tick}`}>
              <line
                x1={padding.left}
                y1={getY(tick)}
                x2={padding.left + innerWidth}
                y2={getY(tick)}
                stroke="#27272a"
                strokeDasharray="3 3"
              />
              <text
                x={padding.left - 12}
                y={getY(tick) + 4}
                fill="#71717a"
                fontSize="11"
                fontFamily="monospace"
                textAnchor="end"
              >
                {tick}
              </text>
            </g>
          ))}

          {/* Quadrant Crosshairs (Cutoffs: Net Utility = 4.0, Entropy = 50) */}
          <line
            x1={getX(4.0)}
            y1={padding.top}
            x2={getX(4.0)}
            y2={padding.top + innerHeight}
            stroke="#52525b"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <line
            x1={padding.left}
            y1={getY(50)}
            x2={padding.left + innerWidth}
            y2={getY(50)}
            stroke="#52525b"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Quadrant Background Labels */}
          <text
            x={padding.left + 20}
            y={padding.top + 30}
            fill="rgba(245, 158, 11, 0.4)"
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
          >
            QUADRANT II: DISCOVERY FRICTION (NUDGE)
          </text>
          <text
            x={padding.left + innerWidth - 20}
            y={padding.top + 30}
            fill="rgba(16, 185, 129, 0.4)"
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
            textAnchor="end"
          >
            QUADRANT I: CORE VALUE (MONITOR)
          </text>
          <text
            x={padding.left + 20}
            y={padding.top + innerHeight - 20}
            fill="rgba(244, 63, 94, 0.4)"
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
          >
            QUADRANT III: TRUE BLOAT (PRUNE)
          </text>
          <text
            x={padding.left + innerWidth - 20}
            y={padding.top + innerHeight - 20}
            fill="rgba(99, 102, 241, 0.4)"
            fontSize="12"
            fontWeight="bold"
            fontFamily="monospace"
            textAnchor="end"
          >
            QUADRANT IV: WHITELISTED / COMPLIANCE
          </text>

          {/* Axis Labels */}
          <text
            x={padding.left + innerWidth / 2}
            y={height - 10}
            fill="#a1a1aa"
            fontSize="12"
            fontWeight="600"
            textAnchor="middle"
          >
            Net Utility Score →
          </text>
          <text
            x={20}
            y={padding.top + innerHeight / 2}
            fill="#a1a1aa"
            fontSize="12"
            fontWeight="600"
            textAnchor="middle"
            transform={`rotate(-90 20 ${padding.top + innerHeight / 2})`}
          >
            System Inactivity & Friction →
          </text>

          {/* Scatter Points */}
          {points.map((p, idx) => (
            <g
              key={`pt-${p.feature.id}-${idx}`}
              className="cursor-pointer transition-transform hover:scale-125"
              onClick={() => onSelectFeature(p.feature)}
              onMouseEnter={(e) => {
                setHoveredFeature(p.feature);
                setTooltipPos({ x: p.cx, y: p.cy });
              }}
            >
              {/* Glow filter ring */}
              <circle
                cx={p.cx}
                cy={p.cy}
                r={p.radius + 3}
                fill={p.colors.glow}
              />
              {/* Main Point */}
              <circle
                cx={p.cx}
                cy={p.cy}
                r={p.radius}
                fill={p.colors.fill}
                stroke={p.colors.stroke}
                strokeWidth="2"
              />
            </g>
          ))}
        </svg>

        {/* Hovered Feature Floating Tooltip Card */}
        {hoveredFeature && (
          <div
            className="absolute z-50 rounded-xl border border-zinc-700 bg-zinc-950/95 p-4 shadow-2xl backdrop-blur-md max-w-xs text-xs pointer-events-auto transition-all"
            style={{
              left: `${Math.min(width - 260, Math.max(10, (tooltipPos.x / width) * 100))}%`,
              top: `${Math.min(height - 200, Math.max(20, (tooltipPos.y / height) * 100 - 15))}%`,
            }}
          >
            <div className="flex items-center justify-between gap-2 border-b border-zinc-800 pb-2 mb-2">
              <span className="font-mono font-bold text-white truncate">
                {hoveredFeature.name}
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-zinc-800 text-zinc-300">
                {hoveredFeature.category}
              </span>
            </div>

            <p className="font-mono text-zinc-400 text-[11px] mb-2 truncate">
              {hoveredFeature.route_path}
            </p>

            <div className="grid grid-cols-2 gap-2 text-[11px] text-zinc-300 mb-3 bg-zinc-900/80 p-2 rounded-lg border border-zinc-800">
              <div>
                <span className="text-zinc-500 block text-[10px]">
                  Net Utility:
                </span>
                <span className="font-mono font-bold text-cyan-400">
                  {hoveredFeature.net_utility_score.toFixed(2)}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px]">
                  60d Calls:
                </span>
                <span className="font-mono font-bold text-zinc-200">
                  {hoveredFeature.invocations_last_60d.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px]">
                  Workarounds:
                </span>
                <span className="font-mono font-bold text-amber-400">
                  {hoveredFeature.manual_workarounds_detected}
                </span>
              </div>
              <div>
                <span className="text-zinc-500 block text-[10px]">
                  AST Inbound:
                </span>
                <span className="font-mono font-bold text-indigo-400">
                  {hoveredFeature.ast_inbound_refs}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => onSelectFeature(hoveredFeature)}
                className="flex-1 rounded bg-zinc-800 hover:bg-zinc-700 py-1 px-2 text-center text-zinc-200 font-medium transition cursor-pointer"
              >
                Inspect AST
              </button>
              {hoveredFeature.category === "Ignorance" && (
                <button
                  onClick={() => onNudge(hoveredFeature)}
                  className="flex-1 rounded bg-amber-600 hover:bg-amber-500 py-1 px-2 text-center text-white font-bold transition cursor-pointer"
                >
                  Nudge
                </button>
              )}
              {hoveredFeature.category === "Bloat" && (
                <button
                  onClick={() => onStagePrune(hoveredFeature)}
                  className="flex-1 rounded bg-rose-600 hover:bg-rose-500 py-1 px-2 text-center text-white font-bold transition cursor-pointer"
                >
                  Stage PR
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between text-xs text-zinc-400 border-t border-zinc-800 pt-3 gap-2">
        <span>
          💡 Click any bubble in the matrix to inspect AST dependencies, call
          graph, and live telemetry.
        </span>
        <span className="font-mono text-zinc-500">
          Threshold: Net_Utility &lt; 1.50 = Bloat Flag
        </span>
      </div>
    </div>
  );
}
