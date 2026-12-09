import type { Draft, Option } from "../shared/types.ts";

/** Deliberately narrow explicit syntax: In workspace <code>, <request> or workspace: <code>, ... .
 * Codes are compared exactly with the trusted catalogue, not fuzzy-matched or inferred.
 * Unknown/compound codes are returned as invalid, never converted into a default study.
 */
export function explicitWorkspace(text: string, options: readonly Option[]) {
  const match = /^\s*(?:in\s+workspace\s+|workspace(?:_code)?\s*[:=]\s*)([^,\r\n]*)(?:,\s*|$)/i.exec(text);
  if (!match) return undefined;
  const token = match[1].trim();
  const code = /^(?:"[^"]+"|'[^']+')$/.test(token) ? token.slice(1, -1) : token;
  const option = options.find((o) => o.id === code);
  return { code, option, body: text.slice(match[0].length), prefix: match[0] };
}

/** Lock an explicitly selected study for the lifetime of this data draft. */
export function lockWorkspace(draft: Draft, code: string) {
  draft.lockedWorkspace = code;
  draft.filters.workspace_code = [code];
  draft.assumed = draft.assumed?.filter((d) => d !== "workspace_code");
  draft.explained = draft.explained?.filter((d) => d !== "workspace_code");
}

/** A locked data draft may search only within its explicit workspace. */
export function workspaceSearchOrder(draft: Draft | undefined, candidates: string[]) {
  return draft?.lockedWorkspace ? [draft.lockedWorkspace] : [...new Set(candidates)];
}

/** Only the simple, unfiltered catalogue grammar may use the broad studyContents endpoint.
 * A qualified request must not be silently reduced to an unfiltered workspace listing.
 */
export function unfilteredWorkspaceContents(body: string) {
  return /^(?:(?:which|what)\s+(?:scenarios|models|regions|countries|variables|indicators)\s+are\s+available|(?:list|show(?: me)?)\s+(?:the\s+)?(?:scenarios|models|regions|countries|variables|indicators))(?:\s+across\s+all\s+source\s+units)?\s*[?.!]?\s*$/i.test(body);
}
