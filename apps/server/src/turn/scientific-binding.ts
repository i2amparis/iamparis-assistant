import { scientificIntent, type ScientificIntent } from "./scientific-intent.ts";

export const fields = ["workspace_code", "modelName", "scenario", "variable", "region", "unit"] as const;
export type ScientificScope = Record<(typeof fields)[number], string>;
export type ScientificRequest = { intent: ScientificIntent; scope: ScientificScope };
export type BindingStatus = "bound" | "invalid_request" | "invalid_range" | "source_unavailable" | "source_limit" | "source_scope_mismatch" | "no_match" | "ambiguous" | "invalid_year_map" | "missing_year";
export type Binding = { status: BindingStatus; row?: Record<string, unknown> };
export function scientificRequest(text: string): ScientificRequest | undefined {
  const intent = scientificIntent(text);
  const m = /^\s*(?:in\s+workspace\s+|workspace(?:_code)?\s*[:=]\s*)([^,\r\n]+),\s*for\s+model\s+([^,\r\n]+),\s*scenario\s+([^,\r\n]+),\s*variable\s+([^,\r\n]+),\s*region\s+([^,\r\n]+),\s*in\s+source\s+unit\s+([^:\r\n]+):[^\r\n]+$/i.exec(text.trim());
  if (!intent || !m) return undefined;
  const labels = m.slice(1).map(s => s.trim());
  if (/^(?:"[^"]+"|'[^']+')$/.test(labels[0])) labels[0] = labels[0].slice(1,-1);
  if (!labels.every(Boolean)) return undefined;
  const [workspace_code, modelName, scenario, variable, region, unit] = labels;
  return { intent, scope: {workspace_code, modelName, scenario, variable, region, unit} };
}
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const finite = (v: unknown) => typeof v === "number" && Number.isFinite(v);
export function bindScientific(request: ScientificRequest, rows: unknown, scopedResponse = false): Binding {
  const {startYear:a, endYear:b, operation} = request.intent;
  if (a>b) return {status:"invalid_range"};
  if (!Array.isArray(rows) || !rows.every(record)) return {status:"source_unavailable"};
  if (scopedResponse && rows.length>=1000) return {status:"source_limit"};
  const matches: Record<string,unknown>[] = [];
  for (const row of rows) {
    if (!fields.slice(0,-1).every(k=>row[k]===request.scope[k])) {
      if (scopedResponse) return {status:"source_scope_mismatch"};
      continue;
    }
    if (typeof row.unit!=="string") return {status:"source_scope_mismatch"};
    if (row.unit===request.scope.unit) matches.push(row);
  }
  if (!matches.length) return {status:"no_match"};
  if (matches.length!==1) return {status:"ambiguous"};
  const row=matches[0], years=row.years;
  if (!record(years)) return {status:"invalid_year_map"};
  const available=operation==="maximum"
    ? Object.entries(years).some(([k,v])=>/^[0-9]{4}$/.test(k)&&Number(k)>=a&&Number(k)<=b&&finite(v))
    : [a,b].every(y=>finite(years[String(y)]));
  return available ? {status:"bound",row} : {status:"missing_year"};
}
export function bindingMessage(intent: ScientificIntent, binding: Binding): string {
  const detail = binding.status === "bound"
    ? "One exact series in the returned rows has the required finite observations. Source completeness and snapshot equivalence are not independently verified."
    : `Exact series binding did not succeed (${binding.status}). No wider scope was tried.`;
  return `Recognized scientific operation: ${intent.operation}. ${detail} No calculation was performed. Previous query and pending choices are unchanged.`;
}
