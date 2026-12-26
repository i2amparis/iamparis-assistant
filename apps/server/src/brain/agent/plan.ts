import { z } from "zod";
import type { ChartContext, Conversation, Decision, Focus, PageContext } from "../../shared/types.ts";
import type { CompleteJson } from "../llm.ts";
import { regionLabel, variableName } from "../names.ts";
import { studiesNamed } from "../data.ts";
import { askedWords, fullModels, projectNamed } from "../subject.ts";
import { modelsNamed, placesIn, unknownPlace, yearsIn } from "../understand.ts";
import { candidatePaths } from "../variables.ts";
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
  "reshape",
  "other",
] as const;
export type ToolName = (typeof toolNames)[number];
export const Plan = z.strictObject({
  question: z.string(),
  actions: z
    .array(z.strictObject({ tool: z.enum(toolNames), item: z.int().min(0).max(8), about: z.string().max(60) }))
    .min(1)
    .max(2),
});
export type Action = { tool: ToolName; item: number; about: string };
export type Planned = { question: string; actions: Action[]; repaired: string[] };
export const planSchema = z.toJSONSchema(Plan) as Record<string, unknown>;

/** Never changes, so Ollama keeps it evaluated between turns. What changes comes in the message after it. */
export const planPrompt = `You read the chat of a visitor of IAM PARIS, a site with results of climate and energy scenario models, and plan how to answer the last message, M. You do not answer it. Reply with JSON.

First write out the visitor's question so that it can be read without the chat: replace "it", "that", "there" and "those" by the quantity, place, year, study, project, model or tool under discussion. A short M such as "and Peru?" or "only 2040" asks the last question again with that one change. Keep every name, place and year of M. Never add a year or a name that nobody said.
Then choose the lookup, or two when M asks two different things:
- numbers: values from model results: a quantity for a place or year, a trend, share, chart, ranking, comparison
- read: what the texts say: reasons, effects, barriers, whether something works, what a word means, how to use the site, upload, download, funding, contact
- model: one or two named models: what it covers, who made it, its code, its difference from another
- study: one study or project: what it is about, what it found, who did it, when, link, citation, its models or scenarios
- list_studies: find studies or other pages on a subject or place
- list_models: find which models do something
- list_tools: find an app, map, game or dataset in the library
- reshape: the last answer again as a table, shorter or in simple words
- other: a remark, a subject far from climate and energy, or something a website cannot do
item is the number of the Found line that answers M, or 0. about is the subject in a few words.

Examples from other chats, never to be used for this one
Q: share of wind in Denmark's electricity in 2040
A: Wind is 71% of electricity generation in Denmark in 2040.
M: and Norway?
{"question":"What is the share of wind in Norway's electricity in 2040?","actions":[{"tool":"numbers","item":0,"about":"wind share of electricity"}]}
Q: coal in Poland
A: Primary energy from coal in Poland falls by half by 2050.
M: why is that
{"question":"Why does the use of coal in Poland fall?","actions":[{"tool":"read","item":0,"about":"why coal falls in Poland"}]}
Q: which models cover shipping
A: 21 models cover shipping. List: PROMETHEUS; TIAM; FORECAST
M: are any of those open source
{"question":"Which open-source models cover shipping?","actions":[{"tool":"list_models","item":0,"about":"open source, shipping"}]}
Subject: study “Circularity in EU plastic packaging”
Found:
1 study “Circularity in EU plastic packaging”: main findings
2 tool “Plastics map”: where plastic is made
M: does it help the climate? and is there a map
{"question":"Does circular plastic packaging in the EU help the climate, and is there a map of plastics?","actions":[{"tool":"study","item":1,"about":"climate effect of circular packaging"},{"tool":"list_tools","item":2,"about":"map of plastics"}]}
M: write me a poem on that
{"question":"Can you write a poem about plastic packaging?","actions":[{"tool":"other","item":0,"about":"write a poem"}]}`;

const clip = (s: string, words: number) => {
  const all = s.replace(/\s*\[\d+\]/g, "").replace(/\s+/g, " ").trim().split(" ");
  return all.length > words ? `${all.slice(0, words).join(" ")}…` : all.join(" ");
};
const focusLine = (f: Focus) => {
  const limits = [...(f.places ?? []), ...(f.models ?? []), ...(f.scenarios ?? []), ...(f.years?.length === 1 ? f.years : [])];
  return `${f.kind} “${f.kind === "data" && f.topic ? f.topic : f.title}”${limits.length ? ` (${limits.slice(0, 6).join(", ")})` : ""}`;
};

/** What was said, short: the question, the headline and what a list showed. */
export function said(conversation: Readonly<Conversation>, exchanges = 3): string[] {
  const { messages } = conversation;
  return messages
    .flatMap((m, i) => (m.role === "user" && messages[i + 1]?.role === "assistant" ? [i] : []))
    .slice(-exchanges)
    .map((i, n, all) => {
      const reply = messages[i + 1].reply;
      const listed = reply?.blocks?.flatMap((b) => (b.type === "cards" ? b.items.map((x) => x.title) : [])) ?? [];
      const last = n === all.length - 1;
      return `Q: ${clip(messages[i].text, last ? 30 : 16)}\nA: ${clip(reply?.headline || reply?.text || messages[i + 1].text, last ? 34 : 16)}${listed.length ? ` List: ${listed.slice(0, last ? 5 : 2).join("; ")}` : ""}`;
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
const measured = (question: string) => candidatePaths(question).length > 0;
/** The tool, where the wording or the names in the question leave no doubt that another one is meant. */
export function settle(tool: ToolName, text: string, question: string, about = "", subject?: Pick<Focus, "kind">, picked?: Evidence): ToolName {
  const focus = subject;
  const models = new Set([...modelsNamed(question).filter((m) => m !== "OPEN" || /\bOPEN-/.test(question)), ...fullModels(question).models.map((m) => m.name.split(/[\s_-]/)[0])]).size;
  // "Can you say it easier": the last answer in other words.
  if (focus && focus.kind !== "data" && text.split(/\s+/).length <= 7 && /\b(easier|simpler|shorter|in (simple|plain|easy) (words|terms|english))\b/i.test(text) && pointing.test(text)) return "reshape";
  if (charged.test(text)) return "read";
  // Advice is not the site's to give; a stored answer says so.
  if (/\bwhat (would|do|should) (you (recommend|advise|suggest)|we do)\b/i.test(text)) return "other";
  // "Show me India in that study" is about the study, not a search for others.
  if (/^list_/.test(tool) && /\b(this|that|the) (study|project)\b/i.test(text) && /^(study|project)$/.test(focus?.kind ?? "")) return "study";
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
  // A model has to be named to be looked up; "a CGE model" is an idea, "what replaces coal" neither.
  if (tool === "model" && !models && (focus?.kind !== "model" || !/\b(it|its|this|that|they|their|the model)\b/i.test(text))) return /\b(which|what|any|other|similar) models?\b/i.test(question) ? "list_models" : measured(question) && placesIn(question).length > 0 ? "numbers" : "read";
  if (tool === "list_models" && !/\bmodels?\b/i.test(question)) return placesIn(question).length > 0 ? "list_studies" : "read";
  if (tool === "study" && !/^(study|project)$/.test(focus?.kind ?? "") && !picked?.study && !picked?.project && !studiesNamed(question).codes && !projectNamed(question)) return "read";
  if (tool === "numbers" && !measured(question) && !measured(about) && focus?.kind !== "data" && !/\bhow (much|many|high|low|big|large|fast)\b/i.test(question)) return "read";
  if (tool === "numbers" && /\b(why|what (are|is) the (reasons?|barriers?|obstacles?))\b/i.test(text)) return "read";
  return tool;
}

/** Two everyday English words; a message in another language is always read by the model. */
const inEnglish = (text: string) => new Set(text.toLowerCase().match(/\b(the|is|are|of|to|what|which|how|do|does|did|can|could|will|would|a|an|i|you|for|and|have|has|there|my|me|about|with|by|where|who|why|if|it)\b/g) ?? []).size >= 2;
/** A message that needs nothing from the chat. */
export const standsAlone = (text: string) => text.split(/\s+/).length >= 6 && inEnglish(text) && !pointing.test(text.replace(/\b(is|are|was|were) there\b|\bthere (is|are)\b/gi, " ")) && !/^\W*(and|or|but|so|then|no|not|only|just|what about|how about|versus|vs|compared?)\b/i.test(text);
const bareOf = (s: string) => s.replace(/[?!.\s]+$/, "");
const correctsYear = (text: string) => yearsIn(text).length > 0;
/** Hold the plan against what was really said, and mend it where code can. */
export function repair(raw: z.infer<typeof Plan>, input: PlanInput): Planned | undefined {
  const { text, focus, item, candidates } = input;
  const repaired: string[] = [];
  const heard = [text, input.context?.title, input.context?.path, focus?.title, focus?.topic, ...(focus?.places ?? []), ...(focus?.models ?? []), ...(focus?.scenarios ?? []), ...(focus?.years ?? []), item?.title, ...(focus?.listed ?? []).map((l) => l.title), ...said(input.conversation, 4), ...input.conversation.messages.filter((m) => m.role === "user").slice(-4).map((m) => m.text), ...(input.chart?.filters.region ?? []).map(regionLabel)]
    .filter(Boolean)
    .join("\n");
  let question = raw.question.replace(/\s+/g, " ").replace(/^["“](.*)["”]$/, "$1").replace(/\s*[—–]\s*/g, ", ").replace(/(^|\s)['‘]([^'’]{4,90})['’](?=[\s,.?]|$)/g, "$1“$2”").trim();
  // A message that points at nothing and is whole says it better than a copy of it.
  if (question !== text && standsAlone(text)) question = text;
  // The question before, given again in place of the new one.
  const same = (a: string, b: string) => { const [x, y] = [a, b].map((s) => new Set(askedWords(s))); return x.size > 2 && [...x].filter((v) => y.has(v)).length / x.size >= 0.7; };
  const again = question !== text && text.split(/\s+/).length >= 6 && input.conversation.messages.some((m) => m.role === "user" && same(question, m.text) && !same(question, text));
  if (again || /\b(in|from) the (context|chat|conversation)\b/i.test(question)) {
    question = plainQuestion(text, item ?? focus);
    repaired.push("It gave the question before again");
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
  // "What is the same for India": the rules for follow-ups to numbers know what the same is.
  if (/\bthe same\b/i.test(question) && /\bsame\b/i.test(text) && focus?.kind === "data") return undefined;
  const lost = years.filter((y) => !question.includes(y));
  if (lost.length && years.length <= 2) {
    question = `${question.replace(/[?!.\s]+$/, "")} in ${lost.join(" and ")}?`;
    repaired.push(`Put back ${lost.join(", ")}`);
  }
  const places = placesIn(text).filter((p) => !placesIn(question).includes(p));
  if (places.length && !/\b(not|without|except|drop|remove|leave out)\b/i.test(text)) {
    question = `${question.replace(/[?!.\s]+$/, "")} (${places.join(", ")})?`;
    repaired.push(`Put back ${places.join(", ")}`);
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
  const next = focus?.kind === "tool" && text.split(/\s+/).length <= 5 ? /^\W*(?:and|what about|how about|or) ([^?.!]+)/i.exec(text)?.[1].trim() : undefined;
  if (next && !pointing.test(next)) return { question: `Which tools are about ${next}?`, actions: [{ tool: "list_tools", item: 0, about: next }], repaired: [...repaired, "The same kind of page, on another subject"] };
  const seen = new Set<string>();
  const actions = raw.actions.flatMap((a): Action[] => {
    const n = a.item > 0 && a.item <= candidates.length ? a.item : 0;
    // A subject with invented names in it is worth less than none.
    const about = strayed || invented(a.about, `${heard}\n${candidates[n - 1]?.title ?? ""}`).length ? "" : a.about.trim();
    const tool = settle(a.tool, text, question, about, item ?? focus, candidates[n - 1]);
    if (tool !== a.tool) repaired.push(`${a.tool} became ${tool}`);
    // Twice the same lookup is one.
    const key = tool === "numbers" ? `${tool}|${about.toLowerCase()}` : tool;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ tool, item: n, about }];
  });
  return actions.length ? { question, actions, repaired } : undefined;
}

export async function plan(input: PlanInput, ask: CompleteJson, trace: Decision[], timeout?: number): Promise<Planned | undefined> {
  const started = performance.now();
  const message = planMessage(input);
  const note = (rest: Partial<Decision>) =>
    trace.push({ subject: "plan", question: "What is asked, and what has to be looked up?", options: input.candidates.slice(0, 8).map((e, i) => ({ id: String(i + 1), label: e.title, detail: e.heading })), probabilities: {}, ms: Math.round(performance.now() - started), source: "ollama", state: message, ...rest });
  try {
    const done = await ask({ system: planPrompt, messages: [{ role: "user", content: message }], schema: planSchema, maxTokens: 170, timeout });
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
    note({ ...model, outcome: "accepted", choice: planned.actions.map((a) => a.tool).join("+"), reason: `Read as: ${planned.question}${planned.repaired.length ? ` (${planned.repaired.join("; ")})` : ""}` });
    return planned;
  } catch (error) {
    if (error instanceof Error && error.message === "The reader left.") throw error;
    note({ outcome: "error", reason: error instanceof Error ? error.message : String(error) });
    return undefined;
  }
}
