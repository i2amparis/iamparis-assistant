/** Policy scenarios a message names in words: "compare NDC and current policies". */
import { curatedPick, scenarioLabel } from "../tools/curation.ts";
import { workspaces } from "../tools/catalog.ts";
import { findPhrase } from "../tools/places.ts";

const families: string[][] = [
  ["current policies", "current policy", "existing policies"],
  ["NDC", "NDCs", "pledges"],
  ["baseline", "reference scenario", "no policy"],
  ["net zero", "net-zero"],
];
const option = (id: string) => ({ id, label: id });
/** The families named, each by its first phrase. Study and project names are not scenarios. */
export function namedScenarios(text: string): string[] {
  let rest = text.replace(/\bNDC ASPECTS\b/gi, " ").replace(/\b(?:baseline|net[ -]zero|ndcs?) (?:study|year)\b/gi, " ");
  for (const { title } of workspaces) {
    const name = title.replace(/\?$/, "");
    const span = /\s/.test(name) ? findPhrase(rest, name) : undefined;
    if (span) rest = rest.slice(0, span.start) + " " + rest.slice(span.end);
  }
  return families.filter((f) => f.some((phrase) => findPhrase(rest, phrase))).map((f) => f[0]);
}
/** The published scenario a family means in this study, if one is clear. */
export const scenarioFor = (family: string, available: string[], study?: string) =>
  curatedPick("scenario", available.map(option), family, study)?.id;
/** Whether a scenario belongs to a family, by curated phrase, label or its own name. */
export const inFamily = (scenario: string, family: string) =>
  Boolean(curatedPick("scenario", [option(scenario)], family)) ||
  `${scenario} ${scenarioLabel(scenario) ?? ""}`.toLowerCase().replace(/[^a-z0-9]+/g, " ").includes(family.toLowerCase());
