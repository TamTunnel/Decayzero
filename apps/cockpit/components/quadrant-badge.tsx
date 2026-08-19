import React from "react";
import { Sparkles, AlertTriangle, Trash2, ShieldCheck } from "lucide-react";

interface QuadrantBadgeProps {
  category: "Core" | "Ignorance" | "Bloat" | "Whitelisted" | string;
  size?: "sm" | "md" | "lg";
  showIcon?: boolean;
}

export function QuadrantBadge({
  category,
  size = "md",
  showIcon = true,
}: QuadrantBadgeProps) {
  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-2.5 py-1 text-xs",
    lg: "px-3 py-1.5 text-sm",
  }[size];

  switch (category) {
    case "Core":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 ${sizeClasses}`}
        >
          {showIcon && <Sparkles className="w-3 h-3 text-emerald-400" />}
          Core Value
        </span>
      );
    case "Ignorance":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 ${sizeClasses}`}
        >
          {showIcon && <AlertTriangle className="w-3 h-3 text-amber-400" />}
          Discovery Friction
        </span>
      );
    case "Bloat":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30 ${sizeClasses}`}
        >
          {showIcon && <Trash2 className="w-3 h-3 text-rose-400" />}
          True Bloat
        </span>
      );
    case "Whitelisted":
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 ${sizeClasses}`}
        >
          {showIcon && <ShieldCheck className="w-3 h-3 text-indigo-400" />}
          Whitelisted
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700 ${sizeClasses}`}
        >
          {category}
        </span>
      );
  }
}

export function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case "Active":
      return (
        <span className="px-2 py-0.5 text-xs font-mono rounded bg-emerald-950/60 text-emerald-300 border border-emerald-800/40">
          ● Active
        </span>
      );
    case "Friction_Flagged":
      return (
        <span className="px-2 py-0.5 text-xs font-mono rounded bg-amber-950/60 text-amber-300 border border-amber-800/40 animate-pulse">
          ▲ Nudge Pending
        </span>
      );
    case "Tombstoned":
      return (
        <span className="px-2 py-0.5 text-xs font-mono rounded bg-purple-950/60 text-purple-300 border border-purple-800/40">
          ⚰ HTTP 410 Shim
        </span>
      );
    case "Prune_PR_Created":
      return (
        <span className="px-2 py-0.5 text-xs font-mono rounded bg-cyan-950/60 text-cyan-300 border border-cyan-800/40">
          ⌥ PR Opened
        </span>
      );
    case "Archived":
      return (
        <span className="px-2 py-0.5 text-xs font-mono rounded bg-zinc-800 text-zinc-400 border border-zinc-700">
          ✖ Archived
        </span>
      );
    default:
      return (
        <span className="px-2 py-0.5 text-xs font-mono rounded bg-zinc-800 text-zinc-300">
          {status}
        </span>
      );
  }
}
