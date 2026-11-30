import { describe, expect, it } from "vitest";
import { handleTurn } from "./turn.ts";
import type { Choose } from "../jev/client.ts";
import type { Conversation, Filters, Reply, ResultRow } from "../shared/types.ts";
import type { Results } from "../tools/results.ts";
import { workspaceOptions, workspaces } from "../tools/catalog.ts";

/** Each study publishes its own variables; one region, model and scenario each. */
const variables: Record<string, string[]> = {
  "world-headed": ["Emissions|CO2", "Final Energy"],
  "eu-headed": ["Emissions|CO2", "Final Energy"],
  "transience-rotterdam-case": ["Acidification", "Particulate Matter"],
  "circularity-in-eu-plastic-packaging": ["Waste Generation|Plastics"],
  "study-1": ["Emissions|CO2"],
  "study-3": ["Emissions|CO2", "Final Energy"],
  "study-4": ["Production|Steel"],
  eu_china_baseline: ["Emissions|Kyoto Gases"],
};
/** Only the EU-China Bridge baseline has Greece. */
const regions = (study: string) => (study === "eu_china_baseline" ? ["GRC"] : ["World"]);
const api: Results = {
  async distinct(dimension, filters: Filters) {
    const study = filters.workspace_code?.[0] ?? "";
    if (dimension === "variable") return variables[study] ?? ["Population"];
    if (dimension === "region") return regions(study);
    if (dimension === "modelName") return ["M"];
    if (dimension === "scenario") return ["S"];
    return [];
  },
  async rows(filters) {
    const row: ResultRow = {
      workspace_code: filters.workspace_code?.[0],
      variable: filters.variable![0],
      region: "World",
      modelName: "M",
      scenario: "S",
      unit: "u",
      years: { "2030": 1, "2050": 2 },
    };
    return [row];
  },
};
/** No classifier configured: every question comes back with an error. */
const manual: Choose = async (questions) =>
  Object.fromEntries(
    Object.entries(questions).map(([key, q]) => [
      key,
      {
        question: q.question,
        options: q.options,
        probabilities: {},
        ms: 0,
        source: "jev",
        error: "not configured",
      },
    ]),
  );
const conversation = (): Conversation => ({ id: "test", title: "Test", messages: [] });
const say = (c: Conversation, text: string) => handleTurn(c, { text }, api, manual);
const click = (c: Conversation, reply: Reply, option: string) =>
  handleTurn(c, { token: reply.token!, option }, api, manual);

describe("projects, their studies and their results", () => {
  it("knows every study of the Results page catalogue, with its project", () => {
    const rotterdam = workspaces.find((w) => w.code === "transience-rotterdam-case");
    expect(rotterdam?.projects).toEqual(["transience"]);
    expect(rotterdam?.explorer_url).toBe(
      "https://iamparis.eu/results/transience/decarbonising-the-port-of-rotterdam/graphs",
    );
    expect(workspaceOptions.find((o) => o.id === "world-headed")?.detail).toContain(
      "PARIS REINFORCE",
    );
  });

  it("offers only the named project's studies, all of them, for a data request", async () => {
    const c = conversation();
    const reply = await say(c, "help me build an analysis for transience");
    expect(reply.kind).toBe("ask");
    expect(reply.text).toContain("TRANSIENCE has 6 studies");
    expect(reply.featured).toBe(6);
    const ids = reply.options!.map((o) => o.id);
    expect(ids).toContain("transience-rotterdam-case");
    expect(ids).not.toContain("world-headed");
    // The chosen study's own variables are offered next.
    const next = await click(c, reply, "transience-rotterdam-case");
    expect(next.filters?.workspace_code).toEqual(["transience-rotterdam-case"]);
    expect(next.options!.map((o) => o.id)).toEqual(["Acidification", "Particulate Matter"]);
  });

  it("picks the project's only study that has the variable named", async () => {
    const c = conversation();
    const reply = await say(c, "TRANSIENCE results for plastic waste generation");
    expect(c.draft?.filters.workspace_code).toEqual(["circularity-in-eu-plastic-packaging"]);
    expect(reply.kind).toBe("result");
  });

  it("narrows a project's studies to those that publish the variable named", async () => {
    const c = conversation();
    const reply = await say(c, "IAM COMPACT results for CO2 emissions");
    // Only study-1 and study-3 publish Emissions|CO2 here.
    expect(reply.text).toContain("2 of the 8 IAM COMPACT studies have this variable");
    expect(reply.options?.map((o) => o.id).sort()).toEqual(["study-1", "study-3"]);
  });

  it("uses a project's general study when one exists, and says so", async () => {
    const c = conversation();
    const reply = await say(c, "PARIS REINFORCE final energy data");
    expect(c.draft?.filters.workspace_code).toEqual(["world-headed"]);
    expect(reply.text).toContain("From PARIS REINFORCE");
  });

  it("lists a named project's studies without asking for a sector first", async () => {
    const c = conversation();
    const reply = await say(c, "what studies does TRANSIENCE have?");
    expect(reply.kind).toBe("studies");
    expect(reply.studies).toHaveLength(6);
  });

  it("does not read a project's name as a topic or region", async () => {
    const c = conversation();
    const reply = await say(c, "NDC ASPECTS studies on transport");
    expect(c.brief?.selection).toEqual({ project: ["ndc-aspects"], sector: ["transport"] });
    expect(reply.studies?.map((s) => s.code)).toEqual(["transp-transf"]);
  });

  it("leaves a study list for a data request about one of its studies", async () => {
    const c = conversation();
    await say(c, "what studies does TRANSIENCE have?");
    await say(c, "show me data from the Rotterdam one");
    expect(c.brief).toBeUndefined();
    expect(c.draft?.filters.workspace_code).toEqual(["transience-rotterdam-case"]);
  });

  it("moves to a project's case study for a region only when the project is named", async () => {
    const c = conversation();
    await say(c, "Kyoto gases for Greece");
    expect(c.draft?.filters.workspace_code).not.toEqual(["eu_china_baseline"]);
    const named = conversation();
    await say(named, "EU-CHINA BRIDGE data on Kyoto gases for Greece");
    expect(named.draft?.filters.workspace_code).toEqual(["eu_china_baseline"]);
  });

  it("still opens a project's page when asked where it is", async () => {
    const reply = await say(conversation(), "where can I find TRANSIENCE?");
    expect(reply.kind).toBe("navigation");
  });
});
