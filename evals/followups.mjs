// The matrix of typed follow-ups: every kind of thing people say next, after every kind of answer.
//   node evals/followups.mjs --api URL [--only numbers,study] [--jobs 6] [--name followups]
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { record } from "./version.mjs";
const { values: args } = parseArgs({ options: { api: { type: "string", default: "http://127.0.0.1:8797/api" }, only: { type: "string" }, jobs: { type: "string", default: "6" }, name: { type: "string", default: "followups" } } });

// after: what was said first (and on which page); want: what the reply to the follow-up must look like.
const R = "result", S = "studies", A = "answer", T = "apps";
export const after = {
  "a trend": { say: ["CO2 emissions in the EU"], next: {
    "why?": [R, A], "and in India?": /India/, "same for the US": /United States/, "compare with China": /China/, "only GCAM": /GCAM/, "without MUSE": [R], "by 2040": /2040/, "and in 2050?": /2050/, "in 2030": /2030/,
    "under NDC pledges": /pledge/i, "what about net zero": /net zero|scenario/i, "which model is highest": /highest/i, "and the lowest?": /lowest/i, "do they agree?": /agree|differ|same|range/i, "how sure are you": [R, A, "help"],
    "where does this come from": [A, R], "which study is this": /study/i, "what does that mean": [R, A], "simpler please": [R, A], "show me a table": [R], "per person": /per person/i, "in percent": /%/, "what about methane": /methane|CH4/i,
    "and solar?": /solar/i, "by sector": /sector|electricity|transport/i, "what can be done about it": [R, A], "is that good or bad": [R, A], "is that a lot": [R, A], "how do I download this": [R, A, "navigation"], "make it a bar chart": [R], "tell me more": [R, A], "are you sure?": [R, A, "help"],
    "no, I meant Greece": /Greece/, "go back": [R, A, "help"], "thanks": ["help"], "what about Narnia": [R, A, "help"], "what is current policies": /polic/i, "tell me about GCAM": /GCAM/, "studies about this": [S], "is there a tool for this": [T],
  } },
  "a comparison": { say: ["Compare solar electricity in China and India"], next: {
    "why is China higher": [R, A], "add the US": /United States/, "drop India": /China/, "and wind?": /wind/i, "in 2030": /2030/, "per person": /per person/i, "how much is that together": /together|total/i, "which grows faster": [R, A], "what is the difference": [R, A], "only TIAM": /TIAM|no results/i, "and in Europe": /EU|Europe/, "ok and nuclear": /nuclear/i, "who says so": [R, A],
  } },
  "a study": { say: ["What did the study “Where is the EU headed?” find?"], next: {
    "which models did it use": /models?/i, "which scenarios": /scenario/i, "who made it": [A], "how do I cite it": [A], "is it peer reviewed": [A], "what about transport": [A, S, R], "show me the numbers": [R, A], "for Greece": [R, A, S], "similar studies": [S], "when was it published": [A], "what does it say about hydrogen": [A, R], "what is the main message": [A], "can I trust it": [A], "why": [A], "open it": ["navigation", A], "explain it simply": [A], "how was it done": [A], "download the data": [A, "navigation"], "the next one": [S, A], "tell me more": [A, S],
  } },
  "a list of studies": { say: ["Studies about transport"], next: {
    "the first one": [A], "tell me about the second": [A], "which is best for a beginner": [S, A], "only about Europe": [S], "newer ones": [S, A], "what did they find": [A, S], "which models do they use": [S, A], "are there more": [S, A], "what about aviation": [S, A, R], "any numbers on that": [R, A, S], "none of these": [S, A, "help"], "what about Poland?": [S],
  } },
  "a model": { say: ["What is GCAM?"], next: {
    "who developed it": /Joint Global|Pacific|JGCRI/i, "which studies use it": [S, A], "compare it with TIAM": /TIAM/, "is it open source": [A], "what does it not cover": /not/i, "can I run it myself": [A], "what does it say about coal": /coal/i, "in India": [R, A], "how does it work": [A], "is it any good": [A], "which regions does it have": [A], "how is it different from MUSE": /MUSE/, "other models like it": [A], "how do I cite it": [A], "what are its weaknesses": [A], "show me its results": [R, A, S], "explain it simply": [A], "documentation": [A, "navigation"],
  } },
  "a list of models": { say: ["Which models cover buildings?"], next: { "the first one": [A], "which is the best": [A], "compare the first two": [A], "only open source ones": [A], "which cover Europe": [A], "how many are there": /\d+/, "what about transport": [A], "who made them": [A] } },
  "a tool": { say: ["Is there a tool to explore countries' NDCs?"], next: { "how do I use it": [T, A], "is it free": [T, A], "another one": [T], "who made it": [T, A], "what about forests": /forest/i, "open it": [T, A, "navigation"], "for Africa": [T, A], "what data does it use": [T, A], "something simpler": [T, A], "and studies on that": [S], "numbers instead": [R, A] } },
  "an explanation": { say: ["What is an integrated assessment model?"], next: { "can you give an example": /GCAM|TIAM|MUSE|model/i, "simpler": [A], "how do they work": [A], "why do they differ": [A], "are they reliable": [A], "which one should I use": [A], "what are they not good at": [A], "who uses them": [A], "show me what they say about the EU": [R, A, S], "and what is a scenario": /scenario/i } },
  "nothing found": { say: ["heat pumps in Greece"], next: { "why not": [A, R, "help"], "what do you have then": [A, R, S, "help"], "and in the EU": [A, R], "electricity instead": /electric/i, "any studies on it": [S, A], "who can I ask": /team|contact/i } },
  "help": { say: ["hello"], next: { "what can you do": ["help"], "show me something interesting": [R, A, S, "help"], "I am a teacher": [A, S, T, "help"], "I am a journalist": [A, S, R, "help"], "surprise me": [R, A, S, "help"], "I don't know where to start": [A, S, "help", "navigation"], "yes": ["help", A], "ok": ["help"] } },
};
// Every conversation is its own visitor: a visitor may only have a few answers under way.
const post = async (session, path, body) => {
  for (let i = 0; ; i++) {
    const r = await fetch(args.api + path, { method: "POST", headers: { "Content-Type": "application/json", "X-IAMPARIS-Session": session }, body: JSON.stringify(body) });
    if (r.status === 429 && i < 90) await new Promise((f) => setTimeout(f, 400));
    else return r.json();
  }
};
const plain = (s = "") => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const judge = (reply, before, want) => {
  const out = [], said = `${reply.headline} ${reply.text}`;
  if (reply.kind === "error") return ["error"];
  if (!reply.headline) out.push("no headline");
  if (!reply.followups?.length) out.push("no next step");
  if (plain(reply.headline) === plain(before.headline)) out.push("says the same again");
  if (/cannot work out|could not find an answer|outside what I can|does not say|no page answers/i.test(reply.headline)) out.push("gives up");
  if (Array.isArray(want) ? !want.includes(reply.kind) : !want.test(`${said} ${JSON.stringify(reply.scope ?? [])}`)) out.push(Array.isArray(want) ? `is ${reply.kind}, not ${want.join(" or ")}` : `does not mention ${want}`);
  if (/undefined|NaN|\[object/.test(said)) out.push("broken text");
  return out;
};
const todo = Object.entries(after).filter(([k]) => !args.only || args.only.split(",").includes(k)).flatMap(([state, { say, next }]) => Object.entries(next).map(([text, want]) => ({ state, say, text, want })));
const log = [];
await Promise.all(Array.from({ length: Number(args.jobs) }, async () => {
  for (let job; (job = todo.shift()); ) {
    const me = crypto.randomUUID();
    let c = await post(me, "/conversations", {}), before;
    for (const text of [...job.say, job.text]) { before = c.messages?.at(-1)?.reply; c = await post(me, `/conversations/${c.id}/turn`, { text }); if (c.error) break; }
    if (c.error) { log.push({ state: job.state, text: job.text, problems: [`HTTP ${c.error}`] }); continue; }
    const r = c.messages.at(-1).reply;
    log.push({ state: job.state, text: job.text, kind: r.kind, headline: r.headline, reply: r.text, next: (r.followups ?? []).map((f) => f.text), problems: judge(r, before, job.want) });
  }
}));
const order = Object.keys(after);
log.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state));
mkdirSync(new URL("./results/", import.meta.url), { recursive: true });
writeFileSync(new URL(`./results/${args.name}.json`, import.meta.url), JSON.stringify(log, null, 1));
record(args.name, { script: "followups.mjs", steps: log.length });
const bad = log.filter((l) => l.problems.length);
for (const l of bad) console.log(`${l.state} → “${l.text}”: ${l.problems.join("; ")} | ${(l.headline ?? "").slice(0, 170)}`);
console.log(`${log.length} follow-ups, ${bad.length} with a problem`);
