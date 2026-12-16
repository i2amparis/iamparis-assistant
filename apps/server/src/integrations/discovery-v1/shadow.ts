/** Opt-in shadow execution. Native state and reply remain authoritative. */
import { randomUUID } from "node:crypto";
import type { Decision } from "../../shared/types.ts";
import { createDiscoveryClient, DiscoveryClientError } from "./client.ts";
import { verifiedConversationScope } from "./context.ts";
import { mapDiscoveryFailure, mapDiscoveryReply } from "./mapper.ts";
import { decideDiscovery, routingMode } from "./policy.ts";

type Env = Record<string, string | undefined>;
const maxInFlight = 2;
let inFlight = 0;
function trace(reason: string, ms: number, outcome: Decision["outcome"]): Decision {
  return {subject:"hybrid-discovery-shadow",question:"Shadow discovery (native answer retained)",options:[],choice:"native",probabilities:{},ms:Math.round(ms),source:"policy",outcome,reason};
}

/** Capture the immutable request before native processing. Start network work concurrently,
 * never delegate in active mode. A total deadline limits extra wait at the turn boundary.
 * Hold a capacity slot until underlying I/O settles, even if the caller deadline fires.
 */
export function startDiscoveryShadow(conversation: unknown, input: unknown, env: Env = process.env, transport: typeof fetch = fetch): Promise<Decision> | undefined {
  if (routingMode(env) !== "shadow" || env.IAM_DISCOVERY_SHADOW_ENABLED !== "1") return;
  if (!input || typeof input !== "object" || !("text" in input) || typeof input.text !== "string" || "token" in input || "option" in input) return;
  let decision;
  try {
    const base = {mode:"shadow" as const,input:{text:input.text},pending:false,requestId:randomUUID()};
    if (decideDiscovery({...base,scope:null}).reason !== "unverified-scope") return;
    const scope = verifiedConversationScope(conversation,input);
    decision = decideDiscovery({...base,scope});
  } catch { return; }
  if (decision.route !== "shadow") return;
  const request = decision.request;
  const budget = Number(env.IAM_DISCOVERY_SHADOW_BUDGET_MS ?? "1500");
  if (!Number.isInteger(budget) || budget < 200 || budget > 5000) return Promise.resolve(trace("CONFIGURATION; native retained",0,"error"));
  if (inFlight >= maxInFlight) return Promise.resolve(trace("CAPACITY; native retained",0,"none"));
  const started = performance.now();
  const elapsed = () => performance.now() - started;
  inFlight++;
  let expired = false;
  let timer: ReturnType<typeof setTimeout>;
  const deadline = new Promise<Decision>(resolve => { timer = setTimeout(() => { expired = true; resolve(trace("TIMEOUT; native retained",elapsed(),"error")); },budget); });
  const work = (async (): Promise<Decision> => {
    try {
      // Each request is capped at half the total budget. Never retry or cache capabilities.
      const client = createDiscoveryClient({...env,IAM_DISCOVERY_TIMEOUT_MS:String(Math.floor(budget/2))},transport);
      if (!client) throw new DiscoveryClientError("DISABLED");
      const caps = await client.capabilities();
      if (expired) return trace("TIMEOUT; native retained",elapsed(),"error");
      const payload = await client.discover(request,caps.source_digest);
      const mapped = mapDiscoveryReply(request,payload,caps.source_digest);
      const {status,options,provenance} = mapped.discovery;
      // No user text, filters, raw remote error, options or credentials in the trace.
      // Native reply is not a typed discovery result from this snapshot; do not score parity.
      return trace(`status=${status}; target=${request.target}; options=${options.length}; series=${provenance.matched_series_count}; snapshot=${provenance.snapshot_id}; digest=${provenance.source_digest}; comparison=not_comparable; native retained`,elapsed(),"accepted");
    } catch (error) {
      return trace(`${mapDiscoveryFailure(error).discovery_error.code}; native retained`,elapsed(),"error");
    } finally { inFlight--; }
  })();
  return Promise.race([work,deadline]).finally(() => clearTimeout(timer));
}
