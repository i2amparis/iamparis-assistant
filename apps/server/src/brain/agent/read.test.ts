import { describe, expect, it } from "vitest";
import { misplaced, parseForm, quoteFor, read, untailed, verbatim } from "./read.ts";
import type { AgentInput, Evidence } from "./types.ts";

const evidence = (id: string, text: string, more: Partial<Evidence> = {}): Evidence => ({ id, kind: "page", title: "Results", text, path: "/results", cover: 0.9, rank: 1, ...more });
const zenodo = evidence("t:zenodo", "The results of all uploaded studies are on Zenodo as one file, under CC BY 4.0. A study's own results are a CSV file.");
const solar = evidence("t:solar", "With net metering panels in Copenhagen pay back in 1.9 to 4.3 years. With a feed-in tariff Paris needs 9.6 to 10.5 years.", { title: "Solar" });

/** A model that gives these forms in turn; an Error is thrown. */
function input(...forms: (object | string | Error)[]) {
  const shown: string[] = [];
  const asked: string[] = [];
  return {
    shown,
    asked,
    trace: [],
    status: () => {},
    delta: (text: string) => shown.push(text),
    ask: async ({ messages }: { messages: { content: string }[] }) => {
      asked.push(messages[0].content);
      const form = forms.shift() ?? new Error("No more forms.");
      if (form instanceof Error) throw form;
      return { text: typeof form === "string" ? form : JSON.stringify(form), ms: 1, tokens: { input: 1, output: 1 }, model: "test" };
    },
  } as unknown as AgentInput & { shown: string[]; asked: string[] };
}
const call = (question: string, list: Evidence[], more = {}) => ({ question, text: question, evidence: list, stream: true, ...more });
const form = (sentences: { from: number; text: string }[], more = {}) => ({ answers: "yes", missing: "", sentences, verdict: "none", ...more });

describe("read", () => {
  it("answers from a passage, with its words as the quote", async () => {
    const to = input(form([{ from: 1, text: "The results of all uploaded studies are on Zenodo as one file." }], { verdict: "yes" }), { 1: "said", verdict: "yes", fit: "answers" });
    const { status, reply } = await read(call("Can I get everything in one file?", [zenodo]), to);
    expect(status).toBe("ok");
    expect(reply!.reply.headline).toBe("Yes. The results of all uploaded studies are on Zenodo as one file.");
    expect(reply!.reply.sources).toMatchObject([{ n: 1, path: "/results", quote: expect.stringContaining("on Zenodo as one file") }]);
    expect(reply!.reply.followups!.length).toBeGreaterThan(1);
    expect(to.shown).toEqual([reply!.reply.headline]);
  });
  it("says neither yes nor no when the two readings differ", async () => {
    const to = input(form([{ from: 1, text: "All uploaded studies are on Zenodo as one file." }], { verdict: "yes" }), { 1: "said", verdict: "no", fit: "answers" });
    expect((await read(call("Can I get everything in one file?", [zenodo]), to)).reply!.reply.headline).not.toMatch(/^(yes|no)\b/i);
  });
  it("says no yes to a choice, nor where the page leaves it open", async () => {
    const yes = () => input(form([{ from: 1, text: "The uploaded studies share one Zenodo file." }], { verdict: "yes" }), { 1: "said", verdict: "yes", fit: "answers" });
    expect((await read(call("Is it one Zenodo file or two?", [zenodo]), yes())).reply!.reply.headline).toBe("The uploaded studies share one Zenodo file.");
    const open = { ...zenodo, text: `${zenodo.text} The page does not say more.` };
    expect((await read(call("Is there one file on Zenodo?", [open]), yes())).reply!.reply.headline).toBe("The uploaded studies share one Zenodo file.");
  });
  it("shows no invented number, and none beside the wrong place", async () => {
    const to = input(form([{ from: 1, text: "The file on Zenodo has 700 results of uploaded studies." }, { from: 2, text: "Panels pay back in 1.9 to 4.3 years in Paris." }]));
    const { status, reply } = await read(call("How big is the Zenodo file?", [{ ...zenodo, cover: 0.4 }, { ...solar, cover: 0.4 }]), to);
    expect(status).toBe("empty");
    expect(reply).toBeUndefined();
    expect(to.shown).toEqual([]);
  });
  it("drops what the second reading does not find", async () => {
    const to = input(form([{ from: 1, text: "The uploaded studies share one Zenodo file." }, { from: 1, text: "Every study there has its results in CC BY." }]), { 1: "said", 2: "other", fit: "answers" });
    const { reply } = await read(call("Where are the results?", [zenodo]), to);
    expect(`${reply!.reply.headline} ${reply!.reply.text}`).not.toContain("Every study");
  });
  it("tells first what is not there", async () => {
    const to = input(form([{ from: 1, text: "The uploaded studies share one Zenodo file." }], { answers: "partly", missing: "the size of the file" }), { 1: "said", fit: "beside" });
    const result = await read(call("How big is the Zenodo file?", [zenodo]), to);
    expect(result).toMatchObject({ status: "partial", missing: ["the size of the file"] });
    expect(result.reply!.reply.headline).toBe("I could not find the size of the file; this is what the site has on it.");
    expect(result.reply!.reply.text).toBe("The uploaded studies share one Zenodo file. [1]");
  });
  it("says that nearby facts are no answer", async () => {
    const result = await read(call("Who may use the results?", [zenodo]), input(form([{ from: 1, text: "The uploaded studies share one Zenodo file." }]), { 1: "said", fit: "beside" }));
    expect(result.status).toBe("partial");
    expect(result.reply!.reply.headline).toBe("No page here answers that directly; this is the closest.");
  });
  it("quotes the closest passage only when it is close, also without a model", async () => {
    const near = await read(call("Are the results of studies on Zenodo?", [zenodo]), input(new Error("offline")));
    expect(near.status).toBe("partial");
    expect(near.reply!.reply.headline).toMatch(/^No page answers that directly/);
    expect((await read(call("Are the results of studies on Zenodo?", [{ ...zenodo, cover: 0.4 }]), input(new Error("offline")))).status).toBe("empty");
    expect((await read(call("Anything?", []), input())).status).toBe("empty");
  });
  it("rejects only when the reader left", async () => {
    await expect(read(call("Where are the results?", [zenodo]), input(new Error("The reader left.")))).rejects.toThrow("The reader left.");
  });
  it("gives a pupil the plain text of an idea, and an expert the other", async () => {
    const both = [evidence("concept:x", "Expert words on discounting.", { kind: "glossary" }), evidence("concept:x:plain", "Easy words on discounting.", { kind: "glossary" })];
    const pupil = input(form([], { answers: "no" }));
    await read(call("What is discounting?", both, { simple: true }), pupil);
    expect(pupil.asked[0]).toContain("Easy words");
    expect(pupil.asked[0]).not.toContain("Expert words");
    const expert = input(form([], { answers: "no" }));
    await read(call("What is discounting?", both), expert);
    expect(expert.asked[0]).not.toContain("Easy words");
  });
});

describe("the checks by code", () => {
  it("a form that was cut off keeps its whole sentences", () => {
    expect(parseForm('{"answers":"yes","missing":"","sentences":[{"from":1,"text":"One."},{"from":2,"text":"Tw')).toMatchObject({ answers: "yes", sentences: [{ from: 1, text: "One." }] });
    expect(parseForm("nothing")).toBeUndefined();
  });
  it("a number stands beside its place", () => {
    expect(misplaced("In Paris it takes 1.9 to 4.3 years.", solar.text)).toBe(true);
    expect(misplaced("In Paris it takes 9.6 to 10.5 years.", solar.text)).toBe(false);
  });
  it("a conclusion the source does not draw is cut", () => {
    expect(untailed("More solar on roofs costs the power system more, showing that cheaper finance helps.", "More solar on roofs costs the power system more.")).toBe("More solar on roofs costs the power system more");
  });
  it("a denial in another part of the sentence does not count", () => {
    const quote = "The low figure means 86 million hectares, with no limits on how fast forests grow.";
    expect(verbatim({ text: "The low figure means 86 million hectares.", quote })).toBe(true);
    expect(verbatim({ text: "The low figure does not mean 86 million hectares.", quote })).toBe(false);
    expect(quoteFor("Paris needs 9.6 to 10.5 years", solar.text)).toContain("Paris");
  });
});
