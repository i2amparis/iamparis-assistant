// Does a lookup end when the results API falls silent half way through an answer?
//   (from SNAPSHOT/apps/server)  node --expose-gc --import tsx .../results-timeout.mjs SNAPSHOT CACHEDIR
// Limit set to 3 s; garbage is collected every half second, as happens by itself in a busy server.
import { pathToFileURL } from "node:url";
import { fake, sleep } from "./lib.mjs";
process.env.IAM_RESULTS_URL = "http://127.0.0.1:8757";
const at = (p) => pathToFileURL(`${process.argv[2]}/apps/server/src/${p}`);
const { config } = await import(at("config.ts"));
config.apiTimeout = 3000;
const { liveResults } = await import(at("tools/results.ts"));
const f = await fake("results", 8757, "stall", process.argv[3]);
setInterval(() => globalThis.gc?.(), 500);
const from = Date.now();
const calls = ["variable", "region", "scenario"].map((d) => liveResults().distinct(d, { workspace_code: ["world-headed"] }).then(() => "finished", (e) => `rejected (${e.name})`).then((how) => `${how} after ${((Date.now() - from) / 1000).toFixed(1)} s`));
console.log(await Promise.all(calls.map((c) => Promise.race([c, sleep(15000).then(() => "NOT ENDED after 15 s")]))));
f.kill();
process.exit(0);
