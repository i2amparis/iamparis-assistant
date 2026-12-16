/** Read-only adapter for Discovery v1. A series count is not a numerical observation.
 * No network calls, state mutations, pending tokens, or chart actions.
 */
import type { Reply } from "../../shared/types.ts";
import { DiscoveryClientError, type ClientFailure } from "./client.ts";
import { ContractError, fields, parseRequest, parseResponse } from "./schema.ts";
import type { DiscoveryRequest, DiscoveryResponse, Target, Years } from "./schema.ts";

export const previewLimit = 20;
export type MappedDiscoveryReply = Reply & {
  kind: "answer";
  discovery: DiscoveryResponse;
};
export type MappedDiscoveryError = Reply & {
  kind: "error";
  discovery_error: { code: ClientFailure; retryable: boolean };
};
const labels: Record<Target, string> = {
  workspace_code: "studies", variable: "variables", region: "regions",
  modelName: "models", scenario: "scenarios", year: "years",
};
const filterLabels = { ...labels, unit: "units" };
// Quoted plain text, never HTML. Escape control/format characters for display
// (including bidi controls). Raw identifiers in discovery are not altered.
function quoted(value: string): string {
  return JSON.stringify(value).replace(/[\p{Cc}\p{Cf}]/gu,
    ch => "\\u{" + ch.codePointAt(0)!.toString(16) + "}");
}
function timeText(years: Years): string {
  switch (years.mode) {
    case "all": return "all available years";
    case "discrete": return years.values.join(", ");
    case "range": return `${years.start} to ${years.end} (inclusive)`;
  }
}
function scopeText(response: DiscoveryResponse): string {
  const parts = fields.flatMap(key => {
    const values = response.filters[key];
    return values ? [`${filterLabels[key]}: ${values.map(quoted).join(", ")}`] : [];
  });
  return `Scope: ${parts.join("; ")}; time: ${timeText(response.years)}.`;
}

/** Validate at the mapping boundary as well, even for injected/mock clients.
 * The caller may pin a capability/source digest. No digest is invented here.
 * The full validated response remains machine-readable for future server use;
 * Reply.options is deliberately absent (it has pending-selection semantics).
 */
export function mapDiscoveryReply(request: DiscoveryRequest, payload: unknown, expectedDigest?: string): MappedDiscoveryReply {
  parseRequest(request);
  const response = structuredClone(parseResponse(payload, request, expectedDigest));
  const { target, status, options, provenance } = response;
  const noun = labels[target];
  const source = "IAM PARIS cached results (Python Discovery API v1)";
  const lines: string[] = [];
  if (status === "no_data") {
    lines.push(`No matching ${noun} were found in this cached dataset for the exact scope. This does not mean the requested data values are zero or that no data exists elsewhere.`);
  } else {
    const total = provenance.matched_series_count;
    lines.push(`Available ${noun}: ${options.length}. Matched ${total} distinct data series with at least one reported observation in the selected time scope.`);
    lines.push(options.slice(0, previewLimit).map(o => {
      const name = quoted(o.label);
      const identifier = o.value === o.label ? "" : ` (source ID: ${quoted(o.value)})`;
      return `${name}${identifier}: ${o.series_count} series`;
    }).join("; ") + ".");
    if (options.length > previewLimit) {
      lines.push(`Showing the first ${previewLimit} of ${options.length} options in raw identifier order. The complete list is included in the structured discovery result.`);
    }
    if (target === "year") lines.push("Year counts may overlap: a series can report more than one year.");
    lines.push("These are availability counts, not measured or projected values.");
  }
  lines.push(scopeText(response));
  lines.push(`Source: ${source}. Cache timestamp: ${provenance.cache_timestamp ?? "unavailable"}.`);
  return {
    kind: "answer", title: `Available ${noun}`, text: lines.join("\n\n"), source,
    discovery: response,
    trace: [{ subject: "hybrid-discovery-mapping", question: "Map validated availability response",
      choice: "python-discovery", options: [], probabilities: {}, ms: 0, source: "policy", outcome: "accepted",
      reason: "Validated exact scope and provenance; read-only availability answer, no numerical results or selections." }],
  };
}

const messages: Record<ClientFailure, string> = {
  INVALID_REQUEST: "The discovery request is not valid. Review the exact selections.",
  UNAUTHENTICATED: "Discovery is not authorized. Contact the service administrator.",
  SNAPSHOT_CHANGED: "The cached dataset changed. Start a fresh discovery using the current dataset.",
  SCOPE_TOO_BROAD: "The discovery scope is too broad. Narrow the selections explicitly.",
  RATE_LIMITED: "The discovery service is busy. Try again later.",
  INTERNAL_ERROR: "Discovery could not be completed.",
  SOURCE_CONFLICT: "The selected source contains conflicting observations. No availability result was returned.",
  NOT_READY: "The discovery service is not ready. Try again later.",
  DEADLINE_EXCEEDED: "The discovery service exceeded its deadline. Try again later.",
  DISABLED: "Discovery is not enabled.",
  CONFIGURATION: "Discovery is not configured. Contact the service administrator.",
  TRANSPORT: "The discovery service could not be reached.",
  TIMEOUT: "The discovery request timed out. Try again later.",
  INVALID_RESPONSE: "The discovery response could not be validated. No availability result was returned.",
  RESPONSE_TOO_LARGE: "The discovery response is too large. Narrow the selections explicitly.",
};

/** A transport/validation failure is never no_data. No raw error messages,
 * stack traces, URLs or credentials are exposed. Retry remains a caller decision.
 */
export function mapDiscoveryFailure(error: unknown): MappedDiscoveryError {
  const code: ClientFailure = error instanceof ContractError ? "INVALID_RESPONSE" :
    error instanceof DiscoveryClientError && Object.hasOwn(messages, error.code) ? error.code : "INTERNAL_ERROR";
  const retryable = error instanceof DiscoveryClientError && error.retryable === true &&
    ["RATE_LIMITED", "NOT_READY", "DEADLINE_EXCEEDED"].includes(code);
  return {
    kind: "error", text: messages[code], discovery_error: { code, retryable },
    trace: [{ subject: "hybrid-discovery-mapping", question: "Map discovery failure", options: [], probabilities: {}, ms: 0,
      source: "policy", outcome: "error", reason: code }],
  };
}
