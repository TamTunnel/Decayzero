"use client";

import React, { useState } from "react";
import { FeatureRecord, api } from "@/lib/api";
import {
  X,
  Send,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  MessageSquare,
} from "lucide-react";

interface NudgeModalProps {
  feature: FeatureRecord | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function NudgeModal({ feature, onClose, onSuccess }: NudgeModalProps) {
  const [channel, setChannel] = useState("#operations-growth");
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  if (!feature) return null;

  const handleSendNudge = async () => {
    setIsSending(true);
    setError(null);
    try {
      const res = await api.dispatchNudge(feature.id);
      setResult(res);
      setTimeout(() => {
        onSuccess();
      }, 1500);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fadeIn">
      <div className="relative w-full max-w-xl rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="rounded-xl bg-amber-500/10 p-2.5 border border-amber-500/30">
            <Sparkles className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">
              One-Click Enablement Nudge
            </h3>
            <p className="text-xs text-zinc-400">
              Contextual Slack enablement card for under-discovered feature
            </p>
          </div>
        </div>

        {/* Feature Summary */}
        <div className="rounded-xl bg-zinc-900/60 border border-zinc-800 p-4 mb-4 text-xs">
          <div className="flex justify-between items-center mb-2">
            <span className="font-mono font-bold text-zinc-200 text-sm">
              {feature.name}
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px]">
              {feature.manual_workarounds_detected} Workarounds Detected
            </span>
          </div>
          <p className="font-mono text-zinc-400 text-[11px] mb-2">
            {feature.route_path}
          </p>
          <p className="text-zinc-300 leading-relaxed">
            PostHog telemetry detected high user friction with adjacent manual
            actions (CSV exports/spreadsheets). This nudge promotes the built-in
            automated workflow directly to affected operators.
          </p>
        </div>

        {/* Channel Selector */}
        <div className="mb-4">
          <label className="block text-xs font-medium text-zinc-300 mb-1.5">
            Destination Slack Channel
          </label>
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value)}
            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 focus:border-cyan-500 focus:outline-none"
          >
            <option value="#operations-growth">
              #operations-growth (Primary Audience)
            </option>
            <option value="#general-growth">#general-growth</option>
            <option value="#product-enablement">#product-enablement</option>
            <option value="#finance-automation">#finance-automation</option>
          </select>
        </div>

        {/* Slack Card Live Preview */}
        <div className="mb-5">
          <label className="block text-xs font-medium text-zinc-400 mb-1.5 flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-zinc-500" />
            Slack Message Preview
          </label>
          <div className="rounded-xl border border-zinc-700/60 bg-zinc-900/90 p-4 text-xs font-sans shadow-inner">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-4 h-4 rounded bg-cyan-500 flex items-center justify-center text-[10px] font-bold text-black">
                D
              </div>
              <span className="font-bold text-zinc-200">DecayZero Bot</span>
              <span className="text-[10px] text-zinc-500">
                APP • Today at{" "}
                {new Date().toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className="border-l-4 border-amber-500 pl-3 py-1 bg-zinc-950/40 rounded-r">
              <h4 className="font-bold text-amber-400 mb-1">
                💡 Did you know? {feature.name} is available!
              </h4>
              <p className="text-zinc-300 mb-2 text-[11px]">
                We noticed{" "}
                <strong>{feature.manual_workarounds_detected} users</strong>{" "}
                doing manual tasks for{" "}
                <code className="text-cyan-300 bg-zinc-800 px-1 py-0.5 rounded">
                  {feature.route_path}
                </code>
                . Use the in-app engine to save an estimated{" "}
                <strong>{feature.estimated_time_saved_hrs}h</strong> per week.
              </p>
              <div className="flex gap-2 mt-2">
                <span className="rounded bg-cyan-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                  🚀 Enable In-App Tool
                </span>
                <span className="rounded border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-[10px] font-medium text-zinc-300">
                  📖 View Docs
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Error / Success Feedback */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Enablement nudge successfully posted to {channel}!</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end gap-3">
          <button
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-800 hover:text-white transition cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSendNudge}
            disabled={isSending || result !== null}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium text-white shadow-md transition cursor-pointer ${
              isSending || result !== null
                ? "bg-zinc-800 text-zinc-500 cursor-not-allowed"
                : "bg-amber-600 hover:bg-amber-500 shadow-amber-600/20 active:scale-95"
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSending ? "Dispatching..." : "Dispatch Slack Nudge"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
