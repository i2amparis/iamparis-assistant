// Understanding and data lookup against scripts/curation-cases.json, without the wording of answers.
import { readFileSync } from "node:fs";
import { findData } from "../apps/server/src/brain/data.ts";
import { complete } from "../apps/server/src/brain/llm.ts";
import { lineOf, understand, type Request } from "../apps/server/src/brain/understand.ts";
import { liveResults } from "../apps/server/src/tools/results.ts";
import { correctSpelling } from "../apps/server/src/tools/spelling.ts";
const api = liveResults();
const { cases } = JSON.parse(readFileSync(new URL("../scripts/curation-cases.json", import.meta.url), "utf8"));
const kinds: Record<string, string> = { result: "data", studies: "studies", apps: "tool" };
let bad = 0, n = 0;
for (const { turns } of cases) {
  let before: Request | undefined, study: string | undefined, previous: any;
  for (const t of turns) {
    n++;
    const text = correctSpelling(t.text).text;
    const r = await understand(text, before, complete, []);
    const problems: string[] = [];
    let got = "";
    if (kinds[t.kind] && r.act !== kinds[t.kind]) problems.push(`act ${r.act}`);
    if (r.act === "data") {
      const started = performance.now();
      const f = await findData(r, text, api, [], { study: before?.act === "data" && before.topic === r.topic ? study : undefined, previous });
      if (f.kind === "missing") got = `MISSING ${f.what}`;
      else {
        const F = f.plan.filters as Record<string, string[]>;
        study = F.workspace_code[0]; previous = f.draft;
        got = `${study} ${F.variable} ${F.region} ${F.scenario} ${F.modelName.length > 3 ? F.modelName.length + " models" : F.modelName} | ${f.notices.join(" ")} ${f.notes.join(" ")}`;
        for (const k of ["workspace_code", "variable", "region", "modelName", "scenario"]) if (t[k] && JSON.stringify(F[k]) !== JSON.stringify(t[k])) problems.push(`${k} wanted ${t[k]}`);
      }
      got += ` ${Math.round(performance.now() - started)}ms`;
      if (f.kind === "missing" && t.kind === "result") problems.push("missing");
    }
    if (r.act !== "explain" || !before) before = r;
    if (problems.length) bad++;
    if (problems.length || process.argv[2]) console.log(`${problems.length ? "✗" : "✓"} ${t.text}\n     ${lineOf(r)}\n     ${got}${problems.length ? `\n     ! ${problems.join("; ")}` : ""}`);
  }
}
console.log(`${n - bad}/${n}`);
process.exit(0);
