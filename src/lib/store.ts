import type { SwarmState } from "@/types/ares";
import { createInitialSwarmState } from "@/lib/initialData";

/**
 * Global in-memory store for Project A.R.E.S. server state.
 * Preserved across Next.js hot-reloads in development via globalThis.
 */
const globalForSwarm = globalThis as unknown as {
  __aresSwarmState?: SwarmState;
};

export function getSwarmState(): SwarmState {
  if (!globalForSwarm.__aresSwarmState) {
    globalForSwarm.__aresSwarmState = createInitialSwarmState();
  }
  return globalForSwarm.__aresSwarmState;
}

export function setSwarmState(nextState: SwarmState): SwarmState {
  globalForSwarm.__aresSwarmState = nextState;
  return nextState;
}

export function resetSwarmState(): SwarmState {
  const fresh = createInitialSwarmState();
  globalForSwarm.__aresSwarmState = fresh;
  return fresh;
}

/**
 * Client-side localStorage persistence helper (safe to call only inside useEffect).
 */
const STORAGE_KEY = "ares_swarm_state_v1";

export function loadPersistedClientState(): SwarmState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SwarmState;
    if (!parsed || typeof parsed.version !== "number" || !Array.isArray(parsed.hubs)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function savePersistedClientState(state: SwarmState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
