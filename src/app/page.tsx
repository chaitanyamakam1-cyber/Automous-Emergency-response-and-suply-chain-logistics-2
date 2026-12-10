"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { HeaderBar } from "@/components/HeaderBar";
import { ChaosControlBar } from "@/components/ChaosControlBar";
import { TacticalMap, type SelectedEntity } from "@/components/TacticalMap";
import { AgentSwarmFeed } from "@/components/AgentSwarmFeed";
import { OrdersAndInventory } from "@/components/OrdersAndInventory";
import { VehicleTelemetryDrawer } from "@/components/VehicleTelemetryDrawer";
import { createInitialSwarmState } from "@/lib/initialData";
import { savePersistedClientState } from "@/lib/store";
import type {
  ScenarioType,
  SeverityLevel,
  SimulationSpeed,
  SupplyType,
  SwarmState,
} from "@/types/ares";

const THEME_STORAGE_KEY = "ares_theme_v1";

export default function MissionCommandPage() {
  const [state, setState] = useState<SwarmState>(() => createInitialSwarmState());
  const [isDark, setIsDark] = useState<boolean>(true);
  const [speed, setSpeed] = useState<SimulationSpeed>(1);
  const [selected, setSelected] = useState<SelectedEntity>(null);
  const [busyScenario, setBusyScenario] = useState<ScenarioType | null>(null);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Hydrate theme preference from localStorage safely on mount
  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "light") {
        setIsDark(false);
      } else if (savedTheme === "dark") {
        setIsDark(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Sync data-theme attribute on documentElement and persist choice
  useEffect(() => {
    const theme = isDark ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [isDark]);

  // Sync initial server state on mount (prevents SSR/CSR hydration mismatch)
  useEffect(() => {
    let active = true;
    fetch("/api/swarm/state")
      .then((res) => (res.ok ? res.json() : null))
      .then((serverState: SwarmState | null) => {
        if (active && serverState && Array.isArray(serverState.hubs)) {
          setState(serverState);
        }
      })
      .catch(() => {
        // Keep seeded initial state if offline
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist client snapshot safely inside useEffect
  useEffect(() => {
    savePersistedClientState(state);
  }, [state]);

  // Smooth vehicle movement & delivery completion loop
  useEffect(() => {
    if (speed === 0) return;

    const intervalMs = speed === 2 ? 450 : 900;
    const stepDelta = speed === 2 ? 0.14 : 0.08;

    const timer = setInterval(() => {
      setState((prev) => {
        const nodeMap = new Map(prev.nodes.map((n) => [n.id, n]));
        let anyDelivered = false;

        const nextVehicles = prev.vehicles.map((veh) => {
          if (veh.status !== "EN_ROUTE" || veh.routeNodeIds.length < 2) {
            return veh;
          }

          let nextIdx = veh.routeIndex;
          let nextProg = veh.progressOnSegment + (veh.isAerial ? stepDelta * 1.45 : stepDelta);

          if (nextProg >= 1) {
            nextIdx += 1;
            nextProg = 0;
          }

          // Reached destination
          if (nextIdx >= veh.routeNodeIds.length - 1) {
            const destId = veh.routeNodeIds[veh.routeNodeIds.length - 1]!;
            const destNode = nodeMap.get(destId);
            anyDelivered = true;
            return {
              ...veh,
              status: "IDLE" as const,
              currentNodeId: destId,
              coords: destNode ? { ...destNode.coords } : veh.coords,
              routeNodeIds: [],
              routeIndex: 0,
              progressOnSegment: 0,
              assignedOrderId: null,
            };
          }

          const fromNode = nodeMap.get(veh.routeNodeIds[nextIdx]!);
          const toNode = nodeMap.get(veh.routeNodeIds[nextIdx + 1]!);
          if (!fromNode || !toNode) return veh;

          const x = fromNode.coords.x + (toNode.coords.x - fromNode.coords.x) * nextProg;
          const y = fromNode.coords.y + (toNode.coords.y - fromNode.coords.y) * nextProg;

          return {
            ...veh,
            routeIndex: nextIdx,
            progressOnSegment: nextProg,
            coords: { x, y },
          };
        });

        let nextOrders = prev.orders;
        let nextKpis = prev.kpis;

        if (anyDelivered) {
          const activeOrderIds = new Set(
            nextVehicles.map((v) => v.assignedOrderId).filter(Boolean)
          );
          let newlyDeliveredUnits = 0;

          nextOrders = prev.orders.map((ord) => {
            if (
              (ord.status === "IN_TRANSIT" || ord.status === "REROUTED" || ord.status === "DISPATCHED") &&
              !activeOrderIds.has(ord.id)
            ) {
              newlyDeliveredUnits += ord.quantity;
              return { ...ord, status: "DELIVERED" as const, etaMinutes: 0 };
            }
            return ord;
          });

          const activeCount = nextOrders.filter(
            (o) => o.status === "IN_TRANSIT" || o.status === "REROUTED" || o.status === "DISPATCHED"
          ).length;

          nextKpis = {
            ...prev.kpis,
            activeMissions: activeCount,
            suppliesDelivered: prev.kpis.suppliesDelivered + newlyDeliveredUnits,
          };
        }

        return {
          ...prev,
          vehicles: nextVehicles,
          orders: nextOrders,
          kpis: nextKpis,
        };
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [speed]);

  const handleTriggerScenario = useCallback(async (scenario: ScenarioType) => {
    setBusyScenario(scenario);
    try {
      const res = await fetch("/api/swarm/scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario }),
      });
      if (res.ok) {
        const data = (await res.json()) as { state: SwarmState };
        setState(data.state);
      }
    } finally {
      setBusyScenario(null);
    }
  }, []);

  const handleToggleAutonomy = useCallback(async () => {
    await handleTriggerScenario("TOGGLE_AUTONOMY");
  }, [handleTriggerScenario]);

  const handleApproveOrder = useCallback(async (orderId: string) => {
    setBusyScenario("APPROVE_ORDER");
    try {
      const res = await fetch("/api/swarm/scenario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario: "APPROVE_ORDER", orderId }),
      });
      if (res.ok) {
        const data = (await res.json()) as { state: SwarmState };
        setState(data.state);
      }
    } finally {
      setBusyScenario(null);
    }
  }, []);

  const handleCreateOrder = useCallback(
    async (payload: {
      zoneId: string;
      supplyType: SupplyType;
      quantity: number;
      urgency: SeverityLevel;
      notes?: string;
    }) => {
      setIsSubmittingOrder(true);
      setFormError(null);
      try {
        const res = await fetch("/api/swarm/coordinate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as { state?: SwarmState; error?: string };
        if (!res.ok || !data.state) {
          setFormError(data.error ?? "Failed to dispatch relief order.");
          return;
        }
        setState(data.state);
      } catch {
        setFormError("Network error while coordinating swarm.");
      } finally {
        setIsSubmittingOrder(false);
      }
    },
    []
  );

  const pendingOrders = useMemo(
    () => state.orders.filter((o) => o.status === "PENDING_APPROVAL"),
    [state.orders]
  );

  return (
    <div
      data-theme={isDark ? "dark" : "light"}
      className="min-h-screen transition-colors duration-300"
      style={{
        backgroundColor: "var(--ares-bg)",
        color: "var(--ares-text)",
      }}
    >
      <HeaderBar
        kpis={state.kpis}
        autonomousMode={state.autonomousMode}
        briefingSource={state.briefing.source}
        isDark={isDark}
        onToggleAutonomy={handleToggleAutonomy}
        onToggleTheme={() => setIsDark((d) => !d)}
      />

      <ChaosControlBar
        isDark={isDark}
        speed={speed}
        busyScenario={busyScenario}
        onTriggerScenario={handleTriggerScenario}
        onChangeSpeed={setSpeed}
      />

      <main
        id="main-content"
        className="mx-auto flex max-w-[1600px] flex-col gap-4 p-4"
      >
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-8">
            <TacticalMap
              isDark={isDark}
              nodes={state.nodes}
              edges={state.edges}
              hubs={state.hubs}
              zones={state.zones}
              vehicles={state.vehicles}
              weather={state.weather}
              selected={selected}
              onSelect={setSelected}
            />
            <VehicleTelemetryDrawer
              isDark={isDark}
              selected={selected}
              vehicles={state.vehicles}
              hubs={state.hubs}
              zones={state.zones}
              onClose={() => setSelected(null)}
            />
          </div>

          <div className="lg:col-span-4">
            <AgentSwarmFeed
              isDark={isDark}
              logs={state.agentLogs}
              briefing={state.briefing}
              pendingOrders={pendingOrders}
              onApproveOrder={handleApproveOrder}
            />
          </div>
        </div>

        <OrdersAndInventory
          isDark={isDark}
          orders={state.orders}
          hubs={state.hubs}
          zones={state.zones}
          isSubmitting={isSubmittingOrder}
          formError={formError}
          onCreateOrder={handleCreateOrder}
        />
      </main>

      <footer
        className="apple-glass mt-4 border-t px-4 py-3 text-center text-xs"
        style={{ color: "var(--ares-muted)" }}
      >
        Project A.R.E.S. • Autonomous Relief Emergency Swarm • Built for Google Cloud Run &amp; Gemini 2.5 Flash
      </footer>
    </div>
  );
}
