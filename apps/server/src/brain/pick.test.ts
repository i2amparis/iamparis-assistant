import { describe, expect, it } from "vitest";
import type { Decision } from "../shared/types.ts";
import type { Passage } from "./knowledge.ts";
import type { Complete } from "./llm.ts";
import { headlineOf, linesOf, theirVoice } from "./pick.ts";
import { quoteAnswer, writeAnswer } from "./write.ts";

const passages: Passage[] = [
  {
    id: "study:homes:results",
    kind: "study",
    title: "Homes",
    heading: "Results",
    text: "Heat pumps cover 61% of heat demand by 2050. This needs a stronger grid. Homes were reviewed by Smith et al. (2020) before.",
    path: "/results/homes",
  },
  {
    id: "study:cars:results",
    kind: "study",
    title: "Cars",
    text: "Electric cars cut oil use by half before 2045 in every scenario.",
    path: "/results/cars",
  },
];
/** A model that picks these numbers this surely, and notes whether it was asked to write. */
const model = (numbers: string, sure = 0.95) => {
  const asked: string[] = [];
  const write: Complete = async (o) => {
    asked.push(o.prefill ?? "write");
    const text =
      o.prefill === "Numbers:"
        ? numbers
        : o.prefill === "Verdict:"
          ? "Supported"
          : "Electric cars cut oil use by half before 2045 [2].";
    return { text, confidence: sure, ms: 1, tokens: { input: 1, output: 1 }, model: "test" };
  };
  return { write, asked };
};
const ask = async (question: string, numbers: string, sure?: number) => {
  const { write, asked } = model(numbers, sure);
  const trace: Decision[] = [];
  const shown: [string, boolean][] = [];
  const answer = await writeAnswer(question, passages, write, trace, (s, h) => shown.push([s, h]));
  return { answer, asked, trace, shown };
};

describe("picked sentences", () => {
  it("joins a sentence to the one it leans on and leaves references out", () =>
    expect(linesOf("How many homes use heat pumps?", passages).map((l) => l.text)).toEqual([
      "Heat pumps cover 61% of heat demand by 2050. This needs a stronger grid.",
      "Electric cars cut oil use by half before 2045 in every scenario.",
    ]));
  it("shows them in the site's words, each with its source", async () => {
    const { answer, asked, shown, trace } = await ask("What share of heat is from heat pumps?", "1, 2");
    expect(asked).toEqual(["Numbers:"]);
    expect(answer?.headline).toBe("Heat pumps cover 61% of heat demand by 2050.");
    expect(answer?.text).toBe(
      "This needs a stronger grid. [1] Electric cars cut oil use by half before 2045 in every scenario. [2]",
    );
    expect(answer?.sources.map((s) => s.title)).toEqual(["Homes: Results", "Cars"]);
    expect(shown[0]).toEqual(["Heat pumps cover 61% of heat demand by 2050.", true]);
    expect(trace[0].outcome).toBe("accepted");
  });
  it("says nothing when the model is sure that no sentence answers", async () => {
    const { answer, asked } = await ask("What does a heat pump cost?", "0");
    expect(answer).toBeUndefined();
    expect(asked).toEqual(["Numbers:"]);
  });
  it("writes when the pick is unsure, but never a yes or no", async () => {
    expect((await ask("What do electric cars change?", "1", 0.5)).asked).toContain("Answer:");
    const whether = await ask("Do electric cars save oil?", "1", 0.5);
    expect(whether.answer).toBeUndefined();
    expect(whether.asked).toEqual(["Numbers:"]);
  });
  it("writes how a study was done", async () =>
    expect((await ask("How was the study done?", "1")).asked).not.toContain("Numbers:"));
  it("quotes only a sentence that fits, where a chart is the other answer", async () => {
    const quote = (fits: boolean) =>
      quoteAnswer("Do heat pumps help?", passages, model("1").write, [], () => fits);
    expect((await quote(true))?.headline).toContain("61%");
    expect(await quote(false)).toBeUndefined();
  });
});

describe("headlines from the site's words", () => {
  it("drops a linking word and says whose “we” it is", () => {
    expect(headlineOf("However, we find that costs fall.").headline).toBe("Costs fall.");
    expect(theirVoice("In 2030 we assume low prices.")).toBe("In 2030 they assume low prices.");
  });
  it("never cuts what qualifies a finding", () => {
    const long = `Steel output falls by a fifth in ${"northern and southern and ".repeat(7)}eastern regions, while exports rise in two of the four models.`;
    expect(headlineOf(long).headline).toBe(long);
  });
});
