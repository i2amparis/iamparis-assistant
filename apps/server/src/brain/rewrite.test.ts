import { describe, expect, it } from "vitest";
import type { Conversation } from "../shared/types.ts";
import { timesReached } from "./again.ts";
import { exchanges, faithful, noAnswer, rewrite } from "./rewrite.ts";

const talk = {
  id: "1",
  title: "",
  last: { line: "data | trend | solar electricity generation | India | - | - | 2050" },
  messages: [
    { id: "a", role: "user", text: "solar in India" },
    { id: "b", role: "assistant", text: "", reply: { kind: "result", headline: "Solar electricity generation in India grows ninefold.", text: "", trace: [] } },
  ],
} as unknown as Conversation;
const writes = (text: string) => async () => ({ text, confidence: 1, ms: 1, tokens: { input: 1, output: 1 }, model: "test" });

describe("a follow-up as a full question", () => {
  it("shows the model what was asked, the headline and the plan", () => {
    expect(exchanges(talk)).toBe("Q: solar in India\nA: Solar electricity generation in India grows ninefold. (solar electricity generation, India, 2050)");
  });
  it("uses a rewrite that only names what was said", async () => {
    expect(await rewrite("double by when?", talk, writes("When does solar electricity generation in India double?"), [])).toBe("When does solar electricity generation in India double?");
  });
  it("refuses places, models and numbers nobody named", async () => {
    for (const full of ["When does solar in China double?", "Does GCAM show solar in India doubling?", "Does solar in India double by 2040?", "Does the IAMC show solar in India doubling?"]) expect(await rewrite("double by when?", talk, writes(full), [])).toBeUndefined();
    expect(faithful("Solar in India in 2050", "solar in India, 2050")).toBe(true);
  });
  it("leaves a message that stands alone, and works without a model", async () => {
    expect(await rewrite("what is GCAM", talk, writes("same"), [])).toBeUndefined();
    expect(await rewrite("double by when?", talk, undefined, [])).toBeUndefined();
  });
  it("is off when the switch says so", async () => {
    const seen: string[] = [];
    process.env.REWRITE = "off";
    try {
      const { answerTurn } = await import("./answer.ts");
      const reply = await answerTurn(structuredClone(talk), { text: "zzz qqq?" } as never, { write: async (p: { system?: string }) => (seen.push(p.system ?? ""), { text: "outside", confidence: 0.1, ms: 1, tokens: { input: 1, output: 1 }, model: "test" }) } as never);
      expect(reply.trace.some((t) => t.subject === "rewrite")).toBe(false);
      expect(seen.some((x) => x.includes("Full:"))).toBe(false);
    } finally {
      delete process.env.REWRITE;
    }
  });
  it("knows a reply that has no answer", () => {
    expect(noAnswer({ headline: "I could not find an answer to that on IAM PARIS." })).toBe(true);
    expect(noAnswer({ headline: "CO2 emissions in Spain fall by 34%." })).toBe(false);
  });
});

describe("when a level is reached", () => {
  const row = (years: Record<string, number>) => ({ modelName: "A", scenario: "s", region: "Africa", variable: "x", unit: "EJ/yr", workspace_code: "w", years }) as unknown as Parameters<typeof timesReached>[0][number];
  it("finds the first year at twice the 2020 level, or says how far it gets", () => {
    expect(timesReached([row({ 2020: 2, 2030: 3, 2035: 4.1, 2050: 7 })], 2)).toMatchObject({ year: "2035" });
    expect(timesReached([row({ 2020: 2, 2050: 1.4 })], 0.5)).toEqual({ year: undefined, last: "2050", ratio: 0.7 });
  });
});
