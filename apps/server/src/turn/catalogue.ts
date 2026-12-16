/**
 * Short questions about what IAM PARIS contains, and everyday replies. A question that the
 * availability route can answer exactly is reworded for it ("is Greece available?" becomes
 * "which studies have data for Greece"), so the same names are resolved the same way; the rest
 * is answered here from the catalogue. Nothing here guesses a value the user did not name.
 */
import type { Conversation, ModelProfile, Reply } from "../shared/types.ts";
import { knownRegions, regionName, variableDescription, workspaces } from "../tools/catalog.ts";
import { scenarioLabel } from "../tools/curation.ts";
import { findPhrase, namedPlaces } from "../tools/places.ts";
import type { Results } from "../tools/results.ts";
import { namedModels } from "./knowledge.ts";

export type Catalogue = { reply: Reply } | { rewrite: string; prefix?: string };

const end = String.raw`[?.!\s]*$`;
const examples = [
  "“CO2 emissions in China”: the published values",
  "“Which models have Final Energy for the EU?”: what is available",
  "“What is GCAM?”: a model from the registry",
  "“What is Final Energy?”: a definition",
  "“Which studies have data for Greece?”: studies by region",
  "“Find a tool for energy maps”: the Application Library",
];
const help = (opening: string): Reply => ({
  kind: "help",
  text: `${opening} I can show IAM PARIS results, say what data is available, describe models and studies, explain terms, and find pages or tools. For example:`,
  facts: examples,
  trace: [],
});

/** Greetings, thanks and "that's wrong": a short reply instead of the task menu. */
export function everydayReply(text: string, conversation: Conversation): Reply | undefined {
  const t = text.trim().toLowerCase().replace(/[’]/g, "'");
  if (/^(?:\?+|help|help me|menu|what can you do|what can i ask(?: you)?|what do you do|how does this work|how (?:do|can) i use (?:you|this|it|the (?:assistant|chat|chatbot|bot))(?: [\w ]{0,20})?)[?.!\s]*$/.test(t))
    return help("Here is what I can do.");
  if (/^(?:hi|hello|hey|good (?:morning|afternoon|evening))(?: there)?[!.\s]*$/.test(t))
    return help("Hello.");
  if (/^(?:(?:ok(?:ay)?|great|cool|perfect|nice|good),?\s*)?(?:thanks?(?: you)?(?: (?:very much|a lot|so much))?|thx|ty|cheers)[!.\s]*$/.test(t))
    return { kind: "answer", text: "You're welcome. Ask me anything else about IAM PARIS data, models or studies.", trace: [] };
  if (/^(?:no(?:pe)?,? thanks?(?: you)?|no thank you|that's all|that is all|nothing else|bye|goodbye)[!.\s]*$/.test(t))
    return { kind: "answer", text: "All right. I'm here if you need anything else.", trace: [] };
  if (/^(?:that'?s|that is|this is|it'?s|you(?: are|'re))? ?(?:wrong|not right|incorrect|not what i (?:asked|wanted|meant))[!.\s]*$/.test(t)) {
    const last = conversation.messages.at(-1)?.reply;
    return {
      kind: "answer",
      text: `Sorry about that. Tell me what you expected: name the variable, region, model or study you meant${last?.title ? ` (my last answer was about ${last.title})` : ""}, and I will try again.`,
      trace: [],
    };
  }
  return undefined;
}

const placeIds = async (api: Results) => [...new Set([...knownRegions.map((r) => r.id), "EU", "World", ...(await api.distinct("region", {}).catch(() => []))])];
/** The place `phrase` is, if the phrase is nothing but a place name. */
async function wholePlace(phrase: string, api: Results) {
  const places = namedPlaces(phrase, await placeIds(api));
  if (places.length !== 1) return undefined;
  const rest = phrase.slice(0, places[0].start) + phrase.slice(places[0].end);
  return /^\s*(?:the\s*)?$/i.test(rest) ? places[0] : undefined;
}
const caseless = (values: string[], typed: string) => values.find((v) => v.toLowerCase() === typed.toLowerCase());
/** Studies anyone can open, by title and code; codes outside the catalogue ("-") are left out. */
const studyNames = (codes: string[]) =>
  codes.flatMap((c) => workspaces.filter((w) => w.code === c).map((w) => `${w.title} (${w.code})`));

export async function catalogueTurn(text: string, api: Results, models: () => Promise<ModelProfile[]>): Promise<Catalogue | undefined> {
  const t = text.trim();

  // "List studies", "which studies are there?": every study with published results.
  if (new RegExp(`^(?:please )?(?:can you )?(?:(?:list|show|give)(?: me)?(?: all)?(?: the)?(?: available)? (?:studies|workspaces)|(?:which|what|how many) (?:studies|workspaces)(?: are there| do you have| are available| exist| does iam ?paris have| are (?:in|on) (?:iam ?paris|the platform|the site))?)(?: (?:in|on) (?:iam ?paris|the platform))?${end}`, "i").test(t)) {
    const listed = [...workspaces].sort((a, b) => a.title.localeCompare(b.title));
    return { reply: {
      kind: "answer", title: "Studies",
      text: `IAM PARIS publishes results for ${listed.length} studies. Ask about one by name, or ask “which studies have data for Greece?”.`,
      facts: listed.map((w) => `${w.title} (${w.code})`),
      source: "IAMPARIS Results catalogue",
      trace: [],
    } };
  }

  // "Is there a hydrogen variable?", "variables about transport": the variables on that topic.
  const topic =
    /^(?:is|are) there (?:a|an|any)\s+(.{2,40}?)\s+variables?(?: (?:in|on) iam ?paris)?[?.!\s]*$/i.exec(t)?.[1] ??
    /^(?:(?:please )?(?:list|show|give)(?: me)?(?: all)?(?: the)?|(?:which|what)(?: are)?(?: the)?)?\s*(?:available\s+)?variables?\s+(?:are there\s+)?(?:about|on|for|related to|regarding|covering)\s+(.{2,40}?)[?.!\s]*$/i.exec(t)?.[1];
  if (topic) return { rewrite: `which variables are available for ${topic}` };

  // "What is Capacity|Electricity|Wind?": a published variable, defined.
  const literal = /^(?:what(?:'s|’s| is| does)|define|explain|meaning of|tell me about)\s+(?:the\s+)?(?:variable\s+)?([^\s|][^|?]*\|[^?]+?)(?:\s+mean)?[?.!\s]*$/i.exec(t)?.[1];
  if (literal) {
    const variable = caseless(await api.distinct("variable", {}), literal.trim());
    if (variable) {
      const titles = studyNames(await api.distinct("workspace_code", { variable: [variable] }));
      const meaning = variableDescription(variable);
      return { reply: {
        kind: "answer", title: variable,
        text: `${meaning ? meaning.replace(/[^.!?]$/, "$&.") : `IAMPARIS has no written definition for ${variable}.`} It has published data in ${titles.length} ${titles.length === 1 ? "study" : "studies"}. Name a region to see values, for example “${variable} in China”.`,
        facts: titles.slice(0, 12),
        source: "IAMC variable definitions (data/variables.json); IAMPARIS results API",
        trace: [],
      } };
    }
  }

  // "What is PR_Baseline?": a scenario code typed exactly.
  const code = /^(?:what(?:'s|’s| is| does)|define|explain)\s+(?:the\s+)?(?:scenario\s+)?([A-Za-z0-9]+(?:[_-][A-Za-z0-9]+)+)(?:\s+(?:scenario|mean))?[?.!\s]*$/i.exec(t)?.[1];
  if (code) {
    const scenario = caseless(await api.distinct("scenario", {}), code);
    if (scenario) {
      const studies = studyNames(await api.distinct("workspace_code", { scenario: [scenario] }));
      const label = scenarioLabel(scenario);
      return { reply: {
        kind: "answer", title: scenario,
        text: `${scenario} is a scenario code${label && label !== scenario ? `, “${label}”,` : ""} published in ${studies.length} ${studies.length === 1 ? "study" : "studies"}. Each study describes its scenarios on its own page.`,
        facts: studies,
        source: "IAMPARIS results API",
        trace: [],
      } };
    }
  }

  // "What does EU mean?", "what is Africa?": a region, and the studies with data for it.
  const meant = /^what(?:'s|’s| is| does| do)\s+(?:the\s+)?(?:region\s+|code\s+)?(.{2,30}?)\s*(?:mean|stand for)?(?:\s+here)?[?.!\s]*$/i.exec(t)?.[1];
  if (meant) {
    const place = await wholePlace(meant, api);
    if (place) {
      const name = place.ids.map(regionName).find(Boolean);
      return { rewrite: `which studies have data for ${place.text}`, prefix: `“${place.text}” is a region in IAM PARIS${name && name.toLowerCase() !== place.text.toLowerCase() ? `: ${name}` : ""}.` };
    }
  }

  // "Is Greece available?", "is Africa a region?", "is MESSAGE available?".
  const named = /^(?:and\s+)?(?:is|are)\s+(?:the\s+)?(.{2,40}?)\s+(?:available|covered|included|supported|in the data|(?:an?|one) (?:region|country|model)s?)(?:\s+(?:here|in iam ?paris|on (?:the )?platform))?[?.!\s]*$/i.exec(t)?.[1];
  if (named) {
    const place = await wholePlace(named, api);
    if (place) return { rewrite: `which studies have data for ${place.text}` };
    const all = await models().catch((): ModelProfile[] => []);
    const [model] = namedModels(named, all);
    if (model && model.typed.length >= named.trim().length - 6) return { rewrite: `does ${model.typed} have data?` };
    // An unknown name, typed as a name: say so rather than show something else.
    if (/^[A-Z0-9][\w.-]*$/.test(named.trim()) && !findPhrase((await api.distinct("variable", {})).join(" "), named.trim()))
      return { reply: {
        kind: "answer",
        text: `I found no model, region or study called “${named.trim()}” in IAM PARIS. Check the spelling, or ask “list all models” or “list studies”.`,
        trace: [],
      } };
    return { rewrite: `which variables are available for ${named}` };
  }
  return undefined;
}
