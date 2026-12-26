import type { Focus, Reply } from "../shared/types.ts";
import type { Verdict } from "./agent/types.ts";
import { missed } from "./focus.ts";
import { modelLabel, regionLabel, scenarioName, variableName } from "./names.ts";
import { isForeign, modelsNamed, placesIn, unknownPlace } from "./understand.ts";
import { candidatePaths } from "./variables.ts";

/**
 * Whether a reply is about the question it answers, by rules and without a model. Typed things are
 * compared (places, years, models, scenarios, quantities, the kind of question), never left-over
 * words: a check of those objects to two thirds of the good replies with numbers. What cannot be
 * told is no objection, because stopping a good reply costs more than letting a nearby one pass.
 * evals/conversations/judge-check.mts measures it on replies that were judged by reading.
 */
type Shown = {
  /** All that a reader sees, and the names behind the numbers. */
  all: string;
  /** Headline and text only. */
  said: string;
  /** What the numbers are of; empty for a written answer. */
  regions: string[];
  numbers: boolean;
};

/** "EU" is not "eu" in "neutral": whole words only, with accents and the lower dot of CO₂ made plain. */
const plain = (s: string) => s.replace(/₂/g, "2").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const sort = (r: string) => (/^(the )?(world|global)/i.test(r) ? "World" : /^(the )?(eu|eu ?2[78]|europe|european union)$/i.test(r) ? "EU" : r.replace(/^the /i, ""));

function shownBy(reply: Omit<Reply, "trace">): Shown {
  const filters = reply.filters ?? reply.plan?.filters ?? {};
  const regions = [...new Set((filters.region ?? []).map((r) => sort(regionLabel(r))))];
  const blocks = (reply.blocks ?? []).flatMap((b) =>
    b.type === "cards" ? b.items.flatMap((c) => [c.title, c.summary, c.reason, ...(c.meta ?? [])])
    : b.type === "list" ? [b.title, ...b.items]
    : b.type === "table" ? [b.title, b.caption, ...b.columns.map((c) => c.label), ...b.rows.flat()]
    : b.type === "stats" ? b.items.flatMap((s) => [s.label, s.value, s.detail])
    : [b.title, b.unit, b.caption, ...b.series.flatMap((s) => [s.label, s.group])],
  );
  const said = `${reply.headline ?? ""} ${reply.text}`;
  const all = [
    said, ...blocks, ...(reply.notes ?? []), ...(reply.sources ?? []).map((s) => s.title), ...(reply.scope ?? []).flatMap((c) => [c.value, ...(c.exact ?? [])]),
    ...regions, ...(filters.variable ?? []).flatMap((v) => [variableName(v), v.replace(/\|/g, " ")]), ...(filters.modelName ?? []).flatMap((m) => [m, modelLabel(m)]), ...(filters.scenario ?? []).flatMap((s) => [s, scenarioName(s)]),
    ...(reply.studies ?? []).flatMap((s) => [s.title, s.summary]), ...(reply.apps ?? []).flatMap((a) => [a.title, a.summary]),
  ];
  return { all: plain(all.filter(Boolean).join(" \n ")), said: plain(said), regions, numbers: Boolean(filters.variable?.length) };
}

/**
 * Subjects that are something else when the words for them are not there: [what a question says,
 * what a reply about it says, the name for a sentence].
 */
const SUBJECTS: [RegExp, RegExp, string][] = [
  [/\bsteel\b/i, /\b(steel|iron)/i, "steel"],
  [/\bcement\b/i, /\b(cement|clinker)/i, "cement"],
  [/\bclinker\b/i, /\bclinker/i, "clinker"],
  [/\bplastics?\b/i, /\b(plastic|packaging)/i, "plastics"],
  [/\bchemicals?\b|\bchemi\w+ industr\w+/i, /\bchem/i, "the chemical industry"],
  [/\bhydrogen\b/i, /\b(hydrogen|h2|electroly)/i, "hydrogen"],
  [/\bnuclear\b|\breactors?\b/i, /\b(nuclear|reactor)/i, "nuclear power"],
  [/\b(solar|photovoltaics?|pv)\b/i, /\b(solar|photovoltaic|pv|renewable|sun)/i, "solar power"],
  [/\bwind\b/i, /\b(wind|renewable)/i, "wind power"],
  [/\bcoal\b/i, /\b(coal|fossil)/i, "coal"],
  [/\b(?:natural )?gas(?! emissions?| target)(?<!greenhouse gas)\b/i, /\b(gas(?!es)|fossil|lng)/i, "gas"],
  [/\boil\b/i, /\b(oil|petrol\w*|fossil|liquids?)\b/i, "oil"],
  [/\bbiomass|bioenergy\b/i, /\b(bio|beccs|wood)/i, "biomass"],
  [/\b(jobs?|employment|unemployment|workers)\b/i, /\b(job|employ|unemploy|worker|labou?r)/i, "jobs"],
  [/\b(gdp|economic growth)\b/i, /\b(gdp|econom|growth|income|welfare)/i, "GDP"],
  [/\b(population)\b/i, /\b(population|people|inhabitants)/i, "population"],
  [/\b(temperature|warming|warmer|degrees)\b/i, /\b(temperature|warm|degree|°)/i, "temperature"],
  [/\b(farm\w*|agricultur\w+)\b/i, /\b(farm|agricult|livestock|cattle|cow|animal|food|crop|afolu|land)/i, "farming"],
  [/\b(livestock|cows?|cattle)\b/i, /\b(livestock|cattle|cow|animal|meat|diet|dairy|methane)/i, "livestock"],
  [/\b(forests?|deforestation|trees)\b/i, /\b(forest|tree|afforest|deforest|land)/i, "forests"],
  [/\b(meat|diets?)\b/i, /\b(meat|diet|food|vegetarian)/i, "food"],
  [/\b(buildings?|houses?|homes?|heating|heat pumps?)\b(?! blocks?)/i, /\b(build|hous|home|heat|residential|dwelling|commercial)/i, "buildings"],
  [/\b(transport|cars?|vehicles?|trucks?|freight|traffic)\b/i, /\b(transport|car|cars|vehicle|truck|freight|road|passenger|mobility|traffic|driv)/i, "transport"],
  [/\b(aviation|flights?|flying|planes?|shipping|ships)\b/i, /\b(aviation|flight|fly|plane|air|ship|marine|bunker|transport)/i, "flying and shipping"],
  [/\b(health|air pollution|air quality)\b/i, /\b(health|pollut|air|mortality|death|so2|nox|pm2|sulfur|black carbon)/i, "health and air pollution"],
  [/\b(biodiversity)\b/i, /\b(biodivers|species|nature|ecosystem)/i, "biodiversity"],
  [/\bwater\b/i, /\bwater/i, "water"],
  [/\b(carbon capture|ccs|capture)\b/i, /\b(captur|ccs|ccus|beccs|storage|sequest|remov)/i, "carbon capture"],
  [/\b(electric cars?|evs?|batter(?:y|ies))\b/i, /\b(electric|ev|evs|batter|storage)/i, "electric cars and batteries"],
  [/\bmethane\b/i, /\b(methane|ch4)/i, "methane"],
  [/\b(imports?|import dependen\w+)\b/i, /\b(import|depend|trade)/i, "imports"],
  [/\b(discount rates?)\b/i, /\bdiscount/i, "a discount rate"],
  [/\bsea[- ]levels?\b/i, /\bsea/i, "the sea level"],
  [/\b(tariffs?)\b/i, /\btariff/i, "a tariff"],
  [/\bets\b/i, /\bets\b|emissions trading/i, "the ETS"],
  [/\b(radiation|sunshine)\b|\bhow much sun\b/i, /\b(radiation|sunshine|irradia|solar atlas)/i, "sunshine"],
  [/\b(the|source|its) code\b|\brepository\b|\bgithub\b/i, /\b(code|repositor|github|gitlab|open[- ]source|zenodo)/i, "the code"],
  [/\b(overtakes?|surpass\w*)\b/i, /\b(overtak|surpass|pass(es|ed)?\b|exceed|larger|as large as|more than|ahead)/i, "when one passes the other"],
  [/\bgreen hydrogen\b/i, /\b(green|electroly|renewable)/i, "green hydrogen"],
  [/\b(covid\w*|pandemic)\b/i, /\b(covid|pandemic|recovery|lockdown)/i, "the COVID years"],
  [/\b(citizens?|prosumers?)\b/i, /\b(citizen|prosumer|household|people|communit)/i, "citizens"],
  [/\b(lesson plan|essay|presentation|slides)\b/i, /\b(lesson|essay|presentation|slides)/i, "writing that for you"],
  [/\b(licen[cs]es?)\b/i, /\b(licen[cs]|open|cc[- ]by|free|reuse|re-use)/i, "a licence"],
];
/** Measures: another quantity of the same subject is not an answer. */
const MEASURES: [RegExp, RegExp, string][] = [
  [/\b(shares?|percentage|proportion|fraction)\b|(%|\bper ?cent) of\b/i, /(%|per ?cent) (of|from|for)\b|\b(shares?|percentage|half|third|quarter|fraction|proportion|makes? up|accounts? for)\b/i, "a share"],
  [/\b(prices?|priced?)\b(?! relief)/i, /\b(pric|cost|expens|cheap|tariff)|[$€]/i, "a price"],
  [/\bcosts? (of|to|for)\b(?! capital)|\bhow much (does|do|did|would|will)\b.*\bcost\b/i, /\b(cost|pric|spend|spent|pay|paid|free|invest|cheap|expens|tariff|money)|[$€]/i, "a cost"],
  [/\bper (person|head|capita)\b|\beach person\b/i, /\bper (person|head|capita|inhabitant)/i, "a figure per person"],
  [/\b(installed )?capacity\b(?! (building|development))/i, /\b(capacit|[gm]w)\b/i, "capacity"],
  [/\binvest(ments?|ed|ing)\b/i, /\b(invest|spend|spent|cost|capital|financ|money|fund)|[$€]/i, "investment"],
];
const SCENARIOS: [RegExp, RegExp, string][] = [
  [/\b(current|existing) polic(y|ies)\b/i, /\b(current|existing|implemented|legislated|adopted|baseline|reference)\b|\bCP\b|CurPol/i, "current policies"],
  [/\b(ndcs?|pledges?)\b/i, /\b(ndcs?|pledge[sd]?|nationally determined|promise)|NDC/i, "national pledges (NDCs)"],
  [/\bfit[- ]for[- ]55\b/i, /\bfit[- ]?for[- ]?55|\bff55/i, "Fit for 55"],
];

const REASONS = /\bcaus\w+|\b(because|since(?! 20\d\d)|due to|driven|drives?|driver|reason|caused?|causes|therefore|thanks to|comes? from|result(s|ing)? (of|from|in)|leads? to|led to|owing|explain\w*|as (the|they|it|demand|more)|so that|which (means|makes)|depends? on|assum\w+|differ\w* in|through|makes?|mak(e|ing)|forc\w+|needs?|allow\w*|by (\w+ing))\b/i;
const YEAR = /\b(?:19|20|21)\d\d\b/g;

/** What a question says it does not want: "without Germany", "not 2050". */
const unwanted = (text: string) => text.replace(/\b(?:drop|without|leave out|remove|except(?: for)?|exclud(?:e|ing)|not|pas|instead of|rather than|other than|besides|apart from)\b[^,.;?]*/gi, " ");

function missing(question: string, reply: Omit<Reply, "trace">, focus: Focus | undefined): string[] {
  const shown = shownBy(reply);
  const asked = plain(unwanted(question));
  const out: string[] = [];
  const needs = (list: [RegExp, RegExp, string][]) => {
    for (const [said, there, name] of list) if (said.test(asked) && !there.test(shown.all)) out.push(name);
  };

  /* Places. */
  const foreign = isForeign(question);
  const words = asked.split(/\s+/).length;
  const leans = /\b(it|its|that|this|there|they|them|their|these|those|same|the (study|project|model|tool))\b/i.test(asked.replace(/\b(is|are|was|were) there\b|\bthere (is|are)\b|\bso that\b/gi, " ").replace(/\bthe (first|second|third|fourth|last|other) (one|study|model|tool)\b/gi, " "));
  const places = placesIn(asked).map(sort);
  const there = new Set([...shown.regions, ...placesIn(shown.all).map(sort)]);
  const ranks = /\b(countr\w+|nations?|who|where|which|highest|most|lowest|least|top|biggest|largest|regions?)\b/i.test(asked);
  for (const p of new Set(places)) {
    if (there.has(p) || shown.all.toLowerCase().includes(p.toLowerCase())) continue;
    if (p === "World" && (!shown.numbers || ranks || shown.regions.length > 2)) continue;
    if (p === "EU" && (!shown.numbers || ranks || /\beurop/i.test(shown.all))) continue;
    out.push(p === "World" ? "the world" : p === "EU" ? "the EU" : p);
  }
  const unknown = places.length || foreign ? undefined : unknownPlace(asked);
  if (unknown && !/(ish|ian|ean|ese|ch)$/.test(unknown) && shown.numbers && !shown.all.toLowerCase().includes(unknown.toLowerCase())) out.push(unknown);
  if (shown.numbers && shown.regions.length === 1 && /\bneighbou?rs?\b|\bneighbou?ring\b/i.test(asked)) out.push("its neighbours");
  if (shown.numbers && focus?.kind === "data" && focus.places?.length && leans && !ranks) {
    const held = focus.places.map(sort);
    const absent = held.filter((p) => !there.has(p) && !out.includes(p));
    // "Compared with Italy" and "the same" keep every place; otherwise one of them is enough.
    const all = held.length < 5 && (/\bsame\b/i.test(asked) || (places.length > 0 && /\b(compar\w+|versus|vs|against|than)\b/i.test(asked)));
    if (absent.length && (all || (!places.length && absent.length === held.length))) out.push(...absent.slice(0, 3));
  }

  /* Years: of numbers, and only a year that is nowhere in what is said. */
  if (shown.numbers) {
    const covered = new Set([...(reply.years ?? []), ...(shown.all.match(YEAR) ?? [])]);
    for (const y of new Set(asked.match(YEAR) ?? [])) if (!covered.has(y)) out.push(y);
  }
  /* Models and scenarios. */
  for (const m of modelsNamed(asked)) if (m.toLowerCase() !== "open" && !shown.all.toLowerCase().includes(m.toLowerCase())) out.push(m);
  needs(SCENARIOS);
  needs(MEASURES);
  needs(SUBJECTS);
  // A target is a level set by policy; "net zero by 2030" is another one.
  if (/\btargets?\b/i.test(asked) && !/\bnet[- ]zero|neutral|long[- ]term/i.test(asked) && /\bnet[- ]zero\b/i.test(reply.headline ?? "")) out.push("the target itself");

  /* What the talk is about: a short question that names nothing else is about the subject held. */
  const other = /\b(other|others|another|else|similar|newer|more like|different|instead|any|which stud\w+|what stud\w+)\b/i.test(asked);
  const low = shown.all.toLowerCase();
  if (focus && (leans || words <= 5) && !other && !foreign) {
    if (leans && !places.length && !candidatePaths(asked).length && ["study", "project", "tool", "model"].includes(focus.kind) && focus.id) {
      const name = plain(focus.title).toLowerCase();
      const own = focus.kind === "study" && reply.filters?.workspace_code?.includes(focus.id);
      const linked = [...(reply.sources ?? []), ...(reply.blocks ?? []).flatMap((b) => (b.type === "cards" ? b.items : []))].some((s) => focus.path && s.path?.startsWith(focus.path.replace(/\/policy_questions$/, "")));
      const short = focus.kind === "study" ? name : name.split(/[\s(–:]/)[0];
      // Only against a reply that shows where it comes from: another study, model or tool.
      const elsewhere = (reply.sources ?? []).some((s) => ["study", "model", "tool", "project"].includes(s.kind)) || shown.numbers;
      if (!own && !linked && !low.includes(short) && elsewhere) out.push(focus.kind === "study" ? `the study “${focus.title}”` : focus.title);
    }
    if (focus.kind === "data" && focus.topic && !focus.topic.includes(", ") && shown.numbers && !candidatePaths(asked).length) {
      const stems = (t: string) => (plain(t).toLowerCase().match(/[a-z\d]{3,}/g) ?? []).filter((w) => !/^(the|from|and|for|use|energy|electricity|emissions|co2|greenhouse|gas|gases|kyoto|generation|other|than|total|final|primary)$/.test(w)).map((w) => w.slice(0, 5));
      const variables = stems((reply.filters?.variable ?? []).map((v) => `${variableName(v)} ${v}`).join(" "));
      const wanted = stems(focus.topic);
      if (wanted.length && !wanted.some((w) => variables.includes(w))) out.push(focus.topic);
    }
  }

  /* The kind of question. */
  const has = (type: string) => reply.blocks?.some((b) => b.type === type);
  if (/\bwhy\b|\bhow come\b|\bwhat (drives|causes|explains)\b|\breasons? (for|why|behind)\b|\b(pourquoi|warum|perche)\b/i.test(asked) && !/\bwhy (not|should i)\b/i.test(asked) && !REASONS.test(shown.said)) out.push("a reason why");
  if (/\bwho (can|do|should|could) (i|we) (ask|talk|write|contact|speak|call)\b/i.test(asked) && !/\b(contact|write to|team|e-?mail|phone)\b|@/i.test(shown.said)) out.push("whom to ask");
  if (/\bwho (made|makes|developed|develops|built|runs|created|owns|maintains) (it|this|that|them|the (first|second|model|tool))\b/i.test(asked) && !/\b(develop|built|made|created|run|maintain|provid|publish)\w* by\b|\b(develop|creat|maintain|design|built|runs|made)\w*\b|\b(universit|institut|team|centre|center|ltd|agency)/i.test(shown.said)) out.push("who made it");
  if (/\b(in|as|into) (a )?table\b|\b(show|make|give)\b.{0,20}\btable\b|^\W*table\b/i.test(asked) && !has("table") && !/\btable\b/i.test(shown.said)) out.push("a table");
  if (/\b(show|make|give|draw|plot)\b.{0,20}\b(chart|graph|plot)\b/i.test(asked) && !has("chart") && !reply.actions?.length) out.push("a chart");
  if (/\bis there (a|an|any) (\w+ )?map\b|\bmap (that|which|of|with|showing)\b/i.test(asked) && !/\bmap/i.test(shown.all)) out.push("a map");
  if (/\b(e-?mail|send) (me|it|this|us)\b|\bby e-?mail\b/i.test(asked) && !/\b(e-?mail|send|share|link)/i.test(shown.said)) out.push("sending it by email");
  if (shown.numbers && /^\W*(and |so |but )*(when|which year|what year)\b|\bby when\b/i.test(asked) && !(reply.headline ?? "").match(YEAR) && !/\bno year\b/i.test(shown.said)) out.push("a year");
  if (shown.numbers && /\b(fall\w*|grow\w*|ris\w+|declin\w+)\b.{0,12}\b(fast\w*|quick\w*|most|least|slow\w*)\b/i.test(asked) && !/\b(fall|fell|grow|rise|rising|drop|fast|slow|declin|increas|decreas|down|up|cut|chang)/i.test(shown.said)) out.push("how fast it changes");
  return [...new Set(out)];
}

/**
 * The reply gives the old or the nearest numbers and says so. "There are no separate numbers for
 * households; this is the whole it belongs to" is not among them: readers took that as an answer.
 */
const UNSOLVED = /^I cannot work out “/;
const NEAREST = /(?:^|[.] )([^.]{2,60}?) (?:is|are) not published here, so this shows the closest/i;

export function judge(question: string, reply: Omit<Reply, "trace">, focus?: Focus): Verdict {
  if (missed(reply)) return { verdict: "none", missing: missing(question, reply, focus), reason: "The reply says that it has no answer." };
  // Thanks, a clarifying question and a page to open are not answers that can be beside the point.
  if (reply.kind === "help" || reply.kind === "navigation") return { verdict: "same", missing: [], reason: "Nothing was asked about." };
  const unsolved = UNSOLVED.test(reply.headline ?? "");
  const nearest = NEAREST.exec(reply.text)?.[1];
  const gone = [...new Set([...(nearest ? [nearest] : []), ...missing(question, reply, focus)])];
  if (unsolved && !gone.length) return { verdict: "nearby", missing: [], reason: "The reply says that it shows something else." };
  return gone.length ? { verdict: "nearby", missing: gone, reason: `Asked for and not shown: ${gone.join(", ")}.` } : { verdict: "same", missing: [], reason: "Nothing that was asked for is missing." };
}
