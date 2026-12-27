import { describe, expect, it } from "vitest";
import type { Conversation, Focus, Reply } from "../../shared/types.ts";
import { invented, merged, plan, planMessage, planPrompt, repair, settle, type PlanInput, type ToolName } from "./plan.ts";

const said = (q: string, a: Partial<Reply>): Conversation["messages"] => [
  { id: "u", role: "user", text: q },
  { id: "a", role: "assistant", text: a.headline ?? "", reply: { kind: "answer", text: "", trace: [], ...a } as Reply },
];
const talk = (...messages: Conversation["messages"]): Conversation => ({ id: "c", title: "", messages });
const coal: Focus = { kind: "data", title: "coal in Poland", topic: "coal", places: ["Poland"], by: "answer" };
const study: Focus = { kind: "study", id: "post-glasgow", title: "Post-Glasgow targets", by: "page" };
const input = (text: string, more: Partial<PlanInput> = {}): PlanInput => ({ text, conversation: talk(), candidates: [], ...more });
const raw = (question: string, tool: ToolName = "numbers", about = "") => ({ question, actions: [{ tool, item: 0, about }] });

describe("what the model reads", () => {
  it("has the fixed part apart, and only headlines of what was said", () => {
    const message = planMessage(input("and Spain?", { focus: coal, conversation: talk(...said("coal in Poland", { headline: "Coal falls by half.", text: "A long body." })) }));
    expect(message).toContain("Q: coal in Poland\nA: Coal falls by half.");
    expect(message).toContain("Subject: data “coal” (Poland)");
    expect(message).not.toContain("A long body");
    expect(message.endsWith("M: and Spain?")).toBe(true);
    expect(planPrompt).not.toMatch(/—|undefined/);
  });
});

describe("the last question with one thing changed", () => {
  const share = "What is the share of hydrogen in transport in the EU in 2050?";
  it.each([
    [share, "and industry?", /hydrogen in industry in the EU in 2050/],
    [share, "in TWh please", /transport in the EU in 2050, in TWh/],
    ["What is the solar electricity generation in the EU in 2040?", "sorry i meant wind. and 2030 also", /wind electricity generation in the EU in 2030 and 2040/],
    [share, "only 2030", /in the EU in 2030\?/],
    ["What is meaning of NDC", "and LTT?", /^What does LTT mean/],
  ])("%s | %s", (last, text, wanted) => expect(merged(last, text)).toMatch(wanted));
  it("leaves alone what asks more than that", () => expect(merged(share, "and why is that so low in industry")).toBeUndefined());
  it("takes the place of a repeated question", () => {
    const conversation = talk(...said(share, { headline: "17%." }));
    expect(repair(raw(share), input("and industry?", { conversation }))!.question).toMatch(/hydrogen in industry/);
  });
  it("shows the model what the numbers were", () => {
    const conversation = talk(...said("coal", { headline: "Coal falls.", years: ["2020", "2050"], filters: { variable: ["Primary Energy|Coal"], region: ["POL"], scenario: ["PR_CurPol_CP"] } }));
    expect(planMessage(input("and Spain?", { conversation }))).toMatch(/Shown: .*coal.*; Poland; 2020 and 2050; /i);
  });
});

describe("nothing nobody said", () => {
  it.each([
    ["coal in Poland in 2040", "coal in Poland", ["2040"]],
    ["coal in Spain", "coal in Poland", ["Spain"]],
    ["coal according to GCAM", "coal", ["GCAM", "gcam"]],
    ["coal in the world", "coal", []],
  ])("%s", (full, heard, names) => expect(invented(full, heard)).toEqual(expect.arrayContaining(names)));
  it("falls back on the visitor's words with the subject", () => {
    const planned = repair(raw("Why does coal in Norway fall by 2040?", "read"), input("why is that", { focus: study }))!;
    expect(planned.question).toBe("why is that, about the study “Post-Glasgow targets”?");
    expect(planned.repaired[0]).toMatch(/^Nobody said/);
  });
  it("puts back a year and a place that were lost", () => {
    const planned = repair(raw("What is the use of coal?"), input("coal in Spain in 2040"))!;
    expect(planned.question).toMatch(/Spain/);
    expect(planned.question).toMatch(/2040/);
  });
  it("does not take the question before for the new one", () => {
    const conversation = talk(...said("How much coal does Poland burn every year", { headline: "Much." }));
    expect(repair(raw("How much coal does Poland burn every year?"), input("that says nothing, show me a tested model instead", { conversation }))!.question).toContain("tested model");
  });
  it("leaves a whole question as it was typed", () => {
    expect(repair(raw("What is clinker used for in Norway?", "read"), input("what is clinker and why does it matter for cement"))!.question).toBe("what is clinker and why does it matter for cement");
  });
});

describe("the tool, where the wording settles it", () => {
  it.each<[string, ToolName, string, Focus | undefined, ToolName]>([
    ["a reason is not in the rows", "numbers", "why does coal in Poland fall", coal, "read"],
    ["a citation is the study's", "read", "how do I cite it", study, "study"],
    ["no model is named", "model", "what replaces coal", undefined, "read"],
    ["no app is asked for", "list_tools", "anything useful for Kenya", undefined, "list_studies"],
    ["raw data is a download", "list_tools", "where are the raw numbers", undefined, "read"],
    ["code of a model", "numbers", "where is the code for MUSE", undefined, "model"],
    ["inside the study", "list_studies", "show me India in that study", study, "study"],
    ["a charge of bias", "study", "the models say what the EU wants", undefined, "read"],
  ])("%s", (_, given, text, focus, tool) => expect(settle(given, text, text, "", focus)).toBe(tool));
  it("asks the same numbers for a country, the same library for a subject", () => {
    expect(repair(raw("Do you have Georgia?", "read"), input("my country is Georgia, have you it?", { focus: coal }))).toMatchObject({ question: "Coal in Georgia", actions: [{ tool: "numbers" }] });
    const tool: Focus = { kind: "tool", id: "1", title: "Sea Level Tool", by: "answer" };
    expect(repair(raw("Deforestation?", "study"), input("and deforestation", { focus: tool }))!.actions).toEqual([{ tool: "list_tools", item: 0, about: "deforestation" }]);
  });
  it("does one lookup once", () => {
    const twice = { question: "what is clinker", actions: [{ tool: "read" as const, item: 0, about: "clinker" }, { tool: "read" as const, item: 0, about: "cement" }] };
    expect(repair(twice, input("what is clinker"))!.actions).toHaveLength(1);
  });
});

it("gives up on a plan that is cut off or fails, and says so", async () => {
  const trace: Parameters<typeof plan>[2] = [];
  expect(await plan(input("hello"), async () => ({ text: '{"question": "he', model: "m" }) as never, trace)).toBeUndefined();
  expect(await plan(input("hello"), async () => { throw new Error("slow"); }, trace)).toBeUndefined();
  expect(trace.map((d) => d.outcome)).toEqual(["error", "error"]);
});

describe("small changes to the last question", () => {
  it.each([
    ["CO2 emissions of Georgia?", "the country", "CO2 emissions of Georgia (the country)?"],
    ["Global coal under the NDC scenario, for GCAM?", "remove the scenario filter", "Global coal, for GCAM?"],
    ["Global coal under the NDC scenario, for GCAM?", "drop the model", "Global coal under the NDC scenario?"],
    ["What will happen to temperatures under current policies?", "and if countries keep their promises?", "What will happen to temperatures under NDC pledges?"],
  ])("%s then %s", (last, text, want) => expect(merged(last, text)).toBe(want));
});

it("does not take back the year that was corrected away", () => {
  expect(merged("Nuclear in the EU in 2050?", "in 2030")).toBe("Nuclear in the EU in 2030?");
});
