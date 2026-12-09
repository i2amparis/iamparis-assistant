/** Exact model-scoped availability and one immediately preceding owned follow-up.
 * This is a bounded native Results query, not Python Discovery v1. No classifier,
 * fuzzy matching, unit normalization, workspace substitution or draft mutation.
 */
import type { Conversation, Decision, Filters, Option, Reply, TurnInput } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import { MODEL_AVAILABILITY_ROW_LIMIT } from "../shared/model-availability-limits.ts";

export type Target = "variable" | "region" | "scenario" | "year";
export type Scope = { workspace: string; model: string; target: Target };
export type RestrictedScope = Omit<Scope,"target"> & {
  target: Target | "model";
  restriction: {dimension: Target; value: string};
};
type AvailabilityScope = Scope | RestrictedScope;
const targets: Record<string, Target> = {variables:"variable", regions:"region", scenarios:"scenario", years:"year"};
const subject = "native-model-availability";
const source = "IAMPARIS results API (native exact rows)";
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const label = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 300 && v === v.trim() && !/[\p{Cc}\p{Cf}]/u.test(v);
const safeText = (text: string) => text.length <= 2000 && !/[\p{Cc}\p{Cf}]/u.test(text);
// Fetch the bounded model anchor only. Validate every returned row before
// applying the additional literal restriction locally, across source units.
const filtersFor = (s: AvailabilityScope): Filters => ({workspace_code:[s.workspace],modelName:[s.model]});
function replyScope(s: AvailabilityScope): Pick<Reply,"filters"|"years"> {
  const filters=filtersFor(s);
  if ("restriction" in s) {
    const {dimension,value}=s.restriction;
    if (dimension === "year") return {filters,years:[value]};
    filters[dimension]=[value];
  }
  return {filters};
}
function describeScope(s: AvailabilityScope): string {
  return `workspace ${s.workspace}, model ${s.model}` + ("restriction" in s ? `, ${s.restriction.dimension} ${s.restriction.value}` : "");
}

/** A literal, two-entity availability request. No fuzzy alias or classifier.
 * Either order is supported; one entity must be the model anchor.
 * Kept separate from the original follow-up-authorizing grammar.
 */
export function explicitRestrictedAvailability(text: string): RestrictedScope | undefined {
  if (!safeText(text)) return;
  const match=/^\s*in workspace ([A-Za-z0-9][A-Za-z0-9_-]*),\s*which (models|variables|regions|scenarios|years) are available across all source units for (model|scenario|variable|region|year) ([^,?;]+),\s*restricted to (model|scenario|variable|region|year) ([^,?;]+)\?\s*$/i.exec(text);
  if (!match) return;
  const first=match[3]!.toLowerCase(), second=match[5]!.toLowerCase();
  if ((first === "model") === (second === "model")) return;
  const a=match[4]!.trim(), b=match[6]!.trim();
  const unsafe= /\b(?:and|then)\s+(?:model|scenario|region|variable|year|show|list|compare|calculate|plot|explain|give|report|include)\b/i;
  if (![a,b].every(v=>label(v) && !unsafe.test(v))) return;
  const model=first === "model" ? a : b;
  const dimension=(first === "model" ? second : first) as Target;
  const value=first === "model" ? b : a;
  if (dimension === "year" && !/^[0-9]{4}$/.test(value)) return;
  const target=match[2]!.toLowerCase();
  return {workspace:match[1]!,model,target:target === "models" ? "model" : targets[target]!,restriction:{dimension,value}};
}

export function explicitModelAvailability(text: string): Scope | undefined {
  if (!safeText(text)) return;
  const match = /^\s*in workspace ([A-Za-z0-9][A-Za-z0-9_-]*),\s*which (variables|regions|scenarios|years) are available across all source units for model ([^,?;]+)\?\s*$/i.exec(text);
  if (!match) return;
  const model = match[3].trim();
  if (!label(model) || /\b(?:and|then)\s+(?:model|show|list|compare|calculate|plot|explain|give|report|include)\b/i.test(model)) return;
  return {workspace:match[1],model,target:targets[match[2].toLowerCase()]!};
}
export function modelFollowup(text: string): Target | undefined {
  if (!safeText(text)) return;
  const match = /^\s*(?:and )?which (variables|regions|scenarios|years) are available for the same model\?\s*$/i.exec(text);
  return match ? targets[match[1].toLowerCase()] : undefined;
}

/** No history search, no draft inference, no use of options as selections. */
export function priorModelScope(conversation: Conversation, target: Target): Scope | undefined {
  const last = conversation.messages.at(-1), previous = conversation.messages.at(-2);
  if (last?.role !== "assistant" || previous?.role !== "user") return;
  const prior = explicitModelAvailability(previous.text);
  const reply = last.reply;
  if (!prior || !reply || reply.kind !== "answer" || reply.source !== source || last.text !== reply.text) return;
  if (!Array.isArray(reply.facts) || !reply.facts.length || !reply.facts.every(label) || new Set(reply.facts).size !== reply.facts.length) return;
  const f = reply.filters;
  if (!f || Object.keys(f).length !== 2 || f.workspace_code?.length !== 1 || f.workspace_code[0] !== prior.workspace || f.modelName?.length !== 1 || f.modelName[0] !== prior.model) return;
  if (reply.token || reply.options || reply.plan || reply.discovery || reply.actions) return;
  if (!Array.isArray(reply.trace) || !reply.trace.some(t => t.subject === subject && t.choice === prior.target && t.source === "policy" && t.outcome === "accepted" && t.reason === "Exact scope; finite native availability.")) return;
  return {...prior,target};
}

export type Projection = { status: "ok" | "no_data"; values: string[]; rows: number; finiteRows: number } | {status: "source_unavailable" | "source_limit" | "source_scope_mismatch" | "invalid_row" | "option_limit"};
export function projectModelAvailability(scope: AvailabilityScope, raw: unknown, rowLimit = 1000): Projection {
  if (!Array.isArray(raw)) return {status:"source_unavailable"};
  // Never present a saturated bound as complete, even if the API ignores limit.
  if (raw.length >= rowLimit) return {status:"source_limit"};
  const values = new Set<string>(); let finiteRows = 0;
  for (const row of raw) {
    if (!record(row)) return {status:"invalid_row"};
    if (row.workspace_code !== scope.workspace || row.modelName !== scope.model) return {status:"source_scope_mismatch"};
    if (![row.variable,row.region,row.scenario,row.unit].every(label) || !record(row.years)) return {status:"invalid_row"};
    const years: string[] = [];
    for (const [year,value] of Object.entries(row.years)) {
      if (!/^(?:19\d\d|2\d{3})$/.test(year) || !(value === null || (typeof value === "number" && Number.isFinite(value)))) return {status:"invalid_row"};
      if (value !== null) years.push(year);
    }
    let selectedYears=years;
    if ("restriction" in scope) {
      const {dimension,value}=scope.restriction;
      if (dimension === "year") selectedYears=years.filter(y=>y === value);
      else if (row[dimension] !== value) continue;
    }
    if (!selectedYears.length) continue;
    finiteRows++;
    if (scope.target === "year") for (const year of selectedYears) values.add(year);
    else values.add(row[scope.target === "model" ? "modelName" : scope.target] as string);
    if (values.size > 500) return {status:"option_limit"};
  }
  return {status:values.size ? "ok" : "no_data",values:[...values].sort(),rows:raw.length,finiteRows};
}

function decision(target: AvailabilityScope["target"] | undefined, outcome: Decision["outcome"], reason: string): Decision {
  return {subject,question:"Exact model-scoped finite availability",options:[],choice:target,probabilities:{},source:"policy",ms:0,outcome,reason};
}
function refused(text: string, scope?: AvailabilityScope, reason="Unresolved exact model scope."): Reply {
  return {kind:"error",text:scope && "restriction" in scope ? `${text} Requested scope: ${describeScope(scope)}.` : text, ...(scope ? replyScope(scope) : {}),trace:[decision(scope?.target,"error",reason)]};
}

export async function modelAvailabilityTurn(conversation: Conversation,input: TurnInput,api: Results,workspaces: readonly Option[]): Promise<Reply | undefined> {
  if (!("text" in input) || "option" in input || "token" in input) return;
  const entity = explicitEntityAvailability(input.text);
  if (entity) return entityAvailabilityTurn(entity, api, workspaces);
  const target = modelFollowup(input.text);
  const explicit = explicitRestrictedAvailability(input.text) ?? explicitModelAvailability(input.text);
  if (!explicit && !target) return;
  const scope = explicit ?? (target && input.context?.chart === undefined ? priorModelScope(conversation,target) : undefined);
  if (!scope) return refused("I cannot verify which exact workspace and model you mean from the immediately preceding availability answer. Please name both explicitly.");
  if (!workspaces.some(w=>w.id===scope.workspace)) return refused("Unknown exact workspace code. No wider scope was tried.",scope);
  let p: Projection = {status:"source_unavailable"};
  try {
    if (api.exactAvailabilityRows) {
      p = projectModelAvailability(scope,await api.exactAvailabilityRows(filtersFor(scope)),MODEL_AVAILABILITY_ROW_LIMIT);
    } else if (api.exactRows) {
      // Compatibility with older injected adapters; preserve their original bound.
      p = projectModelAvailability(scope,await api.exactRows(filtersFor(scope)));
    }
  } catch { /* do not expose upstream messages, retry or try alternate scopes */ }
  if (p.status !== "ok" && p.status !== "no_data") return refused(`Exact availability could not be established (${p.status}). No wider scope was tried. Previous selections are unchanged.`,scope,p.status);
  const where = describeScope(scope);
  const caveat = "Based on the bounded returned native rows, across source units; source completeness and snapshot equivalence are not independently verified. Previous selections are unchanged.";
  if (p.status === "no_data") return {kind:"answer",text:`No finite ${scope.target} availability was found in the returned rows for ${where}. ${caveat}`,source,...replyScope(scope),facts:[],trace:[decision(scope.target,"none","No finite observations in exact returned scope.")]};
  return {kind:"answer",title:`Available ${scope.target}s for ${scope.model}`,text:`Found ${p.values.length} distinct ${scope.target}s in ${p.finiteRows} series rows with finite observations for ${where}. ${caveat}`,source,...replyScope(scope),facts:p.values,trace:[decision(scope.target,"accepted","restriction" in scope ? "Exact restricted scope; finite native availability." : "Exact scope; finite native availability.")]};
}

/** A single explicit entity, no model anchor or implicit defaults.
 * Only this complete availability grammar is claimed, not arbitrary analysis.
 */
export type EntityAvailabilityScope = {workspace:string; dimension:Target | "model"; value:string};
export function explicitEntityAvailability(text:string): EntityAvailabilityScope | undefined {
  if (!safeText(text)) return;
  const m=/^\s*in workspace ([A-Za-z0-9][A-Za-z0-9_-]*),\s*what data (?:are|is) available for (model|scenario|variable|region|year) ([^,?;]+)\?\s*$/i.exec(text);
  if (!m) return;
  const dimension=m[2]!.toLowerCase() as EntityAvailabilityScope["dimension"], value=m[3]!.trim();
  if (!label(m[1]) || !label(value) || /\b(?:and|then|restricted to|in workspace)\b/i.test(value)) return;
  // Recognize a literal four-digit year even outside the supported row domain.
  if (dimension === "year" && !/^[0-9]{4}$/.test(value)) return;
  return {workspace:m[1]!,dimension,value};
}
const entityColumn=(d:EntityAvailabilityScope["dimension"]) => d === "model" ? "modelName" : d;
function entityFilters(s:EntityAvailabilityScope):Filters {
  const f:Filters={workspace_code:[s.workspace]};
  if (s.dimension !== "year") f[s.dimension === "model" ? "modelName" : s.dimension]=[s.value];
  return f;
}
export function projectEntityAvailability(s:EntityAvailabilityScope,raw:unknown,rowLimit=MODEL_AVAILABILITY_ROW_LIMIT):Projection {
  if (!Array.isArray(raw)) return {status:"source_unavailable"};
  if (raw.length>=rowLimit) return {status:"source_limit"};
  let finiteRows=0;
  for(const row of raw){
    if (!record(row)) return {status:"invalid_row"};
    if (row.workspace_code!==s.workspace || (s.dimension!=="year" && row[entityColumn(s.dimension)]!==s.value)) return {status:"source_scope_mismatch"};
    if (![row.modelName,row.variable,row.region,row.scenario,row.unit].every(label) || !record(row.years)) return {status:"invalid_row"};
    let finite=false;
    for (const [year,v] of Object.entries(row.years)) {
      if (!/^(?:19\d\d|2\d{3})$/.test(year) || !(v===null || (typeof v==="number" && Number.isFinite(v)))) return {status:"invalid_row"};
      if (v!==null && (s.dimension!=="year" || year===s.value)) finite=true;
    }
    if(finite) finiteRows++;
  }
  return {status:finiteRows?"ok":"no_data",values:finiteRows?[s.value]:[],rows:raw.length,finiteRows};
}
async function entityAvailabilityTurn(s:EntityAvailabilityScope,api:Results,workspaces:readonly Option[]):Promise<Reply>{
  const filters=entityFilters(s), where=`workspace ${s.workspace}, ${s.dimension} ${s.value}`;
  const scope={filters,...(s.dimension==="year"?{years:[s.value]}:{})};
  const trace=(outcome:Decision["outcome"],reason:string):Decision[]=>[{subject:"native-entity-availability",question:"Exact explicit entity availability",choice:s.dimension,options:[],probabilities:{},source:"policy",ms:0,outcome,reason}];
  const error=(reason:string):Reply=>({kind:"error",text:`Exact availability could not be established (${reason}) for ${where}. No wider scope was tried. Previous selections are unchanged.`,...scope,trace:trace("error",reason)});
  if (!workspaces.some(w=>w.id===s.workspace)) return error("unknown_workspace");
  if (s.dimension==="year" && !/^(?:19\d\d|2\d{3})$/.test(s.value)) return error("invalid_filter");
  if (s.dimension==="model" && /^[+-]?\d+(?:[.,]\d+)*$/.test(s.value)) return error("invalid_filter");
  let p:Projection={status:"source_unavailable"};
  try {
    if(api.exactAvailabilityRows) p=projectEntityAvailability(s,await api.exactAvailabilityRows(filters));
    else if(api.exactRows) p=projectEntityAvailability(s,await api.exactRows(filters),1000);
  } catch { /* never retry or widen */ }
  if(p.status!=="ok" && p.status!=="no_data") return error(p.status);
  const caveat="Based on the bounded returned native rows, across source units; source completeness and snapshot equivalence are not independently verified. Previous selections are unchanged.";
  return {kind:"answer",text:p.status==="ok"?`Found ${p.finiteRows} series rows with finite observations for ${where}. ${caveat}`:`No finite data availability was found in the returned rows for ${where}. ${caveat}`,source,...scope,facts:p.values,trace:trace(p.status==="ok"?"accepted":"none",p.status==="ok"?"Exact entity scope; finite native availability.":"No finite observations in exact returned scope.")};
}
