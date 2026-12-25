import { modelsNamed, placesIn } from "../../apps/server/src/brain/understand.ts";
for (const t of ["CO2 emissions in China", "and in China?", "Which country emits more, China or India?", "What is China-MORE?"]) console.log(t, modelsNamed(t), placesIn(t));
