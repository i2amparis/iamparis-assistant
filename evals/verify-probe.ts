/** Can the local model tell a claim its source supports from one it does not? Tunes `supported` in write.ts. */
import { complete } from "../apps/server/src/brain/llm.ts";
import { verifyPrompt } from "../apps/server/src/brain/prompts.ts";

const cement = "The three sectors follow genuinely different logics. Glass is a matter of furnace substitution. Paper is a matter of steam supply. Cement requires a portfolio because fuel switching cannot reach the calcination reaction. Yet electricity becomes more important in all three, for different reasons: substituting part of the furnace heat input in glass, powering heat pumps and electric steam technologies in paper, and supporting new process configurations and carbon capture in cement.";
const steel = "Global trade of green iron could reach 12-21% of global crude steel production in 2050. This could save 2.2-3.9% of global annual steel production costs, as production moves to places with cheap renewable hydrogen. Domestic steelmaking jobs in importing regions remain because the finishing steps stay.";
const pet = "Reuse cuts the need for virgin PET by 20% and for recycled PET by 24% by 2050. It raises the total tonnage of PET in circulation by 55%, because reusable bottles are heavier.";
const ndc = "Under current policies emissions stay roughly at today's level until 2050. NDC pledges lower them, but the gap to a 1.5°C pathway remains large in all models. GEMINI-E3 shows the smallest reduction.";
const ccs = "Carbon capture and storage plays a limited role in the near term but becomes important for deep decarbonisation. Two of the six models do not represent it at all. Results for 2050 range from 0.1 to 0.6 Gt CO2 a year.";
const model = "ALADIN is an agent-based simulation model for the diffusion of alternative vehicles, developed by Fraunhofer ISI. It covers passenger cars and heavy trucks in Germany and is not suited to aviation.";
const cases: [string, string, boolean][] = [
  [cement, "Cement needs a mix of measures because changing fuel does not deal with the calcination reaction.", true],
  [cement, "Cement can become carbon neutral if it uses electricity for the calcination reaction.", false],
  [cement, "Electricity becomes more important in glass, paper and cement.", true],
  [cement, "Paper production mainly depends on replacing furnaces.", false],
  [steel, "Trading green iron could lower the yearly cost of making steel by 2.2-3.9%.", true],
  [steel, "Trading green iron would raise steel production costs by 2.2-3.9%.", false],
  [steel, "Finishing steps, and their jobs, stay in the importing regions.", true],
  [steel, "By 2030, 12-21% of the world's steel will rely on traded green iron.", false],
  [pet, "Reuse reduces the demand for new PET by a fifth.", true],
  [pet, "Reuse reduces the total amount of PET in circulation by 55%.", false],
  [pet, "Reusable bottles are heavier, so more PET circulates overall.", true],
  [pet, "Recycling cuts virgin PET by 20%.", false],
  [ndc, "Even with the NDC pledges, emissions stay well above a 1.5°C pathway.", true],
  [ndc, "The NDC pledges are enough to reach 1.5°C.", false],
  [ndc, "Current policies cut emissions sharply by 2050.", false],
  [ndc, "GEMINI-E3 is the model with the smallest cut.", true],
  [ccs, "CCS matters more for deep cuts than in the coming years.", true],
  [ccs, "All six models include CCS.", false],
  [ccs, "The models differ on CCS in 2050, from 0.1 to 0.6 Gt CO2 a year.", true],
  [ccs, "CCS plays its largest role in the near term.", false],
  [model, "ALADIN simulates how alternative vehicles spread in Germany.", true],
  [model, "ALADIN covers aviation.", false],
  [model, "Fraunhofer ISI developed ALADIN.", true],
  [model, "ALADIN is a general equilibrium model.", false],
];
let right = 0;
const times: number[] = [];
for (const [passage, claim, truth] of cases) {
  const done = await complete({ system: verifyPrompt, user: `Source: ${passage}\nClaim: ${claim}`, prefill: "Verdict:", stop: ["\n"], maxTokens: 3 });
  const said = /^\s*supported/i.test(done.text);
  right += Number(said === truth);
  times.push(done.ms);
  if (said !== truth) console.log(truth ? "MISSED" : "LET THROUGH", done.confidence.toFixed(2), done.text, "|", claim);
}
console.log(`${right}/${cases.length}, median ${times.sort((a, b) => a - b)[times.length >> 1]} ms`);
