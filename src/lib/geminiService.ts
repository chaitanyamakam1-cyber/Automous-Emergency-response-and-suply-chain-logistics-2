import { GoogleGenAI } from "@google/genai";
import type { SwarmState, TacticalBriefing } from "@/types/ares";
import { logEvent } from "@/lib/logger";

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const GEMINI_TIMEOUT_MS = 4500;

/**
 * Deterministic multi-agent briefing generator used when GEMINI_API_KEY is absent,
 * during unit tests, or if the Gemini API call times out.
 */
export function buildDeterministicBriefing(
  state: SwarmState,
  eventContext: string
): TacticalBriefing {
  const blockedCount = state.edges.filter((e) => e.blocked).length;
  const activeOrders = state.orders.filter(
    (o) => o.status === "IN_TRANSIT" || o.status === "DISPATCHED" || o.status === "REROUTED"
  );
  const pendingApproval = state.orders.filter((o) => o.status === "PENDING_APPROVAL").length;
  const dronesGrounded = state.weather.dronesGrounded;

  const summaryParts = [
    `${activeOrders.length} active relief mission${activeOrders.length === 1 ? "" : "s"} coordinated`,
    blockedCount > 0 ? `${blockedCount} road segment${blockedCount === 1 ? "" : "s"} blocked` : "all road corridors open",
    dronesGrounded ? "aerial drones grounded (severe wind)" : "aerial drone corridors operational",
  ];

  const recommendedAction =
    pendingApproval > 0
      ? `Review and approve ${pendingApproval} pending critical dispatch${pendingApproval === 1 ? "" : "es"} in the Swarm Feed.`
      : blockedCount > 0 && !dronesGrounded
        ? "Prioritize aerial drone airlifts for isolated zones and keep ground trucks on highland bypasses."
        : dronesGrounded
          ? "Reroute all pending medical and water payloads through ground truck convoys until wind subsides."
          : "Maintain autonomous dispatch cadence and monitor coastal rainfall telemetry.";

  const riskAssessment =
    state.weather.condition === "CLEAR"
      ? "Low meteorological risk; nominal transit speeds."
      : `${state.weather.condition.replace("_", " ")} (${state.weather.rainfallMmHr} mm/h rain, ${state.weather.windSpeedKmh} km/h wind) — ${eventContext}.`;

  return {
    summary: `${summaryParts.join("; ")}.`,
    recommendedAction,
    riskAssessment,
    source: "deterministic",
    model: DEFAULT_MODEL,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Generates a real-time multi-agent tactical coordination briefing using the official
 * Google Gen AI SDK (@google/genai). Falls back deterministically if no API key is
 * configured or if the request fails/times out.
 */
export async function generateTacticalBriefing(
  state: SwarmState,
  eventContext: string
): Promise<TacticalBriefing> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || process.env.NODE_ENV === "test") {
    return buildDeterministicBriefing(state, eventContext);
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const blockedRoads = state.edges.filter((e) => e.blocked).map((e) => e.id);
    const activeOrders = state.orders
      .filter((o) => o.status !== "DELIVERED")
      .slice(0, 5)
      .map((o) => `${o.id}: ${o.quantity} ${o.supplyType} -> ${o.zoneName} (${o.status}, ETA ${o.etaMinutes}m)`);

    const prompt = [
      "You are the Commander Agent of Project A.R.E.S. (Autonomous Relief Emergency Swarm).",
      `Trigger Event: ${eventContext}`,
      `Weather: ${state.weather.condition}, ${state.weather.rainfallMmHr} mm/h rain, ${state.weather.windSpeedKmh} km/h wind, dronesGrounded=${state.weather.dronesGrounded}`,
      `Blocked Roads: ${blockedRoads.length > 0 ? blockedRoads.join(", ") : "None"}`,
      `Active Orders: ${activeOrders.length > 0 ? activeOrders.join(" | ") : "None"}`,
      "Return ONLY valid JSON with keys: summary (max 25 words), recommendedAction (max 22 words), riskAssessment (max 18 words).",
    ].join("\n");

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Gemini briefing timeout")), GEMINI_TIMEOUT_MS)
    );

    const apiPromise = ai.models.generateContent({
      model: DEFAULT_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        temperature: 0.25,
      },
    });

    const response = await Promise.race([apiPromise, timeoutPromise]);
    const rawText = response.text?.trim();
    if (!rawText) {
      return buildDeterministicBriefing(state, eventContext);
    }

    const parsed = JSON.parse(rawText) as {
      summary?: string;
      recommendedAction?: string;
      riskAssessment?: string;
    };

    if (!parsed.summary || !parsed.recommendedAction || !parsed.riskAssessment) {
      return buildDeterministicBriefing(state, eventContext);
    }

    return {
      summary: parsed.summary.slice(0, 220),
      recommendedAction: parsed.recommendedAction.slice(0, 200),
      riskAssessment: parsed.riskAssessment.slice(0, 180),
      source: "gemini",
      model: DEFAULT_MODEL,
      generatedAt: new Date().toISOString(),
    };
  } catch (error) {
    logEvent("WARNING", "geminiService", "Falling back to deterministic briefing", {
      reason: error instanceof Error ? error.message : "Unknown error",
    });
    return buildDeterministicBriefing(state, eventContext);
  }
}
