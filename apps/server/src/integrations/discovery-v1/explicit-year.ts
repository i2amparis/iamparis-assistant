/** Explicit all-years availability, never a numerical question or an inferred filter. */
import { parseRequest, type DiscoveryRequest, type Filters } from "./schema.ts";
export const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
const own = (value: object, key: string) => Object.hasOwn(value, key);
export function explicitYear(conversation: unknown, input: unknown, requestId: string): DiscoveryRequest | undefined {
  if (!record(conversation) || !record(input) || typeof input.text !== "string" || own(input,"token") || own(input,"option")) return;
  if (conversation.pending !== undefined || conversation.brief || conversation.finder) return;
  if (record(input.context) && input.context.chart !== undefined) return;
  if (input.text.length > 2000 || /[\p{Cc}\p{Cf}]/u.test(input.text)) return;
  const match = /^\s*in workspace ([A-Za-z0-9][A-Za-z0-9_-]*),\s*which years (?:are available|have data) across all source units for ([^?;]+)\?\s*$/i.exec(input.text);
  if (!match) return;
  const filters: Filters = {workspace_code:[match[1]]};
  for (const part of match[2].split(",")) {
    const item = /^\s*(model|scenario|variable|region) (\S(?:.*\S)?)\s*$/i.exec(part);
    if (!item) return;
    const key = item[1].toLowerCase();
    const field = key === "model" ? "modelName" : key as "scenario" | "variable" | "region";
    if (own(filters,field) || /\b(?:and|then)\s+(?:show|list|compare|calculate|plot|explain|give|report|include)\b/i.test(item[2])) return;
    filters[field] = [item[2]];
  }
  try { return parseRequest({schema_version:"1.0",request_id:requestId,target:"year",filters,years:{mode:"all"}}); }
  catch { return; }
}
