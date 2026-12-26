import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { asPassage } from "../embed.ts";
import type { Entry } from "./corpus.ts";

/**
 * The vectors of all evidence, in data/embeddings.bin, made by scripts/build_embeddings.mjs: one
 * line of JSON, then one row of whole numbers from -127 to 127 per text. A row is found by the hash
 * of the exact text it was made from, so a passage edited since simply has no vector until the
 * script runs again, and is still found by its words.
 */
export type VectorFile = { model: string; dims: number; rows: Map<string, Int8Array> };
export const vectorsUrl = new URL("../../../../../data/embeddings.bin", import.meta.url);
const HASH = 12;
/** Both models are trained so that the first numbers of a vector work as a shorter vector. */
export const DIMS = 256;

export const hashOf = (text: string) =>
  createHash("sha256").update(text).digest("hex").slice(0, HASH);
/** The texts of an entry that get a vector: the passage, and each way people ask for it. */
export const textsOf = (model: string, entry: Entry) => [
  asPassage(
    model,
    [entry.title, entry.kind === "glossary" ? "" : entry.heading].filter(Boolean).join(" – "),
    entry.text,
  ),
  ...(entry.questions ?? []).map((question) => asPassage(model, "", question)),
];

/** Shortened, and scaled so that its largest number is 127: the scale does not change an angle. */
export function quantise(vector: ArrayLike<number>, dims = DIMS): Int8Array {
  const kept = Array.from({ length: Math.min(dims, vector.length) }, (_, i) => vector[i]);
  const largest = Math.max(...kept.map(Math.abs)) || 1;
  return Int8Array.from(kept, (value) => Math.round((value / largest) * 127));
}
export function encodeVectors({ model, dims, rows }: VectorFile): Buffer {
  const hashes = [...rows.keys()].sort();
  const head = `${JSON.stringify({ version: 1, model, dims, hashes: hashes.join("") })}\n`;
  return Buffer.concat([
    Buffer.from(head),
    ...hashes.map((hash) => Buffer.from(Uint8Array.from(rows.get(hash)!, (n) => n & 255))),
  ]);
}
export function decodeVectors(file: Buffer): VectorFile {
  const end = file.indexOf(10);
  const { version, model, dims, hashes } = JSON.parse(file.toString("utf8", 0, end)) as {
    version: number;
    model: string;
    dims: number;
    hashes: string;
  };
  const count = hashes.length / HASH;
  if (version !== 1 || file.length !== end + 1 + count * dims)
    throw new Error("data/embeddings.bin is damaged.");
  const rows = new Map<string, Int8Array>();
  for (let i = 0; i < count; i++)
    rows.set(
      hashes.slice(i * HASH, (i + 1) * HASH),
      new Int8Array(file.buffer, file.byteOffset + end + 1 + i * dims, dims),
    );
  return { model, dims, rows };
}
export function loadVectors(url: URL = vectorsUrl): VectorFile | undefined {
  try {
    return decodeVectors(readFileSync(url));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT")
      console.warn("data/embeddings.bin cannot be read; searching by words only.");
    return undefined;
  }
}

/** How near each entry is to a question, by the nearest of its texts: cosine, -1 to 1. */
export function createNearness(entries: Entry[], file: VectorFile) {
  const rows: { at: number; row: Int8Array; norm: number }[] = [];
  entries.forEach((entry, at) => {
    for (const text of textsOf(file.model, entry)) {
      const row = file.rows.get(hashOf(text));
      if (row) rows.push({ at, row, norm: Math.hypot(...row) || 1 });
    }
  });
  return (query: Float32Array): Map<number, number> => {
    const near = new Map<number, number>();
    if (query.length < file.dims) return near;
    let sum = 0;
    for (let i = 0; i < file.dims; i++) sum += query[i] * query[i];
    const size = Math.sqrt(sum) || 1;
    for (const { at, row, norm } of rows) {
      let dot = 0;
      for (let i = 0; i < file.dims; i++) dot += row[i] * query[i];
      const cosine = dot / (norm * size);
      if (cosine > (near.get(at) ?? -1)) near.set(at, cosine);
    }
    return near;
  };
}
