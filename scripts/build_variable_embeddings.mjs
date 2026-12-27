/**
 * Vectors of the names and definitions of all published variables: data/variables.bin.
 *
 *   node scripts/build_variable_embeddings.mjs [--check]
 *
 * Needs the results service and Ollama with the embedding model. Run it when a study is published:
 * a variable without a vector is still found by its words. --check embeds nothing.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { published } from "../apps/server/src/brain/agent/numbers-index.ts";
import { variableEntries, variablesUrl } from "../apps/server/src/brain/agent/numbers-search.ts";
import { embedModel, requestEmbeddings } from "../apps/server/src/brain/embed.ts";
import { DIMS, decodeVectors, encodeVectors, hashOf, quantise, textsOf } from "../apps/server/src/brain/retrieve/vectors.ts";
import { cleanResults } from "../apps/server/src/tools/clean.ts";
import { liveResults } from "../apps/server/src/tools/results.ts";

const model = embedModel();
const out = fileURLToPath(variablesUrl);
const { paths, failed } = await published(cleanResults(liveResults()));
if (failed) throw new Error("Part of the results service did not answer. Run it again later.");
let old = new Map();
try {
  const file = decodeVectors(readFileSync(out));
  if (file.model === model && file.dims === DIMS) old = file.rows;
} catch {
  // Absent or unreadable: everything is embedded.
}
const texts = new Map(variableEntries(paths).flatMap((e) => textsOf(model, e).map((t) => [hashOf(t), t])));
const missing = [...texts].filter(([h]) => !old.has(h)).sort((a, b) => a[1].length - b[1].length);
if (process.argv.includes("--check")) {
  console.log(`${missing.length} of ${texts.size} variables have no vector of ${model}.`);
  process.exit(missing.length ? 1 : 0);
}
const rows = new Map([...texts.keys()].flatMap((h) => (old.has(h) ? [[h, old.get(h)]] : [])));
for (let i = 0; i < missing.length; i += 32) {
  const batch = missing.slice(i, i + 32);
  const vectors = await requestEmbeddings(batch.map(([, t]) => t), { timeout: 300_000, model });
  batch.forEach(([h], j) => rows.set(h, quantise(vectors[j])));
}
const file = encodeVectors({ model, dims: DIMS, rows });
writeFileSync(out, file);
console.log(`${rows.size} variables, ${missing.length} new, ${(file.length / 1e6).toFixed(2)} MB`);
