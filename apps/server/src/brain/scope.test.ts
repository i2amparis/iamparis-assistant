import { beforeAll, describe, expect, it } from "vitest";
import type { Conversation, Filters, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import { answerTurn } from "./answer.ts";
import { bind, catalogueOf, check, codeHits, codeIn, farYears, leftOut, modelHits, modelNamed, readScope, without } from "./scope.ts";
import { byRules } from "./understand.ts";

/** Names as the service publishes them, one list per study. */
const studies: Record<string, { models: string[]; scenarios: string[] }> = {
  "world-headed": { models: ["e3me", "gcam", "gemini_e3", "muse"], scenarios: ["PR_CurPol_CP", "PR_NDC_CP", "NDC_LTT"] },
  "post-glasgow": { models: ["GCAM-PR 5.3", "MUSE", "TIAM_Grantham"], scenarios: ["CP_EI", "NDC_EI", "NDC_LTT"] },
  "study-1": { models: ["GCAM 7.0", "E3ME 6.1"], scenarios: ["CP_EI", "NDC-LTT"] },
  "net-zero": { models: ["GCAM"], scenarios: ["Baseline", "NDC_LTS vs Baseline"] },
};
const regions = ["World", "CHN", "IND", "USA", "DEU"];
const size: Record<string, number> = { World: 40000, CHN: 11000, IND: 4000, USA: 4400, DEU: 500 };
const everything = Object.entries(studies).flatMap(([workspace_code, s]) =>
  s.models.flatMap((modelName, i) => s.scenarios.flatMap((scenario) => regions.map((region) => ({ workspace_code, modelName, scenario, region, variable: "Emissions|CO2", unit: "Mt CO2/yr", years: { "2020": size[region], "2030": size[region] + i, "2050": size[region] / 2 + i } }) as unknown as ResultRow))),
);
const dims = ["workspace_code", "variable", "region", "modelName", "scenario"] as const;
const rowsOf = (f: Filters) => everything.filter((r) => dims.every((d) => !f[d] || f[d]!.includes(String(r[d]))));
const api: Results = {
  distinct: async (d, f) => [...new Set(rowsOf(f).map((r) => String(r[d])))].sort(),
  rows: async (f) => rowsOf(f),
};
beforeAll(async () => void (await catalogueOf(api)));

const conversation = (): Conversation => ({ id: "test", title: "Test", messages: [] });
async function say(c: Conversation, text: string) {
  const reply = await answerTurn(c, { text }, { api });
  c.messages.push({ role: "user", text } as Conversation["messages"][number], { role: "assistant", reply } as Conversation["messages"][number]);
  return reply;
}
const left = (text: string, held = [] as Conversation["exclusions"]) => readScope(text, held).exclusions.map((x) => x.said);

describe("model names", () => {
  it("reads a version as part of the name", () => {
    expect(modelHits("CO2 with GCAM-PR 5.3").map((h) => h.ids)).toEqual([["GCAM-PR 5.3"]]);
    expect(modelHits("CO2 with GCAM 7.0").map((h) => h.ids)).toEqual([["GCAM 7.0"]]);
    expect(modelHits("GCAM 9.9")[0]).toMatchObject({ ids: [], exact: true });
  });
  it("covers every version by the family name", () => {
    expect(modelHits("what does GCAM say")[0]).toMatchObject({ exact: false });
    expect(modelHits("what does GCAM say")[0].ids.sort()).toEqual(["GCAM", "GCAM 7.0", "GCAM-PR 5.3", "gcam"]);
  });
  it("never exchanges a version for another", () => {
    expect(modelNamed("GCAM 7.0", ["GCAM-PR 5.3", "gcam"])).toBeUndefined();
    expect(modelNamed("E3ME 6.1", ["e3me"])).toBeUndefined();
    expect(modelNamed("GCAM", ["GCAM-PR 5.3"])).toBe("GCAM-PR 5.3");
  });
  it("keeps a record apart from another of its family", () => {
    expect(modelNamed("MUSE", ["muse"], ["MUSE", "muse"])).toBeUndefined();
    expect(modelNamed("gcam", ["GCAM-PR 5.3"], ["gcam", "GCAM-PR 5.3"])).toBeUndefined();
  });
  it("leaves ordinary words alone", () => expect(modelHits("does the forecast aim at 1.5 degrees")).toEqual([]));
});

describe("scenario codes", () => {
  it("tells _ from -", () => {
    expect(codeHits("world CO2 under NDC_LTT")[0].ids).toEqual(["NDC_LTT"]);
    expect(codeHits("world CO2 under NDC-LTT")[0].ids).toEqual(["NDC-LTT"]);
    expect(codeIn("NDC_LTT", ["NDC-LTT", "NDC_EI"])).toBeUndefined();
  });
  it("reads a longer name whole", () => expect(codeHits("in NDC_LTS vs Baseline").map((h) => h.said)).not.toContain("Baseline"));
  it("knows a code nobody has", () => expect(codeHits("world CO2 under XYZ_FOO")[0]).toMatchObject({ said: "XYZ_FOO", ids: [] }));
  it("puts names and codes in the request as typed", () => {
    const text = "World CO2 in 2050 with GCAM 7.0 under CP_EI";
    expect(bind(byRules(text), text)).toMatchObject({ models: ["GCAM 7.0"], scenarios: ["CP_EI"] });
  });
});

describe("what is left out", () => {
  it.each([
    ["Top emitters excluding China and India", ["China", "India"]],
    ["World CO2 in 2050 without GCAM", ["GCAM"]],
    ["World CO2 in 2050, all models but GCAM 7.0", ["GCAM 7.0"]],
    ["Top emitters other than China", ["China"]],
    ["Leave China out of the ranking", ["China"]],
    ["Ignore NDC_LTT and show world CO2", ["NDC_LTT"]],
    ["Top emitters, not China", ["China"]],
  ])("%s", (text, expected) => expect(left(text)).toEqual(expected));
  it.each(["Not only China but also India", "I am not sure GCAM is right", "Why not GCAM?", "Is China not the largest emitter?", "Can we reach the targets without China's help?"])("%s", (text) => expect(left(text)).toEqual([]));
  it("takes a family with all its versions, and a version alone", () => {
    expect(readScope("World CO2 without GCAM").exclusions[0].values.sort()).toEqual(["GCAM", "GCAM 7.0", "GCAM-PR 5.3", "gcam"]);
    expect(readScope("World CO2 without GCAM 7.0").exclusions[0].values).toEqual(["GCAM 7.0"]);
  });
  it("takes whole names only", () => expect(readScope("World CO2 without the baseline scenario").exclusions[0].values).toEqual(["Baseline"]));
  it("reads “not Germany, France” as a correction", () => { expect(left("Not Germany, France")).toEqual([]); expect(left("CO2 emissions in Europe, not Germany")).toEqual(["Germany"]); });
  it("takes the words out of the question", () => expect(readScope("Top emitters in 2030 excluding China").text).toBe("Top emitters in 2030"));
  it("lasts until it is named again or brought back", () => {
    const held = readScope("Top emitters excluding China and India").exclusions;
    expect(left("and in 2050?", held)).toEqual(["China", "India"]);
    expect(left("what about China?", held)).toEqual(["India"]);
    expect(left("include everything again", held)).toEqual([]);
  });
  it.each(["and without GCAM", "and if you leave out GCAM", "what if we exclude GCAM?"])("asks again: %s", (text) => expect(readScope(text).redo).toBe(true));
  it("does not ask again when there is a new question", () => expect(readScope("Coal use in India without GCAM").redo).toBe(false));
  it("hides the records from every lookup", async () => {
    const own = without(api, readScope("without GCAM and China").exclusions);
    expect((await own.distinct("modelName", {})).filter((m) => /gcam/i.test(m))).toEqual([]);
    expect(await own.distinct("region", {})).not.toContain("CHN");
    expect((await own.rows({ workspace_code: ["world-headed"] })).some((r) => r.modelName === "gcam" || r.region === "CHN")).toBe(false);
    expect(await own.rows({ modelName: ["gcam"] })).toEqual([]);
  });
  it("names the versions", () => expect(leftOut(readScope("without GCAM").exclusions, ["gcam", "GCAM 7.0"])).toMatch(/GCAM 7\.0 and gcam are left out/));
});

describe("the check before a reply", () => {
  const request = { ...byRules("World CO2 in 2050"), places: ["World"], models: [] as string[], scenarios: [] as string[] };
  const rows = rowsOf({ workspace_code: ["world-headed"], region: ["World"] });
  const codes = (r: Partial<typeof request>, years: string[] = [], exclusions = readScope("").exclusions) => check({ request: { ...request, ...r }, years, exclusions }, rows).map((g) => g.code);
  it("passes what was kept", () => expect(codes({ models: ["GCAM"], scenarios: ["NDC_LTT"] }, ["2050"])).toEqual([]));
  it("finds each thing that was not", () => {
    expect(codes({ models: ["GCAM 7.0"] })).toEqual(["model_not_kept"]);
    expect(codes({ scenarios: ["CP_EI"] })).toEqual(["scenario_not_kept"]);
    expect(codes({ places: ["Brazil"] })).toEqual(["place_not_kept"]);
    expect(codes({}, ["2100"])).toEqual(["year_outside"]);
    expect(codes({}, [], readScope("without GCAM").exclusions)).toEqual(["exclusion_not_kept"]);
  });
  it("sees years far outside", () => {
    expect(farYears("World CO2 in 2200")).toEqual(["2200"]);
    expect(farYears("more than 2500 Mt in 2050")).toEqual([]);
  });
});

describe("whole turns", () => {
  it("uses the version and the code that were named, in a study that has both", async () => {
    const reply = await say(conversation(), "World CO2 emissions in 2050 with GCAM-PR 5.3 under NDC_LTT");
    expect(reply.plan?.filters).toMatchObject({ workspace_code: ["post-glasgow"], modelName: ["GCAM-PR 5.3"], scenario: ["NDC_LTT"] });
  });
  it("says that a scenario is unknown", async () => {
    const reply = await say(conversation(), "World CO2 emissions in 2050 under XYZ_FOO");
    expect(reply.headline).toContain("XYZ_FOO");
    expect(reply.trace?.find((t) => t.subject === "check")?.choice).toContain("scenario_unknown");
  });
  it("leaves records out through follow-ups until they are brought back", async () => {
    const c = conversation();
    const models = async (text: string) => (await say(c, text)).plan?.filters.modelName;
    expect(await models("World CO2 emissions in 2050 excluding GCAM")).not.toContain("gcam");
    expect(await models("and in 2030?")).not.toContain("gcam");
    expect(await models("include everything again")).toContain("gcam");
  });
  it("asks the question again without a model", async () => {
    const c = conversation();
    await say(c, "World CO2 emissions in 2050");
    const reply = await say(c, "and if you leave out GCAM");
    expect(reply.plan?.filters.modelName).not.toContain("gcam");
    expect(reply.text).toContain("Leaving out GCAM");
  });
  it("describes a model by its own page when it has one", async () => {
    expect((await say(conversation(), "What is E3ME?")).headline).not.toContain("no page");
  });
  it("ranks without a country", async () => {
    const reply = await say(conversation(), "Which countries emit the most CO2 in 2030, excluding China?");
    expect(reply.plan?.filters.region).not.toContain("CHN");
    expect(reply.headline).toContain("United States");
  });
  it("says so when nothing is left", async () => {
    const reply = await say(conversation(), "World CO2 emissions in 2050 excluding GCAM, E3ME, GEMINI-E3, MUSE and TIAM_Grantham");
    expect(reply.kind).toBe("answer");
    expect(reply.headline).toMatch(/^Nothing is left on CO2 emissions/);
  });
  it("gives no figure for a year outside the data", async () => {
    const reply = await say(conversation(), "World CO2 emissions in 2200");
    expect(reply.headline).toMatch(/no results for 2200/);
    expect(reply.trace?.find((t) => t.subject === "check")?.choice).toBe("year_outside");
  });
  it("forgets what is left out on a reset", async () => {
    const c = conversation();
    await say(c, "World CO2 emissions in 2050 without GCAM");
    expect(c.exclusions).toHaveLength(1);
    await say(c, "reset");
    expect(c.exclusions).toBeUndefined();
  });
});
