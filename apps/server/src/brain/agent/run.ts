import type { Decision, Focus, Source } from "../../shared/types.ts";
import { focusFrom, resolveFocus } from "../focus.ts";
import { matchFaq, modelSheet } from "../knowledge.ts";
import type { CompleteJson } from "../llm.ts";
import { judge as relevance } from "../relevance.ts";
import { smallTalk } from "../talk.ts";
import { onlyScope, parseLine, placesIn, unknownPlace, yearsIn } from "../understand.ts";
import { candidatePaths } from "../variables.ts";
import { faqReply, joined, say, studyByCode, type Draft } from "./cards.ts";
import { isToolWord, plan, planPrompt, planSchema, type Action, type ToolName } from "./plan.ts";
import { beyond, GATE, miss, tools, type Call } from "./tools.ts";
import type { AgentInput, AgentOutcome, Evidence, RunAgent, ToolResult, Verdict } from "./types.ts";

/** What a turn may use (docs/assistant-v2/AGENT.md). */
const LIMITS = { runs: 3, noNewActionAfter: 12_000 };

/* ── What stays with the rules ──────────────────────────────────────────── */

const inWords = /\b(why|how come|reasons?|barriers?|obstacles?|stud(y|ies)|papers?|reports?|tools?|apps?|maps?|games?|explain|mean(s|ing)?|difference between|cover\w*|dependen\w*|worth|recommend|should|target|on track|meet|anything|something)\b/i;
const halvesOf = (question: string) => question.replace(/[?!.\s]+$/, "").split(/\s*(?:[?;]|,? and (?=(?:is|are|was|were|do|does|did|can|could|will|which|what|who|where|when|why|how)\b))\s*/i).filter((h) => h.split(/\s+/).length > 2);
/** Two questions of which only one is for numbers. */
const mixed = (text: string) => {
  const halves = halvesOf(text);
  return halves.length === 2 && halves.filter((h) => candidatePaths(h).length > 0).length === 1 && !halves.some((h) => onThis.test(h));
};
/** A first question for numbers about a place or a year: the pipeline from before is measured on these. */
export const plainNumbers = (text: string) => candidatePaths(text).length > 0 && (placesIn(text).length > 0 || yearsIn(text).length > 0) && !inWords.test(text) && !mixed(text);
/** A sum or a small change on the numbers just shown, which the rules do on the rows themselves. */
const onNumbers =
  /^\W*(?:(?:and|ok|okay|so|now|then|but|no|sorry|please|fine|just|same|only)[, ]+)*(?:per (?:person|capita|head)|(?:in|as) (?:percent\w*|%|shares?|euros?|dollars?|tonnes|million|absolute)|(?:add|include|plus|only|drop|remove|without|leave out|back to|go back|same|versus|vs)\b|which (?:model|scenario|study)\b|(?:what|which) (?:unit|source)|sources?\W*$|(?:show|give) (?:me )?(?:a |the )?(?:chart|graph|plot|numbers?)\W*$|(?:the )?(?:highest|lowest)\b|by how much|how (?:far|much) do the models)/i;
const onThis = /\b(this|that|the|its?|they|them)\b/i;

function leaveToRules(input: AgentInput, focus: Focus | undefined, pointed: boolean): string | undefined {
  const { text, conversation, chart, context } = input;
  const words = text.split(/\s+/).length;
  const first = !conversation.messages.some((m) => m.role === "assistant");
  if (chart && (/\b(chart|graph|plot|figure|looking at|lines?|bars?)\b/i.test(text) || (first && words <= 6))) return "It is about the open chart.";
  if (first && plainNumbers(text)) return "A plain first question for numbers.";
  if (pointed) return undefined;
  const before = parseLine(conversation.last?.line ?? "");
  if (focus?.kind === "data" && before?.act === "data" && words <= 9 && (onlyScope(text) || onNumbers.test(text)) && !/\btable\b/i.test(text)) return "A small change of the numbers shown.";
  // One thing about the tool on screen: its page and the library entry are read by the rules.
  if (focus?.kind === "tool" && words <= 9 && /\b(it|this|its)\b/i.test(text) && !/\b(like|similar|other|another|else)\b/i.test(text)) return "It is about the tool on screen.";
  if (first && /^\/(models|results|application_library|library)\/?$/.test(context?.path ?? "") && words <= 3) return "Too short to read.";
  return undefined;
}

/* ── Looking first ──────────────────────────────────────────────────────── */

const itemEvidence = (item: NonNullable<Focus["listed"]>[number]): Evidence | undefined => {
  const base = { cover: 1, rank: -1, title: item.title };
  if (item.kind === "study" && item.id) {
    const study = studyByCode(item.id);
    return study && { ...base, id: `item:study:${item.id}`, kind: "study", text: study.summary, path: study.path, study: item.id };
  }
  const sheet = item.kind === "model" && item.id ? modelSheet(item.id) : undefined;
  return sheet && { ...base, id: `item:model:${item.id}`, kind: "model", text: sheet.summary ?? sheet.name, path: sheet.path, model: item.id };
};
/** Two searches as one list: by rank in each, one line per page, and something of every kind that fits. */
export function fuse(lists: Evidence[][], most = 7): Evidence[] {
  const score = new Map<string, { e: Evidence; s: number }>();
  for (const list of lists)
    list.forEach((e, i) => {
      const at = score.get(e.id);
      if (at) at.s += 1 / (i + 10);
      else score.set(e.id, { e, s: 1 / (i + 10) });
    });
  const pages = new Set<string>();
  const ranked = [...score.values()].sort((a, b) => b.s - a.s).map((x) => x.e).filter((e) => {
    const page = `${e.title}|${e.path ?? ""}`;
    return !pages.has(page) && Boolean(pages.add(page));
  });
  const kept = ranked.slice(0, most);
  const kinds = new Set(kept.map((e) => e.kind));
  for (const e of ranked.slice(most)) {
    if (kinds.has(e.kind) || e.cover < 0.5) continue;
    // The last of a kind that is there more than twice makes room.
    const at = kept.findLastIndex((x) => kept.filter((y) => y.kind === x.kind).length > 2);
    if (at < 0) break;
    kinds.add(e.kind);
    kept[at] = e;
  }
  return kept;
}

/* ── Putting a reply together ───────────────────────────────────────────── */

const renumber = (text: string, by: number) => text.replace(/\[(\d+)\]/g, (_, n: string) => `[${Number(n) + by}]`);
/** Two answers to the two halves of one message, as one. */
export function combine(a: Draft, b: Draft): Draft {
  const plan = a.plan ? a : b.plan ? b : undefined;
  const have = a.sources?.length ?? 0;
  const second = `${b.headline ?? ""}${b.text ? ` ${b.text}` : ""}`.trim();
  const sources: Source[] = [...(a.sources ?? []), ...(b.sources ?? []).map((s) => ({ ...s, n: s.n + have }))];
  const followups = [a.followups?.[0], b.followups?.[0], a.followups?.[1], b.followups?.[1]].filter((f) => f !== undefined);
  return {
    ...(plan ? { plan: plan.plan, filters: plan.filters, years: plan.years, scope: plan.scope, url: plan.url } : {}),
    kind: a.kind === "help" ? b.kind : a.kind,
    headline: a.headline,
    text: [a.text, renumber(second, have)].filter(Boolean).join("\n\n"),
    blocks: [...(a.blocks ?? []), ...(b.blocks ?? [])].slice(0, 5),
    sources,
    followups: followups.filter((f, i, all) => all.findIndex((x) => x!.text === f!.text) === i).slice(0, 4),
    notes: [...(a.notes ?? []), ...(b.notes ?? [])],
    actions: [...(a.actions ?? []), ...(b.actions ?? [])].filter((x, i, all) => all.findIndex((y) => JSON.stringify(y) === JSON.stringify(x)) === i).slice(0, 3),
    studies: a.studies ?? b.studies,
    apps: a.apps ?? b.apps,
  };
}
/** How to use the site: what the file or chart is about does not have to come back in the answer. */
const siteHelp = /\b(download\w*|upload\w*|csv|excel|export|save|share|embed|template|file|account|api)\b/i;
/** Gaps in how it is said rather than in what it is about: the answer keeps its first sentence. */
const inManner = /^(a reason why|the target itself|whom to ask|a year|a table|a chart|a map)$/;
/** What was asked and is not here comes before what is. */
export function withMissing(reply: Draft, missing: string[]): Draft {
  if (missing.length && missing.every((m) => inManner.test(m))) return missing.includes("a reason why") ? { ...reply, text: `${reply.text}\n\nThe pages here do not state a reason more directly than this.`.trim() } : reply;
  const real = [...new Set(missing.filter((m) => !inManner.test(m)))].slice(0, 3);
  if (!real.length || /^I could not find /.test(reply.headline ?? "")) return reply;
  // Of this question only: the site may well have other things on the same place or subject.
  const where = real.every((m) => placesIn(m).length || unknownPlace(`in ${m}`));
  const what = where ? `this for ${joined(real)}` : real.every((m) => /^the study /.test(m)) ? `this in ${joined(real)}` : `${joined(real)} for this question`;
  return { ...reply, headline: `I could not find ${what}; this is the nearest there is.`, text: `${reply.headline ?? ""} ${reply.text}`.trim() };
}

/* ── The turn ───────────────────────────────────────────────────────────── */

/** Where else to look when a tool does not have it. */
const instead: Record<ToolName, ToolName[]> = {
  numbers: ["read"],
  read: ["numbers", "list_studies", "list_tools"],
  model: ["read", "numbers"],
  study: ["numbers", "read"],
  list_studies: ["read", "list_tools", "numbers"],
  list_models: ["read"],
  list_tools: ["read", "list_studies"],
  reshape: [],
  other: [],
};
const worth: Record<Verdict["verdict"], number> = { same: 2, nearby: 1, none: 0 };
type Attempt = { tool: ToolName; result: ToolResult; verdict: Verdict };

const withoutSite = (query: string) => {
  const less = query.replace(/(?:\b(?:on|to|for|in|from|at|of|by) )?(?:the )?\bIAM ?PARIS\b/gi, " ").replace(/\s+/g, " ").trim();
  return less.split(" ").length >= 3 ? less : query;
};
export type Parts = { judge: typeof relevance; now: () => number };
export const makeAgent =
  ({ judge, now }: Parts = { judge: relevance, now: () => performance.now() }): RunAgent =>
  async (given) => {
    // The name of the site is in every question about it and tells no page from another.
    const input: AgentInput = { ...given, retrieve: (query, options) => given.retrieve(withoutSite(query), options) };
    const { text, conversation, context, trace } = input;
    const started = now();
    const note = (subject: string, question: string, rest: Partial<Decision>) => trace.push({ subject, question, options: [], probabilities: {}, ms: 0, source: "policy", outcome: "accepted", ...rest });
    const { focus, item } = resolveFocus(text, conversation, context);
    const left = leaveToRules(input, focus, Boolean(item));
    note("focus", "What is it about?", { choice: item?.title ?? focus?.title, reason: left ?? (item ? `Points at “${item.title}” in the last list.` : focus ? `${focus.kind} “${focus.title}”, set by ${focus.by === "page" ? "the open page" : focus.by === "visitor" ? "the visitor" : "the last answer"}.` : "Nothing is held.") });
    if (left) return undefined;

    // A question with a checked answer, in very nearly its own wording, needs no model.
    const stored = !/\b(it|that|this|those|these|they|there)\b/i.test(text) && text.split(/\s+/).length >= 3 ? matchFaq(text) : undefined;
    if (stored && stored.score >= 0.95) {
      note("answer", "Is this a question we have a checked answer for?", { choice: stored.faq.id, source: "match", reason: "A curated answer in data/faq.json covers it." });
      return { reply: faqReply(stored.faq.id)!, focus };
    }

    if (/^(?:.*[.!?]\s+)?(?:so |and )?what (?:can|could|do) (?:i|you) do(?: here| on (?:here|this (?:site|website)))?\W*$/i.test(text)) {
      const reply = smallTalk("what can you do");
      note("answer", "Is it about the site itself?", { choice: "what can you do" });
      if (reply) return { reply, focus };
    }

    input.status("Looking through the site");
    const titled = item?.title ?? (focus && focus.kind !== "page" ? [focus.topic ?? focus.title, ...(focus.places ?? []).slice(0, 2)].join(" ") : "");
    const [plain, wide] = await Promise.all([input.retrieve(text, { limit: 10 }), titled && !text.includes(titled) ? input.retrieve(`${text} ${titled}`, { limit: 10 }) : []]);
    const picked = item && itemEvidence(item);
    const candidates = [...(picked ? [picked] : []), ...fuse([plain, wide], picked ? 6 : 7)];
    note("search", "What does the site have on it?", { options: candidates.map((e, i) => ({ id: String(i + 1), label: e.title, detail: e.heading })), reason: candidates.length ? `${candidates.length} candidates, the best covers ${Math.round(Math.max(...candidates.map((e) => e.cover)) * 100)}% of the question.` : "Nothing found." });

    input.status("Reading your question");
    const planned = await plan({ text, conversation, context, chart: input.chart, focus, item, candidates }, input.ask, trace);
    if (!planned) return undefined;
    const { question } = planned;
    // What a website cannot do is said at once, whatever the model would look up for it.
    if (beyond(text)) planned.actions = [{ tool: "other", item: 0, about: "" }];

    let runs = 0;
    const done = new Set<string>();
    const attempt = async (action: Action, whole: string, stream: boolean): Promise<Attempt> => {
      runs++;
      done.add(action.tool);
      const call: Call = { question: whole, text, about: action.about, item: candidates[action.item - 1], focus, found: candidates, stream };
      const from = now();
      let result: ToolResult;
      try {
        result = await tools[action.tool](call, input);
      } catch (error) {
        if (error instanceof Error && error.message === "The reader left.") throw error;
        note("tool", `Run ${action.tool}`, { choice: action.tool, ms: Math.round(now() - from), outcome: "error", reason: error instanceof Error ? error.message : String(error) });
        return { tool: action.tool, result: { status: "error" }, verdict: { verdict: "none", missing: [], reason: "The tool failed." } };
      }
      const reply = result.reply?.reply;
      const seen: Verdict = !reply || result.status === "empty" || result.status === "error" ? { verdict: "none", missing: result.missing ?? [], reason: "Nothing was found." } : /^(other|reshape)$/.test(action.tool) || reply.kind === "help" ? { verdict: "same", missing: [], reason: "Nothing was looked up." } : judge((siteHelp.test(text) ? text : whole).replace(/“[^”]{12,}”/g, " "), reply, result.focus ?? focus);
      // The library's tools are for the whole world; that a place is not in their names is no gap.
      const gaps = action.tool === "list_tools" ? seen.missing.filter((m) => !placesIn(m).length) : seen.missing;
      const verdict: Verdict = seen.verdict === "nearby" && !gaps.length ? { ...seen, verdict: "same", missing: [] } : { ...seen, missing: gaps };
      note("tool", `Run ${action.tool}${action.about ? `: ${action.about}` : ""}`, { choice: action.tool, ms: Math.round(now() - from), outcome: verdict.verdict === "same" ? "accepted" : verdict.verdict === "nearby" ? "unsure" : "none", reason: `${result.status}, ${verdict.verdict}. ${verdict.reason}${reply?.headline ? ` It says: ${reply.headline}` : ""}` });
      return { tool: action.tool, result, verdict };
    };
    const better = (a: Attempt, b: Attempt) => (worth[b.verdict.verdict] > worth[a.verdict.verdict] ? b : a);
    const outcome = ({ result, verdict }: Attempt, whole?: Draft): AgentOutcome => {
      const { reply, last, draft } = result.reply!;
      const final = whole ?? (verdict.verdict === "nearby" ? withMissing(reply, verdict.missing) : reply);
      // A new question about something else: what was held before is not its subject. Numbers stay in reach.
      const about = focus && (focus.kind === "data" || item || onThis.test(text) || text.split(/\s+/).length <= 3 || question.toLowerCase().includes(focus.title.toLowerCase())) ? focus : undefined;
      return { reply: final, last, draft, focus: result.focus ?? focusFrom(reply, { last, draft }, about) ?? focus };
    };

    // Two things asked: both are looked up, and what is found of them makes one reply.
    if (planned.actions.length > 1) {
      const parts: Attempt[] = [];
      for (const action of planned.actions) parts.push(await attempt(action, action.about && planned.actions[0].tool !== planned.actions[1].tool ? partOf(question, action, planned.actions) : question, false));
      const good = parts.filter((p) => p.result.reply && p.verdict.verdict !== "none");
      if (good.length === 2 && good[0].result.reply!.reply.headline !== good[1].result.reply!.reply.headline) {
        const [a, b] = good;
        const data = b.result.reply!.draft && !a.result.reply!.draft ? b : a;
        // What one half lacks the other may have.
        const lacks = (p: Attempt, o: Attempt) => p.verdict.missing.filter((m) => o.verdict.missing.includes(m) || !`${o.result.reply!.reply.headline} ${o.result.reply!.reply.text}`.includes(m));
        const both = a.verdict.missing.filter((m) => lacks(a, b).includes(m) && b.verdict.missing.includes(m));
        const reply = withMissing(combine(a.result.reply!.reply, b.result.reply!.reply), both);
        return { ...outcome(data, reply), focus: outcome(a).focus };
      }
      if (good.length) return good.length === 1 && parts.some((p) => p.verdict.verdict === "none") ? outcome(good[0]) : outcome(good.reduce(better));
      if (runs >= LIMITS.runs) return undefined;
    }

    const [action] = planned.actions;
    let best = planned.actions.length > 1 ? undefined : await attempt(action, question, true);
    // What is missing may stand somewhere else: one more look, never a loop.
    if (!best || best.verdict.verdict !== "same") {
      const covering = Math.max(0, ...[...(best?.result.evidence ?? []), ...candidates].filter((e) => e.kind !== "tool").map((e) => e.cover));
      const tool = instead[action.tool].find((t) => !done.has(t) && (t === "read" ? covering >= GATE : t === "numbers" ? candidatePaths(question.replace(/“[^”]*”/g, " ")).length > 0 && (placesIn(question).length > 0 || yearsIn(question).length > 0) : t === "list_tools" ? isToolWord.test(text) && candidates.some((e) => e.kind === "tool" && e.cover >= 0.5) : /\b(anything|something|stud(y|ies)|is there|are there|useful)\b/i.test(text) && candidates.some((e) => /^(study|story)$/.test(e.kind) && e.cover >= 0.5)));
      if (tool && runs < LIMITS.runs && now() - started < LIMITS.noNewActionAfter) {
        const next = await attempt({ tool, item: 0, about: action.about }, question, true);
        best = best ? better(best, next) : next;
      }
    }
    if (!best) return undefined;
    if (best.verdict.verdict !== "none" && best.result.reply) return outcome(best);
    // The form of the last answer, or a message nobody could read: the rules may still know.
    if (action.tool === "reshape" || action.tool === "numbers") return undefined;
    note("answer", "Nothing here answers it.", { outcome: "none", reason: "Said plainly, with the nearest pages." });
    const said = best.result.reply?.reply;
    if (said?.headline && best.tool !== "numbers" && said.kind !== "result") return outcome(best);
    const call: Call = { question, text, about: action.about, focus, found: candidates, stream: false };
    return { reply: withSteps(miss(call, candidates)), focus };
  };
const withSteps = (reply: Draft): Draft => ((reply.followups?.length ?? 0) >= 2 ? reply : { ...reply, followups: [...(reply.followups ?? []), say("What can I do here?"), say("Which studies are there?", "Which studies are on IAM PARIS?")] });

/** The half of a question one of two lookups is for: "why does it fall, and is there a map" splits at the joint. */
export function partOf(question: string, action: Action, all: Action[]): string {
  const halves = halvesOf(question);
  return halves.length === 2 ? `${halves[all.indexOf(action)].replace(/^(and|also)\s+/i, "").replace(/^\p{L}/u, (c) => c.toUpperCase())}?` : question;
}

export const runAgent: RunAgent = makeAgent();
/** Evaluate the agent's fixed prompt once, so the first visitor does not wait for it. */
export const warmAgent = async (ask: CompleteJson): Promise<void> => {
  await ask({ system: planPrompt, messages: [{ role: "user", content: "This chat:\nM: hello" }], schema: planSchema, maxTokens: 1, timeout: 120_000 });
};
