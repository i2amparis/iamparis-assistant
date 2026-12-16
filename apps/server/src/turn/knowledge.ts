/**
 * Questions about models, projects and studies, answered from what IAMPARIS publishes about them:
 * the model registry, the project descriptions and the Results page catalogue. Text is quoted, not
 * written: a comparison puts two registry records side by side and draws no conclusion.
 */
import { readFileSync } from "node:fs";
import type { ClientAction, Conversation, Filters, ModelProfile, Reply } from "../shared/types.ts";
import { answerOptions, knownRegions, matchOption, mentionsOption, regionName, terms, workspaces } from "../tools/catalog.ts";
import { scenarioLabel } from "../tools/curation.ts";
import { findPhrase, namedPlaces, type Span } from "../tools/places.ts";
import type { Results } from "../tools/results.ts";
import { facetLabel, namedFacets, studies, studiesSnapshot, studyCard, type Study } from "../tools/studies.ts";

type Project = { name: string; slug: string; website: string; description: string };
const catalogue = JSON.parse(
  readFileSync(new URL("../../../../data/projects.json", import.meta.url), "utf8"),
) as { generated_on: string; projects: Project[] };
export const projects = catalogue.projects;

const modelSource = "IAMPARIS model registry";
const studySource = `IAMPARIS Results catalogue, snapshot of ${studiesSnapshot}`;
const family = (name: string) => name.trim().split(/[\s_-]/)[0];
const plain = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/** Model and project names that are also words: "a forecast", "by chance", "diamond". */
const alsoWords = new Set("chance forecast leap muse manage maple mario expanse dice atom diva diamond decipher entice enclude remind message conto".split(" "));
const about = "(?:about|describe|explain|is|are|developed|develops|made|built|created|runs|between|and|vs|versus|the)";
function findName(text: string, name: string): Span | undefined {
  if (!alsoWords.has(name.toLowerCase())) return findPhrase(text, name);
  return (
    findPhrase(text, name, true) ??
    (new RegExp(`\\b${about}\\s+${name}(?:\\s+(?:model|project))?\\s*[?.!]*$|\\b${name}\\s+(?:model|project)\\b`, "i").test(text) ? findPhrase(text, name) : undefined)
  );
}

export type NamedModel = { model: ModelProfile; typed: string; exact: boolean; others: ModelProfile[]; start: number };
/** Every registry model the text names, in the order named. A family name is marked as inexact. */
export function namedModels(text: string, models: ModelProfile[]): NamedModel[] {
  let rest = text;
  const found: NamedModel[] = [];
  const take = (span: Span, model: ModelProfile, exact: boolean, others: ModelProfile[] = []) => {
    found.push({ model, exact, others, typed: text.slice(span.start, span.end), start: span.start });
    rest = rest.slice(0, span.start) + " ".repeat(span.end - span.start) + rest.slice(span.end);
  };
  for (const model of [...models].sort((a, b) => b.name.length - a.name.length)) {
    const span = model.name.trim().length > 2 ? findName(rest, model.name.trim()) : undefined;
    if (span) take(span, model, true);
  }
  // "42" is a model: only when the words around it say so.
  for (const model of models.filter((m) => m.name.trim().length < 3)) {
    const hit = new RegExp(`\\b(?:about|model|developed|made)\\s+${model.name.trim()}\\s*[?.!]*$|\\b${model.name.trim()} model\\b`, "i").test(rest);
    if (hit) take(findPhrase(rest, model.name.trim())!, model, true);
  }
  for (const name of new Set(models.map((m) => family(m.name)))) {
    if (name.length < 3 || /^(energy|power|euro|open|times|world|global)$/i.test(name) || namedPlaces(name, knownRegions.map((r) => r.id)).length) continue;
    const span = findName(rest, name);
    // Without a "-" after it: MESSAGE-X is not MESSAGE.
    if (!span || /^-[\p{L}\p{N}]/u.test(rest.slice(span.end))) continue;
    const fits = models.filter((m) => family(m.name) === name).sort((a, b) => a.name.length - b.name.length || a.name.localeCompare(b.name));
    if (!found.some((f) => fits.includes(f.model) && f.typed === name)) take(span, fits[0], false, fits.slice(1));
  }
  return found.sort((a, b) => a.start - b.start);
}
/** Said whenever the registry has no model of exactly the name typed. */
export const inexact = (n: NamedModel) =>
  n.exact ? "" : `The registry has no entry called exactly “${n.typed}”; this is ${n.model.name.trim()}.${n.others.length ? ` It also lists ${n.others.map((m) => m.name.trim()).join(", ")}.` : ""} `;

const asksAbout = /\b(tell me (?:more )?about|what(?: is|'s|’s| are| does| do)|describe|explain|information (?:on|about)|info (?:on|about)|summary of|summari[sz]e|who (?:is|are|has|developed|develops|built|made|created|runs|maintains))\b/i;
const asksDifference = /\b(differ(?:s|ent|ence|ences)?|compare|comparison|versus|vs\.?)\b/i;
const asksPage = /\b(link|page|url|website|web site|read more|more about|learn more|open|documentation)\b/i;
const numbers = /\b(19|20|21)\d\d\b|\b(emissions?|co2|carbon price|electricity|capacity|gdp|population|primary energy|final energy|secondary energy|solar|wind|coal|hydrogen|prices?|temperature|plot|chart|graph)\b/i;
const it = /\b(it|its|they|their|this|that|this (?:model|study|project)|that (?:model|study|project))\b/i;
const normalType = (s: string) => s.toLowerCase().replace(/-/g, " ").replace(/optimiz/g, "optimis").replace(/systems\b/g, "system").replace(/equilibirum/g, "equilibrium");
const typeWords = /^(computable )?(general equilibrium|partial equilibrium|equilibrium|macro ?econometric|econometric|energy system|simulation|optimisation|bottom up|top down|input output|system dynamics|sectoral( focus)?|integrated assess?ment|statistical|cge)$/;
const contents: [RegExp, "modelName" | "scenario" | "region" | "variable", string][] = [
  [/\bmodels?\b/i, "modelName", "models"], [/\bscenarios?\b/i, "scenario", "scenarios"],
  [/\b(regions?|countr(?:y|ies))\b/i, "region", "regions"], [/\b(variables?|indicators?)\b/i, "variable", "variables"],
];
const ordinals: Record<string, number> = { first: 0, "1st": 0, second: 1, "2nd": 1, third: 2, "3rd": 2, fourth: 3, fifth: 4, last: -1 };

type Context = {
  text: string;
  conversation: Conversation;
  api: Results;
  models: () => Promise<ModelProfile[]>;
  /** The registry's own profile reply. */
  profile: (model: ModelProfile, facet?: "developer" | "type") => Reply;
  /** The Results page filter, for a project's or a topic's studies. */
  findStudies: (request: string) => Promise<Reply>;
  isTool: (text: string) => boolean;
};

export async function knowledgeTurn(context: Context): Promise<Reply | undefined> {
  const { text, conversation, api } = context;
  const last = conversation.messages.at(-1)?.reply;
  const subject = last?.plan ? undefined : conversation.subject;
  const says = (pattern: RegExp) => pattern.test(text);
  const answer = (reply: Partial<Reply> & { text: string }): Reply => ({ kind: "answer", trace: [], ...reply });
  const page = (label: string, path: string): ClientAction => ({ type: "navigate", label, path });

  function describeStudy(study: Study): Reply {
    conversation.subject = { kind: "study", id: study.code };
    const card = studyCard(study, {});
    return answer({
      title: study.title,
      text: study.summary,
      facts: [
        `Project: ${card.projects.join(", ")}.`,
        `Covers: ${[...study.sector.map((s) => facetLabel("sector", s)), ...study.region.map((r) => facetLabel("region", r))].join(", ")}.`,
        ...study.questions.slice(0, 6).map((q) => `Asks: ${q}`),
      ],
      source: studySource,
      actions: [page("Open the study", study.path)],
    });
  }
  async function studyData(study: Study, only?: (typeof contents)[number]): Promise<Reply> {
    conversation.subject = { kind: "study", id: study.code };
    const wanted = only ? [only] : contents;
    const found = await Promise.all(wanted.map(([, d]) => api.distinct(d, { workspace_code: [study.code] })));
    const name = (d: string, v: string) => {
      const label = d === "scenario" ? scenarioLabel(v) : d === "region" ? regionName(v) : undefined;
      return label && label !== v ? `${label} (${v})` : v;
    };
    const actions = [page("Open the study", study.path)];
    if (!found.some((f) => f.length)) return answer({ title: study.title, text: `The results API has no published data for “${study.title}”.`, source: "IAMPARIS results API", actions });
    return answer({
      title: study.title,
      text: only
        ? `“${study.title}” has data for ${found[0].length} ${found[0].length === 1 ? only[2].slice(0, -1) : only[2]}.${found[0].length > 40 ? " The first 40 are listed." : ""}`
        : `“${study.title}” has published data for ${wanted.map(([, , noun], i) => `${found[i].length} ${noun}`).join(", ")}. Name a variable to see its values.`,
      facts: only ? found[0].slice(0, 40).map((v) => name(only[1], v))
        : wanted.map(([, d, noun], i) => `${noun[0].toUpperCase()}${noun.slice(1)}: ${found[i].slice(0, 8).map((v) => name(d, v)).join(", ")}${found[i].length > 8 ? ", …" : ""}`),
      source: "IAMPARIS results API",
      actions,
    });
  }
  function describeProject(project: Project): Reply {
    conversation.subject = { kind: "project", id: project.slug };
    const own = studies.filter((s) => s.project.includes(project.slug));
    return answer({
      title: project.name,
      text: project.description,
      facts: [
        own.length ? `${own.length} ${own.length === 1 ? "study" : "studies"} on IAM PARIS: ${own.map((s) => s.title).join("; ")}.` : "No study of this project is in the Results catalogue yet.",
        `Website: ${project.website}`,
      ],
      source: `IAMPARIS project descriptions, copied ${catalogue.generated_on}`,
      actions: [page("Open the project page", `/${project.slug}`), ...(own.length ? [page("Open its studies", `/results/${project.slug}`)] : [])],
    });
  }
  /** Where the results API has data published under this model's name. */
  async function modelData(named: ModelProfile): Promise<Reply> {
    conversation.subject = { kind: "model", id: named.id };
    const name = named.name.trim();
    const places = namedPlaces(text, [...knownRegions.map((r) => r.id), "EU", "World"]);
    const search = async (inPlace: boolean) => (await Promise.all(workspaces.map(async (w) => {
      const within: Filters = { workspace_code: [w.code] };
      if (inPlace) {
        const here = namedPlaces(places[0].text, await api.distinct("region", within))[0]?.ids;
        if (!here?.length) return [];
        within.region = here;
      }
      return (await api.distinct("modelName", within))
        .filter((m) => plain(family(m)) === plain(family(name)))
        .map((m) => ({ m, study: w.title, same: plain(m).startsWith(plain(name)) }));
    }))).flat();
    let hits = await search(places.length > 0);
    const elsewhere = places.length > 0 && !hits.length;
    if (elsewhere) hits = await search(false);
    const same = hits.filter((h) => h.same);
    const use = same.length ? same : hits;
    const where = places.length && !elsewhere ? ` for ${places[0].text}` : "";
    const none = elsewhere ? `I found no ${name} data under a region called ${places[0].text}. ` : "";
    const actions = [page("Open model page", `/models/${named.id}`)];
    if (!use.length) return answer({ title: name, text: `No. The results API has no data published under the name ${name}.`, source: "IAMPARIS results API", actions });
    const count = new Set(use.map((h) => h.study)).size;
    return answer({
      title: name,
      text: `${none}${same.length ? `${elsewhere ? "Elsewhere, " : says(/^\s*(?:and )?(?:does|do|is|are|has|have)\b/i) ? "Yes: " : ""}${name} has published data${where}` : `Nothing is published under exactly “${name}”${where}, but there is data under related names, which may be other versions,`} in ${count} ${count === 1 ? "study" : "studies"}. Name a variable to see values.`,
      facts: use.map((h) => `${h.study}: ${h.m}`),
      source: "IAMPARIS results API",
      actions,
    });
  }

  // "Open the first one", "what data does the second study have?" about the list just shown.
  const ordinal = /\b(first|second|third|fourth|fifth|last|1st|2nd|3rd)\b(?!\s+(?:year|decade|scenario|model|region|query|result))/i.exec(text);
  if (ordinal && text.split(/\s+/).length <= 9) {
    const index = ordinals[ordinal[1].toLowerCase()];
    const card = last?.studies?.at(index);
    const study = card && studies.find((s) => s.code === card.code);
    if (study) return says(/\b(data|variables?|models?|scenarios?|regions?|results?)\b/i) ? studyData(study, contents.find(([p]) => p.test(text))) : describeStudy(study);
    const app = last?.apps?.at(index);
    if (app) return answer({ title: app.title, text: app.summary, facts: app.link ? [`Tool: ${app.link}`] : undefined, source: "IAMPARIS Application Library", actions: [page("Open its library page", app.path)] });
  }

  // "Which models are general equilibrium?", "how many models are there?", "models by PIK".
  const list = /^\s*(?:please )?(?:can you )?(how many|which|what|list|show|give)(?: me)?(?: a list of)?(?: all)?(?: of (?:them|these|those|the models))?(?: of)?(?: the| your)?(?: are(?= .*models?\W*$))? ?([\w -]*?)\bmodels?\b\s*(.*?)[?.!\s]*$/i.exec(text);
  // "Which models?" right after an availability answer is about that answer's scope.
  const afterAvailability = last?.trace?.some((t) => t.subject === "natural-discovery" && t.outcome === "accepted") && text.split(/\s+/).length <= 4;
  if (list && !says(numbers) && !(it.test(list[3]) && subject) && !afterAvailability) {
    const [, verb, before, tail] = list;
    const here = "(?:(?:in|on|at) (?:the )?(?:iam ?paris|i2am paris|registry|platform|site|website|catalogue))";
    const bare = new RegExp(`^(?:(?:are|is) there(?: ${here})?|(?:do|does) (?:you|iam ?paris) (?:have|know|cover|include|offer)|exist|(?:are |is )?${here}|you have|(?:are )?(?:available|documented)(?: ${here})?)?$`, "i").test(tail);
    const kind = normalType(before.trim() || (bare ? "" : /^(?:are|is|use|with type)\s+(?:an? )?(.+?)(?: models?)?$/i.exec(tail)?.[1]) || "").trim();
    const institute = /^(?:(?:are|were|is|was) )?(?:developed |made |built |created |run )?(?:by|from|at)\s+(?:the )?(.{2,40})$/i.exec(tail)?.[1];
    const did = /^(?:has|have|did|does)\s+(.{2,40}?)\s+(?:develop|developed|make|made|build|built)$/i.exec(tail)?.[1];
    // "Available" mid-analysis is about the query on screen.
    const queried = conversation.draft && /\bavailable\b|^$/.test(tail) && !/^(how many|list)$/i.test(verb) && !before.trim();
    const typed = typeWords.test(kind) && (!before.trim() || bare);
    if (!queried && (typed || institute || did || (bare && !kind))) {
      const all = await context.models();
      const by = institute ?? did;
      const type = kind === "cge" ? "general equilibrium" : kind.replace("computable ", "").replace(/macro ?econometric/, "macro econometric");
      const matches = by
        ? all.filter((m) => m.institute && findPhrase(m.institute, by))
        : typed ? all.filter((m) => m.type && normalType(m.type).includes(type)) : all;
      const untyped = all.filter((m) => !m.type).length;
      if (all.length && (matches.length || typed || by)) {
        conversation.subject = undefined;
        return answer({
          title: "Models",
          text: typed
            ? `${matches.length} of the ${all.length} models in the registry are described there as “${type}”. ${untyped ? `${untyped} models list no type, so there may be others.` : ""}`.trim()
            : by ? `${matches.length} of the ${all.length} models in the registry name ${by} as a developer.`
            : `The IAM PARIS registry documents ${all.length} models. Ask about one by name, or by type, such as “which models are general equilibrium?”`,
          facts: [...matches].sort((a, b) => a.name.localeCompare(b.name)).map((m) => [m.name.trim(), typed || by ? (by ? m.institute : m.type) : m.longName?.trim() !== m.name.trim() && m.longName?.replace(/\s+/g, " ").trim()].filter(Boolean).join(" — ")),
          source: modelSource,
          actions: [page("Open the model catalogue", "/models")],
        });
      }
    }
  }
  if (says(/^\s*(?:how many|which|what|list|show)(?: me)?(?: all)?(?: the| your)? projects(?: (?:are there|are (?:in|on|part of) .{2,20}|do you have|exist|does iam ?paris have|are available))?[?.!\s]*$/i))
    return answer({
      title: "Projects", text: `${projects.length} projects are part of IAM PARIS. Ask about one by name.`,
      facts: projects.map((p) => ({ name: p.name, n: studies.filter((s) => s.project.includes(p.slug)).length })).map(({ name, n }) => `${name}: ${n} ${n === 1 ? "study" : "studies"}`),
      source: `IAMPARIS project descriptions, copied ${catalogue.generated_on}`, actions: [page("Open Projects", "/projects")],
    });

  // "Which projects work on steel?": the studies on it, each shown with its project.
  if (says(/^\s*(?:which|what) projects? (?:study|studies|works? on|is about|are about|covers?|deals? with|looks? at|focus(?:es)? on)\b/i) &&
      (namedFacets("tag", text).length || namedFacets("sector", text).length)) return context.findStudies(text);

  // Follow-ups about the model, study or project just described.
  const wantsData = says(/\b(data|results?)\b/i) || says(/\bwhich stud(?:y|ies)\b.*\b(?:use|uses|used|include|includes|have|has)\b/i);
  const short = text.split(/\s+/).length <= 9;
  const bareLink = says(/^\s*(?:and )?(?:give me |send me |what(?:'s| is) |where is )?(?:the |a |its )?(?:link|page|url|website)(?: (?:to|for|of) (?:it|this|that))?(?: please)?[?.!\s]*$/i);
  if (subject && short && !says(numbers) && (it.test(text) || bareLink)) {
    if (subject.kind === "study") {
      const study = studies.find((s) => s.code === subject.id);
      const part = contents.find(([p]) => p.test(text));
      if (study && bareLink) return answer({ title: study.title, text: "Open this study on IAMPARIS.", source: studySource, actions: [page("Open the study", study.path)] });
      if (study && part && says(/\b(which|what|how many|list|show)\b/i)) return studyData(study, part);
      if (study && wantsData) return studyData(study);
      if (study && says(/\b(about|question|summary|describe|explain|project)\b/i)) return describeStudy(study);
    }
    if (subject.kind === "project") {
      const project = projects.find((p) => p.slug === subject.id);
      if (project && says(/\bstud(?:y|ies)\b|\bresults?\b/i)) return studies.some((s) => s.project.includes(project.slug)) ? context.findStudies(`Which studies does ${project.name} have?`) : describeProject(project);
      if (project && bareLink) return answer({ title: project.name, text: `${project.name} has a page on IAM PARIS and its own website.`, facts: [`Website: ${project.website}`], source: "IAMPARIS Projects page", actions: [page("Open the project page", `/${project.slug}`)] });
      if (project && (says(asksPage) || says(asksAbout))) return describeProject(project);
    }
    if (subject.kind === "model") {
      const model = (await context.models()).find((m) => m.id === subject.id);
      if (model && wantsData && !says(/\b(which|what|how many)\s+(regions?|countries|variables?|scenarios?|years?)\b/i)) return modelData(model);
      if (model && (says(asksPage) || bareLink))
        return answer({ title: model.name.trim(), text: `${model.name.trim()} is documented on its IAM PARIS model page.`, source: modelSource, actions: [page("Open model page", `/models/${model.id}`)] });
      if (model && says(/\b(who|developed?|develops|institute|organi[sz]ation|built|made)\b/i)) return context.profile(model, "developer");
      if (model && says(/\b(type|kind|sort)\b/i)) return context.profile(model, "type");
    }
  }

  const asking = says(asksAbout) || says(asksPage) || says(/\b(difference|differ|better|worse)\b/i);
  // A study by its title: "what is the study Where is the world headed about?"
  const titled = studies.filter((s) => s.title.length > 8 && findPhrase(text, s.title.replace(/\?$/, ""))).sort((a, b) => b.title.length - a.title.length)[0]
    ?? (says(/\b(?:world|eu)(?: headed)? study\b/i) ? studies.find((s) => s.code === (says(/\beu\b/i) ? "eu-headed" : "world-headed")) : undefined);
  // "What is the net-zero study?": a study by its code, called a study.
  const coded = titled || !says(/\b(?:study|workspace)\b/i) ? undefined : studies.find((s) => findPhrase(text, s.code));
  const study = titled ?? coded;
  if (study && !context.isTool(text)) {
    const typed = titled ? titled.title.replace(/\?$/, "") : study.code;
    const span = findPhrase(text, typed);
    const rest = span ? text.slice(0, span.start) + " " + text.slice(span.end) : text;
    if (/\b(about|tell me|describe|explain|summary|summari[sz]e|what is|what's)\b/i.test(rest) && !numbers.test(rest) && !contents.some(([p]) => p.test(rest))) return describeStudy(study);
  }

  const all = asking || asksDifference.test(text) || wantsData ? await context.models().catch((): ModelProfile[] => []) : [];
  const named = namedModels(text, all);
  const place = namedPlaces(text, [...knownRegions.map((r) => r.id), "EU", "World"]).filter((p) => !named.some((n) => p.start >= n.start && p.end <= n.start + n.typed.length));
  const aboutValues = says(numbers) || /\bscenarios?\b/i.test(text);

  // A project by name.
  const project = projects.find((p) => findName(text, p.name));
  if (project && !named.length && !aboutValues && !place.filter((p) => !findName(project.name, p.text)).length &&
      (says(asksAbout) || says(/^\s*(?:the )?[\w -]+ project[?.!\s]*$/i)) && !says(/\b(stud(?:y|ies)|results?|data|models?|analysis)\b/i))
    return describeProject(project);

  // Two or more models: their registry records side by side.
  const between = /\b(?:between|compare|does|is|how)\s+(?:the )?([\w./-]+)\s+(?:and|with|to|vs\.?|versus|differ(?:ent)? (?:from|to|with))\s+(?:the )?([\w./-]+)/i.exec(text);
  const compares = says(/\b(difference|differ|differs|better|worse)\b/i) || (says(asksDifference) && !conversation.draft) || says(/\bwho\b/i) || says(asksAbout);
  if (named.length && !aboutValues && !place.length && compares && !wantsData) {
    const missing = between && named.length === 1 ? [between[1], between[2]].filter((w) => /^\p{Lu}/u.test(w) && plain(w) !== plain(named[0].typed) && !findPhrase(named[0].typed, w)) : [];
    if (named.length > 1 || missing.length) {
      const who = says(/\bwho\b/i);
      conversation.subject = named.length > 1 ? { kind: "models", id: named.map((n) => n.typed).join(" and ") } : undefined;
      const sentence = (d?: string) => (/^[\s\S]{60,420}?[.!?](?=\s|$)/.exec(d ?? "")?.[0] ?? d?.slice(0, 420) ?? "No description yet.").replace(/\s+/g, " ").trim();
      return answer({
        title: named.map((n) => n.model.name.trim()).join(" and "),
        text: `${named.map(inexact).join("")}${missing.map((m) => `The registry has no model called “${m}”. `).join("")}${who ? "Developers as listed in the registry:" : `What the registry says about ${named.length > 1 ? "each, side by side" : named[0].model.name.trim()}. ${says(/\b(better|worse)\b/i) ? "It does not rank models. " : ""}For their numbers, name a variable and a region, such as “compare them for primary energy in India”.`}`,
        facts: named.flatMap(({ model: m }) => who
          ? [`${m.name.trim()}: ${m.institute ?? "no developer listed"}`]
          : [`${m.name.trim()}, type: ${m.type ?? "not listed"}`, `${m.name.trim()}, developer: ${m.institute ?? "not listed"}`, `${m.name.trim()}: ${sentence(m.description)}`]),
        source: modelSource,
        actions: named.map(({ model: m }) => page(`Open ${m.name.trim()}`, `/models/${m.id}`)),
      });
    }
  }
  if (named.length === 1 && !aboutValues && !context.isTool(text)) {
    const [n] = named;
    if (wantsData && says(/\b(does|do|is|are|has|have|which stud)/i) && !says(/\b(which|what)\s+(regions?|countries|variables?|scenarios?|years?)\b/i)) return modelData(n.model);
    if (!place.length && says(asksPage) && !says(/\bstud(?:y|ies)\b/i)) {
      conversation.subject = { kind: "model", id: n.model.id };
      return answer({ title: n.model.name.trim(), text: `${inexact(n)}${n.model.name.trim()} is documented on its IAM PARIS model page.`, source: modelSource, actions: [page("Open model page", `/models/${n.model.id}`)] });
    }
    if (!place.length && says(asksAbout) && !wantsData) {
      const reply = context.profile(n.model, says(/\bwho\b/i) ? "developer" : says(/\b(type|kind)\b/i) ? "type" : undefined);
      return { ...reply, text: `${inexact(n)}${reply.text}` };
    }
  }

  // "And TIAM?" after a model, "and net zero?" after a definition.
  const next = /^\s*(?:and|what about|how about)\s+(?:the )?(.{2,40}?)[?.!\s]*$/i.exec(text)?.[1];
  if (next && last?.source === modelSource) {
    const [n] = namedModels(next, await context.models());
    if (n && n.typed.length >= next.length - 6) {
      const reply = context.profile(n.model);
      return { ...reply, text: `${inexact(n)}${reply.text}` };
    }
  }
  if (next && last?.kind === "answer" && terms.some((t) => t.term === last.title)) {
    const option = matchOption(answerOptions, next);
    if (option && mentionsOption(option, next)) {
      const term = terms[Number(option.id.replace("term", ""))];
      return answer({ title: term.term, text: term.definition, source: term.source });
    }
  }

  // A name nothing here describes: say so rather than offer a list of unrelated ones.
  const unknown = /^\s*(?:can you )?(?:tell me (?:more )?about|what(?: is|'s|’s)|describe|explain|who (?:developed|made|built|created|runs))\s+(?:the |an? )?([\p{L}\p{N}][\p{L}\p{N}_./-]+)(\s+model)?[?.!\s]*$/iu.exec(text);
  if (unknown && !named.length && !project && !titled) {
    const [, word, isModel] = unknown;
    const acronym = (word.match(/\p{Lu}/gu) ?? []).length > 1;
    const glossary = matchOption(answerOptions, word);
    const taken = (glossary && mentionsOption(glossary, word)) || place.length || numbers.test(word) || /_/.test(word) || context.isTool(text);
    if ((isModel || acronym) && !taken && (await context.models().catch((): ModelProfile[] => [])).length) {
      const within = terms.find((t) => new RegExp(`(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(t.definition));
      if (within && !isModel) return answer({ title: within.term, text: `${word} is explained under “${within.term}”: ${within.definition}`, source: within.source });
      return answer({
        text: `I have no description of “${word}”: it is not in the IAM PARIS model registry${isModel ? "" : ", projects or glossary"}. Check the spelling, or open the catalogue.`,
        source: modelSource,
        actions: [page("Open the model catalogue", "/models")],
      });
    }
  }
  return undefined;
}
