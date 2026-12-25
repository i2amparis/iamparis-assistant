// What happens when the person leaves in the middle of an answer.   node evals/modes/disconnect.mjs SNAPSHOT
import { readFileSync, writeFileSync } from "node:fs";
import { ask, fake, here, open, serve, sleep, stored } from "./lib.mjs";
const [root, tag = ""] = process.argv.slice(2);
const out = [];
const say = (o) => (out.push(o), console.log(JSON.stringify(o)));
const lines = (log, since) => readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((l) => l.at >= since);
/** Ask, leave at `when`, and watch the model and the conversation for `watch` ms. */
async function leave(name, api, log, text, when, watch) {
  const c = await open(api);
  const stop = new AbortController();
  let left;
  const go = () => ((left = Date.now()), stop.abort());
  const timer = typeof when === "number" ? setTimeout(go, when) : undefined;
  await ask(c, text, { signal: stop.signal, onEvent: (e) => e === when && !left && go() }).catch(() => undefined);
  clearTimeout(timer);
  if (!left) return say({ name, text, note: "answered before the person left" });
  const now = await stored(c);
  const again = await ask(c, "What is a carbon price?").catch((e) => ({ error: String(e) }));
  let freed;
  for (const until = Date.now() + watch; Date.now() < until && again.status === 409; await sleep(250)) {
    const r = await ask(c, "What is a carbon price?");
    if (r.status !== 409) { freed = Date.now() - left; break; }
  }
  await sleep(1500);
  const later = await stored(c);
  const model = lines(log, left);
  say({
    name, text, leftAfter: when,
    modelCallsStartedAfterLeaving: model.filter((l) => l.event === "start").length,
    modelCallsFinishedAfterLeaving: model.filter((l) => l.event === "done").length,
    modelCallsCancelled: model.filter((l) => l.event.startsWith("cancelled")).length,
    storedAtOnce: now.messages.length,
    nextMessageAtOnce: again.status, nextMessageWords: again.error ?? again.reply?.headline,
    conversationFreeAfterMs: again.status === 409 ? (freed ?? `not within ${watch}`) : 0,
    storedLater: later.messages.map((m) => `${m.role}: ${m.text.slice(0, 110)}`),
  });
}
const log = (n) => { const f = here(`./results/${tag}log-disconnect-${n}.jsonl`); writeFileSync(f, ""); return f; };
{
  const l = log("real");
  const model = await fake("ollama", 8741, "real", l);
  const s = await serve(root, 8742, { OLLAMA_BASE_URL: "http://127.0.0.1:8741" });
  await sleep(6000);
  const q = "How can the EU cut emissions from heavy industry?";
  await leave("real model, leaves at once", s.api, l, q, 150, 30000);
  await leave("real model, leaves at the first sentence", s.api, l, q, "headline", 30000);
  await leave("real model, data question", s.api, l, "how much CO2 will Poland emit in 2040?", 100, 30000);
  s.stop(); model.kill();
}
{
  const l = log("hang");
  const model = await fake("ollama", 8744, "hang", l);
  const s = await serve(root, 8745, { OLLAMA_BASE_URL: "http://127.0.0.1:8744" });
  await leave("model hangs, leaves after 2 s", s.api, l, "How can the EU cut emissions from heavy industry?", 2000, 200000);
  // Eight people give up waiting; does a ninth get in?
  const stop = new AbortController();
  const gone = Array.from({ length: 8 }, async () => ask(await open(s.api), "How can the EU cut emissions from heavy industry?", { signal: stop.signal }).catch(() => undefined));
  await sleep(2000);
  stop.abort();
  const left = Date.now();
  await Promise.all(gone);
  await sleep(500);
  const ninth = await ask(await open(s.api), "hello");
  let free;
  while (Date.now() - left < 200000) {
    if ((await ask(await open(s.api), "hello")).status === 200) { free = Date.now() - left; break; }
    await sleep(1000);
  }
  say({ name: "eight people leave while the model hangs", ninthPerson: ninth.status, words: ninth.error ?? ninth.reply?.headline, othersGetInAfterMs: ninth.status === 200 ? 0 : (free ?? "not within 200 s") });
  s.stop(); model.kill();
}
writeFileSync(here(`./results/${tag}disconnect.json`), JSON.stringify(out, null, 1));
process.exit(0);
