/**
 * Availability questions in plain English: "which models have primary energy data for India?",
 * then "which years are available for this?". Names are resolved to exact source identifiers, the
 * Python Discovery service answers when it is enabled, and the live results API answers the same
 * scope otherwise. The data query and pending choices are kept, unless the question names an
 * exact workspace ("In workspace afolu, …"), which starts a new context.
 *
 * A word that cannot be matched is reported, never dropped: dropping it would answer a broader
 * question than the one asked.
 */
import { randomUUID } from "node:crypto";
import { timeSelection } from "../integrations/discovery-v1/context.ts";
import { mapDiscoveryFailure } from "../integrations/discovery-v1/mapper.ts";
import { requestDiscovery, type DiscoveryOutcome } from "../integrations/discovery-v1/request.ts";
import { parseRequest, type DiscoveryRequest, type Target } from "../integrations/discovery-v1/schema.ts";
import { dimensions, type Conversation, type Decision, type Dimension, type Filters, type Option, type Reply, type TurnInput } from "../shared/types.ts";
import { knownRegions, matchOption, mentions, rankOptions, regionName, says, workspaceOptions, workspaces } from "../tools/catalog.ts";
import { curatedPick, scenarioLabel } from "../tools/curation.ts";
import { everydayVariables } from "./everyday.ts";
import { codesOf, findPhrase, namedPlaces, placeName, unknownPlace, type Span } from "../tools/places.ts";
import type { Results } from "../tools/results.ts";
import { requestedYears } from "./analysis.ts";
import { explicitWorkspace, lockWorkspace } from "./workspace-selection.ts";
import { collisionOptions, collisionQuestion, modelCaseCollision, type ModelCollision } from "../tools/model-identity.ts";

export const subject = "natural-discovery";
const nouns: Record<string, Target> = {
  model: "modelName", scenario: "scenario", variable: "variable", indicator: "variable",
  region: "region", countrie: "region", country: "region", year: "year", studie: "workspace_code",
  study: "workspace_code", workspace: "workspace_code",
};
const labels: Record<Target, [string, string]> = {
  modelName: ["model", "models"], scenario: ["scenario", "scenarios"],
  variable: ["variable", "variables"], region: ["region", "regions"],
  year: ["year", "years"], workspace_code: ["study", "studies"],
};
const asksFor =
  /^\s*(?:(?:and|so|ok|okay|now|then|also|please)[\s,]+)*(?:(?:for|in)\s+)?(?:which|what|list(?:\s+(?:all|me))?(?:\s+the)?|show(?:\s+me)?(?:\s+the)?)\s+(?:available\s+)?((?:(?!(?:in|for|of|and|then|does|do|is|are)\b)[\p{L}|]+\s+){0,3}?)(models?|scenarios?|variables?|indicators?|regions?|countr(?:y|ies)|years?|stud(?:y|ies)|workspaces?)\b/iu;
const availability =
  /\b(available|availability|exists?|are there|(?:have|has|with|reports?|provides?|covers?|includes?)\b.*\b(?:data|values|results|observations|this|that|it)|(?:report|provide|cover)s?|covered|included|reported|published|(?:does|do|did)\b.+\b(?:have|has|report|cover|include|provide|publish)|(?:are|is) (?:in|part of))\b/i;
const placeIds = [...knownRegions.map((r) => r.id), "EU", "World"];
const assumedNote = "No study was named, so this one is assumed; others may differ.";
/** "Which models have primary energy for India?": the same question, if every name in it is matched. */
const bareHave = /\b(?:models?|scenarios?|regions?|countr(?:y|ies)|stud(?:y|ies)) (?:have|has|with)\b.+\b(?:for|in|from)\b/i;
/** A question about the numbers themselves, or advice, is not an availability question. */
const notAvailability =
  /\b(highest|lowest|most|least|largest|smallest|best|worst|above|below|under|over|exceeds?|more|less|fewer|than|compare|compared|versus|vs|increase|decrease|grow|growth|decline|reach|reaches|peak|negative|why|how|should|recommend|relevant|about|on this (?:site|platform)|site|platform|website|iam ?paris)\b/i;
/** "Do you have any data for Greece?" asks what there is, unless it names a variable. */
const anyData = /^\s*(?:do you have|is there|are there|have you got)\s+(?:any\s+|some\s+)?(?:data|results|numbers)\s+(?:for|on|about|in|from)\b/i;
const refers = /\b(this|that|it|these|those|same)\b/i;
const refersToStudy = /\b(this|that|the|current|same) (study|workspace)\b/gi;
const functionWords = new Set(
  ("which what list show me the a an is are was were do does did has have having with for in of on at to from and also now so ok okay then please can i you use get see find tell any some all got numbers until till since before after up starting " +
    "data dataset values value results result observations series available availability report reports reported provide provides provided cover covers covered coverage include includes included exist exists there published " +
    "model models scenario scenarios region regions country countries variable variables indicator indicators year years study studies workspace workspaces " +
    "this that it these those same scope selection query analysis between through across within projections").split(" "),
);
/** A variable on a topic word: "transport" also finds "Transportation". */
const onTopic = (variable: string, word: string) =>
  mentions(variable.replace(/\|/g, " "), word.toLowerCase()) ||
  (word.length > 3 && new RegExp(`(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "iu").test(variable));
const wordsIn = (text: string) => text.match(/[\p{L}\p{N}]+/gu) ?? [];

/** The kind of thing asked for, or nothing when this is not an availability question. */
export function availabilityTarget(text: string): Target | undefined {
  if (text.length > 500 || /[\r\n]/.test(text)) return undefined;
  if (anyData.test(text) && !notAvailability.test(text.replace(/\babout\b/i, ""))) return "variable";
  const match = asksFor.exec(text);
  // "Which studies cover steel?" is a study recommendation; "which studies have CO2 data for Spain?"
  // and "which studies include Brazil?" are ours.
  const place = /\b(?:include|includes|included|cover|covers|covered)\b/i.test(text) && namedPlaces(text, placeIds).length === 1;
  if (!match || !(availability.test(text) || bareHave.test(text) || place) || notAvailability.test(text)) return undefined;
  const target = nouns[match[2].toLowerCase().replace(/s$/, "")];
  // "Which studies does EU-CHINA BRIDGE have?" asks for a project's studies, not for data.
  if (target === "workspace_code" && /\b(?:does|do)\b/i.test(text) && !/\b(?:data|values|results)\b/i.test(text) && !place) return undefined;
  return target === "workspace_code" && !refers.test(text) && !place && !/\b(?:have|has|with|contain|contains|publish|publishes|report|reports)\b/i.test(text) ? undefined : target;
}

type Scope = { filters: Filters; years: string[] };
/** The scope of the availability answer just given, if the last reply was one. */
export function lastAvailability(conversation: Conversation): Filters | undefined {
  const last = conversation.messages.at(-1)?.reply;
  return last?.trace.some((t) => t.subject === subject && t.outcome !== "error") ? last.filters : undefined;
}
/** The scope "this" refers to: the availability answer just given, else the current data query. */
function currentScope(conversation: Conversation): Scope | undefined {
  const last = conversation.messages.at(-1)?.reply;
  if (last?.filters && last.trace.some((t) => t.subject === subject && t.outcome !== "error"))
    return { filters: last.filters, years: last.years ?? [] };
  const draft = conversation.draft;
  if (!draft) return undefined;
  // Models and scenarios the user never chose are display defaults, not part of the question.
  const filters = Object.fromEntries(
    Object.entries(draft.filters).filter(
      ([d]) => (d !== "modelName" && d !== "scenario") || !draft.assumed?.includes(d as Dimension),
    ),
  ) as Filters;
  return { filters, years: draft.years };
}

/** Models by full name or family ("GCAM" for GCAM-PR 5.3), scenarios by code or readable name. */
function namedValue(text: string, values: string[], names: (value: string) => string[]) {
  let hits: (Span & { value: string })[] = [];
  for (const value of values)
    for (const name of names(value)) {
      const span = name.length > 2 && !/^\d+$/.test(name) ? findPhrase(text, name) : undefined;
      if (span) hits.push({ ...span, value });
    }
  const length = Math.max(0, ...hits.map((h) => h.end - h.start));
  hits = hits.filter((h) => h.end - h.start === length);
  // An exact source name, letter case included, beats a family match: "GCAM" is GCAM, not GCAM-PR 5.3.
  const exact = hits.filter((h) => text.slice(h.start, h.end) === h.value);
  if (exact.length) hits = exact;
  return { span: hits[0], values: [...new Set(hits.map((h) => h.value))] };
}

const blank = (text: string, span: Span) =>
  text.slice(0, span.start) + " ".repeat(span.end - span.start) + text.slice(span.end);

/** The variable and place a "which studies have…" question names, whatever each study calls the place. */
async function studyScope(text: string, api: Results): Promise<Filters | string | undefined> {
  // Every code any study uses: Spain is ESP in one and ES in another.
  const regions = [...new Set([...(await api.distinct("region", {})), ...knownRegions.map((r) => r.id), "EU", "World"])];
  const places = namedPlaces(text, regions);
  if (places.length > 1) return `You named ${places.map((p) => p.text).join(" and ")}. Ask about one region at a time, so the list is exact.`;
  const unknown = places.length ? undefined : unknownPlace(text);
  if (unknown) return `IAMPARIS has no region called “${unknown}”.`;
  const rest = places.length ? blank(text, places[0]) : text;
  const region = places.length ? codesOf(places[0], regions) : undefined;
  for (const code of ["world-headed", "eu-headed"]) {
    const { filters, leftover, problem } = await resolveIn(code, rest, "year", {}, api);
    if (problem || leftover.length || filters.modelName || filters.scenario || !(filters.variable || region)) continue;
    return { ...(filters.variable ? { variable: filters.variable } : {}), ...(region ? { region } : {}) };
  }
  return undefined;
}

type Resolved = { filters: Filters; leftover: string[]; problem?: string; variables: string[] };
/** Match every name in the question against what one study publishes. */
async function resolveIn(study: string, text: string, target: Target, base: Filters, api: Results): Promise<Resolved> {
  const within: Filters = { workspace_code: [study] };
  const [regions, models, scenarios, variables] = await Promise.all(
    (["region", "modelName", "scenario", "variable"] as const).map((d) => api.distinct(d, within)),
  );
  const filters: Filters = { ...base, workspace_code: [study] };
  let rest = text;
  let problem: string | undefined;

  // A variable written as its source label is taken literally before anything else.
  const literal = variables
    .filter((v) => v.includes("|") && findPhrase(rest, v))
    .sort((a, b) => b.length - a.length)[0];
  if (literal) {
    rest = blank(rest, findPhrase(rest, literal)!);
    filters.variable = [literal];
  }
  // The study's own regions first, so "Europe" is EU in a study that publishes no "Europe".
  const places = namedPlaces(rest, regions);
  for (const place of places) rest = blank(rest, place);
  const elsewhere = namedPlaces(rest, knownRegions.map((r) => r.id));
  for (const place of elsewhere) rest = blank(rest, place);
  places.push(...elsewhere);
  if (places.length > 1)
    problem = `You named ${places.map((p) => p.text).join(" and ")}. Ask about one region at a time, so the availability is exact.`;
  else if (places.length) {
    const ids = places[0].ids.filter((id) => regions.includes(id));
    if (ids.length) filters.region = ids;
    else problem = `“${workspaces.find((w) => w.code === study)?.title ?? study}” has no data for ${places[0].text}.`;
  }
  for (const [dimension, offered, names] of [
    ["modelName", models, (v: string) => [v, v.split(/[\s_-]/)[0]]],
    ["scenario", scenarios, (v: string) => [v, scenarioLabel(v) ?? ""]],
  ] as const) {
    const { span, values } = namedValue(rest, offered, names);
    if (!span) continue;
    if (values.length > 1)
      problem ??= `“${rest.slice(span.start, span.end)}” matches several ${labels[dimension][1]}: ${values.slice(0, 8).join(", ")}. Name one of them exactly.`;
    filters[dimension] = [values[0]];
    rest = blank(rest, span);
  }
  const pickVariable = (t: string) => {
    const options: Option[] = variables.map((v) => ({ id: v, label: v }));
    const named = (curatedPick("variable", options, t) ?? matchOption(options, t))?.id;
    if (named) return named;
    // "CO2", "coal use": plain names with one meaning. "Emissions" or a bare "solar" is not assumed.
    const plain = everydayVariables(wordsIn(t).filter((w) => /^us(e|ed|age)$/i.test(w) || !functionWords.has(w.toLowerCase())).join(" "), variables);
    return plain?.variables.length === 1 && plain.full && (!plain.note || plain.variables[0] !== "Emissions|CO2") ? plain.variables[0] : undefined;
  };
  const pickScenario = (t: string) =>
    curatedPick("scenario", scenarios.map((s) => ({ id: s, label: s })), t, study)?.id;
  // Asked for variables, a topic word ("which emissions variables") narrows the list instead.
  const variable = literal || target === "variable" ? undefined : pickVariable(rest);
  if (variable) filters.variable = [variable];
  const scenario = filters.scenario && filters.scenario !== base.scenario ? undefined : pickScenario(rest);
  if (scenario) filters.scenario = [scenario];
  const leftover = wordsIn(rest).filter((word) => {
    if (functionWords.has(word.toLowerCase()) || /^(19|20|21)\d\d$/.test(word)) return false;
    if (variable && mentions(variable.replace(/\|/g, " "), word.toLowerCase())) return false;
    // Used if the match depends on it: "greenhouse" in a curated phrase for a variable.
    const without = rest.replace(new RegExp(`(?<![\\p{L}\\p{N}])${word}(?![\\p{L}\\p{N}])`, "u"), " ");
    return !(variable && pickVariable(without) !== variable) && !(scenario && pickScenario(without) !== scenario);
  });
  if (target !== "year") {
    if (filters[target] && filters[target] !== base[target])
      problem ??= `You asked which ${labels[target][1]} are available and also named ${filters[target]!.join(", ")}. Leave one of them out.`;
    delete filters[target];
  }
  return { filters, leftover, problem, variables };
}

const sameScope = (row: Record<string, unknown>, filters: Filters) =>
  Object.entries(filters).every(([d, values]) => values!.includes(row[d] as string));
/** The same scope from the live results API. Years, or a year limit, need reported observations. */
async function live(target: Target, { filters, years }: Scope, api: Results, observed: boolean): Promise<string[]> {
  if (!observed && target !== "year" && !years.length) return api.distinct(target, filters);
  const rows = await (api.exactAvailabilityRows ?? api.exactRows ?? api.rows)(filters);
  if (!rows.every((row) => sameScope(row, filters)))
    throw new Error("The results service returned data outside the requested scope, so no answer is given.");
  const found = new Set<string>();
  for (const row of rows) {
    const reported = Object.keys(row.years).filter(
      (y) => typeof row.years[y] === "number" && (!years.length || years.includes(y)),
    );
    if (target === "year") for (const y of reported) found.add(y);
    else if (reported.length && row[target]) found.add(row[target]!);
  }
  return [...found].sort();
}

function shown(target: Target, value: string) {
  const name =
    target === "region" ? placeName(value)
    : target === "scenario" ? scenarioLabel(value)
    : target === "workspace_code" ? workspaces.find((w) => w.code === value)?.title
    : undefined;
  return name && name !== value ? `${name} (${value})` : value;
}
const yearText = (years: string[]) =>
  years.length === 1 ? `in ${years[0]}`
  : years[0] === "1900" ? `up to ${years.at(-1)}`
  : years.at(-1) === "2199" ? `from ${years[0]}`
  : `in ${years[0]}–${years.at(-1)}`;
/** "Spain (ES, ESP)": one name with the codes it is published under. */
function places(ids: string[]) {
  const names = new Map<string, string[]>();
  // Codes with a readable name lead, so it is "Netherlands", not "THE_NETHERLANDS".
  for (const id of [...ids].sort((a, b) => Number(!placeName(a)) - Number(!placeName(b)))) {
    const plain = (n: string) => n.toLowerCase().replace(/_/g, " ").replace(/^the /, "");
    const name = [...names.keys()].find((n) => plain(n) === plain(placeName(id) ?? id)) ?? placeName(id) ?? id;
    names.set(name, [...(names.get(name) ?? []), id]);
  }
  return [...names].map(([name, codes]) => (codes.length === 1 && codes[0] === name ? name : `${name} (${codes.join(", ")})`)).join(", ");
}
function describe({ filters, years }: Scope) {
  const part = (d: Dimension, before: string) =>
    d === "region" && filters.region?.length ? `${before}${places(filters.region)}`
    : filters[d]?.length ? `${before}${filters[d]!.map((v) => (d === "workspace_code" ? `“${workspaces.find((w) => w.code === v)?.title ?? v}”` : shown(d, v))).join(", ")}` : "";
  return [
    part("variable", "for "), part("region", "in "), part("modelName", "from model "), part("scenario", "under scenario "),
    years.length ? `with data ${yearText(years)}` : "", part("workspace_code", "in the study "),
  ].filter(Boolean).join(" ");
}

export async function naturalDiscoveryTurn(
  conversation: Conversation,
  input: TurnInput,
  text: string,
  api: Results,
  discover: (request: DiscoveryRequest) => Promise<DiscoveryOutcome> = (r) => requestDiscovery(r),
): Promise<Reply | undefined> {
  if (!("text" in input)) return undefined;
  const explicit = explicitWorkspace(text, workspaceOptions);
  if (explicit && !explicit.option) return undefined;
  let question = (explicit?.body ?? text)
    // Every answer here already covers all source units.
    .replace(/\bacross all (?:source )?units\b/i, " ");
  // Right after an availability answer, "which models?" asks about the same scope and
  // "and for China?" asks the same question with one part changed.
  const previous = conversation.messages.at(-1)?.reply;
  const after = previous?.trace.some((t) => t.subject === subject && t.outcome === "accepted") ? previous : undefined;
  let changed = false;
  if (after && !explicit && !availabilityTarget(question)) {
    const noun = /^\s*(?:(?:and|so|ok|okay|then)[\s,]+)?(?:(?:what|how) about\s+)?(?:which|what|the)?\s*(models?|scenarios?|variables?|indicators?|regions?|countr(?:y|ies)|years?|stud(?:y|ies))(?:\s+(?:then|too|also))?[?.!\s]*$/i.exec(question)?.[1];
    const other = /^\s*(?:and|what about|how about)\s+(?:for\s+|in\s+)?(?:the\s+)?(.{2,40}?)[?.!\s]*$/i.exec(question)?.[1];
    const before = (Object.keys(labels) as Target[]).find((t) => after.title === `Available ${labels[t][1]}`);
    if (noun) question = `which ${noun} are available for this`;
    // With a data query on screen, "what about China?" changes that query instead.
    else if (other && before && !conversation.draft) {
      question = `which ${labels[before][1]} are available for this in ${other}`;
      changed = true;
    }
  }
  const target = availabilityTarget(question);
  if (!target) return undefined;
  const decision = (reason: string, outcome: Decision["outcome"], choice?: string): Decision => ({
    subject, question: `Which ${labels[target][1]} are available?`, options: [], choice,
    probabilities: {}, ms: 0, source: "policy", outcome, reason,
  });
  const unresolved = (message: string, reason: string, facts?: string[]): Reply => ({
    kind: "error", text: message, facts, trace: [decision(reason, "error")],
  });

  // Right after a model's description, "it" is that model.
  const described = conversation.messages.at(-1)?.reply?.source === "IAMPARIS model registry"
    // By its family name: the registry's "TIAM_Grantham" is published as "tiam".
    ? conversation.messages.at(-1)!.reply!.title?.replace(/\s*\(.*$/, "").split(/[\s_-]/)[0] : undefined;
  if (described) question = question.replace(/\b(?:it|this model|that model)\b/i, () => described);
  // "The same scenario" could keep only the scenario or the whole query: never guess which.
  if (/\b(?:same|current|this|that)\s+(?:scenario|model|region|country|variable|year)\b/i.test(question))
    return conversation.draft?.lockedWorkspace
      ? undefined
      : unresolved("Say “for this” to keep the whole current selection, or name the values you want.", "Partial reference to the current selection.");
  const asked = question.replace(refersToStudy, " ");
  const referential = refers.test(asked);
  // An open chart on the host page is a different "this".
  if (referential && input.context?.chart) return undefined;
  let context = currentScope(conversation);
  // A study that was only assumed does not hold when another place or variable is asked about.
  if (changed && context?.filters.workspace_code && after?.text.includes(assumedNote)) {
    const { workspace_code: _, ...filters } = context.filters;
    context = { filters, years: context.years };
  }
  if (referential && !context)
    return unresolved(`I don't know what “this” refers to yet. Name a variable and a region, for example “which ${labels[target][1]} are available for primary energy in India?”`, "No scope to refer to.");

  const study = explicit?.option ?? curatedPick("workspace_code", workspaceOptions, asked) ??
    workspaceOptions.find((o) => findPhrase(asked, o.id)) ??
    workspaceOptions.find((o) => /\s/.test(o.label) && says(asked, o.label));
  // The study's own words are not a variable or region: "in Where is the EU headed?".
  let names = asked;
  if (study && !explicit)
    for (const phrase of [study.label.replace(/[?]$/, ""), study.id]) {
      const span = findPhrase(names, phrase);
      if (span) names = blank(names, span);
    }
  const typedYears = requestedYears(names);
  // "Which years are available?" mid-analysis is about that analysis.
  const bare = !wordsIn(names).some((w) => !functionWords.has(w.toLowerCase()) && !/^\d{4}$/.test(w));
  const base: Scope = context && !study && (referential || (bare && target === "year"))
    ? context : { filters: {}, years: [] };
  // Nothing but a study: listing a study's contents is the existing catalogue answer. With no study,
  // query or chart, "which countries are covered?" is answered for the main study, said to be assumed.
  const open = !study && !conversation.draft && !input.context?.chart && !/\b(?:this|that|the|current|same) (?:study|workspace)\b/i.test(question);
  if (bare && !Object.keys(base.filters).length && target !== "year" && (!open || target === "workspace_code")) return undefined;

  /** Each source model that shares the name, listed on its own: they are never merged. */
  const perSource = async (collision: ModelCollision): Promise<Reply | undefined> => {
    const parts: string[] = [];
    for (const source of collision.sources)
      for (const code of source.studies) {
        const r = await resolveIn(code, names, target, base.filters, api);
        if (r.problem || (r.leftover.length && target !== "variable")) continue;
        let values = await api.distinct(target as Dimension, { ...r.filters, modelName: [source.name] });
        if (target === "variable" && r.leftover.length)
          values = values.filter((v) => r.leftover.every((w) => onTopic(v, w)));
        const title = workspaces.find((w) => w.code === code)?.title ?? code;
        const [one, many] = labels[target];
        parts.push(`${source.name} in “${title}”: ${values.length} ${values.length === 1 ? one : many}${values.length ? `: ${values.slice(0, 12).map((v) => shown(target, v)).join(", ")}${values.length > 12 ? ", …" : ""}` : ""}`);
      }
    if (!parts.length) return undefined;
    return {
      kind: "answer",
      title: `Available ${labels[target][1]}`,
      text: `“${collision.phrase}” is published as ${collision.sources.length} different source models, which are not merged, so each is listed on its own.`,
      facts: parts,
      source: "IAMPARIS results API (live)",
      trace: [decision("Model name shared by several source models; listed per source model.", "accepted", "native")],
    };
  };

  const preferred = study?.id ?? base.filters.workspace_code?.[0] ?? conversation.draft?.lockedWorkspace;
  const general = mentions(names, "eu") ? ["eu-headed", "world-headed"] : ["world-headed", "eu-headed"];
  let chosen: Resolved | undefined;
  let partial: Resolved | undefined;
  if (target === "workspace_code") {
    const named = bare ? undefined : await studyScope(names, api);
    if (typeof named === "string" && !referential) return unresolved(named, "The place cannot be used exactly.");
    // Anything else it names (a topic, a model) is left to the study finder.
    if (!bare && (!named || referential)) {
      if (!referential) return undefined;
      return unresolved("Ask which studies have this data without changing it in the same question.", "Compound study question.");
    }
    chosen = { filters: { ...(typeof named === "object" ? named : base.filters) }, leftover: [], variables: [] };
    delete chosen.filters.workspace_code;
  }
  else {
    const attempt = async (codes: string[]) => {
      const resolved = await Promise.all(codes.map((code) => resolveIn(code, names, target, base.filters, api)));
      for (const r of resolved) {
        const matched = !r.problem && (!r.leftover.length || target === "variable");
        // A study that knows every name but has no such combination is only a last resort.
        if (matched && (await api.distinct("modelName", r.filters)).length) return r;
        if (matched && (!partial || partial.problem || partial.leftover.length)) partial = r;
        partial ??= r;
      }
      return undefined;
    };
    if (preferred) chosen = await attempt([preferred]);
    else {
      // "GCAM" and "gcam" are different source models in different studies: ask, never assume one.
      const collision = await modelCaseCollision(names, api);
      const split = collision && target !== "year" ? await perSource(collision) : undefined;
      if (split) return split;
      if (collision)
        return unresolved(collisionQuestion(collision), "Model name shared by several source models; no study named.",
          collisionOptions(collision).map((o) => `${o.label} — ${o.detail}`));
      chosen = (await attempt(general)) ??
        (await attempt(workspaces.filter((w) => !w.added && !general.includes(w.code)).map((w) => w.code)));
    }
    chosen ??= partial!;
  }
  // Without the word "data" it may be another kind of question ("which countries have carbon taxes in…").
  if (!availability.test(question) && (chosen.problem || chosen.leftover.length)) return undefined;
  if (target !== "variable" && (chosen.filters.variable?.length ?? 0) > 1)
    return unresolved(`Two or more variables are shown, and their ${labels[target][1]} can differ. Name one, for example “which ${labels[target][1]} are available for ${chosen.filters.variable![0]} in India?”`, "Several variables in scope.");
  if (chosen.problem) return unresolved(chosen.problem, "A named value could not be used exactly.");
  const topic = target === "variable" ? chosen.leftover : [];
  // "Is there data on hydrogen in Japan?": showing it is the better answer.
  if (topic.length && anyData.test(question)) return undefined;
  if (chosen.leftover.length && !topic.length) {
    const words = chosen.leftover.join(" ");
    const close = chosen.filters.variable ? [] : rankOptions(chosen.variables.map((v) => ({ id: v, label: v })), words)
      .filter((o) => chosen!.leftover.some((w) => mentions(o.label, w.toLowerCase()))).slice(0, 6).map((o) => o.label);
    return unresolved(
      `I couldn't match “${words}” to ${close.length ? "one variable" : "a region, variable, model or scenario"} in the IAMPARIS data, so I haven't answered a broader question instead.${close.length ? " Closest variables:" : ""}`,
      `Unmatched words: ${words}.`, close.length ? close : undefined);
  }
  const { filters } = chosen;
  if (target === "year" && !(filters.variable && (filters.region || filters.modelName)))
    return unresolved("Which variable and region? Years differ between them, for example “which years are available for primary energy in India?”", "Years need a variable and a region or model.");
  const scope: Scope = { filters, years: target === "year" ? [] : typedYears.length ? typedYears : base.years };

  const trace: Decision[] = [];
  const limits = timeSelection(scope.years);
  let request: DiscoveryRequest | undefined;
  try {
    // The cache can lack newer studies, so a list of studies always comes from the live API.
    if (limits && target !== "workspace_code") request = parseRequest({ schema_version: "1.0", request_id: randomUUID(), target, filters, years: limits });
  } catch { /* Contract v1 needs study, variable and region: the live API answers other scopes. */ }
  const outcome = request ? await discover(request) : undefined;
  if (outcome?.kind === "refused") {
    const failed = mapDiscoveryFailure(outcome.error);
    failed.trace.push(decision(`${failed.discovery_error.code}; failed closed, no other source tried.`, "error", "python-discovery"));
    return failed;
  }
  const response = outcome?.kind === "ok" ? outcome.response : undefined;
  let found: { value: string; label: string }[] = response?.options ?? [];
  let source = `IAM PARIS cached results (Python Discovery API v1)${response?.provenance.cache_timestamp ? `, cached ${response.provenance.cache_timestamp.slice(0, 10)}` : ""}`;
  let notice = "";
  let fromLive = false;
  if (!response || response.status === "no_data") {
    // The cache may predate a study: an empty answer is checked against the live API, same scope.
    const values = await live(target, scope, api, Boolean(request));
    fromLive = !response || values.length > 0;
    if (fromLive) {
      found = values.map((value) => ({ value, label: value }));
      source = "IAMPARIS results API (live)";
      if (response) notice = "The cached dataset does not have this scope; this is from the live results API.";
      else if (outcome?.kind === "unavailable")
        notice = outcome.code === "SCOPE_TOO_BROAD"
          ? "Too many options for the discovery service; this is the same scope from the live results API."
          : "The discovery service is temporarily unavailable; this is the same scope from the live results API.";
    }
  }
  trace.push(decision(
    `${fromLive ? "Live results API" : "Python Discovery"}; ${outcome?.kind === "unavailable" ? `${outcome.code}; ` : ""}${found.length} found.${response ? ` snapshot=${response.provenance.snapshot_id}` : ""}`,
    "accepted", fromLive ? "native" : "python-discovery"));

  const kept = conversation.draft && !explicit;
  if (explicit) {
    // As for other requests that name a workspace: it starts its own, locked context.
    conversation.draft = { filters: {}, years: [], goal: text };
    lockWorkspace(conversation.draft, explicit.option!.id);
    conversation.pending = undefined;
    conversation.brief = undefined;
    conversation.finder = undefined;
  }
  // Codes outside the catalogue ("-") are not studies anyone can open.
  if (target === "workspace_code") found = found.filter((o) => workspaces.some((w) => w.code === o.value));
  const matching = topic.length
    ? found.filter((o) => topic.every((w) => onTopic(o.value, w))) : found;
  if (topic.length && found.length && !matching.length)
    return unresolved(`None of the ${found.length} variables available ${describe(scope)} match “${topic.join(" ")}”.`, `Unmatched topic: ${topic.join(" ")}.`);
  const [one, many] = labels[target];
  const listed = matching.map((o) => {
    const name = shown(target, o.value);
    return name === o.value && o.label !== o.value ? `${o.label} (${o.value})` : name;
  });
  const limit = 40;
  return {
    kind: "answer",
    title: `Available ${many}`,
    text: [
      matching.length
        ? `${anyData.test(question) ? "Yes: " : ""}${matching.length} ${matching.length === 1 ? one : many}${topic.length ? ` matching “${topic.join(" ")}”` : ""} available ${describe(scope)}${target === "year" ? `: ${listed[0]}${listed.length > 1 ? ` to ${listed.at(-1)}` : ""}` : ""}.`
        : `No ${many} have data ${describe(scope)}. Nothing else was substituted.`,
      listed.length > limit ? `The first ${limit} are listed.` : "",
      !study && !base.filters.workspace_code && filters.workspace_code && preferred !== filters.workspace_code[0]
        ? assumedNote : "",
      bare && open ? "Ask “list studies” to see the others." : "",
      fromLive && !request && target !== "year" && !scope.years.length ? "Listed by the results service; some may lack values for particular years." : "",
      notice,
      kept ? "All source units are covered; your data query is unchanged." : "",
    ].filter(Boolean).join(" "),
    facts: listed.slice(0, limit),
    filters: Object.fromEntries(dimensions.flatMap((d) => (filters[d] ? [[d, filters[d]]] : []))) as Filters,
    years: scope.years,
    source,
    ...(response && !fromLive ? { discovery: response } : {}),
    trace,
  };
}
