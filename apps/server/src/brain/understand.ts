import type { Decision } from "../shared/types.ts";
import { mentions, projectLabel } from "../tools/catalog.ts";
import { namedFacets } from "../tools/studies.ts";
import { asksForTool } from "../turn/apps.ts";
import type { Complete } from "./llm.ts";
import { modelIndex, searchKnowledge } from "./knowledge.ts";
import { namedPlaces, ordinary, placeLabels, replacedPlaces, swallowed } from "./places.ts";
import { understandPrompt } from "./prompts.ts";
import { modelHits } from "./scope.ts";
import { candidatePaths, enrich } from "./variables.ts";

export const acts = [
  "data",
  "explain",
  "study",
  "studies",
  "model",
  "tool",
  "page",
  "platform",
  "chat",
  "off",
] as const;
export type Act = (typeof acts)[number];
export const asks = [
  "trend",
  "value",
  "highest",
  "lowest",
  "compare",
  "when",
  "agreement",
] as const;
export type AskKind = (typeof asks)[number];
/** What a message asks for, as the model or the wording rules read it. */
export type Request = {
  act: Act;
  ask?: AskKind;
  topic: string;
  places: string[];
  models: string[];
  scenarios: string[];
  years: string[];
  /** Who read it, and how sure the model was of the act. */
  by: "model" | "rules";
  confidence: number;
};

const list = (field = "") =>
  field
    .split(",")
    .map((v) => v.trim())
    .filter((v) => v && v !== "-");
const clean = (field = "") => (field.trim() === "-" ? "" : field.trim());

/** Every year the text names; "2030-2050" and "from 2030 to 2050" as each year between. */
export function yearsIn(text: string): string[] {
  const range = text.match(
    /\b((?:19|20|21)\d{2})\s*(?:to|through|until|till|and|[-–])\s*((?:19|20|21)\d{2})\b/i,
  );
  if (range && /\band\b/i.test(range[0]) && !/\bbetween\b/i.test(text))
    return [range[1], range[2]];
  if (range) {
    const [start, end] = [Number(range[1]), Number(range[2])].sort((a, b) => a - b);
    if (end - start <= 200)
      return Array.from({ length: end - start + 1 }, (_, i) => String(start + i));
  }
  return [...new Set(text.match(/\b(?:19|20|21)\d{2}\b/g) ?? [])];
}

/** The line the model writes and reads back: "data | trend | CO2 emissions | EU | - | - | 2050". */
export function lineOf(r: Request): string {
  // A published path has bars of its own.
  const safe = (v: string) => v.replace(/\|/g, "¦").slice(0, 120);
  const years =
    r.years.length > 2 ? `${r.years[0]}-${r.years.at(-1)}` : r.years.join(", ");
  return [r.act, r.ask, safe(r.topic ?? ""), r.places.join(", "), r.models.join(", "), safe(r.scenarios.join(", ")), years]
    .map((v) => v || "-")
    .join(" | ");
}

export function parseLine(line: string, confidence = 1): Request | undefined {
  const [act, ask, topic, places, models, scenarios, years] = line.split("|").map((v) => v.trim().replace(/¦/g, "|"));
  if (!(acts as readonly string[]).includes(act) || topic === undefined) return undefined;
  return {
    act: act as Act,
    ask: (asks as readonly string[]).includes(ask) ? (ask as AskKind) : undefined,
    topic: clean(topic),
    places: list(places),
    models: list(models),
    scenarios: list(scenarios),
    years: yearsIn(years ?? ""),
    by: "model",
    confidence,
  };
}

const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
/** "muse gcam tiam solar": next to other model names, an everyday word is one too. */
const listsModels = (text: string, everyday: Set<string>, families: Set<string>) => {
  const low = new Set([...families].map((f) => f.toLowerCase()));
  return wordsOf(text).filter((w) => w.length > 2 && low.has(w) && !everyday.has(w)).length > 1;
};
/** Models named in the text by full or family name ("TIAM" for TIAM-Grantham), as typed. */
export function modelsNamed(text: string): string[] {
  const said = new Set(wordsOf(text));
  // Family names that are also everyday words count only in capitals.
  const everyday = new Set(["message", "aim", "muse", "image", "remind", "times", "mario", "prime"]);
  const families = new Set(modelIndex().map((m) => m.name.split(/[\s_-]/)[0]));
  const own = [...families].filter((f) => {
    const low = f.toLowerCase();
    if (low.length < 3 || !said.has(low)) return false;
    // "China" is the country, unless a model is named in full ("China-MAPLE").
    if (placesIn(f).length && !modelIndex().some((m) => m.name.toLowerCase().startsWith(`${low}-`) && text.toLowerCase().includes(m.name.toLowerCase()))) return false;
    return !everyday.has(low) || new RegExp(`\\b${f}\\b`).test(text) || wordsOf(text).length <= 4 || listsModels(text, everyday, families);
  });
  // Models with results but without a page of their own (PRIMES, DLR_LEV).
  const more = modelHits(text).filter((h) => h.ids.length && !own.some((f) => h.said.toLowerCase().startsWith(f.toLowerCase()))).map((h) => h.said);
  return [...own, ...new Set(more)];
}

const dataWords =
  /\b(emission|emit|co2|carbon|ghg|greenhouse|methane|energy|electric|power|generation|capacity|solar|wind|nuclear|coal|oil|gas|hydrogen|biomass|gdp|population|price|investment|demand|consumption|temperature|warming|ccs)/i;

/** Places the text names, by the names people use; one that no study covers is among them. */
export function placesIn(text: string): string[] {
  const gone = replacedPlaces(text);
  const labels = placeLabels(text).filter((l) => !gone.includes(l));
  if (!labels.length) return labels;
  const named = namedPlaces(text);
  const cities = named.filter((p) => p.local).map((p) => p.label);
  // "The ministry in Athens" is about Greece; "CO2 emissions in Athens" about the city.
  const own = cities.length && !candidatePaths(text).length && text.split(/\s+/).length > named[0].text.split(/\s+/).length + 2 ? labels.filter((l) => !cities.includes(l)) : labels;
  // "India vs Atlantis": what is set beside a place is one too.
  const beside = named.flatMap((p) => /^\s*(?:,|&|and|or|vs\.?|versus|with|than|to)\s+(\p{Lu}\p{Ll}{3,})(?![\p{L}\p{N}_-])/u.exec(text.slice(p.end))?.[1] ?? /(?:\S\s+)(\p{Lu}\p{Ll}{3,})\s*(?:,|&|and|or|vs\.?|versus|with|than)\s+(?:the\s+)?$/u.exec(text.slice(0, p.start))?.[1] ?? []).filter((n) => !namedPlaces(n).length && !ordinary(n) && strange(n));
  return beside.length ? [...new Set([...own, ...beside])] : own;
}
/** Whether a name with a capital is nothing this site knows by it: a place it has never heard of. */
const strange = (name: string) =>
  !/^(January|February|March|April|May|June|July|August|September|October|November|December|English|German|French|Spanish|Italian|Greek|Polish|Dutch|Portuguese|Studio|Results|Excel|Glasgow)\b/.test(name) &&
  !candidatePaths(name).length && !modelsNamed(name).length && !namedFacets("project", name).length &&
  !(["sector", "tag"] as const).some((k) => namedFacets(k, name).length);

/** Pieces of a chart a follow-up can change without naming a new subject. */
const scenarioWord = /\b(current polic(y|ies)|ndcs?( pledges?)?|pledges?|baseline|long[- ]term targets?|ltts?)\b/gi;
export const topWord = /\b(highest|most|largest|biggest|top)\b/i;
export const leastWord = /\b(lowest|least|smallest|bottom)\b/i;
/** "In 2050", "Germany", "same under NDC pledges", "and the lowest": a change of scope and nothing else. */
export function onlyScope(text: string): boolean {
  if (text.split(/\s+/).length > 8 || candidatePaths(text).length) return false;
  const places = placesIn(text);
  const rest = text
    .replace(/\b(19|20|21)\d\d\b/g, " ")
    .replace(scenarioWord, " ")
    .replace(/\b(highest|most|largest|biggest|top|lowest|least|smallest|bottom|only|just|same|show|me|now|and|or|for|in|by|under|with|the|a|what|how|about|to|from|then|ok|okay|please|instead|today|currently|right|scenarios?|no|sorry|i|meant?|again|years?|countries|worldwide|globally|which|is|one|not)\b/gi, " ")
    .replace(new RegExp(`\\b(${modelsNamed(text).map((m) => `${m}[\\w-]*`).join("|") || "~"})\\b`, "gi"), " ");
  const left = rest.match(/\p{L}{2,}/gu) ?? [];
  const names = places.reduce((n, p) => n + p.split(/\s+/).length, 0);
  const said = yearsIn(text).length || /\b(today|currently)\b/i.test(text) || places.length || modelsNamed(text).length || text.match(scenarioWord) || topWord.test(text) || leastWord.test(text);
  return Boolean(said) && left.length <= names + (places.length ? 1 : 0);
}

const isoNames = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
/**
 * A place that is named but that no study covers, or only the study of one city: any country, or a
 * name with a capital after "of", "in" or "for" that means nothing else here. It must be said to be
 * unknown, not left out.
 */
export function unknownPlace(text: string): string | undefined {
  const named = namedPlaces(text);
  if (named.some((p) => p.published && !p.local)) return undefined;
  if (named.length) return named[0].label;
  for (const [, name] of text.matchAll(/\b(?:of|in|for|from)\s+(\p{Lu}\p{Ll}{2,}(?:[ -]\p{Lu}\p{Ll}+)*)/gu))
    if (
      (!/^Paris\b/.test(name) || (name === "Paris" && /\bin Paris\b(?! (goals?|targets?))/.test(text))) &&
      strange(name)
    )
      return name;
  return undefined;
}

/** Read a message by its wording alone: used without a model, and to correct one. */
export function byRules(text: string, before?: Request): Request {
  const t = text.toLowerCase();
  const places = placesIn(text);
  const models = modelsNamed(text);
  const years = yearsIn(text);
  const ask: AskKind = /\b(highest|most|largest|biggest|top|max\w*)\b/.test(t)
    ? "highest"
    : /\b(lowest|least|smallest|min\w*)\b/.test(t)
      ? "lowest"
      : /\b(when|reach|by when|peak)\b/.test(t)
        ? "when"
        : /\b(agree|disagree|differ)\b/.test(t)
          ? "agreement"
          : /\b(compare|versus|vs|than|difference)\b/.test(t)
            ? "compare"
            : years.length === 1
              ? "value"
              : "trend";
  const topic = t
    .replace(/[?!.,]/g, " ")
    .replace(
      /\b(show|me|the|a|an|in|for|of|what|is|are|how|does|do|will|please|to|and|by|under|compare|plot|chart|graph|give|with|which|about|tell|us|i|want|need|see)\b/g,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
  const base: Omit<Request, "act"> = {
    ask,
    topic,
    places,
    models,
    scenarios: [
      /\bcurrent polic/.test(t) && "current policies",
      /\b(ndcs?|pledges)\b/.test(t) && "NDC pledges",
      /\bbaseline\b/.test(t) && "baseline",
      /\bnet[- ]zero scenario/.test(t) && "net zero",
    ].filter((s): s is string => Boolean(s)),
    years,
    by: "rules",
    confidence: 0,
  };
  const act = (a: Act): Request => ({ ...base, act: a, ask: a === "data" ? ask : undefined });
  if (/^\s*(hi|hello|hey|thanks?|thank you|bye|good (morning|evening|afternoon))\b/.test(t))
    return act("chat");
  if ((asksForTool(text) || /\b(maps?|dashboards?|games?|datasets?)\b/.test(t)) && !/\bstud(y|ies)\b/.test(t)) return act("tool");
  if (/\bstudies\b|\bi (work|am|advise)\b|\bi'm\b/.test(t)) return act("studies");
  if (/\bstudy\b/.test(t)) return act("study");
  const definition = /^\s*(what('s| is| are| does)|define|explain|why|meaning)\b/.test(t);
  if (/\bmodels?\b/.test(t) && !dataWords.test(t)) return act("model");
  if (models.length && !dataWords.test(t)) return act("model");
  if (/\b(where|open|go to|take me|page)\b/.test(t) && !dataWords.test(t)) return act("page");
  if (dataWords.test(t) && !(definition && !places.length && !years.length)) return act("data");
  if (definition) return act("explain");
  if (before?.act === "data" && (places.length || years.length || models.length || base.scenarios.length))
    return {
      ...before,
      places: places.length ? places : before.places,
      years: years.length ? years : before.years,
      models: models.length ? models : before.models,
      scenarios: base.scenarios.length ? base.scenarios : before.scenarios,
      by: "rules",
      confidence: 0,
    };
  if (places.length) return act("data");
  return act("explain");
}

/** The rules' reading when no model answers, with the wordings that are common and mean one thing. */
export function offline(text: string, before?: Request): Request {
  const out = byRules(text, before);
  const data = (topic: string) => Object.assign(out, { act: "data", ask: out.ask ?? (out.years.length === 1 ? "value" : "trend"), topic, models: [] });
  const about = (act: Act, topic: string) => Object.assign(out, { act, topic, ask: undefined, models: [] });
  if (/\b(make|made|making) (up|this up|that up|things up)\b.*|\binvent(ed|ing)?\b.*\b(numbers?|data|answers?)\b|\bhallucinat/i.test(text) && /\b(you|this|numbers?|data|answers?)\b/i.test(text)) return about("platform", "is this reliable");
  if (/\bhow (reliable|certain|accurate|sure)\b/i.test(text)) return about("platform", "is this reliable");
  if (/\b(buy|sell|invest in)\b.*\b(stocks?|shares|funds?|crypto|etfs?)\b|\b(stocks?|shares|funds?)\b.*\b(buy|sell|invest)\b/i.test(text)) return about("off", "");
  if (/\bdifference between\b|^\s*(whats|what's|what is|explain|define)\b/i.test(text) && !out.places.length && !out.years.length && !out.models.length && /^(data|studies)$/.test(out.act)) return about("explain", out.topic);
  if (/\bhow many people\b.*\b(live|be|are)\b/i.test(text)) data("population");
  else if (/\bhow (hot|warm|much (hotter|warmer))\b|\bhow bad (is it going to|will it|does it) get\b|\btemperatures?\b/i.test(text) && !/\bstud(y|ies)\b/i.test(text)) data("global mean temperature");
  else if (/\bpollut(es?|ers?|ing)\b/i.test(text) && !candidatePaths(text).length && (out.places.length || /\b(who|which|biggest|most)\b/i.test(text))) {
    data("CO2 emissions");
    if (out.places.length > 1) out.ask = "compare";
  }
  settle(out, text, before);
  const unknown = unknownPlace(text);
  // A longer question that names a town is one for the study about it.
  if (unknown && text.split(/\s+/).length > 8 && (searchKnowledge(text, { limit: 1, kinds: ["study"] })[0]?.score ?? 0) >= 13) return about("study", out.topic);
  if (unknown && (out.act === "data" || (before?.act === "data" && text.split(/\s+/).length <= 5))) {
    const own: string[] = wordsOf(unknown);
    const words = candidatePaths(text).length || out.act === "data" && !before ? out.topic.split(/\s+/).filter((w) => !own.includes(w) && !/^(19|20|21)\d\d$/.test(w)).join(" ").replace(/\bco2\b/, "CO2") : before!.topic;
    Object.assign(out, { act: "data", ask: out.ask ?? "trend", topic: words || "CO2 emissions", places: [unknown] });
  }
  return out;
}

/** Wording that adds to what is shown rather than replacing it. */
export const adds = /^\s*(and )?(also )?(add|include|plus|compare (it |this |that )?(with|to))\b|\bas well\b|\b(does|do) (it|that|this|they) compare (with|to)\b/i;

/**
 * Whether a place was spoken of. One that no study knows and nobody named ("Port of London" for
 * "the port") was made up; a known one may be meant by other words ("the ministry in Athens").
 */
function spokenOf(place: string, said: string): boolean {
  if (swallowed(place, said)) return false;
  if (namedPlaces(place).some((p) => p.published)) return true;
  const own = wordsOf(place).filter((w) => w.length > 2 && !/^(the|port|city|town|region|area|country|state|of|and)$/.test(w));
  const heard = wordsOf(said);
  return own.length > 0 && own.some((w) => heard.some((h) => h === w || (h.length > 3 && w.length > 3 && h.slice(0, 4) === w.slice(0, 4))));
}

/** Places and models a message takes back. */
function takeBack(out: Request, text: string, before?: Request): Request {
  // "Drop India", "France, not Italy".
  const gone = /\b(not|drop|remove|without|except|excluding|exclude|minus|leave out|take out)\s+(.+)$/i.exec(text)?.[2];
  if (gone && out.act === "data") {
    const [places, models] = [placesIn(gone), modelsNamed(gone)];
    if (places.length) {
      // "France, not Italy" after Spain and Italy: Spain was not taken back.
      const swaps = /\bnot\b/i.test(text) && !before?.places.some((p) => places.includes(p));
      const kept = [...new Set([...(swaps ? [] : (before?.places ?? [])), ...placesIn(text)])].filter((p) => !places.includes(p));
      if (kept.length) out.places = kept;
    }
    if (models.length) out.models = (out.models.length ? out.models : (before?.models ?? [])).filter((m) => !models.some((g) => m.toLowerCase().startsWith(g.toLowerCase())));
  }
  return out;
}

/**
 * Correct what a small model is known to get wrong, by facts it cannot know: a model, place or
 * year that neither the message nor the request before it contains was made up from the examples.
 */
export function guard(read: Request, text: string, before?: Request): Request {
  const out = { ...read };
  const earlier = before ? lineOf(before).toLowerCase() : "";
  const known = (name: string) => {
    const family = name.toLowerCase().split(/[\s_-]/)[0];
    return wordsOf(text).some((w) => w.startsWith(family) || family.startsWith(w) && w.length > 3) || earlier.includes(family);
  };
  out.models = read.models.filter(known);
  out.years = read.years.length ? read.years : yearsIn(text);
  const typed = yearsIn(text);
  if (out.years.length && !typed.length && !(before?.years.length))
    out.years = [];
  // "until 2030", "up to 2040" ask for a path, not for one year.
  if (typed.length === 1 && /\b(until|till|up to|through|by the end of)\b/i.test(text) && out.ask !== "when") {
    out.ask = out.ask === "value" ? "trend" : out.ask;
    out.years = Array.from({ length: Number(typed[0]) - 2000 + 1 }, (_, i) => String(2000 + i));
  }
  const policy = /\b(ndcs?|pledges?|promis\w+|polic\w+|targets?|net[- ]?zero|baseline|ltt|lts|business as usual|bau|paris|ambitio\w+|1\.5|2 ?°)/i;
  // A year is no model, and a sector or fuel no scenario.
  out.models = out.models.filter((m) => !/^(19|20|21)\d\d$/.test(m.trim()));
  read = { ...read, scenarios: read.scenarios.filter((s) => !/^(the )?(transport\w*|buildings?|industry|power|electricity|energy|agriculture|land use|solar|wind|coal|gas|oil|nuclear|hydrogen|renewables?|emissions?)( sector)?$/i.test(s.trim())) };
  // A scenario nobody spoke of was made up; other words for one have to name one as well.
  out.scenarios = read.scenarios.filter((s) => {
    if (/^\d{4}$/.test(s.trim())) return false;
    const own = wordsOf(s).filter((w) => w.length > 2 && !["scenario", "scenarios", "the", "and", "with"].includes(w));
    return !own.length || own.some((w) => wordsOf(text).some((t) => t.startsWith(w.slice(0, 5)) || w.startsWith(t) && t.length > 3)) || own.some((w) => earlier.includes(w)) || (policy.test(text) && policy.test(s));
  });
  // A list of studies was shown and now a quantity is named: numbers for the same place.
  if (before?.act === "studies" && ["studies", "study", "explain", "tool", "model"].includes(out.act) && candidatePaths(text).length && text.split(/\s+/).length <= 9 && !/^(and |what about |how about |for )*(the )?(transport\w*|buildings?|industry|agriculture|aviation|shipping|power|energy|land use|steel|cement)( sector)?\W*$/i.test(text) && !/\b(stud(y|ies)|papers?|reports?|tools?|apps?|models?|find|found|why|how do|what is)\b/i.test(text))
    Object.assign(out, { act: "data", ask: "trend", places: placesIn(text).length ? placesIn(text) : before.places });
  // The same after one study, when a few words name a quantity: its own text is still read first.
  if (["study", "explain"].includes(before?.act ?? "") && ["studies", "study", "explain"].includes(out.act) && candidatePaths(text).length && text.split(/\s+/).length <= 4 && !/\b(stud(y|ies)|find|found|why|how|what|is|are|does|do|can)\b/i.test(text))
    Object.assign(out, { act: "data", ask: "trend", places: placesIn(text).length ? placesIn(text) : before!.places });
  // "And buildings?" after emissions is about the emissions of buildings.
  const sector = /^(?:and |ok |what about |how about |now |only |just )*(?:the |from |for |in )?(buildings?|transport\w*|industry|power|households|aviation|shipping|agriculture)(?: sector)?\W*$/i.exec(text)?.[1];
  if (sector && before?.act === "data" && /\bemissions?\b|\bco2\b/i.test(before.topic) && ["data", "explain", "studies", "study"].includes(out.act))
    Object.assign(out, { act: "data", ask: "trend", topic: `CO2 emissions from ${/^power/i.test(sector) ? "electricity generation" : /^(buildings?|households)/i.test(sector) ? "buildings" : /^transport/i.test(sector) ? "transport" : sector.toLowerCase()}`, places: before.places, scenarios: before.scenarios });
  settle(out, text, before);
  out.places = out.places.filter((p) => spokenOf(p, `${text} ${earlier}`));
  takeBack(out, text, before);
  // A shock, a crisis or recycling is what a study looks into, not a series of numbers.
  if (/\b(shocks?|crisis|recycling)\b/i.test(text) && out.act === "data" && before?.act !== "data") Object.assign(out, { act: "study", topic: text });
  // "Only after 2030": from there on.
  const since = /\b(?:after|beyond|from|since|post)[- ]((?:19|20)\d\d)\b(?!\s*(?:to|until|-))/i.exec(text)?.[1];
  if (since && out.act === "data" && typed.length === 1 && Number(since) >= 2025) {
    out.years = Array.from({ length: 2100 - Number(since) + 1 }, (_, i) => String(Number(since) + i));
    out.ask = "trend";
  }
  // "Now current policies", "in Poland": the subject is the one before, letter for letter.
  if (before?.act === "data" && onlyScope(text) && ["data", "explain", "studies", "page"].includes(out.act)) Object.assign(out, { act: "data", topic: before.topic, ask: out.ask ?? before.ask });
  if (out.act === "data" && !out.ask) out.ask = typed.length === 1 ? "value" : "trend";
  if (out.act === "data" && out.ask === "value" && out.years.length !== 1) out.ask = "trend";
  // "Net zero emissions in the EU in the net zero study" wants the numbers, not the summary.
  if (
    out.act === "study" &&
    out.places.length &&
    candidatePaths(text).length &&
    !/\b(find|found|findings?|conclu\w+|say|says|said|about|which|what)\b/i.test(text) &&
    !/^\s*(can|could|does|do|is|are|will|would|should|how|why)\b/i.test(text) &&
    (searchKnowledge(text, { limit: 1, kinds: ["study"] })[0]?.score ?? 0) < 25
  )
    Object.assign(out, { act: "data", ask: "trend" });
  const measured = candidatePaths(text).length > 0;
  const howTo = /^\s*(how (do|can|to|would|should) |i (want|need|tried|assigned)\b.*\b(upload|batch|report))/i.test(text);
  if (howTo && ["tool", "model", "studies"].includes(out.act) && !out.models.length && !measured) out.act = "platform";
  // A ranking, a chart or a place turns models, tools and pages with a quantity into data.
  const ranked = /\b(most|highest|largest|biggest|max\w*)\b/i.test(text) ? "highest" : /\b(least|lowest|smallest|min\w*)\b/i.test(text) ? "lowest" : undefined;
  if (out.act === "data" && out.ask === "when" && ranked && /\b(which|what) (model|country|scenario)\b/i.test(text)) out.ask = ranked;
  if (measured && !/\b(tools?|apps?|maps?|games?|datasets?|stud(y|ies)|market model|cover\w*|include\w*)\b/i.test(text)) {
    const drawn = /\b(graphs?|charts?|plots?|curves?|trends?)\b/i.test(text);
    if ((out.act === "tool" || out.act === "page") && (out.places.length || drawn)) Object.assign(out, { act: "data", ask: "trend" });
    if (out.act === "model" && (ranked || (modelsNamed(text).length && byRules(text).places.length))) {
      const topic = candidatePaths(out.topic).length ? out.topic : byRules(text).topic.replace(new RegExp(`\\b(${modelsNamed(text).join("|") || "~"})\\b`, "gi"), "");
      Object.assign(out, { act: "data", ask: ranked ?? "compare", topic, places: byRules(text).places, models: modelsNamed(text) });
    }
  }
  if (out.act === "model" && !out.models.length && /\bstudy\b/i.test(text)) out.act = "study";
  // "Model" is the act a small model falls back to; without the word or a name it is not one.
  if (out.act === "model" && !modelsNamed(text).length && !/\bmodels?\b|\bmodell/i.test(text) && (before?.act !== "model" || measured) && !namedFacets("project", text).length)
    Object.assign(out, /^\s*(what if|which scenarios?)\b/i.test(text) ? { act: "study" } : measured && placesIn(text).length ? { act: "data", ask: "trend", places: placesIn(text) } : { act: "explain", models: [] });
  if (out.act === "platform" && /\bmodels\b/i.test(text) && !howTo && !/\b(upload|add|accura\w+|trust|reliab\w+|results?)\b/i.test(text)) out.act = "model";
  if (/\bpeer[- ]review|\bharmoni[sz]/i.test(text) && out.act !== "study") out.act = "platform";
  if (out.act === "study" && /\bprojects?\b/i.test(text) && !/\bstud(y|ies)\b/i.test(text)) out.act = "platform";
  // Only a place: what is known about it.
  if (["page", "explain"].includes(out.act) && wordsOf(text).length <= 3 && byRules(text).places.length && !measured)
    Object.assign(out, { act: "studies", topic: "", places: byRules(text).places });
  // "What does GCAM project for wind globally" is about its results, not about the model.
  if (
    out.act === "model" &&
    out.models.length &&
    candidatePaths(out.topic).length &&
    (out.places.length || /\b(project(s|ed)?|expects?|predicts?|foresees?|globally|worldwide)\b/i.test(text))
  )
    Object.assign(out, { act: "data", ask: "trend" });
  if (out.act === "data") {
    out.topic = enrich(out.topic, text);
    // "Add Germany", "also under NDC pledges": what was there stays.
    if (before?.act === "data" && adds.test(text)) {
      if (typed.length === 0) out.years = before.years;
      out.places = [...new Set([...before.places, ...out.places])];
      if (before.models.length) out.models = [...new Set([...before.models, ...out.models])];
      if (before.scenarios.length) out.scenarios = [...new Set([...before.scenarios, ...out.scenarios])];
    }
  }
  // A named project is not a model ("who is behind DECIPHER").
  if (out.act === "model" && !modelsNamed(text).length) {
    const project = namedFacets("project", text)[0];
    if (project) return { ...out, act: "platform", topic: `${projectLabel(project.id)} project`, models: [] };
  }
  // Scenario codes in the topic belong to the scenarios.
  if (out.act === "model" && /\bscenarios?\b/i.test(text) && !out.models.length && !mentions(text, "model"))
    out.act = "explain";
  return out;
}

const goal = /\b(1\.5|2|two)\s*(°|degrees?)?\s*(c\b|degrees?|target|goal)|\bparis (goals?|targets?|agreement goals?)\b/i;
/** Wordings whose meaning is plain, whatever the model made of them. */
function settle(out: Request, text: string, before?: Request): void {
  const said = placesIn(text);
  out.places = [...new Set(out.places.map((p) => placesIn(p)[0] ?? p))];
  const measured = candidatePaths(text).length > 0;
  const about = ["data", "study", "studies", "tool"].includes(out.act);
  if (about && said.length && (!said.every((p) => out.places.some((q) => q.toLowerCase() === p.toLowerCase())) || (before?.act === "data" && out.places.length > said.length))) {
    // A place that is named is meant: the model drops one now and then.
    // The place before stays only when the message adds to it or compares.
    const joins = adds.test(text) || /\b(compar\w*|vs|versus|than|with|against|both|too|also|as well|together)\b/i.test(text);
    const extra = out.places.filter((q) => !said.some((p) => p.toLowerCase() === q.toLowerCase()) && !/^world$/i.test(q) && (joins || !before?.places.includes(q)));
    out.places = said.length === 1 && extra.length ? [...new Set([...extra, ...said])] : said;
  }
  if (/^\s*what if\b/i.test(text) && out.act === "data") out.act = "study";
  // "Which model is the highest" names no quantity: it stays the one under discussion.
  if (out.act === "data" && before?.act === "data" && !measured && /^\s*(and |so |ok )*(which|what|who)( (model|country|scenario|region|one|study))? (is|has|shows?|gives?|goes|says?) (the )?(highest|lowest|most|least|biggest|smallest|largest|top|bottom)( one| of (all|them|these))?\W*$/i.test(text)) out.topic = before.topic;
  const toolWord = /\b(tools?|apps?|applications?|packages?|python|maps?|dashboards?|games?|datasets?|databases?|viewers?|explorers?|calculators?|simulators?|software|websites?|library|platforms?|quiz|trackers?|atlas)\b/i;
  if (out.act === "tool" && !toolWord.test(text) && before?.act !== "tool")
    Object.assign(out, measured && (searchKnowledge(text, { limit: 1, kinds: ["study"] })[0]?.score ?? 0) < 14 ? { act: "data", ask: out.ask ?? "trend", topic: candidatePaths(out.topic).length ? out.topic : text } : { act: "study" });
  if (["study", "studies"].includes(out.act) && measured && (/^\s*(and |now |ok |please )*(show|plot|draw|chart|graph)\b/i.test(text) || (before?.act !== undefined && /^\s*(and|what about|how about)\b/i.test(text))) && !/\bstud(y|ies)|report|finding|find\b/i.test(text)) {
    Object.assign(out, { act: "data", ask: "trend", topic: candidatePaths(out.topic).length ? out.topic : byRules(text).topic });
    if (!said.length && before?.places.length) out.places = before.places;
    if (before?.act === "model" && !out.models.length) out.models = before.models;
  }
  if (out.act === "studies" && /^\s*(does|do|can|could|is|are|will|would|should|how|why)\b/i.test(text) && !/\bstud(y|ies)\b|\b(i|my|we|our)\b/i.test(text)) out.act = "study";
  if (["studies", "study"].includes(out.act) && /^\s*(where|how) (can|could|do) (i|we) (compare|see|look up|explore|check|track|find)\b/i.test(text) && !measured && !/\bstud(y|ies)\b/i.test(text)) out.act = "tool";
  if (out.act === "studies" && !/\bstud(y|ies)\b|\b(i|i'm|im|my|we|our)\b/i.test(text) && !measured && !said.length && wordsOf(text).length > 6) out.act = "study";
  if (out.act === "data" || (measured && out.act === "explain")) {
    if (goal.test(text) && !/\b(scenario|when|coal|gas|oil|emissions?)\b/i.test(text)) Object.assign(out, { act: "data", ask: "trend", topic: "global mean temperature", places: said.length ? said : ["World"] });
  }
  const pledges = /\b(pledges?|ndcs?|commitments?|climate polic(y|ies)|current polic(y|ies))\b/i;
  if (["data", "study", "explain"].includes(out.act) && pledges.test(text) && /\b(difference|matter|enough|effect|impact|help)\b/i.test(text) && !/\bstud(y|ies)\b/i.test(text) && !/\bwhat('s| is| are)\b.*\bbetween\b/i.test(text)) {
    if (!candidatePaths(out.topic).length || pledges.test(out.topic)) out.topic = "CO2 emissions";
    Object.assign(out, { act: "data", ask: "compare", places: out.places.length ? out.places : ["World"], scenarios: ["current policies", "NDC pledges"] });
  }
  // The study texts, not a chart, say what happens when recycling, relocation or a delay comes in.
  if (out.act === "data" && !yearsIn(text).length && /\b(shock|recycl\w+|relocat\w+|pipelines?|reus\w+|circular\w*|prosumer\w*|citizens?)\b/i.test(text) && (searchKnowledge(text, { limit: 1, kinds: ["study"] })[0]?.score ?? 0) >= 18) out.act = "study";
  // The pandemic has a study of its own.
  if (["data", "explain"].includes(out.act) && /\b(covid\w*|corona\w*|pandemic|lockdowns?)\b/i.test(text)) out.act = "study";
  // "How does global temperature change?" is a number the results hold.
  if (["study", "explain", "studies"].includes(out.act) && /\b(temperatures?|warming)\b/i.test(text) && /^\s*(and |so )?(how (does|do|will|did|much|far)|what (is|will) (the )?(global )?(temperature|warming))\b/i.test(text) && /\b(chang\w*|ris\w+|rose|increas\w*|develop\w*|evolv\w*|grow\w*|go up|be|get|by|in) ?/i.test(text) && !/\b(stud(y|ies)|affect\w*|influence\w*|impact\w*|damage\w*|measured|models? (work|calculate)|calculated)\b/i.test(text))
    Object.assign(out, { act: "data", ask: yearsIn(text).length === 1 ? "value" : "trend", topic: "global mean temperature", places: said.length ? said : ["World"] });
  if (out.act === "data") {
    // All greenhouse gases, not CO2 alone, and the scenario that was named.
    if (/\b(greenhouse|ghgs?)\b/i.test(text) && !/greenhouse|ghg/i.test(out.topic)) out.topic = /\bemissions?\b/i.test(out.topic) ? out.topic.replace(/\b(co2 |carbon )?emissions?\b/i, "greenhouse gas emissions") : `greenhouse gas ${out.topic || "emissions"}`;
    if (/\blong[- ]term (targets?|goals?|strateg\w+)\b/i.test(text) && !out.scenarios.some((s) => /long|ltt|lts/i.test(s))) out.scenarios = [...out.scenarios, "long-term targets"];
  }
  if (out.act !== "data") return;
  const added = before?.act === "data" ? /^\s*and (?!in\b|for\b|the\b|what\b|how\b)([a-z ]+)\??$/i.exec(text)?.[1] : undefined;
  if (added && candidatePaths(added).length && candidatePaths(out.topic)[0] === candidatePaths(before!.topic)[0]) out.topic = added.trim();
  if (/\b(instead of|compared (to|with)|versus|vs)\b/i.test(text) && ["trend", "when"].includes(out.ask ?? "trend")) out.ask = "compare";
  if (/\b(agree|disagree|spread|diverge|consensus)\b/i.test(text)) out.ask = "agreement";
  if (/\b(below|under|less than|lower than)\s+\d/i.test(text) && /\b(when|year|get|fall|drop|go|reach|stay)\w*\b/i.test(text) && !goal.test(text)) out.ask = "when";
  if (
    out.ask === "trend" &&
    yearsIn(text).length === 1 &&
    !/\b(chang\w*|trend|until|till|by|up to|evol\w*|develop\w*|over time|path\w*|grow\w*|fall\w*|ris\w+|since|from|through|graph|chart|plot|show)\b/i.test(text)
  )
    out.ask = "value";
}

const foreignWords = /(^|[^\p{L}])(qu[eé]|c[oó]mo|por|para|cu[aá]nt\w*|cu[aá]l|una?|los|las|del|y|und|ist|der|das|wie|warum|wieviel|welche[rs]?|nicht|f[uü]r|est|les|des|pourquoi|combien|quel(le)?s?|dans|avec|pour|quant[eoai]|perch[eé]|della|dell|delle|nel|nella|sono|scendono|grazie|merci|danke|gracias|oui|ja|nein|hoe|wat is de|het|een|waarom)(?=$|[^\p{L}])/iu;
const englishWords = /\b(the|is|are|what|how|why|which|who|of|and|to|show|does|do|with|about|under|from|compare|only|same|for|it|that|this|me|you|i)\b/i;
/** Whether a message is not in English; names and symbols do not count. */
export const isForeign = (text: string) =>
  !englishWords.test(text) && (/[\u0370-\u03ff\u0400-\u04ff\u0600-\u06ff\u4e00-\u9fff]/.test(text) || foreignWords.test(text) || /[¿¡]/.test(text));
const bare: [RegExp, string][] = [
  [/^(¿?\s*(y\s+)?por qu[eé]|e?\s*perch[eé]|pourquoi|(und )?warum|waarom|γιατ[ιί])$/iu, "why?"],
  [/^(no|nein|non|nee|[oό]χι)$/iu, "no"],
  [/^(s[ií]|oui|ja|ναι)$/iu, "yes"],
  [/^(muchas )?(gracias|danke|merci|grazie|bedankt|ευχαριστ[ωώ])$/iu, "thanks"],
];
const namesIn = ["el", "es", "de", "fr", "it"].map((l) => new Intl.DisplayNames([l], { type: "region", fallback: "none" }));
/** Without accents, so that "Ελλάδας" and "ΕΛΛΑΔΑ" start alike. */
const bald = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const subjects: [RegExp, string][] = [
  [/ηλιακ|solar|solaire/, "solar electricity generation"],
  [/αιολικ|eolic|eolien|windkraft|windenergie/, "wind electricity generation"],
  [/εκπομπ|emision|emission|emissionen|emissioni/, "CO2 emissions"],
  [/ηλεκτρ|electricidad|electricite|strom|elettric/, "electricity generation"],
  [/θερμοκρασ|temperatur/, "global temperature"],
  [/ενεργει|energi/, "final energy"],
];
/**
 * The subject, places and years of a message in another language, in English, when no model can
 * translate it. Left as it is when no subject is known: a guess would answer another question.
 */
export function roughly(text: string): string {
  const said = bald(text);
  const subject = subjects.find(([p]) => p.test(said))?.[1];
  if (!subject) return text;
  const heard = said.match(/\p{L}+/gu) ?? [];
  const places = letters
    .flatMap((a) => letters.map((b) => a + b))
    .filter((code) => isoNames.of(code) && namesIn.some((names) => {
      const name = bald(names.of(code) ?? "");
      return name.length > 4 && !/\s/.test(name) && heard.some((w) => w.length > 4 && w.length - name.length < 3 && w.startsWith(name.slice(0, -1)));
    }))
    .map((code) => placesIn(isoNames.of(code)!)[0] ?? isoNames.of(code)!);
  if (/(^|[^\p{L}])(εε|ευρωπ\p{L}*|ue|eu|europ\p{L}*)(?=$|[^\p{L}])/u.test(said)) places.push("EU");
  return [subject, places.length ? `in ${[...new Set(places)].join(" and ")}` : "", yearsIn(text).length ? `${/(^|[^\p{L}])(bis|μεχρι|εως|hasta|jusqu|fino)/u.test(said) ? "until" : "in"} ${yearsIn(text).join(" and ")}` : ""].filter(Boolean).join(" ");
}

/** A message in another language, in English: every rule after it reads one language. */
export async function translate(text: string, write: Complete | undefined, trace: Decision[]): Promise<string> {
  const short = text.replace(/[?¿!¡.\s]+$/u, "").trim();
  const known = bare.find(([p]) => p.test(short))?.[1];
  if (known) return known;
  if (!isForeign(text)) return text;
  if (!write) return roughly(text);
  const done = await write({
    system: "You translate messages to English. Keep names of places, models and numbers; give places their English names. Write only the translation, on one line.\n\nMessage: ¿Cuánta electricidad solar tiene Alemania?\nEnglish: How much solar electricity does Germany have?\nMessage: et en Italie ?\nEnglish: and in Italy?",
    user: `Message: ${text.slice(0, 400).replace(/\s*\n+\s*/g, " ")}`,
    prefill: "English:",
    stop: ["\n"],
    maxTokens: 80,
  }).catch(() => undefined);
  const english = done?.text.trim();
  if (!english) return roughly(text);
  trace.push({ subject: "language", question: "What does the message say in English?", options: [{ id: "english", label: english }], choice: "english", probabilities: {}, ms: done!.ms, source: "ollama", model: done!.model, tokens: done!.tokens, outcome: "accepted" });
  return english;
}

/** Read a message with the local model, falling back to wording rules when it cannot answer. */
export async function understand(
  text: string,
  before: Request | undefined,
  write: Complete | undefined,
  trace: Decision[],
): Promise<Request> {
  const started = performance.now();
  const step = (r: Request, extra: Partial<Decision>) =>
    trace.push({
      subject: "request",
      question: "What does the message ask for?",
      options: [{ id: r.act, label: lineOf(r) }],
      choice: r.act,
      probabilities: {},
      ms: Math.round(performance.now() - started),
      source: "policy",
      outcome: "accepted",
      state: text,
      ...extra,
    });
  if (write)
    try {
      const done = await write({
        system: understandPrompt,
        user: `${before ? `Before: ${lineOf(before)}\n` : ""}Message: ${text.slice(0, 700).replace(/\s*\n+\s*/g, " ")}`,
        prefill: "Line:",
        stop: ["\n"],
        maxTokens: 70,
      });
      const read = parseLine(done.text, done.confidence);
      if (read) {
        const request = guard(read, text, before);
        step(request, {
          source: "ollama",
          model: done.model,
          confidence: done.confidence,
          probabilities: { [read.act]: done.confidence },
          tokens: done.tokens,
          reason: `The model wrote: ${done.text}`,
        });
        return request;
      }
    } catch {
      // Not reachable or too slow: the rules below still answer.
    }
  const request = takeBack(offline(text, before), text, before);
  step(request, { reason: "Read by wording rules; the local model was not available." });
  return request;
}
