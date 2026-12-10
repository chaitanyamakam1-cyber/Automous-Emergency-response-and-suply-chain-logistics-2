"use client";

import React, { useMemo } from "react";
import type {
  MapNode,
  ReliefZone,
  RoadEdge,
  SupplyHub,
  Vehicle,
  WeatherState,
} from "@/types/ares";

export type SelectedEntity =
  | { kind: "VEHICLE"; id: string }
  | { kind: "HUB"; id: string }
  | { kind: "ZONE"; id: string }
  | null;

interface TacticalMapProps {
  isDark: boolean;
  nodes: MapNode[];
  edges: RoadEdge[];
  hubs: SupplyHub[];
  zones: ReliefZone[];
  vehicles: Vehicle[];
  weather: WeatherState;
  selected: SelectedEntity;
  onSelect: (entity: SelectedEntity) => void;
}

export const TacticalMap = React.memo(function TacticalMap({
  isDark,
  nodes,
  edges,
  hubs,
  zones,
  vehicles,
  weather,
  selected,
  onSelect,
}: TacticalMapProps) {
  const nodeMap = useMemo(
    () => new Map<string, MapNode>(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  // Collect active ground route edge pairs so we can highlight them
  const activeRouteSegments = useMemo(() => {
    const set = new Set<string>();
    for (const v of vehicles) {
      if (v.status !== "EN_ROUTE" || v.isAerial || v.routeNodeIds.length < 2) continue;
      for (let i = 0; i < v.routeNodeIds.length - 1; i++) {
        const a = v.routeNodeIds[i];
        const b = v.routeNodeIds[i + 1];
        set.add(`${a}|${b}`);
        set.add(`${b}|${a}`);
      }
    }
    return set;
  }, [vehicles]);

  const handleKeyActivate = (
    e: React.KeyboardEvent,
    entity: SelectedEntity
  ): void => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(entity);
    }
  };

  const blue = isDark ? "#0A84FF" : "#0071E3";
  const green = isDark ? "#30D158" : "#1E8E3E";
  const amber = isDark ? "#FF9F0A" : "#B25000";
  const red = isDark ? "#FF453A" : "#D70015";
  const mutedText = isDark ? "text-[#98989D]" : "text-[#6E6E73]";

  return (
    <section
      aria-label="Interactive Tactical Disaster Map"
      className="apple-glass rounded-2xl border p-3.5"
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">
            Tactical Disaster &amp; Safe-Route Map
          </h2>
          <p className={`text-xs ${mutedText}`}>
            Weather: <span className="font-semibold">{weather.condition.replace("_", " ")}</span> •{" "}
            {weather.rainfallMmHr} mm/h rain • {weather.windSpeedKmh} km/h wind
            {weather.dronesGrounded ? " • DRONES GROUNDED" : ""}
          </p>
        </div>

        {/* Legend with distinct shapes & line patterns */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: blue }} /> Hub
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: red }} /> Relief Zone
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4" style={{ backgroundColor: blue }} /> Active Route
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-0.5 w-4 border-t-2 border-dashed"
              style={{ borderColor: green }}
            />{" "}
            Drone Corridor
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-0.5 w-4 border-t-2 border-dotted"
              style={{ borderColor: red }}
            />{" "}
            Blocked Road
          </span>
        </div>
      </div>

      <div
        className={`relative overflow-hidden rounded-xl border ${
          isDark ? "border-white/10 bg-[#070709]" : "border-black/[0.08] bg-[#EBEBF0]"
        }`}
      >
        <svg
          viewBox="0 0 1000 580"
          className="h-auto w-full select-none"
          role="img"
          aria-labelledby="ares-map-title ares-map-desc"
        >
          <title id="ares-map-title">
            Project A.R.E.S. Regional Disaster Relief Network
          </title>
          <desc id="ares-map-desc">
            Interactive tactical map showing 4 regional supply hubs, 4 disaster relief zones,
            weighted road corridors, storm cells, flood zones, and live relief trucks and aerial drones.
          </desc>

          <defs>
            <pattern
              id="ares-grid"
              width="40"
              height="40"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 40 0 L 0 0 0 40"
                fill="none"
                stroke={isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.06)"}
                strokeWidth="0.6"
              />
            </pattern>
          </defs>

          {/* Clean Thin Map Gridlines */}
          <rect width="1000" height="580" fill="url(#ares-grid)" />

          {/* Flood Zones */}
          {weather.floodZones.map((fz) => (
            <g key={fz.id}>
              <rect
                x={fz.x}
                y={fz.y}
                width={fz.width}
                height={fz.height}
                rx="18"
                fill={isDark ? "rgba(10, 132, 255, 0.12)" : "rgba(0, 113, 227, 0.12)"}
                stroke={blue}
                strokeWidth="1.25"
                strokeDasharray="6 4"
              />
              <text
                x={fz.x + fz.width / 2}
                y={fz.y + fz.height - 10}
                textAnchor="middle"
                className="font-mono-tech text-[10px] font-semibold"
                fill={blue}
              >
                FLOOD ZONE: {fz.label.toUpperCase()}
              </text>
            </g>
          ))}

          {/* Calm Storm Cells */}
          {weather.stormCells.map((sc) => (
            <g key={sc.id}>
              <circle
                cx={sc.cx}
                cy={sc.cy}
                r={sc.radius}
                fill={
                  sc.intensity === "SEVERE"
                    ? "rgba(255, 69, 58, 0.12)"
                    : "rgba(255, 159, 10, 0.11)"
                }
                stroke={sc.intensity === "SEVERE" ? red : amber}
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
              <text
                x={sc.cx}
                y={sc.cy - sc.radius + 16}
                textAnchor="middle"
                className="font-mono-tech text-[10px] font-semibold"
                fill={sc.intensity === "SEVERE" ? red : amber}
              >
                STORM: {sc.label.toUpperCase()}
              </text>
            </g>
          ))}

          {/* Road Edges */}
          {edges.map((edge) => {
            const from = nodeMap.get(edge.from);
            const to = nodeMap.get(edge.to);
            if (!from || !to) return null;

            const isActiveRoute = activeRouteSegments.has(`${edge.from}|${edge.to}`);
            const strokeColor = edge.blocked
              ? red
              : isActiveRoute
                ? blue
                : isDark
                  ? "rgba(255, 255, 255, 0.18)"
                  : "rgba(0, 0, 0, 0.22)";

            const midX = (from.coords.x + to.coords.x) / 2;
            const midY = (from.coords.y + to.coords.y) / 2;

            return (
              <g key={edge.id}>
                <line
                  x1={from.coords.x}
                  y1={from.coords.y}
                  x2={to.coords.x}
                  y2={to.coords.y}
                  stroke={strokeColor}
                  strokeWidth={edge.blocked ? 2.5 : isActiveRoute ? 3.5 : 1.75}
                  strokeDasharray={edge.blocked ? "3 5" : isActiveRoute ? "48" : undefined}
                  className={isActiveRoute && !edge.blocked ? "animate-apple-route-draw" : undefined}
                  style={{ transition: "stroke 250ms ease, stroke-width 250ms ease" }}
                />
                {edge.blocked && (
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect
                      x="-38"
                      y="-10"
                      width="76"
                      height="20"
                      rx="6"
                      fill={red}
                    />
                    <text
                      x="0"
                      y="3"
                      textAnchor="middle"
                      fill="#FFFFFF"
                      className="font-mono-tech text-[9px] font-bold"
                    >
                      ROAD BLOCKED
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Aerial Drone Corridors */}
          {vehicles
            .filter((v) => v.isAerial && v.status === "EN_ROUTE" && v.routeNodeIds.length >= 2)
            .map((drone) => {
              const start = nodeMap.get(drone.routeNodeIds[0]!);
              const end = nodeMap.get(drone.routeNodeIds[drone.routeNodeIds.length - 1]!);
              if (!start || !end) return null;
              return (
                <line
                  key={`corridor-${drone.id}`}
                  x1={start.coords.x}
                  y1={start.coords.y}
                  x2={end.coords.x}
                  y2={end.coords.y}
                  stroke={green}
                  strokeWidth="2.25"
                  strokeDasharray="7 5"
                  className="animate-apple-route-draw"
                />
              );
            })}

          {/* Junction Nodes */}
          {nodes
            .filter((n) => n.kind === "JUNCTION")
            .map((jn) => (
              <g key={jn.id} transform={`translate(${jn.coords.x}, ${jn.coords.y})`}>
                <circle
                  r="5.5"
                  fill={isDark ? "#1C1C1E" : "#FFFFFF"}
                  stroke={isDark ? "rgba(255,255,255,0.28)" : "rgba(0,0,0,0.3)"}
                  strokeWidth="1.75"
                />
                <text
                  y="18"
                  textAnchor="middle"
                  className="font-mono-tech text-[9px]"
                  fill={isDark ? "#98989D" : "#6E6E73"}
                >
                  {jn.id}
                </text>
              </g>
            ))}

          {/* Supply Hubs */}
          {hubs.map((hub) => {
            const isSelected = selected?.kind === "HUB" && selected.id === hub.id;
            const totalUnits =
              hub.inventory.Water +
              hub.inventory["Medical Kits"] +
              hub.inventory["Food Rations"] +
              hub.inventory["Power Units"];

            return (
              <g
                key={hub.id}
                transform={`translate(${hub.coords.x}, ${hub.coords.y})`}
                role="button"
                tabIndex={0}
                aria-label={`Supply Hub ${hub.name}, total stock ${totalUnits} units`}
                onClick={() => onSelect({ kind: "HUB", id: hub.id })}
                onKeyDown={(e) => handleKeyActivate(e, { kind: "HUB", id: hub.id })}
                className="cursor-pointer focus:outline-none"
              >
                {isSelected && (
                  <rect
                    x="-26"
                    y="-26"
                    width="52"
                    height="52"
                    rx="14"
                    fill="none"
                    stroke={blue}
                    strokeWidth="2.5"
                  />
                )}
                <rect
                  x="-20"
                  y="-20"
                  width="40"
                  height="40"
                  rx="10"
                  fill={blue}
                  stroke="#FFFFFF"
                  strokeWidth="1.75"
                />
                <text
                  y="4"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  className="font-mono-tech text-[11px] font-bold"
                >
                  {hub.shortCode}
                </text>
                <rect
                  x="-42"
                  y="24"
                  width="84"
                  height="18"
                  rx="6"
                  fill={isDark ? "rgba(28, 28, 30, 0.9)" : "rgba(255, 255, 255, 0.92)"}
                  stroke={isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.12)"}
                />
                <text
                  y="36"
                  textAnchor="middle"
                  fill={isDark ? "#F5F5F7" : "#1D1D1F"}
                  className="font-mono-tech text-[10px] font-semibold"
                >
                  {totalUnits} units
                </text>
              </g>
            );
          })}

          {/* Disaster Relief Zones */}
          {zones.map((zone) => {
            const isSelected = selected?.kind === "ZONE" && selected.id === zone.id;
            const zoneColor =
              zone.severity === "Critical"
                ? red
                : zone.severity === "High"
                  ? amber
                  : green;

            return (
              <g
                key={zone.id}
                transform={`translate(${zone.coords.x}, ${zone.coords.y})`}
                role="button"
                tabIndex={0}
                aria-label={`Relief Zone ${zone.name}, severity ${zone.severity}`}
                onClick={() => onSelect({ kind: "ZONE", id: zone.id })}
                onKeyDown={(e) => handleKeyActivate(e, { kind: "ZONE", id: zone.id })}
                className="cursor-pointer focus:outline-none"
              >
                {zone.severity === "Critical" && (
                  <circle
                    r="24"
                    fill="none"
                    stroke={red}
                    strokeWidth="2"
                    className="animate-apple-hazard-ripple"
                  />
                )}
                {isSelected && (
                  <circle
                    r="28"
                    fill="none"
                    stroke={blue}
                    strokeWidth="2.5"
                  />
                )}
                <circle
                  r="20"
                  fill={zoneColor}
                  stroke="#FFFFFF"
                  strokeWidth="1.75"
                />
                <text
                  y="4"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  className="font-mono-tech text-[11px] font-bold"
                >
                  {zone.shortCode}
                </text>
                <rect
                  x="-54"
                  y="24"
                  width="108"
                  height="18"
                  rx="6"
                  fill={isDark ? "rgba(28, 28, 30, 0.92)" : "rgba(255, 255, 255, 0.94)"}
                  stroke={zoneColor}
                />
                <text
                  y="36"
                  textAnchor="middle"
                  fill={isDark ? "#F5F5F7" : "#1D1D1F"}
                  className="font-mono-tech text-[9px] font-bold"
                >
                  {zone.shortCode} • {zone.severity.toUpperCase()}
                </text>
              </g>
            );
          })}

          {/* Fleet Vehicles (Trucks + Drones) */}
          {vehicles.map((veh) => {
            const isSelected = selected?.kind === "VEHICLE" && selected.id === veh.id;
            const fill =
              veh.status === "GROUNDED"
                ? isDark
                  ? "#636366"
                  : "#8E8E93"
                : veh.isAerial
                  ? green
                  : blue;

            return (
              <g
                key={veh.id}
                transform={`translate(${veh.coords.x}, ${veh.coords.y})`}
                role="button"
                tabIndex={0}
                aria-label={`Vehicle ${veh.callsign}, ${veh.type}, status ${veh.status}`}
                onClick={() => onSelect({ kind: "VEHICLE", id: veh.id })}
                onKeyDown={(e) => handleKeyActivate(e, { kind: "VEHICLE", id: veh.id })}
                className="apple-vehicle-transition cursor-pointer focus:outline-none"
              >
                {isSelected && (
                  <circle r="18" fill="none" stroke={amber} strokeWidth="2.5" />
                )}
                {veh.isAerial ? (
                  <polygon
                    points="0,-13 12,0 0,13 -12,0"
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth="1.75"
                  />
                ) : (
                  <rect
                    x="-11"
                    y="-11"
                    width="22"
                    height="22"
                    rx="6"
                    fill={fill}
                    stroke="#FFFFFF"
                    strokeWidth="1.75"
                  />
                )}
                <text
                  y="-16"
                  textAnchor="middle"
                  fill={isDark ? "#F5F5F7" : "#1D1D1F"}
                  className="font-mono-tech text-[9px] font-bold"
                >
                  {veh.callsign}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
});
