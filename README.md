# Project A.R.E.S. — Autonomous Relief Emergency Swarm

AI-powered emergency response and supply chain coordination platform built for **Google Cloud Run** and **Gemini 2.5 Flash**.

## Architecture Overview

Project A.R.E.S. coordinates disaster relief logistics across **4 Regional Supply Hubs**, **4 Disaster Relief Zones**, **18 weighted road corridors**, and a **6-unit autonomous fleet** (4 Land Relief Trucks + 2 Autonomous Aerial Supply Drones).

### 5-Agent Autonomous Swarm

1. **Weather & Hazard Agent (`WEATHER_HAZARD`)** — Tracks storm cells, rainfall (`mm/h`), wind speed (`km/h`), and flags submerged bridges or blocked highways.
2. **Supply & Inventory Agent (`SUPPLY_INVENTORY`)** — Scans all 4 regional hubs (`NLD`, `EMH`, `WAR`, `SCW`) and selects the optimal stocked hub.
3. **Safe-Routing Agent (`SAFE_ROUTING`)** — Runs an $O(E \log V)$ Dijkstra shortest-safe-path solver (`src/lib/routing.ts`) that avoids blocked roads and automatically escalates to Aerial Drone corridors when ground routes are severed.
4. **Fleet Dispatch Agent (`FLEET_DISPATCH`)** — Allocates optimal idle trucks/drones, deducts hub inventory, and manages vehicle telemetry lifecycles.
5. **Commander Agent (`COMMANDER`)** — Synthesizes real-time tactical briefings via `@google/genai` (`gemini-2.5-flash`) with a deterministic multi-agent fallback, plus Human-in-the-Loop approval controls.

## Google Services Integration

- **Google Cloud Run (`Dockerfile`, `output: "standalone"`)**: Multi-stage Node 20 Alpine container running as non-root `nextjs` user on `0.0.0.0:8080`, with `GET /api/health` readiness probe.
- **Google Gen AI SDK (`@google/genai`)**: Server-side tactical briefing generation in `src/lib/geminiService.ts` using `GEMINI_API_KEY` (`gemini-2.5-flash`), with a deterministic fallback if the key is omitted or times out.
- **Google Cloud Logging (`src/lib/logger.ts`)**: Structured single-line JSON logs (`severity`, `message`, `component`, `timestamp`, `metadata`).
- **Google Fonts (`next/font/google`)**: Self-hosted `Inter` and `JetBrains_Mono`.

## Security Controls

- **Strict Zod Validation (`src/lib/validation.ts`)**: Validates and sanitizes all inputs on `/api/swarm/coordinate` and `/api/swarm/scenario`, returning HTTP `400` on invalid payloads.
- **Sliding-Window Rate Limiting (`src/lib/rateLimit.ts`)**: Per-IP rate limiting on mutating API routes.
- **HTTP Security Headers (`next.config.ts`)**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy`.
- **Zero Client Secrets**: `GEMINI_API_KEY` is strictly server-side; `.env*` is excluded by `.gitignore`.

## Local Development & Testing

```bash
npm install
npm test          # Vitest unit + API integration suite
npx tsc --noEmit  # Strict TypeScript check
npm run lint      # ESLint verification
npm run build     # Standalone production build
```

## One-Command Google Cloud Run Deployment

```bash
gcloud run deploy project-ares \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars "GEMINI_API_KEY=your_key_here"
```
