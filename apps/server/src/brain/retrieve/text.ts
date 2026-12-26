/**
 * Words, stems and wordings for the search over all evidence (index.ts).
 *
 * The stems, stop words, synonyms and spelling repair are those of ../knowledge.ts, which keeps them
 * private and must not change while its scores steer the rules. Once the rules are gone, keep one.
 */

/** Terms of several words, and spellings of one, become a single word on both sides. */
const PHRASES: [RegExp, string][] = [
  [/\bnet[\s-]?zero\b|\b(climate|carbon)[\s-]neutral(ity)?\b/g, " netzero "],
  [/\bcarbon dioxide\b|\bco 2\b/g, " co2 "],
  [/\bcarbon capture( and| &)?( utili[sz]ation| storage)?( and storage)?\b/g, " ccs "],
  [/\bgreen ?house gas(es)?\b|\bghgs\b/g, " ghg "],
  [/\bintegrated[\s-]assessment[\s-]model(l?ing|s)?\b|\biams\b/g, " iam "],
  [/\bnationally determined contributions?\b|\bndcs\b/g, " ndc "],
  [/\bsustainable development goals?\b|\bsdgs\b/g, " sdg "],
  [/\belectric (vehicle|car)s?\b|\be-?cars?\b|\bevs\b/g, " ev "],
  [/\beuropean union\b|\beu[\s-]?2[78]\b/g, " eu "],
  [/\bglobal (warming|heating)\b/g, " warming "],
  [/\bpolicy[\s-]makers?\b/g, " policymaker "],
  [/\be-?mail\b/g, " email "],
  [/\bopen[\s-]source\b/g, " opensource "],
  [
    /\bfinanc(e|ing) costs?\b|\bcosts? of (finance|financing|borrowing)\b|\binterest rates?\b/g,
    " cost capital financing ",
  ],
  [/\b(own|your|my) roofs?\b|\brooftop\b/g, " rooftop prosumer "],
  [/\blate\b/g, " delay "],
  [/\bsource code\b|\bgit ?hub\b/g, " sourcecode "],
];
/** Subscript digits (CO₂) and accents are written plainly. */
function clean(text: string) {
  let out = text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[’']s\b/g, "");
  for (const [pattern, word] of PHRASES) out = out.replace(pattern, word);
  return out;
}
const SUFFIXES: [RegExp, string][] = [
  [/isation(s)?$|ization(s)?$/, "iz"],
  [/ising$|izing$|ised$|ized$|ise$|ize$|ises$|izes$/, "iz"],
  [/([bdgmnprt])\1(ing|ed)$/, "$1"],
  [/(ement|ment|ness|ation|ition)s?$/, ""],
  [/(at|it)(ed|ing|ive|es|e)$/, ""],
  [/ically$|ical$|ics$|ic$/, "ic"],
  [/ies$|ied$/, "y"],
  [/ling$|lled$/, "l"],
  [/(ing|ed|ly|es|e|al)$/, ""],
];
const stems = new Map<string, string>();
/** A light stem: "decarbonising" and "decarbonisation" meet, short words and codes stay. */
function stem(word: string): string {
  if (word.length < 4 || /\d/.test(word)) return word;
  const known = stems.get(word);
  if (known !== undefined) return known;
  let out = word.endsWith("s") && !/(ss|us|is)$/.test(word) ? word.slice(0, -1) : word;
  for (const [suffix, by] of SUFFIXES) {
    const cut = out.replace(suffix, by);
    if (cut !== out && cut.length >= (/(.)\1(ing|ed)$/.test(out) ? 3 : 4)) {
      out = cut;
      break;
    }
  }
  if (stems.size < 50_000) stems.set(word, out);
  return out;
}
const STOP = new Set(
  (
    "a an and any are as at be been being but by can could did do does doing for from get gets give " +
    "had has have having he her here hers him his how i id if im in into is it its just let like " +
    "ll me more most my need no nor not now of off on or our out over please s same she should show " +
    "so some such t tell than that the their them then there these they this those to too up us ve " +
    "very want was we were what whats when where which who whom whose why will with would you your " +
    "about know explain describe say says said thing things something anything hi hello hey thanks ok okay " +
    "also between both vs versus actually really exactly mean means different much many help helps " +
    "lot worth use uses used using good bad green difference compare made make makes"
  ).split(" "),
);
export const raw = (text: string) => clean(text).match(/[a-z0-9]+/g) ?? [];
export const tokens = (text: string) =>
  raw(text)
    .filter((w) => !STOP.has(w))
    .map(stem);

/** What people say, and the words the site uses for it. Each word of a group finds the others. */
const SYNONYMS = [
  "transport transportation car vehicle ev truck road mobility aviation shipping train rail plane flight ship bus",
  "afolu agriculture farming farm food land forest forestry livestock",
  "forest tree reforestation afforestation deforestation",
  "loan borrow borrowing lending capital wacc",
  "renovate renovation retrofit retrofitting insulate insulation",
  "diet meat vegetarian eat food",
  "promise promised pledge pledged ndc",
  "building house housing home heating cooling residential insulation",
  "industry industrial factory manufacturing steel cement chemical",
  "electricity power grid",
  "solar photovoltaic pv",
  "warming temperature climate",
  "netzero decarbonization",
  "ndc pledge commitment target",
  "ccs capture sequestration",
  "emission pollution co2 ghg",
  "cost expense price money investment",
  "cost economic gdp",
  "job employment labour worker",
  "trust reliable uncertainty accurate accuracy confidence",
  "forecast prediction projection predict",
  "harmonization harmonized assumption",
  "institute institution developer developed university team built",
  "gap lack missing limitation limit",
  "circular circularity recycling recycle reuse",
  "fund funding funded grant finance",
  "behaviour behavioural lifestyle citizen",
  "barrier obstacle hurdle challenge",
  "policy law legislation regulation",
  "target goal objective",
  "finding result conclusion",
  "upload import submit",
  "delete remove",
  "chart graph plot figure",
  "download export csv excel",
  "licence license reuse",
  "cite citation reference",
  "account register login",
  "privacy cookie gdpr tracking",
  "adaptation resilience",
  "water sea coastal flood",
  "biodiversity nature ecosystem",
  "eu europe european",
  "global world worldwide",
  "poland polish",
  "germany german",
  "greece greek",
  "netherlands dutch rotterdam",
  "spain basque",
  "china chinese",
  "india indian",
  "recovery stimulus covid",
  "inequality poverty equity",
  "carbon co2",
  "tax pricing price ets",
].map((group) => [...new Set(group.split(" ").map(stem))]);
export const related = new Map<string, Set<string>>();
for (const group of SYNONYMS)
  for (const word of group) {
    const others = related.get(word) ?? new Set<string>();
    for (const other of group) if (other !== word) others.add(other);
    related.set(word, others);
  }

/** Edits between two words, counting a swap of neighbours as one; stops once over `most`. */
function edits(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let least = i;
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      let best = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        best = Math.min(best, before[j - 2] + 1);
      row[j] = best;
      if (best < least) least = best;
    }
    if (least > most) return most + 1;
    before = last;
    last = row;
  }
  return last[b.length];
}
/** The nearest word of a vocabulary to one it does not have; the commonest of equals. */
export function nearest(word: string, words: string[], weight: (word: string) => number) {
  if (word.length < 5 || /\d/.test(word)) return undefined;
  let best: string | undefined;
  let distance = word.length >= 8 ? 2 : 1;
  for (const other of words) {
    const d = edits(word, other, distance);
    if (d < distance || (d === distance && (!best || weight(other) > weight(best)))) {
      best = other;
      distance = d;
    }
  }
  return best;
}

/** Words next to each other, stop words left out. */
export const pairs = (words: string[]) => words.slice(1).map((word, i) => `${words[i]} ${word}`);
