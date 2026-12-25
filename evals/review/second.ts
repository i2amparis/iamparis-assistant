/** Second round: per person, shares, rankings, short moves and goals. One line per talk, "|" between turns. Rules only unless MODEL=1. */
import { fresh, turn } from "./lib.ts";
import { complete } from "../../apps/server/src/brain/llm.ts";
const write = process.env.MODEL ? complete : undefined; // MODEL=1: with qwen3:4b
const talks = `Emissions per person in the US in 2023
CO2 emissions per person in India under NDC pledges
CO2 emissions per person in India from GCAM
Which country has the highest CO2 emissions per person?
Which countries have the lowest emissions per capita in the EU?
CO2 emissions per capita in Germany and France in 2030
GDP per person in China
Electricity per person in the EU in 2020
Population per person in India
CO2 emissions in India | per person | and in 2030? | and in China?
CO2 emissions in India in 2030 | per person
What share of electricity is solar in India? | and in 2030? | and in China? | and wind?
What percentage of electricity in the EU comes from renewables in 2050?
What share of electricity is solar in India under NDC pledges in 2030?
What share of global CO2 emissions comes from China?
What share of global CO2 emissions comes from transport?
Solar and wind electricity in India | what share is that
Which countries emit the most CO2? | and the lowest? | and in 2030? | under NDC pledges | only GCAM | Germany
Which countries emit the most CO2 in the EU in 2040? | and the world?
Top 3 countries by CO2 emissions in 2030
Top 10 countries by CO2 emissions in 2050
Which country uses the most coal according to GCAM?
Which country has the highest GDP in 2050?
Which country grows its solar power the most?
Which country cuts CO2 emissions the most by 2050?
Compare CO2 emissions in China and the world | how much is that together
Compare CO2 emissions in Germany and the EU | how much is that together
Compare CO2 emissions in China and India in 2030 | how much is that together | what is the difference | which grows faster?
Compare CO2 emissions in China and India | why is India higher | how sure are you | more | without GCAM | as a table
Compare carbon prices in the EU and China | how much is that together
Global temperature under current policies | how sure are you | per person
Will we exceed 1.5 degrees but stay below 2?
Is it true that warming will not exceed 2 degrees?
Will warming fail to stay below 2 degrees?
Is 1.5 degrees still possible under NDC pledges?
When will warming pass 1.5 degrees?
Will warming exceed 3 degrees?
CO2 emissions in the EU in 2030 | more
CO2 emissions in the EU | only GCAM | how sure are you | without GCAM
Studies about hydrogen | any more? | which models do they use | the newest
What is GCAM? | Germany | is it reliable | who uses it | weaknesses`.split("\n");
const pick = process.argv[2];
for (const talk of talks) {
  if (pick && !talk.includes(pick)) continue;
  console.log(`\n# ${talk}`);
  const c = fresh();
  for (const text of talk.split("|").map((t) => t.trim())) {
    const r = await turn(c, text, { write }).catch((e: Error) => ({ kind: "THROWN", headline: e.stack, text: "" }) as never);
    const reply = (r as any).reply ?? r;
    console.log(`  > ${text}\n    [${reply.kind}] ${reply.headline} || ${String(reply.text).slice(0, 330)}`);
  }
}
