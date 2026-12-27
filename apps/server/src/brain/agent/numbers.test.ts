import { describe, expect, it, vi } from "vitest";
import type { Filters, ResultRow } from "../../shared/types.ts";
import type { Results } from "../../tools/results.ts";
import type { CompleteJson } from "../llm.ts";
import { numbers, type Choice } from "./numbers.ts";
import { ofCountry, quantityOf } from "./numbers-search.ts";
import { changeWords, inUnit, massWords, shareWords, unitAsked } from "./numbers-words.ts";
import type { AgentInput } from "./types.ts";

const row = (variable: string, region: string, modelName: string, y2020: number, y2050: number, o: Partial<ResultRow> = {}): ResultRow => ({
  workspace_code: "world-headed", variable, region, modelName, scenario: "PR_CurPol_CP", unit: "EJ/yr", years: { "2020": y2020, "2050": y2050 }, ...o,
});
const co2 = { unit: "Mt CO2/yr" };
const rows: ResultRow[] = [
  ...["World", "CHN", "IND"].flatMap((r, i) => ["GCAM", "TIAM", "MUSE"].map((m, j) => row("Emissions|CO2", r, m, [40000, 12000, 2500][i], [20000, 6000, 5000][i] + j * 100, co2))),
  ...["GCAM", "TIAM", "MUSE"].flatMap((m, j) => [
    row("Final Energy", "World", m, 400, 500),
    row("Final Energy|Transportation", "World", m, 100, 200),
    row("Final Energy|Transportation|Hydrogen", "World", m, 0, 10 + 10 * j),
  ]),
];
const match = (r: ResultRow, f: Filters) => Object.entries(f).every(([k, v]) => !v?.length || v.includes(String(r[k as keyof ResultRow])));
const service = (over: Partial<Results> = {}): Results => ({
  distinct: async (d, f) => [...new Set(rows.filter((r) => match(r, f)).map((r) => String(r[d])))],
  rows: async (f) => rows.filter((r) => match(r, f)),
  ...over,
}) as Results;
/** Answers with the quantity named, by its path, whatever its number on the list. */
const says = (path: string | undefined, choice: Partial<Choice> = {}, whole?: string): CompleteJson => async ({ messages }) => {
  const lines = messages[0].content.split("\n").filter((l) => /^\d+\. /.test(l));
  const at = (p?: string) => lines.findIndex((l) => p && l.includes(`[${p.replace(/\|/g, " > ")};`) || (p && l.includes(`[${p.replace(/\|/g, " > ")}]`))) + 1;
  return { text: JSON.stringify({ op: "value", among: "none", fits: path ? "yes" : "no", keep: [], ...choice, pick: [at(path) || 1], whole: at(whole) }), ms: 1 } as never;
};
const run = (question: string, ask: CompleteJson, o: { focus?: never; api?: Results } = {}) =>
  numbers({ question, text: question, focus: o.focus }, { text: question, conversation: { id: "x", messages: [] }, api: o.api ?? service(), ask, trace: [], status: () => undefined, retrieve: async () => [], native: async () => undefined } as unknown as AgentInput);

describe("numbers", () => {
  it("answers a value with the median, a plan, a chart action and a focus", async () => {
    const r = await run("How much CO2 does the world emit in 2050?", says("Emissions|CO2"));
    expect(r.status).toBe("ok");
    expect(r.reply!.reply.headline).toContain("20 billion tonnes");
    expect(r.reply!.reply).toMatchObject({ kind: "result", url: "https://iamparis.eu/analysis", filters: { variable: ["Emissions|CO2"], region: ["World"] } });
    expect(r.reply!.reply.actions![0]).toMatchObject({ type: "chart.apply" });
    expect(r.focus).toMatchObject({ kind: "data", id: "world-headed", years: ["2050"] });
  });
  it("computes a share of a total, model by model", async () => {
    const r = await run("What share of transport energy in the world is hydrogen in 2050?", says("Final Energy|Transportation|Hydrogen", { op: "share" }, "Final Energy|Transportation"));
    // 5, 10 and 15 per cent.
    expect(r.reply!.reply.headline).toContain("about 10%");
    expect(r.reply!.reply.text).toContain("5% to 15%");
  });
  it("computes the share of a country in the world", async () => {
    const r = await run("What share of global CO2 emissions comes from India in 2050?", says("Emissions|CO2", { op: "share" }));
    expect(r.reply!.reply.headline).toContain("about 25%");
  });
  it("gives the change of several places in percent, the largest first", async () => {
    const r = await run("Which changes more in percent between 2020 and 2050, CO2 emissions in China or India?", says("Emissions|CO2", { op: "change", among: "places" }));
    expect(r.reply!.reply.headline).toMatch(/India rise by about 104%.*in China they fall by about 49%/);
  });
  it("converts energy to the unit asked for", async () => {
    const r = await run("Final energy use in the world in 2050 in TWh", says("Final Energy"));
    expect(r.reply!.reply.headline).toContain("139,000 TWh");
    expect(r.reply!.reply.plan!.rows[0].unit).toBe("TWh");
  });
  it("keeps the place that was shown when the question leaves it out", async () => {
    const focus = { kind: "data", id: "world-headed", title: "CO2 emissions in India", topic: "CO2 emissions", places: ["India"], by: "answer" } as never;
    const r = await run("And what about 2050?", says("Emissions|CO2"), { focus });
    expect(r.reply!.reply.filters!.region).toEqual(["IND"]);
  });
  it("says what is not published instead of showing another subject", async () => {
    const none = await run("How many hydrogen balloons fly in the world in 2050?", says(undefined));
    expect(none).toMatchObject({ status: "empty" });
    expect(none.missing![0]).toMatch(/^No published result measures this for the world\. The nearest/);
    const place = await run("CO2 emissions of Mongolia in 2050", says("Emissions|CO2"));
    expect(place.status).toBe("empty");
    expect(place.missing![0]).toContain("Mongolia");
  });
  it("answers without a model, and never rejects but when the reader left", async () => {
    const broken: CompleteJson = async () => { throw new Error("no model"); };
    expect((await run("CO2 emissions in India in 2050", broken)).reply!.reply.filters!.region).toEqual(["IND"]);
    const down = service({ rows: vi.fn(async () => { throw new Error("The IAM PARIS results service is down."); }) });
    expect(await run("CO2 emissions in India in 2050", says("Emissions|CO2"), { api: down })).toMatchObject({ status: "error" });
    await expect(run("CO2 emissions in India in 2050", async () => { throw new Error("The reader left."); })).rejects.toThrow("The reader left.");
  });
});

describe("wording from rows", () => {
  const part = [row("Final Energy", "World", "A", 100, 200), row("Final Energy|Coal", "World", "A", 50, 1)];
  it("does not round a small share to nothing", () => expect(shareWords(part, "variable", "Final Energy", "PR_CurPol_CP", "2050")!.headline).toContain("under 1%"));
  it("needs two years for a change", () => expect(changeWords(part, "variable", "PR_CurPol_CP", "2050", "2050")).toBeUndefined());
  it("converts only what measures energy", () => {
    expect(inUnit(part, "TWh")![0].years["2020"]).toBeCloseTo(27777.8);
    expect(inUnit([rows[0]], "TWh")).toBeUndefined();
    expect(unitAsked("in Mt please")).toBe("Mt");
    expect(massWords(rows.filter((r) => r.region === "IND"), "PR_CurPol_CP", "2050", "Gt")!.value).toBeCloseTo(5.1);
  });
  it("reads countries from adjectives and leaves the quantity", () => {
    expect(ofCountry("Polish cement")).toBe("Poland's cement");
    expect(quantityOf("How much coal does India use in 2030?", ["India"])).not.toMatch(/India|2030/);
  });
});
