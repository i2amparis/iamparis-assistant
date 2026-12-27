import { describe, expect, it } from "vitest";
import type { Conversation, Filters, Reply, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import { answerTurn } from "./answer.ts";
import { availabilityAsked, availabilityReply } from "./availability.ts";

/* Cases follow the colleague's natural-discovery.test.ts and catalogue.test.ts; the replies are over all studies. */
const row = (workspace_code: string, modelName: string, region: string, variable: string, years: ResultRow["years"], scenario = "PR_CurPol_CP"): ResultRow => ({ workspace_code, modelName, scenario, region, variable, unit: "Mt CO2/yr", years });
const rows = [
  row("world-headed", "gcam", "GRC", "Emissions|CO2", { "2020": 5, "2050": 3 }),
  row("world-headed", "e3me", "GRC", "Emissions|CO2", { "2020": 5, "2050": 3 }, "PR_NDC_CP"),
  row("world-headed", "tiam", "GRC", "Emissions|CO2", { "2020": null, "2050": null }),
  row("world-headed", "muse", "Greece", "Emissions|CO2", { "2020": 0, "2030": 0 }),
  row("eu-headed", "GCAM", "GR", "Emissions|CO2", { "2020": 5, "2040": 3 }, "PR_WWH_CP"),
  row("eu-headed", "GCAM", "GR", "Final Energy", { "2020": 5, "2040": 3 }, "PR_WWH_CP"),
  row("eu-headed", "FORECAST", "ESP", "Final Energy", { "2020": 5, "2040": 3 }, "PR_WWH_CP"),
  row("demo", "Demo", "GRC", "Emissions|CO2", { "2020": 1 }),
];
const rowsOf = (f: Filters) => rows.filter((r) => (["workspace_code", "modelName", "scenario", "region", "variable"] as const).every((d) => !f[d] || f[d].includes(r[d]!)));
const api: Results = { distinct: async (d, f) => [...new Set(rowsOf(f).map((r) => r[d]!))].sort(), rows: async (f) => rowsOf(f) };
const ask = (text: string, held?: NonNullable<Awaited<ReturnType<typeof availabilityReply>>>["held"]) => availabilityReply(text, api, { held });
const cells = (reply: Omit<Reply, "trace">) => reply.blocks!.flatMap((b) => (b.type === "table" ? b.rows.map((r) => r.join(": ")) : []));

describe("what counts as a question about what is held", () => {
  it.each([
    ["Which models have results for Greece?", "modelName"],
    ["Which scenarios have CO2 data for Greece?", "scenario"],
    ["Which years are available for Final Energy in Spain?", "year"],
    ["Which countries does GCAM have results for?", "region"],
    ["Does the catalogue contain final energy for Spain under more than one scenario?", "scenario"],
  ])("%s", (text, target) => expect(availabilityAsked(text)?.target).toBe(target));
  it.each(["Which models cover SDG 13?", "Do you have research on cities and rooftop solar?", "Which studies cover steel?", "Which studies are about Spain?", "CO2 emissions in Greece", "Which model gives the highest emissions in Greece?", "Why do models report different results for Greece?", "What is GCAM?"])("not %s", (text) => expect(availabilityAsked(text)).toBeUndefined());
});

describe("the answer", () => {
  it("covers all studies and codes of a place, and keeps models of one name apart", async () => {
    const { reply } = (await ask("Which models have CO2 emissions data for Greece?"))!;
    // A path of zeros is a result and one of nulls is not; the demonstration is no study.
    expect(reply.headline).toMatch(/^4 models/);
    expect(reply.headline).toContain("GCAM (Where is the EU headed?)");
    expect(cells(reply)).toEqual(["Where is the world headed?: e3me, gcam, muse", "Where is the EU headed?: GCAM"]);
  });
  it("says first which name matches nothing", async () => {
    expect((await ask("Which models have results for Fiji?"))!.reply.headline).toBe("No study here publishes results for Fiji.");
    expect((await ask("Which models have data on unicorns for Greece?"))!.reply.headline).toMatch(/^“unicorns” matches nothing in the results; without that, /);
    expect((await ask("Which models have results for Greece and Fiji?"))!.reply.headline).toMatch(/^No study here publishes results for Fiji; without that, /);
  });
  it("an empty scope names the nearest one with data", async () => {
    const { reply } = (await ask("Which models have CO2 emissions data for Spain?"))!;
    expect(reply.headline).toBe("No study here has results on CO2 emissions for Spain.");
    expect(reply.text).toContain("Greece");
  });
  it("gives the years with values", async () => {
    expect((await ask("Which years have CO2 emissions data for Greece?"))!.reply.headline).toContain("2020 to 2050");
    expect((await ask("What is the latest year with CO2 emissions data for Greece?"))!.reply.headline).toMatch(/is 2050\.$/);
  });
  it("leaves out what the question leaves out", async () => {
    expect(cells((await ask("Which models have CO2 emissions data for Greece, excluding e3me?"))!.reply).join()).not.toContain("e3me");
  });
  it("defines a published code", async () => {
    expect((await ask("What does PR_NDC_CP mean?"))!.reply.headline).toContain("NDC pledges");
    expect((await ask("What is Emissions|CO2?"))!.reply.headline).toContain("CO2 emissions");
  });
});

describe("follow-ups", () => {
  it("keep the scope and change what is named", async () => {
    const first = (await ask("Which models have final energy data for Greece?"))!;
    const scenarios = (await ask("which scenarios?", first.held))!;
    expect(scenarios.reply.headline).toMatch(/^1 scenario has published results on final energy use? ?.*for Greece/);
    const spain = (await ask("and for Spain?", first.held))!;
    expect(spain.reply.headline).toMatch(/for Spain: FORECAST\.$/);
    expect((await ask("not Greece, Spain", first.held))!.reply.headline).toMatch(/for Spain: FORECAST\.$/);
  });
  it("work in a conversation without a model", async () => {
    const c: Conversation = { id: "t", title: "", messages: [] };
    const say = (text: string) => answerTurn(c, { text }, { api });
    expect((await say("Which models have CO2 emissions data for Greece?")).headline).toMatch(/^4 models/);
    expect((await say("which years?")).headline).toContain("2020 to 2050");
  });
  it("another question is not one", async () => {
    const first = (await ask("Which models have final energy data for Greece?"))!;
    expect(await ask("and why?", first.held)).toBeUndefined();
  });
});

it("reads the places of one named record from the results", async () => {
  expect((await ask("Which countries does the FORECAST model cover?"))!.reply.headline).toMatch(/^1 place .*FORECAST: Spain\.$/);
});
