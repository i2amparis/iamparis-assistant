import type { Focus, Source } from "../../shared/types.ts";
import type { Passage } from "../knowledge.ts";
import { around } from "../retrieve/index.ts";
import { sharesSubject, yesHolds } from "../subject.ts";
import { placesIn } from "../understand.ts";
import { asksWho, effectHeld, excerpt, problemWith, sentencesOf } from "../write.ts";
import { cardOf, cardsBlock, faqIdOf, nextFor, passageOf, say, shown, sourceOf, uniqueCards, type Draft } from "./cards.ts";
import type { AgentInput, Evidence, ToolResult } from "./types.ts";

/**
 * Reading: from the passages that were found to an answer in a few sentences, each held to one of
 * them. The model fills in a form: first whether the passages answer, then the sentences, each with
 * the number of its passage. Code drops a sentence whose numbers, names or words its passage does not
 * have, and a second form asks of the rest whether the source says it. Only then is anything shown.
 */
const PASSAGES = 6;
const WORDS = 90;
/** Below this the closest passage is not worth quoting in place of an answer. */
const QUOTABLE = 0.75;

const answerPrompt = `You answer questions of visitors of IAM PARIS, a website with studies, models and tools on climate policy. You see numbered passages of the site and a question. Use only what the passages say.

Fill in the form:
answers: "yes" when the passages say what is asked, "partly" when they say only a part of it, "no" when they are about something else. A passage on the same subject that does not say what is asked is "no".
missing: what is asked and not in the passages, in at most eight words, such as "the size of the file". Empty when nothing is missing.
sentences: the answer, one to four short sentences. The first one answers the question directly. The others add to it and never repeat it. Each has one fact from one passage, and "from" is the number of that passage. Copy numbers, units and names exactly. Say of which study, country or year a finding is. Add no conclusion of your own. Never write about "the passages". With "no", leave the list empty.
verdict: for a question that can be answered with yes or no, the reply to it that your sentences give: "yes", "no" (it does not, misses, fails), "depends" when it holds only for some cases, or "not said". Otherwise "none".

Write plain English. When the reader is a pupil, use everyday words, explain any technical term, and keep each sentence under fifteen words.`;

const answerSchema = (passages: number, whether: boolean) => ({
  type: "object",
  properties: {
    answers: { type: "string", enum: ["yes", "partly", "no"] },
    missing: { type: "string", maxLength: 80 },
    sentences: {
      type: "array",
      maxItems: 4,
      items: {
        type: "object",
        properties: { from: { type: "integer", enum: Array.from({ length: passages }, (_, i) => i + 1) }, text: { type: "string", maxLength: 260 } },
        required: ["from", "text"],
      },
    },
    verdict: { type: "string", enum: whether ? ["yes", "no", "depends", "not said"] : ["none"] },
  },
  required: ["answers", "missing", "sentences", "verdict"],
});

const checkPrompt = `You check an answer before a visitor sees it. You see sources, the question, and statements, each with the source it was taken from. Judge only by the source, not by what you know.

Give each statement one word, in order:
"said": the source says this, in the same or in other words.
"other": the source says something else, turns it around, or says it of another place, group, study, model or time.
"absent": the source does not say this.

"verdict", when it is asked for: your own answer to the question from the sources alone: "yes", "no", "depends" when it holds only for some cases, or "not said".

Then judge how well the statements together answer the question.
"asked": what the visitor wants to know, in a few words.
"fit": "answers" when a visitor who reads only the statements then knows what they asked. "beside" when they are on the same subject but the visitor still does not know it.`;

const checkSchema = (n: number, whether: boolean) => ({
  type: "object",
  properties: { ...Object.fromEntries(Array.from({ length: n }, (_, i) => [`${i + 1}`, { type: "string", enum: ["said", "other", "absent"] }])), ...(whether && { verdict: { type: "string", enum: ["yes", "no", "depends", "not said"] } }), asked: { type: "string", maxLength: 90 }, fit: { type: "string", enum: ["answers", "beside"] } },
  required: [...Array.from({ length: n }, (_, i) => `${i + 1}`), ...(whether ? ["verdict"] : []), "asked", "fit"],
});

type Line = { text: string; from: number; quote: string };
type Form = { answers: "yes" | "partly" | "no"; missing: string; verdict: string; sentences: { from: number; text: string }[] };

/** A form cut off by the length limit keeps its whole sentences. */
export function parseForm(text: string): Form | undefined {
  try {
    return JSON.parse(text) as Form;
  } catch {
    const answers = /"answers"\s*:\s*"(yes|partly|no)"/.exec(text)?.[1] as Form["answers"] | undefined;
    if (!answers) return undefined;
    const field = (name: string) => new RegExp(`"${name}"\\s*:\\s*"([^"]*)"`).exec(text)?.[1] ?? "";
    const sentences = [...text.matchAll(/\{\s*"from"\s*:\s*(\d+)\s*,\s*"text"\s*:\s*("(?:[^"\\]|\\.)*")\s*\}/g)].map((m) => ({ from: Number(m[1]), text: JSON.parse(m[2]) as string }));
    return { answers, missing: field("missing"), verdict: field("verdict"), sentences };
  }
}

const words = (s: string) => new Set(s.toLowerCase().match(/\p{L}{4,}|\d+(?:[.,]\d+)*/gu)?.map((w) => w.slice(0, 7)) ?? []);
/** The words of a passage a sentence rests on: the one or two of its sentences that share most with it. */
export function quoteFor(sentence: string, passage: string): string {
  const lines = sentencesOf(passage.replace(/\s+/g, " ")).map((s) => s.trim()).filter(Boolean);
  const said = words(sentence);
  const share = (s: string) => {
    const has = words(s);
    return [...said].filter((w) => has.has(w)).length;
  };
  const scored = lines.map((line, i) => ({ i, line, s: share(line) }));
  const best = scored.reduce((a, b) => (b.s > a.s ? b : a), scored[0]);
  if (!best) return "";
  const near = scored.filter((l) => Math.abs(l.i - best.i) === 1).map((l) => ({ ...l, both: share(`${l.line} ${best.line}`) })).sort((a, b) => b.both - a.both)[0];
  const two = near && near.both >= best.s + 2 ? [best, near].sort((a, b) => a.i - b.i).map((l) => l.line).join(" ") : best.line;
  return excerpt(two, 60);
}

/** The passages the answer may use: the best with its neighbours, then the others, each once. */
export function chosen(evidence: Evidence[], simple = false): Evidence[] {
  const usable = evidence.filter((e) => e.text.trim());
  const [first] = usable;
  if (!first) return [];
  const list = [first, ...around(first, 180).map((e) => ({ ...e, cover: first.cover })), ...usable.slice(1)];
  const twin = (id: string) => (id.endsWith(":plain") ? id.replace(/:plain$/, "") : `${id}:plain`);
  const ids = new Set(list.map((e) => e.id));
  const once = list
    .filter((e, i) => list.findIndex((x) => x.id === e.id) === i)
    // An idea has one text for experts and one in plain words; the reader gets one of them.
    .filter((e) => !(e.id.startsWith("concept:") && ids.has(twin(e.id)) && e.id.endsWith(":plain") !== simple));
  if (simple) once.sort((a, b) => Number(b.id.endsWith(":plain") && b.cover >= 0.6) - Number(a.id.endsWith(":plain") && a.cover >= 0.6));
  return once.slice(0, PASSAGES);
}

const clean = (s: string) => s.replace(/\s*\[\d+\]/g, "").replace(/\s*—\s*|\s+–\s+/g, ", ").replace(/\s+/g, " ").trim();
/** "The share" for "the share"; "e.g." names such as "eTIMES" keep their first letter. */
const upperFirst = (s: string) => (/^[a-z]+\b/.test(s) ? `${s.charAt(0).toUpperCase()}${s.slice(1)}` : s);
/** How much of one sentence is in another. */
const overlap = (a: string, b: string) => {
  const [x, y] = [words(a), words(b)];
  return [...x].filter((w) => y.has(w)).length / Math.max(1, x.size);
};
/** After these a "yes" reads as the opposite. */
const FAILS = /\b(no|not|never|cannot|miss(?:es|ed)?|fails?|only|part of|too (?:little|late|few)|short of|unless)\b|n[’']t\b/i;
/** The page itself says that it leaves the question open. */
const UNSAID = /\b(?:does|do) not (?:say|state)\b/i;
const DENIES = /\b(no|not|none|never|neither|nor|nothing|cannot|without)\b|n[’']t\b/i;
/** Nearly in the words of its source, and as much denied as there: only the parts it takes from the quote count. */
export const verbatim = (l: { text: string; quote: string }) => {
  if (overlap(l.text, l.quote) < 0.85) return false;
  const parts = l.quote.split(/[,;:]\s/).filter((part) => overlap(part, l.text) >= 0.5);
  return DENIES.test(l.text) === parts.some((part) => DENIES.test(part));
};
/**
 * "Solar panels pay off in 1.9 to 4.3 years in Paris" from "Copenhagen 1.9 to 4.3": the number is in the
 * passage, but beside another place. Every number has to stand in a sentence that names the place, or none.
 */
export function misplaced(sentence: string, passage: string): boolean {
  const places = placesNamed(sentence);
  if (!places.length) return false;
  const lines = sentencesOf(passage.replace(/\s+/g, " "));
  return (sentence.match(/\d+(?:[.,]\d+)*/g) ?? []).some((n) => {
    const on = lines.filter((l) => new RegExp(`(?<![\\d.,])${n.replace(/[.,]/g, "\\$&")}(?![\\d]|[.,]\\d)`).test(l));
    return on.length > 0 && on.every((l) => placesNamed(l).length > 0 && !placesNamed(l).some((p) => places.includes(p)) && !places.some((p) => l.includes(p)));
  });
}
/** Capitalised names inside a sentence count as places too: the site's cities are in no list of regions. */
const placesNamed = (s: string) => [...new Set([...placesIn(s).filter((p) => p !== "World"), ...(s.match(/(?:\b(?:[Ii]n|[Ff]or|of|and)|[:,])\s+(\p{Lu}\p{Ll}{3,})\b/gu) ?? []).map((m) => m.replace(/^\S+\s+/, ""))])];
/**
 * A finding with numbers is given as the study words it: the model garbles digits and what they belong to.
 * Not when that sentence leans on the one before.
 */
const ownWords = (said: string, quote: string, p: Passage) =>
  (p.kind === "study" || p.kind === "story") && /\d/.test(said) && quote.split(/\s+/).length <= 38 && !/^(this|that|these|those|it|its|they|here|however|yet|but|the (low|high) )\b/i.test(quote) && /^[\p{Lu}\d]/u.test(quote) && /[.!?]$/.test(quote);
/** A conclusion hung on at the end ("…, showing that finance helps") that its source does not draw is cut off. */
export function untailed(sentence: string, passage: string): string {
  const at = /^(.{25,}?),? (?:so|showing|meaning|suggesting|indicating|implying|proving|which (?:means|shows|suggests|implies)|making it)\b (.+)$/i.exec(sentence);
  return at && overlap(at[2], passage) < 0.7 ? at[1] : sentence;
}
const ended = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`);
const WHETHER = /^(?:and |so |but |ok(?:ay)? )*(?:is|are|was|were|do|does|did|can|could|will|would|should|has|have|must)\b/i;
/** Said of what is asked and not there: words only, no number the model made up. */
const missingIn = (form: Form) => {
  const m = clean(form.missing ?? "").replace(/[.?!]+$/, "");
  return /\d|\bpassages?\b|^(none|nothing|empty|n\/a|no)$/i.test(m) || !m ? [] : [m.charAt(0).toLowerCase() === m.charAt(0) || /^[A-Z]{2}/.test(m) ? m : `${m.charAt(0).toLowerCase()}${m.slice(1)}`];
};
const left = () => new Error("The reader left.");

export async function read(call: { question: string; text: string; evidence: Evidence[]; focus?: Focus; simple?: boolean; stream: boolean }, input: AgentInput): Promise<ToolResult> {
  const used = chosen(call.evidence, call.simple);
  if (!used.length) return { status: "empty", evidence: [] };
  const passages: Passage[] = used.map((e) => ({ ...passageOf(e), text: excerpt(e.text, WORDS) }));
  const question = call.question.replace(/\s+/g, " ").trim().slice(0, 400);
  // "Is A or B better" is not answered by yes.
  const asked = WHETHER.test(question) && !/\bor\b/i.test(question);
  input.status("Reading what the site says");

  const options = used.map((e) => ({ id: e.id, label: e.title, detail: e.text }));
  const note = (outcome: "accepted" | "overruled", reason: string, done?: Awaited<ReturnType<AgentInput["ask"]>>, choice?: string) =>
    input.trace.push({ subject: "answer", question: "What do these passages say on the question?", options, choice, probabilities: {}, ms: done?.ms ?? 0, source: done ? "ollama" : "policy", model: done?.model, tokens: done?.tokens, outcome, reason, state: question });
  const lost = (error: unknown) => {
    if (error instanceof Error && error.message === "The reader left.") throw left();
  };

  let form: Form | undefined;
  let done: Awaited<ReturnType<AgentInput["ask"]>> | undefined;
  try {
    done = await input.ask({
      system: answerPrompt,
      messages: [
        {
          role: "user",
          content: `${passages.map((p, i) => `[${i + 1}] ${p.title}${p.heading ? `, ${p.heading}` : ""}: ${p.text.replace(/\s+/g, " ")}`).join("\n")}\n\nReader: ${call.simple ? "a pupil of 16" : "an adult"}\nQuestion: ${question}`,
        },
      ],
      schema: answerSchema(passages.length, asked),
      maxTokens: 300,
    });
    form = parseForm(done.text);
  } catch (error) {
    lost(error);
  }
  if (!form) {
    note("overruled", done ? "The form could not be read." : "The local model could not be reached.", done);
    return closest(call, used, []);
  }

  const missing = form.answers === "yes" ? [] : missingIn(form);
  const dropped: string[] = [];
  let lines: Line[] = [];
  if (form.answers !== "no")
    for (const { text, from } of form.sentences ?? []) {
      const passage = passages[from - 1];
      const said = upperFirst(ended(untailed(clean(text ?? ""), passage?.text ?? "")));
      if (said.length < 8 || !passage || lines.some((l) => overlap(said, l.text) >= 0.75)) continue;
      const wrong = problemWith(`${said} [${from}]`, passages, question) ?? (misplaced(said, passage.text) ? "Its number belongs to another place." : undefined);
      if (wrong) dropped.push(`${wrong} “${said}”`);
      else {
        const quote = quoteFor(said, passage.text);
        const own = ownWords(said, quote, passage) ? quote : said;
        if (!lines.some((l) => overlap(own, l.text) >= 0.75)) lines.push({ text: own, from, quote });
      }
    }
  // Who wins or loses may only be told by a sentence that says so.
  if (asksWho(question)) lines = lines.filter((l) => effectHeld(l.text, [passages[l.from - 1].text]));

  let verdict = asked && /^(yes|no|depends)$/.test(form.verdict) ? form.verdict : undefined;
  let answered: string = form.answers;
  if (lines.length)
    try {
      const order = [...new Set(lines.map((l) => l.from))];
      const claims = lines.map((l) => `${l.text} (source ${order.indexOf(l.from) + 1})`);
      const seen = await input.ask({
        system: checkPrompt,
        messages: [{ role: "user", content: `${order.map((n, i) => `Source ${i + 1}: ${passages[n - 1].title}: ${passages[n - 1].text.replace(/\s+/g, " ")}`).join("\n")}\n\nQuestion: ${question}\n${claims.map((c, i) => `Statement ${i + 1}: ${c}`).join("\n")}` }],
        schema: checkSchema(claims.length, asked),
        maxTokens: 110,
      });
      const marks = JSON.parse(seen.text) as Record<string, string>;
      // "Yes" or "no" is the part most often wrong: it is said when two readings come to it by themselves.
      if (marks.verdict !== verdict || (verdict === "yes" && (FAILS.test(lines[0].text) || UNSAID.test(passages[lines[0].from - 1].text) || !yesHolds(question, `Yes. ${lines[0].text}`, passages)))) verdict = undefined;
      // What stands on the pages may still not be what was asked: the reply then says so first.
      answered = marks.fit === "beside" ? "beside" : form.answers === "partly" && overlap(missing.join(" "), lines.map((l) => l.text).join(" ")) < 0.34 ? "partly" : "yes";
      lines = lines.filter((l, i) => {
        // The second reading at times refuses what stands in the source word for word.
        if (marks[`${i + 1}`] === "said" || verbatim(l)) return true;
        dropped.push(`On a second reading its source does not say this (${marks[`${i + 1}`]}): “${l.text}”`);
        return false;
      });
    } catch (error) {
      lost(error);
      // Not read a second time: only what stands there nearly word for word is kept.
      lines = lines.filter(verbatim);
      verdict = undefined;
    }

  // Who gains or loses was told by a sentence without a source: what is left beside it does not tell it.
  if (asksWho(question) && answered === "yes" && dropped.some((d) => d.startsWith("It says what happens to someone"))) answered = "beside";
  const seen = `The form says “${form.answers}”, the second reading “${answered}”.${dropped.length ? ` Left out: ${dropped.join(" ")}` : ""}`;
  if (!lines.length) {
    note("overruled", seen, done);
    return closest(call, used, missing);
  }
  note("accepted", seen, done, used[lines[0].from - 1].id);

  const order = [...new Set(lines.map((l) => l.from))];
  const sources: Source[] = order.map((from, i) => ({ ...sourceOf(used[from - 1], i + 1), quote: [...new Set(lines.filter((l) => l.from === from).map((l) => l.quote))].join(" ") }));
  const cite = (l: Line) => `${l.text} [${order.indexOf(l.from) + 1}]`;
  // What is not there comes first, so that the rest is not taken for the answer.
  const partial = answered === "beside" || (answered === "partly" && missing.length > 0);
  const opener = verdict === "yes" ? "Yes. " : verdict === "no" ? "No. " : verdict === "depends" ? "It depends. " : "";
  const open = (text: string) => (/^(yes|no|it depends)\b/i.test(text) ? text : `${opener}${text}`);
  const headline = !partial ? open(lines[0].text) : missing[0] ? `I could not find ${missing[0]}; this is what the site has on it.` : "No page here answers that directly; this is the closest.";
  const rest = partial ? lines : lines.slice(1);
  if (call.stream) {
    input.delta?.(headline, true);
    for (const l of rest) input.delta?.(l.text);
  }
  const from = order.map((n) => used[n - 1]);
  const cards = uniqueCards(from.filter((e) => e.study || e.model || e.app || e.kind === "story").map((e) => cardOf(e))).slice(0, 2);
  const reply: Draft = { kind: "answer", headline, text: rest.map(cite).join(" ") || `Source: ${sources[0].title} [1].`, sources, blocks: cardsBlock(cards, "Related"), followups: next(call, from[0], call.evidence) };
  return { status: partial ? "partial" : "ok", reply: { reply }, evidence: used, ...(partial && missing.length && { missing }) };
}

function next(call: { question: string; simple?: boolean }, first: Evidence, evidence: Evidence[]) {
  const plain = !call.simple && first.id.startsWith("concept:") && (first.id.endsWith(":plain") || evidence.some((e) => e.id === `${first.id}:plain`));
  const list = [...(plain ? [say("In simple words", `${first.title}, in simple words`)] : []), ...nextFor(first, "", call.question)];
  const same = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return list.filter((f) => same(f.text) !== same(call.question)).slice(0, 4);
}

/** The best passage in its own words, said to be no more than that; "empty" when it is not close enough. */
function closest(call: { question: string }, used: Evidence[], missing: string[]): ToolResult {
  const places = placesIn(call.question).filter((p) => p !== "World");
  const near = used.filter((e) => e.cover >= QUOTABLE && !faqIdOf(e) && sharesSubject(call.question, `${e.title} ${e.heading ?? ""} ${e.text}`, places)).sort((a, b) => b.cover - a.cover)[0];
  const rest = { evidence: used, ...(missing.length && { missing }) };
  if (!near) return { status: "empty", ...rest };
  const quote = excerpt(near.text, 55);
  const reply: Draft = {
    kind: "answer",
    headline: `No page answers that directly; the closest is from “${shown(near.title)}”.`,
    text: `${quote} [1]`,
    sources: [{ ...sourceOf(near), quote }],
    blocks: cardsBlock(uniqueCards([cardOf(near)])),
    followups: next(call, near, used),
  };
  return { status: "partial", reply: { reply }, ...rest };
}
