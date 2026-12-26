import { describe, expect, it } from "vitest";
import type { ChartContext, Conversation, Filters, Reply, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import { filterStudies } from "../tools/studies.ts";
import { answerTurn, inFull } from "./answer.ts";

/*
 * Whole turns without a model: what the wording rules and the data lookup must get right whoever
 * reads the question.
 */

type Study = Record<"variable" | "region" | "modelName" | "scenario", string[]>;
const main: Study = {
  variable: [
    "Capacity|Electricity|Solar",
    "Emissions|CO2",
    "Emissions|CO2|Energy|Demand|Transportation",
    "Final Energy",
    "Secondary Energy|Electricity",
    "Secondary Energy|Electricity|Solar",
    "Secondary Energy|Electricity|Wind",
  ],
  region: ["World", "EU", "DEU", "IND", "India"],
  modelName: ["e3me", "gcam"],
  scenario: ["PR_Baseline", "PR_CurPol_CP", "PR_CurPol_EI", "PR_NDC_CP"],
};
/** What each study publishes; every other study has nothing. */
const published: Record<string, Study> = {
  "world-headed": main,
  "eu-headed": { ...main, region: ["EU"], scenario: ["PR_WWH_CP", "PR_WWH_NDC"] },
  "transp-transf": { ...main, variable: ["Emission Factor|CO2|Tailpipe|Diesel Car"] },
  "circularity-in-eu-plastic-packaging": {
    variable: ["Waste Generation|Plastics"],
    region: ["EU"],
    modelName: ["M"],
    scenario: ["S"],
  },
};
const fields = ["variable", "region", "modelName", "scenario"] as const;
/** "India" by name is listed but empty, and e3me ran one scenario of the world study. */
const has = (r: ResultRow) =>
  r.region !== "India" &&
  !(r.workspace_code === "world-headed" && r.modelName === "e3me" && r.scenario !== "PR_CurPol_CP");
function rowsOf(filters: Filters): ResultRow[] {
  return (filters.workspace_code ?? Object.keys(published)).flatMap((code) => {
    const study = published[code];
    if (!study) return [];
    let rows = [
      { workspace_code: code, unit: "Mt CO2/yr", years: { "2030": 10, "2040": 8, "2050": 5 } },
    ] as unknown as ResultRow[];
    for (const f of fields)
      rows = rows.flatMap((r) =>
        study[f]
          .filter((v) => !filters[f] || filters[f].includes(v))
          .map((v) => ({ ...r, [f]: v })),
      );
    return rows.filter(has);
  });
}
const api: Results = {
  distinct: async (d, filters) => [...new Set(rowsOf(filters).map((r) => r[d]!))].sort(),
  rows: async (filters) => rowsOf(filters),
};
const conversation = (): Conversation => ({ id: "test", title: "Test", messages: [] });
/** One turn, kept in the conversation as the API keeps it. */
async function say(
  c: Conversation,
  text: string,
  {
    results = api,
    path = "/",
    chart,
  }: { results?: Results; path?: string; chart?: ChartContext } = {},
): Promise<Reply> {
  const reply = await answerTurn(c, { text, context: { path, chart } }, { api: results });
  c.messages.push(
    { id: `${c.messages.length}`, role: "user", text },
    { id: `${c.messages.length + 1}`, role: "assistant", text: reply.text, reply },
  );
  return reply;
}
const once = (text: string, options?: Parameters<typeof say>[2]) =>
  say(conversation(), text, options);

describe("numbers", () => {
  it("says how old they are when the results service is down", async () => {
    const down: Results = { ...api, rows: (f, saved) => (saved?.(Date.now() - 3 * 3600_000), api.rows(f)) };
    const reply = await once("Compare CO2 emissions in Europe in 2050", { results: down });
    expect(reply.notes?.[0]).toBe("The results service does not answer right now. These numbers were read from it 3 hours ago.");
    expect((await once("Compare CO2 emissions in Europe in 2050")).notes?.join(" ") ?? "").not.toMatch(/does not answer/);
  });
  it("answers a full request in one turn, with a chart to open", async () => {
    const reply = await once("Compare CO2 emissions in Europe in 2050");
    expect(reply.kind).toBe("result");
    expect(reply.filters).toMatchObject({
      workspace_code: ["eu-headed"],
      variable: ["Emissions|CO2"],
      region: ["EU"],
    });
    expect(reply.actions?.[0]).toMatchObject({
      type: "chart.apply",
      patch: { selectedWorkspace: "eu-headed" },
    });
    expect(reply.followups!.length).toBeGreaterThanOrEqual(2);
  });
  it("assumes the world and the study's main scenarios, and marks them as assumed", async () => {
    const reply = await once("CO2 emissions");
    expect(reply.filters).toMatchObject({
      region: ["World"],
      scenario: ["PR_CurPol_CP", "PR_NDC_CP"],
    });
    const assumed = reply.scope!.filter((chip) => chip.assumed).map((chip) => chip.key);
    expect(assumed).toEqual(expect.arrayContaining(["workspace_code", "region", "scenario"]));
  });
  it("adds and narrows scenarios, keeping only models that ran them", async () => {
    const c = conversation();
    await say(c, "CO2 emissions in the world");
    const more = await say(c, "add baseline");
    expect(more.filters!.scenario).toEqual(["PR_CurPol_CP", "PR_NDC_CP", "PR_Baseline"]);
    const fewer = await say(c, "only NDC");
    expect(fewer.filters).toMatchObject({ scenario: ["PR_NDC_CP"], modelName: ["gcam"] });
  });
  it("narrows to one model and keeps the rest", async () => {
    const c = conversation();
    await say(c, "CO2 emissions in the EU");
    const reply = await say(c, "only GCAM");
    expect(reply.filters).toMatchObject({
      modelName: ["gcam"],
      region: ["EU"],
      variable: ["Emissions|CO2"],
    });
  });
  it("moves to a study that has the place asked for", async () => {
    const c = conversation();
    await say(c, "CO2 emissions in the EU");
    const reply = await say(c, "same for Germany");
    expect(reply.filters).toMatchObject({ workspace_code: ["world-headed"], region: ["DEU"] });
  });
  it("says so when no study has the place", async () => {
    const reply = await once("CO2 emissions in Japan");
    expect(reply.kind).toBe("answer");
    expect(reply.headline).toMatch(/No study here publishes .* for Japan/);
    expect(reply.plan).toBeUndefined();
  });
  it("keeps the detail that was named, and the region code that has data", async () => {
    const reply = await once("CO2 emissions from transport in India");
    expect(reply.filters).toMatchObject({
      variable: ["Emissions|CO2|Energy|Demand|Transportation"],
      region: ["IND"],
    });
  });
  it("reads misspelled words as meant", async () => {
    const reply = await once("co2 emisions in germny 2050");
    expect(reply.trace[0]).toMatchObject({ subject: "spelling" });
    expect(reply.filters).toMatchObject({ variable: ["Emissions|CO2"], region: ["DEU"] });
  });
  it("uses the study of a project that is named", async () => {
    const reply = await once("TRANSIENCE results for plastic waste generation");
    expect(reply.filters!.workspace_code).toEqual(["circularity-in-eu-plastic-packaging"]);
  });
  it("leaves out the model that reports another unit, and says so", async () => {
    const mixed: Results = {
      ...api,
      distinct: async (d, f) => (d === "modelName" ? ["e3me", "gcam", "tiam"] : api.distinct(d, f)),
      rows: async (f) => {
        const rows = rowsOf({ ...f, modelName: ["gcam"] });
        return ["e3me", "gcam", "tiam"].flatMap((modelName) =>
          rows.map((r) => ({ ...r, modelName, unit: modelName === "tiam" ? "TWh/yr" : r.unit })),
        );
      },
    };
    const reply = await once("CO2 emissions in the EU", { results: mixed });
    expect(reply.filters!.modelName).toEqual(["e3me", "gcam"]);
    expect(reply.notes!.join(" ")).toMatch(/TIAM reports this in another unit and is left out/);
  });
});

describe("the conversation", () => {
  it("answers a definition in between and keeps the query", async () => {
    const c = conversation();
    await say(c, "CO2 emissions in the EU");
    const before = structuredClone(c.draft);
    expect((await say(c, "what's an NDC?")).headline).toContain("climate pledge");
    expect(c.draft).toEqual(before);
    expect((await say(c, "only GCAM")).filters!.region).toEqual(["EU"]);
  });
  it("keeps the query when the results service fails, and never says “not published”", async () => {
    const c = conversation();
    await say(c, "CO2 emissions in the EU");
    const before = structuredClone(c.draft);
    const down = async () => {
      throw new Error("The IAMPARIS results service is unavailable.");
    };
    const reply = await say(c, "same for Germany", { results: { distinct: down, rows: down } });
    expect(reply.kind).toBe("error");
    expect(`${reply.headline} ${reply.text}`).not.toMatch(/publish/);
    expect(reply.followups!.length).toBeGreaterThanOrEqual(2);
    expect(c.draft).toEqual(before);
  });
  it("starts over on request", async () => {
    const c = conversation();
    await say(c, "CO2 emissions in the EU");
    await say(c, "cancel");
    expect(c.draft).toBeUndefined();
    expect(c.last).toBeUndefined();
  });
  it("answers a button of the old version with a way on, changing nothing", async () => {
    const c = conversation();
    await say(c, "CO2 emissions in the EU");
    const before = structuredClone(c.draft);
    const reply = await answerTurn(c, { token: "old", option: "years" }, { api });
    expect(reply.followups!.length).toBeGreaterThanOrEqual(2);
    expect(c.draft).toEqual(before);
  });
});

describe("the open chart", () => {
  const chart: ChartContext = {
    workspace: "eu-headed",
    filters: { variable: ["Emissions|CO2"], region: ["EU"], scenario: ["PR_WWH_CP"] },
    years: [2030, 2050],
    visualizationType: "line",
  };
  it("says what it shows, from its own filters", async () => {
    const reply = await once("What does my chart show?", { path: "/analysis", chart });
    expect(reply.kind).toBe("result");
    expect(reply.filters).toMatchObject({
      workspace_code: ["eu-headed"],
      scenario: ["PR_WWH_CP"],
    });
  });
  it("switches its type through an action the person clicks", async () => {
    const reply = await once("Make it a bar chart", { path: "/analysis", chart });
    expect(reply.actions).toEqual([
      {
        type: "chart.apply",
        label: "Show as bar chart",
        patch: { visualizationType: "bar" },
      },
    ]);
  });
});

describe("studies, tools, models and pages", () => {
  it("reads sector and country from who someone is", async () => {
    const reply = await once(
      "I work on industry policy at the German economics ministry. Which studies matter to me?",
    );
    const [first] = filterStudies({ sector: ["industry"], region: ["germany"] });
    expect(reply.kind).toBe("studies");
    expect(reply.studies![0].code).toBe(first.code);
    expect(reply.actions?.[0]).toMatchObject({
      type: "navigate",
      path: "/results?sector=industry&region=germany",
    });
  });
  it("widens the region rather than return nothing, and says so", async () => {
    expect(filterStudies({ sector: ["buildings"], region: ["greece"] })).toHaveLength(0);
    const reply = await once("I work on buildings policy for the Greek government");
    expect(reply.studies!.length).toBeGreaterThan(0);
    expect(reply.text).toContain("None is only about Greece, so these are EU-wide.");
  });
  it("lists a project's studies", async () => {
    const reply = await once("what studies does TRANSIENCE have?");
    expect(reply.headline).toContain("6 studies fit TRANSIENCE");
    expect(reply.actions?.[0]).toMatchObject({ path: "/results?project=transience" });
  });
  it("answers a named tool with its library page", async () => {
    const reply = await once("where can I find Aqueduct?");
    expect(reply.apps!.map((app) => app.title)).toEqual(["Aqueduct"]);
    expect(reply.actions).toEqual([
      { type: "navigate", label: "Open its page", path: reply.apps![0].path },
    ]);
  });
  it("finds tools by what they are for and by type", async () => {
    const ndc = await once("Is there a tool to explore countries' NDCs?");
    expect(ndc.apps![0].title).toBe("NDC Explorer");
    const maps = await once("are there apps with interactive maps for water?");
    expect(maps.selection?.[0]).toMatchObject({
      key: "type",
      values: [{ id: "Interactive Maps" }],
    });
    for (const app of maps.apps!)
      expect(app.chips.some((chip) => chip.label === "Interactive Maps")).toBe(true);
  });
  it("does not offer other tools for one the library does not have", async () => {
    const reply = await once("where is the Frobnicator tool?");
    expect(reply.apps).toBeUndefined();
    expect(reply.headline).toMatch(/has nothing on/);
  });
  it("describes a model and links to its page", async () => {
    const reply = await once("tell me about GCAM");
    expect(reply.headline).toContain("Joint Global Change Research Institute");
    expect(reply.actions?.[0]).toMatchObject({ type: "navigate", path: "/models/30" });
  });
  it.each([
    ["where can I find TRANSIENCE?", "/results/transience"],
    ["where can I find the application library?", "/application_library"],
    ["where is the GraphMaker tool?", "/analysis"],
  ])("opens a page only on a click: %s", async (text, path) => {
    const reply = await once(text);
    expect(reply.kind).toBe("navigation");
    expect(reply.actions).toEqual([{ type: "navigate", label: "Go to page", path }]);
  });
});

describe("follow-ups keep what is under discussion", () => {
  const talk = async (first: string, ...rest: string[]) => {
    const c = conversation();
    let reply = await say(c, first);
    for (const t of rest) reply = await say(c, t);
    return { c, reply };
  };
  it("reads the last answer's cards, a doubt, a price and a goodbye for what they are", async () => {
    expect((await talk("are the climate models all wrong?")).reply.headline).toMatch(/^Trust them as careful/);
    expect((await talk("CO2 emissions in the EU", "who checked it")).reply.headline).toMatch(/peer-reviewed/);
    expect((await talk("CO2 emissions in the EU", "who can I ask about it")).reply.headline).toMatch(/contact page/);
    expect((await talk("CO2 emissions in the EU", "does it cost anything to use this")).reply.headline).toMatch(/free to read/);
    expect((await talk("CO2 emissions in the EU", "who pays for all this")).reply.headline).toMatch(/fund/);
    expect((await talk("CO2 emissions in the EU", "so which one do you believe")).reply.headline).toMatch(/^No single model is best/);
    expect((await talk("how is the data structured")).reply.headline).toMatch(/^One row for each model/);
    expect((await talk("I have no idea where to begin")).reply.headline).toMatch(/^Start with a question/);
    expect((await talk("CO2 emissions in the EU", "ok bye thx")).reply.headline).toBe("You're welcome.");
  });
  it("keeps the subject after a remark about the site", async () => {
    const { reply } = await talk("gas is clean why are you against it");
    expect(reply.headline).toMatch(/does not campaign/);
  });
  it("declines personal advice and offers the results instead", async () => {
    const { reply } = await talk("CO2 emissions in the EU", "should I buy allowances");
    expect(reply.headline).toMatch(/cannot advise/);
    expect(reply.followups!.length).toBeGreaterThan(1);
  });
  it("sends people who want to publish or need a person to the team", async () => {
    for (const t of ["how do I get my results on the site", "I want to add my model to the platform", "can someone help me"])
      expect((await talk(t)).reply.actions?.[0]).toMatchObject({ path: "/contact" });
  });
  it("asks what to change after a bare no, in any language", async () => {
    for (const no of ["no", "nein"]) expect((await talk("CO2 emissions in the EU", no)).reply.headline).toMatch(/What should I change/);
  });
  it("swaps one place and keeps the other", async () => {
    const { c } = await talk("CO2 emissions in Germany and India", "sorry, the EU not India");
    expect(c.last?.places).toEqual(expect.arrayContaining(["Germany", "EU"]));
    expect(c.draft?.filters.region).not.toContain("IND");
  });
  it("stays with the tool just described, and finds the next one by subject", async () => {
    expect((await talk("What is the Global Solar Atlas?")).reply.headline).toMatch(/^Global Solar Atlas/);
    expect((await talk("What is the Global Solar Atlas?", "How do I open it?")).reply.headline).toMatch(/^Open Global Solar Atlas/);
    expect((await talk("What is the Global Solar Atlas?", "Who runs it?")).reply.headline).toMatch(/^Global Solar Atlas was made by/);
    expect((await talk("What is the Global Solar Atlas?", "And wind?")).reply.headline).toMatch(/Global Wind Atlas/);
    expect((await talk("Which tool tracks deforestation?")).reply.headline).toMatch(/Global Forest Watch/);
  });
  it("tells a project, a full model name and a study without results from a subject", async () => {
    const first = async (q: string) => (await talk(q)).reply;
    expect((await first("Which models does ENTICE use?")).headline).toMatch(/listed for the project ENTICE: /);
    expect((await first("Which models does EU-CHINA BRIDGE use?")).headline).toMatch(/listed for the project EU-CHINA BRIDGE: /);
    for (const [q, name] of [["Compare CLEWs - Kenya and GCAM", "CLEWs - Kenya"], ["Compare AIM/Enduse India 3.3 and GCAM", "AIM/Enduse India 3.3"]])
      expect(JSON.stringify(await first(q)), q).toContain(name);
    expect((await first("What does the study “Implications of EU steel industry relocation” find?")).headline).toMatch(/does not state its results in words/);
    expect((await first("What is the study “DEMO – Tech-constrained EU pathways” about?")).headline).toMatch(/^Showcase copy/);
    expect((await first("Studies about industry")).headline).toMatch(/studies are about industry/);
    expect((await first("What is GCAM?")).headline).toMatch(/^GCAM is a partial equilibrium model/);
  });
  it("stays with the study just described, and links its data", async () => {
    const { reply } = await talk("What did the study “Buildings Transformation” find?", "Then where can I see its data?");
    expect(reply.headline).toMatch(/“Buildings Transformation” are on its Data page/);
    expect(reply.actions?.[0]).toMatchObject({ path: expect.stringMatching(/\/graphs$/) });
  });
  it("lists models by a subject only when there is one", async () => {
    for (const q of ["What models have you got", "What models have in common", "Which models are simple", "Is there a guide for models"])
      expect((await talk(q)).reply.headline, q).not.toMatch(/comes closest to/);
    expect((await talk("Is it possible to compare models here?")).reply.headline).toMatch(/^Yes, name two models/);
    expect((await talk("Which models are open source?")).reply.headline).toMatch(/link to public source code/);
  });
  it("stays with the model just described for what it covers", async () => {
    expect((await talk("What is GEM-E3?", "Does it cover employment?")).reply.headline).toMatch(/^Yes, GEM-E3 covers employment/);
    expect((await talk("What is E3ME?", "What are its limitations?")).reply.headline).toMatch(/^E3ME.* does not cover/);
    expect((await talk("What is E3ME?", "Which regions does it cover?")).reply.headline).toMatch(/61 regions/);
    expect((await talk("What is EU-TIMES?")).reply.headline).toMatch(/E4SMA-EU-TIMES/);
  });
  it("knows the tool whose page is open", async () => {
    const c = conversation();
    const reply = await say(c, "who made it", { path: "/application_library/520" });
    expect(reply.headline).toMatch(/En-ROADS was made by Climate Interactive/);
  });
  it("explains a named model in plain words", async () => {
    expect((await talk("can you explain GCAM like I'm five")).reply.headline).toMatch(/GCAM, simply put/);
    expect((await talk("explain TIAM to a child")).reply.headline).toMatch(/simply put/);
  });
  it("thanks that say why stay thanks", async () => {
    expect((await talk("CO2 emissions in the EU", "thanks, that was helpful")).reply.headline).toMatch(/welcome/);
  });
  it("looks for tools for a class instead of offering a lesson", async () => {
    expect((await talk("I need interactive maps for my pupils")).reply.kind).toBe("apps");
  });
  it("explains how to upload before it sends anyone to the team", async () => {
    expect((await talk("How do I upload our model results?")).reply.headline).toMatch(/editor account|Upload results/);
  });
  it("reads chat spelling as the words it stands for", async () => {
    expect(inFull("wat can u do")).toBe("what can you do");
    expect(inFull("N2O in the U.S. y-axis")).toBe("N2O in the U.S. y-axis");
    expect((await talk("wat can u do")).reply.headline).toMatch(/I am the IAM PARIS assistant/);
  });
  it("says that no study uses a model, and does not offer to look", async () => {
    const { reply } = await talk("Which studies use CHANCE?");
    expect(reply.headline).toMatch(/No published study here uses CHANCE/);
    expect(reply.followups!.map((f) => f.text)).not.toContain("Which studies use CHANCE?");
  });
  it("does not offer the numbers that are already on the screen", async () => {
    const { reply } = await talk("show CO2 emissions in the EU");
    expect(reply.kind).toBe("result");
    expect(reply.followups!.map((f) => f.text.toLowerCase())).not.toContain("show co2 emissions in the eu");
  });
  it("says what the numbers on the screen count", async () => {
    expect((await talk("CO2 emissions in the EU", "only co2 or everything?")).reply.headline).toMatch(/^Only CO2/);
  });
  it("keeps the subject after a side question about the reasons", async () => {
    const { c } = await talk("CO2 emissions in the EU", "why?");
    expect(c.last?.line).toMatch(/\| co2 emissions( (in the )?eu)? \|/i);
  });
  it("points people who want to run a model to the simulators", async () => {
    const { reply } = await talk("What are integrated assessment models?", "can a pupil run one?");
    expect(reply.headline).toMatch(/En-ROADS/);
  });
  it("keeps a share as the measure until another one is asked", async () => {
    const { c, reply } = await talk("what share of electricity is solar in the EU", "and in 2030?");
    expect(reply.headline).toMatch(/%/);
    expect(c.last?.measure).toMatch(/share of electricity is solar$/);
    expect((await say(c, "CO2 emissions in the EU")).headline).not.toMatch(/share/);
    expect(c.last?.measure).toBeUndefined();
  });
  it("reads a place in the order on the screen", async () => {
    const { reply } = await talk("compare CO2 emissions in Germany and the World in 2030", "who is second?");
    expect(reply.headline).toMatch(/is second of the 2 shown .* in 2030/);
  });
});
