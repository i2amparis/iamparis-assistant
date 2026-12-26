import { describe, expect, it } from "vitest";
import type { Focus, Reply } from "../shared/types.ts";
import { judge } from "./relevance.ts";

type Shown = Omit<Reply, "trace">;
const numbers = (headline: string, variable: string, region: string, more: Partial<Shown> = {}): Shown => ({
  kind: "result", headline, text: "", filters: { workspace_code: ["world-headed"], variable: [variable], region: [region], scenario: ["PR_CurPol_CP"], modelName: ["GCAM"] }, years: ["2020", "2030", "2050"], ...more,
});
const says = (headline: string, more: Partial<Shown> = {}): Shown => ({ kind: "answer", headline, text: "", ...more });
const italy = numbers("CO2 emissions in Italy fall by 22% between 2020 and 2050.", "Emissions|CO2", "ITA");

describe("what is asked and not shown", () => {
  it.each<[string, string, Shown, string[], Focus?]>([
    ["place", "CO2 emissions in Canada", italy, ["Canada"]],
    ["a place that is only held", "what do they emit, compared to us in Italy?", italy, ["Canada"], { kind: "data", title: "", topic: "CO2 emissions", places: ["Canada", "Italy"], by: "visitor" }],
    ["year", "CO2 emissions in Italy in 2080", italy, ["2080"]],
    ["model", "CO2 emissions in Italy by GEMINI-E3", italy, ["GEMINI"]],
    ["quantity", "steel production in Italy", italy, ["steel"]],
    ["measure", "what is the share of coal in Italy", numbers("Coal use in Italy is 3 EJ.", "Primary Energy|Coal", "ITA"), ["a share"]],
    ["per person", "CO2 emissions per person in Italy", italy, ["a figure per person"]],
    ["a reason", "why do emissions in Italy fall", says("Emissions in Italy fall until 2050."), ["a reason why"]],
    ["a year", "when do emissions in Italy reach zero", numbers("CO2 emissions in Italy fall.", "Emissions|CO2", "ITA"), ["a year"]],
    ["target", "Is the EU going to meet its 2030 target?", numbers("No model reaches net zero in the EU by 2030.", "Emissions|CO2", "EU"), ["the target itself"]],
    ["the project held", "is it still running", says("Yes, it is.", { sources: [{ n: 1, kind: "study", title: "Baseline" }] }), ["IAM COMPACT"], { kind: "project", id: "iam-compact", title: "IAM COMPACT", path: "/iam-compact", by: "page" }],
  ])("%s", (_, question, reply, missing, focus) => expect(judge(question, reply, focus)).toMatchObject({ verdict: "nearby", missing }));
});

describe("no objection", () => {
  it.each<[string, Shown, Focus?]>([
    ["How do CO2 emissions change in Italy by 2050?", italy],
    ["and without Germany?", italy],
    ["which country emits the most in the world", numbers("China emits most in 2050.", "Emissions|CO2", "CHN")],
    ["why do they fall in Italy", says("Because coal power closes in Italy.")],
    ["thanks", { kind: "help", text: "You're welcome." }],
    ["how do I download the data", says("Open a study and choose Download data.")],
    ["is there a study on this", says("“Baseline” is close.", { sources: [{ n: 1, kind: "study", title: "Baseline" }] })],
  ])("%s", (question, reply, focus) => expect(judge(question, reply, focus)).toMatchObject({ verdict: "same", missing: [] }));
});

it("agrees with a reply that says it has nothing", () => {
  expect(judge("what is clinker", says("I could not find an answer to that on IAM PARIS."))).toMatchObject({ verdict: "none", missing: ["clinker"] });
  expect(judge("by when", numbers("These results do not answer that; this is what they do show.", "Emissions|CO2", "ITA")).verdict).toBe("none");
});
