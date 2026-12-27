import { readFileSync } from "node:fs";
import { modelSheet, type ModelSheet } from "../knowledge.ts";
import { pageFact } from "../subject.ts";
import { joined, shown, studyByCode } from "./cards.ts";

/** What can be asked about a model or a study; the planner picks from this list. */
export const factNames = ["type", "maker", "regions", "time", "covers", "code", "licence", "studies", "method", "about", "findings", "authors", "citation", "models", "scenarios"] as const;
export type FactName = (typeof factNames)[number];
export const ofModels: FactName[] = ["type", "maker", "regions", "time", "covers", "code", "licence", "studies", "method"];

type Fact = { id: string; text: string };
const passages = new Map((JSON.parse(readFileSync(new URL("../../../../../data/evidence.json", import.meta.url), "utf8")) as { passages: Fact[] }).passages.map((p) => [p.id, p.text]));
/** A sentence the site's records make, by its id. */
export const recorded = (id: string): string | undefined => passages.get(id);
const quotes = (text: string | undefined, most = 2) => [...(text ?? "").matchAll(/“([^”]+)”/g)].slice(0, most).map((m) => m[1]).join(" ");

/** Topics of the catalogue behind the words of a question. */
export const covers: [RegExp, RegExp, string][] = [
  [/\bland[- ]use\b|\bforest\w*|\bdeforest\w*|\bagricultur\w*|\bfarm\w*|\bfood\b/i, /land use$|^Land-use|^Land use/i, "land use"],
  [/\b(transport\w*|cars?|vehicles?|mobility|trucks?)\b/i, /^Transportation/, "transport"],
  [/\b(aviation|flights?|flying|planes?)\b/i, /^Aviation/, "aviation"],
  [/\b(shipping|ships?|maritime)\b/i, /^Shipping/, "shipping"],
  [/\b(rail\w*|trains?)\b/i, /^Rail/, "rail"],
  [/\bbuildings?\b|\bhouseholds?\b|\bhomes?\b/i, /^Buildings$/, "buildings"],
  [/\b(industr\w+|steel|cement)\b/i, /^Industry$/, "industry"],
  [/\bhydrogen\b/i, /^Hydrogen production/, "hydrogen production"],
  [/\bnuclear\b/i, /^Electricity generation$/, "nuclear power"],
  [/\bsynthetic fuels?\b|\be-?fuels?\b/i, /^Synthetic fuel/, "synthetic fuels"],
  [/\b(jobs?|employment|workers?)\b/i, /^Employment/, "employment"],
  [/\b(GDP|economic growth)\b/i, /^GDP/, "GDP"],
  [/\bmethane\b/i, /^Methane/, "methane"],
  [/\bnitrous\b/i, /^Nitrous/, "nitrous oxide"],
  [/\bair pollut\w*|\bparticulate\w*|\bsulphur\b/i, /^(Particulates|Sulphur)/, "air pollutants"],
  [/\badapt(ation|ing)\b/i, /^Adaptation/, "adaptation"],
  [/\b(behaviou?r\w*|lifestyles?)\b/i, /^Behavioural/, "behavioural changes"],
  [/\bstorage\b|\bbatter(y|ies)\b/i, /^Energy storage$/, "energy storage"],
  [/\btrade\b/i, /^Trade/, "trade policies"],
  [/\bincomes?\b|\bpoverty\b|\bdistribution\b/i, /^Incomes/, "incomes"],
  [/\bpublic (finances?|budgets?)\b/i, /^Public finances/, "public finances"],
];
/** Whether a model covers one topic: a gap inside a covered topic ("Electricity generation (Nuclear)") counts as no. */
export function coversTopic(sheet: ModelSheet, [ask, label, name]: (typeof covers)[number]): boolean {
  const gap = sheet.lacks.find((l) => label.test(l.replace(/ \(.*$/, "")) && / \(/.test(l));
  return sheet.covers.some((c) => label.test(c)) && !(name === "nuclear power" && gap && ask.test(gap));
}

/** Where the teams sit: the catalogue names institutes, not countries. */
const homes: [string, RegExp][] = [
  ["Germany", /Fraunhofer|Wuppertal|\bPIK\b|Global Climate Forum/],
  ["Greece", /Piraeus|TEESlab|Athens|E3Modelling|ICCS/],
  ["Italy", /Politecnico di Milano|Enrico Mattei|CMCC|E4SMA|eNextGen/],
  ["Spain", /\bBC3\b|Valladolid/],
  ["United Kingdom", /Cambridge|Grantham|Imperial/],
  ["France", /SEURECO|GAEL/],
  ["Switzerland", /EPFL|University of Geneva/],
  ["Sweden", /KTH|Stockholm/],
  ["United States", /Joint Global Change/],
  ["Netherlands", /\bPBL\b|\bRUG\b/],
  ["India", /Indian Institute|TERI/],
  ["China", /Tsinghua/],
  ["Brazil", /UnB/],
  ["Denmark", /Aalborg/],
  ["Hungary", /REKK|Central European/],
  ["Canada", /ESMIA/],
  ["Russia", /IEF-RAS/],
  ["Kenya", /Mombasa/],
  ["Sri Lanka", /Rajarata/],
  ["Ireland", /Cork/],
  ["Belgium", /Li[eè]ge/],
];
export const homeOf = (institute = ""): string[] => homes.filter(([, re]) => re.test(institute)).map(([c]) => c);

export type Told = { label: string; value?: string; topic?: string; yes?: boolean };
/** One thing about one model, as the site records it; no value when it does not. */
export function toldOf(id: string, fact: FactName, words: string): Told[] {
  const sheet = modelSheet(id)!;
  const of = (label: string) => sheet.facts.find((f) => f.label === label)?.value;
  switch (fact) {
    case "type":
      return [{ label: "type", value: sheet.type || undefined }];
    case "maker":
      return [{ label: "developer", value: sheet.institute || undefined }];
    case "regions":
      return [{ label: "regions", value: pageFact(id, "regions")?.text ?? of("Geography") }];
    case "time": {
      const [steps, horizon] = [pageFact(id, "steps")?.text, pageFact(id, "horizon")?.text];
      const wants = [/\bstep|slice|resolution|hourly/i.test(words) && { label: "time step", value: steps }, /horizon|how far|until|which years/i.test(words) && { label: "time horizon", value: horizon }].filter((x) => x !== false);
      return wants.length ? wants : [{ label: "time step", value: steps }, { label: "time horizon", value: horizon }];
    }
    case "covers": {
      const topics = covers.filter(([ask]) => ask.test(words));
      if (!topics.length) return [{ label: "coverage", value: sheet.covers.length ? sheet.covers.slice(0, 8).join(", ") : undefined }];
      return topics.map((t) => ({ label: t[2], topic: t[2], yes: coversTopic(sheet, t), value: sheet.covers.length || sheet.lacks.length ? (coversTopic(sheet, t) ? "yes" : "no") : undefined }));
    }
    case "code":
      return [{ label: "source code", value: of("Source code") }];
    case "licence": {
      const said = recorded(`model-facts:${id}:source-code`);
      return [{ label: "licence", value: said && !/states no licence/.test(said) ? (quotes(said, 1) || said.split(". ").slice(1).join(". ") || undefined) : undefined }];
    }
    case "studies":
      return [{ label: "studies here", value: joined(sheet.studies.flatMap((c) => studyByCode(c)?.title ?? [])) || undefined }];
    case "method":
      return [{ label: "method", value: quotes(recorded(`model-facts:${id}:solution`)) || quotes(recorded(`model-facts:${id}:foresight`)) || undefined }];
    default:
      return [];
  }
}
export const nameOf = (id: string) => shown(modelSheet(id)!.name);
