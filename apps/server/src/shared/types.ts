export const dimensions = [
  "workspace_code",
  "variable",
  "region",
  "modelName",
  "scenario",
] as const;
export type Dimension = (typeof dimensions)[number];
export type Filters = Partial<Record<Dimension, string[]>>;
export type Option = { id: string; label: string; detail?: string };
/** How a decision ended: what the code did with the answer, not just what the classifier said. */
export type Outcome =
  /** The choice was used. */
  | "accepted"
  /** The classifier chose, but policy refused it (the message does not name that value). */
  | "overruled"
  /** No option won clearly enough: the user is asked, best guess first. */
  | "unsure"
  /** "Not mentioned": policy may assume a default. */
  | "none"
  /** The classifier could not be asked or answered invalidly. */
  | "error";
export type Decision = {
  question: string;
  /** What was being decided ("task", "variable", "sector"…), for the inspector's step titles. */
  subject?: string;
  options: Option[];
  choice?: string;
  probabilities: Record<string, number>;
  ms: number;
  /**
   * Who decided: a classifier (hosted Jev, local-jev or Ollama), the user's click, an exact or
   * curated wording match, or a policy rule in code.
   */
  source: "jev" | "local-jev" | "ollama" | "user" | "match" | "policy";
  model?: string;
  confidence?: number;
  noneProbability?: number;
  error?: string;
  /** Model tokens this decision used (local Ollama only). */
  tokens?: { input: number; output: number };
  outcome?: Outcome;
  /** Why it ended that way, in words ("61% is below the 72% threshold", "phrase “German”"). */
  reason?: string;
  /** The text the question was asked about. */
  state?: string;
  /** Options that existed before ranking kept the closest for the classifier. */
  offered?: number;
  /** The acceptance gate applied to a classifier answer. */
  thresholds?: { confidence: number; margin: number };
};
/** The Results page's study facets (https://iamparis.eu/results). */
export const facetKeys = ["sector", "region", "tag", "project"] as const;
export type FacetKey = (typeof facetKeys)[number];
/** Chosen values per facet: OR within a facet, AND between facets. */
export type StudySelection = Partial<Record<FacetKey, string[]>>;
/** What the assistant knows about whom it is picking studies for. */
export type Brief = {
  selection: StudySelection;
  /** Everything the user said about themselves and their interest. */
  goal: string;
  /** Facets the user answered or waved off ("any region"), so they are not asked again. */
  settled: FacetKey[];
  /** How each value was understood ("“German”", "inferred from your role", "you chose"). */
  evidence: Partial<Record<FacetKey, string>>;
  /** Understood values already explained to the user. */
  explained?: FacetKey[];
  /** A list has been shown: later changes update it without further questions. */
  listed?: boolean;
};
export type StudyCard = {
  code: string;
  title: string;
  summary: string;
  /** Site path of the study's explainer, and the same page as an absolute URL. */
  path: string;
  url: string;
  projects: string[];
  status?: string;
  /** The study's first research question, when recorded. */
  question?: string;
  facets: { key: FacetKey; id: string; label: string; matched: boolean }[];
};
/** The Application Library's filters: a tool's types (the page's chips) and its main topics. */
export const appFacetKeys = ["type", "topic"] as const;
export type AppFacet = (typeof appFacetKeys)[number];
/** Chosen values per facet: OR within a facet, AND between facets. */
export type AppSelection = Partial<Record<AppFacet, string[]>>;
/** The tool search in progress: what the user is looking for and the filters set so far. */
export type Finder = { query: string; selection: AppSelection };
/** A tool from the Application Library as shown in a reply. */
export type AppCard = {
  id: number;
  title: string;
  summary: string;
  /** Site path of the tool's library page, and the same page as an absolute URL. */
  path: string;
  url: string;
  /** The tool itself, on its owner's site. */
  link?: string;
  creator?: string;
  year?: string;
  /** The IAMPARIS network project the tool comes from, when it is one. */
  project?: string;
  chips: { key: AppFacet; label: string; matched: boolean }[];
};
export type Draft = {
  filters: Filters;
  years: string[];
  goal: string;
  /** Dimensions filled by a default because the user named none (all models, World, …). */
  assumed?: Dimension[];
  /** Assumptions already explained to the user. */
  explained?: Dimension[];
  /** A one-off explanation for the next result, such as a study switch. */
  notice?: string;
};
export type Pending = {
  token: string;
  kind:
    | "route"
    | "navigation"
    | "answer"
    | "dimension"
    | "review"
    | "chart"
    | "model"
    | "studies"
    | "apps";
  options: Option[];
  dimension?: Dimension;
  /** The study facet being asked for; absent on a list of studies awaiting a change. */
  facet?: FacetKey;
  compare?: boolean;
  request?: string;
};
/** A model as documented in the IAMPARIS model registry (the CMS). */
export type ModelProfile = {
  id: string;
  name: string;
  longName?: string;
  institute?: string;
  type?: string;
  description?: string;
};
export type ResultRow = {
  modelName: string;
  scenario: string;
  region: string;
  variable: string;
  unit: string;
  years: Record<string, number | null>;
  /** Values of the source that look like errors, taken out of `years`. */
  odd?: Record<string, number>;
  workspace_code?: string;
};
export type Plan = {
  version: 1;
  validatedAt: string;
  filters: Filters;
  years: string[];
  graphConfig: {
    title: string;
    dataSource: "api";
    selectedStudy: string;
    selectedWorkspace: string;
    visualizationType: "line";
    groupByField: "scenario";
    stackField: "modelName";
    queryFilters: Record<string, string[]>;
  };
  rows: ResultRow[];
};
/** Filters on the host page's GraphMaker; `years` there is an inclusive [start, end] range. */
export const chartFields = ["variable", "region", "modelName", "scenario", "unit"] as const;
export type ChartContext = {
  study?: string;
  workspace?: string;
  filters: Partial<Record<(typeof chartFields)[number], string[]>>;
  years?: [number, number];
  visualizationType?: string;
  groupByField?: string;
  title?: string;
};
/** What the user is looking at in the IAMPARIS web app, sent with each turn. */
export type PageContext = { path: string; title?: string; chart?: ChartContext };
export type ChartPatch = {
  title?: string;
  selectedStudy?: string;
  selectedWorkspace?: string;
  queryFilters?: Record<string, (string | number)[]>;
  visualizationType?: string;
  groupByField?: string;
  stackField?: string;
};
/**
 * A closed set of things the host page may do for the user. The page executes them through its
 * own handlers; nothing here carries code or arbitrary URLs. Every action waits for the user's click.
 */
export type ClientAction =
  | { type: "navigate"; label: string; path: string }
  | { type: "chart.apply"; label: string; patch: ChartPatch };
/** A next message offered to the user: the button's words, and what is sent when it is clicked. */
export type Followup = { label: string; text: string };
/** Where a statement comes from; `n` is the number cited as [n] in the text. */
export type Source = {
  n: number;
  title: string;
  kind: "study" | "model" | "project" | "glossary" | "docs" | "story" | "tool" | "data" | "page";
  /** Site path, or an external address. */
  path?: string;
  url?: string;
  /** The passage the statement rests on, as the site words it. */
  quote?: string;
};
/** One thing the numbers are about ("Region: EU"). `assumed`: the user did not say it. */
export type ScopeChip = {
  key: Dimension | "years";
  label: string;
  value: string;
  /** The exact catalogue values behind `value` ("Emissions|CO2"), for the tooltip. */
  exact?: string[];
  assumed: boolean;
  choices?: Followup[];
};
export type ChartSeries = {
  id: string;
  label: string;
  /** What colours it: the scenario, model or region it belongs to. */
  group?: string;
  /** One entry per chart year; null where nothing is published. */
  values: (number | null)[];
  /** The line the answer is about, drawn strongest. */
  emphasis?: boolean;
};
export type ChartBlock = {
  type: "chart";
  kind: "line" | "bar";
  title: string;
  /** Readable unit ("million tonnes of CO2 per year") and its short form for the axis ("Mt CO2/yr"). */
  unit: string;
  unitShort: string;
  years: number[];
  series: ChartSeries[];
  /** The spread across models, drawn as a band behind the lines. */
  bands?: { group: string; low: (number | null)[]; high: (number | null)[] }[];
  /** One sentence for screen readers and under the chart. */
  caption?: string;
};
export type Card = {
  kind: "study" | "model" | "tool" | "page" | "project" | "story";
  title: string;
  summary?: string;
  path?: string;
  url?: string;
  /** Short facts: project, year, type of model. */
  meta?: string[];
  /** Why it is here: "Covers Greece". */
  reason?: string;
};
export type Block =
  | { type: "stats"; items: { label: string; value: string; detail?: string }[] }
  | ChartBlock
  | {
      type: "table";
      title?: string;
      columns: { label: string; numeric?: boolean }[];
      rows: string[][];
      caption?: string;
    }
  | { type: "cards"; title?: string; items: Card[]; more?: { label: string; path: string } }
  | { type: "list"; title?: string; items: string[] };
export type Reply = {
  /** The answer in one sentence, shown first (docs/assistant-v2/CONTRACT.md). */
  headline?: string;
  /** Evidence, in reading order. */
  blocks?: Block[];
  scope?: ScopeChip[];
  sources?: Source[];
  followups?: Followup[];
  /** Short caveats, shown small. */
  notes?: string[];
  kind:
    | "ask"
    | "answer"
    | "navigation"
    | "review"
    | "result"
    | "error"
    | "help"
    | "insight"
    | "studies"
    | "apps";
  text: string;
  title?: string;
  source?: string;
  url?: string;
  options?: Option[];
  /** How many leading options to show as suggestions; the rest stay behind search. */
  featured?: number;
  token?: string;
  filters?: Filters;
  years?: string[];
  plan?: Plan;
  facts?: string[];
  actions?: ClientAction[];
  /** Studies picked for the user, and the facet selection that picked them. */
  studies?: StudyCard[];
  /** Tools found in the Application Library. */
  apps?: AppCard[];
  /** The filters behind a list of studies or tools. */
  selection?: {
    key: FacetKey | AppFacet;
    label: string;
    values: { id: string; label: string }[];
  }[];
  /** The conversation state this turn left behind, for the inspector. */
  state?: {
    draft?: Draft;
    brief?: Brief;
    finder?: Finder;
    pending?: Pick<Pending, "kind" | "dimension" | "facet">;
  };
  /** How long the whole turn took on the server. */
  ms?: number;
  trace: Decision[];
};
export type Message = { id: string; role: "user" | "assistant"; text: string; reply?: Reply };
/** What the conversation is about now, kept by code (brain/focus.ts). */
export type Focus = {
  kind: "study" | "model" | "project" | "tool" | "concept" | "data" | "page";
  /** Study code, model id, project slug, library id or concept id. */
  id?: string;
  /** As a visitor would name it. */
  title: string;
  path?: string;
  /** Limits of the numbers under discussion. */
  topic?: string;
  places?: string[];
  models?: string[];
  scenarios?: string[];
  years?: string[];
  /** What the last list showed, in order, for "the second one". */
  listed?: { kind: Focus["kind"]; id?: string; title: string }[];
  /** Who set it: the open page, the visitor's words, or an answer. */
  by: "page" | "visitor" | "answer";
};
/** Something the visitor asked to leave out, kept until they name it again or bring everything back. */
export type Exclusion = {
  dimension: Exclude<Dimension, "variable">;
  /** As a visitor would name it: "China", "GCAM", "baseline". */
  said: string;
  /** The published names it covers; empty for a place, whose codes differ between studies. */
  values: string[];
};
export type Conversation = {
  id: string;
  /** Opaque per-browser id shared with the web app; only that session can read the chat. */
  session?: string;
  title: string;
  messages: Message[];
  draft?: Draft;
  /** The study search in progress: who it is for and which facets are chosen. */
  brief?: Brief;
  /** The tool search in progress in the Application Library. */
  finder?: Finder;
  pending?: Pending;
  /** The last request as one line (brain/understand.ts) and what it was about, for follow-ups. */
  last?: { line: string; study?: string; model?: string; places?: string[]; /** The question that ranked countries, while its answer is under discussion. */ ranking?: string; /** "person", or the share asked for without its place and year: kept until another measure is asked. */ measure?: string; /** The scope of the last answer on what the results hold (brain/availability.ts), for "which scenarios?" */ available?: { target: Dimension | "year"; filters: Filters; topic?: string; models?: string[] } };
  /** The model last described, so "who developed it?" can be answered. */
  subject?: { kind: "model"; id: string };
  /** What the conversation is about, newest last; at most five. */
  focus?: Focus[];
  /** What every answer leaves out (brain/scope.ts). */
  exclusions?: Exclusion[];
};
export type TurnInput = ({ text: string } | { token: string; option: string }) & {
  context?: PageContext;
};
