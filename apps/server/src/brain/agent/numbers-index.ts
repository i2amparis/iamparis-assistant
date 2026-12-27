import type { Dimension, Filters } from "../../shared/types.ts";
import { workspaces } from "../../tools/catalog.ts";
import { isGeneralStudy } from "../../tools/curation.ts";
import type { Results } from "../../tools/results.ts";
import { regionFor } from "../data.ts";
import { regionLabel } from "../names.ts";

/**
 * What is really published: for each study its variables and regions, and on demand what it has for
 * one place. The lists come from the results service through `api.distinct`, which keeps them for an
 * hour and serves older ones when the service does not answer (tools/results.ts).
 */
export type Published = { code: string; variables: string[]; regions: string[] };
export type Index = {
  studies: Published[];
  /** Every published path once. */
  paths: string[];
  /** A study that could not be read: a gap in it must not read as "not published". */
  failed: boolean;
};
const codes = workspaces.filter((w) => !/^demo/.test(w.code)).map((w) => w.code);
/** The studies made to answer general questions first, the specialised ones after. */
const wide = ["world-headed", "eu-headed", "post-glasgow", "net-zero", "study-1", "ndcs-impacts", "eu_china_baseline", "study-3"];
export function studyOrder(first: string[] = [], eu = false): string[] {
  const general = eu ? ["eu-headed", ...wide.filter((c) => c !== "eu-headed")] : wide;
  return [...new Set([...first, ...general, ...codes.filter(isGeneralStudy), ...codes])].filter((c) => codes.includes(c));
}

const hour = 3600_000;
// By the function, which stays the same when a turn wraps the service.
const indexes = new WeakMap<Results["distinct"], { until: number; index: Promise<Index> }>();
export function published(api: Results): Promise<Index> {
  const saved = indexes.get(api.distinct);
  if (saved && saved.until > Date.now()) return saved.index;
  let failed = false;
  const list = (dimension: Dimension, filters: Filters) => api.distinct(dimension, filters).catch(() => ((failed = true), []));
  const index = Promise.all(
    codes.map(async (code) => {
      const [variables, regions] = await Promise.all([list("variable", { workspace_code: [code] }), list("region", { workspace_code: [code] })]);
      return { code, variables, regions };
    }),
  ).then((all) => {
    const studies = all.filter((s) => s.variables.length);
    // Half an index is asked for again at the next question.
    if (failed) indexes.delete(api.distinct);
    return { studies, paths: [...new Set(studies.flatMap((s) => s.variables))].sort(), failed };
  });
  indexes.set(api.distinct, { until: Date.now() + hour, index });
  return index;
}

const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** All codes of a study for one place, the usual one first: "IND" and "India". */
export function codesFor(place: string, regions: string[]): string[] {
  const code = regionFor(place, regions);
  if (!code) return [];
  if (/^EU/i.test(code)) return [code];
  // A name matched only in part ("Georgia" in "South Georgia") is another place.
  return [code, ...regions.filter((r) => r !== code && plain(regionLabel(r)) === plain(regionLabel(code)))];
}

export type Place = { name: string; /** Study code → its codes for the place. */ in: Map<string, string[]> };
export const placeIn = (name: string, index: Index): Place => ({ name, in: new Map(index.studies.flatMap((s) => { const c = codesFor(name, s.regions); return c.length ? [[s.code, c] as const] : []; })) });

/** Variable → the studies that have it for every one of the places, best study first. */
export async function availableFor(places: Place[], order: string[], index: Index, api: Results): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  const lists = await Promise.all(
    order.map(async (code) => {
      const study = index.studies.find((s) => s.code === code);
      if (!study || places.some((p) => !p.in.has(code))) return { code, variables: [] as string[] };
      const own = await Promise.all(
        places.map((p) => {
          // One region only: everything the study has is for that place.
          if (study.regions.length === 1) return study.variables;
          return api.distinct("variable", { workspace_code: [code], region: p.in.get(code)! }).catch(() => study.variables);
        }),
      );
      return { code, variables: own.length ? own[0].filter((v) => own.every((l) => l.includes(v))) : study.variables };
    }),
  );
  for (const { code, variables } of lists) for (const v of variables) out.set(v, [...(out.get(v) ?? []), code]);
  return out;
}

/** Before the first question: the index and what the two most asked places have. */
export async function warmIndex(api: Results): Promise<Index> {
  const index = await published(api);
  await Promise.all(["World", "EU"].map((p) => availableFor([placeIn(p, index)], studyOrder(), index, api))).catch(() => undefined);
  return index;
}
