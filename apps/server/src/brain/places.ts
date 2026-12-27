import { readFileSync } from "node:fs";
import { projectLabel, workspaces } from "../tools/catalog.ts";
import { modelIndex } from "./knowledge.ts";
import { regionLabel } from "./names.ts";

/**
 * Which places a text names, longest name first: South Africa is not Africa, and Latin America not
 * the United States. A place no study publishes is still returned, so that it is reported and never
 * replaced by another. Longest-name matching, adjectives and `codesOf` follow the colleague's
 * apps/server/src/tools/places.ts.
 */
export type Place = {
  start: number;
  end: number;
  /** As typed. */
  text: string;
  /** The name used everywhere here: "South Africa", "the Netherlands", "EU", "World". */
  label: string;
  /** Whether any study has results for it. */
  published: boolean;
  /** One city or port, known to a single study. */
  local?: boolean;
};

const published = (
  JSON.parse(readFileSync(new URL("../../../../data/regions.json", import.meta.url), "utf8")) as { published: string[] }
).published;
export const flat = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/&/g, " and ").replace(/[^a-z0-9+]+/g, " ").trim().replace(/^the /, "");

/** Codes that all stand for the European Union as a whole. */
const union = /^(EU|EU[-_ ]?2[78]|EU27noUK|EU_UK|EU27\+(\d|UK)|EUR|Europe|European Union)$/i;
/** The name of a published code. "Europe" and the EU are one: people mean the EU. */
export function labelOf(code: string): string {
  const id = code.trim();
  if (/^world$/i.test(id)) return "World";
  if (/^(EU|EUR|Europe|European Union)$/i.test(id)) return "EU";
  if (/^(EU[-_ ]?27|EU27noUK)$/i.test(id)) return "EU27";
  if (/^EU[-_ ]?28$/i.test(id)) return "EU28";
  if (/^(EU27\+UK|EU_UK)$/i.test(id)) return "the EU27 and the UK";
  const label = regionLabel(id);
  return label === "Türkiye" ? "Turkey" : label;
}

/** Other ways to write a place, by its label. */
const alsoCalled: Record<string, string[]> = {
  World: ["the world", "worldwide", "globally", "global"],
  EU: ["European Union", "Europe", "European", "the EU"],
  EU27: ["EU27", "EU-27"],
  EU28: ["EU28", "EU-28"],
  "the EU-15": ["EU15"],
  "the 12 newer EU members": ["EU12", "newer EU members", "new EU member states"],
  "the EU27 and the UK": ["the EU and the UK", "EU and the UK", "EU27 and UK", "EU and UK"],
  "the EFTA countries": ["EFTA"],
  "European countries outside the EU": ["non-EU Europe", "non-EU countries", "non-EU European countries", "Europe outside the EU"],
  "the United States": ["United States of America", "USA", "America", "American", "U.S.A.", "the US"],
  "the UK": ["UK", "U.K.", "United Kingdom", "Great Britain", "Britain", "British"],
  "the United Arab Emirates": ["Emirates"],
  "the Netherlands": ["Netherlands", "Holland", "Dutch"],
  "South Korea": ["Korea", "Korean", "South Korean", "Republic of Korea"],
  Turkey: ["Turkey", "Türkiye", "Turkish"],
  Czechia: ["Czech Republic", "Czech"],
  Russia: ["Russian Federation", "Russian"],
  Vietnam: ["Viet Nam", "Vietnamese"],
  Greece: ["Hellas", "Greek"],
  "Latin America": ["Latin American"],
  Africa: ["African"],
  Asia: ["Asian"],
  "South Africa": ["South African"],
  "Southeast Asia": ["South East Asia", "South-Eastern Asia"],
  "Sub-Saharan Africa": ["Subsaharan Africa"],
  "Eastern Africa": ["East Africa"],
  "Western Africa": ["West Africa"],
  "Northern Africa": ["North Africa"],
  "Central America and Caribbean": ["Central America and the Caribbean"],
  "ASEAN countries": ["ASEAN"],
  "Belgium, Luxembourg and the Netherlands": ["Benelux"],
  "the former Soviet Union": ["Soviet Union"],
  "the Basque Country": ["Basque"],
  Copenhagen: ["Copenhagen"],
  Germany: ["German"], France: ["French"], Italy: ["Italian"], Spain: ["Spanish"], Poland: ["Polish"], Sweden: ["Swedish"],
  Portugal: ["Portuguese"], Austria: ["Austrian"], Finland: ["Finnish"], Belgium: ["Belgian"], Hungary: ["Hungarian"], Romania: ["Romanian"],
  Denmark: ["Danish"], Ireland: ["Irish"], Bulgaria: ["Bulgarian"], Croatia: ["Croatian"], Slovakia: ["Slovak"], Slovenia: ["Slovenian"],
  Estonia: ["Estonian"], Latvia: ["Latvian"], Lithuania: ["Lithuanian"], Cyprus: ["Cypriot"], Malta: ["Maltese"], Norway: ["Norwegian"],
  Switzerland: ["Swiss"], Iceland: ["Icelandic"], Ukraine: ["Ukrainian"], India: ["Indian"], China: ["Chinese"], Japan: ["Japanese"],
  Indonesia: ["Indonesian"], Pakistan: ["Pakistani"], Thailand: ["Thai"], Malaysia: ["Malaysian"], "Saudi Arabia": ["Saudi"], Iran: ["Iranian"],
  Iraq: ["Iraqi"], Brazil: ["Brazilian"], Mexico: ["Mexican"], Canada: ["Canadian"], Argentina: ["Argentinian", "Argentine"], Colombia: ["Colombian"],
  Chile: ["Chilean"], Peru: ["Peruvian"], Australia: ["Australian"], Nigeria: ["Nigerian"], Kenya: ["Kenyan"], Egypt: ["Egyptian"],
  Ethiopia: ["Ethiopian"], Algeria: ["Algerian"], Ghana: ["Ghanaian"],
};
/** Places without results of their own that contain, or are easily taken for, one that has them. */
const elsewhere =
  "Hong Kong|Macau|Bosnia|Myanmar|Burma|Ivory Coast|Congo|Palestine|Macedonia|Scandinavia|Siberia|South America|North America|Central America|the Americas|the Caribbean|the Balkans|the Baltic states|the Baltics|the Nordic countries|the Sahel|Antarctica|the Arctic|the Global South|the Global North|the G7|the G20|BRICS|Scotland|England|Wales|Northern Ireland|New England|New Mexico|New York|New Jersey|British Columbia|Western Australia|South Australia|Inner Mongolia|Indian Ocean|Texas|California|Florida|Bavaria|Catalonia|the euro area".split("|");
const wider: Record<string, string> = { "South American": "South America", "North American": "North America", "Central American": "Central America", Nordic: "the Nordic countries", "Baltic countries": "the Baltic states", Scandinavian: "Scandinavia", Scottish: "Scotland", Americas: "the Americas", "Republic of the Congo": "Congo" };

const isoNames = new Intl.DisplayNames(["en"], { type: "region", fallback: "none" });
const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
/** Every country of the world, whether or not a study covers it. */
const countries = letters
  .flatMap((a) => letters.flatMap((b) => isoNames.of(a + b) ?? []))
  .filter((n) => n.length > 3 && !/\b(world|region|zone|accents|bidi|union|nations|outlying)\b/i.test(n));

type Name = { label: string; published: boolean; local?: boolean; /** Only as written, in capitals. */ exact?: boolean; code?: boolean };
const names = new Map<string, Name>();
const known = new Map<string, Name>();
const key = (phrase: string) => phrase.toLowerCase().replace(/[\s_-]+/g, " ").trim();
const add = (phrase: string, name: Name) => {
  if (!names.has(key(phrase))) names.set(key(phrase), name);
};
for (const code of published) {
  const label = labelOf(code);
  const name: Name = known.get(flat(label)) ?? { label, published: true, local: /^(DENMARK|FRANCE|GREECE)_|^Port of/.test(code) };
  known.set(flat(label), name);
}
for (const name of known.values()) if (/[a-z]|^EU/.test(name.label)) for (const p of [name.label, name.label.replace(/^the /, ""), ...(alsoCalled[name.label] ?? [])]) add(p, name);
for (const code of published) if (/[a-z]|.{6}/.test(code) && !/_x005F/.test(code)) add(code, known.get(flat(labelOf(code)))!);
for (const country of [...countries, ...elsewhere].map((c) => c.replace(/ & /, " and "))) {
  const name = known.get(flat(country)) ?? names.get(key(country)) ?? { label: country, published: false };
  add(country, name);
  add(country.replace(/^the /, ""), name);
  add(country.replace(/’/g, "'"), name);
  if (/\p{M}/u.test(country.normalize("NFD"))) add(country.normalize("NFD").replace(/\p{M}/gu, ""), name);
}
for (const [phrase, label] of Object.entries(wider)) add(phrase, names.get(key(label))!);
/** Codes: "DEU", "CHN". Two letters are read only where a place must stand. */
const codes = new Map(published.filter((c) => !/[a-z ]/.test(c) && c.length < 6).map((c) => [c, known.get(flat(labelOf(c)))!]));
const opaque = (code: string) => codes.get(code)!.label === code;

/** Words that are everyday English, or a person's or a group's name, without their capital. */
const needsCapital = /^(turkey|chad|jordan|georgia|jersey|guinea|polish|chile|wales|niger|mali|cuba|macedonia|congo|burma|nordic|basque)$/;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pattern = (phrase: string) => phrase.split(" ").map(escape).join("[\\s_-]+");
const finder = new RegExp(
  `(?<![\\p{L}\\p{N}|])(?:${[...names.keys()].sort((a, b) => b.length - a.length).map(pattern).join("|")}|${[...codes.keys()].sort((a, b) => b.length - a.length).map(escape).join("|")}|us)(?![\\p{L}\\p{N}|]|_\\p{L})`,
  "giu",
);
const side = /\b((?:north|south|east|west)(?:ern)?|(?:north|south)[- ]?(?:east|west)(?:ern)?|central|(?:the )?rest of(?: the)?)[\s-]+$/i;
/** "In French", "translate to German": the language. */
const language = /\b(?:in|into|to|speak)\s+$/i;

/** Names that hold a place without meaning it: studies, models and projects. */
const titled = new RegExp(
  [
    "\\bwhere is the (?:world|eu) headed\\b",
    "\\b(?:the )?(?:world|eu)[- ]headed\\b",
    "\\bEU[- ]?(?:TIMES|MFA)\\b",
    ...[...workspaces.map((w) => w.title), ...modelIndex().map((m) => m.name), ...["eu-china-bridge", "iam-compact"].map(projectLabel)]
      .filter((t) => /[\s-]/.test(t))
      .map((t) => `(?<![\\p{L}\\p{N}])${(t.match(/[\p{L}\p{N}]+/gu) ?? []).join("[^\\p{L}\\p{N}]+")}(?![\\p{L}\\p{N}])`),
  ].join("|"),
  "giu",
);
/** Where study titles, model names and project names stand. */
export const titlesIn = (text: string) => [...text.matchAll(titled)].map((m) => ({ start: m.index, end: m.index + m[0].length }));

const cache = new Map<string, Place[]>();
/** Places that stand only in the title of a study, by text: "world-headed" names no place beside India. */
const inTitles = new Map<string, string[]>();
/** Every place the text names, in its order; a name inside a longer one is not one. */
export function namedPlaces(text: string): Place[] {
  const saved = cache.get(text);
  if (saved) return saved;
  const found: Place[] = [];
  const shouted = !/\p{Ll}/u.test(text) && text.split(/\s+/).length > 3;
  finder.lastIndex = 0;
  for (let m = finder.exec(text); m; m = finder.exec(text)) {
    const said = m[0];
    const [start, end] = [m.index, m.index + said.length];
    const [ahead, after] = [text.slice(0, start), text.slice(end)];
    const skip = () => void (finder.lastIndex = start + 1);
    const asCode = codes.has(said) ? said : undefined;
    let name = names.get(key(said));
    if (!name && asCode) {
      const here = /(?:\b(?:in|for|of|region|country|code|and|vs|versus)\s+|[,:]\s*|^\s*)$/i.test(ahead);
      const alone = !ahead.trim() && !after.replace(/[?!.\s]+/, "");
      const fits = opaque(asCode)
        ? alone || /\b(?:region|code|in)\s+$/i.test(ahead)
        : asCode.length > 2 ? !shouted : alone || (here && !shouted && (!/^(IT|IS|NO|BE|AT|SI)$/.test(asCode) || /\b(?:region|country|code)\s+$/i.test(ahead)));
      if (fits) name = codes.get(asCode);
    }
    // "The us" is the country; "tell us" is not.
    if (!name && /^us$/i.test(said) && (/^U/.test(said) ? !shouted : !ahead.trim() && /^\s+(?:co2|emissions?|gdp|coal|gas|oil|solar|wind|electricity|energy|power|population)\b/i.test(after))) name = known.get("united states");
    const low = said.toLowerCase();
    if (
      !name ||
      (needsCapital.test(low) && !/^\p{Lu}/u.test(said) && !(low === "turkey" || low === "chile" ? /\b(?:in|for|of|and)\s+$/i.test(ahead) || !ahead.trim() : false)) ||
      (low === "global" && /^\s+(?:south|north|warming)\b/i.test(after)) ||
      (/world$/i.test(said) && /^\s+(?:bank|trade|cup|war|economic forum|energy outlook)\b/i.test(after)) ||
      (low === "korea" && /\bnorth\s+$/i.test(ahead)) ||
      (low === "the us" && !/^\W|^$/.test(after)) ||
      // The city, not the agreement made there.
      (low === "paris" && (!/(?:\b(?:in|for|city of)\s+|^\s*)$/i.test(ahead) && !/\b(?:emissions?|gdp|population|energy|use|demand|price|city)\s+of\s+$/i.test(ahead) || /^[\s-]+(?:agreement|goals?|targets?|climate|accord|pledges?|commitments?|ndcs?|reinforce|compatible|aligned)\b/i.test(after) || said !== "Paris"))
    ) {
      skip();
      continue;
    }
    const adjective = !flat(name.label).startsWith(low.slice(0, 5)) ? false : /(?:an|ish|ese|ch|ek|ss|ai|i)$/i.test(low) && flat(name.label) !== flat(low);
    if ((adjective || /^(greek|french|dutch|spanish|swiss|polish|danish|british)$/.test(low)) && language.test(ahead) && /^\s*(?:$|[?!.,]|please|again|too|instead)/i.test(after)) {
      skip();
      continue;
    }
    const part = name.label === "World" || /\s/.test(said.replace(/^the /i, "")) && side.test(said) ? undefined : side.exec(ahead);
    if (part && !(name.label === "South Korea")) {
      // "Northern Italy" and "the rest of Asia" are not Italy and Asia.
      const from = part.index;
      const lead = part[1].replace(/^the /i, "").replace(/ the$/i, "").toLowerCase();
      const label = /^rest/.test(lead) ? `the rest of ${/^(EU)/.test(name.label) ? "the " : ""}${name.label}` : `${lead.replace(/(^|[- ])\p{L}/gu, (c) => c.toUpperCase())} ${name.label === "EU" ? "Europe" : name.label.replace(/^the /, "")}`;
      const whole = known.get(flat(label));
      found.push({ start: from, end, text: text.slice(from, end), label: whole?.label ?? label, published: Boolean(whole) });
      continue;
    }
    // "Paris, Texas" is one place, and "Paris, France" is Paris.
    const last = found.at(-1);
    if (last?.local && /^,\s+$/.test(text.slice(last.end, start))) {
      const own = published.some((c) => labelOf(c) === last.label && c.toUpperCase().startsWith(`${name!.label.toUpperCase()}_`));
      Object.assign(last, { end, text: text.slice(last.start, end), ...(own ? {} : { label: `${last.label}, ${name.label}`, published: false }) });
      continue;
    }
    // Several countries that one region joins are apart when they are set against each other.
    const joined = name.label.split(/, | and (?:the )?/);
    if (joined.length > 1 && joined.every((x) => known.has(flat(x)) && !/^(Africa|Middle East|South America)/.test(x)) && /\b(?:compare|versus|vs\.?|both|each|between|or|than)\b/i.test(text)) {
      for (const x of joined) found.push({ start, end, text: said, label: known.get(flat(x))!.label, published: true });
      continue;
    }
    found.push({ start, end, text: said, label: name.label, published: name.published, local: name.local });
  }
  // A place outside a study's title or a model's name is the one that is meant.
  const titles = titlesIn(text);
  const outside = titles.length ? found.filter((p) => !titles.some((t) => t.start <= p.start && p.end <= t.end)) : found;
  const places = outside.length ? outside : found;
  if (cache.size > 2000) {
    cache.clear();
    inTitles.clear();
  }
  if (places.length < found.length) inTitles.set(text, found.filter((p) => !places.some((q) => q.label === p.label)).map((p) => p.label));
  cache.set(text, places);
  return places;
}

/** The places a text names, by the names used here: countries first, then the EU and the world. */
export function placeLabels(text: string): string[] {
  const all = [...new Set(namedPlaces(text).map((p) => p.label))];
  const rank = (p: string) => (p === "World" ? 2 : p === "EU" ? 1 : 0);
  return all.sort((a, b) => rank(a) - rank(b));
}

/** All published codes of a place, whatever each study calls it: Greece is GR, GRC, GREECE and Greece. */
export function codesOf(place: string, regions: string[]): string[] {
  const label = flat(placeLabels(place)[0] ?? place);
  if (label === "eu") return regions.filter((r) => union.test(r.trim()));
  if (label === "eu27") return regions.filter((r) => labelOf(r) === "EU27");
  const own = regions.filter((r) => flat(labelOf(r)) === label);
  // "Latin America" is published as LAM and, by other models, as one of the five R5 regions.
  return own.length ? own : regions.filter((r) => flat(labelOf(r)) === `${label} r5 region`);
}

/**
 * Whether a longer name in the text holds this place without meaning it: "America" in "Latin
 * America", or the world in "Where is the world headed?" beside another place. Used to drop what a reader made of part of a name.
 */
export function swallowed(place: string, text: string): boolean {
  const label = placeLabels(place)[0] ?? place;
  const said = namedPlaces(text);
  if (said.some((p) => p.label === label)) return false;
  if (inTitles.get(text)?.includes(label)) return true;
  const own = [...names].filter(([, n]) => n.label === label).map(([phrase]) => phrase);
  return said.some((p) => own.some((phrase) => ` ${key(p.text)} `.includes(` ${phrase} `)));
}

/**
 * Places a message puts another in the place of: Germany in "not Germany, France", "not Germany but
 * France" and "France instead of Germany". "France, not Germany" names what is taken back by itself.
 */
export function replacedPlaces(text: string): string[] {
  const all = namedPlaces(text);
  if (all.length < 2) return [];
  const [first, second] = all;
  const gap = text.slice(first.end, second.start);
  const other = first.label !== second.label;
  if (all.length === 2 && other && /^\W*(?:(?:no|sorry|and|but|i (?:said|meant|mean))\W+)*not\s+(?:(?:for|in|from|the)\s+)*$/i.test(text.slice(0, first.start)) && /^\s*(?:[,;.:–-]|\bbut\b)\s*(?:(?:but|rather|for|in|from|the|i (?:meant|mean|said|want))\s+)*$/i.test(gap) && !/[\p{L}\d]/u.test(text.slice(second.end).replace(/\b(?:please|instead|thanks?)\b/gi, ""))) return [first.label];
  return all.filter((p) => /\b(?:instead of|rather than|in place of)\s+(?:(?:for|in|from|the)\s+)*$/i.test(text.slice(0, p.start)) && all.some((q) => q.label !== p.label)).map((p) => p.label);
}

/** Words of variables, scenarios, definitions and study titles, which name no place. */
const vocabulary = new Set(
  ["variables", "glossary", "curation", "workspaces"].flatMap((name) => readFileSync(new URL(`../../../../data/${name}.json`, import.meta.url), "utf8").toLowerCase().match(/\p{L}+/gu) ?? []),
);
export const ordinary = (word: string) => [word.toLowerCase(), word.toLowerCase().replace(/s$/, "")].some((w) => vocabulary.has(w));
