import type { Decision, Dimension, Draft, Filters, Option, Plan, ResultRow } from "../shared/types.ts";
import { knownRegions, matchOption, projectLabel, regionName, workspaceOptions, workspaces } from "../tools/catalog.ts";
import { curatedPick, headlineScenarios, isGeneralStudy, scenarioLabel } from "../tools/curation.ts";
import type { Results } from "../tools/results.ts";
import { inEu, namedFacets } from "../tools/studies.ts";
import { buildPlan } from "../turn/analysis.ts";
import { composeInsight, goalOf, median } from "./insight.ts";
import { exactNames, lowerFirst, modelLabel, regionLabel, upperFirst, variableName } from "./names.ts";
import { codesOf } from "./places.ts";
import { catalogueOf, codeHits, codeIn, isExact, isKnown, isTyped, modelHits, modelNamed, withoutTitles, type Gap } from "./scope.ts";
import { adds, type Request } from "./understand.ts";
import { alike, asksShare, changeAsked, mixOf, onlyPartOf, pairOf, resolveVariable, restore, shareOf, splitTopics, wholeOf } from "./variables.ts";

export type Found = {
  kind: "found";
  draft: Draft;
  plan: Plan;
  assumed: Dimension[];
  notices: string[];
  /** What was named and is not in these numbers: said before anything else. */
  gaps?: Gap[];
  /** Other published models of a named family that also have this, in other studies. */
  namesakes?: { said: string; used: string; others: string[] }[];
  notes: string[];
  alternatives: Partial<Record<Dimension, string[]>>;
  /** For a ranking of countries: all that were ranked, in order, also those that are not shown. */
  standing?: { place: string; region: string; value: number; year: string; /** The value is the change from 2020. */ change: boolean; /** Too few models report it to be ranked: the names of those that do. */ only?: string[] }[];
};
export type Missing = {
  kind: "missing";
  /** What is not there: nothing on the topic at all, not for this place, or no numbers for it. */
  what: "topic" | "place" | "rows";
  topic: string;
  place?: string;
  /** Places the same variable is published for, or variables published for the place. */
  places?: string[];
  variables?: string[];
};

const norm = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^the[ _]/, "").replace(/[^a-z0-9]+/g, " ").trim();
const euCodes = /^(EU|EU[-_ ]?2[78]|EU27noUK|EU_UK|EU27\+\d|Europe|European Union)$/i;
const euWords = /^(eu|eu ?2[78]|europe|european union|europa)$/;
const worldWords = /^(world|global|globe|worldwide|earth|planet|the world)$/;

/** The code a study uses for a place ("Greece" → GRC, GR or GREECE), if it has it. Never another place's. */
export function regionFor(place: string, available: string[]): string | undefined {
  const codes = codesOf(place, available);
  if (/^eu ?28$/.test(norm(place)) && !codes.length) return available.find((r) => /^(EU27\+UK|EU_UK)$/.test(r)) ?? available.find((r) => euCodes.test(r));
  if (euWords.test(norm(place)) && !codes.length) return available.find((r) => r === "EU") ?? available.find((r) => euCodes.test(r));
  return codes.find((r) => r === "EU" || r === "World") ?? codes.find((r) => /^(?!EUR$)[A-Z]{3}$/.test(r)) ?? codes[0];
}

/** All codes a study uses for the same place: "World" and "WORLD", "IND" and "India". Models differ in which they report. */
function twins(region: string, available: string[]): string[] {
  const name = norm(regionLabel(region));
  return [region, ...available.filter((r) => r !== region && !euCodes.test(r) && norm(regionLabel(r)) === name)];
}

/** The model a name means among those with data ("TIAM" → TIAM_Grantham); from now on it goes by its exact name. */
export function modelFor(name: string, available: string[], among?: string[]): string | undefined {
  const model = modelNamed(name, available, among);
  if (model) exactNames.getStore()?.add(model);
  return model;
}

/** Scenarios a phrase means among those with data; the study's headline one when several fit. */
export function scenarioFor(phrase: string, available: string[], study: string): string | undefined {
  // A code is read letter for letter: "NDC_LTT" is neither "NDC-LTT" nor the pledges alone.
  if (isTyped(phrase)) return codeIn(phrase, available) ?? available.find((s) => s === `${phrase}|Harmonized`);
  const p = norm(phrase);
  const like = (re: RegExp, not = /$^/) => headline.find((s) => re.test(s) && !not.test(s)) ?? available.find((s) => re.test(s) && !not.test(s));
  const headline = headlineScenarios(study, available);
  // Long-term targets are more than the pledges: a study without them does not have this scenario.
  if (/\b(long term|ltt|lts)\b/.test(p)) return available.find((s) => norm(scenarioLabel(s) ?? "") === p && /LT[TS]/.test(s)) ?? like(/^NDC[_-]LT[TS]$/) ?? like(/LT[TS]/, / vs /);
  const options: Option[] = available.map((s) => ({ id: s, label: s, detail: scenarioLabel(s) }));
  const labelled = available.filter((s) => norm(scenarioLabel(s) ?? "") === p);
  if (labelled.length) return labelled.find((s) => headline.includes(s)) ?? labelled[0];
  const exact = available.find((s) => norm(s) === p);
  if (exact) return exact;
  const curated = curatedPick("scenario", options, phrase, study)?.id ?? matchOption(options, phrase)?.id;
  if (curated) return curated;
  if (/\b(ndc|ndcs|pledges?|paris|targets?|commitments?)\b/.test(p)) return like(/NDC/, /LT[TS]| vs /) ?? like(/NDC/);
  if (/\b(current|existing|today|present)\b/.test(p)) return like(/CurPol|WWH_CP|^CP_|WWH(?!_NDC)|Current/);
  if (/\b(net zero|neutral\w*|1 5)\b/.test(p)) return like(/NZE|Net.?zero|1\.5/i);
  if (/\b(baseline|reference|bau|business|no policy|nothing)\b/.test(p)) return like(/baseline|reference|BAU/i);
  return undefined;
}

type Named = { codes?: string[]; name?: string };
/** Studies the message names outright, or all studies of a project it names. */
export function studiesNamed(text: string): Named {
  // "The world-headed study": the code itself, beside the word that says it is one.
  const code = workspaces.find((w) => new RegExp(`(?<![\\w-])${w.code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])["”)]?\\s+(?:study|studies|workspace|dataset|results)\\b|\\b(?:study|workspace)\\s+["“(]?${w.code}(?![\\w-])`, "i").test(text));
  if (code) return { codes: [code.code], name: code.title };
  const projects = namedFacets("project", text).map((p) => p.id);
  // A study called "Baseline" is meant only together with its project.
  const options = projects.length ? workspaceOptions : workspaceOptions.filter((o) => /\S\s+\S/.test(o.label));
  const one = curatedPick("workspace_code", options, text) ?? matchOption(options, text);
  if (one && !(projects.length && workspaces.filter((w) => projects.includes(w.projects[0])).length > 1 && matchOption([one], text) === undefined))
    return { codes: [one.id], name: one.label };
  if (!projects.length) return {};
  const codes = workspaces.filter((w) => w.projects.some((p) => projects.includes(p))).map((w) => w.code);
  return {
    codes: codes.sort((a, b) => Number(isGeneralStudy(b)) - Number(isGeneralStudy(a))),
    name: projects.map(projectLabel).join(" and "),
  };
}

const ranksPlaces = /\b(who|where)\b[^?]*\b(emits?|uses?|produces?|burns?|has|captures?|builds?|consumes?|is)\b[^?]*\b(most|least|highest|lowest|biggest|largest)\b(?![^?]*\b(models?|spend|spent)\b)|\b(which|what|top|biggest|largest|highest|lowest|most|least|main)\b[^?]*\b(countr(y|ies)|nations?|emitters?|polluters?|member states?)\b/i;
const groups = /^(OECD|ASIA|LAM|MAF|REF|ROW|WEU|EEU|CPA|SAS|PAS|PAO|FSU|MEA|AFR|LAC)$/;
const isCountry = (r: string) => {
  const name = regionName(r) ?? r;
  return /^[A-Z]{3}$/.test(r) && !groups.test(r) && name !== r && !/\b(rest|other|and|union|world|region)\b/i.test(name);
};
/** Models report some variables in different units; the unit most of them use is kept. */
export function oneUnit(all: ResultRow[]): { rows: ResultRow[]; notes: string[] } {
  // "US$2010/t CO2" and "US$2010/tCO2" are one unit in two spellings.
  const spelled = new Map<string, string>();
  for (const r of all) if (!spelled.has(r.unit.replace(/\s+/g, ""))) spelled.set(r.unit.replace(/\s+/g, ""), r.unit);
  all = all.map((r) => ({ ...r, unit: spelled.get(r.unit.replace(/\s+/g, ""))! }));
  const byUnit = new Map<string, Set<string>>();
  for (const r of all) byUnit.set(r.unit, (byUnit.get(r.unit) ?? new Set()).add(r.modelName));
  if (byUnit.size < 2) return { rows: all, notes: [] };
  const [unit, kept] = [...byUnit].sort((a, b) => b[1].size - a[1].size)[0];
  const dropped = [...new Set(all.map((r) => r.modelName))].filter((m) => !kept.has(m)).map(modelLabel);
  return {
    rows: all.filter((r) => r.unit === unit),
    notes: dropped.length ? [`${dropped.join(", ")} ${dropped.length === 1 ? "reports" : "report"} this in another unit and ${dropped.length === 1 ? "is" : "are"} left out.`] : [],
  };
}
const euMembers = new Set("AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE".split(" "));
const mostPlaces = 10;
const counts = ["three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** "Top 10", "the five biggest emitters": how many places a ranking should show. */
export function howMany(text: string): number | undefined {
  const n = `(\\d{1,3}|${counts.join("|")})`;
  const said = new RegExp(`\\btop[- ]${n}\\b|\\b${n} (?:countries with the )?(?:biggest|largest|highest|lowest|smallest|top)\\b`, "i").exec(text);
  const word = (said?.[1] ?? said?.[2])?.toLowerCase();
  return word ? (counts.includes(word) ? counts.indexOf(word) + 3 : Number(word)) : undefined;
}
/**
 * The countries with the highest (or lowest) figure in one year: each country's median over its own
 * models, among the countries at least half of the models report. Where a study has one or two
 * models per country, a median is no help: then only the models that cover all of them count.
 * `beyond` names countries that would rank first by the few models that do report them.
 */
export function topPlaces(rows: ResultRow[], scenario: string, wanted: string, lowest: boolean, n: number, change?: { percent: boolean }): { rows: ResultRow[]; note: string; beyond?: string; standing: NonNullable<Found["standing"]> } {
  rows = rows.filter((r) => r.scenario === scenario);
  // Results come every few years: a year in between is read from the nearest one.
  const published = [...new Set(rows.flatMap((r) => Object.entries(r.years).filter(([, v]) => v !== null).map(([y]) => y)))];
  const year = published.includes(wanted) ? wanted : (published.sort((a, b) => Math.abs(Number(a) - Number(wanted)) - Math.abs(Number(b) - Number(wanted)))[0] ?? wanted);
  // One country can have two codes ("IND" and "India"); each model counts once.
  const at = new Map<string, Map<string, ResultRow>>();
  for (const r of rows) {
    if (typeof r.years[year] !== "number" || (change && (year === "2020" || typeof r.years["2020"] !== "number"))) continue;
    const place = at.get(regionLabel(r.region)) ?? new Map<string, ResultRow>();
    if (!place.has(r.modelName)) place.set(r.modelName, r);
    at.set(regionLabel(r.region), place);
  }
  const most = Math.max(0, ...[...at.values()].map((m) => m.size));
  const covered = [...at].filter(([, m]) => m.size * 2 >= most);
  const models = [...new Set(covered.flatMap(([, m]) => [...m.keys()]))];
  const shared = models.filter((m) => covered.every(([, of]) => of.has(m)));
  const same = most < 3 && shared.length > 0;
  const used = covered.map(([place, of]) => [place, [...of.values()].filter((r) => !same || shared.includes(r.modelName))] as const);
  const level = (list: ResultRow[], y: string) => median(list.map((r) => r.years[y]!));
  const by = (r: ResultRow) => (change ? (change.percent ? r.years[year]! / r.years["2020"]! - 1 : r.years[year]! - r.years["2020"]!) : r.years[year]!);
  const value = (list: ResultRow[]) => median(list.map(by));
  // From next to nothing any growth is a thousand percent.
  const large = Math.max(0, ...used.map(([, l]) => (change ? level(l, "2020") : 0)));
  const counted = change?.percent ? used.filter(([, l]) => l.every((r) => r.years["2020"]! > 0) && level(l, "2020") >= large * 0.01) : used;
  const order = counted.sort((a, b) => (lowest ? 1 : -1) * (value(a[1]) - value(b[1])));
  const ranked = order.slice(0, Math.max(3, Math.min(n, mostPlaces)));
  const few = Math.ceil(most / 2);
  // Countries that most models only report inside a larger region ("Germany" in the EU) can fill the
  // top of the list; then the models that tell the most countries apart decide, alone.
  const wide = [...new Set(rows.map((r) => r.modelName))].filter((m) => [...at.values()].filter((of) => of.has(m)).length * 2 >= at.size);
  if (most > 2 && wide.length && wide.length < most) {
    const lead = ranked[0] && value(ranked[0][1]);
    const ahead = [...at].filter(([, m]) => m.size * 2 < most && (lowest ? value([...m.values()]) < lead! : value([...m.values()]) > lead!)).length;
    if (ahead > 3) return topPlaces(rows.filter((r) => wide.includes(r.modelName)), scenario, wanted, lowest, n, change);
  }
  const first = ranked[0] && value(ranked[0][1]);
  const last = ranked.at(-1) && value(ranked.at(-1)![1]);
  const better = (a: number, b?: number) => b !== undefined && (lowest ? a < b : a > b);
  const out = [...at]
    .filter(([, m]) => m.size * 2 < most)
    .filter(() => !change?.percent)
    .map(([place, m]) => ({ place: /^(United|Netherlands|Philippines)/.test(place) ? `the ${place}` : place, v: value([...m.values()]) }))
    .sort((a, b) => (lowest ? 1 : -1) * (a.v - b.v));
  const and = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
  const above = out.filter((o) => better(o.v, first)).map((o) => o.place);
  const among = out.filter((o) => better(o.v, last) && !above.includes(o.place)).map((o) => o.place);
  return {
    rows: ranked.flatMap(([, list]) => list),
    standing: order.map(([place, list]): NonNullable<Found["standing"]>[number] => ({ region: list[0].region, place, value: value(list), year, change: Boolean(change) })).concat(
      [...at].filter(([, m]) => m.size * 2 < most).map(([place, m]) => ({ region: [...m.values()][0].region, place, value: value([...m.values()]), year, change: Boolean(change), only: [...m.keys()].map(modelLabel) })),
    ),
    note: `Ranked among the ${covered.length} countries ${most > 2 ? `that at least ${few} of the models report` : "this study reports separately"}.${among.length ? ` ${and(among.slice(0, 4))} would rank here too, but fewer models report ${among.length === 1 ? "it" : "them"}.` : ""}`,
    beyond: above.length ? `${above.length > 3 ? `${above.slice(0, 3).join(", ")} and ${above.length - 3} more` : and(above)} ${change ? `${above.length === 1 ? "changes" : "change"} more` : `${above.length === 1 ? "comes" : "come"} out ${lowest ? "lower" : "higher"}`} still, but fewer than ${few} models report ${above.length === 1 ? "it" : "them"}.` : undefined,
  };
}
/** Slips in the reading of a message that its own words put right. */
export function tidy(request: Request, text: string): Request {
  const isYear = (v: string) => /^(19|20|21)\d\d$/.test(v);
  const out = { ...request, topic: restore(request.topic, text), models: request.models.filter((m) => !isYear(m)) };
  if (!out.years.length) out.years = request.models.filter(isYear);
  // "Compare transport and industry": those are no scenarios.
  if (!/\bscenarios?\b/i.test(text)) out.scenarios = request.scenarios.filter((s) => !/^(the )?(transport\w*|industry|buildings?|power|electricity|agriculture|solar|wind|coal|gas|oil|nuclear|hydrogen|energy|gdp|population|methane|co2)( sector| emissions| power)?$/i.test(s.trim()));
  if (/\b(long[- ]term (targets?|strateg\w+)|ltts?)\b/i.test(text) && !out.scenarios.some((s) => /long|ltt|lts/i.test(s))) out.scenarios = ["long-term targets"];
  // "NDC pledges with long-term targets" is one scenario, not two.
  if (/\bpledges?,? (with|and|plus) (the )?long[- ]term (targets?|strateg\w+)\b/i.test(text) && !/\b(compare|versus|vs)\b/i.test(text)) out.scenarios = ["long-term targets"];
  // "Does E3ME expect …": a model that was read as a scenario.
  const isModel = (s: string) => /^(e3me|gcam|gemini(-e3)?|ices|muse|nemesis|tiam|eu-?times|aladin|prometheus|primes|globiom|open-prom|gem-e3)\b/i.test(s.trim());
  if (out.scenarios.some(isModel)) {
    out.models = [...new Set([...out.models, ...out.scenarios.filter(isModel)])];
    out.scenarios = out.scenarios.filter((s) => !isModel(s));
  }
  // Warming is a temperature, whatever else it has to do with.
  if (/\b(global|world'?s?|how much) (warming|temperatures?)\b|\bhow (warm|hot)\b/i.test(text) && !/\b(emissions?|emit\w*|co2|carbon|budget)\b/i.test(text) && /\bemissions?\b/i.test(out.topic)) out.topic = "global mean temperature";
  return out;
}

const defaultRegions = ["World", "EU"];
const maxSeries = 24;

/**
 * Everything a data question leaves open, decided by code: the study that has the variable for the
 * place (general studies first), the models and scenarios. Nothing is asked back; what was assumed
 * is returned, so the answer can say it and offer the alternatives.
 */
export async function findData(
  request: Request,
  text: string,
  api: Results,
  trace: Decision[],
  keep: { study?: string; previous?: Draft; /** Studies tried already, whose results stop too early. */ avoid?: string[] } = {},
): Promise<Found | Missing> {
  request = tidy(request, text);
  const catalogue = await catalogueOf(api);
  const gaps: Gap[] = [];
  const note = (subject: string, question: string, reason: string, choice?: string) =>
    trace.push({
      subject,
      question,
      reason,
      choice,
      options: choice ? [{ id: choice, label: choice }] : [],
      probabilities: {},
      ms: 0,
      source: "policy",
      outcome: "accepted",
    });
  /** What the results service said when a lookup failed. */
  let failed = "";
  const distinct = (d: Dimension, f: Filters) => api.distinct(d, f).catch((error: unknown): string[] => ((failed = error instanceof Error && /^The IAM PARIS/.test(error.message) ? error.message : "The IAM PARIS results service did not answer. Send the question again in a moment."), []));
  const loose = studiesNamed(text);
  // "Global steel production" shares words with a study title; that does not name the study.
  const outright = !loose.codes || namedFacets("project", text).length > 0 || /\b(stud(y|ies)|paper|report|dataset|workspace)\b/i.test(text) || norm(text).includes(norm(loose.name ?? "~"));
  const named = outright ? loose : {};
  let topics = splitTopics(request.topic || "CO2 emissions");
  if (topics.length < 2) topics = pairOf(text) ?? topics;
  const wantsEu = request.places.some((p) => euWords.test(norm(p)));
  // A specialised study's data is only used when the message names it; the multi-region ones follow.
  const wide = ["post-glasgow", "net-zero", "study-1", "ndcs-impacts", "eu_china_baseline", "covid-rec"];
  // A question about scenarios needs a study in which the same models ran more than one.
  const whichScenario = /\b(which|what|compare( the)?|both|all) (scenarios?|pathways?|polic(y|ies))\b/i.test(text) && !request.scenarios.length;
  const order = named.codes ? [...named.codes] : [
    ...new Set([
      ...(whichScenario ? ["world-headed"] : []),
      ...(keep.study ? [keep.study] : []),
      ...(wantsEu ? ["eu-headed", "world-headed"] : ["world-headed", "eu-headed"]),
      ...wide,
      ...workspaces.filter((w) => !/^demo/.test(w.code)).map((w) => w.code),
    ]),
  ];
  if (keep.avoid) for (const code of keep.avoid) if (order.includes(code)) order.splice(order.indexOf(code), 1);
  // A version or a scenario code decides where to look: the studies that have it come first.
  const typed = request.scenarios.filter(isTyped);
  const exact = request.models.filter(isExact);
  let holders = 0;
  if (!named.codes && (typed.length || exact.length)) {
    const held = await Promise.all(order.map(async (code) => {
      const [m, s] = await Promise.all([exact.length ? distinct("modelName", { workspace_code: [code] }) : [], typed.length ? distinct("scenario", { workspace_code: [code] }) : []]);
      return exact.filter((x) => modelNamed(x, m)).length + typed.filter((x) => scenarioFor(x, s, code)).length;
    }));
    const by = new Map(order.map((code, i) => [code, held[i]]));
    order.sort((a, b) => by.get(b)! - by.get(a)!);
    holders = held.filter(Boolean).length;
  }
  // "And in 2030?" after a ranking of countries asks for the same ranking.
  const goalBefore = keep.previous?.goal ?? "";
  const goesOn = !ranksPlaces.test(text) && ranksPlaces.test(goalBefore) && (keep.previous?.filters.region?.length ?? 0) > 2 && !request.places.some((p) => !euWords.test(norm(p))) && text.split(/\s+/).length <= 5 && /\b(in|by) \d{4}\b|\b(lowest|least|highest|most)\b/i.test(text);
  const ranking = (ranksPlaces.test(text) || goesOn) && !/\b(which|what) models?\b/i.test(text);
  const change = ranking ? changeAsked(goesOn ? goalBefore : text) : undefined;
  // "And in 2050?" after a share asks for the share.
  const shareOn = asksShare.test(goalBefore) && !asksShare.test(text) && text.split(/\s+/).length <= 5 && /\b(in|by) \d{4}\b|^(and |same |what about |how about )?(for|in)\b|^same\b/i.test(text);
  // "What share of global CO2 comes from China?": the world and China, not what China burns.
  const whole = ranking || !request.places.length ? undefined : wholeOf(withoutTitles(shareOn ? goalBefore : text));
  const members = whole ? request.places.filter((p) => !(whole === "EU" ? euWords : worldWords).test(norm(p))) : [];
  if (whole && members.length === 1) {
    if (/\bemissions?\b|\bco2\b/i.test(shareOn ? goalBefore : text) && !/\bemissions?\b/i.test(request.topic)) request = { ...request, topic: "CO2 emissions" };
    request = { ...request, places: [whole, members[0]], topic: request.topic.replace(/\b(global|world(wide)?|shares?( of)?)\b/gi, "").trim() || "CO2 emissions" };
    topics = splitTopics(request.topic);
  }
  const ofPlace = Boolean(whole && members.length === 1);
  const inEurope = wantsEu || /\b(eu|european|member states?)\b/i.test(goesOn ? goalBefore : text);
  const general = named.codes ? order : order.slice(0, Math.max(holders, (keep.study ? 1 : 0) + 2 + wide.length));

  type Option2 = { code: string; variables: string[]; regions: string[]; region: string[]; lacking: string[] };
  const look = async (code: string): Promise<Option2 | undefined> => {
    const available = await distinct("variable", { workspace_code: [code] });
    const mix = ranking || ofPlace ? undefined : (shareOf(shareOn ? goalBefore : text, request.topic, available) ?? mixOf(`${request.topic} ${text}`, available));
    const variables = mix ?? alike(topics.map((t) => resolveVariable(t, available, code)).filter((v): v is string => Boolean(v)), available, text);
    if (!variables.length || (!mix && variables.length < topics.length)) return undefined;
    const regions = await distinct("region", { workspace_code: [code], variable: [...new Set(variables)] });
    if (ranking) {
      const codes = regions.filter((r) => isCountry(r) && (!inEurope || euMembers.has(r)));
      const countries = [...codes, ...regions.filter((r) => !codes.includes(r) && codes.some((c) => regionLabel(c) === regionLabel(r)))];
      return countries.length > 2 ? { code, variables: [...new Set(variables)].slice(0, 1), regions, region: countries, lacking: [] } : undefined;
    }
    const wanted = request.places.map((p) => [p, regionFor(p, regions)] as const);
    const region = [...new Set(wanted.flatMap(([, r]) => (r ? [r] : [])))];
    if (!request.places.length) {
      const fallback = defaultRegions.map((r) => regionFor(r, regions)).find(Boolean) ?? regions[0];
      if (fallback) region.push(fallback);
    }
    return { code, variables: [...new Set(variables)], regions, region, lacking: wanted.filter(([, r]) => !r).map(([p]) => p) };
  };
  const pick = (options: (Option2 | undefined)[]) =>
    options.find((o) => o && o.region.length && !o.lacking.length) ?? undefined;
  let seen = await Promise.all(general.map(look));
  let best = pick(seen);
  // A model or scenario that is named decides between studies: one that has it goes first.
  if (best && !named.codes && (request.models.length || request.scenarios.length)) {
    const fits = seen.filter((o): o is Option2 => Boolean(o?.region.length && !o.lacking.length)).slice(0, Math.max(6, holders));
    const met = await Promise.all(
      fits.map(async (o) => {
        const base = { workspace_code: [o.code], variable: o.variables, region: o.region.flatMap((r) => twins(r, o.regions)) };
        const models = await distinct("modelName", base);
        const own = request.models.flatMap((m) => modelNamed(m, models, request.models) ?? []);
        // The scenarios of the named models, not those of the others in the study.
        const scenarios = await distinct("scenario", own.length ? { ...base, modelName: own } : base);
        return own.length * 1.01 + request.scenarios.filter((s) => scenarioFor(s, scenarios, o.code)).length;
      }),
    );
    const first = Math.max(0, fits.indexOf(best));
    const top = Math.max(...met);
    if (met[first] < top) best = fits[met.indexOf(top)];
  }
  if (!best && general.length < order.length) {
    seen = [...seen, ...(await Promise.all(order.slice(general.length).map(look)))];
    best = pick(seen);
  }
  // Of several codes for one place, the one most models report leads; others join when they add models.
  if (best && !ranking) {
    const { code, variables, regions } = best;
    const joined = await Promise.all(
      best.region.map(async (r) => {
        const codes = twins(r, regions);
        if (codes.length < 2) return [r];
        const held = await Promise.all(codes.map(async (c) => ({ c, models: await distinct("modelName", { workspace_code: [code], variable: variables, region: [c] }) })));
        const kept: typeof held = [];
        for (const h of held.sort((a, b) => b.models.length - a.models.length)) if (h.models.some((m) => !kept.some((k) => k.models.includes(m)))) kept.push(h);
        return kept.length ? kept.map((k) => k.c) : [r];
      }),
    );
    best.region = joined.flat();
  }
  // A lookup that failed must never read as "not published".
  if (!best && failed) throw new Error(failed);
  const notices: string[] = [];
  const euNote: string[] = [];
  if (!best) {
    // Several places, some of them published: answer for those and say which are missing.
    best = seen.filter((o): o is Option2 => Boolean(o?.region.length)).sort((a, b) => a.lacking.length - b.lacking.length)[0];
    if (best) gaps.push({ code: "place_not_kept", text: `${best.lacking.join(" and ")} ${best.lacking.length === 1 ? "is" : "are"} not in this data.` });
  }
  if (!best) {
    const withTopic = seen.find((o) => o?.regions.length);
    const place = request.places[0];
    if (!withTopic) return { kind: "missing", what: "topic", topic: request.topic, place };
    // The place is known elsewhere: what is published for it on the same subject?
    const family = withTopic.variables[0].split("|")[0];
    for (const code of order.slice(0, 10)) {
      const region = regionFor(place, await distinct("region", { workspace_code: [code] }));
      if (!region) continue;
      const variables = (await distinct("variable", { workspace_code: [code], region: [region] })).filter((v) => v.split("|")[0] === family);
      if (variables.length) {
        const variable = ["Emissions|CO2", "Emissions|CO2|Energy", "Final Energy", "Secondary Energy|Electricity"].find((v) => variables.includes(v)) ?? variables.sort((a, b) => a.length - b.length)[0];
        best = { code, variables: [variable], regions: [region], region: [region], lacking: [] };
        notices.push(`${request.topic} for ${place} ${/s$/.test(request.topic) ? "are" : "is"} not published here, so this shows the closest there is.`);
        note("variable", `No study has ${request.topic} for ${place}.`, "The closest variable of the same family that is published for the place is shown instead.", variable);
        break;
      }
    }
    if (!best) return { kind: "missing", what: "place", topic: request.topic, place, places: withTopic.regions };
  }
  const part = !notices.length && onlyPartOf(request.topic, best.variables[0]);
  if (part) notices.push(`There are no separate numbers for ${part}, so this covers the whole sector.`);
  // A use of energy that was asked for by name and is not what is shown.
  const use = /\b(hot water|water heating|space heating|cooling|lighting|cooking|appliances)\b/i.exec(`${request.topic} ${text}`)?.[1].toLowerCase();
  if (use && !notices.length && !best.variables.some((v) => new RegExp(use === "hot water" || use === "water heating" ? "water" : use.split(" ")[0].slice(0, 5), "i").test(v)))
    notices.push(`${upperFirst(use)} is not reported separately${request.places.length ? ` for ${request.places.join(" and ")}` : ""}, so this shows the total it is part of.`);
  // "The EU" can be 27 or 28 countries: models that report the other one are not mixed in.
  if (wantsEu && best.region.length === 1 && /^EU ?27/.test(best.region[0])) {
    const other = best.regions.find((r) => /^(EU ?28|EU27\+UK)$/.test(r));
    if (other) {
      const [own, more] = await Promise.all([best.region[0], other].map((r) => distinct("modelName", { workspace_code: [best.code], variable: best.variables, region: [r] })));
      const extra = more.filter((m) => !own.includes(m)).map(modelLabel);
      if (extra.length) euNote.push(`${extra.join(" and ")} ${extra.length === 1 ? "reports" : "report"} the EU with the United Kingdom, so ${extra.length === 1 ? "it is" : "they are"} not in this figure.`);
    }
  }
  if (failed) notices.push("Part of the results service did not answer, so another study may fit better.");
  const study = best.code;
  const assumed: Dimension[] = [];
  if (!named.codes || named.codes.length > 1) assumed.push("workspace_code");
  if (!request.places.length) assumed.push("region");
  note("study", "Which study answers this?", named.codes ? `Named in the message: ${named.name}.` : "The first study with this variable for this place, general studies first.", study);
  note("variable", `What does “${request.topic}” mean here?`, "Matched by its parts (what is measured, gas, fuel, sector) to a published variable.", best.variables.join(", "));

  const base: Filters = { workspace_code: [study], variable: best.variables, region: best.region };
  const [models, scenarios] = await Promise.all([distinct("modelName", base), distinct("scenario", base)]);
  if ((!models.length || !scenarios.length) && failed) throw new Error(failed);
  if (!models.length || !scenarios.length) return { kind: "missing", what: "rows", topic: request.topic, place: request.places[0] };

  const askedModels = request.models.map((m) => [m, modelFor(m, models, request.models)] as const);
  let modelName = [...new Set(askedModels.flatMap(([, m]) => (m ? [m] : [])))];
  let noModel = askedModels.filter(([, m]) => !m).map(([m]) => m);
  const where = request.places.length ? ` for ${request.places.map((p) => (/^(EU|World)$/.test(p) ? `the ${p === "EU" ? p : "world"}` : p)).join(" and ")}` : "";
  // A name nobody here goes by, or a version that is not there.
  const others = noModel.flatMap((m) => modelHits(m).flatMap((h) => h.others ?? []));
  const strangers = noModel.filter((m) => catalogue.models.length && (!isKnown(m) || modelHits(m).some((h) => h.others)));
  if (strangers.length) gaps.push({ code: "model_not_kept", text: `There is no model ${strangers.join(" or ")} here${others.length ? ` (published: ${[...new Set(others.map((m) => m.replace(/(?<=\d)_(?=\d)/g, ".")))].slice(0, 7).join(", ")})` : ""}${modelName.length ? "" : ", so these are the models that have results on this"}.` });
  noModel = noModel.filter((m) => !strangers.includes(m));
  if (noModel.length) gaps.push({ code: "model_not_kept", text: `${noModel.join(" and ")} ${noModel.length === 1 ? "has" : "have"} no results on ${lowerFirst(variableName(best.variables[0]))}${where}${named.codes?.length === 1 ? " in this study" : ""}${modelName.length ? "" : ", so these are from the models that do"}.` });
  if (!modelName.length) {
    modelName = models;
    assumed.push("modelName");
  }
  // "The post-Glasgow targets" named the study, not one of its scenarios.
  const phrases = request.scenarios.filter((s) => !(named.codes?.length === 1 && studiesNamed(s).codes?.[0] === named.codes[0]));
  const askedScenarios = phrases.map((s) => [s, scenarioFor(s, scenarios, study)] as const);
  let scenario = [...new Set(askedScenarios.flatMap(([, s]) => (s ? [s] : [])))];
  if (scenario.length && adds.test(text) && keep.previous?.filters.workspace_code?.[0] === study)
    scenario = [...new Set([...(keep.previous.filters.scenario ?? []).filter((s) => scenarios.includes(s)), ...scenario])];
  const noScenario = askedScenarios.filter(([, s]) => !s).map(([s]) => s);
  const headline = headlineScenarios(study, scenarios);
  const main = headline.length ? headline : scenarios.slice(0, 4);
  const unknown = noScenario.filter((s) => isTyped(s) && !codeIn(s, catalogue.scenarios));
  for (const s of unknown) {
    const near = codeHits(s, catalogue)[0]?.near ?? [];
    gaps.push({ code: "scenario_unknown", text: `There is no scenario ${s} in these results${near.length ? `; the nearest ${near.length === 1 ? "is" : "are"} ${near.join(" and ")}` : ""}.` });
  }
  const lost = noScenario.filter((s) => !unknown.includes(s));
  if (lost.length) gaps.push({ code: "scenario_not_kept", text: named.codes || !lost.every(isTyped) ? `This study has no “${lost.join("” or “")}” scenario for this${scenario.length ? "" : ", so its main ones are shown"}.` : `No study has ${lowerFirst(variableName(best.variables[0]))}${where} under ${lost.join(" or ")}${scenario.length ? "" : ", so other scenarios are shown"}.` });
  if (!scenario.length) {
    scenario = main;
    assumed.push("scenario");
  } else if (request.ask === "compare" && !typed.length && scenario.length === 1 && request.places.length < 2 && modelName.length > 1 && topics.length < 2 && /\bscenario|polic|pledge|ndc/i.test(text)) {
    scenario = [...new Set([...scenario, ...main])].slice(0, 3);
  }
  // Several places or several variables already make several lines: one scenario is enough.
  const placesShown = new Set(best.region.map(regionLabel)).size;
  if (assumed.includes("scenario") && (placesShown > 1 || best.variables.length > 1)) scenario = scenario.slice(0, 1);

  // Some studies publish each scenario twice, as run and "|Harmonized" to one starting point, and
  // not every model has both. The version that more of the wanted models have is used.
  const harmonized = scenario.map((s) => typed.some((t) => codeIn(t, [s])) ? s : [`${s}|Harmonized`, `${s.replace(/LTT$/, "LTS")}|Harmonized`].find((h) => scenarios.includes(h)) ?? s);
  const both = harmonized.some((h, i) => h !== scenario[i]);
  let loaded = await api.rows({ ...base, modelName, scenario: both ? [...new Set([...scenario, ...harmonized])] : scenario });
  if (both) {
    const holds = (list: string[]) => new Set(loaded.filter((r) => list.includes(r.scenario)).map((r) => r.modelName)).size;
    if (holds(harmonized) > holds(scenario)) scenario = [...new Set(harmonized)];
    loaded = loaded.filter((r) => scenario.includes(r.scenario));
  }
  // The usual scenarios may be ones this model did not run: then the ones it did run.
  if (!loaded.some((r) => Object.values(r.years).some((v) => v !== null)) && assumed.includes("scenario")) {
    const any = (await api.rows({ ...base, modelName, scenario: scenarios })).filter((r) => Object.values(r.years).some((v) => v !== null));
    if (any.length) {
      scenario = [...new Set(any.map((r) => r.scenario))].slice(0, 2);
      loaded = any.filter((r) => scenario.includes(r.scenario));
    }
  }
  // The named model did not run the named scenario: the model stays, and that is said.
  if (!loaded.some((r) => Object.values(r.years).some((v) => v !== null)) && !assumed.includes("scenario") && !assumed.includes("modelName")) {
    const any = (await api.rows({ ...base, modelName, scenario: scenarios })).filter((r) => Object.values(r.years).some((v) => v !== null));
    if (any.length) {
      const ran = [...new Set(any.map((r) => r.scenario))];
      gaps.push({ code: "scenario_not_kept", text: `${modelName.map(modelLabel).join(" and ")} did not report this${where} under ${scenario.map((s) => (typed.includes(s) ? s : lowerFirst(scenarioLabel(s) ?? s))).join(" or ")}, so ${modelName.length === 1 ? "its" : "their"} other scenarios are shown.` });
      scenario = (main.some((s) => ran.includes(s)) ? main.filter((s) => ran.includes(s)) : ran).slice(0, 2);
      loaded = any.filter((r) => scenario.includes(r.scenario));
      assumed.push("scenario");
    }
  }
  // Two things in two units cannot share a chart: the first is shown, the others are told.
  if (best.variables.length > 1) {
    const parts = best.variables.map((v) => ({ v, rows: oneUnit(loaded.filter((r) => r.variable === v)).rows })).filter((p) => p.rows.length);
    const apart = parts.filter((p) => p.rows[0].unit !== parts[0].rows[0].unit);
    for (const p of apart) {
      const seen = p.rows.filter((r) => r.scenario === scenario[0] || (!p.rows.some((x) => x.scenario === scenario[0]) && r.scenario === p.rows[0].scenario));
      const pick = (d: "region" | "modelName" | "scenario") => [...new Set(seen.map((r) => r[d]))];
      const plan = buildPlan({ filters: { workspace_code: [study], variable: [p.v], region: pick("region"), modelName: pick("modelName"), scenario: pick("scenario") }, years: [], goal: text }, seen);
      const told = composeInsight({ plan, ask: request.years.length === 1 ? "value" : "trend", question: text, assumed: ["modelName", "scenario"], years: request.years });
      notices.push(`${told.headline.replace(/, (but models differ widely)/, "; $1")} It is measured in another unit, so the chart shows ${lowerFirst(variableName(parts[0].v))} only.`);
    }
    if (apart.length) {
      const gone = apart.map((p) => p.v);
      best.variables = best.variables.filter((v) => !gone.includes(v));
      loaded = loaded.filter((r) => !gone.includes(r.variable));
    }
  }
  // Land-use emissions of exactly 0 in every year mean the model has no land in it.
  const landless = [...new Set(loaded.map((r) => r.modelName))].filter((m) => loaded.every((r) => r.modelName !== m || (/AFOLU|^Land Cover/.test(r.variable) && Object.values(r.years).every((v) => Math.abs(v ?? 0) < 0.01))));
  if (landless.length && loaded.some((r) => !landless.includes(r.modelName))) {
    loaded = loaded.filter((r) => !landless.includes(r.modelName));
    euNote.push(`${landless.map(modelLabel).join(" and ")} ${landless.length === 1 ? "reports" : "report"} 0 in every year, which means land use is not modelled there, and ${landless.length === 1 ? "is" : "are"} left out.`);
  }
  const same = oneUnit(loaded);
  let { rows } = same;
  const notes = [...euNote, ...same.notes];
  let standing: Found["standing"];
  if (ranking) {
    const top = topPlaces(rows, scenario[0], request.years.length === 1 ? request.years[0] : "2050", change ? change.down : request.ask === "lowest" || (goesOn && !/\b(highest|most)\b/i.test(text) && /\b(lowest|least|smallest)\b/i.test(`${goalBefore} ${text}`)), howMany(text) ?? 6, change);
    rows = top.rows;
    standing = top.standing;
    best.region = [...new Set(rows.map((r) => r.region))];
    notes.push(top.note);
    const places = new Set(rows.map((r) => regionLabel(r.region))).size;
    if (places < (howMany(text) ?? 0)) notes.push(`You asked for ${howMany(text)} countries; ${places === mostPlaces ? `a ranking here shows ${places} at most` : `this study can rank only ${places}`}.`);
    if (top.beyond) notices.push(top.beyond);
  }
  if (modelName.length * scenario.length > maxSeries && assumed.includes("scenario")) scenario = scenario.slice(0, 1);
  rows = rows.filter((r) => scenario.includes(r.scenario) && Object.values(r.years).some((v) => v !== null));
  const present = (d: "modelName" | "scenario" | "region" | "variable", list: string[]) => list.filter((v) => rows.some((r) => r[d] === v));
  const filters: Filters = {
    ...base,
    variable: present("variable", best.variables),
    region: present("region", best.region),
    modelName: present("modelName", modelName),
    scenario: present("scenario", scenario),
  };
  if (!rows.length) return { kind: "missing", what: "rows", topic: request.topic, place: request.places[0] };
  const absent = askedModels.filter(([, m]) => m && !filters.modelName!.includes(m)).map(([m]) => m);
  if (absent.length) gaps.push({ code: "model_not_kept", text: `${absent.join(" and ")} ${absent.length === 1 ? "has" : "have"} no results for ${assumed.includes("scenario") ? "these scenarios" : `${scenario.map((s) => (typed.includes(s) ? s : lowerFirst(scenarioLabel(s) ?? s))).join(" and ")} here`}.` });
  // A year this study does not reach: another one may.
  const last = Math.max(...rows.flatMap((r) => Object.entries(r.years).filter(([, v]) => v !== null).map(([y]) => Number(y))));
  if (!named.codes && request.years.length && request.years.length < 3 && request.years.some((y) => Number(y) > last) && (keep.avoid?.length ?? 0) < 4) {
    const other = await findData(request, text, api, [], { previous: keep.previous, avoid: [...(keep.avoid ?? []), study] });
    if (other.kind === "found" && (other.gaps?.length ?? 0) <= gaps.length && other.plan.filters.variable?.[0] === filters.variable?.[0] && other.plan.rows.some((r) => request.years.every((y) => Object.entries(r.years).some(([x, v]) => v !== null && Number(x) >= Number(y))))) {
      note("study", "Which study reaches the year that was asked?", `The results of ${study} stop at ${last}.`, other.plan.filters.workspace_code?.[0]);
      return other;
    }
  }
  // The same name in other studies, for this very question.
  const namesakes = await Promise.all(
    request.models.filter((m) => !isExact(m) && !request.models.some((x) => x !== m && modelNamed(m, [x]))).flatMap((said) => { const used = modelNamed(said, filters.modelName!); return used ? [{ said, used }] : []; }).map(async ({ said, used }) => {
      const lists = await Promise.all(seen.filter((o): o is Option2 => Boolean(o?.region.length && !o.lacking.length && o.variables[0] === filters.variable?.[0])).map((o) => distinct("modelName", { workspace_code: [o.code], variable: o.variables, region: o.region })));
      return { said, used, others: [...new Set(lists.flat())].filter((m) => m !== used && modelNamed(said, [m])) };
    }),
  );
  const draft: Draft = { filters, years: request.years, goal: goesOn || shareOn ? goalBefore : text, assumed };
  // The plan keeps the whole path; the answer decides which years it talks about.
  const plan = buildPlan({ ...draft, years: [] }, rows);
  goalOf.set(plan, draft.goal);
  const near = ["World", "EU", "CHN", "USA", "IND", "DEU", "FRA", "ESP", "GRC"].filter((r) => best.regions.includes(r));
  return {
    kind: "found",
    draft,
    plan,
    standing,
    assumed,
    notices,
    gaps,
    namesakes,
    notes,
    alternatives: {
      region: [...new Set([...near, ...(best.region.some((r) => inEu(norm(regionName(r) ?? r))) ? ["EU"] : [])])].filter((r) => best.regions.includes(r)).slice(0, 8),
      modelName: models,
      scenario: [...new Set([...headline, ...scenarios])].filter((s) => scenarioLabel(s) || !headline.length).slice(0, 8),
    },
  };
}
