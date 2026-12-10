import { NextRequest, NextResponse } from "next/server";
import { applyScenarioTrigger } from "@/lib/agents";
import { getSwarmState, setSwarmState } from "@/lib/store";
import { ScenarioRequestSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { logEvent } from "@/lib/logger";

/**
 * POST /api/swarm/scenario
 * Executes a disaster simulation trigger or Commander Human-in-the-Loop override.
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

  const parsed = ScenarioRequestSchema.safeParse(body);
  if (!parsed.success) {
    logEvent("WARNING", "api/swarm/scenario", "Scenario validation failed", {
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

  try {
    const currentState = getSwarmState();
    const nextState = await applyScenarioTrigger(currentState, parsed.data.scenario, {
      orderId: parsed.data.orderId,
      autonomousMode: parsed.data.autonomousMode,
    });
    setSwarmState(nextState);
    return NextResponse.json({ state: nextState }, { status: 200 });
  } catch (err) {
    logEvent("ERROR", "api/swarm/scenario", "Scenario execution failed", {
      error: err instanceof Error ? err.message : "Unknown error",
    });
    return NextResponse.json(
      { error: "Failed to execute scenario." },
      { status: 500 }
    );
  }
}
