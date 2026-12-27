import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { regionFor } from "./data.ts";
import { regionLabel } from "./names.ts";
import { codesOf, labelOf, replacedPlaces, swallowed } from "./places.ts";
import { guard, parseLine, placesIn, unknownPlace } from "./understand.ts";

const { published } = JSON.parse(readFileSync(new URL("../../../../data/regions.json", import.meta.url), "utf8")) as { published: string[] };
const line = (place: string) => parseLine(`data | trend | CO2 emissions | ${place} | - | - | -`)!;

describe("places the studies publish", () => {
  it("each one is read as itself in a question, never as a place inside its name", () => {
    expect(published.length).toBeGreaterThan(250);
    for (const code of published) expect(placesIn(`CO2 emissions in ${regionLabel(code)} in 2050`), code).toEqual([labelOf(code)]);
  });
  it("each one leads back to its own code", () => {
    for (const code of published) expect(codesOf(labelOf(code), published), code).toContain(code);
  });
  it("one place has a code per study", () => {
    expect(codesOf("Greece", ["GR", "GRC", "GREECE", "Greece", "DEU"])).toEqual(["GR", "GRC", "GREECE", "Greece"]);
    expect(codesOf("Africa", ["ZAF", "South Africa", "Africa"])).toEqual(["Africa"]);
  });
  it("South Africa is not looked up as Africa when it is missing", () => {
    expect(regionFor("South Africa", ["Africa", "World"])).toBeUndefined();
    expect(regionFor("South America", ["USA", "World"])).toBeUndefined();
  });
});

describe("the names in a message", () => {
  it.each<[string, string[]]>([
    ["CO2 emissions in South Africa", ["South Africa"]],
    ["CO2 emissions in South America", ["South America"]],
    ["Latin American emissions", ["Latin America"]],
    ["north american gas", ["North America"]],
    ["CO2 emissions in Viet Nam", ["Vietnam"]],
    ["coal in the Russian Federation", ["Russia"]],
    ["greek emissions in 2030", ["Greece"]],
    ["the spanish power sector", ["Spain"]],
    ["coal use in the us", ["United States"]],
    ["tell us about coal", []],
    ["say it in German", []],
    ["goals of the Paris Agreement", []],
    ["northern Italy solar", ["Northern Italy"]],
    ["India vs Atlantis", ["India", "Atlantis"]],
    ["India methane in Where is the world headed?", ["India"]],
  ])("%s", (text, places) => {
    expect(placesIn(text).map((p) => p.replace(/^the /, ""))).toEqual(places);
  });
  it("a place no study has is named, not replaced", () => {
    for (const [text, place] of [["CO2 in Fiji", "Fiji"], ["emissions in South America", "South America"]]) expect(unknownPlace(text)).toBe(place);
    expect(placesIn("Germany and Fiji")).toEqual(["Germany", "Fiji"]);
  });
  it("a place put in another's place stands alone", () => {
    for (const text of ["not Germany, France", "no, not Germany but France", "France instead of Germany", "CO2 in France rather than Germany"]) {
      expect(replacedPlaces(text), text).toEqual(["Germany"]);
      expect(placesIn(text), text).toEqual(["France"]);
    }
    for (const text of ["France, not Germany", "all countries but not Germany, France and Italy", "Germany and France"]) expect(replacedPlaces(text), text).toEqual([]);
  });
});

describe("what a model read is checked against the message", () => {
  it("a right place stays", () => {
    for (const [place, text] of [["South Africa", "CO2 emissions in South Africa"], ["South America", "CO2 in South America"], ["Latin America", "CO2 in Latin America"], ["Spain", "the spanish power sector"]])
      expect(guard(line(place), text).places).toEqual([place]);
  });
  it("part of a longer name, or of a study's title, is dropped", () => {
    expect(guard(line("Africa"), "CO2 emissions in South Africa").places).toEqual(["South Africa"]);
    expect(swallowed("United States", "CO2 in South America")).toBe(true);
    expect(swallowed("World", "India methane in Where is the world headed?")).toBe(true);
    expect(swallowed("World", "India and the world")).toBe(false);
  });
});
