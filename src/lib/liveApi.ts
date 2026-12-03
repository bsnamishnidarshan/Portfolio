export type BackendConnectionMode = "checking" | "live" | "sandbox";

export interface HealthProbeResult {
  reachable: boolean;
  baseUrl: string | null;
  latencyMs: number | null;
}

const QUICKSIM_API_URL = process.env.NEXT_PUBLIC_QUICKSIM_API_URL?.replace(/\/$/, "") ?? "";
const SQLPILOT_API_URL = process.env.NEXT_PUBLIC_SQLPILOT_API_URL?.replace(/\/$/, "") ?? "";

async function probeHealthUrl(baseUrl: string): Promise<HealthProbeResult> {
  if (!baseUrl) {
    return { reachable: false, baseUrl: null, latencyMs: null };
  }
  const t0 = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1400);
  try {
    const res = await fetch(`${baseUrl}/health`, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) {
      return { reachable: false, baseUrl, latencyMs: null };
    }
    return {
      reachable: true,
      baseUrl,
      latencyMs: Number((performance.now() - t0).toFixed(1)),
    };
  } catch {
    return { reachable: false, baseUrl, latencyMs: null };
  } finally {
    clearTimeout(timer);
  }
}

export async function probeQuickSimApi(): Promise<HealthProbeResult> {
  return probeHealthUrl(QUICKSIM_API_URL);
}

export async function probeSQLPilotApi(): Promise<HealthProbeResult> {
  return probeHealthUrl(SQLPILOT_API_URL);
}

export function getConfiguredApiUrls() {
  return {
    quicksimUrl: QUICKSIM_API_URL || null,
    sqlpilotUrl: SQLPILOT_API_URL || null,
  };
}
