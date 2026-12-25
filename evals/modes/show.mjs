// Read the replies of one run: node evals/modes/show.mjs results/NAME.json [failed|claims|errors|all]
import { readFileSync } from "node:fs";
const [file, which = "failed"] = process.argv.slice(2);
const claims = /no published results|is not published|are not published|not published here|No study here publishes|has no results for this|publishes no/i;
for (const c of JSON.parse(readFileSync(file, "utf8")).cases)
  c.turns.forEach((t, i) => {
    const r = t.reply;
    const said = `${r?.headline} // ${(r?.text ?? "").replace(/\n+/g, " ")}`;
    const wanted = { failed: t.problems.length, claims: claims.test(said), errors: r?.kind === "error" || t.error, all: true }[which];
    if (wanted) console.log(`${c.id}#${i + 1} ${t.ms} ms | ${t.text}\n   ${r?.kind}: ${t.error ?? said.slice(0, 330)}\n   next: ${(r?.followups ?? []).map((f) => f.label).join(" / ")}${t.problems.length ? `\n   ${t.problems.map((p) => p.id).join(", ")}` : ""}`);
  });
