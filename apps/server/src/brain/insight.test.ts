import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ChartBlock, Dimension, Plan, ResultRow } from "../shared/types.ts";
import { buildPlan } from "../turn/analysis.ts";
import { composeInsight, type Ask, type InsightInput } from "./insight.ts";

/** Recorded from the live results service; rows are [model, scenario, variable, region, years]. */
type Recorded = {
  name: string;
  study: string;
  variable: string[];
  region: string[];
  scenario: string[];
  ask: Ask;
  question: string;
  years: string[];
  target?: number;
  assumed?: Dimension[];
  simple?: boolean;
  unit: string;
  rows: [string, string, number, number, Record<string, number>][];
};
const recorded = JSON.parse(
  readFileSync(new URL("./fixtures/live.json", import.meta.url), "utf8"),
) as Recorded[];

function planOf(rows: ResultRow[], scenario = [...new Set(rows.map((r) => r.scenario))]): Plan {
  const pick = (d: Dimension) => [...new Set(rows.map((r) => r[d]!))];
  return buildPlan(
    {
      filters: {
        workspace_code: pick("workspace_code"),
        variable: pick("variable"),
        region: pick("region"),
        modelName: pick("modelName"),
        scenario,
      },
      years: [],
      goal: "",
    },
    rows,
  );
}
const rowsOf = (c: Recorded): ResultRow[] =>
  c.rows.map(([modelName, scenario, v, r, years]) => ({
    modelName,
    scenario,
    variable: c.variable[v],
    region: c.region[r],
    unit: c.unit,
    workspace_code: c.study,
    years,
  }));
const inputOf = (c: Recorded): InsightInput => ({
  plan: planOf(rowsOf(c), c.scenario),
  ask: c.ask,
  question: c.question,
  years: c.years,
  target: c.target,
  simple: c.simple,
  assumed: c.assumed ?? ["modelName", "scenario"],
  alternatives: { region: ["IND", "World", "EU", "FRA"], scenario: ["PR_Baseline"] },
});
const live = (name: string) => {
  const c = recorded.find((r) => r.name === name)!;
  return { c, answer: composeInsight(inputOf(c)) };
};
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;

/** Deliberately a different way to a median than the engine's. */
function middle(values: number[]) {
  const below = (v: number) => values.filter((x) => x < v).length;
  const upTo = (v: number) => values.filter((x) => x <= v).length;
  const half = values.length / 2;
  const central = values.filter((v) => below(v) <= half && upTo(v) >= half);
  return (Math.min(...central) + Math.max(...central)) / 2;
}
const valuesIn = (c: Recorded, scenario: string, year: string, variable = 0, region = 0) =>
  c.rows
    .filter((r) => r[1] === scenario && r[2] === variable && r[3] === region)
    .flatMap((r) => (year in r[4] ? [{ model: r[0], value: r[4][year], years: r[4] }] : []));

const codes = /\||PR_|_CP\b|_EI\b|NDC_|NZE_|WWH\d|undefined|NaN|Infinity|null|[-−]0(?![.\d])/;
function check(input: InsightInput, name = "") {
  const a = composeInsight(input);
  const said = [a.headline, a.text, ...a.notes, ...a.followups.map((f) => f.label + f.text)];
  for (const text of said) expect(text, name).not.toMatch(codes);
  expect(words(a.headline), `${name}: ${a.headline}`).toBeLessThanOrEqual(25);
  expect(words(a.text), `${name}: ${a.text}`).toBeLessThanOrEqual(70);
  expect(a.headline).toMatch(/^[A-Z“].*[^.]\.$/);
  expect(`${a.headline} ${a.text}`).not.toMatch(/\b(will|likely|expected)\b|—|!| {2}|\.\.| ,|\(\)/);
  expect(a.text.match(/\[1\]/g) ?? [], `${name}: ${a.text}`).toHaveLength(a.sources.length);
  for (const block of a.blocks) {
    if (block.type === "chart") {
      expect(block.series.length).toBeGreaterThan(0);
      expect(block.series.length).toBeLessThanOrEqual(block.kind === "line" ? 8 : 40);
      expect(block.series.filter((s) => s.emphasis)).toHaveLength(1);
      expect(new Set(block.series.map((s) => s.id)).size).toBe(block.series.length);
      for (const s of [...block.series, ...(block.bands ?? []).map((b) => ({ values: b.low }))]) {
        expect(s.values).toHaveLength(block.years.length);
        for (const v of s.values) expect(v === null || Number.isFinite(v)).toBe(true);
      }
      expect(`${block.title} ${block.caption}`).not.toMatch(codes);
    }
    if (block.type === "table")
      for (const row of block.rows) expect(row).toHaveLength(block.columns.length);
    if (block.type === "stats") expect(block.items.length).toBeLessThanOrEqual(3);
  }
  return a;
}

describe("recorded live results", () => {
  it("covers every ask", () => {
    expect(recorded.length).toBeGreaterThanOrEqual(30);
    expect(new Set(recorded.map((c) => c.ask)).size).toBe(8);
  });

  it.each(recorded.map((c) => [c.name, c] as const))("%s keeps the house rules", (name, c) => {
    const a = check(inputOf(c), name);
    expect(a.scope.map((s) => s.key)).toEqual([
      "workspace_code",
      "variable",
      "region",
      "modelName",
      "scenario",
      "years",
    ]);
    expect(a.followups.length).toBeGreaterThanOrEqual(2);
    expect(a.sources[0].path).toMatch(/^\/results\//);
  });

  it.each(recorded.map((c) => [c.name, c] as const))(
    "%s answers every other ask too",
    (name, c) => {
      for (const ask of [
        "trend",
        "value",
        "highest",
        "lowest",
        "compare",
        "when",
        "agreement",
        "overview",
      ] as const)
        for (const years of [[], ["2033"], ["2050"], ["2030", "2040"]])
          check({ ...inputOf(c), ask, years, target: undefined }, `${name} ${ask} ${years}`);
    },
  );

  it("names the model with the highest value, the runner-up and the lead", () => {
    const { c, answer } = live("solar-eu-highest-2050");
    const ranked = valuesIn(c, "PR_CurPol_CP", "2050").sort((a, b) => b.value - a.value);
    expect(ranked[0].model).toBe("ices");
    expect(answer.headline).toMatch(
      /^ICES gives the highest solar electricity generation in the EU/,
    );
    expect(answer.headline).toContain(`${ranked[0].value.toFixed(0)} EJ`);
    expect(answer.text).toContain(`TIAM with ${ranked[1].value.toFixed(1)} EJ`);
    expect(answer.text).toContain(`${(ranked[0].value / ranked[1].value).toFixed(1)} times`);
    expect(answer.text).toContain(`${middle(ranked.map((r) => r.value)).toFixed(1)} EJ`);
    const chart = answer.blocks[0] as ChartBlock;
    expect(chart.kind).toBe("bar");
    expect(chart.series.map((s) => s.values[0])).toEqual(
      ranked.map((r) => Number(r.value.toPrecision(5))),
    );
  });

  it("computes the change of the median and each model's own change", () => {
    const { c, answer } = live("co2-eu-trend");
    const end = valuesIn(c, "PR_WWH_CP", "2050").filter((r) => "2020" in r.years);
    const [from, to] = [middle(end.map((r) => r.years["2020"])), middle(end.map((r) => r.value))];
    expect(answer.headline).toContain(`fall by about ${Math.round((1 - to / from) * 100)}%`);
    expect(answer.text).toContain(
      `from ${(from / 1000).toFixed(1)} to ${(to / 1000).toFixed(1)} billion tonnes`,
    );
    const falls = end.map((r) => 100 - (r.value / r.years["2020"]) * 100).sort((a, b) => a - b);
    expect(answer.text).toContain(`by ${Math.round(falls.at(-1)!)}%`);
    expect(answer.text).toContain(`least, by ${Math.round(falls[0])}%`);
  });

  it("compares scenarios over the models both have", () => {
    const { c, answer } = live("co2-scenarios-world");
    const [a, b] = ["PR_CurPol_CP", "PR_NDC_CP"].map((s) =>
      middle(valuesIn(c, s, "2050").map((r) => r.value)),
    );
    expect(b).toBeLessThan(a);
    expect(answer.headline).toContain(`about ${Math.round((1 - b / a) * 100)}% lower under NDC`);
  });

  it("uses the nearest published year and says which years exist", () => {
    const { c, answer } = live("co2-eu-value-2033");
    expect(answer.text).toContain("published for 2030 and 2035 but not 2033");
    const value = middle(valuesIn(c, "PR_WWH_CP", "2035").map((r) => r.value));
    expect(answer.headline).toContain(`${(value / 1000).toFixed(1)} billion tonnes by 2035`);
  });

  it("says that no model reaches net zero, and how far the closest is", () => {
    const { c, answer } = live("co2-eu-when");
    const last = valuesIn(c, "PR_WWH_CP", "2050").sort((a, b) => a.value - b.value);
    expect(last.every((r) => r.value > 0)).toBe(true);
    expect(answer.headline).toMatch(/^None of the six models reaches net zero/);
    expect(answer.text).toContain(`GCAM, still emits ${(last[0].value / 1000).toFixed(2)} billion`);
  });

  it("charts only the range asked for", () => {
    const { answer } = live("final-energy-range");
    const chart = answer.blocks.find((b) => b.type === "chart") as ChartBlock;
    expect([chart.years[0], chart.years.at(-1)]).toEqual([2030, 2050]);
  });
});

const row = (
  modelName: string,
  years: Record<string, number | null>,
  extra: Partial<ResultRow> = {},
): ResultRow => ({
  modelName,
  scenario: "PR_CurPol_CP",
  region: "EU",
  variable: "Emissions|CO2",
  unit: "Mt CO2/yr",
  workspace_code: "world-headed",
  years,
  ...extra,
});
const ask = (rows: ResultRow[], what: Ask, more: Partial<InsightInput> = {}) =>
  check({
    plan: planOf(rows),
    ask: what,
    question: "",
    assumed: ["modelName", "scenario"],
    years: [],
    ...more,
  });

describe("edge cases", () => {
  it("gives no percentage across a change of sign", () => {
    const a = ask([row("gcam", { 2020: 3000, 2030: 1500, 2050: -200 })], "trend");
    expect(a.headline).toContain("fall below zero");
    expect(a.headline).not.toContain("%");
  });

  it("gives the interval of a crossing, never an interpolated year", () => {
    const rows = [
      row("gcam", { 2020: 3000, 2045: 100, 2050: -100 }),
      row("muse", { 2020: 3000, 2045: 900, 2050: 500 }),
    ];
    const a = ask(rows, "when");
    expect(a.headline).toMatch(/Only one of two models, GCAM, .*between 2045 and 2050/);
    expect(a.text).toContain("MUSE does not, and still emits 0.5 billion tonnes in 2050");
  });

  it("names a level that is reached exactly in a published year", () => {
    const a = ask([row("gcam", { 2020: 300, 2040: 0, 2050: 0 })], "when");
    expect(a.headline).toContain("reaches net zero CO2 emissions in the EU in 2040");
  });

  it("describes growth from near zero without a percentage", () => {
    const solar = { variable: "Secondary Energy|Electricity|Solar", unit: "EJ/yr" };
    const a = ask([row("gcam", { 2020: 0.001, 2050: 5 }, solar)], "trend");
    expect(a.headline).toContain("grows from almost nothing to 5 EJ");
  });

  it("survives one point, one year, zeros and nulls", () => {
    for (const what of [
      "trend",
      "value",
      "highest",
      "lowest",
      "compare",
      "when",
      "agreement",
      "overview",
    ] as const) {
      ask([row("gcam", { 2030: 5 })], what);
      ask([row("gcam", { 2030: 5 }), row("muse", { 2030: 5 })], what);
      ask([row("gcam", { 2020: 0, 2050: 0 }), row("muse", { 2020: 0, 2050: 0 })], what);
      ask([row("gcam", { 2020: null, 2050: 4 }), row("muse", { 2020: 3, 2050: null })], what);
      ask([row("gcam", { 2020: -5, 2050: -9 }), row("muse", { 2020: -5, 2050: 9 })], what);
    }
  });

  it("leaves out a model without the base year, and says so", () => {
    const rows = [
      row("gcam", { 2020: 100, 2050: 50 }),
      row("muse", { 2020: 200, 2050: 100 }),
      row("tiam", { 2020: 300, 2050: 150 }),
      row("ices", { 2020: 100, 2050: 50 }),
      row("e3me", { 2050: 900 }),
    ];
    const a = ask(rows, "trend");
    expect(a.headline).toContain("fall by about half");
    expect(a.notes.join(" ")).toMatch(/Left out.*2020 and 2050: E3ME/);
  });

  it("says when models disagree on the direction", () => {
    const rows = [
      row("gcam", { 2020: 100, 2050: 50 }),
      row("muse", { 2020: 100, 2050: 60 }),
      row("tiam", { 2020: 100, 2050: 150 }),
      row("ices", { 2020: 100, 2050: 170 }),
    ];
    expect(ask(rows, "trend").headline).toMatch(/^Models disagree on whether CO2 emissions/);
    expect(ask(rows, "agreement").headline).toMatch(/do not agree on the direction/);
  });

  it("reports percentages in points", () => {
    const rate = { variable: "Unemployment|Rate", unit: "%" };
    const a = ask([row("nemesis", { 2020: 7, 2050: 5 }, rate)], "trend");
    expect(a.headline).toContain("falls by about 2 percentage points");
  });

  it("keeps 24 series to at most eight lines", () => {
    const scenarios = ["PR_Baseline", "PR_CurPol_CP", "PR_NDC_CP"];
    const rows = scenarios.flatMap((scenario, i) =>
      Array.from({ length: 8 }, (_, m) =>
        row(`model ${m}`, { 2020: 100 + m, 2050: 40 + 10 * i + m }, { scenario }),
      ),
    );
    const chart = ask(rows, "trend").blocks.find((b) => b.type === "chart") as ChartBlock;
    expect(chart.series).toHaveLength(3);
    expect(chart.bands).toHaveLength(3);
    expect(chart.bands![0].high.at(-1)).toBe(47);
  });

  it("ranks regions without the world total", () => {
    const rows = ["World", "CHN", "IND"].map((region, i) =>
      row("gcam", { 2020: 9000 / (i + 1), 2050: 9000 / (i + 1) }, { region }),
    );
    const a = ask(rows, "highest", { question: "Which country emits most?" });
    expect(a.headline).toMatch(/^China has the highest CO2 emissions/);
    expect(a.notes.join(" ")).toContain("world total");
  });

  it("gives the range with a median, also when models agree", () => {
    const people = { variable: "Population", unit: "million" };
    const rows = [9330, 9380, 9410].map((v, i) => row(`m${i}`, { 2020: 7700, 2050: v }, people));
    expect(ask(rows, "value").text).toContain("from 9.33 to 9.41 billion people");
    expect(ask(rows, "trend").text).toContain("from 9.33 to 9.41 billion people");
  });

  it("merges a region published under two codes", () => {
    const rows = [
      row("gcam", { 2020: 10, 2050: 20 }, { region: "IND" }),
      row("muse", { 2020: 10, 2050: 30 }, { region: "India" }),
    ];
    expect(ask(rows, "value").headline).toContain("between 20 and 30 million tonnes");
  });

  it("puts a notice first and marks what was assumed", () => {
    const rows = [row("gcam", { 2020: 10, 2050: 20 })];
    const a = ask(rows, "trend", { notice: "Germany is not in that study, so this is the EU." });
    expect(a.text).toMatch(/^Germany is not in that study/);
    expect(a.scope.find((s) => s.key === "modelName")?.assumed).toBe(true);
    expect(a.scope.find((s) => s.key === "region")?.assumed).toBe(false);
  });

  it("does not change its input", () => {
    const input = inputOf(recorded[0]);
    const before = JSON.stringify(input);
    composeInsight(input);
    expect(JSON.stringify(input)).toBe(before);
  });
});
