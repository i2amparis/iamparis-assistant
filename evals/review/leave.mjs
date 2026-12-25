// A reader who leaves, over real HTTP: ASSISTANT_TURNS_PER_SESSION is 3 here.   node evals/review/leave.mjs (server on PORT)
const api = `http://127.0.0.1:${process.env.PORT}/api`;
const person = () => ({ "Content-Type": "application/json", "X-IAMPARIS-Session": crypto.randomUUID() });
const open = async (h) => (await fetch(`${api}/conversations`, { method: "POST", headers: h, body: "{}" })).json();
const turn = (h, id, text, o = {}) => fetch(`${api}/conversations/${id}/turn`, { method: "POST", headers: { ...h, ...(o.stream ? { Accept: "text/event-stream" } : {}) }, body: JSON.stringify({ text }), signal: o.signal });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(8000);
for (const stream of [true, false]) {
  const a = person(), c = await open(a), stop = new AbortController();
  const gone = turn(a, c.id, `How can the EU cut emissions from heavy industry${stream ? "" : " and steel"}?`, { stream, signal: stop.signal }).then((r) => r.text()).catch((e) => e.name);
  await sleep(600); stop.abort(); await gone; const t = performance.now();
  let s; while ((s = (await turn(a, c.id, "hello")).status) === 409) await sleep(10);
  const kept = await (await fetch(`${api}/conversations/${c.id}`, { headers: a })).json();
  console.log(`stream ${stream}: next message ${s} after ${Math.round(performance.now() - t)} ms; kept`, kept.messages.map((m) => `${m.role}: ${m.text.slice(0, 40)}`));
}
const [a, b] = [person(), person()], stop = new AbortController();
const many = await Promise.all(Array.from({ length: 8 }, () => open(a))), theirs = await open(b);
const running = many.map((c, i) => turn(a, c.id, `How can the EU cut emissions from heavy industry in ${2030 + i}?`, { signal: stop.signal }).then((r) => r.status).catch(() => "left"));
await sleep(300); const t = performance.now();
console.log("another person, while the first asks eight at once:", (await turn(b, theirs.id, "hello")).status, Math.round(performance.now() - t), "ms");
stop.abort(); console.log("the eight:", await Promise.all(running));
