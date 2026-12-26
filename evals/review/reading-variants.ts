// Reading prompts compared by reading.ts. Each is today's prompt with examples or definitions added, moved or taken out.
import { understandPrompt } from "../../apps/server/src/brain/prompts.ts";
type Example = [line: string, message: string];
const say = (list: Example[]) => list.map(([line, message]) => `Message: ${message}\nLine: ${line}\n`).join("");
/** Before the example that starts with `mark`. */
const at = (prompt: string, mark: string, list: Example[]) => {
  if (!prompt.includes(`Message: ${mark}`)) throw new Error(`no example "${mark}"`);
  return prompt.replace(`Message: ${mark}`, `${say(list)}Message: ${mark}`);
};
const swap = (prompt: string, old: string, now: string) => {
  if (!prompt.includes(old)) throw new Error(`not in the prompt: ${old}`);
  return prompt.replace(old, now);
};
const showWhy: Example = ["explain | - | why gas use is falling | Japan | - | - | -", "show me why gas use is falling in Japan"];
const proof: Example = ["study | - | evidence on heat pump savings | - | - | - | -", "show me proof that heat pumps save money"];
const policies: Example = ["study | - | oil policies | - | - | - | -", "show me the laws on oil"];
const hype: Example = ["explain | - | whether nuclear fusion is realistic | - | - | - | -", "is nuclear fusion just hype?"];
const bias: Example = ["explain | - | whether models are too optimistic about batteries | - | - | - | -", "are the models too optimistic about batteries?"];
const past: Example = ["platform | - | accuracy of past forecasts | - | - | - | -", "show me how good your old price forecasts were"];
const laptop: Example = ["model | - | running it yourself | - | TIAM | - | -", "can I run TIAM on my own laptop?"];
const partners: Example = ["platform | - | projects of the partners | - | - | - | -", "list the partners' projects"];
const country: Example = ["studies | - | results | Norway | - | - | -", "show me what you have for Norway"];
const covers: Example = ["model | - | covers Norway | Norway | - | - | -", "is there a model with results for Norway"];

const pairs = at(at(understandPrompt, "what's an NDC", [showWhy, bias, hype]), "how do I read these charts", [proof, policies]);
const wide = at(at(pairs, "I work at the Greek", [past, partners]), "is there a map", [laptop, covers]);
const definitions = swap(
  swap(understandPrompt, "explain = asks why or how something works, or what a word means", "explain = asks why or how something works or what a word means, or gives an opinion or a yes/no question about it"),
  "study = asks what a study found, concluded, contains or how it was done",
  "study = asks what a study found or how it was done, or wants evidence, policies, jobs or effects",
);
export const variants: Record<string, string> = {
  base: understandPrompt,
  pairs,
  wide,
  definitions,
  both: at(at(definitions, "what's an NDC", [showWhy, bias, hype]), "how do I read these charts", [proof, policies]),
  few: at(at(understandPrompt, "what's an NDC", [showWhy, hype]), "how do I read these charts", [proof]),
  countries: at(wide, "coal india", [country]),
};
/** Without the example that starts with `mark`. */
const drop = (prompt: string, mark: string) => {
  const out = prompt.replace(new RegExp(`Message: ${mark}[^\\n]*\\nLine: [^\\n]*\\n`), "");
  if (out === prompt) throw new Error(`no example "${mark}"`);
  return out;
};
for (const [name, mark] of Object.entries({ why: "show me why gas", bias: "are the models too", hype: "is nuclear fusion", proof: "show me proof", laws: "show me the laws", past: "show me how good", partners: "list the partners", laptop: "can I run TIAM", covers: "is there a model with", coal: "coal india", buildings: "how much electricity do german", recycling: "can recycling", page: "take me to", useless: "this is useless" }))
  variants[`-${name}`] = drop(wide, mark);
// Short enough: under 1,500 tokens.
const eight = at(at(at(understandPrompt, "what's an NDC", [showWhy, bias, hype]), "how do I read these charts", [proof, policies]), "I work at the Greek", [past, partners]);
const lean = drop(at(eight, "is there a map", [laptop]), "coal india");
const leanDefined = drop(at(at(at(at(definitions, "what's an NDC", [showWhy, bias, hype]), "how do I read these charts", [proof, policies]), "I work at the Greek", [past, partners]), "is there a map", [laptop]), "coal india");
/** Contrast pairs side by side: the same opening words, another act. */
const besides = drop(at(at(at(understandPrompt, "what does GCAM say", [showWhy, proof, policies, past]), "what's an NDC", [bias, hype]), "is there a map", [laptop, partners]), "coal india");
/** The examples in an order that mixes the acts, so that no act comes in a row. */
const mixed = (() => {
  const [head, rest] = lean.split("Examples\n") as [string, string];
  const [first, later] = [rest.slice(0, rest.indexOf("Before:")), rest.slice(rest.indexOf("Before:"))];
  const list = first.split(/(?=Message: )/).map((e) => (e.endsWith("\n") ? e : `${e}\n`));
  const acts = new Map<string, string[]>();
  for (const e of list) { const act = /Line: (\w+)/.exec(e)![1]!; acts.set(act, [...(acts.get(act) ?? []), e]); }
  const out: string[] = [];
  while (out.length < list.length) for (const l of acts.values()) { const e = l.shift(); if (e) out.push(e); }
  return `${head}Examples\n${out.join("")}${later}`;
})();
Object.assign(variants, { lean, leanDefined, besides, mixed });
const lean2 = drop(at(lean, "I work at the Greek", [country]), "how much electricity do german");
Object.assign(variants, { lean2, "lean-bias": drop(lean, "are the models too"), "lean-buildings": drop(lean, "how much electricity do german") });
// "lean" read yes/no questions about a quantity as explain and wrote topics as whole clauses ("whether ..."): short
// topics, and a yes/no question that is data beside the ones that are not.
const short = (p: string) =>
  swap(swap(swap(swap(p, "whether nuclear fusion is realistic", "prospects of nuclear fusion"), "whether models are too optimistic about batteries", "model bias on batteries"), "Message: show me ccs worldwide\nLine: data | trend | carbon capture and storage", "Message: does oil use keep rising worldwide?\nLine: data | trend | oil use"), "evidence on heat pump savings", "heat pump savings");
const lean3 = short(variants["lean-buildings"]!);
Object.assign(variants, { lean3, lean4: drop(lean3, "can I run TIAM") });
const oil: Example = ["study | - | oil policies | - | - | - | -", "show me the laws on oil"];
const fusion: Example = ["explain | - | prospects of nuclear fusion | - | - | - | -", "is nuclear fusion just hype?"];
const pumps: Example = ["study | - | heat pump savings | - | - | - | -", "show me proof that heat pumps save money"];
/** Only additions, few: nothing is taken out and no clause for a topic. */
const lean5 = at(at(at(understandPrompt, "what's an NDC", [showWhy, fusion]), "what did the steel", [oil, pumps]), "can i use your data", [past, partners]);
Object.assign(variants, { lean5, lean6: at(at(understandPrompt, "what's an NDC", [showWhy, fusion]), "what did the steel", [oil, pumps]) });
/** A question that sounds like an explanation and is numbers, beside "show me why". */
const clean: Example = ["data | value | CO2 emissions from electricity | South Korea | - | - | 2040", "how clean will power in Korea be in 2040"];
const lean7 = at(at(at(understandPrompt, "why do models give", [clean, showWhy]), "what did the steel", [oil]), "can i use your data", [past]);
Object.assign(variants, { lean7, lean8: at(lean7, "what's an NDC", [fusion]) });
Object.assign(variants, { lean9: drop(at(variants["lean-buildings"]!, "why do models give", [clean]), "can I run TIAM") });
// "lean-buildings" lost "how dirty is the air going to be" (explain) and "upload my own csv" (study): numbers beside
// "show me why", and the two study examples between those that were there.
const lean10 = drop(drop(at(at(at(at(understandPrompt, "what's an NDC", [clean, showWhy, bias, hype]), "can recycling cut", [policies, proof]), "I work at the Greek", [past, partners]), "is there a map", [laptop]), "coal india"), "how much electricity do german");
Object.assign(variants, { lean10, lean11: drop(lean10, "can I run TIAM") });
