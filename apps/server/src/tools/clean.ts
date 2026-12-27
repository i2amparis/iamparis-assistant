import type { Filters, ResultRow } from "../shared/types.ts";
import type { Results } from "./results.ts";

/**
 * What stands between the results service and the answers: variable names without the slips of the
 * source, and single values that cannot be right taken out and kept apart.
 */

/** "Emissions|CO2|Energy|Supply|Electricity " and "Final Energy |Other Sector" are the paths without the spaces; "Residential & Commercial" is spelled out as everywhere else. */
export const cleanVariable = (name: string) =>
  name.split("|").map((part) => part.trim().replace(/\s+/g, " ").replace(/^Residential & Commercial$/, "Residential and Commercial")).join("|");

/** Clean name → the other spellings the source has, by study; filled as lists are read. */
const spellings = new Map<string, Map<string, Set<string>>>();
function learn(code: string, names: string[]) {
  const study = spellings.get(code) ?? new Map<string, Set<string>>();
  spellings.set(code, study);
  for (const name of names) {
    const clean = cleanVariable(name);
    if (clean !== name) study.set(clean, (study.get(clean) ?? new Set()).add(name));
    // The clean spelling exists as well.
    else if (study.has(clean)) study.get(clean)!.add(name);
  }
}
/** The spellings of the source, for a query or a chart that goes to it. */
export function asPublished(codes: string[], variables: string[]): string[] {
  return [...new Set(variables.flatMap((v) => [v, ...codes.flatMap((c) => [...(spellings.get(c)?.get(v) ?? [])])]))];
}

/** Quantities that jump from one period to the next by nature: a year far off its neighbours is no error there. */
const jumps = /Additions|^Investment|^Trade|Import|Export|^Price|Interest|Policy Cost|Capital Formation|AFOLU|Removal|Subsid|Tax|^Net /i;
/** Below this an amount is next to nothing in its unit, and solvers leave such values behind. */
const least = (unit: string) => (/^EJ\b/.test(unit) ? 0.01 : /^Mt\b/.test(unit) ? 1 : /^GW\b/.test(unit) ? 0.1 : 0);
/**
 * Years with a value that cannot be right: alone between neighbours that agree with each other, and of
 * the other sign or twenty times off. Everything around it has to be steady (within a quarter, two
 * published years to each side), or a real turn would be called an error. On all 658,336 series
 * published on 27 December 2026 this marks 23 values (docs: `oddYears` in tools/clean.test.ts).
 */
export function oddYears(row: Pick<ResultRow, "variable" | "unit" | "years">): string[] {
  if (jumps.test(row.variable) || /%|change|index/i.test(row.unit)) return [];
  const path = Object.entries(row.years)
    .filter((p): p is [string, number] => typeof p[1] === "number")
    .sort(([a], [b]) => Number(a) - Number(b));
  if (path.length < 4) return [];
  const step = 10 ** -Math.max(...path.map(([, v]) => (/e-/.test(String(v)) ? 9 : (String(v).split(".")[1]?.length ?? 0))));
  return path.flatMap(([year, value], i) => {
    if (!i || i === path.length - 1) return [];
    const near = path.filter((_, j) => j !== i && Math.abs(j - i) <= 2).map(([, v]) => v);
    if (near.length < 3 || near.some((v) => v * near[0] <= 0)) return [];
    const sizes = near.map(Math.abs);
    const [low, high] = [Math.min(...sizes), Math.max(...sizes)];
    if (high > low * 1.25 || low < least(row.unit)) return [];
    const size = Math.abs(value);
    // A 0 beside 0.1 is a rounded number, not a wrong one: the neighbours must be far above the last decimal given.
    if (!value && (low < least(row.unit) * 10 || low < step * 20)) return [];
    return size < low / 20 || size > high * 20 || value * near[0] < 0 ? [year] : [];
  });
}
/** The row without such values, which stay in `odd` so that the answer can say so. */
export function withoutOdd<T extends ResultRow>(row: T): T {
  const odd = oddYears(row);
  if (!odd.length) return row;
  return {
    ...row,
    years: { ...row.years, ...Object.fromEntries(odd.map((y) => [y, null])) },
    odd: Object.fromEntries(odd.map((y) => [y, row.years[y]!])),
  };
}

/** The results service, read through both. */
export function cleanResults(api: Results): Results {
  const known = new Map<string, Promise<void>>();
  /** A filter on a variable needs the spellings of its study; the list is kept by the service's own cache. */
  const read = async (filters: Filters) => {
    if (!filters.variable?.length) return filters;
    const codes = filters.workspace_code ?? [];
    await Promise.all(
      codes.map((code) => {
        if (!known.has(code))
          known.set(code, api.distinct("variable", { workspace_code: [code] }).then((names) => learn(code, names), () => void known.delete(code)));
        return known.get(code);
      }),
    );
    return { ...filters, variable: asPublished(codes, filters.variable) };
  };
  return {
    ...api,
    async distinct(column, filters) {
      const values = await api.distinct(column, await read(filters));
      if (column !== "variable") return values;
      if (filters.workspace_code?.length === 1) learn(filters.workspace_code[0], values);
      return [...new Set(values.map(cleanVariable))];
    },
    async rows(filters, saved) {
      const rows = await api.rows(await read(filters), saved);
      if (rows.every((r) => cleanVariable(r.variable) === r.variable)) return rows.map(withoutOdd);
      // One series under both spellings: the one with the clean name counts.
      const key = (r: ResultRow) => [r.workspace_code, r.modelName, r.scenario, r.region, cleanVariable(r.variable)].join("\n");
      const clean = new Set(rows.filter((r) => cleanVariable(r.variable) === r.variable).map(key));
      return rows
        .filter((r) => cleanVariable(r.variable) === r.variable || !clean.has(key(r)))
        .map((r) => withoutOdd({ ...r, variable: cleanVariable(r.variable) }));
    },
  };
}
