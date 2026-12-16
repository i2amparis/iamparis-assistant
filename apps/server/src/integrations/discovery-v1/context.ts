/** Read-only bridge from the owned native conversation to the Phase 4A policy.
 * No new state, remote calls, alias conversion, or removal of filters.
 */
import { randomUUID } from "node:crypto";
import { decideDiscovery, routingMode, type ScopeEvidence } from "./policy.ts";
import { fields, type Filters, type Years } from "./schema.ts";

type Obj = Record<string, unknown>;
const obj = (x: unknown): x is Obj => !!x && typeof x === "object" && !Array.isArray(x);
const own = (x: object, k: string) => Object.hasOwn(x, k);
const year = (x: unknown): x is string => typeof x === "string" && /^[0-9]{4}$/.test(x) && Number(x) >= 1900 && Number(x) <= 2999;
const id = (x: unknown): x is string => typeof x === "string" && [...x].length <= 300 && /^\S(?:[^\r\n]*\S)?$/u.test(x) && !/\s$/u.test(x);
const sameArray = (a: unknown, b: unknown): boolean => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v,i)=>v===b[i]);
function sameFilters(a: unknown, b: unknown): boolean {
  return obj(a) && obj(b) && Object.keys(a).length===Object.keys(b).length && Object.keys(a).every(k=>own(b,k)&&sameArray(a[k],b[k]));
}
function explicitDraft(x: unknown): x is Obj {
  return obj(x) && (!own(x,"assumed") || x.assumed===undefined || sameArray(x.assumed,[]));
}
export function timeSelection(value: unknown): Years | null {
  if (!Array.isArray(value) || value.length>1100 || !value.every(year) || new Set(value).size!==value.length) return null;
  if (!value.length) return {mode:"all"};
  const values=value.map(Number).sort((a,b)=>a-b);
  if (values.length<=12) return {mode:"discrete",values};
  if (values.every((v,i)=>i===0||v===values[i-1]!+1)) return {mode:"range",start:values[0]!,end:values.at(-1)!};
  return null;
}
/** Only the immediately preceding successful native result can establish scope.
 * Native rows preserve raw non-unit identifiers; native canonicalUnit is NOT raw evidence.
 * A matching review token is a result preview, not a blocking unresolved question.
 */
export function verifiedConversationScope(conversation: unknown, input: unknown): ScopeEvidence | null {
  if (!obj(conversation)||!obj(input)||typeof input.text!=="string"||own(input,"token")||own(input,"option")) return null;
  if (obj(input.context)&&input.context.chart!==undefined) return null;
  if (conversation.brief||conversation.finder||!explicitDraft(conversation.draft)||!Array.isArray(conversation.messages)) return null;
  const draft=conversation.draft, last=conversation.messages.at(-1);
  if (!obj(last)||last.role!=="assistant"||!obj(last.reply)) return null;
  const reply=last.reply, plan=reply.plan, state=reply.state, pending=conversation.pending;
  if (reply.kind!=="result"||!obj(plan)||plan.version!==1||!obj(state)||!explicitDraft(state.draft)) return null;
  if (pending!==undefined && (!obj(pending)||pending.kind!=="review"||typeof pending.token!=="string"||!pending.token||pending.token!==reply.token||!obj(state.pending)||state.pending.kind!=="review")) return null;
  if (pending===undefined && state.pending!==undefined) return null;
  const filters=draft.filters;
  if (!obj(filters)||!sameFilters(filters,plan.filters)||!sameFilters(filters,state.draft.filters)||!sameFilters(filters,reply.filters)||!sameArray(draft.years,state.draft.years)||!sameArray(draft.years,reply.years)||draft.goal!==state.draft.goal) return null;
  const entries=Object.entries(filters);
  // Native Filters has no unit dimension. Never derive one from normalized Plan rows.
  if (entries.some(([k,v])=>k==="unit"||!fields.includes(k as typeof fields[number])||!Array.isArray(v)||v.length<1||v.length>(k==="workspace_code"?1:12)||!v.every(id)||new Set(v).size!==v.length)) return null;
  if (!["workspace_code","variable","region"].every(k=>own(filters,k))) return null;
  const years=timeSelection(draft.years);
  if (!years||!Array.isArray(plan.years)||!plan.years.length||plan.years.length>1100||!plan.years.every(year)||!plan.years.every((v,i,a)=>i===0||v>a[i-1])) return null;
  const planYears=plan.years as string[];
  if (years.mode!=="all" && !planYears.every(y=>years.mode==="discrete"?years.values.includes(Number(y)):Number(y)>=years.start&&Number(y)<=years.end)) return null;
  if (!Array.isArray(plan.rows)||plan.rows.length<1||plan.rows.length>1000) return null;
  const observed=new Map(entries.map(([k])=>[k,new Set<unknown>()]));
  const observedYears=new Set<string>();
  for (const row of plan.rows) {
    if (!obj(row)||!obj(row.years)||!fields.every(k=>id(row[k]))) return null;
    if (entries.some(([k,v])=>!(v as string[]).includes(row[k] as string))) return null;
    let finite=false;
    for (const y of planYears) {
      const v=row.years[y];
      if (typeof v==="number"&&Number.isFinite(v)) { finite=true; observedYears.add(y); }
      else if (v!==null) return null;
    }
    if (finite) for (const [k] of entries) observed.get(k)!.add(row[k]);
  }
  if (!planYears.every(y=>observedYears.has(y))||entries.some(([k,v])=>!(v as string[]).every(x=>observed.get(k)!.has(x)))) return null;
  // No snapshot from a native live API result: Python owns its own generation.
  return {origin:"verified-raw-scope",filters:structuredClone(filters) as Filters,years};
}

/** Phase 4B observes eligibility only. The native reply is always retained.
 * Trace contains no raw request, credentials, or claimed remote execution.
 */
export function observeDiscoveryContext(conversation: unknown,input: unknown,env: Record<string,string|undefined>=process.env) {
  const mode=routingMode(env);
  if (mode==="off"||!obj(input)||typeof input.text!=="string"||own(input,"token")||own(input,"option")) return undefined;
  const requestId=randomUUID();
  const base={mode,input:{text:input.text},pending:false,scope:null,requestId};
  // Only log recognized contextual commands, not every ordinary turn.
  if (decideDiscovery(base).reason!=="unverified-scope") return undefined;
  let scope: ScopeEvidence | null = null;
  try { scope=verifiedConversationScope(conversation,input); } catch { /* Invalid persisted state is never delegated. */ }
  const decision=decideDiscovery({...base,pending:!scope && obj(conversation)&&conversation.pending!==undefined,scope});
  return {subject:"hybrid-discovery",question:"Discovery eligibility (observation only)",options:[],choice:"native",probabilities:{},ms:0,source:"policy" as const,outcome:"accepted" as const,reason:`${mode}: ${decision.route} (${decision.reason}); native response retained; no Python request.`};
}
