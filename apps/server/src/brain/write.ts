import type { Decision, Source } from "../shared/types.ts";
import type { Complete } from "./llm.ts";
import type { Passage } from "./knowledge.ts";
import { figureFirst, headlineOf, pick, theirVoice } from "./pick.ts";
import { verifyPrompt, writePrompt } from "./prompts.ts";
import { keepDots, sentencesOf, splitHeadline } from "./sentences.ts";
export { sentencesOf, splitHeadline };

export type Written = { headline: string; text: string; sources: Source[] };

const numbersIn = (text: string) =>
  (text.replace(/\[\d+\]/g, " ").match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,(?=\d{3}\b)/g, ""));
/** About `words` words of a passage, cut at a sentence end. */
export function excerpt(text: string, words: number): string {
  const sentences = keepDots(text.replace(/\s+/g, " ")).match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]*\s*/g) ?? [text];
  let out = "";
  for (const s of sentences) {
    if (out && (out + s).split(/\s+/).length > words) break;
    out += s;
  }
  const kept = out.trim().split(/\s+/);
  return (kept.length > words * 1.5 ? `${kept.slice(0, words).join(" ")}…` : out.trim()).replace(/\u2024/g, ".");
}
/** The last answer as a passage: its heading quotes the question before, which the model reads but which proves nothing. */
const headingOf = (p: Passage) => (p.id === "screen" ? "" : (p.heading ?? ""));
/** Passages made from the last answer are shown under the study they come from. */
const fromScreen = new Set(["screen", "path", "table", "cards"]);
const sourceOf = (p: Passage, n: number): Source => ({
  n,
  title: headingOf(p) && !fromScreen.has(p.id) && !p.title.includes(headingOf(p)) ? `${p.title}: ${headingOf(p)}` : p.title,
  kind: p.kind,
  path: p.path,
  url: p.url,
});

/** Web and mail addresses, without the dot that ends a sentence. */
const addressesIn = (text: string): string[] =>
  text.toLowerCase().match(/\bhttps?:\/\/[^\s)\]”"]*[^\s)\]”".,;:!?]|\b[\w-]+(?:[.@][\w-]+)*\.[a-z]{2,}\b/g) ?? [];
const denies = /\b(no|not|none|never|neither|nothing|cannot|without)\b|n[’']t\b/i;

const content = (text: string) => text.toLowerCase().match(/\p{L}{5,}/gu) ?? [];
/**
 * What is wrong with one written sentence; undefined when it can be shown. Every sentence is held
 * against the passages it cites, not against all of them: its numbers must be there, and most of
 * its longer words too.
 */
export function problemWith(sentence: string, passages: Passage[], question: string): string | undefined {
  if (/\b(passages?|the text above|as an ai|we are given|okay|the user)\b/i.test(sentence)) return "It talks about the task instead of answering.";
  const cited = [...sentence.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
  if (cited.some((n) => n < 1 || n > passages.length)) return "It cites a passage that was not given.";
  const basis = (cited.length ? cited.map((n) => passages[n - 1]) : passages).map((p) => `${p.title} ${headingOf(p)} ${p.text}`).join(" ");
  const addresses = addressesIn(basis);
  const strange = addressesIn(sentence).filter((a) => !addresses.includes(a));
  if (strange.length) return `It names an address that its source does not have: ${strange.join(", ")}.`;
  // A number from the question proves nothing, unless the sentence says that it is not so.
  const given = new Set(numbersIn(denies.test(sentence) ? `${question} ${basis}` : basis));
  const invented = numbersIn(sentence).filter((n) => !given.has(n));
  if (invented.length) return `It uses a number that its source does not have: ${invented.join(", ")}.`;
  const stem = (w: string) => w.slice(0, 6);
  const said = new Set(content(`${question} ${basis}`).map(stem));
  const words = content(sentence);
  if (words.length > 4 && words.filter((w) => said.has(stem(w))).length / words.length < 0.5) return "Too little of it is in its source.";
  const told = (cited.length ? cited.map((n) => passages[n - 1]) : passages).filter((p) => p.kind === "study" || p.kind === "story");
  if (told.length && !effectHeld(sentence, told.map((p) => p.text))) return "It says what happens to someone, which no single sentence of its source does.";
  return undefined;
}

const ACTOR =
  /\b(eu|europe\w*|countr\w+|regions?|econom(?:y|ies)|nations?|cit(?:y|ies)|china|india|africa|asia|usa|united states|germany|poland|greece|netherlands|consumers?|households?|citizens?|people|famil\w+|workers?|farmers?|compan\w+|firms?|industr(?:y|ies)|producers?|manufacturers?|steelmakers?|exporters?|importers?|investors?|governments?|tenants?|owners?)\b/gi;
/** What is said to happen to someone, by kind: a source must have the same kind. */
const EFFECTS = [
  /\b(los(e|es|ing|t|ers?)|loss(es)?|suffer\w*|hurts?|harm(s|ed|ful)?|worse off|burden\w*|disadvantag\w*|weaken\w*)\b/i,
  /\b(win|wins|won|winners?|gain\w*|benefit\w*|profit\w*|better off|advantag\w*|strengthen\w*)\b/i,
  /\b(pay|pays|paid|bears?)\b/i,
  /\bprotect\w*\b/i,
];
const actorsIn = (text: string) => [...text.matchAll(ACTOR)].map((m) => m[1].toLowerCase()).map((a) => (/^(eu|europe)/.test(a) ? "eu" : a.slice(0, 5)));
/** "The EU loses": who, and what happens to them, must stand together in one sentence of the source. */
export function effectHeld(sentence: string, sources: string[]): boolean {
  const actors = actorsIn(sentence);
  const said = EFFECTS.filter((e) => e.test(sentence));
  if (!actors.length || !said.length) return true;
  const lines = sources.flatMap((s) => sentencesOf(s.replace(/\s+/g, " ")));
  return said.every((e) => lines.some((l) => e.test(l) && actorsIn(l).some((a) => actors.includes(a))));
}
/** Who wins, loses or pays: only a sentence of the site may say so. */
export const asksWho = (question: string): boolean =>
  /\b(who|whom|(which|what) (countr\w+|regions?|sectors?|groups?|people|industr\w+|compan\w+|households?|workers?))\b.{0,60}\b(wins?|winners?|los(e|es|ers?|ing)|gains?|benefits?|profits?|suffers?|pays?|hurts?|bears?|better off|worse off|hit)\b/i.test(question);

const citedIn = (text: string) => [...new Set([...text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])))];

/**
 * The model reads each source a sentence names once more; the first that carries it is returned. A
 * sentence that names none is held against the sources of the whole answer.
 */
async function carriedBy(sentence: string, whole: string, passages: Passage[], write: Complete): Promise<number | undefined> {
  const numbers = (t: string) => citedIn(t).filter((n) => passages[n - 1]);
  const claim = sentence.replace(/\s*\[\d+\]/g, "");
  for (const n of numbers(sentence).length ? numbers(sentence) : numbers(whole)) {
    const p = passages[n - 1];
    const verdict = await write({
      system: verifyPrompt,
      user: `Source: ${p.title}${headingOf(p) ? `, ${headingOf(p)}` : ""}: ${p.text.replace(/\n+/g, " ")}\nClaim: ${claim}`,
      prefill: "Verdict:",
      stop: ["\n"],
      maxTokens: 3,
    });
    if (/^\s*supported/i.test(verdict.text)) return n;
  }
  return undefined;
}

/** Keep only cited sources and number them in the order they are cited. */
function renumber(text: string, passages: Passage[]): { text: string; sources: Source[] } {
  const order: number[] = [];
  const out = text.replace(/\[(\d+)\]/g, (_, n: string) => {
    if (!order.includes(Number(n))) order.push(Number(n));
    return `[${order.indexOf(Number(n)) + 1}]`;
  });
  return { text: out, sources: order.map((n, i) => sourceOf(passages[n - 1], i + 1)) };
}

/** How a study was done is told better in a few written sentences than by any one of the page's. */
const asksMethod = /^(and |so )*(how (was|were|is|did|does|do)\b.*\b(done|modell?ed|made|works?|carried out|studied|study|group\w*|choose|chosen|calculat\w*|get|got)\b|explain\b|describe\b)|\blook at\W*$/i;
const asksWhether = /^(and |so |but )*(is|are|was|were|do|does|did|can|could|will|would|should|has|have)\b/i;
/** "Which is cheaper, A or B": written freely, the two get swapped. */
const asksWhich = /^(and |so |but )*(which|what)\b.*\b(cheaper|dearer|better|worse|faster|slower|higher|lower|larger|smaller|bigger|more|less)\b/i;
/** Facts from studies and data stories are shown in their own words; the rest is written. */
const picksFrom = (question: string, [first]: Passage[]) => (first.kind === "study" || first.kind === "story") && first.id.includes(":") && !asksMethod.test(question.trim());

/**
 * The sentences that answer, in the words of the site. `none`: nothing on these pages answers, and
 * nothing may be written instead. Undefined: not sure enough, so an answer is written.
 */
async function pickAnswer(
  question: string,
  passages: Passage[],
  write: Complete,
  trace: Decision[],
  onText?: (sentence: string, headline: boolean) => void,
): Promise<Written | "none" | undefined> {
  // A model's page says what the model can do, not what was found.
  passages = passages.filter((p) => p.kind === "study" || p.kind === "story");
  const picked = await pick(question, passages, write);
  const who = asksWho(question);
  const funder = /\bfund(s|ed|er|ers|ing)?\b/i.test(question);
  // A question on the page answers nothing.
  const fits = (l: { text: string }) => !/\?$/.test(l.text.trim()) && (!who || EFFECTS.some((e) => e.test(l.text))) && (!funder || /\b(fund|grant|financ|programme)/i.test(l.text));
  const lines = figureFirst(question, picked.lines.filter(fits).map((l) => (funder ? { ...l, text: sentencesOf(l.text).filter((x) => fits({ text: x })).join(" ") } : l)));
  // It picked something that is not about who paid for it: that is no answer, and no "none" either.
  if (funder && picked.lines.length && !lines.length) return undefined;
  const sure = picked.sure >= (lines.length ? 0.75 : 0.9);
  // A written yes or no was false in one of three cases, a picked sentence in none.
  const none = sure ? !lines.length : asksWhether.test(question.trim()) || asksWhich.test(question.trim());
  trace.push({
    subject: "answer",
    question: "Which sentences on these pages answer the question?",
    options: passages.slice(0, 6).map((p) => ({ id: p.id, label: p.title, detail: p.text })),
    choice: lines.length ? passages[lines[0].passage].id : undefined,
    probabilities: {},
    ms: picked.ms,
    source: "ollama",
    model: picked.model,
    tokens: picked.tokens,
    outcome: sure && lines.length ? "accepted" : "overruled",
    reason: `The model picked ${picked.reply.trim() || "nothing"} (${Math.round(picked.sure * 100)}% sure). ${lines.map((l) => `“${l.text}”`).join(" ")}`,
    state: question,
  });
  if (none || (who && (!sure || !lines.length))) return "none";
  if (!sure || !lines.length) return undefined;
  const { headline, rest } = headlineOf(lines[0].text);
  const cited = [...(rest ? [{ text: rest, passage: lines[0].passage }] : []), ...lines.slice(1)].map((l) => ({ ...l, text: theirVoice(l.text) }))
    // An answer is read in a chat: what follows the headline stays under about 80 words.
    .filter((l, i, all) => i === 0 || all.slice(0, i + 1).reduce((n, x) => n + x.text.split(/\s+/).length, 0) <= 80);
  const order = [...new Set([lines[0].passage, ...cited.map((l) => l.passage)])];
  const sources = order.map((n, i) => sourceOf(passages[n], i + 1));
  onText?.(headline, true);
  for (const l of cited) onText?.(l.text, false);
  return { headline, text: cited.map((l) => `${l.text} [${order.indexOf(l.passage) + 1}]`).join(" ") || `Source: ${sources[0].title} [1].`, sources };
}

/**
 * An answer to an open question from at most three passages: written by the local model and checked,
 * or, when there is no model or the check fails, the best passage in its own words.
 */
export async function writeAnswer(
  question: string,
  passages: Passage[],
  write: Complete | undefined,
  trace: Decision[],
  /** Called with each checked sentence; the first one is the headline. */
  onText?: (sentence: string, headline: boolean) => void,
  /** Whether the best passage may be quoted when nothing can be written: always, or only without a model. */
  quotable: "always" | "offline" | "never" = "always",
): Promise<Written | undefined> {
  const used = passages.slice(0, 3).map((p) => ({ ...p, text: excerpt(p.text, 95) }));
  if (!used.length) return undefined;
  if (write && picksFrom(question, passages))
    try {
      const picked = await pickAnswer(question, passages, write, trace, onText);
      if (picked) return picked === "none" ? undefined : picked;
    } catch {
      // Without the model the best passage is quoted below, by the same rules as for writing.
      write = undefined;
    }
  let refused = "No local model is available.";
  let offline = true;
  if (write)
    try {
      const done = await write({
        system: writePrompt,
        user: `Passages:\n${used.map((p, i) => `[${i + 1}] ${p.title}${p.heading ? `, ${p.heading}` : ""}: ${p.text.replace(/\n+/g, " ")}`).join("\n")}\nQuestion: ${question.slice(0, 400).replace(/\n+/g, " ")}`,
        prefill: "Answer:",
        stop: ["\n", "###"],
        maxTokens: 170,
      });
      offline = false;
      // A reply cut off by the length limit keeps its whole sentences.
      const whole = done.tokens.output >= 170 ? (/^[\s\S]*[.!?](?:\s*\[\d+\])*/.exec(done.text)?.[0] ?? "") : done.text;
      const text = whole.replace(/\s*—\s*|\s+–\s+/g, ", ").replace(/\s+/g, " ").trim();
      const kept: string[] = [];
      // Nothing is shown before it is certain to stay: an answer without any source is refused first.
      let problem = !text || /NOT FOUND/.test(text) ? "The passages do not answer the question." : citedIn(text).length ? undefined : "It cites nothing.";
      if (!problem)
        for (const one of sentencesOf(text).slice(0, 4)) {
          let wrong = problemWith(one, used, question);
          let source: number | undefined;
          if (!wrong)
            try {
              source = await carriedBy(one, text, used, write);
              if (!source) wrong = `On a second reading its source does not say this: “${one.replace(/\s*\[\d+\]/g, "")}”.`;
            } catch (error) {
              // The model is lost half way: what was read again and shown stays, the rest is left out.
              if (!kept.length) throw error;
              break;
            }
          // The answer stands on its first sentence; a weak later one is dropped.
          if (wrong && !kept.length) {
            problem = wrong;
            break;
          }
          if (wrong) continue;
          onText?.(one.replace(/\s*\[\d+\]/g, ""), !kept.length);
          kept.push(citedIn(one).length ? one : one.replace(/([.!?]?)$/, ` [${source}]$1`));
        }
      trace.push({
        subject: "answer",
        question: "Write an answer from these passages only.",
        options: used.map((p) => ({ id: p.id, label: p.title, detail: p.text })),
        choice: problem ? undefined : used[0].id,
        probabilities: {},
        ms: done.ms,
        source: "ollama",
        model: done.model,
        tokens: done.tokens,
        outcome: problem ? "overruled" : "accepted",
        reason: problem ? `${problem} The model wrote: ${text}` : "Every number and source was found in the passages.",
        state: question,
      });
      if (!problem) {
        const done2 = renumber(kept.join(" "), used);
        const [headline, rest] = splitHeadline(done2.text);
        return { headline: headline.replace(/\s*\[\d+\]/g, ""), text: rest || (done2.sources.length ? `Source: ${done2.sources[0].title} [1].` : ""), sources: done2.sources };
      }
      if (/do not answer/.test(problem)) return undefined;
      refused = problem;
    } catch {
      refused = "The local model could not be reached.";
      offline = true;
    }
  if (quotable === "never" || (quotable === "offline" && !offline)) return undefined;
  trace.push({ subject: "answer", question: "Quote the best passage instead.", options: [], probabilities: {}, ms: 0, source: "policy", outcome: "accepted", reason: refused });
  const [headline, rest] = splitHeadline(excerpt(used[0].text, 70));
  return { headline, text: rest ? `${rest} [1]` : `More on this in the source [1].`, sources: [sourceOf(used[0], 1)] };
}
