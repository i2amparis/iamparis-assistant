// What the search and the checked answers give for each question, without a model:  cd apps/server && node --import tsx ../../evals/content/search.ts [filter]
import { readFileSync } from "node:fs";
import { matchFaq, searchKnowledge } from "../../apps/server/src/brain/knowledge.ts";
const only = new RegExp(process.argv[2] ?? ".");
for (const line of readFileSync(new URL("questions.txt", import.meta.url), "utf8").split(/\r?\n/)) {
  const [id, question] = line.split(" | ");
  if (!question || line.startsWith("#") || !only.test(id)) continue;
  const faq = matchFaq(question);
  console.log(`${id}  ${question}${faq ? `\n    = ${faq.faq.id} ${faq.score}` : ""}`);
  if (!faq) for (const { passage, score } of searchKnowledge(question, { limit: 3 })) console.log(`    ${score.toFixed(1)} ${passage.id}`);
}
