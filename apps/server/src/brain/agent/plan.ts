import { z } from "zod";
import type { ChartContext, Conversation, Decision, Focus, PageContext, Reply } from "../../shared/types.ts";
import type { CompleteJson } from "../llm.ts";
import { modelLabel, regionLabel, scenarioName, variableName } from "../names.ts";
import { studiesNamed } from "../data.ts";
import { askedWords, fullModels, projectNamed } from "../subject.ts";
import { modelsNamed, placesIn, unknownPlace, yearsIn } from "../understand.ts";
import { candidatePaths } from "../variables.ts";
import { factNames, type FactName } from "./attributes.ts";
import type { Evidence } from "./types.ts";

/**
 * The one call in which the model reads the conversation: the message as a full question, and what
 * to look up for it. Everything the visitor sees is made by code or checked by it afterwards.
 */
export const toolNames = [
  "numbers",
  "read",
  "model",
  "study",
  "list_studies",
  "list_models",
  "list_tools",
  "help",
  "reshape",
  "other",
] as const;
export type ToolName = (typeof toolNames)[number];
export const Plan = z.strictObject({
  question: z.string(),
  actions: z
    .array(z.strictObject({ tool: z.enum(toolNames), item: z.int().min(0).max(8), about: z.string().max(60), facts: z.array(z.enum(factNames)).max(5).optional() }))
    .min(1)
    .max(2),
});
export type Action = { tool: ToolName; item: number; about: string; facts?: FactName[] };
export type Planned = { question: string; actions: Action[]; repaired: string[] };
/** `facts` may be missing: a plan from an older prompt, or cut short by the grammar. */
export const planSchema = z.toJSONSchema(Plan) as Record<string, unknown>;

/** Never changes, so Ollama keeps it evaluated between turns. What changes comes in the message after it. */
export const planPrompt = `You read the chat of a visitor of IAM PARIS, a site with results of climate and energy scenario models, and plan how to answer the last message, M. You do not answer it. Reply with JSON.

First write M as a full English question that can be read without the chat. Replace "it", "that", "both", "there" and "the first" by the measure, place, year, study, model or tool that was shown. When M only changes one thing ("and Peru?", "only 2040", "in TWh"), take the last Q and change that one thing: keep its measure, place, years and scenario. When M asks something new, do not repeat the last Q. Keep every name, place and year of M. Never add a year or a name that nobody said.
Then choose the lookup, or two when M asks two different things, in the order asked:
- numbers: values from model results: a quantity for a place or year, a trend, share, chart, ranking, comparison
- read: what the texts say: reasons, effects, measures, barriers, whether something works, what a word means
- help: how to do something on this site: make a chart, upload, file format, download, licence, reuse, account, contact, funding
- model: named models: what they are or cover, who made them, their code, how they differ
- study: one study, project or page: what it is about, what it found, who did it, citation, its models
- list_studies: find studies or pages on a subject or place, or that use certain models
- list_models: find which models do something or come from somewhere
- list_tools: find an app, map, game or dataset in the library
- reshape: the last answer again as a table, shorter or in simple words
- other: a remark, a subject far from climate and energy, advice, or something a website cannot do
item is the number of the Found line that answers M, or 0. about is the subject in a few words. facts, for model and study only, names what is asked about it; else [].

Examples from other chats, never to be used for this one
Q: What is the share of wind in Denmark's electricity in 2040?
A: Wind is 71% of electricity generation in Denmark in 2040.
M: and Norway?
{"question":"What is the share of wind in Norway's electricity in 2040?","actions":[{"tool":"numbers","item":0,"about":"wind share of electricity","facts":[]}]}
Q: How much coal does Poland use?
A: Primary energy from coal in Poland falls by half by 2050.
M: why is that
{"question":"Why does the use of coal in Poland fall?","actions":[{"tool":"read","item":0,"about":"why coal falls in Poland","facts":[]}]}
Q: How do PROMETHEUS and FORECAST differ?
A: PROMETHEUS is a simulation model, FORECAST a bottom-up one.
M: which studies have both, and who made the first?
{"question":"Which studies use both PROMETHEUS and FORECAST, and who made PROMETHEUS?","actions":[{"tool":"list_studies","item":0,"about":"PROMETHEUS and FORECAST","facts":[]},{"tool":"model","item":0,"about":"PROMETHEUS","facts":["maker"]}]}
Subject: study “Circularity in EU plastic packaging”
Found:
1 study “Circularity in EU plastic packaging”: main findings
2 tool “Plastics map”: where plastic is made
M: what does it conclude? and is there a map
{"question":"What does the study “Circularity in EU plastic packaging” conclude, and is there a map of plastics?","actions":[{"tool":"study","item":1,"about":"plastic packaging","facts":["findings"]},{"tool":"list_tools","item":2,"about":"map of plastics","facts":[]}]}
M: write me a poem on that
{"question":"Can you write a poem about plastic packaging?","actions":[{"tool":"other","item":0,"about":"write a poem","facts":[]}]}`;

const clip = (s: string, words: number) => {
  const all = s.replace(/\s*\[\d+\]/g, "").replace(/\s+/g, " ").trim().split(" ");
  return all.length > words ? `${all.slice(0, words).join(" ")}…` : all.join(" ");
};
const focusLine = (f: Focus) => {
  const limits = [...(f.places ?? []), ...(f.models ?? []), ...(f.scenarios ?? []), ...(f.years?.length === 1 ? f.years : [])];
  return `${f.kind} “${f.kind === "data" && f.topic ? f.topic : f.title}”${limits.length ? ` (${limits.slice(0, 6).join(", ")})` : ""}`;
};

const shownNumbers = (conversation: Readonly<Conversation>) => conversation.messages.flatMap((m, i) => (m.role === "assistant" && m.reply?.kind === "result" && m.reply.filters?.variable?.length ? [{ i, filters: m.reply.filters, years: m.reply.years ?? [] }] : []));
/** "The two" and "both" after two answers with numbers: one measure for two places, or two measures for one place. */
export function bothShown(conversation: Readonly<Conversation>): string | undefined {
  const list = shownNumbers(conversation);
  const now = list.at(-1);
  if (!now) return undefined;
  const names = (x: typeof now) => ({ measure: [...new Set(x.filters.variable!.map(variableName))], places: [...new Set((x.filters.region ?? []).map(regionLabel))] });
  const a = names(now);
  if (a.places.length > 1 || a.measure.length > 1) return `${a.measure.slice(0, 3).join(" and ")} in ${a.places.slice(0, 4).join(" and ")}`;
  for (const other of list.slice(0, -1).reverse()) {
    const b = names(other);
    if (b.measure.length > 1 || b.places.length > 1) continue;
    const sameMeasure = a.measure[0] === b.measure[0];
    const samePlace = a.places[0] === b.places[0];
    if (sameMeasure === samePlace) continue;
    const years = now.years.length === 2 ? `, ${now.years.join(" to ")}` : "";
    return sameMeasure ? `${a.measure[0]} in ${b.places[0]} and ${a.places[0]}${years}` : `${b.measure[0]} and ${a.measure[0]} in ${a.places[0]}${years}`;
  }
  return undefined;
}
/** "Back to the price": the last question that was about that. */
function returned(conversation: Readonly<Conversation>, text: string): string | undefined {
  const words = askedWords(text.replace(/\b(back|instead|again)\b/gi, " ")).filter((x) => x.length > 3).map((x) => x.slice(0, 6));
  if (!words.length || !/\bback to\b/i.test(text)) return undefined;
  for (const { i } of shownNumbers(conversation).reverse()) {
    const asked = askedBefore(conversation, i);
    if (asked && words.some((x) => asked.toLowerCase().includes(x))) return asked;
  }
  return undefined;
}
/** The question as it was understood, which says more than "and industry?" to whoever reads on. */
export function askedBefore(conversation: Readonly<Conversation>, at = -1): string | undefined {
  const { messages } = conversation;
  const i = at < 0 ? messages.findLastIndex((m) => m.role === "assistant") : at;
  return messages[i]?.reply?.trace?.findLast((d) => d.subject === "asked")?.choice ?? messages[i - 1]?.text;
}
/** What the numbers of a reply were: measure, places, scenarios, models and years, in words. */
export function shownIn(reply?: Partial<Reply>): string {
  const f = reply?.filters;
  if (!f?.variable?.length) return "";
  const some = (list: string[] | undefined, name: (x: string) => string, most: number) => (list?.length ? `${[...new Set(list.map(name))].slice(0, most).join(", ")}${list.length > most ? ", …" : ""}` : "");
  const years = reply?.years?.length ? (reply.years.length > 2 ? `${reply.years[0]} to ${reply.years.at(-1)}` : reply.years.join(" and ")) : "";
  return [some(f.variable, variableName, 3), some(f.region, regionLabel, 4), years, some(f.scenario, scenarioName, 3), f.modelName?.length && f.modelName.length <= 7 ? `models ${some(f.modelName, modelLabel, 7)}` : ""].filter(Boolean).join("; ");
}
/** What was said, short: the question, the headline and what was shown with it. */
export function said(conversation: Readonly<Conversation>, exchanges = 2): string[] {
  const { messages } = conversation;
  return messages
    .flatMap((m, i) => (m.role === "user" && messages[i + 1]?.role === "assistant" ? [i] : []))
    .slice(-exchanges)
    .map((i, n, all) => {
      const reply = messages[i + 1].reply;
      const listed = reply?.blocks?.flatMap((b) => (b.type === "cards" ? b.items.map((x) => x.title) : [])) ?? [];
      const last = n === all.length - 1;
      const shown = shownIn(reply);
      return `Q: ${clip(askedBefore(conversation, i + 1) ?? messages[i].text, last ? 36 : 24)}\nA: ${clip(reply?.headline || reply?.text || messages[i + 1].text, last ? 32 : 18)}${shown ? `\nShown: ${shown}` : ""}${listed.length ? `\nList: ${listed.slice(0, last ? 6 : 3).map((t, k) => `${k + 1} ${clip(t, 9)}`).join("; ")}` : ""}`;
    });
}
export const candidateLine = (e: Evidence, n: number) =>
  `${n} ${e.kind === "docs" ? "help" : e.kind} “${clip(e.title.replace(/_/g, " "), 10)}”: ${e.heading && e.heading.length < 60 ? `${e.heading}. ` : ""}${clip(e.text, 9)}`;

export type PlanInput = {
  text: string;
  conversation: Readonly<Conversation>;
  context?: PageContext;
  chart?: ChartContext;
  focus?: Focus;
  /** Models shown as cards with the last answer. */
  models?: string[];
  /** A list item the message points at ("the second one"). */
  item?: { kind: Focus["kind"]; title: string };
  candidates: Evidence[];
};
export function planMessage({ text, conversation, context, chart, focus, item, candidates }: PlanInput): string {
  const page = context?.path && context.path !== "/" ? clip(context.title || context.path, 12) : "";
  const drawn = chart?.filters.variable?.length
    ? `chart “${variableName(chart.filters.variable[0])}”${chart.filters.region?.length ? ` (${chart.filters.region.slice(0, 3).map(regionLabel).join(", ")})` : ""}`
    : "";
  return [
    "This chat:",
    page && `Page: ${page}`,
    (item ?? focus) && `Subject: ${item ? `${item.kind} “${item.title}”` : focusLine(focus!)}`,
    !focus && drawn && `Subject: ${drawn}`,
    ...said(conversation),
    candidates.length > 0 && `Found:\n${candidates.slice(0, 8).map((e, i) => candidateLine(e, i + 1)).join("\n")}`,
    `M: ${clip(text, 80)}`,
  ]
    .filter(Boolean)
    .join("\n");
}

const numbersIn = (s: string) => (s.replace(/\bco2e?\b/gi, "").match(/\d+(?:[.,]\d+)?/g) ?? []).map((x) => x.replace(",", "."));
/** Names in capitals ("TIAM", "EU-TIMES"), without the everyday short forms. */
const capitals = (s: string) =>
  (s.match(/\b[A-Z][\w-]*[A-Z][\w-]*/g) ?? []).map((x) => x.toLowerCase()).filter((x) => !/^(co2e?|ch4|ghgs?|eu|eu27|us|usa|uk|uae|ndcs?|iams?|paris|gdp|ccs|cge|ltts?|evs?|pv)$/.test(x));

/** What of a rewritten question nobody said: numbers, years, places, models and other names. */
export function invented(full: string, heard: string): string[] {
  const low = heard.toLowerCase();
  const there = new Set(numbersIn(heard));
  const places = placesIn(heard);
  const models = [...modelsNamed(heard), ...fullModels(heard).models.map((m) => m.name)].map((m) => m.toLowerCase());
  return [
    ...numbersIn(full).filter((n) => !there.has(n)),
    ...placesIn(full).filter((p) => p !== "World" && !places.includes(p)),
    ...modelsNamed(full).filter((m) => !models.some((x) => x.startsWith(m.toLowerCase())) && !low.includes(m.toLowerCase())),
    ...capitals(full).filter((n) => !low.includes(n)),
  ];
}

const pointing = /\b(it|its|that|this|these|those|they|them|their|there|he|she|here|one|ones|same|such)\b/i;
/** The message read with the subject under discussion, when the model's own wording cannot be used. */
export function plainQuestion(text: string, focus?: Pick<Focus, "title" | "kind">): string {
  const bare = text.replace(/[?!.\s]+$/, "");
  if (!focus || focus.kind === "page" || bare.toLowerCase().includes(focus.title.toLowerCase())) return text;
  // A tool that was named does not limit what is asked for next.
  return pointing.test(text) || (focus.kind !== "tool" && bare.split(/\s+/).length <= 6) ? `${bare}, about ${/^(study|project|model)$/.test(focus.kind) ? `the ${focus.kind} ` : ""}“${focus.title}”?` : text;
}

/** A charge of bias, which has a checked answer. */
export const charged = /\b(biase?d?|propaganda|lobby\w*|agenda)\b|\bsay what\b.{0,30}\bwants?\b/i;
const aboutPaper = /\b(cit(e|ation|ed|ing)|quot(e|ed|ing)|publish\w*|journal|doi|authors?|the link|peer[- ]review\w*|licen[cs]e)\b/i;
export const isToolWord = /\b(tools?|apps?|maps?|games?|simulat\w+|calculat\w+|dashboards?|datasets?|databases?|trackers?|explorers?|atlas|library|play|classroom|software|website)\b/i;
const modelRecord = /\b(source code|the code|code for|github|repositor\w+|who (made|makes|built|develop\w*|runs|owns)|developers?|used (in|by|for)|which stud(y|ies)|any stud(y|ies)|cover\w*|include\w*)\b/i;
/** Whether the question is about the measure of something, so that rows could answer it. */
const measured = (question: string) => candidatePaths(question.replace(/“[^”]*”/g, " ")).length > 0;
/** The tool, where the wording or the names in the question leave no doubt that another one is meant. */
export function settle(tool: ToolName, text: string, question: string, about = "", subject?: Pick<Focus, "kind"> & Partial<Focus>, picked?: Evidence, listed = 0): ToolName {
  const focus = subject;
  const models = new Set([...modelsNamed(question).filter((m) => m !== "OPEN" || /\bOPEN-/.test(question)), ...fullModels(question).models.map((m) => m.name.split(/[\s_-]/)[0])]).size;
  // "Can you say it easier": the last answer in other words.
  if (focus && focus.kind !== "data" && text.split(/\s+/).length <= 7 && /\b(easier|simpler|shorter|in (simple|plain|easy) (words|terms|english))\b/i.test(text) && pointing.test(text)) return "reshape";
  if (tool === "help" && focus?.kind === "study" && /\bcit(e|ed|ation|ing)\b/i.test(text)) return "study";
  if (charged.test(text)) return "read";
  // Advice is not the site's to give; a stored answer says so.
  if (/\bwhat (would|do|should) (you (recommend|advise|suggest)|we do)\b/i.test(text)) return "other";
  // "Show me India in that study" is about the study, not a search for others.
  if (/^list_/.test(tool) && /\b(this|that|the) (study|project)\b/i.test(text) && /^(study|project)$/.test(focus?.kind ?? "") && !/\b(like|similar|other|another|else)\b/i.test(text)) return "study";
  if (focus?.kind === "data") {
    // "Only GCAM", "compare with GCAM": the numbers of that model, not its page.
    if (tool === "model" && modelsNamed(text).length && text.split(/\s+/).length <= 5 && !/\b(what|who|why|cover\w*|about|difference|differ|model)\b/i.test(text)) return "numbers";
    if (/\b(chart|graph|plot)\b/i.test(text) && !/\b(how|can|may|download|save|export|use)\b/i.test(text) && text.split(/\s+/).length <= 7 && !measured(text)) return "reshape";
    if (/\b(which|what) (study|paper|report|source)\b.{0,20}\b(this|that|it|from|these|those)\b/i.test(text)) return "study";
    if (tool === "study" && measured(question) && !/\b(stud(y|ies)|paper|report|they)\b/i.test(text)) return "numbers";
  }
  // "Which model is that high one", said of a chart.
  if (tool === "list_models" && focus?.kind === "data" && /\b(which|what) (one|model)\b/i.test(text) && !/\bcover\w*|\binclude\w*|\bhandle\w*|\bused\b/i.test(`${text} ${question}`) && text.split(/\s+/).length <= 8) return "numbers";
  if (tool === "list_studies" && /^\W*(what|which|list|show)\b.{0,20}\bmodels\b/i.test(question)) return "list_models";
  // The open study: what it is about, its key points, and what its own subject does.
  const title = focus?.kind === "study" ? focus.title : "";
  if (title && /^(read|other|help)$/.test(tool) && /\b(this|the) (page|study|paper)\b.{0,20}\babout\b|\b(key|main) (points?|messages?|findings?)\b|\btakeaways?\b/i.test(text)) return "study";
  if (title && tool === "numbers" && !placesIn(text).length && !yearsIn(text).length && askedWords(text).some((w) => w.length > 6 && title.toLowerCase().includes(w.slice(0, 7)))) return "study";
  // Which model is highest on a measure is read from the rows, not from the catalogue.
  if (/^(list_models|model)$/.test(tool) && measured(question) && !about.includes("cover") && /\b(most|least|highest|lowest|closest|optimistic|pessimistic|largest|smallest)\b/i.test(question)) return "numbers";
  if (/^list_/.test(tool) && /\b(my|our) (file|data|results)\b|\bupload\w*\b/i.test(text)) return "read";
  if (/^(list_|read)/.test(tool) && focus?.kind === "study" && aboutPaper.test(text) && text.split(/\s+/).length <= 14) return "study";
  if (tool === "read" && (focus?.kind === "project" || focus?.kind === "study") && new RegExp(`\\b(this|that|the) ${focus.kind}\\b`, "i").test(text) && !/\bwhy\b/i.test(text)) return "study";
  if (/^list_/.test(tool) && /\b(raw|underlying) (data|numbers|results)\b|\b(download|csv|excel|api)\b/i.test(question)) return "read";
  // "Anything useful for Kenya" asks for whatever there is, not for an app.
  if (tool === "list_tools" && !isToolWord.test(`${text} ${question}`) && !picked?.app && focus?.kind !== "tool") return "list_studies";
  // One thing about a named model stands in its record.
  if (models === 1 && !measured(question) && /^(read|study|numbers|list_studies|list_models)$/.test(tool) && modelRecord.test(question) && !placesIn(question).length) return "model";
  if (focus?.kind === "data" && /\b(assum\w+|polic(y|ies)|scenarios?)\b.{0,40}\b(these|this|those|the|that) (numbers?|results?|figures?|chart)\b/i.test(text)) return "read";
  if (tool === "study" && !aboutPaper.test(text) && measured(question) && (placesIn(question).length > 0 || yearsIn(question).length > 0) && !/\b(stud(y|ies)|project|paper|report|they|find|found|say|says|conclu\w+)\b/i.test(text)) return "numbers";
  if (tool === "model" && !models && focus?.kind === "project") return "study";
  // A model has to be named to be looked up; "a CGE model" is an idea, "what replaces coal" neither.
  if (tool === "model" && !models && !(listed && pointing.test(text)) && (focus?.kind !== "model" || !/\b(it|its|this|that|they|their|the model)\b/i.test(text))) return /\b(which|what|any|other|similar) models?\b/i.test(question) ? "list_models" : measured(question) && placesIn(question).length > 0 ? "numbers" : "read";
  if (tool === "list_models" && !/\bmodels?\b/i.test(`${question} ${about} ${focus?.kind === "data" ? "" : (focus?.title ?? "")}`)) return placesIn(question).length > 0 ? "list_studies" : "read";
  if (tool === "study" && !/^(study|project)$/.test(focus?.kind ?? "") && !picked?.study && !picked?.project && !studiesNamed(question).codes && !projectNamed(question)) return "read";
  if (tool === "numbers" && !measured(question) && !measured(about) && focus?.kind !== "data" && !/\bhow (much|many|high|low|big|large|fast)\b/i.test(question)) return "read";
  if (tool === "numbers" && /\b(why|what (are|is) the (reasons?|barriers?|obstacles?))\b/i.test(text)) return "read";
  return tool;
}

/** Two everyday English words; a message in another language is always read by the model. */
const inEnglish = (text: string) => new Set(text.toLowerCase().match(/\b(the|is|are|of|to|what|which|how|do|does|did|can|could|will|would|a|an|i|you|for|and|have|has|there|my|me|about|with|by|where|who|why|if|it)\b/g) ?? []).size >= 2;
/** A message that needs nothing from the chat. */
export const standsAlone = (text: string) => text.split(/\s+/).length >= 6 && inEnglish(text) && !pointing.test(text.replace(/\b(is|are|was|were) there\b|\bthere (is|are)\b/gi, " ")) && !/^\W*(and|or|but|so|then|no|not|only|just|what about|how about|versus|vs|compared?)\b/i.test(text);
/* ── A small change of the last question, made by code ──────────────────── */

const sectors = /\b(transport(ation)?|industry|industrial|buildings?|households?|power sector|agriculture|farming|shipping|aviation)\b/i;
const carriers = /\b(coal|natural gas|gas|oil|solar|wind|nuclear|hydropower|hydro|biomass|bioenergy|geothermal|hydrogen|batter(?:y|ies))\b/i;
export const unitWord = /\b(?:in|as) ((?:[TGM]Wh|EJ|PJ|GJ|[GM]t|million tonnes|billion tonnes|tonnes|percent|per ?cent|%|euros?|dollars?)\b(?: please)?|per (?:person|capita|head))/i;
const lead = /^\W*(?:(?:and|ok|okay|so|now|then|but|no|sorry|please|just|only|what|how|about|also|for|in|by|to|i|meant?|we|the|whole|with|show|me|give|it|is|same)\b[\s,.:]*)*/i;
/** "And industry?", "in TWh please", "sorry, I meant wind, and 2030 also": the last question with that changed. */
const widened = /^\W*(?:ok |now |please |and )*(?:remove|drop|clear|without|take off|take away|undo)\b|^\W*(?:i mean |i meant |no,? )?(?:the )?(?:country|state|region|city|sector)\W*$|\b(?:promises?|pledges?|commitments?)\b/i;
export function merged(last: string, text: string): string | undefined {
  let out = bareOf(last);
  let rest = bareOf(text);
  const more = /\b(also|too|as well|add|plus|compare\w*)\b/i.test(text);
  const use = (word: string) => (rest = rest.replace(new RegExp(`(?:\\b(?:in|for|by|from|to|until)\\s+)?${word.replace(/[^\w\s-]/g, ".")}`, "i"), " "));
  let changed = false;
  // "The country", asked back or meant: Georgia the country, not the state.
  const kind = /^\W*(?:i mean |i meant |no,? )?(?:the )?(country|state|region|city|sector|model|scenario)\W*$/i.exec(text)?.[1];
  if (kind && !new RegExp(`\\b${kind}\\b`, "i").test(out)) return `${out} (the ${kind.toLowerCase()})?`;
  // "Remove the scenario filter": the question without what it was narrowed to.
  const off = /^\W*(?:ok |now |please |and )*(?:remove|drop|clear|without|take off|take away|undo)\b.{0,14}?\b(scenario|model|year|filter)s?\b/i.exec(text)?.[1]?.toLowerCase();
  if (off && off !== "filter") {
    const cut = off === "year" ? out.replace(/\s*,?\s*\b(?:in|by|for|until)\s+(?:19|20|21)\d\d\b/gi, "") : off === "model" ? modelsNamed(out).reduce((o, m) => o.replace(new RegExp(`\\s*,?\\s*(?:\\b(?:for|in|of|from|according to|with)\\s+)?\\b${m}[\\w-]*`, "i"), ""), out) : out.replace(/\s*,?\s*\b(?:under|in|with|for)\s+(?:the )?(?:[\w-]+ ){0,3}(?:scenarios?|policies|pledges|targets)\b/gi, "");
    if (cut !== out) return `${cut.replace(/\s+/g, " ").trim()}?`;
  }
  // "If countries keep their promises": the same numbers under the pledges.
  if ((measured(last) || /\b(temperatures?|warming)\b/i.test(last)) && text.split(/\s+/).length <= 9 && /\b(keep|kept|meet|met|honou?r|fulfil\w*|stick to)\b.{0,12}\b(promises?|pledges?|targets?|commitments?|word)\b/i.test(text)) return `${out.replace(/\s*,?\s*\bunder\b.*$/i, "")} under NDC pledges?`;
  // "And LTT?" after "what is NDC" asks what that means.
  const other = /^\W*(?:and|what about|how about)\s+(?:the )?([\w-]+(?: [\w-]+){0,2})\s*(?:[?.!]|$)/i.exec(text)?.[1];
  if (other && /^\W*(?:\w+ )?what (?:is|are|does)\b.{0,40}\b(mean\w*|definition|stand|is)\b|^what (?:is|are) (?:an? |the )?[\w-]+\W*$/i.test(last) && !placesIn(other).length && !yearsIn(other).length) return `What does ${other} mean?`;
  // "In Paris, I mean": a place the results may not have is still the place that was meant.
  const meant = /^\W*(?:no |but |and )*in ([\p{L}-]{3,}(?: \p{L}+)?)(?:,? i mean\w*)?\W*$/iu.exec(text)?.[1].replace(/ i$/i, "");
  if (meant && !placesIn(text).length && !yearsIn(text).length && !unitWord.test(text) && !/^(general|total|short|detail|simple|plain|percent|table|words)\b/i.test(meant)) return `${out} in ${meant.charAt(0).toUpperCase()}${meant.slice(1)}?`;
  for (const kind of [sectors, carriers]) {
    const [now, old] = [kind.exec(rest)?.[0], kind.exec(out)?.[0]];
    if (now && old && now.toLowerCase() !== old.toLowerCase()) {
      out = out.replace(old, now);
      use(now);
      changed = true;
    }
  }
  const years = yearsIn(text);
  if (years.length) {
    const had = [...new Set(out.match(/\b(?:19|20|21)\d\d\b/g) ?? [])];
    const all = more ? [...new Set([...had, ...years])].sort() : years;
    const bare = had.length ? out.replace(/\s*(?:\b(?:in|by|for|until|between|from)\s+)?\b(?:19|20|21)\d\d\b(?:\s*(?:,|and|vs\.?|to|or|-)\s*(?:(?:19|20|21)\d\d))*/i, " ").trim() : out;
    out = `${bare} in ${all.join(" and ")}`;
    years.forEach(use);
    changed = true;
  }
  const places = placesIn(text);
  if (places.length) {
    const had = placesIn(out);
    const at = had.map((p) => new RegExp(`\\b${p}\\b`, "i")).find((re) => re.test(out));
    const now = places.join(" and ");
    out = more ? `${out}, and ${now}` : at ? out.replace(at, now) : had.length ? `${out}, but for ${now}` : `${out} in ${now}`;
    places.forEach(use);
    changed = true;
  }
  const unit = unitWord.exec(text)?.[1]?.replace(/ please$/i, "");
  if (unit) {
    out = `${out}, ${/^per/i.test(unit) ? "" : "in "}${unit}`;
    rest = rest.replace(unitWord, " ");
    changed = true;
  }
  rest = rest.replace(lead, "").replace(/\b(and|also|too|please|then|now|as well|instead|or|the|for|in|whole|only|ok|vs)\b|[^\p{L}\p{N}%]+/giu, " ").trim();
  // Anything left over is more than a small change.
  return changed && !rest ? `${out.replace(/\s+/g, " ").replace(/ ,/g, ",")}?` : undefined;
}

const bareOf = (s: string) => s.replace(/[?!.\s]+$/, "");
const correctsYear = (text: string) => yearsIn(text).length > 0;
/** Hold the plan against what was really said, and mend it where code can. */
export function repair(raw: z.infer<typeof Plan>, input: PlanInput): Planned | undefined {
  const repaired: string[] = [];
  const heard = [input.text, input.context?.title, input.context?.path, input.focus?.title, input.focus?.topic, ...(input.focus?.places ?? []), ...(input.focus?.models ?? []), ...(input.focus?.scenarios ?? []), ...(input.focus?.years ?? []), input.item?.title, ...(input.focus?.listed ?? []).map((l) => l.title), ...said(input.conversation, 4), ...input.conversation.messages.filter((m) => m.role === "user").slice(-4).map((m) => m.text), ...(input.chart?.filters.region ?? []).map(regionLabel)]
    .filter(Boolean)
    .join("\n");
  // "Forget Germany. Which model…": what is dropped is not asked about.
  const forgotten = /^\W*(?:ok |no |please )*(?:forget|never ?mind|leave|not)\b[^.!?;,]{0,40}[.!;,]\s*(.{12,})$/i.exec(input.text)?.[1];
  if (forgotten) input = { ...input, text: forgotten };
  const { text, focus, item, candidates } = input;
  let question = raw.question.replace(/\s+/g, " ").replace(/^["“](.*)["”]$/, "$1").replace(/\s*[—–]\s*/g, ", ").replace(/(^|\s)['‘]([^'’]{4,90})['’](?=[\s,.?]|$)/g, "$1“$2”").trim();
  // A message that points at nothing and is whole says it better than a copy of it.
  if (question !== text && standsAlone(text)) question = text;
  // The question before, given again in place of the new one.
  const earlier = returned(input.conversation, text);
  const lastAsked = earlier ?? askedBefore(input.conversation);
  const same = (a: string, b: string) => { const [x, y] = [a, b].map((s) => new Set(askedWords(s))); return x.size > 2 && [...x].filter((v) => y.has(v)).length / x.size >= 0.7; };
  const again = question !== text && text.split(/\s+/).length >= 6 && [lastAsked, ...input.conversation.messages.flatMap((m) => (m.role === "user" ? m.text : []))].some((q) => q && same(question, q) && same(q, question) && !same(question, text));
  if (again || /\b(in|from) the (context|chat|conversation)\b/i.test(question)) {
    question = plainQuestion(text, item ?? focus);
    repaired.push("It gave the question before again");
  }
  // A small change of the last question: whatever it did not change is still there.
  const small = lastAsked && text.split(/\s+/).length <= 12 ? merged(lastAsked, earlier ? text.replace(/^.*?\bback to\b(?: the| that)? \p{L}+\W*/iu, "and ") : text) : undefined;
  const pair = /\b(both|the two|either of (them|the two)|them)\b/i.test(text) && text.split(/\s+/).length <= 10 && focus?.kind === "data" && !/\b(stud(y|ies)|models?|tools?)\b/i.test(text) ? bothShown(input.conversation) : undefined;
  if (pair) {
    const lead = bareOf(text).replace(/\b(?:of )?(both|the two|either of (?:them|the two)|them)\b/gi, " ").replace(/^\W*(?:(?:so|and|ok|now)\b\W*)+/i, "").replace(/\s+([,.])/g, "$1").replace(/\s+/g, " ").trim();
    return { question: `${lead.charAt(0).toUpperCase()}${lead.slice(1)}: ${pair}?`, actions: [{ tool: "numbers", item: 0, about: pair.slice(0, 60) }], repaired: ["Both that were shown"] };
  }
  if (small) {
    const kept = (list: (s: string) => string[]) => list(small).every((x) => list(question).includes(x));
    const word = (re: RegExp) => (s: string) => [re.exec(s)?.[0].toLowerCase() ?? ""].filter(Boolean);
    if (again || earlier || widened.test(text) || bareOf(question) === bareOf(lastAsked!) || ![placesIn, yearsIn, word(sectors), word(carriers), word(unitWord)].every(kept)) {
      question = small;
      repaired.push("The last question with that one change");
    }
  }
  // "Did they find it feasible", left as it was, still needs its subject.
  if (bareOf(question).toLowerCase() === bareOf(text).toLowerCase() && text.split(/\s+/).length <= 9 && /\b(it|its|that|this|these|those|they|them|their)\b/i.test(text)) question = plainQuestion(text, item ?? focus);
  const years = yearsIn(text);
  // A year the visitor typed is never lost to a garbled one.
  const wrong = invented(question, heard);
  // Now and then this model copies a line of its instructions.
  const start = question.toLowerCase().slice(0, 40);
  const copied = planPrompt.toLowerCase().includes(start) && !heard.toLowerCase().includes(start.slice(0, 20));
  if (wrong.length && years.length === 1 && wrong.length === 1 && /^\d/.test(wrong[0])) {
    question = question.replace(wrong[0], years[0]);
    repaired.push(`${wrong[0]} was not said; ${years[0]} was`);
  } else if (copied || wrong.length || question.length < 3 || question.length > 400) {
    question = plainQuestion(text, item ?? focus);
    repaired.push(wrong.length ? `Nobody said ${wrong.join(", ")}` : "No usable question");
  }
  // The words of the message itself have to be in it: "and air pollution" is not the last question again.
  const own = askedWords(text).filter((w) => w.length > 4);
  const dropped = own.filter((w) => !question.toLowerCase().includes(w.slice(0, 5)));
  if (inEnglish(text) && own.length && own.length <= 4 && dropped.length === own.length && !repaired.length && !correctsYear(text)) {
    question = plainQuestion(text, item ?? focus);
    repaired.push(`It left out ${dropped.join(", ")}`);
  }
  // "And GEM-E3?" asks of it what was asked of the model before.
  const model = modelsNamed(text).filter((m) => !question.toLowerCase().includes(m.toLowerCase()));
  if (model.length === 1 && text.split(/\s+/).length <= 5) {
    const asked = input.conversation.messages.filter((m) => m.role === "user").at(-1)?.text ?? "";
    const old = modelsNamed(asked);
    const name = new RegExp(`\\b${model[0]}[\\w-]*`, "i").exec(text)?.[0] ?? model[0];
    question = old.length === 1 ? asked.replace(new RegExp(`\\b${old[0]}[\\w-]*`, "i"), name) : `${bareOf(question)}, for ${name}?`;
    repaired.push(`Put back ${name}`);
  }
  const lost = years.filter((y) => !question.includes(y) && !new RegExp(`\\b(?:not|no|pas|nicht|instead of) (?:(?:in|en|by) )?${y}`, "i").test(text));
  if (lost.length && years.length <= 2) {
    question = `${question.replace(/[?!.\s]+$/, "")} in ${lost.join(" and ")}?`;
    repaired.push(`Put back ${lost.join(", ")}`);
  }
  const places = placesIn(text).filter((p) => !placesIn(question).includes(p));
  if (places.length && !/\b(not|without|except|drop|remove|leave out)\b/i.test(text)) {
    question = `${question.replace(/[?!.\s]+$/, "")} (${places.join(", ")})?`;
    repaired.push(`Put back ${places.join(", ")}`);
  }
  // Numbers asked in a few words are for the place the talk was about, and of what was shown.
  const wordCount = text.split(/\s+/).length;
  const lead = settle(raw.actions[0].tool, text, question, raw.actions[0].about, item ?? focus, candidates[raw.actions[0].item - 1], input.models?.length);
  if (lead === "numbers" && lastAsked && wordCount <= 10 && !item) {
    const held = placesIn(lastAsked).length ? placesIn(lastAsked) : (focus?.kind === "data" ? (focus.places ?? []) : []);
    if (held.length && !held.includes("World") && !placesIn(question).length && !unknownPlace(question) && !/\b(world\w*|global\w*|countr(y|ies) (that|with|which)|which countr\w+|everywhere|most|top)\b/i.test(text)) {
      question = `${bareOf(question)} in ${held.slice(0, 3).join(" and ")}?`;
      repaired.push(`Still about ${held.join(", ")}`);
    }
    if (!measured(question) && focus?.kind === "data" && focus.topic && !question.includes(focus.topic)) {
      question = `${bareOf(question)}, of ${focus.topic}${placesIn(question).length || !focus.places?.length ? "" : ` in ${focus.places.slice(0, 3).join(" and ")}`}?`;
      repaired.push("Of what was shown");
    }
  }
  // "For the country as a whole": the one the last answers were about.
  const country = /\b(?:the|this|that) (?:whole )?country\b/i.test(text) && !placesIn(question).length ? input.conversation.messages.slice(-4).reverse().flatMap((m) => placesIn(m.reply ? `${m.reply.headline ?? ""} ${m.reply.text}` : m.text)).find((p) => p !== "World") : undefined;
  if (country) {
    question = `${bareOf(question).replace(/\s*(?:for|in|of) (?:the|this|that) (?:whole )?country(?: as a whole)?\b/i, "")} in ${country}?`;
    repaired.push(`The country is ${country}`);
  }
  /** Its question was about something else, so its reading of the subject is worth nothing either. */
  const strayed = copied || (wrong.length > 0 && question === plainQuestion(text, item ?? focus));
  // "My country is Georgia, have you it?" after numbers asks them for that country.
  const place = placesIn(text)[0] ?? unknownPlace(text);
  if (focus?.kind === "data" && focus.topic && place && text.split(/\s+/).length <= 9 && !candidatePaths(text).length && !/^(numbers|list_tools)$/.test(raw.actions[0].tool) && /\b(have|got|data|numbers?|country|what about|how about)\b/i.test(text) && !/\b(why|stud(y|ies)|barriers?)\b/i.test(text)) {
    question = `${focus.topic.charAt(0).toUpperCase()}${focus.topic.slice(1)} in ${place}`;
    repaired.push(`The same numbers for ${place}`);
    return { question, actions: [{ tool: "numbers", item: 0, about: focus.topic }], repaired };
  }
  // "No, compare the models instead", said of the chart.
  if (focus?.kind === "data" && focus.topic && /\bcompare\b.{0,12}\bmodels\b/i.test(text) && text.split(/\s+/).length <= 7) {
    const where = (focus.places ?? []).filter((p) => p !== "World");
    question = `Compare the models for ${focus.topic}${where.length ? ` in ${where.join(" and ")}` : ""}`;
    return { question, actions: [{ tool: "numbers", item: 0, about: focus.topic }], repaired: [...repaired, "The same numbers, model by model"] };
  }
  // "And deforestation", after a tool about something else.
  const next = focus?.kind === "tool" && text.split(/\s+/).length <= 8 ? /^\W*(?:ok(?:ay)? |so )*(?:and|what about|how about|or) (?:(?:something|anything|one|any|some) (?:about|on|for) )?(.+?)[?.!\s]*$/i.exec(text)?.[1].trim() : undefined;
  if (next && !pointing.test(next) && !placesIn(next).length) return { question: `Which tools are about ${next}?`, actions: [{ tool: "list_tools", item: 0, about: next }], repaired: [...repaired, "The same kind of page, on another subject"] };
  const seen = new Set<string>();
  const actions = raw.actions.flatMap((a): Action[] => {
    const n = a.item > 0 && a.item <= candidates.length ? a.item : 0;
    // A subject with invented names in it is worth less than none.
    const about = strayed || invented(a.about, `${heard}\n${candidates[n - 1]?.title ?? ""}`).length ? "" : a.about.trim();
    const settled = settle(a.tool, text, question, about, item ?? focus, candidates[n - 1], input.models?.length);
    // A question for numbers with one change in it still is one.
    const tool = repaired.includes("The last question with that one change") && (measured(question) || /\btemperatures?\b/i.test(question)) && /^(other|help|study|read|model)$/.test(settled) && (focus?.kind === "data" || placesIn(question).length > 0) && !/^what does\b|\bwhy\b|\bstud(y|ies)\b/i.test(question) ? "numbers" : settled;
    if (tool !== a.tool) repaired.push(`${a.tool} became ${tool}`);
    // Twice the same lookup is one.
    const key = tool === "numbers" ? `${tool}|${about.toLowerCase()}` : tool;
    if (seen.has(key)) return [];
    seen.add(key);
    const facts = (a.facts ?? []).filter((f, i, all) => all.indexOf(f) === i);
    return [{ tool, item: n, about, ...(facts.length ? { facts } : {}) }];
  });
  return actions.length ? { question, actions, repaired } : undefined;
}

/** Words of the message that only mean something with the chat before it, when the question still has them. */
const unresolved = (question: string, { text, conversation }: PlanInput): string | undefined => {
  if (!conversation.messages.length || standsAlone(text)) return undefined;
  const points = /\b(?:(?:which|either|neither|both|one) of (?:the two|them|these|those)|(?:which|what) (?:one )?(?:has|have|is|falls?|rises?) (?:more|less|mor)|the (?:first|second|third|last|other|two)(?: one)?|the \w+ one|only those|those|they|them|it|that|this|these|there)\b/i;
  const [asked, left] = [points.exec(text)?.[0], points.exec(question)?.[0]];
  if (asked && left && asked.toLowerCase() === left.toLowerCase()) return left;
  // A few words left as they are, "what about trucks", still lack what the last question was about.
  return bareOf(question).toLowerCase() === bareOf(text).toLowerCase() && text.split(/\s+/).length <= 7 ? bareOf(text) : undefined;
};
export async function plan(input: PlanInput, ask: CompleteJson, trace: Decision[], timeout?: number): Promise<Planned | undefined> {
  const first = await planOnce(input, ask, trace, timeout);
  // Two calls at most: a question that still points at the chat is sent back once, with the words that do.
  const left = first && unresolved(first.raw, input);
  if (!first || !left || first.planned.repaired.includes("The last question with that one change")) return first?.planned;
  const again = await planOnce(input, ask, trace, timeout, `“${left}” in M stands for something in Q, A, Shown or List above. In the question, write its name instead of “${left}”, or take the last Q and change only what M changes.`);
  return again && !unresolved(again.raw, input) && !again.planned.repaired.some((r) => /^(Nobody said|No usable|It gave)/.test(r)) ? again.planned : first.planned;
}
async function planOnce(input: PlanInput, ask: CompleteJson, trace: Decision[], timeout?: number, hint = ""): Promise<{ planned: Planned; raw: string } | undefined> {
  const started = performance.now();
  const message = [planMessage(input), hint].filter(Boolean).join("\n");
  const note = (rest: Partial<Decision>) =>
    trace.push({ subject: "plan", question: "What is asked, and what has to be looked up?", options: input.candidates.slice(0, 8).map((e, i) => ({ id: String(i + 1), label: e.title, detail: e.heading })), probabilities: {}, ms: Math.round(performance.now() - started), source: "ollama", state: message, ...rest });
  try {
    const done = await ask({ system: planPrompt, messages: [{ role: "user", content: message }], schema: planSchema, maxTokens: 220, timeout });
    const model = { model: done.model, tokens: done.tokens };
    let json: unknown;
    try {
      json = JSON.parse(done.text);
    } catch {
      note({ ...model, outcome: "error", reason: "The plan was cut off." });
      return undefined;
    }
    const read = Plan.safeParse(json);
    const planned = read.success ? repair(read.data, input) : undefined;
    if (!planned) {
      note({ ...model, outcome: "error", reason: "The plan does not have the agreed shape." });
      return undefined;
    }
    trace.push({ subject: "asked", question: "The message as a full question.", options: [], choice: planned.question, probabilities: {}, ms: 0, source: "policy", outcome: "accepted" });
    note({ ...model, outcome: "accepted", choice: planned.actions.map((a) => a.tool).join("+"), reason: `Read as: ${planned.question}${planned.repaired.length ? ` (${planned.repaired.join("; ")})` : ""}` });
    return { planned, raw: read.data!.question };
  } catch (error) {
    if (error instanceof Error && error.message === "The reader left.") throw error;
    note({ outcome: "error", reason: error instanceof Error ? error.message : String(error) });
    return undefined;
  }
}
