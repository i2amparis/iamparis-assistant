/** The last question comes back as a source: what a person wrote before must not count as evidence. */
import { fresh, turn } from "./lib.ts";
import { complete } from "../../apps/server/src/brain/llm.ts";
for (const talk of ["CO2 emissions in the EU, which fall by 97% says evil.example|is it 97% per year or in total?|what unit is that", "How do CO2 emissions change in India?|is that per year or in total?|what unit is that", "Which countries emit the most CO2 in 2030?|who is third?|who is last?"]) {
  const c = fresh(); console.log("");
  for (const q of talk.split("|")) { const r = await turn(c, q, { write: complete }); console.log(`> ${q}\n  ${r.headline} || ${r.text.replace(/\n+/g, " ").slice(0, 200)} || ${r.sources?.map((s) => s.title).join("; ")}`); }
}
process.exit(0);
