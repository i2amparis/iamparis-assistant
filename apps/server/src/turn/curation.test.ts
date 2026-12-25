import { describe, expect, it } from "vitest";
import { canonicalUnit, curatedPick, namesStudy } from "../tools/curation.ts";

describe("curation data", () => {
  it("reads unit spellings as one unit", () => {
    expect(canonicalUnit("EJ/y")).toBe("EJ/yr");
    expect(canonicalUnit("EJ/yr")).toBe("EJ/yr");
  });
  it("prefers the longest curated phrase", () => {
    const options = ["Emissions|CO2", "Emissions|CO2|Energy|Demand|Transportation"].map((id) => ({
      id,
      label: id,
    }));
    expect(curatedPick("variable", options, "transport emissions of CO2")?.id).toBe(
      "Emissions|CO2|Energy|Demand|Transportation",
    );
    expect(curatedPick("variable", options, "CO2 emissions")).toBeUndefined();
  });
  it("treats the general studies as always named", () => {
    expect(namesStudy("world-headed", "anything")).toBe(true);
    expect(namesStudy("post-glasgow", "carbon price after Glasgow")).toBe(true);
    expect(namesStudy("post-glasgow", "carbon price")).toBe(false);
  });
});
