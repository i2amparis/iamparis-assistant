import { readFileSync } from "node:fs";
import { variableDescription } from "../../tools/catalog.ts";
import { embed as ollama, embedModel, type Embed } from "../embed.ts";
import { variableName } from "../names.ts";
import type { Entry } from "../retrieve/corpus.ts";
import { tokens } from "../retrieve/text.ts";
import { createNearness, loadVectors, type VectorFile } from "../retrieve/vectors.ts";
import { createWords } from "../retrieve/words.ts";

/** The vectors of the published variables, made by scripts/build_variable_embeddings.mjs. */
export const variablesUrl = new URL("../../../../../data/variables.bin", import.meta.url);

/** "Final Energy|Transportation|Hydrogen" as something to search: its name in words, its path and what it is defined as. */
export const variableEntries = (paths: string[]): Entry[] =>
  paths.map((path) => ({
    id: path,
    kind: "data",
    title: variableName(path),
    heading: path.replace(/\|/g, ", "),
    text: variableDescription(path) ?? variableName(path),
    section: path,
    part: 1,
  }));

export type VariableHit = { path: string; score: number; /** Cosine, when the search by meaning ran. */ near?: number };
export type VariableSearch = (
  question: string,
  options: { allowed: (path: string) => boolean; /** Added to the score: a study in hand, a general study. */ bonus?: (path: string) => number; limit?: number; signal?: AbortSignal },
) => Promise<VariableHit[]>;

/** What no variable is called by: "how much", "by 2050", "under current policies". */
const FRAME =
  /\b(shares?|percent\w*|proportion|fraction|part|total|amount|numbers?|figures?|values?|trend|chart|graph|plot|table|compare\w*|comparison|between|biggest|largest|highest|lowest|smallest|top|rank\w*|countr(y|ies)|models?|scenarios?|stud(y|ies)|current polic(y|ies)|policies|pledges?|ndcs?|baseline|long[- ]term|targets?|change\w*|fall\w*|rise\w*|grow\w*|drop\w*|increas\w*|decreas\w*|reduc\w*|expected|future|over time|today|now|until|create[sd]?|needed|worldwide|global(ly)?|world)\b/gi;
/**
 * Words people use and the words variables are published under. Only everyday names of a published
 * quantity: what the search by meaning does not reach by itself.
 */
const SAID: [RegExp, string][] = [
  [/\b(evs?|electric (cars?|vehicles?))\b/gi, "battery electric car transportation"],
  [/\bjobs?\b/gi, "jobs employment"],
  [/\b(power|electricity) (mix|sources?|production|supply)\b/gi, "secondary energy electricity generation"],
  [/\b(steel|cement|plastic|paper|glass) (demand|use|needed)\b/gi, "$1 demand consumption"],
  [/\b(storage|batter(y|ies))\b/gi, "battery electricity storage capacity"],
  [/\bsun(light|shine)?\b/gi, "solar"],
  [/\bimports?\b|\bimported\b/gi, "imports trade volume"],
  [/\b(gw|gigawatts?|mw|megawatts?)\b/gi, "capacity"],
  [/\bcaptur(ed?|ing)\b/gi, "carbon capture"],
  [/\bccs\b/gi, "carbon sequestration ccs"],
  [/\b(pollut\w+|emit\w*|emitters?)\b/gi, "co2 emissions"],
  [/\bwarm\w*|\bhow hot\b/gi, "global mean temperature"],
  [/\bhow many people\b|\binhabitants\b/gi, "population"],
];
/** The question without its places, years and way of asking. */
export function quantityOf(question: string, names: string[] = []): string {
  let out = question.replace(/[“"”][^“"”]*[“"”]/g, (m) => (/stud|sector|headed|circular/i.test(m) ? " " : m));
  for (const name of names) out = out.replace(new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:'s)?\\b`, "gi"), " ");
  for (const [said, published] of SAID) out = out.replace(said, published);
  return out.replace(/\b\d+(\.\d+)? ?(%|per ?cent\b)/g, " ").replace(/\b(19|20|21)\d\d\b/g, " ").replace(FRAME, " ").replace(/\s+/g, " ").trim();
}

/** Search over the names and definitions of the published variables, by words and, when it can, by meaning. */
export function createVariableSearch(paths: string[], vectors?: VectorFile, embed: Embed = ollama): VariableSearch {
  const entries = variableEntries(paths);
  const words = createWords(entries);
  const near = vectors && createNearness(entries, vectors);
  const depth = paths.map((p) => p.split("|"));
  const parts = depth.map((d) => d.map((part) => tokens(part)));
  return async (question, { allowed, bonus, limit = 8, signal }) => {
    if (!question.trim()) return [];
    const usable = paths.map(allowed);
    const said = new Set(tokens(question));
    const found = words(question, { allowed: (at) => usable[at], loose: true });
    const vector = near && process.env.ASSISTANT_RETRIEVAL?.trim() === "hybrid" && vectors.model === embedModel() ? await embed(question, signal) : undefined;
    const close = vector && near ? near(vector) : undefined;
    const top = found[0]?.score || 1;
    const scores = new Map<number, number>();
    for (const { at, score, cover } of found.slice(0, 300)) scores.set(at, (score / top) * 0.5 + cover * 0.5);
    if (close)
      for (const [at, cosine] of [...close].filter(([at]) => usable[at]).sort((a, b) => b[1] - a[1]).slice(0, 200))
        if (!scores.has(at)) scores.set(at, 0);
    const hits = [...scores].map(([at, byWords]) => {
      const cosine = close?.get(at);
      const meaning = cosine === undefined ? 0 : Math.max(0, Math.min(1, (cosine - 0.35) / 0.4));
      let score = close ? 0.5 * byWords + 0.5 * meaning : byWords;
      // "Coal" is not "coal with CCS for hydrogen": each part nobody mentioned counts against it.
      const extra = parts[at].slice(1).filter((part) => part.length && !part.some((w) => said.has(w))).length;
      score -= 0.05 * extra + 0.015 * depth[at].length;
      return { path: paths[at], score: score + (bonus?.(paths[at]) ?? 0), near: cosine };
    });
    return hits.sort((a, b) => b.score - a.score).slice(0, limit);
  };
}

let made: { key: string; search: VariableSearch } | undefined;
let file: { vectors?: VectorFile } | undefined;
/** The search over a list of paths, kept while the list stays the same. */
export function searchOver(paths: string[]): VariableSearch {
  const key = `${paths.length}|${paths[0]}|${paths.at(-1)}`;
  if (made?.key !== key) {
    file ??= { vectors: loadVectors(variablesUrl) };
    made = { key, search: createVariableSearch(paths, file.vectors) };
  }
  return made.search;
}

const units = (JSON.parse(readFileSync(new URL("../../../../../data/variables.json", import.meta.url), "utf8")) as { variables: Record<string, { unit?: string }> }).variables;
export const unitOf = (path: string) => units[path]?.unit;

/** "Polish cement": the country an adjective stands for. */
const adjectives: Record<string, string> = Object.fromEntries(
  "Polish Poland,French France,German Germany,Greek Greece,Spanish Spain,Italian Italy,Dutch Netherlands,Danish Denmark,Swedish Sweden,Chinese China,Indian India,American United States,British United Kingdom,Japanese Japan,Russian Russia,Turkish Turkey,Brazilian Brazil,Belgian Belgium,Austrian Austria,Czech Czechia,Hungarian Hungary,Romanian Romania,Bulgarian Bulgaria,Portuguese Portugal,Irish Ireland,Finnish Finland,Norwegian Norway,Swiss Switzerland,Korean South Korea,Mexican Mexico,Indonesian Indonesia,Australian Australia,Canadian Canada,Kenyan Kenya,South African South Africa"
    .split(",").map((pair) => { const at = pair.startsWith("South African") ? 13 : pair.indexOf(" "); return [pair.slice(0, at), pair.slice(at + 1)]; }),
);
export const ofCountry = (text: string) => text.replace(/\b(?<!(?:North|South|Latin|Central) )(?:South African|\p{Lu}\p{Ll}+)\b(?!'s)/gu, (w) => (Object.hasOwn(adjectives, w) ? `${adjectives[w]}'s` : w));
