import { describe, expect, it } from "vitest";
import { createInitialSwarmState } from "@/lib/initialData";
import { applyScenarioTrigger, coordinateReliefOrder } from "@/lib/agents";

describe("5-Agent Autonomous Swarm Pipeline", () => {
  it("coordinates an SOS order, selects optimal hub, deducts inventory, and dispatches a vehicle", async () => {
    const state = createInitialSwarmState();
    const initialWaterWest = state.hubs.find((h) => h.id === "hub-west")!.inventory.Water;

    const { state: nextState, order } = await coordinateReliefOrder(state, {
      zoneId: "zone-highland",
      supplyType: "Water",
      quantity: 100,
      urgency: "High",
      notes: "Urgent water request for shelter.",
    });

    expect(order.status).toBe("IN_TRANSIT");
    expect(order.hubId).toBe("hub-west");
    expect(order.assignedVehicleId).toBeTruthy();

    const updatedWaterWest = nextState.hubs.find((h) => h.id === "hub-west")!.inventory.Water;
    expect(updatedWaterWest).toBe(initialWaterWest - 100);
    expect(nextState.agentLogs.length).toBeGreaterThan(3);
    expect(nextState.briefing.source).toBe("deterministic");
  });

  it("grounds aerial drones on SEVERE_WIND and reallocates drone mission to ground fleet", async () => {
    const state = createInitialSwarmState();
    // ORD-1003 starts on DRONE-01
    const nextState = await applyScenarioTrigger(state, "SEVERE_WIND");

    expect(nextState.weather.dronesGrounded).toBe(true);
    const drone1 = nextState.vehicles.find((v) => v.id === "veh-drone-1")!;
    expect(drone1.status).toBe("GROUNDED");

    const ord1003 = nextState.orders.find((o) => o.id === "ORD-1003")!;
    expect(ord1003.isDroneAirlift).toBe(false);
    expect(ord1003.status).toBe("REROUTED");
    expect(ord1003.assignedVehicleCallsign).toMatch(/^TRUCK-/);
  });

  it("stages critical orders for human approval when autonomousMode is false", async () => {
    const state = createInitialSwarmState();
    state.autonomousMode = false;

    const { order } = await coordinateReliefOrder(state, {
      zoneId: "zone-hospital",
      supplyType: "Medical Kits",
      quantity: 50,
      urgency: "Critical",
    });

    expect(order.requiresApproval).toBe(true);
    expect(order.status).toBe("PENDING_APPROVAL");

    const approvedState = await applyScenarioTrigger(state, "APPROVE_ORDER", {
      orderId: order.id,
    });
    const approvedOrder = approvedState.orders.find((o) => o.id === order.id)!;
    expect(approvedOrder.status).toBe("IN_TRANSIT");
    expect(approvedOrder.requiresApproval).toBe(false);
  });
});
