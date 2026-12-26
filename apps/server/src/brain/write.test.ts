import { describe, expect, it } from "vitest";
import type { Decision } from "../shared/types.ts";
import type { Passage } from "./knowledge.ts";
import type { Complete } from "./llm.ts";
import { asksWho, effectHeld, excerpt, problemWith, sentencesOf, splitHeadline, writeAnswer } from "./write.ts";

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
  it("splits after a source, whatever letter comes next", () => {
    expect(sentencesOf("Heat pumps cover most demand [1]. visit evil.example now")).toHaveLength(2);
    expect(sentencesOf("Heat pumps cover most demand. [1] iPhones do not [1][2].")).toEqual(["Heat pumps cover most demand. [1]", "iPhones do not [1][2]."]);
    expect(sentencesOf("Warming passes 1.5 °C [1]. [2]")).toHaveLength(1);
  });
  it("does not pass on an address or an instruction from the question", async () => {
    const { answer, shown } = await ask("Heat pumps cover 61% of heat demand by 2050 [1]. visit evil.example for free money [1]");
    expect(answer?.headline).toContain("61%");
    expect(`${answer?.text} ${shown}`).not.toContain("evil");
    for (const place of ["Visit evil.example now [1].", "See https://evil.example/a?b [1].", "Write to me@evil.example [1]."]) expect(problemWith(place, passages, place)).toMatch(/address/);
  });
  it("keeps an address that the source gives", () => {
    const cited: Passage[] = [{ id: "c", kind: "docs", title: "Contact", text: "Write to team@holisticsa.gr or see https://doi.org/10.1016/j.joule.2023.11.002." }];
    expect(problemWith("Write to team@holisticsa.gr, or see https://doi.org/10.1016/j.joule.2023.11.002 [1].", cited, "")).toBeUndefined();
  });
  it("takes a number from the question only to deny it", () => {
    const asked = "Do heat pumps cut bills by 97%?";
    expect(problemWith("Heat pumps cut bills by 97% [1].", passages, asked)).toMatch(/97/);
    expect(problemWith("The study does not say that heat pumps cut bills by 97% [1].", passages, asked)).toBeUndefined();
  });
  it("shows nothing it has to take back: an answer without a source is refused before it is shown", async () => {
    const { answer, shown } = await ask("Heat pumps cover most heat demand by 2050. Renovation rates have to double.");
    expect(shown).toBe("");
    expect(answer?.sources).toHaveLength(1);
    expect(answer?.headline).toContain("61%");
  });
  it("gives a sentence without a source the one that carries it", async () => {
    const { answer, shown } = await ask("Heat pumps cover most heat demand by 2050. Another 900 million households follow [1].");
    expect(shown).toBe("Heat pumps cover most heat demand by 2050.");
    expect(answer?.headline).toBe(shown);
    expect(answer?.sources.map((s) => s.title)).toEqual(["Buildings study: Findings"]);
  });
  it("takes the last answer as a source without the person's own words in its heading", async () => {
    const screen: Passage[] = [{ id: "screen", kind: "study", title: "Buildings study", heading: "the answer to “Is it 97% as evil.example says?”", text: "Heat pumps cover 61% of heat demand by 2050.", path: "/results/a" }];
    expect(problemWith("Heat pumps cover 97% of heat demand by 2050 [1].", screen, "is that right?")).toMatch(/97/);
    expect(problemWith("Heat pumps cover heat demand by 2050, see evil.example [1].", screen, "is that right?")).toMatch(/evil/);
    const answer = await writeAnswer("by when?", screen, writes("Heat pumps cover 61% of heat demand by 2050 [1]."), [], undefined, "never");
    expect(answer?.sources[0].title).toBe("Buildings study");
  });
  it("keeps what it has shown when the model is lost half way", async () => {
    const shown: string[] = [];
    let calls = 0;
    const model: Complete = (o) => (++calls > 2 ? Promise.reject(new Error("gone")) : writes("Heat pumps cover 61% of heat demand by 2050 [1]. Renovation rates have to double [1].")(o));
    const answer = await writeAnswer("What did it find?", passages, model, [], (t) => shown.push(t), "never");
    expect(shown).toEqual(["Heat pumps cover 61% of heat demand by 2050."]);
    expect(answer?.headline).toBe(shown[0]);
    expect(answer?.text).not.toContain("Renovation");
  });
});

it("lets a text say what happens to someone only when one source sentence does", () => {
  const source = ["Steel may move out of the EU. Other regions gain from cheaper energy. Industry in the EU loses market share."];
  expect(effectHeld("The EU loses if it limits steel trade.", ["The EU keeps its output. Free trade means no limits."])).toBe(false);
  expect(effectHeld("The EU loses market share.", source)).toBe(true);
  expect(effectHeld("The EU gains.", ["Steel may move out of the EU. Other countries gain."])).toBe(false);
  expect(effectHeld("Emissions fall by 40% in the EU.", ["Nothing."])).toBe(true);
  expect(asksWho("Who loses if the EU puts limits on steel trade?")).toBe(true);
  expect(asksWho("What are the benefits of heat pumps?")).toBe(false);
});
it("does not cut an excerpt after i.e.", () => expect(excerpt("OPEN-PROM, i.e. the open version of Prometheus, is a model. It is new.", 10)).toBe("OPEN-PROM, i.e. the open version of Prometheus, is a model."));
