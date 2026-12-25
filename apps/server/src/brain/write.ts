import type { Decision, Source } from "../shared/types.ts";
import type { Complete } from "./llm.ts";
import type { Passage } from "./knowledge.ts";
import { verifyPrompt, writePrompt } from "./prompts.ts";

export type Written = { headline: string; text: string; sources: Source[] };

const numbersIn = (text: string) =>
  (text.replace(/\[\d+\]/g, " ").match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/,(?=\d{3}\b)/g, ""));
/** The first sentence, and the rest. Abbreviations and decimals do not end a sentence. */
export function splitHeadline(text: string): [string, string] {
  const end = /[.!?](?:\s*\[\d+\])*(?=\s+[A-Z“"])/.exec(text.replace(/\b(e\.g|i\.e|etc|vs|approx|No|Fig|et al)\./g, (m) => m.replace(/\./g, "\u2024")));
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
const sourceOf = (p: Passage, n: number): Source => ({
  n,
  title: p.heading && !p.title.includes(p.heading) ? `${p.title}: ${p.heading}` : p.title,
  kind: p.kind,
  path: p.path,
  url: p.url,
});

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
  const basis = (cited.length ? cited.map((n) => passages[n - 1]) : passages).map((p) => `${p.title} ${p.heading ?? ""} ${p.text}`).join(" ");
  const given = new Set(numbersIn(`${question} ${basis}`));
  const invented = numbersIn(sentence).filter((n) => !given.has(n));
  if (invented.length) return `It uses a number that its source does not have: ${invented.join(", ")}.`;
  const stem = (w: string) => w.slice(0, 6);
  const said = new Set(content(`${question} ${basis}`).map(stem));
  const words = content(sentence);
  if (words.length > 4 && words.filter((w) => said.has(stem(w))).length / words.length < 0.5) return "Too little of it is in its source.";
  return undefined;
}

/** The model reads the cited source once more and says whether it carries the sentence. */
async function disagrees(sentence: string, whole: string, passages: Passage[], write: Complete): Promise<string | undefined> {
  const numbers = (t: string) => [...new Set([...t.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])))].filter((n) => passages[n - 1]);
  const cited = numbers(sentence).length ? numbers(sentence) : numbers(whole);
  const claim = sentence.replace(/\s*\[\d+\]/g, "");
  for (const n of cited.length ? cited : [1]) {
    const p = passages[n - 1];
    const verdict = await write({
      system: verifyPrompt,
      user: `Source: ${p.title}${p.heading ? `, ${p.heading}` : ""}: ${p.text.replace(/\n+/g, " ")}\nClaim: ${claim}`,
      prefill: "Verdict:",
      stop: ["\n"],
      maxTokens: 3,
    });
    if (/^\s*supported/i.test(verdict.text)) return undefined;
  }
  return `On a second reading its source does not say this: “${claim}”.`;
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
      const sentences = sentencesOf(text);
      const problems: (string | undefined)[] = [];
      let shown = 0;
      if (!/NOT FOUND/.test(text))
        for (const one of sentences.slice(0, 4)) {
          const problem = problemWith(one, used, question) ?? (await disagrees(one, text, used, write));
          problems.push(problem);
          if (problem && !shown) break;
          // Each sentence is shown once its own source has been read again and agrees with it.
          if (!problem) onText?.(one.replace(/\s*\[\d+\]/g, ""), shown++ === 0);
        }
      // A weak later sentence is dropped; the answer stands on its first one.
      const text2 = sentences.slice(0, problems.length).filter((_, i) => !problems[i]).join(" ");
      const problem = !text || /NOT FOUND/.test(text)
        ? "The passages do not answer the question."
        : (problems[0] ?? (/\[\d+\]/.test(text2) ? undefined : "It cites nothing."));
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
        const done2 = renumber(text2, used);
        const [headline, rest] = splitHeadline(done2.text);
        return { headline: headline.replace(/\s*\[\d+\]/g, ""), text: rest || (done2.sources.length ? `Source: ${done2.sources[0].title} [1].` : ""), sources: done2.sources };
      }
      if (/do not answer/.test(problem)) return undefined;
      refused = problem;
    } catch {
      refused = "The local model could not be reached.";
    }
  if (quotable === "never" || (quotable === "offline" && !offline)) return undefined;
  trace.push({ subject: "answer", question: "Quote the best passage instead.", options: [], probabilities: {}, ms: 0, source: "policy", outcome: "accepted", reason: refused });
  const [headline, rest] = splitHeadline(excerpt(used[0].text, 70));
  return { headline, text: rest ? `${rest} [1]` : `More on this in the source [1].`, sources: [sourceOf(used[0], 1)] };
}
