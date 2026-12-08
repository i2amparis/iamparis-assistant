/**
 * Typed changes to the data query on screen that wording decides exactly: "remove GCAM", "only
 * e3me", "replace MUSE with TIAM", "both scenarios". A change is read only when every word of it
 * is understood, so "only solar in Germany" is left to the general path instead of half applied.
 */
import type { Filters } from "../shared/types.ts";
import { curatedPick, scenarioLabel } from "../tools/curation.ts";
import { findPhrase, namedPlaces, type Span } from "../tools/places.ts";

export const listed = ["region", "modelName", "scenario"] as const;
export type Listed = (typeof listed)[number];
export type Names = Partial<Record<Listed, string[]>>;
export type Edit =
  | { kind: "remove"; names: Names; unknown: string }
  | { kind: "only"; names: Names }
  | { kind: "replace"; from: Names; to: Names }
  | { kind: "every"; dimension: Listed | "years"; both: boolean };

/** A short message that only makes sense as a change to what came before. */
export const elliptical = (text: string) =>
  /^\s*(and|also|only|just|now|same|what about|how about|instead|add|remove|drop|exclude|without|with|under|for|in|but|switch|change|replace|go back|back to|both|all|then|ok(ay)?,? (now|and)|keep|use|try|plus|make it|until|since|from|between|by)\b/i.test(text) ||
  /\b(instead|only|as well|too)\s*[?.!]*$/i.test(text);

/**
 * "No, I meant France", "sorry, 2040", "not Germany, France": the correction as a plain change,
 * "what about France" or "France instead of Germany". "No GCAM" and "no thanks" are not corrections.
 */
export function corrected(text: string): string | undefined {
  const t = text.trim().replace(/[.!]+$/, "");
  const meant = "i (?:meant|mean|wanted|was asking (?:about|for)|said)(?: to (?:say|ask(?: (?:about|for))?|type|write|see))?";
  const opener = new RegExp(`^(?:(?:(?:no|nope|sorry|oops|wait|actually|my mistake|not that)\\b[\\s,.;:!-]+)*${meant}\\b[\\s,:]*|(?:(?:no|nope|sorry|oops|wait|my mistake|not that)\\s*[,.;:!-]+\\s*|(?:no\\s+)?(?:sorry|oops|wait|actually)\\b[\\s,:]*)+)`, "i").exec(t)?.[0] ?? "";
  const rest = t.slice(opener.length).replace(/^(?:please |(?:show|give)(?: me)? )+/i, "").trim();
  const swap = /^not (?:for |in )?([^,]+?)(?:\s*,\s*(?:but )?|\s+but )(?:for |in )?(.+)$/i.exec(rest);
  if (swap && !/^(?:that|this|it|only|just|sure|really)\b/i.test(swap[1])) return `${swap[2]} instead of ${swap[1]}`;
  if (!opener || !rest) return undefined;
  const not = /^(?:for |in )?([^,]+?)\s*,?\s+(?:and )?not (?:for |in )?(.+)$/i.exec(rest);
  if (not) return `${not[1]} instead of ${not[2]}`;
  // "No, that's wrong", "sorry, I don't follow": nothing to change the query to.
  if (/^(?:i|i'm|i’m|that|that's|that’s|this|it|it's|you|we|thanks?|thank|no|nothing|never ?mind|problem|worries|idea|stop)\b/i.test(rest)) return undefined;
  if (elliptical(rest) || /^(?:what|which|who|how|when|where|why|is|are|does|do|can|could|tell|list|find|open|compare|not|explain|describe|define|undo)\b/i.test(rest)) return rest;
  return `what about ${rest.replace(/^about /i, "")}`;
}

/** "Show its CO2 emissions for China" after a model was described, with the model named. */
export function aboutModel(text: string, model: string): string | undefined {
  const t = text.trim().replace(/[?.!\s]+$/, "");
  const quantity = /\b(emissions?|co2|carbon|electricity|power|capacity|gdp|population|energy|solar|wind|coal|oil|gas|nuclear|hydro(?:power|gen)?|biomass|prices?|temperature|warming|demand|consumption)\b/i;
  if (!quantity.test(t) || /\b(who|type|kind|sort|developed|page|link|documentation|cover|covers|include|includes|represent|represents|models? (?:the )?\w+ as)\b/i.test(t)) return undefined;
  const said = /^(?:and |so |ok |but )?what (?:does|do|did) (?:it|they|this model|that model) (?:say|show|project|predict|expect|report|give)s?(?: (?:about|for|on))? (.+)$/i.exec(t);
  if (said) return `show ${said[1]} from ${model}`;
  if (/\b(?:its|their|(?:this|that|the) model['’]s)\b/i.test(t))
    return `${t.replace(/\b(?:its|their|(?:this|that|the) model['’]s)\s+/i, "")} from ${model}`;
  return /\b(?:from|by|with|in|of|does|has) (?:it|this model|that model)\b/i.test(t)
    ? t.replace(/\b(from|by|with|in|of|does|has) (?:it|this model|that model)\b/i, `$1 ${model}`)
    : undefined;
}

const filler =
  /^(and|or|the|a|an|please|models?|scenarios?|regions?|countr(y|ies)|series|results?|data|ones?|from|for|in|under|of|with|by|also|now|then|show|me|keep|use|just|only|both|it|this|that|these|those|chart|table|list|query|can|you|could|i|want|to|see|lines?|out|polic(y|ies)|pledges?)$/i;

/** The values a phrase names, and the words left over once they are taken out. */
function read(text: string, available: Record<Listed, string[]>, current: Filters, study?: string) {
  let rest = text;
  const names: Names = {};
  const cut = (s: Span) => (rest = rest.slice(0, s.start) + " ".repeat(s.end - s.start) + rest.slice(s.end));
  const add = (d: Listed, value: string) => (names[d] = [...new Set([...(names[d] ?? []), value])]);
  const models = [...available.modelName].sort((a, b) => b.length - a.length);
  for (const model of models) {
    const span = model.length > 2 ? findPhrase(rest, model) : undefined;
    if (span) { add("modelName", model); cut(span); }
  }
  const family = (m: string) => m.split(/[\s_-]/)[0];
  for (const name of new Set(models.map(family))) {
    const span = name.length > 2 && !/^\d+$/.test(name) ? findPhrase(rest, name) : undefined;
    const fits = models.filter((m) => family(m) === name);
    // "GCAM" with several versions published: the one on screen, else it is not exact.
    const shown = fits.filter((m) => current.modelName?.includes(m));
    const use = shown.length ? shown : fits.length === 1 ? fits : [];
    if (!span || !use.length) continue;
    for (const m of use) add("modelName", m);
    cut(span);
  }
  for (const scenario of [...available.scenario].sort((a, b) => b.length - a.length))
    for (const name of [scenario, scenarioLabel(scenario) ?? ""]) {
      const span = name.length > 2 ? findPhrase(rest, name) : undefined;
      if (span) { add("scenario", scenario); cut(span); }
    }
  // "NDC", "current policies": curated phrases, first among the scenarios on screen.
  const options = (values: string[]) => values.map((id) => ({ id, label: id }));
  rest = rest.split(/(\b(?:and|or)\b|,)/i).map((part) => {
    const picked = curatedPick("scenario", options(current.scenario ?? []), part, study) ?? curatedPick("scenario", options(available.scenario), part, study);
    if (!picked) return part;
    add("scenario", picked.id);
    return part.replace(/\b(ndcs?|current|curpol|polic(y|ies)|pledges?|baseline|net[ -]zero)\b/gi, " ");
  }).join("");
  for (const place of namedPlaces(rest, [...new Set([...(current.region ?? []), ...available.region])])) {
    const shown = place.ids.filter((id) => current.region?.includes(id));
    add("region", (shown.length ? shown : place.ids)[0]);
    cut(place);
  }
  const unknown = (rest.match(/[\p{L}\p{N}|_.-]+/gu) ?? []).filter((w) => !filler.test(w) && /[\p{L}\p{N}]/u.test(w));
  return { names, unknown: unknown.join(" "), any: Object.keys(names).length > 0 };
}

export function parseEdit(text: string, current: Filters, available: Record<Listed, string[]>): Edit | undefined {
  const study = current.workspace_code?.[0];
  const parse = (part: string) => read(part, available, current, study);
  const every = /^\s*(?:and |now |show |use |with |include |for |me )*(both|all|every)(?: of)?(?: the)?(?: available)? (model|scenario|region|countr|year)(?:s|y|ies)?\s*(?:please)?[.!?]*\s*$/i.exec(text);
  if (every) {
    const noun = every[2].toLowerCase();
    const dimension = ({ model: "modelName", scenario: "scenario", region: "region", countr: "region", year: "years" } as const)[noun as "model"];
    return { kind: "every", dimension, both: every[1].toLowerCase() === "both" };
  }
  const swap =
    /\b(?:replace|swap|switch)\s+(?<from>.+?)\s+(?:with|for|by|to)\s+(?<to>.+)$/i.exec(text) ??
    /^\s*instead of\s+(?<from>.+?)(?:,|\s+(?:show|use|give me|try))\s*(?<to>.+)$/i.exec(text) ??
    /^(?<to>.+?)\s+instead of\s+(?<from>.+)$/i.exec(text);
  if (swap?.groups) {
    const [from, to] = [parse(swap.groups.from), parse(swap.groups.to)];
    const same = listed.every((d) => Boolean(from.names[d]) === Boolean(to.names[d]));
    return from.any && to.any && same && !from.unknown && !to.unknown ? { kind: "replace", from: from.names, to: to.names } : undefined;
  }
  const remove = /^\s*(?:and |now |please |but |ok |can you |could you |show (?:it|this|that) )*(?:remove|drop|exclude|without|except(?: for)?|hide|delete|take out|leave out|omit|not|no)\s+(.+)$/i.exec(text);
  if (remove && !/^(thanks?|thank|idea|problem|worries)\b/i.test(remove[1])) {
    const { names, unknown } = parse(remove[1]);
    return { kind: "remove", names, unknown };
  }
  if (/\b(only|just)\b|^\s*keep\b/i.test(text)) {
    const { names, unknown, any } = parse(text);
    if (any && !unknown) return { kind: "only", names };
  }
  return undefined;
}

export type Question = "unit" | "meaning" | "source" | "summary" | "display" | "undo";
/** A question about the result on screen; it never changes the query. */
export function questionAbout(text: string): Question | undefined {
  const t = text.trim().replace(/[?.!\s]+$/, "").toLowerCase();
  const it = "(?:it|this|that|these|those|the (?:data|numbers|values|results?|table|figures))";
  const is = (pattern: string) => new RegExp(`^(?:and |so |but |ok )?(?:${pattern})$`).test(t);
  if (is(`(?:what|which) units? (?:is|are|does|do) ${it}(?: in| use)?|what(?: is|'s|’s| are) the units?(?: of ${it}| here)?|in (?:what|which) units?(?: (?:is|are) ${it})?|units?`)) return "unit";
  if (is(`what (?:does|is|'s) (?:this|that|the|it)(?: variable| indicator)?(?: mean| measure)?|what does ${it} mean|(?:explain|define|describe) (?:this|that|the) (?:variable|indicator)|what is (?:this|that|the) (?:variable|indicator)(?: about)?`)) return "meaning";
  if (is(`(?:what(?: is|'s|’s) the source|source)(?: (?:of|for) .{2,20})?|where (?:does|do|is|are) ${it}(?: data| numbers)? (?:come )?from|who (?:published|produced|made) ${it}(?: data| numbers)?`)) return "source";
  if (is(`what (?:does|do|can) (?:${it}|i)(?: data| chart| table)? (?:tell me|tell us|show|say|see|learn)(?: from (?:it|this))?|(?:summari[sz]e|explain|describe|interpret|analy[sz]e)(?: (?:${it}|me))*(?: to me| for me)?|(?:give me )?a summary|what(?: is|'s|’s) the (?:trend|takeaway|main message)`)) return "summary";
  if (is("go back|undo|(?:go )?back to the (?:previous|last) (?:one|query|result)|(?:the )?previous (?:one|query|result)")) return "undo";
  if (
    t.split(/\s+/).length <= 9 &&
    (/^(?:can|could|please|make|turn|show|draw|plot|chart|graph|visuali[sz]e|display|i want|now)\b.*\b(?:it|this|that|these)\b.*\b(?:chart|graph|plot|bars?|lines?|pie)\b/.test(t) ||
      /^(?:(?:as|make) an? )?(?:bar|line|pie|area) (?:chart|graph|plot)$|^(?:draw|plot|chart|graph|visuali[sz]e) (?:it|this|that)$/.test(t) ||
      /^(?:can i |please |how (?:do|can) i )?(?:download|export|save)\b(?!.*\b(?:dataset|study|studies)\b)/.test(t))
  )
    return "display";
  return undefined;
}
