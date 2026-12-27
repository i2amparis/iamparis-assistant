import type { Card, Conversation, Focus, PageContext, Reply } from "../shared/types.ts";
import { apps, libraryPath, namedApps } from "../tools/apps.ts";
import { projectLabel, terms } from "../tools/catalog.ts";
import { studies } from "../tools/studies.ts";
import { studiesNamed } from "./data.ts";
import { modelIndex, searchKnowledge } from "./knowledge.ts";
import { modelLabel, regionLabel, scenarioName, variableName } from "./names.ts";
import { pageAt } from "./pages.ts";
import { noAnswer } from "./rewrite.ts";
import { fullModels, toolNamed } from "./subject.ts";
import { adds, modelsNamed, parseLine, placesIn, yearsIn } from "./understand.ts";
import { candidatePaths } from "./variables.ts";

/**
 * What the conversation is about, kept by code. A visitor's own words come first, then what a word
 * such as "it" can only mean, then the subject held so far, then the page that is open.
 *
 * The caller best keeps `[...earlier, focus].slice(-5)` in `conversation.focus`, with the focus after the
 * reply. `earlier` is all that was known, so it can hold the focus itself, and it holds the open page:
 * that is how a page opened later is told from one known already. Without it, a page opened later is
 * the subject only when the message says so ("this model", "here").
 */
type Item = NonNullable<Focus["listed"]>[number];
export type Resolved = { focus?: Focus; earlier: Focus[]; item?: Item };

const projectIds = [...new Set(modelIndex().flatMap((m) => m.projects))];
const projectName = (id: string) => (projectLabel(id) === id ? id.toUpperCase() : projectLabel(id));
const flat = (s: string) => ` ${s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;
const unique = <T>(list: T[]) => [...new Set(list)];
const same = (a: Item, b: Item) => a.kind === b.kind && (a.id && b.id ? a.id === b.id : flat(a.title) === flat(b.title));

/* ── One thing by its id ────────────────────────────────────────────────── */

const studyBase = (path: string) => path.replace(/\/policy_questions$/, "");
const studyFocus = (code: string | undefined, by: Focus["by"]): Focus | undefined => {
  const s = studies.find((x) => x.code === code);
  return s && { kind: "study", id: s.code, title: s.title, path: s.path, by };
};
const modelFocus = (id: string | undefined, by: Focus["by"]): Focus | undefined => {
  const m = modelIndex().find((x) => x.id === id);
  return m && { kind: "model", id: m.id, title: m.name, path: `/models/${m.id}`, by };
};
const projectFocus = (id: string | undefined, by: Focus["by"]): Focus | undefined =>
  id && projectIds.includes(id) ? { kind: "project", id, title: projectName(id), path: `/${id}`, by } : undefined;
const toolFocus = (id: number | undefined, by: Focus["by"]): Focus | undefined => {
  const a = apps.find((x) => x.id === id);
  return a && { kind: "tool", id: String(a.id), title: a.title, path: `${libraryPath}/${a.id}`, by };
};
/** A model by the name used for it; of several versions the plainest. */
const modelByName = (name: string): string | undefined => {
  const n = flat(name).trim();
  const family = (s: string) => flat(s).trim().split(" ")[0];
  const all = modelIndex();
  return (
    all.find((m) => flat(m.name).trim() === n) ??
    all.filter((m) => family(m.name) === family(n)).sort((a, b) => Number(b.projects.length > 0) - Number(a.projects.length > 0) || a.name.length - b.name.length)[0]
  )?.id;
};
/** What a site path is the page of. */
function atPath(path: string | undefined, by: Focus["by"], title?: string): Focus | undefined {
  const clean = decodeURI((path ?? "").split(/[?#]/)[0]).replace(/(.)\/+$/, "$1");
  if (!clean || clean === "/") return undefined;
  const study = studies.find((s) => clean === studyBase(s.path) || clean.startsWith(`${studyBase(s.path)}/`));
  if (study) return studyFocus(study.code, by);
  const model = /^\/(?:models|[\w-]+\/model_doc)\/(\d+)/.exec(clean)?.[1];
  if (model) return modelFocus(model, by);
  const tool = new RegExp(`^${libraryPath}/(\\d+)`).exec(clean)?.[1];
  if (tool) return toolFocus(Number(tool), by);
  // "/iam-compact", its pages below, and the older "/results/iam-compact".
  const project = projectFocus(/^\/(?:results\/)?([\w-]+)/.exec(clean)?.[1], by);
  if (project) return project;
  const slug = /^\/datastories\/insights\/([\w-]+)/.exec(clean)?.[1];
  if (slug) {
    const hit = searchKnowledge(`${title ?? ""} ${slug.replace(/-/g, " ")}`, { kinds: ["story"], limit: 40 }).find((h) => h.passage.path === clean);
    const name = hit?.passage.title ?? title;
    return name ? { kind: "page", id: slug, title: name, path: clean, by } : undefined;
  }
  const page = pageAt(clean);
  return page && page.path !== "/" ? { kind: "page", id: page.path, title: page.title, path: clean, by } : undefined;
}
/** Pages about one thing. The others (Studio, documentation, lists) are only where a visitor happens to be. */
const ofOneThing = (f?: Focus) => Boolean(f && (f.kind !== "page" || f.path?.startsWith("/datastories/insights/")));

function chartFocus(context?: PageContext): Focus | undefined {
  const chart = context?.chart;
  const variable = chart?.filters.variable?.[0];
  if (!variable) return undefined;
  return {
    ...numbers({ variable: chart!.filters.variable, region: chart!.filters.region, modelName: chart!.filters.modelName, scenario: chart!.filters.scenario }, (chart!.years ?? []).map(String), "page"),
    ...(chart!.workspace ? { id: chart!.workspace, path: studyFocus(chart!.workspace, "page")?.path } : {}),
  };
}

/* ── What a reply showed ────────────────────────────────────────────────── */

const names = (list: string[] | undefined, label: (v: string) => string) => {
  const out = unique((list ?? []).map((v) => placeOf(label(v))));
  return out.length ? out : undefined;
};
/** "Brazil" and "BRA", "Europe" and "EU" are one place. */
const placeOf = (v: string) => (/^(the )?(world|global)/i.test(v) ? "World" : /^(the )?(eu|eu ?2[78]|europe|european union)$/i.test(v) ? "EU" : v);

function numbers(filters: NonNullable<Reply["filters"]>, years: string[], by: Focus["by"], topic?: string): Focus {
  const about = topic ?? unique((filters.variable ?? []).map(variableName)).slice(0, 4).join(", ");
  const places = names(filters.region, regionLabel);
  const code = filters.workspace_code?.[0];
  return {
    kind: "data",
    id: code,
    title: `${about}${places ? ` in ${places.slice(0, 4).join(", ")}` : ""}`,
    path: studyFocus(code, by)?.path,
    topic: about,
    places,
    models: names(filters.modelName, modelLabel),
    scenarios: names(filters.scenario, scenarioName),
    years: years.length ? years : undefined,
    by,
  };
}

/** "What share of …", "per person": part of what the numbers are, though no variable has it in its name. */
const SHARE = /\b(?:shares?|percent(?:age)?|proportion|what part)\b|%/i;
const EACH = /\bper (?:person|capita|head)\b/i;
const measured = (topic: string, said: string) => {
  const plain = topic.replace(/^share of /, "").replace(/ per person$/, "");
  return SHARE.test(said) ? `share of ${plain}` : EACH.test(said) ? `${plain} per person` : topic;
};
/** Only a place, as after "what do you have for Kenya?": a limit for what comes next, no subject. */
const onlyPlace = (f?: Focus) => Boolean(f && f.kind === "data" && !f.topic && !f.id);
/** Two or more things held at once, "TIAM_Grantham and GCAM". */
const several = (f?: Focus) => Boolean(f && f.kind === "model" && !f.id && (f.listed?.length ?? 0) > 1);

const kindOf = (card: Card): Focus["kind"] => (card.kind === "story" ? "page" : card.kind);
const cardItem = (card: Card): Item => {
  const found = atPath(card.path, "answer", card.title);
  return { kind: found?.kind ?? kindOf(card), id: found?.id, title: card.title };
};
/** A line of a plain list or the first cell of a row: a model, a study, a place, or only words. */
const lineItem = (text: string): Item => {
  const title = text.replace(/\s*[:(–].*$/, "").trim() || text.trim();
  const study = studies.find((s) => flat(s.title) === flat(title));
  if (study) return { kind: "study", id: study.code, title: study.title };
  const app = apps.find((a) => flat(a.title) === flat(title));
  if (app) return { kind: "tool", id: String(app.id), title: app.title };
  const model = modelIndex().find((m) => flat(m.name) === flat(title) || flat(modelLabel(m.name)) === flat(title))?.id ?? (modelsNamed(title).length === 1 && title.split(/\s+/).length < 4 ? modelByName(modelsNamed(title)[0]) : undefined);
  if (model) return { kind: "model", id: model, title };
  return { kind: placesIn(title).length === 1 && title.split(/\s+/).length < 4 ? "data" : "concept", title };
};
/** What a visitor sees as "the list" of an answer, in its order. */
export function listedIn(reply: Pick<Reply, "blocks" | "studies" | "apps">, withRelated = true): Item[] {
  const blocks = reply.blocks ?? [];
  const cards = blocks.flatMap((b) => (b.type === "cards" && b.title !== "Related" ? b.items : [])).map(cardItem);
  if (cards.length > 1) return cards;
  if (reply.studies && reply.studies.length > 1) return reply.studies.map((s) => ({ kind: "study", id: s.code, title: s.title }));
  if (reply.apps && reply.apps.length > 1) return reply.apps.map((a) => ({ kind: "tool", id: String(a.id), title: a.title }));
  const list = blocks.flatMap((b) => (b.type === "list" ? b.items : []));
  if (list.length > 1) return list.map(lineItem);
  const table = blocks.find((b) => b.type === "table");
  if (table?.type === "table") {
    // A comparison has one column per model; a ranking one row per place, model or scenario.
    const across = table.columns.slice(1).map((c) => lineItem(c.label));
    if (across.length > 1 && across.every((i) => i.kind === "model" || i.kind === "study")) return across;
    const down = table.rows.map((r) => lineItem(r[0] ?? ""));
    if (down.length > 1 && down.some((i) => i.kind !== "concept")) return down;
  }
  if (!withRelated) return cards;
  const related = blocks.flatMap((b) => (b.type === "cards" ? b.items : [])).map(cardItem);
  return related.length > 1 ? related : cards;
}
/** The reply says that it has nothing, or something else than was asked. */
export const missed = (reply: Pick<Reply, "headline" | "kind" | "text">) =>
  reply.kind === "error" ||
  reply.kind === "ask" ||
  noAnswer(reply) ||
  /^(These results do not answer|That is not something|.{0,80}\bhas no (published )?(results|answer|numbers)\b|“[^”]+” looks at this, but)/i.test(reply.headline ?? reply.text ?? "");

const fromItem = (item: Item, by: Focus["by"]): Focus =>
  (item.kind === "study" ? studyFocus(item.id, by) : item.kind === "model" ? modelFocus(item.id, by) : item.kind === "project" ? projectFocus(item.id, by) : item.kind === "tool" ? toolFocus(Number(item.id), by) : undefined) ?? { ...item, by };

/**
 * What the conversation is about after a reply. `previous` is the subject of the question, as
 * `resolveFocus` gave it. Only a reply that answers changes it: after a miss, the subject asked for
 * stays, whatever the reply showed instead.
 */
export function focusFrom(reply: Omit<Reply, "trace">, native: { last?: Conversation["last"]; draft?: Conversation["draft"] } | undefined, previous?: Focus): Focus | undefined {
  if (missed(reply) || reply.kind === "help") {
    // Nothing was held yet: the page the reply names as the closest is what "the study" will mean.
    const near = previous || reply.kind === "help" ? undefined : reply.sources?.find((s) => flat(reply.headline ?? "").includes(flat(s.title.split(": ")[0])));
    return previous ?? atPath(near?.path, "answer", near?.title);
  }
  // A place alone gives way to whatever the reply is about, and stays as its limit.
  if (onlyPlace(previous)) {
    const next = focusFrom(reply, native);
    return next ? { ...next, places: next.places ?? previous!.places } : previous;
  }
  const list = listedIn(reply);
  const listed = several(previous) ? previous!.listed : list.length > 1 ? list : previous?.listed;
  const keep = (f: Focus): Focus => (listed ? { ...f, listed } : f);

  const filters = reply.filters ?? reply.plan?.filters;
  if (filters?.variable?.length) {
    const scope = reply.scope?.find((c) => c.key === "years");
    const asked = parseLine(native?.last?.line ?? "");
    const covered = reply.years ?? reply.plan?.years ?? yearsIn(scope?.value ?? "");
    // The whole range of a chart is not a year anybody asked for.
    const years = asked?.years.length ? asked.years : covered.length < 4 ? covered : [];
    // What a change is made of explains the numbers under discussion, it does not replace them.
    if (previous?.kind === "data" && previous.topic && /^Most of the change comes from/.test(reply.headline ?? "")) return keep(previous);
    const found = numbers({ ...native?.draft?.filters, ...filters }, years, "answer");
    const topic = previous?.kind === "data" && previous.topic ? measured(found.topic!, previous.topic) : found.topic!;
    return keep(topic === found.topic ? found : { ...found, topic, title: dataTitle({ ...found, topic }, found.places) });
  }
  const last = native?.last;
  const read = parseLine(last?.line ?? "");
  const cards = reply.blocks?.flatMap((b) => (b.type === "cards" && b.title !== "Related" ? b.items : [])) ?? [];
  const sources = (reply.sources ?? []).map((s) => atPath(s.path, "answer", s.title)).filter((f): f is Focus => Boolean(f));
  const shown = [...cards.map((c) => fromItem(cardItem(c), "answer")), ...sources];
  // What the visitor asked about is among what is shown: it stays the subject.
  if (previous && previous.kind !== "data" && (shown.some((f) => same(f, previous)) || flat(reply.headline ?? "").includes(flat(previous.title)))) return keep(previous);
  // Named or opened by the visitor, and this reply is about something else: the question stands.
  if (previous && previous.by === "visitor" && previous.kind !== "data") return keep(previous);

  if (listedIn(reply, false).length > 1 && reply.kind !== "result" && !sources.some((s) => ofOneThing(s) && !list.some((i) => same(i, s)))) {
    // A list is not one thing: what it is a list of is the subject.
    if (previous?.kind === "data" && (!read?.topic || read.topic === previous.topic)) return keep(previous);
    // Never the headline: it is the site's sentence, not a subject anybody named.
    const topic = read?.topic || previous?.topic || "";
    if (previous && ofOneThing(previous) && previous.kind !== "data") return keep(previous);
    return { kind: "page", title: topic || "the list", topic: topic || undefined, places: read?.places.length ? read.places : undefined, listed: list, by: "answer" };
  }
  // "Which grows faster?" is answered from the study behind the numbers: they stay the subject.
  if (previous?.kind === "data" && shown.length && shown.every((f) => f.kind === "study" && f.id === previous.id) && !flat(reply.headline ?? "").includes(flat(shown[0].title))) return keep(previous);
  const own =
    (read?.act === "tool" ? undefined : (modelFocus(last?.model, "answer") ?? (last?.study && read?.act !== "data" ? studyFocus(last.study, "answer") : undefined))) ??
    (cards.length === 1 ? fromItem(cardItem(cards[0]), "answer") : undefined) ??
    (reply.apps?.length === 1 ? toolFocus(reply.apps[0].id, "answer") : undefined) ??
    (reply.studies?.length === 1 ? studyFocus(reply.studies[0].code, "answer") : undefined);
  if (own) return keep(read?.places.length ? { ...own, places: read.places } : own);
  const term = reply.sources?.find((s) => s.kind === "glossary")?.title.split(": ")[0];
  if (term && reply.sources!.every((s) => s.kind === "glossary")) return keep({ kind: "concept", id: flat(term).trim().replace(/ /g, "-"), title: term, by: "answer" });
  // An answer written from one page: that page. From several, only what they have in common.
  const [first] = sources;
  if (first && sources.every((s) => same(s, first)) && (ofOneThing(first) || !previous || previous.kind === "page")) return keep(first);
  return previous && keep(previous);
}

/* ── What a message is about ────────────────────────────────────────────── */

const glossary = terms.map((t) => ({ title: t.term, names: [t.term.replace(/\s*\(.*?\)/g, ""), ...t.aliases].map(flat) }));
const DEFINES = /^(?:please |and |so |but |ok(?:ay)? )*(?:what(?:'s| is| are| does| do| mean)|define|explain|meaning of|how does an? )/i;

/** The one thing a message names itself, by a name the site knows. */
function namedIn(text: string): Focus | undefined {
  const t = flat(text);
  // A title of one word ("Baseline") is only meant in quotes or with its project.
  const titled = studies.filter((s) => (/\s/.test(s.title.trim()) ? t.includes(flat(s.title)) : text.includes(`“${s.title}”`))).sort((a, b) => b.title.length - a.title.length)[0];
  if (titled) return studyFocus(titled.code, "visitor");
  const tool = toolNamed(text);
  if (tool?.whole) return toolFocus(tool.app.id, "visitor");
  const full = fullModels(text);
  const models = unique([...full.models.map((m) => m.id), ...familiesIn(full.rest).flatMap((m) => modelByName(m) ?? [])]);
  const projects = projectIds.filter((p) => t.includes(flat(projectName(p))));
  if (projects.length === 1) {
    const { codes } = studiesNamed(text);
    const only = codes?.length === 1 && studies.filter((s) => s.project.includes(projects[0])).length > 1 ? studyFocus(codes[0], "visitor") : undefined;
    return only ?? projectFocus(projects[0], "visitor");
  }
  if (models.length === 1) return modelFocus(models[0], "visitor");
  if (models.length > 1) {
    const listed = models.map((id): Item => ({ kind: "model", id, title: modelFocus(id, "visitor")!.title }));
    return candidatePaths(text).length ? undefined : { kind: "model", title: listed.map((m) => m.title).join(" and "), listed, by: "visitor" };
  }
  const { codes, name } = studiesNamed(text);
  // A study recognised from a few of its words needs the word "study" beside them.
  if (codes?.length === 1 && name && /\b(study|report|paper|analysis)\b/i.test(text)) return studyFocus(codes[0], "visitor");
  const [app, second] = namedApps(text).filter(({ phrase }) => !/^[A-Z]{2,4}$/.test(phrase));
  if (app && !second && /\b(tool|app|map|website|site|explorer|tracker|open|use)\b/i.test(text)) return toolFocus(app.app.id, "visitor");
  if (DEFINES.test(text)) {
    const term = glossary.filter((g) => g.names.some((n) => t.includes(n))).sort((a, b) => b.title.length - a.title.length)[0];
    if (term && !placesIn(text).length && !yearsIn(text).length) return { kind: "concept", id: flat(term.title).trim().replace(/ /g, "-"), title: term.title, by: "visitor" };
  }
  return undefined;
}

/** "Open source" is not the model OPEN-PROM. */
const familiesIn = (text: string) => modelsNamed(text).filter((m) => m.toLowerCase() !== "open" || /\bOPEN-/.test(text));

const LEANS = /\b(it|its|this|that|these|those|they|them|their|there|he|she|here|same)\b/i;
const COMPARES = /\b(differ\w*|compar\w*|versus|vs|against|than|unlike|similar to)\b/i;
/** "This project", "the study", "that model": a kind of thing and no name. */
const KIND_SAID = /\b(?:this|that|the|its|your) (?:same |whole )?(study|paper|report|publication|project|model|tool|app|page|story)\b(?! (?:page|about|on|of|for|with|that|which|called|named))/i;
const kindSaid = (text: string): Focus["kind"] | undefined => {
  const m = KIND_SAID.exec(text)?.[1].toLowerCase();
  return m && ({ paper: "study", report: "study", publication: "study", app: "tool", story: "page" } as Record<string, Focus["kind"]>)[m] || (m as Focus["kind"] | undefined);
};
const RETURNS = /\b(?:back to|return to|go back|going back|(?:the )?(?:previous|earlier)|you (?:mentioned|showed)|(?:we|i) (?:talked|spoke|asked) about|(?:from |at the )(?:the )?(?:beginning|start)|before that)\b/i;
const COUNT: Record<string, number> = { first: 0, "1st": 0, second: 1, "2nd": 1, third: 2, "3rd": 2, fourth: 3, "4th": 3, fifth: 4, "5th": 4, sixth: 5, last: -1, final: -1, "1": 0, "2": 1, "3": 2, "4": 3, "5": 4, one: 0, two: 1, three: 2 };
const ORDINAL = /\b(?:the |that )?(first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th|sixth|last|final)(?: (?:one|study|paper|report|model|tool|app|project|link|result|option|item|of (?:them|these|those)))?(?=\W*$|[,;]| (?:and|what|did|does|do|is|please|find|found|say|says|show|shows|conclude|use|used|cover|covers|about|in|for|has|have|can)\b)|\b(?:number|nr|no\.?|option|item|#) ?([1-5]|one|two|three)\b/i;
const NOT_ITEM = /\b(first|last|second) (?:of all|time|thing|year|decade|century|question|\d)|\b(?:at|for) (?:first|last)\b|\blast (?:thing|question|but)\b/i;
/** "Who is second?" after numbers asks for a place in their order, which the rows know. */
const RANKED = /^\W*(?:and |so )*(?:who|which (?:one|country)|what)(?:'s| is| comes| ranks)\b/i;

/** The item of a list a message points at: by its place in it, or by a word of its name. */
function pointed(text: string, list: Item[]): Item | undefined {
  if (!list.length) return undefined;
  const kind = /\b(study|paper|report|model|tool|app|project)\b/i.exec(text)?.[1].toLowerCase();
  const wanted = kind && ({ paper: "study", report: "study", app: "tool" }[kind] ?? kind);
  const of = wanted && list.some((i) => i.kind === wanted) ? list.filter((i) => i.kind === wanted) : list;
  const other = /\bthe other(?: one| study| model| tool)?(?=\W*$|[,?]| (?:do|does|is|say|find|show))/i.test(text) && of.length === 2;
  if (other) return of[1];
  const n = NOT_ITEM.test(text) ? undefined : ORDINAL.exec(text);
  if (n) {
    const at = COUNT[(n[1] ?? n[2]).toLowerCase()];
    return of.at(at);
  }
  // "The MUSE one", "the one on steel", "the Kenya study".
  const word = /(?:\bthe |^\W*(?:ok |and |so )*)([\p{L}\d][\p{L}\d -]{1,40}?) (?:one|study|paper|report|model|tool|app)\b/iu.exec(text)?.[1] ?? /\b(?:the|that) (?:one|study|model|tool|app|report) (?:about|on|for|from|with|in|of|by)(?: the)? ([\p{L}\d][\p{L}\d -]{1,40}?)(?=\W*$|[,?]| (?:and|what|did|does|is|say|find)\b)/iu.exec(text)?.[1];
  if (!word || /^(same|other|right|best|whole|new\w*|old\w*|current|this|that|only|next|main|full)$/i.test(word.trim())) return undefined;
  const words = flat(word).trim().split(" ").filter((w) => w.length > 2 && !/^(the|and|for|with|about)$/.test(w)).map((w) => (w.length > 5 ? w.slice(0, 5) : w));
  const places = placesIn(word);
  const hits = of.filter((i) => (words.length > 0 && words.every((w) => flat(i.title).includes(` ${w}`))) || (places.length > 0 && places.some((p) => adjective(p, i.title))));
  return hits.length === 1 ? hits[0] : undefined;
}
/** "The Poland one" is the study on the Polish cement sector. */
const adjective = (place: string, title: string) => placesIn(title).includes(place) || (place.length > 4 && place !== "World" && flat(title).includes(` ${place.toLowerCase().slice(0, 3)}`));

/** The subject of each answer so far, oldest first, for conversations saved without one. */
function derived(conversation: Readonly<Conversation>): Focus[] {
  const replies = conversation.messages.flatMap((m) => (m.role === "assistant" && m.reply ? [m.reply] : []));
  const out: Focus[] = [];
  for (const [i, reply] of replies.entries()) {
    const f = focusFrom(reply, i === replies.length - 1 ? { last: conversation.last, draft: conversation.draft } : undefined, out.at(-1));
    if (f) remember(out, f);
  }
  if (!out.length) {
    const line = parseLine(conversation.last?.line ?? "");
    const draft = conversation.draft?.filters.variable?.length ? numbers(conversation.draft.filters, conversation.draft.years, "answer") : undefined;
    const f = (line?.act === "data" ? draft : undefined) ?? modelFocus(conversation.last?.model, "answer") ?? studyFocus(conversation.last?.study, "answer") ?? draft ?? modelFocus(conversation.subject?.id, "answer");
    if (f) out.push(f);
    else if (line?.topic) out.push({ kind: line.act === "data" ? "data" : "concept", title: line.topic, topic: line.topic, places: line.places.length ? line.places : undefined, years: line.years.length ? line.years : undefined, by: "answer" });
  }
  return out.slice(-5);
}
const equal = (a: Focus, b: Focus) => (a.kind === "data" || b.kind === "data" ? a.kind === b.kind && a.topic === b.topic && a.id === b.id : same(a, b));
/** Newest last, each thing once. */
function remember(list: Focus[], f: Focus) {
  const at = list.findIndex((x) => equal(x, f));
  if (at >= 0) list.splice(at, 1);
  list.push(f);
}

const DROPS = /\b(drop|without|leave out|remove|except|exclude|excluding|not)\b/i;
const SOURCE = /\b(?:(?:on|off)shore wind|solar|wind|coal|gas|oil|nuclear|hydrogen|hydro|biomass|renewables)\b/i;
/** "And gas?" after the price of oil is the price of gas; undefined when more is named. */
function anotherSource(topic: string | undefined, text: string): string | undefined {
  const said = SOURCE.exec(text)?.[0].toLowerCase();
  if (!topic || !said || !SOURCE.test(topic) || /\b(price|cost|capacity|demand|use|generation|emissions?|production|electricity|energy|power)\b/i.test(text)) return undefined;
  return topic.replace(SOURCE, said);
}
/** "CO2 emissions in India, China"; only the places while no quantity is named. */
const dataTitle = ({ topic, title }: Focus, places: string[] = []) => (topic ? `${topic}${places.length ? ` in ${places.slice(0, 4).join(", ")}` : ""}` : places.length ? places.slice(0, 4).join(", ") : title);
/** New limits for the same numbers: "and in India?", "in 2030", "compared with Italy". */
function limited(held: Focus, text: string): Focus {
  const said = placesIn(text);
  if (said.length && DROPS.test(text) && held.places?.some((p) => said.includes(p))) {
    const places = held.places.filter((p) => !said.includes(p));
    return { ...held, places, ...(held.kind === "data" && { title: dataTitle(held, places) }), by: "visitor" };
  }
  // "In 2030, not 2050".
  const years = yearsIn(text.replace(/\b(?:not|pas|nicht|instead of|rather than)(?: in)? (?:19|20|21)\d\d\b/gi, " "));
  const models = familiesIn(text);
  const both = adds.test(text) || (COMPARES.test(text) && (LEANS.test(text) || /^\W*(and |so )*(versus|vs|compared?|against)\b/i.test(text)));
  const topic = held.kind === "data" ? (anotherSource(held.topic, text) ?? topicIn(text)) : undefined;
  if (!said.length && !years.length && !models.length && !topic) return held;
  const places = said.length ? (both ? unique([...(held.places ?? []), ...said]) : said) : held.places;
  const next: Focus = { ...held, places, years: years.length ? (both ? unique([...(held.years ?? []), ...years]) : years) : held.years, by: "visitor" };
  if (models.length && held.kind === "data") next.models = both ? unique([...(held.models ?? []), ...models]) : models;
  if (topic) next.topic = held.topic ? measured(measured(topic, held.topic), text) : measured(topic, text);
  if (held.kind === "data") next.title = dataTitle(next, places);
  return next;
}
/** A quantity the results have, as people call it. */
function topicIn(text: string): string | undefined {
  // "Energy access" or "energy policy" is no quantity, though a variable has the word "energy".
  if (!SOURCE.test(text) && !/\b(emissions?|emits?|co2|ghg|methane|prices?|costs?|capacity|demand|generation|generated|consum\w+|production|produced?|electricity use|energy use|gdp|population|investments?|temperature|warming|warmer|imports|exports|sequestration|capture|ccs|removals?|power|steel|cement)\b/i.test(text)) return undefined;
  const [path] = candidatePaths(text);
  return path && measured(variableName(path), text);
}

export function resolveFocus(text: string, conversation: Readonly<Conversation>, context?: PageContext): Resolved {
  const history: Focus[] = [];
  for (const f of conversation.focus?.length ? conversation.focus : derived(conversation)) remember(history, f);
  const page = atPath(context?.path, "page", context?.title);
  const held = history.at(-1);
  const chart = chartFocus(context);
  const known = page && history.some((f) => equal(f, page));
  // Opened since: another page was open before. Without a record of any page, the talk goes on.
  const opened = ofOneThing(page) && !known && history.some((f) => f.by === "page");
  const done = (focus: Focus | undefined, item?: Item): Resolved => {
    const earlier = [...history];
    if (page && ofOneThing(page) && !known) earlier.unshift(page);
    // The page stays known when the list is full.
    const kept = earlier.length > 4 ? [...earlier.slice(0, -3).filter((f) => f.by === "page").slice(-1), ...earlier.slice(-3)] : earlier;
    return { ...(focus && { focus }), earlier: kept, ...(item && { item }) };
  };
  const carry = (f: Focus): Focus => (f.by === "visitor" ? { ...f, by: "answer" } : f);

  // The list a word such as "second" counts in: the latest answer that had one.
  const replies = conversation.messages.flatMap((m) => (m.role === "assistant" && m.reply ? [m.reply] : [])).slice(-3).reverse();
  const shown = (several(held) ? held!.listed : undefined) ?? replies.map((r) => listedIn(r)).find((l) => l.length > 1) ?? [...history].reverse().find((f) => f.listed?.length)?.listed ?? [];
  const returns = RETURNS.test(text);
  const wanted = kindSaid(text);

  if (returns) {
    const name = namedIn(text);
    if (name) return done({ ...(history.find((f) => equal(f, name)) ?? name), by: "visitor" });
    const kind = /\b(study|paper|report|model|project|tool|numbers|figures|results|chart)\b/i.exec(text)?.[1].toLowerCase();
    const want = kind && ({ paper: "study", report: "study", numbers: "data", figures: "data", results: "data", chart: "data" }[kind] ?? kind);
    const n = ORDINAL.exec(text);
    // Numbers have a study too, but one the visitor was shown as such comes first.
    const pool = want ? history.filter((f) => f.kind === want) : n ? history : history.filter((f) => f !== held);
    const words = topicIn(text) || placesIn(text).length || yearsIn(text).length;
    if (n || !words || (want && pool.length)) {
      const f = n ? pool.at(COUNT[(n[1] ?? n[2]).toLowerCase()]) : (pool.filter((x) => x !== held).at(-1) ?? pool.at(-1));
      // "Back to the numbers, and wind?" keeps what they measure and changes the rest.
      if (f) return done({ ...limited(f, text), by: "visitor" });
    }
  }
  const ranking = held?.kind === "data" && RANKED.test(text) && !/\b(stud(?:y|ies)|models?|tools?)\b/i.test(text);
  // "The behaviour one" on a project's page is one of its studies.
  const project = [held, page].find((f) => f?.kind === "project");
  const its = project ? studies.filter((s) => s.project.includes(project.id!)).map((s): Item => ({ kind: "study", id: s.code, title: s.title })) : [];
  const item = ranking ? undefined : (pointed(text, shown) ?? (ORDINAL.test(text) ? undefined : (pointed(text, its) ?? pointed(text, history.filter((f) => ofOneThing(f) && f.kind !== "data").map(({ kind, id, title }) => ({ kind, id, title }))))));
  if (item) {
    if (item.kind === "data") return done(held ? { ...limited(held, item.title), listed: held.listed } : { ...item, places: [item.title], by: "visitor" }, item);
    return done({ ...fromItem(item, "visitor"), ...(shown.length && { listed: shown }) }, item);
  }
  const name = namedIn(text);
  // "This page" is the open one, whatever was talked about.
  if (page && !name && /\bthis (?:web ?)?page\b/i.test(text)) return done(page);
  if (onlyPlace(held) && ofOneThing(page) && !name) return done(limited({ ...page!, places: held!.places }, text));
  const base = held && (!opened || /\b(?:previous|earlier)\b/i.test(text)) ? held : ofOneThing(page) ? page : (held ?? chart ?? page);
  if (name) {
    // "How is that different from ENCLUDE?" is still about "that". A model named beside numbers narrows them.
    if (base && COMPARES.test(text) && LEANS.test(text) && !equal(name, base)) return done(carry(base));
    if (name.kind === "model" && base?.kind === "data" && !DEFINES.test(text) && !/\b(model|tell me|who|open|describe|about)\b/i.test(text)) return done(limited(base, text));
    return done(shown.length && base?.listed ? { ...name, listed: shown } : name);
  }
  if (wanted) {
    const near = [...history].reverse();
    const here = page && page.kind === wanted ? page : undefined;
    const recent = near.slice(0, 3).find((f) => f.kind === wanted);
    const byKind = opened && here ? here : (recent ?? here ?? near.find((f) => f.kind === wanted));
    if (byKind) return done(limited(byKind.by === "page" ? byKind : carry(byKind), text));
    // The study behind the numbers on the screen, or the page for "this page".
    if (wanted === "study" && base?.kind === "data" && base.id) return done(studyFocus(base.id, "answer") ?? base);
    if (wanted === "page" && page) return done(page);
  }
  if (/\b(here|on this page)\b/i.test(text) && page && !placesIn(text).length && ofOneThing(page)) return done(page);
  const topic = topicIn(text);
  const places = placesIn(text);
  const years = yearsIn(text);
  const short = text.trim().split(/\s+/).length <= 6 || /^\W*(and|what about|how about|also|or|but|then)\b/i.test(text);
  // Numbers asked for in full begin a new subject; a few words change the one that is held.
  if (topic && (places.length || years.length) && !(short && base?.kind === "data") && !(LEANS.test(text) && base))
    return done({ kind: "data", title: `${topic}${places.length ? ` in ${places.join(", ")}` : ""}`, topic, ...(places.length && { places }), ...(years.length && { years }), by: "visitor" });
  // "What do you have for Kenya?": no subject yet, but a place that the next question leans on.
  if (!base) return done(topic || places.length ? { kind: "data", title: topic ?? places.join(", "), ...(topic && { topic }), ...(places.length && { places }), ...(years.length && { years }), by: "visitor" } : undefined);
  return done(limited(carry(base), text));
}
