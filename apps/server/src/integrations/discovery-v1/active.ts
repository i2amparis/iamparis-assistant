/** Explicit, read-only active pilot. Native state is never modified here. */
import { randomUUID } from "node:crypto";
import type { Decision } from "../../shared/types.ts";
import { createDiscoveryClient, DiscoveryClientError, type ClientFailure } from "./client.ts";
import { explicitYear } from "./explicit-year.ts";
import { explicitContext } from "./explicit-context.ts";
import { explicitVariableRegion } from "./explicit-variable-region.ts";
import { explicitModelScenario } from "./explicit-model-scenario.ts";
import { verifiedConversationScope } from "./context.ts";
import { mapDiscoveryFailure, mapDiscoveryReply, type MappedDiscoveryError, type MappedDiscoveryReply } from "./mapper.ts";
import type { DiscoveryRequest } from "./schema.ts";
import { decideDiscovery, routingMode } from "./policy.ts";

type Env = Record<string, string | undefined>;
export type ActiveOutcome = { kind: "reply"; reply: MappedDiscoveryReply | MappedDiscoveryError } | { kind: "fallback"; trace: Decision };
const maxInFlight = 2;
let inFlight = 0;
const command = /^which years (?:have data|are available) for this across all source units\??$/i;
const transient = new Set<ClientFailure>(["TRANSPORT", "TIMEOUT", "RATE_LIMITED", "NOT_READY", "DEADLINE_EXCEEDED"]);
const scopeNotice = "Checking all source units in the Python cached dataset, not just the units in the native analysis. The native analysis and its selections are unchanged.";
function trace(choice: "native" | "python-discovery", reason: string, ms: number, outcome: Decision["outcome"]): Decision {
  return {subject:"hybrid-discovery-active",question:"Active discovery pilot",options:[],choice,probabilities:{},ms:Math.round(ms),source:"policy",outcome,reason};
}
function failure(error: unknown, ms: number, allowNativeFallback = true): ActiveOutcome {
  const reply=mapDiscoveryFailure(error), code=reply.discovery_error.code;
  if (allowNativeFallback && transient.has(code)) return {kind:"fallback",trace:trace("native",`${code}; native fallback`,ms,"error")};
  // Integrity, authorization and contract errors must never be replaced with plausible data.
  if (!allowNativeFallback) reply.text += " No native fallback was attempted because exact scope preservation is not verified.";
  reply.trace.push(trace("python-discovery",`${code}; failed closed`,ms,"error"));
  return {kind:"reply",reply};
}
/** An explicit all-units question is required: Native Plan units are canonicalized,
 * so a generic 'for this' question cannot safely imply the same raw unit filter.
 * The separately opted-in standalone model/scenario and variable/region grammars does not use native scope.
 * Shadow mode is unchanged.
 */
export async function executeActiveDiscovery(conversation: unknown, input: unknown, env: Env = process.env, transport: typeof fetch = fetch): Promise<ActiveOutcome | undefined> {
  if (routingMode(env)!=="active" || env.IAM_DISCOVERY_ACTIVE_ENABLED!=="1") return;
  if (!input || typeof input!=="object" || !("text" in input) || typeof input.text!=="string" || "token" in input || "option" in input || /[\r\n]/.test(input.text) || input.text.length>2000) return;
  let request: DiscoveryRequest | undefined;
  if (env.IAM_DISCOVERY_EXPLICIT_MODEL_SCENARIO_ENABLED === "1") {
    request = explicitModelScenario(conversation,input,randomUUID());
  }
  if (!request && env.IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED === "1") {
    request = explicitVariableRegion(conversation,input,randomUUID());
  }
  if (!request && env.IAM_DISCOVERY_EXPLICIT_YEAR_ENABLED === "1") {
    request = explicitYear(conversation,input,randomUUID());
  }
  const contextual = !request && env.IAM_DISCOVERY_EXPLICIT_CONTEXT_ENABLED === "1" ? explicitContext(conversation,input,randomUUID(),env) : undefined;
  if (contextual) request=contextual.request;
  const explicit = request !== undefined;
  if (!request) {
    if (!command.test(input.text.trim().replace(/[ \t]+/g," "))) return;
    try {
      const scope=verifiedConversationScope(conversation,input);
      const decision=decideDiscovery({mode:"active",input:{text:"Which years have data for this?"},pending:false,scope,requestId:randomUUID()});
      if (decision.route!=="delegate" || decision.request.target!=="year") return;
      request=decision.request;
    } catch { return; }
  }
  const exactRequest = request;
  const fail = (error: unknown, ms: number) => failure(error,ms,!explicit);
  const budget=Number(env.IAM_DISCOVERY_ACTIVE_BUDGET_MS??"1500");
  if (!Number.isInteger(budget)||budget<200||budget>5000) return fail(new DiscoveryClientError("CONFIGURATION"),0);
  if (inFlight>=maxInFlight) return explicit ? fail(new DiscoveryClientError("RATE_LIMITED"),0) : {kind:"fallback",trace:trace("native","CAPACITY; native fallback",0,"none")};
  const started=performance.now(), elapsed=()=>performance.now()-started;
  inFlight++;
  let expired=false;
  let timer: ReturnType<typeof setTimeout>;
  const deadline=new Promise<ActiveOutcome>(resolve=>{timer=setTimeout(()=>{expired=true;resolve(fail(new DiscoveryClientError("TIMEOUT"),elapsed()));},budget);});
  const work=(async():Promise<ActiveOutcome>=>{
    try {
      const client=createDiscoveryClient({...env,IAM_DISCOVERY_TIMEOUT_MS:String(Math.floor(budget/2))},transport);
      if (!client) throw new DiscoveryClientError("DISABLED");
      const caps=await client.capabilities();
      if(expired) return fail(new DiscoveryClientError("TIMEOUT"),elapsed());
      if (contextual && caps.source_digest!==contextual.sourceDigest) throw new DiscoveryClientError("SNAPSHOT_CHANGED");
      const payload=await client.discover(exactRequest,caps.source_digest);
      if(expired) return fail(new DiscoveryClientError("TIMEOUT"),elapsed());
      const reply=mapDiscoveryReply(exactRequest,payload,caps.source_digest);
      reply.text=`${contextual ? "Reusing the exact filters and time scope from the preceding discovery, pinned to its snapshot. Previous options are not selections. Checking all source units in the Python cached dataset." : explicit ? "Checking the explicitly requested scope across all source units in the Python cached dataset. Previous native selections are unchanged." : scopeNotice}\n\n${reply.text}`;
      const {status,options,provenance}=reply.discovery;
      reply.trace.push(trace("python-discovery",`status=${status}; target=${exactRequest.target}; options=${options.length}; series=${provenance.matched_series_count}; snapshot=${provenance.snapshot_id}; digest=${provenance.source_digest}; read-only; all source units`,elapsed(),"accepted"));
      return {kind:"reply",reply};
    } catch (error) { return fail(error,elapsed()); }
    finally { inFlight--; }
  })();
  return Promise.race([work,deadline]).finally(()=>clearTimeout(timer));
}
