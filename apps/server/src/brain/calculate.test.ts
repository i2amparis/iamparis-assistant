import { describe, expect, it } from "vitest";
import type { ResultRow } from "../shared/types.ts";
import { average, calculate, calculationAsked, cumulative, difference, mean, percentChange, phaseOut, points, totalUnit, valueIn, withoutCalculation, yearlyGrowth, type Kind } from "./calculate.ts";

const value = (x: { value: number } | { refused: string }) => ("value" in x ? x.value : x.refused);

describe("on the years of one model", () => {
  const years = { "2020": 100, "2030": 80, "2050": 40 };
  it("adds up along straight lines between unevenly spaced years", () => {
    // 10 years at 90 on average, 20 years at 60.
    expect(cumulative(years, 2020, 2050)).toEqual({ value: 2100, between: false });
    expect(cumulative(years, 2025, 2040)).toEqual({ value: 5 * 85 + 10 * 70, between: true });
    expect(cumulative({ "2020": 10, "2030": -10 }, 2020, 2030)).toMatchObject({ value: 0 });
  });
  it("estimates nothing beyond what is published", () => {
    expect(cumulative(years, 2020, 2060)).toEqual({ refused: "it reports 2020 to 2050 only" });
    expect(valueIn(years, 2055)).toBeUndefined();
    expect(cumulative({}, 2020, 2050)).toHaveProperty("refused");
    expect(cumulative(years, 2030, 2030)).toHaveProperty("refused");
  });
  it("skips years without a value", () => {
    expect(points({ "2030": 1, "2020": 2, "2025": null })).toEqual([[2020, 2], [2030, 1]]);
    expect(cumulative({ "2020": 10, "2030": null, "2040": 20 }, 2020, 2040)).toMatchObject({ value: 300 });
  });
  it("averages years, not published values", () => {
    expect(value(average(years, 2020, 2050))).toBe(70);
  });
  it("gives the compound yearly rate and refuses zero and a change of sign", () => {
    expect(value(yearlyGrowth({ "2020": 100, "2030": 200 }, 2020, 2030))).toBeCloseTo(7.177, 3);
    expect(value(yearlyGrowth({ "2020": 100, "2050": 50 }, 2020, 2050))).toBeCloseTo(-2.284, 3);
    expect(value(yearlyGrowth({ "2020": 0, "2050": 50 }, 2020, 2050))).toBe("it is zero in 2020");
    expect(value(yearlyGrowth({ "2020": 5, "2050": 0 }, 2020, 2050))).toBe("it is zero in 2050");
    expect(value(yearlyGrowth({ "2020": 5, "2050": -5 }, 2020, 2050))).toBe("it changes sign");
    expect(value(yearlyGrowth({ "2020": -5, "2050": -9 }, 2020, 2050))).toBe("it is below zero");
  });
  it("gives a percentage change, never from zero", () => {
    expect(value(percentChange(years, 2020, 2050))).toBe(-60);
    expect(value(percentChange({ "2020": 100, "2050": -20 }, 2020, 2050))).toBe(-120);
    expect(value(percentChange({ "2020": 0, "2050": 4 }, 2020, 2050))).toBe("it is zero in 2020");
    expect(value(percentChange({ "2020": -1, "2050": 4 }, 2020, 2050))).toBe("it is below zero in 2020");
    expect(value(difference(years, 2020, 2050))).toBe(-60);
  });
  it("takes the mean", () => {
    expect(mean([1, 2, 6])).toBe(3);
    expect(mean([])).toBeUndefined();
  });
  it("calls it phased out from the year it stays at 5% or less", () => {
    expect(phaseOut({ "2020": 100, "2030": 5, "2040": 1 }, 2020)).toMatchObject({ year: 2030 });
    // Back again after 2030: only the last time counts.
    expect(phaseOut({ "2020": 100, "2030": 4, "2040": 9, "2050": 2 }, 2020)).toMatchObject({ year: 2050 });
    expect(phaseOut({ "2020": 100, "2050": 40 }, 2020)).toEqual({ year: undefined, last: 2050, left: 0.4 });
    expect(phaseOut({ "2020": 0, "2050": 40 }, 2020)).toHaveProperty("refused");
  });
  it("drops the year from the unit of a total, and refuses levels", () => {
    expect(totalUnit("Mt CO2/yr", "Emissions|CO2")).toBe("Mt CO2");
    expect(totalUnit("billion US$2010/yr", "GDP|PPP")).toBe("billion US$2010");
    expect(totalUnit("TWh", "Secondary Energy|Electricity")).toBe("TWh");
    expect(totalUnit("US$2010/t CO2", "Price|Carbon")).toBeUndefined();
    expect(totalUnit("GW", "Capacity|Electricity|Solar")).toBeUndefined();
    expect(totalUnit("GW/yr", "Capacity Additions|Electricity|Solar")).toBe("GW");
    expect(totalUnit("million", "Population")).toBeUndefined();
    expect(totalUnit("°C", "Temperature|Global Mean")).toBeUndefined();
  });
});

describe("what is asked", () => {
  it.each<[string, Kind | undefined]>([
    ["Total CO2 emitted by the EU between 2020 and 2050", "cumulative"],
    ["total EU CO2 for 2020-2050", "cumulative"],
    ["cumulative emissions of India until 2050", "cumulative"],
    ["How much CO2 does China emit from 2020 to 2050?", "cumulative"],
    ["Average annual growth rate of EU GDP", "growth"],
    ["How fast does solar grow, in % per year?", "growth"],
    ["What is the average carbon price in the EU between 2030 and 2050?", "average"],
    ["What is the mean of all models for EU CO2 in 2050?", "mean"],
    ["How large is the spread between models for EU CO2 in 2050?", "spread"],
    ["By how many percent does coal in China change from 2020 to 2050?", "percent"],
    ["How many GW of solar does GCAM add from 2030 to 2050?", "difference"],
    ["When does the EU phase out coal?", "phase"],
    ["What is the standard deviation of CO2 in 2050?", "unsupported"],
    // Everything else stays as it was.
    ["Show total CO2 emissions in the EU from 2020 to 2050", undefined],
    ["Total primary energy in India between 2020 and 2050", undefined],
    ["How much do CO2 emissions fall between 2020 and 2050?", undefined],
    ["CO2 emissions in the EU in 2050", undefined],
    ["Global mean temperature between 2020 and 2100", undefined],
    ["What does net zero mean?", undefined],
    ["How do CO2 emissions change from 2020 to 2050?", undefined],
    ["Which country has the highest growth rate of solar power?", undefined],
    ["What share of electricity is solar between 2030 and 2050?", undefined],
    ["Total electricity generation in the EU in 2050", undefined],
  ])("%s", (text, kind) => expect(calculationAsked(text)?.kind).toBe(kind));
  it("leaves the quantity, the place and the years", () => {
    const plain = (t: string) => withoutCalculation(t, calculationAsked(t)!);
    expect(plain("Average annual growth rate of EU GDP")).toMatch(/^of EU GDP$/);
    expect(plain("cumulative CO2 emissions of India from 2020 to 2050")).toBe("CO2 emissions of India from 2020 to 2050");
    expect(plain("What is the standard deviation of CO2 in 2050?")).toBe("What is the CO2 in 2050?");
    expect(plain("When does the EU phase out coal?")).toBe("When does the EU coal?");
  });
});

const row = (modelName: string, years: ResultRow["years"], more: Partial<ResultRow> = {}): ResultRow => ({ modelName, scenario: "PR_CurPol_CP", region: "EU", variable: "Emissions|CO2", unit: "Mt CO2/yr", years, ...more });
const span = { from: 2020, to: 2050 };

describe("in words", () => {
  it("states a total with its unit, its range and how it was made", () => {
    const out = calculate({ kind: "cumulative" }, [row("gcam", { "2020": 3000, "2050": 1000 }), row("e3me", { "2020": 3000, "2050": 3000 }), row("muse", { "2020": 3000, "2050": 2000 })], span)!;
    expect(out.headline).toBe("CO2 emissions in the EU add up to about 75 billion tonnes between 2020 and 2050 under current policies.");
    expect(out.text).toMatch(/median of three models, which run from 60 \(GCAM\) to 90 billion tonnes \(E3ME\) \[1\]\..*interpolated/);
  });
  it("cuts a period that no model covers and says so first", () => {
    const out = calculate({ kind: "cumulative" }, [row("gcam", { "2020": 1000, "2050": 1000 })], { from: 2020, to: 2100 })!;
    expect(out.headline).toContain("between 2020 and 2050");
    expect(out.text).toMatch(/^These results do not cover all of 2020 to 2100, so this is for 2020 to 2050\./);
  });
  it("names the models that are left out", () => {
    const out = calculate({ kind: "growth" }, [row("gcam", { "2020": 100, "2050": 50 }), row("muse", { "2020": 0, "2050": 50 })], span)!;
    expect(out.headline).toContain("fall by about 2.3% a year on average");
    expect(out.notes).toContain("MUSE is left out: it is zero in 2020.");
  });
  it("says first that a level cannot be added up and that a rate cannot be made", () => {
    expect(calculate({ kind: "cumulative" }, [row("gcam", { "2020": 1, "2050": 5 }, { variable: "Price|Carbon", unit: "US$2010/t CO2" })], span)).toMatchObject({ refused: true, headline: expect.stringMatching(/cannot be added up/) });
    expect(calculate({ kind: "growth" }, [row("gcam", { "2020": 100, "2050": -50 })], span)).toMatchObject({ refused: true, headline: expect.stringMatching(/cannot be calculated.*it changes sign/) });
  });
  it("gives both figures when there are two models, and every place its own", () => {
    const two = calculate({ kind: "average" }, [row("gcam", { "2020": 100, "2050": 100 }), row("muse", { "2020": 200, "2050": 200 })], span)!;
    expect(two.headline).toContain("average 100 to 200 million tonnes a year between 2020 and 2050");
    const places = calculate({ kind: "cumulative" }, [row("gcam", { "2020": 100, "2050": 100 }), row("gcam", { "2020": 200, "2050": 200 }, { region: "IND" })], span)!;
    expect(places.headline).toMatch(/3 billion tonnes in the EU and 6 billion tonnes in India/);
  });
  it("tells the mean and the median apart", () => {
    const out = calculate({ kind: "mean" }, [1, 2, 9].map((v, i) => row(["gcam", "muse", "e3me"][i], { "2050": v })), { ...span, year: 2050 })!;
    expect(out.headline).toMatch(/^The mean of the three models .* is about 4 million tonnes in 2050/);
    expect(out.text).toMatch(/their median is 2 million tonnes/);
  });
  it("tells a phase-out by the year most models are there", () => {
    const coal = { variable: "Primary Energy|Coal", unit: "EJ/yr" };
    expect(calculate({ kind: "phase" }, [row("gcam", { "2020": 10, "2040": 0.4, "2050": 0 }, coal)], span)!.headline).toMatch(/^By 2040 under current policies/);
    expect(calculate({ kind: "phase" }, [row("gcam", { "2020": 10, "2040": 5, "2050": 4 }, coal)], span)!.headline).toMatch(/^Not by 2050 .* still at 40% of its 2020 level/);
  });
});
