/** Questions about the last answer that only the text model can answer (fromScreen). */
import { fresh, turn } from "./lib.ts";
import { complete } from "../../apps/server/src/brain/llm.ts";
for (const talk of `How do CO2 emissions change in India?|will it fall after 2050?|will it go down?|is that per year or in total?|what unit is that|who is second?|which model is wrong?|does that include methane?|is that more than China?
Compare CO2 emissions in China and India|who is second?|is that per person or total?|will they fall?|what caused the gap?
Which countries emit the most CO2 in 2030?|who is third?|who is last?|is Greece on the list?|and Russia, where is it?
CO2 emissions in the EU|is it going up?|is this rising?|what about after 2100?|is that good for the climate?|what is the number for 2035?
What is GCAM?|who is second?|and its weaknesses?|is it older than TIAM?
Which studies are about Greece?|which is best?|who wrote them?|do they use hydrogen?`.split("\n")) {
  const c = fresh(); console.log("");
  for (const q of talk.split("|")) { const n: string[] = []; const r = await turn(c, q, { write: complete, events: n }); console.log(`> ${q}${n.some((x) => /last answer again/.test(x)) ? "  (screen)" : ""}\n    [${r.kind}] ${r.headline} || ${r.text.replace(/\n+/g, " ").slice(0, 230)}`); }
}
