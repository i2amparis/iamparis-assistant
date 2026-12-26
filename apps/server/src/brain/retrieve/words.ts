import type { Entry } from "./corpus.ts";
import { nearest, pairs, related, tokens } from "./text.ts";

/**
 * Search by words: BM25 over weighted fields, with each question word counted once by its best
 * wording, a bonus for words that stand next to each other as in the question, and the share of the
 * question a passage covers.
 *
 * Coverage follows RAGFlow (https://github.com/infiniflow/ragflow, Apache-2.0,
 * internal/service/nlp/reranker.go at 03efdff, ported to TypeScript and changed): the weights of the
 * question's words found in a passage over the weights of all, single words 0.4 and neighbouring
 * words 0.6. Changed here: weights come from this corpus, a synonym never adds to the total, and
 * pairs only add to the order, not to the coverage that is reported.
 */
export type WordHit = { at: number; score: number; cover: number };
const K1 = 1.2;
const B = 0.55;
const FIELDS = { title: 3, heading: 2, text: 1, questions: 1.5, terms: 0.7 };
const SYNONYM = 0.4;
/** Weight of the most common spelling of a word nobody uses here: it names something not covered. */
const UNKNOWN = 6;
const PAIR = 0.3;
/** How much of a word a repaired or shortened one covers: "lasagne" must not count as found. */
const GUESS = 0.6;
/** Candidates looked at more closely. */
const CLOSE = 120;

export function createWords(entries: Entry[]) {
  const postings = new Map<string, Map<number, number>>();
  const lengths: number[] = [];
  entries.forEach((entry, at) => {
    const add = (text: string | undefined, weight: number, once = false) => {
      const words = text ? tokens(text) : [];
      for (const word of once ? new Set(words) : words) {
        const list = postings.get(word) ?? new Map<number, number>();
        list.set(at, (list.get(at) ?? 0) + weight);
        postings.set(word, list);
      }
      return words.length;
    };
    lengths.push(add(entry.text, FIELDS.text));
    add(entry.title, FIELDS.title);
    add(entry.heading, FIELDS.heading);
    // Ten ways to ask one thing repeat its words: each counts once.
    add(entry.questions?.join(" "), FIELDS.questions, true);
    add(entry.terms, FIELDS.terms, true);
  });
  const mean = lengths.reduce((sum, n) => sum + n, 0) / Math.max(1, lengths.length) || 1;
  const idf = (word: string) => {
    const df = postings.get(word)?.size ?? 0;
    return Math.log(1 + (entries.length - df + 0.5) / (df + 0.5));
  };
  const vocabulary = new Map<string, string[]>();
  for (const word of postings.keys())
    if (word.length > 3 && !/\d/.test(word))
      vocabulary.set(word[0], [...(vocabulary.get(word[0]) ?? []), word]);
  const together = new Map<number, Set<string>>();
  const pairsOf = (at: number) => {
    let found = together.get(at);
    if (!found) {
      const { title, heading = "", text, questions = [] } = entries[at];
      found = new Set([title, heading, text, ...questions].flatMap((t) => pairs(tokens(t))));
      together.set(at, found);
    }
    return found;
  };

  /** The words of the index a question word stands for, each with its share; a guess counts for less. */
  const wordings = (word: string, loose: boolean) => {
    const terms = new Map<string, number>();
    let base: string | undefined = word;
    if (!postings.has(word)) {
      base = nearest(word, vocabulary.get(word[0]) ?? [], (w) => postings.get(w)?.size ?? 0);
      if (base) terms.set(base, 0.85);
      // "Industrie", "chimique": the same beginning in another language.
      else if (loose && word.length > 5)
        for (const other of vocabulary.get(word[0]) ?? [])
          if (other.length > 4 && other.slice(0, 5) === word.slice(0, 5)) terms.set(other, 0.5);
    } else terms.set(word, 1);
    for (const other of related.get(base ?? word) ?? [])
      if (postings.has(other)) terms.set(other, SYNONYM);
    return { base, terms };
  };

  return (
    query: string,
    options: {
      allowed: (at: number) => boolean;
      /** Words that say nothing here, such as the title of the study searched. */
      without?: Set<string>;
      loose?: boolean;
    },
  ): WordHit[] => {
    const every = tokens(query).slice(0, 60);
    const apart = every.filter((word) => !options.without?.has(word));
    const said = apart.length ? apart : every;
    const scores = new Map<number, number>();
    const matched = new Map<number, number>();
    const bases: string[] = [];
    let total = 0;
    for (const word of new Set(said)) {
      const { base, terms } = wordings(word, options.loose ?? false);
      const known = base !== undefined && postings.has(base);
      if (base) bases.push(base);
      const weight = known ? Math.min(idf(base), 7) : UNKNOWN;
      total += weight;
      const best = new Map<number, number>();
      const share = new Map<number, number>();
      for (const [term, part] of terms) {
        const value = Math.min(idf(term), weight * 1.1) * part;
        for (const [at, tf] of postings.get(term)!) {
          if (!options.allowed(at)) continue;
          const norm = K1 * (1 - B + (B * lengths[at]) / mean);
          best.set(at, Math.max(best.get(at) ?? 0, (value * tf * (K1 + 1)) / (tf + norm)));
          share.set(at, Math.max(share.get(at) ?? 0, base === word ? part : part * GUESS));
        }
      }
      for (const [at, score] of best) scores.set(at, (scores.get(at) ?? 0) + score);
      for (const [at, part] of share) matched.set(at, (matched.get(at) ?? 0) + part * weight);
    }
    const hits = [...scores].map(([at, sum]) => {
      const cover = Math.min(1, matched.get(at)! / (total || 1));
      // Passages that answer the whole question beat those that repeat one word of it.
      return { at, score: sum * (0.35 + 0.65 * cover), cover };
    });
    hits.sort((a, b) => b.score - a.score);
    const wanted = [...new Set(pairs(bases))].map((pair) => {
      const [a, b] = pair.split(" ");
      return { pair, weight: Math.min(7, Math.max(idf(a), idf(b))) };
    });
    if (wanted.length) {
      for (const hit of hits.slice(0, CLOSE)) {
        const found = pairsOf(hit.at);
        for (const { pair, weight } of wanted) if (found.has(pair)) hit.score += PAIR * weight;
      }
      hits.sort((a, b) => b.score - a.score);
    }
    return hits;
  };
}
