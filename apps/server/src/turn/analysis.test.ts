import { describe, expect, it } from "vitest";
import type { Draft, ResultRow } from "../shared/types.ts";
import { buildPlan } from "./analysis.ts";

const row: ResultRow = {
  workspace_code: "eu-headed",
  variable: "Emissions|CO2",
  region: "EU",
  modelName: "GCAM",
  scenario: "Baseline",
  unit: "Mt CO2/yr",
  years: { "2030": 10, "2050": 5 },
};
const draft = (): Draft => ({
  filters: {
    workspace_code: ["eu-headed"],
    variable: [row.variable],
    region: ["EU"],
    modelName: ["GCAM"],
    scenario: ["Baseline"],
  },
  years: [],
  goal: "Emissions in Europe",
});

describe("validating results", () => {
  it("rejects mixed units, empty data, missing years and missing scenario coverage", () => {
    expect(() => buildPlan(draft(), [])).toThrow("No published data");
    expect(() => buildPlan(draft(), [row, { ...row, unit: "Gt CO2/yr" }])).toThrow(
      "different units",
    );
    expect(() => buildPlan({ ...draft(), years: ["2049"] }, [row])).toThrow("no published");
    expect(() =>
      buildPlan({ ...draft(), filters: { ...draft().filters, scenario: ["Baseline", "NDC"] } }, [
        row,
      ]),
    ).toThrow("NDC");
  });
  it("never fills absent numeric observations with zero", () => {
    const plan = buildPlan(draft(), [row, { ...row, years: { "2030": null, "2050": 2 } }]);
    expect(plan.rows[1].years["2030"]).toBeNull();
  });
});
