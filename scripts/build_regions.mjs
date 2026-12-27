#!/usr/bin/env node
/** Refresh "published" in data/regions.json: every region code the results API uses. node scripts/build_regions.mjs */
import { readFileSync, writeFileSync } from "node:fs";

const file = new URL("../data/regions.json", import.meta.url);
const api = process.env.IAM_RESULTS_URL || "https://api.iamparis.eu";
const answer = await fetch(`${api}/results/distinct`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ column: "region" }),
});
if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
const published = [...new Set((await answer.json()).data.filter(Boolean).map((c) => c.trim()))].sort();
if (published.length < 100) throw new Error(`Only ${published.length} regions: the file is left as it was.`);
const regions = JSON.parse(readFileSync(file, "utf8"));
writeFileSync(file, `${JSON.stringify({ ...regions, published }, null, 2)}\n`);
console.log(`${published.length} published region codes`);
