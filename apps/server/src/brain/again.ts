import { regionName } from "../tools/catalog.ts";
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
export const perHeadUnit = (unit: string): { factor: number; unit: string } | undefined =>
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

export const europeanUnion = new Set("AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE".split(" "));
const groups = /^(OECD|ASIA|LAM|MAF|REF|ROW|WEU|EEU|CPA|SAS|PAS|PAO|FSU|MEA|AFR|LAC)$/;
/** One country, not a world region with a code of three letters. */
export const isCountryCode = (r: string) => {
  const name = regionName(r) ?? r;
  return /^[A-Z]{3}$/.test(r) && !groups.test(r) && name !== r && !/\b(rest|other|and|union|world|region)\b/i.test(name);
};
/** "Emissions come", "GDP comes". */
export const comes = (name: string) => (/\b(emissions|exports|imports|sales|prices|vehicles|cars|costs)\b/i.test(name.split(/ (in|of|from) /)[0]) ? "come" : "comes");
/** Countries by figure, among those that at least half of the most covered one's models report; `few` would come first but rest on fewer. */
export function rankHeads(figures: Figure[], lowest: boolean): { list: Figure[]; few: Figure[] } {
  const by = (a: Figure, b: Figure) => (lowest ? a.value - b.value : b.value - a.value);
  const most = Math.max(0, ...figures.map((x) => x.models));
  const list = figures.filter((x) => x.models * 2 >= most).sort(by);
  return { list, few: figures.filter((x) => x.models * 2 < most && list[0] && by(x, list[0]) < 0).sort(by) };
}
/** Results come every few years: the published year closest to the one asked for, and a sentence that says so. */
export function nearestYear(rows: Row[], wanted: string): { year: string; note: string } {
  const years = [...new Set(rows.flatMap((r) => Object.keys(r.years).filter((y) => at(r, y) !== undefined)))].sort();
  if (!years.length || years.includes(wanted)) return { year: wanted, note: "" };
  const far = (y: string) => Math.abs(Number(y) - Number(wanted));
  const year = [...years].sort((a, b) => far(a) - far(b) || Number(b) - Number(a))[0];
  return { year, note: `There are no results for ${wanted}, so this uses ${year}. ` };
}
/** Whether amounts for two places make a sum: tonnes and energy do, prices, temperatures and rates do not. */
export const canAdd = (variable: string, unit: string) =>
  !/^(Price|Temperature)|\b(Intensity|Efficiency|Factor|Share|Rate)\b/i.test(variable) && /^(kt|mt|gt|ej|pj|twh|gwh?|mw|million|billion|bn|thousand)\b/i.test(unit) && !/\/(?!yr\b)/.test(unit) && !/\bper\b/i.test(unit);
/** The place that already holds another one of the list: the world, or the EU next to a member. */
export function wholeOf(regions: string[]): string | undefined {
  if (regions.length < 2) return undefined;
  const world = regions.find((r) => /^(the )?(world|global)$/i.test(regionLabel(r)));
  if (world) return world;
  const eu = regions.find((r) => /^(the )?(eu|europe\w*)\b/i.test(regionLabel(r)));
  return eu && regions.some((r) => r !== eu && [...europeanUnion].some((c) => regionLabel(c) === regionLabel(r))) ? eu : undefined;
}

const goalWords = /^(and |so |but |ok )*(will|do|does|can|could|is|are|would|did|have|what about|how about|below|under|[1-6]|for)\b|\b(possible|on track|stay|keep|reach|exceed|breach|below|under|goal|target)\b/i;
const overWords = /\b(exceed\w*|pass(es)?|above|over|more than|breach\w*|overshoot\w*|beyond|reach(es)?|hit)\b/i;
const underWords = /\b(stay|keep|below|under|limit|goal|target)\b/i;
/**
 * "Do we stay below 2 degrees?", from the whole path of every model. A model that stops in 2050 below
 * the limit has not shown that it stays there, so it is named instead of counted.
 */
export function goalVerdict(text: string, rows: Row[], under: string, by?: string): { headline: string; text: string } | undefined {
  const said = [...text.matchAll(/(?<![\d.])([1-6](?:\.\d)?)\s*(?:°|degrees?\b|c\b)|\b(?:above|below|under|over|exceed|pass)\s+([1-6](?:\.\d)?)(?![\d.]*\d|\s*%)/gi)].map((m) => Number(m[1] ?? m[2]));
  const paris = /\bparis\b/i.test(text.replace(/\bIAM ?PARIS\b/gi, "")) ? 1.5 : undefined;
  const short = /^(?:and |what about |how about )*(?:for )?(1\.5|2)\b(?!\d)/i.exec(text)?.[1];
  const limits = [...new Set(said.length ? said : paris ? [paris] : short ? [Number(short)] : [])].sort((a, b) => a - b).slice(0, 2);
  if (!limits.length || /^\s*(and |so )?(when|by when|what year|how)\b(?! about)/i.test(text)) return undefined;
  // Only a yes-or-no question gets a verdict, and "in the 2 degrees scenario" is no question about 2 degrees.
  if (!goalWords.test(text) || /\b(in|under) (the|a) (1\.5|2)\b/i.test(text)) return undefined;
  const peaks = rows.flatMap((r) => {
    const seen = Object.keys(r.years).filter((y) => at(r, y) !== undefined && (!by || y <= by)).sort();
    return seen.length ? [{ model: r.modelName, top: Math.max(...seen.map((y) => at(r, y)!)), end: seen.at(-1)! }] : [];
  });
  if (!peaks.length) return undefined;
  const end = peaks.map((p) => p.end).sort().at(-1)!;
  const n = peaks.length;
  const read = (limit: number) => {
    const over = peaks.filter((p) => p.top > limit);
    const stopped = peaks.filter((p) => p.top <= limit && p.end < end);
    const judged = n - stopped.length;
    const some = over.length > 0 && over.length < judged;
    const one = judged === 1;
    const every = judged === 2 ? "both" : `all ${judged}`;
    const verb = over.length ? `pass${one ? "es" : ""}` : `stay${one ? "s" : ""} below`;
    const who = some
      ? `${over.length} of ${stopped.length ? `the ${judged} models that run to ${end}` : judged}`
      : stopped.length
        ? one ? `the one model that runs to ${end}` : `${every} models that run to ${end}`
        : one ? "the one model that reports temperature" : `${every} models${over.length ? " that report temperature" : ""}`;
    return { limit, stopped, all: over.length > 0 && !some, none: !over.length, says: `${who} ${verb} ${limit} °C` };
  };
  const [low, high] = limits.map(read);
  const flip = /\b(not|never|fails?)\b/i.test(text) || (/\bavoid\w*\b/i.test(text) && overWords.test(text));
  let headline: string;
  if (high) {
    const both = overWords.test(text) && underWords.test(text);
    const word = !both ? "" : low.all && high.none ? "Yes: " : low.none || high.all ? "No: " : "Models disagree: ";
    headline = `${word}${low.says}, and ${high.says}${high.says === low.says ? "" : under}.`;
    if (!word) headline = headline[0].toUpperCase() + headline.slice(1);
  } else {
    const passing = (overWords.test(text) && !underWords.test(text)) || (low.limit > 2 && !underWords.test(text));
    const yes = low.all ? passing !== flip : passing === flip;
    headline = low.all ? `${yes ? "Yes" : "No"}: ${low.says}${under}.` : low.none ? `${yes ? "Yes," : "No, not"} up to ${end}: ${low.says}${under}.` : `Models disagree: ${low.says}${under}.`;
  }
  const tops = peaks.map((p) => p.top).sort((a, b) => a - b);
  const [least, most] = [tops[0].toFixed(1), tops.at(-1)!.toFixed(1)];
  const stopped = (high && high.stopped.length ? high : low).stopped;
  const names = stopped.map((p) => p.model);
  const listed = names.length < 2 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  const open = stopped.length ? ` ${listed} ${stopped.length === 1 ? "stops" : "stop"} in ${stopped.map((p) => p.end).sort().at(-1)}, still below ${(high && high.stopped.length ? high : low).limit} °C, so ${stopped.length === 1 ? "it does" : "they do"} not settle it.` : "";
  return { headline, text: `${n === 1 ? "Its" : "Their"} highest warming${by ? ` up to ${end}` : ""} is ${least === most ? `${most} °C` : `between ${least} and ${most} °C`} [1].${open}\n\nThese are model results, not forecasts.` };
}

/**
 * The year by which most models (both, when there are two) are at so many times their 2020 level, or how far
 * the middle one gets. Model by model: they report different years, and some stop before others.
 */
export function timesReached(rows: Row[], factor: number): { year?: string; last: string; ratio: number } | undefined {
  const paths = rows.flatMap((r) => {
    const base = at(r, "2020");
    if (!base || base < 0) return [];
    const path = Object.keys(r.years).filter((y) => y > "2020").sort().flatMap((year) => { const value = at(r, year); return value === undefined ? [] : [{ year, ratio: value / base }]; });
    return path.length ? [path] : [];
  });
  if (!paths.length) return undefined;
  const hits = paths.flatMap((path) => path.find((x) => (factor > 1 ? x.ratio >= factor : x.ratio <= factor))?.year ?? []).sort();
  const last = paths.map((path) => path.at(-1)!.year).sort()[0];
  const ratio = middle(paths.map((path) => path.find((x) => x.year === last)?.ratio ?? path.filter((x) => x.year < last).at(-1)?.ratio ?? path[0].ratio));
  return { year: hits[Math.floor(paths.length / 2)], last, ratio };
}
