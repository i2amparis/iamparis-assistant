/** One exact, already resolved Discovery request. No parsing, retries or state. */
import { createDiscoveryClient, DiscoveryClientError, type ClientFailure } from "./client.ts";
import { routingMode } from "./policy.ts";
import type { DiscoveryRequest, DiscoveryResponse } from "./schema.ts";

type Env = Record<string, string | undefined>;
/**
 * Failures that say nothing about the data's integrity: the same scope may be answered by the live
 * results API instead. Everything else (authorization, contract, conflicts) fails closed.
 */
const recoverable = new Set<ClientFailure>([
  "TRANSPORT", "TIMEOUT", "RATE_LIMITED", "NOT_READY", "DEADLINE_EXCEEDED", "SCOPE_TOO_BROAD",
]);
export type DiscoveryOutcome =
  | { kind: "off" }
  | { kind: "ok"; response: DiscoveryResponse }
  | { kind: "unavailable"; code: ClientFailure }
  | { kind: "refused"; error: unknown };

/** For /api/status: whether natural discovery is on and the Python service answers. */
export async function discoveryStatus(env: Env = process.env, transport: typeof fetch = fetch) {
  if (routingMode(env) !== "active" || env.IAM_DISCOVERY_NATURAL_ENABLED !== "1") return "off";
  try {
    await createDiscoveryClient({ ...env, IAM_DISCOVERY_TIMEOUT_MS: "1000" }, transport)!.capabilities();
    return "ready";
  } catch {
    return "unavailable";
  }
}

export async function requestDiscovery(
  request: DiscoveryRequest,
  env: Env = process.env,
  transport: typeof fetch = fetch,
): Promise<DiscoveryOutcome> {
  if (routingMode(env) !== "active" || env.IAM_DISCOVERY_NATURAL_ENABLED !== "1") return { kind: "off" };
  try {
    const budget = Number(env.IAM_DISCOVERY_ACTIVE_BUDGET_MS ?? "1500");
    if (!Number.isInteger(budget) || budget < 200 || budget > 5000)
      throw new DiscoveryClientError("CONFIGURATION");
    // Two sequential calls, each capped at half the budget.
    const client = createDiscoveryClient(
      { ...env, IAM_DISCOVERY_TIMEOUT_MS: String(Math.floor(budget / 2)) },
      transport,
    );
    if (!client) return { kind: "off" };
    const { source_digest } = await client.capabilities();
    return { kind: "ok", response: await client.discover(request, source_digest) };
  } catch (error) {
    if (error instanceof DiscoveryClientError && recoverable.has(error.code))
      return { kind: "unavailable", code: error.code };
    return { kind: "refused", error };
  }
}
