import { describe, expect, it } from "vitest";
import type { Conversation, Filters, ResultRow } from "../shared/types.ts";
import { canAdd, goalVerdict, nearestYear, rankHeads, wholeOf } from "./again.ts";
import { answerTurn } from "./answer.ts";
import { pageAsked } from "./pages.ts";
import { smallTalk } from "./talk.ts";

const row = (modelName: string, years: Record<string, number>, more: Partial<ResultRow> = {}) => ({ workspace_code: "world-headed", scenario: "PR_CurPol_CP", region: "World", variable: "Temperature|Global Mean", unit: "°C", modelName, years, ...more }) as ResultRow;
const warming = [row("E3ME", { "2020": 1.2, "2050": 1.83 }), row("GEMINI-E3", { "2050": 1.81 }), row("GCAM", { "2050": 1.82, "2100": 2.92 }), row("MUSE", { "2050": 1.79, "2100": 2.42 })];
const verdict = (q: string, rows = warming, by?: string) => goalVerdict(q, rows, " under current policies", by);

describe("a limit on warming", () => {
  it("counts only models that run far enough, and names the others", () => {
    const v = verdict("Will the world pass 2 degrees?")!;
    expect(v.headline).toBe("Yes: both models that run to 2100 pass 2 °C under current policies.");
    expect(v.text).toContain("E3ME and GEMINI-E3 stop in 2050, still below 2 °C, so they do not settle it.");
    expect(verdict("Can we stay below 2 degrees?")!.headline).toMatch(/^No: both models/);
  });
  it("counts a model that stops early when it has already passed", () => {
    const v = verdict("Will warming exceed 1.5 degrees?")!;
    expect(v.headline).toBe("Yes: all 4 models that report temperature pass 1.5 °C under current policies.");
    expect(v.text).not.toContain("stop in");
  });
  it("looks no further than the year asked about", () => expect(verdict("Will warming stay below 2 degrees by 2050?", warming, "2050")!.headline).toBe("Yes, up to 2050: all 4 models stay below 2 °C under current policies."));
  it("has a verdict for 3 degrees too", () => {
    expect(verdict("Will warming exceed 3 degrees?")!.headline).toMatch(/^No, not up to 2100: both models that run to 2100 stay below 3 °C/);
    expect(verdict("Is 3 degrees of warming possible?")!.headline).toMatch(/^No, not up to 2100/);
  });
  it("answers both halves", () => {
    expect(verdict("Will we exceed 1.5 degrees but stay below 2?")!.headline).toBe("No: all 4 models that report temperature pass 1.5 °C, and both models that run to 2100 pass 2 °C under current policies.");
  });
  it("turns with a denial", () => {
    expect(verdict("Is it true that warming will not exceed 2 degrees?")!.headline).toMatch(/^No: both/);
    expect(verdict("Will warming fail to stay below 2 degrees?")!.headline).toMatch(/^Yes: both/);
  });
  it("speaks of one model in the singular", () => {
    const v = verdict("Is it possible to stay below 1.5 degrees?", [warming[2]])!;
    expect(v.headline).toBe("No: the one model that reports temperature passes 1.5 °C under current policies.");
    expect(v.text).toMatch(/^Its highest warming is 2\.9 °C/);
  });
  it("gives no verdict on a year, an amount or a scenario by that name", () => {
    for (const q of ["When will we exceed 2 degrees?", "How much warming do we get in the 2 degrees scenario?", "What is global temperature in 2050?"]) expect(verdict(q)).toBeUndefined();
  });
});

describe("sums", () => {
  it("adds amounts, not prices or temperatures", () => {
    expect(canAdd("Emissions|CO2", "Mt CO2/yr")).toBe(true);
    expect(canAdd("GDP|PPP", "billion US$2010/yr")).toBe(true);
    expect(canAdd("Price|Carbon", "US$2010/t CO2")).toBe(false);
    expect(canAdd("Temperature|Global Mean", "°C")).toBe(false);
  });
  it("knows the place that holds the other", () => {
    expect(wholeOf(["CHN", "World"])).toBe("World");
    expect(wholeOf(["DEU", "EU"])).toBe("EU");
    expect(wholeOf(["CHN", "EU"])).toBeUndefined();
  });
  it("takes the published year nearest to the one asked for", () => {
    expect(nearestYear(warming, "2050")).toEqual({ year: "2050", note: "" });
    expect(nearestYear(warming, "2047").note).toContain("no results for 2047, so this uses 2050");
  });
  it("ranks countries that enough models report and names the rest", () => {
    const { list, few } = rankHeads([{ of: "RUS", value: 13, models: 4 }, { of: "NZL", value: 20, models: 1 }, { of: "KOR", value: 12, models: 3 }], false);
    expect([list.map((x) => x.of), few.map((x) => x.of)]).toEqual([["RUS", "KOR"], ["NZL"]]);
  });
});

/** China and India emit most; per head it is Korea, and Nigeria least. */
const tonnes: Record<string, [number, number]> = { World: [40000, 9000], EU: [2000, 440], CHN: [8000, 1300], IND: [6000, 1600], USA: [4000, 380], KOR: [600, 50], NGA: [160, 400], DEU: [430, 80], FRA: [220, 70] };
const all = (f: Filters): ResultRow[] =>
  Object.entries(tonnes).flatMap(([region, [mt, people]]) =>
    ["gcam", "e3me"].flatMap((m) =>
      ["PR_CurPol_CP", "PR_NDC_CP"].flatMap((s) => {
        const k = (m === "gcam" ? 0.5 : 1) * (s === "PR_NDC_CP" ? 0.8 : 1);
        return [
          row(m, { "2020": mt, "2025": mt, "2050": mt * k }, { region, scenario: s, variable: "Emissions|CO2", unit: "Mt CO2/yr" }),
          row(m, { "2020": 5, "2025": 5, "2050": 10 }, { region, scenario: s, variable: "Price|Carbon", unit: "US$2010/t CO2" }),
          row(m, { "2020": people, "2025": people, "2050": people }, { region, scenario: s, variable: "Population", unit: "million" }),
        ];
      }),
    ),
  ).filter((r) => (["workspace_code", "variable", "region", "modelName", "scenario"] as const).every((k) => !f[k] || f[k]!.includes(r[k]!)));
const talk = async (...said: string[]) => {
  const c: Conversation = { id: "t", title: "", messages: [] };
  let reply;
  for (const text of said) {
    reply = await answerTurn(c, { text } as never, { api: { distinct: async (d, f) => [...new Set(all(f).map((r) => r[d]!))], rows: async (f) => all(f) } });
    c.messages.push({ id: `${c.messages.length}`, role: "user", text }, { id: `${c.messages.length + 1}`, role: "assistant", text: reply.text, reply });
  }
  return reply!;
};

describe("per person, asked outright", () => {
  it("ranks every country, not the largest emitters", async () => {
    const r = await talk("Which country has the highest CO2 emissions per person?");
    expect(r.headline).toMatch(/^South Korea has the highest CO2 emissions per person of 7 countries in 2050: 9 tonnes/);
    expect((await talk("Which country has the lowest CO2 emissions per capita?")).headline).toMatch(/^Nigeria has the lowest/);
    expect((await talk("Which countries have the lowest CO2 emissions per capita in the EU?")).headline).toMatch(/^France has the lowest .* of 2 countries/);
  });
  it("keeps the scenario and the model", async () => {
    expect((await talk("CO2 emissions per person in India under NDC pledges")).headline).toContain("under NDC pledges");
    const one = await talk("CO2 emissions per person in India from GCAM");
    expect(one.headline).toMatch(/come to 1\.9 tonnes .*according to GCAM/);
  });
  it("uses the nearest published year and says so", async () => {
    const r = await talk("CO2 emissions per person in the US in 2023");
    expect(r.headline).toContain("in 2025");
    expect(r.text).toContain("no results for 2023");
  });
});

describe("sums on the last answer", () => {
  it("does not add a part to its whole, or prices", async () => {
    expect((await talk("Compare CO2 emissions in China and the world", "how much is that together")).headline).toMatch(/^The world already includes China/);
    expect((await talk("Compare CO2 emissions in Germany and the EU", "how much is that together")).headline).toMatch(/^The EU already includes Germany/);
    expect((await talk("Compare carbon prices in China and India", "how much is that together")).headline).toMatch(/cannot be added up/);
    expect((await talk("Compare CO2 emissions in China and India", "how much is that together")).headline).toMatch(/^Together/);
  });
  it("leaves a model out after showing it alone", async () => {
    const r = await talk("CO2 emissions in China", "only GCAM", "without GCAM");
    expect(r.filters?.modelName).toEqual(["e3me"]);
  });
});

describe("what a rule catches", () => {
  it("does not take a question about my data, or for datasets, for something else", () => {
    expect(smallTalk("What do you do with my data?")?.headline).toMatch(/keep the messages/);
    expect(smallTalk("What do you do?")).toBeDefined();
    expect(pageAsked("Where can I find datasets?")?.purpose).toMatch(/application library/);
    expect(pageAsked("Where can I find the results?")?.path).toBe("/results");
  });
});
