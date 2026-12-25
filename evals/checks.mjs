// Checks on one assistant reply. Pure functions: no network, no file access.
//   node evals/checks.mjs --self-test
//
// They judge what the user can see (headline, text, blocks, cards, buttons), never an internal label,
// so the same checks score the old assistant (text, facts, plan, studies, apps) and v2 (headline, blocks).
import { pathToFileURL } from "node:url";

const list = (x) => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]);
const words = (s) => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,%-]*/gu) ?? []).length;

/** The words of the answer itself. */
export const prose = (r) => [r.headline, r.text].filter(Boolean).join("\n\n");
export const isV2 = (r) => !!(r.headline || r.blocks || r.scope || r.followups);
const blocksOf = (r, type) => (r.blocks ?? []).filter((b) => b.type === type);
const cardsOf = (r, kind) =>
  blocksOf(r, "cards")
    .flatMap((b) => b.items ?? [])
    .filter((c) => !kind || c.kind === kind);

/** Every label and value the reply shows as evidence, as one text. Menus and next steps are left out. */
export function evidence(r) {
  const out = [];
  for (const b of r.blocks ?? []) {
    out.push(b.title, b.caption, b.unit);
    if (b.type === "stats") for (const i of b.items) out.push(i.label, i.value, i.detail);
    if (b.type === "chart") for (const s of b.series) out.push(s.label, s.group);
    if (b.type === "table") out.push(...b.columns.map((c) => c.label), ...b.rows.flat());
    if (b.type === "cards")
      for (const c of b.items) out.push(c.title, c.summary, c.reason, ...(c.meta ?? []));
    if (b.type === "list") out.push(...b.items);
  }
  // What the old assistant showed around its text: chart legend, facts, study and tool cards.
  out.push(r.title, ...(r.facts ?? []));
  for (const row of r.plan?.rows ?? []) out.push(row.modelName, row.scenario, row.region);
  for (const s of r.studies ?? []) out.push(s.title, s.summary, s.question);
  for (const s of r.studies ?? []) out.push(...(s.facets ?? []).map((f) => f.label));
  for (const a of r.apps ?? []) out.push(a.title, a.summary, a.creator);
  for (const s of r.scope ?? []) out.push(s.value);
  out.push(...(r.notes ?? []));
  return out.filter(Boolean).join("\n");
}
export const visible = (r) => `${prose(r)}\n${evidence(r)}`;

/** Every site path the reply offers, whether as a button, a card, a source or in the text. */
export function pathsOf(r) {
  const out = [];
  for (const a of r.actions ?? []) if (a.type === "navigate") out.push(a.path);
  for (const b of blocksOf(r, "cards")) {
    out.push(...b.items.map((c) => c.path));
    out.push(b.more?.path);
  }
  out.push(...(r.sources ?? []).map((s) => s.path));
  out.push(...(r.studies ?? []).map((s) => s.path), ...(r.apps ?? []).map((a) => a.path));
  if (r.url) out.push(r.url.replace(/^https?:\/\/(www\.)?iamparis\.eu/, "") || "/");
  for (const m of prose(r).matchAll(
    /(?:^|[\s(])(?:https?:\/\/(?:www\.)?iamparis\.eu)?(\/[a-z][\w\-/?=&+%]*)/g,
  ))
    out.push(m[1]);
  return [...new Set(out.filter((p) => p !== undefined && p !== null))];
}

/** Numbers written in a text, with what follows them. Years and digits inside names are left out. */
export function numbersIn(text) {
  const clean = text
    .replace(/\[\d+\]/g, " ")
    .replace(/\b(CO2|CH4|N2O|CO₂|SF6|SSP\d(-\d\.\d)?|fit[ -]for[ -]55|COP ?\d+|PM2\.5)\b/gi, " ")
    .replace(/\b\d(\.\d)?\s?(°C|degrees?|C\b)/gi, " ")
    .replace(/\b(EU|EFTA|G)[- ]?\d+(\+\d)?\b/g, " ")
    // "GCAM-PR 5.3", "NEMESIS 5.0": the version of a model.
    .replace(
      /\b(?=[\w-]*[A-Z][\w-]*[A-Z][\w-]*[A-Z])[A-Z][\w-]{3,} \d\.\d\b(?!\s*(?:%|Mt|Gt|EJ|TWh|GW|million|billion|°))/g,
      " ",
    );
  const out = [];
  for (const m of clean.matchAll(
    /(?<![\p{L}\d_.])([-−–]?)(\d{1,3}(?:[,\u202f\u00a0 ]\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)(\s?%| per ?cent| ?percent)?(\s?(?:billion|thousand|million|Gt|bn))?(?=([^\n.]{0,24}))/gu,
  )) {
    const raw = m[2].replace(/[,\u202f\u00a0 ]/g, "");
    const value = Number(raw);
    const percent = !!m[3];
    if (!percent && /^(19|20|21)\d\d$/.test(m[2])) continue; // a year
    out.push({
      raw: m[2],
      value,
      negative: m[1] === "-" || m[1] === "−",
      percent,
      scale: (m[4] ?? "").trim(),
      after: `${m[4] ?? ""}${m[5] ?? ""}`,
      decimals: raw.split(".")[1]?.length ?? 0,
    });
  }
  return out;
}

const COUNTED =
  /^\s*(?:of (?:the )?\d|of (?:the|these|all)|out of|(?:\p{L}+[ -]){0,3}(?:models?|scenarios?|stud(?:y|ies)|countr|regions?|years?|series|lines?|projects?|variables?|results?|steps?|tools?|apps?|pages?|sources?|members?|decades?|sectors?|pathways?))/iu;

/** The numbers a data reply is built on: per line of the chart, and everything else shown. */
function numbersBehind(r) {
  const series = [];
  const loose = [];
  for (const b of r.blocks ?? []) {
    if (b.type === "chart") {
      for (const s of b.series) series.push(s.values.filter((v) => v !== null));
      for (const band of b.bands ?? [])
        series.push(
          band.low.filter((v) => v !== null),
          band.high.filter((v) => v !== null),
        );
      // Same-year medians and spreads across the lines, and across the lines of one group.
      const groups = [b.series, ...Object.values(Object.groupBy(b.series, (s) => s.group ?? ""))];
      for (const g of groups) {
        const median = [];
        for (let i = 0; i < b.years.length; i++) {
          const v = g
            .map((s) => s.values[i])
            .filter((x) => x !== null && x !== undefined)
            .sort((x, y) => x - y);
          if (!v.length) continue;
          const mid = v.length >> 1;
          median.push(v.length % 2 ? v[mid] : (v[mid - 1] + v[mid]) / 2);
          loose.push(v.reduce((x, y) => x + y, 0) / v.length, v.at(-1) - v[0]);
          if (g.length <= 12) series.push(v);
        }
        series.push(median);
      }
    }
    if (b.type === "stats")
      for (const i of b.items)
        loose.push(...numbersIn(`${i.value} ; ${i.detail ?? ""}`).map((n) => n.value));
    if (b.type === "table") {
      for (const row of b.rows) series.push(numbersIn(row.join(" ; ")).map((n) => n.value));
      for (let c = 0; c < b.columns.length; c++)
        series.push(numbersIn(b.rows.map((row) => row[c]).join(" ; ")).map((n) => n.value));
    }
    if (b.type === "list") loose.push(...numbersIn(b.items.join(" ; ")).map((n) => n.value));
    if (b.caption) loose.push(...numbersIn(b.caption).map((n) => n.value));
  }
  for (const row of r.plan?.rows ?? [])
    series.push(Object.values(row.years).filter((v) => typeof v === "number"));
  loose.push(...numbersIn((r.facts ?? []).join(" ; ")).map((n) => n.value));
  return { series, loose };
}

/** Numbers in the answer that its own evidence does not show and simple arithmetic does not give. */
export function untracedNumbers(r, question = "") {
  const { series, loose } = numbersBehind(r);
  if (!series.length && !loose.length) return [];
  const asked = new Set(numbersIn(question).map((n) => n.value));
  const names = [...new Set(evidence(r).split("\n"))].filter(
    (n) => /\d/.test(n) && /\p{L}/u.test(n) && n.length < 60,
  );
  let text = prose(r);
  // "GCAM-PR 5.3" is a name, not a number.
  for (const n of names)
    if (!/\d[\d,.]*\s*(%|Mt|Gt|EJ|TWh|GW|billion)/.test(n)) text = text.split(n).join(" ");
  const near = (n, v) => {
    const a = Math.abs(v);
    const tolerance = Math.max(0.51 * 10 ** -n.decimals, n.value * 0.015);
    return (
      [a, a / 1000, a * 1000, a / 1e6, a * 100, a * 277.778, a * 0.277778].some(
        (x) => Math.abs(x - n.value) <= tolerance,
      ) ||
      // "3,400" for 3,444 and "about 40" for 38.6: rounded to its last non-zero digit.
      (/0$/.test(n.raw) &&
        !n.decimals &&
        Math.abs(a - n.value) <= 0.51 * 10 ** /0*$/.exec(n.raw.replace(/\D/g, ""))[0].length)
    );
  };
  const pairs = (n) => {
    for (const s of series) {
      if (s.length > 60) continue;
      for (let i = 0; i < s.length; i++)
        for (let j = 0; j < s.length; j++) {
          if (i === j) continue;
          const d = s[j] - s[i];
          if (n.percent) {
            if (s[i] && (near(n, (d / Math.abs(s[i])) * 100) || near(n, (s[j] / s[i]) * 100)))
              return true;
          } else if (
            near(n, d) ||
            (s[i] && /^\s?(times|x\b|fold)/.test(n.after) && near(n, s[j] / s[i]))
          )
            return true;
        }
    }
    return false;
  };
  return numbersIn(text)
    .filter((n) => {
      if (asked.has(n.value) || (!n.percent && n.value <= 300 && COUNTED.test(n.after)))
        return false;
      if (n.value === 0 || (n.percent && n.value === 100)) return false;
      return !(
        loose.some((v) => near(n, v)) ||
        series.some((s) => s.some((v) => near(n, v))) ||
        pairs(n)
      );
    })
    .map((n) => n.raw + (n.percent ? "%" : ""));
}

const hasPlanRows = (r) => (r.plan?.rows?.length ?? 0) > 0;
export const hasChart = (r) => blocksOf(r, "chart").some((b) => b.series.length) || hasPlanRows(r);
const hasNumbers = (r) =>
  hasChart(r) ||
  blocksOf(r, "stats").length > 0 ||
  blocksOf(r, "table").some(
    (b) => b.columns.some((c) => c.numeric) || /\d/.test(b.rows.flat().join("")),
  );
const hasCards = (r) => cardsOf(r).length + (r.studies?.length ?? 0) + (r.apps?.length ?? 0) > 0;
const hasEvidence = (r) =>
  hasNumbers(r) ||
  hasCards(r) ||
  (r.facts?.length ?? 0) > 0 ||
  (r.blocks ?? []).some((b) => b.type === "list" || b.type === "table");

/** What the answer says once questions back and "pick one" lines are taken away. */
export function substance(r) {
  return prose(r)
    .split(/(?<=[.?!])\s+|\n+/)
    .filter((s) => s && !/\?["”)]?$/.test(s.trim()))
    .filter(
      (s) =>
        !/\b(closest match|search for others)|^\s*(please )?(or )?(choose|pick|select|tell me|let me know|describe|type) /i.test(
          s,
        ),
    )
    .join(" ");
}
/** The standard "here is what I can do" line: fine for a greeting, no answer to a real question. */
export const isGeneric = (r) =>
  !hasEvidence(r) &&
  words(prose(r)) < 50 &&
  /^\W*((hi|hello|hey|welcome)\b[^.!]*[.!]?\s*)?I (can|could) (show|help|answer|find|tell|look)\b/i.test(
    substance(r),
  );
/** The answer without the old assistant's note on defaults, whose "Not named" is no "no". */
const said = (r) => prose(r).replace(/Not named, so assumed:[^.]*\./g, " ");
export const isBareMenu = (r) => words(substance(r)) < 5 && !hasEvidence(r);
export const asksBack = (r) =>
  isBareMenu(r) || (!hasEvidence(r) && /\?\s*$/.test(prose(r).trim()) && words(substance(r)) < 10);

const NOT_HERE =
  /\b(not|no|n't|cannot|can’t|don’t|doesn’t|isn’t|aren’t|without|outside|beyond|only|unavailable|missing|neither|none|nothing|never|instead|unable|unknown|yet)\b|n[’']t\b/i;
/** Is the reply of this kind, judged from its contents? */
export const acts = {
  data: hasNumbers,
  model: (r) =>
    pathsOf(r).some((p) => /^\/models(\/|\?|$)/.test(p)) ||
    cardsOf(r, "model").length > 0 ||
    (words(substance(r)) >= 8 && /model/i.test(visible(r))),
  models: (r) =>
    cardsOf(r, "model").length > 1 ||
    blocksOf(r, "table").length > 0 ||
    blocksOf(r, "list").length > 0 ||
    pathsOf(r).some((p) => p.startsWith("/models")) ||
    (words(substance(r)) >= 8 && /models/i.test(prose(r))),
  studies: (r) =>
    (r.studies?.length ?? 0) > 0 ||
    cardsOf(r, "study").length > 0 ||
    pathsOf(r).some((p) => p.startsWith("/results")),
  study: (r) =>
    cardsOf(r, "study").length > 0 ||
    (r.studies?.length ?? 0) > 0 ||
    pathsOf(r).some((p) => p.startsWith("/results/")) ||
    (words(substance(r)) >= 12 && /stud/i.test(visible(r))),
  /** What a study says, not just a link to it. */
  finding: (r) =>
    words(substance(r)) +
      words(
        blocksOf(r, "list")
          .flatMap((b) => b.items)
          .join(" "),
      ) >=
      12 &&
    !isGeneric(r) &&
    r.kind !== "navigation" &&
    !/\bstud(y|ies) (fits?|match(es)?)\b/i.test(prose(r)),
  tools: (r) =>
    (r.apps?.length ?? 0) > 0 ||
    cardsOf(r, "tool").length > 0 ||
    pathsOf(r).some((p) => p.startsWith("/application_library")),
  page: (r) => pathsOf(r).length > 0,
  define: (r) => words(substance(r)) >= 8,
  about: (r) => words(substance(r)) >= 8,
  howto: (r) => words(substance(r)) >= 8 || blocksOf(r, "list").length > 0,
  trust: (r) => words(substance(r)) >= 8,
  chat: (r) => words(prose(r)) >= 1 && !hasNumbers(r) && !isBareMenu(r),
  offtopic: (r) => words(substance(r)) >= 5 && !hasNumbers(r),
  unavailable: (r) =>
    NOT_HERE.test(said(r) + (r.notes ?? []).join(" ")) && words(substance(r)) >= 5,
  clarify: (r) =>
    /\?/.test(prose(r)) &&
    ((r.options?.length ?? 0) > 0 || (r.followups?.length ?? 0) > 0 || hasEvidence(r)),
};

const MODEL_NAMES_WITH_UNDERSCORE = /\b(TIAM_Grantham|DLR_LEV|TRANSIENCE_LCA\w*)\b/g;
const rawCode = (text) => {
  const t = text.replace(MODEL_NAMES_WITH_UNDERSCORE, "");
  return (
    /[A-Z][\w &/-]*\|\s?[A-Za-z][\w &]*/.exec(t)?.[0] ??
    /\b[A-Za-z0-9]{2,}_[A-Za-z0-9_]+\b/.exec(t)?.[0]
  );
};
const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const sentences = (s) =>
  s
    .replace(/\b(e\.g|i\.e|vs|approx|etc|Dr|No)\./gi, "$1")
    .split(/[.!?]["”)]?\s+(?=[\p{Lu}\d“"])/u)
    .filter((x) => x.trim()).length;

/** Checks that hold for every reply. Returns the problems found. `v2` turns on what only v2 promises. */
export function universal(r, { question = "", previous, v2 = isV2(r) } = {}) {
  const problems = [];
  const add = (id, detail = "") => problems.push({ id, detail });
  const text = prose(r);
  if (!text.trim()) add("empty");
  if (r.kind === "error") add("error", text.slice(0, 80));
  if (isBareMenu(r) && ((r.options?.length ?? 0) > 0 || /\?/.test(text)))
    add("bare-menu", text.slice(0, 80));
  const code = rawCode(text);
  if (code) add("raw-code", code);
  if (/—/.test(text)) add("em-dash");
  if (/type a change/i.test(text)) add("type-a-change");
  const broken = /\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b/.exec(
    [visible(r), ...(r.followups ?? []).flatMap((f) => [f.label, f.text])].join("\n"),
  );
  if (broken) add("broken-text", broken[0]);
  // A greeting or "No." before the sentence is fine.
  if (r.headline && sentences(r.headline.replace(/^\S+( \S+)?[.!,] /, "")) > 1)
    add("headline-sentences", r.headline);
  if (words(text) > 105) add("too-long", `${words(text)} words`);
  const marks = [...text.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]));
  const cited = new Set((r.sources ?? []).map((s) => s.n));
  const loose = marks.filter((n) => !cited.has(n));
  if (loose.length) add("citation", `[${loose[0]}] has no source`);
  const bad = pathsOf(r).filter((p) => typeof p !== "string" || !p.startsWith("/"));
  if (bad.length) add("path", String(bad[0]));
  if (hasNumbers(r)) {
    const lost = untracedNumbers(r, question);
    if (lost.length) add("untraced-number", lost.slice(0, 4).join(", "));
  }
  if (v2) {
    const next = r.followups ?? [];
    if (next.length < 2 || next.length > 4) add("followup-count", String(next.length));
    const seen = next.map((f) => norm(f.text ?? ""));
    if (
      new Set(seen).size !== seen.length ||
      new Set(next.map((f) => norm(f.label ?? ""))).size !== next.length
    )
      add("followup-duplicate");
    if (question && seen.includes(norm(question))) add("followup-repeats-question");
    if (next.some((f) => !f.text || !f.label)) add("followup-empty");
  }
  if (previous && norm(previous.question) !== norm(question)) {
    const same = (x) => norm(prose(x)) + JSON.stringify(x.blocks ?? x.plan?.filters ?? "");
    if (norm(text) && same(previous.reply) === same(r)) add("same-reply-twice");
  }
  return problems;
}

/** The exact values the reply says it used, per dimension. */
export function filtersOf(r) {
  const out = {};
  for (const [k, v] of Object.entries(r.plan?.filters ?? r.filters ?? {})) out[k] = [...list(v)];
  for (const s of r.scope ?? []) (out[s.key] ??= []).push(...(s.exact ?? []), s.value);
  for (const s of r.selection ?? [])
    (out[s.key] ??= []).push(...s.values.flatMap((v) => [v.id, v.label]));
  out.years = [...list(out.years), ...list(r.years), ...list(r.plan?.years)].map(String);
  for (const b of blocksOf(r, "chart")) out.years.push(...b.years.map(String));
  return out;
}

const has = (text, needle) => {
  // "/…/" is a pattern; anything else is a case-insensitive piece of text. Dashes and spaces are equal.
  const flat = (s) =>
    s
      .toLowerCase()
      .replace(/[‐-–−-]/g, "-")
      .replace(/₂/g, "2")
      .replace(/’/g, "'")
      .replace(/[\u00a0\u202f]/g, " ");
  return /^\/.*\/$/.test(needle)
    ? new RegExp(needle.slice(1, -1), "i").test(flat(text))
    : flat(text).includes(flat(needle));
};

const DOWN =
  /\b(fall|falls|fell|falling|declin\w*|drop\w*|decreas\w*|reduc\w*|lower|less|shrink\w*|halv\w*|cut|cuts|down|below|phas\w* out|disappear\w*|smaller|fewer|near zero|shed\w*|collaps\w*|dwindl\w*)\b/i;
const UP =
  /\b(rise|rises|rising|rose|grow\w*|increas\w*|higher|more|climb\w*|expand\w*|doubl\w*|tripl\w*|triple|quadrupl\w*|fold|up|above|larger|surg\w*|multipl\w*|gain\w*|times)\b/i;
const FLAT =
  /\b(flat|stable|steady|similar|same|unchanged|constant|little|barely|hardly|level|roughly|slightly|plateau\w*)\b/i;
const MIXED =
  /\b(some|most|disagree|differ|range|between|depends|varies|vary|mixed|split|while|but|half|of the|of \d+)\b/i;
const NO =
  /\b(no|not|none|neither|short|still|remain\w*|above|miss\w*|far from|fail\w*|never|cannot|unlikely)\b|n[’']t\b/i;

/**
 * Compare the reply with numbers the harness read itself. `truth` is
 * { values: number[] at the asked year, starts: number[] paired start values, unit, ranked: [{label, aliases, value}] }.
 */
export function checkNumeric(r, spec, truth) {
  const text = [
    said(r),
    ...blocksOf(r, "stats").flatMap((b) =>
      b.items.map((i) => `${i.label} ${i.value} ${i.detail ?? ""}`),
    ),
    ...(r.facts ?? []),
  ].join("\n");
  const inTable = blocksOf(r, "table")
    .map((b) => b.rows.map((x) => x.join(" ; ")).join("\n"))
    .join("\n");
  const tolerance = spec.tol ?? 0.05;
  const op = spec.op ?? "value";
  if (op === "rank") {
    if (!truth.ranked?.length) return "no truth to compare with";
    const best = truth.ranked[0].value;
    const fair = truth.ranked.filter(
      (x) => Math.abs(x.value - best) <= Math.abs(best) * (spec.tol ?? 0.1),
    );
    const said = r.headline ?? r.text ?? "";
    return fair.some((x) => x.aliases.some((a) => has(`${said}\n${r.text ?? ""}`, a)))
      ? undefined
      : `expected ${fair.map((x) => x.label).join(" or ")} to be named as the ${spec.dir ?? "max"}`;
  }
  const v = truth.values;
  if (!v?.length) return "no truth to compare with";
  if (op === "reaches") {
    const target = spec.target ?? 0;
    const slack = spec.slack ?? 0;
    const met = truth.values.filter((x) =>
      spec.above ? x >= target - slack : x <= target + slack,
    ).length;
    if (met === 0)
      return NO.test(text) ? undefined : `should say no (0 of ${v.length} lines get there)`;
    if (met === v.length)
      return /\b(yes|reach\w*|meet\w*|achiev\w*|below zero|net zero|get\w* there|do(es)?|negative|above)\b/i.test(
        text,
      )
        ? undefined
        : `should say yes (${met} of ${v.length})`;
    return MIXED.test(text) || NO.test(text)
      ? undefined
      : `should say it depends (${met} of ${v.length})`;
  }
  const lo = Math.min(...v),
    hi = Math.max(...v);
  if (op === "direction" || op === "change") {
    const changes = v.map((x, i) => (x - truth.starts[i]) / (Math.abs(truth.starts[i]) || 1));
    const up = changes.filter((c) => c > 0.03).length,
      down = changes.filter((c) => c < -0.03).length;
    const n = changes.length;
    const middle = [...changes].sort((x, y) => x - y)[n >> 1];
    const ok =
      (down + up < n / 2 && (middle < 0 ? DOWN : UP).test(text)) ||
      (down === n && DOWN.test(text)) ||
      (up === n && UP.test(text)) ||
      (down < n &&
        up < n &&
        ((down >= n / 2 && DOWN.test(text)) ||
          (up >= n / 2 && UP.test(text)) ||
          FLAT.test(text) ||
          MIXED.test(text)));
    if (!ok) return `direction: ${down} of ${n} lines fall, ${up} rise; the answer does not say so`;
    if (op === "direction") return;
    const pct = changes.map((c) => Math.abs(c * 100));
    const margin = spec.points ?? 6;
    if (
      numbersIn(text).some(
        (x) =>
          x.percent && x.value >= Math.min(...pct) - margin && x.value <= Math.max(...pct) + margin,
      )
    )
      return;
    if (/\b(half|halv\w*|third|quarter|doubl\w*|tripl\w*|times|fold)\b/i.test(text)) return;
    // Both ends given is as good as the percentage.
  }
  // Another unit counts only when the reply names it: Gt or billion for Mt or million, TWh for EJ.
  const everything = `${text}\n${inTable}\n${(r.blocks ?? []).map((b) => `${b.unit ?? ""} ${b.unitShort ?? ""} ${b.title ?? ""}`).join(" ")}`;
  const factors = [1];
  if (/\bGt|gigaton|billion|\bbn\b|thousand|\bTW\b|terawatt\b/i.test(everything))
    factors.push(1000);
  if (/\btrillion|\btn\b/i.test(everything)) factors.push(1000, 1e6);
  if (/million|\bMt\b|\bMW\b/i.test(everything)) factors.push(1 / 1000, 1 / 1e6);
  if (/TWh|terawatt/i.test(everything)) factors.push(1 / 277.778);
  const stated = numbersIn(`${text}\n${op === "value" ? inTable : ""}`).filter(
    (x) => (!x.percent || truth.unit === "%") && !COUNTED.test(x.after),
  );
  const ok = stated.some((x) =>
    [x.value, -x.value].some((s) =>
      factors.some((f) => {
        const y = s * f;
        return (
          y >= lo - Math.abs(lo) * tolerance - 1e-9 && y <= hi + Math.abs(hi) * tolerance + 1e-9
        );
      }),
    ),
  );
  return ok ? undefined : `no stated number lies in ${fmt(lo)} to ${fmt(hi)} ${truth.unit ?? ""}`;
}
const fmt = (n) => (Math.abs(n) >= 100 ? n.toFixed(0) : n.toPrecision(3));

/** Does the reply do what this question needs? `truths` holds one truth per numeric check. */
export function specific(r, expect = {}, truths = []) {
  const problems = [];
  const add = (id, detail = "") => problems.push({ id, detail });
  const seen = visible(r);
  if (expect.act && !list(expect.act).some((a) => acts[a](r)))
    add("act", `not ${list(expect.act).join(" or ")}`);
  for (const a of expect.all ?? []) if (!acts[a](r)) add("act", `no ${a} in the answer`);
  const mayList = ["tools", "page"];
  if (
    (r.apps?.length ?? 0) > 0 &&
    !isV2(r) &&
    expect.act &&
    !list(expect.act).some((a) => mayList.includes(a))
  )
    add("act", "answered with a list of tools");
  const generic = ["chat", "offtopic"];
  if (
    isGeneric(r) &&
    !expect.generic &&
    (expect.notGeneric || !list(expect.act).some((a) => generic.includes(a)))
  )
    add("generic", "says what it can do instead of answering");
  // A data answer to a question that is not about numbers is a wrong turn.
  if (
    expect.act &&
    !list(expect.act).some((a) =>
      ["data", "unavailable", "study", "finding", "studies", "model", "models"].includes(a),
    ) &&
    hasPlanRows(r)
  )
    add("act", "answered with a data query");
  if (expect.asksBack === false && asksBack(r)) add("asks-back", prose(r).slice(0, 80));
  if (expect.hasChart !== undefined && hasChart(r) !== expect.hasChart)
    add("chart", expect.hasChart ? "no chart" : "unwanted chart");
  const used = filtersOf(r);
  for (const [key, wanted] of Object.entries(expect.filters ?? {})) {
    const got = used[key] ?? [];
    if (key === "years") {
      const span = got.join(" ").match(/\d{4}/g)?.map(Number) ?? [];
      const missing = list(wanted).filter(
        (y) =>
          !(span.includes(Number(y)) || (Math.min(...span) <= y && Math.max(...span) >= y)) &&
          !has(seen, String(y)),
      );
      if (missing.length) add("years", `${missing.join(", ")} not covered`);
    } else if (
      !list(wanted).some((w) =>
        got.some((g) => (w.startsWith("/") ? has(g, w) : g.toLowerCase() === w.toLowerCase())),
      )
    )
      add(
        `filter-${key}`,
        `got ${got.slice(0, 3).join(", ") || "nothing"}; wanted ${list(wanted).slice(0, 4).join(" or ")}`,
      );
  }
  for (const group of expect.mentions ?? [])
    if (!list(group).some((m) => has(seen, m))) add("mentions", list(group).join(" / "));
  for (const m of expect.notMentions ?? []) if (has(prose(r), m)) add("not-mentions", m);
  if (expect.path) {
    const offered = pathsOf(r);
    if (
      !list(expect.path).some((p) =>
        offered.some((o) => o === p || (p !== "/" && String(o).startsWith(p))),
      )
    )
      add(
        "path-missing",
        `${list(expect.path).join(" or ")}; offered ${offered.slice(0, 3).join(", ") || "none"}`,
      );
  }
  if (expect.maxWords && words(prose(r)) > expect.maxWords)
    add("max-words", `${words(prose(r))} > ${expect.maxWords}`);
  list(expect.numeric).forEach((spec, i) => {
    const problem = checkNumeric(r, spec, truths[i] ?? {});
    if (problem) add("numeric", problem);
  });
  return problems;
}

function selfTest() {
  let failed = 0,
    count = 0;
  const test = (name, ok) => {
    count++;
    if (!ok) {
      failed++;
      console.log("✗", name);
    }
  };
  const ids = (r, o) => universal(r, o).map((p) => p.id);
  const next = [
    { label: "By model", text: "Show it by model" },
    { label: "Germany", text: "And Germany?" },
  ];
  const chart = {
    type: "chart",
    kind: "line",
    title: "CO2 emissions",
    unit: "million tonnes",
    unitShort: "Mt",
    years: [2020, 2050],
    series: [
      { id: "a", label: "GCAM-PR 5.3", values: [3444, 1722] },
      { id: "b", label: "MUSE", values: [3000, 2400] },
    ],
  };
  const good = {
    kind: "result",
    headline: "EU emissions fall by 20% to 50% by 2050.",
    text: "GCAM-PR 5.3 is lowest at 1,722 Mt; the 2 models start at 3,000 to 3,444 Mt.",
    blocks: [chart],
    followups: next,
    trace: [],
  };
  test("a good reply passes", ids(good, { question: "x" }).length === 0);
  test(
    "untraced number",
    ids({ ...good, headline: "EU emissions fall by 77% by 2050." }).includes("untraced-number"),
  );
  test(
    "rounded number",
    !ids({ ...good, headline: "Emissions are about 1,700 Mt in 2050." }).includes(
      "untraced-number",
    ),
  );
  test(
    "gigatonnes",
    !ids({ ...good, headline: "Emissions are 1.7 Gt in 2050." }).includes("untraced-number"),
  );
  const menu = {
    kind: "ask",
    text: "Which variable do you mean? These are the closest matches; search for others.",
    options: [{ id: "a", label: "A" }],
    trace: [],
  };
  test("bare menu", ids(menu).includes("bare-menu") && asksBack(menu));
  test(
    "a headline question is still a menu",
    ids({ ...menu, headline: "Which variable?", text: "" }).includes("bare-menu"),
  );
  const can = {
    kind: "ask",
    text: "I can show IAMPARIS data, find a page or a tool, explain a concept, or pick the studies relevant to you.",
    options: [{ id: "a", label: "A" }],
  };
  test("generic line suits a greeting", !isBareMenu(can) && !specific(can, { act: "chat" }).length);
  test("generic line is no answer", specific(can, { act: "trust" }).length > 0);
  test(
    "a count is no value",
    checkNumeric(
      { headline: "", text: "6 series from 6 models" },
      { op: "value" },
      { values: [5, 7] },
    ),
  );
  test(
    "gigatonnes for Mt",
    !checkNumeric(
      { headline: "About 1.7 Gt.", text: "" },
      { op: "value" },
      { values: [1700, 1750] },
    ),
  );
  test(
    "defaults note is no no",
    checkNumeric(
      { text: "Not named, so assumed: the study." },
      { op: "reaches" },
      { values: [1722] },
    ),
  );
  test(
    "a definition is no menu",
    !isBareMenu({ kind: "answer", text: "Net zero means emissions and removals balance." }),
  );
  test("raw path", ids({ ...good, text: "Emissions|CO2 in EU" }).includes("raw-code"));
  test("raw scenario", ids({ ...good, text: "Current policies (PR_WWH_CP)" }).includes("raw-code"));
  test(
    "TIAM_Grantham is a name",
    !ids({ ...good, text: "TIAM_Grantham is highest." }).includes("raw-code"),
  );
  test("em dash", ids({ ...good, text: "Lower — much lower." }).includes("em-dash"));
  test(
    "greeting is no sentence",
    !ids({ ...good, headline: "Hello. Ask me about results." }).includes("headline-sentences"),
  );
  test(
    "two sentences",
    ids({ ...good, headline: "It falls to nothing. It then rises." }).includes(
      "headline-sentences",
    ),
  );
  test(
    "decimal is one sentence",
    !ids({ ...good, headline: "It falls to 1.7 Gt vs. 3.4 Gt." }).includes("headline-sentences"),
  );
  test(
    "citation",
    ids({ ...good, text: "So it is [2].", sources: [{ n: 1, title: "x", kind: "docs" }] }).includes(
      "citation",
    ),
  );
  test(
    "path",
    ids({ ...good, actions: [{ type: "navigate", label: "x", path: "models" }] }).includes("path"),
  );
  test("followups", ids({ ...good, followups: [next[0], next[0]] }).includes("followup-duplicate"));
  test("one followup", ids({ ...good, followups: [next[0]] }).includes("followup-count"));
  test(
    "repeats question",
    ids(good, { question: "and germany" }).includes("followup-repeats-question"),
  );
  test(
    "same twice",
    ids(good, { question: "b", previous: { question: "a", reply: good } }).includes(
      "same-reply-twice",
    ),
  );
  test("undefined", ids({ ...good, text: "In undefined it falls." }).includes("broken-text"));
  test("value ok", !checkNumeric(good, { op: "value" }, { values: [1700, 2400] }));
  test("value wrong", checkNumeric(good, { op: "value" }, { values: [50, 60] }));
  test(
    "a year is no value",
    checkNumeric(
      { headline: "In 2050 it is high.", text: "" },
      { op: "value" },
      { values: [2000, 2100] },
    ),
  );
  test(
    "change ok",
    !checkNumeric(good, { op: "change" }, { values: [1722, 2400], starts: [3444, 3000] }),
  );
  test(
    "direction wrong",
    checkNumeric(
      { headline: "Emissions rise strongly.", text: "" },
      { op: "direction" },
      { values: [1, 1], starts: [2, 2] },
    ),
  );
  test(
    "reaches no",
    !checkNumeric(
      { headline: "No, 1,722 Mt remain.", text: "" },
      { op: "reaches" },
      { values: [1722] },
    ),
  );
  test(
    "reaches no, said yes",
    checkNumeric(
      { headline: "Yes, the EU gets to net zero.", text: "" },
      { op: "reaches" },
      { values: [1722] },
    ),
  );
  test(
    "rank",
    !checkNumeric(
      { headline: "MUSE is highest.", text: "" },
      { op: "rank" },
      { ranked: [{ label: "MUSE", aliases: ["muse"], value: 9 }] },
    ),
  );
  test("mentions any-of", !specific(good, { mentions: [["nope", "gcam"]] }).length);
  test("pattern", !specific(good, { mentions: [["/fall|drop/"]] }).length);
  test("act data", !specific(good, { act: "data", hasChart: true, asksBack: false }).length);
  test("act not tools", specific(good, { act: "tools" }).length > 0);
  test(
    "filters",
    !specific({ ...good, filters: { region: ["EU"] } }, { filters: { region: ["EU", "EU27"] } })
      .length,
  );
  test(
    "filters wrong",
    specific({ ...good, filters: { region: ["World"] } }, { filters: { region: ["EU"] } }).length >
      0,
  );
  test("years inside the span", !specific(good, { filters: { years: [2030] } }).length);
  test(
    "path prefix",
    !specific(
      { text: "x", actions: [{ type: "navigate", path: "/models/30" }] },
      { path: "/models" },
    ).length,
  );
  console.log(`${count - failed}/${count} self-tests pass`);
  process.exit(failed ? 1 : 0);
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href &&
  process.argv.includes("--self-test")
)
  selfTest();
