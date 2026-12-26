import type { Conversation, Decision, Reply } from "../shared/types.ts";
import type { Complete } from "./llm.ts";
import { uncovered } from "./subject.ts";
import { modelsNamed, parseLine, placesIn } from "./understand.ts";

/**
 * A follow-up written out as a question that stands on its own ("double by when?" after solar in
 * India: "When does solar electricity in India double?"), so that the route for first questions
 * can answer it. Only used where no rule for follow-ups applies.
 */
export const rewritePrompt = `Write the last message of a chat as one full question that can be read without the chat. Put in what "it", "that", "there" or a missing subject stands for: the quantity, place, year, study, model or tool. Keep what the person asks. Add nothing else and answer nothing. Write "same" when the message can already be read alone, starts a new subject or is only a remark.

Q: solar power in India
A: Solar electricity generation in India grows about ninefold by 2050 under current policies.
M: double by when?
Full: When does solar electricity generation in India double?
Q: electricity use in Africa
A: Final electricity use in Africa more than triples under current policies.
M: under tougher rules as well?
Full: Does electricity use in Africa also grow under NDC pledges?
Q: What did the study “Circularity in EU plastic packaging” find?
A: Recycling lowers the demand for new plastic.
M: is there a newer one
Full: Is there a newer study about plastic packaging than “Circularity in EU plastic packaging”?
Q: which models cover buildings
A: 20 models cover buildings. List: PROMETHEUS; TIAM; FORECAST
M: tell me about the last
Full: What is the FORECAST model?
Q: which countries emit the most
A: I could not find an answer to that on IAM PARIS.
M: I mean per head
Full: Which countries have the highest CO2 emissions per person?
Q: coal in Poland
A: Primary energy from coal in Poland falls by 45 to 59% by 2050 under current policies.
M: how much do the models differ
Full: How much do the models differ on primary energy from coal in Poland?
Q: hydrogen in Spain
A: Hydrogen production in Spain rises to 0.4 EJ by 2050.
M: what is a good study about wind power
Full: same
Q: CO2 emissions in France
A: CO2 emissions in France fall by 35% by 2050 under current policies.
M: no, the energy it uses, against Germany
Full: How does final energy use in France compare with Germany?
`;

const failed = /^(I could not find|No page answers|IAM PARIS has no published results on|That is outside|These results do not answer|The model page of .+ does not say|The library's entry .+ does not say|“.+” does not say this|That does not change the picture|IAM PARIS documents \d+ models\.|IAM PARIS publishes \d+ studies; these four|I look up numbers in)|^\S.{0,40} comes closest to /;
/** Whether a reply says, in one way or another, that it has no answer. */
export const noAnswer = (reply: Pick<Reply, "headline">) => failed.test(reply.headline ?? "");

const clip = (s: string, words: number) => s.replace(/\s*\[\d+\]/g, "").replace(/\s+/g, " ").trim().split(" ").slice(0, words).join(" ");

/** The last two exchanges, short: what was asked, the headline, and what a list showed. */
export function exchanges(conversation: Conversation): string {
  const { messages } = conversation;
  const asked = messages.flatMap((m, i) => (m.role === "user" && messages[i + 1]?.reply ? [i] : [])).slice(-2);
  return asked
    .map((i, n) => {
      const reply = messages[i + 1].reply!;
      const cards = reply.blocks?.flatMap((b) => (b.type === "cards" ? b.items.map((x) => x.title) : [])) ?? [];
      const plan = n === asked.length - 1 && reply.kind === "result" && conversation.last ? parseLine(conversation.last.line) : undefined;
      const about = plan ? [plan.topic, ...plan.places, ...plan.models, ...plan.scenarios, ...plan.years.slice(0, 2)].filter(Boolean).join(", ") : "";
      return `Q: ${clip(messages[i].text ?? "", 30)}\nA: ${clip(reply.headline ?? reply.text ?? "", 34)}${about ? ` (${about})` : ""}${cards.length ? ` List: ${cards.slice(0, 4).join("; ")}` : ""}`;
    })
    .join("\n");
}

/** Nothing the person or the answer did not say: numbers, places and models have to be there already. */
export function faithful(full: string, said: string): boolean {
  const has = (list: string[], all: string[]) => list.every((x) => all.includes(x));
  const numbers = (s: string) => (s.match(/\d+(?:[.,]\d+)?/g) ?? []).map((x) => x.replace(",", "."));
  const names = (s: string) => (s.match(/\b[A-Z][\w-]*[A-Z][\w-]*/g) ?? []).map((x) => x.toLowerCase()).filter((x) => !/^(co2|eu|eu27|ndc|ndcs|iam|paris|gdp|us|uk)$/.test(x));
  if (!names(full).every((x) => said.toLowerCase().includes(x))) return false;
  return has(numbers(full.replace(/CO2/gi, "")), numbers(said)) && has(placesIn(full).filter((p) => !/^world$/i.test(p)), placesIn(said)) && has(modelsNamed(full), modelsNamed(said));
}

/** Words of judging and asking that a reply need not repeat. */
const FRAME = /^(eu27|absolute|also|cover\w*|example|missing|reach\w*|average|instead|exactly|really|actually|there|other|then|than|into|does|same|compare\w*|between|difference|differ\w*|predicts?|gives?|given|according|current|policy|policies|strong\w*|pass|passes|stay|limit)$/i;
/**
 * Whether numbers answer the full question: every subject word of it has to come back in what is
 * shown. "Did it pay off for citizens" is not answered by the energy use of Denmark.
 */
export function speaksTo(full: string, reply: Pick<Reply, "headline" | "text" | "filters">, names: string[]): boolean {
  const shown = `${reply.headline ?? ""} ${reply.text} ${names.join(" ")} ${Object.values(reply.filters ?? {}).flat().join(" ")}`;
  return !uncovered(full, shown).some((w) => !FRAME.test(w));
}

/** The message as a full question, or undefined when it stands alone or could not be written out. */
export async function rewrite(text: string, conversation: Conversation, write: Complete | undefined, trace: Decision[]): Promise<string | undefined> {
  const earlier = exchanges(conversation);
  if (!write || !earlier || text.split(/\s+/).length > 25) return undefined;
  const started = performance.now();
  try {
    const done = await write({ system: rewritePrompt.trimEnd(), user: `${earlier}\nM: ${clip(text, 25)}`, prefill: "Full:", stop: ["\n"], maxTokens: 45 });
    // "The IAMC platform" when nobody named it: the platform.
    const full = done.text.replace(/^["“](.*)["”]$/, "$1").trim().replace(/\b([A-Z][\w-]*[A-Z][\w-]*) (?=(platform|website|site|database|dataset)\b)/g, (all, name) => (/^(iam|paris)$/i.test(name) || `${earlier} ${text}`.toLowerCase().includes(name.toLowerCase()) ? all : ""));
    const same = !full || /^same\b/i.test(full) || full.toLowerCase().replace(/\W+/g, " ").trim() === text.toLowerCase().replace(/\W+/g, " ").trim();
    const sound = same || faithful(full, `${earlier}\n${text}`);
    trace.push({
      subject: "rewrite",
      question: "What is the full question?",
      options: [{ id: "full", label: full || "same" }],
      choice: same || !sound ? undefined : "full",
      probabilities: {},
      ms: Math.round(performance.now() - started),
      source: "ollama",
      model: done.model,
      confidence: done.confidence,
      tokens: done.tokens,
      outcome: "accepted",
      state: text,
      reason: same ? "It can be read alone." : sound ? `Read as: ${full}` : "It names something nobody said, so it is not used.",
    });
    return same || !sound ? undefined : full;
  } catch {
    return undefined;
  }
}
