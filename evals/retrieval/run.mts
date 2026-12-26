/**
 * How well the search finds what answers a question: recall and rank, no language model involved.
 *
 *   node evals/retrieval/run.mts                      both halves, all searches
 *   node evals/retrieval/run.mts --half tuning        the half that may be looked at while tuning
 *   node evals/retrieval/run.mts --misses             the questions without a hit in the first four
 *   node evals/retrieval/run.mts --model qwen3-embedding:0.6b --vectors other.bin
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import type { Evidence } from "../../apps/server/src/brain/agent/types.ts";
import { asQuery, embedModel, requestEmbeddings } from "../../apps/server/src/brain/embed.ts";
import { searchKnowledge } from "../../apps/server/src/brain/knowledge.ts";
import { loadCorpus } from "../../apps/server/src/brain/retrieve/corpus.ts";
import { createRetrieve, TUNING } from "../../apps/server/src/brain/retrieve/index.ts";
import { loadVectors } from "../../apps/server/src/brain/retrieve/vectors.ts";

type Case = { id: string; half: "tuning" | "final"; q: string; accept: string[] };
const { cases, none } = JSON.parse(
  readFileSync(new URL("./cases.json", import.meta.url), "utf8"),
) as { cases: Case[]; none: string[] };
const { values } = parseArgs({
  options: {
    half: { type: "string" },
    misses: { type: "boolean" },
    pool: { type: "string" },
    model: { type: "string" },
    vectors: { type: "string" },
    set: { type: "string", multiple: true },
  },
});
if (values.model) process.env.OLLAMA_EMBED_MODEL = values.model;
for (const pair of values.set ?? []) {
  const [name, value] = pair.split("=");
  Object.assign(TUNING, { [name]: JSON.parse(value) });
}
const started = performance.now();
const entries = loadCorpus();
const file = loadVectors(values.vectors ? pathToFileURL(values.vectors) : undefined);
const matches = (pattern: string) => {
  const exact = new RegExp(
    `^${pattern
      .split("*")
      .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
      .join(".*")}$`,
  );
  return (id: string) => exact.test(id);
};
const every = cases.map((c) => ({ ...c, tests: c.accept.map(matches) }));
for (const c of every)
  c.accept.forEach((pattern, i) => {
    if (!entries.some(({ id }) => c.tests[i](id)))
      console.warn(`${c.id}: nothing in the corpus matches ${pattern}`);
  });
const chosen = every.filter(({ half }) => !values.half || half === values.half);

// Questions are embedded together beforehand, so that the times below are those of the search.
const vectors = new Map<string, Float32Array>();
const model = embedModel();
let one = 0;
if (file?.model === model)
  try {
    const all = [...chosen.map(({ q }) => q), ...none];
    const out = await requestEmbeddings(
      all.map((q) => asQuery(model, q)),
      { timeout: 60_000 },
    );
    all.forEach((q, i) => vectors.set(q, Float32Array.from(out[i])));
    const times: number[] = [];
    for (const q of all.slice(0, 12)) {
      const at = performance.now();
      await requestEmbeddings([asQuery(model, `${q} `)], { timeout: 60_000 });
      times.push(performance.now() - at);
    }
    one = times.sort((a, b) => a - b)[6];
  } catch (error) {
    console.warn("No embedding model:", (error as Error).message);
  }
else console.warn(`No vectors of ${model}: run scripts/build_embeddings.mjs.`);

const search = createRetrieve({ entries, vectors: file, embed: async (q) => vectors.get(q) });
const by = (mode: string) => async (q: string) => {
  process.env.ASSISTANT_RETRIEVAL = mode;
  return search(q, { limit: 8 });
};
const systems: Record<string, (q: string) => Promise<Pick<Evidence, "id" | "cover">[]>> = {
  searchKnowledge: async (q) =>
    searchKnowledge(q, { limit: 8 }).map(({ passage }) => ({ id: passage.id, cover: 0 })),
  words: by("bm25"),
  ...(vectors.size ? { hybrid: by("hybrid") } : {}),
};

const table: Record<string, string>[] = [];
const pooled = new Map<string, Set<string>>();
for (const [name, find] of Object.entries(systems)) {
  await find("climate");
  const at = performance.now();
  const results = new Map<string, Pick<Evidence, "id" | "cover">[]>();
  for (const c of chosen) results.set(c.id, await find(c.q));
  const ms = (performance.now() - at) / chosen.length;
  for (const half of ["tuning", "final"]) {
    const part = chosen.filter((c) => c.half === half);
    if (!part.length) continue;
    const places = part.map((c) => {
      const place = results.get(c.id)!.findIndex(({ id }) => c.tests.some((test) => test(id)));
      if (values.misses && (place < 0 || place > 3))
        console.log(
          `${name} ${c.id} ${place + 1 || "-"}: ${c.q}\n    ${results
            .get(c.id)!
            .slice(0, 4)
            .map(({ id }) => id.slice(0, 70))
            .join("\n    ")}`,
        );
      return place;
    });
    const recall = (k: number) =>
      `${Math.round((100 * places.filter((p) => p >= 0 && p < k).length) / part.length)}%`;
    table.push({
      search: name,
      half,
      questions: String(part.length),
      "recall@1": recall(1),
      "recall@4": recall(4),
      "recall@8": recall(8),
      MRR: (places.reduce((sum, p) => sum + (p < 0 ? 0 : 1 / (p + 1)), 0) / part.length).toFixed(3),
      ms: ms.toFixed(1),
    });
  }
  for (const c of chosen) {
    const list = pooled.get(c.id) ?? new Set();
    for (const { id } of results.get(c.id)!.slice(0, 4))
      if (!c.tests.some((test) => test(id))) list.add(id);
    pooled.set(c.id, list);
  }
  if (name !== "searchKnowledge") {
    const covers = [...results.values()].map((r) => r[0]?.cover ?? 0).sort((a, b) => a - b);
    const other = (await Promise.all(none.map(find))).map((r) => r[0]?.cover ?? 0);
    console.log(
      `${name}: cover of the first hit, lowest tenth ${covers[Math.floor(covers.length / 10)]}, median ${covers[Math.floor(covers.length / 2)]}; questions with no answer here ${other.join(" ")}`,
    );
  }
}
if (values.pool)
  for (const c of chosen) {
    console.log(`${c.id} ${c.q}`);
    for (const id of pooled.get(c.id)!) console.log(`   ${id.slice(0, 95)}`);
  }
console.table(table);
console.log(
  `${entries.length} entries, ${file?.rows.size ?? 0} vectors; ${one.toFixed(0)} ms to embed one question with ${model}; ${((performance.now() - started) / 1000).toFixed(1)} s in all`,
);
