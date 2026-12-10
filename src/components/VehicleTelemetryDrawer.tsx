"use client";

import React, { useEffect } from "react";
import { BatteryCharging, MapPin, Navigation, Package, Truck, X } from "lucide-react";
import type { ReliefZone, SupplyHub, Vehicle } from "@/types/ares";
import type { SelectedEntity } from "@/components/TacticalMap";

interface VehicleTelemetryDrawerProps {
  isDark: boolean;
  selected: SelectedEntity;
  vehicles: Vehicle[];
  hubs: SupplyHub[];
  zones: ReliefZone[];
  onClose: () => void;
}

export const VehicleTelemetryDrawer = React.memo(function VehicleTelemetryDrawer({
  isDark,
  selected,
  vehicles,
  hubs,
  zones,
  onClose,
}: VehicleTelemetryDrawerProps) {
  useEffect(() => {
    if (!selected) return;
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selected, onClose]);

  if (!selected) return null;

  const muted = isDark ? "text-[#98989D]" : "text-[#6E6E73]";

  const vehicle =
    selected.kind === "VEHICLE"
      ? vehicles.find((v) => v.id === selected.id)
      : undefined;
  const hub =
    selected.kind === "HUB" ? hubs.find((h) => h.id === selected.id) : undefined;
  const zone =
    selected.kind === "ZONE" ? zones.find((z) => z.id === selected.id) : undefined;

  if (!vehicle && !hub && !zone) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center p-4 sm:items-center"
      style={{
        backgroundColor: isDark ? "rgba(0, 0, 0, 0.45)" : "rgba(0, 0, 0, 0.22)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
        transition: "opacity 280ms var(--ease-apple-sheet)",
      }}
      onClick={onClose}
    >
      <section
        aria-label="Selected Entity Telemetry"
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="apple-glass animate-apple-sheet-in w-full max-w-xl rounded-2xl border p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 text-sm font-semibold">
            {vehicle && (
              <>
                <Truck
                  className="h-4 w-4"
                  style={{ color: isDark ? "#30D158" : "#1E8E3E" }}
                  aria-hidden="true"
                />
                <span>
                  Telemetry: {vehicle.callsign} ({vehicle.type})
                </span>
              </>
            )}
            {hub && (
              <>
                <Package
                  className="h-4 w-4"
                  style={{ color: isDark ? "#0A84FF" : "#0071E3" }}
                  aria-hidden="true"
                />
                <span>
                  Hub Telemetry: {hub.name} ({hub.shortCode})
                </span>
              </>
            )}
            {zone && (
              <>
                <MapPin
                  className="h-4 w-4"
                  style={{ color: isDark ? "#FF453A" : "#D70015" }}
                  aria-hidden="true"
                />
                <span>
                  Zone Telemetry: {zone.name} ({zone.shortCode})
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close telemetry panel"
            className={`rounded-full p-1.5 transition-transform duration-150 active:scale-[0.95] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF] ${
              isDark ? "hover:bg-white/10" : "hover:bg-black/10"
            }`}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {vehicle && (
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={muted}>Status</div>
              <div className="font-mono-tech mt-0.5 font-semibold">{vehicle.status}</div>
            </div>
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={`flex items-center gap-1 ${muted}`}>
                <BatteryCharging className="h-3.5 w-3.5" style={{ color: "var(--ares-green)" }} aria-hidden="true" />
                <span>Energy</span>
              </div>
              <div className="font-mono-tech mt-0.5 font-semibold">{vehicle.batteryOrFuelPct}%</div>
            </div>
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={`flex items-center gap-1 ${muted}`}>
                <Navigation className="h-3.5 w-3.5" style={{ color: "var(--ares-blue)" }} aria-hidden="true" />
                <span>Speed</span>
              </div>
              <div className="font-mono-tech mt-0.5 font-semibold">{vehicle.speedKmh} km/h</div>
            </div>
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={muted}>Route</div>
              <div className="font-mono-tech mt-0.5 font-semibold">
                {vehicle.routeNodeIds.length > 0
                  ? vehicle.routeNodeIds.join(" → ")
                  : "Standby at Hub"}
              </div>
            </div>
          </div>
        )}

        {hub && (
          <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={muted}>Water</div>
              <div className="font-mono-tech mt-0.5 font-semibold">{hub.inventory.Water}</div>
            </div>
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={muted}>Medical Kits</div>
              <div className="font-mono-tech mt-0.5 font-semibold">{hub.inventory["Medical Kits"]}</div>
            </div>
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={muted}>Food Rations</div>
              <div className="font-mono-tech mt-0.5 font-semibold">{hub.inventory["Food Rations"]}</div>
            </div>
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={muted}>Power Units</div>
              <div className="font-mono-tech mt-0.5 font-semibold">{hub.inventory["Power Units"]}</div>
            </div>
          </div>
        )}

        {zone && (
          <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={muted}>Severity</div>
              <div className="mt-0.5 font-semibold">{zone.severity}</div>
            </div>
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={muted}>Affected Population</div>
              <div className="font-mono-tech mt-0.5 font-semibold">
                {zone.populationAffected.toLocaleString()}
              </div>
            </div>
            <div className={`rounded-xl border p-2.5 ${isDark ? "border-white/10 bg-white/[0.04]" : "border-black/[0.08] bg-black/[0.03]"}`}>
              <div className={muted}>Primary Need</div>
              <div className="mt-0.5 font-semibold">{zone.activeNeed}</div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
});
