// Build data/knowledge.json: what the IAM PARIS site says, cut into short passages the assistant can
// search, quote and cite, plus a brief per study and a sheet per model.
//
// Nothing is re-implemented where the site has a pure module for it: this script imports the
// frontend's own code for model coverage, documentation sections, study metadata, citations, data
// stories and the documentation's table of contents, and feeds it the same public CMS items and
// results API answers the pages load. Reads are anonymous GETs (the results API's `distinct` is a
// POST that only reads). Draft records are dropped even where the CMS would serve them.
//
//   node scripts/build_knowledge.mjs [path-to-i2amparis-frontend]
//
// Rerun when studies, models or the site's texts change. It also checks data/faq.json: every
// piece of evidence that quotes a site file must still be in that file.
import { registerHooks } from "node:module";
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const frontend = resolve(process.argv[2] ?? "../../i2amparis-frontend");
const lib = resolve(frontend, "src/lib");
if (!existsSync(resolve(lib, "models/coverage/build.js"))) {
  console.error(
    `No redesigned IAM PARIS frontend at ${frontend}. Pass its path as the first argument.`,
  );
  process.exit(1);
}
const CMS = process.env.IAM_CMS_URL || "https://cms.iamparis.eu";
const SITE = "https://iamparis.eu";

/* ── The frontend's modules in plain Node ───────────────────────────────── */

// Components, pictures and SvelteKit's virtual modules are not needed here: a component stands for
// its own file path (so the documentation list leads to its source), the rest for nothing.
registerHooks({
  resolve(specifier, context, next) {
    if (/^\$(app|env)\//.test(specifier)) return { url: `stub:${specifier}`, shortCircuit: true };
    if (/\.(svelte|png|jpg|webp|svg|css|md\?raw)$/.test(specifier)) {
      let url = specifier;
      try {
        url = next(specifier.replace("?raw", ""), context).url;
      } catch {
        // A picture that is not there matters to the site, not to this script.
      }
      return { url: `stub:${url}`, shortCircuit: true };
    }
    if (specifier.endsWith(".json"))
      return { ...next(specifier, context), importAttributes: { type: "json" } };
    try {
      return next(specifier, context);
    } catch (error) {
      // Vite finds a file without its extension; Node does not.
      for (const end of [".js", ".ts", "/index.js", "/index.ts"]) {
        try {
          return next(specifier + end, context);
        } catch {
          // Try the next ending.
        }
      }
      throw error;
    }
  },
  load(url, context, next) {
    if (!url.startsWith("stub:")) return next(url, context);
    return {
      format: "module",
      shortCircuit: true,
      source:
        `export default ${JSON.stringify(url.slice(5))};` +
        "export const env = {}, browser = false, dev = false, building = false, version = '', base = '', assets = '', DIRECTUS_INTERNAL_URL = '', page = {}, navigating = {}, updated = {};" +
        "export const goto = () => {}, invalidateAll = () => {}, invalidate = () => {};" +
        "export const resolve = (path) => `/${path}`;",
    };
  },
});
// Svelte's runes, for the modules that keep state: a plain value does.
globalThis.$state = Object.assign((value) => value, { raw: (value) => value });
globalThis.$derived = Object.assign((value) => value, { by: (compute) => compute() });
const at = (path) => import(pathToFileURL(resolve(lib, path)).href);
const { COVERAGE_READS, buildCoverage } = await at("models/coverage/build.js");
const { openCoverage } = await at("models/coverage/index.js");
const { coverageView } = await at("models/coverageView.js");
const { docSections, repositoryUrl } = await at("models/docSections.js");
const { fullName, instituteName, modelProjects } = await at("models/list.js");
const { projectSummary } = await at("projects/projects.js");
const { buildStudyMetadata } = await at("utils/data/studyView.js");
const { getStudyDataProfile, getStudyYearRange } = await at(
  "utils/api/iamc-data-pipeline/studyProfiles.server.js",
);
const { DOC_PAGES } = await at("components/docs/docs.js");
const { STORIES } = await at("insights/stories/specs.js");
const { computeFacts, fillFacts } = await at("insights/stories/engine.js");
const { loadStoryData } = await at("server/storyData.js");
const { FULL_DATASET_URL } = await at("config/datasets.js");

const site = (path) => readFileSync(resolve(frontend, path), "utf8").replace(/\r\n?/g, "\n");
const data = (name) =>
  JSON.parse(readFileSync(new URL(`../data/${name}.json`, import.meta.url), "utf8"));

async function items(collection, fields) {
  const url = `${CMS}/items/${collection}?limit=-1&fields=${fields.join(",")}`;
  const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw new Error(`${collection}: the CMS answered ${response.status}`);
  return (await response.json()).data;
}

/* ── HTML to text ───────────────────────────────────────────────────────── */

const ENTITIES = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  deg: "°",
  euro: "€",
  pound: "£",
  minus: "−",
  times: "×",
  middot: "·",
  bull: "•",
  rarr: "→",
  larr: "←",
  le: "≤",
  ge: "≥",
  asymp: "≈",
  plusmn: "±",
  frac12: "½",
  sup2: "²",
  sup3: "³",
  micro: "µ",
  eacute: "é",
  egrave: "è",
  agrave: "à",
  aacute: "á",
  iacute: "í",
  oacute: "ó",
  uacute: "ú",
  ntilde: "ñ",
  ccedil: "ç",
  uuml: "ü",
  ouml: "ö",
  auml: "ä",
  Ouml: "Ö",
  ocirc: "ô",
  szlig: "ß",
  scaron: "š",
  Scaron: "Š",
  shy: "",
  zwnj: "",
  lrm: "",
  rlm: "",
  ensp: " ",
  emsp: " ",
  thinsp: " ",
  alpha: "α",
  Iota: "Ι",
  Alpha: "Α",
  Mu: "Μ",
  sect: "§",
  Uuml: "Ü",
  Oacute: "Ó",
  gamma: "γ",
  ordm: "º",
  rho: "ρ",
  Omega: "Ω",
  Lambda: "Λ",
  mu: "μ",
  sigma: "σ",
  phi: "φ",
  eta: "η",
  aelig: "æ",
  delta: "δ",
  atilde: "ã",
  acirc: "â",
  ecirc: "ê",
  Aacute: "Á",
  sim: "~",
  Eacute: "É",
  euml: "ë",
  beta: "β",
  theta: "θ",
  iuml: "ï",
  icirc: "î",
  ucirc: "û",
  oslash: "ø",
  Delta: "Δ",
  Sigma: "Σ",
  epsilon: "ε",
  aring: "å",
  ne: "≠",
  infin: "∞",
  sum: "∑",
  reg: "",
  copy: "©",
  trade: "",
};
const unknownEntities = new Set();
const decode = (text) =>
  text.replace(/&(#x?[0-9a-f]+|\w+);/gi, (whole, name) => {
    if (name[0] === "#") {
      const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return Number.isFinite(code) ? String.fromCodePoint(code) : " ";
    }
    if (name in ENTITIES) return ENTITIES[name];
    unknownEntities.add(name);
    return whole;
  });
const tidy = (text) =>
  decode(text)
    // Word pastes "ΙΑΜ" in Greek capitals; invisible direction marks come along with it.
    .replace(/ΙΑΜ/g, "IAM")
    .replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff\u00ad]/g, "")
    .replace(/\\n/g, " ")
    .replace(/[\s\u00a0]+/g, " ")
    .replace(/\s+([,.;:!?)])(?=\s|$)/g, "$1")
    .replace(/([(“‘])\s+/g, "$1")
    .replace(/(\S)\s+”/g, "$1”")
    .trim();
/** Inline tags vanish (editors wrap single letters in them); any other tag parts two words. */
const INLINE = /<\/?(span|strong|b|em|i|u|a|sub|sup|font|small|code|mark|abbr)\b[^>]*>/gi;
const plain = (html) =>
  tidy(
    String(html ?? "")
      .replace(/<(dt|dd|td|th|p|div|li|br)\b/gi, " <$1")
      .replace(INLINE, "")
      .replace(/<[^>]*>/g, " "),
  );

/** A table as one line per row: "CP_Price. 2030 target: Current policy; Description: …". */
function tableLines(html) {
  const rows = [...html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((row) => ({
    head: !/<td\b/i.test(row[1]),
    cells: [...row[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => plain(c[1])),
  }));
  const used = rows.filter((row) => row.cells.some(Boolean));
  if (used.length < 2) return used.map((row) => row.cells.filter(Boolean).join(" "));
  const [header, ...body] = used;
  // The CMS editor often writes the header as an ordinary row: short cells above long ones.
  const named = header.head || header.cells.every((cell) => cell.length < 45);
  return (named ? body : used).map((row) => {
    const [first, ...rest] = /^#?$/.test(header.cells[0] ?? "") ? row.cells.slice(1) : row.cells;
    const names = /^#?$/.test(header.cells[0] ?? "") ? header.cells.slice(1) : header.cells;
    const facts = rest
      .map((cell, i) => {
        const value = cell.replace(/\.$/, "");
        return value && named && names[i + 1] ? `${names[i + 1]}: ${value}` : value;
      })
      .filter(Boolean);
    return [first, facts.join("; ")].filter(Boolean).join(": ");
  });
}

/** HTML as [{ level, title, lines }]: a piece per heading, its paragraphs and list items in order. */
function pieces(html) {
  const marked = String(html ?? "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|svg|iframe|button)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<img\b[^>]*>/gi, " ")
    .replace(/<table\b[\s\S]*?<\/table>/gi, (table) =>
      tableLines(table)
        .map((line) => `\n\u0002${line.replace(/</g, "&lt;")}\n`)
        .join(""),
    )
    .replace(
      /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi,
      (_, level, inner) => `\n\u0001${level}${plain(inner)}\n`,
    )
    // Line breaks inside the source are spaces; only the tags below start a new line.
    .replace(/<li\b[^>]*>\s*(<(p|div)\b[^>]*>)?/gi, "\n\u0002")
    .replace(
      /<\/?(p|div|section|ul|ol|dl|dt|dd|br|hr|tr|blockquote|figure|figcaption|article)\b[^>]*>/gi,
      "\n",
    );
  const out = [{ level: 0, title: "", lines: [] }];
  for (const raw of marked.split("\n")) {
    if (raw[0] === "\u0001") {
      out.push({ level: Number(raw[1]), title: tidy(raw.slice(2)), lines: [] });
      continue;
    }
    const item = raw[0] === "\u0002";
    const text = plain(raw.replace(/[\u0001\u0002]/g, ""));
    if (text) out.at(-1).lines.push({ text, item });
  }
  return out;
}
/** Source files break lines inside a paragraph: join those before cutting at tags. */
const oneLine = (html) => html.replace(/\s*\n\s*/g, " ");

/* ── Passages ───────────────────────────────────────────────────────────── */

const words = (text) => text.split(/\s+/).filter(Boolean).length;
const closed = (value, text = value.replace(/[,;]\s*$/, "")) =>
  /[.!?:;…]["”’)]?$/.test(text) ? text : `${text}.`;
const ABBREVIATION =
  /(?:\b(?:e\.g|i\.e|et al|vs|cf|etc|approx|Fig|Figs|Eq|No|Nos|Dr|Prof|St|Mt|Vol|pp|ca|incl|resp|Ref|Sect|Chap|U\.S|D)|(?<![°\w])[A-Z])\.$/;
/** Sentences, not broken at "et al.", "e.g.", initials or decimals. */
function sentences(text) {
  const out = [];
  let start = 0;
  for (const m of text.matchAll(/[.!?]["”’)]?\s+(?=["“‘(]?[\p{Lu}\d])/gu)) {
    const end = m.index + m[0].trimEnd().length;
    const sentence = text.slice(start, end);
    if (ABBREVIATION.test(sentence)) continue;
    out.push(sentence.trim());
    start = m.index + m[0].length;
  }
  out.push(text.slice(start).trim());
  return out.filter(Boolean);
}
/** Sentences that only point at a picture or a button say nothing here. */
const POINTER =
  /\b(figures?|graphs?|charts?|tables?|image|map|link)s?\b[^.]{0,40}\b(below|above|here)\b|\b(shown|seen|see|displayed|described|listed|presented|found) (in the (figure|table|graph)s? )?(below|above)\b|^you can (also )?explore\b|\bnext pages? in this workspace\b|^(source|image|figure \d+|photo)\s*:|^https?:\/\/\S+$|\bclick (here|on)\b|\bavailable here\b|^different columns\b|^(the (following )?|these )?(figures?|tables?|graphs?)( \d+)? (below|shows?|describes|illustrates?|depicts?|summari[sz]es)\b.{0,220}$|^(explore|take a closer look|dive into|for a deeper)\b|:$/i;
const useful = (sentence) =>
  !(POINTER.test(sentence) && words(sentence) < 26) &&
  !/^(image|image\.|screenshot.*|n\/?a|tbd|lorem ipsum.*)$/i.test(sentence) &&
  /\p{L}{2}/u.test(sentence);

const TARGET = 115;
const MOST = 165;
const LEAST = 60;
/** Lines as texts of about 60 to 160 words, cut at sentence ends. */
function cut(lines, { atoms = false } = {}) {
  const parts = lines.flatMap(({ text, item }) =>
    (atoms || (item && words(text) < 40) ? [closed(text)] : sentences(closed(text))).filter(useful),
  );
  // A sentence of a whole table or an endless list is cut at its semicolons, then anywhere.
  const units = parts.flatMap((part) => {
    if (words(part) <= MOST) return [part];
    const out = [""];
    const pieces = part.split(/(?<=[;,])\s+/).flatMap((piece) => {
      const said = piece.split(/\s+/);
      return Array.from({ length: Math.ceil(said.length / TARGET) }, (_, i) =>
        said.slice(i * TARGET, (i + 1) * TARGET).join(" "),
      );
    });
    for (const piece of pieces) {
      if (words(out.at(-1)) + words(piece) > TARGET) out.push("");
      out[out.length - 1] = `${out.at(-1)} ${piece}`.trim();
    }
    return out;
  });
  const out = [];
  for (const unit of units) {
    const last = out.at(-1);
    const both = last ? words(last) + words(unit) : Infinity;
    if (last && (both <= TARGET || (words(last) < LEAST && both <= MOST)))
      out[out.length - 1] = `${last} ${unit}`;
    else out.push(unit);
  }
  // A short tail joins the passage before it when there is room.
  if (
    out.length > 1 &&
    words(out.at(-1)) < LEAST / 2 &&
    words(out.at(-2)) + words(out.at(-1)) <= MOST
  )
    out.splice(-2, 2, `${out.at(-2)} ${out.at(-1)}`);
  return out;
}

const passages = [];
const seen = new Set();
const ids = new Set();
const slug = (text) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48)
    .replace(/-$/, "");
/** Add texts under one address. Repeated texts are kept once: the first page that says it. */
function add(base, texts, least = 8) {
  let kept = 0;
  for (const text of texts.flatMap((t) => (words(t) > MOST ? cut([{ text: t }]) : [t]))) {
    const key = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
    if (words(text) < least || seen.has(key)) continue;
    seen.add(key);
    const root = [
      base.kind,
      base.study ?? base.model ?? base.project ?? slug(base.title),
      slug(base.heading ?? ""),
    ]
      .filter(Boolean)
      .join(":");
    let id = root;
    for (let n = 2; ids.has(id); n++) id = `${root}-${n}`;
    ids.add(id);
    const { kind, title, heading, path, url, study, model, project } = base;
    passages.push({
      id,
      kind,
      title,
      heading: heading || undefined,
      text,
      path,
      url,
      study,
      model,
      project,
    });
    kept++;
  }
  return kept;
}

/* ── Studies ────────────────────────────────────────────────────────────── */

const catalogue = data("studies").studies;
const text = (value) => plain(value);
const list = (values, most = 12) =>
  values.length > most
    ? `${values.slice(0, most).join(", ")} and ${values.length - most} more`
    : values.join(", ");
const loose = (value) =>
  value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Sections that set the scene rather than report a result. */
const SCENE =
  /^(introduction|background|context|overview|methods?|methodology|approach|motivation|aims?|objectives?|references?|acknowledge?ments?|about|limitations?|scenarios?|scenario (design|description|definition).*|.*scenario design|.*(what|how) we modelled.*|modelling (approach|framework|setup).*|research questions?|study design|further reading|next steps|data|models?( used)?|the (models?|case).*|.*(caveats|limits of).*)$/i;
const RESULT =
  /\b(results?|find(s|ings?)?|found|shows?|suggests?|indicates?|reveals?|emphasi[sz]es?|reach(es|ing)?|falls?|fell|drops?|declines?|decreas\w+|increas\w+|rises?|reduc\w+|grows?|higher|lower|larger|smaller|more than|less than|cannot|remains?|requires?|leads? to|would|dominat\w+|doubles?|halv\w+|cheaper|costs?)\b/i;
const HARD =
  /\b(we (used|designed|ran|assume|developed|conducted)|is assumed|are assumed|scenario (assumes|explor)|this (study|section|page|figure|graph) (is|uses|describes|presents|explores|examines|assesses)|refers to|for example|workshops?|stakeholders?|figure \d|deliverable)\b/i;
/** A finding stands alone: "Additionally, all models agree" loses the word that ties it to the one before. */
const alone = (sentence) =>
  sentence
    .replace(
      /^(additionally|however|for instance|firstly|finally|overall|alternatively|notably|hence|though|moreover), (?=\S)/i,
      "",
    )
    .replace(/^\p{Ll}/u, (letter) => letter.toUpperCase());
/** How much a sentence reads like a finding. */
function findingScore(sentence, { heading, index }) {
  const n = words(sentence);
  if (n < 9 || n > 60 || /[?:]$/.test(sentence)) return -9;
  let score = 0;
  if (RESULT.test(sentence)) score += 2;
  if (/\d+(\.\d+)?\s?(%|°C|Gt|Mt|GW|TWh|EJ|€|billion|million|per cent)|€\s?\d/.test(sentence))
    score += 2;
  if (
    /^(overall|in (summary|conclusion|contrast)|results|the (results|analysis|study|findings)|all models)\b/i.test(
      sentence,
    )
  )
    score += 1.5;
  if (/conclu|key (finding|result|message)|takeaway|implication|mean for/i.test(heading))
    score += 1.5;
  if (HARD.test(sentence)) score -= 3;
  if (
    /^(this|these|it|they|such|here|however|moreover|additionally|similarly|therefore|thus|also|while the former)\b/i.test(
      sentence,
    )
  )
    score -= 1;
  if (SCENE.test(heading)) score -= 2;
  return score - index * 0.05;
}
/**
 * Findings picked by hand where the automatic choice misses the point: the start of each sentence
 * as the study's page writes it. One that no longer matches is reported, so edits are noticed.
 */
const PICKED = {
  "world-headed": [
    "Current policy constrained scenarios reach levels",
    "These ranges are slightly lower than the Current Policy",
    "Across the range of scenarios considered, median 2100",
    "NDC constrained scenarios give lower 2100",
    "The use of CCS is found to be significantly higher",
  ],
  "eu-headed": [
    "Between 2020 and 2030, models project a reduction",
    "These figures show the EU will reach the former",
    "In 2050, the median EU CO2 emissions are about",
    "Energy supply is the largest contributor of emissions cuts",
    "These findings indicate that current policies are not enough to drive",
  ],
  "index-decomp": [
    "Renewables are employed with varying magnitude",
    "The contribution of the fossil CO2 intensity reduction",
    "The application of CCS to reduce emissions starts in 2035",
    "The share of nuclear in the power mix decreases",
  ],
  "covid-rec": [
    "Results indicate that the optimal allocation of COVID-19",
    "For the EU, and depending on the three models",
    "Packages in the United States and India",
    "Overall, our results suggest that the recovery response",
  ],
  "net-zero": [
    "The results of the study emphasise that the EU should phase out",
    "Among all examined sectors, the energy-supply sector",
    "Additionally, all models agree that the power sector",
    "However, all modelled pathways indicate",
    "For instance, some models emphasised",
  ],
  "ndcs-impacts": [
    "Focusing on the industry sector, the NDC-constrained",
    "The projected emission reductions accelerate in the period after 2030",
    "This variance increases even more in the long-term",
    "The combination of NDCs and LTTs, though",
  ],
  "industrial-transf": [
    "In the trade scenarios, 12-21% of global crude steel",
    "15-26 Mt/a of hydrogen consumption is relocated",
    "All three scenarios achieve near-zero emissions in 2050",
    "The share of secondary production increases",
  ],
  afolu: [
    "Results show that the average forests-based mitigation potential",
    "Regional potentials in terms of A/R and RDF differ",
    "This study shows that forests-based mitigation is limited",
  ],
  "energy-systems": [
    "In the “Familiar World” narrative, the total capacity",
    "By comparing the total cost of electricity supply between",
    "Under the “Unified World” narrative, results show that the Centralized case is more",
    "This underscores the importance of early citizen action",
  ],
  "decarb-potentials": [
    "Our results show that the application of a FiT scheme",
    "Similarly to Greece, applying a FiT scheme",
    "By 2050, Greece’s total annual power generation will rely",
    "The energy transition in Greece relies heavily",
  ],
  "power-people": [
    "We found that under the “Unified World” narrative",
    "In France, a FiT scheme with a fixed rate",
    "In Greece, a FiT policy with a fixed rate",
    "Notably, a FiT policy achieves more than double",
  ],
  "study-2": [
    "Firstly, it is feasible to construct 100% renewable",
    "This study found that renewable energy systems are less reliant",
    "The design of future renewable energy systems must",
    "The study demonstrates the need to expand the scope",
  ],
  "study-6": [
    "We find that model projections based on NDCs and LTTs",
    "Model differences are more evident in these latter two",
  ],
  "study-3": [
    "Differences between GCAM and PROMETHEUS are less pronounced",
    "TIAM’s perfect foresight on the other hand",
  ],
  // Their pages describe the scenarios and give no results yet.
  "study-1": [],
  "study-4": [],
  "study-7": [],
  decipher: [],
  "transience-basque-case": [
    "Three Basque industrial sectors, three different",
    "Hybrid electrification is the most competitive option",
    "Full electrification becomes more attractive",
    "Natural gas falls from around",
  ],
  "transience-rotterdam-case": [
    "Decarbonising Rotterdam's chemical cluster",
    "Climate change impacts across the whole life cycle",
    "One feature of the pathway shapes everything",
    "The main finding is methodological",
  ],
};

const [workspaces, policies, harmonisation, sitePages] = await Promise.all([
  items("workspaces", [
    "*",
    "project_id.projects_id.slug",
    "project_id.projects_id.name",
    "model_id.models_id.id",
    "model_id.models_id.modelName",
    "publication_id.publications_id.title",
    "publication_id.publications_id.doi",
    "publication_id.publications_id.key_findings",
  ]),
  items("page_policy", ["workspace.slug", "blocks.collection", "blocks.item.*"]),
  items("page_harmonization", ["workspace.slug", "blocks.collection", "blocks.item.*"]),
  items("Page", [
    "status",
    "name",
    "page_sections.item:page_section.components.item:page_component.type",
    "page_sections.item:page_section.components.item:page_component.status",
    "page_sections.item:page_section.components.item:page_component.metadata",
  ]),
]);
const pages = sitePages.filter((page) => page.status === "published");
const contentOf = (records, study) =>
  records
    .filter((page) => page.workspace?.slug === study)
    .flatMap((page) => page.blocks ?? [])
    .filter((block) => block.collection === "block_content" && block.item?.Content)
    .map((block) => block.item.Content)
    .join("\n");

const studies = {};
const missed = [];
for (const workspace of workspaces) {
  if (workspace.status !== "published" || !workspace.slug) continue;
  const known = catalogue.find((study) => study.slug === workspace.slug);
  const owner = (workspace.project_id ?? []).map((l) => l?.projects_id).find((p) => p?.slug);
  if (!known || !owner) {
    console.warn(`Not in data/studies.json, or without a project: ${workspace.slug}`);
    continue;
  }
  const base = `/results/${owner.slug}/${workspace.slug}`;
  const title = tidy(workspace.title);
  const demo = /^demo\b/i.test(title);
  const profile = await getStudyDataProfile(workspace.internal_name);
  const years = await getStudyYearRange(workspace.internal_name, profile);
  const meta = buildStudyMetadata({ workspace, profile, yearRange: years });
  const about = { kind: "study", title, study: known.code, project: owner.slug };
  const summary = closed(text(workspace.description));
  const questions = meta.research_questions.map(tidy);

  const explainer = pieces(oneLine(contentOf(policies, workspace.slug)));
  const candidates = [];
  let parent = "";
  if (!demo) {
    add({ ...about, heading: "About this study", path: `${base}/policy_questions` }, [
      [
        `${title} is a study of the ${meta.projects.map((p) => p.name).join(" and ")} project${meta.projects.length > 1 ? "s" : ""}: ${summary}`,
        questions.length ? `It asks: ${questions.slice(0, 4).join(" ")}` : "",
      ]
        .filter(Boolean)
        .join(" "),
    ]);
    explainer.forEach((piece) => {
      if (piece.level && piece.level <= 2) parent = piece.title;
      const heading = piece.title
        ? piece.level > 2 &&
          parent &&
          loose(parent) !== loose(title) &&
          // Two whole questions in one heading help nobody.
          `${parent}: ${piece.title}`.length < 110
          ? `${parent}: ${piece.title}`
          : piece.title
        : "";
      const own = loose(heading) === loose(title) ? "" : heading;
      const references = /^(references?|further reading|bibliography)$/i.test(piece.title);
      if (references) return;
      add({ ...about, heading: own, path: `${base}/policy_questions` }, cut(piece.lines));
      // The page's own headline is often its main finding ("Without CO₂ pipelines, …").
      if (piece.level === 1 && !own.endsWith("?") && words(own) > 7)
        candidates.push({ text: closed(own), score: 9, order: candidates.length });
      piece.lines
        .flatMap((line) => sentences(closed(line.text)))
        .filter(useful)
        .forEach((sentence, index) =>
          candidates.push({
            text: sentence,
            score: findingScore(sentence, { heading: own, index }),
            order: candidates.length,
            heading: own,
          }),
        );
    });

    let section = "";
    for (const piece of pieces(oneLine(contentOf(harmonisation, workspace.slug)))) {
      if (piece.level && piece.level <= 2) section = piece.title;
      const heading =
        piece.title && piece.title !== section ? `${section}: ${piece.title}` : section;
      for (const line of piece.lines)
        for (const sentence of sentences(closed(line.text)).filter(useful))
          // Only a hand-picked finding comes from this page.
          candidates.push({
            text: sentence,
            score: -9,
            order: candidates.length,
            page: "harmonization",
          });
      add(
        {
          ...about,
          heading: `Harmonisation${heading ? `: ${heading}` : ""}`,
          path: `${base}/harmonization`,
        },
        cut(piece.lines),
      );
    }

    // What the Documents page says: the data, the papers and their key findings, licence and citation.
    const d = meta.data;
    add({ ...about, heading: "What the data covers", path: `${base}/library` }, [
      [
        `The data of ${title}`,
        `comes from ${d.models.length === 1 ? "one model" : `${d.models.length} models`} (${list(
          d.models.map((m) => m.name),
          20,
        )}).`,
        d.scenarios.length ? `Scenarios: ${list(d.scenarios)}.` : "",
        d.regions.length ? `Regions: ${list(d.regions)}.` : "",
        d.time_horizon ? `Years: ${d.time_horizon}.` : "",
        d.variable_count ? `It has ${d.variable_count} variables.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    ]);
    const cite = meta.cite_with_url
      ? `${meta.citation} ${SITE}${base}/policy_questions`
      : meta.citation;
    add({ ...about, heading: "How to cite this study", path: `${base}/library` }, [
      [
        `Cite ${title} as: ${cite}`,
        meta.authors.length
          ? `Authors: ${list(
              meta.authors.map((a) => a.name),
              20,
            )}.`
          : "",
        meta.status ? `Status: ${meta.status.label}. ${meta.status.note ?? ""}`.trim() : "",
        meta.licence
          ? `Licence: ${meta.licence}. Charts and text may be reused with attribution.`
          : "The page states no licence for this study. The full IAM PARIS dataset on Zenodo is licensed under CC BY 4.0.",
      ]
        .filter(Boolean)
        .join(" "),
    ]);
    for (const reference of meta.references) {
      const findings = tidy(reference.key_findings ?? "");
      add(
        {
          ...about,
          heading: tidy(reference.title).slice(0, 140),
          path: `${base}/library`,
          url: reference.url,
        },
        findings && words(findings) > 6
          ? cut([{ text: findings }])
          : [
              `Document behind ${title}: ${closed(tidy(reference.title))} ${[reference.source, reference.year].filter(Boolean).join(", ")}`.trim(),
            ],
      );
    }
    for (const page of pages) {
      const component = (page.page_sections ?? [])
        .flatMap((s) => s?.item?.components ?? [])
        .map((c) => c?.item)
        .find((c) => c?.type === "insight_page");
      if (component?.metadata?.source?.code !== workspace.internal_name) continue;
      const address = String(page.name).split("/").at(-1);
      add(
        {
          ...about,
          heading: tidy(component.metadata.question ?? "Insight"),
          path: `${base}/insights/${address}`,
        },
        cut([{ text: text(component.metadata.lead) }]),
      );
    }
  }

  const picked = (PICKED[known.code] ?? []).map((start) => {
    const found = candidates.find((c) => loose(c.text).startsWith(loose(start)));
    if (!found) missed.push(`${known.code}: ${start}`);
    return found;
  });
  const chosen = PICKED[known.code]
    ? picked.filter(Boolean)
    : candidates
        .filter((c) => c.score >= 2)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .sort((a, b) => a.order - b.order);
  studies[known.code] = {
    title,
    path: `${base}/policy_questions`,
    project: owner.slug,
    projects: meta.projects.map((p) => p.slug),
    demo: demo || undefined,
    summary,
    findings: chosen.map((c) => ({
      text: alone(c.text),
      path: `${base}/${c.page ?? "policy_questions"}`,
    })),
    questions: questions.map((question) => ({ text: question, path: `${base}/policy_questions` })),
    models: meta.data.models.map((m) => m.name),
    model_ids: (workspace.model_id ?? []).map((l) => l?.models_id?.id).filter(Boolean),
    scenarios: meta.data.scenarios,
    years: meta.data.time_horizon ?? undefined,
    status: meta.status?.label,
    licence: meta.licence ?? undefined,
    updated: meta.updated ?? undefined,
    citation: meta.cite_with_url
      ? `${meta.citation} ${SITE}${base}/policy_questions`
      : meta.citation,
  };
}

/* ── Models ─────────────────────────────────────────────────────────────── */

const reads = await Promise.all(
  Object.entries(COVERAGE_READS).map(async ([name, fields]) => [name, await items(name, fields)]),
);
const coverage = openCoverage(buildCoverage(Object.fromEntries(reads)));
if (coverage.failed.length)
  throw new Error(`Coverage is incomplete: ${coverage.failed.join(", ")}`);
const [records, documents, projectRecords] = await Promise.all([
  items("models", [
    "id",
    "status",
    "modelName",
    "long_name",
    "institute",
    "model_type",
    "description",
    "projects.projects_id.slug",
    "projects.projects_id.name",
  ]),
  items("page_model_doc", ["slug", "blocks.collection", "blocks.item.*"]),
  items("projects", ["slug", "name", "description", "website"]),
]);

/** The sections share topic names ("Buildings" is a sector and a group of measures): say which. */
const nameOf = (section, tile) =>
  section.key === "measures" &&
  !/^(energy storage|.*(production|generation|changes|shifts))$/i.test(tile.label)
    ? `${tile.label} measures`
    : section.key === "policies"
      ? `${tile.label} policies`
      : tile.label;
/** Totals and leftovers of the questionnaire are not something a model lacks. */
const real = (labels) => labels.filter((label) => !/^(other|aggregated)\b/i.test(label));
/** "Buildings (Cooling, Heating)": the items a model lacks inside a topic it covers. */
const missingIn = (section, tile) =>
  tile.items && real(tile.missing).length
    ? `${nameOf(section, tile)} (${list(real(tile.missing), 5)})`
    : "";
const models = {};
for (const record of records) {
  if (record.status !== "active" || !record.modelName) continue;
  const id = String(record.id);
  const doc = documents.find((d) => String(d.slug) === id);
  if (!doc) {
    console.warn(`No documentation page: ${record.modelName}`);
    continue;
  }
  const name = tidy(record.modelName);
  const longName = tidy(fullName(record));
  const institute = tidy(instituteName(record));
  const type = tidy(String(record.model_type ?? "")).replace(/[.\s]+$/, "");
  const html = (doc.blocks ?? [])
    .filter((block) => block.collection === "block_content")
    .map((block) => block.item?.Content ?? "")
    .join("\n");
  const { overview, sections } = docSections(oneLine(html.replace(/<h1\b[\s\S]*?<\/h1>/gi, "")));
  const entry = coverage.byId.get(record.id);
  const view = coverageView(coverage, entry);
  const projects = [...new Map(modelProjects(record).map((p) => [p.slug, p.name])).entries()];
  const about = { kind: "model", title: name, model: id };
  const path = `/models/${id}`;
  const runBy = Object.values(studies).filter((s) => !s.demo && s.model_ids.includes(record.id));

  const description = text(record.description);
  add({ ...about, heading: "Overview", path }, [
    ...cut([
      {
        text: [
          `${name}${longName ? ` (${longName})` : ""} is ${type ? `a model of the type “${type}”` : "a model"}${institute ? ` by ${institute}` : ""}.`,
          projects.length ? `It is used in ${list(projects.map(([, label]) => label))}.` : "",
          runBy.length ? `Its results are in ${list(runBy.map((s) => s.title))}.` : "",
        ]
          .filter(Boolean)
          .join(" "),
      },
      { text: description },
    ]),
  ]);
  const documentation = (heading, html, address, options) => {
    let texts = 0;
    for (const piece of pieces(html)) {
      texts += add(
        { ...about, heading: piece.title ? `${heading}: ${piece.title}` : heading, path: address },
        cut(piece.lines, options).slice(0, options ? 2 : 12),
      );
    }
    return texts;
  };
  documentation("Overview", oneLine(overview), path);
  for (const section of sections) {
    // Lists of papers keep their entries whole; only the first ones are useful in a chat.
    const papers = /references|publications|use cases/i.test(section.title);
    if (/^(github repository|model presentation|full documentation)$/i.test(section.title))
      continue;
    documentation(
      section.title,
      oneLine(section.html),
      `${path}?tab=docs&section=${section.id}`,
      papers ? { atoms: true } : undefined,
    );
  }

  const covers = [];
  const lacks = [];
  const partial = [];
  for (const section of view.sections) {
    const yes = section.tiles.filter((tile) => tile.covered);
    const no = section.tiles.filter((tile) => !tile.covered);
    covers.push(...yes.map((tile) => nameOf(section, tile)));
    lacks.push(...no.map((tile) => nameOf(section, tile)));
    partial.push(...yes.map((tile) => missingIn(section, tile)).filter(Boolean));
    const detail = (tile) => {
      const inside = real(tile.items?.map((item) => item.label) ?? []);
      return inside.length ? `${tile.label} (${list(inside, 5)})` : tile.label;
    };
    add({ ...about, heading: `Coverage: ${section.title}`, path: `${path}?tab=coverage` }, [
      [
        `${name}, ${section.title.toLowerCase()}: it covers ${section.covered} of ${section.total} topics.`,
        yes.length ? `Covered: ${yes.map(detail).join("; ")}.` : "",
        no.length ? `Not covered: ${no.map((tile) => tile.label).join(", ")}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    ]);
  }
  if (lacks.length || partial.length)
    add(
      { ...about, heading: "Coverage gaps: what it does not cover", path: `${path}?tab=coverage` },
      [
        [
          lacks.length
            ? `${name} does not cover: ${lacks.join(", ")}.`
            : `${name} covers every topic its team was asked about, at least in part.`,
          partial.length
            ? `Gaps inside topics it does cover: ${partial.slice(0, 8).join("; ")}.`
            : "",
          "This is what the modelling team recorded, topic by topic.",
        ]
          .filter(Boolean)
          .join(" "),
      ],
    );
  const goals = view.goals.map((goal) => ({
    ...goal,
    title: coverage.goals.find((g) => g.n === goal.n).title,
  }));
  if (goals.length)
    add({ ...about, heading: "Sustainable Development Goals", path: `${path}?tab=goals` }, [
      `${name} has indicators or outputs for ${goals.length} of the 17 Sustainable Development Goals: ${goals
        .map(
          (goal) =>
            `SDG ${goal.n} ${goal.title}${
              goal.entries.length
                ? ` (${list(
                    goal.entries.map((e) => e.name),
                    3,
                  )})`
                : ""
            }`,
        )
        .join("; ")}.`,
    ]);

  const repository = repositoryUrl(html);
  const lead = pieces(oneLine(overview))
    .flatMap((piece) => piece.lines)
    .map((line) => line.text);
  // An "(EU28 …)" style coverage note is only in free text; the sheet quotes the record, not a guess.
  const geography = sections
    .flatMap((section) => pieces(oneLine(section.html)))
    .find(
      (piece) =>
        /geograph|regional (coverage|scope)|spatial/i.test(piece.title) && piece.lines.length,
    );
  models[id] = {
    name,
    path,
    longName: longName || undefined,
    institute: institute || undefined,
    type: type || undefined,
    summary:
      sentences(description || lead.join(" "))
        .slice(0, 2)
        .join(" ") || undefined,
    facts: [
      ["Type", type],
      ["Developed by", institute],
      ["Projects", list(projects.map(([, label]) => label))],
      ["Geography", geography ? sentences(geography.lines[0].text)[0] : ""],
      ...view.sections.map((section) => [
        section.title,
        `${section.covered} of ${section.total} topics covered`,
      ]),
      ["Sustainable Development Goals", goals.length ? goals.map((goal) => goal.n).join(", ") : ""],
      ["Source code", repository ?? ""],
    ]
      .filter(([, value]) => value)
      .map(([label, value]) => ({ label, value })),
    covers: [...new Set(covers)],
    lacks: [...new Set([...lacks, ...partial])],
    recorded: view.sections.length > 0 || undefined,
    projects: projects.map(([key]) => key),
    studies: Object.entries(studies)
      .filter(([, s]) => !s.demo && s.model_ids.includes(record.id))
      .map(([code]) => code),
  };
}

/* ── Projects ───────────────────────────────────────────────────────────── */

const footer = site("src/lib/components/shell/SiteFooter.svelte");
const funded = [...footer.matchAll(/\{ name: '([^']+)', href: '([^']+)' \}/g)].map((m) => m[1]);
const grants =
  footer.match(/under grant agreements No\. ([\d, ]+ and \d+)/)?.[1].match(/\d{6,}/g) ?? [];
if (!grants.length || grants.length !== funded.length)
  throw new Error("The footer's grant numbers no longer match its projects.");
const grantOf = { "PARIS REINFORCE": footer.match(/grant agreement No\. (\d+)/)?.[1] };
funded.forEach((name, i) => (grantOf[name] = grants[i]));

const projects = {};
for (const project of projectRecords) {
  if (!project.slug || !project.name) continue;
  const own = Object.entries(studies).filter(
    ([, s]) => !s.demo && s.projects.includes(project.slug),
  );
  const using = Object.values(models).filter((m) => m.projects.includes(project.slug));
  const teams = [...new Set(using.map((m) => m.institute).filter(Boolean))];
  const about = {
    kind: "project",
    title: project.name,
    project: project.slug,
    path: `/${project.slug}`,
  };
  const page = pages.find((p) => p.name === project.slug);
  const hero = (page?.page_sections ?? [])
    .flatMap((s) => s?.item?.components ?? [])
    .map((c) => c?.item)
    .find((c) => c?.type === "project_hero");
  const grant = grantOf[project.name];
  add(
    { ...about, heading: "What it is" },
    cut([
      { text: text(project.description) },
      { text: `${project.name}: ${projectSummary(project)}` },
    ]),
  );
  if (hero)
    add(
      { ...about, heading: "What it is" },
      cut([{ text: text(hero.metadata?.description ?? hero.metadata?.subtitle) }]),
    );
  add({ ...about, heading: "Studies, models and funding" }, [
    [
      `${project.name} has ${own.length || "no"} published ${own.length === 1 ? "study" : "studies"} on IAM PARIS${own.length ? `: ${own.map(([, s]) => s.title).join("; ")}` : ""}.`,
      using.length
        ? `Its ${using.length} models: ${list(
            using.map((m) => m.name),
            25,
          )}.`
        : "",
      grant
        ? `It received European Union funding under grant agreement No. ${grant}${project.name === "PARIS REINFORCE" ? " (Horizon 2020)" : ""}.`
        : "",
      project.website ? `Project website: ${project.website}.` : "",
    ]
      .filter(Boolean)
      .join(" "),
  ]);
  if (teams.length)
    add({ ...about, heading: "Modelling teams" }, [
      `The institutes behind the ${project.name} models on IAM PARIS: ${teams.join("; ")}.`,
    ]);
  projects[project.slug] = {
    name: project.name,
    path: `/${project.slug}`,
    website: project.website || undefined,
    summary: tidy(projectSummary(project)),
    grant,
    studies: own.map(([code]) => code),
    models: using.length,
  };
}

/* ── Data stories ───────────────────────────────────────────────────────── */

for (const spec of STORIES) {
  const { tables } = await loadStoryData(spec.source.id);
  const facts = computeFacts(spec, tables);
  const fill = (value) => tidy(fillFacts(value, facts));
  const about = {
    kind: "story",
    title: fill(spec.question),
    path: `/datastories/insights/${spec.slug}`,
  };
  add({ ...about, heading: spec.eyebrow }, cut([{ text: fill(spec.lead) }]));
  for (const block of spec.blocks) {
    const lines = [block.subtitle, ...(block.text ?? []), block.note]
      .filter(Boolean)
      .map((t) => ({ text: fill(t) }));
    if (block.type === "figures")
      lines.push({
        text: block.items
          .map(
            (item) =>
              `${item.label}: ${fill(`{${item.fact}}`)}${item.context ? ` (${fill(item.context)})` : ""}`,
          )
          .join("; "),
        item: true,
      });
    if (lines.length) add({ ...about, heading: fill(block.title ?? spec.eyebrow) }, cut(lines));
  }
  add(
    { ...about, heading: "Where the data comes from", url: spec.source.href },
    cut([{ text: `${spec.source.label}. ${fill(spec.source.note)}` }]),
  );
}

/* ── Documentation, site pages and glossary ─────────────────────────────── */

/** A Svelte page's words: no script, style or template tags; `{expressions}` that are not text go. */
const markup = (source) =>
  oneLine(
    source
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "")
      .replace(/<svelte:options[^>]*>/g, "")
      .replace(/<Callout\b[^>]*?title="([^"]*)"[^>]*>/g, "<p>$1.</p><p>")
      .replace(/<\/?Callout[^>]*>/g, "</p>")
      .replace(/=\{(?:[^{}]|\{[^{}]*\})*\}/g, '=""')
      .replace(/\{["'`]([^"'`]*)["'`]\}/g, "$1")
      .replace(/\{(?:[^{}]|\{[^{}]*\})*\}/g, ""),
  );
function sourcePage(about, source, options) {
  let count = 0;
  let section = "";
  for (const piece of pieces(source)) {
    if (piece.level && piece.level <= 2) section = piece.title;
    const heading = piece.title && piece.title !== section ? `${section}: ${piece.title}` : section;
    count += add({ ...about, heading }, cut(piece.lines, options));
  }
  if (!count) throw new Error(`No text found for ${about.path}`);
}
for (const page of DOC_PAGES) {
  const file = fileURLToPath(page.component);
  const about = { kind: "docs", title: page.title, path: `/docs/${page.slug}` };
  const source = markup(readFileSync(file, "utf8").replace(/\r\n?/g, "\n"));
  // The glossary is a definition list: each term with its meaning.
  if (page.slug === "glossary")
    add(
      { ...about, heading: "Dashboard terms" },
      cut(
        [...source.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)].map((m) => ({
          text: `${plain(m[1])}: ${plain(m[2])}`,
          item: true,
        })),
        { atoms: true },
      ),
    );
  else sourcePage(about, source.replace(/^/, `<p>${page.summary}</p>`));
}
// The Studio's chart guide opens inside the chart builder.
{
  const guide = site("src/lib/components/analysis/editor/help/docs.md")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*`]/g, "");
  for (const part of guide.split(/^## /m).slice(1)) {
    const [head, ...rest] = part.split("\n");
    const lines = rest
      .filter((line) => line.trim() && !/^\|[-|\s]+\|$/.test(line))
      .map((line) => ({
        text: tidy(
          line
            .replace(/^\s*(-|\d+\.)\s+/, "")
            .replace(/^\|\s*|\s*\|$/g, "")
            .replace(/\s*\|\s*/g, ": "),
        ),
        item: /^\s*(-|\d+\.|\|)/.test(line),
      }));
    add(
      {
        kind: "docs",
        title: "Studio chart guide",
        heading: head.replace(/^\d+\.\s*/, ""),
        path: "/analysis",
      },
      cut(lines),
    );
  }
}
sourcePage(
  { kind: "page", title: "Privacy and cookie policy", path: "/privacy" },
  markup(site("src/routes/(app)/privacy/+page.svelte"))
    .replace(/<PageHeader[\s\S]*?<\/PageHeader>/, "")
    .replace(/<nav[\s\S]*?<\/nav>/, ""),
);

/** Pages whose words are spread over components: written here, and each quoted source line is checked. */
const written = [
  {
    title: "IAM PARIS",
    heading: "What the platform offers",
    path: "/",
    text: "IAM PARIS answers climate and energy policy questions with model results you can open, filter and download. Results holds the studies, Models documents the models and compares what they cover, Projects introduces the research projects behind them, Apps lists emulators, calculators, open databases and interactive maps from those projects and the wider community, and Studio is for charting any variable in the results database, or your own file, and sharing it with a link.",
    from: [
      [
        "src/routes/(app)/+page.svelte",
        "Each study answers a policy question with model results you can open, filter and download.",
      ],
      [
        "src/routes/(app)/+page.svelte",
        "Chart any variable in the results database, or your own file.",
      ],
      ["src/lib/components/shell/navLinks.js", "{ href: '/analysis', label: 'Studio' }"],
    ],
  },
  {
    title: "IAM PARIS",
    heading: "Who is behind it and who funds it",
    path: "/projects",
    text: `IAM PARIS was designed and developed by HOLISTIC and EPU-NTUA. It was first developed in PARIS REINFORCE, which received funding from the European Union’s Horizon 2020 research and innovation programme under grant agreement No. ${grantOf["PARIS REINFORCE"]}, and is further supported by ${funded.slice(0, -1).join(", ")} and ${funded.at(-1)}. The content is for information only; the European Commission and CINEA accept no responsibility for any use made of it.`,
    from: [
      ["src/lib/components/shell/SiteFooter.svelte", "Designed and developed by"],
      [
        "src/lib/components/shell/SiteFooter.svelte",
        "The European Commission and CINEA accept no responsibility for any use made of it.",
      ],
    ],
  },
  {
    title: "Contact",
    heading: "How to reach the team",
    path: "/contact",
    text: "Use the contact form to report a problem, suggest a feature, point out a data quality issue or tell the team what you think of the platform. You can also write to iamparis-contact@holisticsa.gr, or by post to HOLISTIC S.A., 507 Mesogion Avenue, Agia Paraskevi, 15343 Athens, Greece. The code is at github.com/i2amparis.",
    from: [
      [
        "src/routes/(app)/contact/+page.svelte",
        "Report a problem, suggest a feature or tell us what you think of the platform.",
      ],
      ["src/routes/(app)/privacy/+page.svelte", "iamparis-contact@holisticsa.gr"],
    ],
  },
  {
    title: "Create an account",
    heading: "What an account is for",
    path: "/register",
    text: "Reading, charting and downloading need no account. Teams use one to save charts in folders, upload results and publish studies. An administrator sets what you can edit. After you register, open the link sent to your email address to verify it, then sign in.",
    from: [
      [
        "src/routes/(auth)/register/+page.svelte",
        "Reading, charting and downloading need no account.",
      ],
    ],
  },
  {
    title: "Results",
    heading: "Finding a study and its data",
    path: "/results",
    text: "The Results page lists the policy questions answered with models: open a study to read it, explore its data or cite it. Studies can be filtered by sector, region, topic and project. A study opens on its Findings and also has Data, where its results can be charted and downloaded, Documents, with its papers, coverage and citation, and sometimes Insights and Harmonisation. The full results dataset is on Zenodo, under a CC BY 4.0 licence.",
    from: [
      [
        "src/routes/(app)/results/+page.svelte",
        "Open a study to read it, explore its data or cite it.",
      ],
      ["src/lib/components/study/sections.ts", "label: 'Findings'"],
    ],
  },
  {
    title: "Studio",
    heading: "Build your own charts",
    path: "/analysis",
    text: "In the Studio you pick a study from the results database, an uploaded file or data you paste, filter by model, scenario, region and variable, and choose how to draw it. Signed in, charts are kept in folders in your account; signed out, they stay in this browser. Folders start private: make one public and anyone can open it, no account needed.",
    from: [
      [
        "src/lib/components/analysis/library/AnalysisGuide.svelte",
        "Make one public and anyone can open it, no account needed.",
      ],
    ],
  },
  {
    title: "Models",
    heading: "Find and compare models",
    path: "/models",
    text: "The Models page shows which models cover a sector, a mitigation or adaptation measure, an emission, a policy, a socio-economic dimension or a Sustainable Development Goal, and compares chosen models side by side. Each model has a page with its overview, coverage, goals, documentation and the studies it was used in.",
    from: [
      [
        "src/routes/(app)/+page.svelte",
        "models cover a sector, a policy or a Sustainable Development Goal, and compare them side",
      ],
    ],
  },
];
const problems = [];
const squeeze = (value) => value.replace(/\s+/g, " ");
const quoted = (file, quote) =>
  existsSync(resolve(frontend, file)) && squeeze(site(file)).includes(squeeze(quote));
for (const page of written) {
  for (const [file, quote] of page.from)
    if (!quoted(file, quote)) problems.push(`${page.heading}: “${quote}” is no longer in ${file}`);
  add(
    { kind: "page", title: page.title, heading: page.heading, path: page.path },
    cut([{ text: page.text }]),
  );
}

for (const term of data("glossary").terms)
  add({ kind: "glossary", title: term.term, heading: term.aliases?.slice(0, 4).join(", ") }, [
    tidy(term.definition),
  ]);

/* ── The FAQ's evidence ─────────────────────────────────────────────────── */

/** A file of this repository; the knowledge file is about to be written, so what it will hold. */
const ours = (file) =>
  squeeze(
    file === "data/knowledge.json"
      ? JSON.stringify({ studies, passages, totals: {} })
      : readFileSync(new URL(`../${file}`, import.meta.url), "utf8"),
  );
if (existsSync(new URL("../data/faq.json", import.meta.url)))
  for (const faq of data("faq").faqs)
    for (const proof of faq.evidence)
      if (proof.file && !quoted(proof.file, proof.quote))
        problems.push(`faq ${faq.id}: “${proof.quote}” is not in ${proof.file}`);
      else if (proof.repo && !ours(proof.repo).includes(squeeze(proof.quote)))
        problems.push(`faq ${faq.id}: “${proof.quote}” is not in ${proof.repo}`);

/* ── Write ──────────────────────────────────────────────────────────────── */

const counts = {};
for (const passage of passages) counts[passage.kind] = (counts[passage.kind] ?? 0) + 1;
const apps = data("apps").apps.length;
const shown = Object.values(studies).filter((s) => !s.demo);
const knowledge = {
  _comment:
    "Generated by scripts/build_knowledge.mjs from the IAM PARIS site's source, its public CMS and the results API. Do not edit by hand.",
  builtAt: new Date().toISOString(),
  source: SITE,
  dataset: FULL_DATASET_URL,
  counts: { ...counts, passages: passages.length },
  totals: {
    models: Object.keys(models).length,
    studies: shown.length,
    projects: Object.keys(projects).length,
    tools: apps,
    stories: STORIES.length,
  },
  studies,
  models,
  projects,
  passages,
};
const json = `${JSON.stringify(knowledge, null, 1)}\n`;
writeFileSync(new URL("../data/knowledge.json", import.meta.url), json);
const lengths = passages.map((p) => words(p.text)).sort((a, b) => a - b);
console.log(knowledge.counts, knowledge.totals);
console.log(
  `${(json.length / 1e6).toFixed(2)} MB; words per passage: median ${lengths[lengths.length >> 1]}, longest ${lengths.at(-1)}`,
);
if (unknownEntities.size)
  console.warn(`Entities left as they are: ${[...unknownEntities].join(", ")}`);
for (const line of missed) console.warn(`Picked finding not on the page any more: ${line}`);
for (const line of problems) console.error(`Check: ${line}`);
if (readdirSync(lib).length === 0 || problems.length) process.exitCode = 1;
