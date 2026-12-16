import { describe, expect, it, vi } from "vitest";
import { DiscoveryClientError } from "../integrations/discovery-v1/client.ts";
import { requestDiscovery, type DiscoveryOutcome } from "../integrations/discovery-v1/request.ts";
import type { DiscoveryRequest } from "../integrations/discovery-v1/schema.ts";
import type { Conversation, Dimension, Filters, ResultRow } from "../shared/types.ts";
import { codesOf, namedPlaces, unknownPlace } from "../tools/places.ts";
import type { Results } from "../tools/results.ts";
import { availabilityTarget, naturalDiscoveryTurn } from "./natural-discovery.ts";

const row = (workspace_code: string, modelName: string, variable: string, region: string, years: ResultRow["years"]): ResultRow =>
  ({ workspace_code, modelName, scenario: "PR_NDC_CP", variable, region, unit: "EJ/yr", years });
const rows = [
  row("world-headed", "gcam", "Primary Energy", "IND", { "2030": 1, "2050": null }),
  row("world-headed", "tiam", "Primary Energy", "IND", { "2030": 0, "2050": 2 }),
  row("world-headed", "gcam", "Emissions|CO2", "GRC", { "2030": 3 }),
  row("world-headed", "gcam", "Emissions|CO2", "EU", { "2030": 3 }),
  row("post-glasgow", "gcam", "Emissions|CO2", "EUR", { "2030": 3 }),
];
const select = (filters: Filters) =>
  rows.filter((r) => Object.entries(filters).every(([d, v]) => v!.includes(r[d as Dimension]!)));
const api: Results = {
  distinct: async (d, filters) => [...new Set(select(filters).map((r) => r[d]!))].sort(),
  rows: async (filters) => select(filters),
};
const empty = (): Conversation => ({ id: "c", title: "", messages: [] });
const analysis = (): Conversation => ({
  ...empty(),
  draft: {
    goal: "", years: [], assumed: ["workspace_code", "modelName", "scenario"],
    filters: { workspace_code: ["world-headed"], variable: ["Primary Energy"], region: ["IND"], modelName: ["gcam"], scenario: ["PR_NDC_CP"] },
  },
});
const snapshot = { snapshot_id: "00000000-0000-4000-8000-000000000001", cache_timestamp: null, source_digest: "a".repeat(64) };
const python = (values: string[]) =>
  vi.fn(async ({ snapshot_id: _, ...request }: DiscoveryRequest): Promise<DiscoveryOutcome> => ({
    kind: "ok",
    response: {
      ...request, engine: "iam-data-chatbot", status: values.length ? "ok" : "no_data",
      options: values.map((value) => ({ value, label: value, series_count: 1 })),
      provenance: { ...snapshot, matched_series_count: values.length },
    },
  }));
const off = async (): Promise<DiscoveryOutcome> => ({ kind: "off" });
const ask = (text: string, conversation = empty(), discover: (r: DiscoveryRequest) => Promise<DiscoveryOutcome> = off) =>
  naturalDiscoveryTurn(conversation, { text }, text, api, discover);

describe("natural availability questions", () => {
  it("leaves questions about values and recommendations to the native engine", () => {
    for (const text of ["Which countries have the highest emissions?", "Which studies cover steel?", "Show primary energy in India", "Which scenarios reach net zero?"])
      expect(availabilityTarget(text)).toBeUndefined();
  });
  it("sends the exact current scope, without display defaults, and keeps the query", async () => {
    const conversation = analysis(), before = structuredClone(conversation), discover = python(["gcam", "tiam"]);
    const reply = await ask("Which models provide this?", conversation, discover);
    expect(discover.mock.calls[0][0]).toMatchObject({
      target: "modelName", years: { mode: "all" },
      filters: { workspace_code: ["world-headed"], variable: ["Primary Energy"], region: ["IND"] },
    });
    expect(Object.keys(discover.mock.calls[0][0].filters)).toHaveLength(3);
    expect(reply).toMatchObject({ kind: "answer", facts: ["gcam", "tiam"] });
    expect(reply?.discovery).toBeDefined();
    expect(conversation).toEqual(before);
  });
  it("keeps a model the user chose", async () => {
    const conversation = analysis(), discover = python(["2030"]);
    conversation.draft!.assumed = ["scenario"];
    await ask("Which years have data for this?", conversation, discover);
    expect(discover.mock.calls[0][0].filters.modelName).toEqual(["gcam"]);
  });
  it("follows the availability answer just given", async () => {
    const conversation = analysis();
    const first = (await ask("Which years are available for CO2 emissions in Greece?", conversation))!;
    conversation.messages.push({ id: "m", role: "assistant", text: first.text, reply: first });
    const next = await ask("Which models provide this?", conversation);
    expect(next?.filters).toMatchObject({ variable: ["Emissions|CO2"], region: ["GRC"] });
  });
  it("counts only reported observations, zero included, in the live fallback", async () => {
    const down = async (): Promise<DiscoveryOutcome> => ({ kind: "unavailable", code: "TRANSPORT" });
    const reply = await ask("Which models have primary energy data for India in 2050?", empty(), down);
    expect(reply).toMatchObject({ kind: "answer", facts: ["tiam"], source: "IAMPARIS results API (live)" });
    expect(reply?.text).toContain("temporarily unavailable");
    expect((await ask("Which models have primary energy data for India in 2030?", empty(), down))?.facts).toEqual(["gcam", "tiam"]);
  });
  it("fails closed on an integrity error", async () => {
    const distinct = vi.fn(api.rows);
    const reply = await naturalDiscoveryTurn(analysis(), { text: "Which models provide this?" }, "Which models provide this?", { ...api, rows: distinct },
      async () => ({ kind: "refused", error: new DiscoveryClientError("INVALID_RESPONSE") }));
    expect(reply?.kind).toBe("error");
    expect(distinct).not.toHaveBeenCalled();
  });
  it("checks an empty cached answer against the live API in the same scope", async () => {
    const reply = await ask("Which models provide this?", analysis(), python([]));
    expect(reply?.facts).toEqual(["gcam", "tiam"]);
    expect(reply?.discovery).toBeUndefined();
    expect(reply?.text).toContain("live results API");
  });
  it("reports words it cannot match instead of answering a broader question", async () => {
    for (const [text, word] of [["Which models have primary energy data for Atlantis?", "Atlantis"], ["Which models have primary energy data for India without coal?", "without"]])
      expect(await ask(text)).toMatchObject({ kind: "error", text: expect.stringContaining(word) });
    expect((await ask("Which models have primary energy data for India and Greece?"))?.text).toContain("one region at a time");
    expect((await ask("Which models provide this?"))?.kind).toBe("error");
  });
  it("answers without the word data only when every name is matched", async () => {
    expect(await ask("Which models have primary energy for India?")).toMatchObject({ title: "Available models", facts: ["gcam", "tiam"] });
    expect(await ask("Which countries have carbon taxes in Europe?")).toBeUndefined();
  });
  it("lists the studies that have the data, from the live API", async () => {
    const discover = python(["world-headed"]);
    const reply = await ask("Which studies have CO2 emissions data for Europe?", empty(), discover);
    expect(reply?.facts).toHaveLength(2);
    expect(discover).not.toHaveBeenCalled();
    expect((await ask("Which studies have primary energy data for India?"))?.facts).toEqual(["Where is the world headed? (world-headed)"]);
    expect((await ask("Which studies have primary energy data for Atlantis?"))?.text).toContain("no region called “Atlantis”");
    expect((await ask("Which studies have primary energy data for India and Greece?"))?.text).toContain("one region at a time");
    expect(await ask("Which studies have data on steel?")).toBeUndefined();
  });
  it("finds every code of a place, however it is typed", () => {
    const regions = ["THE_NETHERLANDS", "NLD", "NL", "DEU"];
    expect(codesOf(namedPlaces("for the Netherlands", regions)[0], regions).sort()).toEqual(["NL", "NLD", "THE_NETHERLANDS"]);
  });
  it("does not take South Africa for the southern part of the continent", () => {
    const regions = ["Africa_Southern", "ZAF", "South Africa"];
    expect(namedPlaces("in South Africa", regions)[0].ids.sort()).toEqual(["South Africa", "ZAF"]);
    expect(namedPlaces("in Southern Africa", regions)[0].ids).toEqual(["Africa_Southern"]);
  });
  it("reads Europe as EU in a general study before moving to a specialised one", async () => {
    expect((await ask("Which models have CO2 emissions data for Europe?"))?.filters).toMatchObject({ workspace_code: ["world-headed"], region: ["EU"] });
  });
});

describe("requestDiscovery", () => {
  const request: DiscoveryRequest = { schema_version: "1.0", request_id: "00000000-0000-4000-8000-000000000002", target: "modelName", filters: { workspace_code: ["w"], variable: ["v"], region: ["r"] }, years: { mode: "all" } };
  const on = { IAM_HYBRID_DISCOVERY_ENABLED: "1", IAM_HYBRID_DISCOVERY_MODE: "active", IAM_DISCOVERY_NATURAL_ENABLED: "1", IAM_DISCOVERY_BASE_URL: "http://127.0.0.1:8000", IAM_DISCOVERY_API_KEY: "k" };
  it("never calls Python when switched off", async () => {
    const transport = vi.fn<typeof fetch>();
    for (const key of ["IAM_HYBRID_DISCOVERY_ENABLED", "IAM_DISCOVERY_NATURAL_ENABLED"])
      expect(await requestDiscovery(request, { ...on, [key]: "0" }, transport)).toEqual({ kind: "off" });
    expect(transport).not.toHaveBeenCalled();
  });
  it("separates an outage from an invalid response", async () => {
    expect(await requestDiscovery(request, on, async () => { throw new Error("refused"); })).toMatchObject({ kind: "unavailable" });
    expect(await requestDiscovery(request, on, async () => Response.json({}))).toMatchObject({ kind: "refused" });
  });
});

describe("unknownPlace", () => {
  it("finds places without data and ignores ordinary requests", () => {
    for (const [text, place] of [["Show final energy in Atlantis", "Atlantis"], ["final energy in Fiji", "Fiji"], ["what about Narnia?", "Narnia"], ["emissions in scandinavia", "scandinavia"]])
      expect(unknownPlace(text)).toBe(place);
    for (const text of ["Show final energy in India", "CO2 emissions in transport", "solar capacity in the EU in 2050", "Show emissions for GCAM", "emissions in the NDC scenario", "only solar", "final energy in buildings", "carbon price in Turkey"])
      expect(unknownPlace(text)).toBeUndefined();
  });
});

describe("short availability questions and their follow-ups", () => {
  /** Ask, then keep the reply in the conversation as the app does. */
  const turn = async (conversation: Conversation, text: string) => {
    const reply = await ask(text, conversation);
    if (reply) conversation.messages.push({ id: "u", role: "user", text }, { id: "a", role: "assistant", text: reply.text, reply });
    return reply;
  };
  it("reads more wordings as availability questions", () => {
    expect(availabilityTarget("what regions does TIAM have?")).toBe("region");
    expect(availabilityTarget("which countries are covered?")).toBe("region");
    expect(availabilityTarget("which studies include Greece?")).toBe("workspace_code");
    expect(availabilityTarget("Which studies cover steel?")).toBeUndefined();
    // A project's studies are a catalogue question, even when its name holds two places.
    expect(availabilityTarget("Which studies does EU-CHINA BRIDGE have?")).toBeUndefined();
  });
  it("answers a question that names nothing for the main study, and says it was assumed", async () => {
    const reply = await ask("which countries are covered?");
    expect(reply).toMatchObject({ kind: "answer", title: "Available regions" });
    expect(reply!.facts!.join(" ")).toContain("GRC");
    expect(reply!.text).toContain("No study was named");
    expect(reply!.text).toContain("list studies");
    // During an analysis the question stays with the query on screen.
    expect(await ask("which countries are covered?", analysis())).toBeUndefined();
  });
  it("lists what one model publishes", async () => {
    expect(await ask("what regions does TIAM have?")).toMatchObject({ facts: [expect.stringContaining("IND")], filters: { modelName: ["tiam"] } });
  });
  it("asks the same question with another place, leaving an assumed study behind", async () => {
    const c = empty();
    expect(await turn(c, "Which models have CO2 data for Greece?")).toMatchObject({ facts: ["gcam"] });
    const next = await turn(c, "and for the EU?");
    expect(next).toMatchObject({ kind: "answer", title: "Available models", facts: ["gcam"], filters: { region: ["EU"], variable: ["Emissions|CO2"] } });
  });
  it("asks about another part of the same scope", async () => {
    const c = empty();
    await turn(c, "Which models have primary energy data for India?");
    expect(await turn(c, "which scenarios?")).toMatchObject({ title: "Available scenarios", facts: ["NDC pledges (PR_NDC_CP)"] });
  });
  it("leaves a place change to the data query on screen", async () => {
    const c = analysis();
    await turn(c, "Which models provide this?");
    expect(await ask("what about Greece?", c)).toBeUndefined();
  });
  it("does not read a short message as a follow-up without an availability answer before it", async () => {
    expect(await ask("and for the EU?")).toBeUndefined();
    expect(await ask("which scenarios?", analysis())).toBeUndefined();
  });
});
