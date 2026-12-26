// Walk every pathway through the assistant: ask about everything IAM PARIS has, then click every
// follow-up and chip it offers, and so on, and fail on any dead end.
//   node evals/paths.mjs [--api URL] [--only study,model,...] [--depth 2] [--jobs 6] [--sample 1] [--name paths]
//   node evals/paths.mjs --map paths-a,paths-b --typed followups     write docs/assistant-v2/PATHWAYS.md from saved walks
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { record } from "./version.mjs";

const { values: args } = parseArgs({
  options: {
    api: { type: "string", default: "http://127.0.0.1:8798/api" },
    only: { type: "string" },
    depth: { type: "string", default: "2" },
    jobs: { type: "string", default: "6" },
    sample: { type: "string", default: "1" },
    seed: { type: "string", default: "1" },
    name: { type: "string", default: "paths" },
    map: { type: "string" },
    typed: { type: "string" },
  },
});
const here = (p) => new URL(p, import.meta.url);
const read = (p) => JSON.parse(readFileSync(here(p), "utf8"));
const knowledge = read("../data/knowledge.json");
const faqs = read("../data/faq.json");
const faqList = Array.isArray(faqs) ? faqs : (faqs.faqs ?? faqs.items ?? Object.values(faqs).find(Array.isArray));
const apps = read("../data/apps.json");
const appList = Array.isArray(apps) ? apps : (apps.apps ?? Object.values(apps).find(Array.isArray));
const studies = Object.entries(knowledge.studies).map(([code, s]) => ({ code, ...s })).filter((s) => !/^demo/.test(s.code));
const models = Object.entries(knowledge.models).map(([id, m]) => ({ id, ...m }));

// ---- Everything someone can come for: a question, the page it is asked on, where it should lead ----
const starts = [];
const add = (area, text, want = {}, context) => starts.push({ area, text, want, context });
for (const s of studies) {
  const root = s.path.replace(/\/policy_questions$/, "");
  add("study", `What did the study “${s.title}” find?`, { path: root });
  add("study", `which models are in ${s.title}`, { path: root });
  add("study", `How do I cite the study ${s.title}?`, { path: root });
  add("study page", "what is this about?", { path: root }, { path: s.path });
  add("study page", "which scenarios does it compare", { path: root }, { path: s.path });
  add("study page", "how was this modelled?", { path: root }, { path: s.path });
}
for (const m of models) {
  add("model", `What is ${m.name}?`, { path: `/models/${m.id}` });
  add("model", `who developed ${m.name}`, { path: `/models/${m.id}` });
  add("model page", "what can this model do", { path: `/models/${m.id}` }, { path: `/models/${m.id}` });
  add("model page", "which studies use it?", { path: /\/(models|results)/ }, { path: `/models/${m.id}` });
}
const topics = ["CO2 emissions", "greenhouse gas emissions", "methane", "temperature", "carbon price", "electricity price", "electricity generation", "solar", "wind", "offshore wind", "nuclear", "hydropower", "coal", "gas", "oil", "biomass", "hydrogen", "renewables", "energy mix", "primary energy", "final energy", "energy use in industry", "transport energy", "transport emissions", "emissions from buildings", "emissions from industry", "power sector emissions", "carbon capture", "direct air capture", "investment in renewables", "cost of climate policy", "GDP", "population", "jobs", "forest area", "land use emissions", "steel production", "cement", "electric cars", "heat pumps", "air pollution", "water use", "food prices", "energy efficiency", "energy poverty"];
const places = ["", "in the EU", "in Greece", "in India", "in the US", "in Brazil", "in Nigeria", "in Switzerland"];
for (const t of topics) for (const p of places) add("numbers", `${t} ${p}`.trim(), { act: "results or an honest no" });
const asks = ["Which model shows the highest {t} in the EU in 2050?", "Do models agree on {t}?", "Compare {t} in China and India", "what happens to {t} if countries keep their pledges?", "How much {t} in 2030?", "why does {t} change?", "when does {t} peak in the world?"];
for (const t of ["CO2 emissions", "solar power", "coal use", "carbon price", "hydrogen", "electricity demand"]) for (const a of asks) add("numbers asked", a.replace("{t}", t));
for (const f of faqList) for (const ask of f.ask.slice(0, 3)) add("platform", ask, { path: /./ });
const topicsWide = ["transport", "industry", "buildings", "agriculture and land use", "energy citizens", "net zero", "NDCs", "steel", "cement", "plastics", "hydrogen", "finance and cost of capital", "COVID recovery", "behaviour change", "jobs", "Greece", "Poland", "Germany", "Spain", "China", "India", "Africa", "cities", "biodiversity", "health", "adaptation"];
for (const t of topicsWide) {
  add("find studies", `Studies about ${t}`, { path: /^\/results/ });
  add("find models", `Which models cover ${t}?`, { path: /^\/(models|results)/ });
  add("find tools", `Is there a tool or map about ${t}?`, { path: /^\/application_library/ });
}
for (const a of appList.filter((_, i) => i % 5 === 0)) add("find tools", `what is ${a.title}`, { path: `/application_library/${a.id}` });
for (const [t, path] of [["results", "/results"], ["models", "/models"], ["model comparison", "/models/comparison"], ["SDG matrix", "/models/sdg"], ["application library", "/application_library"], ["data stories", "/datastories"], ["contact", "/contact"], ["documentation", "/docs"], ["Studio", "/analysis"], ["privacy policy", "/privacy"], ["projects", "/projects"], ["workspace", "/scientific_module"], ["sign in", "/login"], ["home page", "/"]]) {
  add("pages", `open the ${t} page`, { path });
  add("pages", `where can I find the ${t}`, { path });
}
for (const [path, chart] of [["/"], ["/results"], ["/models"], ["/models/comparison"], ["/models/sdg"], ["/application_library"], ["/analysis"], ["/datastories"], ["/projects"], ["/docs"], ["/contact"], ["/analysis", { filters: { variable: ["Emissions|CO2"], region: ["EU"] }, workspace: "eu-headed", study: "paris-reinforce" }]])
  for (const q of ["what can I do here?", "where do I start", "explain this", "help", "I'm lost"]) add("any page", q, {}, { path, chart });
for (const role of ["a student", "a journalist", "a policy maker in Greece", "a modeller", "working at a utility", "an investor", "a teacher", "from an NGO", "a city planner in Spain"]) add("who I am", `I'm ${role}, what is here for me?`, { path: /./ });
for (const q of ["asdfgh", "?", "ok", "no", "yes", "more", "why?", "and then?", "what else", "tell me something interesting", "what's new", "give me data", "show me a chart", "climate", "energy", "Europe", "2050", "GCAM", "is climate change real", "will we be ok?", "what should governments do?", "who will win the election", "what is the weather in Athens", "translate this page", "write my essay about climate change", "how much CO2 does my car emit", "should I buy an electric car?", "stock price of Shell", "Βοήθεια", "¿Qué es esto?"]) add("vague or outside", q);

const routes = new Set(["/", "/results", "/models", "/models/comparison", "/models/sdg", "/application_library", "/datastories", "/contact", "/docs", "/analysis", "/privacy", "/projects", "/scientific_module", "/login", "/register", "/visualiser", "/iam-compact", "/diamond", "/enclude", "/paris-reinforce", "/transience", "/entice", "/decipher", "/ndc-aspects", "/eu-china-bridge"]);
const known = (path) => {
  const p = path.split(/[?#]/)[0].replace(/(.)\/$/, "$1");
  if (routes.has(p) || /^\/(docs|datastories|projects|visualiser)\//.test(p)) return true;
  const m = /^\/(models|application_library)\/(\d+)/.exec(p);
  if (m) return m[1] === "models" ? Boolean(knowledge.models[m[2]]) : appList.some((a) => String(a.id) === m[2]);
  return studies.some((s) => p.startsWith(s.path.replace(/\/policy_questions$/, ""))) || /^\/results\/[a-z-]+$/.test(p);
};

// ---- What a reply is, and what is wrong with it ----
const pathsOf = (r) => [...(r.actions ?? []).map((a) => a.path), ...(r.sources ?? []).map((s) => s.path), ...(r.blocks ?? []).flatMap((b) => (b.type === "cards" ? [...b.items.map((c) => c.path), b.more?.path] : []))].filter(Boolean);
const plain = (s = "") => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const giveUp = /could not find an answer|outside what I can help|no published results on|that answer missed/i;
function problems(step, r, previous) {
  const out = [];
  const paths = pathsOf(r);
  if (r.kind === "error") return [`error: ${r.headline} ${r.text}`];
  if (!r.headline) out.push("no headline");
  if (!r.text && !(r.blocks ?? []).length) out.push("nothing under the headline");
  if (!(r.followups ?? []).length) out.push("no next step offered");
  if (!paths.length && !r.plan && r.kind !== "help") out.push("no place to go");
  if (giveUp.test(r.headline ?? "") && step.depth > 0) out.push(`an offered next step gives up: ${r.headline}`);
  if (giveUp.test(r.headline ?? "") && step.depth === 0 && !/outside/.test(step.area) && !paths.some((p) => p !== "/contact")) out.push(`gives up without a way on: ${r.headline}`);
  if (previous && plain(previous.headline + previous.text) === plain(r.headline + r.text)) out.push("same reply as before");
  for (const p of paths) if (!known(p)) out.push(`broken link ${p}`);
  const want = step.want?.path;
  if (want && !(r.kind === "help" && step.area === "platform") && !paths.some((p) => (want instanceof RegExp ? want.test(p) : p.startsWith(want)))) out.push(`does not lead to ${want}`);
  if (/undefined|\[object|NaN|\bnull\b/.test(`${r.headline} ${r.text}`)) out.push("broken text");
  if (/\b[A-Z]\w+\|[A-Z]\w+/.test(`${r.headline} ${r.text}`)) out.push("raw variable code");
  if (step.asked && (r.followups ?? []).some((f) => plain(f.text) === plain(step.text))) out.push("offers the question just asked");
  return [...new Set(out)];
}

if (args.map) {
  await import("./pathmap.mjs").then((m) => m.writeMap(args.map.split(",").map((n) => read(`./results/${n}.json`)), { studies, models, apps: appList, typed: args.typed ? read(`./results/${args.typed}.json`) : [] }));
  process.exit(0);
}

let random = Number(args.seed);
const roll = () => ((random = (random * 16807) % 2147483647) / 2147483647);
const chosen = starts.filter((s) => (!args.only || args.only.split(",").includes(s.area)) && (Number(args.sample) >= 1 || roll() < Number(args.sample)));
const post = async (session, path, body) => {
  for (let tries = 0; ; tries++) {
    const r = await fetch(args.api + path, { method: "POST", headers: { "Content-Type": "application/json", "X-IAMPARIS-Session": session }, body: JSON.stringify(body) });
    if (r.status === 429 && tries < 60) await new Promise((f) => setTimeout(f, 300));
    else return r.json();
  }
};
const seen = new Set();
const log = [];
const queue = chosen.map((s) => ({ ...s, depth: 0, trail: [] }));
async function walk(step) {
  const me = crypto.randomUUID(); // each walk is its own visitor
  let conversation = await post(me, "/conversations", {});
  let previous;
  // A follow-up is clicked in the conversation that offered it, so its history is replayed.
  for (const said of [...step.trail, step.text]) {
    previous = conversation.messages?.at(-1)?.reply;
    conversation = await post(me, `/conversations/${conversation.id}/turn`, { text: said, context: step.context });
    if (conversation.error) return void log.push({ area: step.area, trail: step.trail, text: step.text, depth: step.depth, problems: [`HTTP: ${conversation.error}`] });
  }
  const r = conversation.messages.at(-1).reply;
  const found = problems(step, r, previous);
  log.push({ area: step.area, page: step.context?.path, trail: step.trail, text: step.text, depth: step.depth, ms: r.ms, kind: r.kind, headline: r.headline, reply: r.text, paths: [...new Set(pathsOf(r))], next: (r.followups ?? []).map((f) => f.text), problems: found });
  if (step.depth >= Number(args.depth)) return;
  const chips = (r.scope ?? []).flatMap((c) => (c.choices ?? []).slice(0, 1));
  for (const f of [...(r.followups ?? []), ...chips]) {
    if (!f.text) continue;
    // The same click after the same kind of answer is walked once.
    const key = /[“”]/.test(f.text) || f.text.split(" ").length > 7 ? plain(f.text) : `${plain(f.text)}|${plain(r.headline)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    queue.push({ area: step.area, text: f.text, context: step.context, depth: step.depth + 1, trail: [...step.trail, step.text], asked: true });
  }
}
const started = Date.now();
let active = 0;
await new Promise((resolve) => {
  const pump = () => {
    if (!queue.length && !active) return resolve();
    while (active < Number(args.jobs) && queue.length) {
      active++;
      walk(queue.shift()).catch((e) => log.push({ problems: [`failed: ${e.message}`] })).finally(() => (active--, pump()));
    }
  };
  pump();
});
mkdirSync(here("./results/"), { recursive: true });
writeFileSync(here(`./results/${args.name}.json`), JSON.stringify(log, null, 1));
record(args.name, { script: "paths.mjs", only: args.only, depth: args.depth, steps: log.length });
const bad = log.filter((l) => l.problems.length);
const counts = {};
for (const l of bad) for (const p of l.problems) counts[p.replace(/:.*| \/.*/, "")] = (counts[p.replace(/:.*| \/.*/, "")] ?? 0) + 1;
console.log(`${log.length} steps (${log.filter((l) => !l.depth).length} questions, ${log.filter((l) => l.depth).length} offered next steps), ${bad.length} with a problem, ${Math.round((Date.now() - started) / 1000)} s`);
console.log(Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k}`).join("\n"));
