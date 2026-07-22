import { SimulationInput, SimulationResponse } from "./types";

// In local dev this is empty and Vite's proxy (vite.config.ts) forwards /api
// to http://localhost:4000. In production, set VITE_API_BASE_URL to your
// deployed server's URL (e.g. https://your-server.onrender.com) — no
// trailing slash — as an environment variable on your hosting provider.
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export async function runSimulation(input: SimulationInput): Promise<SimulationResponse> {
  const res = await fetch(`${API_BASE}/api/simulate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed with status ${res.status}`);
  }
  return res.json();
}

