/** Read-only reuse of an immediately preceding owned, validated standalone discovery.
 * No option selection, scope widening, native Draft conversion or cross-turn search.
 * Requires the server to supply its own conversation history (never browser history).
 */
import { explicitModelScenario } from "./explicit-model-scenario.ts";
import { explicitVariableRegion } from "./explicit-variable-region.ts";
import { explicitYear, record } from "./explicit-year.ts";
import { parseRequest, parseResponse, type DiscoveryRequest, type Target } from "./schema.ts";
type Env = Record<string,string|undefined>;
const nouns: Record<string,Target> = {models:"modelName",scenarios:"scenario",variables:"variable",regions:"region",years:"year"};
export function explicitContext(conversation: unknown,input: unknown,requestId: string,env: Env): {request: DiscoveryRequest; sourceDigest: string} | undefined {
  if (!record(conversation) || !record(input) || typeof input.text !== "string" || Object.hasOwn(input,"token") || Object.hasOwn(input,"option")) return;
  // Avoid a competing native analysis, unresolved selection, or page/chart scope.
  if (conversation.pending !== undefined || conversation.draft !== undefined || conversation.brief || conversation.finder) return;
  if (record(input.context) && input.context.chart !== undefined) return;
  if (input.text.length>2000 || /[\p{Cc}\p{Cf}]/u.test(input.text)) return;
  const match = /^\s*(?:and )?which (models|scenarios|variables|regions|years) are available for the same scope across all source units\?\s*$/i.exec(input.text);
  if (!match || !Array.isArray(conversation.messages)) return;
  const target=nouns[match[1].toLowerCase()];
  const last=conversation.messages.at(-1), previous=conversation.messages.at(-2);
  if (!record(last) || last.role!=="assistant" || !record(previous) || previous.role!=="user" || typeof previous.text!=="string" || !record(last.reply)) return;
  const reply=last.reply, prior=reply.discovery;
  if (reply.kind!=="answer" || reply.text!==last.text || !record(prior) || prior.status!=="ok" || typeof prior.request_id!=="string") return;
  if (!Array.isArray(reply.trace) || !reply.trace.some(t=>record(t)&&t.subject==="hybrid-discovery-active"&&t.choice==="python-discovery"&&t.outcome==="accepted")) return;
  if (["plan","token","options","actions","discovery_error"].some(k=>Object.hasOwn(reply,k))) return;
  // Reparse the prior user question independently. Never infer filters from options.
  const previousInput={text:previous.text};
  const original=(env.IAM_DISCOVERY_EXPLICIT_MODEL_SCENARIO_ENABLED==="1" ? explicitModelScenario(conversation,previousInput,prior.request_id) : undefined)
    ?? (env.IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED==="1" ? explicitVariableRegion(conversation,previousInput,prior.request_id) : undefined)
    ?? (env.IAM_DISCOVERY_EXPLICIT_YEAR_ENABLED==="1" ? explicitYear(conversation,previousInput,prior.request_id) : undefined);
  if (!original || original.target===target) return;
  try {
    const verified=parseResponse(prior,original);
    // parseRequest rejects a missing required field, a constrained target, or a time-constrained year request.
    const request=parseRequest({schema_version:"1.0",request_id:requestId,target,filters:structuredClone(verified.filters),years:structuredClone(verified.years),snapshot_id:verified.provenance.snapshot_id});
    return {request,sourceDigest:verified.provenance.source_digest};
  } catch { return; }
}
