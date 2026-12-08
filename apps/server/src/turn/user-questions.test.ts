/** Questions from a hands-on user test that were once answered for a different scope. */
import { describe, expect, it } from "vitest";
import type { Choose } from "../jev/client.ts";
import type { Conversation, Dimension, Filters, Plan, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import { requestedYears } from "./analysis.ts";
import { insight, operationOf } from "./insights.ts";
import { handleTurn } from "./turn.ts";

const values: Record<string, number> = { EU: 9, IND: 10, CHN: 20, JPN: 5, USA: 8, World: 100 };
const rows: ResultRow[] = Object.keys(values).flatMap((region) =>
  ["gcam", "tiam"].flatMap((modelName, i) =>
    ["Primary Energy", "Price|Carbon"].map((variable) => ({
      workspace_code: "world-headed", modelName, scenario: "PR_NDC_CP", variable, region, unit: "EJ/yr",
      years: { "2020": values[region], "2030": values[region] * (2 + i), "2050": values[region] * (i ? 4 : 1.5) },
    })),
  ),
);
rows.push({ ...rows[0], region: "India", years: { "2030": 1 } });
// Published under the plain name too, but not for primary energy.
rows.push({ ...rows[0], region: "China", variable: "Population" });
const select = (f: Filters) => rows.filter((r) => Object.entries(f).every(([d, v]) => !v?.length || v.includes(r[d as Dimension]!)));
const api: Results = {
  distinct: async (d, f) => [...new Set(select(f).map((r) => r[d]!))].sort(),
  rows: async (f) => structuredClone(select(f)),
  models: async () => [
    ...["GCAM", "TIAM", "REMIND", "China TIMES", "FORECAST", "OPEN-PROM"].map((name) => ({ id: name, name, institute: `${name} team`, type: "Partial equilibrium" })),
    { id: "mfa", name: "POLES-MFA", description: "Material flows." },
    { id: "gem", name: "GEM-E3", type: "Computable General Equilibrium" },
  ],
};
/** Only the task is classified; every value comes from wording. */
const classify = (route: string, request: string): Choose => async (questions) =>
  Object.fromEntries(Object.entries(questions).map(([key, q]) => {
    const choice = key === "route" ? route : key === "request" ? request : undefined;
    return [key, { question: q.question, options: q.options, choice, probabilities: choice ? { [choice]: 0.99 } : {}, noneProbability: choice ? 0.01 : 0.99, ms: 0, source: "jev" as const }];
  }));
async function chat(turns: string[], route = "analysis", request = "new") {
  const conversation: Conversation = { id: "c", title: "", messages: [] };
  let reply;
  for (const text of turns) {
    reply = await handleTurn(conversation, { text }, api, classify(route, request));
    conversation.messages.push({ id: "u", role: "user", text }, { id: "a", role: "assistant", text: reply.text, reply });
  }
  return reply!;
}

describe("user questions keep their whole scope", () => {
  it("compares every named region and model", async () => {
    expect((await chat(["Compare primary energy in India and China"])).plan?.filters.region).toEqual(["IND", "CHN"]);
    expect((await chat(["Compare primary energy in the US and Japan"])).plan?.filters.region).toEqual(["USA", "JPN"]);
    expect((await chat(["Compare GCAM and TIAM for primary energy in China"])).plan?.filters.modelName).toEqual(["gcam", "tiam"]);
    const next = await chat(["Show primary energy in China", "compare India and Japan"]);
    expect(next.plan?.filters).toMatchObject({ variable: ["Primary Energy"], region: ["IND", "JPN"] });
  });
  it("starts from the global study when the EU is compared with another place", async () => {
    expect((await chat(["Compare the EU and the US on primary energy in 2050"])).plan?.filters).toMatchObject({ workspace_code: ["world-headed"], region: ["EU", "USA"] });
  });
  it("does not read a country as the registry model of that name", async () => {
    const reply = await chat(["Compare GCAM and TIAM for primary energy in China"]);
    expect(reply.text).not.toContain("has no data");
    expect((await chat(["Which scenario has the lowest primary energy in China in 2050?"])).plan).toBeDefined();
  });
  it("never replaces an unknown place or model", async () => {
    for (const text of ["Show primary energy in Athens", "Show primary energy in paris", "Show primary energy in India vs Atlantis", "Show primary energy in China for REMIND"])
      expect((await chat([text])).plan, text).toBeUndefined();
    expect((await chat(["Compare REMIND and GCAM for primary energy in China"])).text).toContain("REMIND has no data");
  });
  it("adds a region without dropping the one shown", async () => {
    expect((await chat(["Show primary energy in India", "add China"], "analysis", "refine")).plan?.filters.region).toEqual(["IND", "CHN"]);
    const reply = await chat(["Show primary energy in India", "add Kenya"], "analysis", "refine");
    expect(reply.text).toContain("cannot be added");
    expect(reply.filters?.region).toEqual(["IND"]);
  });
  it("takes a correction as a change to the query shown", async () => {
    const start = "Show primary energy in India";
    expect((await chat([start, "no I meant China"], "analysis", "refine")).plan?.filters).toMatchObject({ variable: ["Primary Energy"], region: ["CHN"] });
    expect((await chat([start, "not India, Japan"], "analysis", "refine")).plan?.filters.region).toEqual(["JPN"]);
    expect((await chat([start, "no GCAM"], "analysis", "refine")).plan?.filters.modelName).toEqual(["tiam"]);
  });
  it("shows data of the model just described, also when an older query exists", async () => {
    for (const before of [[], ["Show primary energy in Japan"]]) {
      const turns = [...before, "Tell me about GCAM"];
      expect((await chat([...turns, "show its primary energy in China"])).plan?.filters).toMatchObject({ modelName: ["gcam"], region: ["CHN"] });
      expect((await chat([...turns, "who made it?"])).text).toContain("GCAM team");
    }
    expect((await chat(["Tell me about REMIND", "show its primary energy in China"])).plan).toBeUndefined();
  });
  it("never shows the world or other models for a name it cannot place", async () => {
    for (const text of ["Primary energy of London", "Show primary energy on Mars", "Narnia's primary energy", "Primary energy in China from WITCH", "Primary energy in India from MESSAGE", "Primary energy in China from the HAL9000 model", "Primary energy in China in 1850", "Δείξε μου primary energy στην Ελλάδα"])
      expect((await chat([text])).plan, text).toBeUndefined();
  });
  it("reads adjectives and lower-case names of places", async () => {
    const cases = { "Chinese primary energy": "CHN", "Japanese primary energy in 2030": "JPN", "American primary energy": "USA", "primary energy in the us": "USA" };
    for (const [text, region] of Object.entries(cases)) expect((await chat([text])).plan?.filters.region, text).toEqual([region]);
    expect((await chat(["South American primary energy"])).plan?.filters.region).not.toEqual(["USA"]);
  });
  it("uses the region code most models report", async () => {
    expect((await chat(["Which model has the highest primary energy in India in 2030?"])).text).toContain("tiam is highest in 2030: 30 EJ/yr");
  });
  it("does not keep a year without data", async () => {
    expect((await chat(["Show primary energy in China", "what about 2150?"], "analysis", "refine")).text).toContain("2020 to 2050");
    expect((await chat(["Show primary energy in China in 2150"])).years).toEqual([]);
  });
  it("gives the number, not the definition", async () => {
    expect((await chat(["What is the carbon price in China in 2030?"], "answer")).plan?.filters.variable).toEqual(["Price|Carbon"]);
    expect((await chat(["What is the carbon price?"], "answer")).plan).toBeUndefined();
  });
  it("keeps the region of the last availability question", async () => {
    expect((await chat(["Do you have any data for Japan?", "Show me the primary energy"])).plan?.filters.region).toEqual(["JPN"]);
  });
  it("shows the data of a compound request first", async () => {
    const reply = await chat(["Show primary energy in China and then which scenarios are available"]);
    expect(reply.plan).toBeDefined();
    expect(reply.text).toContain("which scenarios are available for this?");
  });
});

it("reads open and spoken year ranges", () => {
  expect(requestedYears("until 2050")).toContain("2010");
  expect(requestedYears("until 2050").at(-1)).toBe("2050");
  expect(requestedYears("after 2030")[0]).toBe("2031");
  expect(requestedYears("between 2030 and 2032")).toEqual(["2030", "2031", "2032"]);
  expect(requestedYears("in 2030 and 2050")).toEqual(["2030", "2050"]);
});

describe("direct answers", () => {
  const plan = (...series: ResultRow["years"][]) =>
    ({ rows: series.map((years, i) => ({ ...rows[0], modelName: `m${i}`, years })), years: [...new Set(series.flatMap((s) => Object.keys(s)))].sort() }) as Plan;
  it("recognises the operation", () => {
    for (const [text, kind] of [["How much does it drop?", "change"], ["When do emissions peak?", "extreme"], ["Which model is highest?", "rank"], ["How much CO2 in 2050?", "value"], ["Show emissions", undefined], ["Show peak load", undefined]])
      expect(operationOf(text!)?.kind, text).toBe(kind);
  });
  it("uses typed endpoints exactly and never a neighbouring year", () => {
    const data = plan({ "2030": 10, "2050": 5 }, { "2030": 10, "2045": 1, "2050": null });
    const answer = insight("How much does it drop?", data, requestedYears("2030 to 2050"))!;
    expect(answer.facts).toEqual(["m0: -5 EJ/yr (-50%), from 10 to 5"]);
    expect(answer.text).toContain("1 series lack");
  });
  it("gives no percentage from a zero or negative start", () => {
    expect(insight("How much does it change?", plan({ "2030": 0, "2050": 5 }), [])!.facts[0]).not.toContain("%");
    expect(insight("How much does it change?", plan({ "2030": -2, "2050": 5 }), [])!.facts[0]).not.toContain("%");
  });
  it("does not call the last reported year a peak", () => {
    const answer = insight("When does it peak?", plan({ "2030": 3, "2050": 1 , "2020": 1 }, { "2020": 1, "2030": 2, "2050": 4 }), [])!;
    expect(answer.text).toContain("1 of 2 series peak in 2030");
    expect(answer.facts[1]).toContain("no peak is seen");
  });
  it("does not call the first reported year a peak", () => {
    expect(insight("When does it peak?", plan({ "2020": 9, "2030": 2 }), [])!.text).toContain("No series peaks");
  });
  it("ranks series on one common year", () => {
    expect(insight("Which model is highest?", plan({ "2030": 3, "2050": null }, { "2030": 2, "2050": 9 }), [])!.text).toContain("m0 is highest in 2030");
  });
});

describe("follow-ups keep the query", () => {
  const start = "Show primary energy in India";
  // The classifier calls everything new: wording alone must be enough.
  const filters = async (...turns: string[]) => (await chat([start, ...turns])).plan?.filters;
  it("removes, keeps and replaces by name", async () => {
    expect((await filters("remove GCAM"))?.modelName).toEqual(["tiam"]);
    expect((await filters("only GCAM"))?.modelName).toEqual(["gcam"]);
    expect((await filters("only gcam", "only gcam"))?.modelName).toEqual(["gcam"]);
    expect((await filters("replace India with Japan"))?.region).toEqual(["JPN"]);
    expect((await filters("only GCAM", "all models"))?.modelName).toEqual(["gcam", "tiam"]);
    expect((await filters("only GCAM", "go back"))?.modelName).toEqual(["gcam", "tiam"]);
  });
  it("never removes the last value or something not shown", async () => {
    for (const [turns, why] of [[["only GCAM", "remove GCAM"], "only model shown"], [["remove nuclear"], "nothing was removed"], [["remove Japan"], "not in this query"]] as const) {
      const reply = await chat([start, ...turns]);
      expect(reply.plan).toBeUndefined();
      expect(reply.text).toContain(why);
      expect(reply.filters?.variable).toEqual(["Primary Energy"]);
    }
  });
  it("survives side questions and messages it cannot read", async () => {
    for (const aside of ["what is GCAM?", "what is the Paris Agreement?", "what unit is this?", "make it a bar chart", "thanks", "blah blah", "open the application library"])
      expect((await filters(aside, "now 2030")), aside).toMatchObject({ variable: ["Primary Energy"], region: ["IND"] });
  });
  it("answers questions about the result shown", async () => {
    expect((await chat([start, "what unit is this?"])).text).toContain("EJ/yr");
    expect((await chat([start, "which is higher in 2050?"])).text).toContain("tiam is highest in 2050");
    expect((await chat([start, "and the lowest?"])).text).toContain("gcam is lowest in 2050");
  });
  it("starts clean after a cancel", async () => {
    expect((await chat([start, "start over", "remove GCAM"])).plan).toBeUndefined();
  });
});

describe("models, projects and studies", () => {
  const ask = (...turns: string[]) => chat(turns, "none");
  it("counts, lists and filters models", async () => {
    expect((await ask("How many models are there in IAM PARIS?")).text).toContain("8 models");
    expect((await ask("Which models are general equilibrium?")).facts).toEqual(["GEM-E3 — Computable General Equilibrium"]);
  });
  it("puts two models side by side", async () => {
    const reply = await ask("What's the difference between GCAM and TIAM?");
    expect(reply.title).toBe("GCAM and TIAM");
    expect((await ask("Who developed TIAM and GCAM?")).facts).toEqual(["TIAM: TIAM team", "GCAM: GCAM team"]);
    expect((await ask("How does GCAM differ from MESSAGE?")).text).toContain("no model called “MESSAGE”");
  });
  it("says when a name is not exactly, or not at all, in the registry", async () => {
    expect((await ask("What is POLES?")).text).toContain("no entry called exactly “POLES”");
    expect((await ask("Tell me about the FOOBAR model")).text).toContain("no description of “FOOBAR”");
  });
  it("does not read everyday words as models", async () => {
    expect((await ask("What is a forecast?")).source).not.toBe("IAMPARIS model registry");
    expect((await ask("Open GraphMaker")).title).not.toBe("OPEN-PROM");
  });
  it("describes projects and studies in their own words, and follows up", async () => {
    expect((await ask("Tell me about the IAM COMPACT project")).text).toContain("EU-funded research project");
    expect((await ask("What is TRANSIENCE?")).title).toBe("TRANSIENCE");
    const study = "What is the study Where is the world headed about?";
    expect((await ask(study)).text).toContain("multi-model analysis");
    expect((await ask(study, "which models does it use?")).facts).toEqual(["gcam", "tiam"]);
  });
});
