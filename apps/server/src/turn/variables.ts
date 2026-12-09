/**
 * Several variables in one query: "solar and wind electricity", "add wind", "remove solar". Every
 * name must resolve to one published variable by wording; otherwise nothing is decided here.
 */
import { matchOption, mentions as mentionsWord, says } from "../tools/catalog.ts";
import { curatedPick } from "../tools/curation.ts";
import { everydayVariables } from "./everyday.ts";

const mentions = (text: string, word: string) => mentionsWord(text, word.toLowerCase());
export const wordsOf = (value: string): string[] => value.toLowerCase().match(/[a-z0-9]+/g) ?? [];
/**
 * A follow-up that swaps part of the current variable: "and wind" after solar generation is wind
 * generation, "installed capacity instead" after wind generation is wind capacity, "how much of
 * that is electricity?" after transport energy is transport electricity. A candidate must use a
 * word of the follow-up that the current variable lacks, and every one of its words must come
 * from the follow-up or the current variable; the most specific such variable wins, a tie
 * decides nothing.
 */
export function switchedVariable(available: string[], request: string, current: string) {
  const combined = `${request} ${current.replace(/\|/g, " ")}`;
  const old = new Set(wordsOf(current));
  let best: string[] = [];
  let size = 0;
  for (const variable of available) {
    if (variable === current) continue;
    const words = wordsOf(variable);
    if (!words.some((w) => !old.has(w) && mentions(request, w))) continue;
    if (!says(combined, variable.replace(/\|/g, " "))) continue;
    // "Hydrogen" after solar electricity is not hydrogen made from electricity.
    const last = variable.split("|").at(-1)!;
    if (current.split("|").slice(0, -1).includes(last) && !mentions(request, last)) continue;
    if (words.length > size) [best, size] = [[variable], words.length];
    else if (words.length === size) best.push(variable);
  }
  return best.length === 1 ? best[0] : undefined;
}

function pick(text: string, available: string[]) {
  const options = available.map((v) => ({ id: v, label: v }));
  return (curatedPick("variable", options, text) ?? matchOption(options, text))?.id;
}
const joiner = "(?:\\s*,\\s*(?:and\\s+|or\\s+)?|\\s+(?:and|or|vs\\.?|versus|with|plus|against)\\s+|\\s*[&+]\\s*)";
const distinct = (found: (string | undefined)[]) =>
  found.length > 1 && found.every(Boolean) && new Set(found).size === found.length ? (found as string[]) : undefined;

const plain = (variable: string) => variable.replace(/\|/g, " ");
/** The same variable with one part exchanged: nuclear electricity gives coal electricity. */
function sibling(variable: string, from: string, to: string, available: string[]) {
  const is = (part: string, name: string) => wordsOf(part).length === 1 && mentions(name, part);
  const parts = variable.split("|");
  const at = parts.findIndex((p) => is(p, from));
  return at < 0 ? undefined : available.find((v) => {
    const other = v.split("|");
    return other.length === parts.length && other.every((p, i) => (i === at ? is(p, to) : p === parts[i]));
  });
}

export type Named = { variables: string[]; /** Listed names that no single variable matches. */ missing: string[] };
/**
 * The variables named together in a list. "Solar and wind electricity" shares its other words
 * between the names; "CO2 emissions and population" does not. `text` has no place or model names;
 * `chosen` is the variable already read from the whole message.
 */
export function severalVariables(text: string, available: string[], chosen?: string): Named | undefined {
  const list = new RegExp(`[\\p{L}\\p{N}]+(?:${joiner}[\\p{L}\\p{N}]+)+`, "giu");
  for (const match of text.matchAll(list)) {
    const names = match[0].split(new RegExp(joiner, "iu")).filter(Boolean);
    if (names.length < 2 || names.length > 6) continue;
    // "Energy and Industrial Processes" is one variable, not two.
    const compound = available
      .filter((v) => /\band\b/i.test(v) && says(text, plain(v)) && names.every((n) => mentions(plain(v), n)))
      .sort((a, b) => wordsOf(b).length - wordsOf(a).length)[0];
    if (compound) return { variables: [compound], missing: [] };
    const before = text.slice(0, match.index), after = text.slice(match.index! + match[0].length);
    const without = pick(`${before} ${after}`, available);
    const together = names.map((n) => pick(`${before}${n}${after}`, available));
    const shared = distinct(together);
    if (shared && !shared.includes(without ?? "")) return { variables: shared, missing: [] };
    const alone = names.map((n, k) => pick(`${k ? "" : before}${n}${k === names.length - 1 ? after : ""}`, available));
    const apart = distinct(alone);
    if (apart) return { variables: apart, missing: [] };
    // "Coal, gas and nuclear electricity": one resolved name gives its siblings.
    for (const seed of [chosen, ...alone, ...together])
      for (const from of seed ? names : []) {
        const siblings = distinct(names.map((n) => (n === from && mentions(plain(seed!), n) ? seed : sibling(seed!, from, n, available))));
        if (siblings) return { variables: siblings, missing: [] };
      }
    // Some names resolve and others do not: show the first and say the rest.
    if (!names.every((n) => available.some((v) => mentions(plain(v), n)))) continue;
    const found = [...new Set(alone.filter((v, k) => v && mentions(plain(v), names[k])) as string[])];
    const variables = found.length ? found : chosen ? [chosen] : [];
    const missing = names.filter((n) => !variables.some((v) => mentions(plain(v), n)));
    if (variables.length && missing.length) return { variables, missing };
  }
  return undefined;
}
/** The plainest variable that uses a name, as an example of what to type. */
export const exampleOf = (name: string, available: string[]) =>
  available.filter((v) => mentions(plain(v), name)).sort((a, b) => wordsOf(a).length - wordsOf(b).length || a.localeCompare(b))[0];

const spare = /\b(and|also|add|include|plus|now|please|show|me|the|too|as well|with|compare|it|this|to|together|both|only|just|keep|what about|how about|can you|could you|same chart|in|for|of|variable|data|on top|combined|versus|vs)\b|[?.!,&+]/gi;
export type VariableEdit = { kind: "add" | "set"; variables: string[] } | { kind: "remove"; variables: string[] };
/** A change to which variables are shown, read only when every word of it names one. */
export function variableEdit(text: string, current: string[], available: string[]): VariableEdit | undefined {
  // One of the two names is to be left out: read as a swap by the general path.
  if (/\b(instead of|rather than)\b/i.test(text)) return undefined;
  const bare = (part: string) => part.replace(spare, " ").replace(/\s+/g, " ").trim();
  /** The one shown variable whose own words the part uses: "solar" of solar and wind. */
  const shown = (part: string) => {
    const said = wordsOf(part);
    const shared = wordsOf(current[0]).filter((w) => current.every((v) => wordsOf(v).includes(w)));
    const hits = current.filter((v) => said.length && said.every((w) => mentions(v.replace(/\|/g, " "), w)) && (current.length === 1 || said.some((w) => !shared.includes(w))));
    return hits.length === 1 ? hits[0] : undefined;
  };
  /** A variable the part names in full ("CO2 emissions"), with no word left over. */
  const exact = (part: string) => {
    const found = pick(part, available);
    return found && wordsOf(part).every((w) => mentions(plain(found), w) || pick(part.replace(new RegExp(`\\b${w}\\b`, "i"), " "), available) !== found) ? found : undefined;
  };
  const meant = (part: string): string[] => {
    const plainly = everydayVariables(part, available);
    const here = exact(part) ?? (plainly?.full ? undefined : shown(part));
    if (here) return [here];
    // "Coal use" is a name of its own; a bare "coal" first completes what is shown.
    if (plainly?.full) return plainly.variables;
    // "Capacity" after solar and wind generation is the capacity of both.
    const found = [...new Set(current.map((v) => switchedVariable(available, part, v)).filter((v) => v !== undefined))];
    const completed = found.filter((v) => wordsOf(part).every((w) => mentions(plain(v), w)));
    return completed.length ? completed : (plainly?.variables ?? []);
  };
  const removing = /^\s*(?:and |now |please |but |ok |can you |could you )*(?:remove|drop|exclude|without|except(?: for)?|hide|delete|take out|leave out|omit|no)\s+(.+)$/i.exec(text);
  const parts = (removing?.[1] ?? text).split(new RegExp(`${joiner}|^\\s*(?:and|also)\\s+`, "iu")).map((p) => bare(p ?? "")).filter(Boolean);
  if (!parts.length) return undefined;
  if (removing) {
    const gone = parts.map((p) => current.find((v) => v === exact(p)) ?? shown(p));
    return gone.every(Boolean) ? { kind: "remove", variables: gone as string[] } : undefined;
  }
  const found = parts.map(meant);
  if (!found.every((f) => f.length)) {
    const together = severalVariables(text.replace(/\b(add|also|include|only|just|together|what about|how about)\b/gi, " "), available);
    const named = together && !together.missing.length && wordsOf(bare(text)).every((w) => together.variables.some((v) => mentions(v.replace(/\|/g, " "), w)));
    return named ? { kind: /\b(add|also|include|plus)\b/i.test(text) ? "add" : "set", variables: together.variables } : undefined;
  }
  const variables = [...new Set(found.flat())];
  const adds = /\b(add|also|include|plus|too|as well|on top)\b|\bcompare (?:it |this )?(?:with|to)\b/i.test(text);
  if (adds) return { kind: "add", variables };
  // With two on screen "and nuclear?" is a third; with one it swaps, as "and wind?" always has.
  if (current.length > 1 && /^\s*and\b/i.test(text)) return { kind: "add", variables };
  if (variables.length > 1 || (current.length > 1 && /\b(only|just|keep)\b/i.test(text))) return { kind: "set", variables };
  return undefined;
}

/** The name in "add GDP" when it uses variables' words but names no single variable. */
export function unmatchedAddition(text: string, available: string[]) {
  const name = /^\s*(?:and |now |please |can you |could you )*(?:add|include|also(?: show| add| include)?)\b/i.test(text)
    ? text.replace(spare, " ").replace(/\s+/g, " ").trim() : "";
  const examples = available
    .map((v) => ({ v, hits: wordsOf(name).filter((w) => mentions(plain(v), w)).length }))
    .filter((e) => e.hits)
    .sort((a, b) => b.hits - a.hits || wordsOf(a.v).length - wordsOf(b.v).length || a.v.localeCompare(b.v))
    .slice(0, 3).map((e) => e.v);
  return examples.length ? { name, examples } : undefined;
}

/** What tells the shown variables apart: "Solar" and "Wind" of Secondary Energy|Electricity|…. */
export function shortNames(variables: string[]) {
  const split = variables.map((v) => v.split("|"));
  let same = 0;
  while (split.every((p) => p.length > same + 1 && p[same] === split[0][same])) same++;
  return new Map(variables.map((v, i) => [v, split[i].slice(same).join("|")]));
}
