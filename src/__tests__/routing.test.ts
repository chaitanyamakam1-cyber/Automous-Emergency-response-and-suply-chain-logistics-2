import { describe, expect, it } from "vitest";
import { findSafeRoute } from "@/lib/routing";
import { INITIAL_EDGES, INITIAL_NODES } from "@/lib/initialData";

describe("Dijkstra Safe-Route Solver & Drone Fallback", () => {
  it("computes the shortest safe ground route from N-HUB to Z-COAST", () => {
    const result = findSafeRoute({
      fromNodeId: "N-HUB",
      toNodeId: "Z-COAST",
      nodes: INITIAL_NODES,
      edges: structuredClone(INITIAL_EDGES),
      dronesGrounded: false,
    });

    expect(result.found).toBe(true);
    expect(result.mode).toBe("GROUND");
    expect(result.nodeIds[0]).toBe("N-HUB");
    expect(result.nodeIds[result.nodeIds.length - 1]).toBe("Z-COAST");
    expect(result.etaMinutes).toBeGreaterThan(0);
    expect(result.safetyScore).toBeGreaterThanOrEqual(40);
  });

  it("reroutes around blocked bridges when E-02 and E-03 are flooded", () => {
    const edges = structuredClone(INITIAL_EDGES).map((e) =>
      e.isBridge ? { ...e, blocked: true, blockReason: "Flash Flood" } : e
    );

    const result = findSafeRoute({
      fromNodeId: "N-HUB",
      toNodeId: "Z-COAST",
      nodes: INITIAL_NODES,
      edges,
      dronesGrounded: false,
    });

    expect(result.found).toBe(true);
    expect(result.mode).toBe("GROUND");
    // Must bypass E-02 (J-NW -> Z-COAST) via Z-HIGH -> J-C -> Z-COAST
    expect(result.edgeIds).not.toContain("E-02");
    expect(result.edgeIds).not.toContain("E-03");
    expect(result.nodeIds).toContain("J-C");
  });

  it("falls back to an Aerial Drone corridor when all ground paths to Z-COAST are severed", () => {
    const edges = structuredClone(INITIAL_EDGES).map((e) =>
      e.from === "Z-COAST" || e.to === "Z-COAST"
        ? { ...e, blocked: true, blockReason: "Corridor Severed" }
        : e
    );

    const result = findSafeRoute({
      fromNodeId: "N-HUB",
      toNodeId: "Z-COAST",
      nodes: INITIAL_NODES,
      edges,
      dronesGrounded: false,
    });

    expect(result.found).toBe(true);
    expect(result.mode).toBe("DRONE");
    expect(result.nodeIds).toEqual(["N-HUB", "Z-COAST"]);
    expect(result.safetyScore).toBe(92);
  });

  it("reports BLOCKED when ground paths are severed AND drones are grounded by severe wind", () => {
    const edges = structuredClone(INITIAL_EDGES).map((e) =>
      e.from === "Z-COAST" || e.to === "Z-COAST"
        ? { ...e, blocked: true, blockReason: "Corridor Severed" }
        : e
    );

    const result = findSafeRoute({
      fromNodeId: "N-HUB",
      toNodeId: "Z-COAST",
      nodes: INITIAL_NODES,
      edges,
      dronesGrounded: true,
    });

    expect(result.found).toBe(false);
    expect(result.mode).toBe("BLOCKED");
  });
});
