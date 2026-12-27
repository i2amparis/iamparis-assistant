import { z } from "zod";
import type { Dimension, Draft, Filters, Focus, ResultRow } from "../../shared/types.ts";
import { headlineScenarios, scenarioLabel } from "../../tools/curation.ts";
import type { Results } from "../../tools/results.ts";
import { namedFacets } from "../../tools/studies.ts";
import { buildPlan } from "../../turn/analysis.ts";
import { planPatch, usableChart } from "../../turn/chart.ts";
import { europeanUnion, goalVerdict, isCountryCode, nearestYear, placeName } from "../again.ts";
import { howMany, modelFor, oneUnit, scenarioFor, studiesNamed, tidy, topPlaces } from "../data.ts";
import { targetIn } from "../answer.ts";
import { composeInsight, goalOf, median, type Ask } from "../insight.ts";
import { describeVariable, modelLabel, regionLabel, upperFirst, scenarioName, scenarioPhrase, variableName } from "../names.ts";
import { byRules, leastWord, lineOf, topWord, unknownPlace, type AskKind } from "../understand.ts";
import { alike, candidatePaths, changeAsked, pairOf, resolveVariable } from "../variables.ts";
import { joined, studyByCode } from "./cards.ts";
import { availableFor, placeIn, published, studyOrder, warmIndex, type Index, type Place } from "./numbers-index.ts";
import { ofCountry, quantityOf, searchOver, unitOf, type VariableHit } from "./numbers-search.ts";
import { changeWords, inUnit, massWords, moneyAsked, shareWords, unitAsked, unitWords, type Own } from "./numbers-words.ts";
import { tokens } from "../retrieve/text.ts";
import type { AgentInput, ToolResult } from "./types.ts";

/**
 * A question in full, turned into published numbers. Code finds the places, years, models and
 * scenarios and the variables that exist for them; the model chooses among those variables and
 * says what is to be done with them; code fetches the rows, computes and words the answer.
 */
export const operations = ["value", "trend", "change", "share", "compare", "highest", "lowest", "when", "agreement"] as const;
export type Operation = (typeof operations)[number];
const among = ["none", "places", "quantities", "models", "scenarios"] as const;
const choice = z.object({
  op: z.enum(operations),
  among: z.enum(among),
  pick: z.array(z.number().int()).min(1).max(6),
  /** Whether what was picked measures what is asked: "part" when only something wider or nearby does. */
  fits: z.enum(["yes", "part", "no"]),
  whole: z.number().int(),
  keep: z.array(z.enum(["places", "years", "models", "scenarios"])).max(4),
});
export type Choice = z.infer<typeof choice>;
const schema = z.toJSONSchema(choice);

const system = `You match a question about energy and climate results with published quantities. You get a numbered list of quantities, the closest by wording first. Reply in JSON.
op: value = a figure in one year. trend = how it develops. change = by how much it rises or falls, also in percent. share = what part of a total it is. compare = two or more named things side by side. highest or lowest = which one is first or last. when = the year something happens or whether a level is reached. agreement = whether models agree or how far they are apart.
among: for highest, lowest and compare: what is ranked or compared: places, quantities, models or scenarios. Otherwise none.
pick: the number of the quantity that the question is about. Number 1 unless another one says better what is asked: the same thing, sector, fuel and kind of measure (amount, capacity, price). Take the plain quantity, not one with a detail the question does not mention. Several only when the question names several quantities. For a share: the part.
fits: yes = the picked quantity is what is asked, in this or other words. part = it is wider or narrower. no = nothing on the list measures it. Places, years, scenarios and models do not matter here: they are checked elsewhere.
whole: only for a share: the number of the total that the part belongs to. Otherwise 0.
keep: what the question leaves out and takes over from "Shown before". [] when nothing was shown or the question stands alone.
Examples:
"What part of Kenya's farmland is irrigated in 2040?" with 1. irrigated cropland, 2. cropland -> {"op":"share","among":"none","pick":[1],"fits":"yes","whole":2,"keep":[]}
"Which region grows the most rice?" with 1. rice harvest, 2. rice harvest on terraces, 3. rice price -> {"op":"highest","among":"places","pick":[1],"fits":"yes","whole":0,"keep":[]}
"How many tractors are sold in Peru?" with 1. truck traffic, 2. farm income -> {"op":"value","among":"none","pick":[1],"fits":"no","whole":0,"keep":[]}`;

const unique = <T>(list: T[]) => [...new Set(list)];
const isEu = (p: string) => /^(EU|Europe)/i.test(p);
const ends = (years: string[]) => (years.length ? `${years[0]}${years.length > 1 ? `-${years.at(-1)}` : ""}` : "");
const plainWords = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}.]+/gu) ?? [];
const quiet = new Set("scenario scenarios the and with a of in to for policy policies case main default pathway pathways".split(" "));

/** The study a question names outright; words shared with a title do not name it. */
function studyNamed(text: string): string[] {
  const found = studiesNamed(text);
  if (!found.codes) return [];
  const outright = namedFacets("project", text).length > 0 || /\b(stud(y|ies)|paper|report|dataset|workspace)\b/i.test(text) || (found.name && text.toLowerCase().includes(found.name.toLowerCase()));
  return outright ? found.codes : [];
}
/** Scenarios named by the everyday phrases, or by the words of their own published name. */
function scenariosIn(question: string, phrases: string[], available: string[], study: string) {
  const byPhrase = phrases.map((p) => [p, scenarioFor(p, available, study)] as const);
  const said = new Set(plainWords(question));
  const byName = available.filter((s) => {
    const own = plainWords(scenarioLabel(s) ?? scenarioName(s)).filter((w) => !quiet.has(w));
    return own.length > 1 && own.every((w) => said.has(w));
  });
  return { found: unique([...byPhrase.flatMap(([, s]) => (s ? [s] : [])), ...byName]), missing: byPhrase.filter(([, s]) => !s).map(([p]) => p) };
}
const wants2 = (choice: Choice) => choice.op === "compare" || choice.op === "highest" || choice.op === "lowest";

type Situation = {
  question: string;
  places: string[];
  years: string[];
  models: string[];
  phrases: string[];
  focus?: Focus;
  /** The study in hand, and whether the question itself names it. */
  held: string[];
  named: boolean;
};
type Candidate = { path: string; studies: string[]; score?: number; /** Published, but not for the place asked about. */ elsewhere?: boolean; /** Its name is so close to the question that no doubt of the model removes it. */ sure?: boolean; /** Found by the everyday name of the quantity. */ named?: boolean };
const sureFrom = 0.6;

/** What code can tell by itself: names, years, the study in hand. */
function situationOf(question: string, text: string, focus?: Focus): Situation {
  const read = tidy(byRules(question), question);
  const own = question === text ? read : tidy(byRules(text), text);
  const named = studyNamed(question);
  const study = focus && (focus.kind === "study" || focus.kind === "data") ? focus.id : undefined;
  const project = focus?.kind === "project" && focus.id ? (studiesNamed(focus.title).codes ?? []) : [];
  const years = read.years.length ? read.years : own.years;
  return {
    question,
    places: read.places.length ? read.places : own.places,
    // "Until 2040" is a path; "by 2040" is a year.
    years: years.length === 1 && /\b(until|till|up to|through)\b/i.test(question) ? ["2020", years[0]] : years,
    models: read.models.length ? read.models : own.models,
    phrases: unique([...read.scenarios, ...own.scenarios]),
    focus,
    held: unique([...named, ...(named.length ? [] : study ? [study] : project)]),
    named: named.length > 0,
  };
}

/** What is asked about without its places, years and models; undefined for "and in 2040?", which goes on with what was shown. */
function subjectOf(s: Situation): string | undefined {
  const own = quantityOf(s.question, [...s.places, ...s.models]);
  return tokens(own.replace(/\b(and|what|how|about|then|same|for|in|by|under|with|please|show|me|it|that|this|ok)\b/gi, " ")).length ? own : undefined;
}
/** The variables that may be meant: those published for the place, and a few that are not, marked. */
async function candidatesFor(s: Situation, sets: Place[][], index: Index, api: Results, shown: string[], signal?: AbortSignal) {
  const eu = s.places.some(isEu);
  const order = s.named ? s.held : studyOrder(s.held, eu);
  const available = await Promise.all(sets.map((places) => availableFor(places, order, index, api)));
  const studies = new Map<string, string[]>();
  for (const map of available) for (const [path, codes] of map) studies.set(path, unique([...(studies.get(path) ?? []), ...codes]));
  const query = subjectOf(s) ?? s.focus?.topic ?? "";
  const search = searchOver(index.paths);
  const general = new Set(studyOrder([], eu).slice(0, 8));
  const bonus = (path: string) => {
    const codes = studies.get(path) ?? [];
    return (codes.some((c) => s.held.includes(c)) ? 0.12 : 0) + (codes.some((c) => general.has(c)) ? 0.05 : 0);
  };
  const inStudy = new Set(index.studies.filter((x) => s.held.includes(x.code)).flatMap((x) => x.variables));
  const title = s.held.flatMap((c) => plainWords(studyByCode(c)?.title ?? "")).filter((w) => w.length > 3);
  const own = (p: string) => studies.get(p)?.some((c) => s.held.includes(c)) ?? false;
  const [inHand, hits, all] = await Promise.all([
    // The study in hand is always heard: its own names may be unusual. The words of its title may only name the study, so it is searched with and without them.
    s.held.length ? Promise.all([query, quantityOf(s.question, [...s.places, ...s.models, ...title])].map((q) => search(q, { allowed: own, limit: 4, signal }))).then((two) => { const best = new Map<string, VariableHit>(); for (const h of two.flat()) if (h.score > (best.get(h.path)?.score ?? -1)) best.set(h.path, h); return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 4); }) : [],
    search(query, { allowed: (p) => studies.has(p), bonus, limit: 10, signal }),
    search(query, { allowed: () => true, bonus: (p) => (inStudy.has(p) ? 0.12 : 0), limit: 3, signal }),
  ]);
  // The names people use for the common quantities, and what is on the screen already.
  const known = candidatePaths(query).filter((p) => studies.has(p)).slice(0, 3);
  const scores = new Map([...hits, ...inHand].map((h) => [h.path, h.score]));
  const near = inHand.slice(0, 3).filter((h) => h.score > (hits[0]?.score ?? 0) - 0.35).map((h) => h.path);
  const ranked = unique([...(near.includes(known[0]) || !near.length ? known.slice(0, 1) : []), ...near, ...known.slice(0, 1), ...hits.slice(0, 4).map((h) => h.path), ...known, ...shown.filter((p) => studies.has(p)).slice(0, 2), ...hits.slice(4).map((h) => h.path)]);
  // The total a part belongs to, for a share, and its parts, for "which source".
  const totals = ranked.slice(0, 3).flatMap((p) => { const parts = p.split("|"); return parts.slice(1).map((_, i) => parts.slice(0, parts.length - 1 - i).join("|")).filter((t) => studies.has(t)).slice(0, 2); });
  // "Coal and gas": each of the two gets its best match in front.
  const there = [...studies.keys()];
  const two = alike((pairOf(s.question) ?? []).flatMap((t) => resolveVariable(t, there) ?? []), there, s.question).filter((p) => studies.has(p));
  const list: Candidate[] = unique([...two, ...ranked.slice(0, 8), ...totals]).slice(0, 11).map((path) => ({ path, studies: studies.get(path)!, score: scores.get(path), named: known.includes(path), sure: known.includes(path) || (scores.get(path) ?? 0) >= sureFrom || nameSaid(path, query) }));
  const best = hits[0]?.score ?? 0;
  for (const h of all) if (!studies.has(h.path) && h.score > best + 0.15 && !known.includes(list[0]?.path)) list.push({ path: h.path, studies: index.studies.filter((x) => x.variables.includes(h.path)).map((x) => x.code), elsewhere: true });
  return { list, studies, order, available };
}
/** "Onshore wind" when only wind was asked for: a detail nobody mentioned gives way to the plain quantity, if that is on the list and closer. */
function plainer(n: number, list: Candidate[], s: Situation, alone: boolean): number {
  const said = new Set(tokens(quantityOf(s.question)));
  const parts = list[n - 1].path.split("|");
  const held = (c: Candidate) => c.studies.some((x) => s.held.includes(x));
  const unsaid = (path: string) => path.split("|").slice(1).filter((p) => !tokens(p).some((t) => said.has(t))).length;
  if (alone && list[0].named && n > 1) {
    // It leaves out what the question names ("biomass"), or is another kind of measure nobody spoke of ("new capacity").
    const without = (of: string[], from: string[]) => of.some((p) => tokens(p).some((t) => said.has(t)) && !from.some((q) => tokens(p).some((t) => tokens(q).includes(t))));
    const first = list[0].path.split("|");
    const lacks = without(first, parts);
    const other = parts[0] !== first[0] && !tokens(parts[0]).some((t) => said.has(t));
    if ((lacks || other) && !without(parts, first)) return 1;
  }
  if (list[0].named && unsaid(list[n - 1].path) > unsaid(list[0].path)) return 1;
  const better = list.findIndex((c, i) => {
    if (i >= n - 1 || c.elsewhere || (held(list[n - 1]) && !held(c))) return false;
    const own = c.path.split("|");
    const extra = parts.filter((p) => !own.includes(p));
    return own.every((p) => parts.includes(p)) && extra.length > 0 && extra.every((p) => !tokens(p).some((t) => said.has(t)));
  });
  return better >= 0 ? better + 1 : n;
}
/** "Travel by battery electric car": every word of the name is in the question. */
function nameSaid(path: string, query: string) {
  const said = new Set(tokens(query));
  const own = tokens(variableName(path)).filter((w) => !/^\d+$/.test(w));
  return own.length > 1 && own.every((w) => said.has(w));
}
/** The direct parts of a total, for "which source is largest". */
const partsOf = (total: string, studies: Map<string, string[]>, study: string) =>
  [...studies].filter(([p, codes]) => p.startsWith(`${total}|`) && p.split("|").length === total.split("|").length + 1 && codes.includes(study) && !/\|(Other|Total|Fossil|Non-Biomass Renewables|Renewables.*)$/i.test(p)).map(([p]) => p);

async function choose(s: Situation, list: Candidate[], input: AgentInput): Promise<Choice | undefined> {
  const f = s.focus;
  const shown = f && (f.topic || f.places?.length || f.years?.length || f.scenarios?.length || f.models?.length)
    ? [f.topic, f.places?.join(", "), f.years?.length ? ends(f.years) : "", f.models?.join(", "), f.scenarios?.map(scenarioName).join(", ")].filter(Boolean).join("; ")
    : "nothing";
  const lines = list.map((c, i) => {
    const unit = unitWords(unitOf(c.path), c.path);
    const held = c.studies.some((x) => s.held.includes(x)) ? "; in the open study" : "";
    return `${i + 1}. ${variableName(c.path)} [${c.path.replace(/\|/g, " > ")}${unit ? `; ${unit}` : ""}${held}]`;
  });
  try {
    const out = await input.ask({ system, messages: [{ role: "user", content: `Quantities:\n${lines.join("\n")}\n\nShown before: ${shown}\nQuestion: ${s.question}` }], schema, maxTokens: 90 });
    const parsed = choice.safeParse(JSON.parse(out.text));
    if (!parsed.success) return undefined;
    const known = (n: number) => n >= 1 && n <= list.length;
    const pick = unique(parsed.data.pick.filter(known));
    // A quantity found by the name people use for it is what they asked for, whatever the model doubts.
    Object.assign(parsed.data, checked(parsed.data, s, pick));
    // Places, models or scenarios are compared by one quantity.
    const only = (all: number[]) => (wants2(parsed.data) && /^(places|models|scenarios)$/.test(parsed.data.among) ? all.slice(0, 1) : all);
    const doubted = parsed.data.fits === "no";
    const sure = doubted ? (pick.find((n) => list[n - 1].sure) ?? (list[0].sure ? 1 : undefined)) : undefined;
    const fits = sure ? "yes" : parsed.data.fits;
    return { ...parsed.data, fits, pick: fits === "no" ? [] : only(unique((sure ? [sure] : pick).map((n) => plainer(n, list, s, pick.length < 2)))), whole: known(parsed.data.whole) ? parsed.data.whole : 0 };
  } catch (error) {
    if (error instanceof Error && error.message === "The reader left.") throw error;
    return undefined;
  }
}
/** What is ranked or compared has to be spoken of, and "lowest" is not "highest": facts of the wording that the model slips on. */
function checked(c: Choice, s: Situation, pick: number[]): Pick<Choice, "op" | "among"> {
  const q = s.question;
  const spoken: Record<string, boolean> = {
    places: s.places.length > 1 || /\b(countr\w+|nations?|regions?|states?|where|who|places?|emitters?|polluters?|producers?|consumers?)\b/i.test(q),
    models: s.models.length > 1 || /\bmodels?\b/i.test(q),
    scenarios: s.phrases.length > 1 || /\b(scenarios?|polic\w+|pledges?|baseline|targets?|pathways?|net[- ]zero)\b/i.test(q),
    quantities: pick.length > 1 || /\b(sources?|fuels?|sectors?|technolog\w+|types?|kinds?|mix)\b/i.test(q),
  };
  let { op, among } = c;
  if (wants2(c) && !spoken[among]) among = (["quantities", "places", "models", "scenarios"] as const).find((k) => spoken[k]) ?? among;
  // "Which source is the biggest in Germany and France": the source is asked, the places only named.
  if (op === "highest" && leastWord.test(q) && !topWord.test(q)) op = "lowest";
  if (op === "lowest" && topWord.test(q) && !leastWord.test(q)) op = "highest";
  if ((op === "value" || op === "trend") && s.models.length > 1) return { op: "compare", among: "models" };
  // A figure needs a year or a "how much"; without them the path is the answer.
  if (op === "value" && !s.years.length && !c.keep.includes("years") && !/\bhow (much|many|high|low|big|large|hot|warm)\b|\bwhat('s| is| are| was| will)\b|\b(today|now|currently)\b/i.test(q)) op = "trend";
  return { op, among };
}
/** Without a model: the best match and what the wording rules read. */
function byWording(s: Situation, list: Candidate[]): Choice {
  const ask = byRules(s.question).ask ?? "trend";
  const op: Operation = /\b(share|proportion|percentage of|fraction)\b/i.test(s.question) ? "share" : (operations as readonly string[]).includes(ask) ? (ask as Operation) : "trend";
  return { pick: list.length && !list[0].elsewhere ? [1] : [], fits: "yes", whole: 0, op, among: /\bcountr(y|ies)\b/i.test(s.question) ? "places" : /\bmodels?\b/i.test(s.question) ? "models" : "none", keep: s.focus?.kind === "data" ? ["places", "years", "models", "scenarios"] : [] };
}

const empty = (missing: string[]): ToolResult => ({ status: "empty", missing });
const quantity = (paths: string[]) => joined(unique(paths.map(variableName)));
/** "Imports of gas are", "coal is". */
const isAre = (paths: string[]) => (unique(paths).length > 1 || describeVariable(paths[0] ?? "").plural ? "are" : "is");

export async function numbers(call: { question: string; text: string; focus?: Focus }, input: AgentInput): Promise<ToolResult> {
  try {
    return await answer(call, input);
  } catch (error) {
    if (error instanceof Error && error.message === "The reader left.") throw error;
    return { status: "error", missing: [error instanceof Error && /^The IAM PARIS/.test(error.message) ? error.message : "The published results could not be read just now."] };
  }
}
/** Read the index before the first question needs it. */
export async function warmNumbers(api: Results): Promise<void> {
  const index = await warmIndex(api);
  await searchOver(index.paths)("co2 emissions", { allowed: () => true, limit: 1 });
}

async function answer({ question: asked0, text: typed, focus }: { question: string; text: string; focus?: Focus }, input: AgentInput): Promise<ToolResult> {
  const [question, text] = [ofCountry(asked0), ofCountry(typed)];
  const { api, trace } = input;
  const s = situationOf(question, text, focus);
  const strange = s.places.length ? undefined : unknownPlace(question);
  if (strange) return empty([`There are no results for ${strange}: no study here covers it.`]);
  input.status("Looking for the numbers");
  const index = await published(api);
  if (!index.studies.length) return { status: "error", missing: ["The IAM PARIS results service did not answer."] };

  /* Places: the question's own, else what was shown, the study's own region, the world, the EU. */
  const asked = s.places.map((p) => placeIn(p, index));
  const nowhere = asked.filter((p) => !p.in.size).map((p) => p.name);
  const real = asked.filter((p) => p.in.size);
  if (asked.length && !real.length) return empty([`There are no results for ${joined(nowhere)}: no study here covers ${nowhere.length === 1 ? "it" : "them"}.`]);
  const before = (focus?.places ?? []).map((p) => placeIn(p, index)).filter((p) => p.in.size);
  const heldRegions = s.held.map((c) => index.studies.find((x) => x.code === c)).filter((x) => x !== undefined);
  const own = heldRegions.filter((x) => !x.regions.some((r) => /^world$/i.test(r))).slice(0, 1).map((x) => [placeIn(x.regions.find((r) => /^EU/.test(r)) ?? x.regions[0], index)]);
  const sets = real.length ? [real] : [...(before.length ? [before] : []), ...own, [placeIn("World", index)], [placeIn("EU", index)]];

  const shownPaths = focus?.kind === "data" || focus?.topic ? (input.conversation.draft?.filters.variable ?? []) : [];
  const { list, studies, order, available } = await candidatesFor(s, sets, index, api, shownPaths);
  const place = joined(real.map((p) => placeName(p.name)));
  if (!list.length) return index.failed ? { status: "error", missing: ["Part of the IAM PARIS results service did not answer."] } : empty([`Nothing is published on this${place ? ` for ${place}` : ""}.`]);
  const made = await choose(s, list, input);
  const pick = made ?? byWording(s, list);
  // A question without a subject goes on with everything that was shown.
  if (focus?.topic && !subjectOf(s)) { pick.keep = ["places", "years", "models", "scenarios"]; pick.pick = [1]; if (pick.op !== "value") pick.op = s.years.length === 1 ? "value" : "trend"; }
  trace.push({ subject: "numbers", question, options: list.map((c, i) => ({ id: String(i + 1), label: c.path, ...(c.score ? { detail: c.score.toFixed(2) } : {}) })), choice: pick.pick.join(", ") || "none", probabilities: {}, ms: 0, source: made ? "ollama" : "policy", outcome: pick.pick.length ? "accepted" : "none", reason: `${pick.fits === "yes" ? "" : `fits ${pick.fits}, `}${pick.op}${pick.among === "none" ? "" : ` among ${pick.among}`}${pick.keep.length ? `, keeps ${pick.keep.join(", ")}` : ""}` });

  const picked = pick.pick.map((n) => list[n - 1]);
  const near = list.filter((c) => !c.elsewhere).slice(0, 3).map((c) => c.path);
  if (!picked.length) return empty([`No published result measures this${place ? ` for ${place}` : ""}. The nearest ${near.length === 1 ? "is" : "are"} ${quantity(near)}.`]);
  const absent = picked.filter((c) => c.elsewhere).map((c) => c.path);
  let variables = picked.filter((c) => !c.elsewhere).map((c) => c.path);
  if (!variables.length) {
    const regions = unique((await api.distinct("region", { workspace_code: picked[0].studies, variable: [absent[0]] }).catch(() => [])).map(placeName)).slice(0, 4);
    return empty([`${upperFirst(quantity(absent))} ${isAre(absent)} not published for ${place || "this"}${regions.length ? `, only for ${joined(regions)}` : ""}. For ${place || "this"} the nearest is ${quantity(near.slice(0, 2))}.`]);
  }
  const missing: string[] = [...(absent.length ? [`${upperFirst(quantity(absent))}${place ? ` for ${place}` : ""} ${isAre(absent)} not published.`] : []), ...(nowhere.length ? [`${joined(nowhere)} ${nowhere.length === 1 ? "is" : "are"} not in the results.`] : [])];
  const notices: string[] = [...missing];

  /* What is done with it, checked against what there is. */
  let op = pick.op;
  const text2 = question;
  const rankPlaces = (op === "highest" || op === "lowest") && pick.among === "places" && s.places.filter((p) => !isEu(p) && !/^world$/i.test(p)).length < 2;
  let whole: string | undefined;
  let splitPlaces = false;
  if (op === "share") {
    const world = real.find((p) => /^world$/i.test(p.name)) ?? real.find((p) => isEu(p.name));
    const chosen = pick.whole ? list[pick.whole - 1].path : undefined;
    if (real.length === 2 && world && (!chosen || variables.includes(chosen) || !variables[0].startsWith(`${chosen}|`))) splitPlaces = true;
    else {
      variables = variables.filter((v) => v !== chosen || variables.length === 1);
      const above = (v: string) => v.split("|").slice(0, -1).map((_, i, all) => v.split("|").slice(0, all.length - i).join("|")).find((t) => studies.has(t));
      const fits = chosen && chosen !== variables[0] && studies.has(chosen) && unitOf(chosen) === unitOf(variables[0]);
      whole = fits ? chosen : above(variables[0]);
      if (!whole) {
        // A total was picked with nothing above it: there is no share to compute.
        notices.push("The total this would be a share of is not published, so this shows the amount.");
        op = "value";
      }
    }
  }
  // The study in hand has it only by part: rooftop, utility.
  if (!whole && s.held.length && variables.length === 1 && !studies.get(variables[0])?.some((c) => s.held.includes(c))) {
    const parts = [...studies].filter(([p, codes]) => p.startsWith(`${variables[0]}|`) && codes.includes(s.held[0])).map(([p]) => p);
    const depth = Math.min(...parts.map((p) => p.split("|").length));
    const top = parts.filter((p) => p.split("|").length === depth);
    if (top.length && top.length < 7) variables = top;
  }
  const needed = unique([...(whole ? [whole] : []), ...variables]);

  /* The study: the one in hand, then general ones; one that has everything goes first. */
  const chosenSet = sets.findIndex((_, i) => needed.every((v) => available[i].has(v)) && (i > 0 || real.length > 0 || !before.length || pick.keep.includes("places") || sets.length === 1));
  const at = chosenSet >= 0 ? chosenSet : Math.max(0, sets.findIndex((_, i) => available[i].has(needed[0])));
  const places = sets[at];
  const has = (code: string) => needed.filter((v) => available[at].get(v)?.includes(code)).length;
  const fits = order.filter((c) => has(c) > 0).sort((a, b) => has(b) - has(a) || order.indexOf(a) - order.indexOf(b));
  if (!fits.length) return empty([`${upperFirst(quantity(needed))}${place ? ` for ${place}` : ""} ${isAre(needed)} not published. The nearest is ${quantity(near.slice(0, 2))}.`]);
  const phrases = s.phrases;
  const models0 = s.models.length ? s.models : pick.keep.includes("models") ? (focus?.models ?? []) : [];
  const lookAt = fits.filter((c) => has(c) === has(fits[0])).slice(0, 6);
  const probes = await Promise.all(
    lookAt.map(async (code) => {
      const study = index.studies.find((x) => x.code === code)!;
      let region = unique(places.flatMap((p) => p.in.get(code) ?? []));
      const vars = needed.filter((v) => available[at].get(v)?.includes(code));
      if (rankPlaces) {
        const all = await api.distinct("region", { workspace_code: [code], variable: vars.slice(0, 1) });
        const european = real.some((p) => isEu(p.name)) || /\b(eu|european|member states?)\b/i.test(question);
        const codes = all.filter((r) => isCountryCode(r) && (!european || europeanUnion.has(r)));
        region = [...codes, ...all.filter((r) => !codes.includes(r) && codes.some((c) => regionLabel(c) === regionLabel(r)))];
      }
      if (!region.length) return undefined;
      const base: Filters = { workspace_code: [code], variable: vars, region };
      const [models, scenarios] = await Promise.all([api.distinct("modelName", base), api.distinct("scenario", base)]);
      const found = scenariosIn(question, phrases, scenarios, code);
      const met = models0.filter((m) => modelFor(m, models)).length + found.found.length - found.missing.length;
      return { code, study, base, region, models, scenarios, found, met, countries: rankPlaces ? new Set(region.map(regionLabel)).size : 0 };
    }),
  );
  const open = probes.filter((p) => p !== undefined && p.models.length > 0 && p.scenarios.length > 0 && (!rankPlaces || p.countries > 2)).filter((p) => p !== undefined);
  if (!open.length) return empty([rankPlaces ? `${upperFirst(quantity(needed))} ${isAre(needed)} not published country by country.` : `There are no results on ${quantity(needed)}${place ? ` for ${place}` : ""}.`]);
  const most = Math.max(...open.map((p) => p.met));
  const heldOpen = open.find((p) => s.held.includes(p.code));
  const best = heldOpen && (heldOpen.met >= most || focus?.by !== "answer") ? heldOpen : open.find((p) => p.met === most)!;
  const study = best.code;
  if (s.held.length && !s.held.includes(study) && focus?.kind === "study") notices.push(`The study “${studyByCode(s.held[0])?.title ?? s.held[0]}” has no numbers on this, so these come from another one.`);
  const lost = needed.filter((v) => !best.base.variable!.includes(v));
  if (lost.length) { notices.push(`${upperFirst(quantity(lost))} ${isAre(lost)} not in the same study.`); missing.push(`${upperFirst(quantity(lost))} ${isAre(lost)} not in the same study.`); }

  /* Which source or sector is largest: a total stands for its parts. */
  let chosenVars = best.base.variable!;
  if ((op === "highest" || op === "lowest") && pick.among === "quantities" && chosenVars.length < 3) {
    const parts = partsOf(chosenVars.reduce((a, b) => (b.length < a.length ? b : a)), studies, study);
    if (parts.length > 1) chosenVars = parts.slice(0, 40);
  }

  /* Models and scenarios. */
  const assumed: Dimension[] = [];
  if (!s.named) assumed.push("workspace_code");
  if (!real.length && !rankPlaces) assumed.push("region");
  let modelName = unique(models0.flatMap((m) => modelFor(m, best.models) ?? []));
  const noModel = models0.filter((m) => !modelFor(m, best.models));
  if (noModel.length && s.models.length) { notices.push(`${joined(noModel)} ${noModel.length === 1 ? "has" : "have"} no results for this.`); missing.push(`${joined(noModel)} for this.`); }
  if (!modelName.length) { modelName = best.models; assumed.push("modelName"); }
  const headline = headlineScenarios(study, best.scenarios);
  const main = headline.length ? headline : best.scenarios.slice(0, 4);
  let scenario = best.found.found;
  if (best.found.missing.length) { notices.push(`This study has no “${joined(best.found.missing)}” scenario for this${scenario.length ? "" : ", so its main one is shown"}.`); missing.push(`A “${joined(best.found.missing)}” scenario.`); }
  if (!scenario.length && pick.keep.includes("scenarios")) scenario = unique((focus?.scenarios ?? []).flatMap((x) => (best.scenarios.includes(x) ? [x] : (scenarioFor(scenarioName(x), best.scenarios, study) ?? []))));
  const several = new Set(best.region.map(regionLabel)).size > 1 || chosenVars.length > 1;
  if (wants2(pick) && pick.among === "scenarios" && scenario.length < 2) scenario = unique([...scenario, ...main, ...(main.length < 2 ? best.scenarios : [])]).slice(0, 4);
  else if (!scenario.length) { scenario = several ? main.slice(0, 1) : main; assumed.push("scenario"); }

  /* Rows. Some studies publish a scenario twice, as run and "|Harmonized"; the one more models have is used. */
  const harmonized = scenario.map((x) => [`${x}|Harmonized`, `${x.replace(/LTT$/, "LTS")}|Harmonized`].find((h) => best.scenarios.includes(h)) ?? x);
  const base: Filters = { workspace_code: [study], variable: chosenVars, region: best.region };
  const filled = (r: ResultRow) => Object.values(r.years).some((v) => v !== null);
  let loaded = (await api.rows({ ...base, modelName, scenario: unique([...scenario, ...harmonized]) })).filter(filled);
  const holds = (names: string[]) => new Set(loaded.filter((r) => names.includes(r.scenario)).map((r) => r.modelName)).size;
  if (harmonized.some((h, i) => h !== scenario[i]) && holds(harmonized) > holds(scenario)) scenario = unique(harmonized);
  loaded = loaded.filter((r) => scenario.includes(r.scenario));
  if (!loaded.length) {
    const any = (await api.rows({ ...base, modelName, scenario: best.scenarios })).filter(filled);
    if (!any.length) return empty([`There are no numbers on ${quantity(chosenVars)}${place ? ` for ${place}` : ""} in the study that lists this.`]);
    scenario = unique(any.map((r) => r.scenario)).slice(0, 2);
    loaded = any.filter((r) => scenario.includes(r.scenario));
  }
  // One place under two codes: each model once.
  const seen = new Set<string>();
  loaded = [...loaded].sort((a, b) => best.region.indexOf(a.region) - best.region.indexOf(b.region)).filter((r) => { const key = [r.variable, regionLabel(r.region), r.modelName, r.scenario].join("\n"); return !seen.has(key) && seen.add(key); });
  // Land-use emissions of exactly 0 in every year mean the model has no land in it.
  const landless = unique(loaded.map((r) => r.modelName)).filter((m) => loaded.every((r) => r.modelName !== m || (/AFOLU|^Land Cover/.test(r.variable) && Object.values(r.years).every((v) => Math.abs(v ?? 0) < 0.01))));
  if (landless.length && loaded.some((r) => !landless.includes(r.modelName))) loaded = loaded.filter((r) => !landless.includes(r.modelName));

  /* Units: what was asked for, then one for all rows. */
  const unit = unitAsked(question) ?? unitAsked(text);
  if (unit && !/^(Mt|Gt)$/.test(unit)) {
    const converted = inUnit(loaded, unit);
    if (converted) loaded = converted;
    else { notices.push(`This is not measured in energy, so it cannot be given in ${unit}.`); missing.push(`The figure in ${unit}.`); }
  }
  const money = moneyAsked(question) ?? moneyAsked(text);
  if (money && /\$|USD|EUR|€/i.test(loaded[0].unit)) { const note = `The results keep the currency and price year they were published in; converting to today's ${/eur/.test(money) ? "euros" : money} needs exchange rates and inflation that are not in them.`; notices.push(note); missing.push(note); }
  const same = oneUnit(loaded);
  let rows = same.rows;
  const gone = chosenVars.filter((v) => loaded.some((r) => r.variable === v) && !rows.some((r) => r.variable === v));
  if (gone.length) { notices.push(`${upperFirst(quantity(gone))} ${isAre(gone)} measured in another unit, so the chart leaves that out.`); missing.push(`${quantity(gone)}, which has another unit.`); }

  const parts = chosenVars.length > 8;

  /* Years. */
  let years = s.years.length ? s.years : pick.keep.includes("years") ? (focus?.years ?? []) : [];
  if (!years.length && /\b(today|now|currently|this year)\b/i.test(question) && op === "value") years = ["2025"];
  const publishedYears = unique(rows.flatMap((r) => Object.entries(r.years).filter(([, v]) => v !== null).map(([y]) => y))).sort();
  if (years.length && years.every((y) => Number(y) > Number(publishedYears.at(-1)))) { notices.push(`These results end in ${publishedYears.at(-1)}.`); missing.push(`Results after ${publishedYears.at(-1)}.`); }

  // Of many sources the largest are shown: chosen by their figures, never by their names.
  if (parts) {
    const { year } = nearestYear(rows, years.at(-1) ?? "2050");
    const size = (v: string) => { const all = rows.filter((r) => r.variable === v && r.scenario === scenario[0]).flatMap((r) => r.years[year] ?? []); return all.length ? median(all) : -Infinity; };
    // One that a single model reports would leave only that model to compare them all.
    const by = (v: string) => new Set(rows.filter((r) => r.variable === v).map((r) => r.modelName)).size;
    const most = Math.max(...chosenVars.map(by));
    const order = chosenVars.filter((v) => by(v) * 3 >= most * 2).sort((a, b) => (op === "lowest" ? -1 : 1) * (size(b) - size(a))).filter((v) => Number.isFinite(size(v)));
    chosenVars = order.slice(0, 8);
    rows = rows.filter((r) => chosenVars.includes(r.variable));
  }

  /* A ranking of countries. */
  const notes = [...same.notes];
  const goal = rankPlaces || !splitPlaces ? question : `What share of ${isEu(places.find((p) => /^world$/i.test(p.name))?.name ?? "EU") ? "EU" : "global"} ${variableName(needed[0])} is it?`;
  if (rankPlaces) {
    scenario = scenario.slice(0, 1);
    const change = changeAsked(question);
    const top = topPlaces(rows, scenario[0], years.at(-1) ?? "2050", change ? change.down : op === "lowest", howMany(question) ?? 6, change);
    rows = top.rows;
    notes.push(top.note);
    if (top.beyond) notices.push(top.beyond);
  }
  if (unique(rows.map((r) => `${r.modelName}|${r.region}|${r.variable}`)).length * scenario.length > 24 && assumed.includes("scenario")) scenario = scenario.slice(0, 1);
  rows = rows.filter((r) => scenario.includes(r.scenario));
  if (!rows.length) return empty([`There are no numbers on ${quantity(chosenVars)}${place ? ` for ${place}` : ""}.`]);
  const present = (d: "modelName" | "scenario" | "region" | "variable", names: string[]) => names.filter((v) => rows.some((r) => r[d] === v));
  const filters: Filters = { workspace_code: [study], variable: present("variable", chosenVars), region: present("region", best.region), modelName: present("modelName", modelName), scenario: present("scenario", scenario) };
  // The whole leads, its parts follow.
  if (splitPlaces) filters.region!.sort((a, b) => Number(/^(world|EU)/i.test(b)) - Number(/^(world|EU)/i.test(a)));
  const draft: Draft = { filters, years, goal: question, assumed };
  const plan = buildPlan({ ...draft, years: [] }, rows);
  goalOf.set(plan, goal);

  /* Words. */
  const askOf: Record<Operation, Ask> = { value: "value", trend: "trend", change: "trend", share: years.length === 1 ? "value" : "trend", compare: "compare", highest: "highest", lowest: "lowest", when: "when", agreement: "agreement" };
  const target = targetIn(question, rows[0].unit);
  let ask = target !== undefined && !rankPlaces ? "when" : askOf[op];
  if (ask === "value" && years.length !== 1) ask = years.length ? "trend" : "value";
  if (ask === "trend" && years.length === 1 && op === "trend") ask = "trend";
  const lead = filters.scenario![0];
  const regions = unique(filters.region!.map(regionLabel));
  const end = years.at(-1) ?? "2050";
  let ours: Own | undefined;
  if (op === "share" && splitPlaces) ours = shareWords(rows, "region", filters.region![0], lead, end);
  else if (op === "share" && whole) ours = shareWords(rows, "variable", whole, lead, end);
  else if (op === "change" || (op !== "when" && /\b(percent\w*|per cent)\b|%/i.test(question) && !rankPlaces && /\b(more|less|change\w*|fall\w*|rise\w*|grow\w*|drop\w*|cut\w*|reduc\w*|increas\w*|decreas\w*)\b/i.test(question))) {
    const split = regions.length > 1 ? "region" : filters.variable!.length > 1 ? "variable" : filters.scenario!.length > 1 && !assumed.includes("scenario") ? "scenario" : "region";
    ours = changeWords(rows, split, lead, years.length > 1 ? years[0] : "2020", end);
  } else if (target === undefined && (unit === "Mt" || unit === "Gt") && !several && years.length === 1) ours = massWords(rows, lead, end, unit);
  const insight = composeInsight({
    plan, ask, question: text2, assumed, years, target, notice: unique(notices).join(" ") || undefined,
    alternatives: { modelName: best.models, scenario: unique([...headline, ...best.scenarios]).slice(0, 8) },
  });
  // "Do we stay below 2 degrees?" and "below 5 Gt": a yes or no from the whole path of each model.
  const verdict = !several && /^Temperature/.test(rows[0].variable) ? goalVerdict(question, rows.filter((r) => r.scenario === lead), scenarioPhrase(lead) ? ` ${scenarioPhrase(lead)}` : "", years[0]) : undefined;
  if (verdict) Object.assign(insight, { headline: verdict.headline, text: [unique(notices).join(" "), verdict.text].filter(Boolean).join(" ") });
  else if (ours) Object.assign(insight, { headline: ours.headline, text: [unique(notices).join(" "), ours.text].filter(Boolean).join(" ") });
  const shown = years.length > 1 ? plan.years.filter((y) => years.includes(y)) : plan.years;
  const span = shown.length ? shown : plan.years;
  const line = { act: "data" as const, ask: ask as AskKind, topic: filters.variable!.length === 1 ? variableName(filters.variable![0]) : filters.variable!.map(variableName).join(" and "), places: assumed.includes("region") ? [] : regions, models: assumed.includes("modelName") ? [] : filters.modelName!, scenarios: assumed.includes("scenario") ? [] : filters.scenario!, years, by: "rules" as const, confidence: 1 };
  return {
    status: missing.length ? "partial" : "ok",
    ...(missing.length ? { missing: unique(missing) } : {}),
    reply: {
      reply: {
        kind: "result", ...insight, notes: [...insight.notes, ...notes], plan, filters: plan.filters, years: span, url: "https://iamparis.eu/analysis",
        actions: [{ type: "chart.apply", label: usableChart(input.chart) ? "Apply to my chart" : "Open in the Studio", patch: planPatch({ ...plan, years: span }) }],
      },
      last: { line: lineOf(line), study, places: regions },
      draft,
    },
    focus: { kind: "data", id: study, title: `${line.topic}${regions.length < 4 ? ` in ${joined(regions)}` : ""}`, path: studyByCode(study)?.path, topic: line.topic, places: rankPlaces ? [] : regions, models: line.models.map(modelLabel), scenarios: filters.scenario!, years, by: "answer" },
  };
}
