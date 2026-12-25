import { describe, expect, it } from "vitest";
import type { Dimension, Plan, ResultRow } from "../shared/types.ts";
import { buildPlan } from "../turn/analysis.ts";
import { levels, perHead } from "./again.ts";
import { howMany, tidy, topPlaces } from "./data.ts";
import { composeInsight, type Ask } from "./insight.ts";
import type { Request } from "./understand.ts";
import { alike, candidatePaths, changeAsked, mixOf, pairOf, restore, shareOf, wholeOf } from "./variables.ts";

const row = (modelName: string, years: Record<string, number>, over: Partial<ResultRow> = {}): ResultRow => ({
  workspace_code: "world-headed",
  modelName,
  scenario: "PR_CurPol_CP",
  region: "EU",
  variable: "Secondary Energy|Electricity",
  unit: "EJ/yr",
  years,
  ...over,
});
function planOf(rows: ResultRow[]): Plan {
  const pick = (d: Dimension) => [...new Set(rows.map((r) => r[d]!))];
  return buildPlan({ filters: { workspace_code: pick("workspace_code"), variable: pick("variable"), region: pick("region"), modelName: pick("modelName"), scenario: pick("scenario") }, years: [], goal: "" }, rows);
}
const answer = (rows: ResultRow[], ask: Ask, question: string, years: string[] = [], models?: string[]) =>
  composeInsight({ plan: planOf(rows), ask, question, years, assumed: ["modelName", "scenario"], alternatives: models ? { modelName: models } : {} });

describe("rankings of countries", () => {
  const co2 = (region: string, values: Record<string, number>) => Object.entries(values).map(([m, v]) => row(m, { "2050": v }, { region, variable: "Emissions|CO2", unit: "Mt CO2/yr" }));
  const rows = [
    ...co2("CHN", { e3me: 7400, gcam: 8000, gemini_e3: 9900, muse: 8100 }),
    ...co2("IND", { e3me: 7500, gcam: 6000, gemini_e3: 6700, muse: 2300 }),
    ...co2("USA", { e3me: 3900, gcam: 3800, gemini_e3: 4500, muse: 2000 }),
    ...co2("SAU", { e3me: 9000 }),
  ];
  it("does not let a country one model reports decide which models count", () => {
    const top = topPlaces(rows, "PR_CurPol_CP", "2050", false, 6);
    expect([...new Set(top.rows.map((r) => r.region))]).toEqual(["CHN", "IND", "USA"]);
    expect(top.beyond).toBe("Saudi Arabia comes out higher still, but fewer than 2 models report it.");
    expect(answer(top.rows, "highest", "Which country emits the most CO2 in 2050?", ["2050"]).headline).toMatch(/^China has the highest CO2 emissions in 2050/);
  });
  it("shows ten when ten are asked, and no more", () => {
    const many = "AUT BEL BGR HRV CZE DNK FIN FRA DEU GRC HUN IRL".split(" ").flatMap((r, i) => co2(r, { gcam: 100 - i, muse: 100 - i }));
    const shown = (question: string) => new Set(topPlaces(many, "PR_CurPol_CP", "2050", false, howMany(question) ?? 6).rows.map((r) => r.region)).size;
    expect(["Top 10 emitters", "the ten biggest emitters", "Top 5 emitters", "Top 40 emitters", "Who emits the most?"].map(shown)).toEqual([10, 10, 5, 10, 6]);
  });
  it("uses one model for all when that is what covers them", () => {
    const some = [...co2("DEU", { e3me: 1, ices: 19 }), ...co2("CHN", { e3me: 6 }), ...co2("FRA", { e3me: 0.5, ices: 0.4 })];
    const top = topPlaces(some, "PR_CurPol_CP", "2050", false, 6);
    expect(top.rows.map((r) => `${r.region} ${r.modelName}`)).toEqual(["CHN e3me", "DEU e3me", "FRA e3me"]);
  });
  it("counts a model once when a country has two codes", () => {
    const twice = [...rows, ...co2("India", { gcam: 6000 })];
    expect(topPlaces(twice, "PR_CurPol_CP", "2050", false, 6).rows.filter((r) => r.modelName === "gcam" && /IND/i.test(r.region))).toHaveLength(1);
  });
});

describe("what a question is about", () => {
  const power = ["Solar", "Wind", "Coal", "Gas", "Hydro", "Biomass", "Nuclear"].map((s) => `Secondary Energy|Electricity|${s}`);
  const available = ["Secondary Energy|Electricity", ...power, "Primary Energy", "Primary Energy|Coal", "Final Energy", "Final Energy|Electricity", "Emissions|CO2", "GDP|PPP"];
  it("finds the two sides of a comparison", () => {
    expect(pairOf("When does solar overtake wind in the EU?")).toHaveLength(2);
    expect(pairOf("Solar versus nuclear in the EU in 2050")).toHaveLength(2);
    expect(pairOf("Compare transport and industry CO2 emissions in the EU")).toHaveLength(2);
    expect(pairOf("Compare GDP and population in India")).toHaveLength(2);
    for (const same of ["Compare China and India on CO2 emissions", "GEMINI-E3 versus GCAM on the carbon price in the EU", "Compare current policies and NDC pledges for the carbon price", "How do CO2 emissions change?"])
      expect(pairOf(same), same).toBeUndefined();
    expect(alike(["Secondary Energy|Electricity|Solar", "Primary Energy|Coal"], available, "When does solar overtake coal?")).toEqual(power.filter((v) => /Solar|Coal/.test(v)));
  });
  it("finds the part and the whole of a share", () => {
    expect(shareOf("What share of EU electricity comes from solar in 2050?", "", available)).toEqual(["Secondary Energy|Electricity", "Secondary Energy|Electricity|Solar"]);
    expect(shareOf("How much of final energy in the EU is electricity?", "", available)).toEqual(["Final Energy", "Final Energy|Electricity"]);
    expect(shareOf("What share of electricity is renewable?", "", available)).toEqual(["Secondary Energy|Electricity", ...["Wind", "Solar", "Hydro", "Biomass"].map((s) => `Secondary Energy|Electricity|${s}`)]);
    expect(shareOf("Solar power in the EU", "", available)).toBeUndefined();
    expect(mixOf("Which source gives the most electricity in the EU in 2040?", available)?.length).toBeGreaterThan(5);
  });
  it("keeps words that change what is measured", () => {
    expect(restore("solar capacity", "Solar capacity additions in the EU")).toBe("solar capacity additions");
    expect(restore("CO2 emissions", "When do greenhouse gas emissions reach net zero?")).toBe("greenhouse gas emissions");
    expect(restore("CO2 emissions", "CO2 emissions in Greece")).toBe("CO2 emissions");
  });
  it("reads a year among the models, and sectors among the scenarios, as what they are", () => {
    const base: Request = { act: "data", ask: "highest", topic: "coal use", places: [], models: ["2030"], scenarios: ["transport"], years: [], by: "model", confidence: 1 };
    expect(tidy(base, "Which countries use the most coal in 2030?")).toMatchObject({ models: [], years: ["2030"], scenarios: [] });
  });
});

describe("what is said about the models", () => {
  it("names both when two models are far apart", () => {
    const a = answer([row("e3me", { "2020": 0.21, "2050": 0.27 }), row("ices", { "2020": 0.063, "2050": 0.53 })], "trend", "Electricity in Greece");
    expect(a.headline).toMatch(/29% in E3ME but .* in ICES/);
  });
  it("calls a model the only one of the study, and only when it is", () => {
    const rows = [row("gcam", { "2020": 1, "2050": 2 })];
    expect(answer(rows, "trend", "x", [], ["gcam"]).text).toContain("the only model in this study that covers this");
    expect(answer(rows, "trend", "x", [], ["gcam", "muse"]).text).not.toContain("only model");
  });
  it("looks past 2050 for a peak in the models that run on", () => {
    const people = (m: string, years: Record<string, number>) => row(m, years, { variable: "Population", unit: "million", region: "World" });
    const a = answer([people("gcam", { "2020": 7700, "2050": 9300, "2070": 9700, "2100": 9200 }), people("muse", { "2020": 7700, "2050": 9300, "2070": 9700, "2100": 9200 }), people("ices", { "2020": 7700, "2050": 9400 })], "when", "When does world population peak?");
    expect(a.headline).toMatch(/peaks around 2070/);
    expect(a.text).toContain("One more model stops before then");
  });
  it("starts at 2020 when only an end was named", () => {
    const rows = [row("gcam", { "2005": 1, "2020": 4, "2050": 8 }), row("muse", { "2005": 1, "2020": 4, "2050": 8 })];
    const years = Array.from({ length: 51 }, (_, i) => String(2000 + i));
    expect(answer(rows, "trend", "Electricity until 2050", years).headline).toContain("between 2020 and 2050");
    expect(answer(rows, "trend", "Electricity from 2000 to 2050", years).headline).toContain("between 2005 and 2050");
  });
  it("gives a share in percent", () => {
    const solar = { variable: "Secondary Energy|Electricity|Solar" };
    const a = answer([row("gcam", { "2020": 10, "2050": 20 }), row("gcam", { "2020": 0.5, "2050": 5 }, solar), row("muse", { "2020": 10, "2050": 10 }), row("muse", { "2020": 0.5, "2050": 1 }, solar)], "value", "What share of electricity is solar in 2050?", ["2050"]);
    expect(a.headline).toMatch(/^Solar makes up about 18% of electricity generation in the EU in 2050/);
    expect(a.text).toContain("from 10% (MUSE) to 25% (GCAM)");
  });
});

describe("candidatePaths", () => {
  it("does not read the gas in F-gas as a fuel", () => {
    expect(candidatePaths("F-gas emissions")).toContain("Emissions|F-Gases");
    expect(candidatePaths("natural gas emissions")[0]).toContain("Electricity");
  });
});

describe("sums after an answer", () => {
  it("counts a place with two codes once, with the models of both", () => {
    const rows = [row("gcam", { 2050: 4000 }, { region: "CHN", unit: "Mt CO2/yr" }), row("muse", { 2050: 6000 }, { region: "China", unit: "Mt CO2/yr" })];
    const people = [row("gcam", { 2050: 1000 }, { region: "CHN", variable: "Population", unit: "million" })];
    expect(perHead(rows, people, ["CHN", "China"], "2050")?.figures).toEqual([{ of: "CHN", value: 5, models: 2 }]);
    expect(levels(rows, "region", "2050")).toEqual([{ of: "CHN", value: 5000, models: 2 }]);
  });
});

describe("the question behind the reading", () => {
  const asked = (over: Partial<Request>) => ({ act: "data", topic: "CO2 emissions", places: [], models: [], scenarios: [], years: [], ...over }) as Request;
  it("puts a model named as a scenario back, and reads one scenario in pledges with long-term targets", () => {
    expect(tidy(asked({ scenarios: ["E3ME"] }), "Does E3ME expect EU emissions to fall?")).toMatchObject({ models: ["E3ME"], scenarios: [] });
    expect(tidy(asked({ scenarios: ["NDC pledges", "long-term targets"] }), "Net zero in China under NDC pledges with long-term targets").scenarios).toEqual(["long-term targets"]);
    expect(tidy(asked({}), "Global warming in 2100 under current policies").topic).toBe("global mean temperature");
  });
  it("ranks countries by the models that tell them apart when most report only the region", () => {
    const at = (m: string, region: string, v: number) => row(m, { 2030: v }, { region });
    const eu = ["DEU", "SWE", "CZE", "POL", "ESP", "ITA"];
    const rows = [...["CHN", "IND", "USA"].flatMap((r) => ["e3me", "gcam", "muse", "tiam"].map((m) => at(m, r, 1))), ...eu.map((r, i) => at("e3me", r, 40 + i))];
    expect(topPlaces(rows, "PR_CurPol_CP", "2030", false, 3).rows.map((r) => r.region)).toEqual(["ITA", "ESP", "POL"]);
  });
});

describe("two models that move apart", () => {
  const plan = (rows: ResultRow[]) => buildPlan({ filters: { workspace_code: ["world-headed"], variable: ["Emissions|CO2"], region: ["CHN"], modelName: ["gcam", "muse"], scenario: ["PR_CurPol_CP"] }, years: [], goal: "" }, rows);
  const told = (a: number, b: number) =>
    composeInsight({ plan: plan([row("gcam", { 2020: 100, 2050: a }, { region: "CHN", variable: "Emissions|CO2", unit: "Mt CO2/yr" }), row("muse", { 2020: 100, 2050: b }, { region: "CHN", variable: "Emissions|CO2", unit: "Mt CO2/yr" })]), ask: "trend", question: "CO2 emissions in China", assumed: ["modelName", "scenario"], years: [] }).headline;
  it("does not give a middle that neither of them has", () => {
    expect(told(72, 101)).toMatch(/fall by about 28% in GCAM but stay roughly level in MUSE/);
    expect(told(106, 125)).toMatch(/rise by 6 to 25%/);
  });
});

describe("change and shares between countries", () => {
  const co2 = (region: string, from: number, to: number) => ["gcam", "muse", "e3me"].map((m) => row(m, { "2020": from, "2050": to }, { region, variable: "Emissions|CO2", unit: "Mt CO2/yr" }));
  const rows = [...co2("CHN", 10800, 8100), ...co2("IND", 2500, 6400), ...co2("USA", 4800, 3800), ...co2("JPN", 1000, 500)];
  it("ranks a cut by the change, not by the level", () => {
    const question = "Which country cuts CO2 emissions the most by 2050?";
    expect(changeAsked(question)).toEqual({ down: true, percent: false });
    const top = topPlaces(rows, "PR_CurPol_CP", "2050", true, 6, changeAsked(question));
    expect(top.standing.map((s) => s.region)).toEqual(["CHN", "USA", "JPN", "IND"]);
    const reply = answer(top.rows, "highest", question, ["2050"]);
    expect(reply.headline).toMatch(/fall most in China between 2020 and 2050: by 2.7 billion tonnes/);
    expect(reply.text).toMatch(/In percent, Japan changes most of the four shown, by 50%/);
  });
  it("ranks growth the other way round, and by percent when asked how fast", () => {
    expect(topPlaces(rows, "PR_CurPol_CP", "2050", false, 6, changeAsked("Which country grows its emissions the most?")).standing[0].region).toBe("IND");
    expect(topPlaces(rows, "PR_CurPol_CP", "2050", true, 6, changeAsked("Which country cuts CO2 the fastest?")).standing[0].region).toBe("JPN");
    expect(changeAsked("Which country emits the most CO2?")).toBeUndefined();
  });
  it("gives a country as a share of the world inside each model", () => {
    const world = ["gcam", "muse", "e3me"].map((m) => row(m, { "2020": 36000, "2050": 32400 }, { region: "World", variable: "Emissions|CO2", unit: "Mt CO2/yr" }));
    const reply = answer([...world, ...co2("CHN", 10800, 8100)], "trend", "What share of global CO2 emissions comes from China?");
    expect(reply.headline).toMatch(/^China makes up about 25% of global CO2 emissions in 2050/);
    expect(wholeOf("What share of global CO2 emissions comes from transport?")).toBeUndefined();
  });
});
