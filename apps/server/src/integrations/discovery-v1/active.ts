/** Explicit, read-only active pilot. Native state is never modified here. */
import { randomUUID } from "node:crypto";
import type { Decision } from "../../shared/types.ts";
import { createDiscoveryClient, DiscoveryClientError, type ClientFailure } from "./client.ts";
import { verifiedConversationScope } from "./context.ts";
import { mapDiscoveryFailure, mapDiscoveryReply, type MappedDiscoveryError, type MappedDiscoveryReply } from "./mapper.ts";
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
function failure(error: unknown, ms: number): ActiveOutcome {
  const reply=mapDiscoveryFailure(error), code=reply.discovery_error.code;
  if (transient.has(code)) return {kind:"fallback",trace:trace("native",`${code}; native fallback`,ms,"error")};
  // Integrity, authorization and contract errors must never be replaced with plausible data.
  reply.trace.push(trace("python-discovery",`${code}; failed closed`,ms,"error"));
  return {kind:"reply",reply};
}
/** An explicit all-units question is required: Native Plan units are canonicalized,
 * so a generic 'for this' question cannot safely imply the same raw unit filter.
 * Do not change the existing grammar for other questions or shadow mode.
 */
export async function executeActiveDiscovery(conversation: unknown, input: unknown, env: Env = process.env, transport: typeof fetch = fetch): Promise<ActiveOutcome | undefined> {
  if (routingMode(env)!=="active" || env.IAM_DISCOVERY_ACTIVE_ENABLED!=="1") return;
  if (!input || typeof input!=="object" || !("text" in input) || typeof input.text!=="string" || "token" in input || "option" in input || /[\r\n]/.test(input.text) || input.text.length>2000 || !command.test(input.text.trim().replace(/[ \t]+/g," "))) return;
  let decision;
  try {
    const scope=verifiedConversationScope(conversation,input);
    decision=decideDiscovery({mode:"active",input:{text:"Which years have data for this?"},pending:false,scope,requestId:randomUUID()});
  } catch { return; }
  if (decision.route!=="delegate" || decision.request.target!=="year") return;
  const request=decision.request;
  const budget=Number(env.IAM_DISCOVERY_ACTIVE_BUDGET_MS??"1500");
  if (!Number.isInteger(budget)||budget<200||budget>5000) return failure(new DiscoveryClientError("CONFIGURATION"),0);
  if (inFlight>=maxInFlight) return {kind:"fallback",trace:trace("native","CAPACITY; native fallback",0,"none")};
  const started=performance.now(), elapsed=()=>performance.now()-started;
  inFlight++;
  let expired=false;
  let timer: ReturnType<typeof setTimeout>;
  const deadline=new Promise<ActiveOutcome>(resolve=>{timer=setTimeout(()=>{expired=true;resolve(failure(new DiscoveryClientError("TIMEOUT"),elapsed()));},budget);});
  const work=(async():Promise<ActiveOutcome>=>{
    try {
      const client=createDiscoveryClient({...env,IAM_DISCOVERY_TIMEOUT_MS:String(Math.floor(budget/2))},transport);
      if (!client) throw new DiscoveryClientError("DISABLED");
      const caps=await client.capabilities();
      if(expired) return failure(new DiscoveryClientError("TIMEOUT"),elapsed());
      const payload=await client.discover(request,caps.source_digest);
      if(expired) return failure(new DiscoveryClientError("TIMEOUT"),elapsed());
      const reply=mapDiscoveryReply(request,payload,caps.source_digest);
      reply.text=`${scopeNotice}\n\n${reply.text}`;
      const {status,options,provenance}=reply.discovery;
      reply.trace.push(trace("python-discovery",`status=${status}; target=year; options=${options.length}; series=${provenance.matched_series_count}; snapshot=${provenance.snapshot_id}; digest=${provenance.source_digest}; read-only; all source units`,elapsed(),"accepted"));
      return {kind:"reply",reply};
    } catch (error) { return failure(error,elapsed()); }
    finally { inFlight--; }
  })();
  return Promise.race([work,deadline]).finally(()=>clearTimeout(timer));
}
