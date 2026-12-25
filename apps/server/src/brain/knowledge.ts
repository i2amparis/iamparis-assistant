import { readFileSync } from "node:fs";
import type { Followup, Source } from "../shared/types.ts";

/**
 * What the IAM PARIS site says, searchable: studies, model documentation, projects, data stories,
 * documentation, site pages and the glossary (data/knowledge.json, built by
 * scripts/build_knowledge.mjs), and curated answers about the platform itself (data/faq.json).
 *
 * Everything is read once and indexed in memory. A search is BM25 over stemmed words, with titles
 * and headings counting for more, lay words understood ("cars" finds transport), misspelt words
 * repaired against the index's own vocabulary, and no page filling the list by itself.
 */
export type Passage = {
  id: string;
  kind: Source["kind"];
  title: string;
  heading?: string;
  text: string;
  /** Site path of the page that says it. */
  path?: string;
  /** The document behind it, on another site. */
  url?: string;
  /** `code` in data/studies.json. */
  study?: string;
  /** Record id in the model registry. */
  model?: string;
  project?: string;
};
export type Hit = { passage: Passage; score: number };
export type SearchOptions = {
  limit?: number;
  kinds?: Source["kind"][];
  study?: string;
  model?: string;
  project?: string;
};
export type Faq = {
  id: string;
  headline: string;
  text: string;
  sources: Source[];
  followups: Followup[];
};
export type StudyBrief = {
  title: string;
  path: string;
  project?: string;
  summary: string;
  findings: { text: string; path: string }[];
  questions: { text: string; path: string }[];
  /** Names of the models that ran it. */
  models: string[];
  years?: string;
  /** "Peer-reviewed", "Preliminary"; absent when the site states none. */
  status?: string;
  /** Absent when the site states none. */
  licence?: string;
  citation?: string;
  /** When its page last changed. */
  updated?: string;
};
export type ModelSheet = {
  name: string;
  path: string;
  longName?: string;
  institute?: string;
  type?: string;
  summary?: string;
  facts: { label: string; value: string }[];
  /** Topics its team recorded as covered; empty when nothing is recorded. */
  covers: string[];
  /** Topics recorded as not covered, then gaps within covered topics: "Industry (Cement)". */
  lacks: string[];
  /** Codes of the published studies it was used in. */
  studies: string[];
};
type StudyRecord = StudyBrief & { demo?: boolean; projects: string[] };
type ModelRecord = ModelSheet & { projects: string[] };
type FaqRecord = Omit<Faq, "sources"> & {
  /** Set when the answer is about a study's subject rather than the platform: `code` of the study. */
  study?: string;
  /** What the passage is called in the search, when it is not a main finding. */
  heading?: string;
  ask: string[];
  /** Regular expressions that settle the match, for wordings too short to compare. */
  patterns?: string[];
  sources: { title: string; path?: string; url?: string; kind?: Source["kind"] }[];
};
type Knowledge = {
  builtAt: string;
  dataset: string;
  totals: Record<string, number>;
  studies: Record<string, StudyRecord>;
  models: Record<string, ModelRecord>;
  projects: Record<string, { name: string; path: string }>;
  passages: Passage[];
};

const read = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../../../../data/${name}.json`, import.meta.url), "utf8"));
const knowledge = read("knowledge") as Knowledge;
const curated = read("faq") as {
  faqs: FaqRecord[];
  /** Main findings of some studies in sentences that stand alone, in place of the page's own. */
  findings: Record<string, { text: string }[]>;
  /** Further facts of a study in plain sentences, for the search only. */
  notes: { study: string; id: string; heading?: string; ask?: string[]; text: string }[];
};
const CHECKED = "Main findings";
/** How people ask for a checked answer: searched with its passage, not shown. */
const askedAs = new Map<string, string>();
const plainly = (study: string, id: string, text: string, ask?: string[], heading = CHECKED) => {
  const { title, path, projects } = knowledge.studies[study];
  const at = `study:${study}:checked-${id}`;
  if (ask) askedAs.set(at, ask.join(" "));
  const kind = "study" as const;
  return { id: at, kind, title, heading, text, path, study, project: projects[0] };
};
const numbers = (text: string) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => String(knowledge.totals[key] ?? ""));
/** What the site says, and with it the answers we put in plain sentences, each checked against its page. */
const passages: Passage[] = [
  ...knowledge.passages,
  ...Object.entries(curated.findings).map(([study, list]) =>
    plainly(study, "findings", list.map((finding) => finding.text).join(" ")),
  ),
  ...curated.notes.map(({ study, id, text, ask, heading }) =>
    plainly(study, id, text, ask, heading),
  ),
  ...curated.faqs.flatMap(({ study, id, ask, heading, headline, text, sources }): Passage[] => {
    const said = `${headline} ${text}`;
    if (study) return [plainly(study, id, said, ask, heading)];
    const page = sources.find(({ path }) => path);
    if (!page || said.includes("{{builtAt}}")) return [];
    askedAs.set(`page:checked-${id}`, ask.join(" "));
    const { title, path } = page;
    return [{ id: `page:checked-${id}`, kind: "page", title, text: numbers(said), path }];
  }),
];
/** When the knowledge was last read from the site, and how much there is of each thing. */
export const knowledgeBuiltAt = knowledge.builtAt;
export const knowledgeTotals = knowledge.totals;

/* ── Words ──────────────────────────────────────────────────────────────── */

/** Terms of several words, and spellings of one, become a single word on both sides. */
const PHRASES: [RegExp, string][] = [
  [/\bnet[\s-]?zero\b|\b(climate|carbon)[\s-]neutral(ity)?\b/g, " netzero "],
  [/\bcarbon dioxide\b|\bco 2\b/g, " co2 "],
  [/\bcarbon capture( and| &)?( utili[sz]ation| storage)?( and storage)?\b/g, " ccs "],
  [/\bgreen ?house gas(es)?\b|\bghgs\b/g, " ghg "],
  [/\bintegrated[\s-]assessment[\s-]model(l?ing|s)?\b|\biams\b/g, " iam "],
  [/\bnationally determined contributions?\b|\bndcs\b/g, " ndc "],
  [/\bsustainable development goals?\b|\bsdgs\b/g, " sdg "],
  [/\belectric (vehicle|car)s?\b|\be-?cars?\b|\bevs\b/g, " ev "],
  [/\beuropean union\b|\beu[\s-]?2[78]\b/g, " eu "],
  [/\bglobal (warming|heating)\b/g, " warming "],
  [/\bpolicy[\s-]makers?\b/g, " policymaker "],
  [/\be-?mail\b/g, " email "],
  [/\bopen[\s-]source\b/g, " opensource "],
  [
    /\bfinanc(e|ing) costs?\b|\bcosts? of (finance|financing|borrowing)\b|\binterest rates?\b/g,
    " cost capital financing ",
  ],
  [/\b(own|your|my) roofs?\b|\brooftop\b/g, " rooftop prosumer "],
  [/\blate\b/g, " delay "],
  [/\bsource code\b|\bgit ?hub\b/g, " sourcecode "],
];
/** Subscript digits (CO₂) and accents are written plainly. */
function clean(text: string) {
  let out = text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[’']s\b/g, "");
  for (const [pattern, word] of PHRASES) out = out.replace(pattern, word);
  return out;
}
const SUFFIXES: [RegExp, string][] = [
  [/isation(s)?$|ization(s)?$/, "iz"],
  [/ising$|izing$|ised$|ized$|ise$|ize$|ises$|izes$/, "iz"],
  [/([bdgmnprt])\1(ing|ed)$/, "$1"],
  [/(ement|ment|ness|ation|ition)s?$/, ""],
  [/(at|it)(ed|ing|ive|es|e)$/, ""],
  [/ically$|ical$|ics$|ic$/, "ic"],
  [/ies$|ied$/, "y"],
  [/ling$|lled$/, "l"],
  [/(ing|ed|ly|es|e|al)$/, ""],
];
const stems = new Map<string, string>();
/** A light stem: "decarbonising" and "decarbonisation" meet, short words and codes stay. */
function stem(word: string): string {
  if (word.length < 4 || /\d/.test(word)) return word;
  const known = stems.get(word);
  if (known !== undefined) return known;
  let out = word.endsWith("s") && !/(ss|us|is)$/.test(word) ? word.slice(0, -1) : word;
  for (const [suffix, by] of SUFFIXES) {
    const cut = out.replace(suffix, by);
    if (cut !== out && cut.length >= (/(.)\1(ing|ed)$/.test(out) ? 3 : 4)) {
      out = cut;
      break;
    }
  }
  if (stems.size < 50_000) stems.set(word, out);
  return out;
}
const STOP = new Set(
  (
    "a an and any are as at be been being but by can could did do does doing for from get gets give " +
    "had has have having he her here hers him his how i id if im in into is it its just let like " +
    "ll me more most my need no nor not now of off on or our out over please s same she should show " +
    "so some such t tell than that the their them then there these they this those to too up us ve " +
    "very want was we were what whats when where which who whom whose why will with would you your " +
    "about know explain describe say says said thing things something anything hi hello hey thanks ok okay " +
    "also between both vs versus actually really exactly mean means different much many help helps " +
    "lot worth use uses used using good bad green difference compare made make makes"
  ).split(" "),
);
const raw = (text: string) => clean(text).match(/[a-z0-9]+/g) ?? [];
const tokens = (text: string) =>
  raw(text)
    .filter((w) => !STOP.has(w))
    .map(stem);

/** What people say, and the words the site uses for it. Each word of a group finds the others. */
const SYNONYMS = [
  "transport transportation car vehicle ev truck road mobility aviation shipping train rail plane flight ship bus",
  "afolu agriculture farming farm food land forest forestry livestock",
  "forest tree reforestation afforestation deforestation",
  "loan borrow borrowing lending capital wacc",
  "renovate renovation retrofit retrofitting insulate insulation",
  "diet meat vegetarian eat food",
  "promise promised pledge pledged ndc",
  "building house housing home heating cooling residential insulation",
  "industry industrial factory manufacturing steel cement chemical",
  "electricity power grid",
  "solar photovoltaic pv",
  "warming temperature climate",
  "netzero decarbonization",
  "ndc pledge commitment target",
  "ccs capture sequestration",
  "emission pollution co2 ghg",
  "cost expense price money investment",
  "cost economic gdp",
  "job employment labour worker",
  "trust reliable uncertainty accurate accuracy confidence",
  "forecast prediction projection predict",
  "harmonization harmonized assumption",
  "institute institution developer developed university team built",
  "gap lack missing limitation limit",
  "circular circularity recycling recycle reuse",
  "fund funding funded grant finance",
  "behaviour behavioural lifestyle citizen",
  "barrier obstacle hurdle challenge",
  "policy law legislation regulation",
  "target goal objective",
  "finding result conclusion",
  "upload import submit",
  "delete remove",
  "chart graph plot figure",
  "download export csv excel",
  "licence license reuse",
  "cite citation reference",
  "account register login",
  "privacy cookie gdpr tracking",
  "adaptation resilience",
  "water sea coastal flood",
  "biodiversity nature ecosystem",
  "eu europe european",
  "global world worldwide",
  "poland polish",
  "germany german",
  "greece greek",
  "netherlands dutch rotterdam",
  "spain basque",
  "china chinese",
  "india indian",
  "recovery stimulus covid",
  "inequality poverty equity",
  "carbon co2",
  "tax pricing price ets",
].map((group) => [...new Set(group.split(" ").map(stem))]);
const related = new Map<string, Set<string>>();
for (const group of SYNONYMS)
  for (const word of group) {
    const others = related.get(word) ?? new Set<string>();
    for (const other of group) if (other !== word) others.add(other);
    related.set(word, others);
  }

/* ── The index ──────────────────────────────────────────────────────────── */

const K1 = 1.2;
const B = 0.55;
const TITLE = 3;
const HEADING = 2;
type Posting = { at: number; tf: number; said: boolean };
const postings = new Map<string, Posting[]>();
const lengths: number[] = [];
passages.forEach((passage, at) => {
  const counts = new Map<string, number>();
  const count = (text: string, weight: number) => {
    const found = tokens(text);
    for (const word of found) counts.set(word, (counts.get(word) ?? 0) + weight);
    return found.length;
  };
  lengths[at] = count(passage.text, 1);
  count(passage.title, TITLE);
  if (passage.heading) count(passage.heading, HEADING);
  const said = new Set(counts.keys());
  const ask = askedAs.get(passage.id);
  if (ask) for (const word of new Set(tokens(ask))) counts.set(word, (counts.get(word) ?? 0) + 1);
  for (const [word, tf] of counts) {
    const list = postings.get(word);
    const posting = { at, tf, said: said.has(word) };
    if (list) list.push(posting);
    else postings.set(word, [posting]);
  }
});
const meanLength = lengths.reduce((sum, n) => sum + n, 0) / Math.max(1, lengths.length);
const idf = (word: string) => {
  const df = postings.get(word)?.length ?? 0;
  return Math.log(1 + (passages.length - df + 0.5) / (df + 0.5));
};
/** Words by first letter, for repairing a misspelt one. */
const vocabulary = new Map<string, string[]>();
for (const word of postings.keys())
  if (word.length > 3 && !/\d/.test(word)) {
    const list = vocabulary.get(word[0]);
    if (list) list.push(word);
    else vocabulary.set(word[0], [word]);
  }

/** Edits between two words, counting a swap of neighbours as one; stops once over `most`. */
function edits(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let least = i;
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      let best = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        best = Math.min(best, before[j - 2] + 1);
      row[j] = best;
      if (best < least) least = best;
    }
    if (least > most) return most + 1;
    before = last;
    last = row;
  }
  return last[b.length];
}
/** The nearest word of a vocabulary to one it does not have; the commonest of equals. */
function nearest(word: string, words: string[], weight: (word: string) => number) {
  if (word.length < 5 || /\d/.test(word)) return undefined;
  let best: string | undefined;
  let distance = word.length >= 8 ? 2 : 1;
  for (const other of words) {
    const d = edits(word, other, distance);
    if (d < distance || (d === distance && (!best || weight(other) > weight(best)))) {
      best = other;
      distance = d;
    }
  }
  return best;
}

/* ── Names ──────────────────────────────────────────────────────────────── */

/** "TIAM_Grantham" is asked for as TIAM, "E3ME 6.1" as E3ME: the name without version and team. */
const family = (name: string) => name.split(/[\s_-]/)[0].toLowerCase();
const modelNames = Object.entries(knowledge.models).map(([id, model]) => ({
  id,
  full: raw(model.name).join(" "),
  family: family(model.name),
}));
/** Names that are also words: "how many times" does not ask about TIMES, nor "the forecast" about FORECAST. */
const ORDINARY = new Set(
  "atom chance dice euro forecast gem leap manage maple muse open times diva mario remind eu".split(
    " ",
  ),
);
const meant = (m: { id: string; family: string }, text: string) =>
  !ORDINARY.has(m.family) ||
  new RegExp(
    `\\b${m.family.toUpperCase()}\\b|\\b${m.family} model\\b|\\bmodel ${m.family}\\b`,
  ).test(text);
/** Models a question names: the full name first, else every model of that family. */
function namedModels(text: string): Set<string> {
  const said = ` ${raw(text).join(" ")} `;
  const full = modelNames.filter(
    (m) => m.full.length > 1 && said.includes(` ${m.full} `) && meant(m, text),
  );
  const inside = (m: (typeof full)[number]) =>
    full.some((o) => o !== m && ` ${o.full} `.includes(` ${m.full} `));
  const found = new Set(full.filter((m) => !inside(m)).map((m) => m.id));
  const families = new Set(full.map((m) => m.family));
  for (const m of modelNames)
    if (
      m.family.length > 2 &&
      !families.has(m.family) &&
      said.includes(` ${m.family} `) &&
      meant(m, text)
    )
      found.add(m.id);
  return found;
}
const projectNames = Object.entries(knowledge.projects).map(([slug, project]) => ({
  slug,
  name: raw(project.name).join(" "),
}));
const namedProjects = (text: string) => {
  const said = ` ${raw(text).join(" ")} `;
  return new Set(projectNames.filter((p) => said.includes(` ${p.name} `)).map((p) => p.slug));
};

/* ── Search ─────────────────────────────────────────────────────────────── */

function allowed(passage: Passage, options: SearchOptions) {
  if (options.kinds && !options.kinds.includes(passage.kind)) return false;
  if (options.study && passage.study !== options.study) return false;
  if (options.model && passage.model !== options.model) return false;
  if (options.project && passage.project !== options.project) {
    const owners = passage.model
      ? knowledge.models[passage.model]?.projects
      : passage.study
        ? knowledge.studies[passage.study]?.projects
        : undefined;
    if (!owners?.includes(options.project)) return false;
  }
  return true;
}
const pageOf = (passage: Passage) => passage.path?.split(/[?#]/)[0] ?? passage.id;
/** Asking what something leaves out: the coverage records answer that. */
const GAPS =
  /\b(not|n't|cannot|without|lacks?|missing|limits?|limitations?|gaps?|weakness\w*|leaves? out)\b/i;
const FINDINGS =
  /\b(find|found|findings?|results?|conclu\w+|say|says|show|shows|learn\w*|takeaways?|main message|summar\w+)\b/i;

const COMPARE = /\b(compare|comparison|differ\w*|versus|vs|similar\w*)\b/i;
const REFERENCE =
  /\b(cit(e|es|ed|ing|ation)|references?|licen[cs]e\w*|authors?|papers?|publications?|published|doi|documents?|reuse)\b/i;
const WHO = /\b(who|institut\w*|universit\w*|team|develop\w*)\b/i;
const HOWTO =
  /\b(upload\w*|dashboard|folders?|boards?|batch\w*|drafts?|publish\w*|roles?|editors?|admin\w*|tutorial|docs|documentation|chart\w*|insight pages?|columns?|file|delete|how (do|can|to))\b/i;
/** How a study was done, and the headings that say it. */
const METHOD =
  /\b(how (was|were|is|did|do|does)\b.*\b(done|made|model\w*|stud(y|ied)|carried|produced|calculated|group\w*|work\w*)|method\w*|approach|assum\w+)\b/i;
const METHODS =
  /method|it was done|model+ed|modelling|scenario|approach|framework|introduction|harmoni|how this|co-?creation/i;
const HEADLINE =
  /\b(main|key|headline|biggest|most important|central)\b.*\b(numbers?|figures?|results?|findings?|messages?|takeaways?|points?|conclusions?)\b/i;
const FIGURES =
  /^\s*(show|plot|draw|chart|graph|download)\b|\b(per capita|[tg]wh?|[mg]t|ej|(19|20)\d\d)\b/i;
/** Asks for a list, a comparison or an amount: the data, the studies and the models answer that. */
const LISTS =
  /^\s*(list|find)\b|\b(anything|something|have you|do you have|iam ?paris|chart|graph|plot|table|stud(y|ies)|models?|scenarios?|tools?|compare|how (much|many))\b/i;
const QUANTITY =
  /\b(emi(t|ts|tted|ssions?)|co2|temperatures?|warming|prices?|generation|capacity|demand|consumption|gdp)\b/i;
const PLACE =
  /\b(eu|europe\w*|gree(ce|k)|german\w*|chin(a|ese)|india\w*|pol(and|ish)|netherlands|dutch|france|french|world\w*|global\w*|countr(y|ies))\b/i;

/** A year, a unit or a quantity with a place: figures answer it, not a sentence of ours. */
const wantsFigures = (text: string) =>
  FIGURES.test(text) || (QUANTITY.test(text) && PLACE.test(text));

/** Passages that hold a study's main findings. */
const main = new Set(
  passages.flatMap((passage, at) => {
    if (passage.heading === CHECKED) return [at];
    const found = passage.study ? knowledge.studies[passage.study]?.findings : undefined;
    return found?.some(({ text }) => passage.text.includes(text.slice(12))) ? [at] : [];
  }),
);

/**
 * The passages that best answer a question, best first. With a `study`, `model` or `project` and
 * a question none of its words match ("what did it find?"), its passages come in reading order
 * with score 0.
 */
export function searchKnowledge(query: string, options: SearchOptions = {}): Hit[] {
  const limit = options.limit ?? 5;
  const every = [...new Set(tokens(query))];
  // Inside a study its own title says nothing about which passage answers.
  const title = new Set(options.study ? tokens(knowledge.studies[options.study]?.title ?? "") : []);
  const apart = every.filter((word) => !title.has(word));
  const asked = apart.length ? apart : every;
  const scores = new Map<number, number>();
  const matched = new Map<number, number>();
  const direct = new Map<number, number>();
  let total = 0;
  for (const word of asked) {
    const terms = new Map<string, number>();
    let base = word;
    if (!postings.has(word)) {
      const repaired = nearest(
        word,
        vocabulary.get(word[0]) ?? [],
        (w) => postings.get(w)?.length ?? 0,
      );
      if (repaired) base = repaired;
    }
    if (postings.has(base)) terms.set(base, base === word ? 1 : 0.85);
    for (const other of related.get(base) ?? []) if (postings.has(other)) terms.set(other, 0.4);
    const weight = Math.min(postings.has(base) ? idf(base) : 5, 7);
    total += weight;
    // A passage counts a word once, by its best wording, so a list of synonyms does not win.
    const best = new Map<number, number>();
    for (const [term, share] of terms) {
      const value = Math.min(idf(term), weight * 1.1) * share;
      for (const { at, tf } of postings.get(term)!) {
        const norm = K1 * (1 - B + (B * lengths[at]) / meanLength);
        const score = (value * tf * (K1 + 1)) / (tf + norm);
        if (score > (best.get(at) ?? 0)) best.set(at, score);
      }
      if (share >= 0.85)
        for (const { at, said } of postings.get(term)!) {
          matched.set(at, (matched.get(at) ?? 0) + weight);
          if (said) direct.set(at, (direct.get(at) ?? 0) + 1);
        }
      else
        for (const { at } of postings.get(term)!)
          if (!postings.get(base)?.some((p) => p.at === at))
            matched.set(at, (matched.get(at) ?? 0) + weight * share);
    }
    for (const [at, score] of best) scores.set(at, (scores.get(at) ?? 0) + score);
  }

  const models = options.model ? new Set<string>() : namedModels(query);
  const projects = options.project ? new Set<string>() : namedProjects(query);
  const gaps = GAPS.test(query);
  const figures = !options.study && wantsFigures(query);
  const findings = FINDINGS.test(query);
  const compare = COMPARE.test(query);
  const reference = REFERENCE.test(query);
  const howto = HOWTO.test(query);
  const method = Boolean(options.study) && METHOD.test(query);
  // "How was it done?" and "what is the main number?" share no word with the passages that say it.
  if (options.study && (method || HEADLINE.test(query)))
    passages.forEach((passage, at) => {
      if (passage.study !== options.study) return;
      const wanted = method ? METHODS.test(passage.heading ?? "") : main.has(at);
      if (!wanted || passage.path?.endsWith("/library")) return;
      scores.set(
        at,
        (scores.get(at) ?? 0) +
          (passage.heading === "Introduction" ? 2.5 : /was done/.test(passage.heading!) ? 6 : 4),
      );
      matched.set(at, Math.max(matched.get(at) ?? 0, total));
    });
  const hits: Hit[] = [];
  for (const [at, sum] of scores) {
    const passage = passages[at];
    if (!allowed(passage, options)) continue;
    // Our own sentence on a study's subject needs a question on that subject: two words it says itself and
    // a good part of what is asked. "How much garbage does the EU burn?" only shares "EU" and "burn".
    if (
      !options.study &&
      passage.kind === "study" &&
      passage.id.includes(":checked-") &&
      (figures || (direct.get(at) ?? 0) < 2 || matched.get(at)! < total * 0.4)
    )
      continue;
    // Passages that answer the whole question beat those that repeat one word of it.
    let score = sum * (0.35 + 0.65 * Math.min(1, (matched.get(at) ?? 0) / (total || 1)));
    if (passage.model && models.has(passage.model)) {
      score *= 1.7;
      const overview = passage.heading === "Overview";
      if (gaps && passage.heading?.startsWith("Coverage gaps")) score *= 3;
      else if (WHO.test(query) && passage.id.endsWith(":overview")) score *= 4;
      else if (overview && (compare || asked.length <= 2))
        score *= passage.id.endsWith(":overview") ? 3.2 : 2;
      else if (compare && passage.heading?.startsWith("Coverage")) score *= 1.4;
    } else if (models.size && passage.kind === "model") score *= 0.6;
    if (passage.kind === "project" && projects.has(passage.project!)) score *= 1.6;
    if (passage.kind === "study") {
      if (projects.has(passage.project!)) score *= 1.15;
      if (!reference && passage.path?.endsWith("/library")) score *= 0.6;
      if (main.has(at)) score *= findings ? 1.5 : 1.15;
      // Said in plain words and to the point, unlike most of the pages.
      if (options.study && passage.heading === CHECKED && !method) score *= 1.4;
      score *= 1.15;
      if (method && passage.heading && METHODS.test(passage.heading)) score *= 2.2;
      // Papers and data lists support an answer; the study's own words are the answer.
      if (findings && passage.path?.endsWith("/policy_questions")) score *= 1.25;
    }
    // The documentation is for people who publish here: it answers how, seldom what.
    if (passage.kind === "docs" && !howto && !options.kinds) score *= 0.6;
    // There are three model passages to every other one, so an even match goes to the rest.
    if (passage.kind === "model" && !models.size && !options.kinds) score *= 0.8;
    if (passage.kind === "glossary") {
      if (asked.length <= 3) score *= 1.25;
      // The question names the term itself.
      if (tokens(passage.title).every((word) => asked.includes(word))) score *= 1.8;
    }
    hits.push({ passage, score });
  }
  if (!hits.length) {
    if (!options.study && !options.model && !options.project) return [];
    return passages
      .filter((passage) => allowed(passage, options))
      .slice(0, limit)
      .map((passage) => ({ passage, score: 0 }));
  }
  hits.sort((a, b) => b.score - a.score);

  // Not five passages of one page: each further one counts for less, unless one page was asked for.
  const scoped = Boolean(options.study || options.model);
  const taken = new Map<string, number>();
  const out: Hit[] = [];
  const pool = hits.slice(0, Math.max(60, limit * 8));
  while (out.length < limit && pool.length) {
    let best = 0;
    let value = -1;
    pool.forEach(({ passage, score }, i) => {
      const adjusted = scoped ? score : score * 0.72 ** (taken.get(pageOf(passage)) ?? 0);
      if (adjusted > value) {
        value = adjusted;
        best = i;
      }
    });
    const [hit] = pool.splice(best, 1);
    taken.set(pageOf(hit.passage), (taken.get(pageOf(hit.passage)) ?? 0) + 1);
    out.push({ passage: hit.passage, score: Math.round(value * 1000) / 1000 });
  }
  return out;
}

/* ── Questions about the platform ───────────────────────────────────────── */

/** Words that ask the same thing about the platform; the first one stands for the group. */
const CONCEPTS = new Map(
  [
    "trust reliable reliability accurate accuracy believe credible credibility trustworthy correct right confident confidence faith valid dependable rely",
    "forecast forecasts prediction predictions predict predicts predicting future",
    "free cost costs pay paid payment charge fee fees subscription price paywall",
    "fund funds funded funding funder funders finance financed finances sponsor sponsors sponsored pays money",
    "cite citation citing cited reference referencing credit attribute attribution acknowledge",
    "licence license licensing licences reuse reused republish copyright commercial commercially",
    "download downloads downloading export exporting csv excel xlsx spreadsheet",
    "upload uploads uploading submit submitting contribute contributing import send",
    "account register registration signup login login signin log sign",
    "make made built build builds create created creator creators develop developed developer developers behind runs run maintain maintains maintained owner owns operates",
    "contact email reach write feedback support",
    "chart charts graph graphs plot plots figure figures diagram",
    "share sharing link",
    "save saving saved keep store",
    "country countries region regions nation geographic geography",
    "year years period horizon timeframe",
    "current recent latest updated update date fresh old often",
    "platform site website portal page iamparis iampari",
    "band shaded shading shade range area envelope",
    "disagree agree disagreement differ differs different differences diverge contradict vary varies",
    "bot assistant chatbot ai chat chats conversation conversations you",
    "language languages translate translated translation french german greek spanish",
    "sector sectors",
    "api programmatic programmatically endpoint python script",
    "studio",
    "number numbers figures result results data dataset datasets value values",
    "privacy private personal cookie cookies gdpr track tracking",
    "bug error mistake wrong broken problem report",
  ].flatMap((group) => {
    const members = group.split(" ");
    return members.map((word) => [word, `=${members[0]}`] as const);
  }),
);
/** Words that say nothing on their own but separate the questions about the platform. */
const FAQ_STOP = new Set(
  (
    "a an and are as at be but by can could did do does for from had has have i if im in into is it its " +
    "just me my of on or our please so some that the their them there these they this those to us was we " +
    "were will with would your am s t ve ll re d about tell know want like would get give show should " +
    "really actually exactly any all here hi hello hey thanks ok okay also much many very than then such come may might don doesn isn aren won each other anything something"
  ).split(" "),
);
/** Words in which two ways to ask the same thing about a subject often differ. */
const SUBJECT_STOP = new Set(
  (
    "still ever really already possible possibl able enough today now then way best better take takes work " +
    "happen matter effect impact role future have go come become there one two while actually really often quickly"
  )
    .split(" ")
    .map(stem),
);
const faqTokens = (text: string) => [
  ...new Set(
    raw(text)
      .filter((w) => !FAQ_STOP.has(w))
      .map((w) => CONCEPTS.get(w) ?? stem(w)),
  ),
];
/** The words of a question about a study's subject. */
function subjectTokens(text: string) {
  return [...new Set(tokens(text).filter((w) => !SUBJECT_STOP.has(w)))];
}
const fill = (text: string) =>
  text.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    key === "builtAt"
      ? new Date(knowledge.builtAt).toLocaleDateString("en-GB", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })
      : String(knowledge.totals[key] ?? ""),
  );
const checked = curated.faqs.map((faq) => ({
  study: faq.study,
  asks: faq.ask.map(faq.study ? subjectTokens : faqTokens),
  wordings: new Set(faq.ask.map((ask) => raw(ask).join(" "))),
  patterns: (faq.patterns ?? []).map((pattern) => new RegExp(pattern, "i")),
  faq: {
    id: faq.id,
    headline: fill(faq.headline),
    text: fill(faq.text),
    sources: faq.sources.map((source, i) => ({ n: i + 1, kind: "page" as const, ...source })),
    followups: faq.followups,
  } satisfies Faq,
}));
const faqs = checked.filter(({ study }) => !study);
const subjects = checked.filter(({ study }) => study);
const faqFrequency = new Map<string, number>();
for (const { asks } of faqs)
  for (const word of new Set(asks.flat()))
    faqFrequency.set(word, (faqFrequency.get(word) ?? 0) + 1);
const faqWords = [...faqFrequency.keys()].filter((w) => w.length > 3 && w[0] !== "=");
const conceptWords = [...CONCEPTS.keys()].filter((w) => w.length > 4);
/** Rare words weigh more. One no question uses weighs most: it makes the message about something else. */
const faqWeight = (word: string) => {
  const n = faqFrequency.get(word);
  // A word of climate and energy makes it a question for the studies.
  if (!n) return related.has(word) || /\d/.test(word) ? 8 : postings.has(word) ? 6 : 3;
  return (
    0.35 +
    Math.log(1 + faqs.length / n) * (/^(what|how|who|why|when|where|which)$/.test(word) ? 0.35 : 1)
  );
};
const weigh = (words: Iterable<string>) => {
  let sum = 0;
  for (const word of words) sum += faqWeight(word);
  return sum;
};
const CONFIDENT = 0.7;
const LEAD = 0.03;

/** Every curated answer, for menus and tests. */
export const faqList = (): Faq[] => checked.map(({ faq }) => faq);
export const faqById = (id: string): Faq | undefined =>
  checked.find(({ faq }) => faq.id === id)?.faq;

const subjectFrequency = new Map<string, number>();
for (const { asks } of subjects)
  for (const word of new Set(asks.flat()))
    subjectFrequency.set(word, (subjectFrequency.get(word) ?? 0) + 1);
/** A word none of these wordings uses names something they do not talk about. */
const subjectWeight = (word: string) => {
  const n = subjectFrequency.get(word);
  return n ? 0.5 + Math.log(1 + subjects.length / n) : 5;
};
const SUBJECT_CONFIDENT = 0.85;
/**
 * The checked finding that answers a question asked without naming the study, only in very nearly
 * one of its own wordings: a word it does not know, a year, or a quantity with a place leaves the
 * question to the data and the studies.
 */
function matchSubject(plain: string): { faq: Faq; score: number } | undefined {
  if (LISTS.test(plain) || wantsFigures(plain)) return undefined;
  const said = subjectTokens(plain);
  if (said.length < 2) return undefined;
  const shared = (word: string, others: string[]) =>
    others.includes(word) ? 1 : others.some((other) => related.get(word)?.has(other)) ? 0.7 : 0;
  const weight = (words: string[], others?: string[]) =>
    words.reduce((sum, word) => sum + subjectWeight(word) * (others ? shared(word, others) : 1), 0);
  let best: { faq: Faq; score: number } | undefined;
  let second = 0;
  for (const { faq, asks } of subjects) {
    let score = 0;
    for (const ask of asks) {
      if (said.filter((word) => ask.includes(word)).length < 2) continue;
      score = Math.max(
        score,
        (weight(said, ask) + weight(ask, said)) / (weight(said) + weight(ask)),
      );
    }
    if (score > (best?.score ?? 0)) {
      second = best?.score ?? 0;
      best = { faq, score };
    } else if (score > second) second = score;
  }
  if (!best || best.score < SUBJECT_CONFIDENT || best.score - second < LEAD) return undefined;
  return { faq: best.faq, score: Math.round(best.score * 1000) / 1000 };
}

/**
 * The curated answer to a question about the platform, only when the question is clearly that
 * one: nearly all it says, and nearly all one known wording says, must agree. A message with a
 * subject of its own ("CO2 emissions in Greece in 2030") matches nothing.
 */
export function matchFaq(text: string): { faq: Faq; score: number } | undefined {
  const plain = text.replace(/\s+/g, " ").trim();
  if (!plain || plain.length > 220) return undefined;
  const words = raw(plain).join(" ");
  const exact =
    checked.find(({ wordings }) => wordings.has(words)) ??
    checked.find(({ patterns }) => patterns.some((pattern) => pattern.test(plain)));
  if (exact) return { faq: exact.faq, score: 1 };
  // A question about one model or project is about that, whatever else it says.
  if (namedModels(plain).size || namedProjects(plain).size) return undefined;
  const said = new Set(
    faqTokens(plain).map((word) => {
      if (word[0] === "=" || faqFrequency.has(word)) return word;
      // "reliabel", "downlaod": a slip in a word these questions turn on. A real word of the
      // site's own vocabulary is not a slip.
      if (postings.has(word)) return word;
      const concept = nearest(word, conceptWords, () => 1);
      if (concept) return CONCEPTS.get(concept)!;
      return nearest(word, faqWords, (w) => faqFrequency.get(w) ?? 0) ?? word;
    }),
  );
  if (!said.size) return matchSubject(plain);
  const whole = weigh(said);
  let best: { faq: Faq; score: number } | undefined;
  let second = 0;
  for (const { faq, asks } of faqs) {
    let score = 0;
    for (const ask of asks) {
      const both = weigh(ask.filter((word) => said.has(word)));
      if (both) score = Math.max(score, (2 * both) / (whole + weigh(ask)));
    }
    if (score > (best?.score ?? 0)) {
      second = best?.score ?? 0;
      best = { faq, score };
    } else if (score > second) second = score;
  }
  if (!best || best.score < CONFIDENT || best.score - second < LEAD) return matchSubject(plain);
  return { faq: best.faq, score: Math.round(best.score * 1000) / 1000 };
}

/* ── Studies and models ─────────────────────────────────────────────────── */

/** A study in short: what it is, what it found and what it asked. `code` as in data/studies.json. */
export function studyBrief(code: string): StudyBrief | undefined {
  const study = Object.hasOwn(knowledge.studies, code) ? knowledge.studies[code] : undefined;
  if (!study) return undefined;
  const { title, path, project, summary, questions } = study;
  const page = study.findings[0]?.path ?? path;
  const findings =
    curated.findings[code]?.map(({ text }) => ({ text, path: page })) ?? study.findings;
  const { models, years, status, licence, citation, updated } = study;
  return {
    title,
    path,
    project,
    summary,
    findings,
    questions,
    models,
    years,
    status,
    licence,
    updated,
    citation,
  };
}

/** A model's record, for a profile or side by side with another. `id` as in the model registry. */
export function modelSheet(id: string): ModelSheet | undefined {
  const model = Object.hasOwn(knowledge.models, id) ? knowledge.models[id] : undefined;
  if (!model) return undefined;
  const { name, path, longName, institute, type, summary, facts, covers, lacks, studies } = model;
  return { name, path, longName, institute, type, summary, facts, covers, lacks, studies };
}

const index = Object.entries(knowledge.models)
  .map(([id, { name, type, institute, projects }]) => ({ id, name, type, institute, projects }))
  .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }));
/** Every model on the site, by name. */
export const modelIndex = (): {
  id: string;
  name: string;
  type?: string;
  institute?: string;
  projects: string[];
}[] => index;
