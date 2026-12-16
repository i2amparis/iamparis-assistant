import { randomUUID } from "node:crypto";
import { observeDiscoveryContext } from "../integrations/discovery-v1/context.ts";
import { startDiscoveryShadow } from "../integrations/discovery-v1/shadow.ts";
import { executeActiveDiscovery } from "../integrations/discovery-v1/active.ts";
import { config } from "../config.ts";
import { choose, type Choose, type Question } from "../jev/client.ts";
import {
  dimensions,
  type Conversation,
  type Decision,
  type Dimension,
  type Draft,
  type FacetKey,
  type Filters,
  type ModelProfile,
  type Option,
  type Pending,
  type Reply,
  type TurnInput,
} from "../shared/types.ts";
import {
  answerOptions,
  linkOptions,
  linkPhraseOptions,
  links,
  matchOption,
  knownRegions,
  mentionsOption,
  namedPage,
  mentions,
  projectLabel,
  rankOptions,
  regionName,
  says,
  variableDescription,
  terms,
  workspaceOptions,
  workspaces,
} from "../tools/catalog.ts";
import {
  curatedPage,
  curatedPick,
  featuredVariables,
  headlineScenarios,
  isGeneralStudy,
  namesStudy,
  scenarioLabel,
} from "../tools/curation.ts";
import { noneUnlessDown, type Results, ServiceUnavailable } from "../tools/results.ts";
import { facetNames, namedFacets } from "../tools/studies.ts";
import { correctSpelling } from "../tools/spelling.ts";
import { buildPlan, requestedYears as typedYears, yearsUntil } from "./analysis.ts";
import { modelAvailabilityTurn } from "./model-availability.ts";
import { availabilityTarget, lastAvailability, naturalDiscoveryTurn } from "./natural-discovery.ts";
import { everydayVariables, uncovered } from "./everyday.ts";
import { inFamily, namedScenarios, scenarioFor } from "./scenarios.ts";
import { asksRankOnly, insight, needsRange, notComputed, operationOf } from "./insights.ts";
import { aboutModel, corrected, elliptical, listed as listedDimensions, parseEdit, questionAbout, type Listed } from "./followups.ts";
import { exampleOf, unmatchedAddition, severalVariables, switchedVariable, variableEdit, wordsOf } from "./variables.ts";
import { knowledgeTurn, namedModels } from "./knowledge.ts";
import { catalogueTurn, everydayReply } from "./catalogue.ts";
import { codesOf, findPhrase, isPlace, namedPlaces, type Place, unknownModel, unknownPlace } from "../tools/places.ts";
import { scientificIntent } from "./scientific-intent.ts";
import { bindScientific, bindingMessage, scientificRequest, type Binding } from "./scientific-binding.ts";
import { calculateScientific, calculationMessage } from "./scientific-calculation.ts";
import { appFlow, asksForTool } from "./apps.ts";
import { chartFilters, describeChart, draftFromChart, planPatch, usableChart } from "./chart.ts";
import { studyFlow } from "./studies.ts";
import { collisionOptions, collisionQuestion, modelCaseCollision } from "../tools/model-identity.ts";
import {
  explicitWorkspace,
  lockWorkspace,
  unfilteredWorkspaceContents,
  workspaceSearchOrder,
} from "./workspace-selection.ts";

/** Years the message asks for; "how much does it drop by 2050?" needs the earlier ones too. */
function requestedYears(text: string) {
  const years = typedYears(text);
  return years.length === 1 && needsRange(text) ? yearsUntil(years[0]) : years;
}
const routes: Option[] = [
  {
    id: "analysis",
    label: "Build an analysis",
    detail:
      "Show numbers: the values of a variable (emissions, energy, capacity…) for a region over years, across models and scenarios",
  },
  {
    id: "navigation",
    label: "Find a page",
    detail:
      "Where to find something on the site: a page about models or model comparison, studies, data stories or documentation",
  },
  {
    id: "apps",
    label: "Find a tool",
    detail:
      "Find a tool in the Application Library: an external climate or energy data platform, dashboard, map, explorer, database or software package, by its name or by what it should do",
  },
  {
    id: "answer",
    label: "Explain a concept",
    detail: "Choose a curated definition about integrated assessment, climate, energy or scenarios",
  },
  {
    id: "model",
    label: "Describe a model",
    detail:
      "About one specific model (such as GCAM, TIMES or MUSE): what it is, who developed it, what type of model it is",
  },
  {
    id: "studies",
    label: "Find studies for me",
    detail:
      "Recommend which IAMPARIS studies are relevant to the user, from their role, employer, sector, country or topic of interest",
  },
];
/**
 * Someone describing themselves ("I work at the transport ministry", "as a policy advisor") or
 * asking which studies matter: a study search, decided before pages and data words are looked at.
 */
const describesUser =
  /\b(i\s*(am|'m|’m)\s+(an?|the|in|at|with|from|working|responsible|based)\b|i\s+(work|advise|represent|lead|manage)\b|my\s+(role|job|background|work|team|ministry|department|agency|country|region|sector|organi[sz]ation|company|city)\b|we\s+(work|regulate|advise)\b|as\s+an?\s+[\w\s-]{0,30}(maker|advis[eo]r|analyst|regulator|planner|official|officer|servant|minister|journalist|student|researcher|consultant|investor|mayor)\b)/i;
const asksForStudies =
  /\b(which|what|any|relevant|recommend|suggest|curate|pick|find|show)\b[^.?!]*\bstud(y|ies)\b[^.?!]*\b(for|about|on|covering|relevant|matter|should|cover|deal|look|looks|focus|focuses|examine|examines|address|addresses|analy[sz]e|analy[sz]es)\b|\b(relevant|useful|matter)s?\s+(for|to)\s+(me|us|my)\b|\bwhat should i (read|look at)\b/i;
/** What each classifier question decides, as the inspector names it. */
const subjects: Record<string, string> = {
  route: "task",
  study: "study",
  variable: "variable",
  region: "region",
  modelName: "model",
  scenario: "scenario",
  request: "request type",
  action: "chart action",
  model: "model",
  target: "page or definition",
  answer: "answer",
};
/** A message about studies keeps to the study search even when it also says "tools". */
const mentionsStudies = /\bstud(y|ies)\b/i;
/** The Application Library as a page, for "open the application library". */
const libraryLink = links.find((link) => link.url === "https://iamparis.eu/application_library");
const asksForLibrary = /\bapp(lication)?s? library\b/i;
const asksAboutModel =
  /\b(tell me about|what is|what's|describe|explain|information on|assumptions?|who (developed|develops|built|made|created|runs))\b/i;
/**
 * A model named in the text: the full registry name, else its family ("REMIND" for REMIND-MFA),
 * preferring the model called exactly that, then the shortest name.
 */
function modelByName(models: ModelProfile[], text: string): ModelProfile | undefined {
  return namedModels(text, models)[0]?.model;
}
/** Which part of a model profile a follow-up asks for. */
function modelFacet(text: string) {
  if (/\bwho\b|develop|institut|organi[sz]ation|team|built|made/i.test(text)) return "developer";
  if (/\btype\b|kind of|what sort/i.test(text)) return "type";
  return undefined;
}
/** Offered only while the user has a readable chart open in the web app. */
const chartRoute: Option = {
  id: "chart",
  label: "Work with my current chart",
  detail:
    "Describe, analyse or summarise the chart the user is looking at, or change its filters or chart type",
};
const chartOptions: Option[] = [
  {
    id: "describe",
    label: "Describe what my chart shows",
    detail: "Summarise trends, peaks, differences and values in the current chart",
  },
  {
    id: "modify",
    label: "Change my chart's filters",
    detail: "Use a different variable, region, model, scenario or years in the current chart",
  },
  {
    id: "type",
    label: "Switch between line and bar chart",
    detail: "Change the chart type or visualisation",
  },
];
export const dimensionLabels: Record<Dimension, string> = {
  workspace_code: "study",
  variable: "variable",
  region: "region",
  modelName: "model",
  scenario: "scenario",
};
/** What an open question was about, for the inspector's step title. */
const subjectOfPending = (pending: Pending) =>
  pending.facet
    ? facetNames[pending.facet]
    : pending.dimension
      ? dimensionLabels[pending.dimension]
      : pending.kind === "route"
        ? "task"
        : pending.kind === "review" || pending.kind === "studies" || pending.kind === "apps"
          ? "change"
          : pending.kind;
type SeriesDimension = Exclude<Dimension, "workspace_code">;
const seriesDimensions: SeriesDimension[] = ["variable", "region", "modelName", "scenario"];
const dimensionQuestions: Record<Dimension, string> = {
  workspace_code:
    "Which IAMPARIS study fits the user's data request? Choose none if no study is implied.",
  variable:
    "Which variable does the user ask about? Energy produced or supplied (generation, how much power comes from a source) is Secondary Energy; installed capacity is Capacity; new installations are Capacity Additions. CO2 is not all greenhouse gases. Prefer the aggregate unless a sector or source is named. Choose none if unclear.",
  region: "Which region does the user ask about? Choose none if no region is mentioned.",
  modelName: "Which model does the user name? Choose none if no model is named.",
  scenario: "Which scenario does the user name? Choose none if no scenario is named.",
};
const requestKinds: Option[] = [
  {
    id: "refine",
    label: "Change the current data query",
    detail: "a different variable, region, model, scenario or years, or adding to the comparison",
  },
  {
    id: "new",
    label: "A new unrelated request",
    detail: "find a page, explain a concept, or ask about different data",
  },
];
/** Policy: what to assume when the user names no value, instead of asking. */
/** The EU study publishes only the EU, so "the EU and the US" starts from the global one. */
const defaultStudy = (text: string) =>
  mentions(text, "eu") && !namedPlaces(text, [...knownRegions.map((r) => r.id), "EU", "World"]).some((p) => !mentions(p.text, "eu"))
    ? "eu-headed"
    : "world-headed";

/**
 * The projects a message names ("TRANSIENCE", "IAM COMPACT") and their studies with results, in
 * catalogue order. A data request that names a project uses only these studies.
 */
function projectScope(text: string) {
  const projects = namedFacets("project", text).map((n) => n.id);
  if (!projects.length) return undefined;
  const codes = workspaces
    .filter((w) => w.projects.some((p) => projects.includes(p)))
    .map((w) => w.code);
  return { projects, codes, names: projects.map(projectLabel).join(" and ") };
}
type ProjectScope = NonNullable<ReturnType<typeof projectScope>>;
/** "Where can I find TRANSIENCE?" is about its page, not its data. */
const asksForPage = /\b(where|page|go to|take me|navigate|link|website|site|homepage)\b/i;
/** "Which studies have data on…" is still about studies; "plot the values" is not. */
const asksForNumbers =
  /\b(how (much|many)|plot|chart|graph|values?|numbers?|show (me )?(the )?data)\b/i;
/** Asks for numbers or a chart, as opposed to which studies exist. */
const asksForResults =
  /\b(analys[ie]s|results?|data|dataset|numbers|values|chart|graph|plot|compare|explore|visuali[sz]e|trend|projections?)\b/i;
const defaultRegions = ["World", "EU", "EU27", "Europe"];
const maxAssumedValues = 8;
const maxSeries = 24;
const featured = 4;
const refineOptions: Option[] = [
  { id: "edit:variable", label: "Change variable" },
  { id: "edit:region", label: "Change region" },
  { id: "compare", label: "Add a scenario" },
  { id: "edit:modelName", label: "Change model" },
  { id: "edit:scenario", label: "Change scenario" },
  { id: "edit:workspace_code", label: "Change study" },
  { id: "years", label: "Use all available years" },
];

/** Internal path for a catalogued IAMPARIS URL, so the web app can navigate without reloading. */
function sitePath(url: string) {
  const parsed = new URL(url);
  return `${parsed.pathname}${parsed.search}${parsed.hash}`;
}

/** Keyword routing for when no classifier is available or it is unsure. */
const dataWords =
  /\b(compare|show|plot|chart|graph|trend|data|projection|pathway|scenario|(19|20|21)\d\d|emission|co2|carbon|ghg|greenhouse|methane|energy|electricity|power|generation|capacity|solar|wind|nuclear|coal|oil|gas|hydrogen|biomass|gdp|gross domestic|population|price|investment|demand|consumption|production|supply|transport|buildings?|industry|land|forest|agricultur|temperature)/;

function guessRoute(text: string, chart: boolean) {
  const t = text.toLowerCase();
  if (
    chart &&
    /\b(this|my|current)\s+(chart|graph|plot|figure)|\bwhat i('m| am)? (see|looking)/.test(t)
  )
    return "chart";
  const asksMeaning =
    /^\s*(what(?:'s| is| are| does)|define|explain|meaning of|tell me about)\b/.test(t);
  const asksPlace = /\b(where|find|page|go to|take me|navigate|catalog(ue)?|link)\b/.test(t);
  if (asksMeaning && matchOption(answerOptions, text)) return "answer";
  if (asksPlace && matchOption(linkOptions, text)) return "navigation";
  if (asksForTool(text) && !mentionsStudies.test(text)) return "apps";
  if (describesUser.test(text) || asksForStudies.test(text)) return "studies";
  // Data words, or a named region ("electricity for India"), mean a data request.
  if (
    dataWords.test(t) ||
    /\b(world|global|europe|eu)\b/.test(t) ||
    matchOption(knownRegions, text)
  )
    return "analysis";
  if (asksMeaning) return "answer";
  if (asksPlace) return "navigation";
  return undefined;
}

const aboutOpenChart =
  /\b(this|my|the current|current)\s+(chart|graph|plot|figure|visuali[sz]ation)\b|\b(as|to|into) an? (bar|line) (chart|graph)\b|\bwhat i('m| am)? (see|looking at)\b/i;

function guessChartAction(text: string) {
  const t = text.toLowerCase();
  if (/\b(bar|line)\b|chart type/.test(t)) return "type";
  if (/describ|summar|analy[sz]|explain|trend|what .*show|tell me about/.test(t)) return "describe";
  return undefined;
}

const both = (variables: string[] = []) =>
  variables.length > 2 ? `${variables.slice(0, -1).join(", ")} and ${variables.at(-1)}` : variables.join(" and ");
function list(values: string[] = [], noun: string) {
  return values.length > 3 ? `${values.length} ${noun}s` : values.join(", ");
}
/** Scenarios by their readable name where curated: "Current policies (PR_CurPol_CP)". */
function scenarios(values: string[] = []) {
  return list(
    values.map((s) => (scenarioLabel(s) ? `${scenarioLabel(s)} (${s})` : s)),
    "scenario",
  );
}
const dimensionOf = (key: string) =>
  (dimensions as readonly string[]).includes(key) ? (key as Dimension) : undefined;

/**
 * Drop detail the user did not ask for: "carbon emissions" means Emissions|CO2, not
 * Emissions|CO2|Energy. A level is kept when its words appear in the text ("only solar" keeps
 * …|Solar) or when its parent has no data in the study.
 */
function plainest(variable: string, available: string[], text: string) {
  // "Gas" keeps …|Gases and "hydropower" keeps …|Hydro.
  const kin = (w: string) => (w === "gases" && mentions(text, "gas")) || (w === "hydro" && mentions(text, "hydropower"));
  let current = variable;
  for (;;) {
    const parts = current.split("|");
    const parent = parts.slice(0, -1).join("|");
    const last =
      parts
        .at(-1)!
        .toLowerCase()
        .match(/[a-z0-9]+/g) ?? [];
    if (parts.length < 2 || !available.includes(parent) || last.some((w) => mentions(text, w) || kin(w)))
      return current;
    current = parent;
  }
}

const projectWords = workspaces.flatMap((w) => w.projects.flatMap((p) => wordsOf(projectLabel(p))));

/** The name people type for a registry model: "TIAM" for TIAM_Grantham, but not "EU" for EU-TIMES. */
function spokenName(name: string) {
  const first = name.trim().split(/[\s_-]/)[0];
  return first.length > 3 && !namedPlaces(first, [...knownRegions.map((r) => r.id), "EU", "World"]).length ? first : name.trim();
}

/** Wording that asks for a definition: "what's an NDC?", "is that a forecast?". */
const asksDefinition =
  /^\s*(what(?:'s|’s|s| is| are| does| do)|why (?:do|does|are|is)|define|explain|meaning of|tell me (?:more )?(?:about|abt)|(is|are) (that|this|it|these|those|they)\b)/i;
/** Wording that asks what a study contains: "what scenarios are in this study?". */
const asksContents =
  /\b(what|which|list( the)?|show( me)?( the)?)\s+(scenarios|models|regions|countries|variables|indicators)\b(?![^?]*\b(show|project|predict|say|expect)\b)/i;
const contentDimensions: Record<string, SeriesDimension> = {
  scenarios: "scenario",
  models: "modelName",
  regions: "region",
  countries: "region",
  variables: "variable",
  indicators: "variable",
};
/** Words that ask for a page, so a message naming a study is not read as a data request. */
const pageRequest = /\b(page|open|go to|take me|link|where|read|website|site|policy questions)\b/i;

/**
 * Execute one turn: one classifier request answers every open question, code
 * decides what happens, and the user is asked only for what can be neither inferred nor assumed.
 */
export async function handleTurn(
  conversation: Conversation,
  input: TurnInput,
  api: Results,
  classify: Choose = choose,
): Promise<Reply> {
  const trace: Decision[] = [];
  const started = performance.now();
  const rawText = "text" in input ? input.text.trim() : "";
  const scientific = scientificIntent(rawText);
  // Scientific requests must not be delegated to availability-only discovery.
  const discoveryObservation = scientific ? undefined : observeDiscoveryContext(conversation, input);
  const discoveryShadow = scientific ? undefined : startDiscoveryShadow(conversation, input);
  const discoveryActive = scientific ? undefined : await executeActiveDiscovery(conversation, input);
  const draftBefore = structuredClone(conversation.draft);
  const briefBefore = structuredClone(conversation.brief);
  const finderBefore = structuredClone(conversation.finder);
  const pendingBefore = structuredClone(conversation.pending);
  // Misspelled place names and domain terms are read as meant ("germny" → "germany").
  const explicit = explicitWorkspace(rawText, workspaceOptions);
  const repaired = scientific ? { text: explicit?.body ?? rawText, fixes: [] } : correctSpelling(explicit ? explicit.body : rawText);
  // Spelling repair must never alter a literal workspace code.
  const whole = explicit ? explicit.prefix + repaired.text : repaired.text;
  // "Show X and then which scenarios are available": the data first; the rest is said to be open.
  const second = /^(.*\S)[\s,;]+and(?:\s+(?:then|also))?\s+((?:which|what)\s.+)$/i.exec(whole);
  const later = second && !availabilityTarget(second[1]) && availabilityTarget(second[2]) ? second[2] : undefined;
  const typed = later ? second![1] : whole;
  // "No, I meant France" changes what came before; "its CO2 emissions" is about the model described.
  const plainText = !scientific && !explicit && "text" in input;
  const correction = plainText && conversation.messages.length ? corrected(typed) : undefined;
  const described = plainText && conversation.subject?.kind === "model" && !lastAvailability(conversation)?.region
    ? (await api.models?.().catch((): ModelProfile[] => []))?.find((m) => m.id === conversation.subject!.id) : undefined;
  const ofModel = described ? aboutModel(correction ?? typed, spokenName(described.name)) : undefined;
  // "Show it for Germany" right after Final Energy was defined: "it" is that variable family.
  const defined = plainText && !ofModel ? /variable family `([^`]+)`/.exec(conversation.messages.at(-1)?.reply?.text ?? "")?.[1] : undefined;
  const ofTerm = defined && /\bits?\b/i.test(correction ?? typed) ? (correction ?? typed).replace(/\bits?\b/i, defined) : undefined;
  const text = ofModel ?? ofTerm ?? correction ?? typed;
  const fixes = repaired.fixes;
  const chart = usableChart(input.context?.chart) ? input.context.chart : undefined;
  const availableRoutes = chart ? [...routes, chartRoute] : routes;

  function ask(
    kind: Pending["kind"],
    question: string,
    options: Option[],
    extra: { dimension?: Dimension; facet?: FacetKey; compare?: boolean; featured?: number } = {},
  ): Reply {
    conversation.pending = {
      token: randomUUID(),
      kind,
      options,
      dimension: extra.dimension,
      facet: extra.facet,
      compare: extra.compare,
      request: text || conversation.pending?.request,
    };
    return {
      kind: kind === "review" ? "review" : "ask",
      text: question,
      options,
      featured: extra.featured ?? (options === refineOptions ? 3 : undefined),
      token: conversation.pending.token,
      filters: conversation.draft?.filters,
      years: conversation.draft?.years,
      trace,
    };
  }

  /** Record a decision made by a rule in code, so the inspector shows why the turn went as it did. */
  function note(subject: string, what: string, reason: string, choice?: string) {
    trace.push({
      subject,
      question: what,
      options: choice
        ? [{ id: choice, label: routes.find((r) => r.id === choice)?.label ?? choice }]
        : [],
      choice,
      probabilities: {},
      ms: 0,
      source: "policy",
      outcome: "accepted",
      reason,
    });
  }

  /** Ask every question in one classifier request; exact wording matches fill what it leaves open. */
  /** `wording` overrides, per question, the text that exact wording matches are looked for in. */
  async function decide<K extends string>(
    asked: Record<K, Question>,
    state: string,
    wording: Partial<Record<K, string>> = {},
  ) {
    const result = {} as Record<
      K,
      { choice?: string; guess?: string; unspecified: boolean; curated?: boolean }
    >;
    const subjectOf = (key: K) => asked[key].subject ?? subjects[key] ?? key;
    // Curated phrases decide first, so the same wording always gives the same query.
    const study = conversation.draft?.filters.workspace_code?.[0];
    for (const key of Object.keys(asked) as K[]) {
      const dimension = key === "study" ? "workspace_code" : dimensionOf(key);
      const namedWorkspace = key === "study"
        ? explicitWorkspace(wording[key] ?? state, workspaceOptions)?.option
        : undefined;
      const exact = namedWorkspace && asked[key].options.find((o) => o.id === namedWorkspace.id);
      const pick = exact ??
        (dimension && curatedPick(dimension, asked[key].options, wording[key] ?? state, study));
      if (!pick) continue;
      trace.push({
        subject: subjectOf(key),
        question: asked[key].question,
        options: [pick],
        choice: pick.id,
        probabilities: {},
        ms: 0,
        source: "match",
        outcome: "accepted",
        reason: exact
          ? "The message explicitly names an exact workspace code; the classifier was not asked."
          : "A curated phrase in data/curation.json names it, so the classifier was not asked.",
        state: wording[key] ?? state,
      });
      result[key] = { choice: pick.id, unspecified: false, curated: true };
    }
    const keys = (Object.keys(asked) as K[]).filter((key) => !result[key]);
    const ranked = Object.fromEntries(
      keys.map((key) => [
        key,
        {
          question: asked[key].question,
          subject: subjectOf(key),
          options: rankOptions(asked[key].options, state).slice(0, config.maxCandidates),
        },
      ]),
    ) as Record<K, Question>;
    const decisions: Record<string, Decision> = keys.length ? await classify(ranked, state) : {};
    // A specialised study is used only when the request names it ("transport" is not a request
    // for the Transportation Transformation study's tailpipe factors). A model or scenario must be
    // named too: a small classifier reads "only current policies" as a request for some model.
    const usable = (key: K, id: string) => {
      if (key === "study") {
        const title = asked[key].options.find((o) => o.id === id)?.label ?? "";
        return namesStudy(id, wording[key] ?? state) || says(wording[key] ?? state, title);
      }
      if (key !== "modelName" && key !== "scenario") return true;
      const option = asked[key].options.find((o) => o.id === id);
      return Boolean(option && mentionsOption(option, wording[key] ?? state));
    };
    for (const key of keys) {
      const decision = decisions[key];
      if (decision) {
        decision.subject = subjectOf(key);
        decision.state = state;
        decision.offered = asked[key].options.length;
        trace.push(decision);
      }
      const offered = Boolean(
        decision?.choice && ranked[key].options.some((o) => o.id === decision.choice),
      );
      if (offered && usable(key, decision!.choice!)) {
        decision!.outcome = "accepted";
        result[key] = { choice: decision!.choice, unspecified: false };
        continue;
      }
      // What the code did with the answer: a confident pick can still be refused by policy.
      if (decision) {
        if (offered) {
          decision.outcome = "overruled";
          decision.reason =
            `${decision.reason ?? ""} Not used: ${key === "study" ? "a specialised study is used only when the message names it" : "the message does not name this value"}.`.trim();
        } else if (decision.choice) {
          decision.outcome = "error";
          decision.reason = "The classifier answered with an option that was not offered.";
        } else
          decision.outcome = decision.error
            ? "error"
            : (decision.noneProbability ?? 0) >= config.confidence
              ? "none"
              : "unsure";
      }
      const match = matchOption(asked[key].options, wording[key] ?? state);
      if (match && usable(key, match.id)) {
        trace.push({
          subject: subjectOf(key),
          question: asked[key].question,
          options: [match],
          choice: match.id,
          probabilities: {},
          ms: 0,
          source: "match",
          outcome: "accepted",
          reason: "Every word of its label or name appears in the message.",
          state: wording[key] ?? state,
        });
        result[key] = { choice: match.id, unspecified: false };
        continue;
      }
      // "Not mentioned" (or no classifier) lets policy assume a default; an unsure split asks,
      // leading with the classifier's best guess.
      const guess = Object.entries(decision?.probabilities ?? {})
        .filter(([id, p]) => p >= 0.15 && ranked[key].options.some((o) => o.id === id))
        .sort((a, b) => b[1] - a[1])[0]?.[0];
      result[key] = {
        guess,
        unspecified:
          !decision ||
          Boolean(decision.error) ||
          (decision.noneProbability ?? 0) >= config.confidence,
      };
    }
    return result;
  }

  if (fixes.length)
    note(
      "spelling",
      `Read ${fixes.map(([typed, meant]) => `“${typed}” as “${meant}”`).join(", ")}.`,
      "A word found nowhere in the assistant's data, one or two letters from a place name or domain term.",
    );
  const studies = studyFlow({ conversation, trace, decide, ask, note });
  const apps = appFlow({ conversation, trace, decide, ask, note });

  /**
   * Every model, or joined place, the text names ("India and China", "GCAM vs TIAM"). The
   * classifier picks one value per question, which would silently drop the others.
   */
  const joins = /\b(and|or|vs\.?|versus|with|against|than|compare|between|both)\b|[,&]/i;
  function namesSeveral(request: string, regions: string[], models: string[]) {
    let rest = request;
    const cut = (span: { start: number; end: number }) => {
      rest = rest.slice(0, span.start) + " ".repeat(span.end - span.start) + rest.slice(span.end);
    };
    // A study's title is not a place: "Where is the EU headed?", "the world study".
    for (const phrase of [...workspaces.map((w) => w.title.replace(/\?$/, "")), "EU study", "world study"]) {
      const span = /\s/.test(phrase) ? findPhrase(rest, phrase) : undefined;
      if (span) cut(span);
    }
    const found: string[] = [];
    for (const exact of [true, false])
      for (const model of models) {
        const name = exact ? model : model.split(/[\s_-]/)[0];
        if (name.length < 3 || /^\d+$/.test(name)) continue;
        // A family name that fits several versions is left to the usual question.
        if (!exact && models.filter((m) => m.split(/[\s_-]/)[0] === name).length > 1) continue;
        const span = findPhrase(rest, name);
        if (!span) continue;
        found.push(model);
        cut(span);
      }
    const places = namedPlaces(rest, [...new Set([...regions, ...knownRegions.map((r) => r.id), "EU", "World"])]).sort((a, b) => a.start - b.start);
    const joined = joins.test(request);
    return { models: joined && found.length > 1 ? found : [], places: joined && places.length > 1 ? places : [], place: places.length === 1 ? places[0] : undefined };
  }
  /** The text without places, models and years, so "India and China" is not read as variables. */
  function withoutNames(request: string, models: string[]) {
    let rest = request;
    const cut = (span?: { start: number; end: number }) => {
      if (span) rest = rest.slice(0, span.start) + " ".repeat(span.end - span.start) + rest.slice(span.end);
    };
    for (const place of namedPlaces(rest, [...knownRegions.map((r) => r.id), "EU", "World"])) cut(place);
    for (const model of models) for (const name of [model, model.split(/[\s_-]/)[0]]) if (name.length > 2) cut(findPhrase(rest, name));
    return rest.replace(/\b(19|20|21)\d\d\b/g, " ");
  }
  /** Of one place's codes (IND and India), the one most models report this variable for. */
  async function bestCode(ids: string[], filters: Filters) {
    if (ids.length < 2) return ids[0];
    const counts = await Promise.all(
      ids.map(async (id) => (await api.distinct("modelName", { ...filters, region: [id] })).length),
    );
    return ids[counts.indexOf(Math.max(...counts))];
  }

  function others(except: Dimension): Filters {
    const filters = { ...conversation.draft!.filters };
    delete filters[except];
    return filters;
  }

  /** Models also answer to their family name (GCAM for GCAM-PR 5.3), region codes to a name. */
  function values(options: string[], dimension?: Dimension) {
    return options.map((value) => {
      const detail =
        dimension === "modelName"
          ? value.split(/[\s_-]/)[0]
          : dimension === "region"
            ? regionName(value)
            : dimension === "variable"
              ? variableDescription(value)
              : dimension === "scenario"
                ? scenarioLabel(value)
                : undefined;
      return detail && detail !== value
        ? { id: value, label: value, detail }
        : { id: value, label: value };
    });
  }

  function askFor(dimension: Dimension, options: Option[], why = "", guess?: string): Reply {
    const request = conversation.draft?.goal ?? text;
    let ranked = rankOptions(options, request);
    // "emissions" offers total greenhouse gases and CO2 before NH3 or C2F6: the curated aggregates
    // that share a word with the request lead, in curated order.
    if (dimension === "variable") {
      const lead = featuredVariables.filter((v) =>
        ranked.some(
          (o) =>
            o.id === v &&
            v
              .toLowerCase()
              .split(/[^a-z0-9]+/)
              .some((w) => w.length > 2 && mentions(request, w)),
        ),
      );
      ranked = [
        ...lead.map((v) => ranked.find((o) => o.id === v)!),
        ...ranked.filter((o) => !lead.includes(o.id)),
      ];
    }
    const first = ranked.findIndex((o) => o.id === guess);
    if (first > 0) ranked.unshift(...ranked.splice(first, 1));
    return ask(
      "dimension",
      `${why}Which ${dimensionLabels[dimension]} do you mean?${ranked.length > featured ? " These are the closest matches; search for others." : ""}`,
      ranked,
      { dimension, featured },
    );
  }

  async function registry(): Promise<ModelProfile[]> {
    return (await api.models?.()) ?? [];
  }
  /** Words that name models, so "for Remind" is not taken for a place. */
  async function modelWords(models: string[] = []) {
    const known = await registry().catch((): ModelProfile[] => []);
    return [...models, ...known.flatMap((m) => [m.name, m.longName ?? ""])].flatMap(wordsOf);
  }
  /** Whether the request names a model: "model X", or a registry model's name or family as written. */
  async function namesAModel(text: string) {
    if (/\bmodels?\s+[\p{L}\p{N}]/iu.test(text)) return true;
    const known = await registry().catch((): ModelProfile[] => []);
    return known.some((m) => [m.name, m.name.split(/[\s_-]/)[0]].some((n) => n.length > 2 && findPhrase(text, n, true)));
  }
  /** Registry models the text names (capitalised, so not "remind me") that `models` lacks. */
  async function missingModels(request: string, models: string[]) {
    const here = new Set(models.flatMap(wordsOf));
    const families = new Set((await registry().catch((): ModelProfile[] => [])).map((m) => m.name.split(/[\s_-]/)[0].toLowerCase()));
    return [...request.matchAll(/(?<=\S\s+)\p{Lu}[\p{L}\p{N}]{2,}/gu)]
      .map((m) => m[0])
      .filter((w) => families.has(w.toLowerCase()) && !here.has(w.toLowerCase()) && !namedPlaces(w, [...knownRegions.map((r) => r.id), "EU", "World"]).length);
  }
  function modelOptions(models: ModelProfile[]): Option[] {
    return models.map((m) => ({
      id: m.id,
      label: m.name,
      detail: [m.longName, m.institute].filter(Boolean).join(" — ") || undefined,
    }));
  }
  /** A model profile from the registry, verbatim; a facet answers "who developed it?". */
  function profile(model: ModelProfile, facet?: "developer" | "type"): Reply {
    // A question on the side: the data query or search in progress is kept.
    conversation.subject = { kind: "model", id: model.id };
    if (!conversation.draft && !conversation.brief && !conversation.finder) conversation.pending = undefined;
    const name =
      model.longName && model.longName !== model.name
        ? `${model.name} (${model.longName})`
        : model.name;
    const text =
      facet === "developer"
        ? model.institute
          ? `${name} is developed by ${model.institute}.`
          : `The model registry does not list who develops ${name}.`
        : facet === "type"
          ? model.type
            ? `${name} is described as: ${model.type}.`
            : `The model registry does not list a model type for ${name}.`
          : (model.description ?? `The model registry has no description for ${name} yet.`);
    return {
      kind: "answer",
      title: name,
      text,
      facts: facet
        ? undefined
        : [
            model.institute && `Developed by ${model.institute}.`,
            model.type && `Model type: ${model.type}.`,
          ].filter((f): f is string => Boolean(f)),
      source: "IAMPARIS model registry",
      actions: [{ type: "navigate", label: "Open model page", path: `/models/${model.id}` }],
      trace,
    };
  }

  /** Drop selections the earlier ones no longer allow, so they are resolved again. */
  async function prune() {
    const draft = conversation.draft!;
    for (const d of seriesDimensions) {
      if (!draft.filters[d]?.length) continue;
      const before: Filters = {};
      for (const earlier of dimensions.slice(0, dimensions.indexOf(d)))
        if (draft.filters[earlier]?.length) before[earlier] = draft.filters[earlier];
      const available = new Set(await api.distinct(d, before));
      const kept = draft.filters[d]!.filter((v) => available.has(v));
      if (kept.length) draft.filters[d] = kept;
      else delete draft.filters[d];
    }
  }

  /**
   * A data request that names a project uses only that project's studies: one the message names,
   * else the project's general study (PARIS REINFORCE's "headed" studies), else its only study.
   * Otherwise the user picks among all of them; a study of another project is never assumed.
   */
  async function studyInProject(scope: ProjectScope): Promise<Reply> {
    const draft = conversation.draft!;
    const options = workspaceOptions.filter((o) => scope.codes.includes(o.id));
    if (!options.length)
      return ask(
        "route",
        `${scope.names} has no studies with published results yet. What else can I do?`,
        availableRoutes,
      );
    const { study } = await decide(
      {
        study: {
          question: `${dimensionQuestions.workspace_code} Only studies of ${scope.names} are offered.`,
          options,
        },
      },
      draft.goal,
    );
    const general = scope.codes.filter(isGeneralStudy);
    const preferred = defaultStudy(draft.goal);
    const code =
      study.choice ??
      (options.length === 1
        ? options[0].id
        : general.length
          ? general.includes(preferred)
            ? preferred
            : general[0]
          : undefined);
    if (!code) {
      // A variable the message names narrows the studies to those that publish it.
      const variables = await Promise.all(
        options.map(async (o) => {
          const offered = values(
            await api.distinct("variable", { workspace_code: [o.id] }).catch(noneUnlessDown),
            "variable",
          );
          return (
            curatedPick("variable", offered, draft.goal, o.id) ?? matchOption(offered, draft.goal)
          );
        }),
      );
      const having = options
        .map((o, i) => ({ ...o, detail: variables[i] && `Has ${variables[i]!.id}` }))
        .filter((o) => o.detail);
      if (having.length === 1) {
        draft.filters.workspace_code = [having[0].id];
        note(
          "study",
          `Of the ${options.length} studies of ${scope.names}, only one has ${variables.find(Boolean)!.id}.`,
          "A project named in the message limits the study to its studies; the variable named picks among them.",
          having[0].id,
        );
        draft.notice = [
          draft.notice,
          `From ${scope.names}: “${having[0].label}”, its only study with ${variables.find(Boolean)!.id}.`,
        ]
          .filter(Boolean)
          .join(" ");
        return resolve();
      }
      const offered = having.length ? having : options;
      note(
        "study",
        `The message names ${scope.names} (${options.length} studies with results) but none of its studies.`,
        having.length
          ? `The ${having.length} that publish the variable it names are offered; studies of other projects are left out.`
          : "Its studies are offered, all of them; studies of other projects are left out.",
      );
      return ask(
        "dimension",
        having.length
          ? `${having.length} of the ${options.length} ${scope.names} studies have this variable. Which one do you want to explore?`
          : `${scope.names} has ${options.length} studies with results. Which one do you want to explore?`,
        rankOptions(offered, draft.goal),
        { dimension: "workspace_code", featured: offered.length },
      );
    }
    draft.filters.workspace_code = [code];
    if (!study.choice) {
      const only = options.length === 1;
      note(
        "study",
        only
          ? `${scope.names} has one study with results.`
          : `No study of ${scope.names} named: its general one is assumed.`,
        "A project named in the message limits the study to that project's studies.",
        code,
      );
      draft.notice = [
        draft.notice,
        `${only ? `${scope.names} has one study with results` : `From ${scope.names}`}: “${workspaces.find((w) => w.code === code)?.title}”.`,
      ]
        .filter(Boolean)
        .join(" ");
    }
    return resolve();
  }

  /**
   * "GCAM" (net-zero) and "gcam" (world-headed) are different source models. When the study would
   * only be assumed, the assumed study would pick the model silently: ask for the study instead.
   * The draft keeps the request; the chosen study then resolves the model exactly.
   */
  async function askStudyForModel(draft: Draft): Promise<Reply | undefined> {
    const request = draft.goal.split("\n")[0];
    let collision: Awaited<ReturnType<typeof modelCaseCollision>>;
    try {
      collision = await modelCaseCollision(request, api);
    } catch {
      // Not verified is not "no collision": a named model is not resolved by an assumed study.
      if (!(await namesAModel(request))) return undefined;
      delete draft.filters.workspace_code;
      draft.assumed = draft.assumed?.filter((d) => d !== "workspace_code");
      note("study", "The source models behind the named model could not be checked.", "No study was assumed.");
      throw new ServiceUnavailable(
        "I could not check which source model that model name refers to, so no study was assumed. Name the study, or try again.",
      );
    }
    if (!collision) return undefined;
    delete draft.filters.workspace_code;
    draft.assumed = draft.assumed?.filter((d) => d !== "workspace_code");
    note("study", "The named model matches several source models in different studies.", "Asked instead of assuming a study.");
    return ask("dimension", collisionQuestion(collision), collisionOptions(collision), { dimension: "workspace_code" });
  }

  /** Fill the draft from the request, assume what was not named, and run as soon as it is complete. */
  async function resolve(): Promise<Reply> {
    const draft = conversation.draft!;
    if (draft.lockedWorkspace) lockWorkspace(draft, draft.lockedWorkspace);
    if (!draft.filters.workspace_code?.length) {
      const scope = projectScope(draft.goal);
      if (scope) return studyInProject(scope);
      const { study } = await decide(
        { study: { question: dimensionQuestions.workspace_code, options: workspaceOptions } },
        draft.goal,
      );
      // A model name that several source models share up to case ("GCAM", "gcam") is never
      // settled by assuming a study: the assumed study would pick the model silently.
      if (!study.choice) {
        const asked = await askStudyForModel(draft);
        if (asked) return asked;
      }
      // Studies mean little to most users: without a confident pick, use a general one and say so.
      draft.filters.workspace_code = [study.choice ?? defaultStudy(draft.goal)];
      if (!study.choice) {
        draft.assumed = [...(draft.assumed ?? []), "workspace_code"];
        note(
          "study",
          "No study named: a general one is assumed.",
          "World study unless the message mentions the EU or Europe.",
          draft.filters.workspace_code[0],
        );
      }
    }
    const missing = seriesDimensions.filter((d) => !draft.filters[d]?.length);
    const available = Object.fromEntries(
      await Promise.all(
        missing.map(async (d) => [d, await api.distinct(d, draft.filters)] as const),
      ),
    ) as Record<SeriesDimension, string[]>;
    const open = missing.filter((d) => available[d].length > 1);
    // The one place the request names, latest message first. Another region never stands in for it.
    const place = missing.includes("region")
      ? draft.goal.split("\n").reverse().map((line) => namesSeveral(line, available.region, available.modelName ?? []).place).find(Boolean)
      : undefined;
    const fits = (region: string) =>
      !place || isPlace(region, place) || (mentions(region.replace(/_/g, " "), place.text.toLowerCase()) && says(draft.goal, region.replace(/_/g, " ")));
    for (const d of missing)
      if (available[d].length === 1 && (d !== "region" || fits(available[d][0]))) {
        draft.filters[d] = available[d];
        note(
          dimensionLabels[d],
          `Only one ${dimensionLabels[d]} has data here.`,
          "Taken without asking.",
          available[d][0],
        );
      }
    const first = draft.goal.split("\n")[0];
    // "Coal use", "oil and gas demand", "emissions": plain names, when no label or phrase matches.
    const labelled = open.includes("variable") && (curatedPick("variable", values(available.variable), first) ?? matchOption(values(available.variable), first));
    const spoken = open.includes("variable") ? everydayVariables(withoutNames(first, available.modelName ?? []), available.variable) : undefined;
    // "Coal consumption" is not the economic variable Consumption.
    // When the label and the plain name agree, the classifier has nothing to add.
    const agrees = labelled && spoken?.full && (labelled.id === "Consumption" || spoken.variables.join() === labelled.id);
    const plain = !labelled || agrees ? spoken : undefined;
    if (plain) {
      draft.filters.variable = plain.variables;
      draft.notice = [draft.notice, plain.note].filter(Boolean).join(" ") || undefined;
      open.splice(open.indexOf("variable"), 1);
      note("variable", "The message names a common quantity in plain words.", "Every word of it is understood, so the classifier was not asked.", plain.variables[0]);
    }
    const picks = open.length
      ? await decide(
          Object.fromEntries(
            open.map((d) => [
              d,
              { question: dimensionQuestions[d], options: values(available[d], d) },
            ]),
          ) as Record<SeriesDimension, Question>,
          draft.goal,
        )
      : ({} as Partial<
          Record<
            SeriesDimension,
            { choice?: string; guess?: string; unspecified: boolean; curated?: boolean }
          >
        >);
    for (const d of open)
      if (picks[d]?.choice) {
        // A curated phrase names its variable exactly ("transport emissions"); keep its detail.
        const value =
          d === "variable" && !picks[d]!.curated
            ? plainest(picks[d]!.choice!, available.variable, draft.goal)
            : picks[d]!.choice!;
        if (value !== picks[d]!.choice)
          note(
            "variable",
            `${picks[d]!.choice} is more detailed than the message asks for.`,
            "Detail whose words the message does not use is dropped when the parent has data.",
            value,
          );
        draft.filters[d] = [value];
      }
    if (open.includes("variable")) {
      const named = severalVariables(withoutNames(first, available.modelName ?? []), available.variable, draft.filters.variable?.[0]);
      if (named) {
        draft.filters.variable = named.variables;
        note("variable", `The message names ${named.variables.length + named.missing.length} variable(s).`, "Every name that matches one variable is shown.", named.variables[0]);
        for (const name of named.missing)
          draft.notice = [draft.notice, `“${name}” does not match one variable here, so it is not shown. Use a full name, such as “add ${exampleOf(name, available.variable)}”.`].filter(Boolean).join(" ");
      }
    }
    // "Offshore wind capacity" must not be answered with all wind: ask rather than show something wider.
    const wider = open.includes("variable") && draft.filters.variable && draft.assumed?.includes("workspace_code") ? uncovered(withoutNames(first, available.modelName ?? []), draft.filters.variable) : undefined;
    if (wider) {
      const shown = both(draft.filters.variable);
      delete draft.filters.variable;
      note("variable", `${shown} is not limited to “${wider}”.`, "The user is asked instead of being shown a wider quantity.");
      return askFor("variable", values(available.variable, "variable"), `The closest match, ${shown}, is not specific to “${wider}”. `);
    }
    if (place && open.includes("region")) {
      if (draft.filters.region && !fits(draft.filters.region[0])) delete draft.filters.region;
      const codes = codesOf(place, available.region);
      if (!draft.filters.region && codes.length) draft.filters.region = [codes[0]];
    }
    const several = namesSeveral(first, available.region ?? [], available.modelName ?? []);
    if (several.models.length && open.includes("modelName")) {
      draft.filters.modelName = several.models;
      note("model", `The message names ${several.models.length} models.`, "All of them are used.", several.models[0]);
    }
    const words = await modelWords(available.modelName);
    const noModel = missing.includes("modelName") ? unknownModel(first, [...words, ...projectWords]) : undefined;
    if (noModel) {
      delete draft.filters.modelName;
      return askFor("modelName", values(available.modelName, "modelName"), `IAMPARIS has no model called “${noModel}”. `);
    }
    // "Central Asia" is an area without a code of its own, but some studies publish it by name.
    const strangeTo = (regions: string[]) => {
      const name = unknownPlace(first, words);
      return name && !namedPlaces(name, regions).length ? name : undefined;
    };
    const stranger = open.includes("region") && draft.filters.region ? strangeTo(available.region) : undefined;
    if (stranger) {
      delete draft.filters.region;
      return askFor("region", values(available.region, "region"), `IAMPARIS has no region called “${stranger}”${several.places.length || place ? ", so the comparison cannot be shown" : ""}. `);
    }
    if (open.includes("region") && draft.filters.variable) {
      const within: Filters = { workspace_code: draft.filters.workspace_code, variable: draft.filters.variable };
      const here = await api.distinct("region", within);
      if (several.places.length) {
        const codes = await Promise.all(
          several.places.map((p) => bestCode(p.ids.filter((id) => here.includes(id)), within)),
        );
        const lost = several.places.filter((_, i) => !codes[i]);
        draft.filters.region = [...new Set(codes.filter(Boolean))];
        if (lost.length) {
          // The study was only assumed: use one that has every place.
          if (draft.assumed?.includes("workspace_code") && !draft.lockedWorkspace)
            for (const code of studiesToTry(draft.filters.workspace_code![0])) {
              const regions = await api.distinct("region", { workspace_code: [code], variable: draft.filters.variable }).catch(noneUnlessDown);
              if (code === draft.filters.workspace_code![0] || !several.places.every((p) => namedPlaces(p.text, regions).length)) continue;
              note("study", "The assumed study lacks one of the named regions.", "Moved to the first study that has them all.", code);
              conversation.draft = { filters: { workspace_code: [code] }, years: draft.years, goal: draft.goal, assumed: ["workspace_code"] };
              return resolve();
            }
          delete draft.filters.region;
          return ask(
            "review",
            `This study has no ${both(draft.filters.variable)} data for ${lost.map((p) => p.text).join(" or ")}, so the comparison cannot be shown. Change the region or the study.`,
            refineOptions.filter((o) => o.id !== "compare"),
          );
        }
        note("region", `The message names ${codes.length} regions.`, "All of them are used.", codes[0]);
      } else if (draft.filters.region?.length === 1 && !draft.lockedWorkspace) {
        const picked = draft.filters.region[0];
        const name = (r: string) => (regionName(r) ?? r).toLowerCase();
        const twins = here.filter((r) => r !== picked && (name(r) === name(picked) || place?.ids.includes(r)));
        const best = await bestCode([picked, ...twins], within);
        if (best !== picked && !here.includes(picked)) draft.filters.region = [best];
        else if (best !== picked) {
          draft.filters.region = [best];
          draft.notice = [draft.notice, `${regionName(best) ?? best} is published as both ${picked} and ${best}; this uses ${best}, which more models report.`].filter(Boolean).join(" ");
        }
      }
    }
    // "Compare NDC and current policies": every scenario named, not only the first.
    const families = namedScenarios(first);
    if (families.length > 1 && missing.includes("scenario")) {
      delete draft.filters.scenario;
      if (draft.filters.variable && draft.filters.region) {
        const here = await api.distinct("scenario", others("scenario"));
        const found = [...new Set(families.flatMap((f) => scenarioFor(f, here, draft.filters.workspace_code?.[0]) ?? []))];
        if (found.length) {
          draft.filters.scenario = found;
          note("scenario", `The message names ${families.length} scenarios.`, "All that have data are used.", found[0]);
        }
      }
      if (picks.scenario) picks.scenario = { unspecified: true };
    }
    const beforePrune = structuredClone(draft.filters);
    await prune();
    for (const d of seriesDimensions) {
      const lost = (beforePrune[d] ?? []).filter((v) => !draft.filters[d]?.includes(v));
      if (lost.length)
        note(
          dimensionLabels[d],
          `${lost.join(", ")} has no data with the selections before it.`,
          "Dropped and resolved again: study, variable, region, model and scenario are checked in that order.",
        );
    }
    // A named model or scenario without data here is said once, then assumed like an unnamed one,
    // rather than asked about among values the user never mentioned.
    for (const d of ["modelName", "scenario"] as const) {
      const lost = picks[d]?.choice;
      if (!lost || draft.filters[d]?.length) continue;
      const name =
        d === "scenario" && scenarioLabel(lost) ? `${scenarioLabel(lost)} (${lost})` : lost;
      draft.notice = [
        draft.notice,
        `${name} has no ${both(draft.filters.variable)} data for ${draft.filters.region ?? "this region"}.`,
      ]
        .filter(Boolean)
        .join(" ");
      picks[d] = { unspecified: true };
    }
    for (const d of seriesDimensions) {
      if (draft.filters[d]?.length) continue;
      const options = await api.distinct(d, others(d));
      if (!options.length)
        return ask(
          "review",
          `No ${dimensionLabels[d]} has data with these selections. Change one of them.`,
          refineOptions.filter((o) => o.id !== "compare"),
        );
      // "for REMIND": a model with no data here is not replaced by the others, even a single one.
      const absent = d === "modelName" ? await missingModels(draft.goal.split("\n")[0], options) : [];
      if (options.length === 1 && !absent.length && (d !== "region" || fits(options[0]))) {
        draft.filters[d] = options;
        note(
          dimensionLabels[d],
          `Only one ${dimensionLabels[d]} has data with these selections.`,
          "Taken without asking.",
          options[0],
        );
        continue;
      }
      // Among values with data, a curated phrase or exact wording may now be unambiguous:
      // "China" is CHN once the name-only "China" region, without this variable, is gone.
      const offered = values(options, d);
      const codes = d === "region" && place ? codesOf(place, options) : [];
      // "Sub-Saharan Africa" is not Africa.
      const stray = d === "region" && !place ? strangeTo(options) : undefined;
      const covers = (id: string) => !stray || says(id.replace(/_/g, " "), stray);
      const named = codes.length
        ? offered.find((o) => o.id === codes[0])
        : (curatedPick(d, offered, draft.goal, draft.filters.workspace_code?.[0]) ?? matchOption(offered, draft.goal));
      if (named && (d !== "region" || (fits(named.id) && covers(named.id)))) {
        draft.filters[d] = [named.id];
        note(
          dimensionLabels[d],
          `Among the ${options.length} ${dimensionLabels[d]}s with data, the message names one.`,
          "A curated phrase or exact wording that was ambiguous before the other selections narrowed the list.",
          named.id,
        );
        continue;
      }
      // A region named outright but without data here ("Africa", "Greece" for solar capacity)
      // moves to a study that has it, as a follow-up would; failing that it is said and assumed.
      const known = d !== "region" ? undefined
        : place ? { id: place.ids[0], label: place.ids[0], detail: regionName(place.ids[0]) ?? place.text }
        : stray ? undefined : matchOption(knownRegions, draft.goal);
      const outside = known && !options.includes(known.id) ? known : undefined;
      if (outside) {
        const moved = await moveToStudyWith(outside.id, draft.years, place);
        if (moved) return moved;
        if (draft.lockedWorkspace)
          return ask(
            "review",
            "The named region has no data with these selections in the explicitly selected workspace. Choose another region or change study explicitly.",
            refineOptions,
          );
        const related = await relatedVariablesFor(outside);
        if (related) return related;
      }
      if (absent.length) return askFor(d, offered, `${absent.join(" and ")} has no ${both(draft.filters.variable)} data for ${draft.filters.region ?? "this selection"} in this study. `);
      const unspecified = Boolean(outside) || (picks[d]?.unspecified ?? true);
      if (d === "variable" || !unspecified) {
        note(
          "follow-up",
          `Asking for the ${dimensionLabels[d]}.`,
          d === "variable" && unspecified
            ? "A variable is never assumed."
            : "The classifier was undecided between options, so the user is asked, best guess first.",
        );
        return askFor(d, offered, "", picks[d]?.guess);
      }
      if (d === "region") {
        const fallback = defaultRegions.find((r) => options.includes(r));
        // A region was named but matches several ("Africa_Eastern", …): ask rather than guess.
        if (!outside && (!fallback || offered.some((o) => mentionsOption(o, draft.goal))))
          return askFor(d, offered, stray ? `IAMPARIS has no “${stray}” region for this data. ` : "");
        // A place that was named is never replaced by another one's numbers.
        const unknown = outside ? undefined : unknownPlace(draft.goal, await modelWords(available.modelName));
        if (outside || unknown) {
          note("region", "The named region has no data.", "Asking rather than showing another region.");
          return askFor(
            d,
            offered,
            outside
              ? `No study searched by default has ${both(draft.filters.variable)} data for ${outside.detail ?? outside.id}. `
              : `IAMPARIS has no region called “${unknown}”. `,
          );
        }
        draft.filters.region = [fallback!];
        note(
          "region",
          "No region named.",
          `Assumed the first of ${defaultRegions.join(", ")} with data.`,
          fallback!,
        );
      } else if (
        d === "scenario" &&
        headlineScenarios(draft.filters.workspace_code?.[0], options).length
      ) {
        // The study's main scenario family, rather than every variant it publishes.
        draft.filters.scenario = headlineScenarios(draft.filters.workspace_code?.[0], options);
        note(
          "scenario",
          "No scenario named.",
          `Assumed the study's headline scenarios from data/curation.json: ${draft.filters.scenario.join(", ")}.`,
        );
      } else {
        // Every model fits while the lines stay readable; that is checked once scenarios are known.
        if (options.length > (d === "modelName" ? maxSeries : maxAssumedValues)) {
          note(
            "follow-up",
            `Asking for the ${dimensionLabels[d]}.`,
            `${options.length} have data, too many to assume them all.`,
          );
          return askFor(d, values(options, d));
        }
        draft.filters[d] = options;
        note(
          dimensionLabels[d],
          `No ${dimensionLabels[d]} named.`,
          `Assumed all ${options.length} with data.`,
        );
      }
      draft.assumed = [...new Set([...(draft.assumed ?? []), d])];
    }
    if (joins.test(draft.goal) && !draft.assumed?.includes("modelName")) {
      const absent = await missingModels(draft.goal.split("\n")[0], draft.filters.modelName ?? []);
      if (absent.length)
        draft.notice = [draft.notice, `${absent.join(" and ")} has no data for this selection and is left out.`].filter(Boolean).join(" ");
    }
    // A scenario named in the request but not shown is said, never silently replaced.
    if (missing.includes("scenario")) {
      const lost = families.filter((f) => !draft.filters.scenario?.some((s) => inFamily(s, f)));
      if (lost.length && !draft.notice?.match(/has no .* data for/))
        draft.notice = [draft.notice, `There is no ${lost.map((f) => `“${f}”`).join(" or ")} scenario for this data, so it shows ${scenarios(draft.filters.scenario)}.`].filter(Boolean).join(" ");
    }
    const series = (draft.filters.modelName?.length ?? 1) * (draft.filters.scenario?.length ?? 1);
    if (series > maxSeries && draft.assumed?.includes("modelName")) {
      const options = draft.filters.modelName!;
      delete draft.filters.modelName;
      draft.assumed = draft.assumed.filter((a) => a !== "modelName");
      return askFor("modelName", values(options, "modelName"), `That would be ${series} lines. `);
    }
    return run();
  }

  /** Validate and preview the draft; validation problems keep the draft and offer changes. */
  async function run(): Promise<Reply> {
    const draft = conversation.draft!;
    if (draft.lockedWorkspace) lockWorkspace(draft, draft.lockedWorkspace);
    // "All models with data" is worked out again for new data: the models that reported Brazil's
    // GDP are not all the models that report China's carbon price.
    const shown = conversation.kept?.filters;
    if (shown && draft.assumed?.includes("modelName") && (["variable", "region", "workspace_code"] as const).some((d) => shown[d]?.join() !== draft.filters[d]?.join())) {
      const models = await api.distinct("modelName", others("modelName"));
      const size = models.length * (draft.filters.region?.length ?? 1) * (draft.filters.scenario?.length ?? 1) * (draft.filters.variable?.length ?? 1);
      if (models.length && size <= Math.max(maxSeries, 40)) draft.filters.modelName = models;
    }
    let rows = await api.rows(draft.filters);
    // Models the user did not pick may report other units: keep, for each variable, the unit most
    // of them use. Two variables may differ in unit; they are listed together, never compared.
    const unitNotes: string[] = [];
    const reported = new Set(rows.map((r) => `${r.variable}\n${r.modelName}`));
    for (const variable of new Set(rows.map((r) => r.variable))) {
      const byUnit = new Map<string, Set<string>>();
      for (const r of rows) if (r.variable === variable) byUnit.set(r.unit, (byUnit.get(r.unit) ?? new Set()).add(r.modelName));
      if (byUnit.size < 2 || !draft.assumed?.includes("modelName")) continue;
      const [unit, models] = [...byUnit].sort((a, b) => b[1].size - a[1].size)[0];
      const dropped = [...new Set([...byUnit.values()].flatMap((m) => [...m]))].filter((m) => !models.has(m));
      rows = rows.filter((r) => r.variable !== variable || r.unit === unit);
      const one = dropped.length === 1;
      unitNotes.push(`${dropped.length} model${one ? " reports" : "s report"} ${draft.filters.variable!.length > 1 ? `${variable} in ` : ""}other units than ${unit} and ${one ? "is" : "are"} left out.`);
      note("units", `Models report ${byUnit.size} different units.`, `Kept ${unit}, used by most models; left out ${dropped.join(", ")}.`);
    }
    const unitNote = unitNotes.join(" ");
    // Name only the assumed models and scenarios that have rows left.
    for (const d of ["modelName", "scenario"] as const)
      if (draft.assumed?.includes(d) && rows.length)
        draft.filters[d] = draft.filters[d]!.filter((v) => rows.some((r) => r[d] === v));
    // A named region or model without rows is said, not silently missing from a comparison.
    for (const d of ["variable", "region", "modelName"] as const) {
      const lost = (draft.filters[d] ?? []).filter((v) => !rows.some((r) => r[d] === v));
      if (!rows.length || !lost.length || draft.assumed?.includes(d)) continue;
      draft.filters[d] = draft.filters[d]!.filter((v) => !lost.includes(v));
      draft.notice = [draft.notice, `${lost.join(", ")} has no data for this selection and is left out.`].filter(Boolean).join(" ");
    }
    // A model that reports only one of two variables is named, so a gap is not read as zero.
    const gaps = (draft.filters.variable?.length ?? 0) > 1
      ? draft.filters.variable!.flatMap((v) => {
          const without = (draft.filters.modelName ?? []).filter((m) => !reported.has(`${v}\n${m}`));
          return without.length ? [`${v} is not reported by ${without.join(", ")}.`] : [];
        })
      : [];
    let plan;
    try {
      plan = buildPlan(draft, rows);
    } catch (error) {
      // Years without data are not kept, or every later change would fail on them too.
      const published = [...new Set(rows.flatMap((r) => Object.keys(r.years).filter((y) => r.years[y] !== null)))].sort();
      if (draft.years.length && published.length && !published.some((y) => draft.years.includes(y))) {
        const asked = draft.years.length > 1 ? `${draft.years[0]}–${draft.years.at(-1)}` : draft.years[0];
        draft.years = draftBefore && draft.goal.startsWith(draftBefore.goal) && draftBefore.years.join() !== draft.years.join() ? draftBefore.years : [];
        return ask("review", `There are no published observations for ${asked}. This data covers ${published[0]} to ${published.at(-1)}; the requested year was not kept.`, refineOptions);
      }
      return ask("review", (error as Error).message, refineOptions);
    }
    const f = draft.filters;
    const span = plan.years.length > 1 ? `${plan.years[0]}–${plan.years.at(-1)}` : plan.years[0];
    // Explain each assumption once, not again on every follow-up.
    const notice = draft.notice;
    delete draft.notice;
    // One sentence for everything assumed, rather than one per dimension.
    const assumed = (draft.assumed ?? [])
      .filter((d) => !draft.explained?.includes(d))
      .map((d) =>
        d === "workspace_code"
          ? `the “${workspaces.find((w) => w.code === f.workspace_code?.[0])?.title}” study`
          : d === "region"
            ? `${f.region}`
            : d === "scenario" &&
                headlineScenarios(f.workspace_code?.[0], f.scenario ?? []).length ===
                  f.scenario?.length
              ? "the study's main scenarios"
              : `all ${dimensionLabels[d]}s with data`,
      );
    const notes = assumed.length ? [`Not named, so assumed: ${assumed.join(", ")}.`] : [];
    draft.explained = [...(draft.assumed ?? [])];
    if (JSON.stringify(conversation.kept?.filters) !== JSON.stringify(f) || conversation.kept?.years.join() !== draft.years.join())
      conversation.previous = conversation.kept;
    conversation.kept = structuredClone(draft);
    conversation.subject = undefined;
    const question = text || draft.goal.split("\n")[0];
    const answer = insight(question, plan, draft.years);
    const reply = ask(
      "review",
      [
        notComputed(question, f.variable ?? []),
        answer?.text,
        `${both(f.variable)} in ${list(f.region, "region")}, ${span}: ${plan.rows.length} series from ${list(f.modelName, "model")} and ${scenarios(f.scenario)}.`,
        notice,
        ...notes,
        unitNote,
        ...gaps,
        new Set(plan.rows.map((r) => r.unit)).size > 1 ? "The variables have different units, so compare each only with itself." : "",
        later ? `To continue, ask “${later.replace(/[?.!\s]*$/, "")} for this?”` : "",
        "Type a change, such as a model, scenario or “2030 to 2050”.",
      ]
        .filter(Boolean)
        .join(" "),
      refineOptions,
      // Typing a change is the main path; three shortcuts, the rest behind "Other…".
      { featured: 3 },
    );
    return {
      ...reply,
      kind: "result",
      ...(answer?.facts.length ? { facts: answer.facts } : {}),
      plan,
      url: "https://iamparis.eu/analysis",
      // GraphMaker groups lines by scenario and model: two variables would be merged there.
      actions: f.variable!.length > 1 ? undefined : [
        {
          type: "chart.apply",
          label: chart ? "Apply to my chart" : "Open in GraphMaker",
          patch: planPatch(plan),
        },
      ],
    };
  }

  /**
   * Studies a query may move to for a region it lacks: the current one, the general ones, then the
   * rest. A project's case study added from the catalogue (EU-CHINA BRIDGE's "Baseline",
   * TRANSIENCE's) only when the message names its project: like any specialised study, it is
   * used only when asked for.
   */
  function studiesToTry(current: string) {
    const named = projectScope(conversation.draft?.goal ?? "")?.codes ?? [];
    return workspaceSearchOrder(conversation.draft, [
      current,
      "world-headed",
      "eu-headed",
      ...workspaces.filter((w) => !w.added || named.includes(w.code)).map((w) => w.code),
    ]);
  }

  /**
   * Move the query to a study that has the region for the same variable, preferring the general
   * "headed" studies, and say so. Models and scenarios are resolved again in the new study. The
   * same region under another code ("India" and IND) in the current study is used first, silently.
   */
  async function moveToStudyWith(region: string, years: string[], place?: Place): Promise<Reply | undefined> {
    const draft = conversation.draft!;
    const current = draft.filters.workspace_code![0];
    const order = studiesToTry(current);
    const name = (r: string) => (regionName(r) ?? r).toLowerCase();
    const found = await Promise.all(
      order.map(async (code) => {
        const regions = await api
          .distinct("region", { workspace_code: [code], variable: draft.filters.variable })
          .catch(noneUnlessDown);
        return place ? codesOf(place, regions)[0] : regions.find((r) => r === region || name(r) === name(region));
      }),
    );
    const index = found.findIndex(Boolean);
    if (index < 0) return undefined;
    const [code, twin] = [order[index], found[index]!];
    note(
      "study",
      `${regionName(region) ?? region} has no data for this variable in the current selection.`,
      code === current
        ? `The same region is published here as ${twin}.`
        : `Moved to the first study that has it, general studies first: ${code}.`,
      code,
    );
    if (code === current) {
      draft.filters.region = [twin];
      if (years.length) draft.years = years;
      await prune();
      return resolve();
    }
    const title = (c: string) => workspaces.find((w) => w.code === c)?.title;
    const known = (await api.distinct("region", { workspace_code: [current] })).some((r) => name(r) === name(region));
    conversation.draft = {
      filters: { workspace_code: [code], variable: draft.filters.variable, region: [twin] },
      years: years.length ? years : draft.years,
      goal: draft.goal,
      notice: `${regionName(region) ?? region} ${known ? `has no ${both(draft.filters.variable)} data in` : "is not in"} “${title(current)}”, so this uses “${title(code)}”.`,
    };
    return resolve();
  }

  /**
   * A region named outright that no study has for this variable ("greenhouse gas emissions for
   * Greece"): rather than show another region, offer the variables of the same family that do
   * have data for it (Emissions|CO2 for Greece), in the first study that has the region, general
   * studies first. Nothing is offered when the region has none of them.
   */
  async function relatedVariablesFor(region: Option): Promise<Reply | undefined> {
    const draft = conversation.draft!;
    const wanted = draft.filters.variable?.[0];
    if (!wanted) return undefined;
    const family = wanted.split("|")[0];
    const name = (r: string) => (regionName(r) ?? r).toLowerCase();
    const order = studiesToTry(draft.filters.workspace_code![0]);
    for (const code of order) {
      const regions = await api
        .distinct("region", { workspace_code: [code] })
        .catch(noneUnlessDown);
      const twin = regions.find((r) => r === region.id || name(r) === name(region.id));
      if (!twin) continue;
      const variables = (
        await api
          .distinct("variable", { workspace_code: [code], region: [twin] })
          .catch(noneUnlessDown)
      ).filter((v) => v.split("|")[0] === family);
      if (!variables.length) continue;
      const place = regionName(region.id) ?? region.id;
      note(
        "variable",
        `No study has ${wanted} for ${place}.`,
        `Offering the ${family} variables that ${code} has for ${twin}, rather than showing another region.`,
        code,
      );
      conversation.draft = {
        filters: { workspace_code: [code], region: [twin] },
        years: draft.years,
        goal: draft.goal,
        assumed: code === draft.filters.workspace_code![0] ? draft.assumed : ["workspace_code"],
      };
      return askFor(
        "variable",
        values(variables, "variable"),
        `No study searched by default has ${wanted} data for ${place}, but these ${family} variables do. `,
      );
    }
    return undefined;
  }

  /**
   * Apply a typed change to the current draft in one classifier request: whether it is a change at
   * all, and which value of each dimension is now wanted. Returns nothing for a new request.
   */
  /** A complete query: something "remove GCAM" or "what unit is this?" can be about. */
  const complete = (draft = conversation.draft) =>
    Boolean(draft?.filters.workspace_code?.length && seriesDimensions.every((d) => draft.filters[d]?.length));
  const describeQuery = (f: Filters) =>
    `${both(f.variable)} in ${list(f.region?.map((r) => regionName(r) ?? r), "region")}`;
  /** Go back to the last query that gave a result, ready for a typed change. */
  function restore() {
    conversation.draft = structuredClone(conversation.kept);
    conversation.brief = undefined;
    conversation.finder = undefined;
    conversation.pending = { token: randomUUID(), kind: "review", options: refineOptions };
  }

  /** "Remove GCAM", "only e3me", "both scenarios": decided by wording, never by the classifier. */
  async function applyEdit(request: string): Promise<Reply | undefined> {
    const draft = conversation.draft!;
    if (!complete()) return undefined;
    const within: Filters = { workspace_code: draft.filters.workspace_code, variable: draft.filters.variable };
    const available = Object.fromEntries(
      await Promise.all(listedDimensions.map(async (d) => [d, await api.distinct(d, within)] as const)),
    ) as Record<Listed, string[]>;
    const edit = parseEdit(request, draft.filters, available);
    // "Add wind", "remove solar", "wind and solar together": which variables are shown.
    if (!edit || (edit.kind === "remove" && edit.unknown && !Object.keys(edit.names).length)) {
      const shown = draft.filters.variable!;
      const years = requestedYears(request);
      const plain = withoutNames(request, available.modelName);
      const onlyVariables = plain.replace(/\s/g, "") === request.replace(/\b(19|20|21)\d\d\b/g, " ").replace(/\s/g, "");
      const known = onlyVariables ? await api.distinct("variable", { workspace_code: draft.filters.workspace_code }) : [];
      const change = onlyVariables ? variableEdit(plain, shown, known) : undefined;
      // "Add GDP" (MER or PPP?) asks for a full name instead of replacing what is shown.
      const unclear = change || /\b(scenarios?|models?|regions?|countr\w+|polic\w+|stud\w+|years?)\b/i.test(plain) || available.scenario.some((id) => mentionsOption({ id, label: scenarioLabel(id) ?? id }, plain))
        ? undefined : unmatchedAddition(plain, known);
      if (unclear)
        return ask("review", `“${unclear.name}” does not match one variable, so nothing was added. Use a full name, such as ${unclear.examples.map((v) => `“add ${v}”`).join(" or ")}. Your query is unchanged: ${describeQuery(draft.filters)}.`, refineOptions);
      if (change) {
        note("variable", `“${request}” changes which variables are shown.`, "A wording rule in code; the classifier was not asked.", change.variables[0]);
        const next = change.kind === "add" ? [...new Set([...shown, ...change.variables])]
          : change.kind === "remove" ? shown.filter((v) => !change.variables.includes(v)) : change.variables;
        const stay = (why: string) => ask("review", `${why} Your query is unchanged: ${describeQuery(draft.filters)}.`, refineOptions);
        if (!next.length) return stay(`${both(shown)} is the only variable shown, so it cannot be removed. Name another one to use instead.`);
        if (next.length > 6) return stay("At most 6 variables can be shown together.");
        const here = await api.distinct("variable", { workspace_code: draft.filters.workspace_code, region: draft.filters.region });
        const none = next.filter((v) => !here.includes(v));
        if (none.length) return stay(`This study has no ${both(none)} data for ${list(draft.filters.region?.map((r) => regionName(r) ?? r), "region")}.`);
        const named = draft.assumed?.includes("modelName") ? undefined : draft.filters.modelName;
        const covered = await Promise.all(next.map(async (v) =>
          (await api.distinct("modelName", { ...draft.filters, modelName: named, variable: [v] })).length > 0));
        if (covered.includes(false)) return stay(`There is no ${both(next.filter((_, k) => !covered[k]))} data for the models and scenarios shown.`);
        if (next.join() === shown.join()) draft.notice = `${both(change.variables)} ${change.variables.length > 1 ? "are" : "is"} already shown.`;
        draft.filters.variable = next;
        if (years.length) draft.years = years;
        draft.goal += `\nUser: ${request}`;
        return run();
      }
    }
    if (!edit) return undefined;
    note("change", `“${request}” changes the query on screen.`, "A wording rule in code; the classifier was not asked.");
    const unchanged = (why: string) => ask("review", `${why} Your query is unchanged: ${describeQuery(draft.filters)}.`, refineOptions);
    const say = (d: Listed, values: string[]) =>
      values.map((v) => (d === "region" ? regionName(v) : d === "scenario" ? scenarioLabel(v) : undefined) ?? v).join(", ");
    const next: Filters = structuredClone(draft.filters);
    const notes: string[] = [];
    const chosen: Listed[] = [];
    if (edit.kind === "remove") {
      if (edit.unknown) return unchanged(`“${edit.unknown}” is not one of the variables, models, scenarios or regions shown, so nothing was removed.`);
      for (const d of listedDimensions) {
        const drop = edit.names[d];
        if (!drop) continue;
        const shown = drop.filter((v) => next[d]!.includes(v));
        if (!shown.length) return unchanged(`${say(d, drop)} is not in this query, so there is nothing to remove.`);
        next[d] = next[d]!.filter((v) => !shown.includes(v));
        if (!next[d]!.length) return unchanged(`${say(d, shown)} is the only ${dimensionLabels[d]} shown, so it cannot be removed. Name another one to use instead.`);
        notes.push(`Removed ${say(d, shown)}.`);
        chosen.push(d);
      }
      if (!chosen.length) return unchanged("Say which model, scenario or region to remove.");
    } else if (edit.kind === "replace") {
      for (const d of listedDimensions) {
        if (!edit.from[d]) continue;
        if (!edit.from[d]!.some((v) => next[d]!.includes(v))) return unchanged(`${say(d, edit.from[d]!)} is not in this query.`);
        next[d] = [...new Set([...next[d]!.filter((v) => !edit.from[d]!.includes(v)), ...edit.to[d]!])];
        chosen.push(d);
      }
    } else if (edit.kind === "only") {
      for (const d of listedDimensions)
        if (edit.names[d]) {
          if (next[d]!.join() === edit.names[d]!.join()) notes.push(`${say(d, next[d]!)} was already the only ${dimensionLabels[d]} shown.`);
          next[d] = edit.names[d];
          chosen.push(d);
        }
    } else if (edit.dimension === "years") {
      draft.years = [];
    } else {
      const d = edit.dimension;
      const { [d]: now, ...rest } = next;
      const offered = await api.distinct(d, rest);
      if (edit.both) {
        const before = conversation.previous?.filters[d]?.filter((v) => offered.includes(v)) ?? [];
        const main = d === "scenario" ? headlineScenarios(next.workspace_code?.[0], offered) : [];
        next[d] = now!.length > 1 ? now : before.length === 2 ? before : main.length === 2 ? main : offered.length === 2 ? offered : now;
        if (next[d]!.length < 2) return unchanged(`Only ${say(d, now!)} is shown. Name the other ${dimensionLabels[d]} to add.`);
        if (now!.length > 1) notes.push(`${now!.length} ${dimensionLabels[d]}s are already shown.`);
      } else {
        const series = offered.length * listedDimensions.filter((x) => x !== d).reduce((n, x) => n * next[x]!.length, 1);
        // The table shows 40 series: a longer list is offered by name instead.
        if (series > 40 && offered.length > now!.length)
          return { ...unchanged(`${offered.length} ${dimensionLabels[d]}s have this data, too many to show at once. Name the ones you want, for example “add ${say(d, [offered.find((v) => !now!.includes(v))!])}”.`), facts: offered.slice(0, 40).map((v) => say(d, [v]) === v ? v : `${say(d, [v])} (${v})`) };
        if (offered.length === 1) notes.push(`${say(d, offered)} is the only ${dimensionLabels[d]} with this data.`);
        next[d] = offered;
      }
      chosen.push(d);
    }
    if (!(await api.distinct("modelName", next)).length) return unchanged("There is no data for that combination.");
    draft.filters = next;
    draft.assumed = draft.assumed?.filter((a) => !chosen.includes(a as Listed));
    const years = requestedYears(request);
    if (years.length) draft.years = years;
    draft.goal += `\nUser: ${request}`;
    draft.notice = notes.join(" ") || undefined;
    return run();
  }

  /** "What unit is this?", "what does this tell me?": about the result on screen, which stays. */
  async function aboutResult(): Promise<Reply | undefined> {
    const asked = questionAbout(text);
    if (!asked || (chart && (asked === "display" || asked === "summary"))) return undefined;
    const shown = conversation.messages.findLast((m) => m.reply?.plan)?.reply;
    if (!conversation.kept || !shown?.plan) return undefined;
    // "What is this?" after a model or definition is about that, not about older numbers.
    if (asked === "meaning" && !conversation.messages.at(-1)?.reply?.plan && conversation.messages.at(-1)?.reply?.title !== both(shown.plan.filters.variable) && !/variable|indicator/i.test(text)) return undefined;
    // "Who made it?" after a model was described is about the model.
    if (asked === "source" && /\bwho\b.*\b(?:it|this|that)\W*$/i.test(text) && conversation.subject && !conversation.messages.at(-1)?.reply?.plan) return undefined;
    if (asked === "undo") {
      if (!conversation.previous) return undefined;
      conversation.draft = structuredClone(conversation.previous);
      conversation.draft.notice = "Back to your previous query.";
      return run();
    }
    const { rows, filters, years, validatedAt } = shown.plan;
    if (!complete()) restore();
    const variable = both(filters.variable);
    const study = workspaces.find((w) => w.code === filters.workspace_code?.[0]);
    const kept = "Your data query is unchanged.";
    note("question", "A question about the result on screen.", "Answered from that result; the classifier was not asked.");
    const reply = (body: string, extra: Partial<Reply> = {}): Reply => ({ kind: "answer", title: variable, text: `${body} ${kept}`, source: "IAMPARIS results API", trace, ...extra });
    if (asked === "unit" && new Set(rows.map((r) => r.unit)).size > 1)
      return reply("The variables have different units.", { facts: filters.variable!.map((v) => `${v}: ${[...new Set(rows.filter((r) => r.variable === v).map((r) => r.unit))].join(", ")}`) });
    if (asked === "unit") return reply(`The values are in ${[...new Set(rows.map((r) => r.unit))].join(", ")}.`);
    if (asked === "meaning") {
      if (filters.variable!.length > 1)
        return reply(`${filters.variable!.length} variables are shown.`, { facts: filters.variable!.map((v) => `${v}: ${variableDescription(v) ?? "no definition"}`), source: "IAMC variable definitions (data/variables.json)" });
      const meaning = variableDescription(variable);
      return reply(meaning ? meaning.replace(/[^.!?]$/, "$&.") : `IAMPARIS has no definition for ${variable}.`, { source: "IAMC variable definitions (data/variables.json)" });
    }
    if (asked === "source")
      return reply(`These are published results of the study “${study?.title}” from ${list(filters.modelName, "model")}, read from the live IAMPARIS results API on ${validatedAt.slice(0, 10)}.`,
        { actions: study?.explorer_url ? [{ type: "navigate", label: "Open the study's graphs", path: sitePath(study.explorer_url) }] : undefined });
    if (asked === "summary") {
      const { workspace_code: _, ...series } = filters;
      const summary = describeChart({ filters: series, years: [Number(years[0]), Number(years.at(-1))] }, rows);
      return reply("What the published values show; nothing is interpolated.", { facts: summary.facts });
    }
    return reply("This chat shows results as a table and cannot draw a chart or make a CSV file yet. Under the table, “Data” downloads the values and “GraphMaker configuration” the settings for a chart, both as JSON.", { source: undefined });
  }

  async function refine(request: string): Promise<Reply | undefined> {
    const draft = conversation.draft;
    if (!draft?.filters.workspace_code?.length) return undefined;
    const edited = await applyEdit(request);
    if (edited) return edited;
    const unknown = unknownPlace(request, await modelWords(draft.filters.modelName));
    if (unknown)
      return ask(
        "review",
        `IAMPARIS has no region called “${unknown}”, so your query is unchanged. Try another region.`,
        refineOptions,
      );
    // "When does it peak?" about the query on screen changes nothing but, perhaps, the years.
    if (
      operationOf(request) &&
      (asksRankOnly(request) || /\b(it|this|that|they|these|those)\b/i.test(request)) &&
      // "How much of that is electricity?" asks for a part of it: another variable.
      !/\bof (?:it|this|that|these|those)\s+(?:is|are|was|will|comes?|goes)\b/i.test(request) &&
      draft.filters.variable && draft.filters.region && draft.filters.modelName && draft.filters.scenario &&
      !matchOption(knownRegions, request)
    ) {
      const years = requestedYears(request);
      if (years.length) draft.years = years;
      else if (needsRange(request) && draft.years.length === 1) draft.years = [];
      return run();
    }
    const noModel = unknownModel(request, [...(await modelWords(await api.distinct("modelName", { workspace_code: draft.filters.workspace_code }))), ...projectWords]);
    if (noModel) return ask("review", `IAMPARIS has no model called “${noModel}”, so your query is unchanged.`, refineOptions);
    const study: Filters = { workspace_code: draft.filters.workspace_code };
    const available = Object.fromEntries(
      await Promise.all(
        seriesDimensions.map(async (d) => [d, await api.distinct(d, study)] as const),
      ),
    ) as Record<SeriesDimension, string[]>;
    const current = draft.filters.variable?.[0];
    const variableOptions = values(available.variable);
    const named =
      matchOption(variableOptions, request) ?? curatedPick("variable", variableOptions, request);
    // "and wind", "installed capacity instead": decided by wording, so the classifier is not asked.
    const spoken = named ? undefined : everydayVariables(withoutNames(request, available.modelName), available.variable);
    const swapped = !named && !spoken?.full && current ? switchedVariable(available.variable, request, current) : undefined;
    // "Coal use" is a name of its own; a bare "coal" first changes part of what is shown.
    const plain = swapped ? undefined : spoken;
    const switched = swapped ?? plain?.variables[0];
    const questions = {
      request: {
        question: "Does the user change the current data query, or make a new unrelated request?",
        options: requestKinds,
      },
      ...Object.fromEntries(
        seriesDimensions.map((d) => [
          d,
          {
            // The current value is stated in the question, not the message, so the classifier
            // does not mistake it for what the user asks: "none" means keep it.
            question: `The current ${dimensionLabels[d]} is ${draft.filters[d]?.join(", ") ?? "not set"}. Which ${dimensionLabels[d]} does the user want now?${d === "variable" ? ' Narrowing words such as "only solar" select a more specific variable.' : ""} Choose none if the message does not change the ${dimensionLabels[d]}.`,
            options: values(available[d], d),
          },
        ]),
      ),
    } as Record<"request" | SeriesDimension, Question>;
    // With several variables on screen their joined words would name a third one: keep them all
    // unless the message names a variable.
    // "Now NDC instead", "same for India": nothing in it can name a variable, so it stays.
    const leftover = withoutNames(request, available.modelName).replace(/\b(?:current|existing|polic(?:y|ies)|ndcs?|pledges?|baseline|reference|no policy|net[ -]zero|scenarios?|models?|regions?|countr(?:y|ies)|now|and|or|then|ok|okay|only|just|instead|same|what|how|about|the|for|in|of|under|with|from|to|by|until|between|show|me|it|this|that|use|switch|change|please|again|too|also|add)\b/gi, " ");
    const keepAll = !named && !switched && Boolean(draft.filters.variable?.length) && (draft.filters.variable!.length > 1 || !/[\p{L}\p{N}]/u.test(leftover));
    if (switched || keepAll) delete (questions as Partial<typeof questions>).variable;
    const picks = await decide(questions, request, {
      request,
      region: request,
      modelName: request,
      scenario: request,
      // A variable named outright wins; otherwise narrowing words combine with the current
      // one: "only solar" on Secondary Energy|Electricity matches …|Electricity|Solar.
      variable: named
        ? request
        : `${request} ${draft.filters.variable?.join(" ").replace(/\|/g, " ") ?? ""}`,
    });
    if (keepAll) picks.variable = { unspecified: true };
    // "What about primary energy in India" after solar: the full name is all it says.
    const label = named && findPhrase(request, named.label);
    if (label && /^\s*(?:(?:and|now|then|ok|what about|how about|show|me|the|for|in|of|from|under|to|by)\b\s*)*[\s?.!,]*$/i.test(withoutNames(request.slice(0, label.start) + " " + request.slice(label.end), available.modelName)))
      picks.variable = { choice: named.id, unspecified: false, curated: true };
    if (switched) {
      picks.variable = { choice: switched, unspecified: false, curated: true };
      note(
        "variable",
        plain ? "The follow-up names a common quantity in plain words." : `The follow-up swaps part of ${current}.`,
        plain ? "Every word of it is understood; the classifier was not asked." : "Its new words and the rest of the current variable name this one exactly; the classifier was not asked.",
        switched,
      );
    }
    if (!picks.region.choice && mentions(request, "eu")) {
      const eu = defaultRegions.find((r) => r !== "World" && available.region.includes(r));
      if (eu) picks.region = { choice: eu, unspecified: false };
    }
    const several = namesSeveral(request, available.region, available.modelName);
    // "Now for the US": the place decides its code.
    if (several.place && !(picks.region.choice && isPlace(picks.region.choice, several.place))) {
      const codes = codesOf(several.place, available.region);
      if (codes.length) picks.region = { choice: codes[0], unspecified: false };
    }
    // "NDC and current policies": both, not only the first.
    const families = namedScenarios(request);
    const policies = families.length > 1
      ? [...new Set(families.flatMap((f) => scenarioFor(f, available.scenario, draft.filters.workspace_code?.[0]) ?? []))] : [];
    if (policies.length > 1) picks.scenario = { choice: policies[0], unspecified: false };
    const value = (d: SeriesDimension) =>
      d === "variable" && !picks[d].curated
        ? plainest(picks[d].choice!, available.variable, request)
        : picks[d].choice!;
    const years = requestedYears(request);
    const changes = seriesDimensions.filter(
      (d) => picks[d].choice && draft.filters[d]?.join() !== picks[d].choice,
    );
    const extend = /\b(add|also|include|compare|versus|vs|plus|as well)\b/i.test(request);
    // "Add China" publishes as China and CHN: take the code that has this data.
    if (changes.includes("region") && !several.places.length && !draft.lockedWorkspace) {
      const within: Filters = { ...study, variable: changes.includes("variable") ? [value("variable")] : draft.filters.variable };
      const place = (r: string) => (regionName(r) ?? r).toLowerCase();
      const same = (await api.distinct("region", within)).filter((r) => place(r) === place(picks.region.choice!));
      if (same.length) picks.region.choice = await bestCode(same, within);
    }
    // Adding a region this study lacks must not swap the others for another study's data.
    const cannotAdd = (region: string) =>
      ask("review", `This study has no ${both(before.filters.variable)} data for ${regionName(region) ?? region}, so it cannot be added and your query is unchanged.`, refineOptions);
    const before = structuredClone(draft);
    // A region this study lacks ("same for Germany" in the EU study) may exist in another one,
    // for the variable this message asks for ("how much energy does transport use in Germany?").
    if (picks.request.choice !== "new" && !changes.includes("region")) {
      const outside = !several.place ? matchOption(knownRegions, request)
        : codesOf(several.place, available.region).length ? undefined : { id: several.place.ids[0] };
      if (outside && !available.region.includes(outside.id)) {
        if (extend && !changes.includes("variable") && !several.places.length && draft.filters.region) return cannotAdd(outside.id);
        const beforeMove = structuredClone(draft);
        if (changes.includes("variable")) draft.filters.variable = [value("variable")];
        const moved = await moveToStudyWith(outside.id, years, several.place);
        if (moved) return moved;
        if (draft.lockedWorkspace) {
          conversation.draft = beforeMove;
          return ask(
            "review",
            "The named region has no data in the explicitly selected workspace. Your query is unchanged; change study explicitly or select another region.",
            refineOptions,
          );
        }
      }
    }
    // Nothing recognisable to change: treat it as a new request rather than asking what to change.
    // "Compare India and Japan" without a variable is about the variable on screen.
    const comparison = several.places.length + several.models.length > 0 && !named;
    if (!comparison && ((picks.request.choice === "new" && !elliptical(request)) || (!changes.length && !years.length))) return undefined;
    if (comparison) changes.splice(0, changes.length, ...changes.filter((d) => d !== "variable" || switched));
    // "Also show wind in China" adds both; a new topic with "compare" ("compare GDP in…") does not.
    const adds = /\b(add|also|include|plus|as well)\b/i.test(request);
    for (const d of changes) {
      draft.filters[d] =
        (d === "variable" ? adds : extend)
          ? [...new Set([...(draft.filters[d] ?? []), value(d)])]
          : [value(d)];
      draft.assumed = draft.assumed?.filter((a) => a !== d);
    }
    if (plain && (changes.includes("variable") || plain.variables.length > 1)) {
      draft.filters.variable = [...new Set([...(adds ? (before.filters.variable ?? []) : []), ...plain.variables])];
      draft.notice = [draft.notice, plain.note].filter(Boolean).join(" ") || undefined;
    }
    if (policies.length > 1) draft.filters.scenario = policies;
    // "Compare India and Japan": exactly those, whatever was shown before. "Add Spain and
    // Portugal" and "compare it with Spain and Portugal" keep what is shown.
    const joinsShown = adds || /\bcompare (?:(?:it|this|that|them) )?(?:with|to|against)\b/i.test(request);
    if (several.models.length) draft.filters.modelName = [...new Set([...(joinsShown ? (before.filters.modelName ?? []) : []), ...several.models])];
    if (several.places.length) {
      const within: Filters = { ...study, variable: draft.filters.variable };
      const here = await api.distinct("region", within);
      const codes = await Promise.all(several.places.map((p) => bestCode(p.ids.filter((id) => here.includes(id)), within)));
      const lost = several.places.filter((_, i) => !codes[i]);
      if (lost.length) {
        conversation.draft = before;
        return ask("review", `This study has no ${both(draft.filters.variable)} data for ${lost.map((p) => p.text).join(" or ")}, so your query is unchanged.`, refineOptions);
      }
      draft.filters.region = [...new Set([...(joinsShown ? (before.filters.region ?? []) : []), ...codes])];
    }
    if (years.length) draft.years = years;
    draft.goal += `\nUser: ${request}`;
    await prune();
    // A requested value without data keeps the previous query and says why, never a silent revert.
    const missing = changes.find(
      (d) =>
        !(d === "region" && several.places.length) &&
        !(d === "modelName" && several.models.length) &&
        !draft.filters[d]?.includes(picks[d].choice!),
    );
    if (missing) {
      const lost = picks[missing].choice!;
      if (missing === "region" && extend && !changes.includes("variable") && before.filters.region) {
        conversation.draft = before;
        return cannotAdd(lost);
      }
      if (missing === "region") {
        // Only the region moves: the rest of the change stays ("final energy in transport in
        // India" keeps the new variable when India is published as IND).
        const moving = structuredClone(before);
        for (const d of changes)
          if (d !== "region")
            moving.filters[d] =
              extend && d !== "variable"
                ? [...new Set([...(moving.filters[d] ?? []), value(d)])]
                : [value(d)];
        conversation.draft = moving;
        const moved = await moveToStudyWith(lost, years);
        if (moved) return moved;
      }
      conversation.draft = before;
      const study = workspaces.find((w) => w.code === before.filters.workspace_code?.[0])?.title;
      return ask(
        "review",
        `There is no ${missing === "variable" ? lost : both(before.filters.variable)} data ${missing === "region" ? `for ${regionName(lost) ?? lost}` : `for ${list((draft.filters.region ?? before.filters.region)?.map((r) => regionName(r) ?? r), "region")}${missing === "variable" ? "" : ` from ${missing === "scenario" ? (scenarioLabel(lost) ?? lost) : lost}`}`} in “${study}”, so your query is unchanged. Try another ${missing === "variable" ? "variable or region" : `${dimensionLabels[missing]} or variable`}.`,
        refineOptions,
      );
    }
    return resolve();
  }

  async function execute(
    kind: Pending["kind"],
    selected: string,
    dimension?: Dimension,
    compare = false,
    facet?: FacetKey,
  ): Promise<Reply> {
    const request = conversation.pending?.request || text;
    if (kind === "studies") return studies.choose(selected, facet);
    if (kind === "apps") return apps.choose(selected);
    if (kind === "route") {
      if (selected === "apps") return (await apps.start(request))!;
      conversation.finder = undefined;
      if (selected === "studies") return studies.start(request);
      conversation.brief = undefined;
      if (selected === "analysis") {
        conversation.draft = {
          // Stay in the study the user is already charting.
          filters: chart ? { workspace_code: [chart.workspace!] } : {},
          years: requestedYears(request),
          goal: request || "Help me build an analysis",
        };
        const named = explicitWorkspace(request, workspaceOptions);
        if (named?.option) lockWorkspace(conversation.draft, named.option.id);
        return resolve();
      }
      conversation.draft = undefined;
      if (selected === "chart") {
        const { action } = await decide(
          {
            action: {
              question: "What does the user want to do with the chart they are viewing?",
              options: chartOptions,
            },
          },
          request,
        );
        const next = action.choice ?? guessChartAction(request) ?? (chart ? "modify" : undefined);
        if (next) return execute("chart", next);
        return ask("chart", "What would you like to do with your chart?", chartOptions);
      }
      if (selected === "model") {
        const options = modelOptions(await registry());
        const { model } = await decide(
          { model: { question: "Which model does the user ask about?", options } },
          request,
        );
        const picked = options.find((o) => o.id === model.choice);
        if (picked && mentionsOption(picked, request)) return execute("model", picked.id);
        return ask("model", "Which model do you mean?", rankOptions(options, request), {
          featured,
        });
      }
      const navigation = selected === "navigation";
      const options = navigation ? linkOptions : answerOptions;
      // A page named by one of its short catalogue phrases ("model catalogue") is taken as said:
      // the classifier is swayed by a shared word ("catalogue" in "Policy Catalogue").
      const phrase = navigation ? matchOption(linkPhraseOptions, request) : undefined;
      if (phrase) {
        const link = linkOptions.find((o) => o.id === phrase.id.split("#")[0])!;
        trace.push({
          subject: subjects.target,
          question: "Which IAMPARIS destination directly satisfies this navigation request?",
          options: [link],
          choice: link.id,
          probabilities: {},
          ms: 0,
          source: "match",
          outcome: "accepted",
          reason: `Named in the message: “${phrase.label}”, a phrase of this page in data/links.json, so the classifier was not asked.`,
          state: request,
        });
        return execute("navigation", link.id);
      }
      const { target } = await decide(
        {
          target: {
            question: navigation
              ? "Which IAMPARIS destination directly satisfies this navigation request?"
              : "Which curated definition directly answers the user's question? Choose none if no definition answers it.",
            options,
          },
        },
        request,
      );
      // A definition is returned only when the question names its term.
      const grounded =
        target.choice &&
        (navigation ||
          mentionsOption(
            options.find((o) => o.id === target.choice)!,
            request,
          ));
      if (grounded) return execute(navigation ? "navigation" : "answer", target.choice!);
      return ask(
        navigation ? "navigation" : "answer",
        navigation ? "Which page are you looking for?" : "Which topic do you mean?",
        rankOptions(options, request),
        { featured },
      );
    }
    if (kind === "navigation") {
      const link = links.find((l) => l.id === selected)!;
      conversation.pending = undefined;
      return {
        kind: "navigation",
        title: link.title,
        text: link.fallback_instruction || `Open the “${link.title}” page on IAMPARIS.`,
        url: link.url,
        source: "IAMPARIS curated link catalogue",
        actions: [{ type: "navigate", label: "Go to page", path: sitePath(link.url) }],
        trace,
      };
    }
    if (kind === "model") {
      const model = (await registry()).find((m) => m.id === selected);
      if (!model) throw new Error("That model is no longer in the registry.");
      return profile(model, modelFacet(request));
    }
    if (kind === "answer") {
      const term = terms[Number(selected.replace("term", ""))];
      conversation.pending = undefined;
      return {
        kind: "answer",
        title: term.term,
        text: term.definition,
        source: term.source,
        trace,
      };
    }
    if (kind === "chart") {
      if (!chart) throw new Error("Open a chart in Analysis first, then ask again.");
      const named = explicitWorkspace(request, workspaceOptions)?.option;
      if (named && named.id !== chart.workspace)
        throw new Error("The open chart uses another workspace. Open a chart in the explicitly requested workspace first.");
      if (selected === "describe") {
        conversation.pending = undefined;
        const summary = describeChart(chart, await api.rows(chartFilters(chart)));
        return {
          kind: "insight",
          title: chart.title,
          text: summary.text,
          facts: summary.facts,
          source: "IAMPARIS results API",
          trace,
        };
      }
      if (selected === "type") {
        conversation.pending = undefined;
        const asked = request.toLowerCase();
        const type = /\bbar/.test(asked)
          ? "bar"
          : /\bline/.test(asked)
            ? "line"
            : chart.visualizationType === "bar"
              ? "line"
              : "bar";
        return {
          kind: "answer",
          text: `Your chart can be shown as a ${type} chart with the same filters.`,
          actions: [
            {
              type: "chart.apply",
              label: `Show as ${type} chart`,
              patch: { visualizationType: type },
            },
          ],
          trace,
        };
      }
      if (selected === "modify") {
        conversation.draft = draftFromChart(chart, request);
        return (
          (await refine(request)) ??
          ask("review", "What would you like to change in your chart?", refineOptions)
        );
      }
    }
    if (kind === "dimension" && dimension) {
      const draft = conversation.draft!;
      if (dimension === "workspace_code") {
        if (draft.filters.workspace_code?.[0] !== selected) {
          draft.filters = {};
          draft.assumed = [];
        }
      } else {
        const available = await api.distinct(dimension, others(dimension));
        if (!available.includes(selected))
          throw new Error(
            "That option is no longer available. Change another filter and try again.",
          );
      }
      if (dimension === "workspace_code") lockWorkspace(draft, selected);
      draft.filters[dimension] =
        compare && dimension === "scenario"
          ? [...new Set([...(draft.filters.scenario ?? []), selected])]
          : [selected];
      draft.assumed = draft.assumed?.filter((a) => a !== dimension);
      draft.goal += `\nUser selected ${dimensionLabels[dimension]}: ${selected}`;
      await prune();
      return resolve();
    }
    if (kind === "review") {
      const draft = conversation.draft!;
      if (selected === "years") {
        draft.years = [];
        return run();
      }
      if (selected === "compare") {
        const options = (await api.distinct("scenario", others("scenario"))).filter(
          (v) => !draft.filters.scenario?.includes(v),
        );
        if (!options.length)
          return ask(
            "review",
            "No other scenario is available for this variable, region and model.",
            refineOptions,
          );
        return ask("dimension", "Which scenario should I add?", values(options), {
          dimension: "scenario",
          compare: true,
          featured,
        });
      }
      if (selected.startsWith("edit:")) {
        const d = selected.slice(5) as Dimension;
        if (d === "workspace_code") return askFor(d, workspaceOptions);
        delete draft.filters[d];
        draft.assumed = draft.assumed?.filter((a) => a !== d);
        return askFor(d, values(await api.distinct(d, draft.filters), d));
      }
    }
    throw new Error("Choose one of the current options.");
  }

  /** A region, a year or a request for numbers: the message asks for data, not a page. */
  const asksForData = () =>
    requestedYears(text).length > 0 ||
    Boolean(matchOption(knownRegions, text)) ||
    // "South Korea" is a place even where no region's label says it.
    namedPlaces(text, knownRegions.map((r) => r.id)).length > 0 ||
    /\b(world|global|worldwide|eu|europe)\b/i.test(text) ||
    /^\s*(show|plot|chart|graph|compare|display|give me)\b|\b(how (much|many)|trend)\b/i.test(text);

  /**
   * "What's an NDC?" or "is that a forecast?" in the middle of an analysis, a study search or a
   * tool search: the definition, with everything else kept, so the next message can carry on.
   */
  function definitionAside(): Reply | undefined {
    if (!asksDefinition.test(text) || asksForData() || asksContents.test(text)) return undefined;
    const term = matchOption(answerOptions, text);
    if (!term || !mentionsOption(term, text)) return undefined;
    const entry = terms[Number(term.id.replace("term", ""))];
    trace.push({
      subject: subjects.answer,
      question: "Which curated definition does the question name?",
      options: [term],
      choice: term.id,
      probabilities: {},
      ms: 0,
      source: "match",
      outcome: "accepted",
      reason:
        "A definition question naming a glossary term, asked mid-conversation: answered without dropping what the user was doing.",
      state: text,
    });
    const kept = conversation.draft
      ? "Your data query is unchanged; type a change to carry on with it."
      : conversation.brief
        ? "Your study search is unchanged; type a change to carry on with it."
        : conversation.finder
          ? "Your tool search is unchanged; type a change to carry on with it."
          : "";
    return {
      kind: "answer",
      title: entry.term,
      text: [entry.definition, kept].filter(Boolean).join(" "),
      source: entry.source,
      trace,
    };
  }

  /**
   * "What scenarios are in this study?": the values a study has data for, from the results API.
   * The study is the one named, else the one being charted or queried. Nothing else changes.
   */
  async function studyContents(): Promise<Reply | undefined> {
    if (!asksContents.test(text) || /\b(site|platform|iam ?paris|website)\b/i.test(text))
      return undefined;
    // Explicitly qualified catalogue requests must not lose the named filters by taking
    // this unfiltered shortcut. Their full intent resolution is a separate concern.
    if (explicit && !unfilteredWorkspaceContents(explicit.body)) return undefined;
    // Do not turn a referential, filtered follow-up into the entire workspace catalogue.
    if (conversation.draft?.lockedWorkspace && !explicit &&
        /\b(?:same|current|this|that)\s+(?:scenario|model|region|variable|year)\b/i.test(text))
      return ask(
        "review",
        "The filtered catalogue follow-up is not yet resolved. Your workspace is unchanged. Choose the exact data scope to continue.",
        refineOptions,
      );
    const named = explicit?.option ??
      curatedPick("workspace_code", workspaceOptions, text) ?? matchOption(workspaceOptions, text) ??
      // "Which countries are in study-3?": a study by its code.
      workspaceOptions.find((o) => findPhrase(text, o.id));
    const refers =
      /\b(this|that|the|current|my) (study|workspace|query|chart|analysis)\b|\b(in|for) (this|it|there)\b|\b(available|included)\b|\bare there\b|\b(has|have|include|includes|cover|covers)\b/i.test(
        text,
      );
    const study =
      explicit?.option?.id ??
      named?.id ??
      (refers ? (conversation.draft?.filters.workspace_code?.[0] ?? chart?.workspace) : undefined);
    if (!study) return undefined;
    const noun = /\b(scenarios|models|regions|countries|variables|indicators)\b/i
      .exec(text)![1]
      .toLowerCase();
    const d = contentDimensions[noun];
    const found = await api.distinct(d, { workspace_code: [study] });
    if (explicit?.option) {
      // A new explicit workspace request establishes its own context, not a stale draft.
      conversation.draft = { filters: {}, years: [], goal: text };
      lockWorkspace(conversation.draft, study);
      conversation.pending = undefined;
      conversation.brief = undefined;
      conversation.finder = undefined;
    }
    const title = workspaces.find((w) => w.code === study)?.title ?? study;
    const shownAs = (value: string) => {
      const detail =
        d === "scenario" ? scenarioLabel(value) : d === "region" ? regionName(value) : undefined;
      return detail && detail !== value ? `${detail} (${value})` : value;
    };
    const listed = found.map(shownAs);
    note(
      "study",
      `Listing the ${dimensionLabels[d]}s with data in “${title}”.`,
      named
        ? "The message names the study."
        : "The study of the current query; the classifier was not asked.",
      study,
    );
    const link = workspaces.find((w) => w.code === study)?.explorer_url;
    return {
      kind: "answer",
      title: `${noun[0].toUpperCase()}${noun.slice(1)} in “${title}”`,
      text: [
        `“${title}” has data for ${found.length} ${dimensionLabels[d]}${found.length === 1 ? "" : "s"}${found.length > 40 ? "; the first 40 are listed" : ""}.`,
        explicit?.option ? `Selected workspace: ${study}.` :
          conversation.draft ? "Your data query is unchanged; name one of these to use it." : "",
      ]
        .filter(Boolean)
        .join(" "),
      facts: listed.slice(0, 40),
      ...(explicit?.option ? { filters: { workspace_code: [study] } } : {}),
      source: "IAMPARIS results API",
      actions: link
        ? [{ type: "navigate", label: "Open the study's graphs", path: sitePath(link) }]
        : undefined,
      trace,
    };
  }

  /** A subject of the data, so an unclear variable is worth asking about. */
  const namesTopic = () =>
    /\b(emissions?|co2|carbon|ghg|greenhouse|methane|energy|electric\w*|power|capacity|solar|wind|nuclear|coal|oil|gas|hydrogen|biomass|renewables?|gdp|population|prices?|costs?|invest\w*|demand|consumption|production|supply|transport\w*|buildings?|industr\w*|land|forests?|agricultur\w*|temperature|warming|cars?|vehicles?|steel|cement|water|employment|trade)\b/i.test(text);

  /**
   * Anything that is not a change to the query on screen. The query is kept: after a page or a
   * definition it is still there, and a message nothing here understands leaves it as it was.
   */
  async function newRequest(): Promise<Reply> {
    const reply = await startRequest();
    if (!conversation.kept || explicit) return reply;
    if (["answer", "navigation", "insight"].includes(reply.kind) && !conversation.draft) {
      restore();
      return reply;
    }
    const pending = conversation.pending;
    const lost = reply.kind === "ask" && (pending?.kind === "route" || pending?.kind === "answer" || (pending?.dimension === "variable" && !namesTopic() && !conversation.draft?.filters.region));
    if (!lost || describesUser.test(text)) return reply;
    restore();
    return ask(
      "review",
      `I could not read that as a change to your query or as a question I can answer. Your query is unchanged: ${describeQuery(conversation.draft!.filters)}. Try “only 2050”, “add China” or “remove GCAM”, or ask for other data.`,
      refineOptions,
    );
  }

  async function startRequest(): Promise<Reply> {
    // An unresolved referential edit must not silently become a new default-workspace request.
    if (!explicit && conversation.draft?.lockedWorkspace &&
        /^\s*(?:and|same|what about|how about|only|just)\b/i.test(text))
      return ask(
        "review",
        "I could not resolve that follow-up in the explicitly selected workspace. Your workspace is unchanged; clarify the change or name a new workspace.",
        refineOptions,
      );
    conversation.pending = undefined;
    conversation.draft = undefined;
    conversation.brief = undefined;
    conversation.finder = undefined;
    // With a chart open, "this chart" or a chart type is about that chart: no classifier needed.
    if (chart && aboutOpenChart.test(text)) return execute("route", "chart");
    // A page named by a curated phrase ("upload my results", "model documentation"), unless the
    // message also names a place, a year or numbers.
    const page = asksForData() && !pageRequest.test(text) ? undefined : curatedPage(text);
    const curated = page ? linkOptions.find((option) => option.id === page) : undefined;
    if (curated) {
      trace.push({
        subject: subjects.target,
        question: "Which IAMPARIS page does the message name?",
        options: [curated],
        choice: curated.id,
        probabilities: {},
        ms: 0,
        source: "match",
        outcome: "accepted",
        reason: "Named by a curated phrase in data/curation.json, so the classifier was not asked.",
        state: text,
      });
      return execute("navigation", curated.id);
    }
    // A tool named from the Application Library, or a word for tools, is a tool search. When
    // the message gives nothing to search by, it is read as any other request below.
    let noSuchTool = false;
    if (apps.wanted(text) && !mentionsStudies.test(text)) {
      const at = trace.length;
      const found = await apps.start(text, "pass");
      if (found) {
        note(
          "task",
          "The message names a tool or asks for one.",
          "The Application Library is searched. A wording rule in code; the classifier was not asked.",
          "apps",
        );
        // The task was decided before the search it led to.
        trace.splice(at, 0, trace.pop()!);
        return found;
      }
      // "Where is the GraphMaker tool?": nothing in the library, so not a tool search.
      noSuchTool = true;
      note(
        "task",
        "The message asks for a tool, but no word of it is in the Application Library.",
        "Read as any other request; the tool search is offered only if nothing else fits.",
      );
    }
    // The library named with nothing to search it for: the page itself.
    if (libraryLink && asksForLibrary.test(text) && !noSuchTool)
      return execute("navigation", libraryLink.id);
    // Someone describing themselves, or asking which studies matter, wants studies picked.
    if (describesUser.test(text) || asksForStudies.test(text)) {
      note(
        "task",
        describesUser.test(text)
          ? "The message describes who the user is."
          : "The message asks which studies are relevant.",
        "Studies are picked for them. A wording rule in code; the classifier was not asked.",
        "studies",
      );
      return studies.start(text);
    }
    // "Help me find something about steel": the studies tagged with that topic or sector.
    if (
      /\b(something|anything|information|info|resources?|material|work|research)\s+(about|on|related to|regarding)\b/i.test(
        text,
      ) &&
      !asksForData() &&
      (namedFacets("tag", text).length || namedFacets("sector", text).length)
    ) {
      note(
        "task",
        "The message asks for material on a topic the Results page can filter by.",
        "Studies are picked for that topic. A wording rule in code; the classifier was not asked.",
        "studies",
      );
      return studies.start(text);
    }
    // Kept for questions the registry patterns above do not cover.
    // "Who developed it?" right after a model profile is about that model.
    if (
      conversation.subject?.kind === "model" &&
      /\b(it|its|this model|that model|they)\b/i.test(text)
    ) {
      const model = (await registry()).find((m) => m.id === conversation.subject!.id);
      if (model) return profile(model, modelFacet(text));
    }
    // A named model with "tell me about" or "who developed" is a model question.
    if (asksAboutModel.test(text) && !asksForData()) {
      const named = modelByName(await registry(), text);
      if (named) return execute("model", named.id);
    }
    // A project named outright: "which studies does TRANSIENCE have?" lists them; "an analysis
    // for TRANSIENCE" or "IAM COMPACT results for CO2" asks for data from its studies only.
    const scope = explicit?.option || asksForPage.test(text) ? undefined : projectScope(text);
    if (scope && mentionsStudies.test(text) && !asksForNumbers.test(text)) {
      note(
        "task",
        `The message asks about the studies of ${scope.names}.`,
        "The project's studies are listed. A wording rule in code; the classifier was not asked.",
        "studies",
      );
      return studies.start(text);
    }
    if (scope && (asksForResults.test(text) || dataWords.test(text.toLowerCase()))) {
      note(
        "task",
        `The message names ${scope.names} and asks for its results.`,
        "A data request limited to the project's studies. A wording rule in code; the classifier was not asked.",
        "analysis",
      );
      conversation.draft = {
        filters: {},
        years: requestedYears(text),
        goal: text,
        assumed: [],
      };
      return resolve();
    }
    // "What is an integrated assessment model?": the glossary term named outright.
    const definition = definitionAside();
    if (definition) return definition;
    // A study or data story named outright opens its page, unless the message asks for numbers
    // from it ("net zero CO2 emissions in the EU in the net zero study").
    const named = asksForData() && !pageRequest.test(text) ? undefined : namedPage(text);
    if (named) return execute("navigation", named.id);
    // The study rides along with the route so an analysis can start without a second request.
    const picks = await decide(
      {
        route: {
          question:
            "Which supported IAMPARIS task is the user requesting? Choose none for greetings or unrelated questions.",
          options: noSuchTool ? availableRoutes.filter((r) => r.id !== "apps") : availableRoutes,
        },
        study: { question: dimensionQuestions.workspace_code, options: workspaceOptions },
      },
      text,
    );
    const guess = picks.route.choice ? undefined : guessRoute(text, Boolean(chart));
    let route = picks.route.choice ?? (noSuchTool && guess === "apps" ? undefined : guess);
    // "Brazil wind energy" names a place and a topic but no tool: it asks for data.
    if (route === "apps" && !apps.wanted(text) && asksForData() && namesTopic()) {
      note("task", "The message names a place and a topic, and no tool.", "Read as a data request rather than a tool search.", "analysis");
      route = "analysis";
    }
    // "What is the carbon price in Europe in 2030?" wants the number, not the definition.
    if (route === "answer" && asksForData()) {
      const options = (await api.distinct("variable", { workspace_code: [defaultStudy(text)] })).map((v) => ({ id: v, label: v }));
      const variable = curatedPick("variable", options, text) ?? matchOption(options, text);
      if (variable) {
        note("task", "The question names a variable and a place or year.", "Its data is shown rather than a definition.", "analysis");
        route = "analysis";
      }
    }
    // Still unclear: a page from the site's catalogue ("post Glasgow results") before the menu.
    if (!route) {
      const { target } = await decide(
        {
          target: {
            question: "Which IAMPARIS page does the user ask for? Choose none if no page fits.",
            options: linkOptions,
          },
        },
        text,
      );
      const link = linkOptions.find((o) => o.id === target.choice);
      if (link && mentionsOption(link, text)) return execute("navigation", link.id);
    }
    if (route === "analysis") {
      // Without a confident study pick, stay in the charted study or use a general one.
      const study = picks.study.choice ?? chart?.workspace ?? defaultStudy(text);
      const compared = conversation.subject?.kind === "models" && (elliptical(text) || /\b(them|both|they|these|those)\b/i.test(text));
      const comparedModels = compared ? conversation.subject!.id : undefined;
      conversation.draft = {
        filters: { workspace_code: [study] },
        years: requestedYears(text),
        // "For primary energy in India" after two models were compared is about those two.
        goal: comparedModels ? `Compare ${comparedModels} ${text}` : text,
        assumed: picks.study.choice || chart ? [] : ["workspace_code"],
      };
      if (explicit?.option) lockWorkspace(conversation.draft, explicit.option.id);
      // "Any data for Greece?", then "show me the CO2 emissions": still about Greece.
      const before = explicit || chart || picks.study.choice ? undefined : lastAvailability(conversation);
      if (before?.region && !namedPlaces(text, [...knownRegions.map((r) => r.id), "EU", "World"]).length && !unknownPlace(text, await modelWords())) {
        conversation.draft.filters = { workspace_code: before.workspace_code ?? [study], region: before.region };
        conversation.draft.notice = `No region was named, so this keeps ${before.region.map((r) => regionName(r) ?? r).join(", ")} from your last question.`;
      }
      // "And gas?" when no variable was settled yet: the place and years asked about still hold.
      const open = elliptical(text) && !explicit && !chart && !before?.region ? (draftBefore ?? conversation.kept) : undefined;
      if (open?.filters.region && !namedPlaces(text, [...knownRegions.map((r) => r.id), "EU", "World"]).length) {
        conversation.draft.filters = { workspace_code: open.filters.workspace_code, region: open.filters.region };
        if (open.lockedWorkspace) conversation.draft.lockedWorkspace = open.lockedWorkspace;
        if (!conversation.draft.years.length) conversation.draft.years = open.years;
        conversation.draft.notice = `No region was named, so this keeps ${open.filters.region.map((r) => regionName(r) ?? r).join(", ")}.`;
      }
      if (conversation.draft.assumed?.includes("workspace_code") && conversation.draft.filters.workspace_code?.[0] === study) {
        const asked = await askStudyForModel(conversation.draft);
        if (asked) return asked;
      }
      return resolve();
    }
    if (route && !picks.route.choice)
      note(
        "task",
        "No confident classifier pick for the task.",
        "Keyword rules in code chose it.",
        route,
      );
    if (route) return execute("route", route);
    // Nothing else fits a request for a tool: say the library has none, and offer its topics.
    if (noSuchTool) return execute("route", "apps");
    return ask(
      "route",
      chart
        ? "I can work with your current chart, show IAMPARIS data, find a page or a tool, explain a concept, or pick studies for you."
        : "I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.",
      availableRoutes,
    );
  }

  async function respond(): Promise<Reply> {
    try {
      if (
        /^(cancel|stop|reset|start over)$/i.test(text) ||
        ("option" in input &&
          input.option === "cancel" &&
          input.token === conversation.pending?.token)
      ) {
        conversation.draft = undefined;
        conversation.brief = undefined;
        conversation.finder = undefined;
        conversation.pending = undefined;
        conversation.kept = undefined;
        conversation.previous = undefined;
        conversation.subject = undefined;
        return {
          kind: "help",
          text: "Cancelled. You can ask for data, find a page or a tool, ask about a concept, or have studies picked for you.",
          trace,
        };
      }
      if ("option" in input) {
        const pending = conversation.pending;
        if (
          !pending ||
          pending.token !== input.token ||
          !pending.options.some((o) => o.id === input.option)
        )
          return {
            kind: "error",
            text: "That button has expired. Use the choices on the newest reply.",
            trace,
          };
        trace.push({
          subject: subjectOfPending(pending),
          question: "The user clicked one of the offered options.",
          options: pending.options.filter((o) => o.id === input.option),
          choice: input.option,
          probabilities: {},
          ms: 0,
          source: "user",
          outcome: "accepted",
        });
        return await execute(
          pending.kind,
          input.option,
          pending.dimension,
          pending.compare,
          pending.facet,
        );
      }
      // Typed or suggested commands that name a task exactly need no classifier call.
      const command = [...availableRoutes, ...(chart ? chartOptions : [])].find(
        (o) => o.label.toLowerCase() === text.toLowerCase(),
      );
      if (command) {
        conversation.pending = undefined;
        conversation.draft = undefined;
        return await execute(chartOptions.includes(command) ? "chart" : "route", command.id);
      }
      // A literal workspace prefix is a new, explicit scope, never a pending-option answer.
      // Reject unknown/compound codes before native catalogue/data calls, retaining old state.
      if (explicit && !explicit.option)
        return {
          kind: "error",
          text: "Unknown or ambiguous workspace code. Use one exact published workspace code.",
          trace,
        };
      // Bounded scientific requests are recognized before every catalogue/model shortcut.
      // Bind directly to exact source labels; never use fuzzy or cross-study native resolution.
      if (scientific) {
        const request = scientificRequest(rawText);
        let binding: Binding = {status: "invalid_request"};
        if (request && request.scope.workspace_code === explicit?.option?.id) {
          if (scientific.startYear > scientific.endYear) binding = {status: "invalid_range"};
          else if (!api.exactRows) binding = {status: "source_unavailable"};
          else {
            const {workspace_code, modelName, scenario, variable, region} = request.scope;
            try {
              const rows = await api.exactRows({workspace_code:[workspace_code],modelName:[modelName],scenario:[scenario],variable:[variable],region:[region]});
              binding = bindScientific(request, rows, true);
            } catch { binding = {status: "source_unavailable"}; }
          }
        }
        const calculation = request ? calculateScientific(request, binding) : undefined;
        note("scientific_intent", `Recognized scientific operation: ${scientific.operation}`,
          `Exact series binding: ${binding.status}; calculation: ${calculation?.status ?? binding.status}.`);
        return {
          kind: calculation?.status === "ok" ? "answer" : "error",
          text: request && calculation ? calculationMessage(request, binding, calculation) : bindingMessage(scientific, binding),
          trace,
        };
      }
      // Greek, Chinese, Arabic…: half-read, it would show numbers for another place.
      if ((rawText.match(/(?!\p{Script=Latin})\p{L}/gu)?.length ?? 0) > 3) {
        note("language", "The message is not in English.", "Nothing is looked up, so no wrong data is shown.");
        return { kind: "answer", text: `I only understand English for now. Please ask in English, for example “Show CO2 emissions in Greece”.${complete() ? " Your data query is unchanged." : ""}`, trace };
      }
      // Exact model-scoped availability precedes general task and pending-option classification.
      const modelAvailability = await modelAvailabilityTurn(conversation, input, api, workspaceOptions);
      if (modelAvailability) return modelAvailability;
      if (conversation.kept && /^\s*(thanks?( you)?( very much| a lot)?|ok(ay)?|great|cool|nice|perfect|got it|hi|hello|hey)[\s.!,]*$/i.test(text)) {
        if (!complete()) restore();
        return ask("review", `Your query is still here: ${describeQuery(conversation.draft!.filters)}. Type a change, or ask something else.`, refineOptions);
      }
      // A catalogue question reworded for the availability route, and what to say before its answer.
      let asked = text;
      let prefix: string | undefined;
      if (!explicit) {
        const result = await aboutResult();
        if (result) return result;
        const everyday = everydayReply(text, conversation);
        if (everyday) {
          note("task", "A greeting, thanks, a correction or a request for help.", "Answered directly; the classifier was not asked.");
          // Help keeps the task buttons, with examples of what to type.
          if (everyday.kind === "help" && !conversation.draft) return { ...ask("route", everyday.text, availableRoutes), facts: everyday.facts };
          return { ...everyday, text: [everyday.text, complete() ? "Your data query is unchanged." : ""].filter(Boolean).join(" "), trace };
        }
        const catalogue = await catalogueTurn(text, api, registry);
        if (catalogue && "reply" in catalogue) {
          note("task", "A question about what IAM PARIS contains.", "Answered from the catalogue; the classifier was not asked.");
          return { ...catalogue.reply, trace };
        }
        if (catalogue) {
          note("task", `Read as “${catalogue.rewrite}”.`, "A catalogue question in a wording the availability route reads exactly.");
          asked = catalogue.rewrite;
          prefix = catalogue.prefix;
        }
        const known = await knowledgeTurn({
          text: asked, conversation, api, models: registry, profile,
          findStudies: (request) => studies.start(request),
          isTool: (t) => apps.wanted(t),
        });
        if (known) {
          note("task", "A question about a model, project or study.", "Answered from what IAMPARIS publishes about it; the classifier was not asked.");
          const open = complete() ? "Your data query is unchanged; type a change to carry on with it." : "";
          return { ...known, text: [known.text, known.kind === "answer" ? open : ""].filter(Boolean).join(" "), trace };
        }
        // A change typed after something else took over the conversation.
        if (conversation.kept && !complete() && elliptical(text) && !["dimension", "studies", "apps"].includes(conversation.pending?.kind ?? "")) restore();
      }
      const available = await naturalDiscoveryTurn(conversation, input, asked, api);
      if (available) return { ...available, text: [prefix, available.text].filter(Boolean).join(" "), trace: [...trace, ...available.trace] };
      if (ofModel) {
        note("task", `The message asks for data of ${described!.name.trim()}, the model just described.`, `Read as “${ofModel}”: a new data request. A wording rule in code.`);
        const reply = await newRequest();
        // Data is published under names of its own: "e3me" for the registry's E3ME 6.1.
        const name = described!.name.trim();
        const same = (m: string) => m.toLowerCase().replace(/[^a-z0-9]/g, "") === name.toLowerCase().replace(/[^a-z0-9]/g, "");
        const used = reply.plan?.filters.modelName?.filter((m) => !same(m)) ?? [];
        return used.length ? { ...reply, text: `${reply.text} The data is published under ${used.join(", ")}, which may be another version than the ${name} described above.` } : reply;
      }
      // Questions asked on the side keep the analysis, study search or tool search in progress.
      const contents = await studyContents();
      if (contents) return contents;
      if (explicit?.option) return await newRequest();
      if (conversation.pending || conversation.draft || conversation.brief || conversation.finder) {
        const aside = definitionAside();
        if (aside) return aside;
        // "Tell me about TIAM" mid-analysis is about the model, not a change to the query.
        if (asksAboutModel.test(text) && !asksForData()) {
          const named = modelByName(await registry(), text);
          if (named) return await execute("model", named.id);
        }
      }
      const pending = conversation.pending;
      if (pending) {
        // "2" picks the second offered option, as numbered in the panel.
        const number = /^\s*#?(\d{1,2})[.)]?\s*$/.exec(text);
        const exact = number
          ? pending.options[Number(number[1]) - 1]
          : pending.options.find(
              (o) =>
                o.label.toLowerCase() === text.toLowerCase() ||
                o.id.toLowerCase() === text.toLowerCase(),
            );
        if (exact) {
          trace.push({
            subject: subjectOfPending(pending),
            question: number
              ? "The user typed the number of an offered option."
              : "The user typed an offered option's label.",
            options: [exact],
            choice: exact.id,
            probabilities: {},
            ms: 0,
            source: "user",
            outcome: "accepted",
          });
          return await execute(
            pending.kind,
            exact.id,
            pending.dimension,
            pending.compare,
            pending.facet,
          );
        }
        const aboutStudies = describesUser.test(text) || asksForStudies.test(text);
        // A request for a tool is never an answer to a question about something else.
        if (pending.kind !== "apps" && apps.wanted(text) && !mentionsStudies.test(text))
          return await newRequest();
        // A study or data story named outright during a study or tool search opens its page
        // ("steel industry relocation results").
        if (pending.kind === "studies" || pending.kind === "apps") {
          const page = asksForData() ? undefined : namedPage(text);
          if (page) return await execute("navigation", page.id);
        }
        // Asked which page, definition, model or task, the user typed a data request instead
        // ("show primary energy in India" after "which topic do you mean?").
        if (["answer", "navigation", "model", "route"].includes(pending.kind) && asksForData())
          return await newRequest();
        // Asked for one value, the user names another place: a new query, not an answer
        // ("carbon price in Europe" when asked which wind variable for Spain).
        const place = matchOption(knownRegions, text);
        if (
          pending.kind === "dimension" &&
          pending.dimension !== "region" &&
          place &&
          !/^\s*(same|what about|how about|and|only|just|for|in)\b/i.test(text) &&
          !conversation.draft?.filters.region?.includes(place.id)
        )
          return await newRequest();
        if (pending.kind === "apps") {
          const found = aboutStudies ? undefined : await apps.typed(text);
          if (found) return found;
        } else if (pending.kind === "studies") {
          const picked = await studies.typed(text, pending);
          if (picked) return picked;
        } else if (pending.kind === "review") {
          const refined = await refine(text);
          if (refined) return refined;
        } else {
          const { answer } = await decide(
            {
              answer: {
                question: `Which of the offered options does the user choose?${pending.dimension ? ` They were asked for the ${dimensionLabels[pending.dimension]}.` : ""} Choose none if the message is about something else.`,
                options: pending.options,
              },
            },
            text,
            // "only solar", typed when asked for the variable, reads with the original request.
            pending.kind === "dimension"
              ? { answer: `${conversation.draft?.goal ?? ""} ${text}` }
              : {},
          );
          if (answer.choice) {
            // A typed answer is the request now, not the message that raised the question.
            pending.request = text;
            return await execute(pending.kind, answer.choice, pending.dimension, pending.compare);
          }
          const refined = pending.kind === "dimension" ? await refine(text) : undefined;
          if (refined) return refined;
        }
      }
      return await newRequest();
    } catch (error) {
      conversation.draft = draftBefore;
      conversation.brief = briefBefore;
      conversation.finder = finderBefore;
      conversation.pending = pendingBefore;
      return {
        kind: "error",
        text:
          error instanceof ServiceUnavailable
            ? `${error.message}${complete() ? ` Your query is unchanged: ${describeQuery(conversation.draft!.filters)}.` : ""}`
            : // Parser and runtime errors mean nothing to a user.
              error instanceof Error && !error.message.startsWith("[") && !(error instanceof TypeError || error instanceof SyntaxError)
            ? error.message
            : "The data service returned an unexpected response. Your selections have been kept; try again.",
        options: pendingBefore?.options,
        token: pendingBefore?.token,
        filters: draftBefore?.filters,
        trace,
      };
    }
  }

  const reply = discoveryActive?.kind === "reply" ? discoveryActive.reply : await respond();
  if (discoveryActive?.kind === "fallback") {
    reply.text = "Python discovery is temporarily unavailable; no cached availability result was returned. Native assistant response follows. " + reply.text;
    reply.trace.push(discoveryActive.trace);
  }
  if (discoveryObservation) reply.trace.push(discoveryObservation);
  if (discoveryShadow) reply.trace.push(await discoveryShadow);
  // What the turn left behind, so the inspector can show the state the next message meets.
  reply.state = structuredClone({
    draft: conversation.draft,
    brief: conversation.brief,
    finder: conversation.finder,
    pending: conversation.pending && {
      kind: conversation.pending.kind,
      dimension: conversation.pending.dimension,
      facet: conversation.pending.facet,
    },
  });
  reply.ms = Math.round(performance.now() - started);
  return reply;
}
