/**
 * Vectors of all evidence for the search by meaning: data/embeddings.bin.
 *
 *   node scripts/build_embeddings.mjs [--model embeddinggemma] [--dims 256] [--out file] [--check]
 *
 * Needs Ollama with the model. Run it after any change to data/knowledge.json, faq.json, apps.json or
 * evidence.json: only texts that are new or changed are embedded, vectors no longer used are dropped.
 * --check embeds nothing and fails when a vector is missing.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { embedModel, requestEmbeddings } from "../apps/server/src/brain/embed.ts";
import { loadCorpus } from "../apps/server/src/brain/retrieve/corpus.ts";
import {
  DIMS,
  decodeVectors,
  encodeVectors,
  hashOf,
  quantise,
  textsOf,
  vectorsUrl,
} from "../apps/server/src/brain/retrieve/vectors.ts";

const { values } = parseArgs({
  options: {
    model: { type: "string", default: embedModel() },
    dims: { type: "string", default: String(DIMS) },
    out: { type: "string", default: fileURLToPath(vectorsUrl) },
    check: { type: "boolean", default: false },
  },
});
const { model } = values;
const dims = Number(values.dims);
const out = resolve(values.out);

let old = new Map();
try {
  const file = decodeVectors(readFileSync(out));
  if (file.model === model && file.dims === dims) old = file.rows;
} catch {
  // Absent or unreadable: everything is embedded.
}
const texts = new Map(
  loadCorpus().flatMap((entry) => textsOf(model, entry).map((text) => [hashOf(text), text])),
);
const rows = new Map([...texts.keys()].flatMap((h) => (old.has(h) ? [[h, old.get(h)]] : [])));
// Texts of like length together: a batch is padded to its longest.
const missing = [...texts].filter(([h]) => !rows.has(h)).sort((a, b) => a[1].length - b[1].length);
if (values.check) {
  console.log(`${missing.length} of ${texts.size} texts have no vector of ${model}.`);
  process.exit(missing.length ? 1 : 0);
}
const started = performance.now();
for (let i = 0; i < missing.length; i += 32) {
  const batch = missing.slice(i, i + 32);
  const vectors = await requestEmbeddings(
    batch.map(([, text]) => text),
    { timeout: 300_000, model },
  );
  batch.forEach(([h], j) => rows.set(h, quantise(vectors[j], dims)));
}
const file = encodeVectors({ model, dims, rows });
writeFileSync(out, file);
console.log(
  `${out}: ${rows.size} vectors of ${dims} (${missing.length} new in ${((performance.now() - started) / 1000).toFixed(1)} s), ${(file.length / 1e6).toFixed(2)} MB, ${model}`,
);
