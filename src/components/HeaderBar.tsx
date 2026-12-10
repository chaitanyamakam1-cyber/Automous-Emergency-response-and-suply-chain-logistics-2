"use client";

import React from "react";
import {
  Activity,
  Bot,
  Cloud,
  Moon,
  PackageCheck,
  RouteOff,
  ShieldAlert,
  Sun,
  Timer,
  UserCheck,
} from "lucide-react";
import type { SwarmKPIs } from "@/types/ares";

interface HeaderBarProps {
  kpis: SwarmKPIs;
  autonomousMode: boolean;
  briefingSource: "gemini" | "deterministic";
  isDark: boolean;
  onToggleAutonomy: () => void;
  onToggleTheme: () => void;
}

export const HeaderBar = React.memo(function HeaderBar({
  kpis,
  autonomousMode,
  briefingSource,
  isDark,
  onToggleAutonomy,
  onToggleTheme,
}: HeaderBarProps) {
  const kpiCard = isDark
    ? "bg-white/[0.04] border-white/10 text-[#F5F5F7]"
    : "bg-black/[0.025] border-black/[0.08] text-[#1D1D1F]";

  const mutedText = isDark ? "text-[#98989D]" : "text-[#6E6E73]";

  const tactileBtn =
    "transition-transform duration-150 active:scale-[0.97] hover:-translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]";

  return (
    <header className="apple-glass sticky top-0 z-30 border-b px-4 py-3">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Branding & Status */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-sm"
            style={{ backgroundColor: isDark ? "#0A84FF" : "#0071E3" }}
          >
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight sm:text-lg">
                Project A.R.E.S.
              </h1>
              <span
                className="font-mono-tech apple-pill-tactile rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{
                  backgroundColor: isDark ? "rgba(10, 132, 255, 0.16)" : "rgba(0, 113, 227, 0.12)",
                  color: isDark ? "#64D2FF" : "#0071E3",
                }}
              >
                SWARM v1.0
              </span>
            </div>
            <p className={`text-xs ${mutedText}`}>
              Autonomous Relief Emergency Swarm • Disaster Supply Command
            </p>
          </div>

          <div
            role="status"
            className="apple-pill-tactile ml-0 flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium sm:ml-2"
            style={{
              borderColor: isDark ? "rgba(48, 209, 88, 0.3)" : "rgba(30, 142, 62, 0.3)",
              backgroundColor: isDark ? "rgba(48, 209, 88, 0.12)" : "rgba(30, 142, 62, 0.10)",
              color: isDark ? "#30D158" : "#1E8E3E",
            }}
          >
            <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {briefingSource === "gemini" ? "Gemini 2.5 Flash Live" : "Cloud Run Ready (Fallback AI)"}
            </span>
          </div>
        </div>

        {/* Segmented / Pill Controls: Autonomy & Theme */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleAutonomy}
            aria-pressed={autonomousMode}
            aria-label={
              autonomousMode
                ? "Switch to Human-Approval Mode"
                : "Switch to Autonomous Swarm Mode"
            }
            className={`apple-pill-tactile inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${tactileBtn}`}
            style={
              autonomousMode
                ? {
                    borderColor: isDark ? "rgba(48, 209, 88, 0.35)" : "rgba(30, 142, 62, 0.35)",
                    backgroundColor: isDark ? "rgba(48, 209, 88, 0.14)" : "rgba(30, 142, 62, 0.10)",
                    color: isDark ? "#30D158" : "#1E8E3E",
                  }
                : {
                    borderColor: isDark ? "rgba(255, 159, 10, 0.35)" : "rgba(178, 80, 0, 0.35)",
                    backgroundColor: isDark ? "rgba(255, 159, 10, 0.14)" : "rgba(178, 80, 0, 0.10)",
                    color: isDark ? "#FF9F0A" : "#B25000",
                  }
            }
          >
            {autonomousMode ? (
              <>
                <Bot className="h-4 w-4" aria-hidden="true" />
                <span>Autonomous Mode</span>
              </>
            ) : (
              <>
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>Human-Approval Mode</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={isDark}
            aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold ${tactileBtn} ${
              isDark
                ? "border-white/15 bg-white/10 text-[#F5F5F7] hover:bg-white/15"
                : "border-black/10 bg-black/5 text-[#1D1D1F] hover:bg-black/10"
            }`}
          >
            {isDark ? (
              <>
                <Sun className="h-4 w-4" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div
        className="mx-auto mt-3 grid max-w-[1600px] grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
        aria-label="Swarm Key Performance Indicators"
      >
        <div role="status" className={`apple-card-hover rounded-xl border px-3.5 py-2.5 ${kpiCard}`}>
          <div className={`flex items-center gap-1.5 text-xs ${mutedText}`}>
            <Activity className="h-3.5 w-3.5" style={{ color: "var(--ares-blue)" }} aria-hidden="true" />
            <span>Active Missions</span>
          </div>
          <div className="font-mono-tech mt-0.5 text-lg font-semibold">{kpis.activeMissions}</div>
        </div>

        <div role="status" className={`apple-card-hover rounded-xl border px-3.5 py-2.5 ${kpiCard}`}>
          <div className={`flex items-center gap-1.5 text-xs ${mutedText}`}>
            <PackageCheck className="h-3.5 w-3.5" style={{ color: "var(--ares-green)" }} aria-hidden="true" />
            <span>Supplies Delivered</span>
          </div>
          <div className="font-mono-tech mt-0.5 text-lg font-semibold">
            {kpis.suppliesDelivered.toLocaleString()}
          </div>
        </div>

        <div role="status" className={`apple-card-hover rounded-xl border px-3.5 py-2.5 ${kpiCard}`}>
          <div className={`flex items-center gap-1.5 text-xs ${mutedText}`}>
            <Timer className="h-3.5 w-3.5" style={{ color: "var(--ares-amber)" }} aria-hidden="true" />
            <span>Avg Delivery ETA</span>
          </div>
          <div className="font-mono-tech mt-0.5 text-lg font-semibold">{kpis.avgDeliveryEtaMin}m</div>
        </div>

        <div role="status" className={`apple-card-hover rounded-xl border px-3.5 py-2.5 ${kpiCard}`}>
          <div className={`flex items-center gap-1.5 text-xs ${mutedText}`}>
            <RouteOff className="h-3.5 w-3.5" style={{ color: "var(--ares-red)" }} aria-hidden="true" />
            <span>Roads Blocked</span>
          </div>
          <div className="font-mono-tech mt-0.5 text-lg font-semibold">{kpis.roadsBlocked}</div>
        </div>

        <div role="status" className={`apple-card-hover col-span-2 rounded-xl border px-3.5 py-2.5 sm:col-span-1 ${kpiCard}`}>
          <div className={`flex items-center gap-1.5 text-xs ${mutedText}`}>
            <Bot className="h-3.5 w-3.5" style={{ color: "var(--ares-blue)" }} aria-hidden="true" />
            <span>Swarm Efficiency</span>
          </div>
          <div className="font-mono-tech mt-0.5 text-lg font-semibold">{kpis.swarmEfficiencyPct}%</div>
        </div>
      </div>
    </header>
  );
});
