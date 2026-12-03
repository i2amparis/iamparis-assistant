/** Pure eligibility gate: no network, classifier, state mutation or implicit filter removal. */
import { parseRequest } from "./schema.ts";
import type { DiscoveryRequest, Filters, Target, Years } from "./schema.ts";

export type RoutingMode = "off" | "shadow" | "active";
type Env = Record<string, string | undefined>;
export function routingMode(env: Env = process.env): RoutingMode {
  if (env.IAM_HYBRID_DISCOVERY_ENABLED !== "1") return "off";
  const mode = env.IAM_HYBRID_DISCOVERY_MODE;
  return mode === "shadow" || mode === "active" ? mode : "off";
}

/** A future server adapter must establish this evidence, never trust browser input.
 * Do not pass an ordinary Draft as verified scope: it may contain defaults,
 * canonical display labels, omitted units or unconfirmed selections.
 */
export type ScopeEvidence = {
  origin: "verified-raw-scope";
  filters: Filters;
  years: Years;
  snapshot_id?: string;
};
export type PolicyInput = {
  mode: RoutingMode;
  input: { text: string } | { token: string; option: string };
  pending: boolean;
  scope: ScopeEvidence | null;
  requestId: string;
};
export type NativeReason = "disabled" | "pending" | "selection" | "unsupported-intent" | "unverified-scope" | "target-constrained" | "time-constrained" | "invalid-scope";
export type PolicyDecision =
  | { route: "native"; reason: NativeReason }
  | { route: "shadow" | "delegate"; reason: "exact-contextual-discovery"; request: DiscoveryRequest };

// Full-match only. A compound, negative, numerical, or edited question is native.
// This grammar is intentionally narrow; broaden only with evaluated cases.
const commands: readonly [Target, RegExp][] = [
  ["modelName", /^which models (?:provide|report) this\??$/i],
  ["scenario", /^which scenarios (?:provide|report) this\??$/i],
  ["region", /^which (?:regions|countries) (?:provide|report) this\??$/i],
  ["variable", /^which variables are available for this scope\??$/i],
  ["workspace_code", /^which (?:studies|workspaces) (?:provide|report) this\??$/i],
  ["year", /^which years (?:have data|are available) for this\??$/i],
];

export function decideDiscovery(input: PolicyInput): PolicyDecision {
  const native = (reason: NativeReason): PolicyDecision => ({ route: "native", reason });
  if (input.mode !== "shadow" && input.mode !== "active") return native("disabled");
  if (input.pending !== false) return native("pending");
  if (!("text" in input.input) || "token" in input.input || "option" in input.input) return native("selection");
  if (typeof input.input.text !== "string" || input.input.text.length > 2000 || /[\r\n]/.test(input.input.text)) return native("unsupported-intent");
  const text = input.input.text.trim().replace(/[ \t]+/g, " ");
  const target = commands.find(([, pattern]) => pattern.test(text))?.[0];
  if (!target) return native("unsupported-intent");
  const scope = input.scope;
  if (!scope || scope.origin !== "verified-raw-scope") return native("unverified-scope");
  try {
    // Never strip a constrained target automatically. The next phase must
    // establish a new scope explicitly if the user intends to broaden it.
    if (Object.hasOwn(scope.filters, target)) return native("target-constrained");
    if (target === "year" && scope.years.mode !== "all") return native("time-constrained");
    const request = parseRequest(structuredClone({
      schema_version: "1.0", request_id: input.requestId, target,
      filters: scope.filters, years: scope.years,
      ...(Object.hasOwn(scope, "snapshot_id") ? { snapshot_id: scope.snapshot_id } : {}),
    }));
    return { route: input.mode === "shadow" ? "shadow" : "delegate", reason: "exact-contextual-discovery", request };
  } catch { return native("invalid-scope"); }
}
