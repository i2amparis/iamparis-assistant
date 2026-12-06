/** Exact, standalone user-supplied scope. No inference, aliases, defaults or native state. */
import { parseRequest, type DiscoveryRequest, type Filters, type Years } from "./schema.ts";
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const own = (value: object, key: string) => Object.hasOwn(value, key);

export function explicitVariableRegion(conversation: unknown, input: unknown, requestId: string): DiscoveryRequest | undefined {
  if (!record(conversation) || !record(input) || typeof input.text !== "string" || own(input,"token") || own(input,"option")) return;
  if (conversation.pending !== undefined || conversation.brief || conversation.finder) return;
  if (record(input.context) && input.context.chart !== undefined) return;
  const text = input.text;
  if (text.length > 2000 || /[\p{Cc}\p{Cf}]/u.test(text)) return;
  // Delimiters are reserved; the labels themselves are never case-folded or spelling-repaired.
  const match = /^\s*in workspace ([A-Za-z0-9][A-Za-z0-9_-]*),\s*which (variables|regions) are available across all source units for ([^?;]+)\?\s*$/i.exec(text);
  if (!match) return;
  const target = match[2].toLowerCase() === "variables" ? "variable" : "region";
  const filters: Filters = {workspace_code:[match[1]]};
  let years: Years = {mode:"all"};
  for (const part of match[3].split(",")) {
    const item = /^\s*(model|scenario|variable|region|year) (\S(?:.*\S)?)\s*$/i.exec(part);
    if (!item) return;
    const key = item[1].toLowerCase();
    const value = item[2];
    // Reject obvious compound instructions and reserved syntax; unknown exact IDs are not expanded.
    if (/\b(?:and|then)\s+(?:show|list|compare|calculate|plot|explain|give|report|include)\b/i.test(value)) return;
    if (key === "year") {
      if (years.mode !== "all" || !/^\d{4}$/.test(value)) return;
      years = {mode:"discrete", values:[Number(value)]};
    } else {
      const field = key === "model" ? "modelName" : key as "scenario" | "variable" | "region";
      if (field === target || own(filters,field)) return;
      filters[field] = [value];
    }
  }
  try { return parseRequest({schema_version:"1.0",request_id:requestId,target,filters,years}); }
  catch { return; }
}
