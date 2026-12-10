"use client";

import React from "react";
import { ArrowRight, CheckCircle2, Sparkles, ShieldAlert } from "lucide-react";
import type { AgentLogEntry, ReliefOrder, TacticalBriefing } from "@/types/ares";

interface AgentSwarmFeedProps {
  isDark: boolean;
  logs: AgentLogEntry[];
  briefing: TacticalBriefing;
  pendingOrders: ReliefOrder[];
  onApproveOrder: (orderId: string) => void;
}

function getAgentBadgeStyle(
  agent: AgentLogEntry["agent"],
  isDark: boolean
): React.CSSProperties {
  switch (agent) {
    case "WEATHER_HAZARD":
      return {
        backgroundColor: isDark ? "rgba(10, 132, 255, 0.16)" : "rgba(0, 113, 227, 0.10)",
        color: isDark ? "#64D2FF" : "#0071E3",
        borderColor: isDark ? "rgba(10, 132, 255, 0.35)" : "rgba(0, 113, 227, 0.25)",
      };
    case "SUPPLY_INVENTORY":
      return {
        backgroundColor: isDark ? "rgba(48, 209, 88, 0.16)" : "rgba(30, 142, 62, 0.10)",
        color: isDark ? "#30D158" : "#1E8E3E",
        borderColor: isDark ? "rgba(48, 209, 88, 0.35)" : "rgba(30, 142, 62, 0.25)",
      };
    case "SAFE_ROUTING":
      return {
        backgroundColor: isDark ? "rgba(255, 159, 10, 0.16)" : "rgba(178, 80, 0, 0.10)",
        color: isDark ? "#FF9F0A" : "#B25000",
        borderColor: isDark ? "rgba(255, 159, 10, 0.35)" : "rgba(178, 80, 0, 0.25)",
      };
    case "FLEET_DISPATCH":
      return {
        backgroundColor: isDark ? "rgba(100, 210, 255, 0.16)" : "rgba(0, 113, 227, 0.10)",
        color: isDark ? "#0A84FF" : "#0071E3",
        borderColor: isDark ? "rgba(100, 210, 255, 0.35)" : "rgba(0, 113, 227, 0.25)",
      };
    case "COMMANDER":
      return {
        backgroundColor: isDark ? "rgba(255, 69, 58, 0.16)" : "rgba(215, 0, 21, 0.10)",
        color: isDark ? "#FF453A" : "#D70015",
        borderColor: isDark ? "rgba(255, 69, 58, 0.35)" : "rgba(215, 0, 21, 0.25)",
      };
  }
}

export const AgentSwarmFeed = React.memo(function AgentSwarmFeed({
  isDark,
  logs,
  briefing,
  pendingOrders,
  onApproveOrder,
}: AgentSwarmFeedProps) {
  const subCard = isDark
    ? "bg-white/[0.04] border-white/10"
    : "bg-black/[0.025] border-black/[0.08]";

  const muted = isDark ? "text-[#98989D]" : "text-[#6E6E73]";

  return (
    <aside
      aria-label="5-Agent Swarm Orchestration Feed"
      className="apple-glass flex flex-col gap-3 rounded-2xl border p-3.5"
    >
      {/* Gemini Commander Briefing */}
      <div
        className="animate-apple-fade-up rounded-xl border p-3"
        style={{
          borderColor: isDark ? "rgba(10, 132, 255, 0.3)" : "rgba(0, 113, 227, 0.25)",
          backgroundColor: isDark ? "rgba(10, 132, 255, 0.10)" : "rgba(0, 113, 227, 0.06)",
        }}
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: isDark ? "#0A84FF" : "#0071E3" }}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Commander Tactical Briefing</span>
          </div>
          <span
            className="font-mono-tech apple-pill-tactile rounded-full px-2 py-0.5 text-[10px] font-semibold"
            style={{
              backgroundColor: isDark ? "rgba(10, 132, 255, 0.18)" : "rgba(0, 113, 227, 0.12)",
              color: isDark ? "#64D2FF" : "#0071E3",
            }}
          >
            {briefing.source === "gemini" ? briefing.model : "DETERMINISTIC FALLBACK"}
          </span>
        </div>
        <p className="text-xs leading-relaxed">{briefing.summary}</p>
        <p className={`mt-1.5 text-xs ${muted}`}>
          <span className="font-semibold">Action:</span> {briefing.recommendedAction}
        </p>
      </div>

      {/* Human-in-the-Loop Pending Approvals */}
      {pendingOrders.length > 0 && (
        <div className="space-y-2" aria-live="polite">
          {pendingOrders.map((order) => (
            <div
              key={order.id}
              className="animate-apple-fade-up rounded-xl border p-2.5"
              style={{
                borderColor: isDark ? "rgba(255, 159, 10, 0.4)" : "rgba(178, 80, 0, 0.35)",
                backgroundColor: isDark ? "rgba(255, 159, 10, 0.12)" : "rgba(178, 80, 0, 0.08)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className="flex items-center gap-1.5 text-xs font-semibold"
                  style={{ color: isDark ? "#FF9F0A" : "#B25000" }}
                >
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  <span>Approval Required: {order.id}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onApproveOrder(order.id)}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold text-white transition-transform duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#30D158]"
                  style={{ backgroundColor: isDark ? "#30D158" : "#1E8E3E", color: isDark ? "#0A0A0C" : "#FFFFFF" }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Approve Dispatch</span>
                </button>
              </div>
              <p className="mt-1 text-xs">
                {order.quantity} {order.supplyType} → {order.zoneName} ({order.urgency})
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Live Agent Reasoning Stream */}
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight">5-Agent Swarm Feed</h2>
        <span className={`font-mono-tech text-[11px] ${muted}`}>
          {logs.length} events
        </span>
      </div>

      <div
        aria-live="polite"
        aria-relevant="additions"
        className="max-h-[420px] space-y-2 overflow-y-auto pr-1"
      >
        {logs.map((entry) => (
          <div
            key={entry.id}
            className={`animate-apple-fade-up apple-card-hover rounded-xl border p-2.5 ${subCard}`}
          >
            <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
              <div className="flex items-center gap-1.5">
                <span
                  className="apple-pill-tactile rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                  style={getAgentBadgeStyle(entry.agent, isDark)}
                >
                  {entry.agentLabel}
                </span>
                {entry.targetAgent && (
                  <span className={`flex items-center gap-0.5 text-[10px] ${muted}`}>
                    <ArrowRight className="h-2.5 w-2.5" aria-hidden="true" />
                    {entry.targetAgent.replace("_", " ")}
                  </span>
                )}
              </div>
              <span className={`font-mono-tech text-[10px] ${muted}`}>
                {entry.timestamp.slice(11, 19)}Z
              </span>
            </div>
            <p className="text-xs leading-snug">{entry.message}</p>
          </div>
        ))}
      </div>
    </aside>
  );
});
