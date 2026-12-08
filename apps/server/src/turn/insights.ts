/**
 * Direct answers to "how much does it drop?", "when does it peak?" and "which model is highest?",
 * computed from the reported values in the table shown. Each series is answered separately:
 * nothing is averaged, interpolated or converted between units.
 */
import type { Plan, ResultRow } from "../shared/types.ts";
import { regionName } from "../tools/catalog.ts";
import { scenarioLabel } from "../tools/curation.ts";
import { shortNames } from "./variables.ts";

type Field = "variable" | "modelName" | "scenario" | "region";
export type Operation =
  | { kind: "change" }
  | { kind: "extreme"; highest: boolean }
  /** Without a field ("which is higher?"), whatever differs between the series is ranked. */
  | { kind: "rank"; field?: Field; highest: boolean }
  | { kind: "value" };
const low = /\b(lower|lowest|least|smallest|minimum|min)\b/i;
const extreme = /\b(higher|lower|highest|most|largest|biggest|maximum|max|lowest|least|smallest|minimum|min)\b/i;
const fields: [RegExp, Field][] = [
  [/\b(?:which|what)\s+(?:\w+\s+)?models?\b/i, "modelName"],
  [/\b(?:which|what)\s+(?:variable|source|fuel|technology|one)\b/i, "variable"],
  [/\b(?:which|what)\s+(?:\w+\s+)?scenarios?\b/i, "scenario"],
  [/\b(?:which|what)\s+(?:\w+\s+)?(?:countr(?:y|ies)|regions?)\b/i, "region"],
];

/** "Which is higher in 2050?", "and the lowest?": a question about the series on screen. */
const bareRank = /^\s*(?:and |so |but )?(?:(?:which|what)(?: one| of (?:them|these|those|the two))? ?(?:is|are|has|'s|’s|gives|shows)?|who is|show)? ?(?:the )?(?:higher|lower|highest|lowest|largest|smallest|biggest|most|least|maximum|minimum)(?: (?:one|value|values|series))?(?: (?:in|by) (?:19|20|21)\d\d)?\s*[?.!]*\s*$/i;
export const asksRankOnly = (text: string) => bareRank.test(text);

/** What the question asks to be worked out, if anything. */
export function operationOf(text: string): Operation | undefined {
  const highest = !low.test(text);
  if (extreme.test(text))
    for (const [pattern, field] of fields) if (pattern.test(text)) return { kind: "rank", field, highest };
  if (bareRank.test(text)) return { kind: "rank", highest };
  if (/\bpeak(s|ed|ing)?\b(?!\s+(load|demand|capacity|power))/i.test(text) || (/\b(when|(what|which) year)\b/i.test(text) && extreme.test(text)))
    return { kind: "extreme", highest };
  if (
    /\bhow (much|fast|far)\b.*\b(drop|fall|decline|decrease|increase|grow|rise|change|shrink|go (up|down))s?\b/i.test(text) ||
    /\b(absolute|percent(age)?|%|total) (change|increase|decrease|drop|growth|reduction)\b|\b(change|difference|reduction|growth|increase|decrease|drop) (from|between) (19|20|21)\d\d\b/i.test(text)
  )
    return { kind: "change" };
  if (/^\s*(and\s+)?(how (much|many|high|low|large|big)|what(?:'s|’s| is| are| will| was))\b/i.test(text)) return { kind: "value" };
  return undefined;
}

const uncomputed: [RegExp, string][] = [
  [/\b(average|mean|median)\b/i, "an average or median"],
  [/\b(cumulative(ly)?|accumulated|(?:sum|total) (?:over|from|between))\b/i, "a cumulative total"],
  [/\b(shares?|percent(age)?s?|proportion|fraction|ratio)\b|%/i, "a share"],
  [/\bper (capita|person|head)\b/i, "a per-capita value"],
];
/** Says so when the question asks for a figure that is not worked out, so the rows are not taken for it. */
export function notComputed(question: string, variables: string[]): string | undefined {
  if (operationOf(question)?.kind === "change") return undefined;
  const asked = uncomputed.filter(([pattern]) => pattern.test(question) && !variables.every((v) => pattern.test(v))).map(([, name]) => name);
  return asked.length ? `I do not calculate ${asked.join(" or ")}. These are the published values of each series, not that figure.` : undefined;
}

/** "How much does it drop by 2050?" needs the years before 2050 too. */
export const needsRange = (text: string) => ["change", "extreme"].includes(operationOf(text)?.kind ?? "");

const number = (value: number) =>
  value.toLocaleString("en-US", Math.abs(value) >= 1000 ? { maximumFractionDigits: 0 } : { maximumSignificantDigits: 3 });
const reported = (row: ResultRow, years: string[]) =>
  years.flatMap((y) => (typeof row.years[y] === "number" ? [[y, row.years[y]] as [string, number]] : []));
const readable = (field: Field, value: string) =>
  (field === "scenario" ? scenarioLabel(value) : field === "region" ? regionName(value) : undefined) ?? value;

/** `named` are the years the user typed; without them the plan's own span is used and said. */
export function insight(question: string, plan: Plan, named: string[]): { text: string; facts: string[] } | undefined {
  const operation = operationOf(question);
  if (!operation || !plan.rows.length) return undefined;
  const { rows, years } = plan;
  const short = shortNames([...new Set(rows.map((r) => r.variable))]);
  const nameOf = (field: Field, value: string) => (field === "variable" ? short.get(value)! : readable(field, value));
  const oneUnit = new Set(rows.map((r) => r.unit)).size === 1;
  const varying = (["variable", "region", "modelName", "scenario"] as const).filter((f) => new Set(rows.map((r) => r[f])).size > 1);
  const label = (row: ResultRow) => {
    const names = varying.map((f) => {
      const name = nameOf(f, row[f]);
      // Two codes can share a readable name; keep them apart.
      return name !== row[f] && rows.some((r) => r[f] !== row[f] && nameOf(f, r[f]) === name) ? `${name} (${row[f]})` : name;
    });
    return names.join(", ") || row.modelName;
  };

  if (operation.kind === "change") {
    const typed = named.filter((y) => years.includes(y));
    // A typed endpoint is used exactly; a missing one is reported, never replaced.
    const open = named.length < 2 || named[0] === "1900";
    const start = open ? (years.includes("2020") && years.at(-1)! > "2020" ? "2020" : years[0]) : named[0];
    const end = named.length ? (named.at(-1) === "2199" ? years.at(-1)! : named.at(-1)!) : years.at(-1)!;
    if (start >= end) return undefined;
    const changes = rows.flatMap((row) => {
      const [a, b] = [row.years[start], row.years[end]];
      return typeof a === "number" && typeof b === "number" ? [{ row, a, b, share: a > 0 ? ((b - a) / a) * 100 : undefined }] : [];
    });
    if (!changes.length) return { text: `No series reports both ${start} and ${end}, so the change cannot be given.`, facts: [] };
    const shares = changes.flatMap((c) => (c.share === undefined ? [] : [c.share])).sort((a, b) => a - b);
    const percent = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(Math.abs(v) < 10 ? 1 : 0)}%`;
    const range = shares.length < changes.length ? "" : shares.length === 1 ? ` (${percent(shares[0])})` : ` (${percent(shares[0])} to ${percent(shares.at(-1)!)})`;
    const ups = changes.filter((c) => c.b > c.a).length, downs = changes.filter((c) => c.b < c.a).length;
    return {
      text: `From ${start} to ${end}: ${downs} of ${changes.length} series fall, ${ups} rise${range}.${open && typed.length < 2 ? ` No start year was named, so ${start} is used.` : ""}${changes.length < rows.length ? ` ${rows.length - changes.length} series lack one of these years.` : ""}`,
      facts: changes.map(({ row, a, b, share }) =>
        `${label(row)}: ${b > a ? "+" : ""}${number(b - a)} ${row.unit}${share === undefined ? "" : ` (${share > 0 ? "+" : ""}${share.toFixed(Math.abs(share) < 10 ? 1 : 0)}%)`}, from ${number(a)} to ${number(b)}`),
    };
  }
  if (operation.kind === "extreme") {
    const word = operation.highest ? "highest" : "lowest";
    const turning: string[] = [];
    const facts = rows.flatMap((row) => {
      const values = reported(row, years);
      if (values.length < 2) return [];
      const best = values.reduce((a, b) => ((operation.highest ? b[1] > a[1] : b[1] < a[1]) ? b : a));
      // At either end of the data the true turning point may lie outside it.
      const end = best[0] === values.at(-1)![0] ? "last" : best[0] === values[0][0] ? "first" : undefined;
      if (!end) turning.push(best[0]);
      const edge = end ? `, the ${end} year it reports, so ${operation.highest ? "no peak" : "no low point"} is seen` : "";
      return [`${label(row)}: ${word} in ${best[0]} at ${number(best[1])} ${row.unit}${edge}`];
    });
    if (!facts.length) return undefined;
    turning.sort();
    const point = operation.highest ? "peak" : "reach their low point";
    const when = turning[0] === turning.at(-1) ? `in ${turning[0]}` : `between ${turning[0]} and ${turning.at(-1)}`;
    return {
      text: `${turning.length ? `${turning.length} of ${facts.length} series ${point} ${when}.` : `No series ${operation.highest ? "peaks" : "reaches a low point"} within its data.`}${turning.length && turning.length < facts.length ? ` The other ${facts.length - turning.length} are at their ${word} in the first or last year they report.` : ""}`,
      facts,
    };
  }
  if (operation.kind === "rank") {
    const { highest } = operation;
    const field = operation.field ?? (["variable", "region", "modelName", "scenario"] as const).find((f) => varying.includes(f)) ?? "modelName";
    if (!oneUnit) return { text: `The variables have different units, so they cannot be ranked together. Ask about one of them, for example “only ${[...short.values()][0]}”.`, facts: [] };
    const word = highest ? "highest" : "lowest";
    const noun = field === "modelName" ? "model" : field;
    if (new Set(rows.map((r) => r[field])).size < 2)
      return { text: `Only one ${noun} is selected, so there is nothing to rank. Name the ${noun}s to compare, for example ${field === "region" ? "“India and China”" : "“add another”"}.`, facts: [] };
    // Without a single year, series that end earlier would be ranked on different years.
    const year = years.length === 1 ? years[0] : [...years].reverse().find((y) => rows.every((r) => typeof r.years[y] === "number"));
    if (!year) return { text: "The series share no common year, so they cannot be ranked. Name a year.", facts: [] };
    const ranked = rows.flatMap((row) => (typeof row.years[year] === "number" ? [{ row, value: row.years[year]! }] : []))
      .sort((a, b) => (highest ? b.value - a.value : a.value - b.value));
    const top = ranked[0];
    const others = varying.filter((f) => f !== field).map((f) => nameOf(f, top.row[f]));
    return {
      text: `${nameOf(field, top.row[field])} is ${word} in ${year}${years.length > 1 ? ", the last year all series report" : ""}: ${number(top.value)} ${top.row.unit}${others.length ? ` (${others.join(", ")})` : ""}. This ranks only the ${rows.length} series shown.`,
      facts: ranked.map(({ row, value }) => `${label(row)}: ${number(value)} ${row.unit}`),
    };
  }
  if (years.length !== 1 || !oneUnit) return undefined;
  const unit = rows[0].unit;
  const values = rows.flatMap((row) => (typeof row.years[years[0]] === "number" ? [{ row, value: row.years[years[0]]! }] : []))
    .sort((a, b) => a.value - b.value);
  if (!values.length) return undefined;
  const first = values[0], last = values.at(-1)!;
  return {
    text: values.length === 1
      ? `${number(first.value)} ${unit} in ${years[0]}.`
      : `${number(first.value)} (${label(first.row)}) to ${number(last.value)} ${unit} (${label(last.row)}) in ${years[0]}, depending on the series.`,
    facts: [],
  };
}
