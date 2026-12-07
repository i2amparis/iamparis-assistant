/** Exact model-scoped availability and one immediately preceding owned follow-up.
 * This is a bounded native Results query, not Python Discovery v1. No classifier,
 * fuzzy matching, unit normalization, workspace substitution or draft mutation.
 */
import type { Conversation, Decision, Filters, Option, Reply, TurnInput } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import { MODEL_AVAILABILITY_ROW_LIMIT } from "../shared/model-availability-limits.ts";

export type Target = "variable" | "region" | "scenario" | "year";
export type Scope = { workspace: string; model: string; target: Target };
const targets: Record<string, Target> = {variables:"variable", regions:"region", scenarios:"scenario", years:"year"};
const subject = "native-model-availability";
const source = "IAMPARIS results API (native exact rows)";
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const label = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= 300 && v === v.trim() && !/[\p{Cc}\p{Cf}]/u.test(v);
const safeText = (text: string) => text.length <= 2000 && !/[\p{Cc}\p{Cf}]/u.test(text);
const filtersFor = (s: Scope): Filters => ({workspace_code:[s.workspace],modelName:[s.model]});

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
export function projectModelAvailability(scope: Scope, raw: unknown, rowLimit = 1000): Projection {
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
    if (!years.length) continue;
    finiteRows++;
    if (scope.target === "year") for (const year of years) values.add(year);
    else values.add(row[scope.target] as string);
    if (values.size > 500) return {status:"option_limit"};
  }
  return {status:values.size ? "ok" : "no_data",values:[...values].sort(),rows:raw.length,finiteRows};
}

function decision(target: Target | undefined, outcome: Decision["outcome"], reason: string): Decision {
  return {subject,question:"Exact model-scoped finite availability",options:[],choice:target,probabilities:{},source:"policy",ms:0,outcome,reason};
}
function refused(text: string, scope?: Scope, reason="Unresolved exact model scope."): Reply {
  return {kind:"error",text, ...(scope ? {filters:filtersFor(scope)} : {}),trace:[decision(scope?.target,"error",reason)]};
}

export async function modelAvailabilityTurn(conversation: Conversation,input: TurnInput,api: Results,workspaces: readonly Option[]): Promise<Reply | undefined> {
  if (!("text" in input) || "option" in input || "token" in input) return;
  const target = modelFollowup(input.text);
  const explicit = explicitModelAvailability(input.text);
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
  const where = `workspace ${scope.workspace}, model ${scope.model}`;
  const caveat = "Based on the bounded returned native rows, across source units; source completeness and snapshot equivalence are not independently verified. Previous selections are unchanged.";
  if (p.status === "no_data") return {kind:"answer",text:`No finite ${scope.target} availability was found in the returned rows for ${where}. ${caveat}`,source,filters:filtersFor(scope),facts:[],trace:[decision(scope.target,"none","No finite observations in exact returned scope.")]};
  return {kind:"answer",title:`Available ${scope.target}s for ${scope.model}`,text:`Found ${p.values.length} distinct ${scope.target}s in ${p.finiteRows} series rows with finite observations for ${where}. ${caveat}`,source,filters:filtersFor(scope),facts:p.values,trace:[decision(scope.target,"accepted","Exact scope; finite native availability.")]};
}
