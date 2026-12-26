import type { Complete } from "./llm.ts";
import { variableName } from "./names.ts";
import { sidePrompt } from "./prompts.ts";
import { uncovered } from "./subject.ts";
import { candidatePaths } from "./variables.ts";

/**
 * The one place that decides whether a question is answered with numbers from the results data or
 * with what a study says. The other side is offered beside the answer, so a wrong choice is one
 * click from the right one. The labelled questions and scores are in evals/content/sides.md.
 */
export type Side = "numbers" | "text";
export type Signals = {
  /** What the reader of the message took it for. */
  act: "data" | "study";
  /** Places, models and scenarios of the question: the data has them, so they are not left over. */
  named: string[];
  /** The question names a place that has results. */
  place?: boolean;
  /** The question names one study by its title or as a study. */
  study: boolean;
  /** The best passage of a study and how well it fits, from the search. */
  best?: { score: number; text: string };
};

const SHOW = /\b(show|chart|plot|graph|draw|table|map|results|compare|versus|vs)\b/i;
/** Which country or sector is highest: a ranking, which only the data gives. */
const RANKS = /^(?:and |so )*(?:which|what) (?:countr\w+|regions?|sectors?|models?)\b.*\b(?:most|least|highest|lowest|biggest|smallest|fastest)\b/i;
/** Asks for a reason or a judgement: no chart says that. */
const REASON = /^(?:and |so |but )*why\b|\b(?:needed|necessary|enough|cheaper|cheapest|worth|realistic|who pays|benefits?|loses?|recommend\w*|works? best|pay off)\b/i;
/** Asks for an amount or a time. */
const FIGURE =
  /^(?:and |so |but |then )*(?:(?:by )?how (?:much|many|high|low|warm|hot|big|large|fast|far)|what (?:is|are|will|share|percentage)|when)\b|\b(?:highest|lowest|most|least)\b/i;
/** Words that say how a quantity moves or is asked for, not which quantity. */
const USUAL =
  "co2 carbon dioxide ghg greenhouse gas gases emissions emission electricity electric power energy net zero climate use demand supply production generation consumption model models scenario scenarios under current policies policy trend mix median eu union states kingdom africa asia america usa china india keep keeps rising falling develop develops evolve go goes going down up instead compared agree disagree who pollutes emitter differ different between after before still ever continue peak double half drop drops shrink reduce reduced neutral fast faster slow slower quickly please also studies cover ndc pledges promises keeping difference baseline gdp jobs employment population";

/** "Cheaper finance" may be read as a scenario, but the data has none of that name. */
export const knownScenario = (name: string): boolean => /polic|pledge|ndc|net.?zero|target|baseline|neutral|\d/i.test(name);

/** What the question names beyond quantities that are published. */
export function leftOver(text: string, named: string[] = []): string[] {
  const paths = candidatePaths(text);
  return uncovered(text, [...paths, ...paths.map(variableName), ...named, USUAL].join(" "));
}

/** The choice by rules; undefined when the form of the question and the data do not settle it. */
export function sideByRules(text: string, s: Signals): Side | undefined {
  const quantity = candidatePaths(text).length > 0;
  // Numbers whatever the reader of the message took it for: a ranking, or a quantity with its place and year.
  if (quantity && !s.study && !REASON.test(text) && (RANKS.test(text) || (s.place && /\b20\d\d\b/.test(text) && !leftOver(text, s.named).length))) return "numbers";
  if (s.act === "study") return "text";
  if (SHOW.test(text) || RANKS.test(text)) return "numbers";
  const score = s.best?.score ?? 0;
  if (s.study || (REASON.test(text) && score >= 5)) return "text";
  const left = leftOver(text, s.named);
  if (quantity && !left.length) return "numbers";
  // Two or more words that the data does not know, and a study's passage does.
  const told = left.length - uncovered(left.join(" "), s.best?.text ?? "").length;
  if (told >= 2 && score >= (quantity && FIGURE.test(text) ? 15 : 8)) return "text";
  if (!quantity && score >= 15) return "text";
  return score < 5 ? "numbers" : undefined;
}

/** The rules first, then one short question to the model. */
export async function sideOf(text: string, s: Signals, write?: Complete): Promise<{ side: Side; by: "rules" | "model"; ms: number }> {
  const side = sideByRules(text, s);
  if (side || !write) return { side: side ?? "numbers", by: "rules", ms: 0 };
  const done = await write({ system: sidePrompt, user: `\nQuestion: ${text.slice(0, 300).replace(/\n+/g, " ")}`, prefill: "Source:", stop: ["\n"], maxTokens: 3 }).catch(() => undefined);
  return { side: /^\s*study/i.test(done?.text ?? "") ? "text" : "numbers", by: "model", ms: done?.ms ?? 0 };
}
