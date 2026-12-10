import { NextRequest, NextResponse } from "next/server";
import { getSwarmState, resetSwarmState } from "@/lib/store";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { logEvent } from "@/lib/logger";

/**
 * GET /api/swarm/state
 * Returns the current Project A.R.E.S. world state.
 */
export async function GET(): Promise<NextResponse> {
  const state = getSwarmState();
  return NextResponse.json(state, { status: 200 });
}

/**
 * POST /api/swarm/state
 * Resets the swarm state to the seeded baseline scenario.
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

  const fresh = resetSwarmState();
  logEvent("INFO", "api/swarm/state", "Swarm state reset via POST", { ip });
  return NextResponse.json(fresh, { status: 200 });
}
