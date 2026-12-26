import type { Evidence, Retrieve, RetrieveOptions } from "../agent/types.ts";
import { embed as ollama, embedModel, type Embed } from "../embed.ts";
import { type Entry, loadCorpus } from "./corpus.ts";
import { createNames } from "./names.ts";
import { tokens } from "./text.ts";
import { createNearness, loadVectors, type VectorFile } from "./vectors.ts";
import { createWords } from "./words.ts";

/**
 * One search over everything the site says (docs/assistant-v2/AGENT.md).
 *
 * Two lists are made apart, by words (words.ts) and by meaning (vectors.ts), and then joined, so that
 * a passage found by either can come first. Meaning is used only with ASSISTANT_RETRIEVAL=hybrid and
 * when the embedding model answers in time; otherwise the words decide alone.
 */
const hybrid = () => process.env.ASSISTANT_RETRIEVAL?.trim() === "hybrid";

/** Numbers settled on the tuning half of evals/retrieval/cases.json. */
export const TUNING = {
  /** Part of the joined score that meaning decides. */
  meaning: 0.65,
  /** Cosine that counts as unrelated, and as the same thing, for each model. */
  scale: { gemma: [0.35, 0.75], other: [0.45, 0.8] } as Record<string, [number, number]>,
  /** Each further passage of a page counts for less. */
  repeat: 0.8,
  /** Kinds below this part of the best score are not added for variety. */
  variety: 0.6,
};
const scaleOf = (model: string) => TUNING.scale[/gemma/i.test(model) ? "gemma" : "other"];

const REFERENCE =
  /\b(cit(e|es|ed|ing|ation)|references?|quote|licen[cs]e\w*|authors?|papers?|publications?|published|doi|journal|reuse)\b/i;
const HOWTO =
  /\b(upload\w*|dashboard|folders?|boards?|batch\w*|drafts?|publish|roles?|editors?|admin\w*|tutorial|docs|documentation|validat\w*|columns?|file|format|delete|template|how (do|can) (i|we))\b/i;
const TOOL =
  /\b(tools?|apps?|maps?|calculators?|games?|simulators?|trackers?|dashboards?|atlas|database|website|library)\b/i;
const MODEL = /\b(which|what|any|all) (of )?(the |your |these |those )?(\w+ )?models?\b/i;
const DEFINE =
  /^\W*(so |and |ok |but )*(what('s| is| are| does| do)( an?| the)?|define|explain|meaning of|difference between)\b/i;

/** How well the sort of passage suits the sort of question. */
function suits(query: string) {
  const reference = REFERENCE.test(query);
  const howto = HOWTO.test(query);
  const tool = TOOL.test(query);
  const define = DEFINE.test(query);
  const models = MODEL.test(query);
  return (entry: Entry, named: ReturnType<ReturnType<typeof createNames>>) => {
    let by = 1;
    for (const key of ["model", "study", "project", "app"] as const) {
      const id = entry[key];
      if (!named[key].size || !id) continue;
      if (named[key].has(id)) by *= key === "project" && entry.kind !== "project" ? 1.15 : 1.5;
      else if (key !== "project") by *= 0.6;
    }
    if (entry.kind === "model" && !named.model.size && !models) by *= 0.75;
    if (entry.kind === "docs" && !howto) by *= 0.6;
    if (entry.kind === "tool" && tool) by *= 1.25;
    if (entry.kind === "glossary" && define) by *= 1.2;
    if (!reference && entry.kind === "study") {
      if (entry.path?.endsWith("/library")) by *= 0.6;
      if (/^(how to cite|what the data covers)/i.test(entry.heading ?? "")) by *= 0.7;
    }
    return by;
  };
}

export function createRetrieve(parts: {
  entries: Entry[];
  vectors?: VectorFile;
  embed?: Embed;
}): Retrieve {
  const { entries, vectors, embed } = parts;
  const words = createWords(entries);
  const names = createNames(entries);
  const near = vectors && createNearness(entries, vectors);
  const titles = new Map<string, Set<string>>();
  for (const entry of entries)
    if (entry.study && entry.kind === "study")
      titles.set(entry.study, new Set(tokens(entry.title)));
  const glosses = entries.map(({ kind, title }) =>
    kind === "glossary" ? tokens(title.replace(/\([^)]*\)/g, " ")) : [],
  );
  const contents = entries.map(() => undefined as Set<string> | undefined);
  const contentOf = (at: number) => (contents[at] ??= new Set(tokens(entries[at].text)));
  /** Whether nearly everything one passage says is said by another. */
  const repeats = (a: number, b: number) => {
    const [few, many] = [contentOf(a), contentOf(b)].sort((x, y) => x.size - y.size);
    if (few.size < 6) return false;
    let same = 0;
    for (const word of few) if (many.has(word)) same++;
    return same / few.size > 0.85;
  };
  const allowed = (entry: Entry, options: RetrieveOptions) =>
    (!options.kinds || options.kinds.includes(entry.kind)) &&
    (!options.study || entry.study === options.study) &&
    (!options.model || entry.model === options.model) &&
    (!options.project || Boolean(entry.projects?.includes(options.project)));

  return async (query, options = {}) => {
    try {
      const limit = Math.max(0, options.limit ?? 8);
      const text = query.trim().slice(0, 1000);
      if (!text || !limit) return [];
      const usable = entries.map((entry) => allowed(entry, options));
      const vector =
        hybrid() && near && embed && vectors.model === embedModel()
          ? await embed(text, options.signal).catch(() => undefined)
          : undefined;
      const search = (loose: boolean) =>
        words(text, {
          allowed: (at) => usable[at],
          without: options.study ? titles.get(options.study) : undefined,
          loose,
        });
      let found = search(false);
      // Nothing to speak of: try the beginnings of words, which also reaches other languages.
      if ((found[0]?.cover ?? 0) < 0.3) found = search(true);
      const nearness = vector && near ? near(vector) : new Map<number, number>();
      const [low, high] = scaleOf(vectors?.model ?? "");
      const meaning = (at: number) =>
        Math.max(0, Math.min(1, ((nearness.get(at) ?? -1) - low) / (high - low)));

      const named = names(text);
      const suit = suits(text);
      const asked = new Set(tokens(text));
      const top = found[0]?.score || 1;
      const byWords = new Map(found.map((hit) => [hit.at, hit]));
      const candidates = new Set(found.slice(0, 200).map(({ at }) => at));
      if (vector)
        [...nearness]
          .filter(([at]) => usable[at])
          .sort((a, b) => b[1] - a[1])
          .slice(0, 100)
          .forEach(([at]) => candidates.add(at));
      const share = nearness.size ? TUNING.meaning : 0;
      const pool = [...candidates].map((at) => {
        const hit = byWords.get(at);
        let rank = (1 - share) * ((hit?.score ?? 0) / top) + share * meaning(at);
        rank *= suit(entries[at], named);
        // The question names the term itself.
        if (glosses[at].length && glosses[at].every((word) => asked.has(word))) rank *= 1.4;
        // Shared words alone are weak proof, meaning alone also reaches other languages.
        const said = hit?.cover ?? 0;
        const cover = share ? Math.max(meaning(at), (meaning(at) + said) / 2) : said;
        return { at, rank, cover };
      });
      if (!pool.length)
        // Asked inside one study or model with words it does not use: what it is, at cover 0.
        return options.study || options.model || options.project
          ? entries
              .filter((_, at) => usable[at])
              .slice(0, limit)
              .map((entry) => shown(entry, 0, 0))
          : [];
      pool.sort((a, b) => b.rank - a.rank);
      const chosen = choose(pool.slice(0, 150), limit, Boolean(options.study || options.model));
      return chosen.map(({ at, rank, cover }) => shown(entries[at], cover, rank));
    } catch (error) {
      console.warn("The search failed.", error instanceof Error ? error.message : "");
      return [];
    }
  };

  /** Best first, not five passages of one page, no fact twice, and each kind that comes close. */
  function choose(
    pool: { at: number; rank: number; cover: number }[],
    limit: number,
    one: boolean,
  ) {
    const best = pool[0].rank;
    const left = [...pool];
    const taken = new Map<string, number>();
    const pageOf = ({ path, id }: Entry) => path?.split(/[?#]/)[0] ?? id;
    const out: typeof pool = [];
    const take = (from: typeof pool) => {
      let index = -1;
      let value = -1;
      from.forEach(({ at, rank }, i) => {
        const adjusted = one ? rank : rank * TUNING.repeat ** (taken.get(pageOf(entries[at])) ?? 0);
        if (adjusted > value) {
          value = adjusted;
          index = i;
        }
      });
      if (index < 0) return undefined;
      const [next] = from.splice(index, 1);
      if (out.some(({ at }) => repeats(at, next.at))) return false;
      taken.set(pageOf(entries[next.at]), (taken.get(pageOf(entries[next.at])) ?? 0) + 1);
      return { ...next, rank: value };
    };
    while (out.length < limit && left.length) {
      const next = take(left);
      if (next) out.push(next);
    }
    if (limit < 4) return out;
    // Kinds that are not there yet take the last places.
    const kinds = new Set(out.map(({ at }) => entries[at].kind));
    const extra: typeof pool = [];
    for (const hit of left) {
      const { kind } = entries[hit.at];
      if (hit.rank < best * TUNING.variety) break;
      if (kinds.has(kind) || extra.length >= Math.floor(limit / 4)) continue;
      kinds.add(kind);
      extra.push(hit);
    }
    for (const hit of extra) {
      // Only a passage whose kind is there twice gives way.
      const count = (kind: string) => out.filter(({ at }) => entries[at].kind === kind).length;
      const place = out.findLastIndex(({ at }, i) => i > 3 && count(entries[at].kind) > 1);
      if (place < 0) break;
      out.splice(place, 1);
      out.push(hit);
    }
    return out;
  }
}

function shown(entry: Entry, cover: number, rank: number): Evidence {
  const { questions: _q, terms: _t, projects: _p, section: _s, part: _n, ...evidence } = entry;
  return {
    ...evidence,
    cover: Math.round(cover * 1000) / 1000,
    rank: Math.round(rank * 1000) / 1000,
  };
}

let everything: { retrieve: Retrieve; entries: Entry[] } | undefined;
function site() {
  if (!everything) {
    const entries = loadCorpus();
    everything = {
      entries,
      retrieve: createRetrieve({ entries, vectors: loadVectors(), embed: ollama }),
    };
  }
  return everything;
}
export const retrieve: Retrieve = async (query, options) => {
  try {
    return await site().retrieve(query, options);
  } catch (error) {
    console.warn("The search is not available.", error instanceof Error ? error.message : "");
    return [];
  }
};
/** Reads the index, and with it the embedding model, before the first question. */
export const warmRetrieve = () => retrieve("climate");

/**
 * The passages before and after one in the same section, in reading order and with it: passages are
 * cut at about 90 words, and the reason often stands in the next one. Added while they fit in `words`.
 */
export function around(evidence: Evidence, words = 250): Evidence[] {
  const { entries } = site();
  const self = entries.find(({ id }) => id === evidence.id);
  if (!self) return [evidence];
  const parts = entries.filter(
    ({ section, kind }) => section === self.section && kind === self.kind,
  );
  const length = (text: string) => text.split(/\s+/).length;
  const out = new Map([[self.part, evidence]]);
  let room = words - length(self.text);
  for (const step of [1, -1, 2, -2, 3]) {
    const next = parts.find(({ part }) => part === self.part + step);
    // No gap between the passages given.
    if (!next || !out.has(next.part - Math.sign(step))) continue;
    room -= length(next.text);
    if (room < 0) break;
    out.set(next.part, shown(next, 0, 0));
  }
  return [...out].sort(([a], [b]) => a - b).map(([, value]) => value);
}
