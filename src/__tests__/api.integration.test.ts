import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as stateGet, POST as statePost } from "@/app/api/swarm/state/route";
import { POST as coordinatePost } from "@/app/api/swarm/coordinate/route";
import { POST as scenarioPost } from "@/app/api/swarm/scenario/route";
import { resetSwarmState } from "@/lib/store";

function makeJsonRequest(url: string, body: unknown): NextRequest {
  return new NextRequest(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "10.0.0.42" },
    body: JSON.stringify(body),
  });
}

describe("API Route Integration Tests", () => {
  beforeEach(() => {
    resetSwarmState();
  });

  it("GET /api/health returns 200 OK with Cloud Run readiness payload", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = (await res.json()) as { status: string; service: string };
    expect(json.status).toBe("ok");
    expect(json.service).toBe("project-ares");
  });

  it("GET & POST /api/swarm/state return valid world state", async () => {
    const res = await stateGet();
    expect(res.status).toBe(200);
    const state = (await res.json()) as { hubs: unknown[]; zones: unknown[] };
    expect(state.hubs).toHaveLength(4);
    expect(state.zones).toHaveLength(4);

    const resetRes = await statePost(makeJsonRequest("http://localhost/api/swarm/state", {}));
    expect(resetRes.status).toBe(200);
  });

  it("POST /api/swarm/coordinate dispatches valid SOS and returns 400 on invalid input", async () => {
    const badRes = await coordinatePost(
      makeJsonRequest("http://localhost/api/swarm/coordinate", {
        zoneId: "zone-coastal",
        supplyType: "Water",
        quantity: -5,
        urgency: "High",
      })
    );
    expect(badRes.status).toBe(400);

    const okRes = await coordinatePost(
      makeJsonRequest("http://localhost/api/swarm/coordinate", {
        zoneId: "zone-highland",
        supplyType: "Food Rations",
        quantity: 60,
        urgency: "Moderate",
      })
    );
    expect(okRes.status).toBe(200);
    const data = (await okRes.json()) as { order: { status: string } };
    expect(data.order.status).toBe("IN_TRANSIT");
  });

  it("POST /api/swarm/scenario executes FLASH_FLOOD and returns 400 on invalid scenario", async () => {
    const badRes = await scenarioPost(
      makeJsonRequest("http://localhost/api/swarm/scenario", {
        scenario: "INVALID_EVENT",
      })
    );
    expect(badRes.status).toBe(400);

    const okRes = await scenarioPost(
      makeJsonRequest("http://localhost/api/swarm/scenario", {
        scenario: "FLASH_FLOOD",
      })
    );
    expect(okRes.status).toBe(200);
    const data = (await okRes.json()) as { state: { kpis: { roadsBlocked: number } } };
    expect(data.state.kpis.roadsBlocked).toBeGreaterThan(0);
  });
});
