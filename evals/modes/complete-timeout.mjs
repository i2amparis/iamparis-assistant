// Does one call to the model end when its time is up?   (from SNAPSHOT/apps/server)  node --import tsx .../complete-timeout.mjs SNAPSHOT
// Starts fake Ollamas, sets a 3 s limit, and prints how each call to brain/llm.ts `complete` ended.
import { pathToFileURL } from "node:url";
import { fake, sleep } from "./lib.mjs";
process.env.OLLAMA_TIMEOUT = "3";
if (!globalThis.gc) console.log("run with --expose-gc to see what garbage collection does");
if (process.argv[3] === "gc") setInterval(() => globalThis.gc(), 500);
process.env.IAM_CLASSIFIER_PROVIDER = "ollama";
const { complete } = await import(pathToFileURL(`${process.argv[2]}/apps/server/src/brain/llm.ts`));
let port = 8750;
for (const mode of ["hang", "stall", "crawl", "flood"]) {
  process.env.OLLAMA_BASE_URL = `http://127.0.0.1:${++port}`;
  const f = await fake("ollama", port, mode);
  const from = Date.now();
  const calls = Array.from({ length: 4 }, () => complete({ system: "s", user: "u", prefill: "Line:" }).then(() => "finished", (e) => `rejected (${e.name})`).then((how) => `${how} after ${((Date.now() - from) / 1000).toFixed(1)} s`));
  const ends = await Promise.all(calls.map((c) => Promise.race([c, sleep(15000).then(() => "NOT ENDED after 15 s")])));
  console.log(`${mode}: ${ends.join("; ")}`);
  f.kill();
}
process.exit(0);
