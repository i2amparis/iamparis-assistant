// Build data/evidence.json: passages the agent can search beside data/knowledge.json.
//
// They live in their own file on purpose: adding them to knowledge.json would move the scores that
// steer the rules (docs/assistant-v2/AGENT.md). Everything comes from local files, no model is used,
// and the same input always gives the same bytes:
//   - the barriers, enablers and policies database behind a data story of the frontend,
//   - facts about models, studies and projects in data/knowledge.json and data/studies.json,
//   - the concept cards in data/concepts.json, written by hand and sourced.
//
//   node scripts/build_evidence.mjs [path-to-i2amparis-frontend]
//
// Without the frontend the barriers passages already in data/evidence.json are kept, with a warning.
// `questions` are phrasings a visitor may use: for search only, never shown.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const frontend = process.argv[2] ? resolve(process.argv[2]) : resolve(root, "../i2amparis-frontend");
const file = (name) => resolve(root, "data", name);
const read = (path) => JSON.parse(readFileSync(path, "utf8"));
const SITE = "https://iamparis.eu";
const LEAST = 20;
const MOST = 120;
const KINDS = new Set([
  "study",
  "model",
  "project",
  "glossary",
  "docs",
  "story",
  "tool",
  "data",
  "page",
]);

const knowledge = read(file("knowledge.json"));
const catalogue = read(file("studies.json"));
const { studies, models, projects } = knowledge;

/* ── Text ───────────────────────────────────────────────────────────────── */

const words = (text) => text.split(/\s+/).filter(Boolean).length;
/** The source's words, without spreadsheet and form leftovers. Long dashes become short ones, as elsewhere in the chat. */
const tidy = (text) =>
  String(text ?? "")
    .replace(/Formularbeginn|Formularende/g, " ")
    .replace(/οφ/g, "of")
    .replace(/[\u00a0\u200b\ufeff]/g, " ")
    .replace(/\s*—\s*/g, " – ")
    .replace(/\s+([.,;:])(?=\s|$)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
const closed = (raw) => {
  const text = raw.replace(/[\s;:,]+\.?$/, "");
  return /[.!?…][”"')\]]*$/.test(text) ? text : `${text}.`;
};
const list = (items, most = Infinity) => {
  const shown = items.slice(0, most);
  if (items.length > most) return `${shown.join(", ")} and ${items.length - most} more`;
  return shown.length < 2 ? shown.join("") : `${shown.slice(0, -1).join(", ")} and ${shown.at(-1)}`;
};
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const slug = (text) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const ABBREVIATION =
  /(?:\b(?:e\.g|i\.e|et al|incl|etc|approx|vs|cf|ca|no|fig|dr|st|n\.d|mr|ms|prof)|\b[A-Z])\.$/i;
/** Sentences, not cut after "e.g.", "et al." or an initial. */
function sentences(text) {
  const found = [];
  let from = 0;
  for (const m of text.matchAll(/[.!?][”"')\]]*\s+(?=[\p{Lu}\d“"(‘•·-])/gu)) {
    const end = m.index + m[0].length;
    const sentence = text.slice(from, end).trim();
    if (ABBREVIATION.test(sentence)) continue;
    found.push(sentence);
    from = end;
  }
  const rest = text.slice(from).trim();
  return rest ? [...found, rest] : found;
}
/** Pieces of at most `most` words: whole sentences where possible, else cut at a semicolon or a space. */
function cut(text, most) {
  const parts = sentences(text).flatMap((sentence) => {
    if (words(sentence) <= most) return [sentence];
    const out = [];
    let now = [];
    for (const word of sentence.split(/\s+/)) {
      now.push(word);
      if (now.length >= most || (now.length > most / 2 && /;$/.test(word))) {
        out.push(now.join(" "));
        now = [];
      }
    }
    return now.length ? [...out, now.join(" ")] : out;
  });
  const out = [];
  for (const part of parts) {
    if (out.length && words(out.at(-1)) + words(part) <= most) out[out.length - 1] += ` ${part}`;
    else out.push(part);
  }
  return out;
}

const passages = [];
const ids = new Set();
/** Add a passage. An id used before gets a number, so a long record keeps one address. */
function add(id, passage) {
  let unique = id;
  for (let n = 2; ids.has(unique); n++) unique = `${id}:${n}`;
  ids.add(unique);
  const { questions, origin, text, ...rest } = passage;
  passages.push(
    Object.fromEntries(
      Object.entries({
        id: unique,
        ...rest,
        text: tidy(text),
        questions: questions?.length ? [...new Set(questions)].slice(0, 4) : undefined,
        origin,
      }).filter(([, value]) => value !== undefined && value !== null && value !== ""),
    ),
  );
}

/* ── 1. Barriers, enablers and policies per country and sector ──────────── */

const BARRIERS = "src/lib/server/data/barriers.json";
const STORY = "/datastories/insights/mitigation-barriers";
const SECTORS = {
  Industry: { label: "industry", also: "factories and manufacturing" },
  Energy: { label: "energy", also: "electricity and power" },
  Transport: { label: "transport", also: "vehicles and roads" },
  Buildings: { label: "buildings", also: "housing" },
  AFOLU: { label: "agriculture, forestry and land use (AFOLU)", also: "farming and forests" },
};

async function barriers() {
  const raw = read(resolve(frontend, BARRIERS));
  // The site's own reading of the database: sector names, instrument types and barrier themes.
  const { adaptBarriers } = await import(
    pathToFileURL(resolve(frontend, "src/lib/insights/stories/adapters.js")).href
  );
  const { tables } = adaptBarriers(raw);
  const assessments = Object.values(tables).find((rows) => rows[0]?.dimension);
  const policies = Object.values(tables).find((rows) => rows[0]?.instrument);
  if (!assessments?.length || !policies?.length)
    throw new Error("adaptBarriers no longer returns assessments and policies.");
  const origin = (what) => `i2amparis-frontend/${BARRIERS}#${what}`;

  for (const country of raw.countries.map((c) => c.country)) {
    const mine = assessments.filter((a) => a.country === country);
    const recorded = mine.filter((a) => a.barriers);
    const tally = (rows, of) => {
      const n = {};
      for (const row of rows) for (const key of [of(row)].flat()) n[key] = (n[key] ?? 0) + 1;
      return Object.entries(n).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    };
    const about = { kind: "story", path: STORY };
    const base = `barriers:${slug(country)}`;
    add(`${base}:overview`, {
      ...about,
      title: `Barriers to climate action in ${country}`,
      heading: "Main barriers",
      text: `The barriers database on IAM PARIS has ${mine.length} assessments for ${country}, and ${recorded.length} of them record a barrier. Barriers by theme, with the number of assessments that mention it: ${tally(recorded, (a) => a.themes).map(([theme, n]) => `${theme.toLowerCase()} ${n}`).join(", ")}. One assessment can mention several themes. The themes are a keyword match on the text, not expert coding. Sectors assessed: ${list([...new Set(mine.map((a) => SECTORS[a.sector].label))])}.`,
      questions: [
        `What are the main barriers in ${country}?`,
        `What stands in the way of climate action in ${country}?`,
        `What makes the energy transition difficult in ${country}?`,
        `Do you have anything about ${country}?`,
      ],
      origin: origin(country),
    });
    const reviewed = policies.filter((p) => p.country === country);
    add(`${base}:policies`, {
      ...about,
      title: `Climate policies in ${country}`,
      heading: "Policies reviewed",
      text: `The barriers database on IAM PARIS reviews ${reviewed.length} climate and energy policies in ${country}. By sector: ${tally(reviewed, (p) => SECTORS[p.sector].label).map(([s, n]) => `${s} ${n}`).join(", ")}. By kind of instrument: ${tally(reviewed, (p) => p.instrument).map(([s, n]) => `${s.toLowerCase()} ${n}`).join(", ")}. Some instrument types are inferred, because the source table does not name them.`,
      questions: [`Which climate policies does ${country} have?`, `What policies are reviewed for ${country}?`],
      origin: origin(country),
    });

    for (const [sector, { label, also }] of Object.entries(SECTORS)) {
      for (const side of ["barriers", "enablers"]) {
        // Short records share a passage, long ones have their own.
        const groups = [];
        for (const row of mine.filter((a) => a.sector === sector && a[side])) {
          const kind = row.dimension.toLowerCase();
          const lead = `${row.dimension}: `;
          for (const part of cut(tidy(row[side]), 95)) {
            const line = lead + closed(part);
            const last = groups.at(-1);
            if (last && words(line) < 45 && words(last.lines.join(" ")) + words(line) <= 75) {
              last.lines.push(line);
              last.kinds.add(kind);
            } else groups.push({ lines: [line], kinds: new Set([kind]) });
          }
        }
        for (const { lines, kinds } of groups) {
          const what =
            side === "barriers" ? "Barriers to climate action" : "What helps climate action (enablers)";
          add(`${base}:${slug(sector)}:${side}:${slug([...kinds][0])}`, {
            ...about,
            title: `${side === "barriers" ? "Barriers" : "Enablers"} in ${country}: ${label}`,
            heading: `${[...kinds].join(", ")} feasibility`.replace(/^./, (c) => c.toUpperCase()),
            text: `${what} in ${country}, ${label} sector, as recorded in the database. ${lines.join(" ")}`,
            questions:
              side === "barriers"
                ? [
                    `What are the barriers in ${country}'s ${label} sector?`,
                    `What holds back ${also} in ${country}?`,
                    `${[...kinds].join(" and ")} problems for ${label} in ${country}`,
                  ]
                : [
                    `What helps climate action in ${country}'s ${label} sector?`,
                    `What are the enablers and opportunities for ${also} in ${country}?`,
                  ],
            origin: origin(`${country}/${sector}/${[...kinds].join("+")}/${side}`),
          });
        }
      }
      for (const policy of reviewed.filter((p) => p.sector === sector)) {
        const lead = `Policy in ${country}, ${label} sector (${policy.instrument.toLowerCase()} instrument).`;
        const parts = [
          ["What it does", policy.status],
          ["What works", policy.positives],
          ["Challenges", policy.challenges],
        ].flatMap(([name, text]) => (tidy(text) ? cut(tidy(text), 85).map((t) => `${name}: ${closed(t)}`) : []));
        const texts = [];
        for (const part of parts) {
          if (texts.length && words(texts.at(-1)) + words(part) <= 90) texts[texts.length - 1] += ` ${part}`;
          else texts.push(part);
        }
        for (const text of texts) {
          const name = tidy(policy.title).replace(/…$/, "");
          const full = `${lead} ${texts.length > 1 && text !== texts[0] && words(name) <= 14 ? `About: ${closed(name)} ` : ""}${text}`;
          if (words(full) < LEAST) continue;
          add(`${base}:${slug(sector)}:policy:${policy.id}`, {
            ...about,
            title: `Policies in ${country}: ${label}`,
            heading: tidy(policy.title),
            text: full,
            questions: [
              `What policies does ${country} have for ${label}?`,
              `How well do ${label} policies work in ${country}?`,
            ],
            origin: origin(`${country}/${sector}/policy ${policy.id}`),
          });
        }
      }
    }
  }
  return `${assessments.length} assessments and ${policies.length} policies`;
}

if (existsSync(resolve(frontend, BARRIERS))) console.log(`Barriers: ${await barriers()}.`);
else {
  const before = existsSync(file("evidence.json"))
    ? read(file("evidence.json")).passages.filter((p) => p.id.startsWith("barriers:"))
    : [];
  console.warn(
    `WARNING: no ${BARRIERS} under ${frontend}. Kept the ${before.length} barriers passages built before.`,
  );
  for (const passage of before) {
    ids.add(passage.id);
    passages.push(passage);
  }
}

/* ── 2. Models ──────────────────────────────────────────────────────────── */

const pagesOf = (id) => knowledge.passages.filter((p) => p.kind === "model" && p.model === id);
const factOf = (model, label) => model.facts.find((f) => f.label === label)?.value;
const COVERAGE = [
  ["Sectors", "sectors", "Which sectors does NAME cover?"],
  ["Mitigation and adaptation", "mitigation and adaptation measures", "Which mitigation measures can NAME represent?"],
  ["Emissions", "emissions", "Which gases and emissions does NAME cover?"],
  ["Policy", "policies", "Which policies can NAME represent?"],
  ["Socio-economics", "socio-economic topics", "Does NAME cover GDP and employment?"],
];
// Sentences of a model's own page that state one property. They are quoted, never summarised.
const FORESIGHT =
  /\bforesight\b|\bmyopic|recursive[- ]dynamic|dynamic[- ]recursive|recursive dynamics|dynamic recursive|, recursive computable|rational expectation|inter-?temporal partial equilibrium/i;
const TIME =
  /\btime[- ]?steps?\b|\btime horizon\b(?=.*\d)|user-(?:chosen|defined) (?:number of time|time)|\b\w+-year (?:time )?(?:steps?|intervals?|periods?)|\bannual (?:time )?(?:steps?|resolution)|\bhourly (?:time )?(?:steps?|resolution|bas[ei]s)|\byear by year|\byear-by-year|\b(?:from|between) (?:19|20)\d\d (?:to|and|until) (?:20\d\d|2100)|\b(?:until|up to|to) (?:the year )?(?:20[3-9]0|2100)\b/i;
const TIME_HEADING = /time periods|time coverage|time-horizon|temporal/i;
const DISCOUNT = /\bdiscount rates?\b|\bdiscounted cost|discounted system cost|net present/i;
const GEOGRAPHY =
  /\b(?:\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|twenty|twenty-\w+|thirty|several) (?:[\w-]+ ){0,2}(?:regions?|countries|provinces)\b|\b\d+-regions?\b|\b(?:entire|whole) (?:world|globe|territory)|\bis an? (?:[\w-]+,? ){0,4}(?:global|world) (?:[\w-]+ ){0,2}model|\bcovers the area\b|\bworld energy system\b|\bcovering all EU\b|\bfocusing on EU/i;
const OPEN = /\bopen[- ]source\b|\blicen[cs]ed?\b/i;
/** Up to `most` sentences of the model's pages that match, headings that announce the subject first. */
function quoted(id, pattern, { most = 3, heading, only, room = 88 } = {}) {
  const seen = new Set();
  const found = [];
  const rows = pagesOf(id).filter(
    (p) =>
      !/^(references|recent|coverage|sustainable|use cases|policy questions|key policies|implications)/i.test(p.heading ?? "") &&
      (!only || only.test(p.heading ?? "")),
  );
  if (heading) rows.sort((a, b) => heading.test(b.heading ?? "") - heading.test(a.heading ?? ""));
  for (const row of rows)
    for (const sentence of sentences(tidy(row.text))) {
      // The build of knowledge.json writes the first sentences of a page itself: not the page's words.
      if (/ is (?:a model of the type|a model by)|^It is used in |^Its results are in /.test(sentence)) continue;
      if (/” by [A-Z]/.test(sentence)) continue;
      if (!pattern.test(sentence) || seen.has(sentence) || words(sentence) < 5 || words(sentence) > 70) continue;
      if (!/^[\p{Lu}\d“"(]/u.test(sentence) || !/[.!?)”]$/.test(sentence)) continue;
      seen.add(sentence);
      found.push({ sentence, row });
    }
  const kept = [];
  for (const item of found) {
    if (kept.length >= most) break;
    if (kept.reduce((n, k) => n + words(k.sentence), words(item.sentence)) <= room) kept.push(item);
  }
  return kept;
}
const said = (items) => items.map(({ sentence }) => `“${sentence}”`).join(" ");

const statedBy = { foresight: 0, time: 0, solution: 0, discount: 0, geography: 0, licence: 0 };
for (const [id, model] of Object.entries(models)) {
  const { name } = model;
  const about = { kind: "model", title: name, model: id };
  const from = (what) => `data/knowledge.json#models/${id}/${what}`;
  const page = (what, items) => `data/knowledge.json#${items.map((i) => i.row.id).join("+")} (${what})`;
  const ran = model.studies.map((code) => studies[code]).filter((s) => s && !s.demo);

  const who = [
    `${name}${model.longName ? ` (${model.longName})` : ""} is developed by ${model.institute || "an institute the site does not name"}.`,
    model.type ? `The site gives its type as: ${closed(model.type)}` : "The site gives no model type for it.",
    model.projects.length
      ? `On IAM PARIS it belongs to ${list(model.projects.map((p) => projects[p]?.name ?? p))}.`
      : "It is not linked to a project on IAM PARIS.",
    ran.length
      ? `Studies here that use it: ${list(ran.map((s) => s.title.replace(/\?$/, "")), 6)}.`
      : "No published study on IAM PARIS is linked to it.",
  ].join(" ");
  add(`model-facts:${id}:who`, {
    ...about,
    heading: "Who develops it",
    text: who,
    path: model.path,
    questions: [`Who makes ${name}?`, `Which institute developed ${name}?`, `What type of model is ${name}?`, `Which studies use ${name}?`],
    origin: from("institute, type, projects, studies"),
  });

  const code = factOf(model, "Source code");
  const open = quoted(id, OPEN, { most: 1, room: 70 });
  if (open.length) statedBy.licence++;
  add(`model-facts:${id}:source-code`, {
    ...about,
    heading: "Source code and licence",
    text: `${code ? `The source code of ${name} is at ${code} according to its record on IAM PARIS.` : `The record of ${name} on IAM PARIS has no link to source code.`} ${open.length ? `Its page says: ${said(open)}` : ""} The record states no licence, so ${code ? "check the repository" : `ask the developers${model.institute && words(model.institute) < 12 ? ` (${model.institute})` : ""}`} for the terms of use.`,
    path: model.path,
    url: code,
    questions: [`Where is the source code of ${name}?`, `Is ${name} open source?`, `${name} GitHub repository download`, `What licence does ${name} have?`],
    origin: open.length ? `${from("facts/Source code")}; ${page("open source", open)}` : from("facts/Source code"),
  });

  if (model.recorded) {
    // `covers` lists the topics section by section; the facts say how many there are in each.
    let at = 0;
    const sections = COVERAGE.flatMap(([label, noun, question]) => {
      const n = Number(/^(\d+) of \d+ topics/.exec(factOf(model, label) ?? "")?.[1] ?? 0);
      const items = model.covers.slice(at, at + n);
      at += n;
      return n ? [{ label, noun, question, items, of: factOf(model, label) }] : [];
    });
    if (at !== model.covers.length)
      throw new Error(`Model ${id}: the coverage counts add up to ${at}, not ${model.covers.length}.`);
    for (const { label, noun, question, items, of } of sections)
      add(`model-facts:${id}:covers-${slug(label)}`, {
        ...about,
        heading: `Coverage: ${label}`,
        text: `Of the ${noun} listed in the model catalogue of IAM PARIS, ${name} covers ${of.replace(" topics covered", "")}: ${closed(items.join(", "))} This is what the modelling team recorded.`,
        path: model.path,
        questions: [question.replace("NAME", name)],
        origin: from(`covers/${label}`),
      });
    const missing = model.lacks.filter((item) => !item.includes(" ("));
    if (missing.length)
      add(`model-facts:${id}:does-not-cover`, {
        ...about,
        heading: "What it does not cover",
        text: `Topics that ${name} does not cover according to its record in the model catalogue of IAM PARIS: ${closed(missing.join(", "))} Its page also shows gaps inside the topics it does cover.`,
        path: model.path,
        questions: [`What does ${name} not cover?`, `What are the limits of ${name}?`, `What is missing in ${name}?`],
        origin: from("lacks"),
      });
  }

  const place = quoted(id, GEOGRAPHY, { most: 2, heading: /geograph/i, room: 80 });
  if (place.length) {
    statedBy.geography++;
    add(`model-facts:${id}:geography`, {
      ...about,
      heading: "Countries and regions",
      text: `What the page of ${name} says about the countries and regions it covers: ${said(place)} The full detail is on that page.`,
      path: place[0].row.path,
      questions: [`Which countries does ${name} cover?`, `Is ${name} a global model?`, `How many regions does ${name} have?`],
      origin: page("geography", place),
    });
  }
  const solution = quoted(id, /./, { most: 2, only: /^economic rationale and model solution/i, room: 90 });
  if (solution.length) {
    statedBy.solution++;
    add(`model-facts:${id}:solution`, {
      ...about,
      heading: "How it is solved",
      text: `How ${name}${model.type && words(model.type) < 8 ? ` (type: ${model.type})` : ""} reaches its results, in the words of its page: ${said(solution)}`,
      path: solution[0].row.path,
      questions: [`How does ${name} work?`, `Is ${name} an optimisation or a simulation model?`, `What is the solution method of ${name}?`, `Is ${name} a general or partial equilibrium model?`],
      origin: page("solution method", solution),
    });
  }
  const time = quoted(id, TIME, { most: 3, heading: TIME_HEADING });
  if (time.length) {
    statedBy.time++;
    add(`model-facts:${id}:time`, {
      ...about,
      heading: "Time step and horizon",
      text: `What the page of ${name} says about its time steps and the years it covers: ${said(time)}`,
      path: time[0].row.path,
      questions: [`What is the time step of ${name}?`, `Until which year does ${name} run?`, `What time horizon does ${name} have?`],
      origin: page("time", time),
    });
  }
  const foresight = quoted(id, FORESIGHT, { most: 2 });
  if (foresight.length) {
    statedBy.foresight++;
    add(`model-facts:${id}:foresight`, {
      ...about,
      heading: "Foresight",
      text: `What the page of ${name} says about foresight, that is how much of the future its decisions take into account: ${said(foresight)}`,
      path: foresight[0].row.path,
      questions: [`Does ${name} have perfect foresight?`, `Is ${name} myopic or does it know the future?`, `Is ${name} recursive dynamic?`],
      origin: page("foresight", foresight),
    });
  }
  const discount = quoted(id, DISCOUNT, { most: 3 });
  if (discount.length) {
    statedBy.discount++;
    add(`model-facts:${id}:discounting`, {
      ...about,
      heading: "Discounting",
      text: `What the page of ${name} says about discounting, that is how it weighs costs and benefits in later years: ${said(discount)}`,
      path: discount[0].row.path,
      questions: [`What discount rate does ${name} use?`, `How does ${name} discount future costs?`],
      origin: page("discounting", discount),
    });
  }

  const parts = [
    ...new Set(
      pagesOf(id)
        .filter((p) => p.path.includes("tab=docs"))
        .map((p) => p.heading.split(":")[0].trim()),
    ),
  ];
  add(`model-facts:${id}:documentation`, {
    ...about,
    heading: "Documentation",
    text: parts.length
      ? `The documentation of ${name} is on its IAM PARIS page, under the Documentation tab (${SITE}${model.path}?tab=docs). Its parts are: ${closed(list(parts, 14))}`
      : `IAM PARIS has a page about ${name} (${SITE}${model.path}) with an overview, but no detailed documentation sections beyond it. Ask the developers for more.`,
    path: parts.length ? `${model.path}?tab=docs` : model.path,
    questions: [`Where is the documentation of ${name}?`, `Is there a manual for ${name}?`, `Where can I read more about ${name}?`],
    origin: "data/knowledge.json#passages of model " + id,
  });
}
{
  const coded = Object.values(models).filter((m) => factOf(m, "Source code"));
  const chunk = Math.ceil(coded.length / 2);
  for (const [n, some] of [coded.slice(0, chunk), coded.slice(chunk)].entries())
    add("model-facts:all:source-code", {
      kind: "page",
      title: "Models with a source code link",
      heading: `Part ${n + 1} of 2`,
      text: `${coded.length} of the ${Object.keys(models).length} models on IAM PARIS have a source code link in their record. ${n ? "The others are" : "They include"}: ${closed(some.map((m) => m.name).join(", "))} Each model's page has the link. For the other models the site has none.`,
      path: "/models",
      questions: ["Which models are open source?", "Which models have their code on GitHub?", "Can I download the code of the models?"],
      origin: "data/knowledge.json#models/*/facts/Source code",
    });
}

/* ── 3. Studies ─────────────────────────────────────────────────────────── */

const labelOf = (facet) => new Map(catalogue.facets[facet].map((f) => [f.id, f.label]));
const sectorLabels = labelOf("sector");
const regionLabels = labelOf("region");
const passageOf = (id) => knowledge.passages.find((p) => p.id === id)?.text ?? "";
for (const [codeName, study] of Object.entries(studies)) {
  if (study.demo) continue;
  const entry = catalogue.studies.find((s) => s.code === codeName);
  const { title } = study;
  const about = { kind: "study", title, study: codeName, project: study.project };
  const base = study.path.replace(/\/policy_questions$/, "");
  const from = (what) => `data/knowledge.json#studies/${codeName}/${what}`;
  const project = projects[study.project].name;
  const all = study.projects.map((p) => projects[p]?.name ?? p);
  const named = `The study “${title}”`;

  const asked = study.questions.map((q) => tidy(q.text)).filter((q) => words(q) > 2);
  const intro = `${named} (${list(all)}) is about this: ${closed(tidy(study.summary))}`;
  const topics = entry
    ? `Sectors: ${closed(list(entry.sector.map((s) => sectorLabels.get(s) ?? s)).toLowerCase())}`
    : "";
  let text = `${intro} ${topics}`;
  let first = true;
  for (const question of asked) {
    const next = `${text} ${first ? "It asks: " : ""}${question}`;
    if (words(next) > MOST - 5) break;
    text = next;
    first = false;
  }
  if (words(text) < 30) text += " Its page on IAM PARIS has the findings, the data and the citation.";
  add(`study-facts:${codeName}:about`, {
    ...about,
    heading: "What it is about",
    text,
    path: study.path,
    questions: [`What is the study ${title} about?`, `What does ${title} look at?`, `Which questions does ${title} answer?`],
    origin: `${from("summary, questions")}; data/studies.json#${codeName}`,
  });

  const cited = passageOf(`study:${codeName}:how-to-cite-this-study`);
  const authors = /Authors: (.*?)\. (?:Status:|The page states|Licence:)/.exec(cited)?.[1];
  const year = /\((\d{4})\)/.exec(study.citation)?.[1];
  const updated = study.updated?.slice(0, 10);
  add(`study-facts:${codeName}:who-and-when`, {
    ...about,
    heading: "Who made it and when",
    text: `${named} comes from ${all.length > 1 ? `the projects ${list(all)}` : `the ${project} project`}. ${authors ? `Authors of the paper: ${authors}.` : "The site credits the project and names no individual authors for the study."} ${year ? `Year in the citation: ${year}.` : ""} ${study.status ? `Status: ${study.status.toLowerCase()}.` : "The site gives no review status."} ${updated ? `The study's record on the site was last updated on ${updated}.` : ""}`,
    path: `${base}/library`,
    questions: [`Who did the study ${title}?`, `Who are the authors of ${title}?`, `When was ${title} published?`, `Is ${title} peer reviewed?`],
    origin: `${from("citation, status, updated")}; data/knowledge.json#study:${codeName}:how-to-cite-this-study`,
  });

  const doi = /https?:\/\/doi\.org\/\S+/.exec(study.citation)?.[0];
  add(`study-facts:${codeName}:citation`, {
    ...about,
    heading: "How to cite it",
    text: `To cite the study “${title}”, use: ${tidy(study.citation)} ${doi ? "" : "The site gives no DOI for this study."} ${study.licence ? `Licence: ${study.licence}, so reuse needs attribution.` : ""} ${study.status === "Preliminary" ? "The results are preliminary." : ""}`,
    path: `${base}/library`,
    url: doi,
    questions: [`How do I cite ${title}?`, `What is the DOI of ${title}?`, `Where is ${title} published?`, `Reference for ${title}`],
    origin: from("citation, licence"),
  });

  const covers = passageOf(`study:${codeName}:what-the-data-covers`);
  // The coverage passage may name a model that has no page of its own.
  const ran = /comes from (?:one model|\d+ models) \((.*?)\)\./.exec(covers)?.[1] ?? study.models.join(", ");
  const places = entry?.region.map((r) => regionLabels.get(r) ?? r) ?? [];
  const inData = /Regions: (.*?)\. (?:Years:|It has)/.exec(covers)?.[1];
  add(`study-facts:${codeName}:models-and-regions`, {
    ...about,
    heading: "Models and regions",
    text: `${named} uses ${ran.includes(", ") ? "these models" : "one model"}: ${ran}. ${places.length ? `It covers: ${list(places, 12)}.` : ""} ${inData && words(inData) < 45 ? `Regions as named in its data: ${inData}.` : ""} ${study.years ? `Years in the data: ${study.years.replace(/^(\d{4})–\1$/, "$1")}.` : "The site gives no year range for its data."}`,
    path: `${base}/library`,
    questions: [`Which models were used in ${title}?`, `Which countries or regions does ${title} cover?`, `Which years does ${title} cover?`],
    origin: `data/knowledge.json#study:${codeName}:what-the-data-covers; data/studies.json#${codeName}`,
  });

  const documents = [
    ...new Map(
      knowledge.passages
        .filter((p) => p.study === codeName && p.kind === "study" && p.url)
        .map((p) => [p.url, tidy(p.heading)]),
    ).entries(),
  ];
  let papers = `Papers and reports listed on the Documents page of the study “${title}”:`;
  let listed = 0;
  for (const [url, heading] of documents) {
    const next = `${papers} ${closed(heading)} ${url}`;
    if (words(next) > MOST - 12) break;
    papers = next;
    listed++;
  }
  if (listed) {
    if (listed < documents.length) papers += ` There are ${documents.length - listed} more on that page.`;
    if (words(papers) < LEAST) papers += " Open the page for the full list.";
    add(`study-facts:${codeName}:papers`, {
      ...about,
      heading: "Papers and reports behind it",
      text: papers,
      path: `${base}/library`,
      questions: [`Where can I read the paper behind ${title}?`, `Which reports belong to ${title}?`],
      origin: `data/knowledge.json#passages of study ${codeName} with a url`,
    });
  }
}

/* ── 4. Projects ────────────────────────────────────────────────────────── */

const gaps = { period: [], partners: [], grant: [] };
for (const [id, project] of Object.entries(projects)) {
  const { name } = project;
  const about = { kind: "project", title: name, project: id, path: project.path };
  const from = (what) => `data/knowledge.json#projects/${id}/${what}`;
  const said_ = knowledge.passages.filter((p) => p.kind === "project" && p.project === id);
  const programme = /\bHorizon (?:2020|Europe)\b/.exec(said_.map((p) => p.text).join(" "))?.[0];
  if (!project.grant) gaps.grant.push(name);
  gaps.period.push(name);
  gaps.partners.push(name);
  add(`project-facts:${id}:funding`, {
    ...about,
    heading: "Funding",
    text: project.grant
      ? `${name} is funded by the European Union${programme ? ` (${programme})` : ""} under grant agreement No. ${project.grant}. What it does: ${closed(tidy(project.summary))} Project website: ${project.website}`
      : `${name} is an EU-funded project, but IAM PARIS gives no grant agreement number for it. What it does: ${closed(tidy(project.summary))} Project website: ${project.website}`,
    url: project.website,
    questions: [`Who funds ${name}?`, `What is the grant agreement number of ${name}?`, `What is ${name}?`, `Website of ${name}`],
    origin: from("grant, summary, website"),
  });
  add(`project-facts:${id}:period-and-partners`, {
    ...about,
    heading: "Start, end and partners",
    text: `IAM PARIS does not state when ${name} started or ends, whether it is still running, or its full list of partners. It names only the institutes behind the models linked to ${name}. For dates and partners, see the project website: ${project.website}`,
    url: project.website,
    questions: [`Is ${name} still running?`, `When did ${name} start and end?`, `Who is in ${name}?`, `Who are the partners of ${name}?`],
    origin: `${from("*")} (no dates or partner list in local data)`,
  });
  const linked = Object.values(models).filter((m) => m.projects.includes(id));
  const teams = [...new Set(linked.map((m) => tidy(m.institute)).filter(Boolean))];
  if (linked.length)
    add(`project-facts:${id}:models`, {
      ...about,
      heading: "Models",
      text: `${count(linked.length, "model")} on IAM PARIS ${linked.length === 1 ? "is" : "are"} linked to the ${name} project: ${linked.map((m) => m.name).join(", ")}. Each has a page in the model catalogue with its coverage and documentation.`,
      questions: [`Which models does ${name} use?`, `How many models are in ${name}?`],
      origin: "data/knowledge.json#models/*/projects",
    });
  for (const part of cut(teams.map((t) => `${t};`).join(" ").replace(/;$/, "."), 85))
    add(`project-facts:${id}:teams`, {
      ...about,
      heading: "Teams behind its models",
      text: `Institutes that develop the models linked to ${name} on IAM PARIS: ${part.replace(/;$/, ".")} This is not a full partner list, which the site does not give.`,
      questions: [`Which institutes work on ${name}?`, `Who are the partners of ${name}?`, `Who are the modelling teams of ${name}?`],
      origin: "data/knowledge.json#models/*/institute",
    });
  const published = project.studies.map((code) => studies[code]).filter((s) => s && !s.demo);
  add(`project-facts:${id}:studies`, {
    ...about,
    heading: "Studies",
    text: published.length
      ? `The ${name} project has ${count(published.length, "published study", "published studies")} on IAM PARIS: ${published.map((s) => `“${s.title}”`).join(", ")}. Open the Results page and filter by project to read them.`
      : `The ${name} project has no published studies on IAM PARIS yet. The site lists the project itself and the models linked to it.`,
    questions: [`What did ${name} study?`, `Which studies come from ${name}?`, `Results of ${name}`],
    origin: from("studies"),
  });
}

/* ── 5. Concepts ────────────────────────────────────────────────────────── */

const problems = [];
const AMERICAN =
  /\b(?:\w+(?:ization|izations|izing|ized|izes)|optimize\w*|minimize\w*|maximize\w*|modeling|modeled|behavior\w*|color|favor\w*|labor|center|fulfill|aluminum|program(?!me|m)s?)\b/i;
let concepts = [];
if (existsSync(file("concepts.json"))) concepts = read(file("concepts.json")).concepts;
else console.warn("WARNING: no data/concepts.json, so no concept passages.");
for (const card of concepts) {
  const where = `concept ${card.id}`;
  for (const key of ["id", "title", "plain", "text"]) if (!card[key]) problems.push(`${where}: no ${key}`);
  if (!card.source?.title || !/^https:\/\//.test(card.source?.url ?? "")) problems.push(`${where}: no source`);
  if (typeof card.reviewed !== "boolean") problems.push(`${where}: "reviewed" must be true or false`);
  if (words(card.text) < 40 || words(card.text) > 90) problems.push(`${where}: text has ${words(card.text)} words, not 40 to 90`);
  const plain = sentences(card.plain).length;
  if (plain < 2 || plain > 3) problems.push(`${where}: plain has ${plain} sentences, not 2 or 3`);
  if (card.questions?.length > 4) problems.push(`${where}: more than 4 questions`);
  // "Computer program" is British too, and Harmonized is part of scenario names.
  const american = AMERICAN.exec(
    `${card.title} ${card.plain} ${card.text}`.replace(/computer programs?|\bHarmonized\b/g, ""),
  )?.[0];
  if (american) problems.push(`${where}: not British spelling: ${american}`);
  if (/—/.test(JSON.stringify(card))) problems.push(`${where}: em dash`);
  const origin = `data/concepts.json#${card.id}; source: ${card.source.title}, ${card.source.url}`;
  const about = { kind: "glossary", title: card.title, path: card.siteLink, url: card.source.url, origin };
  add(`concept:${card.id}:plain`, { ...about, heading: "In plain words", text: card.plain, questions: card.questions });
  add(`concept:${card.id}`, { ...about, heading: "Definition", text: card.text, questions: card.questions });
}

/* ── Checks ─────────────────────────────────────────────────────────────── */

const seen = new Set();
for (const p of passages) {
  const n = words(p.text);
  if (seen.has(p.id)) problems.push(`${p.id}: id used twice`);
  seen.add(p.id);
  if (!KINDS.has(p.kind)) problems.push(`${p.id}: unknown kind ${p.kind}`);
  if (!p.title || !p.origin) problems.push(`${p.id}: no title or origin`);
  if (n < LEAST || n > MOST) problems.push(`${p.id}: ${n} words, not ${LEAST} to ${MOST}`);
  if (p.path && !/^\/(?!\/)/.test(p.path)) problems.push(`${p.id}: path ${p.path}`);
  if (p.url && !/^https?:\/\/\S+$/.test(p.url)) problems.push(`${p.id}: url ${p.url}`);
  if (p.study && !studies[p.study]) problems.push(`${p.id}: no study ${p.study}`);
  if (p.model && !models[p.model]) problems.push(`${p.id}: no model ${p.model}`);
  if (p.project && !projects[p.project]) problems.push(`${p.id}: no project ${p.project}`);
  if (p.questions && p.questions.length > 4) problems.push(`${p.id}: more than 4 questions`);
  if (/—/.test(JSON.stringify(p))) problems.push(`${p.id}: em dash`);
  if (/\bundefined\b|\bnull\b|\[object|\bNaN\b/.test(p.text)) problems.push(`${p.id}: a value is missing in the text`);
}
if (problems.length) {
  console.error(`${problems.length} problems, nothing written:\n${problems.slice(0, 60).join("\n")}`);
  process.exit(1);
}

writeFileSync(file("evidence.json"), `${JSON.stringify({ version: 1, passages }, null, 1)}\n`);
const tally = (of) => {
  const n = {};
  for (const p of passages) n[of(p)] = (n[of(p)] ?? 0) + 1;
  return JSON.stringify(n);
};
console.log(`${passages.length} passages in data/evidence.json. By kind: ${tally((p) => p.kind)}`);
console.log(`By group: ${tally((p) => p.id.split(":")[0])}`);
console.log(`Models whose page states it, of ${Object.keys(models).length}: ${JSON.stringify(statedBy)}`);
console.log(
  `Not in local data: start, end and full partner list for ${gaps.period.length} projects; grant number for ${gaps.grant.join(", ") || "none"}.`,
);
