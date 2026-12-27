import { describe, expect, it, vi } from "vitest";
import type { Conversation, Focus, Reply } from "../../shared/types.ts";
import { judge as relevance } from "../relevance.ts";
import { combine, freshen, fuse, makeAgent, partOf, plainNumbers, runAgent, warmAgent, withMissing } from "./run.ts";
import { planPrompt } from "./plan.ts";
import { tools, type Call } from "./tools.ts";
import type { AgentInput, Evidence, NativeAnswer } from "./types.ts";

// The rows and the reading have tests of their own; here only what is done with them.
vi.mock("./numbers.ts", () => ({ numbers: async (call: { question: string }, input: AgentInput) => { const found = await input.native(call.question); return found ? { status: "ok", reply: found } : { status: "empty", missing: ["Nothing is published on this."] }; } }));

type Shown = NativeAnswer["reply"];
const chart = { type: "chart", title: "Coal", unit: "EJ", years: [2020, 2030], series: [{ label: "Poland", values: [2, 1] }] } as unknown as NonNullable<Reply["blocks"]>[number];
const result = (headline: string, region = "POL", variable = "Primary Energy|Coal"): Shown => ({ kind: "result", headline, text: "Three models [1].", sources: [{ n: 1, title: "Baseline", kind: "study" }], blocks: [chart], years: ["2020", "2030"], filters: { workspace_code: ["world-headed"], variable: [variable], region: [region], scenario: ["PR_CurPol_CP"], modelName: ["GCAM"] }, followups: [] }) as Shown;
const passage = (over: Partial<Evidence>): Evidence => ({ id: "docs:1", kind: "docs", title: "Page", text: "Some text.", path: "/page", cover: 0.8, rank: 1, ...over });
const clinker = passage({ id: "concept:clinker", kind: "glossary", title: "Clinker", text: "Clinker is the burnt limestone that cement is ground from. Making it releases CO2." });

type Script = { plans?: unknown[]; found?: Evidence[]; native?: AgentInput["native"]; write?: AgentInput["write"]; conversation?: Partial<Conversation> };
function setting(text: string, { plans = [], found = [], native, write, conversation }: Script = {}) {
  const ask = vi.fn(async () => {
    const next = plans.shift();
    if (!next) throw new Error("No plan left");
    return { text: JSON.stringify(next), model: "test" };
  });
  const input = {
    text, conversation: { id: "c", title: "", messages: [], ...conversation }, api: {}, ask, write,
    retrieve: vi.fn(async () => found), status: () => {}, trace: [],
    native: vi.fn(native ?? (async () => undefined)),
  } as unknown as AgentInput;
  return { input, ask };
}
const plan = (question: string, ...tools: [string, string?][]) => ({ question, actions: tools.map(([tool, about = ""]) => ({ tool, item: 0, about })) });
const before = (q: string, reply: Shown, focus?: Focus): Partial<Conversation> => ({ messages: [{ id: "u", role: "user", text: q }, { id: "a", role: "assistant", text: reply.headline ?? "", reply: { ...reply, trace: [] } }], ...(focus ? { focus: [focus] } : {}) });
const coal: Focus = { kind: "data", title: "coal in Poland", topic: "coal", places: ["Poland"], by: "answer" };

describe("what stays with the rules", () => {
  it("does not touch a plain first question for numbers", async () => {
    const { input, ask } = setting("CO2 emissions in Italy in 2050");
    expect(await runAgent(input)).toBeUndefined();
    expect(ask).not.toHaveBeenCalled();
    expect(plainNumbers("why do emissions in Italy fall")).toBe(false);
  });
  it("steps back when the model fails", async () => {
    const { input } = setting("what is it that makes cement so dirty");
    expect(await runAgent(input)).toBeUndefined();
    expect(input.trace.at(-1)).toMatchObject({ subject: "plan", outcome: "error" });
  });
});

describe("one lookup", () => {
  it("explains an idea from its card, with its source, without writing", async () => {
    const write = vi.fn();
    const { input } = setting("what is clinker anyway", { plans: [plan("What is clinker?", ["read", "clinker"])], found: [clinker], write });
    const out = await runAgent(input);
    expect(out?.reply.headline).toBe("Clinker is the burnt limestone that cement is ground from.");
    expect(out?.reply.sources).toHaveLength(1);
    expect(out?.focus).toMatchObject({ kind: "concept" });
    expect(write).not.toHaveBeenCalled();
    expect(input.trace.map((d) => d.subject)).toEqual(["focus", "search", "asked", "plan", "tool"]);
  });
  it("takes numbers from the pipeline as they are", async () => {
    const reply = result("Coal in Poland falls by half.");
    const { input } = setting("and how about coal over there", { plans: [plan("How much coal does Poland use?", ["numbers", "coal"])], native: async () => ({ reply }), conversation: before("gas in Poland", result("Gas rises.", "POL", "Primary Energy|Gas"), { ...coal, topic: "gas", title: "gas in Poland" }) });
    expect((await runAgent(input))?.reply).toMatchObject({ headline: reply.headline, blocks: reply.blocks, filters: reply.filters });
  });
  it("says at once what a website cannot do", async () => {
    const { input } = setting("send me a summary of coal by email", { plans: [plan("Send a summary", ["numbers"])] });
    expect((await runAgent(input))?.reply.headline).toBe("I cannot send e-mail or messages.");
    expect(input.native).not.toHaveBeenCalled();
  });
  it("finds models by two facts at once", async () => {
    const { input } = setting("which open source models cover land use too", { plans: [plan("Which open-source models cover land use?", ["list_models", "open source, land use"])] });
    const out = await runAgent(input);
    expect(out?.reply.headline).toMatch(/models?/);
    expect(out?.reply.headline).toMatch(/land use/i);
    expect(out?.reply.headline).toMatch(/source code/i);
  });
  it("gives a citation whole", async () => {
    const focus: Focus = { kind: "study", id: "post-glasgow", title: "Post-Glasgow targets", by: "answer" };
    const { input } = setting("how do I cite it", { plans: [plan("How do I cite the study “Post-Glasgow targets”?", ["study", "citation"])], conversation: before("post-glasgow", { kind: "answer", headline: "A study.", text: "" }, focus) });
    const { reply } = (await runAgent(input))!;
    expect(reply.text).toMatch(/\(2023\).*Nature Climate Change.*doi\.org/s);
  });
});

describe("the last answer in another form", () => {
  it("draws the held numbers as a table and looks nothing up", async () => {
    const { input } = setting("put that in a table please", { plans: [plan("Show coal in Poland in a table", ["reshape"])], conversation: before("coal in Poland", result("Coal in Poland falls by half."), coal) });
    const out = await runAgent(input);
    expect(out?.reply.blocks?.[0]).toMatchObject({ type: "table", rows: [["Poland", "2", "1"]] });
    expect(out?.reply.headline).toContain("Coal in Poland falls by half.");
    expect(input.native).not.toHaveBeenCalled();
  });
});

describe("two things asked", () => {
  it("answers both in one reply, with the sources counted on", async () => {
    const { input } = setting("what is clinker and how much coal does Poland use", { plans: [plan("What is clinker and how much coal does Poland use?", ["read", "clinker"], ["numbers", "coal in Poland"])], found: [clinker], native: async () => ({ reply: result("Coal in Poland falls by half.") }) });
    const { reply } = (await runAgent(input))!;
    expect(reply.headline).toMatch(/^Clinker is/);
    expect(reply.text).toContain("Coal in Poland falls by half. Three models [2].");
    expect(reply.sources?.map((s) => s.n)).toEqual([1, 2]);
    expect(reply.blocks).toContainEqual(chart);
  });
  it("splits the question where the second begins", () => {
    const actions = [{ tool: "read" as const, item: 0, about: "a" }, { tool: "list_tools" as const, item: 0, about: "b" }];
    expect(partOf("Why does coal fall, and is there a map of it?", actions[1], actions)).toBe("Is there a map of it?");
  });
  it("keeps the chart of either half", () => expect(combine({ kind: "answer", headline: "A.", text: "" }, result("B.")).blocks).toEqual([chart]));
});

describe("what is missing", () => {
  it("is said first, of this question only", () => {
    expect(withMissing(result("World coal falls."), ["Georgia"]).headline).toBe("I could not find this for Georgia; this is the nearest there is.");
    expect(withMissing(result("World coal falls."), []).headline).toBe("World coal falls.");
    expect(withMissing(result("World coal falls."), ["a reason why"]).headline).toBe("World coal falls.");
  });
  it("is told by the numbers themselves, and one other place is tried, never a third", async () => {
    const { input, ask } = setting("tell me how coal does over in Spain", { plans: [plan("How does coal use in Spain change?", ["numbers", "coal"])], found: [passage({ text: "Coal in general." })], conversation: before("coal in Poland", result("Coal in Poland falls."), coal) });
    const out = await runAgent(input);
    expect(out?.reply.headline).toBe("Nothing is published on this.");
    expect(input.trace.filter((d) => d.subject === "tool").length).toBeLessThanOrEqual(2);
    // The plan, and at most two calls of the reading.
    expect(ask.mock.calls.length).toBeLessThanOrEqual(3);
  });
  it("starts nothing new after twelve seconds", async () => {
    let at = 0;
    const agent = makeAgent({ judge: relevance, now: () => (at += 7000) });
    const { input } = setting("tell me how coal does over in Spain", { plans: [plan("How does coal use in Spain change?", ["numbers", "coal"])], found: [passage({ text: "Coal in general." })], conversation: before("coal in Poland", result("Coal in Poland falls."), coal) });
    await agent(input);
    expect(input.trace.filter((d) => d.subject === "tool")).toHaveLength(1);
  });
  it("is admitted when nothing was found", async () => {
    const { input } = setting("who invented the zebra crossing in towns", { plans: [plan("Who invented the zebra crossing?", ["read"])] });
    expect((await runAgent(input))?.reply.headline).toBe("I could not find an answer to that on IAM PARIS.");
  });
});

describe("models and studies with results", () => {
  it.each(["list_models", "list_studies"] as const)("%s reads them from the results, not from the pages", async (tool) => {
    const { input } = setting("");
    const rows = [["gcam", "GRC"], ["e3me", "Greece"]].map(([modelName, region]) => ({ workspace_code: "world-headed", modelName, scenario: "S", region, variable: "Emissions|CO2", unit: "Mt CO2/yr", years: { "2030": 1 } }));
    const rowsOf = (f: Record<string, string[] | undefined>) => rows.filter((r) => Object.entries(f).every(([d, v]) => !v || v.includes(r[d as keyof typeof r] as string)));
    Object.assign(input.api, { distinct: async (d: "region", f: object) => [...new Set(rowsOf(f as never).map((r) => r[d]))], rows: async (f: object) => rowsOf(f as never) });
    const question = tool === "list_models" ? "Which models have results for Greece?" : "Which studies have results for Greece?";
    const found = await tools[tool]({ question, text: question, about: "", found: [] } as unknown as Call, input);
    const reply = (found.reply as { reply: Shown }).reply;
    expect(reply.headline).toMatch(tool === "list_models" ? /^2 models have published results for Greece: / : /^1 study has published results for Greece: “Where is the world headed\?”/);
    expect(input.native).not.toHaveBeenCalled();
  });
});

describe("models and studies by what is asked of them", () => {
  const two = "Compare GCAM and TIAM_Grantham: type, regions, time horizon, time step";
  it("compares exactly those attributes and names each gap", async () => {
    const { input } = setting(two, { plans: [{ question: two, actions: [{ tool: "model", item: 0, about: "", facts: ["type", "regions", "time"] }] }] });
    const { reply } = (await runAgent(input))!;
    const table = reply.blocks?.find((b) => b.type === "table");
    expect(table?.type === "table" && table.rows.map((r) => r[0])).toEqual(["Type", "Regions", "Time step", "Time horizon"]);
    expect(reply.text).toContain("The time horizon of GCAM is not recorded on the site.");
    expect(reply.sources).toHaveLength(2);
  });
  it("lists the studies that use both", async () => {
    const { input } = setting("and which studies here used both", { plans: [plan("Which studies used both GCAM and TIAM_Grantham?", ["list_studies"])], conversation: before("compare GCAM and TIAM_Grantham", { kind: "answer", headline: "GCAM and TIAM_Grantham are alike.", text: "" }) });
    expect((await runAgent(input))?.reply.headline).toMatch(/^\d+ studies here use both/);
  });
});
it("offers no next step twice", () => {
  const conversation = { id: "c", title: "", ...before("coal", { kind: "answer", text: "", headline: "A.", followups: [{ label: "x", text: "What does GCAM cover?" }] }) } as Conversation;
  const next = freshen({ kind: "answer", text: "", followups: [{ label: "x", text: "What does GCAM cover?" }, { label: "y", text: "What can I do here?" }] }, conversation, "coal").followups!;
  expect(next).toHaveLength(2);
  expect(next.map((n) => n.text)).not.toContain("What does GCAM cover?");
});

it("joins two searches by rank, a page once", () => {
  const [a, b, c] = ["A", "B", "C"].map((title) => passage({ id: title, title, path: `/${title}` }));
  expect(fuse([[a, b], [b, c]]).map((e) => e.id)).toEqual(["B", "A", "C"]);
});
it("warms the fixed prompt and nothing else", async () => {
  const ask = vi.fn(async () => ({ text: "", model: "test" }) as never);
  await warmAgent(ask);
  expect(ask).toHaveBeenCalledWith(expect.objectContaining({ system: planPrompt, maxTokens: 1 }));
});
