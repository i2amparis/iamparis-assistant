/** Questions from a hands-on user test that were once answered for a different scope. */
import { describe, expect, it } from "vitest";
import type { Choose } from "../jev/client.ts";
import type { Conversation, Dimension, Filters, Plan, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import { requestedYears } from "./analysis.ts";
import { insight, operationOf } from "./insights.ts";
import { handleTurn } from "./turn.ts";

const values: Record<string, number> = { EU: 9, IND: 10, CHN: 20, JPN: 5, USA: 8, World: 100 };
const rows: ResultRow[] = Object.keys(values).flatMap((region) =>
  ["gcam", "tiam"].flatMap((modelName, i) =>
    ["Primary Energy", "Price|Carbon"].map((variable) => ({
      workspace_code: "world-headed", modelName, scenario: "PR_NDC_CP", variable, region, unit: "EJ/yr",
      years: { "2020": values[region], "2030": values[region] * (2 + i), "2050": values[region] * (i ? 4 : 1.5) },
    })),
  ),
);
rows.push({ ...rows[0], region: "India", years: { "2030": 1 } });
// Published under the plain name too, but not for primary energy.
rows.push({ ...rows[0], region: "China", variable: "Population" });
const select = (f: Filters) => rows.filter((r) => Object.entries(f).every(([d, v]) => !v?.length || v.includes(r[d as Dimension]!)));
const api: Results = {
  distinct: async (d, f) => [...new Set(select(f).map((r) => r[d]!))].sort(),
  rows: async (f) => structuredClone(select(f)),
  models: async () => ["GCAM", "TIAM", "REMIND", "China TIMES"].map((name) => ({ id: name, name })),
};
/** Only the task is classified; every value comes from wording. */
const classify = (route: string, request: string): Choose => async (questions) =>
  Object.fromEntries(Object.entries(questions).map(([key, q]) => {
    const choice = key === "route" ? route : key === "request" ? request : undefined;
    return [key, { question: q.question, options: q.options, choice, probabilities: choice ? { [choice]: 0.99 } : {}, noneProbability: choice ? 0.01 : 0.99, ms: 0, source: "jev" as const }];
  }));
async function chat(turns: string[], route = "analysis", request = "new") {
  const conversation: Conversation = { id: "c", title: "", messages: [] };
  let reply;
  for (const text of turns) {
    reply = await handleTurn(conversation, { text }, api, classify(route, request));
    conversation.messages.push({ id: "u", role: "user", text }, { id: "a", role: "assistant", text: reply.text, reply });
  }
  return reply!;
}

describe("user questions keep their whole scope", () => {
  it("compares every named region and model", async () => {
    expect((await chat(["Compare primary energy in India and China"])).plan?.filters.region).toEqual(["IND", "CHN"]);
    expect((await chat(["Compare primary energy in the US and Japan"])).plan?.filters.region).toEqual(["USA", "JPN"]);
    expect((await chat(["Compare GCAM and TIAM for primary energy in China"])).plan?.filters.modelName).toEqual(["gcam", "tiam"]);
    const next = await chat(["Show primary energy in China", "compare India and Japan"]);
    expect(next.plan?.filters).toMatchObject({ variable: ["Primary Energy"], region: ["IND", "JPN"] });
  });
  it("starts from the global study when the EU is compared with another place", async () => {
    expect((await chat(["Compare the EU and the US on primary energy in 2050"])).plan?.filters).toMatchObject({ workspace_code: ["world-headed"], region: ["EU", "USA"] });
  });
  it("does not read a country as the registry model of that name", async () => {
    const reply = await chat(["Compare GCAM and TIAM for primary energy in China"]);
    expect(reply.text).not.toContain("has no data");
    expect((await chat(["Which scenario has the lowest primary energy in China in 2050?"])).plan).toBeDefined();
  });
  it("never replaces an unknown place or model", async () => {
    for (const text of ["Show primary energy in Athens", "Show primary energy in paris", "Show primary energy in India vs Atlantis", "Show primary energy in China for REMIND"])
      expect((await chat([text])).plan, text).toBeUndefined();
    expect((await chat(["Compare REMIND and GCAM for primary energy in China"])).text).toContain("REMIND has no data");
  });
  it("adds a region without dropping the one shown", async () => {
    expect((await chat(["Show primary energy in India", "add China"], "analysis", "refine")).plan?.filters.region).toEqual(["IND", "CHN"]);
    const reply = await chat(["Show primary energy in India", "add Kenya"], "analysis", "refine");
    expect(reply.text).toContain("cannot be added");
    expect(reply.filters?.region).toEqual(["IND"]);
  });
  it("uses the region code most models report", async () => {
    expect((await chat(["Which model has the highest primary energy in India in 2030?"])).text).toContain("tiam is highest in 2030: 30 EJ/yr");
  });
  it("does not keep a year without data", async () => {
    expect((await chat(["Show primary energy in China", "what about 2150?"], "analysis", "refine")).text).toContain("2020 to 2050");
    expect((await chat(["Show primary energy in China in 2150"])).years).toEqual([]);
  });
  it("gives the number, not the definition", async () => {
    expect((await chat(["What is the carbon price in China in 2030?"], "answer")).plan?.filters.variable).toEqual(["Price|Carbon"]);
    expect((await chat(["What is the carbon price?"], "answer")).plan).toBeUndefined();
  });
  it("keeps the region of the last availability question", async () => {
    expect((await chat(["Do you have any data for Japan?", "Show me the primary energy"])).plan?.filters.region).toEqual(["JPN"]);
  });
  it("shows the data of a compound request first", async () => {
    const reply = await chat(["Show primary energy in China and then which scenarios are available"]);
    expect(reply.plan).toBeDefined();
    expect(reply.text).toContain("which scenarios are available for this?");
  });
});

it("reads open and spoken year ranges", () => {
  expect(requestedYears("until 2050")).toContain("2010");
  expect(requestedYears("until 2050").at(-1)).toBe("2050");
  expect(requestedYears("after 2030")[0]).toBe("2031");
  expect(requestedYears("between 2030 and 2032")).toEqual(["2030", "2031", "2032"]);
  expect(requestedYears("in 2030 and 2050")).toEqual(["2030", "2050"]);
});

describe("direct answers", () => {
  const plan = (...series: ResultRow["years"][]) =>
    ({ rows: series.map((years, i) => ({ ...rows[0], modelName: `m${i}`, years })), years: [...new Set(series.flatMap((s) => Object.keys(s)))].sort() }) as Plan;
  it("recognises the operation", () => {
    for (const [text, kind] of [["How much does it drop?", "change"], ["When do emissions peak?", "extreme"], ["Which model is highest?", "rank"], ["How much CO2 in 2050?", "value"], ["Show emissions", undefined], ["Show peak load", undefined]])
      expect(operationOf(text!)?.kind, text).toBe(kind);
  });
  it("uses typed endpoints exactly and never a neighbouring year", () => {
    const data = plan({ "2030": 10, "2050": 5 }, { "2030": 10, "2045": 1, "2050": null });
    const answer = insight("How much does it drop?", data, requestedYears("2030 to 2050"))!;
    expect(answer.facts).toEqual(["m0: -5 EJ/yr (-50%), from 10 to 5"]);
    expect(answer.text).toContain("1 series lack");
  });
  it("gives no percentage from a zero or negative start", () => {
    expect(insight("How much does it change?", plan({ "2030": 0, "2050": 5 }), [])!.facts[0]).not.toContain("%");
    expect(insight("How much does it change?", plan({ "2030": -2, "2050": 5 }), [])!.facts[0]).not.toContain("%");
  });
  it("does not call the last reported year a peak", () => {
    const answer = insight("When does it peak?", plan({ "2030": 3, "2050": 1 , "2020": 1 }, { "2020": 1, "2030": 2, "2050": 4 }), [])!;
    expect(answer.text).toContain("1 of 2 series peak in 2030");
    expect(answer.facts[1]).toContain("no peak is seen");
  });
  it("does not call the first reported year a peak", () => {
    expect(insight("When does it peak?", plan({ "2020": 9, "2030": 2 }), [])!.text).toContain("No series peaks");
  });
  it("ranks series on one common year", () => {
    expect(insight("Which model is highest?", plan({ "2030": 3, "2050": null }, { "2030": 2, "2050": 9 }), [])!.text).toContain("m0 is highest in 2030");
  });
});
