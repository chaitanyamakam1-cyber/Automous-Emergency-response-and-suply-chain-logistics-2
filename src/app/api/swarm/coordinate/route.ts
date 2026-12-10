import { NextRequest, NextResponse } from "next/server";
import { coordinateReliefOrder } from "@/lib/agents";
import { getSwarmState, setSwarmState } from "@/lib/store";
import { CoordinateRequestSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { logEvent } from "@/lib/logger";

/**
 * POST /api/swarm/coordinate
 * Validates an incoming SOS relief request with Zod and runs the 5-agent swarm pipeline.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const ip = getClientIp(request.headers);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please retry shortly." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = CoordinateRequestSchema.safeParse(body);
  if (!parsed.success) {
    logEvent("WARNING", "api/swarm/coordinate", "Validation failed", {
      issues: parsed.error.issues.map((i) => i.message),
    });
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  const currentState = getSwarmState();
  const zoneExists = currentState.zones.some((z) => z.id === parsed.data.zoneId);
  if (!zoneExists) {
    return NextResponse.json(
      { error: `Unknown relief zone: ${parsed.data.zoneId}` },
      { status: 400 }
    );
  }

  try {
    const { state, order } = await coordinateReliefOrder(currentState, parsed.data);
    setSwarmState(state);
    return NextResponse.json({ state, order }, { status: 200 });
  } catch (err) {
    logEvent("ERROR", "api/swarm/coordinate", "Swarm coordination failed", {
      error: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json(
      { error: "Failed to coordinate relief order." },
      { status: 500 }
    );
  }
}
