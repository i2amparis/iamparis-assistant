import { knownRegions, regionName } from "./catalog.ts";
import { isKnownWord } from "./spelling.ts";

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
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export type Span = { start: number; end: number };
/** Where a phrase appears as whole words; underscores and hyphens may be typed as spaces. */
export function findPhrase(text: string, phrase: string, exactCase = false): Span | undefined {
  const pattern = phrase.split(/[\s_]+/).filter(Boolean).map(escape).join("[\\s_]+");
  if (!pattern) return undefined;
  const match = new RegExp(`(?<![\\p{L}\\p{N}|])${pattern}(?![\\p{L}\\p{N}|])`, exactCase ? "u" : "iu").exec(text);
  return match ? { start: match.index, end: match.index + match[0].length } : undefined;
}

/** Every phrase that names a region code; alternatives apply only if nothing is named outright. */
function phrases(id: string): { phrase: string; exactCase: boolean; alternative?: boolean }[] {
  const code = /^[A-Z0-9]{2,5}$/.test(id) && !lowercaseCodes.has(id);
  const name = regionName(id);
  return [
    { phrase: id, exactCase: code },
    ...(name ? (spellings[name] ?? [name]) : []).map((phrase) => ({ phrase, exactCase: false })),
    ...(id === "EU" ? ["European Union"] : []).map((phrase) => ({ phrase, exactCase: false })),
    ...(id === "EU" ? [{ phrase: "Europe", exactCase: false, alternative: true }] : []),
    ...(id === "World" ? ["global", "worldwide"] : []).map((phrase) => ({ phrase, exactCase: false })),
  ];
}

export type Place = Span & { text: string; ids: string[] };
/**
 * The places a text names, longest name first ("South Africa" is not also "Africa"). `ids` are the
 * offered codes for that place: the same country can be published as both CHN and China.
 */
export function namedPlaces(text: string, regions: string[]): Place[] {
  const found = regions.flatMap((id) =>
    phrases(id).flatMap(({ phrase, exactCase, alternative }) => {
      const span = findPhrase(text, phrase, exactCase);
      return span ? [{ ...span, id, alternative: Boolean(alternative) }] : [];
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
  /\b(scandinavia|siberia|latin america|north america|south america|central america|caribbean|oceania|balkans|sahel|antarctica|arctic|sub-saharan africa|southeast asia|central asia)\b/i;

/**
 * A place the text names that IAMPARIS has no region code for ("in Atlantis", "for Fiji"). Such a
 * request must never be answered with another region's numbers. Returns the name as typed.
 */
export function unknownPlace(text: string): string | undefined {
  if (namedPlaces(text, [...knownRegions.map((r) => r.id), "EU", "World"]).length) return undefined;
  for (const country of countries) {
    const span = findPhrase(text, country);
    if (span) return text.slice(span.start, span.end);
  }
  const area = areas.exec(text);
  if (area) return area[0];
  // "in Atlantis", "for Atlantis", "what about Narnia": a word the assistant's data never uses.
  for (const match of text.matchAll(/\b(in|for|within|about)\s+(?:the\s+)?(\p{L}{4,})/giu)) {
    const capitalised = /^\p{Lu}\p{Ll}/u.test(match[2]);
    if ((capitalised || match[1].toLowerCase() === "in") && !isKnownWord(match[2])) return match[2];
  }
  return undefined;
}
