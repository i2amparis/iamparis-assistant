import { describe, expect, it } from "vitest";
import type { Conversation, Dimension, Filters, ModelProfile, ResultRow } from "../shared/types.ts";
import { workspaces } from "../tools/catalog.ts";
import type { Results } from "../tools/results.ts";
import { catalogueTurn, everydayReply } from "./catalogue.ts";

const row = (workspace_code: string, modelName: string, variable: string, region: string, scenario = "PR_NDC_CP"): ResultRow =>
  ({ workspace_code, modelName, scenario, variable, region, unit: "Mt CO2/yr", years: { "2030": 1 } });
const rows = [
  row("world-headed", "gcam", "Emissions|CO2", "GRC"),
  row("post-glasgow", "gcam", "Emissions|CO2", "EU"),
  row("world-headed", "tiam", "Final Energy|Hydrogen", "IND"),
  row("-", "tiam", "Emissions|CO2", "IND"),
];
const select = (filters: Filters) =>
  rows.filter((r) => Object.entries(filters).every(([d, v]) => v!.includes(r[d as Dimension]!)));
const api: Results = {
  distinct: async (d, filters) => [...new Set(select(filters).map((r) => r[d]!))].sort(),
  rows: async (filters) => select(filters),
};
const registry: ModelProfile[] = [{ id: "gcam", name: "GCAM" }, { id: "tiam", name: "TIAM_Grantham" }];
const ask = (text: string) => catalogueTurn(text, api, async () => registry);
const empty = (): Conversation => ({ id: "c", title: "", messages: [] });

describe("everyday replies", () => {
  it("answers thanks, goodbyes and corrections in a sentence", () => {
    expect(everydayReply("thanks!", empty())?.text).toContain("welcome");
    expect(everydayReply("ok, thank you", empty())?.text).toContain("welcome");
    expect(everydayReply("no thanks", empty())?.text).toContain("anything else");
    expect(everydayReply("that's wrong", empty())?.text).toContain("Tell me what you expected");
  });
  it("answers greetings and requests for help with examples", () => {
    for (const text of ["hi", "Hello!", "help", "what can you do?", "?"])
      expect(everydayReply(text, empty())).toMatchObject({ kind: "help", facts: expect.arrayContaining([expect.stringContaining("CO2 emissions in China")]) });
  });
  it("leaves every other message alone", () => {
    for (const text of ["CO2 emissions in China", "thanks to GCAM, emissions fall", "help me find steel studies", "is that wrong?"])
      expect(everydayReply(text, empty())).toBeUndefined();
  });
});

describe("questions about what IAM PARIS contains", () => {
  it("lists every study", async () => {
    for (const text of ["list studies", "which studies are there?", "show me all the studies", "how many studies are in IAM PARIS?"]) {
      const result = await ask(text);
      expect(result && "reply" in result && result.reply.facts).toHaveLength(workspaces.length);
    }
  });
  it("rewords topic, place and model questions for the availability route", async () => {
    expect(await ask("is there a hydrogen variable?")).toEqual({ rewrite: "which variables are available for hydrogen" });
    expect(await ask("list variables about electricity")).toEqual({ rewrite: "which variables are available for electricity" });
    expect(await ask("variables for transport")).toEqual({ rewrite: "which variables are available for transport" });
    expect(await ask("Is Greece available?")).toEqual({ rewrite: "which studies have data for Greece" });
    expect(await ask("is India a region?")).toEqual({ rewrite: "which studies have data for India" });
    expect(await ask("is GCAM available?")).toEqual({ rewrite: "does GCAM have data?" });
  });
  it("says what a region code stands for", async () => {
    const result = await ask("what does EU mean here?");
    expect(result).toMatchObject({ rewrite: "which studies have data for EU", prefix: expect.stringContaining("European Union") });
  });
  it("says so when a name is not a model, region or study", async () => {
    const result = await ask("is MESSAGE available?");
    expect(result && "reply" in result && result.reply.text).toContain("no model, region or study called “MESSAGE”");
  });
  it("defines a published variable typed as its code, with the studies that publish it", async () => {
    const result = await ask("what does Emissions|CO2 mean?");
    const reply = result && "reply" in result ? result.reply : undefined;
    expect(reply?.title).toBe("Emissions|CO2");
    expect(reply?.text).toContain("2 studies");
    // A code outside the catalogue is not a study anyone can open.
    expect([...reply!.facts!].sort()).toEqual(["Post-Glasgow targets (post-glasgow)", "Where is the world headed? (world-headed)"]);
  });
  it("names the studies of a scenario code", async () => {
    const result = await ask("what is PR_NDC_CP?");
    expect(result && "reply" in result && result.reply.text).toContain("PR_NDC_CP is a scenario code");
  });
  it("leaves data requests and definitions to the other routes", async () => {
    for (const text of ["CO2 emissions in Greece", "What is Final Energy?", "what is GCAM?", "which models have CO2 data for Greece?"])
      expect(await ask(text)).toBeUndefined();
  });
});
