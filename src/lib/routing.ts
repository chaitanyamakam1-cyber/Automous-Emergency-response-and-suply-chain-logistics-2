import type { MapNode, RoadEdge, RouteResult } from "@/types/ares";

interface AdjNeighbor {
  to: string;
  edgeId: string;
  weight: number;
  distanceKm: number;
  risk: number;
}

/**
 * Computes Euclidean distance scaled to approximate km for direct aerial drone corridors.
 */
function computeAerialDistanceKm(from: MapNode, to: MapNode): number {
  const dx = to.coords.x - from.coords.x;
  const dy = to.coords.y - from.coords.y;
  return Math.max(5, Math.round((Math.hypot(dx, dy) / 22) * 10) / 10);
}

/**
 * O(E log V) Dijkstra shortest-safe-path solver over the regional road network.
 * Automatically excludes blocked/flooded edges and falls back to an Aerial Drone
 * corridor when all ground routes are severed (unless severe winds ground drones).
 */
export function findSafeRoute(params: {
  fromNodeId: string;
  toNodeId: string;
  nodes: MapNode[];
  edges: RoadEdge[];
  dronesGrounded: boolean;
  preferDrone?: boolean;
}): RouteResult {
  const { fromNodeId, toNodeId, nodes, edges, dronesGrounded, preferDrone = false } = params;

  const nodeMap = new Map<string, MapNode>(nodes.map((n) => [n.id, n]));
  const startNode = nodeMap.get(fromNodeId);
  const endNode = nodeMap.get(toNodeId);

  if (!startNode || !endNode) {
    return {
      found: false,
      mode: "BLOCKED",
      nodeIds: [],
      edgeIds: [],
      totalDistanceKm: 0,
      etaMinutes: 0,
      safetyScore: 0,
      reason: "Invalid origin or destination node.",
    };
  }

  if (fromNodeId === toNodeId) {
    return {
      found: true,
      mode: preferDrone && !dronesGrounded ? "DRONE" : "GROUND",
      nodeIds: [fromNodeId],
      edgeIds: [],
      totalDistanceKm: 0,
      etaMinutes: 1,
      safetyScore: 100,
      reason: "Origin and destination are co-located.",
    };
  }

  if (preferDrone && !dronesGrounded) {
    const aerialKm = computeAerialDistanceKm(startNode, endNode);
    const eta = Math.max(4, Math.round((aerialKm / 115) * 60));
    return {
      found: true,
      mode: "DRONE",
      nodeIds: [fromNodeId, toNodeId],
      edgeIds: [],
      totalDistanceKm: aerialKm,
      etaMinutes: eta,
      safetyScore: 95,
      reason: "Direct aerial drone corridor selected for urgent airlift.",
    };
  }

  // Build undirected adjacency list excluding blocked roads
  const adj = new Map<string, AdjNeighbor[]>();
  for (const node of nodes) {
    adj.set(node.id, []);
  }

  for (const edge of edges) {
    if (edge.blocked) continue;
    // Weight balances physical distance and hazard risk
    const weight = edge.distanceKm * (1 + edge.baseRisk / 100);
    adj.get(edge.from)?.push({
      to: edge.to,
      edgeId: edge.id,
      weight,
      distanceKm: edge.distanceKm,
      risk: edge.baseRisk,
    });
    adj.get(edge.to)?.push({
      to: edge.from,
      edgeId: edge.id,
      weight,
      distanceKm: edge.distanceKm,
      risk: edge.baseRisk,
    });
  }

  // Priority queue (binary min-heap) for O(E log V) Dijkstra
  const dist = new Map<string, number>();
  const prevNode = new Map<string, string | null>();
  const prevEdge = new Map<string, { edgeId: string; distanceKm: number; risk: number } | null>();
  const visited = new Set<string>();

  for (const node of nodes) {
    dist.set(node.id, Infinity);
    prevNode.set(node.id, null);
    prevEdge.set(node.id, null);
  }
  dist.set(fromNodeId, 0);

  const heap: Array<{ id: string; cost: number }> = [{ id: fromNodeId, cost: 0 }];

  const pushHeap = (item: { id: string; cost: number }): void => {
    heap.push(item);
    let idx = heap.length - 1;
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (heap[parent]!.cost <= heap[idx]!.cost) break;
      [heap[parent], heap[idx]] = [heap[idx]!, heap[parent]!];
      idx = parent;
    }
  };

  const popHeap = (): { id: string; cost: number } | undefined => {
    if (heap.length === 0) return undefined;
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length > 0) {
      heap[0] = last;
      let idx = 0;
      while (true) {
        const left = 2 * idx + 1;
        const right = 2 * idx + 2;
        let smallest = idx;
        if (left < heap.length && heap[left]!.cost < heap[smallest]!.cost) smallest = left;
        if (right < heap.length && heap[right]!.cost < heap[smallest]!.cost) smallest = right;
        if (smallest === idx) break;
        [heap[idx], heap[smallest]] = [heap[smallest]!, heap[idx]!];
        idx = smallest;
      }
    }
    return top;
  };

  while (heap.length > 0) {
    const current = popHeap();
    if (!current) break;
    if (visited.has(current.id)) continue;
    visited.add(current.id);

    if (current.id === toNodeId) break;

    const neighbors = adj.get(current.id) ?? [];
    for (const neighbor of neighbors) {
      if (visited.has(neighbor.to)) continue;
      const alt = current.cost + neighbor.weight;
      if (alt < (dist.get(neighbor.to) ?? Infinity)) {
        dist.set(neighbor.to, alt);
        prevNode.set(neighbor.to, current.id);
        prevEdge.set(neighbor.to, {
          edgeId: neighbor.edgeId,
          distanceKm: neighbor.distanceKm,
          risk: neighbor.risk,
        });
        pushHeap({ id: neighbor.to, cost: alt });
      }
    }
  }

  // Reconstruct ground path if reachable
  if ((dist.get(toNodeId) ?? Infinity) < Infinity) {
    const nodeIds: string[] = [];
    const edgeIds: string[] = [];
    let totalKm = 0;
    let totalRisk = 0;
    let cursor: string | null = toNodeId;

    while (cursor) {
      nodeIds.unshift(cursor);
      const edgeMeta = prevEdge.get(cursor);
      if (edgeMeta) {
        edgeIds.unshift(edgeMeta.edgeId);
        totalKm += edgeMeta.distanceKm;
        totalRisk += edgeMeta.risk;
      }
      cursor = prevNode.get(cursor) ?? null;
    }

    const avgRisk = edgeIds.length > 0 ? totalRisk / edgeIds.length : 10;
    const safetyScore = Math.max(40, Math.min(99, Math.round(100 - avgRisk)));
    const etaMinutes = Math.max(5, Math.round((totalKm / 55) * 60));

    return {
      found: true,
      mode: "GROUND",
      nodeIds,
      edgeIds,
      totalDistanceKm: totalKm,
      etaMinutes,
      safetyScore,
      reason: `Lowest-risk ground corridor (${edgeIds.length} segments, ${totalKm} km).`,
    };
  }

  // All ground routes severed -> Aerial Drone fallback
  if (!dronesGrounded) {
    const aerialKm = computeAerialDistanceKm(startNode, endNode);
    const etaMinutes = Math.max(4, Math.round((aerialKm / 115) * 60));
    return {
      found: true,
      mode: "DRONE",
      nodeIds: [fromNodeId, toNodeId],
      edgeIds: [],
      totalDistanceKm: aerialKm,
      etaMinutes,
      safetyScore: 92,
      reason: "All ground corridors severed; switched to autonomous Aerial Drone corridor.",
    };
  }

  return {
    found: false,
    mode: "BLOCKED",
    nodeIds: [],
    edgeIds: [],
    totalDistanceKm: 0,
    etaMinutes: 0,
    safetyScore: 0,
    reason: "Ground routes severed and aerial drones grounded due to severe wind advisory.",
  };
}
