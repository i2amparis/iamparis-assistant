/**
 * Turn validated result rows into an answer: what the numbers say, how far the models agree, and
 * what to look at next. Pure code: every number is computed from the rows, nothing is
 * interpolated, and nothing here calls a service or a model.
 *
 * House rules: a median never stands alone (the text also gives the range and how many models),
 * and results are what models show under assumptions, never what will happen.
 */
import type {
  Block,
  ChartBlock,
  ChartSeries,
  Dimension,
  Followup,
  Plan,
  Reply,
  ResultRow,
  ScopeChip,
  Source,
} from "../shared/types.ts";
import { workspaces } from "../tools/catalog.ts";
import {
  describeVariable,
  formatValue,
  isWorld,
  lowerFirst,
  modelLabel,
  regionLabel,
  scenarioMeaning,
  scenarioName,
  scenarioPhrase,
  unitName,
  upperFirst,
  variableIn,
  variableName,
  variableParts,
  type UnitInfo,
  type VariableInfo,
} from "./names.ts";
import { asksShare, changeAsked, wholeOf } from "./variables.ts";

export type Ask =
  | "trend"
  | "value"
  | "highest"
  | "lowest"
  | "compare"
  | "when"
  | "agreement"
  | "overview";
export type InsightInput = {
  /** Validated rows with every published year; `years` says which of them were asked about. */
  plan: Plan;
  ask: Ask;
  question: string;
  /** Dimensions the user did not name. */
  assumed: Dimension[];
  /** Years the user named; [] when none. */
  years: string[];
  /** For ask "when": the level asked about, in the published unit; default 0 (net zero). */
  target?: number;
  /** "Explain it simply". */
  simple?: boolean;
  /** E.g. "Germany is not in that study, so this uses another one." */
  notice?: string;
  /** Values available, for chips and follow-ups. */
  alternatives?: Partial<Record<Dimension, string[]>>;
};
export type Insight = Required<
  Pick<Reply, "headline" | "text" | "blocks" | "scope" | "followups" | "sources" | "notes">
>;

/** The question a selection answers: "and in 2030?" goes on with the one before it. Set where the rows are chosen. */
export const goalOf = new WeakMap<Plan, string>();

type Series = {
  model: string;
  scenario: string;
  region: string;
  variable: string;
  points: Map<number, number>;
};
type Item = "variable" | "region" | "model" | "scenario";
/** The years an answer compares, and the series that have both. */
type Span = { base: number; end: number; kept: Series[]; dropped: Series[] };
/** `rank` 0 and 1 are kept longest when the text is too long; `para` groups sentences. */
type Sentence = { text: string; rank: number; para?: number };

/** Whole percentages: a decimal would claim more than a median of models can. */
const percentOf = (value: number) => String(Math.max(1, Math.round(Math.abs(value))));
const headlineWords = 25;
const textWords = 70;
const maxLines = 8;

const numberWords = "no one two three four five six seven eight nine ten".split(" ");
const count = (n: number) => numberWords[n] ?? String(n);
const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
const list = (items: string[], and = "and") =>
  items.length < 2 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ${and} ${items.at(-1)}`;
const unique = <T>(items: T[]) => [...new Set(items)];
const ascending = (a: number, b: number) => a - b;
export function median(values: number[]): number {
  const sorted = [...values].sort(ascending);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
const at = (s: Series, year: number) => s.points.get(year)!;
const has = (s: Series, year: number) => s.points.has(year);
const medianAt = (group: Series[], year: number) => median(group.map((s) => at(s, year)));
const yearsOf = (group: Series[]) =>
  unique(group.flatMap((s) => [...s.points.keys()])).sort(ascending);
const byValue = (group: Series[], year: number) =>
  [...group].sort((a, b) => at(b, year) - at(a, year));
const without = (group: Series[], kept: Series[]) => group.filter((s) => !kept.includes(s));
/** The published year closest to the one wanted; the later one when two are as close. */
const nearest = (years: number[], wanted: number) =>
  years.length
    ? years.reduce((a, b) => (Math.abs(b - wanted) <= Math.abs(a - wanted) ? b : a))
    : undefined;
/** Chart values: exact to the eye, without float noise. */
const tidy = (value: number) => {
  const rounded = Number(value.toPrecision(5));
  return rounded === 0 ? 0 : rounded;
};

/** Values of the source that look like errors (tools/clean.ts): named, with what the source says, and left out. */
export function oddNotes(rows: ResultRow[]): string[] {
  const seen = new Map<string, string>();
  for (const r of rows)
    for (const [year, value] of Object.entries(r.odd ?? {})) {
      const unit = unitName(r.unit, value, r.variable);
      const said = value === 0 ? "0" : `${value < 0 ? "−" : ""}${unit.before}${formatValue(Math.abs(value) * unit.scale)}${unit.after}`;
      const key = [r.modelName, r.variable, regionLabel(r.region), year, value].join("\n");
      if (!seen.has(key)) seen.set(key, `${modelLabel(r.modelName)} gives ${said} for ${year}${rows.length > 1 ? ` ${scenarioPhrase(r.scenario)}` : ""}: this value looks like an error in the source and is left out.`);
    }
  return [...seen.values()].slice(0, 3);
}

/** One series per model, scenario, region and variable; repeated rows fill each other's gaps. */
function readSeries(rows: ResultRow[]): Series[] {
  const found = new Map<string, Series>();
  // One study can publish the same place under two codes ("India" and IND).
  const places = new Map<string, string>();
  for (const { region, ...row } of rows) {
    const place = places.get(regionLabel(region)) ?? region;
    places.set(regionLabel(region), place);
    const key = [row.variable, place, row.scenario, row.modelName].join("\n");
    const series = found.get(key) ?? {
      model: row.modelName,
      scenario: row.scenario,
      region: place,
      variable: row.variable,
      points: new Map<number, number>(),
    };
    for (const [year, value] of Object.entries(row.years))
      if (typeof value === "number" && Number.isFinite(value) && !series.points.has(Number(year)))
        series.points.set(Number(year), value);
    found.set(key, series);
  }
  return [...found.values()].filter((s) => s.points.size);
}

/** Everything the composers share about one request. */
class Story {
  readonly input: InsightInput;
  readonly all: Series[];
  readonly variables: string[];
  readonly regions: string[];
  readonly scenarios: string[];
  readonly models: string[];
  readonly info: VariableInfo;
  readonly unit: UnitInfo;
  /** The largest value shown. */
  readonly largest: number;
  readonly study: (typeof workspaces)[number] | undefined;
  /** Named years: one to focus on, or the ends of a range. */
  readonly focus?: number;
  readonly range?: [number, number];
  /** What several variables have in common, "electricity generation" for solar and wind. */
  readonly family?: { variable: string; parts: Map<string, string> };
  private readonly labels = new Map<string, string>();

  constructor(input: InsightInput) {
    this.input = input;
    const { plan } = input;
    const asked = unique(input.years.map(Number)).sort(ascending);
    if (asked.length === 1) this.focus = asked[0];
    else if (asked.length > 1) this.range = [asked[0], asked.at(-1)!];
    this.all = readSeries(plan.rows);
    const order = (dimension: Dimension, values: string[]) =>
      unique([...(plan.filters[dimension] ?? []), ...values]).filter((v) => values.includes(v));
    this.variables = order("variable", unique(this.all.map((s) => s.variable)));
    this.regions = order("region", unique(this.all.map((s) => s.region)));
    this.scenarios = order("scenario", unique(this.all.map((s) => s.scenario)));
    this.models = unique(this.all.map((s) => s.model));
    this.info = describeVariable(this.variables[0] ?? "");
    this.study = workspaces.find((w) => w.code === plan.filters.workspace_code?.[0]);
    this.family = variableParts(this.variables);
    for (const model of this.models) {
      const label = modelLabel(model);
      const shared = this.models.filter((m) => modelLabel(m) === label).length > 1;
      this.labels.set(model, shared ? model.replace(/_/g, " ") : label);
    }
    // The magnitude suits the typical values shown, so one outlier does not turn millions to 0.002.
    const end = Math.max(0, ...this.all.map((s) => Math.max(...s.points.keys())));
    const shown = this.all.flatMap((s) =>
      [...s.points]
        .filter(([year]) => this.inRange(year) && (this.range || end <= 2050 || year <= 2050))
        .map(([, value]) => Math.abs(value)),
    );
    this.largest = Math.max(0, ...shown);
    this.unit = this.unitFor(this.largest);
  }

  /** The unit at the magnitude of a value, without a substance the subject already names. */
  private unitFor(largest: number): UnitInfo {
    const unit = unitName(this.input.plan.rows[0]?.unit ?? "", largest, this.variables[0] ?? "");
    // "CO2 emissions … 2.3 billion tonnes", not "… 2.3 billion tonnes of CO2".
    const substance = unit.after.match(/ of ([^ ]+(?: [^ ]+)?)$/)?.[1];
    const said =
      (substance && this.info.name.includes(substance)) ||
      (substance === "CO2" && this.info.name.startsWith("the carbon price"));
    return said ? { ...unit, after: unit.after.replace(` of ${substance}`, "") } : unit;
  }

  inRange(year: number) {
    return !this.range || (year >= this.range[0] && year <= this.range[1]);
  }
  model = (name: string) => this.labels.get(name) ?? modelLabel(name);
  /** The readable name of a compared thing. */
  label(by: Item, value: string) {
    if (by === "model") return this.model(value);
    if (by === "scenario") return scenarioName(value);
    if (by === "region") return regionLabel(value);
    return this.family?.parts.get(value) ?? variableName(value);
  }
  /** Agreement for a compared thing: "wind is", "CO2 emissions are", "Germany has". */
  infoOf(by: Item, value: string): VariableInfo {
    if (by !== "variable") return { ...this.info, plural: false };
    const info = describeVariable(value);
    const part = this.family?.parts.get(value);
    return part ? { ...info, plural: /[^s]s$/.test(part) && part !== "gas" } : info;
  }
  /** "in electricity generation in the EU" when variables share a family, else "in the EU". */
  get arena() {
    const region = this.regions[0];
    if (this.family) return `in ${variableIn(this.family.variable, region)}`;
    return isWorld(region) ? "worldwide" : `in ${regionLabel(region)}`;
  }
  values(by: Item) {
    return {
      variable: this.variables,
      region: this.regions,
      scenario: this.scenarios,
      model: this.models,
    }[by];
  }
  /** Series of one scenario, region and variable: by default the ones the answer leads with. */
  group(where: Partial<Record<Item, string>> = {}) {
    const scenario = where.scenario ?? this.scenarios[0];
    const region = where.region ?? this.regions[0];
    const variable = where.variable ?? this.variables[0];
    return this.all.filter(
      (s) =>
        s.scenario === scenario &&
        s.region === region &&
        s.variable === variable &&
        (!where.model || s.model === where.model),
    );
  }
  get subject() {
    return variableIn(this.variables[0], this.regions[0]);
  }
  /** Whether one model stands alone because no other covers this, or because it was picked. */
  get lone() {
    return !this.input.assumed.includes("modelName")
      ? "It"
      : this.others
        ? "No other model in this study has comparable results here. It"
        : "It is the only model in this study that covers this";
  }
  /** Whether the study has more models for this than the ones shown (another unit or scenario). */
  get others() {
    const shown = new Set(this.models.map(modelLabel));
    return (this.input.alternatives?.modelName ?? []).some((m) => !shown.has(modelLabel(m)));
  }
  /** Population is an assumption shared by the scenarios, not something a policy changes. */
  get phrase() {
    return this.variables[0].startsWith("Population") ? "" : scenarioPhrase(this.scenarios[0]);
  }

  /**
   * The number with only its currency sign: "2.3", "$85", "412". Two digits, or all of them up to
   * a thousand; `extra` digits set close values apart.
   */
  bare(value: number, extra = 0) {
    const scaled = value * this.unit.scale;
    // "−63 and 0.000021 million tonnes": the second is nothing next to what is shown.
    if (value !== 0 && !this.unit.absolute && Math.abs(value) < this.largest * 1e-5) return `${this.unit.before}0`;
    const text = formatValue(scaled, (Math.abs(scaled) >= 99.5 ? 3 : 2) + extra);
    return text.startsWith("−")
      ? `−${this.unit.before}${text.slice(1)}`
      : `${this.unit.before}${text}`;
  }
  /** "2.3 billion tonnes of CO2", "$85 per tonne of CO2", "19.5 EJ". */
  say(value: number, extra = 0) {
    return `${this.bare(value, extra)}${this.unit.after}`;
  }
  /** A value on its own, in its own magnitude: "17 million tonnes", not "0.017 billion tonnes". */
  alone(value: number) {
    if (value === 0 || Math.abs(value * this.unit.scale) >= 0.1) return this.say(value);
    const unit = this.unitFor(Math.abs(value));
    const sign = value < 0 ? "−" : "";
    return `${sign}${unit.before}${formatValue(Math.abs(value) * unit.scale, 2)}${unit.after}`;
  }
  /** One more digit when two rounded ends tell another change: 17.4 to 17.9 is level, "17 to 18" is not. */
  finer(a: number, b: number) {
    if (a <= 0 || b <= 0 || b / a > 1.9 || b / a < 0.02) return 0;
    const shown = (v: number, extra: number) => Number((v * this.unit.scale).toPrecision((v * this.unit.scale >= 99.5 ? 3 : 2) + extra));
    return Math.abs(shown(b, 0) / shown(a, 0) - b / a) > 0.03 ? 1 : 0;
  }
  /** "from 3.3 to 2.3 billion tonnes". */
  path(a: number, b: number) {
    const extra = Math.max(this.extraFor([a, b]), this.finer(a, b));
    if (this.alone(b) !== this.say(b)) return `from ${this.say(a)} to ${this.alone(b)}`;
    const start = Math.abs(a) < Math.abs(b) * 0.02 ? "almost nothing" : this.bare(a, extra);
    return `from ${start} to ${this.say(b, extra)}`;
  }
  /** The same, with terawatt-hours for electricity in exajoules. */
  full(value: number, extra = 0) {
    if (value === 0 && !this.unit.before && !this.unit.absolute) return "zero";
    const text = extra ? this.say(value, extra) : this.alone(value);
    return this.info.electricity && this.unit.after === " EJ" && value !== 0
      ? `${text} (${formatValue(value * 277.778, 2)} TWh)`
      : text;
  }
  /** "0.94 to 2.45 billion tonnes of CO2". */
  span(low: number, high: number) {
    const extra = this.extraFor([low, high]);
    return `${this.bare(low, extra)} to ${this.say(high, extra)}`;
  }
  /** How many more digits tell the values apart; none when they are as good as equal. */
  extraFor(values: number[]) {
    const differ = unique(values).length;
    return (
      [0, 1].find((extra) => unique(values.map((v) => this.bare(v, extra))).length === differ) ?? 0
    );
  }
  /** Exact enough for a table. */
  cell(value: number) {
    return this.bare(value, Math.abs(value * this.unit.scale) >= 99.5 ? 0 : 1);
  }
  /** "fall" or "falls", to agree with the variable. */
  verb(plural: string, info: { plural: boolean } = this.info) {
    if (info.plural) return plural;
    if (plural === "are") return "is";
    if (plural === "do") return "does";
    return /(ch|sh|s|x|o)$/.test(plural) ? `${plural}es` : `${plural}s`;
  }
}

type Move = {
  dir: -1 | 0 | 1;
  /** After the subject: "fall by about 45%". */
  text: string;
  /** Absent when a percentage would mislead. */
  percent?: number;
};
/** Describe the change from a to b; no percentages from zero or across a change of sign. */
function moveOf(story: Story, a: number, b: number, info: VariableInfo = story.info): Move {
  const v = (verb: string) => story.verb(verb, info);
  const rise = /energy|capacity|money/.test(info.kind) ? "grow" : "rise";
  const scale = Math.max(Math.abs(a), Math.abs(b));
  if (scale === 0) return { dir: 0, text: `${v("stay")} at zero` };
  const dir = b > a ? 1 : -1;
  if (story.unit.absolute) {
    const gap = Math.abs(b - a);
    if (gap < Math.max(0.05, scale * 0.02))
      return { dir: 0, text: `${v("stay")} close to ${story.say(b)}` };
    const amount =
      story.unit.after === "%"
        ? `${formatValue(gap, 2)} percentage points`
        : `${formatValue(gap, 2)}${story.unit.after}`;
    return { dir, text: `${v(dir > 0 ? rise : "fall")} by about ${amount}` };
  }
  if (a < 0 && b < 0)
    return Math.abs(b - a) < scale * 0.03
      ? { dir: 0, text: `${v("stay")} close to ${story.say(b)}` }
      : { dir, text: `${v("go")} from ${story.bare(a)} to ${story.say(b)}` };
  const fromZero = Math.abs(a) < scale * 0.02;
  if (b < 0 && a > 0 && Math.abs(b) < scale * 0.02) return { dir: -1, text: `${v("fall")} to just below zero` };
  if (Math.abs(b) < scale * 0.02)
    return a < 0
      ? { dir: 1, text: `${v("rise")} from ${story.say(a)} to about zero` }
      : { dir: -1, text: `${v("fall")} to almost nothing` };
  if (b < 0) return { dir: -1, text: `${v("fall")} below zero, to ${story.say(b)},` };
  if (fromZero) return { dir: 1, text: `${v("grow")} from almost nothing to ${story.say(b)}` };
  if (a < 0) return { dir: 1, text: `${v("rise")} from below zero to ${story.say(b)}` };
  const ratio = b / a;
  const percent = (ratio - 1) * 100;
  const done = (text: string): Move => ({ dir, text, percent });
  if (Math.abs(percent) < 3) return { dir: 0, text: `${v("stay")} roughly level`, percent };
  if (ratio >= 10.5) return done(`${v(rise)} from ${story.bare(a)} to ${story.say(b)}`);
  if (ratio >= 3.5) return done(`${v(rise)} about ${count(Math.round(ratio))}fold`);
  if (ratio > 3.1) return done(`more than ${v("triple")}`);
  if (ratio >= 2.9) return done(`roughly ${v("triple")}`);
  if (ratio > 2.1) return done(`more than ${v("double")}`);
  if (ratio >= 1.9) return done(`roughly ${v("double")}`);
  if (ratio >= 0.48 && ratio <= 0.52) return done(`${v("fall")} by about half`);
  return done(`${v(percent > 0 ? rise : "fall")} by about ${percentOf(percent)}%`);
}
/** "by about 45% between 2020 and 2050", but "to almost nothing by 2050". */
const during = (move: Move, base: number, end: number) =>
  / (to|at) /.test(move.text) && !/ from (−|[$€])?\d/.test(move.text)
    ? `${move.text} by ${end}`.replace(/,, by/, " by").replace(/, by/, " by")
    : `${move.text} between ${base} and ${end}`;

/** The last year most series share (2050 when a few models run on to 2100), and a base before it. */
function spanOf(story: Story, group: Series[]): Span | undefined {
  const years = yearsOf(group).filter((year) => story.inRange(year));
  const covered = (year: number, among = group) => among.filter((s) => has(s, year)).length;
  const most = Math.max(0, ...years.map((y) => covered(y)));
  // A range that was asked for is told to its end, also when only some models run that far.
  const wide = years.filter((y) => covered(y) >= (story.range ? Math.min(2, most) : most * 0.66));
  // Unless other years are named, 2050 is the horizon people mean; warming is told by 2100.
  const end =
    story.focus !== undefined
      ? nearest(years, story.focus)
      : !story.range && wide.includes(2050) && story.unit.after !== " °C"
        ? 2050
        : wide.at(-1);
  if (end === undefined) return undefined;
  const ending = group.filter((s) => has(s, end));
  const before = years.filter((y) => y < end);
  const best = Math.max(0, ...before.map((y) => covered(y, ending)));
  const good = before.filter((y) => covered(y, ending) > 0 && covered(y, ending) >= best * 0.8);
  // "Until 2050" is kept as 2000 to 2050; the start nobody named is 2020, as everywhere else.
  const open = story.range?.[0] === 2000 && !story.input.question.includes("2000");
  const base = story.range && !(open && good.includes(2020))
    ? good[0]
    : good.includes(2020)
      ? 2020
      : (good.find((y) => y >= 2015) ?? good.at(-1));
  if (base === undefined) return { base: end, end, kept: ending, dropped: without(group, ending) };
  const kept = ending.filter((s) => has(s, base));
  return { base, end, kept, dropped: without(group, kept) };
}

/** Say which published years surround a year without data; values are never interpolated. */
function missingYear(story: Story, group: Series[], used: number): Sentence | undefined {
  const wanted = story.focus;
  if (wanted === undefined || wanted === used) return undefined;
  const years = yearsOf(group);
  const wrong = story.input.plan.rows.find((r) => r.odd?.[wanted] !== undefined && group.some((s) => s.model === r.modelName && s.scenario === r.scenario));
  if (wrong) return { text: `${oddNotes([wrong])[0]} So this uses ${used}.`.replace(/: this value (.*) and is left out\. So/, "; this value $1, so"), rank: 0, para: 0 };
  const before = years.filter((y) => y < wanted).at(-1);
  const after = years.find((y) => y > wanted);
  return {
    text:
      before !== undefined && after !== undefined
        ? `Results are published for ${before} and ${after} but not ${wanted}, so this uses ${used}.`
        : `Results ${before === undefined ? "start" : "end"} in ${before ?? after}, so this uses ${used} instead of ${wanted}.`,
    rank: 0,
    para: 0,
  };
}

/** Keep the sentences that matter most within the word limit, in their written order. */
function fit(sentences: (Sentence | undefined | false)[]): string {
  let kept = sentences.filter((s): s is Sentence => Boolean(s && s.text));
  while (kept.length > 1 && kept.reduce((n, s) => n + words(s.text), 0) > textWords) {
    const worst = Math.max(...kept.map((s) => s.rank));
    const index = kept.map((s) => s.rank).lastIndexOf(worst);
    kept = kept.filter((_, i) => i !== index);
  }
  return unique(kept.map((s) => s.para ?? 1))
    .sort(ascending)
    .map((p) =>
      kept
        .filter((s) => (s.para ?? 1) === p)
        .map((s) => s.text)
        .join(" "),
    )
    .join("\n\n");
}
/** Add the optional endings that still fit in a headline. */
function headlineOf(core: string, ...tails: (string | undefined | false)[]) {
  let line = core.trim();
  for (const tail of tails)
    if (tail && words(`${line}${tail}`) <= headlineWords) line = `${line}${tail}`;
  return upperFirst(`${line.replace(/\s+/g, " ").replace(/,$/, "")}.`);
}

const forecastWords = /\b(will|forecast|predict\w*|going to|expect\w*|future|likely|chance)\b/i;
const caveat = (story: Story): Sentence | false =>
  forecastWords.test(story.input.question) && {
    text: "These are model results, not forecasts.",
    rank: 2,
    para: 2,
  };
const meaning = (story: Story): Sentence | false => {
  const clause = scenarioMeaning(story.scenarios[0]);
  return (
    Boolean(clause && story.input.simple) && {
      text: `“${scenarioName(story.scenarios[0])}” means that ${clause}.`,
      rank: 2,
      para: 2,
    }
  );
};
const notice = (story: Story): Sentence | undefined =>
  story.input.notice ? { text: story.input.notice, rank: 0, para: 0 } : undefined;
/** "six models", "GCAM", "GCAM and MUSE". */
const modelsIn = (story: Story, group: Series[]) => {
  const names = unique(group.map((s) => story.model(s.model)));
  return names.length > 2 ? `${count(names.length)} models` : list(names);
};
const middle = (story: Story) => (story.input.simple ? "middle result" : "median");
const ends = (group: Series[], year: number) => {
  const ranked = byValue(group, year);
  const [top, low] = [ranked[0], ranked.at(-1)!];
  return { ranked, top, low, high: at(top, year), bottom: at(low, year) };
};

/** The highest or lowest point inside the span, when the path clearly turns there. */
function turn(kept: Series[], base: number, end: number) {
  const path = yearsOf(kept)
    .filter((y) => y >= base && y <= end && kept.every((s) => has(s, y)))
    .map((year) => ({ year, value: medianAt(kept, year) }));
  if (path.length < 3) return undefined;
  const [first, last] = [path[0].value, path.at(-1)!.value];
  const size = Math.max(...path.map((p) => Math.abs(p.value)));
  const top = path.reduce((a, b) => (b.value > a.value ? b : a));
  const low = path.reduce((a, b) => (b.value < a.value ? b : a));
  if (top.value - Math.max(first, last) > size * 0.05) return { ...top, peak: true };
  if (Math.min(first, last) - low.value > size * 0.05) return { ...low, peak: false };
  return undefined;
}

/** Lead with the first scenario; say in one sentence what the next one changes. */
function secondScenario(story: Story, span: Span): Sentence | undefined {
  const other = story.scenarios[1];
  if (!other || !span.kept.length || !story.phrase) return undefined;
  const group = story
    .group({ scenario: other })
    .filter((s) => has(s, span.end) && span.kept.some((k) => k.model === s.model));
  if (!group.length) return undefined;
  const own = span.kept.filter((s) => group.some((g) => g.model === s.model));
  const a = medianAt(own, span.end);
  const b = medianAt(group, span.end);
  const phrase = upperFirst(scenarioPhrase(other));
  if (Math.abs(b - a) < Math.max(Math.abs(a), Math.abs(b)) * 0.03 || (a === b) || (story.bare(a) === "0" && story.bare(b) === "0"))
    return { text: `${phrase} the picture is almost the same.`, rank: 3, para: 2 };
  const { bottom, high } = ends(group, span.end);
  return {
    text:
      group.length > 2
        ? `${phrase} the ${middle(story)} is ${b > a ? "higher" : "lower"}, at ${story.say(b)} (range ${story.bare(bottom)} to ${story.bare(high)}).`
        : group.length === 2
          ? `${phrase} ${span.kept.length === 2 ? "the two" : "two models"} give ${story.span(bottom, high)}.`
          : `${phrase} the ${span.end} figure is ${b > a ? "higher" : "lower"}, at ${story.say(b)}.`,
    rank: 3,
    para: 2,
  };
}
/** Which models rise, fall or hardly move, and whether they split on direction. */
function directions(story: Story, kept: Series[], base: number, end: number) {
  const moved = kept.map((s) => ({ s, dir: moveOf(story, at(s, base), at(s, end)).dir }));
  const pick = (dir: number) => moved.filter((d) => d.dir === dir).map((d) => d.s);
  const [up, down, flat] = [pick(1), pick(-1), pick(0)];
  return { up, down, flat, split: Math.min(up.length, down.length) >= kept.length * 0.3 };
}

function composeTrend(story: Story, wide = false, remark?: Sentence): Partial<Insight> {
  const group = story.group();
  const span = spanOf(story, group);
  if (!span) return empty(story);
  if (span.base === span.end || !span.kept.length) return composeValue(story);
  const { base, end, kept } = span;
  const { subject, phrase } = story;
  const n = kept.length;
  const [a, b] = [medianAt(kept, base), medianAt(kept, end)];
  const move = moveOf(story, a, b);
  const { up, down, split } = directions(story, kept, base, end);
  const { top, low, high, bottom } = ends(kept, end);
  const far = n > 2 && (bottom <= 0 || high / bottom >= 2.5) && high - bottom > Math.abs(b) * 0.5;
  const moves = kept
    .map((s) => ({ s, percent: moveOf(story, at(s, base), at(s, end)).percent }))
    .filter((x): x is { s: Series; percent: number } => x.percent !== undefined)
    .sort((x, y) => y.percent - x.percent);
  const allFall = moves.length === n && moves.every((x) => x.percent <= -3);
  const allRise = moves.length === n && moves.every((x) => x.percent >= 3 && x.percent < 100);
  const size = (percent: number) => `${percentOf(percent)}%`;

  // The middle of two models that are far apart is a figure neither of them gives.
  const growth = (s: Series) => at(s, end) / at(s, base);
  const apart =
    n === 2 &&
    kept.every((s) => at(s, base) > 0 && at(s, end) > 0) &&
    // One moves and the other hardly does, or both move at a very different pace.
    (Math.max(...kept.map(growth)) / Math.min(...kept.map(growth)) >= 1.5 || (up.length + down.length === 1 && moves[0].percent - moves.at(-1)!.percent >= 10))
      ? [...kept].sort((x, y) => growth(x) - growth(y))
      : undefined;

  let headline: string;
  if (split)
    headline = headlineOf(
      `Models disagree on whether ${subject} ${story.verb("rise")} or ${story.verb("fall")} ${story.range && base > 2020 ? `between ${base} and` : "by"} ${end}`,
      phrase && ` ${phrase}`,
    );
  else if (n === 2 && allFall && moves[0].percent - moves[1].percent >= 5)
    headline = headlineOf(
      `${subject} ${story.verb("fall")} by ${size(moves[0].percent).slice(0, -1)} to ${size(moves[1].percent)} between ${base} and ${end}`,
      phrase && ` ${phrase}`,
    );
  else if (n === 2 && allRise && moves[0].percent - moves[1].percent >= 10 && !apart)
    headline = headlineOf(
      `${subject} ${story.verb(/energy|capacity|money/.test(story.info.kind) ? "grow" : "rise")} by ${size(moves[1].percent).slice(0, -1)} to ${size(moves[0].percent)} between ${base} and ${end}`,
      phrase && ` ${phrase}`,
    );
  else if (apart)
    headline = headlineOf(
      `${subject} ${apart
        .map((s, i, both) => {
          const said = moveOf(story, at(s, base), at(s, end)).text.replace(/,$/, "");
          const verb = said.split(" ")[0];
          const same = i > 0 && moveOf(story, at(both[0], base), at(both[0], end)).text.startsWith(`${verb} `);
          return `${i ? "but " : ""}${same ? said.slice(verb.length + 1) : said} in ${story.model(s.model)}`;
        })
        .join(" ")}`,
      ` between ${base} and ${end}`,
      phrase && ` ${phrase}`,
    );
  else
    headline = headlineOf(
      `${subject} ${during(move, base, end)}`,
      phrase && ` ${phrase}`,
      n === 1 && `, according to ${story.model(kept[0].model)}`,
      far && ", but models differ widely",
    );

  const path = story.path(a, b);
  const spread = (): string => {
    if (split)
      return `${upperFirst(count(up.length))} ${up.length === 1 ? "shows" : "show"} a rise and ${count(down.length)} a fall; in ${end} they run from ${story.bare(bottom)} (${story.model(low.model)}) to ${story.say(high)} (${story.model(top.model)}).`;
    const odd = move.dir > 0 ? down : move.dir < 0 ? up : [];
    if (odd.length)
      return `${list(odd.map((s) => story.model(s.model)))} ${odd.length === 1 ? "shows" : "show"} a ${move.dir > 0 ? "fall" : "rise"} instead, and results for ${end} run from ${story.bare(bottom)} (${story.model(low.model)}) to ${story.say(high)} (${story.model(top.model)}).`;
    if (allFall && moves[0].percent - moves.at(-1)!.percent >= 5)
      return `${story.model(moves.at(-1)!.s.model)} falls most, by ${size(moves.at(-1)!.percent)}, and ${story.model(moves[0].s.model)} least, by ${size(moves[0].percent)}.`;
    if (high - bottom <= Math.abs(b) * 0.03)
      return story.bare(bottom, 1) === story.bare(high, 1)
        ? "All of them land close to that."
        : `They land close together in ${end}, from ${story.bare(bottom, 1)} to ${story.say(high, 1)}.`;
    return `Results for ${end} run from ${story.bare(bottom)} (${story.model(low.model)}) to ${story.say(high)} (${story.model(top.model)}).`;
  };
  const yearly = story.unit.long.endsWith("a year") && !story.unit.before ? " a year" : "";
  const first =
    n === 1
      ? `${story.lone}, going ${path}${yearly} [1].`
          .replace("It, going", "It goes")
          .replace(/(goes|, going) from 0 to 0[^[]*/, (_, how) => (how === "goes" ? "gives zero in both years " : ", with zero in both years "))
          // The headline had no room for the name.
          .replace(/^No other model in this study has comparable results here\. It goes /, headline.includes(story.model(kept[0].model)) ? "$&" : `No other model in this study has comparable results here. ${story.model(kept[0].model)} goes `)
          .replace(/^It (is|goes) /, headline.includes(story.model(kept[0].model)) ? "It $1 " : `${story.model(kept[0].model)} $1 `)
      : n === 2 && kept.every((s) => at(s, base) === 0 && at(s, end) === 0)
        ? `Both ${kept.map((s) => story.model(s.model)).join(" and ")} give zero in both years [1].`
      : n === 2
        ? `${kept
            .map(
              (s) => {
                const extra = Math.max(...kept.map((k) => story.finer(at(k, base), at(k, end))));
                return `${story.model(s.model)} goes from ${story.bare(at(s, base), extra)} to ${story.say(at(s, end), extra)}`;
              },
            )
            .join("; ")} [1].`
        : / from /.test(move.text)
          ? `That is the ${middle(story)} of ${count(n)} models [1].`
          : `Across ${count(n)} models, the ${middle(story)} goes ${path}${yearly} [1].`;
  const steps = turn(kept, base, end);
  return {
    headline,
    text: fit([
      notice(story),
      remark,
      missingYear(story, group, end),
      { text: first, rank: 1 },
      n > 2 && { text: spread(), rank: 1 },
      steps && {
        text: `The ${steps.peak ? "high" : "low"} point comes earlier, around ${steps.year}.`,
        rank: wide ? 2 : 3,
      },
      secondScenario(story, span),
      meaning(story),
      caveat(story),
    ]),
    blocks: [...(wide ? [statsBlock(story, span, move)] : []), pathChart(story, span)],
    notes: leftOut(story, span),
  };
}

function composeValue(story: Story): Partial<Insight> {
  const group = story.group();
  const span = spanOf(story, group);
  if (!span) return empty(story);
  const { base, end } = span;
  const shown = group.filter((s) => has(s, end));
  const n = shown.length;
  const { subject, phrase } = story;
  const value = medianAt(shown, end);
  const { ranked, top, low, high, bottom } = ends(shown, end);
  // Only compare with the base year when the same models give both figures.
  const since =
    base < end && span.kept.length === n ? moveOf(story, medianAt(shown, base), value) : undefined;
  const same = high - bottom <= Math.abs(value) * 0.03;
  let headline: string;
  if (n === 2 && !same)
    headline = headlineOf(
      `${subject} ${story.verb("are")} between ${story.bare(bottom)} and ${story.say(high)} in ${end}`,
      phrase && ` ${phrase}`,
    );
  else {
    const verb = !since
      ? `${story.verb("are")} about`
      : since.dir > 0
        ? `${story.verb(/energy|capacity/.test(story.info.kind) ? "grow" : "rise")} to about`
        : since.dir < 0
          ? `${story.verb("fall")} to about`
          : value === 0
            ? story.verb("stay")
            : `${story.verb("stay")} near`;
    headline = headlineOf(
      `${subject} ${verb} ${value === 0 && since && !since.dir ? "at zero" : story.full(value)} ${since?.dir ? "by" : "in"} ${end}`,
      phrase && ` ${phrase}`,
      n === 1 && `, according to ${story.model(shown[0].model)}`,
    );
  }
  const owner = n > 2 ? `The ${middle(story)}` : "That";
  const change =
    since &&
    (since.percent !== undefined && since.percent < 950 && since.dir
      ? since.percent < 100
        ? `${owner} is ${percentOf(since.percent)}% ${since.dir > 0 ? "higher" : "lower"} than in ${base}.`
        : `${owner} is ${times(since.percent / 100 + 1)} the ${base} level.`
      : since.dir
        ? medianAt(shown, base) === 0
          ? `In ${base} it was zero.`
          : `In ${base} the figure was ${story.alone(medianAt(shown, base))}.`
        : `${owner} is about the same as in ${base}.`);
  const who =
    n === 1
      ? `${story.input.assumed.includes("modelName") ? (story.others || story.models.length > 1 ? `No other model in this study has comparable results for ${end}` : (headline.includes(story.model(shown[0].model)) ? "No other model in this study covers this" : `${story.model(shown[0].model)} is the only model in this study that covers this`)) : `This is what ${story.model(shown[0].model)} gives`} [1].`
      : n === 2
        ? `${same ? `${story.model(top.model)} and ${story.model(low.model)} agree on this` : `${story.model(top.model)} gives the higher figure and ${story.model(low.model)} the lower`} [1].`
        : same
          ? `That is the ${middle(story)} of ${count(n)} models, which all land close to it${story.bare(bottom, 1) === story.bare(high, 1) ? "" : `, from ${story.bare(bottom, 1)} to ${story.say(high, 1)}`} [1].`
          : `That is the ${middle(story)} of ${count(n)} models, which run from ${story.bare(bottom)} (${story.model(low.model)}) to ${story.say(high)} (${story.model(top.model)}) [1].`;
  const all = { ...span, kept: shown, dropped: without(group, shown) };
  return {
    headline,
    text: fit([
      notice(story),
      missingYear(story, group, end),
      { text: who, rank: 1 },
      (n !== 2 || same) && change ? { text: change, rank: 2 } : undefined,
      secondScenario(story, all),
      meaning(story),
      caveat(story),
    ]),
    blocks: [
      ...(n > 2 ? [statsBlock(story, all, since)] : []),
      yearsOf(shown).length > 1
        ? pathChart(story, span)
        : barChart(
            story,
            ranked.map((s) => ({ label: story.model(s.model), value: at(s, end) })),
            end,
          ),
    ],
    notes: leftOut(story, { ...all, base: end }),
  };
}

type Ranked = {
  value: string;
  label: string;
  amount: number;
  before?: number;
  group: Series[];
};
/** Values of a dimension in one year, over the models they share, so like is set against like. */
function itemsOf(story: Story, by: Item) {
  const values = story.values(by);
  const groups = values
    .map((value) => ({ value, group: story.group({ [by]: value }) }))
    .filter((g) => g.group.length);
  const span = spanOf(
    story,
    groups.flatMap((g) => g.group),
  );
  if (!span) return undefined;
  const { base, end } = span;
  const present = groups
    .map((g) => ({ ...g, group: g.group.filter((s) => has(s, end)) }))
    .filter((g) => g.group.length);
  const common =
    by === "model"
      ? []
      : unique(present.flatMap((g) => g.group.map((s) => s.model))).filter((m) =>
          present.every((g) => g.group.some((s) => s.model === m)),
        );
  // One small country only one model reports must not leave that model to speak for all others.
  const most = Math.max(0, ...present.map((g) => g.group.length));
  const shared = by === "region" && present.length > 2 && most > 2 && common.length < most ? [] : common;
  if (shared.length)
    for (const g of present) g.group = g.group.filter((s) => shared.includes(s.model));
  const items = present.map((g): Ranked => ({
    value: g.value,
    label: story.label(by, g.value),
    amount: medianAt(g.group, end),
    before: base < end && g.group.every((s) => has(s, base)) ? medianAt(g.group, base) : undefined,
    group: g.group,
  }));
  const missing = values.filter((v) => !items.some((i) => i.value === v));
  return {
    span,
    end,
    items,
    shared,
    notes: missing.length
      ? [`Without a value for ${end}: ${list(missing.map((v) => story.label(by, v)))}.`]
      : [],
  };
}

function rankedBy(story: Story): Item | "year" {
  const q = story.input.question.toLowerCase();
  const many = (by: Item) => story.values(by).length > 1;
  if (/\b(when|what year|which year|peak\w*)\b/.test(q)) return "year";
  if (/\b(sources?|fuels?|sectors?|technolog(y|ies))\b/.test(q) && many("variable")) return "variable";
  if (/\bmodels?\b/.test(q) && many("model")) return "model";
  if (/\b(scenarios?|pathways?|polic(y|ies))\b/.test(q) && many("scenario")) return "scenario";
  if (/\b(countr(y|ies)|regions?|where)\b/.test(q) && many("region")) return "region";
  return (["variable", "region", "model", "scenario"] as const).find((by) => many(by)) ?? "year";
}
/** How many models stand behind each place, when they are not the same ones. */
const uneven = (by: Item, items: Ranked[], shared: string[]): Sentence | undefined => {
  const sizes = items.map((i) => i.group.length);
  const [least, most] = [Math.min(...sizes), Math.max(...sizes)];
  if (by !== "region" || shared.length || items.length < 3 || most < 2) return undefined;
  return { text: `Each figure is the median of the ${least === most ? count(most) : `${count(least)} to ${count(most)}`} models that report the place; the table gives their range.`, rank: 1, para: 2 };
};
const times = (ratio: number) =>
  ratio >= 1.95 && ratio <= 2.05 ? "twice" : `${formatValue(ratio, 2)} times`;

/** The world contains the other regions, so it is no rival to them unless someone asks for it. */
function withoutWorld(by: Item, items: Ranked[], notes: string[], question: string): Ranked[] {
  const rest = items.filter((i) => !isWorld(i.value));
  if (by !== "region" || rest.length < 2 || rest.length === items.length) return items;
  if (/\b(world|global)/i.test(question)) return items;
  notes.push("The world total is left out of the ranking.");
  return rest;
}

function composeRank(story: Story, highest: boolean): Partial<Insight> {
  const by = rankedBy(story);
  if (by === "year") return composePeak(story, highest);
  if (/\b(which|what) (scenario|pathway)/i.test(story.input.question) && by !== "scenario")
    return composeCompare(story);
  const found = itemsOf(story, by);
  if (!found || found.items.length < 2) return composeValue(story);
  const { end, span, shared, notes } = found;
  const items = [...withoutWorld(by, found.items, notes, story.input.question)].sort((a, b) =>
    highest ? b.amount - a.amount : a.amount - b.amount,
  );
  const [first, second, ...rest] = items;
  const { phrase } = story;
  const noun = (by === "region" ? story.info.name : story.subject).replace(/^the /, "");
  const superlative =
    story.info.kind === "removal" ? (highest ? "most" : "least") : highest ? "highest" : "lowest";
  const extra = story.extraFor([first.amount, second.amount]);
  const tie = story.bare(first.amount) === story.bare(second.amount);
  const amount = story.full(first.amount, extra);
  const headline = tie
    ? headlineOf(
        `${first.label} and ${second.label} share the ${superlative} ${noun} in ${end}: ${amount}`,
        by !== "scenario" && phrase && ` ${phrase}`,
      )
    : by === "variable"
      ? headlineOf(
          `${first.label} ${story.verb("are", story.infoOf(by, first.value))} the ${items.length === 2 ? (highest ? "larger" : "smaller") : highest ? "largest" : "smallest"} of the ${count(items.length)} ${story.arena} in ${end}, at ${amount}`,
          phrase && ` ${phrase}`,
        )
      : by === "scenario"
        ? headlineOf(
            `${story.subject} in ${end} ${story.verb("are")} ${highest ? "highest" : "lowest"} ${scenarioPhrase(first.value)}, at ${amount}`,
          )
        : headlineOf(
            `${first.label} ${by === "model" ? "gives" : "has"} the ${superlative} ${noun} in ${end}: ${amount}`,
            phrase && ` ${phrase}`,
          );
  const [big, small] = highest ? [first, second] : [second, first];
  const ratio = small.amount > 0 && !story.unit.absolute ? big.amount / small.amount : undefined;
  const who = first.label;
  const gap =
    by === "variable" || by === "scenario" || first.amount === 0
      ? ratio === undefined
        ? ""
        : ratio < 1.03
          ? "practically level"
          : highest
            ? `${percentOf((1 - 1 / ratio) * 100)}% lower`
            : ratio >= 1.95
              ? `${times(ratio)} as high`
              : `${percentOf((ratio - 1) * 100)}% higher`
      : ratio === undefined
        ? `${who} is ${story.unit.after === "%" ? `${formatValue(Math.abs(first.amount - second.amount), 2)} points` : story.say(Math.abs(first.amount - second.amount))} ${highest ? "above" : "below"} that`
        : ratio < 1.03
          ? "the two are practically level"
          : ratio >= 1.5 && highest
            ? `${who} is ${times(ratio)} as high`
            : `${who} is ${percentOf(highest ? (ratio - 1) * 100 : (1 - 1 / ratio) * 100)}% ${highest ? "higher" : "lower"}`;
  const others = rest.map((i) => i.amount);
  const outlier =
    highest && by === "model" && items.length >= 4 && ratio !== undefined && ratio >= 2;
  const next =
    by === "scenario"
      ? `Next is ${scenarioPhrase(second.value).replace(/^(under|in) /, "")}`
      : `Next ${by === "variable" ? story.verb("are", story.infoOf(by, second.value)) : "is"} ${second.label}`;
  return {
    headline,
    text: fit([
      notice(story),
      missingYear(story, story.group(), end),
      {
        text: tie
          ? `Their results for ${end} are practically the same [1].`
          : `${next} with ${story.say(second.amount, extra)}${gap ? `${by === "variable" || by === "scenario" ? ", " : "; "}${gap}` : ""} [1].`,
        rank: 1,
      },
      others.length > 0 && {
        text:
          others.length === 1
            ? `${upperFirst(rest[0].label)} is at ${story.say(others[0])}.`
            : story.bare(Math.min(...others)) === story.bare(Math.max(...others))
              ? `The other ${count(others.length)} are at about ${story.say(others[0])}.`
              : `The other ${count(others.length)} are between ${story.bare(Math.min(...others))} and ${story.say(Math.max(...others))}.`,
        rank: 2,
      },
      outlier && {
        text: `That makes it an outlier: the ${middle(story)} of all ${count(items.length)} is ${story.say(median(items.map((i) => i.amount)))}.`,
        rank: 2,
      },
      otherScenarioRank(story, by, highest, end, first.value),
      uneven(by, items, shared),
      by !== "model" &&
        shared.length > 1 && {
          text: `Each figure is the ${shared.length > 2 ? middle(story) : "midpoint"} of the ${count(shared.length)} models that cover all of them; the table gives their range.`,
          rank: 1,
          para: 2,
        },
      by !== "model" &&
        shared.length === 1 && {
          text: `All figures come from ${story.model(shared[0])}.`,
          rank: 2,
          para: 2,
        },
      caveat(story),
    ]),
    blocks: [
      barChart(
        story,
        items.map((i) => ({ label: upperFirst(i.label), value: i.amount })),
        end,
      ),
      itemTable(story, by, items, span.base, end),
    ],
    notes,
  };
}
/** Whether another scenario puts the same model first. */
function otherScenarioRank(
  story: Story,
  by: Item,
  highest: boolean,
  year: number,
  first: string,
): Sentence | undefined {
  const other = story.scenarios[1];
  if (by !== "model" || !other) return undefined;
  const group = story.group({ scenario: other }).filter((s) => has(s, year));
  if (group.length < 2) return undefined;
  const { top, low } = ends(group, year);
  const best = highest ? top : low;
  const phrase = scenarioPhrase(other);
  return best.model === first
    ? { text: `It is also the ${highest ? "highest" : "lowest"} ${phrase}.`, rank: 3, para: 2 }
    : {
        text: `${upperFirst(phrase)} it is ${story.model(best.model)} instead, with ${story.say(at(best, year))}.`,
        rank: 2,
        para: 2,
      };
}

/** When something is highest or lowest: the year, on the median path and per model. */
function composePeak(story: Story, highest: boolean): Partial<Insight> {
  let group = story.group();
  let span = spanOf(story, group);
  if (!span || span.base === span.end) return composeValue(story);
  // Something still rising in 2050 may peak later, in the models that run on.
  const [close, open] = [span.end, story.focus === undefined && !story.range];
  const lastOf = (s: Series) => Math.max(...s.points.keys());
  const everyone = group.filter((s) => has(s, close));
  const long = open ? everyone.filter((s) => lastOf(s) >= 2080) : [];
  const horizon = Math.min(...long.map(lastOf));
  const turnsLate = (among: Series[]) => {
    const years = yearsOf(among).filter((y) => y <= horizon && among.every((s) => has(s, y)));
    const path = years.map((y) => ({ y, v: medianAt(among, y) }));
    const best = path.reduce((a, b) => ((highest ? b.v > a.v : b.v < a.v) ? b : a), path[0]);
    // Three models that run on, and lie below the others until then, do not say when all of them peak.
    const until = everyone.filter((s) => has(s, close));
    const now = until.length ? medianAt(until, close) : undefined;
    if (best && among.length > 1 && now !== undefined && (highest ? best.v < now * 0.95 : best.v > now * 1.05) && now > 0) return undefined;
    return best && best.y > close && best.y < horizon ? best.y : undefined;
  };
  // The middle of one path that peaked long ago and one that peaks late says nothing.
  const turned = long.filter((s) => turnsLate([s]));
  const late = turned.length && turned.length * 3 >= long.length * 2 ? turnsLate(long) : undefined;
  let beyond: string | undefined;
  if (late && long.length >= 2) {
    const others = everyone.length - long.length;
    beyond = others ? `${upperFirst(count(others))} more ${others === 1 ? "model stops" : "models stop"} before then and ${others === 1 ? "is" : "are"} not counted.` : undefined;
    group = long;
    span = { ...span, base: close, end: horizon, kept: long, dropped: [] };
  } else if (turned.length)
    beyond = `${long.length === 1 ? `${story.model(long[0].model)}, the one model that runs to ${horizon},` : `Of the ${count(long.length)} models that run to ${horizon}, ${list(turned.map((s) => story.model(s.model)))}`} ${highest ? (turned.length === 1 ? "peaks" : "peak") : turned.length === 1 ? "has its low point" : "have their low point"} ${turned.length === 1 ? `around ${turnsLate(turned)}` : "only after 2050"}.`;
  const { end } = span;
  const from = story.range?.[0] ?? -Infinity;
  const kept = group.filter((s) => has(s, end));
  const inside = (s: Series) => [...s.points].filter(([y]) => y <= end && y >= from);
  const extreme = (points: [number, number][]) =>
    points.reduce((a, b) => ((highest ? b[1] > a[1] : b[1] < a[1]) ? b : a));
  const common = yearsOf(kept).filter((y) => y <= end && y >= from && kept.every((s) => has(s, y)));
  const [year, value] = extreme(common.map((y): [number, number] => [y, medianAt(kept, y)]));
  const years = unique(kept.map((s) => extreme(inside(s))[0])).sort(ascending);
  const { subject, phrase } = story;
  const info = story.info;
  const before = common.at(-2);
  const nearlyLevel = before !== undefined && Math.abs(value - medianAt(kept, before)) <= Math.abs(value) * 0.0015 * (end - before);
  const headline =
    year === end && nearlyLevel
      ? headlineOf(
          `${subject} ${story.verb("do")} not ${highest ? "peak" : "bottom out"} by ${end}, but ${info.plural ? "they hardly change" : "it hardly changes"} after ${before}, at about ${story.say(value)}`,
          phrase && ` ${phrase}`,
        )
      : year === end
      ? headlineOf(
          `${subject} ${story.verb("do")} not ${highest ? "peak" : "bottom out"} by ${end}: ${info.plural ? "they are" : "it is"} still ${highest ? "rising" : "falling"}`,
          phrase && ` ${phrase}`,
        )
      : year === common[0]
        ? headlineOf(
            `${subject} ${story.verb("are")} ${highest ? "highest" : "lowest"} at the start, in ${year}, and ${highest ? "lower" : "higher"} from then on`,
            phrase && ` ${phrase}`,
          )
        : headlineOf(
            `${subject} ${highest ? story.verb("peak") : `${story.verb("reach")} ${info.plural ? "their" : "its"} low point`} around ${year}, at about ${story.full(value)}`,
            phrase && ` ${phrase}`,
          );
  const { bottom, high } = ends(kept, end);
  return {
    headline,
    text: fit([
      notice(story),
      {
        text:
          kept.length === 1
            ? `This is what ${story.model(kept[0].model)} gives [1].`
            : years.length === 1
              ? `${kept.length === 2 ? "Both" : `All ${count(kept.length)}`} models put it in ${years[0]} [1].`
              : `That is the ${middle(story)} of ${modelsIn(story, kept)}; one by one, their ${highest ? "highest" : "lowest"} years run from ${years[0]} to ${years.at(-1)} [1].`,
        rank: 1,
      },
      {
        text:
          kept.length > 1
            ? kept.length > 2 && bottom >= 0 && high > at(byValue(kept, end)[1], end) * 2.5
              ? `Results for ${end} run from ${story.bare(bottom)} (${story.model(byValue(kept, end).at(-1)!.model)}) to ${story.say(high)} (${story.model(byValue(kept, end)[0].model)}).`
              : `In ${end} they give ${story.span(bottom, high)}.`
            : year === end
              ? `In ${end} it gives ${story.say(value)}.`
              : `By ${end} it is at ${story.say(medianAt(kept, end))}.`,
        rank: 2,
      },
      beyond ? { text: beyond, rank: 1 } : undefined,
      {
        text: "Results are published for set years, so the exact year can lie in between.",
        rank: 3,
      },
      caveat(story),
    ]),
    blocks: [pathChart(story, span, undefined, undefined, late && long.length >= 2 ? end : undefined)],
    notes: leftOut(story, { ...span, base: end, dropped: without(group, kept) }),
  };
}

function comparedBy(story: Story): Item | undefined {
  const { assumed, question } = story.input;
  if (story.variables.length > 1) return "variable";
  if (story.regions.length > 1) return "region";
  const aboutScenarios = /scenario|polic|ndc|pledge|baseline/i.test(question);
  const aboutModels = !assumed.includes("modelName") || /\bmodels\b/i.test(question);
  if (story.models.length > 1 && aboutModels && !(aboutScenarios && story.scenarios.length > 1))
    return "model";
  return story.scenarios.length > 1 ? "scenario" : undefined;
}

function composeCompare(story: Story): Partial<Insight> {
  const by = comparedBy(story);
  const found = by && itemsOf(story, by);
  // Nothing varies but the years: the change between them is the comparison.
  if (!by || !found || found.items.length < 2)
    return composeTrend(
      story,
      false,
      story.input.ask === "compare" && story.input.years.length < 2 && /\b(scenarios?|polic(y|ies)|pledges?|ndcs?|baseline)\b/i.test(story.input.question ?? "") && (story.input.alternatives?.scenario?.length ?? 1) < 2
        ? {
            text: `Only the ${lowerFirst(scenarioName(story.scenarios[0]))} scenario has results here, so there is nothing to set it against.`,
            rank: 0,
          }
        : undefined,
    );
  const { end, span, shared, notes } = found;
  const items = [...withoutWorld(by, found.items, notes, story.input.question)];
  if (by === "scenario" && items.length === 2) {
    // "What is the reduction?" is told from the higher one; otherwise a baseline is what the other is held against.
    const less = /\b(reductions?|lower|less|decreases?|cuts?|sav(es?|ed|ings?)|avoid\w*)\b/i.test(story.input.question);
    const from = less ? (items[0].amount >= items[1].amount ? 0 : 1) : items.findIndex((i) => /baseline|reference/i.test(scenarioName(i.value)));
    if (from === 1) items.reverse();
  }
  const { subject, phrase } = story;
  const n = shared.length;
  const ranked = [...items].sort((a, b) => b.amount - a.amount);
  const [top, low] = [ranked[0], ranked.at(-1)!];
  const extra = story.extraFor([top.amount, low.amount]);
  const gap = top.amount - low.amount;
  const level = gap < Math.max(Math.abs(top.amount), Math.abs(low.amount)) * 0.03 || (story.bare(top.amount) === "0" && story.bare(low.amount) === "0");
  const ratio = low.amount > 0 && !story.unit.absolute ? top.amount / low.amount : undefined;
  const infoOf = (i: Ranked) => story.infoOf(by, i.value);
  const model = (i: Ranked, m: string) =>
    at(
      i.group.find((s) => s.model === m)!,
      end,
    );
  const higher =
    items.length === 2 ? shared.filter((m) => model(top, m) > model(low, m)).length : n;
  // A small gap between medians means little when the models disagree on its sign.
  const torn =
    n > 2 && by !== "scenario" && (ratio ?? 1) < 1.5 && higher <= n * 0.67 && higher >= n * 0.33;
  // With two models far apart, "170 times" is a figure neither of them gives.
  const loose =
    n === 2 && items.length === 2 && by !== "scenario" && !level && higher === 2 &&
    items.some((i) => { const { bottom, high } = ends(i.group, end); return bottom <= 0 || high / bottom >= 3; });
  let headline: string;
  if (loose) {
    const range = (i: Ranked) => { const { bottom, high } = ends(i.group, end); return story.span(bottom, high); };
    headline = headlineOf(
      `${top.label} ${by === "variable" ? `${story.verb("are", infoOf(top))} above ${low.label} ${story.arena}` : `has higher ${story.info.name.replace(/^the /, "")} than ${low.label}`} in ${end} in both models: ${range(top)} against ${range(low)}`,
      phrase && ` ${phrase}`,
    );
  } else if (by === "scenario" && items.length > 2) {
    const range = `${subject} in ${end} ${story.verb("range")} from ${story.bare(low.amount, extra)}`;
    const named = `${range} ${scenarioPhrase(low.value)} to ${story.say(top.amount, extra)} ${scenarioPhrase(top.value)}`;
    headline = headlineOf(
      words(named) <= headlineWords
        ? named
        : `${range} to ${story.say(top.amount, extra)} across the ${count(items.length)} scenarios`,
    );
  } else if (by === "scenario") {
    const [reference, other] = items;
    const percent = moveOf(story, reference.amount, other.amount).percent;
    const than = scenarioPhrase(reference.value);
    const here = `${subject} in ${end} ${story.verb("are")}`;
    const core = level
      ? `${here} almost the same ${than} and ${scenarioPhrase(other.value)}`
      : percent !== undefined && percent >= 100
        ? `${here} ${times(percent / 100 + 1)} as high ${scenarioPhrase(other.value)} as ${than}`
        : `${here} ${percent !== undefined ? `about ${percentOf(percent)}% ` : ""}${other.amount > reference.amount ? "higher" : "lower"} ${scenarioPhrase(other.value)} than ${than}`;
    headline = headlineOf(
      words(core) <= headlineWords
        ? core
        : `The two scenarios put ${subject} in ${end} at ${story.bare(reference.amount, extra)} and ${story.say(other.amount, extra)}`,
    );
  } else if (items.length > 2)
    headline = headlineOf(
      `${top.label} ${story.verb("are", infoOf(top))} the ${by === "variable" ? "largest" : "highest"} of the ${count(items.length)}${by === "variable" ? ` ${story.arena}` : ` on ${story.info.name}`} in ${end}, at ${story.full(top.amount, extra)}`,
      `, against ${story.bare(low.amount, extra)} for ${low.label}`,
      phrase && ` ${phrase}`,
    );
  else {
    const versus = `${story.bare(top.amount, extra)} against ${story.say(low.amount, extra)}`;
    const noun = (by === "region" ? story.info.name : subject).replace(/^the /, "");
    headline = torn
      ? headlineOf(
          `Models are split on whether ${top.label} or ${low.label} ${story.verb("are", infoOf(low))} higher ${by === "variable" ? story.arena : `on ${noun}`} in ${end}`,
          phrase && ` ${phrase}`,
        )
      : level
        ? headlineOf(
            `${top.label} and ${low.label} are practically level in ${end}${by === "variable" ? ` ${story.arena}` : ` on ${noun}`}: ${versus}`,
            phrase && ` ${phrase}`,
          )
        : by === "variable"
          ? headlineOf(
              `${top.label} ${story.verb("are", infoOf(top))} ${ratio === undefined ? "above" : ratio >= 1.5 ? `${times(ratio)} as large as` : `${percentOf((ratio - 1) * 100)}% above`} ${low.label} ${story.arena} in ${end}: ${versus}`,
              phrase && ` ${phrase}`,
            )
          : headlineOf(
              `${top.label} ${by === "region" ? "has" : "gives"} ${ratio !== undefined && ratio >= 1.5 ? `${times(ratio)} the ${noun} of` : `${story.info.plural || /^(energy|electricity|population|GDP|hydrogen|final|primary)\b/i.test(noun) || / (generation|use|supply|capacity|demand|production)\b/.test(noun) ? "" : "a "}higher ${noun} than`} ${low.label} in ${end}: ${versus}`,
              phrase && ` ${phrase}`,
            );
  }
  const agree = (() => {
    if (items.length !== 2 || n < 2 || level) return undefined;
    const where = by === "scenario" ? scenarioPhrase(top.value) : `for ${top.label}`;
    return higher === n
      ? `${n === 2 ? "Both" : `All ${count(n)}`} models give the higher figure ${where}.`
      : `${upperFirst(count(higher))} of the ${count(n)} models ${higher === 1 ? "gives" : "give"} the higher figure ${where}.`;
  })();
  const rangeOf = (i: Ranked) => {
    const { bottom, high, ranked: all, top: first } = ends(i.group, end);
    const alone = all.length > 2 && at(all[1], end) > 0 && high / at(all[1], end) >= 2.5;
    return `${story.bare(bottom)} to ${story.bare(high)}${alone ? ` in ${story.model(first.model)}` : ""}`;
  };
  const extremes =
    by === "scenario" && !headline.includes(scenarioName(top.value))
      ? `The lowest is “${low.label}” and the highest “${top.label}”. `
      : "";
  const lead =
    items.length > 2
      ? `${extremes}In between: ${list(
          ranked
            .slice(1, -1)
            .slice(0, 3)
            .map(
              (i, k, some) =>
                `${by === "scenario" ? `“${i.label}”` : i.label} at ${k === some.length - 1 ? story.say(i.amount) : story.bare(i.amount)}`,
            ),
        )} [1].`
      : by === "model"
        ? `The gap is ${story.say(gap)} [1].`
        : n > 1
          ? `Across the ${count(n)} models that cover both, the ${n > 2 ? middle(story) : "midpoint"} is ${story.say(items[0].amount, extra)} (range ${rangeOf(items[0])}) ${by === "scenario" ? scenarioPhrase(items[0].value) : `for ${items[0].label}`} and ${story.bare(items[1].amount, extra)} (${rangeOf(items[1])}) ${by === "scenario" ? scenarioPhrase(items[1].value) : `for ${items[1].label}`} [1].`
          : n === 1
            ? `Both figures come from ${story.model(shared[0])}, ${story.say(items[0].amount, extra)} and ${story.bare(items[1].amount, extra)} [1].`
            : `No single model covers both, so part of the gap may come from the models themselves [1].`;
  const both = items.length === 2 && top.before !== undefined && low.before !== undefined;
  const short = (i: Ranked) =>
    moveOf(story, i.before!, i.amount, infoOf(i))
      .text.replace(/ by about/, " by")
      .replace(/,$/, "");
  const since =
    !both || by === "scenario"
      ? undefined
      : top.before! < low.before!
        ? `In ${span.base} it was the other way round: ${story.bare(low.before!)} for ${low.label} and ${story.bare(top.before!)} for ${top.label}.`
        : `From ${span.base}, ${top.label} ${short(top)} and ${low.label} ${short(low)}.`;
  const spread = Math.max(
    ...items.map((i) => {
      const { bottom, high } = ends(i.group, end);
      return high - bottom;
    }),
  );
  return {
    headline,
    text: fit([
      notice(story),
      missingYear(story, story.group(), end),
      { text: lead, rank: 1 },
      items.length > 2 &&
        n > 1 && {
          text: `Each figure is the ${n > 2 ? middle(story) : "midpoint"} of the same ${count(n)} models; the table gives their range.`,
          rank: 1,
        },
      uneven(by, items, shared),
      items.length > 2 && n === 1 && { text: `All figures come from ${story.model(shared[0])}.`, rank: 1 },
      agree ? { text: agree, rank: 3 } : undefined,
      n > 2 &&
        !torn &&
        !level &&
        spread > gap && {
          text: "Models differ from each other by more than that, so read the difference with care.",
          rank: 2,
          para: 2,
        },
      since ? { text: since, rank: 3, para: 2 } : undefined,
      by === "scenario" && meaning(story),
      caveat(story),
    ]),
    blocks: [
      pathChart(story, span, by, n ? shared : undefined),
      itemTable(story, by, ranked, span.base, end),
    ],
    notes,
  };
}

/** The first published year each model is at or past a level, with the year before it. */
function crossingOf(s: Series, level: number, horizon = Infinity, wanted?: boolean) {
  const points = [...s.points].filter(([y]) => y <= horizon).sort(([a], [b]) => a - b);
  if (!points.length) return undefined;
  const start = points.find(([y]) => y >= 2020) ?? points[0];
  const down = wanted ?? (level === 0 || start[1] >= level);
  const index = points.findIndex(([y, v]) => y >= start[0] && (down ? v <= level : v >= level));
  const [lastYear, lastValue] = points.at(-1)!;
  return {
    s,
    year: index < 0 ? undefined : points[index][0],
    from: index > 0 && points[index][1] !== level ? points[index - 1][0] : undefined,
    lastYear,
    lastValue,
  };
}

function composeWhen(story: Story): Partial<Insight> {
  const { question, target } = story.input;
  if (target === undefined && /\b(peak|highest|maximum)/i.test(question))
    return composePeak(story, true);
  if (story.variables.length === 2 || story.regions.length === 2) return composeCrossing(story);
  if (target === undefined && !story.info.netZero) return composeTrend(story);
  const level = target ?? 0;
  const zero = level === 0;
  const wanted = target === undefined ? undefined : /\b(below|under|less than|lower than|down to)\b/i.test(question) ? true : /\b(above|over|exceed\w*|more than|pass\w*|higher than)\b/i.test(question) ? false : undefined;
  const horizon = story.range?.[1] ?? story.focus;
  const read = (group: Series[]) =>
    group.map((s) => crossingOf(s, level, horizon, wanted)).filter((c) => c !== undefined);
  const crossings = read(story.group());
  if (!crossings.length) return empty(story);
  // "Fall below 3 Gt" of something that starts below it: that is the answer, and what follows.
  const starts = story.group().flatMap((s) => { const p = [...s.points].sort(([a], [b]) => a - b).find(([y]) => y >= 2020); return p ? [{ s, year: p[0], value: p[1] }] : []; });
  const past = (v: number) => (wanted ? v < level : v > level);
  if (wanted !== undefined && !zero && starts.length && starts.filter((x) => past(x.value)).length * 2 > starts.length) {
    const leave = starts.flatMap(({ s, year }) => { const p = [...s.points].sort(([a], [b]) => a - b).find(([y, v]) => y > year && !past(v)); return p ? [p[0]] : []; }).sort(ascending);
    const base = composeTrend(story);
    return {
      ...base,
      headline: `${upperFirst(story.subject)}: already ${wanted ? "below" : "above"} ${story.say(level)} in ${starts[0].year}${story.phrase && ` ${story.phrase}`}${leave.length ? `, but not for long` : ""}.`,
      text: `${leave.length ? `${leave.length === starts.length ? (starts.length === 1 ? "It goes" : `All ${count(starts.length)} models go`) : `${upperFirst(count(leave.length))} of ${count(starts.length)} models ${leave.length === 1 ? "goes" : "go"}`} ${wanted ? "above" : "below"} it later, the first by ${leave[0]}` : `${starts.length === 1 ? "It stays" : "The models stay"} on that side through their last results`} [1].`,
    };
  }
  const lastYears = unique(crossings.map((c) => c.lastYear)).sort(ascending);
  // Models run to different years: judge who is closest in the last year they share.
  const shared = lastYears[0];
  const latest = (c: { s: Series; lastYear: number; lastValue: number }) =>
    has(c.s, shared)
      ? { year: shared, value: at(c.s, shared) }
      : { year: c.lastYear, value: c.lastValue };
  const distance = (c: (typeof crossings)[number]) => Math.abs(latest(c).value - level);
  const reached = crossings.filter((c) => c.year !== undefined).sort((a, b) => a.year! - b.year!);
  const missed = crossings
    .filter((c) => c.year === undefined)
    .sort((a, b) => distance(a) - distance(b));
  const n = crossings.length;
  const until = `by ${lastYears[0]}`;
  const region = story.regions[0];
  const where = isWorld(region) ? "worldwide" : `in ${regionLabel(region)}`;
  const what = zero
    ? `net zero ${story.info.name} ${where}`
    : `${story.say(level)} for ${story.subject}`;
  const when = (c: { from?: number; year?: number }) =>
    c.from !== undefined ? `between ${c.from} and ${c.year}` : `in ${c.year}`;
  const name = (c: { s: Series }) => story.model(c.s.model);
  let core: string;
  if (n === 1)
    core = reached.length
      ? `${name(reached[0])} reaches ${what} ${when(reached[0])}`
      : `${name(missed[0])} does not reach ${what} ${until}`;
  else if (!reached.length)
    core = `${n === 2 ? "Neither of the two" : `None of the ${count(n)}`} models reaches ${what} ${until}`;
  else if (reached.length === 1)
    core = `Only one of ${count(n)} models, ${name(reached[0])}, reaches ${what}, ${when(reached[0])}`;
  else {
    const [first, last] = [reached[0].year, reached.at(-1)!.year];
    core = `${missed.length ? `${count(reached.length)} of ${count(n)}` : n === 2 ? "Both" : `All ${count(n)}`} models reach ${what}, ${first === last ? `by ${first}` : `the first by ${first} and the last by ${last}`}`;
  }
  const verb = story.info.kind === "emissions" ? "emits" : "stands at";
  const closest = missed[0];
  const furthest = missed.length > 1 ? missed.at(-1)! : undefined;
  const other = story.scenarios[1];
  const elsewhere = other ? read(story.group({ scenario: other })) : [];
  const hits = elsewhere.filter((c) => c.year !== undefined).length;
  const total = elsewhere.length;
  const chartEnd = Math.max(...reached.map((c) => c.year!), lastYears[0]);
  const span = spanOf(story, story.group())!;
  return {
    headline: headlineOf(core, story.phrase && ` ${story.phrase}`),
    text: fit([
      notice(story),
      reached.length > 1 && {
        text: `${list(reached.slice(0, 4).map((c, i) => `${name(c)} ${i ? "" : "gets there "}${when(c)}`))} [1].`,
        rank: 1,
      },
      ...reached.slice(0, 2).map((c) => {
        const back = zero && [...c.s.points].filter(([y]) => y > c.year!).sort(([a], [b]) => a - b).at(-1);
        return back && back[1] > story.largest * 0.005 && { text: `${name(c)} is above zero again in ${back[0]}, at ${story.alone(back[1])}.`, rank: 2 };
      }),
      closest && {
        text: `${n === 1 ? "It" : reached.length ? (missed.length === 1 ? `${name(closest)} does not, and` : `Of the others, ${name(closest)} comes closest and`) : `The closest, ${name(closest)},`} still ${verb} ${story.alone(latest(closest).value)} in ${latest(closest).year}${reached.length > 1 ? "" : " [1]"}.`,
        rank: 1,
      },
      reached.length === 1 && {
        text: `Results are published every few years, so there is no exact date${closest ? "" : " [1]"}.`,
        rank: 3,
      },
      furthest && {
        text: `${name(furthest)} is furthest away, at ${story.alone(latest(furthest).value)}.`,
        rank: 3,
      },
      !reached.length &&
        lastYears.length > 1 && {
          text: `Those that run to ${lastYears.at(-1)} do not get there later either.`,
          rank: 2,
        },
      total > 0 && {
        text: `${upperFirst(scenarioPhrase(other))} ${
          !hits
            ? reached.length
              ? "none does"
              : "none gets there either"
            : hits === total
              ? total === 1
                ? "it does too"
                : total === 2
                  ? "both do"
                  : `all ${count(total)} do`
              : `${count(hits)} of ${count(total)} ${hits === 1 ? "does" : "do"}`
        }.`,
        rank: 2,
        para: 2,
      },
      meaning(story),
      caveat(story),
    ]),
    blocks: [
      pathChart(story, span, undefined, undefined, chartEnd),
      ...(n > 1
        ? [
            {
              type: "table" as const,
              columns: [
                { label: "Model" },
                { label: zero ? "Net zero" : `Reaches ${story.say(level)}` },
                { label: `Last result, ${story.unit.short}`, numeric: true },
              ],
              rows: [...reached, ...missed].map((c) => [
                name(c),
                c.year === undefined ? `Not by ${c.lastYear}` : upperFirst(when(c)),
                `${story.bare(c.lastValue)} in ${c.lastYear}`,
              ]),
            },
          ]
        : []),
    ],
    notes: [],
  };
}

/** "When does solar overtake wind?": the published years between which the order changes for good. */
function composeCrossing(story: Story): Partial<Insight> {
  const by: Item = story.variables.length === 2 ? "variable" : "region";
  const compared = composeCompare(story);
  const found = itemsOf(story, by);
  if (!found || found.items.length !== 2) return compared;
  const [a, b] = found.items;
  const years = yearsOf(a.group).filter(
    (y) => y <= found.end && [...a.group, ...b.group].every((s) => has(s, y)),
  );
  const signs = years.map((y) => Math.sign(medianAt(a.group, y) - medianAt(b.group, y)));
  const last = signs.at(-1);
  if (!last) return compared;
  const [winner, loser] = last > 0 ? [a, b] : [b, a];
  const infoOf = (i: Ranked) => story.infoOf(by, i.value);
  const on = by === "variable" ? ` ${story.arena}` : ` on ${story.info.name}`;
  const index = signs.findLastIndex((s) => s !== last) + 1;
  return {
    ...compared,
    headline:
      index === 0
        ? headlineOf(
            `${winner.label} ${story.verb("are", infoOf(winner))} above ${loser.label}${on} in every published year from ${years[0]} to ${found.end}`,
            story.phrase && ` ${story.phrase}`,
          )
        : headlineOf(
            `${winner.label} ${story.verb("overtake", infoOf(winner))} ${loser.label}${on} between ${years[index - 1]} and ${years[index]}`,
            story.phrase && ` ${story.phrase}`,
          ),
  };
}

function composeAgreement(story: Story): Partial<Insight> {
  const group = story.group();
  const span = spanOf(story, group);
  if (!span) return empty(story);
  const { base, end } = span;
  const kept = span.kept.length ? span.kept : group.filter((s) => has(s, end));
  const n = kept.length;
  const { subject, phrase } = story;
  if (n < 2)
    return {
      headline: headlineOf(
        `Only ${story.model(kept[0].model)} covers ${subject} here, so there is no second model to check it against`,
      ),
      text: fit([
        notice(story),
        { text: `It gives ${story.say(at(kept[0], end))} in ${end} [1].`, rank: 1 },
        { text: "One model shows what follows from one set of assumptions.", rank: 2 },
      ]),
      blocks: [pathChart(story, span)],
      notes: leftOut(story, span),
    };
  const { top, low, high, bottom } = ends(kept, end);
  const value = medianAt(kept, end);
  const { up, down, flat, split } = directions(story, kept, base, end);
  const relative = value === 0 ? Infinity : (high - bottom) / Math.abs(value);
  const oneWay = base < end && (up.length === n || down.length === n);
  const ratio = bottom > 0 ? high / bottom : undefined;
  let core: string;
  if (base < end && split)
    core = `Models do not agree on the direction of ${subject}: by ${end}, ${count(up.length)} ${up.length === 1 ? "shows" : "show"} a rise and ${count(down.length)} a fall`;
  else if (relative < 0.15)
    core = `Models agree closely on ${subject} in ${end}: their results lie within ${percentOf(relative * 100)}% of each other`;
  else if (oneWay)
    core = `${n === 2 ? "Both" : `All ${count(n)}`} models show ${subject} ${up.length === n ? "rising" : "falling"} by ${end}, but they ${relative > 0.8 ? "are far apart" : "differ"} on how much`;
  else
    core = `Models ${relative > 0.8 ? "are far apart" : "differ"} on ${subject} in ${end}: from ${story.span(bottom, high)}`;
  const odd = split || oneWay || base === end ? [] : up.length >= down.length ? down : up;
  return {
    headline: headlineOf(
      phrase && words(`${phrase} ${core}`) <= headlineWords
        ? `${phrase}, ${lowerFirst(core)}`
        : core,
    ),
    text: fit([
      notice(story),
      {
        text: `In ${end}, ${story.model(low.model)} is lowest at ${story.say(bottom)} and ${story.model(top.model)} highest at ${story.say(high)}${ratio !== undefined && ratio >= 1.5 ? `, ${times(ratio)} as much` : ""} [1].`,
        rank: 1,
      },
      n > 2 && { text: `The ${middle(story)} of the ${count(n)} is ${story.say(value)}.`, rank: 3 },
      odd.length > 0 && {
        text: `${(Math.max(up.length, down.length) * 2 > n ? "Most move the same way" : `${upperFirst(count(Math.max(up.length, down.length)))} ${up.length >= down.length ? "rise" : "fall"}`)} from ${base}; ${list(odd.map((s) => story.model(s.model)))} ${odd.length === 1 ? "goes" : "go"} the other way.`,
        rank: 2,
      },
      flat.length > 0 &&
        !odd.length &&
        !oneWay &&
        base < end && {
          text: `${list(flat.map((s) => story.model(s.model)))} ${flat.length === 1 ? "shows" : "show"} hardly any change from ${base}.`,
          rank: 4,
        },
      {
        text: "Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.",
        rank: 2,
        para: 2,
      },
      caveat(story),
    ]),
    blocks: [pathChart(story, span)],
    notes: leftOut(story, span),
  };
}

/** "What share of global CO2 comes from China?": the place over the whole inside each model, then the middle. */
function composePlaceShare(story: Story): Partial<Insight> | undefined {
  const [whole, place] = story.regions;
  const of = story.group({ region: whole }).flatMap((total) => {
    const own = story.group({ region: place }).find((s) => s.model === total.model);
    const points = [...total.points].flatMap(([y, v]): [number, number][] => (v > 0 && own && has(own, y) ? [[y, (at(own, y) / v) * 100]] : []));
    return points.length ? [{ ...total, points: new Map(points) }] : [];
  });
  const span = spanOf(story, of);
  if (!span) return undefined;
  const { base, end } = span;
  const shown = of.filter((s) => has(s, end));
  const n = shown.length;
  const percent = (v: number) => `${v > 0 && v < 0.95 ? formatValue(v, 1) : Math.round(v)}%`;
  const { top, low, high, bottom } = ends(shown, end);
  const before = base < end && shown.every((s) => has(s, base)) ? medianAt(shown, base) : undefined;
  const total = variableIn(story.variables[0], whole);
  const years = yearsOf(shown).filter((y) => y <= Math.max(end, 2050) && story.inRange(y));
  return {
    headline: headlineOf(`${regionLabel(place)} makes up about ${percent(medianAt(shown, end))} of ${total} in ${end}`, story.phrase && ` ${story.phrase}`),
    text: fit([
      notice(story),
      missingYear(story, of, end),
      {
        text:
          n === 1
            ? `This is what ${story.model(shown[0].model)} gives [1].`
            : `That is the ${n > 2 ? middle(story) : "midpoint"} of ${count(n)} models, which run from ${percent(bottom)} (${story.model(low.model)}) to ${percent(high)} (${story.model(top.model)}) [1].`,
        rank: 1,
      },
      before !== undefined && { text: `In ${base} it was ${percent(before)}.`, rank: 1 },
      { text: "Each share is worked out inside one model.", rank: 3 },
      caveat(story),
    ]),
    blocks: [
      {
        type: "chart",
        kind: years.length > 1 ? "line" : "bar",
        title: `${regionLabel(place)}, share of ${total}`,
        unit: "%",
        unitShort: "%",
        years,
        series: shown.slice(0, maxLines).map((s, i) => ({ id: s.model, label: story.model(s.model), values: years.map((y) => (has(s, y) ? tidy(at(s, y)) : null)), ...(i === 0 ? { emphasis: true } : {}) })),
        caption: "One line per model.",
      },
    ],
    notes: leftOut(story, { ...span, base: end, kept: shown, dropped: without(of, shown) }),
  };
}

/** "Which country cuts CO2 the most?": countries by how much they change from 2020, not by where they end. */
function composeChange(story: Story, change: { down: boolean; percent: boolean }): Partial<Insight> | undefined {
  const wanted = story.focus ?? 2050;
  const years = yearsOf(story.all).filter((y) => y > 2020 && story.group({ region: story.regions[0] }).some((s) => has(s, y)));
  const end = nearest(years, wanted);
  if (end === undefined) return undefined;
  const items = story.regions.flatMap((region) => {
    const group = story.group({ region }).filter((s) => has(s, 2020) && has(s, end));
    if (!group.length) return [];
    const relative = group.filter((s) => at(s, 2020) > 0).map((s) => (at(s, end) / at(s, 2020) - 1) * 100);
    return [{ value: region, label: story.label("region", region), group, before: medianAt(group, 2020), amount: medianAt(group, end), moved: median(group.map((s) => at(s, end) - at(s, 2020))), percent: relative.length ? median(relative) : undefined }];
  });
  const size = (i: (typeof items)[number]) => (change.percent ? (i.percent ?? 0) : i.moved);
  items.sort((a, b) => (change.down ? size(a) - size(b) : size(b) - size(a)));
  if (items.length < 2) return undefined;
  const [first, second] = items;
  const name = story.info.name;
  const verb = story.verb(change.down ? "fall" : /energy|capacity|money/.test(story.info.kind) ? "grow" : "rise");
  const said = (i: (typeof items)[number]) => (change.percent ? `${percentOf(i.percent ?? 0)}%` : story.alone(Math.abs(i.moved)));
  const right = (i: (typeof items)[number]) => (change.down ? size(i) < 0 : size(i) > 0);
  const byPercent = items.filter((i) => i.percent !== undefined && right(i)).sort((a, b) => (change.down ? a.percent! - b.percent! : b.percent! - a.percent!))[0];
  const models = items.map((i) => i.group.length);
  const one = unique(items.flatMap((i) => i.group.map((s) => s.model)));
  return {
    headline: headlineOf(
      right(first)
        ? `${name} ${verb} most in ${first.label} between 2020 and ${end}: by ${said(first)}`
        : `${name} ${story.verb("do")} not ${change.down ? "fall" : "rise"} in any of these countries between 2020 and ${end}`,
      story.phrase && ` ${story.phrase}`,
    ),
    text: fit([
      notice(story),
      missingYear(story, story.group(), end),
      { text: right(second) ? `Next is ${second.label} with ${said(second)} [1].` : `In ${second.label} the change is ${story.say(second.moved)} [1].`, rank: 1 },
      change.percent
        ? { text: `In ${first.label} that is from ${story.span(first.before, first.amount).replace(" to ", " to ")}.`, rank: 1 }
        : byPercent && byPercent.percent! < 1000 && { text: byPercent === first ? `That is also the largest change in percent of the ${count(items.length)} shown: ${percentOf(byPercent.percent!)}%.` : `In percent, ${byPercent.label} changes most of the ${count(items.length)} shown, by ${percentOf(byPercent.percent!)}%.`, rank: 1 },
      one.length === 1
        ? { text: `All figures come from ${story.model(one[0])}.`, rank: 1, para: 2 }
        : { text: `The change is worked out inside each model; each figure is the median of the ${Math.min(...models) === Math.max(...models) ? count(models[0]) : `${count(Math.min(...models))} to ${count(Math.max(...models))}`} models that report the place.`, rank: 1, para: 2 },
      caveat(story),
    ]),
    blocks: [
      ...(change.percent ? [] : [{ ...barChart(story, items.map((i) => ({ label: upperFirst(i.label), value: i.moved })), end), title: `Change in ${name} between 2020 and ${end}` }]),
      itemTable(story, "region", items, 2020, end),
    ],
    notes: [],
  };
}

/** "What share of electricity is solar?": the part over the whole inside each model, then the middle. */
function composeShare(story: Story): Partial<Insight> | undefined {
  if (story.variables.length === 1) return composePlaceShare(story);
  const whole = story.variables.find((v) => story.variables.every((x) => x === v || x.startsWith(`${v}|`)));
  const parts = story.variables.filter((v) => v !== whole);
  if (!whole || !parts.length) return undefined;
  const region = story.regions[0];
  const of = story.group({ variable: whole }).flatMap((total) => {
    const own = parts.flatMap((variable) => story.group({ variable }).filter((s) => s.model === total.model));
    // Renewables without wind or solar are not renewables.
    const needed = parts.length > 1 ? parts.filter((v) => !/Geothermal|Biomass/.test(v)) : parts;
    if (!needed.every((v) => own.some((s) => s.variable === v))) return [];
    const points = [...total.points].flatMap(([y, v]): [number, number][] =>
      v > 0 && needed.every((p) => own.some((s) => s.variable === p && has(s, y)))
        ? [[y, (own.reduce((n, s) => n + (s.points.get(y) ?? 0), 0) / v) * 100]]
        : [],
    );
    return points.length ? [{ ...total, points: new Map(points) }] : [];
  });
  const span = spanOf(story, of);
  if (!span) return undefined;
  const { base, end } = span;
  const shown = of.filter((s) => has(s, end));
  const n = shown.length;
  const value = medianAt(shown, end);
  const percent = (v: number) => `${v > 0 && v < 0.95 ? formatValue(v, 1) : Math.round(v)}%`;
  const { top, low, high, bottom } = ends(shown, end);
  const name = parts.length === 1 ? (story.info.name && describeVariable(parts[0]).name) : parts.some((p) => /Wind$/.test(p)) ? "renewables" : "fossil fuels";
  const total = variableIn(whole, region);
  const label =
    parts.length > 1 ? name : (/\|(Coal|Gas|Oil|Nuclear|Hydro|Biomass|Wind|Solar|Geothermal|Electricity|Hydrogen)$/.exec(parts[0])?.[1].replace(/^Hydro$/, "hydropower").toLowerCase() ?? name);
  const verb = parts.length > 1 ? "make" : /emissions\b|s$/.test(label) && label !== "gas" ? "make" : "makes";
  const before = base < end && shown.every((s) => has(s, base)) ? medianAt(shown, base) : undefined;
  const years = yearsOf(shown).filter((y) => y <= Math.max(end, 2050) && story.inRange(y));
  const lines = shown.slice(0, maxLines);
  return {
    headline: headlineOf(`${label} ${verb} up about ${percent(value)} of ${total} in ${end}`, story.phrase && ` ${story.phrase}`),
    text: fit([
      notice(story),
      missingYear(story, of, end),
      {
        text:
          n === 1
            ? `This is what ${story.model(shown[0].model)} gives [1].`
            : `That is the ${n > 2 ? middle(story) : "midpoint"} of ${count(n)} models, which run from ${percent(bottom)} (${story.model(low.model)}) to ${percent(high)} (${story.model(top.model)}) [1].`,
        rank: 1,
      },
      before !== undefined && { text: `In ${base} it was ${percent(before)}.`, rank: 1 },
      { text: "Each share is worked out inside one model.", rank: 3 },
      parts.length > 1 && { text: `Counted here: ${list(parts.map((p) => p.split("|").at(-1)!.toLowerCase().replace("hydro", "hydropower")))}.`, rank: 2, para: 2 },
      caveat(story),
    ]),
    blocks: [
      {
        type: "chart",
        kind: years.length > 1 ? "line" : "bar",
        title: upperFirst(`${label}, share of ${total}`),
        unit: "%",
        unitShort: "%",
        years,
        series: lines.map((s, i) => ({ id: s.model, label: story.model(s.model), values: years.map((y) => (has(s, y) ? tidy(at(s, y)) : null)), ...(i === 0 ? { emphasis: true } : {}) })),
        caption: "One line per model.",
      },
    ],
    notes: leftOut(story, { ...span, base: end, kept: shown, dropped: without(of, shown) }),
  };
}

const empty = (story: Story): Partial<Insight> => ({
  headline: "There are no published values for this selection.",
  text: fit([notice(story), { text: "Try another year, region or variable.", rank: 1 }]),
});

/** Models that lack one of the compared years. */
function leftOut(story: Story, span: Span): string[] {
  const kept = span.kept.map((s) => s.model);
  const names = unique(
    span.dropped.filter((s) => !kept.includes(s.model)).map((s) => story.model(s.model)),
  );
  if (!names.length) return [];
  return [
    span.base < span.end
      ? `Left out, without values for both ${span.base} and ${span.end}: ${list(names)}.`
      : `Left out, without a value for ${span.end}: ${list(names)}.`,
  ];
}

function statsBlock(story: Story, span: Span, move?: Move): Block {
  const { base, end, kept } = span;
  const { top, low, high, bottom } = ends(kept, end);
  const items: { label: string; value: string; detail?: string }[] = [
    {
      label: kept.length > 2 ? `Median in ${end}` : `In ${end}`,
      value: story.bare(medianAt(kept, end)),
      detail: story.unit.long,
    },
  ];
  if (kept.length > 1)
    items.push({
      label: `Range of ${count(kept.length)} models`,
      value: `${story.bare(bottom)} to ${story.bare(high)}`,
      detail: `${story.model(low.model)} to ${story.model(top.model)}`,
    });
  if (move?.percent !== undefined && move.dir && kept.every((s) => has(s, base)))
    items.push({
      label: `Change from ${base}`,
      value: signed(move.percent),
      detail: `from ${story.bare(medianAt(kept, base))}`,
    });
  return { type: "stats", items };
}
const signed = (percent: number) =>
  Math.abs(percent) < 0.5 ? "0%" : `${percent > 0 ? "+" : "−"}${percentOf(percent)}%`;

function barChart(
  story: Story,
  bars: { label: string; value: number }[],
  year: number,
): ChartBlock {
  const title =
    story.regions.length > 1
      ? story.info.name
      : story.variables.length > 1
        ? story.family
          ? variableIn(story.family.variable, story.regions[0])
          : `results in ${regionLabel(story.regions[0])}`
        : story.subject;
  const last = bars.at(-1)!;
  return {
    type: "chart",
    kind: "bar",
    title: `${upperFirst(title)}, ${year}`,
    unit: story.unit.long,
    unitShort: story.unit.short,
    years: [year],
    series: bars.map((bar, i) => ({
      id: `${i}|${bar.label}`,
      label: bar.label,
      values: [tidy(bar.value * story.unit.scale)],
      ...(i === 0 ? { emphasis: true } : {}),
    })),
    caption: `From ${story.say(bars[0].value)} (${lowerFirst(bars[0].label)}) to ${story.say(last.value)} (${lowerFirst(last.label)}).`,
  };
}

/** Base, end, change, and the range across models where a figure is a median. */
function itemTable(story: Story, by: Item, items: Ranked[], base: number, end: number): Block {
  const heading = { variable: "Variable", region: "Region", scenario: "Scenario", model: "Model" };
  const changes = items.some((i) => i.before !== undefined);
  const ranges = items.some((i) => i.group.length > 1);
  return {
    type: "table",
    columns: [
      { label: heading[by] },
      ...(changes ? [{ label: String(base), numeric: true }] : []),
      { label: String(end), numeric: true },
      ...(changes ? [{ label: "Change", numeric: true }] : []),
      ...(ranges ? [{ label: `Range in ${end}`, numeric: true }] : []),
    ],
    rows: items.slice(0, 12).map((item) => {
      const percent =
        item.before === undefined ? undefined : moveOf(story, item.before, item.amount).percent;
      const { bottom, high } = ends(item.group, end);
      return [
        upperFirst(item.label),
        ...(changes ? [item.before === undefined ? "–" : story.cell(item.before)] : []),
        story.cell(item.amount),
        ...(changes ? [percent === undefined || percent >= 1000 ? "–" : signed(percent)] : []),
        ...(ranges
          ? [item.group.length > 1 ? `${story.cell(bottom)} to ${story.cell(high)}` : "–"]
          : []),
      ];
    }),
    caption: `${ranges ? "Medians across models, in" : "In"} ${story.unit.long}.`,
  };
}

/** Models that reach the last year shown, so a median does not jump when one drops out. */
function steady(group: Series[], years: number[]) {
  const last = years.filter((y) => group.some((s) => has(s, y))).at(-1);
  const reach = group.filter((s) => last !== undefined && has(s, last));
  return reach.length >= group.length * 0.66 ? reach : group;
}
/** Lines per model while they stay readable, else a median and range per compared thing. */
function pathChart(
  story: Story,
  span: Span,
  by?: Item,
  shared?: string[],
  until?: number,
): ChartBlock {
  const over: Item = by && by !== "model" ? by : "scenario";
  let groups = story
    .values(over)
    .map((value) => ({
      value,
      label: upperFirst(story.label(over, value)),
      group: story
        .group({ [over]: value })
        .filter((s) => !shared || over === "scenario" || shared.includes(s.model)),
    }))
    .filter((g) => g.group.length);
  if (by === "model") groups = groups.slice(0, 1);
  const total = groups.reduce((n, g) => n + g.group.length, 0);
  // The later years only some models reach would drown the comparison, unless asked for.
  const everyone = groups.flatMap((g) => g.group);
  const covered = (y: number) => everyone.filter((s) => has(s, y)).length;
  const available = yearsOf(everyone);
  const most = Math.max(0, ...available.map(covered));
  const common = available.filter((y) => covered(y) >= most * 0.66).at(-1) ?? span.end;
  const last =
    until ??
    story.range?.[1] ??
    (common > 2050 && span.end <= 2050 ? 2050 : Math.max(span.end, common));
  const years = available.filter((y) => story.inRange(y) && y <= last);
  const scale = (v: number) => tidy(v * story.unit.scale);
  const across = (group: Series[], read: (values: number[]) => number) => {
    const same = steady(group, years);
    return years.map((y) =>
      same.every((s) => has(s, y)) ? scale(read(same.map((s) => at(s, y)))) : null,
    );
  };
  const single = groups.length === 1;
  let series: ChartSeries[] = [];
  let bands: NonNullable<ChartBlock["bands"]> = [];
  if (total <= maxLines && (single || total <= 4)) {
    series = groups.flatMap((g) =>
      g.group.map((s) => ({
        id: `${g.value}|${s.model}`,
        label: single
          ? story.model(s.model)
          : g.group.length === 1
            ? g.label
            : `${story.model(s.model)}, ${lowerFirst(g.label)}`,
        group: single ? story.model(s.model) : g.label,
        values: years.map((y) => (has(s, y) ? scale(at(s, y)) : null)),
      })),
    );
    if (single && total > 2 && total < maxLines && by !== "model")
      series.push({
        id: "median",
        label: "Median",
        group: "Median",
        values: across(groups[0].group, median),
        emphasis: true,
      });
    else if (series[0]) series[0].emphasis = true;
  } else {
    for (const [i, g] of groups.slice(0, maxLines).entries()) {
      series.push({
        id: `median|${g.value}`,
        label: g.label,
        group: g.label,
        values: across(g.group, median),
        ...(i === 0 ? { emphasis: true } : {}),
      });
      if (g.group.length > 1)
        bands.push({
          group: g.label,
          low: across(g.group, (v) => Math.min(...v)),
          high: across(g.group, (v) => Math.max(...v)),
        });
    }
  }
  // Leave out years no line has a value for.
  const used = years.map((_, i) => series.some((s) => s.values[i] !== null));
  const pick = <T>(row: T[]) => row.filter((_, i) => used[i]);
  series = series.map((s) => ({ ...s, values: pick(s.values) }));
  bands = bands.map((b) => ({ ...b, low: pick(b.low), high: pick(b.high) }));
  const title =
    by === "variable"
      ? `${list(groups.map((g) => lowerFirst(g.label)))} ${story.arena}`
      : by === "region"
        ? `${story.info.name}: ${list(groups.map((g) => regionLabel(g.value)))}`
        : story.subject;
  const about =
    story.focus !== undefined && span.end !== last ? ` The answer is about ${span.end}.` : "";
  return {
    type: "chart",
    kind: pick(years).length > 1 ? "line" : "bar",
    title: upperFirst(title),
    unit: story.unit.long,
    unitShort: story.unit.short,
    years: pick(years),
    series,
    ...(bands.length ? { bands } : {}),
    caption: `${
      bands.length
        ? "Lines are medians across models; bands show the full range."
        : single
          ? `${scenarioName(groups[0] && over === "scenario" ? groups[0].value : story.scenarios[0])}, one line per model.`
          : `One line per ${over}${total > groups.length ? " and model" : ""}.`
    }${about}`,
  };
}

const popularRegions =
  "World,EU,EU27,China,CHN,India,IND,USA,United States,DEU,DE,Germany,FRA,FR,GRC,GR,ESP,ITA,POL,Brazil,BRA".split(
    ",",
  );
/** Alternatives worth offering first, without two spellings of one thing. */
function offered(story: Story, dimension: Dimension, current: string[]) {
  const label = {
    region: regionLabel,
    scenario: scenarioName,
    modelName: modelLabel,
    variable: variableName,
    workspace_code: (v: string) => workspaces.find((w) => w.code === v)?.title ?? v,
  }[dimension];
  const taken = new Set(current.map((v) => label(v).toLowerCase()));
  const parent = (v = "") => v.split("|").slice(0, -1).join("|");
  const place = (v: string) =>
    dimension === "region"
      ? popularRegions.indexOf(v) + 1 || 1000
      : dimension === "variable"
        ? parent(v) === parent(current[0])
          ? 0
          : v.startsWith(`${current[0]}|`)
            ? 1
            : 2
        : 0;
  const found: { value: string; label: string }[] = [];
  for (const value of [...(story.input.alternatives?.[dimension] ?? [])].sort(
    (a, b) => place(a) - place(b),
  )) {
    const text = label(value);
    if (taken.has(text.toLowerCase())) continue;
    taken.add(text.toLowerCase());
    found.push({ value, label: text });
  }
  return found;
}

function scopeOf(story: Story): ScopeChip[] {
  const { input } = story;
  const codes = input.plan.filters.workspace_code ?? [];
  const chip = (
    key: ScopeChip["key"],
    label: string,
    value: string,
    exact: string[],
    choices: Followup[],
  ): ScopeChip => ({
    key,
    label,
    value,
    exact,
    assumed: key === "years" ? input.years.length === 0 : input.assumed.includes(key),
    ...(choices.length ? { choices: choices.slice(0, 6) } : {}),
  });
  const several = (names: string[], noun: string) =>
    names.length > 3 ? `${names.length} ${noun}` : names.join(", ");
  const short = (region: string) => upperFirst(regionLabel(region).replace(/^the /, ""));
  const years = yearsOf(story.all);
  const shown = years.filter((y) => story.inRange(y));
  const [from, to] = [shown[0] ?? years[0], shown.at(-1) ?? years.at(-1)!];
  const spans = [
    [2020, 2030],
    [2030, 2050],
    [2020, 2050],
    [2020, 2100],
    [2050, 2100],
  ].filter(([a, b]) => years.includes(a) && years.includes(b) && !(a === from && b === to));
  const plural = (n: number, noun: string) => (n > 1 ? `${noun}s` : noun);
  return [
    chip(
      "workspace_code",
      "Study",
      story.study?.title ?? codes.join(", "),
      codes,
      offered(story, "workspace_code", codes).map((o) => ({
        label: o.label,
        text: `Use the study “${o.label}”`,
      })),
    ),
    chip(
      "variable",
      plural(story.variables.length, "Variable"),
      upperFirst(several(story.variables.map(variableName), "variables")),
      story.variables,
      offered(story, "variable", story.variables).map((o) => ({
        label: upperFirst(o.label),
        text: `Show ${o.label} instead`,
      })),
    ),
    chip(
      "region",
      plural(story.regions.length, "Region"),
      several(story.regions.map(short), "regions"),
      story.regions,
      offered(story, "region", story.regions).map((o) => ({
        label: short(o.value),
        text: `Same for ${o.label}`,
      })),
    ),
    chip(
      "modelName",
      plural(story.models.length, "Model"),
      several(story.models.map(story.model), "models"),
      story.models,
      (story.models.length > 1
        ? unique(story.models.map(modelLabel))
        : offered(story, "modelName", story.models).map((o) => o.label)
      ).map((name) => ({ label: `Only ${name}`, text: `Only ${name}` })),
    ),
    chip(
      "scenario",
      plural(story.scenarios.length, "Scenario"),
      several(story.scenarios.map(scenarioName), "scenarios"),
      story.scenarios,
      offered(story, "scenario", story.scenarios).map((o) => ({
        label: o.label,
        text: `Same ${scenarioPhrase(o.value)}`,
      })),
    ),
    chip(
      "years",
      "Years",
      story.focus !== undefined
        ? String(story.focus)
        : from === to
          ? `${from}`
          : `${from} to ${to}`,
      shown.map(String),
      spans.map(([a, b]) => ({ label: `${a} to ${b}`, text: `Show ${a} to ${b}` })),
    ),
  ];
}

/** Three next questions this answer has not already dealt with, each complete on its own. */
function followupsOf(story: Story, year: number): Followup[] {
  const { ask } = story.input;
  const { subject } = story;
  const several = story.variables.length > 1 || story.regions.length > 1;
  const manyModels = story.models.length > 2 && !several;
  const other = offered(story, "scenario", story.scenarios)[0];
  const scenarios = [...story.scenarios, ...(other ? [other.value] : [])]
    .slice(0, 2)
    .map((s) => lowerFirst(scenarioName(s)));
  const region = offered(story, "region", story.regions)[0];
  const trend = ask === "trend" || ask === "overview";
  const options: [boolean, number, string, string][] = [
    [
      manyModels && ask !== "highest" && ask !== "agreement",
      1,
      `Which model is highest in ${year}?`,
      `Which model gives the highest ${subject.replace(/^the /, "")} in ${year}?`,
    ],
    [
      ask !== "when" && story.info.netZero && !several,
      trend ? 0 : 3,
      story.models.length > 1 ? "When do models reach net zero?" : "When does it reach net zero?",
      `When do models reach net zero for ${subject}?`,
    ],
    [
      ask !== "compare" && scenarios.length > 1 && !several,
      1,
      `Compare ${list(scenarios)}`,
      `Compare ${list(scenarios)} for ${subject}`,
    ],
    [
      manyModels && ask !== "agreement",
      ask === "highest" || ask === "lowest" ? 0 : 2,
      "How far do the models agree?",
      `How far do the models agree on ${subject}?`,
    ],
    [
      !trend && !several,
      2,
      "How does it change over time?",
      `How ${story.verb("do")} ${subject} change over time?`,
    ],
    [
      Boolean(region) && !several,
      2,
      `And ${isWorld(region?.value ?? "") ? "worldwide" : `in ${region?.label}`}?`,
      region ? `Show ${variableIn(story.variables[0], region.value)}` : "",
    ],
    [
      Boolean(story.study),
      ask === "compare" || several ? 0 : 3,
      "What does the study conclude?",
      `What does the study “${story.study?.title}” conclude?`,
    ],
    [
      several && ask !== "compare",
      1,
      "Compare them over time",
      `Compare ${
        story.variables.length > 1
          ? `${list(story.variables.slice(0, 3).map(variableName))} in ${regionLabel(story.regions[0])}`
          : `${story.info.name} in ${list(story.regions.slice(0, 3).map(regionLabel))}`
      }`,
    ],
    [
      several,
      1,
      `Only ${story.label(story.variables.length > 1 ? "variable" : "region", (story.variables.length > 1 ? story.variables : story.regions)[0])}`,
      `Show ${subject}`,
    ],
  ];
  return options
    .filter(([open]) => open)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3)
    .map(([, , label, text]) => ({ label, text }));
}

/** Compose the whole answer: headline, text, evidence, scope and next steps. */
export function composeInsight(given: InsightInput): Insight {
  const input = { ...given };
  const { question } = input;
  // "When does the world pass 1.5 degrees?" wants a year; "global warming in 2100" does not.
  const degrees = /\b(1\.5|[2-4](?:\.\d)?)\s*(?:°|degrees?|c\b)/i.exec(question)?.[1];
  if (/^(and |so )?(when|(in |by )?(what|which) year)\b/i.test(question) && degrees && /^Temperature/.test(input.plan.rows[0]?.variable ?? "")) Object.assign(input, { ask: "when", target: Number(degrees) });
  else if (input.ask === "when" && question.split(/\s+/).length > 4 && !/\b(when|year|reach\w*|peak\w*|top out|net[- ]?zero|zero|neutral\w*|pass\w*|cross\w*|hit|below|above|under \d|bottom|maximum|minimum|soon|late|long|date|ever|achiev\w*|meet)\b/i.test(question))
    input.ask = input.years.length === 1 ? "value" : "trend";
  const story = new Story(input);
  const { ask } = input;
  const several = story.variables.length > 1 || story.regions.length > 1;
  // "And in 2050?" after a share: a total next to its own parts is only ever fetched for a share.
  const partsOf = question.split(/\s+/).length <= 5 && story.variables.slice(1).every((v) => v.startsWith(`${story.variables[0]}|`));
  const goal = goalOf.get(given.plan) ?? question;
  const placeShare = story.variables.length === 1 && story.regions.length === 2 && wholeOf(goal) !== undefined && (isWorld(story.regions[0]) || /^EU/.test(story.regions[0]));
  const change = story.variables.length === 1 && story.regions.length > 2 ? changeAsked(goal) : undefined;
  const changed = change && /\b(countr\w+|nations?|states?|emitters?|who|where)\b/i.test(goal) ? composeChange(story, change) : undefined;
  const share = placeShare ? composeShare(story) : story.variables.length > 1 && (asksShare.test(question) || partsOf) ? composeShare(story) : undefined;
  const overtakes = /\b(overtak\w*|surpass\w*|outgrow\w*)\b/i.test(input.question) && several;
  const body = !story.all.length
    ? empty(story)
    : changed
      ? changed
    : share
      ? share
    : overtakes && (story.variables.length === 2 || story.regions.length === 2)
      ? composeCrossing(story)
    : (ask === "highest" || ask === "lowest") && !several && story.models.length === 1 && /\bmodels?\b/i.test(question)
      ? composeValue(story)
    : ask === "highest" || ask === "lowest"
      ? composeRank(story, ask === "highest")
      : ask === "when"
        ? composeWhen(story)
        : ask === "compare" || several
          ? composeCompare(story)
          : ask === "agreement"
            ? composeAgreement(story)
            : ask === "value"
              ? composeValue(story)
              : composeTrend(story, ask === "overview");
  const sources: Source[] = story.study
    ? [
        {
          n: 1,
          title: story.study.title,
          kind: "study",
          path: new URL(story.study.explainer_url).pathname,
          url: story.study.explainer_url,
        },
      ]
    : [];
  const text = body.text ?? "";
  const year = story.all.length ? (spanOf(story, story.group())?.end ?? 2050) : 2050;
  return {
    headline: body.headline ?? "",
    // Without a catalogued study there is no source to cite.
    text: sources.length ? text : text.replace(/ \[1\]/g, ""),
    blocks: body.blocks ?? [],
    scope: story.all.length ? scopeOf(story) : [],
    followups: story.all.length ? followupsOf(story, year) : [],
    sources,
    notes: unique([...(body.notes ?? []), ...oddNotes(input.plan.rows), ...(story.unit.note ? [story.unit.note] : [])]),
  };
}
