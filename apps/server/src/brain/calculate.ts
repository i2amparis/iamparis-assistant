/**
 * Calculations on published rows: totals and averages over a period, yearly growth, change, the mean
 * and the spread of models, and phase-out. Pure code. Each is worked out inside one model first; models
 * are only put together afterwards. Whatever cannot be calculated is refused with a reason, never
 * replaced by another number.
 *
 * The phase-out level (5% of the start), the refusal of a percentage from zero and the mean over models
 * follow scientific_calculation.py in iam-data-chatbot.
 */
import type { ResultRow } from "../shared/types.ts";
import { describeVariable, formatValue, lowerFirst, modelLabel, regionLabel, scenarioPhrase, unitName, upperFirst, variableIn } from "./names.ts";

export type Kind = "cumulative" | "average" | "growth" | "percent" | "difference" | "mean" | "spread" | "phase" | "unsupported";
export type Calculation = { kind: Kind; /** For "unsupported": what was asked, in the visitor's words. */ what?: string };
type Years = ResultRow["years"];
export type Outcome = { value: number; /** An end of the period lies between two published years. */ between?: boolean } | { refused: string };

/* ── On the years of one model ──────────────────────────────────────────── */

/** The published values in order of year. */
export const points = (years: Years): [number, number][] =>
  Object.entries(years).flatMap(([y, v]) => (typeof v === "number" && Number.isFinite(v) ? [[Number(y), v] as [number, number]] : [])).sort((a, b) => a[0] - b[0]);

/** The value in a year: published, or on the straight line between the published years around it. Never beyond them. */
export function valueIn(years: Years, year: number): { value: number; between: boolean } | undefined {
  const all = points(years);
  const own = all.find(([y]) => y === year);
  if (own) return { value: own[1], between: false };
  const before = all.findLast(([y]) => y < year);
  const after = all.find(([y]) => y > year);
  if (!before || !after) return undefined;
  return { value: before[1] + ((after[1] - before[1]) * (year - before[0])) / (after[0] - before[0]), between: true };
}
const outside = (years: Years, from: number, to: number): Outcome => {
  const all = points(years);
  return { refused: all.length ? `it reports ${all[0][0]} to ${all.at(-1)![0]} only` : `it reports nothing for ${from} to ${to}` };
};

/** The total between two years: the area under straight lines between the published years (trapezoids). */
export function cumulative(years: Years, from: number, to: number): Outcome {
  const [a, b] = [valueIn(years, from), valueIn(years, to)];
  if (!a || !b || to <= from) return outside(years, from, to);
  const path: [number, number][] = [[from, a.value], ...points(years).filter(([y]) => y > from && y < to), [to, b.value]];
  let value = 0;
  for (let i = 1; i < path.length; i++) value += ((path[i][1] + path[i - 1][1]) / 2) * (path[i][0] - path[i - 1][0]);
  return { value, between: a.between || b.between };
}
/** The average over a period, every year counted equally, also when the published years are 5 or 10 apart. */
export function average(years: Years, from: number, to: number): Outcome {
  const total = cumulative(years, from, to);
  return "refused" in total ? total : { ...total, value: total.value / (to - from) };
}
/** Compound yearly growth in percent; it has no meaning from or to zero, or across it. */
export function yearlyGrowth(years: Years, from: number, to: number): Outcome {
  const [a, b] = [valueIn(years, from), valueIn(years, to)];
  if (!a || !b || to <= from) return outside(years, from, to);
  if (a.value === 0 || b.value === 0) return { refused: `it is zero in ${a.value === 0 ? from : to}` };
  if (a.value < 0 || b.value < 0) return { refused: a.value < 0 && b.value < 0 ? "it is below zero" : "it changes sign" };
  return { value: ((b.value / a.value) ** (1 / (to - from)) - 1) * 100, between: a.between || b.between };
}
/** The change in percent of the start; refused from zero, from below zero and across zero upwards. */
export function percentChange(years: Years, from: number, to: number): Outcome {
  const [a, b] = [valueIn(years, from), valueIn(years, to)];
  if (!a || !b || to === from) return outside(years, from, to);
  if (a.value === 0) return { refused: `it is zero in ${from}` };
  if (a.value < 0) return { refused: `it is below zero in ${from}` };
  return { value: ((b.value - a.value) / a.value) * 100, between: a.between || b.between };
}
export function difference(years: Years, from: number, to: number): Outcome {
  const [a, b] = [valueIn(years, from), valueIn(years, to)];
  return a && b && to !== from ? { value: b.value - a.value, between: a.between || b.between } : outside(years, from, to);
}
export const mean = (values: number[]): number | undefined => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : undefined);
const median = (values: number[]) => {
  const s = [...values].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
};
/** The first published year from which the value stays at or below 5% of the start, up to `to`. */
export function phaseOut(years: Years, from: number, to = Infinity, level = 0.05): { year?: number; last: number; left: number } | { refused: string } {
  const start = valueIn(years, from);
  const path = points(years).filter(([y]) => y > from && y <= to);
  if (!start || !path.length) return outside(years, from, to) as { refused: string };
  if (start.value <= 0) return { refused: `it has nothing in ${from}` };
  const above = path.findLastIndex(([, v]) => v > start.value * level);
  const [last, value] = path.at(-1)!;
  return { year: path[above + 1]?.[0], last, left: value / start.value };
}

/** The unit of a total over years: "Mt CO2/yr" becomes "Mt CO2". Undefined for a level, such as a price or a capacity. */
export function totalUnit(unit: string, variable: string): string | undefined {
  const flow = /\s*\/\s*(yr|year|y|a)$/i;
  if (/\/\s*(cap|person|kW|t\b|GJ)/i.test(unit) || /^(Price|Temperature|Population|Capacity(?! Additions)|Stock|Concentration|Forcing)/i.test(variable) || /^(%|°|index)/i.test(unit.trim())) return undefined;
  if (flow.test(unit)) return unit.replace(flow, "");
  // Some studies leave the "a year" out of what is a yearly amount all the same.
  return /^(Emissions|Primary Energy|Secondary Energy|Final Energy|GDP|Investment|Capacity Additions|Production|Carbon (Sequestration|Capture))/.test(variable) && /^(EJ|PJ|TWh|GWh|ktoe|Mtoe|[GMk]?t\b|(million|billion|bn|M|B) ?(US|EUR|\$|€|t\b))/i.test(unit.trim()) ? unit : undefined;
}

/* ── What is asked ──────────────────────────────────────────────────────── */

const period = /\b((?:19|20|21)\d\d)\s*(?:to|through|until|till|and|[-–])\s*((?:19|20|21)\d\d)\b/i;
const moving = /\b(chang\w*|ris(e[sn]?|ing)|rose|fall\w*|fell|gr[oe]w\w*|growth|increas\w*|decreas\w*|declin\w*|drop\w*|reduc\w*|cuts?|evol\w*|develop\w*|trends?|traject\w*|pathways?|show|plot|draw|chart|graph|compare\w*|peak\w*|shares?|percent\w*|when|highest|lowest|most|least)\b|%/i;
const flows = /\b(emi(t|ts|tted|ssions?)|co2|carbon|methane|gas(es)?|releas\w*|generat\w*|produc\w*|captur\w*|stor(ed|age)|invest\w*|consum\w*|burn\w*|us(e[ds]?|ing))\b/i;
const cannot = /\b(standard deviations?|variances?|correlat\w+|regressions?|elasticit\w+|net present values?|npv|discounted \w+|decoupling (index|rate)|confidence intervals?|(?:\d+(?:th|st|nd|rd) )?percentiles?|quartiles?|quantiles?|gini\b[\w ]*)\b/i;

/** The calculation a question asks for; undefined for all others. */
export function calculationAsked(text: string): Calculation | undefined {
  const t = text.replace(/₂/g, "2");
  const what = cannot.exec(t)?.[0].toLowerCase();
  if (what && !/^\s*(what (is|are|does)|define|explain)\s+(an? |the )?[\w ]{0,24}(mean)?\W*$/i.test(t)) return { kind: "unsupported", what };
  const range = period.test(t);
  const years = new Set(t.match(/\b(?:19|20|21)\d\d\b/g) ?? []).size;
  const models = /\b(average|mean)\b[^?]*\b(across|over|of|between|for)( all)?( the| these)?( \w+)? models\b|\b(model|multi-model|ensemble)[- ](mean|average)s?\b/i.test(t);
  const phase = /\bphas(e[sd]?|ing)[- ]?out\b|\bphas(e[sd]?|ing) [\w ]{1,30} out\b/i;
  if (/^\W*(and |so |but )*(when|(by |in |from |until )?(what|which) year|by when|how soon)\b/i.test(t) && (phase.test(t) || /\b(stop\w*|quit\w*|get rid|run out|disappear\w*|give up)\b/i.test(t))) return { kind: "phase" };
  if (/^\W*(does|do|will|is|are|can)\b/i.test(t) && phase.test(t) && !/\bstud(y|ies)\b/i.test(t)) return { kind: "phase" };
  if (/\b(average|mean|compound(ed)?)( (annual|yearly|year-on-year))? (growth|increase|decline|decrease|reduction|change)\b|\bcagr\b|\b(annual|yearly) (rates?|growth|increase|decline|decrease|reduction|change|percentage)\b|\bgrowth rates?\b|\brates? of (growth|decline|increase|decrease|reduction|change)\b|(\bper ?cent(age)?|%) (a|per|each|every) year\b/i.test(t) && !/\b(which|who|fastest|highest|largest|strongest)\b/i.test(t)) return { kind: "growth" };
  if (/\b(cumulative(ly)?|cumulated|accumulated?|add(s|ed)? up)\b/i.test(t) && !/\bcumulative capacity\b/i.test(t)) return { kind: "cumulative" };
  if (/\b(average|mean)\b/i.test(t) && !/\b(mean|average) (surface |global |air )*temperature|\bon average\b|\b(average|mean) (household|person|car|citizen|consumer|cost)\b|\bwhat (do|does)\b[^?]*\bmean\b/i.test(t) && (range || (years > 0 && /\b(since|until|up to|from|over the)\b/i.test(t)))) return { kind: "average" };
  if (models) return { kind: "mean" };
  if (/\b(spread|gap|difference|distance)\b[^?]*\b(between|of|across|among)( all)?( the)? models\b|\bmodel spread\b/i.test(t) && years < 2 && !/\bwhy|explain|reason/i.test(t)) return { kind: "spread" };
  if (range) {
    if (/\bby (what|which|how many|how much) (percent\w*|per ?cent)|\b(percent(age)?|per ?cent|%) (change|reduction|increase|decrease|decline|growth|drop|fall|rise)\b|\bhow many per ?cent\b/i.test(t)) return { kind: "percent" };
    const compared = /\b(share|compare\w*|than|versus|vs)\b|%|\bper ?cent/i.test(t);
    if (!compared && ((/\bhow (many|much)\b[^?]*\b(add(s|ed)?|grow\w*|increase\w*|rise\w*|gain\w*|change\w*|fall\w*|drop\w*|decrease\w*|decline\w*|lose\w*)\b/i.test(t) && /\bhow many (GW|MW|EJ|TWh|Mt|Gt|people|tonnes|million|billion)\b|\bhow much\b[^?]*\badd(s|ed)?\b|\bin (millions?|billions?|GW|EJ|TWh|Mt|Gt|tonnes|absolute)\b/i.test(t)) || /\babsolute (change|difference|increase|reduction|growth)\b/i.test(t))) return { kind: "difference" };
    if (!moving.test(t) && flows.test(t) && !/\b(price|temperature|population|capacity|intensity|per (person|capita))\b/i.test(t) && !/\btotal (primary|final|secondary) energy\b/i.test(t) && (/\b(total|sum|altogether|overall|in all)\b/i.test(t) || /\bhow (much|many)\b/i.test(t) || /\b(emitted|emits?|released|produced|generated|burn(ed|t)|consumed|captured|stored)\b[^?]*\bbetween\b/i.test(t))) return { kind: "cumulative" };
  }
  return undefined;
}

/** The question without the words of the calculation: what is left names the quantity, the place, the years. */
export function withoutCalculation(text: string, { kind, what }: Calculation): string {
  let t = text;
  const drop = (p: RegExp) => (t = t.replace(p, " "));
  if (what) t = t.replace(new RegExp(`\\b${what.replace(/[^\w ]/g, ".")}\\b( of| between| in)?`, "i"), " ");
  if (kind === "phase") drop(/\bphas(e[sd]?|ing)[- ]?out( of)?\b|\bphas(e[sd]?|ing)\b|\bout\b|\b(stop\w*|quit\w*|get rid of|run out of|disappear\w*|give up)\b/gi);
  drop(/\bby (what|which|how many|how much) (percent\w*|per ?cent)\b|\bhow many per ?cent\b|\b(percent(age)?|per ?cent)\b|%/gi);
  drop(/\b(cumulative(ly)?|cumulated|accumulated?|add(s|ed)? up|altogether|sum of|in total|total|overall|average|mean|compound(ed)?|cagr|annual|yearly|year-on-year|absolute|ensemble|multi-model)\b/gi);
  if (kind === "growth") drop(/\b(growth |per )?rates?( of (growth|decline|increase|decrease|reduction|change))?\b|\b(a|per|each|every) year\b/gi);
  if (kind === "mean" || kind === "spread") drop(/\b(across|over|of|between|for|among)( all)?( the| these)?( \w+)? models\b|\bmodel\b|\b(spread|gap|distance|difference)\b|\bhow (large|big|wide) is\b/gi);
  if (kind === "difference") drop(/\bhow many\b|\bin (millions?|billions?|absolute( terms)?)\b|\b(GW|MW|EJ|TWh|Mt|Gt)\b/g);
  return t.replace(/\s+/g, " ").replace(/^\W+/, "").replace(/\s+([,?.!])/g, "$1").trim();
}

/* ── In words ───────────────────────────────────────────────────────────── */

const list = (items: string[]) => (items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);
const numbers = "no one two three four five six seven eight nine ten".split(" ");
const count = (n: number) => numbers[n] ?? String(n);
const percent = (v: number) => `${formatValue(v, Math.abs(v) >= 10 ? 2 : Math.abs(v) >= 1 ? 2 : 1)}%`;

type Own = { model: string; value: number; between?: boolean; from?: number; to?: number };
export type Calculated = {
  headline: string;
  text: string;
  items: { label: string; value: string; detail?: string }[];
  notes: string[];
  /** Nothing was calculated: the headline says why. */
  refused?: boolean;
};
const methods: Partial<Record<Kind, string>> = {
  cumulative: "Each model's yearly values are added up along straight lines between the years it reports, so the years in between are interpolated.",
  average: "Every year counts equally, with straight lines between the years a model reports.",
  growth: "This is the compound rate: the same percentage every year that leads from the first value to the last.",
  mean: "The mean adds the models up and divides by their number, so one far-off model moves it more than it moves the median.",
  phase: "Phased out here means at or below 5% of the 2020 level and staying there.",
};

/**
 * The calculation over the rows of an answer, said in words. `rows` are the validated rows of one
 * study; the first scenario leads. Undefined when there is nothing to say on these rows.
 */
export function calculate(asked: Calculation, rows: ResultRow[], span: { from: number; to: number; year?: number }): Calculated | undefined {
  const { kind } = asked;
  const scenarios = [...new Set(rows.map((r) => r.scenario))];
  const groups = [...new Map(rows.map((r) => [`${r.variable}\n${regionLabel(r.region)}`, r] as const)).values()].slice(0, 4);
  if (!rows.length || kind === "unsupported") return undefined;
  const first = groups[0];
  const info = describeVariable(first.variable);
  const verb = (many: string, one: string) => (info.plural ? many : one);
  const what = (r: ResultRow) => variableIn(r.variable, r.region);
  const under = scenarios[0] ? ` ${scenarioPhrase(scenarios[0])}` : "";
  const of = (group: ResultRow, scenario: string) => {
    const seen = new Set<string>();
    return rows.filter((r) => r.variable === group.variable && regionLabel(r.region) === regionLabel(group.region) && r.scenario === scenario && points(r.years).length && !seen.has(r.modelName) && seen.add(r.modelName));
  };
  let { from, to } = span;
  const notes: string[] = [];
  const cannotBe = (why: string): Calculated => ({ headline: upperFirst(why), text: "", items: [], notes: [], refused: true });

  if (kind === "phase") {
    const own = of(first, scenarios[0]).flatMap((r) => { const p = phaseOut(r.years, 2020, span.year && span.year > 2020 ? span.year : 2050); return "refused" in p ? [] : [{ model: modelLabel(r.modelName), ...p }]; });
    if (!own.length) return cannotBe(`a phase-out cannot be told for ${lowerFirst(what(first))}: no model here has a value above zero in 2020 and later years.`);
    const out = own.filter((o) => o.year !== undefined).sort((a, b) => a.year! - b.year!);
    const last = Math.max(...own.map((o) => o.last));
    // "Still at 5%" would read as phased out: small shares keep a decimal.
    const share = (x: number) => formatValue(x * 100, x < 0.1 ? 2 : 3 - Number(x < 1));
    const left = share(median(own.map((o) => o.left)));
    const name = lowerFirst(what(first));
    const each = out.length ? `${list(out.map((o) => `${o.model} by ${o.year}`))}` : "";
    const lasting = own.filter((o) => o.year === undefined);
    const headline = out.length > own.length / 2
      ? own.length === 1 ? `By ${out[0].year}${under}: ${name} ${verb("are", "is")} then at 5% of the 2020 level or less, according to ${out[0].model}.` : `By ${out[Math.ceil(own.length / 2) - 1].year}${under}: ${name} ${verb("are", "is")} then at 5% of the 2020 level or less in ${out.length === own.length ? (own.length === 2 ? "both models" : `most of the ${count(own.length)} models`) : `${count(out.length)} of ${count(own.length)} models`}.`
      : `Not by ${last}${under}: ${name} ${verb("are", "is")} then still at ${left}% of ${verb("their", "its")} 2020 level.`;
    const text = [
      own.length > 1 && (out.length ? `${each}${lasting.length ? `; ${list(lasting.map((o) => `${o.model} still has ${share(o.left)}% in ${o.last}`))}` : ""} [1].` : `That is the median of ${count(own.length)} models, from ${share(Math.min(...own.map((o) => o.left)))} to ${share(Math.max(...own.map((o) => o.left)))}% [1].`),
      own.length === 1 && `This is what ${own[0].model} gives [1].`,
      methods.phase,
    ].filter(Boolean).join(" ");
    return { headline, text, items: own.slice(0, 4).map((o) => ({ label: o.model, value: o.year ? `by ${o.year}` : `${share(o.left)}%`, detail: o.year ? "5% of 2020 or less" : `of 2020 left in ${o.last}` })), notes };
  }

  const single = kind === "mean" || kind === "spread";
  let unit = first.unit;
  if (kind === "cumulative") {
    const total = totalUnit(first.unit, first.variable);
    if (!total) return cannotBe(`${what(first)} cannot be added up over the years: ${/price/i.test(first.variable) ? "a price" : "it"} is a level at one moment, not an amount per year.`);
    unit = total;
  }
  if (single) {
    from = to = span.year ?? 2050;
    const has = (y: number) => of(first, scenarios[0]).filter((r) => typeof r.years[y] === "number").length;
    if (!has(to)) {
      const years = [...new Set(of(first, scenarios[0]).flatMap((r) => points(r.years).map(([y]) => y)))];
      const near = years.sort((a, b) => Math.abs(a - to) - Math.abs(b - to))[0];
      notes.push(`No model reports ${to}, so this uses ${near}.`);
      from = to = near;
    }
  } else {
    // Nothing is estimated beyond what the models report: a longer period is cut, and that is said.
    const all = groups.flatMap((g) => of(g, scenarios[0])).map((r) => points(r.years));
    const covers = (a: number, b: number) => all.some((p) => p[0][0] <= a && p.at(-1)![0] >= b);
    if (!covers(from, to)) {
      const longest = all.map((p) => [Math.max(from, p[0][0]), Math.min(to, p.at(-1)![0])] as const).sort((a, b) => b[1] - b[0] - (a[1] - a[0]))[0];
      if (!longest || longest[1] <= longest[0]) return cannotBe(`these results do not cover ${from} to ${to}, so this cannot be calculated.`);
      notes.unshift(`These results do not cover all of ${from} to ${to}, so this is for ${longest[0]} to ${longest[1]}.`);
      [from, to] = longest;
    }
  }
  const run = { cumulative, average, growth: yearlyGrowth, percent: percentChange, difference }[kind as "cumulative"] as typeof cumulative | undefined;
  const refusals: string[] = [];
  const work = (group: ResultRow, scenario: string): Own[] =>
    of(group, scenario).flatMap((r): Own[] => {
      const model = modelLabel(r.modelName);
      if (!run) return typeof r.years[to] === "number" ? [{ model, value: r.years[to]! }] : [];
      const out = run(r.years, from, to);
      if ("refused" in out) {
        if (scenario === scenarios[0]) refusals.push(`${model} is left out: ${out.refused}.`);
        return [];
      }
      return [{ model, ...out, from: valueIn(r.years, from)?.value, to: valueIn(r.years, to)?.value }];
    }).sort((a, b) => a.value - b.value);
  const main = groups.map((g) => ({ group: g, own: work(g, scenarios[0]) }));
  const got = main.filter((m) => m.own.length);
  const relative = kind === "growth" || kind === "percent";
  if (!got.length) {
    const why = [...new Set(refusals.map((r) => r.replace(/^.*: /, "").replace(/\.$/, "")))][0];
    const name = kind === "growth" ? "A yearly growth rate" : kind === "percent" ? "A percentage change" : "This";
    return cannotBe(`${name} cannot be calculated for ${lowerFirst(what(first))}${why ? `: ${why}` : ""}.`);
  }
  notes.push(...new Set(refusals));

  const largest = Math.max(...got.flatMap((m) => m.own.map((o) => Math.abs(o.value))));
  // "CO2 emissions … 79 billion tonnes", not "… tonnes of CO2".
  const plain = (x: ReturnType<typeof unitName>) => ({ ...x, after: x.after.replace(/ of ([\w ]+)$/, (all, gas: string) => (info.name.toLowerCase().includes(gas.toLowerCase()) ? "" : all)) });
  const u = plain(unitName(unit, largest, first.variable));
  const digits = (values: number[]) => ([3, 4].find((d) => new Set(values.map((v) => formatValue(v * u.scale, d))).size === new Set(values).size) ?? 3);
  const bare = (v: number, d = 3) => (relative ? percent(v) : `${v < 0 ? "−" : ""}${u.before}${formatValue(Math.abs(v) * u.scale, d)}`);
  const say = (v: number, d = 3) => (relative ? percent(v) : `${bare(v, d)}${u.after}`);
  const yearly = kind === "average" && /\/ ?yr$/.test(unit) && !/ a year$/.test(u.after) ? " a year" : "";
  const middle = (own: Own[]) => (kind === "mean" ? mean(own.map((o) => o.value))! : median(own.map((o) => o.value)));
  /** Two models have no middle worth a number: both are given. */
  const amount = (own: Own[], strip = false): string => {
    const abs = (v: number) => (strip ? Math.abs(v) : v);
    const [a, b] = [abs(own[0].value), abs(own.at(-1)!.value)].sort((x, y) => x - y);
    if (own.length === 2 && kind !== "mean" && bare(a) !== bare(b)) return `${bare(a, digits([a, b]))} to ${say(b, digits([a, b]))}`.replace(/%( to )/, "$1");
    return `about ${say(abs(middle(own)))}`;
  };
  const when = single ? ` in ${to}` : ` between ${from} and ${to}`;
  const lead = got[0].own;
  const only = lead.length === 1 ? `, according to ${lead[0].model}` : "";
  const sides = new Set(lead.map((o) => Math.sign(o.value)));
  const mixed = lead.length === 2 && sides.has(1) && sides.has(-1);
  const up = middle(lead) >= 0;
  const grow = /energy|capacity|money/.test(info.kind) ? verb("grow", "grows") : verb("rise", "rises");
  const name = upperFirst(what(first));
  let headline: string;
  if (kind === "spread") {
    if (lead.length < 2) return cannotBe(`only ${lead[0].model} has ${lowerFirst(what(first))}${when}, so there is no spread between models.`);
    const [low, high] = [lead[0], lead.at(-1)!];
    headline = `The models are ${say(high.value - low.value)} apart on ${lowerFirst(what(first))}${when}${under}: from ${bare(low.value)} (${low.model}) to ${say(high.value)} (${high.model}).`;
  } else if (got.length > 1) {
    const label = kind === "cumulative" ? "Added up" : kind === "average" ? "On average" : kind === "growth" ? "Average yearly change" : kind === "mean" ? "Mean of the models" : "Change";
    const sameThing = new Set(got.map((g) => g.group.variable)).size === 1;
    const places = got.map((g) => `${amount(g.own).replace(/^about /, "")} ${sameThing ? `in ${regionLabel(g.group.region)}` : `for ${lowerFirst(what(g.group))}`}`);
    headline = `${label}${when}${under}, ${sameThing ? `${lowerFirst(info.name)} ${verb("are", "is")} ` : ""}${list(places)}${yearly}.`;
  } else if (kind === "cumulative") headline = `${name} ${verb("add", "adds")} up to ${amount(lead)}${when}${under}${only}.`;
  else if (kind === "average") headline = `${name} ${verb("average", "averages")} ${amount(lead)}${yearly}${when}${under}${only}.`;
  else if (kind === "mean") headline = `The mean of ${lead.length === 1 ? "the only model" : `the ${count(lead.length)} models`} for ${lowerFirst(what(first))} is ${amount(lead)}${when}${under}.`;
  else {
    const pace = kind === "growth" ? " a year on average" : "";
    headline = mixed || Math.abs(middle(lead)) < (relative ? 0.005 : 0) ? `${name} ${verb("change", "changes")} by ${amount(lead)}${pace}${when}${under}${only}.` : `${name} ${up ? grow : verb("fall", "falls")} by ${amount(lead, true)}${pace}${when}${under}${only}.`;
  }

  const [low, high] = [lead[0], lead.at(-1)!];
  const sentences: string[] = [];
  if (notes[0]?.startsWith("These results do not cover") || notes[0]?.startsWith("No model reports")) sentences.push(notes.shift()!);
  const ends = kind !== "cumulative" && kind !== "average" && lead[0].from !== undefined;
  const path = plain(unitName(first.unit, Math.max(...lead.flatMap((o) => [Math.abs(o.from ?? 0), Math.abs(o.to ?? 0)])), first.variable));
  const raw = (v: number, tail = true) => `${v < 0 ? "−" : ""}${path.before}${formatValue(Math.abs(v) * path.scale)}${tail ? path.after : ""}`;
  if (got.length > 1) sentences.push(`${got.some((g) => g.own.length > 1) ? "Each figure is the middle of the models that cover the period" : `This is what ${lead[0].model} gives`} [1].`);
  else if (lead.length === 1) sentences.push(ends ? `${lead[0].model} goes from ${raw(lead[0].from!, false)} to ${raw(lead[0].to!)} [1].` : `This is what ${lead[0].model} gives [1].`);
  else if (kind === "mean") sentences.push(`The models run from ${bare(low.value, digits([low.value, high.value]))} (${low.model}) to ${say(high.value, digits([low.value, high.value]))} (${high.model}), and their median is ${say(median(lead.map((o) => o.value)))} [1].`);
  else if (kind === "spread") sentences.push(`${lead.length > 2 ? `The median of the ${count(lead.length)} models is ${say(median(lead.map((o) => o.value)))}` : "Only these two report it"} [1].`);
  else if (lead.length === 2) sentences.push(`${ends ? lead.map((o) => `${o.model} goes from ${raw(o.from!, false)} to ${raw(o.to!)}`).join("; ") : `${high.model} gives the higher figure and ${low.model} the lower`} [1].`);
  else sentences.push(`That is the median of ${count(lead.length)} models, which run from ${bare(low.value, digits([low.value, high.value]))} (${low.model}) to ${say(high.value, digits([low.value, high.value]))} (${high.model}) [1].`);
  if (methods[kind]) sentences.push(methods[kind]!);
  if (kind !== "cumulative" && kind !== "average" && lead.some((o) => o.between)) sentences.push(`Not every model reports ${from} and ${to}; between two reported years a straight line is used.`);

  // The next scenario, for the one place and quantity.
  let other = "";
  if (got.length === 1 && scenarios[1] && kind !== "spread") {
    const next = work(first, scenarios[1]);
    if (next.length) {
      const same = Math.abs(middle(next) - middle(lead)) <= Math.abs(middle(lead)) * 0.03;
      other = same ? `${upperFirst(scenarioPhrase(scenarios[1]))} the result is almost the same.` : `${upperFirst(scenarioPhrase(scenarios[1]))} it is ${amount(next).replace(/^about /, "")}${kind === "growth" ? " a year" : yearly}.`;
    }
  }
  const label = { cumulative: `Total ${from}–${to}`, average: `Average ${from}–${to}`, growth: `A year, ${from}–${to}`, percent: `Change ${from}–${to}`, difference: `Change ${from}–${to}`, mean: `Mean in ${to}`, spread: `Spread in ${to}` }[kind as "mean"];
  const detail = relative ? undefined : u.long;
  const items = got.length > 1
    ? got.map((g) => ({ label: new Set(got.map((x) => x.group.variable)).size === 1 ? upperFirst(regionLabel(g.group.region)) : upperFirst(what(g.group)), value: bare(middle(g.own)), detail }))
    : [
        { label, value: kind === "spread" ? bare(high.value - low.value) : lead.length === 2 && kind !== "mean" ? `${bare(low.value)} to ${bare(high.value)}` : bare(middle(lead)), detail },
        ...(lead.length > 1 ? [{ label: `Range of ${count(lead.length)} models`, value: `${bare(low.value)} to ${bare(high.value)}`, detail: `${low.model} to ${high.model}` }] : []),
      ];
  return { headline, text: [sentences.join(" "), other].filter(Boolean).join("\n\n"), items, notes: [...notes, ...(u.note ? [u.note] : [])] };
}
