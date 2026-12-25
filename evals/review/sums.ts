/** Limits on warming, figures per person and sums, on the live results. MODEL=1: with qwen3:4b. */
import { fresh, turn } from "./lib.ts";
import { complete } from "../../apps/server/src/brain/llm.ts";
for (const talk of `Will the world pass 2 degrees of warming?
Will the world stay below 2 degrees under NDC pledges?
Will warming exceed 1.5 degrees?
Will we exceed 1.5 degrees but stay below 2?
Will warming exceed 3 degrees?
Is 1.5 degrees still possible?
Do we stay below 2 degrees by 2050?
When will we exceed 2 degrees?
How much warming do we get in the 2 degrees scenario?
Global temperature under current policies|and 2 degrees?|how sure are you
Which country has the highest CO2 emissions per person?
Which countries have the lowest emissions per capita in the EU?
Who emits the most CO2 per person in 2030?
CO2 emissions per person in India under NDC pledges
CO2 emissions per person in India from GCAM
Emissions per person in the US in 2023
GDP per person in China
Compare CO2 emissions per person in China and India
Population per person in India
Compare CO2 emissions in China and the world|how much is that together
Compare CO2 emissions in Germany and the EU|how much is that together
Compare carbon prices in the EU and China|how much is that together
Compare CO2 emissions in China and India|how much is that together|how sure are you
CO2 emissions in the EU|only GCAM|without GCAM|without MUSE
What do you do with my data?
Where can I find datasets?`.split("\n")) {
  const c = fresh(); console.log("");
  for (const q of talk.split("|")) { const r = await turn(c, q, { write: process.env.MODEL ? complete : undefined }); console.log(`> ${q}\n    [${r.kind}] ${r.headline} || ${r.text.replace(/\n+/g, " ").slice(0, 420)}`); }
}
process.exit(0);
