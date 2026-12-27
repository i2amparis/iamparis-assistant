import { describe, expect, it } from "vitest";
import type { Conversation, Focus, Reply } from "../shared/types.ts";
import { focusFrom, resolveFocus } from "./focus.ts";

const empty = (focus?: Focus[], replies: Omit<Reply, "trace">[] = []): Conversation => ({
  id: "t",
  title: "",
  messages: replies.flatMap((reply, i) => [
    { id: `${i}q`, role: "user" as const, text: "?" },
    { id: `${i}a`, role: "assistant" as const, text: reply.text, reply: { ...reply, trace: [] } },
  ]),
  ...(focus && { focus }),
});
const solar: Focus = { kind: "data", id: "world-headed", title: "solar electricity generation in India", topic: "solar electricity generation", places: ["India"], years: ["2050"], by: "answer" };
const behaviour = "/results/iam-compact/behavioural-changes-for-climate-policy/policy_questions";
const cards: Omit<Reply, "trace"> = {
  kind: "studies",
  headline: "3 studies are about industry.",
  text: "",
  blocks: [{ type: "cards", items: [
    { kind: "study", title: "Post-Glasgow targets", path: "/results/paris-reinforce/post-glasgow-targets/policy_questions" },
    { kind: "study", title: "Decarbonising the Polish cement sector", path: "/results/transience/decarbonising-the-polish-cement-sector/policy_questions" },
    { kind: "model", title: "MUSE", path: "/models/45" },
  ] }],
};
const numbers = (variable: string, region: string[]): Omit<Reply, "trace"> => ({
  kind: "result", headline: "It grows.", text: "", filters: { workspace_code: ["world-headed"], variable: [variable], region, scenario: ["PR_CurPol_CP"] }, years: ["2020", "2025", "2030", "2050"],
});

describe("the open page", () => {
  const at = (path: string, text = "what is this about") => resolveFocus(text, empty(), { path }).focus;
  it.each([
    [behaviour, "study", "study-7"],
    ["/results/paris-reinforce/where-is-the-eu-headed/graphs", "study", "eu-headed"],
    ["/iam-compact", "project", "iam-compact"],
    ["/iam-compact/results", "project", "iam-compact"],
    ["/entice", "project", "entice"],
    ["/models/45", "model", "45"],
    ["/iam-compact/model_doc/45", "model", "45"],
    ["/application_library/521", "tool", "521"],
    ["/datastories/insights/mitigation-barriers", "page", "mitigation-barriers"],
  ])("%s", (path, kind, id) => expect(at(path)).toMatchObject({ kind, id, by: "page" }));
  it("is nothing at home, and a list page only a page", () => {
    expect(at("/")).toBeUndefined();
    expect(at("/models")).toMatchObject({ kind: "page" });
  });
  it("answers “who is in this project” and stays after other answers", () => {
    const first = resolveFocus("who is in this project", empty(), { path: "/iam-compact" });
    expect(first.focus).toMatchObject({ kind: "project", title: "IAM COMPACT" });
    const later = empty([...first.earlier, solar]);
    expect(resolveFocus("what did this project study?", later, { path: "/iam-compact" }).focus).toMatchObject({ kind: "project" });
    expect(resolveFocus("and in 2030", later, { path: "/iam-compact" }).focus).toMatchObject({ kind: "data", years: ["2030"] });
  });
  it("wins when it was opened later in the talk", () => {
    const project = resolveFocus("what is this", empty(), { path: "/iam-compact" });
    expect(resolveFocus("what is it about", empty([...project.earlier, solar]), { path: "/models/45" }).focus).toMatchObject({ kind: "model", id: "45" });
    // No page on record: "it" is what the talk was about, "this model" is the page.
    expect(resolveFocus("does it grow after that", empty([solar]), { path: "/models/45" }).focus).toMatchObject({ kind: "data" });
    expect(resolveFocus("who made this model", empty([solar]), { path: "/models/45" }).focus).toMatchObject({ kind: "model", id: "45" });
  });
  it("takes “the behaviour one” from the studies of the project", () => {
    expect(resolveFocus("behaviour one sounds interesting", empty(), { path: "/iam-compact" })).toMatchObject({ focus: { id: "study-7" }, item: { kind: "study", id: "study-7" } });
  });
});

describe("the visitor's words", () => {
  const say = (text: string, held: Focus[] = [solar]) => resolveFocus(text, empty(held)).focus;
  it("name something new", () => {
    expect(say("who developed GEM-E3?")).toMatchObject({ kind: "model", title: "GEM-E3", by: "visitor" });
    expect(say("what did the Post-Glasgow targets study find")).toMatchObject({ kind: "study", id: "post-glasgow" });
    expect(say("what is IAM COMPACT")).toMatchObject({ kind: "project", id: "iam-compact" });
    expect(say("which models are open source")?.kind).toBe("data");
  });
  it("change one limit of the numbers and keep the rest", () => {
    expect(say("and in China?")).toMatchObject({ topic: "solar electricity generation", places: ["China"], years: ["2050"] });
    expect(say("in 2030, not 2050")).toMatchObject({ places: ["India"], years: ["2030"] });
    expect(say("how does that compare with Italy")).toMatchObject({ places: ["India", "Italy"] });
    expect(say("and wind?")).toMatchObject({ topic: "wind electricity generation", places: ["India"] });
    expect(say("drop India", [{ ...solar, places: ["India", "China"] }])).toMatchObject({ places: ["China"] });
  });
  it("keep the subject of a comparison", () => {
    const project: Focus = { kind: "project", id: "iam-compact", title: "IAM COMPACT", by: "page" };
    expect(say("and how is that different from ENCLUDE", [project])).toMatchObject({ id: "iam-compact" });
  });
  it("go back to an earlier subject", () => {
    const study = resolveFocus("the Post-Glasgow targets study", empty()).focus!;
    const other = resolveFocus("the study EU path to net zero", empty()).focus!;
    expect(say("back to the first study", [study, other, solar])).toMatchObject({ id: "post-glasgow" });
    expect(say("what does the study say", [study, solar])).toMatchObject({ kind: "study", id: "post-glasgow" });
    expect(say("what does the study say", [solar])).toMatchObject({ kind: "study", id: "world-headed" });
  });
});

describe("a listed item", () => {
  const point = (text: string) => resolveFocus(text, empty([], [cards])).item;
  it.each([
    ["the second one", "transience-silesia-case"],
    ["tell me about the first study", "post-glasgow"],
    ["the MUSE one", "45"],
    ["how do i cite the poland one", "transience-silesia-case"],
    ["the last one, who made it", "45"],
  ])("%s", (text, id) => expect(point(text)).toMatchObject({ id }));
  it("is not a time or a place in a ranking", () => {
    expect(point("first of all, what is a scenario")).toBeUndefined();
    expect(resolveFocus("who is second?", empty([solar], [cards])).item).toBeUndefined();
  });
});

describe("after a reply", () => {
  it("numbers become the subject, with their limits", () => {
    expect(focusFrom(numbers("Emissions|CO2", ["EU"]), undefined)).toMatchObject({ kind: "data", id: "world-headed", topic: "CO2 emissions", places: ["EU"], scenarios: ["Current policies"], by: "answer" });
    expect(focusFrom(numbers("Emissions|CO2", ["EU"]), undefined)?.years).toBeUndefined();
  });
  it("a miss keeps what was asked for", () => {
    const asked = resolveFocus("and wind?", empty([solar])).focus;
    expect(focusFrom({ kind: "answer", headline: "I could not find an answer to that on IAM PARIS.", text: "" }, undefined, asked)).toEqual(asked);
  });
  it("a list is remembered in order", () => {
    expect(focusFrom(cards, undefined)?.listed?.map((i) => i.id)).toEqual(["post-glasgow", "transience-silesia-case", "45"]);
  });
  it("an answer about something else does not replace a named subject", () => {
    const model = resolveFocus("does DICE include damages", empty()).focus;
    expect(focusFrom({ kind: "answer", headline: "Forests store CO2.", text: "", sources: [{ n: 1, kind: "study", title: "AFOLU transformation", path: "/results/ndc-aspects/afolu-transformation/policy_questions" }] }, undefined, model)).toMatchObject({ title: "DICE" });
  });
});

it("reads conversations saved without a subject", () => {
  const old = empty(undefined, [numbers("Emissions|CO2", ["IND"])]);
  expect(resolveFocus("and in China?", { ...old, last: { line: "data | trend | CO2 emissions | India | - | - | -", study: "world-headed" } }).focus).toMatchObject({ kind: "data", topic: "CO2 emissions", places: ["China"] });
  expect(resolveFocus("who developed it?", { ...empty(), last: { line: "model | - | MUSE | - | MUSE | - | -", model: "45" } }).focus).toMatchObject({ kind: "model", id: "45" });
  expect(resolveFocus("the second one", empty(undefined, [cards])).focus).toMatchObject({ id: "transience-silesia-case" });
});

describe("what conversations showed", () => {
  const twoModels = "compare TIAM_Grantham and GCAM";
  it("a headline is never the subject", () => {
    const { headline, ...rest } = cards;
    expect(focusFrom({ ...rest, headline, title: headline }, undefined)?.title).toBe("the list");
  });
  it("two models stay two through a reply, and can be pointed at", () => {
    const pair = resolveFocus(twoModels, empty()).focus!;
    expect(pair.listed).toHaveLength(2);
    const after = focusFrom(cards, undefined, pair)!;
    expect(after.listed).toEqual(pair.listed);
    const later = empty([after], [cards]);
    expect(resolveFocus("do both cover land use?", later).focus?.listed).toEqual(pair.listed);
    expect(resolveFocus("is either of them open source", later).focus?.title).toBe(pair.title);
    expect(resolveFocus("who made the second one", later).item?.id).toBe(pair.listed![1].id);
  });
  it("a place alone does not push out the open page", () => {
    const poland: Focus = { kind: "data", title: "Poland", places: ["Poland"], by: "answer" };
    expect(resolveFocus("why is it so expensive", empty([poland]), { path: "/iam-compact" }).focus).toMatchObject({ kind: "project", places: ["Poland"] });
    expect(resolveFocus("what about Poland", empty(), { path: "/iam-compact" }).focus).toMatchObject({ kind: "project", places: ["Poland"] });
    expect(focusFrom({ kind: "answer", headline: "It costs more.", text: "", sources: [{ n: 1, kind: "study", title: "Post-Glasgow targets", path: "/results/paris-reinforce/post-glasgow-targets/policy_questions" }] }, undefined, poland)).toMatchObject({ kind: "study", places: ["Poland"] });
  });
  it("“this page” is the open one", () => {
    const contact: Focus = { kind: "page", id: "/contact", title: "Contact", path: "/contact", by: "answer" };
    expect(resolveFocus("what is this page about", empty([contact]), { path: behaviour }).focus).toMatchObject({ kind: "study", id: "study-7" });
  });
  it("a share stays a share", () => {
    const asked = resolveFocus("what share of electricity generation is solar in India in 2050", empty()).focus!;
    expect(asked.topic).toMatch(/^share of /);
    const after = focusFrom(numbers("Secondary Energy|Electricity|Solar", ["IND"]), undefined, asked)!;
    expect(after.topic).toMatch(/^share of /);
    const model = resolveFocus("who made MUSE", empty([after])).focus!;
    expect(resolveFocus("back to the numbers, and wind?", empty([after, model])).focus?.topic ?? "").toMatch(/^share of .*wind/);
  });
});
