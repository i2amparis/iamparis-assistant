import { facetKeys, type Block, type Card, type Focus, type Source, type StudySelection } from "../../shared/types.ts";
import { apps, libraryPath, namedApps, namedAppTypes, searchApps } from "../../tools/apps.ts";
import { projectLabel } from "../../tools/catalog.ts";
import { filterStudies, namedFacets } from "../../tools/studies.ts";
import { resolveFocus } from "../focus.ts";
import { matchFaq, modelIndex, modelSheet, studyBrief } from "../knowledge.ts";
import { scenarioMeaning, scenarioName } from "../names.ts";
import { bestLine } from "../pick.ts";
import { splitHeadline } from "../sentences.ts";
import { candidatePaths, pairOf } from "../variables.ts";
import { libraryWords, sharesSubject, subjectOf, subjectShare, yesHolds } from "../subject.ts";
import { smallTalk } from "../talk.ts";
import { byRules, modelsNamed, placesIn, yearsIn, type Act, type Request } from "../understand.ts";
import { excerpt, writeAnswer } from "../write.ts";
import { around } from "../retrieve/index.ts";
import { appToCard, bare, cardOf, cardsBlock, faqIdOf, faqReply, joined, lastOf, modelsShown, modelToCard, nextFor, passageOf, plural, say, shown, sourceOf, studyByCode, studyToCard, uniqueCards, upper, type Draft } from "./cards.ts";
import { covers, coversTopic, homeOf, nameOf, ofModels, recorded, toldOf, type FactName, type Told } from "./attributes.ts";
import { numbers as looked } from "./numbers.ts";
import { read as reading } from "./read.ts";
import { charged, type ToolName, unitWord } from "./plan.ts";
import { availabilityAsked, availabilityReply } from "../availability.ts";
import type { AgentInput, Evidence, ToolResult } from "./types.ts";

/** One thing to do, with all that is known about it. */
export type Call = {
  /** The full question. */
  question: string;
  /** What the visitor typed. */
  text: string;
  /** The subject in a few words; may be empty. */
  about: string;
  /** What is asked about a model or a study. */
  facts?: FactName[];
  /** The candidate the model chose. */
  item?: Evidence;
  focus?: Focus;
  /** What the first search found, best first. */
  found: Evidence[];
  /** Whether a written answer may be shown while it is made. */
  stream: boolean;
};
type Run = (call: Call, input: AgentInput) => Promise<ToolResult>;

const ok = (reply: Draft, more: Partial<ToolResult> & { last?: ReturnType<typeof lastOf> } = {}): ToolResult => {
  const { last, ...rest } = more;
  return { status: "ok", reply: { reply, last }, ...rest };
};
const asRequest = (act: Act, question: string, topic: string): Request => ({ ...byRules(question), act, topic, by: "model", confidence: 1 });
/** Below this the search has most likely found nothing on the question. Only the search by meaning tells the two apart: words alone cover short questions fully or not at all. */
export const GATE = 0.5;
const byMeaning = () => process.env.ASSISTANT_RETRIEVAL?.trim() === "hybrid";
const merge = (...lists: (Evidence | undefined)[][]): Evidence[] => {
  const seen = new Set<string>();
  return lists.flat().filter((e): e is Evidence => Boolean(e) && !seen.has(e!.id) && Boolean(seen.add(e!.id)));
};
const flat = (s: string) => ` ${s.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
/** Two lists as one, by the rank in each. */
const ranked = (...lists: Evidence[][]): Evidence[] => {
  const score = new Map<string, { e: Evidence; s: number }>();
  for (const list of lists) list.forEach((e, i) => score.set(e.id, { e, s: (score.get(e.id)?.s ?? 0) + 1 / (i + 10) }));
  return [...score.values()].sort((a, b) => b.s - a.s).map((x) => x.e);
};
/** A sentence the site's records make by themselves: it can be shown as it stands. */
const isFact = (e: Evidence) => /^(model|study|project)-facts:/.test(e.id) || /^barriers:/.test(e.id);
/** A record of one model, study or country answers only a question about that one. */
const isNamed = (e: Evidence, { question, focus }: Call) =>
  e.id.startsWith("barriers:") ? placesIn(e.title).some((p) => placesIn(question).includes(p)) : flat(question).includes(flat(e.title).trimEnd()) || modelsNamed(question).some((m) => e.title.toLowerCase().startsWith(m.toLowerCase())) || (focus?.id !== undefined && [e.model, e.study, e.project].includes(focus.id));
const factReply = (list: Evidence[], blocks: Block[] = [], topic = ""): Draft => {
  const [first, ...more] = list;
  const [headline, rest] = splitHeadline(excerpt(first.text, 75));
  const follow = more.slice(0, 2).map((e, i) => `${excerpt(e.text, 45)} [${i + 2}]`);
  return { kind: "answer", headline, text: [rest ? `${rest} [1]` : `This is what the site records about ${shown(first.title)} [1].`, ...follow].join("\n\n"), sources: [first, ...more.slice(0, 2)].map((e, i) => sourceOf(e, i + 1)), blocks, followups: nextFor(first, topic) };
};

/* ── Numbers ────────────────────────────────────────────────────────────── */

/** The study a question is held to: only when the visitor points at it. */
const heldStudy = (call: Call) =>
  call.focus?.kind === "study" && /\b(this|that|the|in|according to) (study|paper|report)\b|\bthe study\b/i.test(call.text) ? studyByCode(call.focus.id) : undefined;

const either = (question: string): string[] | undefined => {
  const m = /\b(?:more|higher|bigger|larger|greater|less|lower)\b(?: (?:in|by) \d{4})?[:,]?\s+(.+?) or (.+?)(?= (?:in|by|for|under|until)\b|[?.!]|$)/i.exec(question);
  return m && candidatePaths(m[1])[0] && candidatePaths(m[2])[0] && candidatePaths(m[1])[0] !== candidatePaths(m[2])[0] ? [m[1], m[2]] : undefined;
};
/** A question for numbers that leans on what is held (the numbers shown, the open study) or asks for another unit: only then does the agent's own lookup do better than the pipeline from before. */
const leans = (call: Call, input: AgentInput) =>
  !either(call.question) && !pairOf(call.question) && (
  unitWord.test(call.text) || Boolean(heldStudy(call)) || (call.focus?.kind === "study" && call.focus.by === "page") || (call.focus?.kind === "data" && input.conversation.messages.length > 0 && !(candidatePaths(call.text).length > 0 && (placesIn(call.text).length > 0 || yearsIn(call.text).length > 0))));
/** The pipeline from before, asked the full question. Where it says itself that it has no numbers for a thing, what it shows instead has to be about the same subject. */
async function byPipeline(question: string, input: AgentInput) {
  const got = await askPipeline(question, input);
  return got && /\bno separate numbers for\b/i.test(got.reply.text) && !sharesSubject(question, got.reply.headline ?? "", placesIn(question)) ? undefined : got;
}
async function askPipeline(question: string, input: AgentInput) {
  const first = await input.native(question);
  // "Wind or solar" with only one of them in the answer: once more, with the two spelled out.
  const pair = pairOf(question) ?? either(question);
  if (first?.reply.kind === "result" && pair && (first.reply.filters?.variable?.length ?? 0) < 2) {
    const both = await input.native(question, { ...asRequest("data", question, pair.join(" and ")), ask: "compare" });
    if (both?.reply.kind === "result" && (both.reply.filters?.variable?.length ?? 0) > 1) return both;
  }
  if (first?.reply.kind === "result") return first;
  const topic = byRules(question).topic;
  if (!candidatePaths(topic).length && !candidatePaths(question).length) return undefined;
  const second = await input.native(question, asRequest("data", question, topic));
  return second?.reply.kind === "result" ? second : undefined;
}
const numbers: Run = async (call, input) => {
  if (!leans(call, input)) {
    // The visitor's own words may be read where the longer question is not.
    const native = (await byPipeline(call.question, input)) ?? (placesIn(call.question).some((p) => !placesIn(call.text).includes(p)) ? undefined : candidatePaths(call.text).length || yearsIn(call.text).length || !input.conversation.messages.length || call.text.split(/\s+/).length > 4 ? await input.native(call.text).then((n) => (n?.reply.kind === "result" ? n : undefined)) : undefined);
    if (native) return { status: "ok", reply: native };
  }
  const study = heldStudy(call);
  const question = study && !call.question.includes(study.title) ? `${bare(call.question)}, in the study “${study.title}”` : call.question;
  // "Remove the scenario filter": what was taken off is not held on to.
  const off = /\b(?:remove|drop|clear|without|take off|take away|undo)\b.{0,14}?\b(scenario|model|year)s?\b/i.exec(call.text)?.[1]?.toLowerCase();
  const focus = off && call.focus ? { ...call.focus, [`${off}s`]: [] } : call.focus;
  const found = await looked({ question, text: call.text, focus }, input);
  if (found.reply) return found;
  if (found.status === "error") {
    // The rows could not be read this way: the pipeline from before may still have them.
    const native = await input.native(question);
    return native?.reply.kind === "result" ? { status: "ok", reply: native } : { ...found, status: "error" };
  }
  // What there is not, and what comes nearest, in the module's own words.
  const [why, ...more] = found.missing ?? [];
  if (!why) return { status: "empty" };
  const topic = byRules(call.question).topic;
  return {
    status: "empty",
    missing: found.missing,
    reply: { reply: { kind: "answer", headline: why, text: more.join(" "), blocks: [], followups: [...(candidatePaths(topic).length ? [say(`${upper(topic)} in the EU`), say(`Studies about ${topic}`)] : [say("What data does IAM PARIS have?"), say("Which studies are there?", "Which studies are on IAM PARIS?")])] } },
  };
};

/* ── What the texts say ─────────────────────────────────────────────────── */

const defines = /^\W*(?:and |so |but |ok(?:ay)? )*(?:what(?:'s| is| are| does| do| mean\w*)|define|explain|describe|meaning of|difference between|how does an? )/i;
const plainWords = /\b(simpl\w+|easier|easy|plain|school|child\w*|kids?|pupils?|year old|non[- ]expert|layman|like i'?m|eli5)\b/i;
/** The idea a question asks about, by a name in its card. */
function conceptsIn(question: string, found: Evidence[]): Evidence[] {
  const q = flat(question);
  const named = (e: Evidence) => {
    const short = /\(([A-Z][\w-]+)\)/.exec(e.title)?.[1];
    return q.includes(flat(e.title).replace(/s? $/, "")) || (short && new RegExp(`\\b${short}s?\\b`).test(question));
  };
  return found.filter((e) => e.kind === "glossary" && (named(e) || (e.cover >= 0.75 && e.id.startsWith("concept:"))));
}
/** A stored explanation, in the words that fit the visitor. */
function explained(call: Call, found: Evidence[], not = ""): Draft | undefined {
  const concepts = conceptsIn(call.question, found);
  if (!concepts.length) return undefined;
  const base = (e: Evidence) => e.id.replace(/:plain$/, "");
  const ids = [...new Set(concepts.map(base))].slice(0, /\b(difference|differ|versus|vs|compared? (to|with))\b/i.test(call.question) ? 2 : 1);
  const simple = plainWords.test(`${call.text} ${call.question}`);
  const chosen = ids.map((id) => {
    const both = found.filter((e) => base(e) === id && !(not && not.includes(e.text.slice(0, 40))));
    return both.find((e) => e.id.endsWith(":plain") === simple) ?? both[0];
  }).filter(Boolean);
  if (!chosen.length) return undefined;
  const [headline, rest] = splitHeadline(chosen[0].text);
  const others = chosen.slice(1).map((e, i) => `${e.text} [${i + 2}]`);
  return {
    kind: "answer",
    headline,
    text: [rest ? `${rest} [1]` : "This is how the glossary puts it [1].", ...others].join("\n\n"),
    sources: chosen.map((e, i) => ({ ...sourceOf(e, i + 1), url: e.url })),
    blocks: [],
    followups: [...(simple || !found.some((e) => e.id === `${ids[0]}:plain`) ? [] : [say("In simple words", `${chosen[0].title}, in simple words`)]), say("Which models are on IAM PARIS?"), say("What data does IAM PARIS have?")],
  };
}

const asksPapers = /\b(papers?|reports?|publi\w+|documents?|cit\w+)\b/i;
const onPapers = (e: Evidence) => /^study-facts:.*:(papers|citation)$/.test(e.id);
/** The best that can be written from these passages, or nothing. */
/** What a written answer says itself that it lacks. */
const lacking = new WeakMap<Draft, string[]>();
async function written(call: Call, input: AgentInput, list: Evidence[]): Promise<Draft | undefined> {
  // A list of papers explains nothing.
  if (!asksPapers.test(call.question)) list = list.filter((e) => !onPapers(e));
  if (!list.length) return undefined;
  // The reason often stands in the sentence after the one that was found.
  const wide = around(list[0], 180);
  const evidence = merge([list[0]], wide.map((e) => ({ ...e, cover: list[0].cover })), list).slice(0, 7);
  input.status("Reading what the site says");
  // The shorter way first: one call, and right as often. The careful reading is for what it cannot answer.
  const passages = evidence.map(passageOf);
  const quick = await writeAnswer(call.question, passages, input.write, input.trace, call.stream ? input.delta : undefined, "never");
  // A sentence that names nothing of what was asked is about something else.
  const speaks = quick && (!subjectOf(call.question).length || subjectShare(call.question, `${quick.headline} ${quick.text}`, []) >= 0.34);
  if (quick && speaks && yesHolds(call.question, quick.headline, passages)) {
    const from = quick.sources[0];
    const headline = from?.kind === "study" ? quick.headline.replace(/^(The|This) study\b(?!\W*[“"])/, `“${from.title.split(": ")[0]}”`) : quick.headline;
    const used = list.filter((e) => quick.sources.some((x) => x.path === e.path));
    const cards = uniqueCards(used.filter((e) => e.study || e.model || e.app || e.kind === "story").map((e) => cardOf(e))).slice(0, 2);
    return { kind: "answer", ...quick, headline, blocks: cardsBlock(cards, "Related"), followups: nextFor(used[0] ?? list[0], call.about, call.question) };
  }
  const out = await reading({ question: call.question, text: call.text, evidence, focus: call.focus, simple: plainWords.test(`${call.text} ${call.question}`), stream: call.stream }, input);
  const reply = out.reply?.reply;
  if (reply && out.status === "partial" && out.missing?.length) lacking.set(reply, out.missing);
  return reply && !/^No page answers that directly/.test(reply.headline ?? "") ? reply : undefined;
}
/** The closest passage in its own words, said to be no more than that. */
function closest(call: Call, list: Evidence[]): Draft | undefined {
  const places = placesIn(call.question).filter((p) => p !== "World");
  const near = list.filter((e) => e.cover >= 0.5 && sharesSubject(call.question, `${e.title} ${e.heading ?? ""} ${e.text}`, places))[0];
  if (!near) return undefined;
  const line = bestLine(call.question, passageOf(near));
  return {
    kind: "answer",
    headline: `No page answers that directly; the closest is from “${shown(near.title)}”.`,
    text: `${line && !near.text.startsWith(line.slice(0, 20)) ? `${line} ` : ""}${excerpt(near.text, 55)} [1]`,
    sources: [sourceOf(near)],
    blocks: cardsBlock(uniqueCards(list.slice(0, 3).map((e) => cardOf(e))).slice(0, 3)),
    followups: nextFor(near, call.about, call.question),
  };
}
export function miss(call: Call, list: Evidence[]): Draft {
  const near = list.filter((e) => e.cover >= 0.35 && sharesSubject(call.question, `${e.title} ${e.heading ?? ""} ${e.text}`, placesIn(call.question)));
  const cards = uniqueCards(near.map((e) => cardOf(e))).slice(0, 3);
  return {
    kind: "answer",
    headline: `I could not find an answer to that on IAM PARIS.`,
    text: cards.length ? "These pages are the closest. The team can answer the rest through the contact page." : "The site has results on emissions, energy, industry, buildings, transport and land use. The team can say more through the contact page.",
    blocks: cardsBlock(cards),
    actions: [{ type: "navigate", label: "Contact the team", path: "/contact" }],
    followups: nextFor(near[0], call.about, call.question),
  };
}
const kindFor = (e: Evidence): Act => (e.study ? "study" : e.model ? "model" : "explain");
/** What the next turn is about; a side question leaves numbers under discussion where they are. */
const lastFor = (call: Call, e?: Evidence) => (e && (e.study || e.model) ? lastOf(kindFor(e), call.about || subjectOf(call.question).join(" "), { study: e.study, model: e.study ? undefined : e.model, places: placesIn(call.question) }) : call.focus?.kind === "data" ? undefined : lastOf("explain", call.about || subjectOf(call.question).join(" ")));

/** What the numbers on screen rest on, from the scenario they were drawn for. */
function behindNumbers(call: Call, input: AgentInput): Draft | undefined {
  if (call.focus?.kind !== "data" || !/\b(assum\w+|polic(y|ies)|scenarios?)\b/i.test(call.text) || !/\b(these|this|those|that|the) (numbers?|results?|figures?|chart|graph|data)\b|\b(it|here)\b/i.test(call.text)) return undefined;
  const held = input.conversation.messages.findLast((m) => m.role === "assistant" && m.reply?.filters?.scenario?.length)?.reply;
  const codes = held?.filters?.scenario?.slice(0, 2) ?? [];
  const told = codes.flatMap((c) => scenarioMeaning(c) ?? []);
  if (!codes.length || !told.length) return undefined;
  const study = studyByCode(held!.filters!.workspace_code?.[0]);
  return {
    kind: "answer",
    headline: `These numbers are for ${joined([...new Set(codes.map((c) => `“${scenarioName(c)}”`))])}${study ? `, from the study “${study.title}”` : ""}.`,
    text: `${[...new Set(told)].map((t) => upper(t).replace(/\.?$/, ".")).join(" ")}${study ? " [1]" : ""}`,
    sources: study ? [{ n: 1, title: study.title, kind: "study", path: study.path }] : [],
    blocks: cardsBlock(uniqueCards([studyToCard(study?.code ?? "")])),
    followups: study ? [say("Which scenarios are in it?", `Which scenarios are in the study “${study.title}”?`), say("Compare current policies and NDC pledges for global CO2 emissions")] : nextFor(),
  };
}

const read: Run = async (call, input) => {
  const behind = behindNumbers(call, input);
  if (behind) return ok(behind, { focus: call.focus });
  // A charge of bias has a checked answer, however it is put.
  const charge = charged.test(call.text) ? matchFaq("are you biased") : undefined;
  const stored = charge ?? matchFaq(call.question) ?? matchFaq(call.text);
  if (stored && (charge || stored.score >= 0.8)) return ok(faqReply(stored.faq.id)!, { last: lastFor(call) });
  const kinds = /^\W*(how (do|can|to)|where (do|can)|can i|is it possible)\b.*\b(upload|download|validat\w*|check|file|template|export|account|cite|publish|add|raw|data|numbers)\b/i.test(call.question) ? (["docs", "page", "tool"] as Source["kind"][]) : undefined;
  const [all, narrow] = await Promise.all([input.retrieve(call.question, { limit: 10 }), kinds ? input.retrieve(call.question, { limit: 4, kinds }) : []]);
  // Inside one study its own text comes first, when it says something about the question.
  const study = call.focus?.kind === "study" && call.question.includes(call.focus.title) ? call.focus.id : undefined;
  const own = study ? (await input.retrieve(call.question.replace(`“${call.focus!.title}”`, ""), { limit: 5, study })).filter((e) => e.cover >= 0.4) : [];
  const found = merge(own, narrow, all, call.found);
  if (defines.test(call.question) || defines.test(call.text) || plainWords.test(call.text)) {
    const concept = explained(call, found);
    if (concept) return ok(concept, { focus: { kind: "concept", id: faqIdOf(found[0]) ?? conceptsIn(call.question, found)[0].id.split(":")[1], title: conceptsIn(call.question, found)[0].title, by: "answer" } });
  }
  // Asked of the study itself: another study's finding is no answer to it.
  if (own.length && /\b(they|it|this|that|the study|the paper)\b/i.test(call.text)) {
    const inside = await written(call, input, own);
    if (inside) return ok(inside, { evidence: own, last: lastFor(call, own[0]), focus: call.focus });
  }
  const best = merge([call.item?.kind === "tool" ? undefined : call.item], own, narrow, ranked(all, call.found)).filter((e) => (e.cover > 0 || e === call.item) && (asksPapers.test(call.question) || !onPapers(e)));
  const top = [...best].sort((a, b) => b.cover - a.cover)[0];
  // Near in meaning is not the same question: a stored answer also has to come first and share its words.
  const answer = faqReply(faqIdOf(top));
  if (answer && top.cover >= 0.75 && (!byMeaning() || (best.indexOf(top) < 2 && subjectShare(call.question, `${top.title} ${top.heading ?? ""} ${top.text}`, []) >= 0.5))) return ok(answer, { last: lastFor(call) });
  const tool = best.slice(0, 4).find((e) => e.kind === "tool" && e.cover >= 0.6);
  const enough = !byMeaning() || (top?.cover ?? 0) >= GATE || Boolean(call.item);
  const said = enough ? await written(call, input, best.filter((e) => e.kind !== "tool")) : undefined;
  if (said) {
    const from = best.find((e) => e.path === said.sources?.[0]?.path);
    // A tool that does what was asked is worth naming beside the text.
    if (tool && !said.blocks?.length) said.blocks = cardsBlock(uniqueCards([cardOf(tool)]), "Related");
    const missing = lacking.get(said);
    return { ...ok(said, { evidence: best, last: lastFor(call, from) }), ...(missing ? { status: "partial" as const, missing } : {}) };
  }
  const fact = best.find((e) => isFact(e) && e.cover >= 0.7 && isNamed(e, call));
  if (fact) return ok(factReply([fact], cardsBlock(uniqueCards([cardOf(fact)]))), { evidence: best, last: lastFor(call, fact) });
  const near = closest(call, best);
  return near ? { status: "partial", reply: { reply: near, last: lastFor(call, best[0]) }, evidence: best } : { status: "empty", reply: { reply: miss(call, best) }, evidence: best };
};

/* ── One model, or two ──────────────────────────────────────────────────── */

/** The facts a question names outright, beside those the planner chose. */
const factWords: [RegExp, FactName][] = [
  [/\b(what (type|kind)|type of model|\btypes?\b)/i, "type"],
  [/\b(who (made|makes|built|builds|wrote|develop\w*|runs?|owns?|maintains?)|developers?|institute)\b/i, "maker"],
  [/\bregions?\b|\bcountries\b/i, "regions"],
  [/\btime[- ]?(steps?|horizon|resolution)\b|\bhorizon\b/i, "time"],
  [/\bcover\w*|\binclude\w*/i, "covers"],
  [/\bcode\b|\bgithub\b|\bopen[- ]source\b/i, "code"],
  [/\blicen[cs]e\b/i, "licence"],
];
const factsOf = (call: Call, allowed: FactName[]) => {
  const words = `${call.text} ${call.question}`;
  const named = factWords.filter(([re]) => re.test(words)).map(([, f]) => f);
  // The planner's choice counts; words only add to it.
  return [...new Set([...(call.facts ?? []), ...named])].filter((f) => allowed.includes(f));
};
const short = (value: string, words = 32) => excerpt(value.replace(/\s+/g, " "), words);
/** Exactly what was asked about one or more models, each gap said by name. */
function modelFacts(call: Call, ids: string[], facts: FactName[]): Draft | undefined {
  const words = `${call.text} ${call.question} ${call.about}`;
  const all = ids.map((id) => ({ id, name: nameOf(id), told: facts.flatMap((f) => toldOf(id, f, words)) }));
  const labels = [...new Set(all.flatMap((m) => m.told.map((t) => t.label)))];
  if (!labels.length) return undefined;
  const at = (id: string, label: string): Told | undefined => all.find((m) => m.id === id)!.told.find((t) => t.label === label);
  const line = (label: string): string => {
    const [with_, without] = [all.filter((m) => at(m.id, label)?.value), all.filter((m) => !at(m.id, label)?.value)];
    const topic = at(all[0].id, label)?.topic;
    if (topic) {
      const [yes, no] = [with_.filter((m) => at(m.id, label)!.yes), with_.filter((m) => !at(m.id, label)!.yes)];
      const verb = (list: typeof all, one: string, many: string) => `${list.length === all.length && list.length === 2 ? "Both " : ""}${joined(list.map((m) => m.name))} ${list.length === 1 ? one : many} ${topic}`;
      return [yes.length && `${verb(yes, "covers", "cover")}.`, no.length && `${verb(no, "does not cover", "do not cover")} according to its record.`.replace("its record", no.length > 1 ? "their records" : "its record"), without.length && `For ${joined(without.map((m) => m.name))} the site records no coverage.`].filter(Boolean).join(" ");
    }
    const alike = with_.length > 1 && label === "type" && new Set(with_.map((m) => at(m.id, label)!.value!.toLowerCase())).size === 1;
    if (alike) return `${with_.length === 2 ? "Both " : ""}${joined(with_.map((m) => m.name))} are recorded as the same type: ${at(with_[0].id, label)!.value!.toLowerCase()}.`;
    const said = with_.map((m) => {
      const value = at(m.id, label)!.value!;
      if (label === "type") return `${m.name} is recorded as: ${value}`;
      if (label === "developer") return `${m.name} is developed by ${value}`;
      if (label === "source code") return `the source code of ${m.name} is at ${value}`;
      if (label === "studies here") return `${m.name} is used in ${value}`;
      return `${label} of ${m.name}: “${short(value).replace(/[.]$/, "")}”`;
    });
    return [said.length && upper(`${said.join("; ")}.`), without.length && `The ${label} of ${joined(without.map((m) => m.name))} is not recorded on the site.`].filter(Boolean).join(" ");
  };
  const lines = labels.map(line);
  const table: Block[] = ids.length > 1 && labels.length > 1 ? [{ type: "table", columns: [{ label: "" }, ...all.map((m) => ({ label: m.name }))], rows: labels.map((l) => [upper(l), ...all.map((m) => { const v = at(m.id, l)?.value; return v ? short(v, 26) : "not recorded"; })]) }] : [];
  const [first, ...more] = lines;
  const [headline, rest] = splitHeadline(first);
  const code = all.flatMap((m) => { const v = m.told.find((t) => t.label === "source code")?.value; return v ? [{ title: `${m.name} source code`, url: v }] : []; });
  return {
    kind: "answer",
    headline: headline || first,
    text: [rest, ...(table.length ? lines.slice(1).filter((l) => / is not recorded /.test(l)).map((l) => l.replace(/^.*?(The [a-z ]+ of .* is not recorded)/, "$1")) : more), `This is what the model ${ids.length > 1 ? "pages record" : "page records"} [1]${ids.length > 1 ? "[2]" : ""}.`].filter(Boolean).join("\n\n"),
    sources: [...all.map((m) => ({ title: m.name, path: `/models/${m.id}` })), ...code].map((x, i) => ({ n: i + 1, kind: "model" as const, ...x })),
    blocks: [...table, ...cardsBlock(uniqueCards(ids.slice(0, 4).map((id) => modelToCard(id))))],
    followups: ids.length > 1 ? [say(`Which studies use both?`, `Which studies use both ${joined(all.slice(0, 2).map((m) => m.name))}?`), say(`What is ${all[0].name}?`)] : nextFor({ model: ids[0], kind: "model" }),
  };
}

const modelAspects: [RegExp, string][] = [
  [/\b(code|github|gitlab|repositor\w+|open[- ]source|run it (myself|ourselves)|licen[cs]e)\b/i, "source-code"],
  [/\b(who (made|makes|built|builds|wrote|develop\w*|runs?|owns?|maintains?)|developers?|institute|which (university|team))\b/i, "who"],
  [/\b(discount\w*)\b/i, "discounting"],
  [/\b(foresight|myopic)\b/i, "foresight"],
  [/\b(time[- ]?steps?|horizon|how far|which years)\b/i, "time"],
  [/\b(which|what) (countries|regions)\b|\bgeograph\w+/i, "geography"],
  [/\b(manual|documentation|docs)\b/i, "documentation"],
  [/\b(not cover|limitations?|missing|lacks?|weakness\w*)\b/i, "does-not-cover"],
];
/** The models a question names; the one under discussion when it names none. */
function modelsOf(call: Call, conversation?: AgentInput["conversation"]): string[] {
  const { focus } = resolveFocus(call.question, { id: "", title: "", messages: [] });
  const named = focus?.kind === "model" ? (focus.id ? [focus.id] : (focus.listed ?? []).flatMap((l) => l.id ?? [])) : [];
  if (named.length) return named;
  // "Do both cover land use" after two models were compared.
  if (call.focus?.kind === "model" && call.focus.listed?.length && /\b(both|either|neither|each|they|them|these)\b/i.test(call.text)) return call.focus.listed.flatMap((l) => l.id ?? []);
  if (call.item?.model) return [call.item.model];
  if (call.focus?.kind === "model" && call.focus.id) return [call.focus.id];
  return modelsShown(conversation?.messages.findLast((m) => m.role === "assistant")?.reply).slice(0, 4);
}
const model: Run = async (call, input) => {
  const ids = modelsOf(call, input.conversation);
  if (!ids.length) return read(call, input);
  const names = ids.map((id) => modelSheet(id)!.name);
  // What a model does not do is worked out from its whole record.
  if (ids.length === 1 && /\b(can(?:no|')?t|cannot|not cover|limit(?:s|ations?)|lacks?|weak\w*|missing)\b/i.test(call.text)) {
    const native = await input.native(`What can't ${names[0]} do?`);
    if (native) return { status: "ok", reply: native };
  }
  const asked = factsOf(call, ofModels);
  const told = asked.length ? modelFacts(call, ids.slice(0, 4), asked) : undefined;
  if (told) {
    const [one] = ids;
    return ok(told, {
      last: lastOf("model", call.about, { model: one }),
      focus: ids.length > 1 ? { kind: "model", title: joined(names.map(shown)), listed: ids.map((id) => ({ kind: "model" as const, id, title: nameOf(id) })), by: "answer" } : { kind: "model", id: one, title: names[0], path: `/models/${one}`, by: "answer" },
    });
  }
  if (ids.length > 1) {
    const pair = await input.native(call.question, { ...asRequest("model", call.question, ""), models: names });
    return pair ? { status: "ok", reply: pair } : { status: "empty" };
  }
  const [id] = ids;
  const [name] = names;
  const last = lastOf("model", call.about, { model: id });
  const focus: Focus = { kind: "model", id, title: name, path: `/models/${id}`, by: "answer" };
  const card = cardsBlock(uniqueCards([modelToCard(id)]));
  const aspects = modelAspects.filter(([re]) => re.test(`${call.text} ${call.question}`)).map(([, a]) => a);
  const mine = merge(await input.retrieve(call.question, { limit: 12, model: id }), ...(await Promise.all(aspects.map((a) => input.retrieve(`${a.replace(/-/g, " ")} ${name}`, { limit: 20, model: id })))));
  const facts = aspects.flatMap((a) => mine.find((e) => e.id === `model-facts:${id}:${a}`) ?? []);
  if (facts.length) {
    const reply = factReply(facts, card);
    const code = modelSheet(id)!.facts.find((f) => f.label === "Source code")?.value;
    if (aspects.includes("source-code") && code) {
      reply.sources!.push({ n: reply.sources!.length + 1, title: `${shown(name)} source code`, kind: "model", url: code });
      reply.text += ` The repository is linked as source [${reply.sources!.length}].`;
    }
    return ok(reply, { last, focus });
  }
  const general = !subjectOf(call.question.replace(name, " ").replace(/\b(cover\w*|model|describe|overview)\b/gi, " ")).filter((w) => !name.toLowerCase().includes(w)).length;
  if (general || /\b(which|any|what) stud(y|ies)\b/i.test(call.question)) {
    const profile = await input.native(call.question, { ...asRequest("model", call.question, ""), models: [name] });
    if (profile) return { status: "ok", reply: { ...profile, last: profile.last ?? last }, focus };
  }
  const said = await written(call, input, mine.filter((e) => e.cover >= 0.4));
  if (said) return ok({ ...said, blocks: card }, { last, focus });
  const sheet = modelSheet(id)!;
  const words = subjectOf(call.question).filter((w) => !name.toLowerCase().includes(w));
  const on = (list: string[]) => list.filter((c) => words.some((w) => w.length > 3 && flat(c).split(" ").some((x) => x.length > 3 && x.slice(0, 6) === w.slice(0, 6))));
  const [yes, no] = [on(sheet.covers), on(sheet.lacks)];
  const base = { kind: "answer" as const, sources: [{ n: 1, title: shown(name), kind: "model" as const, path: sheet.path }], blocks: card, followups: nextFor({ model: id, kind: "model" }) };
  if (yes.length || no.length)
    return ok({ ...base, headline: yes.length ? `${shown(name)} is recorded as covering ${joined(yes.slice(0, 4))}.` : `${shown(name)} is recorded as not covering ${joined(no.slice(0, 4))}.`, text: "This is what the model's team recorded in the model catalogue [1]." }, { last, focus });
  return { status: "partial", reply: { reply: { ...base, headline: `The model page of ${shown(name)} does not say${words.length ? ` anything about ${words.slice(0, 3).join(" ")}` : ""}.`, text: sheet.covers.length ? `Its team records that it covers ${joined(sheet.covers.slice(0, 5))} [1].` : `${excerpt(sheet.summary ?? "", 35)} [1]` }, last }, focus, evidence: mine };
};

/* ── One study or project ───────────────────────────────────────────────── */

const studyAspects: [RegExp, string][] = [
  [/\b(cit(e|es|ed|ing|ation|ations)|quot(e|ed|ing)|reference|published|publish|journal|doi|the link|paper)\b/i, "citation"],
  [/\b(who (did|made|wrote|ran|carried|is behind|are behind|conducted|produced)|authors?|when was|how old|by whom|which year)\b/i, "who-and-when"],
  [/\b(peer[- ]?review\w*|licen[cs]e)\b/i, "citation"],
];
const asksAbout = /\b(about|summar\w+|overview|describe|explain (this|it|the study))\b/i;
const asksFound = /\b(find|found|findings?|conclu\w+|results?|main (message|point)s?|takeaways?|learn\w*|bottom line)\b/i;
const asksParts = /\b(which|what|list|show|how many)\b.{0,40}\b(scenarios?|models?|regions?|countries|variables?)\b/i;

async function project(call: Call, input: AgentInput, id: string): Promise<ToolResult> {
  const name = projectLabel(id) === id ? id.toUpperCase() : projectLabel(id);
  const focus: Focus = { kind: "project", id, title: name, path: `/${id}`, by: "answer" };
  const aspect = /\bfund\w*|\bpa(y|id|ys)\b|\bgrant\b/i.test(call.question) ? "funding" : /\b(still running|start\w*|end\w*|finish\w*|when|period|partners?|over)\b/i.test(call.text) ? "period-and-partners" : /\b(who|team\w*|institut\w*|universit\w*)\b/i.test(call.text) ? "teams" : /\bmodels?\b/i.test(call.text) ? "models" : /\b(stud(y|ies|ied)|publish\w*|results?|find|found|do|did|about)\b/i.test(call.text) ? "studies" : "";
  const mine = merge(await input.retrieve(call.question, { limit: 12, project: id }), aspect ? await input.retrieve(`${name} ${aspect.replace(/-/g, " ")}`, { limit: 20, project: id }) : []);
  const fact = aspect ? mine.find((e) => e.id === `project-facts:${id}:${aspect}`) : undefined;
  const next = [say("Which studies has it published?", `Which studies did the ${name} project publish?`), say("Which models does it use?", `Which models does the ${name} project use?`), say("Who funds it?", `Who funds the ${name} project?`)];
  const pageCard: Card = { kind: "project", title: name, summary: excerpt(mine.find((e) => e.kind === "project" && /what-it-is/.test(e.id))?.text ?? `The page of the ${name} project.`, 26), path: `/${id}` };
  if (fact) {
    const reply = factReply([fact], cardsBlock([pageCard]));
    const codes = aspect === "studies" ? filterStudies({ project: [id] }).map((s) => s.code) : [];
    return ok({ ...reply, blocks: codes.length ? cardsBlock(uniqueCards(codes.map((c) => studyToCard(c))).slice(0, 6)) : reply.blocks, followups: next }, { focus });
  }
  const said = await written(call, input, mine.filter((e) => e.cover >= 0.4));
  if (said) return ok({ ...said, followups: next }, { focus });
  const what = mine.find((e) => /what-it-is/.test(e.id));
  return { status: "partial", reply: { reply: { kind: "answer", headline: `No page answers that directly for the ${name} project.`, text: what ? `${excerpt(what.text, 50)} [1]` : "Its page describes what it does.", sources: what ? [sourceOf(what)] : [{ n: 1, title: name, kind: "project", path: `/${id}` }], blocks: cardsBlock([pageCard]), followups: next } }, focus, evidence: mine };
}

const study: Run = async (call, input) => {
  const { focus: named } = resolveFocus(call.question, { id: "", title: "", messages: [] });
  const subject = named?.kind === "study" || named?.kind === "project" ? named : call.item?.study ? undefined : call.focus;
  // A study of the project that is open is meant before the project itself.
  const open = call.focus?.kind === "study" && subject?.kind === "project" && subject.id && !/\bprojects?\b/i.test(call.text) && studyByCode(call.focus.id)?.project.includes(subject.id);
  if (!open && subject?.kind === "project" && subject.id) return project(call, input, subject.id);
  // Numbers come from a study too: "who did this study" after a chart.
  const code = (subject?.kind === "study" || subject?.kind === "data" ? subject.id : undefined) ?? call.item?.study ?? (call.focus?.kind === "study" ? call.focus.id : undefined);
  // "Which study is that from", after numbers: the one the rows came from.
  const rows = call.focus?.kind === "data" && /\b(which|what) (study|paper|report|source)\b/i.test(call.text) ? input.conversation.messages.findLast((m) => m.role === "assistant" && m.reply?.kind === "result" && m.reply.filters?.workspace_code?.length)?.reply?.filters?.workspace_code?.[0] : undefined;
  const own = studyByCode(rows ?? code);
  if (!own) return call.item?.project ? project(call, input, call.item.project) : read(call, input);
  const said = `${call.text} ${call.question.replace(own.title, " ")}`;
  const focus: Focus = { kind: "study", id: own.code, title: own.title, path: own.path, by: "answer" };
  if (rows === own.code)
    return ok({ kind: "answer", headline: `These numbers come from the study “${own.title}”.`, text: `${excerpt(studyBrief(own.code)?.summary ?? own.summary, 45).replace(/\.?$/, ".")} [1]`, sources: [{ n: 1, title: own.title, kind: "study", path: own.path }], blocks: cardsBlock(uniqueCards([studyToCard(own.code)])), followups: nextFor({ study: own.code, kind: "study" }) }, { last: lastOf("study", "", { study: own.code }), focus });
  const last = lastOf("study", call.about, { study: own.code });
  const card = cardsBlock(uniqueCards([studyToCard(own.code)]));
  const followups = nextFor({ study: own.code, kind: "study" });
  const brief = studyBrief(own.code);
  const wants = (f: FactName) => call.facts?.includes(f) ?? false;
  const aspects = [...new Set([...studyAspects.filter(([re]) => re.test(said)).map(([, a]) => a), ...(wants("citation") || wants("licence") ? ["citation"] : []), ...(wants("authors") || wants("maker") ? ["who-and-when"] : [])])];
  if (aspects.length) {
    const mine = await input.retrieve(`how to cite, authors, who made it and when: ${own.title}`, { limit: 30, study: own.code });
    const facts = aspects.sort((a, b) => Number(a === "citation") - Number(b === "citation")).flatMap((a) => mine.find((e) => e.id === `study-facts:${own.code}:${a}`) ?? []);
    if (facts.length) {
      // A reference is copied whole: cut into sentences it loses its author and its year.
      const quote = aspects.includes("citation") && brief?.citation;
      const who = facts.find((e) => e.id.endsWith(":who-and-when"));
      const [headline, rest] = who ? splitHeadline(excerpt(who.text, 75)) : [`Cite “${own.title}” like this:`, ""];
      const link = /https?:\/\/doi\.org\/\S+[^\s.,;)]/.exec(brief?.citation ?? "")?.[0];
      const sources: Source[] = [{ n: 1, title: own.title, kind: "study", path: own.path }, ...(link ? [{ n: 2, title: "The published paper", kind: "study" as const, url: link }] : [])];
      return ok({ kind: "answer", headline: headline || `“${own.title}” is a study on IAM PARIS.`, text: [rest && `${rest} [1]`, quote && `${who ? "To cite it: " : ""}${brief!.citation} [${link ? 2 : 1}]`, !who && brief?.status && `Status: ${brief.status}.`].filter(Boolean).join("\n\n") || "This is what its page records [1].", sources, blocks: card, followups }, { last, focus });
    }
    if (brief?.citation) return ok({ kind: "answer", headline: `Cite “${own.title}” like this:`, text: `${brief.citation} [1]`, sources: [{ n: 1, title: own.title, kind: "study", path: own.path }], blocks: card, followups }, { last, focus });
  }
  const place = placesIn(call.question).filter((p) => p !== "World" && !placesIn(own.title).includes(p));
  if (place.length && (candidatePaths(call.question).length || /\b(show|numbers?|chart|data)\b/i.test(call.text))) {
    const measured = candidatePaths(call.question.replace(own.title, " ")).length > 0;
    // The pipeline reads a study's name as a question about its text, so the numbers are asked for
    // without it; they are the study's own when its page is open or it is where they come from.
    const topic = measured ? byRules(call.question.replace(own.title, " ")).topic : "CO2 emissions";
    const wanted = `${upper(topic)} in ${joined(place)}`;
    const reply = await input.native(wanted, { ...asRequest("data", wanted, topic), places: place });
    if (reply?.reply.kind === "result" && reply.reply.filters?.workspace_code?.[0] === own.code) return { status: "ok", reply, focus };
  }
  if (asksParts.test(said) && !/\b(would|could|will|should)\b/i.test(call.text)) {
    const part = /\b(scenarios?|models?|regions?|countries|variables?)\b/i.exec(said)![1].toLowerCase();
    const listed = await input.native(`Which ${/s$/.test(part) ? part : part.replace(/y$/, "ie") + "s"} are in the study “${own.title}”?`);
    if (listed) return { status: "ok", reply: { ...listed, last: listed.last ?? last }, focus };
  }
  const rest = subjectOf(call.question.replace(own.title, " ").replace(/[“”]/g, " ")).filter((w) => !/^(summar|sentence|overview|descri|explain|conclu|paper|report|message|bottom|line|takeaw|simple|short|words?|two|three)/.test(w));
  if ((asksFound.test(said) || (wants("findings") && !/\b(on|about|for|does|did|is|are|how|why)\b/i.test(call.text))) && !rest.length && !(asksAbout.test(call.text) && !asksFound.test(call.text))) {
    const found = await input.native(`What did the study “${own.title}” find?`);
    if (found) return { status: "ok", reply: { ...found, last: found.last ?? last }, focus };
  }
  if ((asksAbout.test(call.text) || ((asksAbout.test(said) || wants("about")) && !wants("findings"))) && rest.length < 2 && brief) {
    const asks = brief.questions.slice(0, 4).map((q) => q.text);
    return ok({ kind: "answer", headline: /^(an?|the) /i.test(brief.summary) ? `“${own.title}” is ${brief.summary.charAt(0).toLowerCase()}${brief.summary.slice(1).replace(/\.?$/, ".")}` : splitHeadline(brief.summary)[0], text: `${brief.findings[0] ? `Its first main finding: ${brief.findings[0].text}` : "Its page does not state its results in words yet."} [1]`, sources: [{ n: 1, title: own.title, kind: "study", path: own.path }], blocks: [...(brief.findings.length > 1 ? [{ type: "list" as const, title: "What it found", items: brief.findings.slice(0, 3).map((x) => x.text) }] : asks.length ? [{ type: "list" as const, title: "Questions the study answers", items: asks }] : []), ...card], followups }, { last, focus });
  }
  const mine = await input.retrieve(call.question.replace(own.title, " "), { limit: 8, study: own.code });
  const reply = await written({ ...call, question: call.question.replace(new RegExp(`,? (according to|in|of|about) the study “${own.title.replace(/[^\w\s]/g, ".")}”`), "") }, input, mine.filter((e) => e.cover >= 0.3));
  if (reply) return ok({ ...reply, blocks: card, followups }, { last, focus });
  const near = mine.find((e) => e.cover >= 0.5);
  return { status: "partial", reply: { reply: { kind: "answer", headline: `“${own.title}” does not say this directly in its published text.`, text: near ? `The closest it comes: ${excerpt(near.text, 55)} [1]` : `${excerpt(brief?.summary ?? own.summary, 45)} [1]`, sources: [{ n: 1, title: own.title, kind: "study", path: own.path }], blocks: card, followups }, last }, focus, evidence: mine };
};

/* ── Lists ──────────────────────────────────────────────────────────────── */

const LABELS: Record<string, string> = { study: "study", story: "data story", tool: "tool", model: "model", project: "project" };
/** Studies that used every model named, in the places and sectors named. */
function studiesWith(call: Call): Draft | undefined {
  const ids = modelsOf(call);
  if (!ids.length) return undefined;
  const places = placesIn(call.question).filter((p) => p !== "World");
  const near = (code: string) => { const s = studyByCode(code); return s && (!places.length || places.some((p) => `${s.title} ${s.search}`.toLowerCase().includes(p.toLowerCase()))); };
  const lists = ids.map((id) => modelSheet(id)!.studies);
  const shared = lists[0].filter((c) => lists.every((l) => l.includes(c)) && near(c));
  const names = joined(ids.map(nameOf));
  const titles = shared.flatMap((c) => studyByCode(c)?.title ?? []);
  const both = ids.length === 2 ? "both " : ids.length > 2 ? "all of " : "";
  const where = places.length ? ` and ${places.length > 1 ? "are" : "is"} about ${joined(places)}` : "";
  const other = shared.length ? [] : [...new Set(lists.flat())];
  return {
    kind: "studies",
    headline: titles.length ? `${upper(plural(titles.length, "study", "studies"))} here ${titles.length === 1 ? "uses" : "use"} ${both}${names}${titles.length === 1 ? where : where.replace(" is ", " are ")}: ${joined(titles.slice(0, 3).map((t) => `“${t}”`))}${titles.length > 3 ? " among them" : ""}.` : `No published study here uses ${both}${names}${where}.`,
    text: `${other.length ? "These use one of them. " : ""}This is read from the results each study published [1].`,
    sources: [{ n: 1, title: "Results", kind: "page", path: "/results" }],
    blocks: cardsBlock(uniqueCards((shared.length ? shared : other).slice(0, 6).map((c) => studyToCard(c)))),
    followups: titles.length ? nextFor({ study: shared[0], kind: "study" }) : ids.map((id) => say(`What does ${nameOf(id)} cover?`)),
  };
}
/** "Which studies have data for Spain?" once the plan has written it out: from the results themselves (brain/availability.ts). */
async function fromResults(call: Call, input: AgentInput): Promise<ToolResult | undefined> {
  if (!availabilityAsked(call.question)) return undefined;
  const found = await availabilityReply(call.question, input.api).catch(() => undefined);
  if (!found?.held) return found && ok(found.reply);
  const last = lastOf(found.topic ? "data" : found.held.target === "workspace_code" ? "studies" : "model", found.topic, { places: found.places, study: found.study });
  return ok(found.reply, { last: last && { ...last, available: found.held } });
}
const listStudies: Run = async (call, input) => {
  const held = await fromResults(call, input);
  if (held) return held;
  const using = studiesWith(call);
  if (using) return ok(using, { last: lastOf("studies", call.about) });
  const words = `${call.question} ${call.about}`;
  const places = placesIn(call.question).filter((p) => !/^(World|EU)$/.test(p));
  const selection: StudySelection = {};
  for (const key of facetKeys) {
    const ids = namedFacets(key, words).map((f) => f.id);
    if (ids.length) selection[key] = ids;
  }
  const facets = Object.keys(selection).length > 0 && filterStudies(selection).length > 0 && places.length <= (selection.region?.length ?? 0);
  const topic = call.about || subjectOf(call.question).join(" ");
  const native = facets ? await input.native(call.question, asRequest("studies", call.question, topic)) : undefined;
  if (native?.reply.kind === "studies" && !/\b(anything|useful|something|have you)\b/i.test(call.text)) return { status: "ok", reply: native };
  // No study is filed under it: whatever page speaks of it, story, study, model or tool.
  const [texts, all, ...perPlace] = await Promise.all([input.retrieve(call.question, { limit: 12, kinds: ["study", "story", "project"] }), input.retrieve(call.question, { limit: 10 }), ...places.slice(0, 3).map((p) => input.retrieve(`${topic.replace(new RegExp(places.join("|"), "gi"), "")} ${p}`, { limit: 4 }))]);
  const first = perPlace.map((list) => list.filter((e) => e.kind !== "glossary")).flatMap((list) => list.slice(0, 2));
  const fits = (e: Evidence) => (!places.length || places.some((p) => placesIn(`${e.title} ${e.heading ?? ""} ${e.text}`).includes(p))) && sharesSubject(call.question, `${e.title} ${e.heading ?? ""} ${e.text}`, places);
  const pages = merge(first, call.item ? [call.item] : [], texts, all).filter((e) => e.cover >= 0.4 && ["study", "story", "tool", "model", "project"].includes(e.kind) && fits(e));
  if (!pages.length) return native ? { status: "partial", reply: native } : { status: "empty", reply: { reply: miss(call, texts) }, evidence: texts };
  const cards = uniqueCards(pages.map((e) => cardOf(e))).slice(0, 5);
  const [top] = pages;
  const line = bestLine(call.question, passageOf(top)) ?? splitHeadline(top.text)[0];
  const kinds = [...new Set(cards.map((c) => LABELS[c.kind] ?? "page"))];
  return ok(
    {
      kind: "answer",
      headline: cards.length === 1 ? `One page is about this: “${cards[0].title}”.` : `${upper(plural(cards.length, "page"))} fit; start with the ${kinds[0]} “${cards[0].title}”.`,
      text: `${line.replace(/\.?$/, ".")} [1]`,
      sources: [sourceOf(top)],
      blocks: cardsBlock(cards, undefined, { label: "All studies", path: "/results" }),
      followups: [...(top.study || top.model ? nextFor(top).slice(0, 1) : []), ...(places[0] ? [say(`CO2 emissions in ${places[0]}`)] : []), say("Which studies are there?", "Which studies are on IAM PARIS?")],
    },
    { last: lastOf("studies", topic, { places }), evidence: pages },
  );
};

const types: [RegExp, RegExp, string][] = [
  [/\b(CGE|(computable )?general equilibrium)\b/i, /general equil/i, "of the general equilibrium kind"],
  [/\bpartial[- ]equilibrium\b/i, /partial equil/i, "of the partial equilibrium kind"],
  [/\boptimi[sz]\w+/i, /optimi[sz]/i, "optimisation models"],
  [/\bsimulation\b/i, /simulation/i, "simulation models"],
  [/\binput[- ]output\b/i, /input[- ]?output/i, "input-output models"],
  [/\bmacro-?econom\w*/i, /macro-?econom/i, "macroeconomic models"],
];
/** Models that meet every fact asked for: "open source and covering land use". */
/** The teams a question names, by a word that belongs to one institute's name and not to every institute's. */
const everyTeam = /^(university|institute|national|technical|technology|research|energy|environment\w*|climate|global|group|planning|systems|royal|international|economic|management|change|studies|with|models?|open|central|joint|school|project|from|european|development|agency)$/i;
const teamsIn = (question: string): string[] => {
  const words = new Set((question.replace(/\bimperial( college)?\b/gi, "Grantham Imperial").match(/\p{L}[\p{L}\d]{2,}/gu) ?? []).filter((x) => !everyTeam.test(x) && !placesIn(x).length).map((x) => x.toLowerCase()));
  const named = (institute = "") => (institute.match(/\p{Lu}[\p{L}\d]{2,}/gu) ?? []).filter((x) => words.has(x.toLowerCase()));
  return [...new Set(modelIndex().flatMap((m) => named(m.institute)))];
};
const listModels: Run = async (call, input) => {
  const held = await fromResults(call, input);
  if (held) return held;
  const q = `${call.question} ${call.about}`;
  type Test = { say: string; of: (id: string) => boolean };
  // "Models from Germany": by the seat of the institute, which the catalogue does name.
  const from = placesIn(q).filter((p) => modelIndex().some((m) => homeOf(m.institute).includes(p)) && !/\bcover\w*|\bresults? for\b/i.test(call.text));
  const tests: Test[] = [
    ...(/\b(open[- ]?source|source code|public code|github|gitlab|open models?)\b/i.test(q) ? [{ say: "have a link to their source code", of: (id: string) => modelSheet(id)!.facts.some((f) => f.label === "Source code") }] : []),
    ...covers.flatMap(([ask, label, name]) => (ask.test(q) ? [{ say: `cover ${name}`, of: (id: string) => coversTopic(modelSheet(id)!, [ask, label, name]) }] : [])),
    ...from.map((p) => ({ say: `are developed by a team in ${p}`, of: (id: string) => homeOf(modelSheet(id)!.institute).includes(p) })),
    ...(/\b(from|by|of|at|made|develop\w*|team)\b/i.test(call.question) && teamsIn(call.question).length ? [{ say: `are developed at ${joined(teamsIn(call.question).filter((t) => t !== "Grantham" || !/imperial/i.test(call.question)).concat(/imperial/i.test(call.question) && !teamsIn(call.question).includes("Imperial") ? ["Imperial College"] : []))}`, of: (id: string) => teamsIn(call.question).some((t) => modelSheet(id)!.institute?.includes(t)) }] : []),
    ...types.flatMap(([ask, type, name]) => (ask.test(q) ? [{ say: `are ${name}`, of: (id: string) => type.test(modelSheet(id)!.type ?? "") }] : [])),
    ...namedFacets("project", q).map(({ id: p }) => ({ say: `belong to ${projectLabel(p)}`, of: (id: string) => modelIndex().find((m) => m.id === id)!.projects.includes(p) })),
    ...(/\b(used|results?|stud(y|ies))\b/i.test(call.question) && /\bmodels?\b.*\b(used in|with results|have results|in stud)/i.test(call.question) ? [{ say: "are used in studies here", of: (id: string) => modelSheet(id)!.studies.length > 0 }] : []),
  ];
  const topic = call.about || subjectOf(call.question).join(" ");
  if (!tests.length && /\b(who|whom|which (institutes?|universities|teams|organi[sz]ations))\b/i.test(call.question)) {
    const makers = modelIndex().filter((m) => m.institute && m.institute.length < 60);
    const some = ["GCAM", "MUSE", "GEMINI-E3", "FORECAST"].flatMap((n) => makers.find((m) => m.name === n) ?? []);
    return ok(
      { kind: "answer", headline: `Universities, research institutes and a few companies: ${new Set(makers.map((m) => m.institute)).size} different teams are named for the models here.`, text: `For example, ${joined(some.map((m) => `${m.institute} develops ${shown(m.name)}`))} [1].`, sources: [{ n: 1, title: "Models", kind: "page", path: "/models" }], blocks: cardsBlock(uniqueCards(some.map((m) => modelToCard(m.id))), undefined, { label: "All models", path: "/models" }), followups: [say(`What is ${some[0].name}?`), say("Which models are open source?"), say("Which models are there?", "Which models are on IAM PARIS?")] },
      { last: lastOf("model", topic) },
    );
  }
  // "An example of one", said of models as such.
  if (!tests.length && !/\bmodels?\b/i.test(call.question)) tests.push({ say: "are described here", of: () => true });
  if (!tests.length) {
    const native = await input.native(call.question, asRequest("model", call.question, topic));
    const plain = native && !/^IAM PARIS documents \d+ models/.test(native.reply.headline ?? "");
    if (native && (plain || !subjectOf(call.question).length)) return { status: "ok", reply: native };
    return read({ ...call, item: undefined }, input);
  }
  const all = modelIndex().filter((m) => modelSheet(m.id));
  // "Which of these" after a short list means the models in it; a long list was shown only in part.
  const listed = /\b(of|among) (them|these|those)\b|\bany of\b/i.test(call.text) && (call.focus?.listed?.length ?? 0) < 6 ? call.focus?.listed?.filter((l) => l.kind === "model").flatMap((l) => l.id ?? []) : undefined;
  const pool = listed?.length && listed.length > 1 ? all.filter((m) => listed.includes(m.id)) : all;
  const met = (id: string) => tests.filter((t) => t.of(id)).length;
  const usual = ["GCAM", "TIAM_Grantham", "MUSE", "GEMINI-E3", "OSeMOSYS"];
  const order = (a: { id: string; name: string }, b: { id: string; name: string }) => met(b.id) - met(a.id) || Number(usual.includes(b.name)) - Number(usual.includes(a.name)) || modelSheet(b.id)!.studies.length - modelSheet(a.id)!.studies.length || a.name.localeCompare(b.name);
  const fits = pool.filter((m) => met(m.id) === tests.length).sort(order);
  const what = joined(tests.map((t) => t.say));
  const some = fits.length ? fits : pool.filter((m) => met(m.id) > 0).sort(order).slice(0, 4);
  const names = some.map((m) => shown(m.name));
  const one = fits.length === 1 ? what.replace(/\bhave a link to their\b/g, "has a link to its").replace(/\bcover\b/g, "covers").replace(/\bare\b/g, "is").replace(/\bbelong\b/g, "belongs").replace(/ models$/, "") : what;
  const headline = fits.length > 5 ? `${fits.length} models on IAM PARIS ${what}, ${joined(names.slice(0, 5))} among them.` : fits.length ? `${joined(names)} ${one}.` : `No model here is recorded to ${what.replace(/\bare\b/g, "be")}.`;
  const rest = fits.length > 5 && fits.length <= 30 ? `All of them: ${names.join(", ")}. ` : fits.length ? "" : `${tests.length > 1 && some.length ? "These meet part of it. " : ""}`;
  return {
    status: fits.length ? "ok" : "partial",
    reply: {
      reply: {
        kind: "answer",
        headline,
        text: `${rest}This is read from what the modelling teams recorded in the model catalogue [1]; a model can do more than its record says.`,
        sources: [{ n: 1, title: "Models", kind: "page", path: "/models" }],
        blocks: cardsBlock(uniqueCards(some.slice(0, 6).map((m) => modelToCard(m.id))), undefined, { label: "All models", path: "/models" }),
        followups: [...(some.length > 1 ? [say("Compare the first two", `Compare ${some[0].name} and ${some[1].name}`)] : []), ...(some[0] ? [say(`What is ${shown(some[0].name)}?`, `What is ${some[0].name}?`)] : []), say("Which models are there?", "Which models are on IAM PARIS?")],
      },
      last: lastOf("model", topic),
    },
  };
};

const listTools: Run = async (call, input) => {
  const named = namedApps(call.question).filter(({ phrase }) => phrase.length > 4).map((a) => a.app);
  const wanted = namedAppTypes(call.question).map((t) => t.id);
  const bareTopic = (s: string) => libraryWords(s.replace(/\b(library|classroom|website|online)\b/gi, " "));
  const [byText, byTopic] = await Promise.all([input.retrieve(call.question, { limit: 8, kinds: ["tool"] }), call.about ? input.retrieve(call.about, { limit: 8, kinds: ["tool"] }) : []]);
  const words = searchApps(bareTopic(`${call.about || call.question}`), wanted.length ? { type: wanted } : {}).hits.slice(0, 6).map((h) => h.app.id);
  const score = new Map<number, number>();
  const add = (ids: number[], weight: number) => ids.forEach((id, i) => score.set(id, (score.get(id) ?? 0) + weight / (i + 3)));
  add(byText.map((e) => Number(e.app)), 1.2);
  add(byTopic.map((e) => Number(e.app)), 1);
  add(words, 1);
  if (call.item?.app) score.set(Number(call.item.app), (score.get(Number(call.item.app)) ?? 0) + 0.3);
  // A named kind of tool is a wish, not only a word: a game is not answered by a database.
  if (wanted.length) for (const [id, s] of score) if (apps.find((a) => a.id === id)?.type.some((t) => wanted.includes(t))) score.set(id, s + 0.35);
  named.forEach((a) => score.set(a.id, (score.get(a.id) ?? 0) + 1));
  const order = [...score].filter(([id]) => apps.some((a) => a.id === id)).sort((a, b) => b[1] - a[1]);
  const fits = order.filter(([, s]) => s >= order[0][1] * 0.45).slice(0, 5).map(([id]) => apps.find((a) => a.id === id)!);
  const topic = call.about || subjectOf(call.question).join(" ");
  if (!fits.length) {
    const native = await input.native(call.question, asRequest("tool", call.question, topic));
    return native ? { status: "partial", reply: native } : { status: "empty" };
  }
  const [best] = fits;
  return ok(
    {
      kind: "apps",
      headline: fits.length === 1 ? `One tool fits: ${best.title}.` : `${upper(plural(fits.length, "tool"))} fit; ${best.title} is the closest match.`,
      text: `${excerpt(best.description, 40)} [1]`,
      sources: [{ n: 1, title: best.title, kind: "tool", path: best.path }],
      blocks: cardsBlock(uniqueCards(fits.map((a) => appToCard(a.id, call.question.split(/\s+/)))), undefined, { label: "App library", path: libraryPath }),
      facts: fits.map((a) => a.title),
      actions: [{ type: "navigate", label: "Open its page", path: best.path }],
      followups: [say(`Tell me more about ${best.title}`), ...(call.about && call.about.split(/\s+/).length < 5 ? [say(`Studies about ${call.about}`)] : []), say("Tools with interactive maps")],
    },
    { last: lastOf("tool", topic), focus: { kind: "tool", id: String(best.id), title: best.title, path: best.path, listed: fits.map((a) => ({ kind: "tool", id: String(a.id), title: a.title })), by: "answer" } },
  );
};

/* ── The last answer in another form ────────────────────────────────────── */

const wantsTable = /\btables?\b|\brows?\b|\bcolumns?\b/i;
const wantsShort = /\b(short\w*|brief\w*|one (line|sentence)|two sentences|in short|sum(marise|marize| (it|that|this) up)|summar\w+|tl;?dr|headline)\b/i;
/** The numbers of a chart as a table: a few years across, one line per row. */
export function tableOf(blocks: Block[] | undefined, years: string[] = []): Block | undefined {
  const chart = blocks?.find((b) => b.type === "chart");
  if (chart?.type === "chart" && chart.series.length) {
    const filled = chart.years.filter((_, i) => chart.series.some((s) => typeof s.values[i] === "number"));
    const asked = filled.filter((y) => years.includes(String(y)));
    const decades = filled.filter((y) => y % 10 === 0 && y >= 2020);
    const pick = asked.length ? asked.slice(0, 6) : (decades.length ? decades : filled).slice(0, 5);
    const digits = (v: number) => (Math.abs(v) >= 100 ? 0 : Math.abs(v) >= 1 ? 1 : 3);
    const cell = (v: number | null | undefined) => (typeof v === "number" ? v.toLocaleString("en-GB", { maximumFractionDigits: digits(v) }) : "n/a");
    const rows = chart.series.slice(0, 15).map((s) => [s.label, ...pick.map((y) => cell(s.values[chart.years.indexOf(y)]))]);
    return { type: "table", title: chart.title, columns: [{ label: "" }, ...pick.map((y) => ({ label: String(y), numeric: true }))], rows, caption: `In ${chart.unit}.${chart.series.length > 15 ? ` The first 15 of ${chart.series.length} lines.` : ""}` };
  }
  const cards = blocks?.flatMap((b) => (b.type === "cards" ? b.items : [])) ?? [];
  if (cards.length > 1) return { type: "table", columns: [{ label: "Name" }, { label: "What it is" }], rows: cards.slice(0, 10).map((c) => [c.title, [c.summary ? excerpt(c.summary, 16) : "", ...(c.meta ?? [])].filter(Boolean).join("; ")]) };
  return undefined;
}
const reshape: Run = async (call, input) => {
  const held = input.conversation.messages.filter((m) => m.role === "assistant").at(-1)?.reply;
  if (!held) return { status: "empty" };
  const { trace: _, ms: _ms, options: _o, token: _t, state: _s, ...reply } = held;
  // It is the same answer: what it is about stays as it was.
  const same = { focus: call.focus };
  if (wantsTable.test(call.text)) {
    const drawn = held.blocks?.find((b) => b.type === "table");
    if (drawn) return ok({ ...reply, headline: /^I could not find /.test(reply.headline ?? "") ? "This is the table of the nearest numbers." : `This is the table: ${reply.headline ?? ""}`, blocks: [drawn, ...held.blocks!.filter((b) => b !== drawn)] }, same);
    const table = tableOf(held.blocks, [...yearsIn(call.text), ...(call.focus?.years ?? []), ...(held.years && held.years.length < 6 ? held.years : [])]);
    return table ? ok({ ...reply, headline: `As a table: ${reply.headline ?? reply.title ?? "the last answer"}`, blocks: [table, ...(held.blocks ?? []).filter((b) => b.type !== "cards" || held.kind === "result")] }, same) : { status: "empty" };
  }
  if (/\b(chart|graph|plot)\b/i.test(call.text)) {
    const drawn = held.blocks?.find((b) => b.type === "chart");
    return drawn ? ok({ ...reply, blocks: [drawn, ...held.blocks!.filter((b) => b !== drawn)] }, same) : { status: "empty" };
  }
  if (plainWords.test(call.text) || /\b(understand|mean)\b/i.test(call.text)) {
    if (held.kind === "result") return { status: "empty" };
    const about = call.focus?.kind === "concept" ? call.focus.title : "";
    const found = merge(await input.retrieve(`${about || call.question} in simple words`, { limit: 10 }), about ? await input.retrieve(about, { limit: 10, kinds: ["glossary", "page"] }) : []);
    const before = `${held.headline} ${held.text}`;
    const concept = explained({ ...call, question: about ? `What is ${about}, in simple words?` : call.question }, found, before);
    // The plain version was shown already: its first sentence alone.
    const plainShown = found.some((e) => e.id.endsWith(":plain") && before.includes(e.text.slice(0, 40)));
    if (plainShown) return ok({ ...reply, headline: `In one sentence: ${held.headline!.charAt(0).toLowerCase()}${held.headline!.slice(1)}`, text: held.sources?.length ? `From “${held.sources[0].title}” [1].` : "", blocks: [] }, same);
    if (concept) return ok(concept, same);
    if (call.focus?.kind === "model" || call.focus?.kind === "study") return { status: "empty" };
    return read({ ...call, found }, input);
  }
  if (wantsShort.test(call.text)) {
    if (!held.headline) return { status: "empty" };
    const [first] = splitHeadline(held.text);
    const two = /\btwo\b/i.test(call.text);
    return ok({ ...reply, headline: `In short: ${held.headline}`, text: two && first ? first : (held.sources?.length ? `Source: ${held.sources[0].title} [1].` : ""), sources: held.sources?.slice(0, 1).map((s) => ({ ...s, n: 1 })), blocks: held.kind === "result" ? held.blocks?.slice(0, 1) : [], notes: undefined }, same);
  }
  return { status: "empty" };
};

/* ── What a site cannot do ──────────────────────────────────────────────── */

const cannot: [RegExp, string, string][] = [
  [/\be-?mail\b|\bsend (me|it|this|that|us)\b|\bnewsletter\b|\bremind me\b/i, "I cannot send e-mail or messages.", "You can copy an answer from this chat, or share the link of a study or chart."],
  [/\b(write|make|create|prepare|draft|compose|give|do)\b.{0,20}\b(lesson plan|essay|homework|poem|song|press release|presentation|slides|powerpoint|speech|article)\b|\bwrite (me|my|an?)\b/i, "I cannot write that for you.", "I can answer from the results, studies, models and tools on this site, and you can use those answers in your own text."],
  [/\b(do|can|could|will|would) (you|iam paris) (also )?(give|offer|provide|have|award)\b.{0,20}\b(funding|funds|grants?|money|jobs?|internships?|scholarships?)\b/i, "Nothing on this site offers that: IAM PARIS publishes studies, model results and tools.", "The team can say more through the contact page."],
  [/\b(call|phone|ring) (me|you|them)\b/i, "I cannot make calls.", "The team answers through the contact page."],
  [/\b(book|buy|order|reserve|pay for)\b.*\b(flights?|tickets?|hotel|trip|panels?)\b/i, "I cannot book or buy anything.", "I can say what the studies here found about travel, energy and emissions."],
];
export const beyond = (text: string) => cannot.some(([re]) => re.test(text));
const other: Run = async (call, input) => {
  const refused = cannot.find(([re]) => re.test(call.text));
  if (refused) {
    const listed = call.focus?.listed?.slice(0, 3) ?? [];
    const cards = uniqueCards(listed.map((l) => (l.kind === "tool" ? appToCard(Number(l.id)) : l.kind === "study" ? studyToCard(l.id ?? "") : l.kind === "model" ? modelToCard(l.id ?? "") : undefined)));
    return ok({ kind: "help", headline: refused[1], text: `${refused[2]}${cards.length ? " This is what we were looking at." : ""}`, blocks: cardsBlock(cards), actions: /e-?mail|call|offers/.test(refused[1]) ? [{ type: "navigate", label: "Contact the team", path: "/contact" }] : undefined, followups: [say("What can I do here?"), say("How do I save a chart as an image?"), say("How do I contact the team?")] }, { focus: call.focus });
  }
  const stored = matchFaq(call.question) ?? matchFaq(call.text);
  if (stored) return ok(faqReply(stored.faq.id)!);
  const talk = smallTalk(call.text);
  if (talk) return ok(talk, { focus: call.focus });
  // A question the model took for a remark, although a page is about it.
  const [top] = [...call.found].sort((a, b) => b.cover - a.cover);
  if (top && top.cover >= 0.6 && subjectShare(call.question, `${top.title} ${top.heading ?? ""} ${top.text}`, placesIn(call.question)) >= 0.5) return read(call, input);
  return ok(smallTalk("off topic")!, { focus: call.focus });
};

/** How to do something on the site: its documentation and stored answers before anything else. */
const help: Run = async (call, input) => {
  const stored = matchFaq(call.question) ?? matchFaq(call.text);
  if (stored && stored.score >= 0.7) return ok(faqReply(stored.faq.id)!);
  const own = await input.retrieve(call.question, { limit: 8, kinds: ["docs", "page"] });
  return read({ ...call, item: undefined, found: merge(own, call.found.filter((e) => /^(docs|page)$/.test(e.kind))) }, input);
};

export const tools: Record<ToolName, Run> = { numbers, read, model, study, list_studies: listStudies, list_models: listModels, list_tools: listTools, help, reshape, other };
