import { describe, expect, it } from "vitest";
import type { Conversation, Dimension, Filters, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import { namedPlaces } from "../tools/places.ts";
import { notComputed } from "./insights.ts";
import { handleTurn } from "./turn.ts";
import { severalVariables, unmatchedAddition, variableEdit } from "./variables.ts";

const [solar, wind, nuclear, coal] = ["Solar", "Wind", "Nuclear", "Coal"].map((s) => `Secondary Energy|Electricity|${s}`);
const all = [
  solar, wind, nuclear, coal, "Secondary Energy|Electricity", "Secondary Energy|Hydrogen", "Secondary Energy|Hydrogen|Electricity",
  "Capacity|Electricity|Solar", "Capacity|Electricity|Wind", "Primary Energy", "Population", "GDP|MER", "GDP|PPP",
  "Emissions|CO2", "Emissions|CO2|Energy", "Emissions|CO2|Energy and Industrial Processes",
];

describe("several variables in one message", () => {
  it.each([
    ["Show solar and wind electricity", [solar, wind], []],
    ["Compare coal, wind and nuclear electricity", [coal, wind, nuclear], []],
    ["Compare CO2 emissions and population", ["Emissions|CO2", "Population"], []],
    ["CO2 emissions from energy and industrial processes", ["Emissions|CO2|Energy and Industrial Processes"], []],
    ["GDP and population", ["Population"], ["GDP"]],
  ])("%s", (text, variables, missing) => expect(severalVariables(text, all)).toEqual({ variables, missing }));
  it.each([
    ["add wind", [solar], { kind: "add", variables: [wind] }],
    ["and wind?", [solar], undefined],
    ["and nuclear?", [solar, wind], { kind: "add", variables: [nuclear] }],
    ["wind and solar together", [solar], { kind: "set", variables: [wind, solar] }],
    ["only wind", [solar, wind], { kind: "set", variables: [wind] }],
    ["remove solar", [solar, wind], { kind: "remove", variables: [solar] }],
    ["add capacity", [solar, wind], { kind: "add", variables: ["Capacity|Electricity|Solar", "Capacity|Electricity|Wind"] }],
    ["add CO2 emissions", ["Primary Energy"], { kind: "add", variables: ["Emissions|CO2"] }],
    ["add hydrogen", [solar], { kind: "add", variables: ["Secondary Energy|Hydrogen"] }],
    ["add hydrogen unicorns", [solar], undefined],
    ["add GDP", [solar], undefined],
    ["instead of solar show nuclear", [solar], undefined],
  ])("%s", (text, current, edit) => expect(variableEdit(text, current, all)).toEqual(edit));
  it("offers full names for an unclear addition", () => {
    expect(unmatchedAddition("add GDP", all)).toEqual({ name: "GDP", examples: ["GDP|MER", "GDP|PPP"] });
    expect(unmatchedAddition("add unicorns", all)).toBeUndefined();
  });
});

const rows: ResultRow[] = ["IND", "CHN"].flatMap((region) =>
  [solar, wind, "Population", "GDP|MER", "GDP|PPP"].flatMap((variable, i) =>
    variable === "Population" && region === "CHN" ? [] : ["gcam", "tiam"].slice(0, variable === wind ? 1 : 2).map((modelName) => ({
      workspace_code: "world-headed", modelName, scenario: "PR_NDC_CP", variable, region,
      unit: variable === "Population" ? "million" : "EJ/yr", years: { "2030": 1 + i, "2050": 5 + i },
    })),
  ),
);
const select = (f: Filters) => rows.filter((r) => Object.entries(f).every(([d, v]) => !v?.length || v.includes(r[d as Dimension]!)));
const api: Results = {
  distinct: async (d, f) => [...new Set(select(f).map((r) => r[d]!))].sort(),
  rows: async (f) => structuredClone(select(f)),
  models: async () => [],
};
async function chat(...turns: string[]) {
  const c: Conversation = { id: "c", title: "", messages: [] };
  let reply;
  for (const text of turns) {
    reply = await handleTurn(c, { text }, api, async (questions) =>
      Object.fromEntries(Object.entries(questions).map(([key, q]) => {
        const choice = key === "route" ? "analysis" : key === "request" ? "change" : undefined;
        return [key, { question: q.question, options: q.options, choice, probabilities: choice ? { [choice]: 0.99 } : {}, noneProbability: choice ? 0.01 : 0.99, ms: 0, source: "jev" as const }];
      })));
    c.messages.push({ id: "u", role: "user", text }, { id: "a", role: "assistant", text: reply.text, reply });
  }
  return { reply: reply!, filters: c.draft?.filters };
}
const start = "Show solar electricity generation in India";

describe("a conversation with several variables", () => {
  it("keeps solar when wind is added, names the model without it, and follows a region change", async () => {
    const added = await chat(start, "add wind");
    expect(added.reply.plan?.filters.variable).toEqual([solar, wind]);
    expect(added.reply.text).toContain(`${wind} is not reported by tiam`);
    expect(added.reply.actions).toBeUndefined();
    expect((await chat(start, "add wind", "now for China")).reply.plan?.filters).toMatchObject({ variable: [solar, wind], region: ["CHN"] });
    expect((await chat(start, "add wind", "which is higher in 2050?")).reply.text).toContain("Wind is highest in 2050");
  });
  it("lists different units without ranking them", async () => {
    expect((await chat(start, "add population")).reply.text).toContain("different units");
    const ranked = await chat(start, "add population", "which is higher in 2050?");
    expect(ranked.reply.text).toContain("cannot be ranked together");
    expect(ranked.filters?.variable).toEqual([solar, "Population"]);
  });
  it("does not call a model left out for its unit one without data", async () => {
    const odd = rows.find((r) => r.variable === wind && r.region === "IND")!;
    rows.push({ ...odd, modelName: "muse" }, { ...odd, modelName: "tiam", unit: "GWh/yr" }, { ...odd, variable: solar, modelName: "muse" });
    const { text } = (await chat(start, "add wind")).reply;
    rows.splice(-3);
    expect(text).toContain(`1 model reports ${wind} in other units than EJ/yr`);
    expect(text).not.toContain("is not reported by");
  });
  it("leaves the query unchanged when a variable has no data, is unclear or is the last one", async () => {
    for (const turns of [["now for China", "add population"], ["add GDP"], ["remove solar"]]) {
      const { reply, filters } = await chat(start, ...turns);
      expect(reply.text).toContain("Your query is unchanged");
      expect(filters?.variable).toEqual([solar]);
    }
  });
});

describe("the named place, scenarios and figure are kept", () => {
  const ask = async (extra: Partial<ResultRow>[], ...turns: string[]) => {
    const added = extra.map((r) => ({ ...rows[0], ...r }));
    rows.push(...added);
    const result = await chat(...turns);
    rows.splice(-added.length, added.length);
    return result;
  };
  it("reads the US and never shows another region for it", async () => {
    const world = { region: "World" };
    expect((await ask([world, { region: "USA" }], "Solar electricity generation in the US")).filters?.region).toEqual(["USA"]);
    expect((await ask([world, { region: "USA" }], start, "now for the US")).filters?.region).toEqual(["USA"]);
    const only = [{ variable: "Population", region: "CHN" }];
    const none = await ask([...only, { variable: "Trade", region: "World" }], "Show Trade in China");
    expect(none.reply.kind).not.toBe("result");
  });
  it("shows every scenario named and says which one is missing", async () => {
    const both = [{ scenario: "PR_CurPol_CP" }, { scenario: "PR_Baseline" }];
    const text = "Compare NDC and current policies for solar electricity in India";
    expect((await ask(both, text)).filters?.scenario?.sort()).toEqual(["PR_CurPol_CP", "PR_NDC_CP"]);
    expect((await ask([], text)).reply.text).toContain("There is no “current policies” scenario");
  });
  it("adds several regions to the ones shown", async () => {
    const more = ["DEU", "FRA"].map((region) => ({ region }));
    expect((await ask(more, start, "add Germany and France")).filters?.region).toEqual(["IND", "DEU", "FRA"]);
    expect((await ask(more, start, "compare Germany and France")).filters?.region).toEqual(["DEU", "FRA"]);
  });
  it("reads a part of the result as another variable", async () => {
    const total = { variable: "Secondary Energy|Electricity" };
    expect((await ask([total], "Show electricity generation in India", "how much of that is solar?")).filters?.variable).toEqual([solar]);
  });
  it("says when an average, total or share is not calculated", () => {
    expect(notComputed("Average carbon price in 2030", ["Price|Carbon"])).toContain("average");
    expect(notComputed("Cumulative CO2 emissions of China", ["Emissions|CO2"])).toContain("cumulative");
    expect(notComputed("Renewables share in Germany", ["Secondary Energy"])).toContain("share");
    expect(notComputed("How much does it drop in percent between 2030 and 2050?", ["Emissions|CO2"])).toBeUndefined();
    expect(notComputed("CO2 emissions in China", ["Emissions|CO2"])).toBeUndefined();
  });
  it("does not read a longer place name as a shorter one", () => {
    const ids = ["USA", "AFR", "EU", "ZAF"];
    expect(namedPlaces("energy in South America", ids)).toEqual([]);
    expect(namedPlaces("energy in Sub-Saharan Africa", ids)).toEqual([]);
    expect(namedPlaces("energy in South Africa", ids)[0].ids).toEqual(["ZAF"]);
  });
});
