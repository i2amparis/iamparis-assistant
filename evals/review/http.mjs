// Against a running server: PORT=8785 bash evals/with.sh node evals/review/http.mjs
const api = `http://127.0.0.1:${process.env.PORT ?? 8785}/api`;
const person = () => ({ "Content-Type": "application/json", "X-IAMPARIS-Session": crypto.randomUUID() });
const open = async (h) => (await fetch(`${api}/conversations`, { method: "POST", headers: h, body: "{}" })).json();
const turn = (h, id, text, extra = {}) => fetch(`${api}/conversations/${id}/turn`, { method: "POST", headers: { ...h, ...extra.headers }, body: JSON.stringify({ text }), signal: extra.signal });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(8000);
const [a, b] = [person(), person()];
const [ca, cb] = [await open(a), await open(b)];
let t = performance.now();
await fetch(`${api}/conversations/${cb.id}`, { headers: b });
console.log("person B reads a chat, quiet server:", Math.round(performance.now() - t), "ms");
const heavy = turn(a, ca.id, `${"goodbye".repeat(27)}x`);
await sleep(100); t = performance.now();
await fetch(`${api}/conversations/${cb.id}`, { headers: b }).catch((e) => console.log("person B's request is dropped:", e.cause?.code));
console.log("the same while A sent 190 letters:", Math.round(performance.now() - t), "ms");
await heavy;
// A person who leaves: is the conversation free, does the model stop, is the turn kept?
const cc = await open(a); const stop = new AbortController();
const q = "How can the EU cut emissions from heavy industry?";
const gone = turn(a, cc.id, q, { headers: { Accept: "text/event-stream" }, signal: stop.signal }).then((r) => r.text()).catch((e) => e.name);
await sleep(300); stop.abort(); console.log("left:", await gone); t = performance.now();
let status = 0; while ((status = (await turn(a, cc.id, "hello")).status) === 409) await sleep(100);
console.log("next message accepted after", Math.round(performance.now() - t), "ms, status", status);
const kept = await (await fetch(`${api}/conversations/${cc.id}`, { headers: a })).json();
console.log("kept:", kept.messages.map((m) => `${m.role}: ${m.text.slice(0, 60)}`));
// Eight turns abandoned by one person, then another person.
const many = await Promise.all(Array.from({ length: 8 }, () => open(a))); const all = new AbortController();
const left = many.map((c) => turn(a, c.id, q, { signal: all.signal }).catch(() => 0));
await sleep(300); all.abort(); await Promise.all(left); t = performance.now();
let first; for (;;) { const s = (await turn(b, cb.id, "hello")).status; first ??= s; if (s === 200) break; await sleep(200); }
console.log("person B after A left eight turns:", first, "answered after", Math.round(performance.now() - t), "ms");
// Size of a conversation, which every turn sends back whole.
const cd = await open(b);
for (let i = 1; i <= 12; i++) { const r = await (await turn(b, cd.id, ["Show coal in China", "Show solar in India", "Show gas in the EU"][i % 3])).text(); if (i % 4 === 0) console.log("reply after", i, "turns:", Math.round(r.length / 1024), "KB"); if (i === 1) { const j = JSON.parse(r); console.log("fields sent:", Object.keys(j).join(","), "| trace entries", j.messages[1].reply.trace.length); } }
