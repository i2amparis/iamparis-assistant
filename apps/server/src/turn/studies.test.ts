import { describe, expect, it } from "vitest";
import {
  facetCounts,
  facetOptions,
  filterStudies,
  namedFacets,
  selectionQuery,
  studies,
} from "../tools/studies.ts";
import { workspaceOptions, workspaces } from "../tools/catalog.ts";

describe("study filter", () => {
  it("ORs values within a facet and ANDs facets, like the Results page", () => {
    const industry = filterStudies({ sector: ["industry"] });
    const transport = filterStudies({ sector: ["transport"] });
    const either = filterStudies({ sector: ["industry", "transport"] });
    expect(either).toHaveLength(new Set([...industry, ...transport]).size);
    const german = filterStudies({ sector: ["industry"], region: ["germany"] });
    expect(german.length).toBeGreaterThan(0);
    for (const study of german) {
      expect(study.sector).toContain("industry");
      expect(study.region).toContain("germany");
    }
    expect(filterStudies({})).toHaveLength(studies.length);
  });
  it("counts each option against the other facets, not its own", () => {
    const selection = { sector: ["industry"], region: ["germany"] };
    // Picking Germany must not zero out the other regions that have industry studies.
    for (const option of facetCounts("region", selection))
      expect(option.count).toBe(
        filterStudies({ sector: ["industry"], region: [option.id] }).length,
      );
    expect(facetCounts("region", selection).length).toBeGreaterThan(1);
    expect(
      facetOptions("sector", selection).every((o) => /^\d+ stud(y|ies)$/.test(o.detail!)),
    ).toBe(true);
  });
  it("names facet values by label or curated phrase, several at once", () => {
    expect(namedFacets("region", "the German and Polish governments").map((n) => n.id)).toEqual([
      "germany",
      "poland",
    ]);
    expect(namedFacets("sector", "I work for a steelmaker").map((n) => n.id)).toEqual(["industry"]);
    expect(namedFacets("region", "Europe").map((n) => n.id)).toEqual(["eu"]);
    expect(namedFacets("sector", "hello there")).toEqual([]);
  });
  it("writes the selection as the Results page's URL query", () => {
    expect(selectionQuery({ sector: ["industry"], region: ["germany", "eu"] })).toBe(
      "?sector=industry&region=germany,eu",
    );
    expect(selectionQuery({})).toBe("");
  });
});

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
