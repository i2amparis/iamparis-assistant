import { apps, namedApps, searchApps, type App } from "../tools/apps.ts";
import { modelIndex, searchKnowledge, type Passage } from "./knowledge.ts";
import { sentencesOf } from "./sentences.ts";
import { modelsNamed } from "./understand.ts";

/**
 * What a question is about when it names a tool or leans on the tool or model just described, and
 * whether a yes or no can stand. Rules only, so that they can be tested without a model.
 */
const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}.]+/gu) ?? [];
const stem = (word: string) => (word.length > 4 ? word.replace(/s$/, "").slice(0, 6) : word);
const TOOL_NOUN =
  /\b(maps?|trackers?|explorers?|dashboards?|portals?|index|atlas|databases?|tools?|apps?|calculators?|simulators?)\b/i;

/** "What is", "tell me about", "open": the tool itself is asked for, not one thing about it. */
const INTRODUCE =
  /^(?:please |can you |could you )*(?:what(?:'s| is| are)|what does|what can|tell me (?:more )?about|describe|explain|open|show me|go to|take me to|where (?:is|can i find)|i (?:want|need)(?: to (?:see|open|use))?)\s+(?:the |a |an )?(.+?)(?:\s+(?:do|show|about|for|tool|app|website|site|please))*$/i;
const ASKS =
  /^(?:please |and |so )*(?:what|who|whose|tell|describe|explain|open|show|go to|take me|where|how|which|is|are|does|do|can|could|did|i (?:want|need))\b/i;

/** The one tool a question names, by its name or nearly so; `whole` when nothing else is asked. */
export function toolNamed(text: string): { app: App; whole: boolean } | undefined {
  const t = text.replace(/[?!.\s]+$/, "").trim();
  if (!ASKS.test(t)) return undefined;
  const named = namedApps(t).filter(({ phrase }) => !/^[A-Z]{2,4}$/.test(phrase));
  const asked = INTRODUCE.exec(t)?.[1];
  if (named.length === 1) {
    const [{ app, phrase }] = named;
    // "How does MUSE compare with ...": a model named beside it is what the question is about.
    const at = t.toLowerCase().indexOf(phrase.toLowerCase());
    const rest = at >= 0 ? `${t.slice(0, at)} ${t.slice(at + phrase.length)}` : "";
    if (modelsNamed(rest).length) return undefined;
    const extra = asked ? wordsOf(asked).length - wordsOf(phrase).length : 9;
    return { app, whole: extra <= 1 };
  }
  if (named.length || !asked || modelsNamed(asked).length) return undefined;
  // Nearly its name: every word is in the title, and one of them is a name or the kind of tool.
  const words = wordsOf(asked).filter((w) => !/^(the|a|an|of|and|for|on|tool|app)$/.test(w));
  if (words.length < 2 || !(TOOL_NOUN.test(asked) || /\b[A-Z]{2,}|\b[A-Z]+\d/.test(asked)))
    return undefined;
  const fits = apps
    .map((app) => ({ app, title: wordsOf(app.title).map(stem) }))
    .filter(({ title }) =>
      words.every((w) => title.includes(stem(w)) || (w === "map" && title.includes("atlas"))),
    )
    .filter(({ title }) => words.length >= title.length * 0.5)
    .sort((a, b) => a.title.length - b.title.length);
  return fits.length ? { app: fits[0].app, whole: true } : undefined;
}

/** Words of a wish that say what a tool does for you, not what it is about. */
const SERVICE =
  /\b(which|what|where|can|could|that|who|have|has|having|i|me|my|we|our|see|find|follow\w*|track|tracks|tracking|shows?|showing|compares?|comparing|measures?|monitors?|gives?|lets?|helps?|look(ing|s)?( up| at)?|check|on a map)\b/gi;
const SAME: [RegExp, string][] = [
  [/\bdeforest\w*/gi, "forest"],
  [/\bsun\w*\b/gi, "solar"],
  [/\bwindy\b/gi, "wind"],
  [/\bfarm\w*\b/gi, "agriculture"],
];
/** A wish in the library's words: "tracks deforestation" looks for forests, not for trackers. */
export const libraryWords = (text: string) =>
  SAME.reduce((out, [from, to]) => out.replace(from, to), text.replace(SERVICE, " "))
    .replace(/\s+/g, " ")
    .trim();

/** A tool looked for by what it does; the subject to search the library for. */
export function toolWanted(text: string): string | undefined {
  const t = text.replace(/[?!.\s]+$/, "").trim();
  if (
    /\b(download|upload|my (results|data|charts?)|this (site|website)|iam ?paris|cite|save)\b/i.test(
      t,
    ) ||
    modelsNamed(t).length
  )
    return undefined;
  const wish =
    /^(?:which|what|is there|are there|do you have|have you got|i need|i want|i am looking for|i'm looking for|find me|any)\s+(?:an? |any |some |the )?(?:online |interactive |free )?(?:tools?|apps?|websites?|calculators?|simulators?|dashboards?)\s+(.+)$/i.exec(
      t,
    )?.[1];
  if (wish)
    return libraryWords(wish.replace(/^(is|are|does|do|to|for|about|on|with)\b/i, "")) || undefined;
  // "Where can I see which countries have emissions trading": only a tool whose title says it.
  const place = /^where (?:can|could|do) (?:i|we) (?:see|find|follow|check|look up)\s+(.+)$/i.exec(
    t,
  )?.[1];
  const topic = place && libraryWords(place.replace(/\bcountr\w+\b/gi, " "));
  if (!topic || wordsOf(topic).length < 2) return undefined;
  const [best] = searchApps(topic).hits;
  const title = best && wordsOf(best.app.title).map(stem);
  return title && wordsOf(topic).every((w) => title.includes(stem(w))) ? topic : undefined;
}

export type ToolStep = "open" | "same" | "countries" | "audience" | "more";
/** What a short follow-up asks of the tool just shown; undefined when it is about something else. */
export function toolStep(text: string): ToolStep | undefined {
  const t = text.replace(/[?!.\s]+$/, "").toLowerCase();
  if (
    /\b(another|others?|similar|which (one|is|of)|iam ?paris|you|your|this (site|website|platform))\b/.test(
      t,
    ) ||
    modelsNamed(text.replace(/\bopen\b/gi, "")).length
  )
    return undefined;
  if (
    /^(ok |and |so )*(how|where) (do|can) i (open|use|find|get|access|reach|start|try|go)( to| into)?( it| this| that| there)?$|^(open|use|launch) (it|this|that)$|^(what('s| is) )?(the )?(link|address|url)$/.test(
      t,
    )
  )
    return "open";
  if (/\bsame (data|numbers?|results?|scenarios?)\b/.test(t)) return "same";
  if (/^(which|what|how many) (countries|regions|places)\b/.test(t)) return "countries";
  if (/^(and )?(is|are) (it|this|that|they) (meant |made |also )?for\b/.test(t)) return "audience";
  if (/^who (runs|made|makes|built|owns|is behind|created|developed)\b/.test(t)) return "more";
  if (/\b(it|its|that|this)\b/.test(t) || /^do i need\b/.test(t)) return "more";
  return undefined;
}

/** "And wind?" after a tool: the same wish for another subject. */
export const toolInstead = (text: string) =>
  /^(?:and|what about|how about)\s+(?:for |on |about )?(?!(?:it|its|this|that|they|the)\b)([\p{L} -]{3,30}?)\W*$/iu.exec(
    text.trim(),
  )?.[1];

export type ModelStep = "limits" | "regions" | "users" | "covers";
/** What a follow-up asks of the model just described: its scope, never its numbers. */
export function modelStep(text: string): ModelStep | undefined {
  const t = text.replace(/[?!.\s]+$/, "").toLowerCase();
  const leans =
    /\b(it|its|the model|this model|they)\b/.test(t) ||
    /^(which|what|how many) (regions?|countries|sectors?|industries|vehicles?|gases|technologies)\b.{0,12}$/.test(
      t,
    );
  if (
    !leans ||
    modelsNamed(text).length ||
    /\b(study|studies|emissions? (in|under|by)|show|chart|results?|open|free|licen[cs]e|code|differ\w*|compare\w*)\b|\b(19|20)\d\d\b/.test(
      t,
    )
  )
    return undefined;
  if (
    /\b(limit\w*|weak\w*|drawbacks?|shortcomings?|lacks?|missing|cannot|can't|can not|not (cover|do|include|able|model|handle)|leave out)\b/.test(
      t,
    )
  )
    return "limits";
  if (/\b(which|what|how many) (regions?|countries)\b/.test(t)) return "regions";
  if (/^who (would|should|might|could) (use|need)|^who uses\b|^who is it for$/.test(t))
    return "users";
  if (
    /\b(cover|covers|include|includes|represent|represents|model|handle|handles|consider|considers|look at|calculate|simulate|do|does|have)\b/.test(
      t,
    ) &&
    /^(and |so )*(does|do|can|which|what|is)\b/.test(t) &&
    !/^(what (is|does) it( do)?|what can it (do|tell)|can it tell)\b/.test(t)
  )
    return "covers";
  return undefined;
}

const FILLER = new Set(
  "does do it its the a an can could which what how many and also so cover covers include includes represent represents model models handle handles consider considers look looks at calculate simulate have has any for of in to with is are this that they energy emissions emission carbon measures measure policy policies use times time things".split(
    " ",
  ),
);
/** The words of a scope question that name the subject: "Does it cover land use?" gives "land". */
export const scopeWords = (text: string) =>
  wordsOf(
    text.replace(/\bjobs?\b/gi, "employment").replace(/\b(cars?|vehicles?|trucks?)\b/gi, "road"),
  ).filter((w) => w.length > 2 && !FILLER.has(w));

/** Everyday words for a subject, as the model pages and their coverage lists write them. */
const PLAIN: [RegExp, string][] = [
  [/\b(jobs?|unemployment|work(ers|force)|labou?r)\b/gi, "employment"],
  [/\b(farm(s|ing|ers?)|crops?|livestock)\b/gi, "agriculture"],
  [/\b(homes?|houses?|housing|households?)\b/gi, "buildings"],
  [/\b(cars?|trucks?|lorries|vehicles?)\b/gi, "road"],
  [/\b(planes?|flights?|flying)\b/gi, "aviation"],
  [/\b(ships?|boats?)\b/gi, "shipping"],
  [/\b(trains?|railways?)\b/gi, "rail"],
  [/\b(factories|factory|manufacturing)\b/gi, "industry"],
  [/\b(nature|wildlife|species)\b/gi, "biodiversity"],
];
/** The subject of "which model is good for studying jobs": "employment". */
export const modelSubject = (topic: string): string =>
  PLAIN.reduce((t, [from, to]) => t.replace(from, to), topic)
    .replace(
      /\b(good|best|better|right|suitable|useful|should|can|could|would|i|we|you|me|my|use|used|using|pick|choose|need|want|look(ing)?|at|for|to|on|of|in|a|an|with|and|about|stud(y|ying)|research(ing)?|analy[sz](e|ing)|simulat(e|ing)|knows?|most|more|much|good at|works?|say|tell)\b/gi,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
/** Words a model page uses for what is asked in other words, added to the search on that page. */
export const pageWords = (text: string): string =>
  [
    [/\bin time\b|\btime.?steps?\b|\b(yearly|hourly|annual)\b|\btime resolution\b|\bhow often\b/i, "annually yearly hourly periods time step"],
    [/\b(behav\w*|rational\w*|decide|decisions?|perfect foresight|myopic)\b/i, "behaviour decision choice foresight households companies"],
    [/\bhow (far|long)\b.*\b(run|go|look|future|ahead)|\btime horizon\b/i, "horizon period 2050 2100"],
  ]
    .flatMap(([asked, words]) => ((asked as RegExp).test(text) ? [words as string] : []))
    .join(" ");

/** "Its text does not say how much": a passage that states that there is no answer in it. */
const UNSTATED = /\b(?:does|do) not (?:say|state)\b/i;
/**
 * A yes-or-no question whose best passage says that the study states no result: the answer is
 * that, never a yes. Only for the sentences of data/faq.json, which say so on purpose.
 */
export function unstated(question: string, passages: Passage[]): Passage | undefined {
  const [first] = passages;
  const asks =
    /^(?:and |so |but )?(?:is|are|was|were|do|does|did|can|could|will|would|should|has|have)\b|\bdoes\b.*\bhelp\b/i.test(
      question.trim(),
    );
  return asks && first?.id.includes(":checked-") && UNSTATED.test(first.text) ? first : undefined;
}
/** Whether a yes or no rests on a passage about the thing asked: most of its words are there. */
export function yesHolds(question: string, headline: string, passages: Passage[]): boolean {
  if (!/^(yes|no)\b/i.test(headline)) return true;
  const said = new Set(
    passages
      .slice(0, 3)
      .flatMap((p) => wordsOf(`${p.title} ${p.heading ?? ""} ${p.text}`).map(stem)),
  );
  const asked = wordsOf(question).filter(
    (w) =>
      w.length > 4 &&
      !/^(would|could|should|there|their|these|those|about|which|really|still|people|countries)$/.test(
        w,
      ),
  );
  return asked.length < 3 || asked.filter((w) => said.has(stem(w))).length / asked.length >= 0.5;
}

/** The words that a list of subjects knows: "steel" may be one, "you got" never is. */
export function subjectWords(words: string[], subjects: string[]): string[] {
  const known = new Set(
    subjects
      .flatMap((s) => wordsOf(s))
      .filter((w) => w.length > 3 || /^(co2|gdp|gas|voc)$/.test(w))
      .map((w) => w.slice(0, 6)),
  );
  const generic =
    /^(model\w*|other|with|from|full|high|different|results?|measures?|same|family|modified|used)$/;
  return words.filter((w) => !generic.test(w) && known.has(w.slice(0, 6)));
}

/** A group from the library's list of audiences, as a word for people: "Academic" is academics. */
export const audienceName = (audience: string) =>
  ({
    Academic: "academics",
    Corporate: "companies",
    "Advocacy Organizations/NGOs": "NGOs",
    "General Public": "the general public",
    "Media/journalists": "journalists",
  })[audience] ?? audience.toLowerCase();

/** The sentence that says a study's page states no result, if it has one. */
export const unstatedResult = (study: string): Passage | undefined =>
  searchKnowledge("results findings text state", { limit: 12, study })
    .map((h) => h.passage)
    .filter((p) => p.id.includes(":checked-") && UNSTATED.test(p.text))
    .sort(
      (a, b) => Number(b.id.endsWith("checked-results")) - Number(a.id.endsWith("checked-results")),
    )[0];

const flat = (text: string) =>
  ` ${text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()} `;
/** Models written with a full name of several words, and the text without those names. */
export function fullModels(text: string): { models: { id: string; name: string }[]; rest: string } {
  const models: { id: string; name: string }[] = [];
  let rest = text;
  const several = modelIndex()
    .filter((m) => flat(m.name).trim().includes(" "))
    .sort((a, b) => b.name.length - a.name.length);
  for (const m of several) {
    if (!flat(rest).includes(flat(m.name))) continue;
    const words = flat(m.name).trim().split(" ");
    models.push({ id: m.id, name: m.name });
    rest = rest.replace(new RegExp(words.join("[^\\p{L}\\p{N}]+"), "iu"), " ");
  }
  return { models, rest };
}

/** The project a text names, as the model pages spell it: "ENTICE" has models but no study yet. */
export const projectNamed = (text: string): string | undefined =>
  [...new Set(modelIndex().flatMap((m) => m.projects))].find((p) => flat(text).includes(flat(p)));

/** Well-known models that visitors ask for. Whether the site has one is looked up, not assumed. */
const WELL_KNOWN =
  /(?<!\b(?:error|this|an) )\b(MESSAGE(?:ix)?(?:-GLOBIOM)?|IMAGE|WITCH|REMIND(?:-MAgPIE)?|PRIMES|GLOBIOM|MAgPIE|COFFEE|EPPA|POLES|IMACLIM|FaIR|MAGICC|LEAP|DNE21\+?|PyPSA(?:-Eur)?|GAINS|CAPRI|GTAP|LUT-ESTM)(?![\w-])/;
const inText = (name: string, text: string) =>
  new RegExp(`(?<![\\w-])${name.replace(/[^\w]/g, "\\$&")}(?![\\w])`).test(text);
/** Everyday words are model names only in capitals, or right before the word "model". */
function wellKnown(text: string): string | undefined {
  const exact = text === text.toUpperCase() && /\s/.test(text.trim()) ? undefined : WELL_KNOWN.exec(text)?.[1];
  if (exact) return exact;
  const before = /\b([\w-]+) model\b/i.exec(text)?.[1].toUpperCase();
  return before && WELL_KNOWN.test(before) ? before : undefined;
}
/**
 * A model, study or project named that the site does not have, with the site's models that speak of
 * it or are spelled like it.
 */
export function missingName(text: string): { name: string; what: string; near: { id: string; name: string; why: "mentions" | "spelling" }[] } | undefined {
  const known = wellKnown(text);
  const other = /\b([A-Z][\w-]*[A-Z\d][\w-]*) (model|study|project)\b/.exec(text);
  const name = known ?? other?.[1];
  if (!name) return undefined;
  const models = modelIndex();
  // "REMIND" is not REMIND-MFA, but NEMESIS is NEMESIS 5.0 and AIM is AIM/Enduse.
  const first = (m: { name: string }) => m.name.split(/[\s_/]/)[0].toLowerCase();
  const low = name.toLowerCase();
  if (models.some((m) => first(m) === low || flat(text).includes(flat(m.name)))) return undefined;
  if (low !== "remind" && models.some((m) => first(m).split("-")[0] === low)) return undefined;
  const speaking = searchKnowledge(name, { limit: 40 }).filter((h) => inText(name, `${h.passage.title} ${h.passage.text}`));
  // A name that is not a known model's is only missing when no page has it at all.
  if (!known && (speaking.length || projectNamed(name) || modelsNamed(name).length)) return undefined;
  const mentions = speaking
    .filter((h) => h.passage.model && !/references/.test(h.passage.id))
    .map((h) => h.passage.model!);
  const spelled = models.filter((m) => low.length >= 6 && first(m).slice(0, 6) === low.slice(0, 6)).map((m) => m.id);
  const near = [...new Set([...mentions, ...spelled])].flatMap((id) => {
    const m = models.find((x) => x.id === id);
    return m ? [{ id, name: m.name, why: mentions.includes(id) ? ("mentions" as const) : ("spelling" as const) }] : [];
  });
  return { name, what: known ? "model" : other![2], near: near.slice(0, 3) };
}

/** What a question asks about, beyond places, years, amounts and the words of asking. */
const ASKING =
  /^(how|much|many|what|which|will|would|does|do|did|is|are|was|were|can|could|should|the|and|for|from|with|when|where|than|that|this|there|their|have|has|been|being|by|to|in|on|of|at|if|all|its|it|we|our|need|needs|going|get|reach|be|year|years|share|total|level|levels|amount|number|numbers|results?|future|expected|projected|change|changes?|increase|decrease|grow|growth|fall|falls|rise|high|higher|low|lower|more|less|most|use|uses|used|using|show|tell|give|about|until|over|per|emit|emits|produce|produces|come|comes|countries|country|world|global\w*|europe\w*|protect|make|makes|say|says|happens?|under|today|already|fast|far|big|mean|\d+)$/;
export const askedWords = (text: string): string[] => [
  ...new Set((text.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).filter((w) => w.length > 2 && !ASKING.test(w))),
];
/** "green" is not "greenhouse", but "pledges" is "pledged". */
const has = (word: string, text: string) =>
  wordsOf(text.replace(/[|_]/g, " ")).some((w) => (word.length > 5 ? w.startsWith(word.slice(0, 5)) : w.replace(/s$/, "") === word.replace(/s$/, "")));
/** The words of the question that a chart's variable, place, scenarios and study do not have. */
export const uncovered = (text: string, shown: string): string[] => askedWords(text).filter((w) => !has(w, shown));

/** Words that nearly every page of this site has, and words of asking: sharing one says nothing. */
const COMMON =
  /^(take|takes|taking|stop|stops|keep|keeps|help|helps|work|works|look|looks|want|good|best|better|worst|important|problem|hard|easy|possible|really|actually|alone|only|also|into|out|off|between|after|before|other|others|some|any|every|main|thing|things|people|way|ways|there|they|them|these|those|who|whom|whose|why|you|your|get|gets|give|gives|put|set|lead|leads|find|finds|found|study|studies|model|models|modelling|scenario|scenarios|pathway|pathways|page|site|iam|paris|climate|energy|carbon|co2|emission|emissions|ghg|greenhouse|gases|policy|policies|action|actions|measure|measures|economy|current|currently|new|biggest|largest|small|case|cases|effect|effects|impact|impacts|part|role|like|just|still|ever|not|but|according|based|expensive|cheap|cheaper|cost|costs|money|cut|cuts|cutting|reduce|reduces|raise|drop|drops|block|blocks|compare|compared|demand|supply|production|consumption|transition|clean|cleaner|green|sustainable|worldwide|net|zero|neutral|needed|necessary|enough|union|states|kingdom)$/;
const SAME_SUBJECT: [RegExp, string][] = [
  [/^(home|house|household|housing|residential|dwelling|building)s?$/, "building"],
  [/^(car|vehicle|truck|lorrie|lorry)s?$/, "vehicle"],
  [/^(job|employment|unemployment|worker|labour)s?$/, "employment"],
  [/^(farm|farming|farmer|agriculture|agricultural|crop)s?$/, "agriculture"],
  [/^steel\w*$/, "steel"],
  [/^electrif\w*$/, "electrification"],
  [/^(sun|solar|photovoltaic|pv)$/, "solar"],
];
const subjectStem = (word: string) => {
  const w = word.toLowerCase();
  return SAME_SUBJECT.find(([form]) => form.test(w))?.[1] ?? (/^electric/.test(w) ? "electricity" : w.length > 5 ? w.slice(0, 5) : w.replace(/s$/, ""));
};
/** What a question is about: its words without places, amounts, words of asking and words of every page. */
export const subjectOf = (text: string): string[] => askedWords(text.replace(/\bgreenhouse[- ]gas(es)?\b/gi, " ")).filter((w) => !COMMON.test(w));
/**
 * Whether a page or a chart has at least one subject word of the question. A question without any,
 * such as "how do emissions change", is not held against it.
 */
export const sharesSubject = (question: string, shown: string, places: string[] = []): boolean => subjectShare(question, shown, places) > 0;
/** The part of the question's subject words that a page or a chart has; all of them when it has none. */
export function subjectShare(question: string, shown: string, places: string[] = []): number {
  const own = new Set(places.flatMap(wordsOf));
  const asked = subjectOf(question).filter((w) => !own.has(w));
  if (!asked.length) return 1;
  const there = new Set((shown.toLowerCase().match(/[\p{L}\d]+/gu) ?? []).map(subjectStem));
  return asked.filter((w) => there.has(subjectStem(w))).length / asked.length;
}

/** How long or how fine a model runs, or which places it has: its page has a part for each. */
export type PageFact = "steps" | "horizon" | "regions";
export function factAsked(text: string): PageFact | undefined {
  if (/\btime.?(steps?|slices?|periods?|resolution|intervals?)\b|\b(detailed|fine|granular)\b.*\bin time\b|\btemporal\b|\bhourly\b/i.test(text)) return "steps";
  if (/\btime horizon\b|\bhow (far|long)\b.*\b(run|runs|go|goes|look|looks|future|ahead)\b/i.test(text)) return "horizon";
  if (/\b(which|what|how many) (world )?(regions?|countries)\b(?!.*\b(highest|lowest|most|least|emit\w*|used|applied)\b)|\b(geograph\w*|spatial) (coverage|resolution|detail|scope)\b/i.test(text)) return "regions";
  return undefined;
}
const STEP =
  /\b(\d+|one|two|five|ten)[- ]year(ly)? (time[- ]?)?(steps?|periods?|intervals?)\b|\b(hour|minute)(ly|s)?\b.{0,20}\b(steps?|resolution|basis|bases|simulation|intervals?|periods?|time)\b|\bhourly\b|\btime[- ]?slices\b|\bannually\b|\byear[- ]by[- ]year\b|\b(annual|yearly) (time[- ]?)?(steps?|basis|resolution|intervals?)\b|\btime[- ]?steps?\b.{0,40}\d/i;
const HORIZON = /\b(horizon|until|up to|through|to|by)\b.{0,40}\b(20[3-9]\d|2[1-3]\d\d)\b/i;
const REGIONS = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)\b(?! years?\b)(?: [\w-]+){0,3} (regions|countries|member states)\b/i;
/** The sentences on a model's page that give its time steps, its horizon or its regions, best part of the page first. */
export function pageFact(model: string, fact: PageFact): { text: string; passage: Passage } | undefined {
  const form = fact === "steps" ? STEP : fact === "horizon" ? HORIZON : REGIONS;
  const part = fact === "regions" ? /geograph|region/i : /time|horizon|temporal/i;
  return searchKnowledge(fact === "regions" ? "regions countries geographic coverage" : "time periods steps horizon year annual hourly resolution", { limit: 60, model })
    .map((h) => h.passage)
    .filter((p) => !/publication|use-case|reference|polic|sustainable|calibration|socio|driver/.test(p.id))
    .flatMap((p) => {
      const lines = sentencesOf(p.text.replace(/\s+/g, " ").trim());
      const at = lines.findIndex((l) => form.test(l) && l.length < 420 && !/\((Time|Space)\)/.test(l));
      if (at < 0) return [];
      const more = lines[at + 1] && form.test(lines[at + 1]) ? ` ${lines[at + 1]}` : "";
      const own = part.test(p.heading ?? "") ? 4 : 0;
      return [{ text: lines[at] + more, passage: p, score: own + (/\d|hourly|annually/i.test(lines[at]) ? 2 : 0) + (part.test(lines[at]) ? 1 : 0) }];
    })
    .sort((a, b) => b.score - a.score)[0];
}
