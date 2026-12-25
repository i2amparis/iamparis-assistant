import { variableName } from "./names.ts";
import { uncovered } from "./subject.ts";
import { candidatePaths } from "./variables.ts";

/**
 * The one place that decides whether a question is answered with numbers from the results data or
 * with what a study says. The other side is always offered beside the answer, so a wrong choice is
 * one click from the right one. Labelled questions: evals/content/sides.json.
 */
export type Side = "numbers" | "text";
export type Signals = {
  /** What the reader of the message took it for. */
  act: "data" | "study";
  places: string[];
  /** How well the best passage of a study fits the question, from the search. */
  score: number;
  /** A study is named in the question. */
  named: boolean;
};

/** Asks to see numbers, whatever else it says. */
const SHOW = /\b(show|chart|plot|graph|draw|table|map|figures? for|numbers? for|data (on|for|about)|trends?|compare|versus|vs)\b/i;
/** Asks for a reason, a judgement or a person: no chart says that. */
const REASON =
  /^(?:and |so |but |then )*(?:why\b|who (?!emits|pollutes|produces|uses)|whose\b|should\b|what (?:would it take|does it take|makes?|limits?|helps?|stops?)\b|how (?:sure|realistic)\b)|\b(?:needed|necessary|enough|cheaper|cheapest|worth|realistic|benefits?|loses?|save money|protect|because|recommend\w*|works? best|pay off)\b/i;
/** Asks for an amount or a course over time. */
const FIGURE = /^(?:and |so |but |then )*(?:(?:by )?how (?:much|many|high|low|warm|hot|big|large|fast|far)|what (?:is|are|will|share|percentage)|when)\b|\b(?:highest|lowest|most|least)\b/i;
/** Words that say how a quantity moves or is asked for, not which quantity. */
const USUAL =
  "co2 carbon dioxide ghg greenhouse gas gases emissions emission electricity electric power energy net zero climate use demand supply production generation consumption model models scenario scenarios under current policies policy trend median eu union states kingdom africa asia america usa china india keep keeps rising falling develop develops evolve go goes going down up instead compared agree disagree who pollutes emitter differ different between after before still ever continue peak double half drop drops shrink reduce reduced neutral fast faster slow slower quickly please also studies cover current";

/** Everything the question names is a quantity that is published: nothing is left over. */
export function leftOver(text: string, places: string[]): string[] {
  const paths = candidatePaths(text);
  return uncovered(text, [...paths, ...paths.map(variableName), ...places, USUAL].join(" "));
}

export function sideOf(text: string, s: Signals): Side {
  if (s.act === "study") return "text";
  if (SHOW.test(text)) return "numbers";
  if (s.named || (REASON.test(text) && s.score >= 5)) return "text";
  const quantity = candidatePaths(text).length > 0;
  const left = leftOver(text, s.places);
  if (quantity && !left.length) return "numbers";
  // "How much" about something the data has in part: only a clear match in a study beats it.
  return s.score >= (quantity && FIGURE.test(text) ? 15 : 8) ? "text" : "numbers";
}
