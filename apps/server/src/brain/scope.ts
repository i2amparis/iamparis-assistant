import type { Dimension, Exclusion, Filters, ResultRow } from "../shared/types.ts";
import { knownRegions, workspaces } from "../tools/catalog.ts";
import type { Results } from "../tools/results.ts";
import { namedFacets } from "../tools/studies.ts";
import { regionFor, studiesNamed } from "./data.ts";
import { modelIndex } from "./knowledge.ts";
import { scenarioName } from "./names.ts";
import { codesOf, namedPlaces, replacedPlaces, titlesIn } from "./places.ts";
import { placesIn, type Request } from "./understand.ts";

/*
 * What the visitor named is binding: exact models and scenario codes, read against the names the
 * results really hold, and what they want left out. The filtered view and the check before a reply
 * goes out follow exclusion_guard.py and answer_fulfilment.py of the colleague's iam-data-chatbot;
 * the reading of the words is new.
 */

const and = (list: string[]) => (list.length < 2 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);
const unique = <T>(list: T[]) => [...new Set(list)];
const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* ── The names the results hold ─────────────────────────────────────────── */

export type Catalogue = { models: string[]; scenarios: string[] };
let latest: Catalogue = { models: [], scenarios: [] };
/** Every model and scenario with results. When the service is slow or down, the last list serves. */
export async function catalogueOf(api: Results): Promise<Catalogue> {
  const read = (async () => {
    const models = await api.distinct("modelName", {});
    latest = { models, scenarios: await api.distinct("scenario", {}) };
  })().catch(() => undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([read, new Promise((done) => (timer = setTimeout(done, 2500)))]);
  clearTimeout(timer);
  return latest;
}

/* ── Models ─────────────────────────────────────────────────────────────── */

type Token = { word: string; start: number; end: number };
/** The parts of a name: "OPEN-PROMv2.2.1" is open, prom, 2.2.1 and "GCAM 7_0" is gcam, 7.0. */
const token = /v?\d+(?:[._]\d+)*(?![A-Za-z\d])|[A-Za-z]+?(?=v\d+(?:[._]\d+)*(?![A-Za-z\d]))|[A-Za-z]{3,}(?=\d+\.\d)|[\p{L}\d]+/giu;
const tokensOf = (text: string): Token[] =>
  [...text.matchAll(token)].map((m) => ({ word: m[0].toLowerCase().replace(/^v(?=\d)/, "").replace(/_/g, "."), start: m.index, end: m.index + m[0].length }));
const isVersion = (w: string) => /^\d+(\.\d+)*$/.test(w);
/** "7" and "7.0" are one version, and "5" stands for 5.3. */
const sameWord = (said: string, own: string) => said === own || (isVersion(said) && isVersion(own) && `${own}.`.startsWith(`${said.replace(/(\.0)+$/, "")}.`));
const splits = new Map<string, string[]>();
const wordsOfName = (name: string) => splits.get(name) ?? (splits.set(name, tokensOf(name).map((t) => t.word)), splits.get(name)!);
/** How many of the said parts a name holds, one after the other: from its start, or at least two of them. */
function shared(said: string[], name: string): number {
  const own = wordsOfName(name);
  let most = 0;
  for (let at = 0; at < own.length; at++) {
    let n = 0;
    while (n < said.length && at + n < own.length && sameWord(said[n], own[at + n])) n++;
    if (n > most && (at === 0 || n > 1)) most = n;
  }
  return most;
}
const covers = (said: string, name: string) => {
  const words = wordsOfName(said);
  return words.length > 0 && shared(words, name) === words.length;
};
// Parts of model names that are ordinary words, or the name of something else, on their own.
const notAlone = new Set(["eu", "open", "gem", "hu", "psm", "china", "transience", "model"]);
const everyday = new Set(["forecast", "muse", "atom", "ices", "message", "aim", "image", "remind", "times", "mario", "prime", "expanse", "chance", "manage", "dice", "leap", "heb", "diva", "maple", "poles"]);
const familyKey = (name: string) => { const w = wordsOfName(name); return w.slice(0, notAlone.has(w[0]) ? 2 : 1).join(" "); };

export type ModelHit = {
  /** The name as typed. */
  said: string;
  start: number;
  end: number;
  /** The published models the name covers; none when it names a version that is not there. */
  ids: string[];
  /** A version, or one of several models of the family, was named: nothing else may take its place. */
  exact: boolean;
  /** The published versions of the family, when the one that was named is not among them. */
  others?: string[];
};
/** The models a text names, longest name first: "GCAM-PR 5.3" is one name, and not GCAM. */
export function modelHits(text: string, { models }: Catalogue = latest, more: string[] = []): ModelHit[] {
  const names = [...models, ...more];
  const parts = tokensOf(text);
  const near = (i: number) => i + 1 < parts.length && /^[\s_-]{0,2}$/.test(text.slice(parts[i].end, parts[i + 1].start));
  const out: ModelHit[] = [];
  for (let i = 0; i < parts.length; i++) {
    let run = i;
    while (run - i < 5 && near(run)) run++;
    const said = parts.slice(i, run + 1).map((t) => t.word);
    const counts = names.map((m) => shared(said, m));
    const n = Math.max(0, ...counts);
    if (!n) continue;
    const { word, start } = parts[i];
    const end = parts[i + n - 1].end;
    const typed = text.slice(start, end);
    const beside = /\bmodels?[\s:“"]*$/i.test(text.slice(0, start)) || /^["”]?\s+models?\b/i.test(text.slice(end));
    if (n === 1) {
      if (notAlone.has(word) || (word.length < 3 && !beside) || (isVersion(word) && !(beside && models.includes(word)))) continue;
      const twin = models.includes(typed) && models.some((m) => m !== typed && m.toLowerCase() === typed.toLowerCase() && text.includes(m));
      if (everyday.has(word) && !beside && !twin && typed !== typed.toUpperCase()) continue;
      if (namedPlaces(typed).length || namedFacets("project", typed).length) continue;
    }
    const ids = unique(names.filter((_, k) => counts[k] === n)).filter((m) => models.includes(m));
    if (ids.includes(typed) && ids.some((m) => m !== typed && m.toLowerCase() === typed.toLowerCase() && new RegExp(`(?<![\\w-])${escaped(m)}(?![\\w-])`).test(text))) {
      out.push({ said: typed, start, end, ids: [typed], exact: true });
      i += n - 1;
      continue;
    }
    const family = models.filter((m) => ids.some((id) => familyKey(id) === familyKey(m)));
    const next = parts[i + n];
    const wrong = ids.length && next && near(i + n - 1) && isVersion(next.word) && /[.]|^v/i.test(text.slice(next.start, next.end)) && !/^\s*(°|degrees?|c\b|%|percent|times\b)/i.test(text.slice(next.end));
    const stop = wrong ? next.end : end;
    // "TIAM 3.2" is TIAM_Grantham 3.2: the only one of the family with that version.
    const only = wrong ? family.filter((m) => wordsOfName(m).some((w) => isVersion(w) && sameWord(next.word, w))) : [];
    if (only.length === 1) {
      out.push({ said: only[0], start, end: stop, ids: only, exact: true });
      i += n;
      continue;
    }
    out.push({ said: text.slice(start, stop).replace(/(?<=\d)_(?=\d)/g, "."), start, end: stop, ids: wrong ? [] : ids, exact: Boolean(wrong) || family.length > ids.length, ...(wrong ? { others: family } : {}) });
    i += n - 1 + (wrong ? 1 : 0);
  }
  return out;
}

/** Whether anything here goes by this name: results or a model page. */
export const isKnown = (name: string) => modelHits(`model ${name}`, latest, modelIndex().map((m) => m.name)).length > 0;
/** Whether a name says more than the family: its version, or which of several models it is. */
export const isExact = (name: string) => modelHits(name).some((h) => h.exact);

/** The model a name means among those with data. A version that was named is never exchanged for another. */
export function modelNamed(name: string, available: string[], among: string[] = []): string | undefined {
  // "MUSE or muse": two records whose names differ in nothing but their capitals.
  // "gcam and GCAM-PR 5.3": beside another of its family, the name of a record is that record.
  if (among.some((m) => m !== name && (m.toLowerCase() === name.toLowerCase() || (latest.models.includes(name) && covers(name, m))))) return available.find((m) => m === name);
  const same = (m: string) => wordsOfName(m).join(" ") === wordsOfName(name).join(" ");
  const held = available.filter((m) => covers(name, m));
  if (held.length) return held.find((m) => m === name) ?? held.find(same) ?? held[0];
  const words = wordsOfName(name);
  if (words.slice(1).some(isVersion) || latest.models.some((m) => covers(name, m))) return undefined;
  // The name of a model page ("E3ME-FTT") whose results stand under the name of the family.
  return notAlone.has(words[0]) ? undefined : available.find((m) => wordsOfName(m)[0] === words[0]);
}

/* ── Scenarios ──────────────────────────────────────────────────────────── */

/** A code rather than a name: it is read letter for letter, "NDC_LTT" apart from "NDC-LTT". */
export const isCode = (s: string) => /^[A-Za-z\d.]+(?:[_|-][A-Za-z\d.]+)+$/.test(s) && (/[_|]/.test(s) || /^[A-Z]{2,}-[A-Z]/.test(s));
const edge = { before: "(?<![\\w|-])", after: "(?![\\w|]|-\\w)" };
export type CodeHit = { said: string; start: number; end: number; ids: string[]; /** Codes nearest to one that does not exist. */ near?: string[] };
/** Scenario codes typed in a text; one that no study has comes back without ids. */
export function codeHits(text: string, { models, scenarios }: Catalogue = latest): CodeHit[] {
  const out: CodeHit[] = [];
  const free = (start: number, end: number) => !out.some((h) => start < h.end && end > h.start);
  const add = (pattern: RegExp, ids: (said: string) => string[], ok: (m: RegExpMatchArray) => boolean = () => true) => {
    for (const m of text.matchAll(pattern)) if (free(m.index!, m.index! + m[0].length) && ok(m)) out.push({ said: m[0], start: m.index!, end: m.index! + m[0].length, ids: ids(m[0]) });
  };
  // Short names in capitals and names of several words count beside a word that says it is a scenario.
  const spoken = /\b(scenarios?|pathways?|cases?|under)\b/i.test(text);
  const plain = (s: string) => spoken && !/^(baseline|reference)$/i.test(s) && (/^[A-Z]{3,}$/.test(s) || (/\s/.test(s) && s.length > 6));
  for (const s of [...scenarios].sort((a, b) => b.length - a.length)) if (isCode(s) || plain(s)) add(new RegExp(edge.before + escaped(s) + edge.after, "g"), () => [s]);
  const loose = new RegExp(`${edge.before}[A-Za-z][A-Za-z\\d]*(?:_[A-Za-z\\d.]*[A-Za-z\\d])+${edge.after}|${edge.before}(?:NDC|NPI|CHM|CP)(?:-[A-Z]{2,})+${edge.after}`, "g");
  const other = (s: string) => modelHits(s, { models, scenarios: [] }).some((h) => h.end - h.start === s.length) || knownRegions.some((r) => r.id.toLowerCase() === s.toLowerCase());
  if (scenarios.length) add(loose, (said) => scenarios.filter((s) => s.toLowerCase() === said.toLowerCase()), (m) => !other(m[0]));
  for (const h of out) if (!h.ids.length) h.near = nearest(h.said, scenarios);
  return out.sort((a, b) => a.start - b.start);
}
function nearest(said: string, scenarios: string[]): string[] {
  const flat = (s: string) => s.toLowerCase().replace(/[^a-z\d]/g, "");
  const start = (s: string) => { let n = 0; while (n < s.length && s[n] === flat(said)[n]) n++; return n; };
  const like = (s: string) => start(flat(s)) - Math.abs(flat(s).length - flat(said).length) / 10;
  return scenarios.filter((s) => isCode(s) && start(flat(s)) >= Math.max(4, flat(said).length - 3)).sort((a, b) => like(b) - like(a)).slice(0, 2);
}
/** The scenario a code stands for in a study; undefined when the study does not have that very one. */
export const codeIn = (code: string, available: string[]) => available.find((s) => s === code) ?? available.find((s) => s.toLowerCase() === code.toLowerCase());
/** Whether a phrase must be read letter for letter. */
export const isTyped = (s: string) => isCode(s) || (latest.scenarios.includes(s) && /^[A-Z]{3,}$/.test(s));

const phrases: [RegExp, string, (name: string, code: string) => boolean][] = [
  [/^(?:NDCs?(?: pledges?)? (?:with|and|plus) )?(?:the )?(?:long[- ]term (?:targets?|strateg\w+)|LT[TS]s?)\b/i, "long-term targets", (n) => /long-term/i.test(n) && !/ compared with /.test(n)],
  [/^(?:current|existing|present|stated)[- ]polic(?:y|ies)\b/i, "current policies", (n) => /^current policies/i.test(n)],
  [/^(?:NDCs?(?: pledges?| targets?)?|(?:climate |national )?pledges?)\b/i, "NDC pledges", (n) => /^NDC/.test(n) && !/ compared with /.test(n)],
  [/^baselines?\b/i, "baseline", (n) => /^(unharmoni[sz]ed )?baseline( \(harmoni[sz]ed\)|, not harmoni[sz]ed)?$/i.test(n)],
  [/^business[- ]as[- ]usual\b/i, "business as usual", (n) => /^business as usual$/i.test(n)],
  [/^reference\b/i, "reference", (n) => /^reference$/i.test(n)],
  [/^net[- ]?zero\b/i, "net zero", (n, c) => /^net zero/i.test(n) || /^NZE/.test(c)],
];
/** Scenarios a text names in plain words. */
const phrasesIn = (text: string) => {
  const found: string[] = [];
  let rest = text;
  for (const [pattern, name] of phrases) {
    const at = new RegExp(`\\b${pattern.source.slice(1)}${name === "net zero" ? "(?= scenario| pathway)" : ""}`, "gi");
    if (at.test(rest)) found.push(name);
    rest = rest.replace(at, " ");
  }
  return found;
};

/* ── Holding a request to what was typed ────────────────────────────────── */

/** The request with every model and scenario code as the message names it, and without what is left out. */
export function bind(request: Request, text: string, left: Exclusion[] = [], add = true): Request {
  // A code that was read as a model is a scenario.
  const out = { ...request, models: request.models.filter((m) => !isTyped(m) || latest.models.includes(m)) };
  const hits = modelHits(text).filter((h) => h.ids.length || h.others);
  const families = new Set(hits.map((h) => familyKey(h.said)));
  const kept = out.models.filter((m) => !families.has(familyKey(m)));
  const again = out.models.filter((m) => families.has(familyKey(m)));
  const twins = hits.some((h) => hits.some((g) => g.said !== h.said && g.said.toLowerCase() === h.said.toLowerCase()));
  const typed = hits.filter((h) => twins || (add || again.length > 0) && (h.exact || !again.some((m) => covers(m, h.said) && covers(h.said, m)))).map((h) => h.said);
  // Beside another of its family the bare name is the record of that very name.
  const alone = (h: ModelHit) => h.ids.includes(h.said) && hits.some((g) => g.said !== h.said && familyKey(g.said) === familyKey(h.said));
  const held = hits.filter((h) => !typed.includes(h.said)).flatMap((h) => (alone(h) ? [h.said] : again.filter((m) => covers(h.said, m))));
  // "Compare with GCAM-PR 5.3", after numbers of gcam: that record stays beside it.
  const beside = /\b(compar\w+|versus|vs|against|alongside|next to)\b/i.test(text) ? again.filter((m) => latest.models.includes(m) && !hits.some((h) => h.said.toLowerCase() === m.toLowerCase())) : [];
  if (hits.length && (add || again.length)) out.models = unique([...kept, ...beside, ...typed, ...held]);
  const codes = codeHits(text);
  if (codes.length && (add || out.scenarios.length)) {
    const rest = codes.reduceRight((t, h) => t.slice(0, h.start) + " ".repeat(h.end - h.start) + t.slice(h.end), text);
    out.scenarios = unique([...codes.map((h) => h.ids[0] ?? h.said), ...phrasesIn(rest)]);
  }
  // "GCAM 7.0, all scenarios": the version is no scenario.
  out.scenarios = out.scenarios.filter((s) => !/^v?\d+([._]\d+)*$/.test(s) && !hits.some((h) => h.said.toLowerCase() === s.toLowerCase()));
  // The EU of “EU path to net zero” is part of a title, unless it is the only place there is.
  const titles = titlesIn(text);
  const here = titles.length ? placesIn(withoutTitles(text)) : [];
  if (here.length) out.places = out.places.filter((p) => here.includes(p) || !titles.some((t) => namedPlaces(text.slice(t.start, t.end)).some((x) => x.label === p)));
  if (left.length) {
    const gone = (kind: Exclusion["dimension"]) => left.filter((x) => x.dimension === kind);
    out.places = out.places.filter((p) => !gone("region").some((x) => samePlace(x.said, p)));
    const models = gone("modelName").flatMap((x) => x.values);
    out.models = out.models.filter((m) => { const own = latest.models.filter((id) => covers(m, id)); return !own.length || own.some((id) => !models.includes(id)); });
    out.scenarios = out.scenarios.filter((s) => !gone("scenario").some((x) => x.values.includes(s) || phrases.some(([p, name]) => name === x.said && p.test(s))));
  }
  return out;
}

/** The text without the titles of studies: "world" in “Where is the world headed?” is no place. */
export const withoutTitles = (text: string) => titlesIn(text).reduceRight((t, x) => t.slice(0, x.start) + " ".repeat(x.end - x.start) + t.slice(x.end), text);

/* ── What to leave out ──────────────────────────────────────────────────── */

/** Whether a region of the results is the place that was named. */
export const samePlace = (place: string, code: string): boolean => codesOf(place, [code]).length > 0;

type Item = Exclusion & { end: number };
const lead = /^(?:\s*(?:(?:the|a|any|all|both|from|of|for|in|under|with|by|using|counting|including|considering|every|results?|data|models?|scenarios?|stud(?:y|ies)|countr(?:y|ies)|regions?|called|named)\b|["“'‘]))*\s*/i;
const between = /^\s*(?:,\s*(?:and|or|nor)\b|,|and\b|or\b|nor\b|&|\/|\+|as well as\b|plus\b)\s*(?:the\b|["“'‘]|\s)*/i;
const tail = /^(?:["”]|['’](?!s\b))?(?:\s+(?:models?|scenarios?|stud(?:y|ies)|projects?|pathways?|results?|family|versions?)\b)?["”]?/i;

/** The place, model, scenario or study whose name starts exactly here. */
function itemAt(text: string, at: number, catalogue: Catalogue): Item | undefined {
  const rest = text.slice(at);
  const title = workspaces.find((w) => /\s/.test(w.title) && rest.toLowerCase().startsWith(w.title.toLowerCase().replace(/\?$/, "")));
  if (title) return { dimension: "workspace_code", said: title.title, values: [title.code], end: at + title.title.replace(/\?$/, "").length + (/^\??["”']?(?:\s+(?:study|project))?/i.exec(rest.slice(title.title.replace(/\?$/, "").length))?.[0].length ?? 0) };
  const close = (end: number) => end + tail.exec(text.slice(end))![0].length;
  const quoted = /^([^"”“]{3,90}?)["”]/.exec(rest)?.[1];
  const study = quoted && /["“]\s*$/.test(text.slice(0, at)) ? quoted : /^(.{3,80}?)\s+(?:study|project|dataset)\b/i.exec(rest)?.[1];
  // Up to the word "study" there is one name and nothing else.
  if (study && !/[,;?!]|\b(and|or|in|which|what)\b/i.test(study.replace(/[^,;]*headed\??$/, ""))) {
    const { codes, name } = studiesNamed(`${study} study`);
    if (codes?.length) return { dimension: "workspace_code", said: name ?? study, values: codes, end: close(at + study.length) };
  }
  const code = codeHits(text, catalogue).find((h) => h.start === at && h.ids.length);
  if (code) return { dimension: "scenario", said: code.said, values: code.ids, end: close(code.end) };
  const model = modelHits(text, catalogue, modelIndex().map((m) => m.name)).find((h) => h.start === at);
  if (model) return { dimension: "modelName", said: model.said, values: model.ids, end: close(model.end) };
  const named = catalogue.scenarios.filter((s) => /\s/.test(s) && new RegExp(`^${escaped(s)}(?![\\w-])`, "i").test(rest)).sort((a, b) => b.length - a.length)[0];
  if (named) return { dimension: "scenario", said: named, values: [named], end: close(at + named.length) };
  for (const [pattern, said, own] of phrases) {
    const hit = pattern.exec(rest)?.[0];
    if (hit) return { dimension: "scenario", said, values: catalogue.scenarios.filter((s) => own(scenarioName(s), s)), end: close(at + hit.length) };
  }
  const place = namedPlaces(text).find((p) => /^(the )?$/i.test(p.start < at ? text.slice(p.start, at) : text.slice(at, p.start)) && p.end > at);
  return place && { dimension: "region", said: place.label, values: [], end: close(place.end) };
}

/** The names that follow a word such as "excluding": "China, India and the US", and where they end. */
function listAt(text: string, at: number, catalogue: Catalogue): Item[] {
  const items: Item[] = [];
  let from = at + lead.exec(text.slice(at))![0].length;
  for (;;) {
    const item = itemAt(text, from, catalogue);
    const last = items.at(-1);
    if (!item || (last && /,/.test(text.slice(last.end, from)) && item.dimension !== last.dimension)) break;
    // "Excluding China, India's emissions": the comma ends the list. "Compare Germany, without Italy, and France" too.
    if (last && /^\s*,/.test(text.slice(last.end)) && (/^['’]s\b/.test(text.slice(item.end)) || (items.length === 1 && /^\s*,\s*(and|or)\b/.test(text.slice(last.end))))) break;
    items.push(item);
    const next = between.exec(text.slice(item.end))?.[0];
    if (!next) break;
    from = item.end + next.length;
  }
  return items;
}

const cues = [
  /\b(?:excluding|exclud(?:e|es|ed)|except(?:ing)?(?: for)?|other than|apart from|aside from|besides|(?:all|every|any)(?:one|thing|body)?(?: the| other)*(?: (?:models?|scenarios?|countr(?:y|ies)|regions?|stud(?:y|ies)))? but(?! (?:also|not)\b)|without(?: (?:counting|including|considering|using))?|leav(?:e|ing) (?:out|aside)|set(?:ting)? aside|putting aside|ignor(?:e|ing)|disregard(?:ing)?|omit(?:ting)?|minus|not (?:counting|including|considering))\b/gi,
  // "Drop China": an order, not "coal use will drop".
  /(?<=^\W*(?:(?:and|now|then|ok|okay|please|can you|could you)[, ]+)*)(?:drop|remove|skip|take out)\b/gi,
  // "Is China not …", "why not GCAM", "not only TIAM" and "not sure" leave nothing out.
  /(?<!\b(?:why|if|whether|or|does|do|did|will|would|should|could|can|has|have|had|(?<!\b(?:that|which|who) )(?:is|are|was|were)) )\b(?:but )?not\b/gi,
];
const parted = /\b(?:leav(?:e|ing)|set(?:ting)?|put(?:ting)?|tak(?:e|ing)|keep(?:ing)?|with)\b/gi;
const away = /^\s*(?:(?:is|are|being)\s+)?(?:out|aside|off|excluded|removed|omitted|ignored|left (?:out|aside)|set aside)\b(?: of (?:it|this|that|the (?:list|ranking|results|chart|comparison)))?/i;
const asksWhy = /^\W*(?:why|how come|is|are|was|were|does|did|do|which .{0,30}\b(?:is|are|were|was))\b/i;

type Span = { start: number; end: number; items: Item[]; cue: string };
function spansIn(text: string, catalogue: Catalogue): Span[] {
  const spans: Span[] = [];
  const add = (span: Span) => { if (span.items.length && !spans.some((s) => span.start < s.end && span.end > s.start)) spans.push(span); };
  for (const pattern of cues)
    for (const m of text.matchAll(pattern)) {
      const start = m.index;
      const items = listAt(text, start + m[0].length, catalogue);
      if (!items.length) continue;
      const end = items.at(-1)!.end;
      // "Without China's help" is about what China does.
      if (/^without/i.test(m[0]) && /^['’]s\b/.test(text.slice(end))) continue;
      add({ start, end, items, cue: m[0].toLowerCase() });
    }
  for (const m of text.matchAll(parted)) {
    const items = listAt(text, m.index + m[0].length, catalogue);
    const gone = items.length && away.exec(text.slice(items.at(-1)!.end));
    if (gone) add({ start: m.index, end: items.at(-1)!.end + gone[0].length, items, cue: "leave out" });
  }
  if (!asksWhy.test(text))
    for (const m of text.matchAll(/(?<![\p{L}\d_-])[\p{L}\d]/gu)) {
      const items = listAt(text, m.index, catalogue);
      const gone = items.length && /^\s*(?:(?:is|are|being)\s+)?(?:excluded|omitted|left (?:out|aside))\b/i.exec(text.slice(items.at(-1)!.end));
      if (gone) { add({ start: m.index, end: items.at(-1)!.end + gone[0].length, items, cue: "excluded" }); break; }
    }
  return spans.sort((a, b) => a.start - b.start);
}

export type Scope = {
  /** The message without the words that leave something out: the rest is read as before. */
  text: string;
  exclusions: Exclusion[];
  /** What this message adds, and what it brings back. */
  added: Exclusion[];
  back: Exclusion[];
  /** Nothing but a change of what is left out: the question before is asked again. */
  redo: boolean;
};
const everything = /\b(?:include|show|use|with) (?:everything|(?:them )?all) again\b|\b(?:reset|remove|clear|drop|forget|undo|cancel|lift|without) (?:(?:the|all|my|any|that|this|those) )*(?:exclusions?|filters?)\b|\bnothing (?:is )?(?:left out|excluded)\b|\b(?:don'?t|do not|stop) (?:exclud|leav|ignor)\w*\b/i;
const kinds: [RegExp, Exclusion["dimension"]][] = [[/\b(?:all|every) (?:the |of the )?(?:models?)\b/i, "modelName"], [/\b(?:all|every) (?:the )?(?:countr\w+|places|regions)\b/i, "region"], [/\b(?:all|every) (?:the )?scenarios?\b/i, "scenario"], [/\b(?:all|every) (?:the )?stud(?:y|ies)\b/i, "workspace_code"]];
const filler = /\b(?:and|or|if|we|i|what|how|about|when|would|happens?|let's|let|us|see|results?|numbers?|figures?|ranking|list|answer|now|then|ok|okay|please|again|also|same|it|that|this|them|just|do|show|me|but|too|well|as|the|chart|table|one|ones|again|instead|repeat|redo|in|with|thanks?|back|include|add|bring|put|to|can|could|you|models?|scenarios?|countr(?:y|ies)|all|everything|all)\b/gi;

/**
 * What a message leaves out or brings back. `held` lasts from earlier messages until it is named
 * again or everything is brought back. `inner`: the text is not the visitor's own.
 */
export function readScope(text: string, held: Exclusion[] = [], catalogue: Catalogue = latest, { inner = false, follows = false, places = [] as string[] } = {}): Scope {
  const words = text.split(/\s+/).length;
  const spans = spansIn(text, catalogue)
    // "France, not Italy" corrects the places before; it does not leave a place out for good.
    .filter((s) => !(follows && words <= 6 && /^(but )?not$/.test(s.cue) && s.items.every((x) => x.dimension === "region") && placesIn(text).length > s.items.length))
    // "Not Germany, France" asks for France in place of Germany.
    .filter((s) => !(/^(but )?not$/.test(s.cue) && s.items.every((x) => x.dimension === "region") && replacedPlaces(text).length))
    // A model the results do not have can only be left out of something else.
    .filter((s) => s.items.some((x) => x.dimension === "region" || x.values.length) || words > s.items.length + 4);
  let rest = text;
  for (const s of [...spans].reverse()) rest = `${rest.slice(0, s.start).replace(/\b(?:in|for|under|from|across|with|of|by|and|or|but)\s*$/i, "")} ${rest.slice(s.end)}`;
  if (spans.length)
    rest = rest.replace(/\(\s*\)/g, " ").replace(/\s+/g, " ").replace(/\s+([,.;:?!])/g, "$1").replace(/,\s*(?=[,.;?!])/g, "").replace(/^[\s,;:.–-]+|[\s,;:–-]+$/g, "").replace(/\b(?:but|and|or)$/i, "").replace(/\?(["”])\?$/, "?$1").replace(/^\p{Ll}/u, (c) => c.toUpperCase()).trim();
  const found = spans.flatMap((s) => s.items).filter((x) => x.dimension === "region" || x.values.length);
  const added = found.filter((x, i) => found.findIndex((y) => y.dimension === x.dimension && y.said === x.said) === i).map(({ end: _end, ...x }): Exclusion => x);
  let before = held;
  const back: Exclusion[] = [];
  if (!inner && held.length) {
    const drop = (x: Exclusion) => (back.push(x), []);
    if (everything.test(rest)) before = (back.push(...held), []);
    else {
      const models = new Set(modelHits(rest, catalogue).flatMap((h) => h.ids));
      const codes = new Set(codeHits(rest, catalogue).flatMap((h) => h.ids));
      const said = phrasesIn(rest);
      const all = added.length ? [] : kinds.filter(([p]) => p.test(rest)).map(([, d]) => d);
      const study = held.some((x) => x.dimension === "workspace_code") ? (studiesNamed(rest).codes ?? []) : [];
      const here = placesIn(rest);
      before = held.flatMap((x) => {
        if (all.includes(x.dimension)) return drop(x);
        if (x.dimension === "region") return here.some((p) => samePlace(x.said, p)) ? drop(x) : [x];
        if (x.dimension === "workspace_code") return study.length === 1 && x.values.includes(study[0]) ? drop(x) : [x];
        if (x.dimension === "scenario") return said.includes(x.said) || x.values.some((v) => codes.has(v)) ? drop(x) : [x];
        const left = x.values.filter((v) => !models.has(v));
        if (left.length === x.values.length) return [x];
        back.push({ ...x, values: x.values.filter((v) => models.has(v)) });
        return left.length ? [{ ...x, values: left }] : [];
      });
    }
  }
  const same = (a: Exclusion, b: Exclusion) => a.dimension === b.dimension && a.said.toLowerCase() === b.said.toLowerCase();
  const exclusions = [...before.filter((x) => !added.some((a) => same(a, x))), ...added];
  let left = back.length ? rest.replace(everything, " ") : rest;
  if (back.length) for (const p of [...back.map((x) => x.said), ...places]) left = left.replace(new RegExp(escaped(p), "gi"), " ");
  const redo = !inner && (spans.length > 0 || back.length > 0) && !/[\p{L}\d]/u.test(left.replace(filler, " "));
  return { text: rest || text, exclusions, added, back, redo };
}

/* ── The results without what is left out ───────────────────────────────── */

/** The results service as if the excluded records were not in it, so nothing can count, rank or list them. */
export function without(api: Results, list: Exclusion[], used?: () => void): Results {
  if (!list.length) return api;
  const gone = new Set(list.flatMap((x) => x.values.map((v) => `${x.dimension}|${v}`)));
  const places = list.filter((x) => x.dimension === "region").map((x) => x.said);
  const known = new Map<string, boolean>();
  const out = (d: Dimension, value: string): boolean => {
    if (d !== "region") return gone.has(`${d}|${value}`);
    if (!known.has(value)) known.set(value, places.some((p) => samePlace(p, value)));
    return known.get(value)!;
  };
  const narrow = async (filters: Filters): Promise<Filters | undefined> => {
    used?.();
    const f: Filters = { ...filters };
    for (const d of Object.keys(f) as Dimension[]) {
      if (!f[d]) continue;
      f[d] = f[d].filter((v) => !out(d, v));
      if (!f[d].length) return undefined;
    }
    // "Which regions": those that only an excluded model reports do not count either.
    for (const d of ["modelName", "scenario"] as const) {
      if (f[d] || !list.some((x) => x.dimension === d)) continue;
      const all = await api.distinct(d, f.workspace_code ? { workspace_code: f.workspace_code } : {});
      const kept = all.filter((v) => !out(d, v));
      if (!kept.length && all.length) return undefined;
      if (kept.length < all.length) f[d] = kept;
    }
    return f;
  };
  return {
    ...api,
    distinct: async (d, filters) => {
      const f = await narrow(filters);
      return f ? (await api.distinct(d, f)).filter((v) => !out(d, v)) : [];
    },
    rows: async (filters, saved) => {
      const f = await narrow(filters);
      return f ? (await api.rows(f, saved)).filter((r) => !violates(r, out)) : [];
    },
  };
}
const violates = (r: ResultRow, out: (d: Dimension, v: string) => boolean) => out("region", r.region) || out("modelName", r.modelName) || out("scenario", r.scenario) || (r.workspace_code !== undefined && r.workspace_code !== null && out("workspace_code", r.workspace_code));

const spoken = (x: Exclusion) => (x.dimension === "scenario" ? (isCode(x.said) ? x.said : `the ${x.said} scenario${x.said.endsWith("s") ? "s" : ""}`.replace("the current policies", "the current-policies").replace("the NDC pledges", "the NDC").replace("the long-term targets", "the long-term-target")) : x.dimension === "workspace_code" ? `the study “${x.said}”` : x.said === "World" ? "the world total" : /^EU/.test(x.said) ? `the ${x.said}` : x.said);
/** What was left out, for the reply. `here`: the models this question would have had otherwise. */
export function leftOut(list: Exclusion[], here: string[] = []): string {
  const versions = list.filter((x) => x.dimension === "modelName").flatMap((x) => { const own = x.values.filter((v) => here.includes(v)); return own.length ? own : x.values.slice(0, 6); });
  const more = versions.filter((v) => !list.some((x) => x.said === v)).map((v) => v.replace(/(?<=\d)_(?=\d)/g, "."));
  // An internal spelling ("gemini_e3") goes without saying beside the name it stands for.
  const flat = (v: string) => v.toLowerCase().replace(/[^a-z\d]/g, "");
  const names = unique(more).filter((v) => !/^[a-z\d]+(_[a-z\d]+)+$/.test(v) || ![...more, ...list.map((x) => x.said)].some((x) => x !== v && flat(x) === flat(v)));
  return `Leaving out ${and(list.map(spoken))}, as you asked${names.length ? `: ${and(names)} ${names.length === 1 ? "is" : "are"} left out` : ""}.`;
}

/* ── The check before a reply with numbers goes out ─────────────────────── */

/** What was named and could not be kept, as a code for the trace and a sentence for the reader. */
export type Gap = { code: "model_not_kept" | "scenario_not_kept" | "scenario_unknown" | "place_not_kept" | "year_outside" | "exclusion_not_kept"; text: string };
type Asked = { request: Request; years: string[]; exclusions: Exclusion[] };
/** Compare what was named with what the rows hold (answer_fulfilment.py, here also with a consequence). */
export function check(asked: Asked, rows: ResultRow[], known: Gap[] = []): Gap[] {
  const all = asked.request.models;
  const has = (code: Gap["code"], name: string) => known.some((g) => (g.code === code || (code === "scenario_not_kept" && g.code === "scenario_unknown")) && g.text.toLowerCase().includes(name.toLowerCase()));
  const gaps = [...known];
  const [models, scenarios, regions] = (["modelName", "scenario", "region"] as const).map((d) => unique(rows.map((r) => r[d])));
  for (const m of asked.request.models) if (!has("model_not_kept", m) && !modelNamed(m, models, all)) gaps.push({ code: "model_not_kept", text: `${m} is not in these numbers.` });
  for (const s of asked.request.scenarios) if (isTyped(s) && !has("scenario_not_kept", s) && !codeIn(s, scenarios)) gaps.push({ code: "scenario_not_kept", text: `The scenario ${s} is not in these numbers.` });
  for (const p of asked.request.places) if (!has("place_not_kept", p) && !regionFor(p, regions)) gaps.push({ code: "place_not_kept", text: `${p} is not in these numbers.` });
  const last = Math.max(0, ...rows.flatMap((r) => Object.entries(r.years).filter(([, v]) => v !== null).map(([y]) => Number(y))));
  const beyond = asked.years.filter((y) => last && Number(y) > last);
  // A path "to 2100" that ends sooner is said as well; one year inside a named span is not.
  const end = beyond.length ? (asked.years.length > 2 ? [asked.years.at(-1)!] : beyond) : [];
  if (end.length && !has("year_outside", end[0])) gaps.push({ code: "year_outside", text: `There are no results for ${and(end)}: these stop at ${last}.` });
  const gone = asked.exclusions.filter((x) => rows.some((r) => (x.dimension === "region" ? samePlace(x.said, r.region) : x.values.includes(String(r[x.dimension] ?? "")))));
  if (gone.length) gaps.push({ code: "exclusion_not_kept", text: `${and(gone.map(spoken))} could not be left out of these numbers.` });
  return gaps;
}

/** Years no study reaches ("in 2200"), which the reading of years does not see. */
export const farYears = (text: string) =>
  unique([...text.matchAll(/\b(?:in|by|for|until|till|to|after|around|year|and|before|from)\s+(?:the year\s+)?(2[2-9]\d\d|[3-9]\d{3})\b(?!\s*(?:mt|gt|twh|gw|ej|million|billion|%|tonnes|kwh|mw|euros?|dollars?)\b)/gi)].map((m) => m[1]));
