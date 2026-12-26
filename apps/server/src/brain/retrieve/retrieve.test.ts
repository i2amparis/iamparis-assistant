import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createEmbedder, type Embed } from "../embed.ts";
import { type Entry, loadCorpus } from "./corpus.ts";
import { around, createRetrieve, retrieve } from "./index.ts";
import {
  createNearness,
  decodeVectors,
  encodeVectors,
  hashOf,
  quantise,
  textsOf,
} from "./vectors.ts";
import { createWords } from "./words.ts";

const entry = (id: string, more: Partial<Entry>): Entry => ({
  id,
  kind: "page",
  title: id,
  text: "",
  section: id,
  part: 1,
  ...more,
});
const entries = [
  entry("price", {
    kind: "glossary",
    title: "Carbon price",
    text: "A charge on each tonne of carbon dioxide that is emitted.",
  }),
  entry("cement", {
    kind: "study",
    title: "Polish cement",
    study: "silesia",
    path: "/cement",
    text: "Without pipelines Poland spends more, because kilns must be retrofitted early.",
  }),
  entry("steel", {
    kind: "study",
    title: "Steel relocation",
    study: "steel",
    path: "/steel",
    text: "European steel production may move abroad when the carbon price rises.",
  }),
  entry("models", {
    title: "Why models disagree",
    text: "Structure and assumptions differ.",
    questions: ["Why do the models give other numbers?"],
  }),
  entry("app:1", { kind: "tool", title: "Solar Atlas", app: "1", text: "A map of sunshine." }),
];
const MODEL = "fake";
/** One direction for each subject: meaning without a language model. */
const direction = (text: string) =>
  [/price|charge/i, /cement|zement/i, /steel/i, /disagree|numbers|uneinig/i, /atlas|sun/i].map(
    (subject) => (subject.test(text) ? 1 : 0.01),
  );
const vectors = {
  model: MODEL,
  dims: 5,
  rows: new Map(
    entries.flatMap((e) =>
      textsOf(MODEL, e).map((text) => [hashOf(text), quantise(direction(text), 5)] as const),
    ),
  ),
};
const meaning = vi.fn<Embed>(async (text) => Float32Array.from(direction(text)));
const search = createRetrieve({ entries, vectors, embed: meaning });

beforeEach(() => {
  vi.stubEnv("OLLAMA_EMBED_MODEL", MODEL);
  vi.stubEnv("ASSISTANT_RETRIEVAL", "hybrid");
  meaning.mockClear();
});
afterEach(() => vi.unstubAllEnvs());

describe("retrieve", () => {
  it("finds by words without asking the embedding model", async () => {
    vi.stubEnv("ASSISTANT_RETRIEVAL", "bm25");
    const [first] = await search("why does Poland spend more without pipelines");
    expect(first.id).toBe("cement");
    expect(first.cover).toBeGreaterThan(0.8);
    expect(meaning).not.toHaveBeenCalled();
  });
  it("finds a passage that shares no word with the question", async () => {
    const [first] = await search("Warum sind sie sich uneinig?");
    expect(first.id).toBe("models");
    expect(first.cover).toBeGreaterThan(0.5);
  });
  it("falls back to words when the embedding model is silent, rejects, or made other vectors", async () => {
    const question = "European steel abroad";
    for (const embed of [async () => undefined, async () => Promise.reject(new Error("down"))]) {
      const [first] = await createRetrieve({ entries, vectors, embed })(question);
      expect(first.id).toBe("steel");
    }
    vi.stubEnv("OLLAMA_EMBED_MODEL", "another");
    expect((await search(question))[0].id).toBe("steel");
    expect(meaning).not.toHaveBeenCalled();
  });
  it("keeps to the study, kind and number asked for", async () => {
    expect((await search("carbon price", { study: "steel" })).map(({ id }) => id)).toEqual([
      "steel",
    ]);
    expect(
      (await search("carbon price", { kinds: ["tool"] })).every((e) => e.kind === "tool"),
    ).toBe(true);
    expect(await search("carbon price", { limit: 1 })).toHaveLength(1);
    expect(await search("carbon price", { limit: 0 })).toEqual([]);
  });
  it("shows none of what is only searched, and scores between 0 and 1", async () => {
    for (const found of await search("why do models disagree about the carbon price")) {
      expect(found).not.toHaveProperty("questions");
      expect(found).not.toHaveProperty("section");
      expect(found.cover).toBeGreaterThanOrEqual(0);
      expect(found.cover).toBeLessThanOrEqual(1);
    }
  });
  it("finds nothing for an empty question", async () => {
    expect(await search("  ")).toEqual([]);
  });
  it("covers little when most of the question is about something else", () => {
    const [hit] = createWords(entries)("price of lasagne and pizza", { allowed: () => true });
    expect(hit.cover).toBeLessThan(0.5);
  });
});

describe("vectors", () => {
  it("survive the file, and a damaged file is refused", () => {
    const file = encodeVectors(vectors);
    const back = decodeVectors(file);
    expect(back.model).toBe(MODEL);
    expect([...back.rows].sort()).toEqual([...vectors.rows].sort());
    expect(() => decodeVectors(file.subarray(0, -1))).toThrow();
  });
  it("skip passages edited since", () => {
    const edited = [{ ...entries[0], text: "Something else." }, entries[2]];
    const near = createNearness(edited, vectors)(Float32Array.from([1, 0, 0, 0, 0]));
    expect([...near.keys()]).toEqual([1]);
  });
});

describe("the embedder", () => {
  it("rests after two failures, loads in the background and comes back", async () => {
    let now = 0;
    let up = false;
    const request = vi.fn(async (input: string[]) => {
      if (!up) throw new Error("down");
      return input.map(() => [1, 2]);
    });
    const embed = createEmbedder(request, () => now);
    expect(await embed("a")).toBeUndefined();
    expect(await embed("b")).toBeUndefined();
    // Two questions and one patient request.
    expect(request).toHaveBeenCalledTimes(3);
    expect(await embed("c")).toBeUndefined();
    expect(request).toHaveBeenCalledTimes(3);
    up = true;
    now = 61_000;
    expect(await embed("d")).toEqual(Float32Array.from([1, 2]));
    expect(await embed("d")).toBeDefined();
    expect(request).toHaveBeenCalledTimes(4);
  });
  it("does not count a reader who left as a failure", async () => {
    const request = vi.fn(async () => Promise.reject(new Error("aborted")));
    const embed = createEmbedder(request, () => 0);
    for (let i = 0; i < 3; i++) {
      const left = new AbortController();
      const answer = embed(`q${i}`, left.signal);
      left.abort();
      expect(await answer).toBeUndefined();
    }
    expect(request).toHaveBeenCalledTimes(3);
  });
});

describe("the site's own evidence", () => {
  beforeEach(() => vi.stubEnv("ASSISTANT_RETRIEVAL", "bm25"));
  it("has every kind, and each id once", () => {
    const all = loadCorpus();
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
    expect(all.filter(({ app }) => app).length).toBeGreaterThanOrEqual(152);
    for (const kind of ["study", "model", "project", "glossary", "docs", "story", "tool", "page"])
      expect(all.some((e) => e.kind === kind)).toBe(true);
    expect(all.some(({ text }) => text.includes("{{"))).toBe(false);
  });
  it.each([
    ["does DICE include damages from climate change", /^model:15:/],
    ["Is there a tool that shows sea level rise?", /^app:570$/],
    ["What does the light coloured zone around a line mean?", /^page:checked-read-band$/],
  ])("%s", async (question, wanted) => {
    expect((await retrieve(question)).slice(0, 4).some(({ id }) => wanted.test(id))).toBe(true);
  });
  it("gives the passages next to one, in reading order", async () => {
    const [first] = await retrieve("why does Poland spend more without pipelines", {
      study: "transience-silesia-case",
    });
    const parts = around(first, 400);
    expect(parts).toContainEqual(first);
    expect(parts.length).toBeGreaterThan(1);
  });
});
