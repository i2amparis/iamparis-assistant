import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { createApp } from "./app.ts";
import { warmUp } from "./brain/warm.ts";
import { openStore } from "./db/store.ts";
import { cleanResults } from "./tools/clean.ts";
import { liveResults } from "./tools/results.ts";
const store = openStore(process.env.DATABASE_PATH || "../../data/conversations.db");
const results = cleanResults(liveResults());
const app = createApp(store, results);
app.use("/*", serveStatic({ root: "../web/dist" }));
const server = serve({
  fetch: app.fetch,
  hostname: "127.0.0.1",
  port: Number(process.env.PORT || 8788),
});
console.log("IAMPARIS Chat: http://127.0.0.1:" + (process.env.PORT || 8788));
// Read the fixed prompts and the usual lists once, so the first visitor does not wait for them.
void warmUp(results);
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => {
    server.close();
    store.close();
    process.exit(0);
  });
