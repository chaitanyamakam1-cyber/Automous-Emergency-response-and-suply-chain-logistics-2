import type {
  AgentLogEntry,
  AgentRole,
  ReliefOrder,
  RouteResult,
  ScenarioType,
  SupplyHub,
  SupplyType,
  SwarmKPIs,
  SwarmState,
  Vehicle,
} from "@/types/ares";
import { findSafeRoute } from "@/lib/routing";
import { buildDeterministicBriefing, generateTacticalBriefing } from "@/lib/geminiService";
import { createInitialSwarmState } from "@/lib/initialData";
import { logEvent } from "@/lib/logger";
import type { CoordinateRequestInput } from "@/lib/validation";

const AGENT_LABELS: Record<AgentRole, string> = {
  WEATHER_HAZARD: "Weather & Hazard Agent",
  SUPPLY_INVENTORY: "Supply & Inventory Agent",
  SAFE_ROUTING: "Safe-Routing Agent",
  FLEET_DISPATCH: "Fleet Dispatch Agent",
  COMMANDER: "Commander Agent",
};

function makeLog(
  agent: AgentRole,
  message: string,
  severity: AgentLogEntry["severity"] = "info",
  options?: { targetAgent?: AgentRole; orderId?: string; aiPowered?: boolean }
): AgentLogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    agent,
    agentLabel: AGENT_LABELS[agent],
    message,
    severity,
    ...options,
  };
}

export function appendLogs(state: SwarmState, entries: AgentLogEntry[]): void {
  state.agentLogs = [...entries, ...state.agentLogs].slice(0, 40);
}

export function recomputeKPIs(state: SwarmState): SwarmKPIs {
  const activeOrders = state.orders.filter(
    (o) => o.status === "IN_TRANSIT" || o.status === "DISPATCHED" || o.status === "REROUTED"
  );
  const deliveredOrders = state.orders.filter((o) => o.status === "DELIVERED");
  const blockedRoads = state.edges.filter((e) => e.blocked).length;

  const avgEta =
    activeOrders.length > 0
      ? Math.round(activeOrders.reduce((sum, o) => sum + o.etaMinutes, 0) / activeOrders.length)
      : 0;

  const blockedOrders = state.orders.filter((o) => o.status === "BLOCKED").length;
  const efficiencyBase = 98 - blockedRoads * 2 - blockedOrders * 10;
  const swarmEfficiencyPct = Math.max(55, Math.min(99, efficiencyBase));

  const deliveredUnits =
    1420 + deliveredOrders.reduce((sum, o) => sum + o.quantity, 0);

  return {
    activeMissions: activeOrders.length,
    suppliesDelivered: deliveredUnits,
    avgDeliveryEtaMin: avgEta,
    roadsBlocked: blockedRoads,
    swarmEfficiencyPct,
  };
}

/**
 * Agent 1: Weather & Hazard Agent
 * Evaluates current weather and road hazard status for a target zone.
 */
export function runWeatherHazardAgent(state: SwarmState, targetZoneName: string): AgentLogEntry {
  const blockedCount = state.edges.filter((e) => e.blocked).length;
  const msg = state.weather.dronesGrounded
    ? `SEVERE WIND (${state.weather.windSpeedKmh} km/h): Aerial drones grounded. ${blockedCount} road(s) blocked near ${targetZoneName}.`
    : `Weather ${state.weather.condition} (${state.weather.rainfallMmHr} mm/h rain). ${blockedCount} road(s) blocked; drone corridors clear for ${targetZoneName}.`;

  return makeLog("WEATHER_HAZARD", msg, state.weather.dronesGrounded || blockedCount > 0 ? "warning" : "info", {
    targetAgent: "SUPPLY_INVENTORY",
  });
}

/**
 * Agent 2: Supply & Inventory Agent
 * Scans all 4 regional hubs and selects the optimal stocked hub for the requested supply.
 */
export function runSupplyInventoryAgent(
  state: SwarmState,
  supplyType: SupplyType,
  quantity: number
): { hub: SupplyHub | null; log: AgentLogEntry } {
  const candidates = state.hubs
    .filter((h) => h.inventory[supplyType] >= quantity)
    .sort((a, b) => b.inventory[supplyType] - a.inventory[supplyType]);

  if (candidates.length === 0) {
    return {
      hub: null,
      log: makeLog(
        "SUPPLY_INVENTORY",
        `Insufficient ${supplyType} reserves across all 4 hubs for ${quantity} units.`,
        "critical",
        { targetAgent: "COMMANDER" }
      ),
    };
  }

  const bestHub = candidates[0]!;
  return {
    hub: bestHub,
    log: makeLog(
      "SUPPLY_INVENTORY",
      `Allocated ${quantity} ${supplyType} from ${bestHub.name} (${bestHub.inventory[supplyType]} in stock).`,
      "success",
      { targetAgent: "SAFE_ROUTING" }
    ),
  };
}

/**
 * Agent 3: Safe-Routing Agent
 * Computes the lowest-risk Dijkstra path or aerial drone corridor.
 */
export function runSafeRoutingAgent(
  state: SwarmState,
  fromNodeId: string,
  toNodeId: string,
  preferDrone: boolean
): { route: RouteResult; log: AgentLogEntry } {
  const route = findSafeRoute({
    fromNodeId,
    toNodeId,
    nodes: state.nodes,
    edges: state.edges,
    dronesGrounded: state.weather.dronesGrounded,
    preferDrone,
  });

  const severity = !route.found ? "critical" : route.mode === "DRONE" ? "warning" : "info";
  const log = makeLog(
    "SAFE_ROUTING",
    `${route.mode} route ${route.found ? `locked (${route.totalDistanceKm} km, ETA ${route.etaMinutes}m, Safety ${route.safetyScore}%)` : "UNAVAILABLE"}: ${route.reason}`,
    severity,
    { targetAgent: "FLEET_DISPATCH" }
  );

  return { route, log };
}

/**
 * Agent 4: Fleet Dispatch Agent
 * Selects an idle vehicle matching the route mode, deducts inventory, and updates vehicle telemetry.
 */
export function runFleetDispatchAgent(params: {
  state: SwarmState;
  hub: SupplyHub;
  route: RouteResult;
  order: ReliefOrder;
}): { vehicle: Vehicle | null; log: AgentLogEntry } {
  const { state, hub, route, order } = params;

  if (!route.found) {
    order.status = "BLOCKED";
    return {
      vehicle: null,
      log: makeLog(
        "FLEET_DISPATCH",
        `Cannot dispatch ${order.id}: no safe ground or aerial corridor available.`,
        "critical",
        { targetAgent: "COMMANDER", orderId: order.id }
      ),
    };
  }

  const desiredType = route.mode === "DRONE" ? "DRONE" : "TRUCK";
  const availableVehicles = state.vehicles.filter(
    (v) =>
      v.type === desiredType &&
      v.status === "IDLE" &&
      !(v.isAerial && state.weather.dronesGrounded)
  );

  // Fallback to any idle vehicle if preferred type is busy (unless drones are grounded)
  const selected =
    availableVehicles.find((v) => v.homeHubId === hub.id) ??
    availableVehicles[0] ??
    state.vehicles.find(
      (v) => v.status === "IDLE" && !(v.isAerial && state.weather.dronesGrounded)
    ) ??
    null;

  if (!selected) {
    order.status = "PENDING_APPROVAL";
    order.requiresApproval = true;
    return {
      vehicle: null,
      log: makeLog(
        "FLEET_DISPATCH",
        `All compatible vehicles currently deployed. ${order.id} queued for Commander prioritization.`,
        "warning",
        { targetAgent: "COMMANDER", orderId: order.id }
      ),
    };
  }

  // Deduct inventory from hub
  hub.inventory[order.supplyType] = Math.max(0, hub.inventory[order.supplyType] - order.quantity);

  // Assign vehicle and set route
  selected.status = "EN_ROUTE";
  selected.currentNodeId = hub.nodeId;
  selected.coords = { ...hub.coords };
  selected.routeNodeIds = [...route.nodeIds];
  selected.routeIndex = 0;
  selected.progressOnSegment = 0;
  selected.assignedOrderId = order.id;

  order.assignedVehicleId = selected.id;
  order.assignedVehicleCallsign = selected.callsign;
  order.routeNodeIds = [...route.nodeIds];
  order.etaMinutes = route.etaMinutes;
  order.safetyScore = route.safetyScore;
  order.isDroneAirlift = selected.isAerial || route.mode === "DRONE";
  order.status = order.requiresApproval ? "PENDING_APPROVAL" : "IN_TRANSIT";

  if (order.requiresApproval) {
    selected.status = "IDLE";
    selected.routeNodeIds = [];
  }

  const msg = order.requiresApproval
    ? `Staged ${selected.callsign} for ${order.id} (${order.quantity} ${order.supplyType} -> ${order.zoneName}). Awaiting Human-in-the-Loop approval.`
    : `Dispatched ${selected.callsign} on ${order.id}: ${order.quantity} ${order.supplyType} from ${hub.shortCode} to ${order.zoneName} (ETA ${route.etaMinutes}m).`;

  return {
    vehicle: selected,
    log: makeLog("FLEET_DISPATCH", msg, order.requiresApproval ? "warning" : "success", {
      targetAgent: "COMMANDER",
      orderId: order.id,
    }),
  };
}

/**
 * Full 5-Agent Swarm Coordination Pipeline for a new Relief SOS Order.
 */
export async function coordinateReliefOrder(
  state: SwarmState,
  input: CoordinateRequestInput
): Promise<{ state: SwarmState; order: ReliefOrder }> {
  const zone = state.zones.find((z) => z.id === input.zoneId);
  if (!zone) {
    throw new Error(`Unknown relief zone: ${input.zoneId}`);
  }

  const orderId = `ORD-${1000 + state.orders.length + 1}`;
  const requiresApproval = !state.autonomousMode && input.urgency === "Critical";

  const order: ReliefOrder = {
    id: orderId,
    zoneId: zone.id,
    zoneName: zone.name,
    hubId: null,
    hubName: null,
    supplyType: input.supplyType,
    quantity: input.quantity,
    urgency: input.urgency,
    status: requiresApproval ? "PENDING_APPROVAL" : "DISPATCHED",
    assignedVehicleId: null,
    assignedVehicleCallsign: null,
    routeNodeIds: [],
    etaMinutes: 0,
    safetyScore: 0,
    isDroneAirlift: false,
    createdAt: new Date().toISOString(),
    requiresApproval,
    notes: input.notes,
  };

  // 1. Weather & Hazard Agent
  const weatherLog = runWeatherHazardAgent(state, zone.name);

  // 2. Supply & Inventory Agent
  const { hub, log: supplyLog } = runSupplyInventoryAgent(
    state,
    input.supplyType,
    input.quantity
  );

  const logs: AgentLogEntry[] = [weatherLog, supplyLog];

  if (hub) {
    order.hubId = hub.id;
    order.hubName = hub.name;

    // 3. Safe-Routing Agent
    const preferDrone = input.urgency === "Critical" && input.supplyType === "Medical Kits";
    const { route, log: routeLog } = runSafeRoutingAgent(
      state,
      hub.nodeId,
      zone.nodeId,
      preferDrone
    );
    logs.push(routeLog);

    // 4. Fleet Dispatch Agent
    const { log: dispatchLog } = runFleetDispatchAgent({ state, hub, route, order });
    logs.push(dispatchLog);
  } else {
    order.status = "BLOCKED";
  }

  state.orders = [order, ...state.orders];

  // 5. Commander Agent (Gemini + Deterministic Fallback)
  state.kpis = recomputeKPIs(state);
  const briefing = await generateTacticalBriefing(
    state,
    `New ${input.urgency} SOS from ${zone.name} for ${input.quantity} ${input.supplyType}`
  );
  state.briefing = briefing;
  state.lastUpdated = new Date().toISOString();
  state.version += 1;

  logs.push(
    makeLog(
      "COMMANDER",
      `Briefing (${briefing.source === "gemini" ? "Gemini AI" : "Deterministic"}): ${briefing.summary}`,
      "info",
      { orderId: order.id, aiPowered: briefing.source === "gemini" }
    )
  );

  appendLogs(state, logs.reverse());

  logEvent("INFO", "agents", "Coordinated relief order", {
    orderId: order.id,
    zoneId: zone.id,
    status: order.status,
    vehicle: order.assignedVehicleCallsign,
  });

  return { state, order };
}

/**
 * Re-evaluates all active missions when road blocks or wind advisories change.
 */
function rerouteActiveMissions(state: SwarmState, reason: string): AgentLogEntry[] {
  const logs: AgentLogEntry[] = [];

  for (const order of state.orders) {
    if (order.status === "DELIVERED" || order.status === "PENDING_APPROVAL") continue;
    const zone = state.zones.find((z) => z.id === order.zoneId);
    const hub = state.hubs.find((h) => h.id === order.hubId);
    if (!zone || !hub) continue;

    const vehicle = state.vehicles.find((v) => v.id === order.assignedVehicleId);

    // If vehicle is a drone and drones are now grounded, try switching to an idle truck
    if (vehicle?.isAerial && state.weather.dronesGrounded) {
      vehicle.status = "GROUNDED";
      vehicle.assignedOrderId = null;
      vehicle.routeNodeIds = [];

      const { route } = runSafeRoutingAgent(state, hub.nodeId, zone.nodeId, false);
      const spareTruck = state.vehicles.find((v) => v.type === "TRUCK" && v.status === "IDLE");

      if (route.found && spareTruck) {
        spareTruck.status = "EN_ROUTE";
        spareTruck.currentNodeId = hub.nodeId;
        spareTruck.coords = { ...hub.coords };
        spareTruck.routeNodeIds = [...route.nodeIds];
        spareTruck.routeIndex = 0;
        spareTruck.progressOnSegment = 0;
        spareTruck.assignedOrderId = order.id;

        order.assignedVehicleId = spareTruck.id;
        order.assignedVehicleCallsign = spareTruck.callsign;
        order.routeNodeIds = [...route.nodeIds];
        order.etaMinutes = route.etaMinutes;
        order.safetyScore = route.safetyScore;
        order.isDroneAirlift = false;
        order.status = "REROUTED";

        logs.push(
          makeLog(
            "FLEET_DISPATCH",
            `Wind advisory grounded ${vehicle.callsign}. Reassigned ${order.id} to ${spareTruck.callsign} via ground corridor (ETA ${route.etaMinutes}m).`,
            "warning",
            { targetAgent: "COMMANDER", orderId: order.id }
          )
        );
      } else {
        order.status = "BLOCKED";
        logs.push(
          makeLog(
            "SAFE_ROUTING",
            `${order.id} stalled: ${vehicle.callsign} grounded and no idle ground truck available.`,
            "critical",
            { targetAgent: "COMMANDER", orderId: order.id }
          )
        );
      }
      continue;
    }

    // For ground trucks, check if their current route hits a blocked edge
    if (vehicle && !vehicle.isAerial && vehicle.routeNodeIds.length >= 2) {
      let routeCompromised = false;
      for (let i = 0; i < vehicle.routeNodeIds.length - 1; i++) {
        const a = vehicle.routeNodeIds[i];
        const b = vehicle.routeNodeIds[i + 1];
        const edge = state.edges.find(
          (e) => (e.from === a && e.to === b) || (e.from === b && e.to === a)
        );
        if (edge?.blocked) {
          routeCompromised = true;
          break;
        }
      }

      if (routeCompromised) {
        const originNode = vehicle.routeNodeIds[vehicle.routeIndex] ?? hub.nodeId;
        const { route } = runSafeRoutingAgent(state, originNode, zone.nodeId, false);
        if (route.found && route.mode === "GROUND") {
          vehicle.routeNodeIds = [...route.nodeIds];
          vehicle.routeIndex = 0;
          vehicle.progressOnSegment = 0;
          order.routeNodeIds = [...route.nodeIds];
          order.etaMinutes = route.etaMinutes;
          order.safetyScore = route.safetyScore;
          order.status = "REROUTED";

          logs.push(
            makeLog(
              "SAFE_ROUTING",
              `Rerouted ${vehicle.callsign} (${order.id}) around ${reason} -> ${route.nodeIds.join(" → ")} (ETA ${route.etaMinutes}m).`,
              "warning",
              { targetAgent: "FLEET_DISPATCH", orderId: order.id }
            )
          );
        } else if (route.found && route.mode === "DRONE") {
          const idleDrone = state.vehicles.find((v) => v.type === "DRONE" && v.status === "IDLE");
          if (idleDrone) {
            vehicle.status = "IDLE";
            vehicle.assignedOrderId = null;
            vehicle.routeNodeIds = [];

            idleDrone.status = "EN_ROUTE";
            idleDrone.currentNodeId = hub.nodeId;
            idleDrone.coords = { ...hub.coords };
            idleDrone.routeNodeIds = [hub.nodeId, zone.nodeId];
            idleDrone.routeIndex = 0;
            idleDrone.progressOnSegment = 0;
            idleDrone.assignedOrderId = order.id;

            order.assignedVehicleId = idleDrone.id;
            order.assignedVehicleCallsign = idleDrone.callsign;
            order.routeNodeIds = [hub.nodeId, zone.nodeId];
            order.etaMinutes = route.etaMinutes;
            order.isDroneAirlift = true;
            order.status = "REROUTED";

            logs.push(
              makeLog(
                "SAFE_ROUTING",
                `Ground corridors severed for ${order.id}. Escalated to ${idleDrone.callsign} aerial airlift (ETA ${route.etaMinutes}m).`,
                "warning",
                { targetAgent: "FLEET_DISPATCH", orderId: order.id }
              )
            );
          }
        }
      }
    }
  }

  return logs;
}

/**
 * Executes a Live Chaos / Disaster Simulator trigger or Human-in-the-Loop override.
 */
export async function applyScenarioTrigger(
  state: SwarmState,
  scenario: ScenarioType,
  options?: { orderId?: string; autonomousMode?: boolean }
): Promise<SwarmState> {
  if (scenario === "RESET") {
    const fresh = createInitialSwarmState();
    fresh.briefing = buildDeterministicBriefing(fresh, "Scenario reset to initial baseline");
    return fresh;
  }

  const logs: AgentLogEntry[] = [];
  let contextDescription = "";

  switch (scenario) {
    case "FLASH_FLOOD": {
      contextDescription = "Flash Flood triggered across river bridges";
      state.weather.condition = "FLASH_FLOOD";
      state.weather.rainfallMmHr = 74;
      state.weather.dronesGrounded = false;
      for (const edge of state.edges) {
        if (edge.isBridge) {
          edge.blocked = true;
          edge.blockReason = "Submerged by Flash Flood";
        }
      }
      state.weather.floodZones = [
        { id: "flood-1", label: "Coastal Basin", x: 410, y: 70, width: 185, height: 110 },
        { id: "flood-2", label: "Riverbend Overflow", x: 560, y: 200, width: 155, height: 110 },
      ];
      logs.push(
        makeLog(
          "WEATHER_HAZARD",
          "FLASH FLOOD ALERT: 74 mm/h rainfall. All river bridges (E-02, E-03, E-08, E-09) submerged and closed!",
          "critical",
          { targetAgent: "SAFE_ROUTING" }
        )
      );
      logs.push(...rerouteActiveMissions(state, "flash flood"));
      break;
    }

    case "BLOCK_HIGHWAY": {
      contextDescription = "Main Highway corridor blocked by landslide";
      for (const edge of state.edges) {
        if (edge.isHighway) {
          edge.blocked = true;
          edge.blockReason = "Highway Debris / Landslide";
        }
      }
      logs.push(
        makeLog(
          "WEATHER_HAZARD",
          "HIGHWAY CLOSURE: Primary highway corridors blocked. Diverting convoys to secondary regional roads.",
          "warning",
          { targetAgent: "SAFE_ROUTING" }
        )
      );
      logs.push(...rerouteActiveMissions(state, "highway blockage"));
      break;
    }

    case "MEDICAL_SOS": {
      contextDescription = "Critical Medical SOS at Riverbend Hospital";
      const result = await coordinateReliefOrder(state, {
        zoneId: "zone-hospital",
        supplyType: "Medical Kits",
        quantity: 140,
        urgency: "Critical",
        notes: "Emergency trauma & surgical kit airlift triggered by Hospital SOS.",
      });
      return result.state;
    }

    case "SEVERE_WIND": {
      contextDescription = "Severe Wind Advisory (82 km/h) grounding aerial drones";
      state.weather.condition = "SEVERE_WIND";
      state.weather.windSpeedKmh = 82;
      state.weather.dronesGrounded = true;
      for (const v of state.vehicles) {
        if (v.isAerial && v.status === "IDLE") {
          v.status = "GROUNDED";
        }
      }
      logs.push(
        makeLog(
          "WEATHER_HAZARD",
          "SEVERE WIND ADVISORY (82 km/h): All autonomous aerial drones grounded. Reallocating payloads to ground fleet.",
          "critical",
          { targetAgent: "FLEET_DISPATCH" }
        )
      );
      logs.push(...rerouteActiveMissions(state, "severe wind"));
      break;
    }

    case "TOGGLE_AUTONOMY": {
      state.autonomousMode = options?.autonomousMode ?? !state.autonomousMode;
      contextDescription = `Switched to ${state.autonomousMode ? "Autonomous" : "Human-Approval"} Mode`;
      logs.push(
        makeLog(
          "COMMANDER",
          `Operational mode switched to ${state.autonomousMode ? "AUTONOMOUS SWARM" : "HUMAN-IN-THE-LOOP APPROVAL"}.`,
          "info"
        )
      );
      break;
    }

    case "APPROVE_ORDER": {
      const target = state.orders.find((o) => o.id === options?.orderId);
      if (target && target.status === "PENDING_APPROVAL") {
        target.requiresApproval = false;
        target.status = "IN_TRANSIT";
        const veh = state.vehicles.find((v) => v.id === target.assignedVehicleId);
        if (veh) {
          veh.status = "EN_ROUTE";
          veh.routeNodeIds = [...target.routeNodeIds];
          veh.routeIndex = 0;
          veh.progressOnSegment = 0;
        }
        contextDescription = `Commander approved critical dispatch ${target.id}`;
        logs.push(
          makeLog(
            "COMMANDER",
            `Human-in-the-Loop APPROVED ${target.id} (${target.quantity} ${target.supplyType} -> ${target.zoneName}).`,
            "success",
            { orderId: target.id }
          )
        );
      } else {
        contextDescription = "No pending order matched approval request";
      }
      break;
    }

    case "FORCE_REROUTE": {
      contextDescription = "Manual Commander Force Re-Route across active fleet";
      logs.push(
        makeLog(
          "COMMANDER",
          "Force Re-Route initiated: Safe-Routing Agent recalculating optimal corridors for all active vehicles.",
          "info",
          { targetAgent: "SAFE_ROUTING" }
        )
      );
      logs.push(...rerouteActiveMissions(state, "commander override"));
      break;
    }
  }

  state.kpis = recomputeKPIs(state);
  const briefing = await generateTacticalBriefing(state, contextDescription);
  state.briefing = briefing;
  state.lastUpdated = new Date().toISOString();
  state.version += 1;

  if (logs.length > 0) {
    appendLogs(state, logs.reverse());
  }

  logEvent("INFO", "scenario", `Applied scenario: ${scenario}`, {
    roadsBlocked: state.kpis.roadsBlocked,
    activeMissions: state.kpis.activeMissions,
  });

  return state;
}
