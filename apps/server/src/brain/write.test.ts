import { describe, expect, it } from "vitest";
import type { Decision } from "../shared/types.ts";
import type { Passage } from "./knowledge.ts";
import type { Complete } from "./llm.ts";
import { excerpt, problemWith, sentencesOf, splitHeadline, writeAnswer } from "./write.ts";

const passages: Passage[] = [
  { id: "a", kind: "study", title: "Buildings study", heading: "Findings", text: "Heat pumps cover 61% of heat demand by 2050 in the electrification scenario. Renovation rates have to double.", path: "/results/a" },
  { id: "b", kind: "model", title: "PRIMES", text: "PRIMES is a partial equilibrium model of the European energy system.", path: "/models/1" },
];
const writes =
  (text: string): Complete =>
  async (o) => {
    if (o.prefill === "Verdict:") return { text: o.user.includes("half of all homes") ? " Wrong" : " Supported", confidence: 1, ms: 1, tokens: { input: 1, output: 1 }, model: "test" };
    return { text, confidence: 1, ms: 1, tokens: { input: 1, output: 9 }, model: "test" };
  };
const ask = async (text: string) => {
  const trace: Decision[] = [];
  const shown: string[] = [];
  const answer = await writeAnswer("What did it find?", passages, writes(text), trace, (t) => shown.push(t));
  return { answer, shown: shown.join(""), trace };
};

describe("written answers", () => {
  it("splits sentences, not decimals or abbreviations", () => {
    expect(splitHeadline("Warming stays below 1.5 degrees [1]. It needs e.g. wind.")).toEqual(["Warming stays below 1.5 degrees [1].", "It needs e.g. wind."]);
    expect(sentencesOf("One is here. Two is there. Three.")).toHaveLength(3);
  });
  it("cuts an excerpt at a sentence end", () => expect(excerpt("One two three. Four five six. Seven.", 4)).toBe("One two three."));
  it("shows a grounded answer and numbers its sources in order of use", async () => {
    const { answer } = await ask("PRIMES is a model of the European energy system [2]. Heat pumps cover 61% of heat demand by 2050 [1].");
    expect(answer?.headline).toBe("PRIMES is a model of the European energy system.");
    expect(answer?.sources.map((s) => s.title)).toEqual(["PRIMES", "Buildings study: Findings"]);
    expect(answer?.text).toContain("[2]");
  });
  it("refuses a number its source does not have, and quotes instead", async () => {
    const { answer, shown } = await ask("Heat pumps cover 75% of heat demand by 2050 [1]. Renovation rates double [1].");
    expect(answer?.headline).toContain("61%");
    expect(shown).not.toContain("75");
  });
  it("refuses a number that only another passage has", () => {
    expect(problemWith("PRIMES covers 61% of heat demand [2].", passages, "")).toMatch(/61/);
  });
  it("refuses a claim without a number that its source does not make", () => {
    expect(problemWith("Nuclear reactors became cheaper because governments subsidised uranium mining [1].", passages, "")).toMatch(/Too little/);
  });
  it("drops a weak later sentence but keeps the answer", async () => {
    const { answer, shown } = await ask("Heat pumps cover 61% of heat demand by 2050 [1]. Another 900 million households follow [1]. Renovation rates have to double [1].");
    expect(answer?.text).toBe("Renovation rates have to double [1].");
    expect(shown).not.toContain("900");
  });
  it("drops a sentence that its source does not carry on a second reading", async () => {
    const { answer, shown } = await ask("Heat pumps cover 61% of heat demand by 2050 [1]. Renovation rates double in half of all homes by 2050 [1].");
    expect(answer?.headline).toContain("61%");
    expect(`${answer?.text} ${shown}`).not.toContain("half of all homes");
  });
  it("says nothing when the passages do not answer", async () => expect((await ask("NOT FOUND")).answer).toBeUndefined());
  it("quotes the best passage without a model", async () => {
    const answer = await writeAnswer("What did it find?", passages, undefined, []);
    expect(answer?.headline).toContain("Heat pumps cover 61%");
    expect(answer?.sources).toHaveLength(1);
  });
});
