import type { Complete } from "./llm.ts";
import type { Passage } from "./knowledge.ts";
import { pickPrompt } from "./prompts.ts";
import { sentencesOf } from "./sentences.ts";

/**
 * Answers in the site's own words. A model of 4 billion parameters picks a sentence better than it
 * writes one: it is asked for the numbers of the sentences that answer, and code shows them.
 * evals/content/pick.md has the comparison with written answers that decided where this is used.
 */
export type Line = { text: string; passage: number };

const leans =
  /^(This|It|Its|These|Those|They|Their|Such|That|He|She|Here|Both|Instead|However|Moreover|Furthermore|In addition|Additionally|Similarly|Conversely|Otherwise|Therefore|Thus|Hence|As a result|By contrast|In contrast)\b/;
/** Points back at something said before; "this study" is the page itself. */
const refers = /^(This|It|Its|These|Those|They|Their|Such|That|He|She|Both|Here|Then)\b(?! (?:study|paper|page|model|work|analysis|research|tool)\b)|\bthese (?:two|three|four) \w+/;
/** References, licences, addresses and captions are never an answer in themselves. */
const reference =
  /\bdoi\b|https?:\/\/|\bet al\b\.?,? \(|\(\d{4}\)\. |^(IAM PARIS|Zenodo|Abstract)\b|\bSSRN\b|^(Chart|Figure|Table)s? \d|\billustrated in\b|\bthis explainer\b|^\d+: |\w_\w+_\w/i;
const asksReference = /\b(licen[cs]e|download|link|where|code|open|address|website|cite|citing)\b/i;
const stems = (text: string) => (text.toLowerCase().match(/[\p{L}\d]{4,}/gu) ?? []).map((w) => w.slice(0, 6));
const count = (text: string) => text.split(/\s+/).length;

/** The sentences the model chooses from; one that leans on the sentence before is joined to it. */
export function linesOf(question: string, passages: Passage[], most = 25): Line[] {
  const asked = new Set(stems(question));
  const all: (Line & { score: number })[] = [];
  passages.slice(0, 6).forEach((p, i) => {
    const own: Line[] = [];
    const plain = p.text.replace(/ \((?:see |e\.g\.,? )?[^()]*\bet al\.,? \d{4}[^()]*\)/g, "").replace(/\.\.(?=\s|$)/g, ".");
    for (const s of plain.split(/\n+/).flatMap((t) => sentencesOf(t.replace(/\s+/g, " ").trim()))) {
      const before = own.at(-1);
      // "Its text does not say how much. It models ...": what it does model is a sentence of its own.
      if (before && p.kind === "study" && /^It /.test(s) && /\bdoes not (?:say|state)\b/i.test(before.text)) own.push({ text: s.replace(/^It /, "The study "), passage: i });
      else if (before && leans.test(s) && count(before.text) + count(s) <= 70) before.text += ` ${s}`;
      // "These show ..." refers to a sentence that would not be shown.
      else if (refers.test(s)) continue;
      else if (count(s) >= 4 && (!reference.test(s) || asksReference.test(question))) own.push({ text: s, passage: i });
    }
    own.forEach((l, n) =>
      all.push({
        ...l,
        score: stems(l.text).filter((w) => asked.has(w)).length + (n === 0 ? 1.5 : 0) + (i === 0 ? 1.5 : i === 1 ? 0.7 : 0),
      }),
    );
  });
  const kept = new Set([...all].sort((a, b) => b.score - a.score).slice(0, most));
  return all.filter((l) => kept.has(l)).map(({ text, passage }) => ({ text, passage }));
}

/** The sentence of one passage that shares most words with the question, without asking the model. */
export function bestLine(question: string, passage: Passage): string | undefined {
  const asked = new Set(stems(question));
  const shared = (l: Line) => new Set(stems(l.text).filter((w) => asked.has(w))).size;
  const best = linesOf(question, [passage]).sort((a, b) => shared(b) - shared(a))[0];
  return best && shared(best) ? headlineOf(best.text).headline : undefined;
}

/** Two sentences that say the same are shown once, as the first of them. */
function distinct(lines: Line[]): Line[] {
  const out: Line[] = [];
  for (const l of lines) {
    const mine = new Set(stems(l.text));
    const same = out.some((o) => {
      const theirs = new Set(stems(o.text));
      return [...mine].filter((w) => theirs.has(w)).length / Math.min(mine.size || 1, theirs.size || 1) >= 0.6;
    });
    if (!same) out.push(l);
  }
  return out;
}

/** An amount with its unit: not a year, a count or the 2 of CO2. */
const figure = (text: string) => /[€$£] ?\d|\d[\d.,]*\s*(%|percent|€|°C|thousand|million|billion|trillion|bn\b|tn\b|[kMGT]?t(onnes?)?\b|[kMGT]W(h|p)?\b|[TGPE]J\b|Mt\w*|Gt\w*|euros?|dollars?|hectares?|Mha|jobs?|years?\b)/i.test(text);
export const asksAmount = (question: string) => /\b(how (much|many|high|low|large|big|expensive)|what (share|percentage|amount|level))\b|\bby how\b/i.test(question);
/** For "how much", the picked sentence that holds the figure comes first. */
export function figureFirst(question: string, lines: Line[]): Line[] {
  if (!asksAmount(question) || !lines.length || figure(sentencesOf(lines[0].text)[0] ?? "")) return lines;
  const whole = lines.flatMap((l) => sentencesOf(l.text).map((text) => ({ text, passage: l.passage })));
  const at = whole.findIndex((l) => figure(l.text));
  // One that points back needs what stands before it, and a later figure may be of something else.
  if (at < 0 || refers.test(whole[at].text)) return lines;
  // What leans on the sentence that moved up stays behind it.
  const own = [whole[at], ...whole.slice(at + 1).filter((_, i, after) => after.slice(0, i + 1).every((x) => leans.test(x.text)))];
  return [{ text: own.map((l) => l.text).join(" "), passage: whole[at].passage }, ...regroup(whole.filter((l) => !own.includes(l)))];
}
const regroup = (lines: Line[]): Line[] =>
  lines.reduce<Line[]>((out, l) => {
    const last = out.at(-1);
    if (last && last.passage === l.passage) last.text += ` ${l.text}`;
    else out.push({ ...l });
    return out;
  }, []);

export type Picked = {
  /** The sentences that answer, best first; none when the model says that none does. */
  lines: Line[];
  /** How sure the model is of the first number. */
  sure: number;
  ms: number;
  model: string;
  tokens: { input: number; output: number };
  /** The reply as it came, for the trace. */
  reply: string;
};
export async function pick(question: string, passages: Passage[], write: Complete): Promise<Picked> {
  const given = linesOf(question, passages);
  let last = -1;
  const shown = given.map((l, i) => {
    const p = passages[l.passage];
    const head = l.passage === last ? "" : `# ${p.title}${p.heading ? `, ${p.heading}` : ""}\n`;
    last = l.passage;
    return `${head}${i + 1}. ${l.text.split(/\s+/).slice(0, 80).join(" ")}`;
  });
  const done = await write({
    system: pickPrompt,
    user: `${shown.join("\n")}\nQuestion: ${question.slice(0, 400).replace(/\n+/g, " ")}`,
    prefill: "Numbers:",
    stop: ["\n", "#"],
    maxTokens: 12,
  });
  const numbers = [...new Set((done.text.match(/\d+/g) ?? []).map(Number))];
  const lines = numbers[0] === 0 ? [] : distinct(numbers.flatMap((n) => given[n - 1] ?? [])).slice(0, 3);
  return { lines, sure: done.confidence, ms: done.ms, model: done.model, tokens: done.tokens, reply: done.text };
}

const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "We assume" on a study's page is said by its researchers, not by the assistant. */
export const theirVoice = (text: string) =>
  /\b(our|us)\b/i.test(text)
    ? text
    : text.replace(/\b[Ww]e\b/g, (w, at: number) => (at === 0 ? "The researchers" : /[.!?]\s+$/.test(text.slice(0, at)) ? "They" : w === "We" ? "They" : "they"));
/**
 * A headline in the words of the site: the first sentence, without a linking word in front, and
 * when it is long without what stands in brackets, or without a last part that only adds.
 */
export function headlineOf(text: string): { headline: string; rest: string } {
  const [first = "", ...more] = sentencesOf(text);
  let h = first
    .replace(/^(However|Moreover|Furthermore|In addition|Additionally|Similarly|Conversely|Therefore|Thus|Hence|As a result|By contrast|In contrast|Specifically|In particular|Overall|Notably|Finally|In fact|Indeed),? /, "")
    .replace(/^([Ww]e|[Tt]he study|[Rr]esults|[Oo]ur results|[Tt]he results) (find|found|finds|show|shows|showed) that /, "");
  const long = () => count(h) > 32;
  if (long()) h = h.replace(/ \((?![^)]*\d)[^()]*\)/g, "");
  if (long()) {
    // Nothing that qualifies ("while", "but", "due to") may go: only a part that adds.
    const cut = /, (?=which |offering |allowing |showing |highlighting )/.exec(h);
    const head = cut ? h.slice(0, cut.index) : h;
    if (cut && count(head) >= 8 && (head.match(/\(/g) ?? []).length === (head.match(/\)/g) ?? []).length && !/^(if|when|while|although|as|given|since|in order)\b/i.test(head)) h = head;
  }
  return { headline: upper(theirVoice(h).replace(/[;,:]?\s*([.!?]?)$/, (_, end: string) => end || ".")), rest: more.join(" ") };
}
