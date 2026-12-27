import type { ResultRow } from "../../shared/types.ts";
import { changes, nearestYear, placeName, round, type Figure } from "../again.ts";
import { median } from "../insight.ts";
import { describeVariable, modelLabel, regionLabel, scenarioPhrase, unitName, upperFirst, variableIn, variableName } from "../names.ts";
import { joined } from "./cards.ts";

/** Sentences for what composeInsight does not word: a share, a change in percent, a value in the unit asked for. Every number is computed here from the rows. */
export type Own = { headline: string; text: string; /** The figure behind the headline, for checks. */ value: number; year: string };

const at = (r: ResultRow, year: string) => (typeof r.years[year] === "number" ? (r.years[year] as number) : undefined);
const percent = (n: number) => (n > 0 && n < 1 ? "under 1%" : `${round(Math.abs(n) >= 10 ? Math.round(n) : n)}%`);
const about = (n: number) => (n > 0 && n < 1 ? "under 1%" : `about ${percent(n)}`);
const under = (rows: ResultRow[], scenario: string) => (rows[0]?.variable.startsWith("Population") ? "" : scenarioPhrase(scenario));
const by = (n: number) => `${n} model${n === 1 ? "" : "s"}`;

/** What part `part` is of `whole`, model by model; places or variables. */
export function shareWords(rows: ResultRow[], split: "variable" | "region", whole: string, scenario: string, wanted: string): Own | undefined {
  rows = rows.filter((r) => r.scenario === scenario);
  const wholes = rows.filter((r) => (split === "variable" ? r.variable === whole : regionLabel(r.region) === regionLabel(whole)));
  const rest = rows.filter((r) => !wholes.includes(r));
  const { year, note } = nearestYear(wholes, wanted);
  const parts = [...new Set(rest.map((r) => (split === "variable" ? r.variable : regionLabel(r.region))))];
  const ratios = (y: string) =>
    parts.flatMap((of) => {
      const values = new Map<string, number>();
      for (const r of rest) {
        if ((split === "variable" ? r.variable : regionLabel(r.region)) !== of || values.has(r.modelName)) continue;
        const all = wholes.find((w) => w.modelName === r.modelName && (split === "region" || regionLabel(w.region) === regionLabel(r.region)));
        const [a, b] = [at(r, y), all && at(all, y)];
        if (a !== undefined && b !== undefined && b > 0) values.set(r.modelName, (a / b) * 100);
      }
      const list = [...values.values()];
      return list.length ? [{ of, value: median(list), models: list.length, low: Math.min(...list), high: Math.max(...list) }] : [];
    });
  const now = ratios(year).sort((a, b) => b.value - a.value);
  if (!now.length) return undefined;
  const label = (of: string) => (split === "variable" ? variableName(of) : placeName(of));
  const total = split === "variable" ? variableIn(whole, wholes[0].region) : variableIn(wholes[0].variable, whole);
  const lead = now[0];
  const phrase = under(rows, scenario);
  const tail = `of ${total} in ${year}${phrase ? ` ${phrase}` : ""}`;
  const headline = now.length === 1
    ? `${upperFirst(label(lead.of))} ${verbOf(label(lead.of), "makes", "make")} up ${about(lead.value)} ${tail}.`
    : `Shares ${tail}: ${joined(now.slice(0, 4).map((s) => `${label(s.of)} ${about(s.value)}`))}.`;
  const start = ["2020", "2025"].map((y) => ({ y, s: ratios(y).find((s) => s.of === lead.of) })).find((x) => x.s && Number(x.y) < Number(year));
  const spread = lead.models > 1 ? `The ${by(lead.models)} range from ${percent(lead.low)} to ${percent(lead.high)}; the figure is their median.` : `This is the result of one model.`;
  return { headline, text: `${note}${spread}${start?.s ? ` In ${start.y} it was ${about(start.s.value)}.` : ""} [1]`, value: lead.value, year };
}
/** "Emissions make", "coal makes". */
const verbOf = (name: string, one: string, many: string) => (/\b(emissions|exports|imports|sales|prices|vehicles|cars|costs|renewables)\b/i.test(name.split(/ (in|of|from) /)[0]) ? many : one);

const moved = (f: Figure, name: string, plural = false) => { const verb = (n: string, one: string, many: string) => (plural ? many : verbOf(n, one, many)); return (Math.abs(f.value) < 1 ? `${name} ${verb(name, "stays", "stay")} level` : `${name} ${f.value > 0 ? verb(name, "rises", "rise") : verb(name, "falls", "fall")} by ${f.value < -100 ? "more than 100%" : about(Math.abs(f.value))}`); };
/** The change in percent of one or several places, quantities or scenarios, the middle of the models. */
export function changeWords(rows: ResultRow[], split: "region" | "variable" | "scenario", scenario: string, from: string, to: string): Own | undefined {
  const all = split === "scenario" ? rows : rows.filter((r) => r.scenario === scenario);
  const first = nearestYear(all, from), last = nearestYear(all, to);
  if (first.year >= last.year) return undefined;
  const figures = split === "scenario"
    ? [...new Set(all.map((r) => r.scenario))].flatMap((s) => changes(all.filter((r) => r.scenario === s), "variable", first.year, last.year).slice(0, 1).map((f) => ({ ...f, of: s })))
    : changes(all, split, first.year, last.year);
  if (!figures.length) return undefined;
  const list = [...figures].sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const subject = (of: string) => (split === "region" ? variableIn(all[0].variable, of) : split === "variable" ? variableIn(of, all[0].region) : `${variableIn(all[0].variable, all[0].region)} ${scenarioPhrase(of)}`);
  const phrase = split === "scenario" ? "" : under(all, scenario);
  const span = `between ${first.year} and ${last.year}${phrase ? ` ${phrase}` : ""}`;
  // "Emissions in India rise …; in China they fall".
  const many0 = describeVariable(all[0].variable).plural;
  const it = many0 ? "they" : "it";
  const headline = list.length === 1
    ? `${upperFirst(moved(list[0], subject(list[0].of)))} ${span}.`
    : `${upperFirst(moved(list[0], subject(list[0].of)))} ${span}; ${joined(list.slice(1, 4).map((f) => moved(f, split === "region" ? `in ${placeName(f.of)} ${it}` : split === "variable" ? variableName(f.of) : `${scenarioPhrase(f.of)} ${it}`, split !== "variable" && many0)))}.`;
  const few = Math.min(...list.map((f) => f.models)), many = Math.max(...list.map((f) => f.models));
  return { headline, text: `${first.note}${last.note}Each figure is ${many === 1 ? "the result of one model" : `the median change of ${few === many ? by(many) : `${few} to ${many} models`}`}. [1]`, value: list[0].value, year: last.year };
}

/* ── Units ──────────────────────────────────────────────────────────────── */

/** Energy in exajoules, mass in million tonnes. */
const factors: [RegExp, string, "energy" | "mass", number][] = [
  [/^EJ\b/i, "EJ/yr", "energy", 1],
  [/^PJ\b/i, "PJ/yr", "energy", 1e-3],
  [/^TJ\b/i, "TJ/yr", "energy", 1e-6],
  [/^TWh\b/i, "TWh", "energy", 1 / 277.778],
  [/^GWh\b/i, "GWh", "energy", 1 / 277_778],
  [/^Mtoe\b/i, "Mtoe", "energy", 0.041868],
  [/^ktoe\b/i, "ktoe", "energy", 0.041868e-3],
];
const askedUnits: [RegExp, string][] = [
  [/\b(ej|exajoules?)\b/i, "EJ"], [/\b(pj|petajoules?)\b/i, "PJ"], [/\b(twh|terawatt[- ]?hours?)\b/i, "TWh"], [/\b(gwh|gigawatt[- ]?hours?)\b/i, "GWh"],
  [/\b(mtoe|(million )?tonnes of oil equivalent)\b/i, "Mtoe"], [/\b(ktoe)\b/i, "ktoe"], [/\b(gt|gigaton(ne)?s?|billion ton(ne)?s?)\b/i, "Gt"], [/\b(mt|megaton(ne)?s?|million ton(ne)?s?)\b/i, "Mt"],
];
/** A unit the question names ("in TWh"). */
export const unitAsked = (text: string) => askedUnits.find(([re]) => re.test(text))?.[1];
/** Whether the question wants money in a price year or currency the results do not have. */
export const moneyAsked = (text: string) => /\b(in|as) (today'?s?|current|\d{4}) ?(euros?|eur|dollars?|usd|pounds?)?\b.*|\b(in|into|to) (euros?|eur|pounds?|gbp)\b/i.exec(text)?.[0].match(/euro\w*|eur|dollars?|usd|pounds?|gbp/i)?.[0].toLowerCase();

/** Rows in another energy unit; undefined when the unit measures something else. */
export function inUnit(rows: ResultRow[], wanted: string): ResultRow[] | undefined {
  const to = factors.find(([re]) => re.test(wanted));
  if (!to) return undefined;
  const out: ResultRow[] = [];
  for (const r of rows) {
    const from = factors.find(([re]) => re.test(r.unit));
    if (!from || /\/(?!yr)/.test(r.unit)) return undefined;
    const factor = from[3] / to[3];
    out.push({ ...r, unit: to[1], years: Object.fromEntries(Object.entries(r.years).map(([y, v]) => [y, typeof v === "number" ? v * factor : v])) });
  }
  return out;
}
/** One value in million or billion tonnes, whichever was asked for. */
export function massWords(rows: ResultRow[], scenario: string, wantedYear: string, unit: "Mt" | "Gt"): Own | undefined {
  const { year, note } = nearestYear(rows, wantedYear);
  const list = rows.filter((r) => r.scenario === scenario && at(r, year) !== undefined);
  const base = /^(Gt|Mt|kt)\b/i.exec(rows[0]?.unit ?? "")?.[1].toLowerCase();
  if (!list.length || !base) return undefined;
  const factor = { gt: 1000, mt: 1, kt: 1e-3 }[base]! / (unit === "Gt" ? 1000 : 1);
  const values = list.map((r) => at(r, year)! * factor);
  const word = unit === "Gt" ? "billion tonnes" : "million tonnes";
  const phrase = under(rows, scenario);
  const name = variableIn(rows[0].variable, rows[0].region);
  return {
    headline: `${upperFirst(name)} ${verbOf(name, "comes", "come")} to about ${round(median(values))} ${word} in ${year}${phrase ? ` ${phrase}` : ""}.`,
    text: `${note}${values.length > 1 ? `The ${by(values.length)} range from ${round(Math.min(...values))} to ${round(Math.max(...values))} ${word}; the figure is their median.` : `This is the result of ${modelLabel(list[0].modelName)}, the only model with this.`} [1]`,
    value: median(values),
    year,
  };
}
export const unitWords = (unit: string | undefined, variable: string) => (unit ? unitName(unit, 0, variable).short : "");
