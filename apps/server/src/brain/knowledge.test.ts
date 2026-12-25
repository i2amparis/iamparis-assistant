import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  faqById,
  faqList,
  knowledgeTotals,
  matchFaq,
  modelIndex,
  modelSheet,
  searchKnowledge,
  studyBrief,
} from "./knowledge.ts";

const data = (name: string) =>
  JSON.parse(readFileSync(new URL(`../../../../data/${name}.json`, import.meta.url), "utf8"));
const knowledge = data("knowledge");
const studies: { code: string }[] = data("studies").studies;

/** A question and what one of the first three passages must be: its id or its path. */
const RETRIEVAL: [string, RegExp][] = [
  ["what did the EU net-zero study find?", /study:net-zero:/],
  ["how can Europe become climate neutral", /study:(net-zero|study-1|study-3|eu-headed)/],
  ["when should the EU phase out coal", /study:net-zero:/],
  ["how much warming do we get by 2100 with current policies", /study:(world-headed|post-glasgow)/],
  ["where are global emissions heading", /study:(world-headed|post-glasgow)/],
  ["do the glasgow pledges keep us under 2 degrees", /study:post-glasgow/],
  ["is the EU on track for its 55% target", /study:(eu-headed|study-1)/],
  ["decarbonising polish cement", /study:transience-silesia-case/],
  ["how does the polihs cemnt industry decarbonise", /study:transience-silesia-case/],
  ["what happens to cement in Silesia without CO2 pipelines", /study:transience-silesia-case/],
  ["basque industry electrification glass and paper", /study:transience-basque-case/],
  ["port of rotterdam chemical cluster", /study:transience-rotterdam-case/],
  ["recycling plastic packaging in europe", /study:circularity-in-eu-plastic-packaging/],
  ["does reusing car parts cut steel demand", /study:circularity-in-eu-passenger-cars/],
  ["chemical recycling in Germany", /study:transience-germany-case/],
  ["covid recovery money and green jobs", /study:covid-rec/],
  ["how much can forests help", /study:afolu/],
  ["relocating steel production outside Europe", /study:(study-4|industrial-transf)/],
  ["trade of green hydrogen and iron", /study:industrial-transf/],
  ["does the cost of capital change mitigation in poorer regions", /study:study-6/],
  ["how do lifestyle changes affect climate policy", /study:study-7/],
  [
    "feed-in tariffs for rooftop solar in Greece",
    /study:(decarb-potentials|power-people|energy-systems)/,
  ],
  [
    "what do energy citizens change in the power system",
    /study:(energy-systems|decarb-potentials|power-people)|project:enclude/,
  ],
  ["what do national pledges mean for industry and transport", /study:ndcs-impacts/],
  ["which factors drive emission reductions decomposition", /study:index-decomp/],
  ["is a fully renewable energy system less dependent on imports", /study:study-2/],
  ["critical raw materials and supply chains in renewable systems", /study:study-2/],
  ["barriers to climate mitigation in Kenya", /story:/],
  ["what is GCAM", /model:30:/],
  ["what does GCAM not cover?", /model:30:coverage-gaps/],
  ["who developed PROMETHEUS", /model:\d+:overview/],
  ["is E3ME an equilibrium model", /model:19:/],
  ["compare GCAM and TIAM", /model:\d+:overview/],
  ["EnergyPLAN hourly simulation", /model:22:/],
  ["does OSeMOSYS cover trade", /model:52:/],
  ["what is IAM COMPACT about", /project:iam-compact/],
  ["what is the ENCLUDE project", /project:enclude/],
  ["TRANSIENCE project aims", /project:transience/],
  ["how do I upload results?", /docs:uploading|\/docs\/uploading-results/],
  ["which columns must the upload file have", /\/docs\/(file-format|uploading-results)/],
  ["who can see a private folder", /\/docs\/folders|\/analysis/],
  ["what is an NDC", /glossary:/],
  ["what is carbon capture and storage", /glossary:/],
  ["difference between primary and final energy", /glossary:/],
  ["who funds the platform", /page:|project:/],
  ["google analytics cookies", /\/privacy/],
  ["how do I contact the team", /\/contact/],
  ["how to read a range chart with median", /\/analysis|\/docs\/charts/],
];

/** Said differently from every `ask` in faq.json. */
const ASKED: [string, string][] = [
  ["Can I really trust these numbers?", "trust"],
  ["is this reliable?", "trust"],
  ["how accurate", "trust"],
  ["how reliable are the results on this site", "trust"],
  ["are thes numbers trustworhty", "trust"],
  ["is this a prediction of the future?", "forecast"],
  ["so it's a forecast then?", "forecast"],
  ["why don't the models agree with each other?", "disagree"],
  ["how come models give such different results", "disagree"],
  ["who's behind this?", "who-runs"],
  ["who created this platform", "who-runs"],
  ["who is funding this platform?", "funding"],
  ["do I need to pay for this?", "free"],
  ["is it free of charge", "free"],
  ["How do I cite this data in my thesis?", "cite"],
  ["how to reference the dataset", "cite"],
  ["what license is the data under", "licence"],
  ["may I reuse the charts", "licence"],
  ["how can I downlaod the data", "download"],
  ["export as csv", "download"],
  ["do you have an API?", "api"],
  ["how do I upload my results?", "upload"],
  ["where can I submit results", "upload"],
  ["how can I add our model", "add-model"],
  ["what's your email?", "contact"],
  ["how can I contact the team", "contact"],
  ["what does the shaded area mean", "read-band"],
  ["what's the band in the chart?", "read-band"],
  ["which countries do you cover", "countries"],
  ["how many models do you have", "how-many-models"],
  ["how many studies do you have?", "how-many-studies"],
  ["do I need to log in", "need-account"],
  ["how do I register", "create-account"],
  ["What is IAM PARIS?", "what-is-iam-paris"],
  ["what are you able to help me with", "assistant-can"],
  ["are you chatgpt?", "assistant-what"],
  ["how do I share my chart", "share-chart"],
  ["what's a scenario?", "scenario"],
  ["how recent is the data?", "current"],
  ["which model is the best?", "which-model"],
  ["do you store my conversations", "chat-privacy"],
  ["found a mistake in the data", "report-error"],
  ["What does the coloured area around the line in this chart mean?", "read-band"],
  ["What do all these lines mean?", "chart-lines"],
  ["I can't remember my password, help", "forgot-password"],
  ["Is there an embed code for your graphs?", "embed-chart"],
  ["do you have a telephone hotline", "phone-number"],
  ["Is there an app for iPhone?", "mobile"],
  ["Is this website biased?", "neutral"],
  ["which study should I believe", "compare-studies"],
];
/** What a policy maker asks about a subject without naming the study, in nearly a known wording. */
const SUBJECTS: [string, string][] = [
  ["What's the role of hydrogen for Europe?", "on-hydrogen-eu"],
  ["what year should Europe stop burning coal for electricity", "on-clean-power-date"],
  ["does net metering work better than feed-in tariffs?", "on-pv-support"],
  ["Does recycling plastic bottles really help?", "on-recycled-content"],
  ["is green iron trade worth it?", "on-green-iron"],
  ["Can cement become carbon neutral?", "on-cement-zero"],
];
/** Questions with a subject of their own: never a stock answer. */
const OTHER = [
  "CO2 emissions in Greece 2030",
  "CO2 emissions in the EU in 2050 under current policies",
  "What did the EU path to net zero study find?",
  "Compare GCAM and TIAM",
  "what is GCAM",
  "Who developed GCAM?",
  "Which models cover land use?",
  "Which studies cover Greece?",
  "Which studies look at industry?",
  "how much does carbon capture cost",
  "what is the carbon price in 2050",
  "What is the cost of solar power in 2040?",
  "is nuclear power free of emissions",
  "how many jobs does the recovery package create",
  "how many electric cars in 2030",
  "which countries reduce emissions the most",
  "why do emissions fall after 2030",
  "why is GCAM higher than TIAM for solar",
  "Electricity generation for EU in 2050",
  "How accurate is GCAM for land use?",
  "what does the study say about hydrogen",
  "Which tools show emissions on a map?",
  "Is there a tool for energy communities?",
  "What is a baseline scenario?",
  "What is the Paris Agreement?",
  "What is a general equilibrium model?",
  "Which models can look at the EU?",
  "Which sectors does GCAM cover?",
  "how will steel production change in Germany",
  "show me final energy in India",
  "Switch between line and bar chart",
  "Change my chart's filters",
  "Describe what my chart shows",
  "download the cement data for Poland",
  "What is IAM COMPACT about?",
  "global temperature in 2100",
  "coal phase out date in Europe",
  "who won the football yesterday",
  "Is it cheaper to decarbonise steel or cement?",
  "What is the forecast for oil demand in China?",
  "what is this study about",
  "what is the range in 2050",
  "which years are in the net zero study",
  "is nuclear reliable",
  "which scenario has the lowest emissions",
  "make a chart of CO2 for the EU",
  "How much garbage does the EU burn?",
  "What does the EU burn?",
  "What does IAM PARIS say about global temperature?",
  "how much solar is there in Greece in 2040",
  "how much CO2 will the EU emit in 2030?",
  "how much forest is there in the world in 2030",
  "will emissions in Europe fall under current policies",
  "What is the price of hydrogen in 2050?",
  "electricity demand in Germany",
  "How do emissions trading systems work?",
  "do you have anything on steel in europe",
  "How much difference do the climate pledges make?",
  "what is the best model for transport",
  "Can the EU stop importing gas?",
  "what happens to coal in europe",
  "is electric car better than hydrogen car",
  "what does it take in the power sector",
  "cost of capital",
  "net metering",
  "solar panels",
  "is carbon capture safe",
  "thanks",
  "2050",
  "",
];

describe("searchKnowledge", () => {
  it("finds the right page among the first three", () => {
    const missed = RETRIEVAL.filter(
      ([question, wanted]) =>
        !searchKnowledge(question, { limit: 3 }).some(
          ({ passage }) => wanted.test(passage.id) || wanted.test(passage.path ?? ""),
        ),
    ).map(([question]) => question);
    const recall = 1 - missed.length / RETRIEVAL.length;
    console.info(`recall@3 ${recall.toFixed(3)} on ${RETRIEVAL.length} questions`, missed);
    expect(recall).toBeGreaterThanOrEqual(0.95);
  });
  it("answers in under 10 ms", () => {
    for (const [question] of RETRIEVAL) searchKnowledge(question);
    const start = performance.now();
    for (const [question] of RETRIEVAL) searchKnowledge(question);
    expect((performance.now() - start) / RETRIEVAL.length).toBeLessThan(10);
  });
  it("keeps to the study, model, project and kinds asked for", () => {
    const study = searchKnowledge("what did it find?", { study: "net-zero" });
    expect(study.length).toBeGreaterThan(0);
    expect(study.every(({ passage }) => passage.study === "net-zero")).toBe(true);
    const model = searchKnowledge("land use", { model: "30" });
    expect(model.length).toBeGreaterThan(0);
    expect(model.every(({ passage }) => passage.model === "30")).toBe(true);
    const terms = searchKnowledge("net zero", { kinds: ["glossary"] });
    expect(terms[0].passage.kind).toBe("glossary");
    expect(terms.every(({ passage }) => passage.kind === "glossary")).toBe(true);
  });
  it("tells a model's name from an ordinary word", () => {
    const first = (question: string) => searchKnowledge(question, { limit: 1 })[0].passage.title;
    expect(first("what is FORECAST")).toBe("FORECAST");
    expect(first("is this a forecast or a projection")).not.toBe("FORECAST");
    expect(first("how many times larger is solar in 2050")).not.toMatch(/TIMES/);
  });
  it("finds nothing for nonsense", () => {
    expect(searchKnowledge("")).toEqual([]);
    expect(searchKnowledge("zxqv wkjh")).toEqual([]);
  });
  it("finds how a study was done and its main findings without a shared word", () => {
    const first = (question: string, study: string) =>
      searchKnowledge(question, { study, limit: 1 })[0].passage.heading;
    expect(first("How was Where is the world headed? done?", "world-headed")).toBe("Methods");
    expect(first("How was it modelled?", "transience-rotterdam-case")).toBe("What we modelled");
    expect(first("What is the main number?", "afolu")).toBe("Main findings");
    expect(first("How was it done?", "energy-systems")).toBe("How it was done");
    expect(first("What are the key figures?", "ndcs-impacts")).toBe("Main findings");
  });
  it.each([
    ["What would clean up lorries and cars across the world?", "ndcs-impacts:checked-pledges"],
    ["does eating meat matter for the climate", "study-7:checked-behaviour"],
    ["who could export green iron to the EU", "industrial-transf:checked-"],
    ["what do floods at the coast cost", "decipher:checked-flood-costs"],
    ["does making cement cost more in future", "silesia-case:checked-"],
    ["would one of your researchers speak at our event", "page:checked-present-to-us"],
    ["Do reusable bottles save plastic?", "plastic-packaging:checked-reuse"],
    ["are European climate laws strong enough", "eu-headed:checked-eu-2030-target"],
    ["Who asked the experts about financing costs?", "study-6:checked-method"],
  ])("finds the fact in plain words: %s", (question, id) => {
    expect(searchKnowledge(question, { limit: 1 })[0].passage.id).toContain(id);
  });
  it("leaves figures to the data: no sentence of ours for a year or a quantity with a place", () => {
    for (const question of [
      "CO2 emissions in Greece 2030",
      "how far apart are the models on EU hydrogen in 2050",
      "What does IAM PARIS say about global temperature?",
      "electricity prices in Germany",
    ])
      for (const { passage } of searchKnowledge(question, { limit: 8, kinds: ["study"] }))
        expect(passage.id, question).not.toContain(":checked-");
  });
  it("writes every checked headline so that it is true whatever was asked", () => {
    for (const { id, headline } of data("faq").faqs)
      expect(headline, id).not.toMatch(/^(yes|no|not|by \d{4})\b(?! single)/i);
  });
  it.each(["How much garbage does the EU burn?", "how much of its waste does Greece burn"])(
    "keeps our own sentences out of a question they do not answer: %s",
    (question) => {
      expect(matchFaq(question)).toBeUndefined();
      for (const { passage } of searchKnowledge(question, { limit: 8 }))
        expect(passage.id).not.toMatch(/^study:.*:checked-/);
    },
  );
  it.each([
    ["EU 2040 target", "eu-2040-target"],
    ["What is the EU 2040 target?", "eu-2040-target"],
    ["what if they do nothing", "do-nothing"],
    ["What happens if countries do nothing about climate change?", "do-nothing"],
    ["EU emissions in 2040", undefined],
    ["is Germany on track for its 2040 target", undefined],
    ["what if we do nothing about cement in Poland", undefined],
  ])("%s -> %s", (question, id) => {
    expect(matchFaq(question)?.faq.id).toBe(id);
  });
  it("says what the site does not explain about weather models and names a simulator", () => {
    for (const question of [
      "What is the difference between a weather model and a climate model?",
      "weather versus climate models for my classroom",
    ])
      expect(matchFaq(question)?.faq.id, question).toBe("weather-model");
    expect(matchFaq("How does the weather affect wind power in Spain?")?.faq.id).not.toBe(
      "weather-model",
    );
    expect(matchFaq("GDP loss")).toBeUndefined();
  });
  it("does not fill the list with one page", () => {
    const paths = searchKnowledge("emissions in the EU", { limit: 5 }).map(
      ({ passage }) => passage.path,
    );
    expect(new Set(paths).size).toBeGreaterThanOrEqual(3);
  });
});

describe("matchFaq", () => {
  it.each(ASKED)("%s -> %s", (question, id) => {
    const asks: string[] = data("faq").faqs.find((f: { id: string }) => f.id === id).ask;
    expect(asks).not.toContain(question);
    expect(matchFaq(question)?.faq.id).toBe(id);
  });
  it.each(SUBJECTS)("%s -> %s", (question, id) => {
    expect(matchFaq(question)?.faq.id).toBe(id);
  });
  it("gives findings that are true without the question, from the study's own page", () => {
    for (const faq of data("faq").faqs.filter((f: { study?: string }) => f.study)) {
      expect(faq.headline, faq.id).not.toMatch(
        /^(yes|no|not|by|only|partly|hardly|about|it|they|between|a study here)\b/i,
      );
      expect(faqById(faq.id)?.sources[0].path, faq.id).toBe(studyBrief(faq.study)?.path);
    }
  });
  it.each(OTHER)("leaves alone: %s", (question) => {
    expect(matchFaq(question)?.faq.id).toBeUndefined();
  });
  it("knows every wording it lists", () => {
    const wrong = data("faq").faqs.flatMap((f: { id: string; ask: string[] }) =>
      f.ask
        .filter((ask) => matchFaq(ask)?.faq.id !== f.id)
        .map((ask) => `${f.id}: ${ask} -> ${matchFaq(ask)?.faq.id}`),
    );
    expect(wrong).toEqual([]);
  });
});

describe("the curated answers", () => {
  it("are complete, plain and filled in", () => {
    const list = faqList();
    expect(list.length).toBeGreaterThanOrEqual(40);
    expect(new Set(list.map((f) => f.id)).size).toBe(list.length);
    for (const faq of list) {
      const words = `${faq.headline} ${faq.text}`;
      expect(words, faq.id).not.toMatch(/\{\{|\u2014|!|undefined|just an AI/);
      expect(words, faq.id).not.toMatch(/\w\|\w/);
      expect(faq.headline, faq.id).toMatch(/\.$/);
      expect(faq.sources.length, faq.id).toBeGreaterThan(0);
      expect(faq.followups.length, faq.id).toBeGreaterThanOrEqual(1);
    }
    for (const faq of data("faq").faqs) {
      expect(faq.ask.length, faq.id).toBeGreaterThanOrEqual(5);
      expect(faq.evidence.length, faq.id).toBeGreaterThan(0);
    }
    const plain = (text: string) => text.replace(/\\"/g, '"').replace(/\s+/g, " ");
    const said = plain(JSON.stringify(knowledge));
    for (const faq of data("faq").faqs)
      for (const { repo, quote } of faq.evidence)
        if (repo === "data/knowledge.json")
          expect(said.includes(plain(quote)), `${faq.id}: ${quote}`).toBe(true);
    for (const { study, id, evidence } of data("faq").notes) {
      expect(studyBrief(study), study).toBeTruthy();
      expect(evidence.length, id).toBeGreaterThan(0);
      for (const quote of evidence)
        expect(said.includes(plain(quote)), `${study} ${id}: ${quote}`).toBe(true);
    }
    for (const [code, list] of Object.entries<{ text: string; evidence: string[] }[]>(
      data("faq").findings,
    )) {
      expect(
        studyBrief(code)?.findings.map((f) => f.text),
        code,
      ).toEqual(list.map((f) => f.text));
      for (const { text, evidence } of list) {
        expect(evidence.length, text).toBeGreaterThan(0);
        for (const quote of evidence)
          expect(said.includes(plain(quote)), `${code}: ${quote}`).toBe(true);
      }
    }
    expect(faqById("how-many-models")?.headline).toContain(String(knowledgeTotals.models));
  });
});

describe("studyBrief and modelSheet", () => {
  it("knows every study of the catalogue", () => {
    for (const { code } of studies) expect(studyBrief(code)?.title, code).toBeTruthy();
    expect(studyBrief("net-zero")?.findings.length).toBeGreaterThanOrEqual(3);
    expect(studyBrief("nope")).toBeUndefined();
    expect(studyBrief("constructor")).toBeUndefined();
  });
  it.each(["GCAM", "PROMETHEUS", "EnergyPLAN", "OSeMOSYS", "WILIAM"])("describes %s", (name) => {
    const found = modelIndex().find((m) => m.name === name);
    const sheet = modelSheet(found!.id)!;
    expect(sheet.name).toBe(name);
    expect(sheet.path).toBe(`/models/${found!.id}`);
    expect(sheet.summary?.length).toBeGreaterThan(40);
    expect(sheet.facts.length).toBeGreaterThan(3);
    expect(sheet.covers.length).toBeGreaterThan(3);
  });
  it("lists every model", () => {
    expect(modelIndex()).toHaveLength(knowledgeTotals.models);
    expect(modelSheet("0")).toBeUndefined();
  });
});

const site = new URL("../../../../../../i2amparis-wt/assistant-ui/src/", import.meta.url);
describe.skipIf(!existsSync(new URL("routes/", site)))("addresses", () => {
  it("all lead to a page of the site", () => {
    const routes: string[][] = [];
    const walk = (dir: URL, parts: string[]) => {
      for (const entry of readdirSync(dir, { withFileTypes: true }))
        if (entry.isDirectory())
          walk(
            new URL(`${encodeURIComponent(entry.name)}/`, dir),
            entry.name.startsWith("(") ? parts : [...parts, entry.name],
          );
        else if (/^\+(page|server)\./.test(entry.name)) routes.push(parts);
    };
    walk(new URL("routes/", site), []);
    const fits = (path: string) => {
      const parts = path.split(/[?#]/)[0].split("/").filter(Boolean);
      return routes.some((route) => {
        const least = route.filter((p) => !p.startsWith("[[")).length;
        return (
          parts.length >= least &&
          parts.length <= route.length &&
          parts.every((part, i) => route[i].startsWith("[") || route[i] === part)
        );
      });
    };
    const topics = readFileSync(new URL("lib/components/docs/docs.js", site), "utf8");
    const paths = new Set<string>([
      ...knowledge.passages.map((p: { path?: string }) => p.path),
      ...faqList().flatMap((f) => f.sources.map((s) => s.path)),
      ...studies.flatMap(({ code }) => {
        const brief = studyBrief(code)!;
        return [brief.path, ...[...brief.findings, ...brief.questions].map((f) => f.path)];
      }),
    ]);
    const lost = [...paths].filter(
      (path) =>
        path &&
        (!fits(path) ||
          (path.startsWith("/docs/") &&
            !topics.includes(`slug: '${path.split(/[?#]/)[0].slice(6)}'`))),
    );
    expect(paths.size).toBeGreaterThan(100);
    expect(lost).toEqual([]);
  });
});
