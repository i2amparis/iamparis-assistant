import type { Decision, Source } from "../shared/types.ts";
import type { Complete } from "./llm.ts";
import type { Passage } from "./knowledge.ts";
import { verifyPrompt, writePrompt } from "./prompts.ts";

export type Written = { headline: string; text: string; sources: Source[] };

const numbersIn = (text: string) =>
  (text.replace(/\[\d+\]/g, " ").match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,(?=\d{3}\b)/g, ""));
/**
 * The first sentence, and the rest. Abbreviations and decimals do not end a sentence. A source does,
 * whatever letter comes next, so that nothing can hide behind a sentence that is well supported.
 */
export function splitHeadline(text: string): [string, string] {
  const end = /(?:\[\d+\][.!?](?:\s*\[\d+\])*|[.!?](?:\s*\[\d+\])+)(?=\s+[^\s[])|[.!?](?=\s+[A-Z“"])/.exec(text.replace(/\b(e\.g|i\.e|etc|vs|approx|No|Fig|et al)\./g, (m) => m.replace(/\./g, "\u2024")));
  if (!end) return [text.trim(), ""];
  const at = end.index + end[0].length;
  return [text.slice(0, at).trim(), text.slice(at).trim()];
}
/** About `words` words of a passage, cut at a sentence end. */
export function excerpt(text: string, words: number): string {
  const sentences = text.replace(/\s+/g, " ").match(/[^.!?]+(?:[.!?](?!\s|$)[^.!?]*)*[.!?]*\s*/g) ?? [text];
  let out = "";
  for (const s of sentences) {
    if (out && (out + s).split(/\s+/).length > words) break;
    out += s;
  }
  const kept = out.trim().split(/\s+/);
  return kept.length > words * 1.5 ? `${kept.slice(0, words).join(" ")}…` : out.trim();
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
/** The sentences of an answer, each with the citations that follow it. */
export const sentencesOf = (text: string) => {
  const out: string[] = [];
  for (let rest = text.trim(); rest; ) {
    const [one, more] = splitHeadline(rest);
    out.push(one);
    rest = more;
  }
  return out;
};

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
  return undefined;
}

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
