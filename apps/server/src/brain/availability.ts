import type { Block, Conversation, Filters, Followup, Reply, ResultRow } from "../shared/types.ts";
import { variableDescription, workspaces } from "../tools/catalog.ts";
import type { Results } from "../tools/results.ts";
import { studies } from "../tools/studies.ts";
import { studiesNamed } from "./data.ts";
import { lowerFirst, scenarioMeaning, scenarioName, variableName } from "./names.ts";
import { codesOf, flat, labelOf, namedPlaces, placeLabels, replacedPlaces, titlesIn } from "./places.ts";
import { catalogueOf, codeHits, leftOut, modelHits, readScope, without } from "./scope.ts";
import { modelsNamed, placesIn, unknownPlace, yearsIn } from "./understand.ts";
import { candidatePaths, resolveVariable, splitTopics } from "./variables.ts";

/**
 * "Which models have data for Greece?": what the results hold for a scope, read from the live
 * catalogue over all studies and never from the pages. No model is asked. A name that matches
 * nothing is reported, and an empty answer names the nearest scope that has data. The recognition
 * of such questions and the rule that no word is dropped follow the colleague's
 * turn/natural-discovery.ts and turn/catalogue.ts; the search over all studies is new.
 */
export type Target = "modelName" | "scenario" | "region" | "variable" | "workspace_code" | "year";
/** The scope of the last such answer, kept for "which scenarios?" and "and for Spain?". */
export type Held = NonNullable<NonNullable<Conversation["last"]>["available"]>;
export type Available = {
  reply: Omit<Reply, "trace">;
  /** What to remember: nothing when the names did not lead to a scope. */
  held?: Held;
  topic: string;
  places: string[];
  models: string[];
  study?: string;
};
type Asked = {
  target: Target;
  /** A list, a yes or no, the last (or first) year, or whether the results go past a year. */
  form: "list" | "whether" | "last" | "first" | "beyond";
  /** How many were asked for ("under more than one scenario"). */
  several?: boolean;
};

const nouns: [RegExp, Target][] = [
  [/^models?$/i, "modelName"],
  [/^(scenarios?|pathways?)$/i, "scenario"],
  [/^(regions?|countr(y|ies)|places?)$/i, "region"],
  [/^(variables?|indicators?)$/i, "variable"],
  [/^(stud(y|ies)|workspaces?|projects?)$/i, "workspace_code"],
  [/^(years?|time periods?)$/i, "year"],
];
const noun = "models?|scenarios?|pathways?|regions?|countr(?:y|ies)|places|variables?|indicators?|stud(?:y|ies)|workspaces?|years?|time periods?";
const targetOf = (word: string) => nouns.find(([p]) => p.test(word))![1];
const words: Record<Target, [string, string]> = {
  modelName: ["model", "models"], scenario: ["scenario", "scenarios"], region: ["place", "places"],
  variable: ["variable", "variables"], workspace_code: ["study", "studies"], year: ["year", "years"],
};
const listed = new RegExp(`(?:^|[,:;]\\s*|\\b(?:and|so|ok|okay|now|please|then|tell me|know)\\s+)(?:(?:for|in|from)\\s+)?(?:which|what|how many|list(?:\\s+(?:all|me))?(?:\\s+the)?|show(?:\\s+me)?(?:\\s+(?:all|the))*)\\s+(?:(?:available|published|different|other)\\s+)?((?:(?!(?:in|for|of|and|then|does|do|is|are|about)\\b)[\\p{L}\\d|-]+\\s+){0,3}?)(${noun})\\b(?!\\s+(?:of|page|pages|comparison)\\b)`, "iu");
/** A word that asks for what is held, not for what something is about. */
const held = /\b(data|results?|values|numbers|observations|series|available|availability|published|publish(?:es)?|reports?|reported|reporting|provides?)\b/i;
const loosely = /\b(have|has|having|with|includ\w*|contain\w*|cover\w*|look at|handle|represent|exists?|do|for|on|about|model)\b/i;
/** Questions about the numbers themselves, or for advice. */
const otherwise = /\b(highest|lowest|most|least|largest|smallest|biggest|best|worst|above|below|exceeds?|fewer|compare\w*|versus|vs|agree\w*|disagree\w*|differ\w*|increase\w*|decrease\w*|grows?|growth|declines?|fall\w*|rise\w*|reach(?:es)?|peak\w*|negative|why|how much|how do(?:es)?|should|recommend\w*|relevant|useful|open[- ]source|develop\w*|cite|download|upload|mean(?:s|ing)?|assum\w*|better|reliable|trust|important|main|find|found|used|took part)\b/i;
const pages = /\b(sdgs?|page|website|publications?|papers?|tools?|apps?)\b/i;
const refers = /\b(this|that|it|these|those|them|same|here)\b/i;

const blankOf = (text: string, spans: { start: number; end: number }[]) => spans.reduce((t, s) => t.slice(0, s.start) + " ".repeat(s.end - s.start) + t.slice(s.end), text);
/** What the question asks for, or nothing when it is not about what the results hold. */
export function availabilityAsked(text: string): Asked | undefined {
  if (text.length > 400 || /[\r\n]/.test(text)) return undefined;
  const titles = titlesIn(text);
  // The words of a study's title ask nothing ("Where is the world headed?").
  const t = blankOf(text, titles).replace(/\s+/g, " ").replace(/^\W*(?:in|for|from|under|within)\W+(?:the\s+)?(?:study|paper|workspace)?\W*/i, titles.length ? "" : "$&").trim();
  if (pages.test(t) || /^\W*(?:and |so )?(?:why|how come)\b/i.test(t)) return undefined;
  const place = placesIn(t).length > 0;
  const strong = held.test(t) || /\b(?:catalogue|database|iam ?paris|you)\b.*\b(?:contain|have|hold|include)\w*\b/i.test(t);
  const quantity = candidatePaths(t).length > 0 || /\p{L}\|\p{L}/u.test(t);
  const model = modelHits(t).length > 0 || modelsNamed(t).length > 0;
  if (strong && /\b(?:latest|last|final|most recent)\b[^?]*\byear\b|\b(?:until|till|up to|to) (?:which|what) year\b|\bhow far (?:do|does|into)\b/i.test(t)) return { target: "year", form: "last" };
  if (strong && /\b(?:earliest|first)\b[^?]*\byear\b|\bfrom (?:which|what) year\b/i.test(t)) return { target: "year", form: "first" };
  if (strong && /^\W*(?:and |so )?(?:do|does|is|are)\b/i.test(t) && /\b(?:go|run|extend|reach|continue|available|stop|end)\w*\b.{0,20}\b(?:beyond|past|after|until|till|up to|to|before|in)\s+(?:the year )?(?:20|21|22)\d\d\b/i.test(t)) return { target: "year", form: "beyond" };
  if (otherwise.test(t)) return undefined;
  const list = listed.exec(t);
  if (list) {
    const target = targetOf(list[2]);
    // "Which emissions variables": the word before the noun is the subject.
    const own = strong || (list[1].trim() !== "" && target === "variable");
    if (target === "workspace_code") {
      // "Which studies cover steel?" looks for a subject; "which studies does X have?" for a project.
      if (/\b(?:does|do)\b(?!.*\b(?:data|values|results|numbers)\b)/i.test(t) || /\b(?:cover\w*|about|on|look at|deal)\b/i.test(t) && !/\b(?:data|results?|values|numbers)\b/i.test(t)) return undefined;
      return (strong && (place || quantity || model || refers.test(t))) || (place && /\b(?:have|has|with|includ\w*|contain\w*)\b/i.test(t)) ? { target, form: "list" } : undefined;
    }
    if (own && (place || quantity || model || refers.test(t) || target === "variable")) return { target, form: "list" };
    // "Which countries does DLR_LEV cover?": one record of the results is named, so they can tell.
    if (target === "region" && modelHits(t).some((h) => h.exact || (h.ids.length === 1 && h.ids[0] === h.said))) return { target, form: "list" };
    // "What regions does it cover?" about a model is on its page.
    return place && loosely.test(t) && (target === "modelName" || quantity || model) ? { target, form: "list" } : undefined;
  }
  // "What data do you have for Greece?", "what data is available for model 42?", "do you have any data on Spain?"
  if (/^\W*(?:and |so )?(?:(?:what|which|any) (?:data|results|numbers)|what (?:is|are) (?:available|published|reported)|(?:do you have|have you got|is there|are there) (?:any |some |all )?(?:data|results|numbers|values))\b/i.test(t) && (place || model || quantity))
    return quantity ? { target: "workspace_code", form: "whether" } : { target: "variable", form: "list" };
  // "Do you have research on cities and rooftop solar?" looks for something to read.
  if (/\b(?:research|stud(?:y|ies)|work|analys[ie]s|stor(?:y|ies)|reading|anything|something)\b(?: \w+)? (?:on|about|into)\b/i.test(t) && !/\b(?:data|results?|values|numbers|series)\b/i.test(t)) return undefined;
  if (/^\W*(?:and |so |but )?(?:do|does|is|are|has|have|can)\b/i.test(t)) {
    const about = new RegExp(`\\b(${noun})\\b`, "i").exec(t)?.[1];
    const target: Target = about && /scenario|pathway/i.test(about) ? "scenario" : model ? "workspace_code" : "modelName";
    const several = /\b(?:more than one|several|multiple|different|two or more)\b/i.test(t);
    if (/\b(?:do|does)\b.*\b(?:have|has|hold|report|reports|provide|provides|publish|contain|contains|include|includes|cover|covers)\b/i.test(t) && !/\bthe (?:report|stud(?:y|ies)|paper)s?\b/i.test(t) && (strong || (place && model)) && (place || quantity)) return { target, form: "whether", several };
    if (/\b(?:available|published|reported|included|covered)\W*(?:here|on the (?:site|platform)|in (?:the )?(?:data|results))?\W*$/i.test(t) && (place || quantity || model) && t.split(/\s+/).length < 14) return { target: "workspace_code", form: "whether" };
  }
  return undefined;
}

const functionWords = new Set(
  ("which what list show me the a an is are was were do does did has have having with for in of on at to from by and or also now so ok okay then please can i you we use get see find tell any some all got numbers until till since before after up starting how many much far far into as that this it these those same " +
    "data dataset datasets value values result results observation observations series available availability report reports reported reporting provide provides provided cover covers covered coverage include includes included contain contains contained exist exists there published publish publishes handle represent look looks looking " +
    "model models scenario scenarios pathway pathways region regions country countries place places variable variables indicator indicators year years time period periods study studies workspace workspaces paper dataset project projects " +
    "scope selection query analysis between through across within projections catalogue catalog site platform iam paris here one two more than several multiple different under latest last final first earliest recent go goes run runs extend extends continue beyond past end ends stop stops still yet both each every other per not no published total level levels kind kinds type types about use used using consumption demand production output amount annual yearly global national " +
    "available called named sector sectors s t instead rather").split(" "),
);
const carriers = /\b(hydrogen|solar|wind|nuclear|coal|oil|gas|biomass|bioenergy|hydro|geothermal|steel|cement|ammonia|plastics?|electricity)\b/gi;
const measured = /\b(primary|final|secondary|use|used|demand|consum\w*|production|produc\w*|output|generat\w*|capacity|emissions?|prices?|costs?|invest\w*|trade|imports?|exports?|supply|power|share|energy|jobs|employment)\b/i;
const ownWords: Record<string, RegExp> = { biomass: /biomass|bioenergy|biofuel/i, bioenergy: /biomass|bioenergy|biofuel/i, plastic: /plastic/i, plastics: /plastic/i };

/** Names that hold commas themselves are parted by semicolons. */
const comma = (list: string[]) => list.join(list.some((x) => x.includes(", ")) ? "; " : ", ");
const and = (list: string[]) => (list.length < 2 ? (list[0] ?? "") : `${comma(list.slice(0, -1))} and ${list.at(-1)}`);
const unique = <T>(list: T[]) => [...new Set(list)];
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const count = (n: number, [one, many]: [string, string]) => `${n} ${n === 1 ? one : many}`;
const say = (label: string, text = label): Followup => ({ label, text });
const titleOf = (code: string) => workspaces.find((w) => w.code === code)?.title ?? code;
const placeSaid = (label: string) => (label === "World" ? "the world" : /^EU(27|28)?$/.test(label) ? `the ${label}` : label);
/** A model as its study names it, with its version, without the underscores of the source. */
export const versionOf = (name: string) => (/^\d+$/.test(name) ? `Model “${name}”` : name.trim().replace(/(?<=\d)_(?=\d)/g, ".").replace(/_/g, " "));
/** Studies anyone can open: not the demonstration, and not rows without a study. */
const catalogue = workspaces.map((w) => w.code).filter((c) => !/^demo/.test(c));
const mainTotals = ["Final Energy", "Primary Energy", "Emissions|CO2", "Secondary Energy|Electricity", "Population", "GDP|PPP"];

type Read = {
  filters: Filters;
  /** What the variable filter stands for, in words. */
  topic?: string;
  places: string[];
  models: string[];
  scenario?: string;
  study?: string;
  /** Places that no study has, models that do not exist here, and words that match nothing. */
  noPlace: string[];
  noModel: string[];
  unmatched: string[];
  /** Other paths the same words can mean, when the first has no data for the scope. */
  others: string[];
  note?: string;
};

/** Match every name in the question with what the results hold. */
async function readNames(text: string, target: Target, api: Results, open?: string): Promise<Read> {
  const names = await catalogueOf(api);
  const out: Read = { filters: {}, places: [], models: [], noPlace: [], noModel: [], unmatched: [], others: [] };
  let rest = text;
  const take = (spans: { start: number; end: number }[]) => (rest = blankOf(rest, spans));

  const named = studiesNamed(text);
  const titles = titlesIn(text);
  const outright = named.codes && (/\b(stud(y|ies)|workspace|dataset|project)\b/i.test(text.replace(/\b(which|what|how many|list|all) (?:\w+ ){0,3}?stud(y|ies)\b/gi, " ")) || flat(text).includes(flat(named.name ?? "~")) || named.codes.some((c) => text.toLowerCase().includes(c)));
  if (outright) {
    out.filters.workspace_code = named.codes!.filter((c) => catalogue.includes(c));
    out.study = named.name;
  } else if (open && /\b(this|the) study\b|\bhere\b/i.test(text)) {
    out.filters.workspace_code = [open];
    out.study = titleOf(open);
  }

  const codes = codeHits(rest, names);
  const models = modelHits(rest, names).filter((h) => !codes.some((c) => c.start <= h.start && h.end <= c.end));
  take(models);
  const ids = unique(models.flatMap((h) => h.ids));
  out.models = unique(models.map((h) => h.said));
  if (ids.length) out.filters.modelName = ids;
  for (const h of models) if (!h.ids.length) out.noModel.push(h.said);
  if (titles.length) take(titles);
  if (outright && named.name) {
    const own = new Set([...flat(named.name).split(" "), ...named.codes!.flatMap((c) => c.split(/[-_]/))]);
    if (named.codes!.length === 1) rest = rest.replace(/[\p{L}\d]+(?=(?:\W+[\p{L}\d]+){0,4}\W+(?:study|workspace|project)\b)/giu, (w) => (own.has(w.toLowerCase()) ? " ".repeat(w.length) : w));
    else rest = rest.replace(/[\p{L}\d]+/gu, (w) => (own.has(w.toLowerCase()) ? " ".repeat(w.length) : w));
  }

  if (codes.length) {
    take(codes);
    const known = codes.flatMap((h) => h.ids);
    if (known.length) [out.filters.scenario, out.scenario] = [known, known.join(" and ")];
    out.unmatched.push(...codes.filter((h) => !h.ids.length).map((h) => h.said));
  }
  if (target !== "scenario")
    for (const [pattern, fits, said] of [
      [/\b(?:the )?(?:long[- ]term (?:targets?|strateg\w+)|ltts?)\b/i, /long-term/i, "long-term targets"],
      [/\b(?:the )?(?:current|existing)[- ]polic(?:y|ies)\b/i, /^current policies/i, "current policies"],
      [/\b(?:the )?(?:ndcs?(?: pledges?)?|(?:climate )?pledges)\b/i, /^NDC/, "NDC pledges"],
      [/\b(?:the )?baselines?\b/i, /baseline/i, "the baseline"],
    ] as const) {
      const hit = pattern.exec(rest);
      if (!hit || out.filters.scenario) continue;
      out.filters.scenario = names.scenarios.filter((s) => fits.test(scenarioName(s)));
      out.scenario = said;
      take([{ start: hit.index, end: hit.index + hit[0].length }]);
    }

  const gone = replacedPlaces(rest);
  const places = namedPlaces(rest).filter((p) => !gone.includes(p.label));
  const regions = await api.distinct("region", {});
  for (const place of unique(places.map((p) => p.label))) {
    const own = codesOf(place, regions);
    if (own.length) {
      out.places.push(place);
      out.filters.region = unique([...(out.filters.region ?? []), ...own]);
    } else out.noPlace.push(place);
  }
  const beside = placesIn(rest).filter((p) => !places.some((x) => x.label === p) && !gone.includes(p));
  const strange = places.length ? undefined : unknownPlace(rest);
  out.noPlace.push(...beside, ...(strange ? [strange] : []));
  take(namedPlaces(rest));
  for (const p of [...beside, ...(strange ? [strange] : [])]) rest = rest.replace(p, " ".repeat(p.length));

  const within = { workspace_code: out.filters.workspace_code ?? catalogue };
  const all = await api.distinct("variable", within);
  const spare = rest.replace(/\b(19|20|21)\d\d\b/g, (y) => " ".repeat(y.length));
  const literal = all.filter((v) => v.includes("|") && spare.toLowerCase().includes(v.toLowerCase())).sort((a, b) => b.length - a.length)[0];
  const plainWords = (s: string) => (s.match(/[\p{L}\d]+(?:-[\p{L}\d]+)*/gu) ?? []);
  const asked = plainWords(spare).filter((w) => !functionWords.has(w.toLowerCase()) || measured.test(w)).join(" ");
  const carried = unique((asked.match(carriers) ?? []).map((w) => w.toLowerCase()));
  let used = (_: string) => false;
  if (literal) {
    out.filters.variable = [literal];
    out.topic = variableName(literal);
    used = (w) => literal.toLowerCase().includes(w);
  } else if (target === "variable") {
    // A subject narrows the list: "which emissions variables".
    const subject = plainWords(spare).filter((w) => !functionWords.has(w.toLowerCase()));
    const like = subject.map((w) => ({ w, on: ownWords[w.toLowerCase()] ?? new RegExp(`(?<![\\p{L}])${w.replace(/[^\p{L}\d-]/gu, "").replace(/(ies|es|s)$/i, "")}`, "iu") })).map((x) => ({ ...x, hits: new Set(all.filter((v) => x.on.test(v))) }));
    const good = like.filter((x) => x.hits.size);
    if (good.length) {
      const both = all.filter((v) => good.every((x) => x.hits.has(v)));
      if (both.length) [out.filters.variable, out.topic] = [both, good.map((x) => x.w).join(" ")];
    }
    used = (w) => good.some((x) => x.w.toLowerCase() === w);
  } else if (carried.length && !carried.includes("electricity") && !measured.test(asked)) {
    // "Hydrogen data": anything the results say of it.
    const on = carried.map((w) => ownWords[w] ?? new RegExp(`\\b${w}`, "i"));
    out.filters.variable = all.filter((v) => on.some((p) => p.test(v)));
    out.topic = and(carried);
    used = (w) => carried.includes(w);
  } else if (asked) {
    const topics = splitTopics(asked);
    const found = topics.map((t) => ({ t, paths: candidatePaths(t).filter((v) => all.includes(v)) }));
    if (found.every((f) => f.paths.length)) {
      out.filters.variable = unique(found.map((f) => f.paths[0]));
      if (found.length === 1) out.others = found[0].paths.slice(1);
    } else {
      // "Heat pumps" stands in many names: all of them count, not the one that is nearest.
      const said = plainWords(asked).map((w) => new RegExp(`(?<!\\p{L})${w.replace(/(?<=\p{L}{3})s$/iu, "")}`, "iu"));
      const holding = all.filter((v) => said.every((p) => p.test(v)));
      const one = resolveVariable(asked, all);
      if (holding.length > 1 && (!one || variableName(one).toLowerCase() !== asked.toLowerCase())) [out.filters.variable, out.topic] = [holding, asked];
      else if (one) out.filters.variable = [one];
    }
    const chosen = out.filters.variable;
    if (chosen) {
      out.topic ??= unique(chosen.map(variableName)).join(" and ");
      const first = candidatePaths(asked)[0];
      used = (w) => chosen.some((v) => v.toLowerCase().replace(/[^a-z\d]+/g, " ").split(" ").some((x) => x === w || (w.length > 3 && x.startsWith(w.slice(0, Math.max(4, w.length - 2)))))) || candidatePaths(w).length > 0 || candidatePaths(asked.replace(new RegExp(`(?<![\\p{L}])${w}(?![\\p{L}])`, "giu"), " "))[0] !== first || out.topic!.toLowerCase().includes(w);
    }
  }
  const left = plainWords(spare).filter((w) => {
    const low = w.toLowerCase();
    return !functionWords.has(low) && !measured.test(low) && !low.split("-").every((x) => functionWords.has(x) || measured.test(x) || used(x)) && !used(low);
  });
  // "Does WITCH report …", "from the HELIOS model": a name in the place of a model.
  for (const w of left) {
    const at = new RegExp(`(?<![\\p{L}\\d-])${w}(?![\\p{L}\\d-])`, "u").exec(text);
    const name = /^\p{Lu}[\p{Lu}\d-]{2,}$/u.test(w) || (at && /\b(?:from|by|does|models?)\s+(?:the\s+)?$/i.test(text.slice(0, at.index)) && /^\p{Lu}/u.test(w)) || (at && /^\s+model\b/i.test(text.slice(at.index + w.length)));
    (name ? out.noModel : out.unmatched).push(w);
  }
  if (out.unmatched.length > 1) out.unmatched = [left.filter((w) => !out.noModel.includes(w)).length === out.unmatched.length ? out.unmatched.join(" ") : and(out.unmatched)];
  return out;
}

type Per = { study: string; values: string[]; years: string[] };
/** Whether a row has a value; a zero is one. */
const reported = (row: ResultRow) => Object.keys(row.years).filter((y) => typeof row.years[y] === "number");
/** The values of one dimension, study by study. For a narrow scope only series with values count. */
async function look(target: Target, filters: Filters, api: Results): Promise<Per[]> {
  const base = { ...filters, workspace_code: (filters.workspace_code ?? catalogue).filter((c) => catalogue.includes(c)) };
  const codes = (await api.distinct("workspace_code", base)).filter((c) => base.workspace_code.includes(c));
  const narrow = (filters.variable?.length ?? 99) <= 6 && Boolean(filters.region || filters.modelName);
  const per = await Promise.all(
    codes.map(async (study): Promise<Per> => {
      const own = { ...base, workspace_code: [study] };
      if (target === "year" || narrow) {
        const rows = await api.rows(own).catch((error: unknown) => {
          if (target === "year") throw error;
          return undefined;
        });
        if (rows) {
          const full = rows.filter((r) => reported(r).length);
          return { study, years: unique(full.flatMap(reported)).sort(), values: target === "year" ? unique(full.flatMap(reported)).sort() : target === "workspace_code" ? (full.length ? unique(full.map((r) => r.modelName)) : []) : unique(full.map((r) => r[target]!)) };
        }
      }
      return { study, years: [], values: await api.distinct(target === "workspace_code" ? "modelName" : (target as Exclude<Target, "year">), own) };
    }),
  );
  return per.filter((p) => p.values.length).sort((a, b) => b.values.length - a.values.length || a.study.localeCompare(b.study));
}

/** "2005 to 2100, every 5 years". */
function span(years: string[]): string {
  if (years.length < 3) return and(years);
  const steps = unique(years.slice(1).map((y, i) => Number(y) - Number(years[i])));
  return `${years[0]} to ${years.at(-1)}${steps.length === 1 ? (steps[0] === 1 ? ", every year" : `, every ${steps[0]} years`) : ""}`;
}
const shown = (target: Target, values: string[]) =>
  target === "modelName" ? values.map(versionOf) : target === "region" ? unique(values.map((v) => placeSaid(labelOf(v)))) : target === "scenario" ? unique(values.map(scenarioName)) : target === "workspace_code" ? values.map((v) => `“${titleOf(v)}”`) : values;

const nounOnly = new RegExp(`^\\W*(?:(?:and|so|ok|okay|then)[\\s,]+)*(?:(?:what|how) about\\s+)?(?:which|what|the|from which|under which|in which|and)?\\s*(${noun})(?:\\s+(?:then|too|also|are (?:there|these|those|they)|is (?:it|that|this)))?\\W*$`, "i");
const otherOnly = /^\W*(?:(?:and|what about|how about|ok|then|now|no|not)[\s,]+)+(?:for\s+|in\s+|from\s+|under\s+|with\s+)?(?:the\s+)?(.{2,60}?)\W*$/i;

/**
 * The answer to an availability question; nothing when it is not one, or when no name in it leads
 * to a scope. `held` is the scope of the answer before, `open` the study whose page is open.
 */
export async function availabilityReply(typed: string, service: Results, { held: before, open, draft }: { held?: Held; open?: string; draft?: Filters } = {}): Promise<Available | undefined> {
  const early = codeAsked(typed);
  if (early) {
    const defined = await definition(early, service);
    if (defined) return defined;
  }
  let asked = availabilityAsked(typed);
  let on = before;
  if (!asked && before && typed.split(/\s+/).length < 10) {
    const next = nounOnly.exec(typed)?.[1];
    if (next) asked = { target: targetOf(next), form: "list" };
    else if (otherOnly.test(typed) && !/\b(why|how|mean|is|are|does|do|can)\b/i.test(otherOnly.exec(typed)![1])) asked = { target: before.target, form: "list" };
  } else if (asked && !before && draft && refers.test(typed)) on = { target: asked.target, filters: { variable: draft.variable, region: draft.region } };
  else if (asked && !refers.test(typed)) on = undefined;
  if (!asked) return undefined;
  const follows = Boolean(on);

  const names = await catalogueOf(service);
  // "Not Germany, France" puts one place for another and leaves none out.
  const scope = replacedPlaces(typed).length ? { text: typed, exclusions: [] } : readScope(typed, [], names, { inner: true });
  const api = without(service, scope.exclusions);
  const { target, form } = asked;
  const read = await readNames(scope.text, target, api, open);
  const something = Boolean(read.filters.variable || read.filters.region || read.filters.modelName || read.filters.scenario || read.noPlace.length || read.noModel.length);
  if (!something && !follows) return undefined;
  // "And why?" after such an answer is another question.
  if (follows && !nounOnly.test(typed) && !something && !read.filters.workspace_code && !availabilityAsked(typed)) return undefined;
  if (follows && read.unmatched.length && !something) return undefined;

  const filters: Filters = follows ? { ...on!.filters, ...read.filters } : { ...read.filters };
  const dimension = target === "year" ? undefined : target;
  // "Which models": a model that is named beside them does not narrow the list to itself.
  if (dimension && dimension !== "workspace_code") delete filters[dimension];
  if (dimension === "variable" && read.filters.variable) filters.variable = read.filters.variable;
  const topic = read.filters.variable ? read.topic : follows && filters.variable ? (on!.topic ?? (filters.variable.length > 3 ? undefined : and(unique(filters.variable.map(variableName))))) : undefined;
  const places = unique((filters.region ?? []).map(labelOf)).filter((p, _, all) => !(all.includes("EU") && /^(EU2|the EU27)/.test(p)) && !/\(R5 region\)$/.test(p) || all.length === 1);
  const models = read.models.length ? read.models.filter((m) => !read.noModel.includes(m)) : follows && filters.modelName ? (on!.models ?? filters.modelName.slice(0, 3).map(versionOf)) : [];
  const scenario = read.scenario ?? (follows && filters.scenario ? and(filters.scenario.slice(0, 2).map(scenarioName)) : undefined);
  const study = filters.workspace_code?.length === 1 ? titleOf(filters.workspace_code[0]) : read.study;
  const wherePlace = places.length ? ` for ${and(places.map(placeSaid))}` : "";
  const what = (bare = "results") => (topic ? `${bare} on ${topic}` : bare);
  const where = `${wherePlace}${scenario && target !== "scenario" ? ` under ${/^(NDC|the|[A-Z]+_)/.test(scenario) ? scenario : lowerFirst(scenario)}` : ""}${study ? ` in “${study}”` : ""}`;
  const by = models.length && dimension !== "modelName" ? and(models) : "";
  const result = (reply: Omit<Reply, "trace" | "kind"> & { kind?: Reply["kind"] }, keep = true): Available => ({
    reply: { kind: "answer", sources: [{ n: 1, title: "Results", kind: "page", path: "/results" }], actions: [{ type: "navigate", label: target === "modelName" ? "Open the Models page" : "Open the Results page", path: target === "modelName" ? "/models" : "/results" }], ...reply },
    ...(keep ? { held: { target, filters, ...(topic ? { topic } : {}), ...(models.length ? { models } : {}) } } : {}),
    topic: topic ?? "", places, models, study: filters.workspace_code?.length === 1 ? filters.workspace_code[0] : undefined,
  });
  const steps = (skip: Target): Followup[] => [
    ...(skip !== "scenario" ? [say("Under which scenarios?", `Which scenarios have ${what("results")}${wherePlace}${by ? ` from ${by}` : ""}?`)] : []),
    ...(skip !== "modelName" && !by ? [say("From which models?", `Which models have ${what("results")}${wherePlace}?`)] : []),
    ...(skip !== "year" && topic && (places.length || by) ? [say("For which years?", `Which years have ${what("results")}${wherePlace}${by ? ` from ${by}` : ""}?`)] : []),
    ...(topic && places.length && (filters.variable?.length ?? 0) === 1 ? [say("Show the numbers", `${upper(topic)} in ${placeSaid(places[0])}`)] : places.length ? [say(`CO2 emissions in ${placeSaid(places[0])}`)] : [say("What data does IAM PARIS have?")]),
  ].slice(0, 3);

  // A name that leads nowhere is said first, and nothing takes its place.
  if (read.noModel.length || (read.noPlace.length && !filters.region)) {
    const gone = read.noModel.length ? `There are no results here from ${read.noModel.some((m) => /\d/.test(m)) ? and(read.noModel) : `a model called ${and(read.noModel)}`}.` : `No study here publishes results for ${and(read.noPlace)}.`;
    const wider: Filters = { ...filters };
    const [other, label] = read.noModel.length ? (["modelName", "models"] as const) : (["region", "places"] as const);
    delete wider[other];
    const asks = wider.variable || wider.region || wider.modelName;
    const values = asks ? shown(other, unique((await look(other, wider, api)).flatMap((p) => p.values))) : [];
    return result(
      {
        headline: gone,
        text: values.length ? `${upper(what("results"))}${read.noModel.length ? where : by ? ` from ${by}` : ""} are published ${read.noModel.length ? "by" : "for"} ${values.length} other ${values.length === 1 ? label.slice(0, -1) : label}, among them ${and(values.slice(0, 6))} [1].` : `The Results page shows every study with the places and models it covers [1].`,
        blocks: values.length ? [{ type: "list", title: `${upper(label)} with ${what()}`, items: values.slice(0, 60) }] : [],
        followups: [...(other === "modelName" && asks ? [say("Which models have them?", `Which models have ${what("results")}${wherePlace}?`)] : []), say("Which models are there?", "Which models are on IAM PARIS?"), say("Which studies are there?", "Which studies are on IAM PARIS?")],
      },
      false,
    );
  }

  if (target === "year" && !filters.variable) filters.variable = mainTotals;
  let per = await look(target, filters, api);
  let note = "";
  if (!per.length && read.filters.variable?.length === 1)
    for (const path of read.others) {
      const again = await look(target, { ...filters, variable: [path] }, api);
      if (!again.length) continue;
      note = `There is no ${topic} as such${where}; this is ${variableName(path)}. `;
      filters.variable = [path];
      per = again;
      break;
    }
  const missed = [...read.noPlace.map((p) => `No study here publishes results for ${p}`), ...(read.unmatched.length ? [`“${and(read.unmatched)}” matches nothing in the results`] : [])];
  const apart = scope.exclusions.length ? ` ${leftOut(scope.exclusions)}` : "";
  const lead = missed.length ? `${missed.join(", and ")}; without that, ` : "";

  if (!per.length) {
    const nearest = await near(filters, api);
    const subject = topic ? `results on ${topic}` : "published results";
    return result({
      headline: `${lead}${by ? `${by} ${models.length === 1 ? "has" : "have"} no ${subject}${where}` : `${lead ? "no" : "No"} study here has ${subject}${where}`}.`,
      text: `${nearest.map((n) => n.text(what(), wherePlace, by)).join(" ") || "Nothing close to it is published either."}${apart} [1]`,
      blocks: nearest.slice(0, 1).map((n) => ({ type: "list" as const, title: n.title, items: n.values.slice(0, 40) })),
      followups: steps(target).slice(-2).concat(say("Which models are there?", "Which models are on IAM PARIS?")),
    });
  }

  const table = (label: string, of: (p: Per) => string): Block => ({ type: "table", title: `${upper(words[target][1])} by study`, columns: [{ label: "Study" }, { label }], rows: per.map((p) => [titleOf(p.study), of(p)]) });
  const total = per.length;
  const inStudies = study ? "" : ` in ${count(total, words.workspace_code)}`;
  const kept = missed.length ? lead : "";

  if (target === "year") {
    const years = unique(per.flatMap((p) => p.values)).sort();
    const [first, last] = [years[0], years.at(-1)!];
    const ends = unique(per.map((p) => p.values.at(-1)!)).sort();
    const mainly = read.filters.variable || follows && on!.filters.variable ? "" : " (energy, CO2, population and GDP)";
    const subject = `${upper(topic ? `results on ${topic}` : "the main results")}${mainly}${wherePlace}${by ? ` from ${by}` : ""}${study ? ` in “${study}”` : ""}`;
    const wanted = yearsIn(typed).at(-1) ?? /\b(22\d\d)\b/.exec(typed)?.[1];
    const past = /\b(beyond|past|after)\b/i.test(typed);
    const yes = wanted ? (past ? last > wanted : last >= wanted && first <= wanted) : false;
    const headline =
      form === "last" ? `The latest year with ${lowerFirst(subject)} is ${last}.`
      : form === "first" ? `The earliest year with ${lowerFirst(subject)} is ${first}.`
      : form === "beyond" && wanted ? (yes ? `Yes, ${lowerFirst(subject)} run to ${last}.` : last <= wanted ? `No, ${lowerFirst(subject)} stop in ${last}.` : `No, ${lowerFirst(subject)} start in ${first}.`)
      : `${subject} cover ${span(years)}.`;
    return result({
      headline: `${kept}${kept ? lowerFirst(headline) : headline}`,
      text: `${note}${ends.length > 1 ? `Not every study goes that far: ${count(per.filter((p) => p.values.at(-1)! < last).length, words.workspace_code)} ${per.filter((p) => p.values.at(-1)! < last).length === 1 ? "stops" : "stop"} earlier, the first in ${ends[0]}.` : `This holds for ${total === 1 ? `the one study that has them, “${titleOf(per[0].study)}”` : `all ${total} studies that have them`}.`}${apart} [1]`,
      blocks: [table("Years", (p) => span(p.values))],
      filters, followups: steps("year"),
    });
  }

  const values = target === "workspace_code" ? per.map((p) => p.study) : unique(per.flatMap((p) => p.values));
  const often = (v: string) => per.filter((p) => p.values.includes(v)).length;
  const order = target === "workspace_code" ? values : [...values].sort((a, b) => often(b) - often(a) || a.localeCompare(b));
  const labels = target === "variable" ? families(order) : shown(target, order);
  const n = target === "region" ? shown("region", values).length : values.length;
  // GCAM and gcam are two sets of results from two studies: the study tells them apart.
  const twin = (v: string) => values.some((w) => w !== v && versionOf(w).toLowerCase() === versionOf(v).toLowerCase());
  const named = target === "modelName" ? order.map((v) => (twin(v) ? `${versionOf(v)} (${titleOf(per.find((p) => p.values.includes(v))!.study)})` : versionOf(v))) : labels;
  const many = named.length > 7;
  const some = and(many ? named.slice(0, 6) : named);
  const have = n === 1 ? "has" : "have";
  const from = by ? ` from ${by}` : "";
  const body = `${count(n, words[target])} ${have} published ${what("results")}${where}${from}`;
  const exists = `${by || "IAM PARIS"} ${by && models.length > 1 ? "have" : "has"} published ${what("results")}${where}`;
  const enough = !asked.several || n > 1;
  const headline =
    form === "whether"
      ? enough
        ? `Yes, ${exists}${asked.several || target === "scenario" ? ` under ${count(n, words.scenario)}` : inStudies}.`
        : `No, ${exists} under one scenario only: ${labels[0]}.`
      : target === "variable" && n > 7 ? `${body}, most of them on ${and(labels.slice(0, 3))}.` : many ? `${body}, among them ${some}.` : `${body}: ${some}.`;
  const versions = by ? unique(per.flatMap((p) => (target === "workspace_code" ? p.values : []))).map(versionOf) : [];
  const text = [
    note,
    form === "whether" && target !== "workspace_code" ? `${many ? "Among the" : "The"} ${words[target][1]}: ${some}.` : "",
    versions.length > 1 || (versions.length === 1 && versions[0] !== by) ? `The studies name the model ${and(versions.slice(0, 6))}.` : "",
    target === "modelName" && !study ? `They come from ${count(total, words.workspace_code)}; versions of one model are counted apart, as each study names them.` : "",
    target === "scenario" && labels.length < values.length ? `Several codes share a name, so the table gives the codes.` : "",
    target === "variable" ? "The list names each of them as published." : "",
    apart.trim(),
  ].filter(Boolean).join(" ").trim();
  const cell = (p: Per) => (target === "region" ? shown("region", p.values).sort().join(", ") : target === "scenario" ? p.values.map((v) => (scenarioName(v) === v ? v : `${scenarioName(v)} (${v})`)).join(", ") : [...p.values].sort((a, b) => a.localeCompare(b)).join(", "));
  const blocks: Block[] =
    target === "variable"
      ? [{ type: "list", title: `Variables${wherePlace}${from}`, items: [...values].sort().slice(0, 60).concat(values.length > 60 ? [`and ${values.length - 60} more`] : []) }]
      : [table(target === "workspace_code" ? "Models" : upper(words[target][1]), (p) => cell(p))];
  return result({ headline: `${kept}${kept ? lowerFirst(headline).replace(/^iAM/, "IAM") : headline}`, text: `${text || "This counts results in the published studies."} [1]`, blocks, filters, followups: steps(target) });
}

const family: [RegExp, string][] = [[/^Emissions/, "emissions"], [/^(Final|Primary|Secondary) Energy/, "energy use and supply"], [/^Capacity/, "capacity"], [/^Price/, "prices"], [/^(GDP|Population|Consumption|Employment)/, "the economy and population"], [/^(Investment|Capital)/, "investment and costs"], [/^Carbon (Sequestration|Capture|Removal)/, "carbon capture"], [/^(Production|Industr)/, "industrial production"], [/^(Land|Agricult|Yield|Food)/, "land and food"]];
function families(values: string[]): string[] {
  if (values.length <= 7) return values.map(variableName);
  const groups = new Map<string, number>();
  for (const v of values) {
    const name = family.find(([p]) => p.test(v))?.[1] ?? lowerFirst(v.split("|")[0]);
    groups.set(name, (groups.get(name) ?? 0) + 1);
  }
  return [...groups].sort((a, b) => b[1] - a[1]).map(([name]) => name);
}

type Near = { title: string; values: string[]; text: (what: string, where: string, by: string) => string };
/** The scopes next to an empty one that have data: one condition left out at a time. */
async function near(filters: Filters, api: Results): Promise<Near[]> {
  const found: Near[] = [];
  for (const d of ["scenario", "workspace_code", "modelName", "region", "variable"] as const) {
    if (!filters[d] || Object.keys(filters).filter((k) => filters[k as typeof d]).length < 2) continue;
    const { [d]: _, ...rest } = filters;
    const values = shown(d, unique((await look(d, rest, api)).flatMap((p) => (d === "workspace_code" ? [p.study] : p.values))));
    if (!values.length) continue;
    const some = values.length > 5 ? `${comma(values.slice(0, 5))} and others` : and(values);
    found.push({
      title: `${upper(words[d][1])} that have them`,
      values: d === "variable" ? values.map((v) => variableName(v)) : values,
      text: (what, where, by) =>
        d === "modelName" ? `Other models do have ${what}${where}: ${some}.`
        : d === "region" ? `${by || "The studies"} ${by ? "has" : "have"} ${what} for other places: ${some}.`
        : d === "variable" ? `There are ${values.length} other variables${where}${by ? ` from ${by}` : ""}.`
        : d === "scenario" ? `Under other scenarios there are results: ${some}.`
        : `Other studies do have them: ${some}.`,
    });
    if (found.length === 2) break;
  }
  return found;
}

/** "What is Emissions|CO2?", "what does PR_NDC_CP mean?": a name exactly as published. */
function codeAsked(text: string): string | undefined {
  return /^\W*(?:what(?:'s|’s| is| does)|define|explain|meaning of|tell me about)\s+(?:the\s+)?(?:variable\s+|scenario\s+)?[“"']?([^\s|?]+(?: [^\s|?]+){0,3}\|[^?”"]+?|[A-Za-z\d.]+(?:[_-][A-Za-z\d.]+)*_[A-Za-z\d.]+(?:[_-][A-Za-z\d.]+)*)[”"']?(?:\s+(?:scenario|variable))?(?:\s+(?:mean|stand for))?[?.!\s]*$/i.exec(text)?.[1];
}
async function definition(name: string, api: Results): Promise<Available | undefined> {
  const dimension = name.includes("|") ? "variable" : "scenario";
  const values = await api.distinct(dimension, { workspace_code: catalogue });
  const value = values.find((v) => v === name) ?? values.find((v) => v.toLowerCase() === name.toLowerCase());
  if (!value) return undefined;
  const codes = (await api.distinct("workspace_code", { workspace_code: catalogue, [dimension]: [value] })).filter((c) => catalogue.includes(c));
  const meaning = dimension === "variable" ? variableDescription(value) : scenarioMeaning(value);
  const label = dimension === "variable" ? variableName(value) : scenarioName(value);
  return {
    reply: {
      kind: "answer",
      headline: dimension === "variable" ? `This variable is ${label}.` : `This is the code of the scenario “${label}”.`,
      text: `${meaning ? `${upper(meaning).replace(/([^.!?])$/, "$1.")} ` : "The studies publish no description of it under this name. "}${count(codes.length, words.workspace_code)} ${codes.length === 1 ? "has" : "have"} results for it [1].`,
      sources: [{ n: 1, title: "Results", kind: "page", path: "/results" }],
      blocks: [{ type: "list", title: `Studies with ${value}`, items: codes.map(titleOf) }],
      actions: [{ type: "navigate", label: "Open the Results page", path: "/results" }],
      followups: [say("Which models have it?", `Which models have results for ${value}?`), ...(dimension === "variable" ? [say("Show it for the world", `${upper(label)} in the world`)] : [say("Which scenarios are there?", "Which scenarios are used on IAM PARIS?")])],
    },
    held: { target: "workspace_code", filters: { [dimension]: [value] }, ...(dimension === "variable" ? { topic: label } : {}) },
    topic: dimension === "variable" ? label : "", places: [], models: [],
  };
}
/** "List the studies": the names themselves, and not only how many there are. */
export const asksAllStudies = (text: string) => /^\W*(?:please |can you )*(?:(?:list|show|give|name)(?: me)?(?: all)?(?: of)?(?: the)?(?: available| published)? (?:studies|workspaces)|(?:which|what) (?:studies|workspaces)(?: are there| do you have| are available| exist| are (?:on|in) (?:iam ?paris|here|the site|this site|the platform)))(?: (?:on|in) (?:iam ?paris|the site|the platform)| here)?\W*$/i.test(text);
export const allStudies = (): Block => ({ type: "list", title: "All studies", items: studies.filter((s) => catalogue.includes(s.code)).map((s) => s.title).sort() });
