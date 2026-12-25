import { regionLabel, variableName, lowerFirst } from "./names.ts";

/** Sums on results that were already shown: a share, a figure per person, who changes fastest. */
type Row = { modelName: string; scenario: string; region: string; variable: string; unit: string; years: Record<string, number | null> };
const middle = (list: number[]) => {
  const s = [...list].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
export const round = (n: number) => {
  const text = Number(n.toPrecision(Math.abs(n) >= 100 ? 3 : 2)).toLocaleString("en-GB", { maximumFractionDigits: 6 });
  return text.replace(/^-/, "−");
};
export const placeName = (region: string) => {
  const name = regionLabel(region);
  return /^(United|EU$|Netherlands|Philippines|Czech R|Middle)/.test(name) ? `the ${name}` : /^world$/i.test(name) ? "the world" : name;
};
/** One place can have two codes, each from other models ("CHN" and "China"): the first stands for both. */
const onePlace = (codes: string[]) => codes.filter((r, i) => codes.findIndex((c) => placeName(c) === placeName(r)) === i);
const keysOf = (rows: Row[], by: "region" | "variable" | "modelName") => { const all = [...new Set(rows.map((r) => r[by]))]; return by === "region" ? onePlace(all) : all; };
const isOf = (r: Row, by: "region" | "variable" | "modelName", value: string) => r[by] === value || (by === "region" && placeName(r.region) === placeName(value));
const at = (r: Row, year: string) => (typeof r.years[year] === "number" ? (r.years[year] as number) : undefined);
export type Figure = { of: string; value: number; models: number };

/** What part of the total each variable is, model by model, then the middle one. */
export function shares(rows: Row[], variables: string[], total: string, year: string): Figure[] {
  return variables.flatMap((variable) => {
    const ratios = rows
      .filter((r) => r.variable === variable)
      .flatMap((r) => {
        const part = at(r, year);
        const whole = rows.find((w) => w.variable === total && w.modelName === r.modelName && w.region === r.region && w.scenario === r.scenario);
        const all = whole && at(whole, year);
        return part !== undefined && all ? [(part / all) * 100] : [];
      });
    return ratios.length ? [{ of: variable, value: middle(ratios), models: ratios.length }] : [];
  });
}
/** Tonnes, gigajoules or dollars a head, from what the unit says; undefined for a unit without that meaning. */
const perHeadUnit = (unit: string): { factor: number; unit: string } | undefined =>
  /^mt\b/i.test(unit) ? { factor: 1, unit: "tonnes" } : /^gt\b/i.test(unit) ? { factor: 1000, unit: "tonnes" } : /^ej\b/i.test(unit) ? { factor: 1000, unit: "GJ" } : /^billion (us|usd|\$)/i.test(unit) ? { factor: 1000, unit: "dollars" } : undefined;
export function perHead(rows: Row[], people: Row[], regions: string[], year: string): { figures: Figure[]; unit: string } | undefined {
  const unit = rows[0] && perHeadUnit(rows[0].unit);
  if (!unit) return undefined;
  const figures = onePlace(regions).flatMap((region) => {
    const heads = people.filter((p) => isOf(p, "region", region)).flatMap((p) => { const n = at(p, year); return n ? [{ model: p.modelName, n: /billion/i.test(p.unit) ? n * 1000 : n }] : []; });
    if (!heads.length) return [];
    const values = rows.filter((r) => isOf(r, "region", region)).flatMap((r) => { const v = at(r, year); return v === undefined ? [] : [(v * unit.factor) / (heads.find((h) => h.model === r.modelName)?.n ?? middle(heads.map((h) => h.n)))]; });
    return values.length ? [{ of: region, value: middle(values), models: values.length }] : [];
  });
  return figures.length ? { figures, unit: unit.unit } : undefined;
}
/** The change in percent between two years, by place or variable, the middle of the models. */
export function changes(rows: Row[], by: "region" | "variable" | "modelName", from: string, to: string): Figure[] {
  return keysOf(rows, by).flatMap((of) => {
    const values = rows.filter((r) => isOf(r, by, of)).flatMap((r) => { const a = at(r, from), b = at(r, to); return a && a > 0 && b !== undefined ? [(b / a - 1) * 100] : []; });
    return values.length ? [{ of, value: middle(values), models: values.length }] : [];
  });
}
export function levels(rows: Row[], by: "region" | "variable", year: string): Figure[] {
  return keysOf(rows, by).flatMap((of) => {
    const values = rows.filter((r) => isOf(r, by, of)).flatMap((r) => at(r, year) ?? []);
    return values.length ? [{ of, value: middle(values), models: values.length }] : [];
  });
}
export const nameOf = (by: "region" | "variable" | "modelName", value: string) => (by === "region" ? placeName(value) : by === "variable" ? lowerFirst(variableName(value)) : value);

/** A value in another unit people ask for. Money stays as published: exchange rates are not in the results. */
export function convert(value: number, unit: string, wanted: string): { value: number; unit: string } | undefined {
  const w = wanted.toLowerCase();
  if (/^ej\b/i.test(unit)) {
    if (/twh|terawatt/.test(w)) return { value: value * 277.778, unit: "TWh" };
    if (/gwh|gigawatt/.test(w)) return { value: value * 277_778, unit: "GWh" };
    if (/mtoe|oil equivalent/.test(w)) return { value: value * 23.8846, unit: "Mtoe" };
    if (/\bpj\b|petajoule/.test(w)) return { value: value * 1000, unit: "PJ" };
  }
  if (/^million ha\b/i.test(unit)) {
    if (/hectare|\bha\b/.test(w)) return { value: value * 1e6, unit: "hectares" };
    if (/km|square kilomet/.test(w)) return { value: value * 1e4, unit: "km²" };
  }
  if (/^mt\b/i.test(unit)) {
    if (/\bgt\b|gigaton|billion/.test(w)) return { value: value / 1000, unit: "billion tonnes" };
    if (/\bmt\b|megaton|million/.test(w)) return { value, unit: "million tonnes" };
    if (/\btonnes?\b|\btons?\b/.test(w)) return { value: value * 1e6, unit: "tonnes" };
  }
  return undefined;
}
