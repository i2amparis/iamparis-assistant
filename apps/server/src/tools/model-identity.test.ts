import { describe, expect, it, vi } from "vitest";
import type { Choose } from "../jev/client.ts";
import type { Conversation, Decision, Dimension, Filters, ResultRow } from "../shared/types.ts";
import { naturalDiscoveryTurn } from "../turn/natural-discovery.ts";
import { handleTurn } from "../turn/turn.ts";
import { modelCaseCollision } from "./model-identity.ts";
import type { Results } from "./results.ts";

// Two source models that differ only in case, in two studies (as GCAM 96558 / gcam 42088).
const row = (workspace_code: string, modelName: string): ResultRow => ({
  workspace_code, modelName, scenario: "Baseline", variable: "Emissions|CO2", region: "World",
  unit: "Mt CO2/yr", years: { "2030": 1, "2050": 2 },
});
const rows = [row("net-zero", "GCAM"), row("net-zero", "GCAM-PR 5.3"), row("world-headed", "gcam"), row("world-headed", "tiam"), row("afolu", "GCAM-PR 7.0")];
const select = (filters: Filters) =>
  rows.filter((r) => Object.entries(filters).every(([d, v]) => v!.includes(r[d as Dimension]!)));
const api: Results = {
  distinct: async (d, filters) => [...new Set(select(filters).map((r) => r[d]!))].sort(),
  rows: async (filters) => select(filters),
};
const fresh = (): Conversation => ({ id: "c", title: "", messages: [] });
/** Answers only the route; the study is never picked, so it would otherwise be assumed. */
const pick = (answers: Record<string, string>): Choose => async (questions) =>
  Object.fromEntries(Object.entries(questions).map(([key, q]): [string, Decision] => [key, {
    question: q.question, options: q.options, ms: 1, source: "jev", choice: answers[key],
    probabilities: answers[key] ? { [answers[key]]: 0.95 } : {}, noneProbability: answers[key] ? 0.05 : 0.9,
  }]));
const classifier = pick({ route: "analysis" });

describe("source model names that differ only in case", () => {
  it("finds the collision and the study of each source model", async () => {
    expect(await modelCaseCollision("CO2 for GCAM in World", api)).toEqual({
      phrase: "GCAM",
      sources: [{ name: "GCAM", studies: ["net-zero"] }, { name: "gcam", studies: ["world-headed"] }],
    });
    expect(await modelCaseCollision("CO2 for gcam", api)).toMatchObject({ phrase: "gcam" });
  });
  it("ignores names without a case twin and longer model names", async () => {
    expect(await modelCaseCollision("CO2 for tiam", api)).toBeUndefined();
    expect(await modelCaseCollision("CO2 for GCAM-PR 7.0", api)).toBeUndefined();
    expect(await modelCaseCollision("CO2 in World", api)).toBeUndefined();
  });

  it("asks for the study instead of assuming one, and keeps the request", async () => {
    const c = fresh(), fetchRows = vi.spyOn(api, "rows");
    const reply = await handleTurn(c, { text: "Show CO2 emissions for GCAM in World" }, api, classifier);
    expect(reply.kind).toBe("ask");
    expect(reply.text).toContain("GCAM (net-zero)");
    expect(reply.text).toContain("gcam (world-headed)");
    expect(reply.options?.map((o) => o.id)).toEqual(["net-zero", "world-headed"]);
    expect(c.pending?.dimension).toBe("workspace_code");
    expect(c.draft?.filters.workspace_code).toBeUndefined();
    expect(c.draft?.goal).toContain("GCAM");
    expect(fetchRows).not.toHaveBeenCalled();
    fetchRows.mockRestore();

    // Picking a study resolves the model inside it, exactly.
    const next = await handleTurn(c, { token: c.pending!.token, option: "net-zero" }, api, classifier);
    expect(c.draft?.filters.workspace_code).toEqual(["net-zero"]);
    expect(c.draft?.filters.modelName).toEqual(["GCAM"]);
    expect(next.kind).toBe("result");
  });
  it("a named study is used as before, without asking", async () => {
    const c = fresh();
    const reply = await handleTurn(c, { text: "Show CO2 emissions for gcam in World in the world-headed study" }, api,
      pick({ route: "analysis", study: "world-headed" }));
    expect(reply.kind).not.toBe("ask");
    expect(c.draft?.filters.workspace_code).toEqual(["world-headed"]);
  });

  // Review finding 2: a failed identity lookup is not "no collision".
  const failingIdentity = (): Results => ({
    ...api,
    distinct: async (d, filters) => {
      if (d === "modelName" && !Object.keys(filters).length) throw new Error("identity source down");
      return api.distinct(d, filters);
    },
  });
  it("a failed identity lookup does not assume a study for a named model", async () => {
    const c = fresh(), lookup = failingIdentity(), rows = vi.spyOn(lookup, "rows");
    const reply = await handleTurn(c, { text: "Show CO2 emissions for model GCAM in World" }, lookup, classifier);
    expect(reply.kind).toBe("error");
    expect(reply.text).toContain("no study was assumed");
    expect(c.draft?.filters.workspace_code ?? []).toEqual([]);
    expect(rows).not.toHaveBeenCalled();
  });
  it("a failed identity lookup does not block a request that names no model", async () => {
    const c = fresh();
    const reply = await handleTurn(c, { text: "Show CO2 emissions in World" }, failingIdentity(), classifier);
    expect(reply.kind).toBe("result");
    expect(c.draft?.filters.workspace_code).toEqual(["world-headed"]);
  });
  it("availability fails closed when the identity lookup fails", async () => {
    const discover = vi.fn(), c = fresh(), before = structuredClone(c);
    const text = "Which scenarios have CO2 data for GCAM in World?";
    await expect(naturalDiscoveryTurn(c, { text }, text, failingIdentity(), discover)).rejects.toThrow("identity source down");
    expect(discover).not.toHaveBeenCalled();
    // Through the full turn the failure becomes an error reply and the conversation is unchanged.
    const reply = await handleTurn(c, { text }, failingIdentity(), classifier);
    expect(reply.kind).toBe("error");
    expect(reply.facts ?? []).toEqual([]);
    expect(c.draft).toEqual(before.draft);
  });

  it("availability without a study lists each source model on its own, never one of them", async () => {
    const discover = vi.fn();
    const text = "Which scenarios have CO2 data for GCAM in World?";
    const reply = await naturalDiscoveryTurn(fresh(), { text }, text, api, discover);
    expect(reply).toMatchObject({ kind: "answer" });
    expect(reply!.text).toContain("not merged");
    expect(reply!.facts).toEqual([
      "GCAM in “EU path to net zero”: 1 scenario: Baseline",
      "gcam in “Where is the world headed?”: 1 scenario: Baseline",
    ]);
    expect(reply!.filters).toBeUndefined();
    expect(discover).not.toHaveBeenCalled();
  });
  it("availability within a named study keeps that study's own model, not a family match", async () => {
    const text = "Which scenarios have CO2 data for GCAM in World in the net-zero study?";
    const reply = await naturalDiscoveryTurn(fresh(), { text }, text, api, async () => ({ kind: "off" }));
    expect(reply?.kind).not.toBe("error");
    expect(reply?.filters).toMatchObject({ workspace_code: ["net-zero"], modelName: ["GCAM"] });
    // A family name alone in the same study is still ambiguous: never one of them silently.
    const family = "Which scenarios have CO2 data for Gcam in World in the net-zero study?";
    const asked = await naturalDiscoveryTurn(fresh(), { text: family }, family, api, async () => ({ kind: "off" }));
    expect(asked?.kind).toBe("error");
    expect(asked?.text).toContain("GCAM-PR 5.3");
  });
});
