import { describe, expect, it } from "vitest";
import {
  appFacetOptions,
  apps,
  libraryQuery,
  matchesApp,
  namedApps,
  namedAppTypes,
  searchApps,
} from "../tools/apps.ts";

const named = (text: string) => namedApps(text).map((found) => found.app.title);

describe("application catalogue", () => {
  it("gives every tool its own library page and a link to the tool", () => {
    expect(apps.length).toBeGreaterThan(100);
    for (const app of apps) {
      expect(app.path).toBe(`/application_library/${app.id}`);
      if (app.link) expect(app.link).toMatch(/^https?:\/\//);
    }
  });
  it("finds a tool by its title, its abbreviation or the name before a dash", () => {
    expect(named("open Climate Watch application")).toEqual(["Climate Watch"]);
    expect(named("find edgar in the application library")).toEqual([
      "EDGAR (Emissions Database for Global Atmospheric Research)",
    ]);
    expect(named("is pyam listed?")).toEqual(["pyam – Analysis and Visualization"]);
    // The longer name wins over the one it contains.
    expect(named("METEOR Explorer")).toEqual(["METEOR Explorer"]);
  });
  it("reads everyday words as a name only when written as the library writes them", () => {
    expect(named("show electricity power for all regions")).toEqual([]);
    expect(named("how will demand rise in the EU")).toEqual([]);
    expect(named("the NASA POWER project")).toHaveLength(1);
    expect(named("CO2 emissions in the EU in 2050")).toEqual([]);
  });
  it("names a type by a label of several words or a curated phrase, not an everyday word", () => {
    expect(namedAppTypes("interactive maps about forests").map((t) => t.id)).toEqual([
      "Interactive Maps",
    ]);
    expect(namedAppTypes("a game about the power grid").map((t) => t.id)).toEqual(["Game"]);
    expect(namedAppTypes("tools for scenario analysis in a report")).toEqual([]);
  });
  it("ORs values within a facet and ANDs facets, with counts that match", () => {
    const maps = apps.filter((app) => matchesApp(app, { type: ["Interactive Maps"] }));
    const either = apps.filter((app) =>
      matchesApp(app, { type: ["Interactive Maps", "Raw Data"] }),
    );
    expect(either.length).toBeGreaterThan(maps.length);
    const selection = { type: ["Interactive Maps"], topic: ["Finance"] };
    for (const app of apps.filter((a) => matchesApp(a, selection))) {
      expect(app.type).toContain("Interactive Maps");
      expect(app.topic).toContain("Finance");
    }
    for (const option of appFacetOptions("topic", { type: ["Interactive Maps"] }))
      expect(option.detail).toBe(
        `${apps.filter((a) => matchesApp(a, { type: ["Interactive Maps"], topic: [option.label] })).length} tools`.replace(
          /^1 tools$/,
          "1 tool",
        ),
      );
  });
  it("ranks tools against a description and drops the words that only ask", () => {
    const result = searchApps("Is there a tool to explore countries' NDCs?");
    expect(result.words).toEqual(["explore", "country", "ndc"]);
    expect(result.hits[0].app.title).toBe("NDC Explorer");
    // A tool about both words outranks one with a single word in its title.
    const water = searchApps("tool for water risk").hits.map((hit) => hit.app.title);
    expect(water.indexOf("Aqueduct")).toBeGreaterThanOrEqual(0);
    expect(water.indexOf("Aqueduct")).toBeLessThan(water.indexOf("Global Surface Water Explorer"));
    expect(searchApps("is there an app for that").hits).toEqual([]);
    expect(searchApps("tool for xylophones")).toMatchObject({ hits: [], unknown: ["xylophone"] });
  });
  it("builds a library URL the page's own search and chips reproduce", () => {
    const maps = { type: ["Interactive Maps"] };
    const result = searchApps("interactive maps about forests", maps);
    const listed = result.hits.slice(0, 6).map((hit) => hit.app);
    expect(libraryQuery(maps, result.words, listed)).toBe("?q=forest&type=Interactive+Maps");
    // Words that only repeat the chosen type are not searched for.
    expect(libraryQuery(maps, ["interactive", "map"], listed)).toBe("?type=Interactive+Maps");
    expect(libraryQuery({}, [], listed)).toBe("");
  });
});
