"use client";

import React from "react";
import {
  CloudLightning,
  Construction,
  FastForward,
  HeartPulse,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Wind,
} from "lucide-react";
import type { ScenarioType, SimulationSpeed } from "@/types/ares";

interface ChaosControlBarProps {
  isDark: boolean;
  speed: SimulationSpeed;
  busyScenario: ScenarioType | null;
  onTriggerScenario: (scenario: ScenarioType) => void;
  onChangeSpeed: (speed: SimulationSpeed) => void;
}

export const ChaosControlBar = React.memo(function ChaosControlBar({
  isDark,
  speed,
  busyScenario,
  onTriggerScenario,
  onChangeSpeed,
}: ChaosControlBarProps) {
  const btnBase =
    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-150 active:scale-[0.97] hover:-translate-y-[0.5px] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]";

  const mutedText = isDark ? "text-[#98989D]" : "text-[#6E6E73]";

  return (
    <nav
      aria-label="Disaster Simulator & Swarm Speed Controls"
      className="apple-glass border-b px-4 py-2.5"
    >
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`mr-1 text-xs font-semibold uppercase tracking-wider ${mutedText}`}>
            Chaos Simulator:
          </span>

          <button
            type="button"
            disabled={busyScenario !== null}
            onClick={() => onTriggerScenario("FLASH_FLOOD")}
            className={btnBase}
            style={{
              borderColor: isDark ? "rgba(10, 132, 255, 0.35)" : "rgba(0, 113, 227, 0.30)",
              backgroundColor: isDark ? "rgba(10, 132, 255, 0.14)" : "rgba(0, 113, 227, 0.08)",
              color: isDark ? "#64D2FF" : "#0071E3",
            }}
          >
            <CloudLightning className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Trigger Flash Flood</span>
          </button>

          <button
            type="button"
            disabled={busyScenario !== null}
            onClick={() => onTriggerScenario("BLOCK_HIGHWAY")}
            className={btnBase}
            style={{
              borderColor: isDark ? "rgba(255, 159, 10, 0.35)" : "rgba(178, 80, 0, 0.30)",
              backgroundColor: isDark ? "rgba(255, 159, 10, 0.14)" : "rgba(178, 80, 0, 0.08)",
              color: isDark ? "#FF9F0A" : "#B25000",
            }}
          >
            <Construction className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Block Main Highway</span>
          </button>

          <button
            type="button"
            disabled={busyScenario !== null}
            onClick={() => onTriggerScenario("MEDICAL_SOS")}
            className={btnBase}
            style={{
              borderColor: isDark ? "rgba(255, 69, 58, 0.35)" : "rgba(215, 0, 21, 0.30)",
              backgroundColor: isDark ? "rgba(255, 69, 58, 0.14)" : "rgba(215, 0, 21, 0.08)",
              color: isDark ? "#FF453A" : "#D70015",
            }}
          >
            <HeartPulse className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Critical Medical SOS</span>
          </button>

          <button
            type="button"
            disabled={busyScenario !== null}
            onClick={() => onTriggerScenario("SEVERE_WIND")}
            className={btnBase}
            style={{
              borderColor: isDark ? "rgba(255, 159, 10, 0.35)" : "rgba(178, 80, 0, 0.30)",
              backgroundColor: isDark ? "rgba(255, 159, 10, 0.12)" : "rgba(178, 80, 0, 0.08)",
              color: isDark ? "#FFD60A" : "#B25000",
            }}
          >
            <Wind className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Severe Wind Advisory</span>
          </button>

          <button
            type="button"
            disabled={busyScenario !== null}
            onClick={() => onTriggerScenario("FORCE_REROUTE")}
            className={btnBase}
            style={{
              borderColor: isDark ? "rgba(48, 209, 88, 0.35)" : "rgba(30, 142, 62, 0.30)",
              backgroundColor: isDark ? "rgba(48, 209, 88, 0.12)" : "rgba(30, 142, 62, 0.08)",
              color: isDark ? "#30D158" : "#1E8E3E",
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Force Re-Route</span>
          </button>

          <button
            type="button"
            disabled={busyScenario !== null}
            onClick={() => onTriggerScenario("RESET")}
            className={`${btnBase} ${
              isDark
                ? "border-white/15 bg-white/5 text-[#F5F5F7] hover:bg-white/10"
                : "border-black/10 bg-black/5 text-[#1D1D1F] hover:bg-black/10"
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Demo</span>
          </button>
        </div>

        {/* Segmented Pill Simulation Speed Controls */}
        <div
          className={`flex items-center gap-1 rounded-full border p-1 ${
            isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.04]"
          }`}
          role="group"
          aria-label="Simulation Speed"
        >
          <span className={`px-2 text-[11px] font-semibold ${mutedText}`}>
            Speed
          </span>
          {(
            [
              { value: 0 as SimulationSpeed, label: "Pause", icon: Pause },
              { value: 1 as SimulationSpeed, label: "1x", icon: Play },
              { value: 2 as SimulationSpeed, label: "2x", icon: FastForward },
            ] as const
          ).map(({ value, label, icon: Icon }) => {
            const active = speed === value;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeSpeed(value)}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-all duration-200 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]"
                style={
                  active
                    ? {
                        backgroundColor: isDark ? "#0A84FF" : "#0071E3",
                        color: "#FFFFFF",
                      }
                    : {
                        color: isDark ? "#F5F5F7" : "#1D1D1F",
                      }
                }
              >
                <Icon className="h-3 w-3" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
});
