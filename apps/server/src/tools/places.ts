import { readFileSync } from "node:fs";
import { knownRegions, regionName } from "./catalog.ts";

/** Names in data/regions.json that list several spellings of one place. */
const spellings: Record<string, string[]> = {
  "Turkey Turkiye": ["Turkey", "Turkiye", "Türkiye"],
  "Czechia Czech Republic": ["Czechia", "Czech Republic"],
  "United Kingdom Britain": ["United Kingdom", "Britain", "UK"],
  "United Kingdom Britain UK": ["United Kingdom", "Britain", "UK"],
  "United States America": ["United States", "America", "USA"],
  "World global": ["World", "global", "worldwide"],
};
/** Codes people type in lower case and that are not common words. */
const lowercaseCodes = new Set(["EU", "USA", "UK"]);
/** A region's name as people write it: "United Kingdom", not the list of its spellings. */
export const placeName = (id: string) => {
  const name = regionName(id);
  return name ? (spellings[name]?.[0] ?? name) : undefined;
};
/** "German emissions", "the French power sector". "Polish" needs its capital: it is also a verb. */
const adjectives: Record<string, string> = {
  Germany: "German", France: "French", Italy: "Italian", Spain: "Spanish", Greece: "Greek", Poland: "Polish", Sweden: "Swedish", Portugal: "Portuguese",
  Austria: "Austrian", Finland: "Finnish", Netherlands: "Dutch", Belgium: "Belgian", Hungary: "Hungarian", Romania: "Romanian", Denmark: "Danish", Ireland: "Irish",
  Bulgaria: "Bulgarian", Croatia: "Croatian", "Czechia Czech Republic": "Czech", Slovakia: "Slovak", Slovenia: "Slovenian", Estonia: "Estonian", Latvia: "Latvian", Lithuania: "Lithuanian",
  Norway: "Norwegian", Switzerland: "Swiss", Iceland: "Icelandic", Ukraine: "Ukrainian", Russia: "Russian", "Turkey Turkiye": "Turkish", "United Kingdom Britain": "British", "United Kingdom Britain UK": "British",
  India: "Indian", China: "Chinese", Japan: "Japanese", Indonesia: "Indonesian", "South Korea": "South Korean", Pakistan: "Pakistani", Vietnam: "Vietnamese", Thailand: "Thai", Malaysia: "Malaysian", "Saudi Arabia": "Saudi", Iran: "Iranian", Iraq: "Iraqi",
  Brazil: "Brazilian", Mexico: "Mexican", Canada: "Canadian", Argentina: "Argentinian", Colombia: "Colombian", Chile: "Chilean", Peru: "Peruvian", "United States America": "American",
  Australia: "Australian", Nigeria: "Nigerian", Kenya: "Kenyan", Egypt: "Egyptian", "South Africa": "South African", Ethiopia: "Ethiopian", Algeria: "Algerian", Ghana: "Ghanaian",
};
/** "South American" is not American, and "in Greek" is a language. */
const notAdjective = /(?:\b(?:north|south|latin|central|east|west|non)(?:ern)?[\s-]+|\bin\s+)$/i;
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export type Span = { start: number; end: number };
/** Where a phrase appears as whole words; underscores and hyphens may be typed as spaces. */
export function findPhrase(text: string, phrase: string, exactCase = false): Span | undefined {
  const pattern = phrase.split(/[\s_]+/).filter(Boolean).map(escape).join("[\\s_-]+");
  if (!pattern) return undefined;
  const match = new RegExp(`(?<![\\p{L}\\p{N}|])${pattern}(?![\\p{L}\\p{N}|])`, exactCase ? "u" : "iu").exec(text);
  return match ? { start: match.index, end: match.index + match[0].length } : undefined;
}

/** Every phrase that names a region code; alternatives apply only if nothing is named outright. */
function phrases(id: string): { phrase: string; exactCase: boolean; alternative?: boolean; adjective?: boolean }[] {
  const code = /^[A-Z0-9]{2,5}$/.test(id) && !lowercaseCodes.has(id);
  const name = regionName(id);
  const part = /^(.+)_((?:East|West|North|South)ern)$/.exec(id);
  return [
    { phrase: id, exactCase: code },
    // Africa_Eastern is typed as "Eastern Africa" or "East Africa".
    ...(part ? [part[2], part[2].replace(/ern$/, "")] : [])
      // South Africa is a country, not the southern part of the continent.
      .filter((side) => !countries.includes(`${side} ${part![1]}`)).map((side) => ({ phrase: `${side} ${part![1]}`, exactCase: false })),
    ...(name ? (spellings[name] ?? [name]) : []).map((phrase) => ({ phrase, exactCase: false })),
    ...(name === "United States America" || id === "USA" ? ["US", "U.S.", "the us"] : []).map((phrase) => ({ phrase, exactCase: true })),
    ...(adjectives[name ?? id] ? [{ phrase: adjectives[name ?? id], exactCase: adjectives[name ?? id] === "Polish", adjective: true }] : []),
    ...(id === "EU" ? [{ phrase: "European", exactCase: false, alternative: true, adjective: true }] : []),
    ...(id === "EU" ? ["European Union"] : []).map((phrase) => ({ phrase, exactCase: false })),
    ...(id === "EU" ? [{ phrase: "Europe", exactCase: false, alternative: true }] : []),
    ...(id === "World" ? ["global", "worldwide"] : []).map((phrase) => ({ phrase, exactCase: false })),
  ];
}

const isoNames = new Intl.DisplayNames(["en"], { type: "region" });
const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
/** Countries of the world, so one without published data is recognised as a place. */
const countries = letters.flatMap((a) =>
  letters.flatMap((b) => {
    const name = isoNames.of(a + b);
    return name && name !== a + b && name !== "Unknown Region" && name.length >= 4 ? [name] : [];
  }),
);
const areas =
  /\b(scandinavia|siberia|latin america|north america|south america|central america|caribbean|oceania|balkans|sahel|antarctica|arctic|sub-?\s?sahara[n]? africa|southeast asia|central asia|(?:western|eastern|northern|southern|central|north|east|west|middle) (?:europe|africa)|(?:western|eastern|northern|southern|east|west|north|south) asia)\b/i;
/** Names that contain another place: "South America" is not America, "South Africa" not Africa. */
const longer = new RegExp(`(?<![\\p{L}\\p{N}])(?:${countries.filter((c) => /\s/.test(c)).map(escape).join("|")})(?![\\p{L}\\p{N}])|${areas.source}`, "giu");

export type Place = Span & { text: string; ids: string[] };
/**
 * The places a text names, longest name first ("South Africa" is not also "Africa"). `ids` are the
 * offered codes for that place: the same country can be published as both CHN and China.
 */
export function namedPlaces(text: string, regions: string[]): Place[] {
  const around = [...text.matchAll(longer)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  const within = (hit: Span) => around.some((a) => a.start <= hit.start && hit.end <= a.end && a.end - a.start > hit.end - hit.start);
  const found = regions.flatMap((id) =>
    phrases(id).flatMap(({ phrase, exactCase, alternative, adjective }) => {
      const span = findPhrase(text, phrase, exactCase);
      return span && !within(span) && !(adjective && notAdjective.test(text.slice(0, span.start))) ? [{ ...span, id, alternative: Boolean(alternative) }] : [];
    }),
  );
  found.sort((a, b) => b.end - b.start - (a.end - a.start) || Number(a.alternative) - Number(b.alternative));
  const places: (Place & { alternative: boolean })[] = [];
  for (const hit of found) {
    const same = places.find((p) => p.start === hit.start && p.end === hit.end);
    if (same) {
      if (same.alternative === hit.alternative && !same.ids.includes(hit.id)) same.ids.push(hit.id);
    } else if (!places.some((p) => hit.start < p.end && p.start < hit.end))
      places.push({ start: hit.start, end: hit.end, text: text.slice(hit.start, hit.end), ids: [hit.id], alternative: hit.alternative });
  }
  return places.map(({ alternative: _, ...place }) => place);
}

/** Words of variables, scenarios, definitions and study titles: "in transport", "for NDC". */
const vocabulary = new Set(
  ["variables", "glossary", "curation", "regions", "workspaces"].flatMap(
    (name) =>
      readFileSync(new URL(`../../../../data/${name}.json`, import.meta.url), "utf8")
        .toLowerCase()
        .match(/\p{L}+/gu) ?? [],
  ),
);
// The city, unless the words around it say otherwise ("Paris Agreement", "IAM PARIS").
vocabulary.delete("paris");
const everyday = new Set(
  ("detail details general total numbers number figures chart charts graph table tables full short particular comparison order case" +
    " future past year years decade decades century percent absolute relative terms line bar both each every these those that this them " +
    "what which there here more less same other another context contrast addition practice theory reality brief depth mind place parallel " +
    "thesis report paper presentation class project homework research article work school university please english greek january february march april may june july august september october november december").split(" "),
);
const isOrdinary = (word: string) => {
  const w = word.toLowerCase();
  return [w, w.replace(/s$/, ""), w.replace(/ies$/, "y")].some((x) => vocabulary.has(x) || everyday.has(x));
};

/**
 * A place the text names that IAMPARIS has no region code for ("in Atlantis", "for Fiji"). Such a
 * request must never be answered with another region's numbers. Returns the name as typed.
 * `except` lists further words that are not places, such as model names.
 */
export function unknownPlace(text: string, except: string[] = []): string | undefined {
  const known = namedPlaces(text, [...knownRegions.map((r) => r.id), "EU", "World"]);
  if (known.length) {
    const area = areas.exec(text);
    if (area && !known.some((p) => p.start < area.index + area[0].length && area.index < p.end)) return area[0];
    // Beside a known place, only what is joined to it: "India vs Atlantis", "Fiji and India".
    let marked = text;
    for (const p of known) marked = marked.slice(0, p.start) + "#".repeat(p.end - p.start) + marked.slice(p.end);
    const joint = "\\s*(?:,|&|\\band\\b|\\bor\\b|\\bvs\\.?|\\bversus\\b|\\bwith\\b|\\bthan\\b|\\bto\\b)\\s*(?:the\\s+)?";
    const name = "(\\p{Lu}\\p{Ll}{3,})(?![\\p{L}\\p{N}_-])";
    const beside = new RegExp(`#${joint}${name}`, "u").exec(marked)?.[1] ?? new RegExp(`(?<!^\\s*)\\b${name}${joint}#`, "u").exec(marked)?.[1];
    return beside && !isOrdinary(beside) && !except.includes(beside.toLowerCase()) ? beside : undefined;
  }
  for (const country of countries) {
    const span = findPhrase(text, country);
    if (span) return text.slice(span.start, span.end);
  }
  const area = areas.exec(text);
  if (area) return area[0];
  // "in Athens", "for Atlantis", "what about Narnia": not a word of the data or everyday English.
  const rest = text.replace(/\b(?:iam\s+paris|paris\s+(?:agreement|reinforce|climate|targets?|goals?))\b/gi, " ");
  for (const match of rest.matchAll(/\b(in|for|within|about)\s+(?:the\s+)?(\p{L}{4,})(?![\p{L}\p{N}_-])/giu)) {
    const capitalised = /^\p{Lu}\p{Ll}/u.test(match[2]);
    if ((capitalised || match[1].toLowerCase() === "in") && !isOrdinary(match[2]) && !except.includes(match[2].toLowerCase()))
      return match[2];
  }
  // "Emissions of London", "energy on Mars", "Narnia's population".
  for (const match of rest.matchAll(/\b(?:of|on)\s+(\p{Lu}\p{Ll}{3,})(?![\p{L}\p{N}_-])|(?<![\p{L}\p{N}])(\p{Lu}\p{Ll}{3,})['’]s\b/gu)) {
    const name = match[1] ?? match[2];
    if (!isOrdinary(name) && !except.includes(name.toLowerCase()) && !/^(?:what|where|when|there|here|that|let)$/i.test(name)) return name;
  }
  return undefined;
}

const technical = /^(?:co2|ch4|n2o|eu|usa?|uk|ccu?s|beccs|daccs?|b?evs?|phevs?|lulucf|afolu|pv|csp|chp|lng|lpg|hfcs?|ghgs?|gdp|mer|ppp|ndcs?|ssp\d?|iams?|oecd|brics|g7|g20|hydrogen|h2)$/i;
/** Well-known models whose names are also English words, recognised in capitals only. */
const wordModels = /^(?:MESSAGE|IMAGE|AIM|COFFEE|WITCH)$/;
/** A model the text asks for that `known` words do not include: "from WITCH", "the HAL9000 model". */
export function unknownModel(text: string, known: string[]): string | undefined {
  const names = [
    ...text.matchAll(/\b(?:from|by|using|according to)\s+(?:the\s+)?(\p{Lu}[\p{Lu}\p{N}][\p{L}\p{N}]*)(?![\p{L}\p{N}|])/gu),
    ...text.matchAll(/\b(?:the|from|by)\s+(\p{Lu}[\p{L}\p{N}]{2,})\s+model\b/gu),
  ].map((m) => m[1]);
  const regions = [...knownRegions.map((r) => r.id), "EU", "World"];
  return names.find((n) => !technical.test(n) && !known.includes(n.toLowerCase()) && (wordModels.test(n) || !isOrdinary(n)) && !namedPlaces(n, regions).length);
}

const european = ["EU", "EU27", "EU28", "Europe"];
/** "The EU" is published as EU, EU27 or EU28, and "Europe" is read as the EU first. */
const alsoPublishedAs = (place: Place) =>
  place.ids.some((id) => id === "EU" || id === "EUR" || id === "Europe") ? european : [];
/** Whether a published region is the named place, under any of its codes (GBR and UK; EU and EU27). */
export function isPlace(region: string, place: Place): boolean {
  // THE_NETHERLANDS and NLD are one place, and so are United_States and USA.
  const name = (id: string) => (placeName(id) ?? id).toLowerCase().replace(/_/g, " ").replace(/^the /, "");
  return alsoPublishedAs(place).includes(region) || place.ids.some((id) => id === region || name(id) === name(region));
}
/** The published regions that are the place, the usual code first. */
export const codesOf = (place: Place, regions: string[]) => [
  ...new Set([...alsoPublishedAs(place), ...place.ids, ...regions.filter((id) => isPlace(id, place))]),
].filter((id) => regions.includes(id));
