import type {
  Block,
  Card,
  Conversation,
  Decision,
  Draft,
  Followup,
  Reply,
  Source,
  TurnInput,
} from "../shared/types.ts";
import { answerOptions, linkOptions, linkPhraseOptions, links, matchOption, mentionsOption, namedPage, namedSitePage, regionName, terms, workspaces } from "../tools/catalog.ts";
import { curatedPage, scenarioLabel } from "../tools/curation.ts";
import { apps, appCard, libraryPath, namedApps, namedAppTypes, searchApps } from "../tools/apps.ts";
import { correctSpelling } from "../tools/spelling.ts";
import type { Results } from "../tools/results.ts";
import { facetKeys, type StudySelection } from "../shared/types.ts";
import { facetLabel, filterStudies, inEu, namedFacets, selectionQuery, studies, studyCard, type Study } from "../tools/studies.ts";
import { buildPlan } from "../turn/analysis.ts";
import { chartFilters, planPatch, usableChart } from "../turn/chart.ts";
import { findData, studiesNamed, type Found } from "./data.ts";
import { composeInsight, type Ask } from "./insight.ts";
import { matchFaq, modelIndex, modelSheet, searchKnowledge, studyBrief, type Passage } from "./knowledge.ts";
import type { Complete } from "./llm.ts";
import { regionLabel, scenarioName, variableName } from "./names.ts";
import { smallTalk } from "./talk.ts";
import { modelsNamed, parseLine, lineOf, understand, yearsIn, type Request } from "./understand.ts";
import { excerpt, writeAnswer } from "./write.ts";

export type TurnTools = {
  api: Results;
  /** The local model; undefined when it is switched off. */
  write?: Complete;
  /** What is happening now, for the person waiting. */
  status?: (text: string) => void;
  /** A checked piece of a written answer. */
  delta?: (text: string) => void;
};
type Draftless = Omit<Reply, "trace">;

const say = (label: string, text = label): Followup => ({ label, text });
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const joined = (list: string[]) => (list.length < 2 ? (list[0] ?? "") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`);

const studyByCode = (code?: string) => studies.find((s) => s.code === code);
/** The study, model or project whose page the person is on. */
function pageSubject(path = "") {
  const clean = path.split(/[?#]/)[0];
  const study = studies.find((s) => clean.startsWith(s.path.replace(/\/policy_questions$/, "")));
  const model = /^\/models\/(\d+)/.exec(clean)?.[1];
  return { study: study?.code, model };
}
const refersHere = /\b(this|that|the|its?|their|they|here)\s*(study|model|page|chart|project)?\b/i;
const studyToCard = (study: Study, selection: StudySelection = {}, reason?: string): Card => {
  const card = studyCard(study, selection);
  return {
    kind: "study",
    title: card.title,
    summary: card.summary,
    path: card.path,
    meta: [...card.projects, plural(study.models, "model")],
    reason: reason ?? (joined(card.facets.filter((f) => f.matched).map((f) => f.label)) || undefined),
  };
};
const modelToCard = (id: string): Card | undefined => {
  const sheet = modelSheet(id);
  return sheet && { kind: "model", title: sheet.name, summary: sheet.summary && excerpt(sheet.summary, 28), path: sheet.path, meta: [sheet.type, sheet.institute].filter((m): m is string => Boolean(m)) };
};
/** A model id by full or family name; several versions of a family give the plainest one. */
function modelId(name: string): string | undefined {
  const n = name.toLowerCase();
  const family = (s: string) => s.toLowerCase().split(/[\s_-]/)[0];
  const list = modelIndex();
  const exact = list.find((m) => m.name.toLowerCase() === n);
  if (exact) return exact.id;
  return list
    .filter((m) => family(m.name) === family(n) || m.name.toLowerCase().includes(n))
    .sort((a, b) => Number(b.projects.length > 0) - Number(a.projects.length > 0) || a.name.length - b.name.length)[0]?.id;
}
const passageCards = (passages: Passage[]): Card[] =>
  passages.flatMap((p) => {
    if (p.study) {
      const study = studyByCode(p.study);
      return study ? [studyToCard(study)] : [];
    }
    if (p.model) {
      const card = modelToCard(p.model);
      return card ? [card] : [];
    }
    return p.path ? [{ kind: "page" as const, title: p.title, summary: excerpt(p.text, 22), path: p.path }] : [];
  });
const unique = (cards: Card[]) => cards.filter((c, i) => cards.findIndex((d) => d.title === c.title) === i);

/** One turn: read the message, do what it asks in code, answer first and offer what comes next. */
export async function answerTurn(conversation: Conversation, input: TurnInput, tools: TurnTools): Promise<Reply> {
  const started = performance.now();
  const trace: Decision[] = [];
  const { api } = tools;
  const status = tools.status ?? (() => undefined);
  const raw = "text" in input ? input.text.trim() : "";
  const { text, fixes } = correctSpelling(raw);
  if (fixes.length)
    trace.push({ subject: "spelling", question: `Read ${fixes.map(([a, b]) => `“${a}” as “${b}”`).join(", ")}.`, options: [], probabilities: {}, ms: 0, source: "policy", outcome: "accepted" });
  const chart = usableChart(input.context?.chart) ? input.context.chart : undefined;
  const here = pageSubject(input.context?.path);
  const last = conversation.last;
  const before = last ? parseLine(last.line) : undefined;
  const lastDraft = conversation.draft;

  const remember = (request: Request, extra: { study?: string; model?: string } = {}) => {
    conversation.last = { line: lineOf(request), study: extra.study, model: extra.model };
  };

  /** The answer to a data question, from rows that have been validated. */
  function dataReply(found: Found, request: Request, ask: Ask, extra: { simple?: boolean; question?: string } = {}): Draftless {
    conversation.draft = found.draft;
    remember(request, { study: found.draft.filters.workspace_code?.[0] });
    const insight = composeInsight({
      plan: found.plan,
      ask,
      question: extra.question ?? text,
      assumed: found.assumed,
      years: request.years,
      simple: extra.simple,
      notice: found.notices.join(" ") || undefined,
      alternatives: found.alternatives,
    });
    const shown = request.years.length > 1 ? found.plan.years.filter((y) => request.years.includes(y)) : found.plan.years;
    return {
      kind: "result",
      ...insight,
      notes: [...insight.notes, ...found.notes],
      plan: found.plan,
      filters: found.plan.filters,
      years: shown,
      url: "https://iamparis.eu/analysis",
      actions: [{ type: "chart.apply", label: chart ? "Apply to my chart" : "Open in the Studio", patch: planPatch({ ...found.plan, years: shown }) }],
    };
  }

  /** What we do not have, said plainly, with the nearest things we do have. */
  function nothingFor(topic: string, place?: string): Draftless {
    const near = searchKnowledge(topic, { limit: 6, kinds: ["study", "model"] }).filter((h) => h.passage.study || h.passage.model);
    const tool = searchApps(topic).hits?.[0]?.app;
    const cards = unique([...passageCards(near.map((h) => h.passage)).slice(0, 2), ...(tool ? [appToCard(tool.id)!] : [])]);
    return {
      kind: "answer",
      headline: `IAM PARIS has no published results on ${topic || "that"}${place ? ` for ${place}` : ""}.`,
      text: cards.length ? "These come closest." : "It covers emissions, energy, electricity, prices and the economy from climate and energy models.",
      blocks: cards.length ? [{ type: "cards", items: cards }] : [],
      followups: [
        ...(place ? [say(`CO2 emissions for ${place}`)] : []),
        say("What data does IAM PARIS have?"),
        say(`Studies about ${topic || "energy"}`),
      ],
    };
  }

  async function data(request: Request, extra: { simple?: boolean; question?: string; ask?: Ask } = {}): Promise<Draftless> {
    status(`Looking up ${request.topic || "results"}${request.places.length ? ` for ${joined(request.places)}` : ""}`);
    const continues = before?.act === "data" && request.topic.toLowerCase() === before.topic.toLowerCase();
    const found = await findData(request, text, api, trace, {
      study: chart?.workspace ?? (continues ? last?.study : here.study),
      previous: lastDraft,
    });
    if (found.kind === "missing") {
      remember(request);
      if (found.what === "place" && found.place && found.places?.length) {
        const names = found.places.map((r) => regionName(r) ?? r).filter((r) => !/_/.test(r));
        const offer = ["World", "EU", ...names].filter((r, i, all) => all.indexOf(r) === i && (found.places!.includes(r) || names.includes(r)));
        return {
          kind: "answer",
          headline: `No study here publishes ${found.topic} for ${found.place}.`,
          text: `It is published for ${plural(found.places.length, "other region")}${offer.length ? `, such as ${joined(offer.slice(0, 4))}` : ""}.`,
          followups: offer.slice(0, 3).map((r) => say(`${upper(found.topic)} for ${r}`)),
        };
      }
      return nothingFor(found.topic, found.what === "topic" ? undefined : found.place);
    }
    status(`Reading ${plural(found.plan.filters.modelName?.length ?? 1, "model")}`);
    return dataReply(found, request, extra.ask ?? request.ask ?? "trend", extra);
  }

  /** An open question, answered from what the site says. */
  async function explain(request: Request, scope: { study?: string; model?: string } = {}): Promise<Draftless> {
    // A side question leaves the data, study or tool search it interrupted where it was.
    if (scope.study || scope.model || !before || before.act === "explain") remember(request, scope);
    const query = `${text} ${request.topic}`;
    const term = matchOption(answerOptions, request.topic) ?? matchOption(answerOptions, text);
    const entry = term && mentionsOption(term, text) ? terms[Number(term.id.replace("term", ""))] : undefined;
    status("Reading what the studies and guides say");
    const hits = searchKnowledge(query, { limit: 4, ...scope });
    const passages = hits.map((h) => h.passage);
    if (entry && !scope.study && !scope.model)
      passages.unshift({ id: term!.id, kind: "glossary", title: entry.term, text: entry.definition });
    const written = await writeAnswer(text, passages, tools.write, trace, tools.delta);
    if (!written) {
      if (!passages.length || !scope.study && !scope.model) return nothingSaid(request, passages);
      return nothingSaid(request, passages);
    }
    const related = unique(passageCards(passages.filter((p) => p.study || p.model))).slice(0, 2);
    return {
      kind: "answer",
      ...written,
      blocks: related.length && !scope.study && !scope.model ? [{ type: "cards", title: "Related", items: related }] : [],
      followups: nextFor(request, scope),
    };
  }
  function nothingSaid(request: Request, passages: Passage[]): Draftless {
    const cards = unique(passageCards(passages)).slice(0, 3);
    return {
      kind: "answer",
      headline: "I could not find an answer to that on IAM PARIS.",
      text: cards.length ? "These pages are the closest. The team can answer the rest through the contact page." : "You can ask the team through the contact page, or ask me about results, studies, models and tools.",
      blocks: cards.length ? [{ type: "cards", items: cards }] : [],
      actions: [{ type: "navigate", label: "Contact the team", path: "/contact" }],
      followups: nextFor(request),
    };
  }
  function nextFor(request: Request, scope: { study?: string; model?: string } = {}): Followup[] {
    if (scope.study) {
      const title = studyByCode(scope.study)?.title ?? "this study";
      return [say("Which models did it use?", `Which models are in the study “${title}”?`), say("What scenarios does it compare?", `Which scenarios are in the study “${title}”?`), say("Find similar studies", `Studies about ${studyByCode(scope.study)?.tag.slice(0, 1).map((t) => facetLabel("tag", t))[0] ?? "the same topic"}`)];
    }
    if (scope.model) {
      const name = modelSheet(scope.model)?.name ?? "this model";
      return [say(`What does ${name} cover?`), say(`Which studies use ${name}?`), say("Which other models are there?", "Which models are on IAM PARIS?")];
    }
    const topic = request.topic.split(/\s+/).length <= 5 ? request.topic : "";
    return [
      ...(topic ? [say(`Studies about ${topic}`)] : []),
      say("How do emissions change worldwide?", "How do CO2 emissions change in the world under current policies?"),
      say("Why do models give different results?"),
    ].filter((f) => f.text.toLowerCase() !== text.toLowerCase()).slice(0, 3);
  }

  /** "Which scenarios are in this study?": listed from the results themselves. */
  async function contents(code: string, request: Request): Promise<Draftless | undefined> {
    const noun = /\b(scenarios?|models?|regions?|countries|variables?|indicators?)\b/i.exec(text)?.[1].toLowerCase();
    if (!noun || !/\b(which|what|list|show|how many)\b/i.test(text)) return undefined;
    const d = /^scen/.test(noun) ? "scenario" : /^model/.test(noun) ? "modelName" : /^(var|ind)/.test(noun) ? "variable" : "region";
    const found = await api.distinct(d, { workspace_code: [code] });
    if (!found.length) return undefined;
    const study = studyByCode(code)!;
    remember(request, { study: code });
    const names = [...new Set(found.map((v) => (d === "scenario" ? (scenarioLabel(v) ?? scenarioName(v)) : d === "region" ? (regionName(v) ?? v.replace(/_/g, " ")) : d === "variable" ? variableName(v) : v)))];
    const [one, many] = d === "scenario" ? ["scenario", "scenarios"] : d === "modelName" ? ["model", "models"] : d === "region" ? ["region", "regions"] : ["variable", "variables"];
    const shown = names.slice(0, d === "variable" ? 12 : 30);
    return {
      kind: "answer",
      headline: `“${study.title}” has results for ${plural(names.length, one, many)}.`,
      text: names.length > shown.length ? `The first ${shown.length} are listed; the study's data page has all of them [1].` : "They are read from the study's published results [1].",
      blocks: [{ type: "list", items: shown.map(upper) }],
      sources: [studySource(study)],
      followups: [
        say("What did the study find?", `What did the study “${study.title}” find?`),
        ...(d === "variable" ? [] : [say("What does it measure?", `Which variables are in the study “${study.title}”?`)]),
        ...(d === "scenario" ? [say("Which models are in it?", `Which models are in the study “${study.title}”?`)] : [say("Which scenarios?", `Which scenarios are in the study “${study.title}”?`)]),
      ],
    };
  }
  const studySource = (study: Study, n = 1): Source => ({ n, title: study.title, kind: "study", path: study.path });

  async function aboutStudy(request: Request): Promise<Draftless> {
    const named = studiesNamed(text).codes ?? studiesNamed(request.topic).codes;
    const fromSearch = () => {
      const hit = searchKnowledge(request.topic || text, { limit: 1, kinds: ["study"] })[0];
      return hit?.passage.study;
    };
    const code = named?.length === 1 ? named[0] : ((refersHere.test(text) || !request.topic) && (here.study ?? last?.study)) || (named?.length ? undefined : (fromSearch() ?? here.study ?? last?.study));
    if (!code) return named?.length ? await listStudies(request) : await listStudies(request);
    const study = studyByCode(code);
    if (!study) return listStudies(request);
    const listed = await contents(code, request);
    if (listed) return listed;
    remember(request, { study: code });
    const brief = studyBrief(code);
    const broad = /\b(find|found|findings?|conclu\w+|results?|say|says|said|about|summar\w+|main|key|takeaways?|tell me|learn\w*|show\w*)\b/i.test(text) && request.topic.split(/\s+/).length <= 9;
    if (brief && broad && brief.findings.length) {
      status(`Reading “${study.title}”`);
      const passages: Passage[] = [
        ...brief.findings.slice(0, 3).map((f, i): Passage => ({ id: `finding${i}`, kind: "study", title: study.title, heading: "Findings", text: f.text, path: f.path, study: code })),
      ];
      const written = await writeAnswer(`What did the study “${study.title}” find?`, passages, tools.write, trace, tools.delta);
      if (written)
        return {
          kind: "answer",
          ...written,
          blocks: brief.questions.length ? [{ type: "list", title: "Questions the study answers", items: brief.questions.slice(0, 5).map((q) => q.text) }, { type: "cards", items: [studyToCard(study)] }] : [{ type: "cards", items: [studyToCard(study)] }],
          followups: nextFor(request, { study: code }),
        };
    }
    const reply = await explain(request, { study: code });
    if (/could not find/.test(reply.headline ?? "") && brief)
      return {
        kind: "answer",
        headline: `“${study.title}” does not say this in its published text.`,
        text: `${excerpt(brief.summary, 45)} [1]`,
        sources: [studySource(study)],
        blocks: [{ type: "cards", items: [studyToCard(study)] }],
        followups: nextFor(request, { study: code }),
      };
    return { ...reply, blocks: [...(reply.blocks ?? []), { type: "cards", items: [studyToCard(study)] }] };
  }

  /** Studies picked by the Results page's own filter, widened rather than left empty. */
  async function listStudies(request: Request): Promise<Draftless> {
    remember(request);
    status("Going through the studies");
    const words = `${text} ${request.topic} ${request.places.join(" ")}${before?.act === "studies" && request.act === "studies" && request.topic === before.topic ? ` ${before.topic}` : ""}`;
    const selection: StudySelection = {};
    for (const key of facetKeys) {
      const ids = namedFacets(key, words).map((f) => f.id);
      if (ids.length) selection[key] = ids;
    }
    let found = filterStudies(selection).filter((s) => !/^demo/i.test(s.code));
    let why = "";
    const place = selection.region?.map((r) => facetLabel("region", r)) ?? [];
    if (!found.length && selection.sector && selection.tag) {
      delete selection.tag;
      found = filterStudies(selection);
    }
    if (!found.length && selection.region) {
      const wider = selection.region.some(inEu) ? ["eu"] : ["global"];
      const kept = { ...selection, region: wider };
      found = filterStudies(kept);
      if (found.length) {
        why = `None is only about ${joined(place)}, so these are ${wider[0] === "eu" ? "EU-wide" : "global"}.`;
        selection.region = wider;
      }
    }
    // A country's own studies come first; EU-wide ones still say something about it.
    else if (selection.region?.length === 1 && inEu(selection.region[0]) && found.length < 3) {
      const wider = filterStudies({ ...selection, region: ["eu"] }).filter((s) => !found.includes(s));
      if (wider.length) {
        why = `${found.length === 1 ? "The first is" : `The first ${found.length} are`} about ${joined(place)}; the others are EU-wide.`;
        found = [...found, ...wider];
      }
    }
    if (!Object.keys(selection).length || !found.length) {
      const topical = request.topic && !/^(stud(y|ies)|energy|climate)( policy)?$/i.test(request.topic) ? searchKnowledge(request.topic, { limit: 6, kinds: ["study"] }) : [];
      const codes = [...new Set(topical.map((h) => h.passage.study))];
      found = codes.flatMap((c) => studyByCode(c) ?? []);
      if (found.length) why = "Picked by what they write about.";
    }
    if (!found.length) {
      const main = studies.filter((s) => ["world-headed", "eu-headed", "net-zero", "post-glasgow"].includes(s.code));
      return {
        kind: "studies",
        headline: `IAM PARIS publishes ${plural(studies.filter((s) => !/^demo/i.test(s.code)).length, "study", "studies")}; these four are the usual place to start.`,
        text: "Tell me your country, sector or topic and I will narrow them down.",
        blocks: [{ type: "cards", items: main.map((s) => studyToCard(s)), more: { label: "All studies", path: "/results" } }],
        studies: main.map((s) => studyCard(s, {})),
        followups: [say("Studies about transport"), say("Studies about industry"), say("Studies about Greece")],
      };
    }
    const about = joined([
      ...(selection.sector ?? []).map((v) => facetLabel("sector", v)),
      ...(selection.tag ?? []).map((v) => facetLabel("tag", v)),
      ...(why.startsWith("None") ? [] : place),
      ...(selection.project ?? []).map((v) => facetLabel("project", v)),
    ]) || request.topic;
    const shown = found.slice(0, 5);
    const others = found.flatMap((s) => s.tag).filter((t) => !selection.tag?.includes(t));
    const tag = [...new Set(others)][0];
    return {
      kind: "studies",
      headline: found.length === 1 ? `One study fits ${about}: “${found[0].title}”.` : `${upper(plural(found.length, "study", "studies"))} fit ${about}; start with “${shown[0].title}”.`,
      text: [why, excerpt(shown[0].summary, 32)].filter(Boolean).join(" "),
      blocks: [{ type: "cards", items: shown.map((s) => studyToCard(s, selection)), more: { label: found.length > shown.length ? `All ${found.length} studies` : "Open in Results", path: `/results${selectionQuery(selection)}` } }],
      studies: shown.map((s) => studyCard(s, selection)),
      facts: shown.map((s) => s.title),
      selection: facetKeys.filter((k) => selection[k]?.length).map((k) => ({ key: k, label: k, values: selection[k]!.map((id) => ({ id, label: facetLabel(k, id) })) })),
      actions: [{ type: "navigate", label: "Open in Results", path: `/results${selectionQuery(selection)}` }],
      followups: [
        say("What did the first one find?", `What did the study “${shown[0].title}” find?`),
        ...(tag ? [say(`Studies about ${facetLabel("tag", tag).toLowerCase().replace(/^(eu|ndc)/, (m) => m.toUpperCase())}`)] : []),
        say("Which models did it use?", `Which models are in the study “${shown[0].title}”?`),
      ],
    };
  }

  async function aboutModels(request: Request): Promise<Draftless> {
    const names = [...new Set([...request.models, ...modelsNamed(text)])];
    let ids = [...new Set(names.flatMap((n) => modelId(n) ?? []))];
    if (!ids.length && refersHere.test(text)) ids = [here.model ?? last?.model].filter((v): v is string => Boolean(v));
    if (ids.length >= 2) return compareModels(ids.slice(0, 4), request);
    if (ids.length === 1) {
      const id = ids[0];
      const sheet = modelSheet(id);
      if (sheet) {
        remember({ ...request, act: "model", models: [sheet.name] }, { model: id });
        if (/\bwho\b|\bdevelop\w*|\binstitut\w*|\bbuilt\b|\bmade\b/i.test(text))
          return {
            kind: "answer",
            headline: sheet.institute ? `${sheet.name} is developed by ${sheet.institute}.` : `The model registry does not say who develops ${sheet.name}.`,
            text: "From its page in the model registry [1].",
            sources: [{ n: 1, title: sheet.name, kind: "model", path: sheet.path }],
            followups: [say(`What is ${sheet.name}?`), say(`What does ${sheet.name} cover?`), say(`Which studies use ${sheet.name}?`)],
          };
        if (/\b(studies|study|used in|uses)\b/i.test(text) && sheet.studies.length) {
          const cards = sheet.studies.flatMap((c) => studyByCode(c) ?? []).map((s) => studyToCard(s));
          if (cards.length)
            return {
              kind: "answer",
              headline: `${sheet.name} is used in ${plural(cards.length, "study", "studies")} on IAM PARIS.`,
              text: "",
              blocks: [{ type: "cards", items: cards.slice(0, 6) }],
              followups: [say(`What is ${sheet.name}?`), say(`What does ${sheet.name} cover?`), say(`CO2 emissions in the EU from ${sheet.name.split(/[\s_-]/)[0]}`)],
            };
        }
        const general = /\b(tell me about|what is|what's|who is|describe|about|overview|profile|info\w*)\b/i.test(text) || text.split(/\s+/).length <= 2;
        const coverage = /\b(cover\w*|include\w*|lack\w*|missing|represent\w*|limits?|limitations?|not (do|have|model))\b/i.test(text);
        const profile = profileOf(id);
        if (general && !coverage) return profile;
        if (coverage && (sheet.covers.length || sheet.lacks.length)) {
          const topic = request.topic.toLowerCase();
          const hit = (list: string[]) => list.filter((c) => topic.split(/[^a-z0-9]+/).some((w) => w.length > 3 && c.toLowerCase().includes(w.slice(0, 6))));
          const [yes, no] = [hit(sheet.covers), hit(sheet.lacks)];
          return {
            ...profile,
            headline: yes.length ? `Yes, ${sheet.name} covers ${joined(yes.slice(0, 4))}.` : no.length ? `No, ${sheet.name} is not documented as covering ${joined(no.slice(0, 4))}.` : `${sheet.name} covers ${joined(sheet.covers.slice(0, 4))}${sheet.covers.length > 4 ? " and more" : ""}.`,
            text: `${!yes.length && !no.length && sheet.lacks.length ? `Not covered: ${joined(sheet.lacks.slice(0, 5))}. ` : ""}This is what the model's team documented [1].`,
          };
        }
        const reply = await explain(request, { model: id });
        remember({ ...request, act: "model", models: [sheet.name] }, { model: id });
        return /could not find/.test(reply.headline ?? "") ? { ...profile, headline: `The model page of ${sheet.name} does not say.`, text: `${excerpt(sheet.summary ?? "", 40)} [1]`.trim() } : reply;
      }
    }
    return listModels(request);
  }
  function profileOf(id: string): Draftless {
    const sheet = modelSheet(id)!;
    const [first, rest] = [excerpt(sheet.summary ?? "", 24), sheet.summary ?? ""];
    const kind = sheet.type ? `${/^[aeiou]/i.test(sheet.type) ? "an" : "a"} ${sheet.type.toLowerCase().includes("model") ? sheet.type : `${sheet.type} model`}` : "a model";
    const facts = sheet.facts.filter((f) => f.value.length < 90).slice(0, 6);
    return {
      kind: "answer",
      headline: sheet.type || sheet.institute ? `${sheet.name} is ${kind}${sheet.institute ? ` developed by ${sheet.institute}` : ""}.` : first || sheet.name,
      text: `${excerpt(rest, 55)} [1]`.trim(),
      blocks: facts.length ? [{ type: "table", columns: [{ label: sheet.name }, { label: "" }], rows: facts.map((f) => [f.label, f.value]) }] : [],
      sources: [{ n: 1, title: sheet.name, kind: "model", path: sheet.path }],
      actions: [{ type: "navigate", label: "Open model page", path: sheet.path }],
      followups: [say(`What does ${sheet.name} cover?`), say(`Which studies use ${sheet.name}?`), say(`How does it differ from ${/gcam/i.test(sheet.name) ? "TIAM" : "GCAM"}?`, `Compare ${sheet.name} and ${/gcam/i.test(sheet.name) ? "TIAM" : "GCAM"}`)],
    };
  }
  function compareModels(ids: string[], request: Request): Draftless {
    const sheets = ids.flatMap((id) => modelSheet(id) ?? []);
    remember({ ...request, act: "model", models: sheets.map((s) => s.name) }, { model: ids[0] });
    const only = (i: number) => sheets[i].covers.filter((c) => sheets.every((s, j) => j === i || !s.covers.includes(c)));
    const shared = sheets[0].covers.filter((c) => sheets.every((s) => s.covers.includes(c)));
    const labels = [...new Set(sheets.flatMap((s) => s.facts.map((f) => f.label)))].filter((l) => sheets.filter((s) => s.facts.some((f) => f.label === l)).length > 1).slice(0, 6);
    const rows = [
      ["Type", ...sheets.map((s) => s.type ?? "Not stated")],
      ["Developed by", ...sheets.map((s) => s.institute ?? "Not stated")],
      ...labels.map((l) => [l, ...sheets.map((s) => s.facts.find((f) => f.label === l)?.value ?? "Not stated")]),
      ["Only it covers", ...sheets.map((_, i) => joined(only(i).slice(0, 5)) || "Nothing the others lack")],
    ];
    const types = [...new Set(sheets.map((s) => s.type).filter(Boolean))];
    const unlike = sheets.map((s, i) => ({ s, own: only(i) })).filter((x) => x.own.length);
    return {
      kind: "answer",
      headline: types.length > 1 ? `${joined(sheets.map((s) => s.name))} are different kinds of model: ${joined(sheets.map((s) => s.type ?? "not stated"))}.` : unlike.length ? `${joined(sheets.map((s) => s.name))} are the same kind of model but cover different things.` : `${joined(sheets.map((s) => s.name))} are documented as much the same kind of model.`,
      text: `${shared.length ? `All of them cover ${joined(shared.slice(0, 4))}. ` : ""}${unlike[0] ? `Only ${unlike[0].s.name} is documented as covering ${joined(unlike[0].own.slice(0, 3))} [1].` : "Their model pages have the details [1]."}`,
      blocks: [{ type: "table", columns: [{ label: "" }, ...sheets.map((s) => ({ label: s.name }))], rows }],
      sources: sheets.map((s, i) => ({ n: i + 1, title: s.name, kind: "model" as const, path: s.path })),
      actions: [{ type: "navigate", label: "Compare on the Models page", path: "/models" }],
      followups: [say("Compare their results", `Compare CO2 emissions in the EU from ${joined(sheets.map((s) => s.name.split(/[\s_-]/)[0]))}`), say(`What is ${sheets[0].name}?`), say("Why do models give different results?")],
    };
  }
  function listModels(request: Request): Draftless {
    remember(request);
    const all = modelIndex();
    const topic = request.topic.toLowerCase().replace(/\b(models?|number of|list of|which|exist\w*|available|all|cover\w*|includ\w*|on iam paris|countr\w+|documented)\b/g, " ").replace(/\s+/g, " ").trim();
    const words = topic.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !["and", "the", "with"].includes(w));
    if (words.length) {
      const fits = all
        .map((m) => ({ m, covers: modelSheet(m.id)?.covers.filter((c) => words.some((w) => c.toLowerCase().includes(w.slice(0, 6)))) ?? [], type: words.every((w) => `${m.type ?? ""} ${m.projects.join(" ")} ${m.institute ?? ""}`.toLowerCase().includes(w)) }))
        .filter((x) => x.covers.length || x.type)
        .sort((a, b) => b.covers.length - a.covers.length);
      if (fits.length)
        return {
          kind: "answer",
          headline: `${upper(plural(fits.length, "model"))} on IAM PARIS ${fits.length === 1 ? "covers" : "cover"} ${topic}.`,
          text: `${fits.length > 6 ? "These document it in most detail. " : ""}The Models page shows the full coverage of each.`,
          blocks: [{ type: "cards", items: fits.slice(0, 6).flatMap(({ m, covers }) => { const card = modelToCard(m.id); return card ? [{ ...card, reason: covers.length ? `Covers ${joined(covers.slice(0, 3))}` : undefined }] : []; }), more: { label: "All models", path: "/models" } }],
          followups: [...(fits.length > 1 ? [say("Compare the first two", `Compare ${fits[0].m.name} and ${fits[1].m.name}`)] : []), say(`What is ${fits[0].m.name}?`), say(`Studies about ${topic}`)].slice(0, 3),
        };
      const near = searchKnowledge(text, { limit: 5, kinds: ["model"] }).filter((h) => h.passage.model);
      if (near.length)
        return {
          kind: "answer",
          headline: `No model lists ${topic} as a topic of its own, but some describe it.`,
          text: `${excerpt(near[0].passage.text, 40)} [1]`,
          blocks: [{ type: "cards", items: unique(passageCards(near.map((h) => h.passage))).slice(0, 4), more: { label: "All models", path: "/models" } }],
          sources: [{ n: 1, title: near[0].passage.title, kind: "model", path: near[0].passage.path }],
          followups: nextFor(request),
        };
    }
    const types = new Map<string, number>();
    for (const m of all) if (m.type) types.set(m.type, (types.get(m.type) ?? 0) + 1);
    const top = [...types].sort((a, b) => b[1] - a[1]);
    const usual = ["GCAM", "TIAM", "GEMINI-E3", "MUSE"].flatMap((n) => modelId(n) ?? []).flatMap((id) => modelToCard(id) ?? []);
    return {
      kind: "answer",
      headline: `IAM PARIS documents ${all.length} models.`,
      text: top.length ? `The largest groups are ${joined(top.slice(0, 3).map(([t, n]) => `${t} (${n})`))}. These four appear in many of the studies.` : "These four appear in many of the studies.",
      blocks: [{ type: "cards", items: usual, more: { label: "All models", path: "/models" } }],
      followups: [say("Which models cover transport?"), say("Compare GCAM and TIAM"), say("Why do models give different results?")],
    };
  }

  function appToCard(id: number, query = ""): Card | undefined {
    const app = apps.find((a) => a.id === id);
    if (!app) return undefined;
    const card = appCard(app, {}, query.split(/\s+/));
    return { kind: "tool", title: card.title, summary: excerpt(card.summary, 26), path: card.path, url: card.link, meta: [card.creator, card.year].filter((m): m is string => Boolean(m)) };
  }
  function findTools(request: Request): Draftless {
    remember(request);
    status("Searching the app library");
    const continues = before?.act === "tool" && request.topic === before.topic;
    const named = namedApps(text).map((a) => a.app);
    const types = namedAppTypes(`${text} ${request.topic}`).map((t) => t.id);
    const selection = types.length ? { type: types } : {};
    const query = `${text} ${request.topic}${request.places.length ? ` ${request.places.join(" ")}` : ""}${continues ? ` ${before!.topic}` : ""}`;
    let hits = named.length ? named : searchApps(query, selection).hits.map((h) => h.app);
    if (!hits.length) hits = searchApps(request.topic).hits.map((h) => h.app);
    if (!hits.length && types.length) hits = apps.filter((a) => a.type.some((t) => types.includes(t)));
    const shown = hits.slice(0, 5);
    if (!shown.length)
      return {
        kind: "apps",
        headline: `The app library has nothing on ${request.topic || "that"}.`,
        text: `It lists ${apps.length} climate and energy tools: maps, dashboards, datasets, models and games.`,
        actions: [{ type: "navigate", label: "Open the app library", path: libraryPath }],
        followups: [say("Tools with interactive maps"), say("Is there a tool to explore countries' NDCs?"), say(`Studies about ${request.topic || "energy"}`)],
      };
    const best = shown[0];
    return {
      kind: "apps",
      headline: named.length === 1 ? `${best.title} is in the app library.` : hits.length === 1 ? `One tool fits: ${best.title}.` : `${upper(plural(hits.length, "tool"))} fit; ${best.title} is the closest match.`,
      text: excerpt(best.description, 40),
      blocks: [{ type: "cards", items: shown.flatMap((a) => appToCard(a.id, query) ?? []), more: { label: "App library", path: libraryPath } }],
      apps: shown.map((a) => appCard(a, selection, query.split(/\s+/))),
      facts: shown.map((a) => a.title),
      selection: types.length ? [{ key: "type", label: "type", values: types.map((t) => ({ id: t, label: t })) }] : undefined,
      actions: [{ type: "navigate", label: named.length ? "Open its page" : "Open the app library", path: named.length ? `${libraryPath}/${best.id}` : libraryPath }],
      followups: [...(types.length ? [] : [say("Only maps", `Interactive maps about ${request.topic}`)]), say(`Studies about ${request.topic}`), say(`What do models say about ${request.topic}?`)].slice(0, 3),
    };
  }

  function openPage(request: Request): Draftless | undefined {
    const id = curatedPage(text) ?? namedSitePage(text)?.id ?? matchOption(linkPhraseOptions, text)?.id.split("#")[0] ?? namedPage(text)?.id ?? curatedPage(request.topic) ?? matchOption(linkOptions, request.topic)?.id;
    const link = links.find((l) => l.id === id);
    if (!link) return undefined;
    remember(request);
    const url = new URL(link.url);
    const path = `${url.pathname}${url.search}${url.hash}`;
    const about = searchKnowledge(link.title, { limit: 5 }).find((h) => h.passage.path?.split(/[?#]/)[0] === url.pathname);
    return {
      kind: "navigation",
      headline: `${upper(link.title)} is here.`,
      text: about ? `${excerpt(about.passage.text, 32)}` : (link.fallback_instruction || "The button opens it."),
      blocks: [{ type: "cards", items: [{ kind: "page", title: link.title, path }] }],
      actions: [{ type: "navigate", label: "Go to page", path }],
      followups: [say("What can you do?"), say("Which studies are there?"), say("How do I upload results?")],
    };
  }

  async function platform(request: Request): Promise<Draftless> {
    const faq = matchFaq(`${text} ${request.topic}`) ?? matchFaq(request.topic);
    if (faq) return fromFaq(faq.faq);
    remember(request);
    const passages = searchKnowledge(`${text} ${request.topic}`, { limit: 4, kinds: ["docs", "project", "page"] }).map((h) => h.passage);
    status("Checking the guides");
    const written = await writeAnswer(text, passages, tools.write, trace, tools.delta);
    if (!written) return openPage(request) ?? nothingSaid(request, passages);
    return { kind: "answer", ...written, blocks: [], followups: [say("What is IAM PARIS?"), say("How do I download the data?"), say("How do I contact the team?")] };
  }
  function fromFaq(faq: NonNullable<ReturnType<typeof matchFaq>>["faq"]): Draftless {
    trace.push({ subject: "answer", question: "Is this a question we have a checked answer for?", options: [{ id: faq.id, label: faq.id }], choice: faq.id, probabilities: {}, ms: 0, source: "match", outcome: "accepted", reason: "A curated answer in data/faq.json covers it." });
    // The conversation's subject stays: "and in India?" still works after a side question.
    const page = faq.sources[0]?.path;
    return { kind: "answer", headline: faq.headline, text: faq.text, sources: faq.sources, followups: faq.followups, blocks: [], actions: page && /\b(where|how do i|how can i|open|go to)\b/i.test(text) ? [{ type: "navigate", label: "Go to page", path: page }] : undefined };
  }

  /** The open chart: say what it shows, or change it. */
  async function aboutChart(): Promise<Draftless | undefined> {
    if (!chart) return undefined;
    const t = text.toLowerCase();
    if (!/\b(this|my|the|current)\s+(chart|graph|plot|figure)\b|\bwhat (am i|i'm|i am) (seeing|looking at)\b|\b(bar|line) (chart|graph)\b|^describe\b|^change my chart/.test(t)) return undefined;
    if (/\b(bar|line)\b/.test(t)) {
      const both = /\bbar\b/.test(t) && /\bline\b/.test(t);
      const type = both ? (chart.visualizationType === "bar" ? "line" : "bar") : /\bbar\b/.test(t) ? "bar" : "line";
      return { kind: "answer", headline: `Your chart can be drawn as a ${type} chart with the same data.`, text: type === "bar" ? "Bars suit a few years or a few models. For a path over time, lines read better." : "Lines show how each model moves over time.", actions: [{ type: "chart.apply", label: `Show as ${type} chart`, patch: { visualizationType: type } }], followups: [say("What does my chart show?"), say("Which model is highest?"), say("Why do the models differ?")] };
    }
    status("Reading your chart");
    const filters = chartFilters(chart);
    const rows = await api.rows(filters);
    const years = chart.years ? yearsIn(`${chart.years[0]}-${chart.years[1]}`) : [];
    const draft: Draft = { filters: { ...filters }, years: [], goal: text, assumed: [] };
    const plan = buildPlan(draft, rows);
    for (const d of ["variable", "region", "modelName", "scenario"] as const) plan.filters[d] = [...new Set(plan.rows.map((r) => r[d]))];
    const request: Request = { act: "data", ask: "trend", topic: variableName(plan.filters.variable![0]), places: plan.filters.region!.map((r) => regionName(r) ?? r), models: [], scenarios: [], years, by: "rules", confidence: 1 };
    const reply = dataReply({ kind: "found", draft: { ...draft, filters: plan.filters }, plan, assumed: [], notices: [], notes: [], alternatives: {} }, request, /\bagree|differ/.test(t) ? "agreement" : "overview");
    return { ...reply, actions: undefined };
  }

  /** Short replies to the last data answer that need no new reading. */
  async function onLastAnswer(): Promise<Draftless | undefined> {
    if (before?.act !== "data" || !lastDraft?.filters.variable?.length) return undefined;
    const t = text.toLowerCase();
    const again = async (ask: Ask, simple = false) => {
      const rows = await api.rows(lastDraft.filters);
      const plan = buildPlan({ ...lastDraft, years: [] }, rows);
      return dataReply({ kind: "found", draft: lastDraft, plan, assumed: lastDraft.assumed ?? [], notices: [], notes: [], alternatives: {} }, { ...before, years: lastDraft.years }, ask, { simple });
    };
    const short = t.split(/\s+/).length <= 14;
    if (short && /\b(simple|simpler|simply|plain(er)? (english|words)|in short|eli5|dumb it down|too complicated|up or down|don'?t understand|tl;?dr)\b/.test(t)) return again("trend", true);
    if (short && /\b(are you sure|really\?|sure about|double[- ]check|is (this|that|it) (right|correct|true))\b/.test(t)) {
      const reply = await again("agreement");
      const study = studyByCode(lastDraft.filters.workspace_code?.[0]);
      return { ...reply, headline: `The numbers are the study's published results; I calculate from them and do not estimate.`, text: `${reply.headline} They are model results, so read them as what follows from the assumptions, not as a forecast${study ? " [1]" : ""}.` };
    }
    if (short && /\b(how|do|does|why)\b.*\b(models?|they)\b.*\b(agree|disagree|differ|spread|far apart)\b/.test(t)) return again("agreement");
    if (short && /\b(download|csv|excel|export|spreadsheet)\b/.test(t)) {
      const reply = await again("trend");
      return { ...reply, headline: "The Download button under this answer saves these numbers as a CSV file.", text: "To change the selection first, open it in the Studio. Every study also has its own data page with a download." };
    }
    return undefined;
  }

  async function respond(): Promise<Draftless> {
    if (!("text" in input)) return { kind: "answer", headline: "Those choices belong to an earlier version of this chat.", text: "Type your question, or pick one of these.", followups: smallTalk("hello")!.followups };
    if (/^(cancel|stop|reset|start over|new chat|clear)[.!]?$/i.test(text)) {
      conversation.last = undefined;
      conversation.draft = undefined;
      return { kind: "help", headline: "Done, we start fresh.", text: "What would you like to know?", followups: smallTalk("hello")!.followups };
    }
    const talk = smallTalk(text, { study: studyByCode(here.study)?.title, model: here.model ? modelSheet(here.model)?.name : undefined, chart: Boolean(chart) });
    if (talk) return talk;
    const onChart = await aboutChart();
    if (onChart) return onChart;
    const onLast = await onLastAnswer();
    if (onLast) return onLast;
    const faq = matchFaq(text);
    if (faq) return fromFaq(faq.faq);

    status("Reading your question");
    const context: Request | undefined = before ?? (chart ? { act: "data", ask: "trend", topic: variableName(chart.filters.variable?.[0] ?? ""), places: (chart.filters.region ?? []).slice(0, 2).map((r) => regionName(r) ?? r), models: [], scenarios: [], years: [], by: "rules", confidence: 1 } : undefined);
    const request = await understand(text, context, tools.write, trace);
    switch (request.act) {
      case "data":
        return data(request);
      case "study":
        return aboutStudy(request);
      case "studies":
        return listStudies(request);
      case "model":
        return aboutModels(request);
      case "tool":
        return namedApps(text).length || !curatedPage(text) ? findTools(request) : (openPage(request) ?? findTools(request));
      case "page":
        return openPage(request) ?? (namedApps(text).length ? findTools(request) : platform(request));
      case "platform":
        return platform(request);
      case "chat":
        return smallTalk(request.topic) ?? smallTalk("hello")!;
      case "off":
        return smallTalk("off topic")!;
      default:
        return explain(request);
    }
  }

  let answer: Draftless;
  try {
    answer = await respond();
  } catch (error) {
    const known = error instanceof Error && !error.message.startsWith("[") && !/fetch|JSON|undefined|null/i.test(error.message);
    trace.push({ subject: "error", question: "Something failed while answering.", options: [], probabilities: {}, ms: 0, source: "policy", outcome: "error", reason: error instanceof Error ? error.message : String(error) });
    answer = {
      kind: "error",
      headline: "The results service did not answer properly.",
      text: known ? (error as Error).message : "Nothing is lost: send the question again in a moment. I can still answer questions about studies, models and tools.",
      followups: [say("Try again", raw), say("Which studies are there?"), say("Which models are on IAM PARIS?")],
    };
  }
  const followups = answer.followups?.filter((f, i, all) => f.text.toLowerCase() !== text.toLowerCase() && all.findIndex((g) => g.text === f.text) === i).slice(0, 4);
  const blocks = answer.blocks?.filter((b: Block) => !("items" in b) || b.items.length) ?? [];
  conversation.pending = undefined;
  return { ...answer, followups, blocks, title: answer.title ?? answer.headline, trace, ms: Math.round(performance.now() - started) };
}
export { regionLabel };
