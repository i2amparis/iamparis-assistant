import { describe, expect, it } from "vitest";
import type { Conversation, Filters, Reply, ResultRow } from "../shared/types.ts";
import { cleanResults } from "../tools/clean.ts";
import type { Results } from "../tools/results.ts";
import { answerTurn } from "./answer.ts";

/* Whole turns on what is measured and what is calculated, without a model. */

const path = (a: number, b: number) => Object.fromEntries([2015, 2020, 2025, 2030, 2035, 2040, 2045, 2050].map((y) => [y, a + ((b - a) * (y - 2020)) / 30]));
const rows: ResultRow[] = ["EU", "CHN"].flatMap((region, i) =>
  ["gcam", "e3me", "muse"].flatMap((modelName, m) => {
    const row = (variable: string, unit: string, years: ResultRow["years"]) => ({ workspace_code: "world-headed", modelName, scenario: "PR_CurPol_CP", region, variable, unit, years });
    const co2 = path(3000 * (i + 1), i && !m ? 5400 : 1500 * (i + 1) * (m + 1));
    // As in the source: one impossible value, and a name with a stray space.
    if (region === "CHN" && modelName === "gcam") co2[2030] = -100;
    return [row(m ? "Emissions|CO2" : "Emissions|CO2 ", "Mt CO2/yr", co2), row("Primary Energy", "EJ/yr", path(60, 50)), row("Price|Carbon", "US$2010/t CO2", path(5, 100))];
  }),
);
const fields = ["workspace_code", "variable", "region", "modelName", "scenario"] as const;
const held = (f: Filters) => rows.filter((r) => fields.every((k) => !f[k] || f[k].includes(String(r[k]))));
const raw: Results = {
  distinct: async (d, f) => [...new Set(held(f).map((r) => String(r[d])))].sort(),
  rows: async (f) => structuredClone(held(f)),
};
const conversation = (): Conversation => ({ id: "test", title: "Test", messages: [] });
async function say(c: Conversation, text: string): Promise<Reply> {
  const reply = await answerTurn(c, { text, context: { path: "/" } }, { api: cleanResults(raw) });
  c.messages.push({ id: `${c.messages.length}`, role: "user", text }, { id: `${c.messages.length + 1}`, role: "assistant", text: reply.text, reply });
  return reply;
}

describe("calculations in a turn", () => {
  it("adds up instead of giving the change, and goes on with it for another place", async () => {
    const c = conversation();
    const eu = await say(c, "Total CO2 emitted by the EU between 2020 and 2050");
    expect(eu.headline).toBe("CO2 emissions in the EU add up to about 90 billion tonnes between 2020 and 2050 under current policies.");
    expect(eu.text).toMatch(/three models.*interpolated/);
    expect(eu.blocks!.some((b) => b.type === "chart")).toBe(true);
    const china = await say(c, "and in China?");
    expect(china.headline).toMatch(/^CO2 emissions in China add up to about 180 billion tonnes between 2020 and 2050/);
    // Another question ends it.
    expect((await say(c, "CO2 emissions in the EU in 2050")).headline).not.toMatch(/add up/);
  });
  it("averages a period and states one that nobody named", async () => {
    expect((await say(conversation(), "average CO2 emissions in the EU between 2030 and 2050")).headline).toMatch(/average about .* a year between 2030 and 2050/);
    expect((await say(conversation(), "average annual growth rate of EU CO2 emissions")).text).toContain("No period was named, so this is for 2020 to 2050.");
  });
  it("says first what cannot be calculated", async () => {
    expect((await say(conversation(), "cumulative carbon price in the EU from 2020 to 2050")).headline).toMatch(/cannot be added up/);
    expect((await say(conversation(), "standard deviation of EU CO2 emissions in 2050")).headline).toMatch(/^A standard deviation cannot be calculated here/);
  });
});

describe("the quantity that was asked", () => {
  it("says first that it is not published, and names the nearest", async () => {
    const reply = await say(conversation(), "energy production in the EU");
    expect(reply.headline).toMatch(/^There are no published results here on energy production for the EU; the nearest is primary energy/);
    expect(reply.filters!.variable).toEqual(["Primary Energy"]);
  });
  it("does not give emissions for CO2 that is stored", async () => {
    const reply = await say(conversation(), "How much CO2 is stored in the EU in 2050?");
    expect(reply.filters?.variable ?? []).not.toContain("Emissions|CO2");
  });
});

describe("the source", () => {
  it("keeps the model whose variable name has a stray space", async () => {
    expect((await say(conversation(), "CO2 emissions in the EU in 2050")).filters!.modelName).toHaveLength(3);
  });
  it("leaves an impossible value out and says so", async () => {
    const reply = await say(conversation(), "Total CO2 emitted by China between 2020 and 2050");
    expect(reply.notes!.join(" ")).toMatch(/GCAM gives −100 million tonnes.* for 2030.*looks like an error in the source and is left out/);
    const year = await say(conversation(), "CO2 emissions in China in 2030 in GCAM");
    expect(`${year.headline} ${year.text}`).toMatch(/looks like an error in the source/);
    expect(year.headline).not.toContain("−100");
  });
});
