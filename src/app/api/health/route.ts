import { NextResponse } from "next/server";

/**
 * GET /api/health
 * Cloud Run readiness & liveness probe endpoint.
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    {
      status: "ok",
      service: "project-ares",
      timestamp: new Date().toISOString(),
    },
    { status: 200 }
  );
}
