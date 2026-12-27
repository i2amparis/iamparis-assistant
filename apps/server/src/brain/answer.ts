import type {
  Block,
  Card,
  Conversation,
  Decision,
  Draft,
  Followup,
  Reply,
  Source,
  TurnInput,
} from "../shared/types.ts";
import { answerOptions, linkOptions, linkPhraseOptions, links, matchOption, mentionsOption, namedPage, namedSitePage, projectLabel, regionName, terms, workspaces } from "../tools/catalog.ts";
import { curatedPage, scenarioLabel } from "../tools/curation.ts";
import { apps, appCard, libraryPath, namedApps, namedAppTypes, searchApps } from "../tools/apps.ts";
import { correctSpelling } from "../tools/spelling.ts";
import type { Results } from "../tools/results.ts";
import { facetKeys, type Focus, type StudySelection } from "../shared/types.ts";
import { facetLabel, filterStudies, inEu, namedFacets, selectionQuery, studies, studyCard, type Study } from "../tools/studies.ts";
import { buildPlan } from "../turn/analysis.ts";
import { chartFilters, planPatch, usableChart } from "../turn/chart.ts";
import { findData, oneUnit, studiesNamed, type Found } from "./data.ts";
import { canAdd, changes, comes, convert, europeanUnion, goalVerdict, isCountryCode, levels, nameOf, nearestYear, perHead, perHeadUnit, placeName, rankHeads, round, shares, wholeOf, timesReached } from "./again.ts";
import { calculate, calculationAsked, withoutCalculation, type Calculation } from "./calculate.ts";
import { composeInsight, oddNotes, type Ask } from "./insight.ts";
import { matchFaq, modelIndex, modelSheet, searchKnowledge, studyBrief, type Passage } from "./knowledge.ts";
import type { Complete } from "./llm.ts";
import { exactNames, lowerFirst, modelLabel, regionLabel, scenarioName, unitName, variableName } from "./names.ts";
import { pageAsked, pageAt, type SitePage } from "./pages.ts";
import { allStudies, asksAllStudies, availabilityReply } from "./availability.ts";
import { codesOf } from "./places.ts";
import { bind, catalogueOf, check, codeHits, farYears, leftOut, modelHits, modelNamed, readScope, samePlace, without, withoutTitles } from "./scope.ts";
import { noAnswer, rewrite, speaksTo } from "./rewrite.ts";
import { smallTalk, starters } from "./talk.ts";
import { adds, byRules, leastWord, modelsNamed, onlyScope, parseLine, lineOf, placesIn, topWord, translate, understand, yearsIn, type Request } from "./understand.ts";
import { asksShare, candidatePaths, nearestPaths } from "./variables.ts";
import type { AgentInput, Retrieve, RunAgent } from "./agent/types.ts";
import type { CompleteJson } from "./llm.ts";
import { resolveFocus } from "./focus.ts";
import { bestLine } from "./pick.ts";
import { knownScenario, sideOf } from "./side.ts";
import { excerpt, splitHeadline, writeAnswer } from "./write.ts";
import { audienceName, fullModels, libraryWords, missingName, modelStep, factAsked, modelSubject, pageWords, sharesSubject, subjectOf, subjectShare, pageFact, type PageFact, projectNamed, scopeWords, subjectWords, toolInstead, toolNamed, toolStep, toolWanted, unstated, unstatedResult, yesHolds } from "./subject.ts";

export type TurnTools = {
  api: Results;
  /** The local model; undefined when it is switched off. */
  write?: Complete;
  /** What is happening now, for the person waiting. */
  status?: (text: string) => void;
  /** A checked piece of a written answer. */
  delta?: (text: string, headline?: boolean) => void;
  /** The message was written out as a full question already (brain/rewrite.ts). */
  whole?: boolean;
  /** The local model held to a JSON schema; without it the agent does not run. */
  ask?: CompleteJson;
  /** The agent before the wording rules (brain/agent); undefined when it is switched off. */
  agent?: RunAgent;
  retrieve?: Retrieve;
  /** The reading of the message, when the agent made it: only the act is carried out. */
  request?: Request;
};
type Draftless = Omit<Reply, "trace">;

const say = (label: string, text = label): Followup => ({ label, text });
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** A headline used inside a sentence: "India has…" keeps its capital, "Global emissions…" does not. */
const inside = (s: string) => (placesIn(s.split(/\s+/).slice(0, 2).join(" ")).some((p) => s.replace(/^The /, "").toLowerCase().startsWith(p.replace(/^the /i, "").toLowerCase())) || modelsNamed(s.split(/[\s,]/)[0]).length ? s : lowerFirst(s));
const joined = (list: string[]) => (list.length < 2 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);

/** A next step that would find nothing is not offered. */
function works({ text }: Followup): boolean {
  const studiesOn = /^Studies about (.+)$/.exec(text)?.[1];
  if (studiesOn) return !/^(what|why|how|who|which)\b|\bIAM PARIS\b/i.test(studiesOn) && (facetKeys.some((k) => namedFacets(k, studiesOn).length) || (searchKnowledge(studiesOn, { limit: 1, kinds: ["study"] })[0]?.score ?? 0) >= 9);
  const user = /^Which studies use (.+)\?$/.exec(text)?.[1];
  if (user && modelId(user)) return Boolean(modelSheet(modelId(user)!)?.studies.length);
  const mapsOn = /^Interactive maps about (.+)$/.exec(text)?.[1];
  if (mapsOn) return searchApps(mapsOn, { type: namedAppTypes("interactive maps").map((t) => t.id) }).hits.length > 0;
  return true;
}
/** "12 minutes ago", "3 hours ago". */
const ago = (ms: number) => (ms < 90_000 ? "a minute ago" : ms < 90 * 60_000 ? `${Math.round(ms / 60_000)} minutes ago` : `${Math.round(ms / 3600_000)} hours ago`);
const studyByCode = (code?: string) => studies.find((s) => s.code === code);
/** The study, model or project whose page the person is on. */
function pageSubject(path = "") {
  const clean = path.split(/[?#]/)[0];
  const study = studies.find((s) => clean.startsWith(s.path.replace(/\/policy_questions$/, "")));
  const model = /^\/models\/(\d+)/.exec(clean)?.[1];
  const tool = new RegExp(`^${libraryPath}/(\\d+)`).exec(clean)?.[1];
  return { study: study?.code, model, tool: tool ? apps.find((a) => a.id === Number(tool)) : undefined };
}
/** A published path has no place in a sentence: `Emissions|CO2` becomes its name. */
const named = (sentence: string) =>
  sentence.replace(/[`“"]?\b([A-Z][\w -]*(?:\|[A-Z][\w -]*\w)+)[`”"]?/g, (_, path: string) => `“${variableName(path)}”`);
const refersHere = /\b(this|that|the|its?|their|they|here)\s*(study|model|page|chart|project)?\b/i;
const studyToCard = (study: Study, selection: StudySelection = {}, reason?: string): Card => {
  const card = studyCard(study, selection);
  return {
    kind: "study",
    title: card.title,
    summary: card.summary,
    path: card.path,
    meta: [...card.projects, plural(study.models, "model")],
    reason: reason ?? (joined(card.facets.filter((f) => f.matched).map((f) => f.label)) || undefined),
  };
};
const modelToCard = (id: string): Card | undefined => {
  const sheet = modelSheet(id);
  return sheet && { kind: "model", title: sheet.name, summary: sheet.summary && excerpt(sheet.summary, 28), path: sheet.path, meta: [sheet.type, sheet.institute].filter((m): m is string => Boolean(m)) };
};
/** A model id by full or family name; several versions of a family give the plainest one. */
function modelId(name: string): string | undefined {
  const n = name.toLowerCase();
  const said = modelIndex().find((m) => n.length > 5 && m.name.toLowerCase().includes(n));
  if (said && /-/.test(n)) return said.id;
  const family = (s: string) => s.toLowerCase().split(/[\s_-]/)[0];
  const list = modelIndex();
  const exact = list.find((m) => m.name.toLowerCase() === n);
  if (exact) return exact.id;
  return list
    .filter((m) => family(m.name) === family(n) || m.name.toLowerCase().includes(n))
    .sort((a, b) => Number(b.projects.length > 0) - Number(a.projects.length > 0) || a.name.length - b.name.length)[0]?.id;
}
const passageCards = (passages: Passage[]): Card[] =>
  passages.flatMap((p) => {
    if (p.study) {
      const study = studyByCode(p.study);
      return study ? [studyToCard(study)] : [];
    }
    if (p.model) {
      const card = modelToCard(p.model);
      return card ? [card] : [];
    }
    return p.path ? [{ kind: "page" as const, title: p.title, summary: excerpt(p.text, 22), path: p.path }] : [];
  });
/** Shown first among models that fit equally well: those with results in the main studies. */
const usualModels = ["NEMESIS", "MUSE", "GEMINI-E3", "TIAM_Grantham", "GCAM"];
/** "Below 5 Gt": the level in the unit the results use. */
export function targetIn(text: string, unit = ""): number | undefined {
  const m = /\b(?:below|under|less than|lower than|above|over|exceed|more than|pass)\s+(\d+(?:[.,]\d+)*)\s*(gt|gigatonnes?|billion|bn|mt|megatonnes?|million)\b/i.exec(text);
  if (!m) return undefined;
  const value = Number(m[1].replace(/,(?=\d{3}\b)/g, "").replace(",", "."));
  const big = /^(g|b)/i.test(m[2]);
  if (/^Mt/.test(unit)) return big ? value * 1000 : value;
  if (/^Gt/.test(unit)) return big ? value : value / 1000;
  return undefined;
}
const COUNTS: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, five: 5, ten: 10, fifteen: 15, twenty: 20, thirty: 30 };
/** "Twenty years later" after 2030 is 2050; "in ten years" counts from now. */
export function yearsLater(text: string, held: number, now = new Date().getFullYear()): string {
  // "And after that" with 2030 on the screen: the end of the period most results cover.
  if (held > now && held < 2050 && /^(and |then |what about )*(after(wards| that)?|later( on)?|beyond( that)?)\W*$/i.test(text)) return "and in 2050";
  return text.replace(/\b(in |after )?(another )?(\d{1,2}|a|one|two|three|five|ten|fifteen|twenty|thirty) (years?|decades?)( (?:later|after( that)?|further|on|earlier|before( that)?|from now))?(?=\W*$)/i, (all, lead, more, n, unit, way) => {
    if (!way && !/^in /i.test(lead ?? "")) return all;
    const by = (Number(n) || COUNTS[n.toLowerCase()]) * (/decade/i.test(unit) ? 10 : 1);
    const from = !way || /now/i.test(way) ? now : held;
    if (!from || by > 80) return all;
    const year = /earlier|before/i.test(way ?? "") ? from - by : from + by;
    return year < 2005 || year > 2100 ? all : `in ${Math.round(year / 5) * 5}`;
  });
}
/** "What did the first one find?": the study, model or tool that stood there in the last answer. */
function ordinal(text: string, conversation: Conversation): string {
  const m = /\b(?:the )?(first|second|third|fourth|last|top|other(?= (?:one|study|model|tool)\b))(?: (?:one|study|model|tool|result))?(?=\W*$|,| (?:and|what|did|does|is|please|find|found|say|says|show|shows|conclude|use|used|cover|do|about)\b)/i.exec(text);
  if (!m) return text;
  if (/other/i.test(m[1]) && !/\bthe other/i.test(m[0])) return text;
  const place = /other/i.test(m[1]) ? 1 : Math.max(0, ["first", "second", "third", "fourth"].indexOf(m[1].toLowerCase()));
  const nth = <T,>(list: T[]) => (/last/i.test(m[1]) ? list.at(-1) : list[place]);
  // The latest replies that listed something: cards, a comparison of models, a plain list.
  for (const { reply } of conversation.messages.filter((x) => x.role === "assistant").slice(-3).reverse()) {
    const cards = reply?.blocks?.flatMap((b) => (b.type === "cards" && (b.title !== "Related" || b.items.length > 1) ? b.items : [])) ?? [];
    const listed = reply?.blocks?.flatMap((b) => (b.type === "list" && !b.title ? b.items : [])) ?? [];
    if (listed.length > 1 && cards.length < 2 && nth(listed)) return text.replace(m[0], modelsNamed(nth(listed)!).length ? nth(listed)! : / scenarios?[.:]/.test(reply?.headline ?? "") ? `the scenario “${nth(listed)}”` : `“${nth(listed)}”`);
    const card = nth(cards);
    if (card && (cards.length > 1 || place === 0)) return text.replace(m[0], card.kind === "study" ? `the study “${card.title}”` : card.title);
    const table = reply?.blocks?.find((b) => b.type === "table");
    const column = table?.type === "table" && reply?.sources?.some((s) => s.kind === "model") ? nth(table.columns.slice(1).map((c) => c.label)) : undefined;
    if (column) return text.replace(m[0], column);
    const items = reply?.blocks?.flatMap((b) => (b.type === "list" ? b.items : [])) ?? [];
    const item = nth(items);
    if (item && items.length > 1) return text.replace(m[0], `“${item}”`);
  }
  return text;
}
/** A next step that would fetch the numbers already on the screen. */
function repeats(step: string, shown?: Draft["filters"]): boolean {
  if (!shown?.variable || shown.variable.length > 1 || !shown.region?.length) return false;
  if (/^(only|compare|which|when|how|what|why|studies|is|do|are|same|per)\b|\b(under|from|with|in (19|20|21)\d\d|by)\b/i.test(step)) return false;
  const places = placesIn(step);
  const here = shown.region.map((r) => placesIn(regionLabel(r))[0] ?? regionLabel(r));
  return candidatePaths(step)[0] === shown.variable[0] && (places.length ? places : ["World"]).every((p) => here.includes(p)) && here.length === Math.max(1, places.length);
}
const chatWords: Record<string, string> = { wat: "what", wht: "what", u: "you", ur: "your", r: "are", y: "why", pls: "please", plz: "please", abt: "about", rite: "right", tnx: "thanks", thx: "thanks", n: "and", bk: "back", cuz: "because", wrld: "world", togehter: "together", togther: "together", ppl: "people", shld: "should" };
/** "wat can u do": chat spelling in full words, so that every rule after it reads the same English. */
export const inFull = (text: string) => text.replace(/(?<![\w'’.&-])[a-z]+(?![\w'’.&-])/g, (w) => (Object.hasOwn(chatWords, w) ? chatWords[w] : w));
const unique = (cards: Card[]) => cards.filter((c, i) => cards.findIndex((d) => d.title === c.title) === i);

/** One turn: read the message, do what it asks in code, answer first and offer what comes next. */
export const answerTurn = (conversation: Conversation, input: TurnInput, tools: TurnTools): Promise<Reply> =>
  exactNames.run(exactNames.getStore() ?? new Set(), () => turn(conversation, input, tools));
async function turn(conversation: Conversation, input: TurnInput, tools: TurnTools): Promise<Reply> {
  const started = performance.now();
  const trace: Decision[] = [];
  /** When the oldest numbers of this turn were read, if the results service did not give them now. */
  let readAt: number | undefined;
  const whole: Results = { ...tools.api, rows: (filters) => tools.api.rows(filters, (at) => (readAt = Math.min(at, readAt ?? at))) };
  const status = tools.status ?? (() => undefined);
  const typed = "text" in input ? input.text.trim() : "";
  const raw = typed && inFull(await translate(typed, tools.write, trace));
  // "Hi, what is GCAM?" and "Thanks, and in India?" are about what follows the greeting.
  const greeted = /^(?:(?:hi|hello|hey|hiya|good (?:morning|afternoon|evening)|thanks?(?: a lot| so much| very much)?|thank you(?: so much| very much)?|thx|cheers|(?:great|perfect|cool|nice|ok|okay)(?=[,.!]|\s+thank))(?:[\s,.!–-]+|$))+/i.exec(raw)?.[0] ?? "";
  const asks = raw.slice(greeted.length);
  const body = greeted && (asks.split(/\s+/).length > 1 || /\?$/.test(asks)) && !/^(there|everyone|all|bot|assistant|for|again|mate)\b|^((that|this|it)('s| is| was)? |you('re| are|'ve been)? )?(all |very |really |so |super |quite )*(helpful|useful|great|perfect|clear|good|enough|kind|nice|helped( me)?( a lot)?|helps( a lot)?|interesting|all( i need(ed)?)?)\W*$/i.test(asks) ? asks : raw;
  // "Who is second?" after numbers is a place in their order, not an item of an earlier list.
  const heldYear = Number(conversation.last && /^data/.test(conversation.last.line) ? (parseLine(conversation.last.line)?.years.at(-1) ?? 0) : 0);
  const inOrder = conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply?.kind !== "studies" && /^data/.test(conversation.last?.line ?? "") && /^\W*(and |so )*(who|which (one|country)|what)('s| is| comes| ranks)\b[\w ]*\W*$/i.test(body) && !/\b(stud(y|ies)|models?|tools?)\b/i.test(body);
  const { text: heard, fixes } = correctSpelling(((s: string) => (inOrder ? s : ordinal(s, conversation)))(yearsLater(body, heldYear).replace(/\bczech(?: republic|ia)?\b/gi, "Czechia").replace(/(?<![\w-])CP(?![\w-])/g, "current policies").replace(/(?<![\w-])LTTs?(?![\w-])/g, "long-term targets").replace(/\bclimate[- ]neutral(ity)?\b/gi, "net zero greenhouse gas emissions")));
  if (fixes.length)
    trace.push({ subject: "spelling", question: `Read ${fixes.map(([a, b]) => `“${a}” as “${b}”`).join(", ")}.`, options: [], probabilities: {}, ms: 0, source: "policy", outcome: "accepted" });
  // What is to be left out is taken from the words and from the results before anything else is read.
  const catalogue = await catalogueOf(tools.api);
  const scope = readScope(heard, conversation.exclusions, catalogue, { inner: tools.whole, follows: /^data/.test(conversation.last?.line ?? "") });
  const { text, exclusions } = scope;
  conversation.exclusions = exclusions.length ? exclusions : undefined;
  if (scope.added.length || scope.back.length)
    trace.push({ subject: "exclusion", question: "What is left out?", options: exclusions.map((x) => ({ id: x.said, label: x.said, detail: x.values.join(", ") || undefined })), choice: exclusions.map((x) => x.said).join(", ") || "nothing", probabilities: {}, ms: 0, source: "match", outcome: "accepted", reason: scope.back.length ? `Brought back: ${scope.back.map((x) => x.said).join(", ")}.` : "The records are removed before anything is calculated." });
  /** Whether numbers or lists of this turn were read without what is left out. */
  let filtered = false;
  const api = without(whole, exclusions, () => (filtered = true));
  const chart = usableChart(input.context?.chart) ? input.context.chart : undefined;
  const here = pageSubject(input.context?.path);
  const last = conversation.last;
  const before = last ? parseLine(last.line) : undefined;
  const lastDraft = conversation.draft;
  // Models named earlier keep their exact names while they are under discussion.
  if (before?.models.length) for (const m of lastDraft?.filters.modelName ?? []) if (before.models.some((x) => modelNamed(x, [m]))) exactNames.getStore()?.add(m);
  /** What the words name exactly: only the numbers, and no text about them, can keep that. */
  const numeric = candidatePaths(text).length > 0 && (placesIn(text).length > 0 || yearsIn(text).length > 0);
  const strict = exclusions.length > 0 || codeHits(text).length > 0 || modelHits(text).some((h) => h.exact || numeric) || (numeric && studiesNamed(text).codes?.length === 1);
  let lastFound: Found | undefined;

  const remember = (request: Request, extra: { study?: string; model?: string } = {}) => {
    const earlier = conversation.last;
    const seen = [...request.places, ...(earlier?.places ?? [])];
    conversation.last = { line: lineOf(request), study: extra.study, model: extra.model, places: [...new Set(seen)].slice(0, 4) };
  };

  /** The answer to a data question, from rows that have been validated. */
  function dataReply(found: Found, request: Request, ask: Ask, extra: { simple?: boolean; question?: string } = {}): Draftless {
    conversation.draft = found.draft;
    lastFound = found;
    remember(request, { study: found.draft.filters.workspace_code?.[0] });
    const insight = composeInsight({
      plan: found.plan,
      ask,
      question: extra.question ?? text,
      assumed: found.assumed,
      years: request.years,
      simple: extra.simple,
      target: targetIn(text, found.plan.rows[0]?.unit),
      notice: found.notices.join(" ") || undefined,
      alternatives: found.alternatives,
    });
    const shown = request.years.length > 1 ? found.plan.years.filter((y) => request.years.includes(y)) : found.plan.years;
    return {
      kind: "result",
      ...insight,
      notes: [...insight.notes, ...found.notes],
      plan: found.plan,
      filters: found.plan.filters,
      years: shown,
      url: "https://iamparis.eu/analysis",
      actions: [{ type: "chart.apply", label: chart ? "Apply to my chart" : "Open in the Studio", patch: planPatch({ ...found.plan, years: shown }) }],
    };
  }

  /** "Do we stay below 1.5 degrees?" is a yes or no, read from every model's whole path. */
  function goalReply(reply: Draftless, found: Found): Draftless {
    if (!/^Temperature/.test(found.plan.filters.variable?.[0] ?? "")) return reply;
    const scenario = found.plan.filters.scenario?.[0];
    const rows = found.plan.rows.filter((r) => r.scenario === scenario).map((r) => ({ ...r, modelName: modelLabel(r.modelName) }));
    const verdict = goalVerdict(text, rows, scenario ? ` under ${lowerFirst(scenarioName(scenario))}` : "", yearsIn(text)[0]);
    return verdict ? { ...reply, ...verdict } : reply;
  }

  /** What we do not have, said plainly, with the nearest things we do have. */
  function nothingFor(topic: string, place?: string): Draftless {
    const near = searchKnowledge(topic, { limit: 6, kinds: ["study", "model"] }).filter((h) => h.passage.study || h.passage.model);
    const tool = searchApps(topic).hits?.[0]?.app;
    const cards = unique([...passageCards(near.map((h) => h.passage)).slice(0, 2), ...(tool ? [appToCard(tool.id)!] : [])]);
    return {
      kind: "answer",
      headline: `IAM PARIS has no published results on ${topic || "that"}${place ? ` for ${placeName(place)}` : ""}.`,
      text: cards.length ? "These come closest." : "It covers emissions, energy, electricity, prices and the economy from climate and energy models.",
      blocks: cards.length ? [{ type: "cards", items: cards }] : [],
      followups: [
        ...(place ? [say(`CO2 emissions for ${place}`)] : []),
        say("What data does IAM PARIS have?"),
        say(`Studies about ${topic || "energy"}`),
      ],
    };
  }

  /**
   * After a ranking of countries, a year, a scenario or "World" changes the ranking; a country or a
   * model is looked at among the countries that were ranked.
   */
  async function rankAgain(request: Request, ranking: string): Promise<Draftless> {
    const said = placesIn(text);
    const named = said.filter((p) => !/^(world|eu)$/i.test(p));
    const years = /\b(today|currently|right now)\b/i.test(text) ? ["2025"] : (yearsIn(text).length ? yearsIn(text) : (before?.years ?? [])).slice(-1);
    const ask = leastWord.test(text) ? "lowest" : topWord.test(text) ? "highest" : (before?.ask ?? "highest");
    const europe = said.includes("EU") || (!said.includes("World") && (/\b(eu|europe\w*)\b/i.test(ranking) || Boolean(before?.places.includes("EU"))));
    const goal = ranking
      .replace(/\b(19|20|21)\d\d\b/g, "")
      .replace(ask === "lowest" ? /\b(highest|most|largest|biggest)\b/i : /\b(lowest|least|smallest)\b/i, ask === "lowest" ? "lowest" : "highest")
      .replace(europe ? /$^/ : /\b(in|of|within|across) (the )?(eu|europe\w*)( (countries|members?( states)?))?\b|\b(eu|european)\b/gi, "")
      .replace(/\s+/g, " ");
    const same = { ...request, act: "data" as const, topic: before!.topic, ask: ask as Request["ask"], years, by: "rules" as const };
    let reply: Draftless;
    const again = europe && !/\beu|europe/i.test(goal) ? `${goal} in the EU` : goal;
    if (named.length < 2) reply = await data({ ...same, places: europe ? ["EU"] : [] }, { as: again, question: goal, among: named[0] });
    else {
      const ranked = [...new Set((lastDraft?.filters.region ?? []).map(regionLabel))].filter((p) => !/^(world|eu)$/i.test(p));
      const topic = `${ask} ${before!.topic}`;
      reply = await data({ ...same, places: [...new Set([...ranked.slice(0, 7), ...named])] }, { as: topic, question: goal, among: named[0] });
    }
    if (conversation.last) conversation.last.ranking = goal;
    return reply;
  }

  /** "And in China?" after a share or a figure per person: the same measure for the new place, year or scenario. */
  async function sameMeasure(request: Request, measure: string): Promise<Draftless | undefined> {
    const said = placesIn(text);
    const places = said.length ? (adds.test(text) ? [...new Set([...before!.places, ...said])] : said) : before!.places;
    const years = (yearsIn(text).length ? yearsIn(text) : /\b(today|now|currently|right now|this year)\b/i.test(text) ? ["2025"] : before!.years).slice(-1);
    const where = `${places.length ? ` in ${joined(places)}` : ""}${years.length ? ` in ${years[0]}` : ""}${request.scenarios.length ? ` under ${joined(request.scenarios)}` : ""}`;
    kept = measure;
    if (measure === "person") {
      const reply = await perPersonAsked(`${variableName(lastDraft!.filters.variable![0])} per person${where}`);
      // The place and the year stay for the next step, apart from the subject.
      if (reply && conversation.last) conversation.last = { ...conversation.last, line: lineOf({ ...before!, places, years, scenarios: request.scenarios }) };
      return reply;
    }
    // "And wind?": the same share of another source.
    const source = /\b(solar|wind|coal|gas|oil|nuclear|hydro\w*|biomass|renewables)\b/i;
    const other = /^(?:and |what about |how about )*(solar|wind|coal|gas|oil|nuclear|hydro\w*|biomass|renewables)$/i.exec(text.replace(/[?!.\s]+$/, ""))?.[1];
    if (other && source.test(measure)) kept = measure.replace(source, other);
    return data({ ...request, topic: other ? (source.test(before!.topic) ? before!.topic.replace(source, other) : other) : before!.topic, places, years, ask: years.length ? "value" : "trend" }, { as: `${kept}${where}`, question: `${kept}${where}` });
  }
  let kept: string | undefined;
  /** What a share question asks for, without its place and year; undefined when they cannot be told apart. */
  function shareAsked(): string | undefined {
    if (!asksShare.test(text) || /\b(since|change\w*|fall\w*|rise\w*|grow\w*)\b/i.test(text)) return undefined;
    const bare = text
      .replace(/[?!.]+\s*$/, "")
      .replace(/\b(?:in|for|by|across) (?:the )?[\p{L}\d .-]+?(?=\s+\b(?:in|for|by|under|and|is|are|comes?)\b|,|$)/giu, (m) => (placesIn(m).length || yearsIn(m).length ? "" : m))
      .replace(/\s+/g, " ")
      .trim();
    if (candidatePaths(bare).length && !placesIn(bare).length && !yearsIn(bare).length) return bare;
    const v = conversation.draft?.filters.variable;
    const total = v?.length === 1 && !candidatePaths(text).length ? v[0].split("|").slice(0, -1).join("|") : "";
    return total ? `what share of ${lowerFirst(variableName(total))} is ${lowerFirst(variableName(v![0]))}` : undefined;
  }

  type DataExtra = { simple?: boolean; question?: string; ask?: Ask; as?: string; among?: string };
  /** Numbers, held to what was named: exact models and scenario codes go in, and what the rows do not keep is said first. */
  async function data(request: Request, extra: DataExtra = {}): Promise<Draftless> {
    const far = extra.as ? [] : farYears(text);
    request = bind(request, text, exclusions, !extra.as);
    // "Compare with GCAM-PR 5.3", after numbers of gcam: the GCAM from before is the record that was shown.
    const shown = lastDraft?.filters.modelName;
    if (shown?.length === 1 && request.models.length > 1) request = { ...request, models: [...new Set(request.models.map((m) => (request.models.some((x) => x !== m && x !== shown[0] && modelNamed(m, [x])) && modelNamed(m, shown) ? shown[0] : m)))] };
    lastFound = undefined;
    const reply = await numbers(far.length ? { ...request, years: request.years.filter((y) => yearsIn(text).includes(y)) } : request, extra);
    const found = lastFound as Found | undefined;
    if (reply.kind !== "result" || !found) return exclusions.length && !found && reply.kind === "answer" ? ((await nothingLeft(request, extra)) ?? reply) : reply;
    lastFound = undefined;
    const rows = found.plan.rows;
    const elsewhere = await inOtherStudies(request, found, extra);
    const gaps = check({ request, years: yearsIn(text).length ? request.years : [], exclusions }, rows, found.gaps).flatMap((g) => {
      // Those another study has are given from there; only the rest is missing.
      const rest = g.code === "model_not_kept" && elsewhere.length ? request.models.filter((m) => g.text.includes(m) && !modelNamed(m, found.plan.filters.modelName!, request.models) && !elsewhere.some((s) => s.startsWith(`${m} gives`))) : undefined;
      return !rest ? [g] : rest.length ? [{ ...g, text: `${joined(rest)} ${rest.length === 1 ? "has" : "have"} no results on this.` }] : [];
    });
    const last = Math.max(...rows.flatMap((r) => Object.entries(r.years).filter(([, v]) => v !== null).map(([y]) => Number(y))));
    // It may have them with what is left out.
    if (exclusions.some((x) => x.dimension !== "region")) for (const g of gaps) if (/_not_kept$/.test(g.code) && / no results | did not report /.test(g.text)) g.text = `With ${joined(exclusions.map((x) => x.said))} left out, ${g.text}`;
    if (far.length) gaps.unshift({ code: "year_outside", text: `There are no results for ${joined(far)}: the numbers on this stop at ${last}.` });
    trace.push({ subject: "check", question: "Do these numbers keep what was named?", options: gaps.map((g) => ({ id: g.code, label: g.text })), choice: [...new Set(gaps.map((g) => g.code))].join(", ") || "kept", probabilities: {}, ms: 0, source: "policy", outcome: gaps.length ? "none" : "accepted", reason: gaps.map((g) => g.text).join(" ") || "Places, models, scenarios, years and exclusions are those of the rows." });
    // No figure stands in for one of a year that no model reaches.
    if (far.length && !request.years.length)
      return { kind: "answer", headline: gaps[0].text, text: `Models here do not go further, and nothing is estimated beyond them [1].`, sources: reply.sources?.slice(0, 1), blocks: [], followups: [say(`Show ${last}`, `${upper(request.topic || variableName(found.plan.filters.variable![0]))}${request.places.length ? ` in ${joined(request.places)}` : ""} in ${last}`), ...(reply.followups ?? []).slice(0, 2)] };
    const same = (found.namesakes ?? []).filter((x) => x.others.length);
    const names = same.map((x) => `${x.said} here is the model record “${x.used}”; ${joined(x.others.slice(0, 4))} ${x.others.length === 1 ? "has" : "have"} this too, in other studies.`);
    const text2 = [...elsewhere, reply.text, ...names].filter(Boolean).join(" ");
    return gaps.length ? { ...reply, headline: gaps.map((g) => g.text).join(" "), text: `${reply.headline} ${text2}` } : { ...reply, text: text2 };
  }
  /** Numbers the agent looked up itself, held to what this message names; asked again when a model or scenario was exchanged. */
  async function heldTo(outcome: { reply: Draftless; last?: Conversation["last"]; draft?: Conversation["draft"] }): Promise<Draftless | undefined> {
    const { reply } = outcome;
    const line = outcome.last && parseLine(outcome.last.line);
    if (reply.kind !== "result" || !reply.plan || !line || trace.some((t) => t.subject === "check")) return undefined;
    const { rows, filters } = reply.plan;
    const own = bind({ ...line, models: [], scenarios: [], places: (filters.region ?? []).length < 3 ? placesIn(text) : [], years: yearsIn(text) }, text, exclusions);
    const gaps = check({ request: own, years: own.years, exclusions }, rows);
    if (gaps.some((g) => g.code !== "year_outside")) {
      const compares = /\b(compar\w+|versus|vs|against|alongside)\b/i.test(text);
      const models = own.models.length ? [...new Set([...(compares && own.models.length === 1 && (filters.modelName ?? []).length < 3 ? filters.modelName! : []), ...own.models])] : line.models.filter((m) => modelHits([...conversation.messages.flatMap((x) => (x.role === "user" ? (x.text ?? []) : [])), text].join(" / ")).some((h) => modelNamed(h.said, [m]) || modelNamed(m, [h.said])));
      // Scenarios that were only shown do not bind the new lookup; those somebody named do.
      const asked = conversation.messages.flatMap((x) => (x.role === "user" ? (x.text ?? []) : [])).reverse().map((t) => bind({ ...line, models: [], scenarios: [] }, t).scenarios).find((s) => s.length);
      const scenarios = own.scenarios.length ? own.scenarios : line.scenarios.length ? (asked ?? []) : [];
      const goal = outcome.draft?.goal ?? text;
      const again = await data({ ...line, models, scenarios, places: own.places.length ? own.places : line.places }, { as: goal, question: goal }).catch(() => undefined);
      if (again && again.kind !== "error") return again;
    }
    trace.push({ subject: "check", question: "Do these numbers keep what was named?", options: gaps.map((g) => ({ id: g.code, label: g.text })), choice: [...new Set(gaps.map((g) => g.code))].join(", ") || "kept", probabilities: {}, ms: 0, source: "policy", outcome: gaps.length ? "none" : "accepted", reason: gaps.map((g) => g.text).join(" ") || "Places, models, scenarios, years and exclusions are those of the rows." });
    if (gaps.length) Object.assign(reply, { headline: gaps.map((g) => g.text).join(" "), text: `${reply.headline} ${reply.text}` });
    return undefined;
  }
  /** Models named together that no single study has: the figure of each missing one, from the study that has it. */
  async function inOtherStudies(request: Request, found: Found, extra: DataExtra): Promise<string[]> {
    const { modelName, variable, region, workspace_code } = found.plan.filters;
    const missing = request.models.filter((m) => !modelNamed(m, modelName!, request.models));
    if (!missing.length || missing.length === request.models.length || variable!.length > 1) return [];
    const year = request.years.length === 1 ? request.years[0] : "2050";
    const figure = (plan: Found["plan"]) => {
      const at = levels(plan.rows.filter((r) => r.scenario === plan.filters.scenario![0]), "region", year)[0];
      return at && `${round(at.value)} ${plan.rows[0].unit.replace(/\/yr\b/, " a year")} in ${year}${plan.filters.scenario![0] ? ` under ${lowerFirst(scenarioName(plan.filters.scenario![0]))}` : ""}`;
    };
    const out = await Promise.all(missing.map(async (m) => {
      const codes = await Promise.all(workspaces.map(async (w) => (w.code !== workspace_code![0] && ((await api.distinct("modelName", { workspace_code: [w.code], variable }).catch(() => [] as string[])).includes(m) || !request.models.some((x) => x !== m && x.toLowerCase() === m.toLowerCase())) ? [] : [w.code])));
      const goal = modelHits(extra.as ?? text).reduceRight((t, h) => (h.said === m ? t : t.slice(0, h.start) + t.slice(h.end)), extra.as ?? text);
      const own = await findData({ ...request, models: [m] }, goal, api, [], { avoid: codes.flat() }).catch(() => undefined);
      if (own?.kind !== "found" || own.gaps?.length || own.plan.filters.variable?.[0] !== variable![0] || regionLabel(own.plan.filters.region![0]) !== regionLabel(region![0])) return undefined;
      const said = figure(own.plan);
      return said && `${m} gives ${said}, in another study (“${studyByCode(own.plan.filters.workspace_code![0])?.title}”).`;
    }));
    const said = out.filter((s): s is string => Boolean(s));
    if (!said.length) return [];
    const here = modelName!.length === 1 ? figure(found.plan) : undefined;
    return [...(here ? [`${modelName![0]} gives ${here} (“${studyByCode(workspace_code![0])?.title}”).`] : []), ...said, "Two studies differ in more than the model, so compare them with care."];
  }
  /** "Are GCAM and gcam the same?", "GCAM or GCAM-PR": which records there are and which studies they come from. */
  async function sameModel(): Promise<Draftless | undefined> {
    const hits = modelHits(text).filter((h) => h.ids.length);
    if (!/\b(same|identical|differ\w*|distinct)\b/i.test(text) || candidatePaths(text).length || new Set(hits.map((h) => h.said)).size !== 2) return undefined;
    const [a, b] = hits.map((h) => (h.ids.includes(h.said) ? [h.said, ...h.ids.filter((m) => m !== h.said && h.exact)] : h.ids));
    if (!hits[0].ids.some((m) => hits[1].ids.includes(m)) && hits[0].said.toLowerCase() !== hits[1].said.toLowerCase()) return undefined;
    const where = async (ids: string[]) => joined((await Promise.all(ids.map(async (m) => { const own = (await tools.api.distinct("workspace_code", { modelName: [m] }).catch(() => [])).flatMap((c) => (/^demo/.test(c) ? [] : (studyByCode(c)?.title ?? []))); return own.length ? `${m} in ${joined(own.slice(0, 4).map((t) => `“${t}”`))}` : undefined; }))).filter((s): s is string => Boolean(s)));
    const [first, second] = [await where(a), await where(b.filter((m) => !a.includes(m)))];
    if (!first || !second) return undefined;
    return { kind: "answer", headline: `${hits[0].said} and ${hits[1].said} are separate records in the results, from different studies.`, text: `${first}. ${upper(second)}. They belong to one family of models, but versions and settings differ between studies, and the site does not record how; so a figure here always names its record and study.`, sources: [{ n: 1, kind: "page", title: "Results", path: "/results" }], blocks: [], followups: [say(`What is ${hits[0].said.split(/[\s_-]/)[0]}?`), say("Compare them on world CO2", `World CO2 emissions in 2050 in ${a[0]} and ${b.find((m) => !a.includes(m))}`)] };
  }
  /** A model that ran in a study but has no page: where its results are, not the page of another one. */
  async function onlyResults(): Promise<Draftless | undefined> {
    const [hit, ...more] = modelHits(text);
    if (!hit || more.length || hit.ids.length !== 1 || modelsNamed(hit.said).some((m) => modelSheet(m)) || modelHits(`model ${hit.said}`, { models: modelIndex().map((m) => m.name), scenarios: [] }).length > 0 || !/^\W*(describe|explain|what (is|are)|what's|tell me|who (made|built|developed)|about)\b/i.test(text)) return undefined;
    const own = (await api.distinct("workspace_code", { modelName: hit.ids }).catch(() => [])).filter((c) => !/^demo/.test(c)).flatMap((c) => studyByCode(c) ?? []);
    if (!own.length) return undefined;
    return { kind: "answer", headline: `${hit.ids[0]} is a model with results here, but it has no page in the model catalogue.`, text: `It was used in ${joined(own.slice(0, 4).map((s) => `“${s.title}”`))} [1]. What it covers is not documented on this site.`, sources: [{ n: 1, kind: "study", title: own[0].title, path: own[0].path }], blocks: [], followups: [say("What is that study about?", `What is the study “${own[0].title}” about?`), say("Which models have a page?", "Which models are documented?")] };
  }
  /** When only what was left out had results, that is the answer. */
  async function nothingLeft(request: Request, extra: DataExtra): Promise<Draftless | undefined> {
    const found = await findData(request, extra.as ?? text, whole, [], {}).catch(() => undefined);
    if (found?.kind !== "found") return undefined;
    const { variable, region, modelName } = found.plan.filters;
    const what = `${lowerFirst(variableName(variable![0]))}${region!.length === 1 ? ` in ${placeName(region![0])}` : ""}`;
    return { kind: "answer", headline: `Nothing is left on ${what} once ${joined(exclusions.map((x) => (x.dimension === "workspace_code" ? `“${x.said}”` : x.said)))} ${exclusions.length === 1 && !/s$/.test(exclusions[0].said) ? "is" : "are"} left out.`, text: modelName!.length < 4 ? `The results on it come from ${joined([...new Set(modelName!.map(modelLabel))])}.` : "", blocks: [], followups: [say("Leave nothing out", "Include everything again"), say("What data does IAM PARIS have?")] };
  }

  async function numbers(request: Request, extra: DataExtra = {}): Promise<Draftless> {
    if (last?.ranking && !extra.as && before?.act === "data" && lastDraft && onlyScope(text)) return rankAgain(request, last.ranking);
    if (last?.measure && !last.measure.startsWith("calc ") && !kept && !extra.as && before?.act === "data" && lastDraft?.filters.variable?.length && (onlyScope(text) || (last.measure !== "person" && /^(and |what about |how about )*(solar|wind|coal|gas|oil|nuclear|hydro\w*|biomass|renewables)\W*$/i.test(text)))) {
      const same = await sameMeasure(request, last.measure);
      if (same) return same;
    }
    status(`Looking up ${request.topic || "results"}${request.places.length ? ` for ${joined(request.places)}` : ""}`);
    // A few words with no place in them are about the place the talk was about.
    if (!request.places.length && before && text.split(/\s+/).length <= 5 && !/\b(world\w*|global\w*|countr\w+|everywhere|most|highest|lowest)\b/i.test(text)) {
      const place = last?.places?.[0];
      if (place && !/^world$/i.test(place)) request = { ...request, places: [place] };
    }
    const continues = before?.act === "data" && request.topic.toLowerCase() === before.topic.toLowerCase();
    // "Coal use in China if countries keep their pledges" does not ask for countries.
    const from = {
      study: chart?.workspace ?? (continues ? last?.study : (here.study ?? (before?.act === "study" ? last?.study : undefined))),
      previous: lastDraft,
    };
    const asIs = extra.as ?? text.replace(/\b(if|when|once) (all |the |most )*countries\b/i, "$1 they");
    let found = await findData(request, asIs, api, trace, from);
    /** What was asked for is not what is shown: the first sentence says so and names what is. */
    let insteadOf = "";
    if (found.kind === "missing" && (!extra.as || calc)) {
      const near = await nearestTo(request, asIs, from);
      if (near) [found, insteadOf] = [near.found, near.said];
    } else if (found.kind === "found") {
      const at = found.notices.findIndex((n) => /so this shows the closest there is\.$|^There are no separate numbers for /.test(n));
      if (at >= 0) insteadOf = found.notices.splice(at, 1)[0].replace(/, so this (shows the closest there is|covers the whole sector)\.$/, `; the nearest is ${lowerFirst(variableName(found.plan.filters.variable![0]))}.`).replace(/^./, (c) => c.toUpperCase()).replace(/\bco2\b/g, "CO2");
    }
    if (found.kind === "missing") {
      remember(request);
      if (found.what === "place" && found.place && found.places?.length) {
        const names = found.places.map((r) => regionName(r) ?? r).filter((r) => !/_/.test(r));
        const offer = ["World", "EU", ...names].filter((r, i, all) => all.indexOf(r) === i && (found.places!.includes(r) || names.includes(r)));
        return {
          kind: "answer",
          headline: `No study here publishes ${found.topic} for ${placeName(found.place)}.`,
          text: offer.length && found.places.length <= 3 ? `It is published for ${joined(offer.map((p) => placeName(p)))} only.` : `It is published for ${plural(found.places.length, "other region")}${offer.length ? `, such as ${joined(offer.slice(0, 4).map((p) => placeName(p)))}` : ""}.`,
          followups: offer.slice(0, 3).map((r) => say(`${upper(found.topic)} for ${r}`)),
        };
      }
      if (found.what === "topic" && (searchKnowledge(text, { limit: 1 })[0]?.score ?? 0) >= 12) return explain({ ...request, act: "study" });
      return nothingFor(found.topic, found.what === "topic" ? undefined : found.place);
    }
    status(`Reading ${plural(found.plan.filters.modelName?.length ?? 1, "model")}`);
    await offerable(found);
    const reply = goalReply(dataReply(found, request, extra.ask ?? request.ask ?? "trend", extra), found);
    if (calc) return calculated(reply, found, insteadOf);
    if (insteadOf) Object.assign(reply, { headline: insteadOf, text: `${reply.headline} ${reply.text}` });
    const WHEN = /\b(when|by what year|which year|how (soon|fast|long))\b/i;
    const TIMES = /\b(doubles?|doubled|triples?|tripled|hal(?:f|ve[sd]?))\b/i;
    // "And with the pledges" after "by when is it half" asks the same of another scenario or place.
    const earlier = conversation.messages.filter((m) => m.role === "user").at(-1)?.text ?? "";
    const when = WHEN.test(text) ? text : before?.act === "data" && WHEN.test(earlier) && (onlyScope(text) || request.scenarios.length > 0) && text.split(/\s+/).length <= 6 ? earlier : "";
    const times = TIMES.exec(when)?.[1].toLowerCase();
    const factor = !times ? 0 : /^d/.test(times) ? 2 : /^t/.test(times) ? 3 : 0.5;
    const drawn = found.plan.rows.filter((r) => r.scenario === found.plan.filters.scenario?.[0]);
    const each = factor && found.plan.filters.variable?.length === 1 && found.plan.filters.region!.length > 1 ? found.plan.filters.region!.slice(0, 4).flatMap((region) => { const own = timesReached(drawn.filter((r) => r.region === region), factor); return own ? [{ region, ...own }] : []; }) : [];
    const reached = factor && !each.length ? timesReached(drawn, factor) : undefined;
    if (each.length > 1 && reply.kind === "result") {
      const under = found.plan.filters.scenario?.[0] ? ` under ${lowerFirst(scenarioName(found.plan.filters.scenario[0]))}` : "";
      reply.text = `${reply.headline} ${reply.text}`;
      reply.headline = `When ${lowerFirst(variableName(found.plan.filters.variable![0]))} ${/s$/.test(variableName(found.plan.filters.variable![0])) ? "are" : "is"} at ${factor === 0.5 ? "half" : factor === 2 ? "twice" : "three times"} the 2020 level${under}: ${joined(each.map((x) => `${placeName(x.region)} ${x.year ? `by ${x.year}` : `not by ${x.last} (then ${round(x.ratio * 100)}%)`}`))}.`;
    }
    if (reached && reply.kind === "result") {
      const verb = /^d/.test(times!) ? "doubles" : /^t/.test(times!) ? "triples" : "halves";
      const under = found.plan.filters.scenario?.[0] ? ` under ${lowerFirst(scenarioName(found.plan.filters.scenario[0]))}` : "";
      const what = `${lowerFirst(variableName(found.plan.filters.variable![0]))} in ${placeName(found.plan.filters.region![0])}`;
      reply.text = `${reply.headline} ${reply.text}`;
      reply.headline = reached.year
        ? `By ${reached.year}, ${what} ${/\b(emissions|prices|vehicles|cars|costs)\b/i.test(what.split(" in ")[0]) ? "are" : "is"} at ${verb === "halves" ? "half the 2020 level or less" : verb === "doubles" ? "twice the 2020 level or more" : "three times the 2020 level or more"}${under}.`
        : `Not by ${reached.last}: ${what} ${/\b(emissions|prices|vehicles|cars|costs)\b/i.test(what.split(" in ")[0]) ? "are" : "is"} then at ${round(reached.ratio * 100)}% of its 2020 level${under}.`;
    }
    // "When does solar overtake" after solar and wind: the first year it is ahead for good.
    const two = before?.act === "data" && lastDraft?.filters.variable?.length === 2 && lastDraft.filters.region?.length === 1 ? lastDraft.filters : undefined;
    if (two && reply.kind === "result" && WHEN.test(text) && /\b(overtak\w*|pass(es)?|exceeds?|ahead|surpass\w*|catch(es)? up)\b/i.test(text) && text.split(/\s+/).length <= 8) {
      const rows = oneUnit(await api.rows({ ...two, scenario: two.scenario?.slice(0, 1) })).rows;
      const both = rows.filter((r) => two.variable!.every((v) => rows.some((x) => x.modelName === r.modelName && x.variable === v)));
      const [first] = candidatePaths(text);
      const one = two.variable!.find((v) => v === first) ?? two.variable![0];
      const other = two.variable!.find((v) => v !== one)!;
      const path = [...new Set(both.flatMap((r) => Object.keys(r.years)))].filter((y) => y >= "2020" && y <= "2050").sort().flatMap((year) => {
        const [a, b] = [one, other].map((v) => levels(both, "variable", year).find((x) => x.of === v));
        return a && b && a.models === b.models ? [{ year, a: a.value, b: b.value }] : [];
      });
      const from = path.findLastIndex((x) => x.a <= x.b) + 1;
      const study = studyByCode(two.workspace_code?.[0]);
      if (path.length > 1 && study) {
        const [x, y] = [lowerFirst(variableName(one)), lowerFirst(variableName(other))];
        const at = path[Math.min(from, path.length - 1)];
        const unit = rows[0].unit.replace(/\/yr\b/, " a year");
        const under = two.scenario?.[0] ? ` under ${lowerFirst(scenarioName(two.scenario[0]))}` : "";
        const place = placeName(two.region![0]);
        Object.assign(conversation, { last, draft: lastDraft });
        return { kind: "answer", headline: from >= path.length ? `Not by ${at.year}: ${x} in ${place} stays below ${y}${under}.` : from === 0 ? `It is ahead from the start: ${x} in ${place} is above ${y} in every year from ${at.year}${under}.` : `By ${at.year}, ${x} in ${place} is above ${y}${under}.`, text: `In ${at.year} it is ${round(at.a)} against ${round(at.b)} ${unit} [1]. These are medians of the models that report both, so single models can cross earlier, later or not at all.`, sources: [studySource(study)], blocks: [], followups: [say("How far do the models agree?"), say("Make it a table")] };
      }
    }
    // "When does it drop below 50%": the first year the middle share crosses the line.
    const line = WHEN.test(text) ? /\b(?:below|under|above|over|past|reach\w*|hits?|pass\w*|exceeds?|to)\s+(?:the )?(\d{1,2}(?:\.\d)?|half|a quarter|a third)\s*(?:%|percent|per cent)?/i.exec(text)?.[1] : undefined;
    const parts = found.plan.filters.variable ?? [];
    if (line && reply.kind === "result" && parts.length === 2 && found.plan.filters.region?.length === 1 && /\d%/.test(reply.headline ?? "")) {
      const [whole, part] = parts[1].startsWith(parts[0]) ? parts : [parts[1], parts[0]];
      const limit = /half/i.test(line) ? 50 : /quarter/i.test(line) ? 25 : /third/i.test(line) ? 33.3 : Number(line);
      const models = [...new Set(drawn.map((r) => r.modelName))];
      const one = (model: string, variable: string, year: string) => drawn.find((r) => r.modelName === model && r.variable === variable)?.years[year];
      const share = [...new Set(drawn.flatMap((r) => Object.keys(r.years)))].filter((y) => y >= "2020").sort().flatMap((year) => {
        const own = models.flatMap((m) => { const [a, b] = [one(m, part, year), one(m, whole, year)]; return typeof a === "number" && typeof b === "number" && b > 0 ? [(a / b) * 100] : []; }).sort((a, b) => a - b);
        return own.length ? [{ year, n: own.length, value: own.length % 2 ? own[(own.length - 1) / 2] : (own[own.length / 2 - 1] + own[own.length / 2]) / 2 }] : [];
      }).filter((x, _i, list) => x.n === list[0].n);
      if (part.startsWith(whole) && share.length > 1) {
        const under = found.plan.filters.scenario?.[0] ? ` under ${lowerFirst(scenarioName(found.plan.filters.scenario[0]))}` : "";
        const falls = share[0].value > limit;
        const hit = share.find((x) => (falls ? x.value <= limit : x.value >= limit));
        const what = `the share of ${lowerFirst(variableName(part))} in ${placeName(found.plan.filters.region[0])}`;
        reply.text = `${reply.headline} ${reply.text}`;
        reply.headline = hit ? `By ${hit.year}, ${what} is ${falls ? "below" : "above"} ${round(limit)}%, at ${round(hit.value)}%${under}.` : `Not by ${share.at(-1)!.year}: ${what} is then at ${round(share.at(-1)!.value)}%${under}.`;
      }
    }
    // Another study means other models and assumptions: a number that moved for that reason says so.
    const [was, is] = [lastDraft?.filters.workspace_code?.[0], found.plan.filters.workspace_code?.[0]];
    if (before?.act === "data" && was && is && was !== is && reply.kind === "result" && lastDraft!.filters.variable?.some((v) => found.plan.filters.variable?.includes(v)) && !/another study/.test(reply.text) && studyByCode(is)) reply.text += `\n\nThese numbers come from another study than before, “${studyByCode(is)!.title}”, so the two answers do not have to match.`;
    if (found.notes.some((n) => /^Ranked among/.test(n)) && conversation.last) conversation.last.ranking = extra.as ?? text;
    const start = /\b(?:after|beyond|past|post)[- ](20\d\d)\b/i.exec(text)?.[1];
    const end = String(Math.max(...found.plan.rows.flatMap((r) => Object.entries(r.years).filter(([, v]) => v !== null).map(([y]) => Number(y)))));
    if (start && Number(end) <= Number(start)) {
      reply.text = `${reply.headline} ${reply.text}`;
      reply.headline = `These results stop at ${end}, so there is nothing after it.`;
    }
    if (extra.among && found.standing) {
      const list = found.standing.filter((x) => !x.only);
      const at = list.findIndex((x) => x.place === extra.among);
      const own = found.standing.find((x) => x.only && x.place === extra.among);
      const scenario = found.plan.filters.scenario?.[0];
      const under = scenario ? ` under ${lowerFirst(scenarioName(scenario))}` : "";
      const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
      reply.text = `${reply.headline} ${reply.text}`;
      const unit = found.plan.rows[0].unit.replace(/\/yr\b/, " a year");
      if (own) reply.headline = `${upper(placeName(own.region))} is not ranked, because only ${joined(own.only!)} ${own.only!.length === 1 ? "reports" : "report"} it: ${own.change ? `a change of ${round(own.value)} ${unit} from 2020 to ${own.year}` : `${round(own.value)} ${unit} in ${own.year}`}${under}.`;
      else if (at < 0) reply.headline = `${upper(placeName(extra.among))} is not in this ranking: these models do not report it on its own.`;
      else {
        const { region, value, year, change } = list[at];
        reply.headline = `${upper(placeName(region))} ranks ${nth(at + 1)} of ${list.length} countries in ${year}, ${change ? `with a change of ${round(value)} ${unit} from 2020` : `at ${round(value)} ${unit}`}${under}.`;
      }
    }
    // "When does China stop using coal": the end is not in sight, and that is the answer.
    if (/\b(when|what year)\b/i.test(text) && /\b(stop\w*|quit\w*|phase\w* out|phase[- ]?out|get rid|run out|disappear\w*|give up|ends?)\b/i.test(text) && found.plan.filters.variable?.length === 1 && found.plan.filters.region?.length === 1) {
      const scenario = found.plan.filters.scenario?.[0];
      const [now] = levels(found.plan.rows.filter((r) => r.scenario === scenario), "variable", "2020");
      const [then] = levels(found.plan.rows.filter((r) => r.scenario === scenario), "variable", "2050");
      if (now && then && now.value > 0 && then.value / now.value > 0.05) {
        const name = variableName(found.plan.filters.variable[0]);
        reply.text = `${reply.headline} ${reply.text}`;
        reply.headline = `Not by 2050${scenario ? ` under ${lowerFirst(scenarioName(scenario))}` : ""}: ${lowerFirst(name)} in ${placeName(found.plan.filters.region[0])} is then still at ${round((then.value / now.value) * 100)}% of its 2020 level.`;
        reply.followups = [say("Which scenario gets closest?"), ...(reply.followups ?? [])];
      }
    }
    // "Add Sweden" to wind and solar in Denmark: every place gets its own numbers.
    const many = found.plan.filters;
    if (adds.test(text) && (many.region?.length ?? 0) > 1 && (many.variable?.length ?? 0) > 1 && many.region!.length <= 4) {
      const year = request.years.length === 1 ? request.years[0] : "2050";
      const rows = found.plan.rows.filter((x) => x.scenario === many.scenario?.[0]);
      const each = many.region!.map((region) => ({ region, list: levels(rows.filter((x) => x.region === region), "variable", year) })).filter((x) => x.list.length > 1);
      if (each.length > 1) reply.headline = `In ${year}: ${each.map((x) => `${upper(placeName(x.region))} has ${joined(x.list.slice(0, 4).map((v) => `${lowerFirst(variableName(v.of))} at ${round(v.value)}`))}`).join("; ")} ${found.plan.rows[0].unit.replace(/\/yr\b/, " a year")}.`;
    }
    if (reply.followups!.length < 2) reply.followups!.push(say("What does the study conclude?", `What did the study “${studyByCode(found.draft.filters.workspace_code![0])?.title}” find?`), say("What data does IAM PARIS have?"));
    // "What is final energy and how much does the EU use": both halves get an answer.
    const term = /^\s*(what('s| is| are| does)|define|explain)\b[^?]*\b(and|\?)\s/i.test(text) ? matchOption(answerOptions, text) : undefined;
    const entry = term && terms[Number(term.id.replace("term", ""))];
    return entry ? { ...reply, text: `${upper(splitHeadline(entry.definition)[0])} ${reply.text}` } : reply;
  }

  /** The quantity itself is not published here: the nearest one that is, with the sentence that says so. */
  async function nearestTo(request: Request, as: string, from: { study?: string; previous?: Draft }): Promise<{ found: Found; said: string } | undefined> {
    for (const topic of nearestPaths(request.topic).slice(0, 4)) {
      const found = await findData({ ...request, topic }, as, api, [], from).catch(() => undefined);
      // Another variable of the family for this place is not what was looked for.
      if (found?.kind !== "found" || !found.plan.filters.variable?.includes(topic)) continue;
      const named = placesIn(request.topic).flatMap((p) => [p, ...(p === "EU" ? ["european union", "europe"] : p === "World" ? ["global", "worldwide"] : [])]);
      const asked = request.topic.includes("|") ? lowerFirst(variableName(request.topic)) : request.topic.replace(new RegExp(`\\s*\\b(?:(?:in|for|of) )?(?:the )?(?:${named.map((p) => p.replace(/[^\p{L}\d ]/gu, ".")).join("|") || "~"})\\b`, "gi"), "").trim().replace(/₂/g, "2").replace(/\bco2\b/gi, "CO2").replace(/\b(eu|gdp|ccs|pv|dac)\b/g, (w) => w.toUpperCase());
      const where = request.places.length ? ` for ${joined(request.places.map((p) => placeName(p)))}` : "";
      trace.push({ subject: "quantity", question: `Is “${request.topic}” published here?`, options: [{ id: topic, label: variableName(topic) }], choice: topic, probabilities: {}, ms: 0, source: "policy", outcome: "none", reason: "Not itself, so the nearest quantity is shown under its own name." });
      return { found, said: `There are no published results here on ${asked}${where}; the nearest is ${lowerFirst(variableName(topic))}.` };
    }
    return undefined;
  }

  /** The calculation this turn asks for, with its period. */
  let calc: (Calculation & { from: number; to: number; year?: number; stated: boolean }) | undefined;
  /** A total, an average, a growth rate, a change or a phase-out over published numbers (brain/calculate.ts). */
  async function calculation(): Promise<Draftless | undefined> {
    const held = before?.act === "data" && last?.measure?.startsWith("calc ") ? ({ kind: last.measure.slice(5) } as Calculation) : undefined;
    const goesOn = held && (onlyScope(text) || /^(and |what about |how about )*(for )?(solar|wind|coal|gas|oil|nuclear|hydro\w*|biomass|renewables)\W*$/i.test(text));
    const own = calculationAsked(text);
    const wanted = own ?? (goesOn ? held : undefined);
    if (!wanted || /^\W*(why|how (do|does|did|is|are|was) (you|it|this|that|the (models?|numbers?)))\b|\b(which|what|any|list|find) (of the )?(stud(y|ies)|papers?|tools?)\b/i.test(text)) return undefined;
    const plain = withoutCalculation(text, wanted) || text;
    // "What are cumulative emissions?" asks for a meaning.
    if (own && !tools.request && /^\W*(what (is|are|does|do)|define|explain)\b/i.test(text) && !placesIn(text).length && !yearsIn(text).length && text.split(/\s+/).length < 8 && !before) return undefined;
    let request = tools.request ? { ...tools.request, topic: withoutCalculation(tools.request.topic, wanted) } : await understand(plain, before, tools.write, trace);
    // A reading that lost the quantity ("EU GDP" as CO2) does not replace the one that was named.
    // "Under net zero" is a scenario there, not what is measured.
    const measured = plain.replace(/\b(under|in|with|for|by) (the |a )?net[- ]zero\b[\w ]*/i, " ");
    if (!candidatePaths(request.topic).length || (candidatePaths(measured).length && !candidatePaths(measured).some((v) => candidatePaths(request.topic).includes(v)))) {
      const topic = candidatePaths(measured).length ? measured : before?.act === "data" && text.split(/\s+/).length <= 10 ? before.topic : "";
      if (!topic) return undefined;
      request = { ...request, topic };
    }
    if (!request.places.length && !placesIn(text).length && before?.act === "data" && text.split(/\s+/).length <= 10) request = { ...request, places: before.places };
    const named = yearsIn(text).length ? yearsIn(text) : /\bend of (the|this) century\b/i.test(text) ? ["2100"] : goesOn ? before!.years : [];
    const years = named.map(Number).sort((a, b) => a - b);
    const one = years.length === 1;
    const opens = one && (/\b(since|from|after|starting|beyond)\b/i.test(text) || years[0] <= 2020);
    const [from, to] = years.length > 1 ? [years[0], years.at(-1)!] : one ? (opens ? [years[0], years[0] < 2050 ? 2050 : 2100] : [2020, years[0]]) : [2020, 2050];
    const point = wanted.kind === "mean" || wanted.kind === "spread";
    calc = { ...wanted, from, to, year: years.at(-1), stated: years.length > 0 };
    kept = `calc ${wanted.kind}`;
    const span = wanted.kind === "unsupported" || wanted.kind === "phase" ? named : point ? [String(years.at(-1) ?? 2050)] : Array.from({ length: to - from + 1 }, (_, i) => String(from + i));
    return data({ ...bind(request, text, exclusions), act: "data", ask: point ? "value" : "trend", years: span }, { as: plain, question: plain });
  }
  /** The reply with the calculation in front; when it cannot be made, that is the first thing said. */
  function calculated(reply: Draftless, found: Found, insteadOf: string): Draftless {
    const { rows } = found.plan;
    const first = insteadOf ? `${insteadOf} ` : "";
    const sum = calculate(calc!, rows, calc!);
    if (!sum || sum.refused) {
      const why = sum?.headline ?? `${/^\d|s$/.test(calc!.what ?? "") ? upper(calc!.what ?? "This") : `${/^[aeiou]/.test(calc!.what ?? "") ? "An" : "A"} ${calc!.what ?? "calculation like this"}`} cannot be calculated here; these are the published numbers it would need.`;
      return { ...reply, headline: `${first}${why}`, text: `${reply.headline} ${reply.text}` };
    }
    const period = calc!.stated || calc!.kind === "phase" ? "" : calc!.kind === "mean" || calc!.kind === "spread" ? " No year was named, so this is for 2050." : ` No period was named, so this is for ${calc!.from} to ${calc!.to}.`;
    const [lead, ...rest] = sum.text.split("\n\n");
    const blocks = (reply.blocks ?? []).filter((b) => b.type !== "stats");
    return {
      ...reply,
      headline: insteadOf || sum.headline,
      text: [`${insteadOf ? `${sum.headline} ` : ""}${lead}${period}`, ...rest].join("\n\n"),
      blocks: sum.items.length ? [{ type: "stats", items: sum.items }, ...blocks] : blocks,
      notes: [...new Set([...sum.notes, ...oddNotes(rows), ...found.notes])],
      followups: calc!.kind === "phase" && /^Not by/.test(sum.headline) ? [say("Which scenario gets closest?"), ...(reply.followups ?? [])] : reply.followups,
    };
  }

  /** Scenarios a study lists but has no numbers for here are not offered as a choice. */
  async function offerable(found: Found): Promise<void> {
    await Promise.all((["scenario", "modelName"] as const).map(async (d) => {
      const shown = found.plan.filters[d] ?? [];
      const others = (found.alternatives[d] ?? []).filter((s) => !shown.includes(s));
      if (!others.length) return;
      const rows = await api.rows({ ...found.plan.filters, [d]: others }).catch(() => undefined);
      if (rows) found.alternatives[d] = [...shown, ...others.filter((s) => rows.some((r) => r[d] === s && Object.values(r.years).some((v) => v !== null)))];
    }));
  }
  const deadEnd = /^(I could not find an(?:ything| answer)|No page answers that|“.+” does not say this)/;
  /** Numbers asked on a study's page or about a study, which that study does not have: its text first. */
  async function dataAbout(request: Request): Promise<Draftless> {
    const code = here.study ?? (before?.act === "study" ? last?.study : undefined);
    const study = studyByCode(code);
    const reply = await data(study && !request.places.length && study.region.length === 1 && study.region[0] === "eu" ? { ...request, places: ["EU"] } : request);
    const from = conversation.draft?.filters.workspace_code?.[0];
    if (!study || chart || reply.kind !== "result" || from === code || placesIn(text).length || studiesNamed(text).codes) return reply;
    const kept = { last: conversation.last, draft: conversation.draft };
    const own = await explain({ ...request, act: "study", places: [] }, { study: code });
    if (!deadEnd.test(own.headline ?? "")) {
      conversation.draft = lastDraft;
      return own;
    }
    Object.assign(conversation, kept);
    return { ...reply, text: `${reply.text}\n\n“${study.title}” does not publish this, so the numbers come from another study.` };
  }

  /** Whether a page has a subject word of the question: one that has none is never shown as close to it. */
  const saysOfIt = (p: Passage) => {
    const page = `${p.title} ${p.heading ?? ""} ${p.text}`;
    const places = placesIn(text).filter((x) => x !== "World");
    // "What blocks climate action in Kenya?": the place is all there is to share.
    if (places.length && !subjectOf(text).some((w) => !places.join(" ").toLowerCase().includes(w))) return places.some((x) => placesIn(page).includes(x));
    return sharesSubject(text, page, places);
  };
  /** What the other side has, as one block and one next step; the answer itself stays as it is. */
  function withText(reply: Draftless): Draftless {
    if (reply.kind !== "result" || chart || (before && text.split(/\s+/).length <= 5)) return reply;
    const own = reply.filters?.workspace_code?.[0];
    const places = placesIn(text);
    const hit = searchKnowledge(text, { limit: 6, kinds: ["study"] }).find((h) => h.score >= 8 && saysOfIt(h.passage) && places.every((x) => placesIn(`${h.passage.title} ${h.passage.heading ?? ""} ${h.passage.text}`).includes(x)));
    const study = studyByCode(hit?.passage.study ?? own);
    const line = hit && bestLine(text, hit.passage);
    if (!study || !line) return reply;
    return {
      ...reply,
      blocks: [...(reply.blocks ?? []), { type: "cards", title: "What a study says about this", items: [{ ...studyToCard(study), summary: line }] }],
      followups: [say("What does the study say?", `${text.replace(/[?!.\s]+$/, "")}, according to the study “${study.title}”?`), ...(reply.followups ?? [])],
    };
  }
  async function withNumbers(request: Request, reply: Draftless): Promise<Draftless> {
    if (chart || reply.kind !== "answer" || !request.topic || !candidatePaths(text).length || (before && text.split(/\s+/).length <= 5) || modelsNamed(text).length) return reply;
    const state = { last: conversation.last, draft: conversation.draft };
    const numbers = await data({ ...request, act: "data", ask: request.ask ?? "trend" }).catch(() => undefined);
    Object.assign(conversation, state);
    const study = numbers?.kind === "result" ? studyByCode(numbers.filters?.workspace_code?.[0]) : undefined;
    const measured = (numbers?.filters?.variable ?? []).map((v) => `${v.replace(/\|/g, " ")} ${variableName(v)}`).join(" ");
    if (!study || !numbers?.headline || !sharesSubject(text, measured, placesIn(text))) return reply;
    const path = study.path.replace(/\/policy_questions$/, "/graphs");
    return {
      ...reply,
      blocks: [{ type: "cards", title: "The numbers", items: [{ ...studyToCard(study), title: numbers.headline, summary: `From “${study.title}”.`, path }] }, ...(reply.blocks ?? [])],
      followups: [say("Show the numbers", `Show a chart of ${numbers.filters?.variable?.length === 1 ? variableName(numbers.filters.variable[0]) : request.topic}${request.places.length ? ` for ${joined(request.places)}` : ""}`), ...(reply.followups ?? [])],
    };
  }
  /** Numbers or text (brain/side.ts), with the other one beside it. */
  async function eitherSide(request: Request): Promise<Draftless> {
    const follows = before?.act === "data" && (Boolean(last?.study) && text.split(/\s+/).length <= 6);
    const [hit] = searchKnowledge(text, { limit: 1, kinds: ["study", "story"] });
    const own = studiesNamed(text);
    const flat = (t: string) => t.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
    const title = own.codes?.length === 1 ? studyByCode(own.codes[0])?.title : undefined;
    const { side, by, ms } =
      follows || chart || (strict && (request.act === "data" || candidatePaths(text).length > 0) && !/\b(find|found|findings?|say|says|said|conclu\w+|according to the study|explain\w*|why)\b|\bstud(?:y|ies)\b.*\babout\b/i.test(text))
        ? { side: request.act === "data" || strict ? ("numbers" as const) : ("text" as const), by: "rules", ms: 0 }
        : await sideOf(text, {
            act: request.act as "data" | "study",
            named: [...request.places, ...placesIn(text), ...request.models, ...request.scenarios.filter(knownScenario)],
            place: placesIn(text).length > 0,
            study: Boolean(title && (/\b(study|according)\b/i.test(text) || flat(text).includes(flat(title)))),
            best: hit && { score: hit.score, text: `${hit.passage.title} ${hit.passage.heading ?? ""} ${hit.passage.text}` },
          }, tools.write);
    trace.push({ subject: "side", question: "Numbers from the data, or what a study says?", options: [{ id: "numbers", label: "Numbers" }, { id: "text", label: "What a study says" }], choice: side, probabilities: {}, ms, source: by === "model" ? "ollama" : "policy", outcome: "accepted", reason: by === "model" ? "The rules did not settle it, so the model chose." : "Chosen by the form of the question, whether the data has all it names, and the best passage of a study." });
    // Read as a question for a study, its topic may be the title and not the quantity.
    const plainly = request.act !== "data" && !candidatePaths(request.topic).length && candidatePaths(text).length ? byRules(withoutTitles(text)) : request;
    if (side === "numbers") return withText(await dataAbout(request.act === "data" ? request : { ...request, act: "data", topic: plainly.topic, ask: request.ask ?? plainly.ask }));
    const state = { last: conversation.last, draft: conversation.draft };
    const said = await aboutStudy({ ...request, act: "study" });
    // Nothing in the text: numbers lead when they are about what was asked, not about a neighbour of it.
    if (request.act === "data" && deadEnd.test(said.headline ?? "")) {
      const studied = { last: conversation.last, draft: conversation.draft };
      Object.assign(conversation, state);
      const numbers = await dataAbout(request);
      const measured = `${(numbers.filters?.variable ?? []).map((v) => `${v.replace(/\|/g, " ")} ${variableName(v)}`).join(" ")} ${numbers.headline ?? ""}`;
      if (numbers.kind === "result" && subjectShare(text, measured, placesIn(text)) >= 0.5) return withText(numbers);
      Object.assign(conversation, studied);
    }
    return withNumbers(request, said);
  }

  /** An open question, answered from what the site says. */
  async function explain(request: Request, scope: { study?: string; model?: string } = {}): Promise<Draftless> {
    // A side question leaves the data, study or tool search it interrupted where it was.
    if (scope.study || scope.model || !before || before.act === "explain") remember(request, scope);
    // A few words after a question belong to it: "max file size?" after one about uploading.
    const short = /\bCP\b/.test(text) ? " current policies scenario" : /\bLTTs?\b/.test(text) ? " long-term targets" : "";
    // A year at the end ("how reliable are projections to 2100") does not make trust another question.
    const plain = (s: string) => (/\b(reliab\w+|certain\w*|accura\w+|trust\w*|uncertain\w*)\b/i.test(text) ? s.replace(/\s+(up to|to|for|until|in|by) (19|20|21)\d\d\W*$/i, "") : s);
    const query = `${plain(text)}${short} ${plain(request.topic)}${before && (text.split(/\s+/).length <= 5 || /\b(it|that|they|those|this|them)\b/i.test(text)) ? ` ${before.topic}` : ""}`;
    const term = matchOption(answerOptions, request.topic) ?? matchOption(answerOptions, text);
    const entry = term && mentionsOption(term, text) ? terms[Number(term.id.replace("term", ""))] : undefined;
    status("Reading what the studies and guides say");
    // "How much would it cut emissions" after meat and diets: only pages about those.
    const leaning = before && !scope.study && !scope.model && request.act === "study" && !subjectOf(text).length && subjectOf(request.topic).length > 0;
    const found = searchKnowledge(scope.model ? `${query} ${pageWords(text)}` : query, { limit: 6, ...scope }).filter((h) => !leaning || sharesSubject(request.topic, `${h.passage.title} ${h.passage.heading ?? ""} ${h.passage.text}`));
    const hits = found.slice(0, 4);
    const passages = hits.map((h) => h.passage);
    // On a data story, its own words come first.
    const story = /^\/datastories\/./.test(input.context?.path ?? "") ? input.context!.path!.split(/[?#]/)[0] : undefined;
    if (story && !scope.study && !scope.model) {
      const own = searchKnowledge(query, { limit: 12, kinds: ["story"] }).map((h) => h.passage).filter((p) => p.path?.startsWith(story));
      passages.splice(0, passages.length, ...[...own.slice(0, 3), ...passages.filter((p) => !own.includes(p))].slice(0, 4));
    }
    // A definition leads when one was asked for; otherwise it only fills in.
    if (entry && !scope.study && !scope.model)
      passages[/\b(what('s| is| are| does)|mean\w*|defin\w+|explain|differ\w*|stand for)\b/i.test(text) || text.split(/\s+/).length <= 4 || (hits[0]?.score ?? 0) < 15 ? "unshift" : "push"]({ id: term!.id, kind: "glossary", title: entry.term, text: entry.definition });
    const open = unstated(text, passages);
    if (open)
      return {
        kind: "answer",
        headline: `“${open.title}” looks at this, but its text does not state the result.`,
        text: `${excerpt(open.text, 70)} [1]`,
        sources: [{ n: 1, title: open.title, kind: "study", path: open.path }],
        blocks: scope.study ? [] : [{ type: "cards", title: "Related", items: unique(passageCards([open])) }],
        followups: nextFor(request, { study: open.study }),
      };
    // Sentences are picked from more pages than an answer can be written from.
    const more = story ? [] : found.slice(4).map((h) => h.passage);
    // Inside a study its name says nothing about which sentence answers.
    const bare = scope.study ? text.replace(/,? according to the study “[^”]+”\W*$/i, "?") : text;
    const written = await writeAnswer(plain(bare), [...passages, ...more], tools.write, trace, tools.delta, entry ? "always" : (hits[0]?.score ?? 0) >= 15 ? "offline" : "never");
    if (!written || !yesHolds(text, written.headline, passages)) return nothingSaid(request, passages, (hits[0]?.score ?? 0) >= 11);
    // "The study" would be read as the one being talked about.
    const from = written.sources?.[0];
    if (!scope.study && from?.kind === "study" && written.headline) written.headline = written.headline.replace(/^(The|This) study\b/, `“${from.title}”`);
    const related = unique(passageCards(passages.filter((p) => p.study || p.model))).slice(0, 2);
    return {
      kind: "answer",
      ...written,
      blocks: related.length && !scope.study && !scope.model ? [{ type: "cards", title: "Related", items: related }] : [],
      followups: nextFor(request, scope),
    };
  }
  function nothingSaid(request: Request, given: Passage[], near = false): Draftless {
    let passages = given.filter(saysOfIt);
    // Nothing found is about it: the pages that are, by its subject words alone.
    if (!passages.length && given.length) passages = searchKnowledge(subjectOf(text).join(" "), { limit: 12, kinds: ["study", "story", "model"] }).map((h) => h.passage).filter(saysOfIt).slice(0, 3);
    if (!passages.length && given.length) {
      const topic = request.topic.split(/\s+/).length <= 5 ? request.topic : "";
      return {
        kind: "answer",
        headline: `I could not find anything on ${topic ? `“${topic}”` : "that"} on IAM PARIS.`,
        text: "The site has results on emissions, energy, industry, buildings, transport and land use. The team can say more through the contact page.",
        blocks: [],
        actions: [{ type: "navigate", label: "Contact the team", path: "/contact" }],
        followups: [say("Which studies are there?"), ...nextFor({ ...request, topic: "" })].slice(0, 3),
      };
    }
    const cards = unique(passageCards(passages)).slice(0, 3);
    // What a study found is closer to an answer than what it is about.
    const told = passages.filter((x) => !/ is a study of the .+ project: /.test(x.text));
    const p = (request.act === "study" ? told.find((x) => x.kind === "study") : undefined) ?? told[0] ?? passages[0];
    if (near && p)
      return {
        kind: "answer",
        headline: `No page answers that directly; the closest is from “${p.title.replace(/_/g, " ")}”.`,
        text: `${p.heading && !/^(introduction|overview|background|about this study)$/i.test(p.heading) ? `${p.heading.replace(/[.:]$/, "")}: ` : ""}${excerpt(p.text, 55)} [1]`,
        sources: [{ n: 1, title: p.title.replace(/_/g, " "), kind: p.kind === "story" ? "page" : (p.kind as Source["kind"]), path: p.path }],
        blocks: [{ type: "cards", items: cards.slice(0, 2) }],
        followups: nextFor(request, { study: p.study, model: p.study ? undefined : p.model }),
      };
    return {
      kind: "answer",
      headline: "I could not find an answer to that on IAM PARIS.",
      text: cards.length ? "These pages are the closest. The team can answer the rest through the contact page." : "You can ask the team through the contact page, or ask me about results, studies, models and tools.",
      blocks: cards.length ? [{ type: "cards", items: cards }] : [],
      actions: [{ type: "navigate", label: "Contact the team", path: "/contact" }],
      followups: nextFor(request),
    };
  }
  function nextFor(request: Request, scope: { study?: string; model?: string } = {}): Followup[] {
    if (scope.study) {
      const title = studyByCode(scope.study)?.title ?? "this study";
      return [say("Which models did it use?", `Which models are in the study “${title}”?`), say("What scenarios does it compare?", `Which scenarios are in the study “${title}”?`), say("Find similar studies", `Studies about ${studyByCode(scope.study)?.tag.slice(0, 1).map((t) => facetLabel("tag", t))[0] ?? "the same topic"}`)];
    }
    if (scope.model) {
      const name = modelSheet(scope.model)?.name ?? "this model";
      return [say(`What does ${name} cover?`), say(`Which studies use ${name}?`), say("Which other models are there?", "Which models are on IAM PARIS?")];
    }
    const topic = request.topic.split(/\s+/).length <= 5 ? request.topic : "";
    return [
      ...(topic ? [say(`Studies about ${topic}`)] : []),
      say("How do emissions change worldwide?", "How do CO2 emissions change in the world under current policies?"),
      say("Why do models give different results?"),
    ].filter((f) => f.text.toLowerCase() !== text.toLowerCase()).slice(0, 3);
  }

  /** "Which scenarios are in this study?": listed from the results themselves. */
  async function contents(code: string, request?: Request, part?: string): Promise<Draftless | undefined> {
    const noun = part ?? /\b(?:which|what|list|show|how many)\b(?:\s+(?:me|the|all|of|are|its|their)\b)*\s+(scenarios?|models?|regions?|countries|variables?|indicators?)\b/i.exec(text)?.[1].toLowerCase();
    // "Which countries would export green iron?" asks for a finding, not for the study's regions.
    if (!noun || (!part && /\b(countries|regions?)\b.{0,40}\b(would|could|will|should|export|import|lead|gain|win|lose|benefit|need|suffer)\w*\b/i.test(text))) return undefined;
    const d = /^scen/.test(noun) ? "scenario" : /^model/.test(noun) ? "modelName" : /^(var|ind)/.test(noun) ? "variable" : "region";
    const found = await api.distinct(d, { workspace_code: [code] });
    if (!found.length) return undefined;
    const study = studyByCode(code)!;
    if (request) remember(request, { study: code });
    const names = [...new Set(found.map((v) => (d === "scenario" ? (scenarioLabel(v) ?? scenarioName(v)) : d === "region" ? (regionName(v) ?? v.replace(/_/g, " ")) : d === "variable" ? variableName(v) : v)))];
    const [one, many] = d === "scenario" ? ["scenario", "scenarios"] : d === "modelName" ? ["model", "models"] : d === "region" ? ["region", "regions"] : ["variable", "variables"];
    const shown = names.slice(0, d === "variable" ? 12 : 30);
    return {
      kind: "answer",
      headline: names.length <= 4 && d !== "variable" ? `“${study.title}” has results for ${names.length === 1 ? `one ${one}` : plural(names.length, one, many)}: ${joined(names.map(upper))}.` : `“${study.title}” has results for ${plural(names.length, one, many)}.`,
      text: names.length > shown.length ? `The first ${shown.length} are listed; the study's data page has all of them [1].` : `${names.length > 4 && names.length <= 15 && d !== "variable" ? `They are ${joined(names.map(upper))}. ` : ""}They are read from the study's published results [1].`,
      blocks: [{ type: "list", items: shown.map(upper) }],
      sources: [studySource(study)],
      followups: [
        say("What did the study find?", `What did the study “${study.title}” find?`),
        ...(d === "variable" ? [] : [say("What does it measure?", `Which variables are in the study “${study.title}”?`)]),
        ...(d === "scenario" ? [say("Which models are in it?", `Which models are in the study “${study.title}”?`)] : [say("Which scenarios?", `Which scenarios are in the study “${study.title}”?`)]),
      ],
    };
  }
  const studySource = (study: Study, n = 1): Source => ({ n, title: study.title, kind: "study", path: study.path });

  async function aboutStudy(request: Request, given?: string): Promise<Draftless> {
    const top = searchKnowledge(text, { limit: 1, kinds: ["study"] })[0];
    const inText = studiesNamed(text).codes ?? studiesNamed(request.topic).codes;
    // Loose wording can match a title; a passage that fits far better decides.
    const named = inText?.length === 1 && top && top.score >= 25 && top.passage.study !== inText[0] && !/\bstudy\b/i.test(text) ? undefined : inText;
    const held = last?.study && before?.act === "study" && !inText?.length && (!top || top.score < 25 || top.passage.study === last.study || /\b(it|they|them|its|their|that|study|conclu\w*|find|found)\b/i.test(text));
    const follows = held || refersHere.test(text) || /\b(it|they|them)\b/i.test(text) || !request.topic || (before?.act === "study" && request.topic.toLowerCase() === before.topic.toLowerCase());
    const code = given ? given : named?.length === 1 ? named[0] : follows ? (here.study ?? last?.study) : undefined;
    if (!code) {
      if (named?.length && (searchKnowledge(text, { limit: 1 })[0]?.score ?? 0) < 15) return listStudies(request);
      // No study is named: the passages that fit best, whichever study or story they are from.
      const reply = await explain(request);
      const source = searchKnowledge(`${text} ${request.topic}`, { limit: 1 })[0]?.passage.study;
      remember(request, { study: reply.sources?.map((s) => studies.find((x) => s.path?.startsWith(x.path.replace(/\/policy_questions$/, "")))?.code).find(Boolean) ?? source });
      return reply;
    }
    const study = studyByCode(code);
    if (!study) return listStudies(request);
    const listed = await contents(code, request);
    if (listed) return listed;
    remember(request, { study: code });
    const brief = studyBrief(code);
    const broad = !/\b(what|how) about\b/i.test(text) && /\b(find|found|findings?|conclu\w+|results?|say|says|said|about|summar\w+|main|key|takeaways?|tell me|learn\w*|show\w*)\b/i.test(text) && request.topic.split(/\s+/).length <= 9;
    if (brief && broad && brief.findings.length) {
      status(`Reading “${study.title}”`);
      const passages: Passage[] = [
        ...brief.findings.slice(0, 3).map((f, i): Passage => ({ id: `finding${i}`, kind: "study", title: study.title, heading: "Findings", text: f.text, path: f.path, study: code })),
      ];
      const written = await writeAnswer(`What did the study “${study.title}” find?`, passages, tools.write, trace, tools.delta);
      if (written)
        return {
          kind: "answer",
          ...written,
          blocks: brief.questions.length ? [{ type: "list", title: "Questions the study answers", items: brief.questions.slice(0, 5).map((q) => q.text) }, { type: "cards", items: [studyToCard(study)] }] : [{ type: "cards", items: [studyToCard(study)] }],
          followups: nextFor(request, { study: code }),
        };
    }
    const none = !brief?.findings.length && /\b(find|found|findings?|conclu\w+|results?)\b/i.test(text) ? unstatedResult(code) : undefined;
    const about = !none && brief?.summary && /\babout\b|^(describe|summar\w+)\b/i.test(text) && !/\b(say|said|says|find|found|what about|how about)\b/i.test(text) && (named?.length || /\b(it|this|that|study)\b/i.test(text)) ? brief.summary : undefined;
    if (none || about) {
      const [first, rest] = splitHeadline(excerpt(about ?? "", 60));
      return {
        kind: "answer",
        headline: none ? `The page of “${study.title}” does not state its results in words yet.` : first,
        text: none ? `${excerpt(none.text.replace(/^[^.]*does not state its results in words\. /, ""), 60)} [1]` : `${rest || `That is how the page of “${study.title}” puts it`}${rest ? "" : "."} [1]`,
        sources: [studySource(study)],
        blocks: [{ type: "cards", items: [studyToCard(study)] }],
        actions: [{ type: "navigate", label: "Open its data", path: study.path.replace(/\/policy_questions$/, "/graphs") }],
        followups: nextFor(request, { study: code }),
      };
    }
    const reply = await explain(request, { study: code });
    if (/could not find|No page answers/.test(reply.headline ?? "") && brief && !named?.length && !here.study && !/\b(it|its|they|them|this|that)\b/i.test(text)) {
      const wider = await explain(request);
      if (!/could not find|No page answers/.test(wider.headline ?? "")) return wider;
    }
    if (/could not find/.test(reply.headline ?? "") && brief)
      return {
        kind: "answer",
        headline: `“${study.title}” does not say this in its published text.`,
        text: `${excerpt(brief.summary, 45)} [1]`,
        sources: [studySource(study)],
        blocks: [{ type: "cards", items: [studyToCard(study)] }],
        followups: nextFor(request, { study: code }),
      };
    const shown = (reply.blocks ?? []).some((b) => b.type === "cards" && b.items.some((c) => c.path === study.path));
    return shown ? reply : { ...reply, blocks: [...(reply.blocks ?? []), { type: "cards", items: [studyToCard(study)] }] };
  }

  /** Studies picked by the Results page's own filter, widened rather than left empty. */
  async function listStudies(request: Request): Promise<Draftless> {
    const single = studiesNamed(text).codes;
    const inside = single?.length === 1 ? await contents(single[0], request) : undefined;
    if (inside) return inside;
    remember(request);
    status("Going through the studies");
    // "NDC ASPECTS studies on transport": the project's name is not also a subject.
    const project = namedFacets("project", text)[0]?.phrase;
    const words = project && namedFacets("project", text).length === 1 && text.toLowerCase().includes(project.toLowerCase()) ? `${text.replace(new RegExp(project.replace(/[^\w\s-]/g, "."), "i"), "")} project` : `${text} ${request.topic} ${request.places.join(" ")}${before?.act === "studies" && request.act === "studies" && request.topic === before.topic ? ` ${before.topic}` : ""}`;
    const selection: StudySelection = {};
    for (const key of facetKeys) {
      const ids = namedFacets(key, key === "project" ? `${text} ${words}` : words).map((f) => f.id);
      if (ids.length) selection[key] = ids;
    }
    let found = filterStudies(selection).filter((s) => !/^demo/i.test(s.code));
    let why = "";
    const place = selection.region?.map((r) => facetLabel("region", r)) ?? [];
    if (!found.length && selection.sector && selection.tag) {
      delete selection.tag;
      found = filterStudies(selection);
    }
    if (!found.length && selection.region) {
      const wider = selection.region.some(inEu) ? ["eu"] : ["global"];
      const kept = { ...selection, region: wider };
      found = filterStudies(kept);
      if (found.length) {
        why = `None is only about ${joined(place)}, so these are ${wider[0] === "eu" ? "EU-wide" : "global"}.`;
        selection.region = wider;
      }
    }
    // A country's own studies come first; EU-wide ones still say something about it.
    else if (selection.region?.length === 1 && inEu(selection.region[0]) && found.length < 3) {
      const wider = filterStudies({ ...selection, region: ["eu"] }).filter((s) => !found.includes(s));
      if (wider.length) {
        why = `${found.length === 1 ? "The first is" : `The first ${found.length} are`} about ${joined(place)}; the others are EU-wide.`;
        found = [...found, ...wider];
      }
    }
    if (!Object.keys(selection).length || !found.length) {
      const topical = request.topic && !/^(stud(y|ies)|energy|climate)( policy)?$/i.test(request.topic) ? searchKnowledge(request.topic, { limit: 6, kinds: ["study"] }) : [];
      // "Food waste" is not any study about waste; "diets" is in one about "a diet with less meat".
      const need = (request.topic.toLowerCase().match(/\p{L}{4,}/gu) ?? []).map((w) => w.replace(/s$/, "").slice(0, 6));
      const full = topical.filter((h) => need.length < 2 || need.every((w) => `${h.passage.title} ${h.passage.heading ?? ""} ${h.passage.text}`.toLowerCase().includes(w)));
      const codes = [...new Set((full.length || need.length !== 2 ? (full.length ? full : topical) : []).map((h) => h.passage.study))];
      if (!codes.length && topical.length && before) return nothingFor(request.topic);
      found = codes.flatMap((c) => studyByCode(c) ?? []);
      if (found.length) why = "Picked by what they write about.";
    }
    // A place or subject that was named and has no study of its own: what does mention it, not the general list.
    const named = placesIn(text).filter((p) => !/^(world|eu)$/i.test(p));
    if (!found.length && named.length) {
      const pages = searchKnowledge(named.join(" "), { limit: 12, kinds: ["study", "story", "page"] }).map((h) => h.passage).filter((p) => p.path && named.some((n) => `${p.title} ${p.text}`.includes(n)));
      return {
        kind: "answer",
        headline: `No study here is only about ${joined(named.map((p) => placeName(p)))}${pages.length ? ", but these pages speak of it" : ""}.`,
        text: `Studies of the whole world can still have numbers for ${named.length > 1 ? "them" : "it"}: ask for emissions or electricity in ${named[0]}.`,
        blocks: pages.length ? [{ type: "cards", items: unique(passageCards(pages)).slice(0, 4), more: { label: "All studies", path: "/results" } }] : [],
        sources: pages.slice(0, 1).map((p) => ({ n: 1, title: p.title, kind: p.kind === "study" ? ("study" as const) : ("page" as const), path: p.path })),
        followups: [say(`CO2 emissions in ${named[0]}`), say(`Electricity generation in ${named[0]}`), say("Which studies are there?", "Which studies are on IAM PARIS?")],
      };
    }
    if (!found.length && request.topic.length > 3 && !/\b(stud(y|ies)|energy|climate|iam paris|site)\b/i.test(request.topic) && !/\b(i|i'm|im|my|we|our)\b/i.test(text)) return nothingFor(request.topic);
    if (!found.length) {
      const main = studies.filter((s) => ["world-headed", "eu-headed", "net-zero", "post-glasgow"].includes(s.code));
      return {
        kind: "studies",
        headline: `IAM PARIS publishes ${plural(studies.filter((s) => !/^demo/i.test(s.code)).length, "study", "studies")}; these four are the usual place to start.`,
        text: "Tell me your country, sector or topic and I will narrow them down.",
        blocks: [{ type: "cards", items: main.map((s) => studyToCard(s)), more: { label: "All studies", path: "/results" } }],
        studies: main.map((s) => studyCard(s, {})),
        followups: [say("Studies about transport"), say("Studies about industry"), say("Studies about Greece")],
      };
    }
    const plainWord = (label: string) => label.replace(/\b[A-Z][a-z]+\b/g, (w) => w.toLowerCase());
    // "8 studies are about industry", but "6 studies fit TRANSIENCE".
    const [one, many] = selection.project?.length ? ["fits", "fit"] : ["is about", "are about"];
    const about = joined([
      ...(selection.sector ?? []).map((v) => plainWord(facetLabel("sector", v))),
      ...(selection.tag ?? []).map((v) => plainWord(facetLabel("tag", v))),
      ...(why.startsWith("None") ? [] : place),
      ...(selection.project ?? []).map((v) => facetLabel("project", v)),
    ]) || request.topic;
    const shown = found.slice(0, 5);
    const others = found.flatMap((s) => s.tag).filter((t) => !selection.tag?.includes(t));
    const tag = [...new Set(others)][0];
    return {
      kind: "studies",
      headline: found.length === 1 ? `One study ${one} ${about}: “${found[0].title}”.` : `${upper(plural(found.length, "study", "studies"))} ${many} ${about}; start with “${shown[0].title}”.`,
      text: [why, excerpt(shown[0].summary, 32)].filter(Boolean).join(" "),
      blocks: [{ type: "cards", items: shown.map((s) => studyToCard(s, selection)), more: { label: found.length > shown.length ? `All ${found.length} studies` : "Open in Results", path: `/results${selectionQuery(selection)}` } }],
      studies: shown.map((s) => studyCard(s, selection)),
      facts: shown.map((s) => s.title),
      selection: facetKeys.filter((k) => selection[k]?.length).map((k) => ({ key: k, label: k, values: selection[k]!.map((id) => ({ id, label: facetLabel(k, id) })) })),
      actions: [{ type: "navigate", label: "Open in Results", path: `/results${selectionQuery(selection)}` }],
      followups: [
        say("What did the first one find?", `What did the study “${shown[0].title}” find?`),
        ...(tag ? [say(`Studies about ${facetLabel("tag", tag).toLowerCase().replace(/^(eu|ndc)/, (m) => m.toUpperCase())}`)] : []),
        say("Which models did it use?", `Which models are in the study “${shown[0].title}”?`),
      ],
    };
  }

  async function aboutModels(request: Request, given?: string): Promise<Draftless> {
    const names = [...new Set([...request.models, ...modelsNamed(text)])].map((n) => (/^times$/i.test(n) && /\bEU-?\s?TIMES\b/i.test(text) ? "EU-TIMES" : n));
    // "CLEWs - Kenya", "AIM/Enduse India 3.3": a full name is that model, not the first of its family.
    const full = fullModels(text);
    const others = full.models.length ? modelsNamed(full.rest) : names;
    let ids = given ? [given] : [...new Set([...full.models.map((m) => m.id), ...others.flatMap((n) => modelId(n) ?? [])])];
    if (!ids.length && refersHere.test(text)) ids = [here.model ?? last?.model].filter((v): v is string => Boolean(v));
    const against = /\b(?:compare|differ\w*|versus|vs\.?)\b.*\b(?:with|to|from|and|vs\.?|versus) ([A-Z][A-Za-z]*[A-Z][\w-]*)\W*$/.exec(text)?.[1];
    if (against && !modelsNamed(against).length && !candidatePaths(against).length && !placesIn(against).length) {
      const mine = ids[0] ?? here.model ?? last?.model;
      const sheet = mine ? modelSheet(mine) : undefined;
      if (sheet) remember({ ...request, act: "model", models: [sheet.name] }, { model: mine });
      const alike = modelIndex().filter((m) => sheet?.type && m.type === sheet.type && m.name !== sheet.name).slice(0, 2);
      return { kind: "answer", headline: `${against} is not among the ${modelIndex().length} models documented here.`, text: sheet ? `I can compare ${sheet.name} with any of the others, for example one of the same kind.` : "I can compare any two that are.", actions: [{ type: "navigate", label: "Open the Models page", path: "/models" }], blocks: [], followups: [...(sheet ? (alike.length ? alike.map((m) => say(`Compare ${sheet.name} and ${m.name}`)) : [say(`Compare ${sheet.name} and GCAM`)]) : [say("Compare GCAM and TIAM")]), say("Which models are there?", "Which models are on IAM PARIS?")] };
    }
    if (ids.length >= 2) return compareModels(ids.slice(0, 4), request);
    if (ids.length === 1) {
      const id = ids[0];
      const sheet = modelSheet(id);
      if (sheet) {
        remember({ ...request, act: "model", models: [sheet.name] }, { model: id });
        if (/\bwho\b|\bdevelop\w*|\binstitut\w*|\bbuilt\b|\bmade\b/i.test(text))
          return {
            kind: "answer",
            headline: sheet.institute ? `${sheet.name} is developed by ${sheet.institute}.` : `The model registry does not say who develops ${sheet.name}.`,
            text: "From its page in the model registry [1].",
            sources: [{ n: 1, title: sheet.name, kind: "model", path: sheet.path }],
            followups: [say(`What is ${sheet.name}?`), say(`What does ${sheet.name} cover?`), say(`Which studies use ${sheet.name}?`)],
          };
        if (/\b(studies|study|used in|uses?|used)\b/i.test(text) && !sheet.studies.length) {
          const projects = modelIndex().find((m) => m.id === id)?.projects ?? [];
          const alike = modelIndex().filter((m) => m.type && m.type === sheet.type && m.id !== id && modelSheet(m.id)?.studies.length).sort((x, y) => usualModels.indexOf(y.name) - usualModels.indexOf(x.name)).slice(0, 3);
          return {
            kind: "answer",
            headline: `No published study here uses ${sheet.name} yet.`,
            text: `${projects.length ? `Its page lists it under ${joined(projects.map(projectLabel))} [1]. ` : "Its page describes the model itself [1]. "}${alike.length ? `${joined(alike.map((m) => m.name.replace(/_/g, "-")))} ${alike.length === 1 ? "is" : "are"} the same kind of model and ${alike.length === 1 ? "has" : "have"} results in studies here.` : "The Models page shows which others have results."}`,
            sources: [{ n: 1, title: sheet.name, kind: "model", path: sheet.path }],
            blocks: alike.length ? [{ type: "cards", items: alike.flatMap((m) => modelToCard(m.id) ?? []), more: { label: "All models", path: "/models" } }] : [],
            actions: [{ type: "navigate", label: "Open model page", path: sheet.path }],
            followups: [...alike.slice(0, 1).flatMap((m) => [say(`Which studies use ${m.name}?`), say(`Compare with ${m.name}`, `Compare ${sheet.name} and ${m.name}`)]), say(`What does ${sheet.name} cover?`)],
          };
        }
        if (/\b(studies|study|used in|uses)\b/i.test(text) && sheet.studies.length) {
          const cards = sheet.studies.flatMap((c) => studyByCode(c) ?? []).map((s) => studyToCard(s));
          if (cards.length)
            return {
              kind: "answer",
              headline: `${sheet.name} is used in ${plural(cards.length, "study", "studies")} on IAM PARIS.`,
              text: "",
              blocks: [{ type: "cards", items: cards.slice(0, 6) }],
              followups: [say(`What is ${sheet.name}?`), say(`What does ${sheet.name} cover?`), say(`CO2 emissions in the EU from ${sheet.name.split(/[\s_-]/)[0]}`)],
            };
        }
        // Its page has a part for time and one for places: read before anything is said to be missing.
        const fact = factAsked(text);
        const told = fact === "regions" ? (timeOf(id, fact) ?? (await modelScope(id, "regions", true))) : fact ? timeOf(id, fact) : undefined;
        if (told) return told;
        const general = /\b(tell me about|what is|what's|who is|describe|about|overview|profile|info\w*)\b/i.test(text) || text.split(/\s+/).length <= 2;
        const coverage = /\b(cover\w*|include\w*|lack\w*|missing|represent\w*|limits?|limitations?|not (do|have|model))\b/i.test(text);
        const profile = profileOf(id);
        if (general && !coverage) return profile;
        if (coverage && (sheet.covers.length || sheet.lacks.length)) {
          const topic = request.topic.toLowerCase();
          const hit = (list: string[]) => list.filter((c) => topic.split(/[^a-z0-9]+/).some((w) => w.length > 3 && c.toLowerCase().includes(w.slice(0, 6))));
          const [yes, no] = [hit(sheet.covers), hit(sheet.lacks)];
          return {
            ...profile,
            headline: yes.length ? `Yes, ${sheet.name} covers ${joined(yes.slice(0, 4))}.` : no.length ? `No, ${sheet.name} is not documented as covering ${joined(no.slice(0, 4))}.` : `${sheet.name} covers ${joined(sheet.covers.slice(0, 4))}${sheet.covers.length > 4 ? " and more" : ""}.`,
            text: `${!yes.length && !no.length && sheet.lacks.length ? `Not covered: ${joined(sheet.lacks.slice(0, 5))}. ` : ""}This is what the model's team documented [1].`,
          };
        }
        const reply = await explain(request, { model: id });
        remember({ ...request, act: "model", models: [sheet.name] }, { model: id });
        return /could not find/.test(reply.headline ?? "") ? { ...profile, headline: `The model page of ${sheet.name} does not say.`, text: `${excerpt(sheet.summary ?? "", 40)} [1]`.trim() } : reply;
      }
    }
    return listModels(request);
  }
  function profileOf(id: string): Draftless {
    let sheet = modelSheet(id)!;
    const [first, rest] = [excerpt(sheet.summary ?? "", 24), sheet.summary ?? ""];
    // A type or developer that is a whole sentence does not fit in one of ours.
    const long = (s?: string) => !s || s.length > 100 || /\b(currently|including|same family)\b/i.test(s);
    if (long(sheet.type) !== !sheet.type || long(sheet.institute) !== !sheet.institute) sheet = { ...sheet, type: long(sheet.type) ? sheet.type && /^model family/i.test(sheet.type) ? "family of models" : undefined : sheet.type, institute: long(sheet.institute) ? undefined : sheet.institute };
    if (sheet.type) sheet = { ...sheet, type: /^[^a-z]{12,}$/.test(sheet.type) ? sheet.type.toLowerCase() : sheet.type.replace(/\b[A-Z][a-z]+/g, (w) => w.toLowerCase()) };
    const kind = sheet.type ? `${/^[aeiou]/i.test(sheet.type) ? "an" : "a"} ${sheet.type.toLowerCase().includes("model") ? sheet.type : `${sheet.type} model`}` : "a model";
    const facts = sheet.facts.filter((f) => f.value.length < 90).slice(0, 6);
    return {
      kind: "answer",
      headline: sheet.type || sheet.institute ? `${sheet.name} is ${kind}${sheet.institute ? ` developed by ${sheet.institute}` : ""}.` : first || sheet.name,
      text: `${excerpt(rest, 55)} [1]`.trim(),
      blocks: facts.length ? [{ type: "table", columns: [{ label: sheet.name }, { label: "" }], rows: facts.map((f) => [f.label, f.value]) }] : [],
      sources: [{ n: 1, title: sheet.name, kind: "model", path: sheet.path }],
      actions: [{ type: "navigate", label: "Open model page", path: sheet.path }],
      followups: [say(`What does ${sheet.name} cover?`), say(`Which studies use ${sheet.name}?`), say(`How does it differ from ${/gcam/i.test(sheet.name) ? "TIAM" : "GCAM"}?`, `Compare ${sheet.name} and ${/gcam/i.test(sheet.name) ? "TIAM" : "GCAM"}`)],
    };
  }
  /** A model in words anyone knows: what its kind of model does, then its team's own description. */
  function simply(id: string): Draftless {
    const sheet = modelSheet(id)!;
    const kind = sheet.type?.toLowerCase() ?? "";
    const plainKind = /agent[- ]based/i.test(sheet.summary ?? "") ? "It follows how different groups of people and companies choose their technologies, sector by sector, and adds up what comes out." : /general/.test(kind) ? "It follows the whole economy: prices, trade and production adjust until supply meets demand everywhere." : /partial/.test(kind) ? "It follows some markets in detail, such as energy and land, and finds the prices at which supply meets demand there." : /energy system|optimi/.test(kind) ? "It looks for the cheapest mix of energy technologies that meets demand and keeps to the climate policies set." : /input|macro|econometric/.test(kind) ? "It follows how money and goods move between sectors, using relations seen in past data." : /sector/.test(kind) ? "It looks at one sector in detail rather than at the whole energy system." : "It works out what follows from assumptions about population, growth, technology and policy.";
    return {
      kind: "answer",
      headline: `${sheet.name.replace(/_/g, "-")}, simply put: ${lowerFirst(plainKind)}`,
      text: `Think of it as a careful “what if” calculator: you give it assumptions and a policy, and it returns energy use, emissions and costs year by year. In its team's words: ${excerpt(sheet.summary ?? "", 32)} [1]`,
      sources: [{ n: 1, title: sheet.name, kind: "model", path: sheet.path }],
      actions: [{ type: "navigate", label: "Open model page", path: sheet.path }],
      blocks: [],
      followups: [say(`What does ${sheet.name} cover?`), say(`Which studies use ${sheet.name}?`), say("Compare it with another", `Compare ${sheet.name} and ${/gcam/i.test(sheet.name) ? "TIAM" : "GCAM"}`)],
    };
  }
  function compareModels(ids: string[], request: Request): Draftless {
    const sheets = ids.flatMap((id) => modelSheet(id) ?? []);
    remember({ ...request, act: "model", models: sheets.map((s) => s.name) }, { model: ids[0] });
    const only = (i: number) => sheets[i].covers.filter((c) => sheets.every((s, j) => j === i || !s.covers.includes(c)));
    const shared = sheets[0].covers.filter((c) => sheets.every((s) => s.covers.includes(c)));
    const labels = [...new Set(sheets.flatMap((s) => s.facts.map((f) => f.label)))].filter((l) => !/^(type|model type|developed by|developer|institute)$/i.test(l)).filter((l) => sheets.filter((s) => s.facts.some((f) => f.label === l)).length > 1).slice(0, 6);
    const rows = [
      ["Type", ...sheets.map((s) => s.type ?? "Not stated")],
      ["Developed by", ...sheets.map((s) => s.institute ?? "Not stated")],
      ...labels.map((l) => [l, ...sheets.map((s) => s.facts.find((f) => f.label === l)?.value ?? "Not stated")]),
      ["Only it covers", ...sheets.map((_, i) => joined(only(i).slice(0, 5)) || "Nothing the others lack")],
    ];
    const types = [...new Set(sheets.map((s) => s.type?.toLowerCase().trim()).filter(Boolean))];
    const unlike = sheets.map((s, i) => ({ s, own: only(i) })).filter((x) => x.own.length);
    return {
      kind: "answer",
      headline: types.length > 1 ? `${joined(sheets.map((s) => s.name))} are different kinds of model: ${joined(sheets.map((s) => s.type ?? "not stated"))}.` : unlike.length ? `${joined(sheets.map((s) => s.name))} are the same kind of model but cover different things.` : `${joined(sheets.map((s) => s.name))} are documented as much the same kind of model.`,
      text: `${shared.length ? `${sheets.length === 2 ? "Both" : "All of them"} cover ${joined(shared.slice(0, 4))}. ` : ""}${unlike[0] ? `Only ${unlike[0].s.name} is documented as covering ${joined(unlike[0].own.slice(0, 3))} [1].` : "Their model pages have the details [1]."}`,
      blocks: [{ type: "table", columns: [{ label: "" }, ...sheets.map((s) => ({ label: s.name }))], rows }],
      sources: sheets.map((s, i) => ({ n: i + 1, title: s.name, kind: "model" as const, path: s.path })),
      actions: [{ type: "navigate", label: "Compare on the Models page", path: "/models" }],
      followups: [say("Compare their results", `Compare CO2 emissions in the EU from ${joined(sheets.map((s) => s.name.split(/[\s_-]/)[0]))}`), say(`What is ${sheets[0].name}?`), say("Why do models give different results?")],
    };
  }
  function listModels(request: Request): Draftless {
    remember(request);
    const all = modelIndex();
    let topic = request.topic.toLowerCase().replace(/\b(models?|number of|list of|which|exist\w*|available|all|cover\w*|includ\w*|on iam paris|countr\w+|documented|how|far|are|is|was|were|from|it|its|did|does|do|the|modell?ed)\b/g, " ").replace(/\s+/g, " ").trim();
    const plain = /^(which|what) (modell?ing )?models?\b/i.test(text) ? modelSubject(topic) : "";
    if (plain) topic = plain;
    const words = topic.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !["and", "the", "with"].includes(w));
    // Only words that the coverage lists or the model types know are a subject; "you got" is none.
    const known = subjectWords(words, [...all.flatMap((m) => { const sheet = modelSheet(m.id); return [...(sheet?.covers ?? []), ...(sheet?.lacks ?? []), m.type ?? ""]; })]);
    if (known.length || placesIn(topic).length) {
      const fits = all
        .map((m) => {
          const sheet = modelSheet(m.id);
          const covers = sheet?.covers.filter((c) => words.some((w) => c.toLowerCase().includes(w.slice(0, 6)))) ?? [];
          const all = `${covers.join(" ")} ${m.type ?? ""} ${m.projects.join(" ")} ${m.institute ?? ""}`.toLowerCase();
          return { m, covers, all: words.every((w) => all.includes(w.slice(0, 6))) };
        })
        // Every word has to be met: a model of "finance" is not one of "climate risk for finance".
        .filter((x) => x.all)
        .sort((a, b) => usualModels.indexOf(b.m.name) - usualModels.indexOf(a.m.name) || b.covers.length - a.covers.length);
      if (fits.length)
        return {
          kind: "answer",
          headline: fits.length <= 3 ? `${joined(fits.map((f) => f.m.name.replace(/_/g, "-")))} ${fits.length === 1 ? "covers" : "cover"} ${topic}.` : `${upper(plural(fits.length, "model"))} on IAM PARIS cover ${topic}, ${joined(fits.slice(0, 3).map((f) => f.m.name.replace(/_/g, "-")))} among them.`,
          text: `${fits.length > 6 ? "These document it in most detail. " : ""}The Models page shows the full coverage of each.`,
          blocks: [{ type: "cards", items: fits.slice(0, 6).flatMap(({ m, covers }) => { const card = modelToCard(m.id); return card ? [{ ...card, reason: covers.length ? `Covers ${joined(covers.slice(0, 3))}` : undefined }] : []; }), more: { label: "All models", path: "/models" } }],
          followups: [...(fits.length > 1 ? [say("Compare the first two", `Compare ${fits[0].m.name} and ${fits[1].m.name}`)] : []), say(`What is ${fits[0].m.name}?`), say(`Studies about ${topic}`)].slice(0, 3),
        };
      const near = searchKnowledge(text, { limit: 5, kinds: ["model"] }).filter((h) => h.passage.model);
      if (near.length && known.length * 2 >= words.length)
        return {
          kind: "answer",
          headline: `${near[0].passage.title.replace(/_/g, " ")} ${known.length ? `comes closest to ${known.length === words.length ? topic : joined(known)}` : `is the closest documented model for ${joined(placesIn(topic).map((p) => placeName(p)))}`}.`,
          text: `${excerpt(near[0].passage.text, 40)} [1]`,
          blocks: [{ type: "cards", items: unique(passageCards(near.map((h) => h.passage))).slice(0, 4), more: { label: "All models", path: "/models" } }],
          sources: [{ n: 1, title: near[0].passage.title, kind: "model", path: near[0].passage.path }],
          followups: nextFor(request),
        };
    }
    // "Sea level rise and coasts" is on no coverage list, but the text of one model speaks of it.
    const stems = [...new Set(words.map((w) => w.slice(0, 5)))];
    const spoken = stems.length < 2 ? [] : searchKnowledge(text, { limit: 8, kinds: ["model"] }).filter((h) => h.passage.model && stems.filter((w) => new RegExp(`\\b${w}`, "i").test(`${h.passage.title} ${h.passage.text}`)).length >= Math.max(2, Math.ceil(stems.length / 2)));
    if (spoken.length)
      return {
        kind: "answer",
        headline: `${spoken[0].passage.title.replace(/_/g, " ")} comes closest to ${lowerFirst(topic)}.`,
        text: `${excerpt(spoken[0].passage.text, 40)} [1]`,
        blocks: [{ type: "cards", items: unique(passageCards(spoken.map((h) => h.passage))).slice(0, 4), more: { label: "All models", path: "/models" } }],
        sources: [{ n: 1, title: spoken[0].passage.title, kind: "model", path: spoken[0].passage.path }],
        followups: nextFor(request),
      };
    const types = new Map<string, number>();
    for (const m of all) if (m.type) types.set(m.type, (types.get(m.type) ?? 0) + 1);
    const top = [...types].sort((a, b) => b[1] - a[1]);
    const usual = ["GCAM", "TIAM", "GEMINI-E3", "MUSE"].flatMap((n) => modelId(n) ?? []).flatMap((id) => modelToCard(id) ?? []);
    return {
      kind: "answer",
      headline: `IAM PARIS documents ${all.length} models.`,
      text: top.length ? `The largest groups are ${joined(top.slice(0, 3).map(([t, n]) => `${t} (${n})`))}. These four appear in many of the studies.` : "These four appear in many of the studies.",
      blocks: [{ type: "cards", items: usual, more: { label: "All models", path: "/models" } }],
      followups: [say("Which models cover transport?"), say("Compare GCAM and TIAM"), say("Why do models give different results?")],
    };
  }

  function appToCard(id: number, query = ""): Card | undefined {
    const app = apps.find((a) => a.id === id);
    if (!app) return undefined;
    const card = appCard(app, {}, query.split(/\s+/));
    return { kind: "tool", title: card.title, summary: excerpt(card.summary, 26), path: card.path, url: card.link, meta: [card.creator, card.year].filter((m): m is string => Boolean(m)) };
  }
  /** The tool shown last: the closest match of a list, or the one the last answer was about. */
  function toolShown(): (typeof apps)[number] | undefined {
    if (here.tool) return here.tool;
    if (before?.act !== "tool") return undefined;
    const reply = conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply;
    const path = reply?.apps?.[0]?.path ?? reply?.sources?.find((s) => s.path?.startsWith(`${libraryPath}/`))?.path;
    return apps.find((a) => a.path === path);
  }
  /**
   * Tools by name, near name and purpose, "how was it modelled", and short follow-ups that stay with
   * the tool or model just described. Before every other rule: these questions say what they are about.
   */
  async function onSubject(): Promise<Draftless | undefined> {
    const own = studiesNamed(text).codes;
    const missing = own?.length ? undefined : missingName(text);
    if (missing) {
      remember(asked("model", ""));
      const [first] = missing.near;
      const names = joined(missing.near.map((m) => m.name.replace(/_/g, "-")));
      const usual = ["GCAM", "TIAM", "GEMINI-E3", "MUSE"].flatMap((n) => modelId(n) ?? []);
      return {
        kind: "answer",
        headline: missing.what === "model" ? `${missing.name} is not among the ${modelIndex().length} models documented here.` : `IAM PARIS has no ${missing.what} called ${missing.name}.`,
        text: first ? (first.why === "mentions" ? `${names} ${missing.near.length === 1 ? "mentions" : "mention"} it on ${missing.near.length === 1 ? "its page" : "their pages"}.` : `${names} ${missing.near.length === 1 ? "has" : "have"} a similar name but ${missing.near.length === 1 ? "is another model" : "are other models"}.`) : missing.what === "model" ? "These models appear in many of the studies." : "The Results page lists every study.",
        blocks: missing.what === "model" || first ? [{ type: "cards", items: (first ? missing.near.map((m) => m.id) : usual).flatMap((id) => modelToCard(id) ?? []) }] : [],
        actions: [missing.what === "model" ? { type: "navigate", label: "Open the Models page", path: "/models" } : { type: "navigate", label: "Open the Results page", path: "/results" }],
        followups: [...(first ? [say(`What is ${first.name}?`)] : []), say("Which models cover transport?"), say("Compare GCAM and TIAM")],
      };
    }
    if (own?.length === 1 && /^how (was|is|were)\b.*\b(modell?ed|done|made|carried out|studied)\W*$/i.test(text)) return aboutStudy(asked("study", ""), own[0]);
    const full = fullModels(text);
    if (full.models.length && /^compare\b/i.test(text) && full.models.length + modelsNamed(full.rest).length > 1 && !candidatePaths(full.rest).length && !placesIn(full.rest).length) return aboutModels(asked("model", ""));
    // "Which models does ENTICE use?": a project, not a subject that models cover.
    const project = /^(which|what) (modell?ing )?models?\b.*\b(use[ds]?|using|in|part of|has|have|involved)\b/i.test(text) && !/\bstudy\b/i.test(text) ? projectNamed(text) : undefined;
    const members = project ? modelIndex().filter((m) => m.projects.includes(project)) : [];
    if (project && members.length) {
      remember(asked("model"));
      const name = project === "eu-china-bridge" ? "EU-CHINA BRIDGE" : project.replace(/-/g, " ").toUpperCase();
      return {
        kind: "answer",
        headline: `${upper(plural(members.length, "model"))} ${members.length === 1 ? "is" : "are"} listed for the project ${name}: ${members.length > 8 ? `${members.slice(0, 8).map((m) => m.name.replace(/_/g, "-")).join(", ")} and more` : joined(members.map((m) => m.name.replace(/_/g, "-")))}.`,
        text: "The list is from the pages of the models. A single study of the project may use only some of them.",
        blocks: [{ type: "cards", items: members.slice(0, 6).flatMap((m) => modelToCard(m.id) ?? []), more: { label: "All models", path: "/models" } }],
        followups: [say(`Studies of ${name}`), say(`What is ${members[0].name}?`), ...(members.length > 1 ? [say("Compare the first two", `Compare ${members[0].name} and ${members[1].name}`)] : [])],
      };
    }
    // "According to the X study": its own text answers, when it gives a figure for a figure.
    if (own?.length === 1 && /\baccording to\b/i.test(text)) {
      const state = { last: conversation.last, draft: conversation.draft };
      const reply = await explain(asked("study", ""), { study: own[0] });
      if (!/^(I could not|No page answers)/.test(reply.headline ?? "") && (!/\bhow (much|many|warm|high|far)\b/i.test(text) || /\d/.test(reply.headline ?? ""))) {
        remember(asked("study", ""), { study: own[0] });
        return reply;
      }
      Object.assign(conversation, state);
    }
    // "Does it just move production elsewhere?" after a study is about that study.
    const inHand = before?.act === "study" && !own?.length && !placesIn(text).length && !modelsNamed(text).length ? studyByCode(last?.study) : undefined;
    if (inHand && /^(then |and |so )*where (can|do|could) i (see|find|get|open) (its|their|the study's) (data|numbers|figures|results|charts?)\W*$/i.test(text)) {
      remember(asked("study", ""), { study: inHand.code });
      const path = inHand.path.replace(/\/policy_questions$/, "/graphs");
      return { kind: "answer", headline: `The numbers of “${inHand.title}” are on its Data page.`, text: "I can also chart them here: name what you want to see, such as emissions in the EU [1].", sources: [studySource(inHand)], blocks: [{ type: "cards", items: [studyToCard(inHand)] }], actions: [{ type: "navigate", label: "Open its data", path }], followups: nextFor(asked("study", ""), { study: inHand.code }) };
    }
    if (inHand && /^(and |so |but )?(does|do|did|is|are|will|would) (it|they)\b/i.test(text) && !candidatePaths(text).length && !matchFaq(text)) return aboutStudy(asked("study", ""), inHand.code);
    if (/^(is it possible to|can (i|you|we)|could (i|you|we)|how (can|do) i) compare (two |several |the |different )?models\b[^,]{0,20}$/i.test(text)) {
      remember(asked("model"));
      return { ...listModels(asked("model")), headline: "Yes, name two models and I compare them.", text: "I can compare what they cover, or their results for a place. These four appear in many of the studies.", followups: [say("Compare GCAM and TIAM"), say("Compare CO2 emissions in the EU from GCAM and TIAM"), say("Why do models give different results?")] };
    }
    if (/\bmodels\b.*\b(open[- ]source|(source )?code)\b/i.test(text) && /^(which|what|are there|list|show)\b/i.test(text)) {
      const [place] = placesIn(text);
      const results = place ? await modelsFor(place) : undefined;
      const inPlace = results ? await api.distinct("modelName", { region: codesOf(place, await api.distinct("region", {}).catch(() => [])) }).catch(() => [] as string[]) : [];
      const ids = new Set(inPlace.flatMap((m) => modelId(modelLabel(m)) ?? []));
      const open = modelIndex().filter((m) => modelSheet(m.id)?.facts.some((f) => f.label === "Source code") && (!ids.size || ids.has(m.id)));
      remember(asked("model", "", { places: place ? [place] : [] }));
      if (open.length)
        return {
          kind: "answer",
          headline: `${upper(plural(open.length, "model"))}${ids.size ? ` with results for ${placeName(place)}` : ""} ${open.length === 1 ? "links" : "link"} to public source code: ${open.length > 6 ? `${open.slice(0, 6).map((m) => m.name).join(", ")} and more` : joined(open.map((m) => m.name))}.`,
          text: "The link is on the page of each model. The terms of use are stated with the code, not here.",
          blocks: [{ type: "cards", items: open.slice(0, 6).flatMap((m) => modelToCard(m.id) ?? []), more: { label: "All models", path: "/models" } }],
          followups: [say(`What is ${open[0].name}?`), ...(open.length > 1 ? [say("Compare the first two", `Compare ${open[0].name} and ${open[1].name}`)] : []), say("Which models cover transport?")],
        };
    }
    const tool = own?.length ? undefined : toolNamed(text);
    if (tool) {
      if (tool.whole) return findTools(asked("tool", tool.app.title), tool.app);
      remember(asked("tool", tool.app.title));
      return toolSays(tool.app);
    }
    const wanted = toolWanted(text);
    if (wanted && searchApps(wanted).hits.length) return findTools(asked("tool", wanted));
    const shown = toolShown();
    if (shown && !own?.length) {
      const instead = here.tool ? undefined : toolInstead(text);
      if (instead && !placesIn(instead).length && !modelsNamed(instead).length && searchApps(instead).hits.length) return findTools(asked("tool", instead));
      if (toolStep(text) && !placesIn(text).length) return toolSays(shown);
    }
    const step = before?.act === "model" && last?.model && !own?.length && !placesIn(text).length ? modelStep(text) : undefined;
    return step ? modelScope(last!.model!, step) : undefined;
  }
  /** One thing asked about a tool, from what the library lists about it. */
  async function toolSays(tool: (typeof apps)[number]): Promise<Draftless> {
    const step = toolStep(text);
    const path = `${libraryPath}/${tool.id}`;
    const base = {
      kind: "answer" as const,
      blocks: [],
      sources: [{ n: 1, title: tool.title, kind: "page" as const, path }],
      actions: [{ type: "navigate" as const, label: "Open its page", path }],
      followups: [say("Who made it?"), say("Find similar tools", `Is there a tool about ${(tool.topic[0] ?? "climate policy").toLowerCase()}?`)],
    };
    if (step === "open") return { ...base, headline: `Open ${tool.title} from its page in the app library.`, text: `${tool.link ? "The page links to the tool, which runs on its own site" : "The page shows what the library knows about it"} [1].` };
    if (step === "same") return { ...base, headline: `${tool.title} is a separate tool${tool.creator && tool.creator.length <= 70 ? ` by ${tool.creator}` : ""}, with its own data.`, text: "The app library links to it and does not say whether any of its data are also in the results here [1]." };
    if (step === "countries") {
      const listed = tool.geographies.filter((g) => !/^(various|all|global|world\w*)$/i.test(g));
      const wide = [...tool.geographies, ...tool.scales].some((g) => /^(all|global|world\w*)$/i.test(g));
      return { ...base, headline: listed.length ? `${tool.title} is listed for ${joined(listed.slice(0, 12))}${listed.length > 12 ? " and more" : ""}.` : wide ? `${tool.title} is listed as global; the library does not name its countries.` : `The library does not say which countries ${tool.title} covers.`, text: `${excerpt(tool.description, 40)} Its own site is the place to check [1].` };
    }
    if (step === "audience" && tool.audiences.length) {
      const asks = (/\bfor (?:an? |the )?(.+?)\W*$/i.exec(text)?.[1] ?? "").toLowerCase();
      const [money, firms] = [/\b(bank\w*|invest\w*|financ\w*)\b/, /\b(compan\w+|business\w*|firms?|corporat\w+|industr\w+)\b/];
      const fits = tool.audiences.filter((a) => a.toLowerCase().includes(asks.slice(0, 6)) || (money.test(asks) && /investor|financ/i.test(a)) || (firms.test(asks) && /corporate|industr/i.test(a)));
      return { ...base, headline: `${asks && fits.length ? `Yes, ` : ""}${tool.title} is listed for ${joined((fits.length ? [...fits, ...tool.audiences.filter((a) => !fits.includes(a))] : tool.audiences).slice(0, 4).map(audienceName))}.`, text: `${excerpt(tool.description, 45)} [1]` };
    }
    if (/\b(python|code|coding|program\w*)\b/i.test(text) && /\bpython package\b/i.test(tool.description)) return { ...base, headline: `Yes: ${tool.title} is a Python package, so you use it from Python code.`, text: `${excerpt(tool.description, 45)} [1]` };
    return aboutTool(tool);
  }
  /** The time steps, the horizon or the regions of a model, in the words of its page. */
  function timeOf(id: string, fact: PageFact): Draftless | undefined {
    const sheet = modelSheet(id);
    const told = pageFact(id, fact);
    if (!sheet || !told) return undefined;
    const [first, rest] = splitHeadline(told.text);
    return { ...profileOf(id), blocks: [], headline: first, text: `${(rest || `This is from the model page of ${sheet.name}`).replace(/\.$/, "")} [1].`, sources: [{ n: 1, title: `${sheet.name}${told.passage.heading ? `: ${told.passage.heading}` : ""}`, kind: "model", path: sheet.path }] };
  }
  /** What the model just described covers, leaves out or is made for, in its team's own words. */
  async function modelScope(id: string, step: NonNullable<ReturnType<typeof modelStep>>, only = false): Promise<Draftless | undefined> {
    const sheet = modelSheet(id);
    if (!sheet) return undefined;
    const keep = () => remember(asked("model", "", { models: [sheet.name] }), { model: id });
    const base = { ...profileOf(id), blocks: [] };
    const documented = "This is what the model's team documented [1].";
    if (step === "limits" && sheet.lacks.length) {
      keep();
      return { ...base, headline: `${sheet.name} does not cover ${joined(sheet.lacks.slice(0, 4).map(lowerFirst))}.`, text: `It does cover ${joined(sheet.covers.slice(0, 5).map(lowerFirst))}. ${documented}` };
    }
    if (step === "regions") {
      const where = sheet.facts.find((f) => /geograph|region/i.test(f.label))?.value;
      if (where) {
        keep();
        const [first, rest] = splitHeadline(excerpt(where, 45));
        return { ...base, headline: first.replace(/,? as shown in the following table:?$/i, "."), text: `${rest || "This is from its model page"} [1].`.replace(/\. \[1\]\.$/, " [1].") };
      }
    }
    if (only) return undefined;
    if (step === "users") {
      keep();
      const projects = sheet.facts.find((f) => f.label === "Projects")?.value;
      return { ...base, headline: `The model page of ${sheet.name} does not say who uses it.`, text: `${sheet.institute ? `It was developed by ${sheet.institute}` : "Its page names no developer"}${projects ? ` and is listed for the ${projects.includes(",") ? "projects" : "project"} ${projects}` : ""} [1].` };
    }
    // "Transportation (Non-motorized)" beside a covered "Transportation" is a detail of it.
    const details = (list: string[]) => list.flatMap((c) => (/\((.+)\)$/.exec(c)?.[1] ?? c).split(/, (?![^(]*\))/));
    const words = step === "covers" ? scopeWords(text) : [];
    const hit = (list: string[]) => list.filter((c) => words.some((w) => c.toLowerCase().includes(w.slice(0, 6))));
    const [yes, no] = [hit(sheet.covers), hit(sheet.lacks)];
    if (/^(and |so )*(does|do|can|is)\b/i.test(text) && (yes.length || no.length)) {
      keep();
      return { ...base, headline: yes.length ? `Yes, ${sheet.name} covers ${joined(yes.slice(0, 4).map(lowerFirst))}.` : `No, ${sheet.name} is not documented as covering ${joined(no.slice(0, 4).map(lowerFirst))}.`, text: `${yes.length && no.length ? `Left out within that: ${joined(details(no).slice(0, 4).map(lowerFirst))}. ` : ""}${documented}` };
    }
    // Numbers of this model for the subject say more than "its page does not say".
    const state = { last: conversation.last, draft: conversation.draft };
    const reply = await explain(asked("model", words.join(" ")), { model: id });
    if (!/^(I could not|No page answers)/.test(reply.headline ?? "")) {
      keep();
      return reply;
    }
    Object.assign(conversation, state);
    if (step === "covers" && candidatePaths(text).length && /^(and |so )*(does|do|can)\b/i.test(text)) return undefined;
    keep();
    return { ...base, headline: `The model page of ${sheet.name} does not say.`, text: `${sheet.covers.length ? `Its team documents that it covers ${joined(sheet.covers.slice(0, 5).map(lowerFirst))} [1].` : `${excerpt(sheet.summary ?? "", 35)} [1]`}` };
  }
  function findTools(request: Request, exact?: (typeof apps)[number]): Draftless {
    remember(request);
    status("Searching the app library");
    const continues = before?.act === "tool" && request.topic === before.topic;
    const named = exact ? [exact] : namedApps(text).map((a) => a.app);
    const types = namedAppTypes(`${text} ${request.topic}`).map((t) => t.id);
    const selection = types.length ? { type: types } : {};
    // "What about forests?" after a search for tools starts a new one.
    const instead = before?.act === "tool" ? /^(?:and |ok |what about |how about |something (?:about|on) )+(.+?)\W*$/i.exec(text)?.[1] : undefined;
    if (instead) request = { ...request, topic: instead };
    const query = instead ?? `${text} ${request.topic}${request.places.length ? ` ${request.places.join(" ")}` : ""}${continues ? ` ${before!.topic}` : ""}`;
    let hits = named.length ? named : searchApps(libraryWords(query), selection).hits.map((h) => h.app);
    if (!hits.length && types.length) hits = apps.filter((a) => a.type.some((t) => types.includes(t)));
    if (!hits.length) hits = searchApps(request.topic).hits.map((h) => h.app);
    const shown = hits.slice(0, 5);
    if (!shown.length)
      return {
        kind: "apps",
        headline: `The app library has nothing on ${request.topic || "that"}.`,
        text: `It lists ${apps.length} climate and energy tools: maps, dashboards, datasets, models and games.`,
        actions: [{ type: "navigate", label: "Open the app library", path: libraryPath }],
        followups: [say("Tools with interactive maps"), say("Is there a tool to explore countries' NDCs?"), say(`Studies about ${request.topic || "energy"}`)],
      };
    const best = shown[0];
    // What the search was about, without the kind of tool: "map of Greece" is about Greece.
    const subject = named.length ? "" : request.topic.replace(/\b(interactive|online|an?|the|tools?|apps?|maps?|games?|dashboards?|datasets?|data|of|about|for|to explore)\b/gi, " ").replace(/\s+/g, " ").trim();
    return {
      kind: "apps",
      headline: named.length === 1 ? `${best.title} is in the app library.` : hits.length === 1 ? `One tool fits: ${best.title}.` : `${upper(plural(hits.length, "tool"))} ${types.length ? `of type ${joined(types.slice(0, 2)).toLowerCase()} ` : ""}fit; ${best.title} is the closest match.`,
      text: excerpt(best.description, 40),
      blocks: [{ type: "cards", items: shown.flatMap((a) => appToCard(a.id, query) ?? []), more: { label: "App library", path: libraryPath } }],
      apps: shown.map((a) => appCard(a, selection, query.split(/\s+/))),
      facts: shown.map((a) => a.title),
      selection: types.length ? [{ key: "type", label: "type", values: types.map((t) => ({ id: t, label: t })) }] : undefined,
      actions: [{ type: "navigate", label: named.length ? "Open its page" : "Open the app library", path: named.length ? `${libraryPath}/${best.id}` : libraryPath }],
      followups: [
        ...(types.length || named.length ? [] : [say("Only maps", `Interactive maps about ${subject}`)]),
        ...(subject ? [say(`Studies about ${subject}`)] : []),
        ...(subject && candidatePaths(subject).length ? [say(`What do models say about ${subject}?`)] : []),
        ...(named.length ? [say("Tools with interactive maps"), say("Tools with data to download", "Datasets about emissions")] : []),
      ].slice(0, 3),
    };
  }

  /** "the models page", "the Studio", "the application library". */
  const pageName = ({ title }: SitePage) => {
    const name = title === "Studio" || title === "Home" ? title : title.replace(/^My /, "").replace(/^SDG/, "SDG").replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
    return /^(Studio|application library|data stories|workspace|documentation|SDG coverage matrix|model comparison)$/.test(name) ? `the ${name}` : `the ${name} page`;
  };
  function toPage(page: SitePage, headline: string, already = false): Draftless {
    return {
      kind: already ? "answer" : "navigation",
      headline,
      text: page.purpose,
      blocks: [{ type: "cards", items: [{ kind: "page", title: page.title, path: page.path }] }],
      actions: already ? undefined : [{ type: "navigate", label: "Go to page", path: page.path }],
      followups: page.next.map((q) => say(q)),
    };
  }
  function openPage(request: Request): Draftless | undefined {
    const id = curatedPage(text) ?? namedSitePage(text)?.id ?? matchOption(linkPhraseOptions, text)?.id.split("#")[0] ?? namedPage(text)?.id ?? curatedPage(request.topic) ?? matchOption(linkOptions, request.topic)?.id;
    const link = links.find((l) => l.id === id);
    if (!link) return undefined;
    remember(request);
    const url = new URL(link.url);
    const path = `${url.pathname}${url.search}${url.hash}`;
    const about = searchKnowledge(link.title, { limit: 5 }).find((h) => h.passage.path?.split(/[?#]/)[0] === url.pathname);
    return {
      kind: "navigation",
      headline: `This opens “${upper(link.title)}”.`,
      text: about ? `${excerpt(about.passage.text, 32)}` : (link.fallback_instruction || "The button opens it."),
      blocks: [{ type: "cards", items: [{ kind: "page", title: link.title, path }] }],
      actions: [{ type: "navigate", label: "Go to page", path }],
      followups: [say("What can you do?"), say("Which studies are there?"), say("How do I upload results?")],
    };
  }

  async function platform(request: Request): Promise<Draftless> {
    const faq = matchFaq(`${text} ${request.topic}`) ?? matchFaq(request.topic);
    if (faq) return fromFaq(faq.faq);
    remember(request);
    const passages = searchKnowledge(`${text} ${request.topic}`, { limit: 4, kinds: ["docs", "project", "page"] }).map((h) => h.passage);
    status("Checking the guides");
    const written = await writeAnswer(text, passages, tools.write, trace, tools.delta);
    if (!written) return openPage(request) ?? nothingSaid(request, passages);
    return { kind: "answer", ...written, blocks: [], followups: [say("What is IAM PARIS?"), say("How do I download the data?"), say("How do I contact the team?")] };
  }
  function fromFaq(faq: NonNullable<ReturnType<typeof matchFaq>>["faq"]): Draftless {
    trace.push({ subject: "answer", question: "Is this a question we have a checked answer for?", options: [{ id: faq.id, label: faq.id }], choice: faq.id, probabilities: {}, ms: 0, source: "match", outcome: "accepted", reason: "A curated answer in data/faq.json covers it." });
    // The conversation's subject stays: "and in India?" still works after a side question.
    const page = faq.sources[0]?.path;
    return { kind: "answer", headline: faq.headline, text: faq.text, sources: faq.sources, followups: faq.followups, blocks: [], actions: page && /\b(where|how do i|how can i|open|go to)\b/i.test(text) ? [{ type: "navigate", label: "Go to page", path: page }] : undefined };
  }

  /** The open chart: say what it shows, or change it. */
  async function aboutChart(): Promise<Draftless | undefined> {
    if (!chart) return undefined;
    const t = text.toLowerCase();
    if (!/\b(this|my|the|current)\s+(chart|graph|plot|figure)\b|\bwhat (does|is) this\b|\bexplain (this|it)\b|\bwhat (am i|i'm|i am) (seeing|looking at)\b|\b(bar|line) (chart|graph)\b|^describe\b|^change my chart/.test(t)) return undefined;
    if (/\b(save|download|share|embed|cite|delete|remove|add|instead|dollars|euros?|who|how (do|can) i|website|site|image|png)\b/.test(t)) return undefined;
    if (/\b(bar|line)\b/.test(t)) {
      const both = /\bbar\b/.test(t) && /\bline\b/.test(t);
      const type = both ? (chart.visualizationType === "bar" ? "line" : "bar") : /\bbar\b/.test(t) ? "bar" : "line";
      return { kind: "answer", headline: `Your chart can be drawn as a ${type} chart with the same data.`, text: type === "bar" ? "Bars suit a few years or a few models. For a path over time, lines read better." : "Lines show how each model moves over time.", actions: [{ type: "chart.apply", label: `Show as ${type} chart`, patch: { visualizationType: type } }], sources: [{ n: 1, title: "Studio", kind: "page", path: "/analysis" }], followups: [say("What does my chart show?"), say("Which model is highest?"), say("Why do the models differ?")] };
    }
    status("Reading your chart");
    const filters = chartFilters(chart);
    const { rows, notes } = oneUnit(await api.rows(filters));
    const years = chart.years ? yearsIn(`${chart.years[0]}-${chart.years[1]}`) : [];
    const draft: Draft = { filters: { ...filters }, years: [], goal: text, assumed: [] };
    const plan = buildPlan(draft, rows);
    for (const d of ["variable", "region", "modelName", "scenario"] as const) plan.filters[d] = [...new Set(plan.rows.map((r) => r[d]))];
    const request: Request = { act: "data", ask: "trend", topic: variableName(plan.filters.variable![0]), places: plan.filters.region!.map((r) => regionName(r) ?? r), models: [], scenarios: [], years, by: "rules", confidence: 1 };
    const reply = dataReply({ kind: "found", draft: { ...draft, filters: plan.filters }, plan, assumed: [], notices: [], notes, alternatives: {} }, request, /\bagree|differ/.test(t) ? "agreement" : "overview");
    return { ...reply, actions: undefined };
  }

  /** Short replies to the last data answer that need no new reading. */
  async function onLastAnswer(): Promise<Draftless | undefined> {
    if (before?.act !== "data" || !lastDraft?.filters.variable?.length) return undefined;
    const t = text.toLowerCase();
    // These rules read loose wording as being about the numbers; a sentence that names something else is not.
    if (/\b(accounts?|workspace|website|site|platform|upload\w*|ipcc|propaganda|dangerous|all (the )?(studies|models|tools)|of studies|land use maps?|flow chart|we know|percent of gdp|better tool|per day)\b|\b(download|install)\b.*\bmodels?\b|^(is|are) there\b|^(what happens|write|do i need|how do i)\b|\b(they|this|it) simply\b/.test(t)) return undefined;
    const again = async (ask: Ask, simple = false) => {
      const rows = await api.rows(lastDraft.filters);
      const plan = buildPlan({ ...lastDraft, years: [] }, oneUnit(rows).rows);
      return dataReply({ kind: "found", draft: lastDraft, plan, assumed: lastDraft.assumed ?? [], notices: [], notes: [], alternatives: {} }, { ...before, years: lastDraft.years }, ask, { simple });
    };
    const short = t.split(/\s+/).length <= 14;
    const { filters } = lastDraft;
    // A share is worked out from the question itself, so it is asked again in its own words.
    if (short && /\bshare|per ?cent|how much of|part of/i.test(lastDraft.goal ?? "") && /\bwhich models? (says?|shows?|gives?)\b/.test(t)) {
      const reply = await data({ ...before, years: lastDraft.years, ask: "agreement" }, { as: lastDraft.goal, question: lastDraft.goal });
      const [first, rest] = splitHeadline(reply.text);
      return reply.kind === "result" && /\bmodels?\b/.test(first) ? { ...reply, headline: first.replace(/\s*\[\d+\]/g, "").replace(/^That is/, "It is"), text: `${reply.headline} ${rest || "[1]"}` } : reply;
    }
    const topicNow = before.topic;
    const nextRequest = (change: Partial<Request>): Request => ({ ...before, years: lastDraft.years, ...change });
    if (short && /\b(compare|both|the two|side by side)\b.*\b(both|them|the two|two|side by side)\b|^both\b/.test(t) && !candidatePaths(t).length) {
      const places = (last?.places ?? []).slice(0, 2).reverse();
      if ((filters.region?.length ?? 0) < 2 && places.length === 2) return data(nextRequest({ ask: "compare", places }));
    }
    if (short && /\b(is|was) (that|it|this) (a lot|much|high|big|large|low|small|little|normal)\b/.test(t) && filters.region?.length === 1 && !/^world$/i.test(filters.region[0]) && !/^Temperature/.test(filters.variable![0]))
      return data(nextRequest({ ask: "compare", places: [...before.places.slice(0, 1), "World"], models: [] }));
    if (short && /\bwhat (replaces|takes (its|over)|comes instead)\b|\breplaced by what\b/.test(t)) return data(nextRequest({ ask: "trend", topic: /^Secondary Energy\|Electricity/.test(filters.variable?.[0] ?? "") ? "electricity mix by source" : "energy mix by source" }));
    if (short && /\bwhich (one|of (them|the two)|is)\b.*\b(bigger|higher|larger|greater|smaller|lower|more|less|ahead)\b/.test(t) && !candidatePaths(t).length && !/\bmodel/.test(t)) {
      const many = (filters.variable?.length ?? 0) > 1 || (filters.region?.length ?? 0) > 1;
      const years = yearsIn(text);
      if (many) return data(nextRequest({ ask: "compare", ...(years.length ? { years } : {}) }));
      const previous = conversation.messages.filter((m) => m.role === "assistant").map((m) => m.reply?.filters?.variable?.[0]).filter((v): v is string => Boolean(v) && v !== filters.variable![0]).at(-1);
      if (previous) return data(nextRequest({ ask: "compare", topic: `${variableName(previous)} and ${variableName(filters.variable![0])}`.toLowerCase(), ...(years.length ? { years } : {}) }));
    }
    if (short && /\bwhich models? (says?|shows?|is|are|gives?|did) (that|this|it|those)\b|\baccording to (who|which|what)\b/.test(t)) return again("agreement");
    if (short && /\b(remove|clear|drop|reset|undo|without)\b.*\b(filters?|scenarios?|models?|years?)\b/.test(t))
      return data(nextRequest({ ...(/scenario|filters\b/.test(t) ? { scenarios: [] } : {}), ...(/model|filters\b/.test(t) ? { models: [] } : {}), ...(/year|filters\b/.test(t) ? { years: [] } : {}) }));
    if (/^(now )?(just|only|show( me)?( just| only)?) the (median|average|middle)\b/.test(t)) return again("trend", true);
    if (short && /\b(chart|graph|plot|draw|visuali[sz]e)\b/.test(t) && !candidatePaths(t).length && !placesIn(text).length && !/\b(download|save|png|how|bar|studio)\b/.test(t)) {
      const reply = await again("trend");
      return { ...reply, headline: `The chart shows ${lastDraft.filters.variable!.length === 1 ? lowerFirst(variableName(lastDraft.filters.variable![0])) : lowerFirst(topicNow)}${before.places.length ? ` for ${joined(before.places)}` : ""}, one line per ${reply.blocks?.some((b) => b.type === "chart" && b.series.length > 1) ? "result" : "model"}.`, text: `${reply.headline} ${reply.text}` };
    }
    if (short && /\b(one[- ]line|one sentence|headline for|summar(y|ise|ize)|sum (it|this|that) up|in english)\b/.test(t) && !/\bstud(y|ies)\b/.test(t)) return again("trend", true);
    if (short && /\b(simple|simpler|simply|what (does|do) (it|this|that|these|those) (all )?mean|plain(er)? (english|words)|in short|eli5|dumb it down|too complicated|up or down|don'?t understand|tl;?dr)\b/.test(t)) return again("trend", true);
    if (short && /\b(are you sure|really\?|sure about|double[- ]check|is (this|that|it) (right|correct|true))\b/.test(t)) {
      const reply = await again("agreement");
      const study = studyByCode(lastDraft.filters.workspace_code?.[0]);
      return { ...reply, headline: `The numbers are the study's published results; I calculate from them and do not estimate.`, text: `${reply.headline} They are model results, so read them as what follows from the assumptions, not as a forecast${study ? " [1]" : ""}.` };
    }
    if (short && /\bwhy\b.*\b(different|differ\w*|so (high|low))\b/.test(t) && modelsNamed(text).length) {
      const reply = await again("agreement");
      return { ...reply, headline: `The results do not give one reason; what differs is how ${modelsNamed(text)[0]} describes technology, costs and behaviour.`, text: `${reply.headline} ${reply.text}`, followups: [say(`What is ${modelsNamed(text)[0]}?`), say("Why do models give different results?")] };
    }
    if (short && /\b(how|do|does|why)\b.*\b(models?|they)\b.*\b(agree|disagree|differ|spread|far apart)\b/.test(t)) return again("agreement");
    if (short && /\b(download|csv|excel|export|spreadsheet)\b/.test(t)) {
      const reply = await again("trend");
      return { ...reply, headline: "The Download button under this answer saves these numbers as a CSV file.", text: "To change the selection first, open it in the Studio. Every study also has its own data page with a download." };
    }
    return undefined;
  }

  /**
   * Wordings with one possible meaning, which includes every next step this assistant offers: they
   * are routed here, so that a click never depends on how the model happens to read it.
   */
  function cite(code: string): Draftless | undefined {
    const brief = studyBrief(code);
    if (brief) remember(asked("study"), { study: code });
    return brief && { kind: "answer", headline: `Cite “${brief.title}” like this:`, text: `${brief.citation} [1]`, sources: [{ n: 1, title: brief.title, kind: "study", path: brief.path }], blocks: [], followups: nextFor({ topic: "" } as Request, { study: code }) };
  }

  /** Short follow-ups that lean on what was said: the place, the models, the last definition. */
  const asked = (act: Request["act"], topic = "", more: Partial<Request> = {}): Request => ({ act, topic, places: [], models: [], scenarios: [], years: [], by: "rules", confidence: 1, ...more });
  const lastSays = () => conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply?.headline ?? "";
  /** Sums on the numbers just shown, and steps back and forth between them. */
  async function operate(t: string): Promise<Draftless | undefined> {
    const f = lastDraft?.filters;
    if (before?.act !== "data" || !f?.variable?.length || !f.region?.length || t.split(/\s+/).length > 14 || /\b(percent of gdp|per day|better tool)\b/i.test(t)) return undefined;
    // The results shown so far, newest first.
    const past = conversation.messages.flatMap((m) => (m.role === "assistant" && m.reply?.kind === "result" && m.reply.filters?.variable ? [m.reply.filters] : [])).reverse();
    const same = (a?: string[], b?: string[]) => JSON.stringify(a) === JSON.stringify(b);
    /** Places (or variables) of the last answers that share everything else that matters. */
    const recent = (by: "region" | "variable") => {
      const other = by === "region" ? "variable" : "region";
      const out: string[] = [];
      for (const p of past.slice(0, 5)) {
        if (!same(p[other], f[other]) || !p[by]) break;
        for (const v of p[by]!) if (!out.includes(v)) out.push(v);
      }
      return out.slice(0, 6);
    };
    // The year under discussion stays; "since 2020" names the start, not a new year.
    const askedBefore = yearsIn(conversation.messages.filter((m) => m.role === "user").at(-1)?.text ?? "");
    const held = lastDraft!.years?.length === 1 ? lastDraft!.years[0] : askedBefore.length === 1 && Number(askedBefore[0]) > 2025 ? askedBefore[0] : undefined;
    const typed = yearsIn(t).filter((y) => !new RegExp(`\\b(since|from|compared (to|with)|against|vs\\.?) ${y}\\b`, "i").test(t));
    const year = typed[0] ?? held ?? "2050";
    const kept = held || typed[0] ? [year] : [];
    const scenario = f.scenario?.slice(0, 1);
    const under = scenario?.[0] ? ` under ${lowerFirst(scenarioName(scenario[0]))}` : "";
    const placeOf = (region: string) => regionLabel(region);
    const words = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
    const count = (n: number) => words[n] ?? String(n);
    const model = (n: number) => (n === 1 ? "the one model that has both" : `the median of ${count(n)} models`);
    /** "Emissions fall", "the price falls". */
    const verb = (name: string, one: string, many: string) => (/\b(emissions|exports|imports|sales|prices|vehicles|cars|costs)\b/i.test(name.split(/ (in|of|from) /)[0]) ? many : one);
    const on = async (filters: typeof f) => oneUnit(await api.rows({ workspace_code: f.workspace_code, ...filters })).rows;
    /** The numbers behind the sum stay on screen under it. */
    const over = async (headline: string, body: string, change: Partial<Request> = {}): Promise<Draftless> => {
      const base = Object.keys(change).length ? await data({ ...before, years: kept, ...change, by: "rules" }, { as: before.topic }) : await data({ ...before, years: kept.length ? kept : (lastDraft!.years ?? []), by: "rules" }, { as: before.topic });
      return { ...base, headline, text: body };
    };
    const regions = recent("region");
    const variables = recent("variable");

    // "Go back", "back to the two models": the results before the last change.
    if (/^(ok |please )?(go back|back|undo|previous( one)?|the one before)\b(?!.*\b(study|studies|page)\b)/i.test(t) && !placesIn(t).length && !candidatePaths(t).length) {
      const two = /\b(two|both)( \w+)? models\b/i.test(t) ? past.find((p) => p.modelName?.length === 2 && !same(p.modelName, f.modelName)) : undefined;
      const earlier = two ?? past.find((p) => !same(p.region, f.region) || !same(p.variable, f.variable) || !same(p.modelName, f.modelName) || !same(p.scenario, f.scenario));
      if (earlier)
        return data({ ...before, ask: "trend", topic: earlier.variable!.length === 1 ? earlier.variable![0] : earlier.variable!.map(variableName).join(" and "), places: (earlier.region ?? []).slice(0, 4).map(placeOf), models: (earlier.modelName?.length ?? 9) <= 3 ? earlier.modelName! : [], scenarios: [], years: [], by: "rules" });
    }
    // "Difference in 2050?": between what the last two answers do not share.
    if (/^(and |so )?(what('?s| is| was) )?(the )?difference( between (them|the two|these|those|both))?( (in|by) \d{4})?$/i.test(t) && past[1] && same(past[1].variable, f.variable)) {
      const apart = (["region", "scenario", "modelName"] as const).filter((d) => !same(past[1][d], f[d]));
      const [d] = apart;
      if (apart.length === 1 && (past[1][d]?.length ?? 9) <= 2 && (f[d]?.length ?? 9) <= 2) {
        const both = [...new Set([...(past[1][d] ?? []), ...f[d]!])];
        return data({ ...before, ask: "compare", years: typed.length || held ? [year] : [], ...(d === "region" ? { places: both.map(placeOf) } : d === "scenario" ? { scenarios: both.map(scenarioName) } : { models: both }), by: "rules" });
      }
    }
    if (/\bper (person|head|capita|inhabitant)\b/i.test(t) && !candidatePaths(t.replace(/\bper .*$/i, "").replace(/\bemissions?\b/gi, "")).length) {
      const wanted = (placesIn(t).length ? [] : regions).length ? regions : f.region;
      const [rows, people] = await Promise.all([on({ variable: f.variable.slice(0, 1), region: wanted, scenario }), on({ variable: ["Population"], region: wanted })]);
      const sum = perHead(rows, people, wanted, year);
      if (sum) {
        const list = [...sum.figures].sort((a, b) => b.value - a.value);
        const what = lowerFirst(variableName(f.variable[0]));
        return over(
          list.length > 1 ? `Per person, ${placeName(list[0].of)} has the most ${what} in ${year}: ${round(list[0].value)} ${sum.unit}, against ${joined(list.slice(1).map((x) => `${round(x.value)} in ${placeName(x.of)}`))}${under}.` : `${upper(what)} in ${placeName(list[0].of)} ${verb(variableName(f.variable[0]), "comes", "come")} to ${round(list[0].value)} ${sum.unit} per person in ${year}${under}.`,
          `I divide the published total by the published population, model by model, and take ${model(Math.max(...list.map((x) => x.models)))} [1].`,
          list.length > 1 ? { ask: "compare", places: list.map((x) => placeOf(x.of)) } : {},
        );
      }
      return { ...(await data({ ...before, by: "rules" })), headline: "This study has no figure per person for this.", text: "It does not publish what is needed to work one out. These are the totals [1]." };
    }
    // "As shares", then "in 2050": still shares.
    const saidLast = conversation.messages.filter((m) => m.role === "user").at(-1)?.text ?? "";
    if (/^(and |ok |now )?(in |for |by )?(20|21)\d\d$/i.test(t) && /^(and |ok |now |show )*(as |in )?(shares?|percent\w*|%|proportions?)$/i.test(saidLast.replace(/[?!.\s]+$/, ""))) return operate(`as shares in ${yearsIn(t)[0]}`);
    if (!/\bpercent(age)? of (?!(the |its |all |that )?(total|whole|mix|it\b|all\b))/i.test(t) && /\b(shares?|proportions?|percent(age)? of|part of (the|its) (total|whole)|(in|as( a)?) (%|percent\w*)|what percent\w*)(\b|$)|^%$/i.test(t) && !/\b(change|since|fall|rise|grow\w*|drop)\b/i.test(t) && !placesIn(t).length) {
      const total = f.variable[0].split("|").slice(0, -1).join("|");
      const parts = (f.variable.length > 1 ? f.variable : variables.length > 1 ? variables : f.variable).filter((v) => v.startsWith(`${total}|`));
      const rows = total ? await on({ variable: [...parts, total], region: f.region.slice(0, 1), scenario }) : [];
      // Shares of one whole come from the models that report every part of it.
      const complete = parts.length > 1 ? rows.filter((x) => [...parts, total].every((v) => rows.some((y) => y.modelName === x.modelName && y.variable === v && typeof y.years[year] === "number"))) : rows;
      const list = shares(complete.length ? complete : rows, parts, total, year).sort((a, b) => b.value - a.value);
      if (list.length) {
        const whole = lowerFirst(variableName(total));
        const reply = await over(
          `${upper(joined(list.map((x, i) => `${nameOf("variable", x.of)} ${i ? "" : "is "}${round(x.value)}%`)))} of ${whole} in ${placeName(f.region[0])} in ${year}${under}.`,
          `Each share is worked out inside one model and then I take ${model(list[0].models)} [1].`,
          parts.length > 1 ? { ask: "compare", topic: parts.map(variableName).join(" and ") } : {},
        );
        // The next step is about the same parts, however many of them a new search would find.
        if (parts.length > 1 && conversation.draft) conversation.draft = { ...conversation.draft, years: [year], filters: { ...f, variable: parts, scenario, modelName: complete.length ? [...new Set(complete.map((x) => x.modelName))] : f.modelName } };
        return reply;
      }
    }
    if (/\b(in|as( a)?) (%|percent\w*)|\bpercent\w* (change|since)|\bchange in percent/i.test(t)) {
      const from = yearsIn(t).find((y) => y !== year) ?? "2020";
      const to = yearsIn(t).length > 1 ? yearsIn(t)[1] : from === year ? "2050" : year;
      const rows = await on({ variable: f.variable.slice(0, 1), region: f.region.slice(0, 1), scenario, modelName: f.modelName });
      const list = changes(rows, "modelName", from, to).sort((a, b) => a.value - b.value);
      const [all] = changes(rows, "variable", from, to);
      if (all) {
        const sign = (n: number) => `${n > 0 ? "+" : ""}${round(n)}%`;
        return over(`${upper(variableName(f.variable[0]))} in ${placeName(f.region[0])} ${verb(variableName(f.variable[0]), "changes", "change")} by ${sign(all.value)} between ${from} and ${to}${under}.`, list.length > 1 ? `By model: ${joined(list.slice(0, 8).map((x) => `${modelLabel(x.of)} ${sign(x.value)}`))} [1].` : `It comes from ${modelLabel(list[0].of)}, the one model with both years [1].`);
      }
    }
    if (before.scenarios.length === 2 && (f.scenario?.length ?? 0) >= 2 && /\b(gap|difference|differ|percent\w*|%)\b/i.test(t) && !candidatePaths(t).length && !placesIn(t).length && !/\bmodels?\b/i.test(t)) {
      const two = f.scenario!.slice(0, 2);
      const where = /\b(which|who)\b/i.test(t) && regions.length > 1 ? regions : f.region.slice(0, 1);
      const rows = await on({ variable: f.variable.slice(0, 1), region: where, scenario: two });
      const list = where.flatMap((region) => {
        const [x, y] = two.map((s) => levels(rows.filter((r) => r.scenario === s && placeName(r.region) === placeName(region)), "variable", year)[0]?.value);
        return x === undefined || y === undefined ? [] : [{ region, x, y, by: y - x }];
      }).sort((p, q) => Math.abs(q.by) - Math.abs(p.by));
      const unit = (rows[0]?.unit ?? "").replace(/\/yr\b/, " a year");
      // "$19 per tonne", as the other answers write it.
      const amount = (v: number) => (/^US\$\d*\/(t|tonne)\b/.test(unit) ? `$${round(v)} per tonne` : `${round(v)} ${unit}`);
      const [names] = [two.map((s) => lowerFirst(scenarioName(s)))];
      const name = lowerFirst(variableName(f.variable[0]));
      if (list.length > 1)
        return over(`${upper(placeName(list[0].region))} has the bigger gap in ${year}: ${amount(Math.abs(list[0].by))} between ${names[0]} and ${names[1]}.`, `${joined(list.slice(1).map((p) => `${upper(placeName(p.region))}: ${round(Math.abs(p.by))}`))} [1]. The measure is ${name}, the middle of the models in each scenario.`, { places: list.map((p) => placeOf(p.region)) });
      if (list.length === 1 && where.length === 1) {
        const [{ x, y, by }] = list;
        const both = `${upper(name)} in ${placeName(f.region[0])} in ${year}: ${amount(x)} under ${names[0]}, ${amount(y)} under ${names[1]} [1].`;
        return over(Math.abs(x) < 1e-9 ? `There is no percentage to give: it is zero under ${names[0]}, so the difference is ${amount(by)}.` : `${upper(names[1])} ${by < 0 ? "is" : "is"} ${round(Math.abs((by / x) * 100))}% ${by < 0 ? "lower" : "higher"} than ${names[0]} in ${year}: a difference of ${amount(Math.abs(by))}.`.replace(/(pledges|policies|targets) is/, "$1 are"), both);
      }
    }
    const several = regions.length > 1 ? "region" : variables.length > 1 ? "variable" : undefined;
    if (several && !(/\b(sectors?|sources?|fuels?|technolog\w+)\b/i.test(t) && variables.length < 4) && /\b(which|who|what)\b/i.test(t) && !/\b(models?|scenarios?|stud(y|ies))\b/i.test(t) && !candidatePaths(t).length && !placesIn(t).length) {
      const fast = /\b(fall\w*|drop\w*|cut\w*|declin\w+|shrink\w*|reduc\w+|grow\w*|ris\w+|increas\w+|chang\w+|improv\w+)\b/i.exec(t)?.[1];
      const most = /\b(biggest|largest|highest|most|lowest|smallest|least|higher|lower|bigger|larger|smaller)\b/i.exec(t)?.[1];
      const items = several === "region" ? regions : variables;
      if (fast || most) {
        const rows = await on({ ...(several === "region" ? { variable: f.variable, region: items } : { variable: items, region: f.region }), scenario });
        const change: Partial<Request> = several === "region" ? { ask: "compare", places: items.slice(0, 4).map(placeOf) } : { ask: "compare", topic: items.slice(0, 4).map(variableName).join(" and ") };
        if (fast) {
          const list = changes(rows, several, "2020", year).sort((a, b) => (/^(grow|ris|increas)/i.test(fast) ? b.value - a.value : a.value - b.value));
          if (list.length > 1) {
            const say1 = (x: (typeof list)[number], many = false) => (Math.abs(x.value) < 1 ? (many ? "hardly change" : "hardly changes") : `${x.value < 0 ? (many ? "fall" : "falls") : many ? "grow" : "grows"} by ${round(Math.abs(x.value))}%`);
            const subject = several === "region" ? `${lowerFirst(variableName(f.variable[0]))} in ` : "";
            return over(`${upper(subject + nameOf(several, list[0].of))} ${say1(list[0], verb(several === "region" ? variableName(f.variable[0]) : variableName(list[0].of), "", "many") === "many")} between 2020 and ${year}${under}, ${/^(grow|ris|increas)/i.test(fast) ? "the fastest growth" : "the largest cut"} of the ${count(list.length)}.`.replace("the largest cut", list[0].value < 0 ? "the largest cut" : "the least growth"), `${joined(list.slice(1).map((x) => `${upper(nameOf(several, x.of))} ${say1(x)}`))} [1].`, change);
          }
        }
        if (most) {
          const list = levels(rows, several, year).sort((a, b) => (/^(low|small|least)/i.test(most) ? a.value - b.value : b.value - a.value));
          const unit = rows[0]?.unit.replace(/\/yr\b/, " a year") ?? "";
          if (list.length > 1) return over(`${upper(nameOf(several, list[0].of))} is the ${/^(low|small|least)/i.test(most) ? "lowest" : "highest"} of the ${count(list.length)} in ${year}, at ${round(list[0].value)} ${unit}${under}.`, `${joined(list.slice(1).map((x) => `${upper(nameOf(several, x.of))}: ${round(x.value)}`))} [1]. Each figure is the median of the models that cover it.`, change);
        }
      }
    }
    // "Together", "both": the last two variables or places side by side.
    if (/^(show |put |plot )?(them |both |all )*(together|both|side by side|in one chart)$/i.test(t) && several) return data({ ...before, ask: "compare", ...(several === "region" ? { places: regions.slice(0, 4).map(placeOf) } : { topic: variables.slice(0, 4).map(variableName).join(" and ") }), by: "rules" });
    // "Onshore too", "compare with nuclear": another source or sector beside the one shown.
    const beside = /^(?:and )?(.{3,30}?) (?:too|as well|also)$/i.exec(t)?.[1] ?? /^(?:and |now |ok )?(?:compare(?: (?:it|this|that))?|how does (?:it|that|this) compare) (?:with|to) (.{3,30})$/i.exec(t)?.[1];
    const sourceWord = /\b(offshore|onshore|solar|wind|coal|gas|oil|nuclear|hydro|biomass|hydrogen|geothermal|industry|transport|buildings)\b/i;
    if (beside && sourceWord.test(beside) && !placesIn(beside).length && !modelsNamed(beside).length) {
      const topicNow = variableName(f.variable[0]);
      const first = before.topic.split(/ and /)[0];
      if (/ and /.test(before.topic) && sourceWord.test(first)) return data({ ...before, ask: "compare", topic: `${first} and ${first.replace(/\b(offshore|onshore) (?=wind)/i, "").replace(sourceWord, sourceWord.exec(beside)![1])}`, by: "rules" });
      const other = candidatePaths(beside).length && beside.split(/\s+/).length > 1 ? beside : (sourceWord.test(before.topic) ? before.topic : topicNow).replace(sourceWord, sourceWord.exec(beside)![1]).replace(/^(offshore|onshore) (?!wind)/i, "");
      return data({ ...before, ask: "compare", topic: `${before.topic || topicNow} and ${other}`, by: "rules" });
    }
    if (/\b(better|worse|improving|right (way|direction)|good news|bad news)\b/i.test(t) && /^(Emissions|Temperature)/.test(f.variable[0]) && t.split(/\s+/).length <= 9) {
      const rows = await on({ variable: f.variable.slice(0, 1), region: f.region.slice(0, 1), scenario });
      const [all] = changes(rows, "variable", "2020", "2050");
      const [a, b] = [levels(rows, "variable", "2020")[0], levels(rows, "variable", "2050")[0]];
      const down = all ? all.value < 0 : a && b ? b.value < a.value : undefined;
      if (down !== undefined) return over(`By this measure ${down ? "better" : "worse"}: ${lowerFirst(variableName(f.variable[0]))} in ${placeName(f.region[0])} ${verb(variableName(f.variable[0]), down ? "falls" : "rises", down ? "fall" : "rise")} between 2020 and 2050${under}.`, `The median goes from ${round(a!.value)} to ${round(b!.value)} ${rows[0].unit} [1]. Whether that is enough is a judgement the results do not make.`);
    }
    if (/\b(fair|unfair|enough|just)\b/i.test(t) && /^(is|are|isn'?t|and is|but is)\b/i.test(t) && t.split(/\s+/).length <= 7)
      return {
        ...(await over("The results give numbers; whether that is " + (/enough/i.test(t) ? "enough" : "fair") + " is a judgement they do not make.", regions.length > 1 || !/^Emissions/.test(f.variable[0]) ? "Figures per person, the change since 2020 and the scenarios with stronger policy are the usual ways to weigh it [1]." : "The change since 2020, figures per person and the scenarios with stronger policy are the usual ways to weigh it [1].")),
        followups: [say("Per person"), say("Which falls fastest?", regions.length > 1 ? "which one falls fastest" : "in percent since 2020"), say("Is there a tool about fair shares?", "Is there a tool about equity and fair shares?")],
      };
    if (/\bhow many (nuclear )?(reactors|power (plants|stations))\b/i.test(t) && /Nuclear/.test(f.variable[0])) {
      const rows = await on({ variable: f.variable.slice(0, 1), region: f.region.slice(0, 1), scenario, modelName: f.modelName });
      const [now] = levels(rows, "region", year);
      if (now && /^EJ/.test(rows[0].unit)) return over(`Roughly ${round((now.value * 277.778) / 8)} large reactors in ${year}, if each makes about 8 TWh a year.`, `The results do not count reactors. They give ${round(now.value)} EJ, which is ${round(now.value * 277.778)} TWh, for ${placeName(f.region[0])}${under} [1]; the 8 TWh is my assumption for a reactor of about 1 GW.`);
    }
    if (/^(and )?(when|by when|what year|in what year)( (is|was|does|will) (it|that|this))?$/i.test(t) && before.ask === "when" && lastSays().startsWith("None"))
      return { ...(await over(`The results show no year for it${under}.`, `${lastSays()} Scenarios that are built to reach net zero get there by their target year.`)), followups: [say("Which studies reach net zero?", "Studies about net zero"), say("Compare with NDC pledges", `Compare CO2 emissions in ${before.places[0] ?? "the world"} under current policies and NDC pledges`)] };
    // "Which scenario gets there", "which scenario cuts most": every scenario of the study, by where it ends.
    if (/\b(which|what) scenarios?\b.*\b(gets?|closest|lowest|highest|least|most|fastest|cuts?|falls?|reach\w*|best|worst|less|more|does|achieves?)\b/i.test(t) && !placesIn(t).length && !candidatePaths(t).length) {
      const all = await api.distinct("scenario", { workspace_code: f.workspace_code, variable: f.variable.slice(0, 1), region: f.region.slice(0, 1) }).catch(() => [] as string[]);
      const rows = all.length > 1 ? await on({ variable: f.variable.slice(0, 1), region: f.region.slice(0, 1), scenario: all }) : [];
      const up = /\b(highest|most(?! ambitious)|more|worst)\b/i.test(t) && !/\b(cuts?|falls?|reduc\w+)\b/i.test(t);
      const list = levels(rows.map((x) => ({ ...x, region: x.scenario })), "region", year).filter((x) => scenarioLabel(x.of)).sort((x, y) => (up ? y.value - x.value : x.value - y.value));
      if (list.length > 1) {
        const unit = rows[0].unit.replace(/\/yr\b/, " a year");
        const name = lowerFirst(variableName(f.variable[0]));
        const zero = /\b(gets? there|reach\w*|stops?)\b/i.test(t) && list[0].value > 0 ? "None gets to zero; the closest is" : up ? "The highest is" : "The lowest is";
        return over(`${zero} ${lowerFirst(scenarioName(list[0].of))}, with ${name} in ${placeName(f.region[0])} at ${round(list[0].value)} ${unit} in ${year}.`, `The others: ${joined(list.slice(1, 5).map((x) => `${lowerFirst(scenarioName(x.of))} ${round(x.value)}`))} [1]. Each figure is the middle of the models that ran that scenario.`, { ask: "compare", scenarios: list.slice(0, 3).map((x) => scenarioName(x.of)) });
      }
    }
    if (/\b(most |more )?(optimistic|pessimistic)\b/i.test(t) && /^(Emissions|Temperature|Price|Capital|Policy)/.test(f.variable[0])) return data({ ...before, ask: /pessim/i.test(t) ? "highest" : "lowest", years: [year], by: "rules" });
    if (regions.length > 2 && /^(now |ok |and |please )*compare (the |all )*(three|four|all|them|these|those|countries|regions|of them|\s)+$/i.test(t)) return data({ ...before, ask: "compare", places: regions.slice(0, 4).map(placeOf), years: kept, by: "rules" });
    const wanted = /^(?:and |so |what('?s| is) (?:that|it|this) |how (?:much|many) is (?:that|it) |convert (?:it|that|this)? ?(?:in)?to )*(?:in )?((?:million |billion |thousand )?(?:twh|gwh|mwh|mtoe|pj|gt|mt|hectares?|ha|square kilomet\w+|km2|km²|tonnes?|tons?|euros?|€|gigatonn\w*|megatonn\w*|terawatt[- ]hours?))$/i.exec(t)?.[2];
    if (wanted) {
      const rows = await on({ variable: f.variable.slice(0, 1), region: f.region.slice(0, 1), scenario, modelName: f.modelName });
      const [now] = levels(rows, "region", year);
      const other = now && convert(now.value, rows[0].unit, wanted);
      if (other) return over(`That is ${round(other.value)} ${other.unit} in ${year}${under}.`, `${upper(variableName(f.variable[0]))} in ${placeName(f.region[0])}: ${round(now.value)} ${rows[0].unit}, ${model(now.models)} [1].`);
      if (/euro|€/i.test(wanted)) return over("I can only give the published dollars: the results contain no exchange rate.", "Money in the results is in US dollars of a fixed year, which the note under the chart names [1].");
    }
    return undefined;
  }

  /** "Source?", "which scenario is that": where the last answer comes from. */
  function whence(t: string): Draftless | undefined {
    const asksModel = /^(and )?(which|what) models? (is|are|was) (that|this|it|these|those)( from)?$|^(from )?(which|what) models?$/i.test(t);
    if (!asksModel && !/^according to who(m)?$|^who says (this|that|so|it)$|^(and )?(under|in) (which|what) scenarios?$/i.test(t) && !/^((what('s| is|s)?|give me|show me|where is) )?((the|your|a|any) )?(sources?|references?|evidence|proof)( (for|of|please)\b.*)?$|^says who$|^who says( (so|that|this))?$|^(and )?where (does|do|did|is|are) (it|that|this|these|those|they|the numbers?|the data)( \w+)? from$|^(which|what) (study|scenarios?|dataset|data) (is|are|was|did) (that|this|it|these|they)( from)?$|^(which|what) (study|scenario) \w* ?(that|this|it)$/i.test(t)) return undefined;
    const reply = conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply;
    const sources = reply?.sources?.filter((s) => s.path ?? s.url) ?? [];
    const drafted = before?.act === "data" ? studyByCode(lastDraft?.filters.workspace_code?.[0]) : undefined;
    const f = reply?.kind === "result" ? reply.filters : drafted && sources[0]?.path === drafted.path ? lastDraft!.filters : undefined;
    const study = studyByCode(f?.workspace_code?.[0]);
    if (f && study) {
      const scenarios = (f.scenario ?? []).map(scenarioName);
      const models = (f.modelName ?? []).map(modelLabel);
      return {
        kind: "answer",
        headline: asksModel ? `${models.length === 1 ? "The numbers come from one model" : `The numbers come from ${models.length} models`}: ${joined(models.slice(0, 8))}.` : /scenario/i.test(t) ? `${scenarios.length === 1 ? "The scenario is" : "The scenarios are"} ${joined(scenarios)}.` : `The numbers come from the study “${study.title}”.`,
        text: `${asksModel || /scenario/i.test(t) ? `They belong to the study “${study.title}”. ` : `They are its published results for ${joined(scenarios.slice(0, 4))}. `}${models.length === 1 ? "The model is" : "The models are"} ${joined(models.slice(0, 8))} [1].`,
        sources: [{ n: 1, title: study.title, kind: "study", path: study.path }],
        blocks: [{ type: "cards", items: [studyToCard(study)] }],
        followups: [say("How do I cite it?", `How do I cite the study “${study.title}”?`), say("What did the study find?", `What did the study “${study.title}” find?`), say("Can I trust these numbers?")],
      };
    }
    if (!sources.length) return undefined;
    return { kind: "answer", headline: `That comes from ${joined(sources.slice(0, 3).map((s) => `“${s.title}”`))}.`, text: "Open it to read the whole passage.", sources, blocks: [], actions: sources[0].path ? [{ type: "navigate", label: "Open the page", path: sources[0].path }] : [], followups: sources[0].kind === "study" ? [say("How do I cite it?", `How do I cite the study “${sources[0].title}”?`), say("What did the study find?", `What did the study “${sources[0].title}” find?`)] : [] };
  }

  /** "Why?" and "what can be done?" after numbers: the parts that make the change, then what the studies say. */
  async function reasons(t: string): Promise<Draftless | undefined> {
    const kept = { last: conversation.last, draft: conversation.draft };
    const reply = await reasonsFor(t);
    // "Why?" is a side step: "what about Portugal" after it means the quantity it was asked about.
    if (reply && !placesIn(t).length) Object.assign(conversation, kept);
    return reply;
  }
  async function reasonsFor(t: string): Promise<Draftless | undefined> {
    const f = lastDraft?.filters;
    if (before?.act !== "data" || !f?.variable?.length || candidatePaths(t).length || modelsNamed(t).length || t.split(/\s+/).length > 9) return undefined;
    const why = /^(and |but |so |ok )*((why|wy)(?! not\b)|how come|what (causes|caused|drives|explains|is behind) (it|this|that))\b(?!.*\b(models?|differ|disagree|spread)\b)/i.test(t);
    const act = /^(and |but |so )*can (we|they|it) (still )?(stop|avoid|prevent|limit|change|slow)\b|\bwhat (can|could|should) (be done|we do|they do|help|governments do)\b|\bhow (can|could|do) (we|they|you) (fix|cut|reduce|stop|change|lower|solve)\b/i.test(t);
    if (!why && !act) return undefined;
    const [variable] = f.variable;
    if (act && !/^(Emissions\|CO2|Primary|Secondary|Final)/.test(variable)) {
      const reply = await data({ ...before, ask: "compare", years: [], scenarios: ["current policies", "NDC pledges"], by: "rules" });
      return reply.kind !== "result" ? undefined : { ...reply, headline: `What the results can show is the effect of policy: ${inside(reply.headline ?? "")}`, text: `${reply.text}\n\nThey do not list single measures for this.`, followups: [say(`Studies about ${before.topic}`), say("Which tools cover this?", `Is there a tool about ${before.topic}?`), say("Which model is highest in 2050?")] };
    }
    const parts = /^Emissions\|CO2/.test(variable) ? "CO2 emissions by sector" : /^(Primary Energy|Secondary Energy)/.test(variable) ? (/Electricity/.test(variable) ? "electricity mix by source" : "energy mix by source") : /^Final Energy/.test(variable) ? "final energy by sector" : undefined;
    const honest = (): Draftless | undefined => {
      const study = studyByCode(f.workspace_code?.[0]);
      if (!why || !study) return undefined;
      return { kind: "answer", headline: "The results show how it changes, not why.", text: `Each model reaches its numbers from what it assumes about policy, costs, growth and demand. The page of “${study.title}” describes what was assumed [1].`, sources: [studySource(study)], blocks: [{ type: "cards", items: [studyToCard(study)] }], followups: [say("Why do models give different results?"), say("What does policy change?", `Compare ${lowerFirst(variableName(variable))} in ${before.places[0] ?? "the world"} under current policies and NDC pledges`)] };
    };
    if (!parts) return t.split(/\s+/).length <= 4 ? honest() : undefined;
    const reply = await data(asked("data", parts, { ask: act ? "highest" : "compare", places: placesIn(t).length ? placesIn(t) : before.places, scenarios: before.scenarios }), { question: parts, as: parts });
    if (reply.kind !== "result") return undefined;
    // Parts of something else explain nothing: say what the results can and cannot tell.
    const root = (v: string) => v.split("|")[0];
    if (why && conversation.draft?.filters.variable?.length && !conversation.draft.filters.variable.some((v) => root(v) === root(variable))) return honest();
    if (why && conversation.draft?.filters.variable && conversation.draft.filters.variable.length > 1) {
      const all = oneUnit(await api.rows({ ...conversation.draft.filters, scenario: conversation.draft.filters.scenario?.slice(0, 1) })).rows;
      // Parts are only comparable inside models that report every one of them, as the table does.
      const wanted = new Set(all.map((r) => r.variable)).size;
      const full = all.filter((r) => new Set(all.filter((x) => x.modelName === r.modelName).map((x) => x.variable)).size === wanted);
      const rows = full.length ? full : all;
      const [then, now] = [levels(rows, "variable", "2020"), levels(rows, "variable", "2050")];
      const moved = then.flatMap((a) => { const b = now.find((x) => x.of === a.of); return b ? [{ of: a.of, by: b.value - a.value }] : []; }).sort((a, b) => Math.abs(b.by) - Math.abs(a.by));
      const [top, next] = moved;
      // Asked about one source: what moves with it says more than that it moves itself.
      const beside = moved.filter((x) => x.of !== variable);
      if (top && beside.length && moved.length > beside.length && Math.abs(beside[0].by) > 0) {
        const unit = rows[0].unit.replace(/\/yr\b/, " a year");
        const way = (x: { of: string; by: number }) => `${nameOf("variable", x.of)} ${x.by < 0 ? "falls" : "rises"} by ${round(Math.abs(x.by))} ${unit}`;
        return {
          ...reply,
          headline: `The results show what changes with it, not one cause: ${way(beside[0])} between 2020 and 2050.`,
          text: `${beside[1] ? `Next, ${way(beside[1])} [1]. ` : ""}These are medians of the models. The reasons lie in what each model assumes about policy, costs and demand.`,
          followups: [say("What does policy change?", `Compare ${lowerFirst(variableName(variable))} in ${before.places[0] ?? "the world"} under current policies and NDC pledges`), say("Why do models give different results?"), ...(reply.followups ?? []).slice(0, 1)],
        };
      }
      const sum = moved.reduce((n, x) => n + x.by, 0);
      const premise = sum > 0 && /\b(down|fall\w*|drop\w*|declin\w+|shrink\w*)\b/i.test(t) ? "It goes up, not down. " : sum < 0 && /\b(up|ris\w+|grow\w*|increas\w+)\b/i.test(t) ? "It goes down, not up. " : "";
      if (top && Math.abs(top.by) > 0)
        return {
          ...reply,
          headline: `${premise}Most of the change comes from ${nameOf("variable", top.of)}: ${top.by < 0 ? "down" : "up"} by ${round(Math.abs(top.by))} ${rows[0].unit.replace(/\/yr\b/, " a year")} between 2020 and 2050.`,
          text: `${next ? `Next is ${nameOf("variable", next.of)}, ${next.by < 0 ? "down" : "up"} by ${round(Math.abs(next.by))} [1]. ` : ""}These are medians of the models. The results show where it changes; the reasons lie in what each model assumes about policy, costs and demand.`,
          followups: [say("What do studies say about it?", `What do the studies say about cutting ${parts.replace(/ by .*/, "")}?`), say("Why do models give different results?"), ...(reply.followups ?? []).slice(0, 1)],
        };
    }
    return {
      ...reply,
      headline: act ? `The results show where most is left to cut: ${inside(reply.headline ?? "")}` : `The results show where the change happens, not one cause: ${inside(reply.headline ?? "")}`,
      text: `${reply.text}\n\nEach model reaches this in its own way, from what it assumes about policy, costs and demand.`,
      followups: [say("What do studies say about it?", `What do the studies say about cutting ${parts.replace(/ by .*/, "")}?`), say("Why do models give different results?"), ...(reply.followups ?? []).slice(0, 1)],
    };
  }

  const scenarioTalk = () => /scenario|current polic|ndc|pledge/i.test(`${before?.topic ?? ""} ${conversation.messages.filter((m) => m.role === "user").slice(-3).map((m) => m.text).join(" ")}`);
  /** "Emissions per person in the US", asked outright: the totals, then the sum. */
  async function perPersonAsked(t: string): Promise<Draftless | undefined> {
    const what = t.replace(/\b(show( me)?|what (is|are)|per (person|head|capita|inhabitant))\b/gi, " ").replace(/\s+/g, " ").trim();
    if (!/\bper (person|head|capita|inhabitant)\b/i.test(t) || !candidatePaths(what).length || (before?.act === "data" && !placesIn(t).length && /^(and )?(emissions? )?per /i.test(t))) return undefined;
    const { scenarios, models } = byRules(t);
    const europe = /\b(eu|europe\w*|member states?)\b/i.test(t);
    const least = leastWord.test(t);
    // "Which country has the most per person": every country counts, not the largest ones.
    const ranking = /\b(countr(y|ies)|nations?|member states?|who)\b/i.test(t) && (least || topWord.test(t)) && placesIn(t).every((p) => /^(world|eu)$/i.test(p));
    const places = ranking ? ["World"] : placesIn(t);
    const subject = ranking ? what.replace(topWord, " ").replace(leastWord, " ").replace(/\b(which|who|countr(y|ies)|nations?|member states?|has|have|in|of|the|eu|europe\w*|world)\b/gi, " ").replace(/\s+/g, " ").trim() : what;
    const totals = (at: string[], years: string[]) => data(asked("data", subject, { ask: at.length > 1 ? "compare" : "trend", places: at, scenarios, models, years }), { question: subject, as: subject });
    let reply = await totals(places.length ? places : ["World"], []);
    const f = conversation.draft?.filters;
    if (reply.kind !== "result" || !f?.variable || !f.region) return reply;
    const variable = f.variable.slice(0, 1);
    const scenario = f.scenario?.slice(0, 1);
    const region = ranking ? (await api.distinct("region", { workspace_code: f.workspace_code, variable })).filter((r) => isCountryCode(r) && (!europe || europeanUnion.has(r))) : f.region;
    const [read, people] = await Promise.all([api.rows({ workspace_code: f.workspace_code, variable, region, scenario, ...(models.length ? { modelName: f.modelName } : {}) }), api.rows({ workspace_code: f.workspace_code, region, variable: ["Population"] })]);
    const { rows } = oneUnit(read);
    const name = variableName(variable[0]);
    if (rows[0] && !perHeadUnit(rows[0].unit)) return { ...reply, headline: /^Population/.test(variable[0]) ? "Population is itself the number of people, so there is no figure per person." : `${upper(name)} is not a total, so there is no figure per person.`, text: `${reply.headline} ${reply.text}` };
    const { year, note } = nearestYear(rows, yearsIn(t)[0] ?? "2050");
    const [sum, now] = [year, "2020"].map((y) => perHead(rows, people, region, y));
    if (!sum) return { ...reply, headline: "This study has no population for that place, so I cannot give a figure per person.", text: `${reply.headline} ${reply.text}` };
    const { list, few } = ranking ? rankHeads(sum.figures, least) : { list: [...sum.figures].sort((a, b) => b.value - a.value), few: [] };
    const first = list[0];
    const under = scenario?.[0] ? ` under ${lowerFirst(scenarioName(scenario[0]))}` : "";
    const only = models.length ? `, according to ${joined(models)}` : "";
    const method = `I divide the published total by the published population, model by model${Math.max(...list.map((x) => x.models)) > 1 ? ", and take the median" : ""} [1].`;
    if (ranking && list.length > 1) {
      const shown = list.slice(0, 6);
      reply = await totals(shown.map((x) => regionLabel(x.of)), [year]);
      return {
        ...reply,
        headline: `${upper(placeName(first.of))} has the ${least ? "lowest" : "highest"} ${lowerFirst(name)} per person of ${list.length} countries in ${year}: ${round(first.value)} ${sum.unit}${under}${only}.`,
        text: `${note}Next: ${joined(shown.slice(1).map((x) => `${placeName(x.of)} ${round(x.value)}`))}.${few.length ? ` ${upper(joined(few.slice(0, 3).map((x) => `${placeName(x.of)} (${round(x.value)})`)))} would rank first, but fewer models report ${few.length === 1 ? "it" : "them"}.` : ""} ${method} Only countries with both figures are ranked. The chart shows the totals.`,
        blocks: [{ type: "table", title: `${upper(name)} per person, ${year}`, columns: [{ label: "Country" }, { label: `${sum.unit} per person`, numeric: true }, { label: "Models", numeric: true }], rows: shown.map((x) => [regionLabel(x.of), round(x.value), String(x.models)]) }, ...(reply.blocks ?? [])],
      };
    }
    const early = now?.figures.find((x) => x.of === first.of);
    return {
      ...reply,
      headline: `Per person, ${lowerFirst(name)} in ${placeName(first.of)} ${comes(name)} to ${round(first.value)} ${sum.unit} in ${year}${under}${only}${list.length > 1 ? `, against ${joined(list.slice(1).map((x) => `${round(x.value)} in ${placeName(x.of)}`))}` : ""}.`,
      text: `${note}${early && year !== "2020" ? `In 2020 it was ${round(early.value)}${list.length > 1 ? ` in ${placeName(first.of)}` : ""}. ` : ""}${method} The chart shows the totals.`,
    };
  }

  /**
   * What no rule knows, asked about the last answer: the model reads what is on the screen, the reply,
   * its table and the numbers behind it, and answers from that alone, checked like any written answer.
   */
  async function fromScreen(): Promise<Draftless | undefined> {
    const shown = conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply;
    const asked = conversation.messages.filter((m) => m.role === "user").at(-1)?.text ?? "";
    if (!tools.write || !shown?.headline || shown.kind === "help" || shown.kind === "error" || text.split(/\s+/).length > 16) return undefined;
    const f = lastDraft?.filters;
    const numbers = shown.kind === "result" && f?.variable && f.region;
    const study = studyByCode(numbers ? f.workspace_code?.[0] : last?.study);
    const source = shown.sources?.[0];
    const base = { kind: source?.kind === "glossary" ? "page" : (source?.kind ?? "page"), path: study?.path ?? source?.path, study: study?.code } as const;
    const title = study?.title ?? source?.title ?? "The last answer";
    const passages: Passage[] = [{ ...base, id: "screen", title, heading: `the answer to “${excerpt(asked, 16)}”`, text: `${shown.headline} ${shown.text.replace(/\s*\[\d+\]/g, "")}` } as Passage];
    if (numbers) {
      const rows = oneUnit(await api.rows({ ...f, scenario: f.scenario?.slice(0, 1) })).rows;
      const by = f.region!.length > 1 ? "region" : "variable";
      const unit = (rows[0]?.unit ?? "").replace(/\/yr\b/, " per year");
      // The year the answer was about, not always 2050.
      const year = lastDraft!.years?.length === 1 ? lastDraft!.years[0] : (/\b(20[2-9]\d|2100)\b/.exec(shown.headline)?.[1] ?? "2050");
      const years = [...new Set(["2020", "2025", "2030", "2040", "2050", year])].sort();
      const until = year > "2020" ? year : "2050";
      const several = (f.region!.length > 1 ? f.region! : f.variable!).length > 1;
      const models = [...new Set(rows.map((r) => modelLabel(r.modelName)))];
      const lines = [...new Set(rows.map((r) => r[by]))].slice(0, several ? 6 : 1).map((of) => `${nameOf(by, of)}: ${years.flatMap((y) => { const v = levels(rows, by, y).find((x) => x.of === of)?.value; return v === undefined ? [] : [`${y} ${round(v)}`]; }).join(", ")}.`);
      const change = several ? undefined : changes(rows, by, "2020", until)[0]?.value;
      const facts = `Unit: ${unit || "none"}${/per year/.test(unit) ? " (an amount each year, not a total over the years)" : ""}. ${models.length === 1 ? "The model is" : "The models are"} ${joined(models.slice(0, 8))}.${change === undefined ? "" : ` From 2020 to ${until} it ${change < 0 ? "goes down (falls)" : "goes up (rises)"} by ${round(Math.abs(change))}%.`}`;
      const each = several || models.length < 2 ? "" : ` By model in ${year}: ${levels(rows.map((r) => ({ ...r, region: modelLabel(r.modelName) })), "region", year).sort((x, y) => y.value - x.value).map((x) => `${x.of} ${round(x.value)}`).join(", ")}.`;
      passages.push({ ...passages[0], id: "path", heading: `middle value of the models${f.scenario?.[0] ? `, ${scenarioName(f.scenario[0])}` : ""}`, text: `${lines.join(" ")} ${facts}${each}` });
    }
    const table = shown.blocks?.find((b) => b.type === "table");
    if (table?.type === "table") passages.push({ ...passages[0], id: "table", heading: "table", text: table.rows.slice(0, 9).map((r) => `${r.map((v, i) => (i && table.columns[i]?.label ? `${table.columns[i].label} ${v}` : v)).join(", ")}.`).join(" ") });
    const cards = shown.blocks?.flatMap((b) => (b.type === "cards" ? b.items : [])) ?? [];
    if (!table && cards.length) passages.push({ ...passages[0], id: "cards", heading: "the list", text: cards.slice(0, 5).map((c, i) => `${i + 1}. ${c.title}: ${excerpt(c.summary ?? "", 14)}`).join(" ") });
    status("Reading the last answer again");
    const written = await writeAnswer(text, passages, tools.write, trace, undefined, "never");
    if (!written || written.headline === shown.headline) return undefined;
    return { kind: "answer", ...written, sources: written.sources.slice(0, 1).map((s) => ({ ...s, title })), text: written.text.replace(/\s*\[[2-9]\]/g, " [1]"), blocks: [], followups: shown.followups?.filter((x) => x.text.toLowerCase() !== text.toLowerCase()).slice(0, 3) };
  }

  /** Short things people say next, answered from what the last answer was about. */
  async function moves(t: string): Promise<Draftless | undefined> {
    const words = t.split(/\s+/).length;
    // "The second one" after a list is now a title in quotes: open it.
    const picked = /^(?:tell me (?:more )?about |explain |what about |show me |open )?the study “(.+)”$/i.exec(t)?.[1];
    const pick = picked && studies.find((s) => s.title.toLowerCase() === picked.toLowerCase());
    if (pick) return aboutStudy(asked("study", ""), pick.code);
    const listing = conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply;
    // "The covid one" after a list of studies.
    const oneOf = listing?.kind === "studies" ? /^(?:show me |open |what about |tell me about |no )?(?:the )?(.{3,40}?) (?:one|study)$/i.exec(t)?.[1] : undefined;
    if (oneOf && !/^(first|second|third|last|other|another|new\w*|latest|next|which|that|this|any|same|best|main)$/.test(oneOf)) {
      const wanted = oneOf.match(/\p{L}{3,}/gu) ?? [];
      const fits = (listing!.blocks ?? []).flatMap((b) => (b.type === "cards" ? b.items : [])).filter((c) => c.kind === "study" && wanted.length && wanted.every((w) => `${c.title} ${c.summary ?? ""}`.toLowerCase().includes(w.slice(0, 6))));
      const code = fits.length ? studies.find((s) => s.title === (fits.find((c) => wanted.every((w) => c.title.toLowerCase().includes(w.slice(0, 6)))) ?? fits[0]).title)?.code : undefined;
      const study = studyByCode(code);
      const brief = code ? studyBrief(code) : undefined;
      if (study) {
        remember(asked("study"), { study: study.code });
        return { kind: "answer", headline: `“${study.title}”: ${lowerFirst(study.summary.replace(/\.$/, ""))}.`, text: brief?.findings[0] ? `It found: ${excerpt(brief.findings[0].text, 45)} [1]` : "Its page has the results [1].", sources: [studySource(study)], blocks: [{ type: "cards", items: [studyToCard(study)] }], actions: [{ type: "navigate", label: "Open the study", path: study.path }], followups: nextFor(asked("study"), { study: study.code }) };
      }
    }
    // "In English please": the assistant already writes it; the same answer again, not a new one.
    if (/^((say|write|answer)( it| that)? )?(in )?english( please)?$/.test(t) && listing?.headline)
      return { ...listing, headline: `In English: ${inside(listing.headline)}` } as Draftless;
    if (words > 9 || candidatePaths(t).length) return undefined;
    const sheet = before?.act === "model" && last?.model && before.models.length < 2 ? modelSheet(last.model) : undefined;
    if (sheet) {
      const id = last!.model!;
      const own = { sources: [{ n: 1, title: sheet.name, kind: "model" as const, path: sheet.path }], actions: [{ type: "navigate" as const, label: "Open model page", path: sheet.path }] };
      const next = [say(`What does ${sheet.name} cover?`), say(`Which studies use ${sheet.name}?`), say("Compare it with another", `Compare ${sheet.name} and ${/gcam/i.test(sheet.name) ? "TIAM" : "GCAM"}`)];
      const keep = <X,>(x: X) => (remember(asked("model", "", { models: [sheet.name] }), { model: id }), x);
      const fact = (label: RegExp) => sheet.facts.find((f) => label.test(f.label))?.value;
      if (/^(how does (it|this|that|the model) work|explain( it| this)?( simply| again)?|(in )?simple(r|st)?( words| terms| please)?|simpler please|what does (it|that) mean|in plain (words|english))$/.test(t)) {
        return keep(simply(id));
      }
      if (/\b(weakness\w*|limits?|limitations?|not good at|bad at|shortcomings?|downsides?|drawbacks?)\b/.test(t))
        return keep({ kind: "answer", headline: sheet.lacks.length ? `${sheet.name} does not cover ${joined(sheet.lacks.slice(0, 4).map(lowerFirst))}.` : `The page of ${sheet.name} lists nothing it leaves out.`, text: "This is what its team documented as not covered [1]. Like every model it simplifies, so its results depend on its assumptions; compare it with another kind of model before you rely on one number.", ...own, blocks: [], followups: next });
      if (/\b(is (it|this|that) (any )?(good|reliable|accurate|trustworthy|useful)|can i trust (it|this)|how good)\b/.test(t))
        return keep({ kind: "answer", headline: `${sheet.name} is ${sheet.studies.length ? `used in ${plural(sheet.studies.length, "study", "studies")} on IAM PARIS` : "documented here"}, but no model is good for everything.`, text: `${sheet.covers.length ? `It documents ${joined(sheet.covers.slice(0, 4).map(lowerFirst))}${sheet.lacks.length ? ` and leaves out ${joined(sheet.lacks.slice(0, 2).map(lowerFirst))}` : ""} [1]. ` : ""}The best test is whether other models agree with it on your question.`, ...own, blocks: [], followups: [say("Do models agree on the EU?", "Do models agree on CO2 emissions in the EU?"), ...next.slice(1)] });
      if (/\b(run|use|install|download|try) (it|this|the model)\b(?<!stud(y|ies) use it)|\bopen[- ]?source\b|\b(source )?code\b|\blicen[cs]e\b/.test(t)) {
        const access = fact(/licen|access|code|open|availab/i);
        return keep({ kind: "answer", headline: access ? `${sheet.name}: ${lowerFirst(excerpt(access, 24))}` : `IAM PARIS shows results from ${sheet.name} but does not run it, and its page does not state a licence.`, text: `${sheet.institute ? `Its developer, ${sheet.institute}, can tell you how to get it` : "Its developers can tell you how to get it"} [1]. Its published results can be charted here without running anything.`, ...own, blocks: [], followups: [say("Show its results", `CO2 emissions in the EU from ${sheet.name.split(/[\s_-]/)[0]}`), ...next.slice(1)] });
      }
      if (/\b(other|similar|another|more) models?\b|\bmodels? like (it|this|that)\b/.test(t) && sheet.type) {
        const alike = modelIndex().filter((m) => m.type === sheet.type && m.name !== sheet.name).sort((a, b) => usualModels.indexOf(b.name) - usualModels.indexOf(a.name));
        if (alike.length)
          return keep({ kind: "answer", headline: `${joined(alike.slice(0, 3).map((m) => m.name.replace(/_/g, "-")))} ${alike.length === 1 ? "is" : "are"} the same kind of model as ${sheet.name}: ${lowerFirst(sheet.type)}.`, text: "The same kind does not mean the same results: regions, sectors and assumptions differ [1].", ...own, blocks: [{ type: "cards", items: alike.slice(0, 6).flatMap((m) => modelToCard(m.id) ?? []), more: { label: "All models", path: "/models" } }], followups: [say(`Compare with ${alike[0].name}`, `Compare ${sheet.name} and ${alike[0].name}`), ...next.slice(0, 2)] });
      }
      const there = placesIn(t);
      if ((there.length && words <= 4) || /^(show( me)? )?(its|the|some) (results|numbers|data)$|^numbers$/.test(t))
        return data(asked("data", "CO2 emissions", { ask: "trend", places: there.length ? there : ["World"], models: [sheet.name] }));
    }
    const listed = listing;
    if (listed?.kind === "studies") {
      const cards = listed.blocks?.flatMap((b) => (b.type === "cards" ? b.items.filter((c) => c.kind === "study") : [])) ?? [];
      const found = cards.flatMap((c) => studies.find((s) => s.title === c.title) ?? []);
      const back = { kind: "studies" as const, sources: found.slice(0, 4).map((s, i) => ({ ...studySource(s), n: i + 1 })) };
      if (found.length) {
        if (/\b(new(er|est)?|latest|most recent|recent ones?)\b/.test(t)) {
          const dated = found.map((s) => ({ s, at: studyBrief(s.code)?.updated ?? "" })).sort((a, b) => b.at.localeCompare(a.at));
          return { ...back, headline: dated[0].at ? `“${dated[0].s.title}” was updated last${dated.length > 1 ? " of these" : ""}.` : "The site does not date these studies.", text: "The order goes by when each page last changed, which is not always when the work was published.", blocks: [{ type: "cards", items: dated.map((d) => studyToCard(d.s)) }], followups: [say("What did it find?", `What did the study “${dated[0].s.title}” find?`), say("Show all studies", "Which studies are on IAM PARIS?")] };
        }
        if (/\bwhich models\b|\bmodels (do|did|are)\b/.test(t)) {
          const rows = found.slice(0, 5).map((s) => [s.title, joined([...new Set((studyBrief(s.code)?.models ?? []).map(modelLabel))].slice(0, 6)) || `${plural(s.models, "model")}`]);
          return { ...back, headline: found.length === 1 ? `“${found[0].title}” uses ${rows[0][1]}.` : `The ${plural(found.length, "study", "studies")} use different sets of models.`, text: "Each study page lists what every model contributed [1].", blocks: [{ type: "table", columns: [{ label: "Study" }, { label: "Models" }], rows }], followups: [say("Why do models give different results?"), say("What did the first one find?", `What did the study “${found[0].title}” find?`)] };
        }
        if (/^(are|is) there (any )?(more|others?)|^(more|others?|any more|show more|what else)$/.test(t))
          return { ...back, headline: found.length === 1 ? "That is the only one on this subject." : `Those ${found.length} are all there is on this subject.`, text: `IAM PARIS has ${studies.length} studies in all. The Results page filters them by sector, region and project.`, blocks: [], actions: [{ type: "navigate", label: "Open the Results page", path: "/results" }], followups: [say("Show all studies", "Which studies are on IAM PARIS?"), say("Is there a tool on it?", `Is there a tool about ${before?.topic || "this"}?`)] };
      }
    }
    if (listed?.kind === "answer" && before?.act === "model" && !sheet) {
      const about = /^(?:what about|how about|and|for) (?:the )?(.+)$/.exec(t)?.[1] ?? (/^(transport|industry|buildings|agriculture|land use)$/.test(t) ? t : undefined);
      if (/^how many( are there| models)?/.test(t)) {
        const n = /\d+/.exec(listed.headline ?? "")?.[0];
        return { kind: "answer", headline: n ? `${n}, out of the ${modelIndex().length} models IAM PARIS documents.` : `IAM PARIS documents ${modelIndex().length} models.`, text: "The Models page filters them by sector, region, policy and goal.", blocks: [], actions: [{ type: "navigate", label: "Open the Models page", path: "/models" }], followups: [say("Compare GCAM and TIAM"), say("Why do models give different results?")] };
      }
      if (about && !placesIn(about).length) return listModels(asked("model", about));
      if (placesIn(t).length) {
        const reply = await modelsFor(placesIn(t)[0]);
        if (reply) return reply;
      }
    }
    if (before?.act === "tool") {
      const cards = conversation.messages.slice(-4).flatMap((m) => m.reply?.blocks?.flatMap((b) => (b.type === "cards" ? b.items : [])) ?? []).filter((c) => c.path?.startsWith("/application_library/"));
      if (/^(open|show|start|launch|go to)( me)? (it|that|this|one)$|^open$/.test(t) && cards[0]?.path)
        return { kind: "navigation", headline: `This opens ${cards[0].title}.`, text: "Its page in the app library describes it and links to the tool itself.", actions: [{ type: "navigate", label: "Open the tool's page", path: cards[0].path }], followups: [say("Show me another", "another one"), say("Studies on the same subject", `Studies about ${before.topic}`)] };
      if (/\b(numbers|results|data) instead\b/.test(t)) return data(asked("data", "CO2 emissions", { ask: "compare", places: ["World"], scenarios: ["current policies", "NDC pledges"] }));
    }
    const study = before?.act !== "data" && before?.act !== "model" && before?.act !== "studies" ? studyByCode(last?.study ?? here.study) : undefined;
    // "And the models?", "what variables does it have", "the scenarios?"
    const part = /^(?:(?:what|which) (?:are )?)?(?:about )?(?:the |its |their )?(models?|scenarios?|variables?|indicators?|regions?|countries)(?: (?:does|do|did|are|is) (?:it|they|this|the study)(?: \w+)?| in it| used)?$/.exec(t)?.[1];
    if (study && part && !here.model) {
      const inside = await contents(study.code, asked("study"), part);
      if (inside) return inside;
    }
    if (study) {
      const brief = studyBrief(study.code);
      const own = { sources: [studySource(study)], actions: [{ type: "navigate" as const, label: "Open the study", path: study.path }] };
      const ask = brief?.questions ?? [];
      const more = [...ask.slice(0, 2).map((q) => say(excerpt(q.text, 9), q.text)), say("Which models did it use?", `Which models are in the study “${study.title}”?`)];
      if (/\b(when|what year|how old|date)\b.*\b(published|made|done|written|updated|study|it)\b/.test(t) && !/\breach|peak\b/.test(t))
        return { kind: "answer", headline: `The page of “${study.title}” ${brief?.updated ? `was last updated in ${String(brief.updated).slice(0, 4)}` : "gives no publication date"}.`, text: `${brief?.citation ? `Its publication is cited as: ${excerpt(brief.citation, 40)} [1]` : "Its project page and publications say when the work was done [1]."}`, ...own, blocks: [], followups: [say("How do I cite it?", `How do I cite the study “${study.title}”?`), ...more.slice(0, 2)] };
      if (/^(why|how come|why is that|how so)$/.test(t))
        return { kind: "answer", headline: "The reasons lie in the models it used and the policies it assumed.", text: `“${study.title}” compares ${plural(study.models, "model")}. ${brief?.findings[1] ? `It also found: ${excerpt(brief.findings[1].text, 40)} [1]` : "Its page explains how the scenarios were built [1]."}`, ...own, blocks: ask.length ? [{ type: "list", title: "Questions the study answers", items: ask.slice(0, 5).map((q) => q.text) }] : [], followups: more };
      if (/\b(main|key|central) (message|point|finding|takeaway|conclusion)s?\b|^(bottom line|in one sentence|in short|tl;?dr)$|\btake ?away\b/.test(t) && brief?.findings.length)
        return { kind: "answer", headline: excerpt(brief.findings[0].text, 34), text: `${brief.findings[1] ? `${excerpt(brief.findings[1].text, 40)} [1]` : `This is the first finding on the page of “${study.title}” [1].`}`, ...own, blocks: [], followups: more };
    }
    if (/^(what do you have|what have you got|what is there|what can you (tell|show) me)( then| instead)?$/.test(t))
      return { kind: "answer", headline: "Emissions, energy use, power by source, prices and GDP, for the world, the EU and many countries.", text: "Studies add what those numbers mean, and the library has tools and maps for local detail.", sources: [{ n: 1, kind: "page", title: "Results", path: "/results" }], blocks: [], followups: [...(before?.places[0] ? [say(`Emissions in ${before.places[0]}`, `CO2 emissions in ${before.places[0]}`), say(`Electricity in ${before.places[0]}`, `Electricity generation in ${before.places[0]}`)] : [say("CO2 emissions in the EU"), say("Solar power worldwide")]), say("Which studies are there?", "Which studies are on IAM PARIS?")] };
    if (/^why not$/.test(t) && listed && listed.kind !== "result" && /\b(no|not|none|only)\b/i.test(listed.headline ?? ""))
      return { kind: "answer", headline: "The site publishes only what its studies reported, and none reported that.", text: "Models work at the level of sectors and large regions, so single technologies and small countries are often left out. A tool in the library may have the detail.", sources: [{ n: 1, kind: "page", title: "Results", path: "/results" }], blocks: [], followups: [say("What do you have then?"), say("Is there a tool for it?", `Is there a tool about ${before?.topic || "this"}?`), say("How do I contact the team?")] };
    if (/\bi('?m| am) an? (journalist|reporter)\b/.test(t))
      return { kind: "answer", headline: "For a story, start with a finding you can quote and check it across models.", text: "Every answer names its study, so you can cite it. A range across models is safer to report than one number.", sources: [{ n: 1, kind: "page", title: "Results", path: "/results" }], blocks: [{ type: "cards", items: ["world-headed", "eu-headed"].flatMap((c) => studyByCode(c) ?? []).map((s) => studyToCard(s)) }], followups: [say("Is the world on track?", "Will the world stay below 2 degrees under current policies?"), say("Who emits most?", "Which countries emit the most CO2 in 2030?"), say("Can I quote these numbers?", "Can I trust these numbers?")] };
    if (/^(show me |tell me )?something (interesting|surprising|cool|fun)$|^surprise me$/.test(t))
      return data(asked("data", "Solar electricity", { ask: "compare", places: ["China", "India", "European Union"] }), { question: "Compare solar electricity in China, India and the EU" });
    if (/^(show|give) me (what )?(they|the models) (say|show|think) about\b/.test(t) && placesIn(t).length)
      return data(asked("data", "CO2 emissions", { ask: "trend", places: placesIn(t) }));
    if (/^who (uses|use) (them|it|these|iams?|models)$/.test(t))
      return { kind: "answer", headline: "Governments, the European Commission, the IPCC and research groups use them to compare climate policies.", text: "On IAM PARIS, research projects ran them with stakeholders' questions; each study page says who asked.", sources: [{ n: 1, kind: "page", title: "Results", path: "/results" }], blocks: [], followups: [say("Which projects are behind this?", "Which projects are part of IAM PARIS?"), say("Which models are there?", "Which models are on IAM PARIS?")] };
    // After numbers.
    if (before?.act === "data" && lastDraft?.filters.variable?.length) {
      const f = lastDraft.filters;
      const without = /^(?:without|except|leave out|excluding|drop|remove) (.+)$/.exec(t)?.[1];
      const out = without ? modelsNamed(without) : [];
      if (out.length) {
        const others = async (of: typeof f) => { const all = [...new Set((await api.rows(of)).map((r) => r.modelName))]; return { all, kept: all.filter((m) => !out.some((o) => modelLabel(m).toLowerCase().startsWith(o.toLowerCase().split(/[\s_-]/)[0]))) }; };
        let { all, kept } = await others(f);
        // "Only GCAM", then "without GCAM": the other models of the study.
        if (!kept.length) ({ all, kept } = await others({ ...f, modelName: undefined }));
        if (kept.length === all.length) return { kind: "answer", headline: `${joined(out)} ${out.length === 1 ? "is" : "are"} not in these results.`, text: `They come from ${joined([...new Set(all.map(modelLabel))])}.`, sources: [], blocks: [], followups: [say("Do the models agree?"), say("Which model is highest?")] };
        if (kept.length) {
          const reply = await data({ ...before, models: kept.map(modelLabel), by: "rules", confidence: 1 });
          return reply.kind === "result" ? { ...reply, headline: `Without ${joined(out)}, ${inside(reply.headline ?? "")}` } : reply;
        }
      }
      if (/^(show|give|make|put|can i (see|have))\b.*\b(table|bar chart|line chart|bars|lines|chart|graph|csv|spreadsheet|the numbers|the figures|the values|the data)$|^(as )?(a )?(table|bar chart|line chart|chart)$/.test(t) || /^make it a (table|bar chart|line chart|chart)$/.test(t)) {
        const reply = await data({ ...before, by: "rules", confidence: 1 }, { question: before.topic });
        const table = /table|csv|spreadsheet|numbers|figures|values|data/.test(t);
        if (reply.kind === "result") return { ...reply, headline: table ? "Here are the same results, with the numbers in the table." : `Here are the same results; ${/bar/.test(t) ? "the bar chart is one click away in" : "you can change the chart in"} the Studio.`, text: `${reply.headline} ${table ? "Download saves them as a spreadsheet file." : ""}`.trim() };
      }
      if (/^(tell me more|more|go on|continue|what else|anything else|more details?|explain more)$/.test(t) && f.region?.length === 1) {
        const reply = await data({ ...before, ask: "compare", scenarios: ["current policies", "NDC pledges"], by: "rules", confidence: 1 }, { question: before.topic });
        if (reply.kind === "result" && reply.headline !== listed?.headline) return { ...reply, headline: `More on this: ${inside(reply.headline ?? "")}` };
      }
      if (/^(is|are|how) (it|that|this|they|these|those) (certain|sure|reliable|definite)$|^how (sure|certain|confident|reliable)( are (you|they|these|we))?( about (that|this|it))?$/.test(t)) {
        const rows = oneUnit(await api.rows({ ...f, scenario: f.scenario?.slice(0, 1) })).rows;
        const by = [...new Set(rows.map((r) => modelLabel(r.modelName)))];
        const year = lastDraft.years?.length === 1 ? lastDraft.years[0] : "2050";
        const vs = rows.filter((r) => r.region === f.region?.[0] && r.variable === f.variable?.[0]).map((r) => r.years[year]).filter((v): v is number => typeof v === "number").sort((a, b) => a - b);
        const wide = vs.length > 1 && vs[0] > 0 ? vs.at(-1)! / vs[0] : undefined;
        const where = f.region!.length > 1 ? ` for ${placeName(f.region![0])}` : "";
        return { kind: "answer", headline: vs.length === 1 || by.length < 2 ? `Not very: these numbers rest on one model${where}.` : wide === undefined ? `${upper(plural(by.length, "model"))} stand behind this, and they do not all agree.` : wide < 1.3 ? `Fairly sure: ${vs.length} models end close together${where}.` : `Only roughly: ${vs.length} models run from ${round(vs[0])} to ${round(vs.at(-1)!)} ${(rows[0]?.unit ?? "").replace(/\/yr\b/, " a year")}${where} in ${year}.`, text: "The numbers are copied exactly from the published results. What is uncertain is the future: they are projections under stated assumptions, not forecasts.", sources: studyByCode(f.workspace_code?.[0]) ? [studySource(studyByCode(f.workspace_code?.[0])!)] : [], blocks: [], followups: [say("Which model is highest?"), say("Why do models give different results?"), say("What if countries keep their pledges?", `${before.topic} in ${before.places[0] ?? "the world"} under NDC pledges`)] };
      }
      if (f.region && f.region.length > 1 && /\b(together|combined|in total|altogether|the sum)\b/.test(t) && /\b(how much|what|sum|total|is)\b/.test(t)) {
        const rows = oneUnit(await api.rows({ ...f, variable: f.variable!.slice(0, 1), scenario: f.scenario?.slice(0, 1) })).rows;
        const year = lastDraft.years?.length === 1 ? lastDraft.years[0] : "2050";
        const parts = levels(rows, "region", year);
        const source = studyByCode(f.workspace_code?.[0]);
        const no = (headline: string, body: string): Draftless => ({ kind: "answer", headline, text: body, sources: source ? [studySource(source)] : [], blocks: [], followups: [say("What is the difference?", "what is the difference"), say("Do the models agree?")] });
        const unit = rows[0]?.unit.replace(/\/yr\b/, " a year") ?? "";
        const each = joined(parts.map((p) => `${round(p.value)} for ${placeName(p.of)}`));
        if (parts.length > 1 && !canAdd(f.variable![0], unit)) return no(`${upper(variableName(f.variable![0]))} cannot be added up across places.`, `Each place has its own: ${each}, in ${unit} in ${year} [1].`);
        const whole = wholeOf(parts.map((p) => p.of));
        if (whole) return no(`${upper(placeName(whole))} already includes ${joined(parts.filter((p) => p.of !== whole).map((p) => placeName(p.of)))}: ${round(parts.find((p) => p.of === whole)!.value)} ${unit} in ${year} in all.`, `Adding them would count the same tonnes, energy or money twice. The figures are ${each}, medians of the models [1].`.replace("tonnes, energy or money", /^mt|^gt/i.test(unit) ? "tonnes" : /^ej/i.test(unit) ? "energy" : "amounts"));
        if (parts.length > 1)
          return { kind: "answer", headline: `Together ${joined(parts.map((p) => placeName(p.of)))} come to ${round(parts.reduce((n, p) => n + p.value, 0))} ${rows[0]?.unit.replace(/\/yr\b/, " a year") ?? ""} in ${year}.`, text: `That is ${joined(parts.map((p) => `${round(p.value)} for ${placeName(p.of)}`))}, medians of the models added up [1].`, sources: studyByCode(f.workspace_code?.[0]) ? [studySource(studyByCode(f.workspace_code?.[0])!)] : [], blocks: [], followups: [say("Compare with the world", `Compare ${before.topic} in ${before.places[0]} with the world`), say("Per person?", "per person"), say("Which grows faster?")] };
      }
      if (f.region && f.region.length > 1 && /^(why (is|are) .+ (higher|lower|bigger|smaller|more|less|ahead)|what('s| is) the (difference|gap)|how (big|large) is the (difference|gap)|how much more|which grows (faster|most|quicker))/.test(t)) {
        const rows = oneUnit(await api.rows({ ...f, variable: f.variable!.slice(0, 1), scenario: f.scenario?.slice(0, 1) })).rows;
        const [then, now] = [levels(rows, "region", "2020"), levels(rows, "region", lastDraft.years?.length === 1 ? lastDraft.years[0] : "2050")].map((l) => [...l].sort((a, b) => b.value - a.value));
        const year = lastDraft.years?.length === 1 ? lastDraft.years[0] : "2050";
        const unit = rows[0]?.unit.replace(/\/yr\b/, " a year") ?? "";
        const [a, b] = now;
        if (a && b) {
          const start = (x: string) => then.find((v) => v.of === x)?.value;
          const grow = now.flatMap((x) => { const s = start(x.of); return s ? [{ of: x.of, by: x.value / s }] : []; }).sort((x, y) => y.by - x.by);
          const change = (x: number) => (x >= 2 ? `grows ${round(x)} times` : `${x >= 1 ? "grows" : "falls"} by ${Math.round(Math.abs(x - 1) * 100)}%`);
          const faster = /faster|most|quicker/.test(t) && grow.length > 1;
          return { kind: "answer", headline: faster ? `${placeName(grow[0].of)} ${change(grow[0].by)} between 2020 and ${year}, ${placeName(grow[1].of)} ${change(grow[1].by)}.` : `${placeName(a.of)} is ${round(a.value - b.value)} ${unit} above ${placeName(b.of)} in ${year}: ${round(a.value)} against ${round(b.value)}.`, text: `${/^why/.test(t) ? `${start(a.of) !== undefined && start(b.of) !== undefined ? `In 2020 it was ${round(start(a.of)!)} against ${round(start(b.of)!)}, so ${start(a.of)! > start(b.of)! ? "part of the gap was there from the start" : "the order has changed since"}. ` : ""}Size, starting point and policy explain most such gaps; the numbers alone do not separate them. ` : ""}These are medians of the models [1].`, sources: studyByCode(f.workspace_code?.[0]) ? [studySource(studyByCode(f.workspace_code?.[0])!)] : [], blocks: [], followups: [say("Per person?", "per person"), say("Do the models agree?"), say("How much together?", "how much is that together")] };
        }
      }
    }
    return undefined;
  }

  async function leaning(): Promise<Draftless | undefined> {
    const t = text.replace(/[?!.\s]+$/, "");
    const back = /^(?:ok(?:ay)? |so |now )*(?:go )?back to (?:the|that|this) study\b[\s,.:;–-]*(?:and )?(.*)$/i.exec(t);
    if (back) {
      const seen = conversation.messages.flatMap((m) => m.reply?.sources?.filter((s) => s.kind === "study") ?? []).reverse();
      const study = studies.find((s) => seen.some((x) => x.path === s.path)) && studies.find((s) => s.path === seen[0].path);
      if (study) return aboutStudy(asked("study", back[1]), study.code);
    }
    const scenario = /the scenario “(.+?)”/.exec(t)?.[1];
    const within = studyByCode(last?.study);
    if (scenario && within) {
      const reply = await explain(asked("study", `scenario ${scenario}`), { study: within.code });
      return deadEnd.test(reply.headline ?? "") ? { kind: "answer", headline: `“${scenario}” is one of the scenarios of “${within.title}”; its page does not describe it further.`, text: "Its numbers show what it leads to [1].", sources: [studySource(within)], blocks: [], followups: [say("Show its emissions", "show me CO2 from it"), ...nextFor(asked("study"), { study: within.code }).slice(0, 2)] } : reply;
    }
    const people = forPeople(t);
    if (people) return people;
    const shownTools = before?.act === "tool" ? (conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply?.apps ?? []) : [];
    const tool = here.tool ?? (shownTools.length === 1 ? apps.find((a) => a.path === shownTools[0].path || a.title === shownTools[0].title) : undefined);
    if (tool && !studiesNamed(t).codes && !placesIn(t).length && !modelsNamed(t).length && (/\b(this|it|its|here|they|them)\b/i.test(t) || t.split(/\s+/).length <= 3) && !/\b(another|site|website|iam ?paris)\b/i.test(t) && (here.tool || !/\b(others?|similar|like (it|that|this))\b/i.test(t)) && (!before || before.act === "tool" || before.act === "explain") && !/^(yes|no|ok|thanks|more|open( it)?|others?)$/i.test(t)) return aboutTool(tool);
    const saidBefore = conversation.messages.filter((m) => m.role === "user").slice(-3).map((m) => m.text ?? "").join(" ");
    // "Can a pupil run one?": the big models need their developers; the simulators do not.
    if (/^(and |so |but )?(can|could|may) (i|we|you|anyone|(a |an |my |the )?(pupils?|students?|kids?|child\w*|teachers?|citizens?|class))\b.*\b(run|try|play|use|operate)\b.*\b(one|it|them|these|this|models?|(it|one) myself)$/i.test(t) && /\bmodels?\b/i.test(`${t} ${saidBefore}`) && before?.act !== "tool" && !here.tool && !last?.model) {
      const simple = ["En-ROADS", "C-ROADS"].flatMap((n) => apps.find((a) => a.title.toLowerCase().startsWith(n.toLowerCase())) ?? []);
      if (simple.length) {
        remember(asked("tool", "climate policy simulator"));
        return { kind: "apps", headline: `Not the research models, but ${joined(simple.map((a) => a.title))} run${simple.length === 1 ? "s" : ""} in a browser and ${simple.length === 1 ? "shows" : "show"} the same idea.`, text: `The models behind the results here are run by the institutes that built them. ${excerpt(simple[0].description, 30)}`, blocks: [{ type: "cards", items: simple.flatMap((a) => appToCard(a.id) ?? []), more: { label: "App library", path: libraryPath } }], apps: simple.map((a) => appCard(a, {}, [])), facts: simple.map((a) => a.title), actions: [{ type: "navigate", label: "Open its page", path: `${libraryPath}/${simple[0].id}` }], followups: [say(`Tell me about ${simple[0].title}`), say("Something for pupils", "for pupils")] };
      }
    }
    const [more, nothing] = [/\b(do|did|does|try|promise) (more|better)\b|\bkeep (their|the|its) (promises?|pledges?|word)\b/i.test(t), /\bdo(es|ing)? nothing\b|\bnothing (is done|happens|changes)\b|\bno(body| one) (acts|does anything)\b/i.test(t)];
    const degrees = /\bhow (many degrees|hot|warm)\b|\bhow much (hotter|warmer|warming)\b/i.test(t);
    if ((degrees || ((more || nothing) && /^(and |but |so |ok )*(what )?(happens )?if\b/i.test(t))) && !candidatePaths(t.replace(/\b(degrees|hot|warm\w*|hotter)\b/gi, "")).length && !modelsNamed(t).length) {
      const pledged = more || (degrees && /\b(do|did) more\b|\bpledges?\b|\bndcs?\b|\bpromises?\b/i.test(saidBefore));
      const warming = degrees || /temperature|warming|degrees/i.test(before?.topic ?? "");
      const topic = warming ? "global mean temperature" : before?.act === "data" && before.topic ? before.topic : "CO2 emissions";
      const reply = await data(asked("data", topic, { ask: more ? "compare" : "trend", places: warming || !before?.places.length ? ["World"] : before.places, scenarios: more ? ["current policies", "NDC pledges"] : [pledged ? "NDC pledges" : "current policies"], years: yearsIn(t) }), { as: topic, question: topic });
      if (reply.kind === "result") return nothing ? { ...reply, headline: `Current policies come closest to “doing nothing more”: ${inside(reply.headline ?? "")}` } : more ? { ...reply, text: `${reply.text}\n\nNDC pledges stand for countries doing more than what is in force today.` } : reply;
    }
    const latest = conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply?.headline ?? "";
    // "And TIAM" after a model in plain words: that one in plain words too.
    if (/, simply put: /.test(latest) && modelsNamed(t).length === 1 && t.split(/\s+/).length <= 4) {
      const id = modelId(modelsNamed(t)[0]);
      if (id) {
        remember(asked("model", "", { models: [modelSheet(id)!.name] }), { model: id });
        return simply(id);
      }
    }
    if (before?.act === "model" && before.models.length < 2 && modelsNamed(saidBefore).length === 2 && /^(so |and |ok )*(what('?s| is| are)? the (main )?differences?|how (do|are) they (differ\w*|different)|compare (them|the two|both))$/i.test(t)) return aboutModels(asked("model", "", { models: modelsNamed(saidBefore) }));
    // "Give me an example" of models that differ: a case from the results.
    if (/^(and |ok )?((can you )?(give|show) (me )?|for )?(an? |one )?(real |concrete )?example( please)?$/i.test(t) && /\bmodels?\b.*\b(differ\w*|disagree|agree)\b|\b(differ\w*|disagree)\b.*\bmodels?\b/i.test(`${saidBefore} ${latest}`)) return data(asked("data", "CO2 emissions", { ask: "agreement", places: ["World"] }), { question: "How far do the models agree on global CO2 emissions?" });
    // "How far are the models from it", the target just spoken of: the emissions it is about.
    if (/\bhow (far|close|near)\b.*\b(we|they|models?|results?|it)\b.*\b(from|to) (it|that|this|(the|that) (target|goal))$/i.test(t) && /\b(targets?|goals?|net zero|neutral\w*)\b/i.test(saidBefore)) return data(asked("data", "greenhouse gas emissions", { ask: "value", places: placesIn(saidBefore).length ? placesIn(saidBefore).slice(0, 1) : ["EU"], years: yearsIn(saidBefore).slice(-1) }), { as: "greenhouse gas emissions", question: "greenhouse gas emissions" });
    if (/\b(covid\w*|corona\w*|pandemic|lockdowns?)\b/i.test(t) && /\bemissions?\b/i.test(t) && !/\b(recover\w*|packages?|stud(y|ies)|jobs?)\b/i.test(t)) {
      const study = studies.find((s) => /covid/i.test(s.title));
      if (study) {
        remember(asked("data", "CO2 emissions", { ask: "trend", places: placesIn(t).length ? placesIn(t) : ["World"] }), { study: study.code });
        return { kind: "answer", headline: "The dip of 2020 itself is not in these results: most models report one value every five years.", text: `What is studied is the recovery after it. “${study.title}”: ${lowerFirst(study.summary)} [1]`, sources: [studySource(study)], blocks: [{ type: "cards", items: [studyToCard(study)] }], followups: [say("What did that study find?", `What did the study “${study.title}” find?`), say("Emissions since 2020", "CO2 emissions in the world since 2020"), say("Studies about jobs", "Studies about jobs and employment")] };
      }
    }
    // "Back to diets": the subject of an earlier question, by the kind of answer it had.
    const backTo = /^(?:ok |now |and |so )*(?:go )?back to (?:the )?(.{3,40})$/i.exec(t)?.[1];
    if (backTo && !placesIn(backTo).length && !modelsNamed(backTo).length && !/\b(stud(y|ies)|page|start|results|models?|scenarios?)\b/i.test(backTo)) {
      const wanted = backTo.toLowerCase().match(/\p{L}{4,}/gu) ?? [];
      const at = conversation.messages.findLastIndex((m, i) => m.role === "user" && i < conversation.messages.length - 2 && wanted.some((w) => (m.text ?? "").toLowerCase().includes(w.slice(0, 5))));
      const then = at >= 0 ? conversation.messages[at + 1]?.reply : undefined;
      if (then?.kind === "result" && then.filters?.variable && then.filters.region) return data(asked("data", then.filters.variable.length === 1 ? variableName(then.filters.variable[0]) : backTo, { ask: "trend", places: then.filters.region.slice(0, 4).map(regionLabel) }), { as: backTo, question: backTo });
      if (then) return listStudies(asked("studies", backTo));
    }
    // "Who is third?", "and last?": the place in the ranking on the screen.
    const nth = /^(?:and |so )*(?:(?:who|which|what)(?: (?:one|country|place|model|sector|source|fuel))?(?:'s| is| are| comes?| ranks?)? )?(?:in )?(?:the )?(first|second|third|fourth|fifth|sixth|last|lowest|next)(?: (?:one|place|country))?$/i.exec(t)?.[1].toLowerCase();
    const seen = lastDraft?.filters;
    if (nth && before?.act === "data" && seen?.variable?.length && seen.region?.length && conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply?.kind !== "studies") {
      const by = seen.region.length > 1 ? "region" : seen.variable.length > 1 ? "variable" : "modelName";
      const rows = oneUnit(await api.rows({ ...seen, scenario: seen.scenario?.slice(0, 1) })).rows;
      const year = lastDraft!.years?.length === 1 ? lastDraft!.years[0] : (before.years.at(-1) ?? "2050");
      const label = (of: string) => (by === "modelName" ? of : nameOf(by, of));
      const list = levels(by === "modelName" ? rows.map((x) => ({ ...x, region: modelLabel(x.modelName) })) : rows, by === "modelName" ? "region" : by, year).filter((x) => seen.region!.length < 3 || !/^(world|eu)$/i.test(regionLabel(x.of))).sort((x, y) => (before.ask === "lowest" ? x.value - y.value : y.value - x.value));
      const heard = /\b(second|third|fourth|fifth) /i.exec(lastSays())?.[1].toLowerCase();
      const words = ["first", "second", "third", "fourth", "fifth", "sixth"];
      const at = /last|lowest/.test(nth) ? list.length - 1 : nth === "next" ? (heard ? words.indexOf(heard) + 1 : 1) : words.indexOf(nth);
      const study = studyByCode(seen.workspace_code?.[0]);
      const own = { kind: "answer" as const, sources: study ? [studySource(study)] : [], blocks: [] };
      if (list.length > 1 && at < list.length) {
        const unit = rows[0].unit.replace(/\/yr\b/, " a year");
        const what = seen.variable.length === 1 ? lowerFirst(variableName(seen.variable[0])) : "this comparison";
        return {
          ...own,
          headline: `${upper(label(list[at].of))} is ${nth === "lowest" ? "the lowest" : /last/.test(nth) || at >= words.length ? "last" : words[at]} of the ${list.length} shown for ${what} in ${year}, at ${round(list[at].value)} ${unit}${seen.scenario?.[0] ? ` under ${lowerFirst(scenarioName(seen.scenario[0]))}` : ""}.`,
          text: `The order: ${joined(list.slice(0, 8).map((x) => `${label(x.of)} ${round(x.value)}`))} [1].`,
          followups: [...(at + 1 < Math.min(list.length, words.length) ? [say(`Who is ${words[at + 1]}?`)] : []), say("How far do the models agree?")],
        };
      }
      if (list.length > 1) return { ...own, headline: `Only ${list.length} are shown here, so there is no ${nth}.`, text: `They are ${joined(list.map((x) => `${label(x.of)} ${round(x.value)}`))} [1].`, followups: [say("Who is last?"), say("How far do the models agree?")] };
    }
    // "Which gives higher emissions for the world" after two models were compared.
    if (before?.act === "model" && before.models.length > 1 && /\bwhich( one| of them| model)?\b.*\b(higher|highest|more|most|lower|lowest|less|least)\b/i.test(t) && candidatePaths(t).length && !modelsNamed(t).length) {
      const low = /\b(lower|lowest|less|least)\b/i.test(t);
      const topic = t.replace(/\b(which|one|of|them|model|gives?|has|have|shows?|the|higher|highest|more|most|lower|lowest|less|least|for|in|world\w*)\b/gi, " ").replace(/\s+/g, " ").trim();
      return data(asked("data", topic, { ask: low ? "lowest" : "highest", places: placesIn(t).length ? placesIn(t) : ["World"], models: before.models, years: yearsIn(t) }), { question: `Which model gives the ${low ? "lowest" : "highest"} ${topic}?` });
    }
    // "Explain GCAM like I'm five": the model in plain words.
    const lay = /\b(like i('?m| am) (five|5|ten|a child)|to a (child|kid|beginner|pupil|layman|layperson)|for (beginners|kids|dummies)|in (simple|plain|easy) (words|terms|english|language)|simply|eli5)\b/i.test(t) ? modelsNamed(t) : [];
    if (here.model && !modelsNamed(t).length && /^what (can|does) (this|the|it)( model)?( do| tell( me| us)?)?$/i.test(t)) {
      const sheet = modelSheet(here.model)!;
      remember(asked("model", "", { models: [sheet.name] }), { model: here.model });
      const covers = sheet.covers.map((x) => x.replace(/^[A-Z](?![A-Z])/, (l) => l.toLowerCase()));
      return { ...simply(here.model), ...(covers.length ? { headline: `${sheet.name.replace(/_/g, "-")} can look at ${covers.length > 5 ? `${covers.slice(0, 5).join(", ")} and more` : joined(covers)}.` } : {}) };
    }
    const layId = lay.length === 1 ? modelId(lay[0]) : undefined;
    if (layId && modelSheet(layId)) {
      remember(asked("model", "", { models: [modelSheet(layId)!.name] }), { model: layId });
      return simply(layId);
    }
    const head = (await perPersonAsked(t)) ?? (await moves(t.replace(/^(and|so|ok|okay|but|now|then)[, ]+/i, "").toLowerCase()));
    if (head) return head;
    if (/\b(what|how) can (i|we|people|citizens|a citizen|one person|individuals|households)\b.*\b(climate|emissions?|warming|planet|footprint|help|environment)\b/i.test(t) && !placesIn(t).length) {
      const study = studies.find((s) => /^behavioural changes/i.test(s.title));
      const brief = study && studyBrief(study.code);
      if (study)
        return {
          kind: "answer",
          headline: "The study “" + study.title + "” looks at exactly that: what changes in daily life can do.",
          text: `${brief?.findings[0] ? `${excerpt(brief.findings[0].text, 45)} [1]` : `${study.summary} [1]`}`,
          sources: [studySource(study)],
          blocks: [{ type: "cards", items: [studyToCard(study), ...searchApps("carbon footprint lifestyle citizens").hits.slice(0, 2).flatMap((h) => appToCard(h.app.id) ?? [])] }],
          followups: [say("What did the study find?", `What did the study “${study.title}” find?`), say("Studies about citizens", "Studies about citizens and prosumers"), say("Where do emissions come from?", "CO2 emissions by sector worldwide")],
        };
    }
    // "Only CO2 or everything?", "all greenhouse gases then": what the variable on screen counts.
    const counted = before?.act === "data" ? lastDraft?.filters.variable?.[0] : undefined;
    if (counted && /^Emissions\|/.test(counted) && t.split(/\s+/).length <= 9 && !placesIn(t).length && (/\b(only|just) co2\b.*\b(or|everything|all)\b|\b(which|what) gas(es)?\b/i.test(t) || (/\ball\b.*\b(greenhouse )?gas(es)?\b/i.test(t) && /Kyoto|GHG/i.test(counted)))) {
      const every = /Kyoto|GHG/i.test(counted);
      const place = before!.places[0] ?? "the world";
      const study = studyByCode(lastDraft!.filters.workspace_code?.[0]);
      return {
        kind: "answer",
        headline: every ? "These numbers already count all greenhouse gases, as CO2 equivalent." : /^Emissions\|CO2/.test(counted) ? "Only CO2: methane, nitrous oxide and the other gases are not in these numbers." : `Only one gas: this is ${lowerFirst(variableName(counted))}.`,
        text: `“${study?.title ?? "The study"}” publishes them as “${variableName(counted)}” [1].`,
        sources: study ? [studySource(study)] : [],
        blocks: [],
        followups: [every ? say("Only CO2", `CO2 emissions in ${place}`) : say("All greenhouse gases", `Greenhouse gas emissions in ${place}`), say("Methane", `Methane emissions in ${place}`), say("How far do the models agree?")],
      };
    }
    if (before?.act === "data" && t.split(/\s+/).length <= 9 && /\b(what|which|in what) units?\b|\b(per|a|each) year or\b|\bor (in )?total\b|\b(only|just) co2\b.*\b(or|everything|all)\b|^will (it|this|that) (go|fall|rise|grow|drop|increase|decrease)\b|^(is|are) (it|that|they|this) (going|falling|rising|growing)\b|^who('s| is) (second|third|last|next)\b/i.test(t)) {
      const read = await fromScreen().catch(() => undefined);
      if (read) return read;
    }
    const direct = whence(t) ?? (await operate(t)) ?? (await reasons(t));
    if (direct) return direct;
    const recent = conversation.messages.filter((m) => m.role === "user").slice(-3).map((m) => m.text ?? "").join(" ");
    if (t.split(/\s+/).length > 14) return undefined;
    const held = [...(last?.places ?? []), ...placesIn(recent)].filter((p) => !/^world$/i.test(p));
    // "Which studies used it?", "show its global emissions": the model just described.
    if (last?.model && before?.act === "model" && /\b(its|it)\b/i.test(t) && candidatePaths(t).length && !modelsNamed(t).length && !/\b(cover\w*|includ\w*|represent\w*|handle\w*|have|has)\b/i.test(t))
      return data(asked("data", t.replace(/\b(show|me|its|it|what|are|is|about)\b/gi, " ").replace(/\s+/g, " ").trim(), { ask: "trend", places: placesIn(t).length ? placesIn(t) : ["World"], models: [modelSheet(last.model)?.name ?? ""].filter(Boolean) }));
    // "and CO2 for the country as a whole?", "coal and gas power in that scenario"
    if (held.length && !placesIn(t).length && candidatePaths(t).length && /\b(the|that|this|same) (country|region|place)\b|\b(in|under) (that|this|the same) scenario\b|\bthere\b(?! (are|is|any))/i.test(t))
      return data(asked("data", t.replace(/^(and|now|so|show( me)?|what about) /i, "").replace(/\b(for|in|of|under) (the|that|this|same)( same)? (country|region|place|scenario)( as a whole)?\b|\bthere\b/gi, "").trim(), { ask: "trend", places: held.slice(0, 1), scenarios: /scenario/i.test(t) ? (before?.scenarios ?? []) : [] }));
    if (/^(the |i mean(t)? |in )*(the )?country$/i.test(t) && before?.places.length) return data(asked("data", before.topic || "CO2 emissions", { places: before.places }));
    const study = studyByCode(last?.study ?? here.study);
    if (study && before?.act !== "data") {
      const sector = /\b(buildings?|transport\w*|industr\w+)\b/i.exec(`${before?.topic ?? ""} ${recent}`)?.[1];
      const subject = before && candidatePaths(before.topic).length ? before.topic : sector ? `energy use in ${/^build/i.test(sector) ? "buildings" : /^trans/i.test(sector) ? "transport" : "industry"}` : "CO2 emissions";
      // "For India specifically": numbers for the place, from that study when it has them.
      if (/^(and |ok |so |what about |how about |only )*(for |in )?(the )?[\p{L} ]+?( specifically| only| then)?$/iu.test(t) && t.split(/\s+/).length <= 5 && placesIn(t).length && !candidatePaths(t).length) {
        const found = await findData(asked("data", subject, { places: placesIn(t) }), t, api, [], { study: study.code }).catch(() => undefined);
        if (found?.kind === "found") {
          const reply = await data(asked("data", subject, { ask: "trend", places: placesIn(t) }));
          return { ...reply, text: `${reply.text}${lastDraft?.filters.workspace_code?.[0] === study.code || found.draft.filters.workspace_code?.[0] === study.code ? "" : `\n\nThese numbers come from another study than “${study.title}”.`}` };
        }
      }
      if (/\b(other|more|similar|another|related) (stud(y|ies)|one)\b|\bstud(y|ies) (are |is )?(like|similar to) (it|this|that)\b/i.test(t) && study.tag.length) {
        const label = facetLabel("tag", study.tag[0]);
        const reply = await listStudies(asked("studies", label));
        return { ...reply, blocks: reply.blocks?.map((b) => (b.type === "cards" ? { ...b, items: b.items.filter((c) => c.title !== study.title) } : b)), headline: `These studies are closest to “${study.title}”.`, text: `They are also about ${label.replace(/^[A-Z](?![A-Z])/, (c) => c.toLowerCase())}.` };
      }
      const more = studyBrief(study.code)?.questions ?? [];
      if (/^(and )?(what else|anything else|more|tell me more|go on|continue|something else)$/i.test(t) && more.length)
        return { kind: "answer", headline: `“${study.title}” also answers ${more.length === 1 ? "this question" : "these questions"}.`, text: "Ask me one of them, or open the study to read them all [1].", sources: [studySource(study)], blocks: [{ type: "list", title: "Questions the study answers", items: more.slice(0, 6).map((q) => q.text) }], followups: more.slice(0, 3).map((q) => say(excerpt(q.text, 9), q.text)) };
      if (/\bwhich models? (says?|shows?|is|are|did) (that|this|it|those)\b/i.test(t)) {
        const models = await api.distinct("modelName", { workspace_code: [study.code] });
        if (models.length) return { kind: "answer", headline: `“${study.title}” has results from ${joined([...new Set(models.map(modelLabel))].slice(0, 8))}.`, text: models.length > 1 ? "The page names the model where a finding comes from one of them [1]." : "Its findings rest on that one model [1].", sources: [studySource(study)], blocks: [], followups: nextFor(asked("study"), { study: study.code }) };
      }
      const conclude = /\b(conclu\w+|find|found|findings?|results?|how sure|certain|confident)\b/i.test(t) && /\b(it|they|them|study|that|this)\b/i.test(t) && !studiesNamed(t).codes;
      if (conclude && !studyBrief(study.code)?.findings.length)
        return { kind: "answer", headline: `“${study.title}” has no written findings on its page yet.`, text: `${studyBrief(study.code)?.questions[0] ? `It asks: ${studyBrief(study.code)!.questions[0].text} ` : ""}Its published results can be read as numbers and charts [1].`, sources: [studySource(study)], blocks: [{ type: "cards", items: [studyToCard(study)] }], followups: nextFor(asked("study"), { study: study.code }) };
      if (/\bhow (sure|certain|confident|reliable)\b/i.test(t))
        return { kind: "answer", headline: "The study gives ranges across its models and scenarios, not a probability.", text: `“${study.title}” uses ${plural(study.models, "model")}. Where they agree, a finding is firmer; where they spread, it depends on assumptions [1].`, sources: [studySource(study)], blocks: [], followups: [say("Which models did it use?", `Which models are in the study “${study.title}”?`), say("Why do models give different results?"), say("Are these forecasts?")] };
    }
    // "Which of them is better", about models or studies: there is no ranking to give.
    if (before?.act === "model" && /\bwhich (one|of (them|these|the two)|model)\b.*\b(better|best|right|more accurate|most accurate)\b/i.test(t) && !/\bfor\b/i.test(t))
      return { kind: "answer", headline: "None is better in general: it depends on the question.", text: "Look at what each covers, its regions and time steps, and whether it follows the whole economy or the energy system in detail. For a robust answer, compare several.", sources: [{ n: 1, kind: "page", title: "Model comparison", path: "/models/comparison" }], blocks: [], followups: [...(before.models.length > 1 ? [say("Compare their results", `Compare CO2 emissions in the EU from ${joined(before.models.slice(0, 3).map((m) => m.split(/[\s_-]/)[0]))}`)] : []), say("Which model should I use?"), say("Why do models give different results?")] };
    if (before?.act === "tool") {
      const seen = conversation.messages.slice(-6).flatMap((m) => m.reply?.blocks?.flatMap((b) => (b.type === "cards" ? b.items.map((i) => i.title) : [])) ?? []);
      if (/^(and )?(is|are) (it|they|this|that|these) (free|paid)\b|\bhow much (does|do) (it|they) cost\b/i.test(t))
        return { kind: "answer", headline: "The app library does not record prices.", text: "Most tools listed are published by research groups and open on their own sites; each tool's page links there, where you can see its terms.", sources: [{ n: 1, kind: "page", title: "Application library", path: libraryPath }], blocks: [], followups: [say("Tools with interactive maps"), say("Datasets about emissions")] };
      if (/^(another( one| tool)?|more|others?|what else|something else|something (easier|simpler)|next|any others?|(what|anything|any(thing)? others?|are there others?|what else)( is| else| there)* (like|similar to) (it|that|this|them|these))$|^(for|something for) (younger |small |older )?(kids|children|pupils|students|schools?|beginners)$/i.test(t)) {
        const types = (namedAppTypes(before.topic).length ? namedAppTypes(before.topic) : namedAppTypes(recent)).map((x) => x.id);
        const pool = (/kids|children|pupils|students|school|beginners/i.test(t) ? searchApps(`${before.topic} education game students`).hits.map((h) => h.app) : [...searchApps(before.topic, types.length ? { type: types } : {}).hits.map((h) => h.app), ...apps.filter((a) => a.type.some((x) => types.includes(x)))]).filter((a, i, all) => all.indexOf(a) === i && !seen.includes(a.title)).slice(0, 4);
        if (pool.length)
          return { kind: "apps", headline: `${pool.length === 1 ? "One more" : "More to try"}: ${joined(pool.slice(0, 3).map((a) => a.title))}.`, text: excerpt(pool[0].description, 40), blocks: [{ type: "cards", items: pool.flatMap((a) => appToCard(a.id) ?? []), more: { label: "App library", path: libraryPath } }], actions: [{ type: "navigate", label: "Open the app library", path: libraryPath }], followups: [say("Tools with interactive maps"), say("Datasets about emissions")] };
        const near = searchApps("interactive simulator simulation policy education").hits.map((h) => h.app).filter((a) => !seen.includes(a.title)).slice(0, 3);
        if (types.length && near.length)
          return { kind: "apps", headline: `The library has no other ${types[0].toLowerCase()}; ${joined(near.map((a) => a.title))} come${near.length === 1 ? "s" : ""} closest.`, text: excerpt(near[0].description, 40), blocks: [{ type: "cards", items: near.flatMap((a) => appToCard(a.id) ?? []), more: { label: "App library", path: libraryPath } }], apps: near.map((a) => appCard(a, {}, [])), facts: near.map((a) => a.title), actions: [{ type: "navigate", label: "Open the app library", path: libraryPath }], followups: [say("Tools with interactive maps"), say(`Tell me about ${near[0].title}`)] };
        return { kind: "apps", headline: "Those are all the library has of that kind.", text: `It lists ${apps.length} climate and energy tools in all.`, actions: [{ type: "navigate", label: "Open the app library", path: libraryPath }], followups: [say("Tools with interactive maps"), say("Datasets about emissions")] };
      }
    }
    if (scenarioTalk() && before?.act !== "data" && /\b(show|chart|plot|see|that one)\b/i.test(t) && placesIn(t).length && !candidatePaths(t).length && !/differen/i.test(t)) return data(asked("data", "CO2 emissions", { ask: "trend", places: placesIn(t), scenarios: ["current policies"] }));
    if ((/\b(best|worst)[- ]case\b/i.test(t) || (before?.act === "data" && /^(and )?(the |what('s| is) the )?(highest|max\w*) (and|or) (the )?(lowest|min\w*)$/i.test(t))) && !candidatePaths(t).length)
    {
      const f = before?.act === "data" ? lastDraft?.filters : undefined;
      const rows = f?.variable?.length === 1 && f.region?.length === 1 ? oneUnit(await api.rows({ workspace_code: f.workspace_code, variable: f.variable, region: f.region })).rows : [];
      const year = before?.years.length === 1 ? before.years[0] : "2050";
      const all = rows.flatMap((x) => (typeof x.years[year] === "number" ? [{ x, value: x.years[year] as number }] : [])).sort((p, q) => q.value - p.value);
      const [top, low] = [all[0], all.at(-1)];
      const study = studyByCode(f?.workspace_code?.[0]);
      if (all.length > 1 && study && top.value !== low!.value) {
        const unit = unitName(top.x.unit, top.value, f!.variable![0]);
        const says = (p: typeof top) => `${unit.before}${round(p.value * unit.scale)}${unit.after} (${modelLabel(p.x.modelName)}, ${lowerFirst(scenarioName(p.x.scenario))})`;
        return { kind: "answer", headline: `The results for ${lowerFirst(variableName(f!.variable![0]))} in ${placeName(f!.region![0])} in ${year} run from ${says(low!)} to ${says(top)}.`, text: `That is over ${plural(new Set(all.map((p) => p.x.scenario)).size, "scenario")} and ${plural(new Set(all.map((p) => p.x.modelName)).size, "model")} of the study [1]. The results do not say which case is best or worst, or how likely each is.`, sources: [studySource(study)], blocks: [], followups: [say("How far do the models agree?"), say("What does policy change?", `Compare ${lowerFirst(variableName(f!.variable![0]))} in ${before!.places[0] ?? "the world"} under current policies and NDC pledges`)] };
      }
      return data(asked("data", before?.act === "data" ? before.topic : "CO2 emissions", { ask: "compare", places: before?.places.length ? before.places : ["World"], scenarios: ["current policies", "NDC pledges"] }));
    }
    const against = /^(?:and |now |ok )?(?:how does (?:that|it|this) compare|compare(?: (?:it|this|that|them))?) (?:with|to|against) (.+)$/i.exec(t)?.[1];
    if (against && before && !candidatePaths(against).length) {
      const other = modelsNamed(against);
      const mine = before.models.length ? before.models : last?.model ? [modelSheet(last.model)?.name ?? ""].filter(Boolean) : [];
      if (other.length && mine.length && before.act === "data") return data({ ...before, ask: "compare", models: [...new Set([...mine, ...other])], by: "rules" });
      const places = placesIn(against);
      const from = before.places.length ? before.places : held.slice(0, 1);
      if (places.length && from.length && before.act === "data") return data({ ...before, ask: "compare", places: [...new Set([...from.slice(0, 2), ...places])], by: "rules" });
    }
    const talksScenarios = before?.act !== "data" && /current polic|ndc|pledge|long-term target|net[- ]zero scenario|scenario/i.test(`${before?.topic ?? ""} ${recent}`);
    if (/scenario/i.test(`${recent} ${before?.topic ?? ""}`) && /\b(most|more) (realistic|likely|probable|plausible)\b|\bwhich (one )?will happen\b/i.test(t))
      return { kind: "answer", headline: "None of them: the scenarios carry no probability.", text: "Each one shows what follows if its assumptions hold. Current policies is the usual starting point, because it adds nothing to what is already in force.", sources: [], blocks: [], followups: [say("Show current policies for the world", "Global CO2 emissions under current policies"), say("Which scenarios are common here?"), say("Are these forecasts?")] };
    if (/scenario/i.test(`${recent} ${before?.topic ?? ""}`) && !/^data$/.test(before?.act ?? "") && /^(like what|such as( what)?|for example|examples?|which ones|name (some|a few))$/i.test(t)) {
      const common = matchFaq("Which scenarios are common here?");
      if (common) return fromFaq(common.faq);
    }
    if (talksScenarios && /\b(more|most|less|least) (ambitious|strict|stringent)\b|\b(stricter|strictest|toughest)\b/i.test(t) && !studiesNamed(t).codes)
      return {
        kind: "answer",
        headline: "NDC pledges are more ambitious than current policies, and long-term targets go further still.",
        text: "Current policies keep to what is already in force. NDC pledges add what countries promised for 2030. Long-term targets add their net zero promises for later.",
        sources: [{ n: 1, title: "Where is the world headed?", kind: "study", path: studyByCode("world-headed")?.path }],
        blocks: [],
        followups: [say("Show the difference for the world", "How do global CO2 emissions differ between current policies and NDC pledges?"), say("Does that keep warming below 2 °C?", "Do NDC pledges keep warming below 2 °C?")],
      };
    if (talksScenarios && /\b(show|what('s| is)|how big is)\b.*\bdifference\b/i.test(t) && placesIn(t).length && !candidatePaths(t).length)
      return data(asked("data", "CO2 emissions", { ask: "compare", places: placesIn(t), scenarios: ["current policies", "NDC pledges"] }));
    if (/\b(an? )?examples? of (one|it|that|this|them|such)\b|^(like|such as) (what|which)( one)?$|^for example$/i.test(t) && /\bmodel|\bIAMs?\b/i.test(`${before?.topic ?? ""} ${recent}`)) {
      const gcam = modelIndex().find((m) => m.name === "GCAM");
      if (gcam) return aboutModels(asked("model", ""), gcam.id);
    }
    return undefined;
  }

  /** "Which models have data for Greece?": what the results hold, from the live catalogue (brain/availability.ts). */
  async function whatHasData(question = text): Promise<Draftless | undefined> {
    if (asksAllStudies(question)) {
      const reply = await listStudies(asked("studies"));
      return { ...reply, blocks: [...(reply.blocks ?? []), allStudies()] };
    }
    const found = await availabilityReply(question, api, { held: last?.available, open: here.study, draft: before?.act === "data" ? lastDraft?.filters : undefined });
    if (!found) return undefined;
    trace.push({ subject: "availability", question: "What do the results hold?", options: [], probabilities: {}, ms: 0, source: "policy", outcome: "accepted", reason: "Read from the live catalogue of results." });
    const { topic, places, models, study } = found;
    remember(topic ? asked("data", topic, { ask: "trend", places, models }) : asked(found.held?.target === "workspace_code" ? "studies" : "model", places.length ? `results for ${joined(places)}` : "", { places, models }), { study });
    if (found.held) conversation.last!.available = found.held;
    conversation.draft = undefined;
    return found.reply;
  }

  /** "Which models can look at the EU?": those with published results for the place. */
  const modelsFor = (place: string) => whatHasData(`Which models have results for ${place}?`);
  /** "Which model sees the fastest growth in solar power?": the change since 2020, model by model. */
  async function growthByModel(t: string, least: boolean, falling: boolean): Promise<Draftless | undefined> {
    const topic = t.replace(/\b(which|what|models?|has|have|sees?|shows?|gives?|expects?|projects?|with|the|in|of|for|does|do|fastest|strongest|largest|biggest|most|highest|slowest|smallest|least|weakest|growth|increase\w*|rise\w*|expan\w+|fall\w*|drop\w*|declin\w+|cuts?|reductions?|grow\w*)\b/gi, " ").replace(/\b(19|20|21)\d\d\b/g, " ").replace(/\s+/g, " ").trim();
    const places = placesIn(t).length ? placesIn(t) : ["World"];
    const reply = await data(asked("data", topic, { ask: "trend", places }), { as: topic, question: topic });
    const f = conversation.draft?.filters;
    if (reply.kind !== "result" || !f) return undefined;
    const rows = oneUnit(await api.rows({ ...f, variable: f.variable!.slice(0, 1), scenario: f.scenario?.slice(0, 1) })).rows;
    const year = yearsIn(t).at(-1) ?? "2050";
    const list = changes(rows, "modelName", "2020", year).sort((a, b) => (falling !== least ? a.value - b.value : b.value - a.value));
    if (list.length < 2) return reply;
    const change = (v: number) => (v >= 100 ? `${round(v / 100 + 1)} times as much` : `${v > 0 ? "+" : ""}${round(v)}%`);
    return {
      ...reply,
      headline: `${modelLabel(list[0].of)} sees the ${least ? "smallest" : "largest"} ${falling ? "fall" : "growth"} in ${lowerFirst(variableName(f.variable![0]))} ${/^world$/i.test(places[0]) ? "worldwide" : `in ${placeName(f.region![0])}`}: ${change(list[0].value)} in ${year} as in 2020${f.scenario?.[0] ? ` under ${lowerFirst(scenarioName(f.scenario[0]))}` : ""}.`.replace("% in", "% by").replace(" as in 2020", list[0].value >= 100 ? " as in 2020" : " from 2020"),
      text: `The others: ${joined(list.slice(1, 8).map((x) => `${modelLabel(x.of)} ${change(x.value)}`))} [1].`,
    };
  }

  /** The tool whose page the person is on, answered from its entry in the library. */
  async function aboutTool(tool: (typeof apps)[number]): Promise<Draftless> {
    const t = text.toLowerCase().replace(/[?!.\s]+$/, "");
    const path = `${libraryPath}/${tool.id}`;
    const own = {
      sources: [{ n: 1, title: tool.title, kind: "page" as const, path }],
      actions: [{ type: "navigate" as const, label: "Open its page", path }],
      followups: [say("How do I use it?"), say("Find similar tools", `Is there a tool about ${(tool.topic[0] ?? "climate policy").toLowerCase()}?`), say(`Studies about ${(tool.topic[0] ?? "energy").toLowerCase()}`)].filter((f) => f.text.toLowerCase() !== text.toLowerCase()),
    };
    if (/\b(others?|similar|alternatives?|like (it|this|that|this one))\b/.test(t)) {
      const alike = apps
        .filter((a) => a.id !== tool.id)
        .map((a) => ({ a, n: 2 * a.type.filter((x) => tool.type.includes(x)).length + a.topic.filter((x) => tool.topic.includes(x)).length + (tool.creator && a.creator === tool.creator ? 3 : 0) }))
        .sort((x, y) => y.n - x.n)
        .slice(0, 4)
        .map((x) => x.a);
      remember(asked("tool", (tool.topic[0] ?? "climate policy").toLowerCase()));
      return { kind: "apps", headline: `Closest to ${tool.title}: ${joined(alike.slice(0, 3).map((a) => a.title))}.`, text: excerpt(alike[0].description, 40), blocks: [{ type: "cards", items: alike.flatMap((a) => appToCard(a.id) ?? []), more: { label: "App library", path: libraryPath } }], apps: alike.map((a) => appCard(a, {}, [])), facts: alike.map((a) => a.title), actions: [{ type: "navigate", label: "Open the app library", path: libraryPath }], followups: [say(`Tell me about ${alike[0].title}`), say("Tools with interactive maps")] };
    }
    if (/^who\b|\b(made|built|created|developed|behind|author|owner|runs)\b/.test(t))
      return { kind: "answer", headline: tool.creator ? `${tool.title} was made by ${tool.creator}.` : `The library does not name who made ${tool.title}.`, text: `${tool.year ? `It is listed with the year ${tool.year}. ` : ""}The app library links to the tool's own site [1].`, blocks: [], ...own };
    if (/\b(free|cost|price|pay|paid|account|sign ?up)\b/.test(t))
      return { kind: "answer", headline: `The library does not record what ${tool.title} costs.`, text: `It opens on its own site${tool.creator ? `, run by ${tool.creator}` : ""}, where you can see its terms [1].`, blocks: [], ...own };
    if (/\b(pupils?|students?|kids|children|class|school|beginners?|teach\w*|who is (it|this) for|for whom|audience)\b/.test(t))
      return { kind: "answer", headline: tool.audiences.length ? `${tool.title} is listed for ${joined(tool.audiences.slice(0, 4).map(lowerFirst))}.` : `The library does not say who ${tool.title} is for.`, text: `${excerpt(tool.description, 45)} [1]`, blocks: [], ...own };
    if (!/^(what('s| is) (this|it|that)|what does (it|this) do|about|describe|explain( this| it)?|what am i looking at|what can (i|it) do.*)$/.test(t)) {
      const written = await writeAnswer(text, [{ id: "tool", kind: "page", title: tool.title, text: `${tool.description} Type: ${tool.type.join(", ")}. Topics: ${tool.topic.join(", ")}. Regions: ${[...tool.scales, ...tool.geographies].join(", ")}. ${tool.creator ? `Made by ${tool.creator}.` : ""}`, path }], tools.write, trace, tools.delta, "never");
      if (written) return { kind: "answer", ...written, blocks: [], actions: own.actions, followups: own.followups };
      return { kind: "answer", headline: `The library's entry for ${tool.title} does not say.`, text: `${excerpt(tool.description, 40)} Its own site is the place to check [1].`, blocks: [], ...own };
    }
    const [first, rest] = splitHeadline(excerpt(tool.description, 70));
    return { kind: "answer", headline: first.toLowerCase().includes(tool.title.toLowerCase().slice(0, 8)) ? first : `${tool.title}: ${lowerFirst(first)}`, text: `${rest || `It is a ${lowerFirst(tool.type[0] ?? "tool")} in the app library.`} [1]`, blocks: [], ...own };
  }

  /** What the assistant does not do, said kindly, and requests that only the team can meet. */
  function forPeople(t: string): Draftless | undefined {
    const page = { actions: [{ type: "navigate" as const, label: "Contact the team", path: "/contact" }], sources: [{ n: 1, title: "Contact", kind: "page" as const, path: "/contact" }], blocks: [] };
    if (/\b(should|shall|must) (i|we|my \w+)\b.*\b(buy|sell|invest|put|bet|vote|trade|hold|short|switch|install|move)\b|\bwhere (should|can|do) (i|we) invest\b|\b(good|safe|smart|worth) (an )?invest(ment|ing)\b|\bwho (should|do) i vote\b/i.test(t)) {
      const topic = before?.act === "data" ? before.topic : "";
      return {
        kind: "answer",
        headline: "That is a decision I cannot advise you on.",
        text: "Model results show what follows from assumptions; they are not market forecasts or personal advice. What I can show is how prices, demand and technologies develop in them, and how far the models disagree.",
        sources: [{ n: 1, title: "Results", kind: "page", path: "/results" }],
        blocks: [],
        followups: [...(topic ? [say("How far do the models agree?"), say("With and without the pledges", `Compare ${topic}${before!.places[0] ? ` in ${before!.places[0]}` : ""} under current policies and NDC pledges`)] : [say("How does solar power grow?", "Solar electricity generation in the world"), say("How do carbon prices develop?", "Carbon price in the EU")]), say("Are these forecasts?")],
      };
    }
    if (/\bi('?m| am) an? ([a-z]+ )?(teacher|lecturer|pupil|student)\b|\bi teach\b|\bfor my (class|pupils|lesson)\b/.test(t.toLowerCase()) && !candidatePaths(t).length && !/\b(maps?|tools?|apps?|games?|dashboards?|datasets?|simulators?|stud(y|ies)|models?|videos?)\b/i.test(t))
      return { kind: "answer", headline: "Start with the big picture, then let people change one thing at a time.", text: "A chart of world emissions, the difference between two scenarios and one of the interactive tools make a good first lesson.", sources: [{ n: 1, kind: "page", title: "Application library", path: libraryPath }], blocks: [{ type: "cards", items: searchApps("education game students").hits.slice(0, 3).flatMap((h) => appToCard(h.app.id) ?? []) }], followups: [say("What is an IAM?", "What is an integrated assessment model?"), say("What is a scenario?"), say("Show world emissions", "Global CO2 emissions")] };
    const mine = /\b(my|our|own)\b/i.test(t) || /\b(i|we)\b.*\b(new|a) (model|study|tool|app|dataset)\b/i.test(t);
    const gives = /\b(submit|send|publish|contribute|add|includ\w*|get|put|host|list|share)\b/i.test(t) && !/\bupload/i.test(t);
    if (mine && gives && /\b(models?|results?|data(set)?|stud(y|ies)|tools?|apps?|scenarios?|project|paper|work)\b/i.test(t) && !/\b(chart|graph|plot|thesis|download|citation|cite)\b/i.test(t)) {
      remember(asked("platform", "publishing your own work"));
      const model = /\b(models?|tools?|apps?)\b/i.test(t) && !/\b(results?|data|scenarios?)\b/i.test(t);
      return {
        kind: "answer",
        headline: `Write to the team through the contact page: ${model ? "they add models and tools" : "they set up your study and your access"}.`,
        text: `${model ? "Give its name, a link and who maintains it." : "Say which project, models and variables you have. With an editor account you then sign in, open Results in the dashboard and choose Upload results."} [1]`,
        ...page,
        followups: [say("What format do results need?"), ...(model ? [say("Which models are there?", "Which models are on IAM PARIS?")] : [say("How do I upload results?")]), say("Who runs IAM PARIS?")],
      };
    }
    if (/^(can|could|would) (someone|somebody|anyone|anybody) (please )?(help|assist)( me| us)?$|\b(talk|speak|write) to (a |an )?(human|person|someone|somebody|real person|the team)\b|^who (do|can|should) i (talk|speak|write|turn) to$|^i need (some )?(human )?help$/i.test(t))
      return { kind: "answer", headline: "Yes: write to the team through the contact page, and a person will read it.", text: "Say what you were trying to do and on which page [1]. I can help right away with results, studies, models and tools.", ...page, followups: [say("What can you do?"), say("How do I report an error?"), say("How do I upload results?")] };
    const use = /\b(?:can|may|could) i (print|quote|use|publish|reuse|show|share)\b.*\b(this|that|it|these|those|the|you|your)\b/i.exec(t);
    const study = studyByCode((before?.act === "data" ? lastDraft?.filters.workspace_code?.[0] : undefined) ?? last?.study ?? here.study);
    if (use && study && !/\b(site|chart|logo|dataset|data)\b/i.test(t))
      return {
        kind: "answer",
        headline: /\b(you|your)\b/i.test(t) ? "Quote the study rather than me: I only read out its results." : "Yes, if you name the study and say that it is a model result, not a measurement.",
        text: `The source is “${study.title}”. Give the scenario and the models with the number, and check it on the study's page before it goes out [1].`,
        sources: [studySource(study)],
        blocks: [{ type: "cards", items: [studyToCard(study)] }],
        followups: [say("How do I cite it?", `How do I cite the study “${study.title}”?`), say("Can I trust these numbers?"), say("Is it peer-reviewed?", "Which studies are peer-reviewed?")],
      };
    if (/^(no|nope|nah|not that( one)?|that'?s not it|not what i (want|need|meant?)|wrong one)$/i.test(t)) {
      const place = before?.places[0] ?? "the world";
      const topic = before?.topic || "";
      const other = /electric|power|solar|wind/i.test(topic) ? `CO2 emissions in ${place}` : `Electricity mix in ${place}`;
      return {
        kind: "help",
        headline: topic && before?.act === "data" ? `Not ${lowerFirst(topic)}${before.places.length ? ` in ${place === "World" ? "the world" : place}` : ""}, then. What should I change?` : "Then tell me what you were after.",
        text: "A place, a topic or a year in a few words is enough, such as “coal use in China” or “in 2030”.",
        followups: before?.act === "data" ? [say("Another topic", other), say("When does it reach zero?", `When does ${topic} in ${place} reach zero?`), say("What data does IAM PARIS have?")] : [say("Show me numbers", "How do CO2 emissions change in the EU under current policies?"), say("Show me studies", "Which studies are on IAM PARIS?"), say("Show me tools", "Tools with interactive maps")],
      };
    }
    return undefined;
  }

  async function plainly(): Promise<Draftless | undefined> {
    const t = text.replace(/[?!.\s]+$/, "");
    // The chips and buttons under an answer with numbers: they change one thing and keep the rest.
    if (before?.act === "data") {
      const only = /^only (?!if\b|a\b|an\b|when\b|the \w+ of)(.+)$/i.exec(t)?.[1];
      const chosen = only && lastDraft?.filters.modelName?.find((m) => modelLabel(m) === only || m === only || modelLabel(m).toLowerCase().startsWith(`${only.toLowerCase()} `));
      if (only && (chosen || modelsNamed(only).length)) return data({ ...before, models: [chosen ?? only], scenarios: chosen ? before.scenarios : [], by: "rules", confidence: 1 });
      if (only && placesIn(only).length) return data({ ...before, places: placesIn(only), by: "rules", confidence: 1 });
      const sameFor = /^same for (.+)$/i.exec(t)?.[1];
      if (sameFor && placesIn(sameFor).length) return data({ ...before, places: placesIn(sameFor), by: "rules", confidence: 1 });
    }
    const shown = /^show (?:me )?(?:the )?(.+?)( instead)?$/i.exec(t);
    if (shown && !/\b(studies|models?|tools?|apps?|maps?|page|table|chart|graph|bars?|lines?|sources?|median|gap|difference|numbers|more|all|only|same|how|why|what|who|whose|when|where|whether|definition|meaning|evidence|proof|highest|lowest|most|least|top|countr\w+|polic\w+|pledges?|ndcs?|scenarios?|net|per|dashboards?|ministry|projects?|jobs|accurate|projections?)\b|\b(19|20)\d\d\b/i.test(shown[1]) && !modelsNamed(shown[1]).length && candidatePaths(shown[1]).length) {
      const places = placesIn(shown[1]);
      return data(asked("data", shown[1].replace(/ (in|for) (the )?[^ ]+( [^ ]+)?$/i, (m) => (placesIn(m).length ? "" : m)), { ask: "trend", places: places.length ? places : (before?.places ?? []) }));
    }
    if (here.study && /^(how (was|is|were) (this|it) (modell?ed|done|made|studied)|(what|which) (method\w*|models?) (did|does|was|were|do) (they|this|it)\b.*)$/i.test(t))
      return (await contents(here.study, asked("study"))) ?? aboutStudy(asked("study", ""), here.study);
    // A study named by its full title, in quotes or not.
    const low = ` ${t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ")} `;
    const title = studies
      .filter((s) => low.includes(` ${s.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `) && (/\s/.test(s.title) || /\bstudy\b|“|\b(are|is) in [A-Z]/.test(t)))
      .sort((a, b) => b.title.length - a.title.length)[0];
    if (title && /\b(cite|citation)\b/i.test(t)) return cite(title.code);
    // Which model is highest there is a question for its numbers, not for what it holds.
    if (title && !(numeric && (topWord.test(t) || leastWord.test(t)))) {
      const inside = await contents(title.code, asked("study"));
      if (inside) return inside;
      if (/\b(find|found|findings?|conclu\w+|about|summar\w+|results? of)\b/i.test(t) && !/^(stud(y|ies)|compare)\b/i.test(t)) return aboutStudy(asked("study", ""), title.code);
    }
    if (/^(which|what) studies are (there|on (iam ?paris|this (site|website|platform)|here))$/i.test(t)) return listStudies(asked("studies"));
    const studiesOn = /^(?:find |show me |list |any |are there )?stud(?:y|ies) (?:about|on|for|in|with) (?:the )?(.+)$/i.exec(t) ?? /^which studies (?:are |look |deal )?(?:about|on|at|with|cover) (?:the )?(.+)$/i.exec(t);
    if (studiesOn && !/^(greek|english|german|french|spanish|order|\d{4}|the most|the least|the \w+est)\b/i.test(studiesOn[1])) return listStudies(asked("studies", studiesOn[1], { places: placesIn(studiesOn[1]) }));
    if (/\bmodels?\b/i.test(t) && placesIn(t).length && !candidatePaths(t).length && !modelsNamed(t).length && /^(which|what|how many|are there|list|show me)\b/i.test(t) && /\b(look at|cover\w*|handle|include|represent|have|do|for|on|about|with|model)\b/i.test(t) && !/\b(agree|differ\w*|best|highest|lowest|study|studies)\b/i.test(t)) {
      const byPlace = await modelsFor(placesIn(t)[0]);
      if (byPlace) return byPlace;
    }
    const growth = /\b(?:which|what) models?\b.*\b(?:(fastest|strongest|largest|biggest|most|highest|slowest|smallest|least|weakest)\b.*\b(growth|increase|rise|expansion|fall|drop|decline|cut|reduction)|(grow|rise|increase|expand|fall|drop|decline)\w*\b.*\b(fastest|most|least|slowest))\b/i.exec(t);
    if (growth && candidatePaths(t).length) {
      const reply = await growthByModel(t, /slow|small|least|weak/i.test(growth[1] ?? growth[4]), /fall|drop|declin|cut|reduc/i.test(growth[2] ?? growth[3]));
      if (reply) return reply;
    }
    const modelsOn = /^(?:which|what) models (?:cover|include|represent|handle|have) (.+)$/i.exec(t);
    if (modelsOn && !/\b(study|lowest|highest|most|least|best|worst|results|common|you|got|been)\b/i.test(t)) return listModels(asked("model", modelsOn[1]));
    const toolsOn = /^(?:is there an? |are there |find |show me )?(?:interactive )?(?:tools?|apps?|maps?|games?|dashboards?|datasets?)(?: or (?:tools?|maps?|apps?))? (?:about|on|for|with|to) (.+)$/i.exec(t);
    if (toolsOn && !/\b(download|upload|my results|the results|this (site|website)|save|cite)\b/i.test(t)) return findTools(asked("tool", toolsOn[1]));
    const tool = /^(?:what is|what's|tell me about|open) (.+)$/i.exec(t)?.[1];
    if (tool && !modelIndex().some((m) => m.name.toLowerCase() === tool.toLowerCase()) && apps.some((a) => a.title.trim().toLowerCase() === tool.toLowerCase())) return findTools(asked("tool", tool));
    // The words of a model page: its own model, whatever else the sentence could mean.
    const model = modelIndex().filter((m) => low.includes(` ${m.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `)).sort((a, b) => b.name.length - a.name.length)[0];
    if (model && !/^compare|\bdiffer|\bstudy “/i.test(t) && /^(what is|what does .+ cover|which studies use|who (developed|made|built|develops|runs)|tell me about)\b/i.test(t) && !candidatePaths(low.replace(model.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(), " ")).length)
      return aboutModels(asked("model", ""), model.id);
    if (here.model && !modelsNamed(t).length && /\b(this model|its?|this)\b/i.test(t) && candidatePaths(t).length && !/\b(cover|include|represent)/i.test(t))
      return data(asked("data", t.replace(/\b(show|me|its?|this|model|what|does|do|say|about|the|are|is|for)\b/gi, " ").replace(/\s+/g, " ").trim(), { ask: "trend", places: placesIn(t).length ? placesIn(t) : ["World"], models: [modelSheet(here.model)?.name ?? ""].filter(Boolean) }));
    if (here.model && !modelsNamed(t).length && /\b(this model|it|its|this)\b/i.test(t) && !/\b(page|site|website|chart|download|cit(e|ing)|peer|account|degrees?|possible|getting|weather)\b/i.test(t)) return aboutModels(asked("model", t), here.model);
    if (here.study && !title && !modelsNamed(t).length && /\b(this|it|its|here|they|these)\b/i.test(t) && !candidatePaths(t).length && !/^is it (raining|possible|ok|safe|free)\b/i.test(t) && !matchFaq(t)) return aboutStudy(asked("study", ""), here.study);
    const sayOn = /^what do (?:the |your |these )?models say about (.+)$/i.exec(t)?.[1];
    if (sayOn && candidatePaths(sayOn).length) return data(asked("data", sayOn, { ask: "trend", places: placesIn(sayOn).length ? placesIn(sayOn) : ["World"] }));
    if (/^which studies are (there|on iam paris)$/i.test(t)) return listStudies(asked("studies"));
    if (/^compare (their|the) results$/i.test(t) && before?.models.length) return data(asked("data", "CO2 emissions", { ask: "compare", places: ["EU"], models: before.models }));
    return undefined;
  }

  /** Answer the message as the full question it stands for, the way a first question is answered. */
  async function inWhole(aside = false): Promise<Reply | undefined> {
    // Inside one study, "which behaviours" and "who funded it" are about that study as they stand.
    // Unless that study was only the nearest page to a question nothing answered.
    const missed = noAnswer(conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply ?? { headline: "" });
    if (before?.act !== "data" && (here.study || (before?.act === "study" && last?.study && !missed))) return undefined;
    if (process.env.REWRITE === "off" || tools.whole || !conversation.messages.length || trace.some((t) => t.subject === "rewrite")) return undefined;
    const full = await rewrite(text, conversation, tools.write, trace);
    if (!full) return undefined;
    const own: Conversation = { ...conversation, messages: [], last: undefined, draft: undefined };
    const reply = await answerTurn(own, { ...input, text: full } as TurnInput, { ...tools, whole: true });
    trace.push(...reply.trace);
    if (reply.kind === "error" || noAnswer(reply)) return undefined;
    // Numbers that leave out what the question is about are no better than saying so.
    if (reply.kind === "result" && !speaksTo(full, reply, reply.filters?.variable?.map(variableName) ?? [])) return undefined;
    // A side question leaves the numbers under discussion where they were.
    if (before?.act === "data" && (aside || reply.kind !== "result")) return reply;
    if (own.last) conversation.last = own.last;
    if (own.draft) conversation.draft = own.draft;
    return reply;
  }

  /** Whether the agent gave the answer; then nothing below replaces it. */
  let agentAnswered = false;
  /** The agent reads the whole conversation and looks things up; undefined when it has nothing better. */
  async function byAgent(): Promise<Draftless | undefined> {
    if (!tools.agent || !tools.ask || !tools.retrieve || tools.whole) return undefined;
    // A click never depends on how the model reads it.
    if (conversation.messages.at(-1)?.reply?.followups?.some((f) => f.text === typed)) return undefined;
    const native: AgentInput["native"] = async (question, request) => {
      const own: Conversation = { ...conversation, messages: [], last: undefined, draft: undefined };
      const { trace: steps, ms: _ms, ...reply } = await answerTurn(own, { ...input, text: question } as TurnInput, { ...tools, whole: true, request });
      trace.push(...steps);
      return reply.kind === "error" ? undefined : { reply, last: own.last, draft: own.draft };
    };
    try {
      const outcome = await tools.agent({ text, conversation, context: input.context, chart, api, ask: tools.ask, write: tools.write, retrieve: tools.retrieve, status, delta: tools.delta, trace, native });
      if (!outcome) return undefined;
      agentAnswered = true;
      const kept = await heldTo(outcome);
      if (kept) return kept;
      if (outcome.last) conversation.last = outcome.last;
      if (outcome.draft) conversation.draft = outcome.draft;
      const now = outcome.focus;
      if (now) {
        // Also a page opened on the way, so that "back to the first study" finds it. A subject that returns moves to the end.
        const same = (f: Focus) => f.kind === now.kind && (f.id ?? f.title) === (now.id ?? now.title);
        const { earlier } = resolveFocus(text, conversation, input.context);
        conversation.focus = [...earlier.filter((f) => !same(f)), now].slice(-5);
      }
      return outcome.reply;
    } catch (error) {
      if (error instanceof Error && error.message === "The reader left.") throw error;
      trace.push({ subject: "agent", question: "The agent failed; the rules answer.", options: [], probabilities: {}, ms: 0, source: "policy", outcome: "error", reason: error instanceof Error ? error.message : String(error) });
      return undefined;
    }
  }

  async function respond(): Promise<Draftless> {
    if (!("text" in input)) return { kind: "answer", headline: "Those choices belong to an earlier version of this chat.", text: "Type your question, or pick one of these.", followups: smallTalk("hello")!.followups };
    if (/^(cancel|stop|reset|start over|new chat|clear)[.!]?$/i.test(text)) {
      conversation.last = undefined;
      conversation.draft = undefined;
      conversation.focus = undefined;
      conversation.exclusions = undefined;
      return { kind: "help", headline: "Done, we start fresh.", text: "What would you like to know?", followups: smallTalk("hello")!.followups };
    }
    // Only a change of what is left out: the question before is asked again.
    if (scope.redo) {
      if (before?.act === "data" && lastDraft) {
        const earlier = last?.ranking ?? lastDraft.goal;
        const reply = await data({ ...before, ...(scope.back.length ? { places: before.places.length ? [...new Set([...before.places, ...(last?.ranking ? [] : scope.back.filter((x) => x.dimension === "region").map((x) => x.said))])] : [] } : {}) }, { as: earlier, question: earlier });
        if (last?.ranking && conversation.last) conversation.last.ranking = last.ranking;
        return reply;
      }
      if (!before) return { kind: "answer", headline: exclusions.length ? `From now on ${joined(exclusions.map((x) => x.said))} ${exclusions.length === 1 ? "is" : "are"} left out.` : "Nothing is left out any more.", text: "What would you like to know?", followups: smallTalk("hello")!.followups };
    }
    // "How does it work" and "studies on that" mean what was just described, not this assistant or more of the same.
    const saidNow = text.replace(/[?!.\s]+$/, "").replace(/^(and|so|ok|okay)[, ]+/i, "").toLowerCase();
    if (before?.act === "model" && last?.model && before.models.length < 2 && /^(how does (it|this|that) work|(the |any )?(other|similar) models?( like (it|this|that))?|models? like (it|this|that))$/.test(saidNow)) {
      const step = await moves(saidNow);
      if (step) return step;
    }
    if (before?.act === "tool" && /^(any |the |which |what |are there (any )?)?stud(y|ies) (on|about|for|with) (it|that|this|the same( subject| topic)?|them)$/.test(saidNow)) return listStudies(asked("studies", before.topic));
    const sayOf = before?.act === "study" && last?.study ? /^what (?:does|did) (?:it|this|the study|they) (?:say|find|show|conclude) (?:about|on) (.+)$/.exec(saidNow)?.[1] : undefined;
    if (sayOf) return aboutStudy(asked("study", sayOf), last!.study);
    // After how to upload: "and how does it get on the site" is about publishing.
    if (/\b(upload\w*|dashboard)\b/i.test(lastSays()) && /\b(get|gets|go|goes|appear\w*|show up|put|visible|public)\b.{0,20}\b(on(to)? (the|your) (web)?site|live|online|public)\b/.test(saidNow)) {
      const own = matchFaq("can I publish my study here");
      if (own) return fromFaq(own.faq);
    }
    if (/^(many )?(thanks?|thank you)( so much| very much| a lot)?[, ]+(\p{L}+)[.! ]*$/iu.test(text) && !candidatePaths(text).length && !placesIn(text).length) return smallTalk("thanks")!;
    // "Which of these is best for land use" on the page that lists the models.
    const listed = !conversation.messages.length ? { "/models": "models", "/results": "studies", "/library": "tools" }[(input.context?.path ?? "").split(/[?#]/)[0].replace(/\/$/, "")] : undefined;
    if (listed === "models" && /^(which|what|are|is|do|does|can)\b.*\b(of these|of them|these|one here)\b/i.test(text) && !/\bmodels?\b/i.test(text)) return aboutModels(asked("model", text.replace(/^.*?\b(?:for|cover\w*|includ\w*|about|on|at)\b/i, "").replace(/^\s*(looking at|studying|understanding|modell?ing)\b/i, "").replace(/[?.!]+$/, "").trim()));
    if (/\b(anything|something) (fun|playful)\b|^(can i )?play( something)?\W*$/i.test(text)) return findTools(asked("tool", "game"));
    if (/^((ok(ay)?|bye|goodbye|thanks?|thank you|cheers|now|then|for now|that('s| is) all|good|and)[,.! ]*){1,5}$/i.test(raw) && /\b(bye|goodbye|thanks?|thank you|cheers|all)\b/i.test(raw)) return smallTalk("thanks")!;
    // Opinions about the models or the site have checked answers.
    const doubt = /\b(models?|numbers?|results?|projections?)\b.*\b(all |always |just |simply |usually )*(wrong|nonsense|useless|a joke|guess(es|work)?|lies)\b/i.test(text) ? matchFaq("can I trust these numbers") : /\bwhy (are|do) you\b.*\b(against|hate|for|like|promot\w*|push\w*)\b|\b(are you|is this( site)?) (against|biased|anti|pro)\b/i.test(text) ? matchFaq("are you biased") : /\b(who|anyone|anybody|somebody)\b.*\b(checked|reviewed|verified|validated|approved)\b/i.test(text) ? matchFaq("who checks the results") : /\bwhich (one|model|of (them|these))?\s*(do|would|should) (you|i) (believe|trust|prefer|pick|choose)\b/i.test(text) ? matchFaq("which model is best") : /\bwho (pays?|paid|funds?|funded|finances?|financed)\b.*\b(this|it|site|website|iam ?paris|you)\W*$/i.test(text) && !here.study && before?.act !== "study" ? matchFaq("who funds IAM PARIS") : undefined;
    if (doubt) {
      // "Gas is clean, why are you against it": gas stays the subject.
      const [subject] = doubt.faq.id === "neutral" ? candidatePaths(text) : [];
      if (subject) remember(asked("data", variableName(subject), { ask: "trend", places: placesIn(text).length ? placesIn(text) : ["World"] }));
      return fromFaq(doubt.faq);
    }
    if (/^(ok(ay)?[, ]+)?(fair enough|makes sense|understood|alright|got it|no worries)( then| thanks?)?[.! ]*$/i.test(text)) return smallTalk("ok good")!;
    if (/\b(no|not? (sure|any)|don'?t (know|have an?)) (idea|clue|sure)?\s*(of )?where (to|do i|should i) (begin|start)\b|^where to (begin|start)\b/i.test(raw)) return { ...smallTalk("what can you do")!, headline: "Start with a question, a study or a model." };
    // Paying to use the site, not what is under discussion.
    const free = /\b(cost|pay|charge|free)\b.*\b(use|using|read|download)\b.*\b(this|it|the site|here|the data)\W*$/i.test(text) ? matchFaq("Is IAM PARIS free to use?") : undefined;
    if (free) return fromFaq(free.faq);
    const team = /^(and |so |ok )?(who|whom) (can|could|do|should|may) (i|we) (ask|contact|talk to|speak to|write to|call|email)\b/i.test(text) ? matchFaq("How do I contact the team?") : undefined;
    if (team) return fromFaq(team.faq);
    const layout = /\b(how|what)\b.*\b(data|dataset|numbers|csv)\b.*\b(structured?|organi[sz]ed|laid out|format\w*|look like)\b/i.test(text) && !candidatePaths(text).length ? matchFaq("What is the IAMC format?") : undefined;
    if (layout) return fromFaq(layout.faq);
    const talk = smallTalk(text, { study: studyByCode(here.study)?.title, model: here.model ? modelSheet(here.model)?.name : undefined, chart: Boolean(chart) });
    if (talk) return talk;
    const sum = await calculation();
    if (sum) return sum;
    if (tools.request) return carryOut(tools.request);
    const twins = await sameModel();
    if (twins) return twins;
    const has = await whatHasData();
    if (has) return has;
    const planned = await byAgent();
    if (planned) return planned;
    const named = await onSubject();
    if (named) return named;
    const leant = await leaning();
    if (leant) return leant;
    const onChart = await aboutChart();
    if (onChart) return onChart;
    const onLast = await onLastAnswer();
    if (onLast) return onLast;
    const studyHere = here.study ?? last?.study;
    if (/^(please )?(open|show me|go to|take me to) (it|that|this|the)( page| study| source| one)?[.!]?$/i.test(text)) {
      const source = conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply?.sources?.find((s) => s.path);
      const study = studyByCode(last?.study);
      const target = study && !(source?.kind === "page") ? { title: study.title, path: study.path, text: study.summary } : source ? { title: source.title, path: source.path!, text: "This is where the last answer comes from." } : undefined;
      if (target) return { kind: "navigation", headline: `“${target.title}” is one click away.`, text: target.text, blocks: [], actions: [{ type: "navigate", label: "Open the page", path: target.path }], followups: study ? nextFor({ topic: "" } as Request, { study: study.code }) : starters() };
    }
    if (/\b(emissions?|energy|electricity|solar|wind|coal|gas|oil)\b.*\band (also )?(which|what|any|list) (other )?stud(y|ies)\b/i.test(text)) {
      const [first] = text.split(/\band (also )?(which|what|any|list) (other )?stud(y|ies)\b/i);
      const numbers = await data({ act: "data", ask: "trend", topic: first, places: placesIn(text), models: [], scenarios: [], years: yearsIn(first), by: "rules", confidence: 1 }, { question: first });
      const list = await listStudies({ act: "studies", topic: "", places: placesIn(text), models: [], scenarios: [], years: [], by: "rules", confidence: 1 });
      return { ...numbers, blocks: [...(numbers.blocks ?? []), ...(list.blocks ?? []).map((b) => (b.type === "cards" ? { ...b, title: list.headline } : b))], studies: list.studies };
    }
    if (before?.act === "study" && last?.study && /^(and |ok |please )*(say (it|that) |explain (it|that) )?in (simple|plain|easy|easier|normal|simpler) (words|terms|english|language)( please)?\W*$/i.test(text)) return aboutStudy(asked("study", "what it found"), last.study);
    const exact = await plainly();
    if (exact) return exact;
    const cited = /\b(cite|citation|reference)\b/i.test(text) ? (studiesNamed(text).codes ?? (/\b(this|it|that)\b/i.test(text) && studyHere ? [studyHere] : undefined)) : undefined;
    const brief = cited?.length === 1 ? studyBrief(cited[0]) : undefined;
    if (brief) return cite(cited![0])!;
    if (studyHere && /\b(here|they|this study|it|this|the study)\b/i.test(text) && before?.act !== "data") {
      const inside = await contents(studyHere);
      if (inside) return inside;
    }
    if (here.study && /^(what (am i|is this|does this)|explain this|summar\w+)\b/i.test(text)) return aboutStudy({ act: "study", topic: "", places: [], models: [], scenarios: [], years: [], by: "rules", confidence: 1 });
    const asksPage = pageAsked(text);
    // "Show me the results" after numbers means those numbers.
    const site = asksPage?.path === "/results" && before?.act === "data" && /^\s*(please )?show\b/i.test(text) ? undefined : asksPage;
    if (site) return toPage(site, `This opens ${pageName(site)}.`);
    const current = here.study || here.model || chart ? undefined : pageAt((input.context?.path ?? "").split(/[?#]/)[0]);
    if (current && current.path !== "/" && /^\s*(help( me)?\W*$|i'?m lost|explain this( page)?|what('s| is| am i| does| can i (do|find|see|get))\b.{0,20}\b(this|here|page|looking at|for)|where (do|should) i start|how does this (page )?work)\b/i.test(text)) return toPage(current, `You are ${/library/.test(current.title) ? "in" : "on"} ${pageName(current)}.`, true);
    if (/^\s*((help,? )?i('?m| am) (lost|confused|new here)|where (do|should) i (start|begin))\b/i.test(text)) return { ...smallTalk("what can you do")!, headline: "Start with a question, a study or a model." };
    if (here.model && /^\s*(what (is|can|does|am i)|explain|describe|tell me about) (this|it|looking at)?\s*(model)?\b/i.test(text)) return profileOf(here.model);
    const defined = /\b(means?|meaning|definition|define|stands? for|abbreviation)\b/i.test(text) ? matchOption(answerOptions, text) : undefined;
    // "And X?" and "show X" continue the conversation; they are not one of the standard questions.
    // After an answer about results, a few words or "it" belong to that answer, unless they name the site.
    const earlierReply = conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply;
    const about = earlierReply && (earlierReply.kind === "result" || earlierReply.kind === "studies" || earlierReply.kind === "apps" || earlierReply.sources?.some((s) => s.kind === "study" || s.kind === "model"));
    const leansOn =
      (about || here.study || here.model) &&
      (text.split(/\s+/).length <= 4 || /\b(it|its|that|this|these|those|they|them)\b/i.test(text)) &&
      !/\b(iam ?paris|sites?|website|platform|accounts?|upload\w*|download\w*|export|licen[cs]\w*|cit\w+|api|studio|save (a|my|the|this) (chart|graph)|share (a|my|the|this)|should i|invest|buy|sell|advice|log ?in|sign|register|contact|privacy|cookies?|language|you|your|chat|trust|peer|open source|median|band|units?|harmoni\w*|median|models? (differ|disagree|give))\b/i.test(text);
    const faq = defined || leansOn || (before && /^\s*(and|what about|how about|show|plot)\b/i.test(text)) ? undefined : matchFaq(text);
    if (faq) return fromFaq(faq.faq);

    status("Reading your question");
    const mode = process.env.REWRITE ?? "gate";
    // "The second one", "what do you need from me": pointing words after something other than
    // numbers or a study, or after an answer that missed, say nothing without what came before.
    const prior = conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply;
    const points = text.split(/\s+/).length <= 10 && !placesIn(text).length && !yearsIn(text).length && !modelsNamed(text).length && !candidatePaths(text).length;
    if (mode === "first" || (mode === "gate" && prior && points && (noAnswer(prior) || !(before?.act === "data" || (before?.act === "model" && last?.model))))) {
      const reply = await inWhole();
      if (reply) return reply;
    }
    const context: Request | undefined = before ?? (chart ? { act: "data", ask: "trend", topic: variableName(chart.filters.variable?.[0] ?? ""), places: (chart.filters.region ?? []).slice(0, 2).map((r) => regionName(r) ?? r), models: [], scenarios: [], years: [], by: "rules", confidence: 1 } : undefined);
    let request = await understand(text, context, tools.write, trace);
    // "Which countries are doing worst on emissions" asks for numbers, whatever a study says of it.
    if (request.act === "study" && request.by !== "rules" && !here.study && /\b(which|what|who)\b.*\b(countr(y|ies)|nations?)\b.*\b(worst|most|highest|biggest|largest|best|lowest|least)\b/i.test(text) && candidatePaths(text).length && !studiesNamed(text).codes) return data(asked("data", /\bemissions\b/i.test(text) && !/\b(methane|sulphur|nitrous)\b/i.test(text) ? "CO2 emissions" : request.topic, { ask: /\b(best|lowest|least)\b/i.test(text) ? "lowest" : "highest", places: placesIn(text), years: yearsIn(text) }));
    // "Same thing in 2050" keeps every place, also the one the reading dropped.
    if (request.act === "data" && request.by !== "rules" && before?.act === "data" && !placesIn(text).length && before.places.length > request.places.length && request.places.length && !/\b(only|just|without|except|drop|remove|leave|both|two|first|second)\b/i.test(text)) request = { ...request, places: before.places };
    // "Give me the numbers" after a study or a question about one place: that place, not the world.
    if (request.act === "data" && request.by !== "rules" && !request.places.length && before && before.act !== "data" && text.split(/\s+/).length <= 8) {
      const asked = conversation.messages.filter((m) => m.role === "user").slice(-4).map((m) => placesIn(m.text ?? "")).filter((p) => p.length).at(-1);
      if (asked) request = { ...request, places: asked.slice(0, 1) };
    }
    // "How expensive is that" about a study is not about the price of this site.
    const discussed = here.study ?? (before?.act === "study" ? last?.study : undefined);
    if (request.act === "platform" && request.by !== "rules" && request.confidence < 0.6 && discussed && /\b(it|that|this|they|those)\b/i.test(text)) return aboutStudy(asked("study", text.replace(/[?.!]+$/, "")), discussed);
    // "How about TIAM" after "does MUSE do hydrogen" asks the same of TIAM.
    if (mode === "gate" && before?.act === "model" && modelsNamed(text).length === 1 && /^(and|how about|what about)\b/i.test(text) && text.split(/\s+/).length <= 5) {
      const reply = await inWhole();
      if (reply) return reply;
    }
    if (mode === "gate" && request.by !== "rules" && request.confidence < 0.6) {
      const reply = await inWhole();
      if (reply) return reply;
    }
    return carryOut(request);
  }

  async function carryOut(request: Request): Promise<Draftless> {
    switch (request.act) {
      case "data":
      case "study":
        return eitherSide(request);
      case "studies":
        return listStudies(request);
      case "model":
        return (await onlyResults()) ?? aboutModels(request);
      case "tool":
        return namedApps(text).length || !curatedPage(text) ? findTools(request) : (openPage(request) ?? findTools(request));
      case "page":
        return openPage(request) ?? (namedApps(text).length ? findTools(request) : platform(request));
      case "platform":
        return platform(request);
      case "chat":
        return smallTalk(request.topic) ?? smallTalk("hello")!;
      case "off":
        // The model calls a question out of scope now and then that a page here answers.
        if ((searchKnowledge(text, { limit: 1 })[0]?.score ?? 0) >= 13) return explain({ ...request, act: "study" });
        return smallTalk("off topic")!;
      default: {
        const known = request.topic.length > 3 && !/\bscenarios?|polic/i.test(request.topic) && request.topic.split(/\s+/).length <= 3 ? matchFaq(request.topic) : undefined;
        return known ? fromFaq(known.faq) : explain(request);
      }
    }
  }

  let answer: Draftless;
  try {
    answer = await respond();
  } catch (error) {
    const known = error instanceof Error && /^The (IAM ?PARIS|results|model registry)/i.test(error.message);
    const theirs = known || (error instanceof Error && /fetch|timeout|aborted|ECONN|status|results/i.test(`${error.name} ${error.message} ${String(error.cause ?? "")}`));
    console.error("[answer]", error);
    trace.push({ subject: "error", question: "Something failed while answering.", options: [], probabilities: {}, ms: 0, source: "policy", outcome: "error", reason: error instanceof Error ? error.message : String(error) });
    answer = {
      kind: "error",
      headline: theirs ? "The results service did not answer properly." : "Something went wrong while I worked that out.",
      text: known ? (error as Error).message : "Nothing is lost: send the question again in a moment. I can still answer questions about studies, models and tools.",
      followups: [say("Try again", raw), say("Which studies are there?"), say("Which models are on IAM PARIS?")],
    };
  }
  // Nothing on the site says it, but the last answer may.
  if (agentAnswered) {
    // It has looked everywhere already.
  } else if (/^(I could not find an(ything| answer)|No page answers that|The model page of .+ does not say|“.+” does not say this)/.test(answer.headline ?? "")) {
    const read = await fromScreen().catch(() => undefined);
    // Read as a follow-up it led nowhere: read it once more as the full question it stands for.
    const whole = read ? undefined : await inWhole().catch(() => undefined);
    if (read) answer = read;
    else if (whole) answer = whole;
  } else if (noAnswer(answer) && conversation.messages.length) {
    const whole = await inWhole().catch(() => undefined);
    if (whole) answer = whole;
  }
  if (answer.kind === "result" && conversation.last) {
    if (kept?.startsWith("calc ")) conversation.last.measure = kept;
    else if (/\bper person\b/i.test(answer.headline ?? "")) conversation.last.measure = "person";
    else if (/\d%/.test(answer.headline ?? "")) conversation.last.measure = kept ?? shareAsked();
  }
  answer = { ...answer, headline: answer.headline && named(answer.headline), text: named(answer.text) };
  if (!tools.whole && !/^(Nothing is left|From now on)/.test(answer.headline ?? "") && (answer.kind === "result" || (filtered && answer.kind === "answer"))) {
    const f = answer.plan?.filters ?? answer.filters ?? {};
    if (exclusions.length) {
      const here = exclusions.some((x) => x.dimension === "modelName") && (f.variable || f.workspace_code) ? await tools.api.distinct("modelName", { workspace_code: f.workspace_code, variable: f.variable, region: f.region }).catch(() => []) : [];
      // A total holds every country in it, also one that is not to be shown.
      const total = new Set((f.region ?? []).map(regionLabel)).size === 1 && /^(world|EU)/i.test(f.region![0]) ? exclusions.filter((x) => x.dimension === "region" && !/^(EU|World)/.test(x.said) && (/^world$/i.test(f.region![0]) || [...europeanUnion].some((c) => samePlace(x.said, c)))).map((x) => x.said) : [];
      answer.text = `${leftOut(exclusions, here)}${total.length ? ` The figure for ${placeName(f.region![0])} is published as one total, so it still includes ${joined(total)}.` : ""} ${answer.text}`.trim();
    } else if (scope.back.length) answer.text = `${joined(scope.back.map((x) => x.said))} ${scope.back.length === 1 ? "is" : "are"} included again. ${answer.text}`;
  }
  if (readAt && answer.kind !== "error") answer.notes = [`The results service does not answer right now. These numbers were read from it ${ago(Date.now() - readAt)}.`, ...(answer.notes ?? [])];
  // A chip that changes nothing says so, instead of the same words again.
  const lastSaid = conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply?.headline;
  if (answer.kind === "result" && answer.headline && answer.headline === lastSaid && (/^(only |same (in|for|under|with) |show \d{4})/i.test(text) || (before?.act === "data" && onlyScope(text) && !yearsIn(text).length))) answer.headline = `That does not change the picture: ${inside(answer.headline)}`;
  // The same results again for a different question: say that they do not answer it.
  const asksAgain = conversation.messages.filter((m) => m.role === "user").at(-1)?.text?.trim().toLowerCase() === typed.toLowerCase();
  const saidLately = conversation.messages.filter((m) => m.role === "assistant").slice(-3).map((m) => m.reply?.headline);
  if (!agentAnswered && !scope.redo && answer.kind === "result" && answer.headline && saidLately.includes(answer.headline) && !asksAgain && !/\b(back|again|return|undo|summar\w+)\b/i.test(text) && (answer.headline === lastSaid || !placesIn(text).length) && !/^(show|open)\b|^(yes|ok)\W*$/i.test(text)) {
    // "OK, passenger" after freight: the word nothing here has numbers for.
    const now = conversation.last ? parseLine(conversation.last.line) : undefined;
    const fresh = (now?.topic.toLowerCase().match(/\p{L}{4,}/gu) ?? []).filter((w) => before && !before.topic.toLowerCase().includes(w.slice(0, 5)) && text.toLowerCase().includes(w.slice(0, 5)) && !/^(only|just|from|with|that|this|emissions?|energy|total|show|about|global|world\w*|data|numbers?|biggest|highest|lowest|much|many|sector)$/.test(w));
    const missing = before?.act === "data" && fresh.length ? (text.toLowerCase().includes(fresh.slice(0, 2).join(" ")) ? fresh.slice(0, 2).join(" ") : joined(fresh.slice(0, 2))) : undefined;
    const again = yearsIn(text).length === 1 && text.split(/\s+/).length <= 4;
    const read = missing || again ? undefined : await fromScreen().catch(() => undefined);
    const whole = missing || again || read || candidatePaths(text).length ? undefined : await inWhole(true).catch(() => undefined);
    const simpler = /\b(mean|simpl\w+|easier|short|sentence|explain|again)\b/i.test(text);
    const sameYear = yearsIn(text).length === 1 && text.split(/\s+/).length <= 4;
    const ends = answer.plan?.rows.flatMap((row) => Object.keys(row.years).filter((y) => typeof row.years[y] === "number")).sort().at(-1);
    if (read) answer = { ...answer, ...read, blocks: [] };
    else if (whole && whole.headline !== answer.headline) answer = whole;
    else {
    answer.text = simpler || sameYear ? answer.text : `${answer.headline} ${answer.text}`;
    answer.headline = simpler ? `In short: ${inside(answer.headline)}` : sameYear && !answer.headline.includes(yearsIn(text)[0]) && ends && ends < yearsIn(text)[0] ? `These results stop in ${ends}: ${inside(answer.headline)}` : sameYear ? `That was already for ${yearsIn(text)[0]}: ${inside(answer.headline)}` : missing ? `There are no separate numbers for ${missing}; this is the nearest there is.` : "These results do not answer that; this is what they do show.";
    const topic = before?.topic ?? "CO2 emissions";
    answer.followups = [say("How far do the models agree?"), say("Which model is highest in 2050?"), say("What data does IAM PARIS have?"), ...(before?.places.length ? [say(`Compare with the world`, `Compare ${topic} in ${before.places[0]} with the world`)] : [])];
    }
  }
  // Never an answer that leads nowhere: the pages nearest to the question, when it names none itself.
  const leads = Boolean(answer.actions?.length || answer.plan || answer.sources?.some((s) => s.path ?? s.url) || answer.blocks?.some((b) => b.type === "cards" && b.items.length));
  if (!leads && (answer.kind === "answer" || /^Sorry/.test(answer.headline ?? ""))) {
    const near = unique(passageCards(searchKnowledge(text, { limit: 5 }).map((h) => h.passage).filter((p) => p.path))).slice(0, 2);
    answer.blocks = [...(answer.blocks ?? []), { type: "cards", title: "Related", items: near.length ? near : [{ kind: "page", title: "Results", summary: "All published studies, with their findings and data.", path: "/results" }] }];
  }
  const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const about = (label: string) => facetKeys.flatMap((k) => namedFacets(k, label).map((f) => `${k}:${f.id}`));
  const within = answer.kind === "studies" ? answer.selection?.flatMap((s) => s.values.map((v) => `${s.key}:${v.id}`)) ?? [] : [];
  const leadsOn = (f: Followup) => {
    if (!works(f) || (answer.kind === "result" && repeats(f.text, answer.filters))) return false;
    const on = within.length ? about(/^Studies about (.+)$/.exec(f.text)?.[1] ?? "") : [];
    return !on.length || on.some((x) => !within.includes(x));
  };
  const offered = [...(answer.followups ?? []).filter(leadsOn), ...(answer.kind === "error" ? [] : [say("Which studies are there?", "Which studies are on IAM PARIS?"), say("What can I do here?")])];
  const enough = Math.max(2, (answer.followups ?? []).filter(leadsOn).length);
  const followups = offered.filter((f, i, all) => (answer.kind === "error" || plain(f.text) !== plain(text)) && all.findIndex((g) => plain(g.label) === plain(f.label) || plain(g.text) === plain(f.text)) === i).slice(0, Math.min(4, enough));
  const blocks = answer.blocks?.filter((b: Block) => !("items" in b) || b.items.length) ?? [];
  conversation.pending = undefined;
  return { ...answer, followups, blocks, title: answer.title ?? answer.headline, trace, ms: Math.round(performance.now() - started) };
}
export { regionLabel };
