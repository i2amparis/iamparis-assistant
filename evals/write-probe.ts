import { complete } from "../apps/server/src/brain/llm.ts";
import { matchFaq, searchKnowledge, studyBrief } from "../apps/server/src/brain/knowledge.ts";
import { writeAnswer } from "../apps/server/src/brain/write.ts";
for (const q of ["what is a carbon budget and how much is left","ccs role in net zero","how does GCAM treat hydrogen","what did the EU steel relocation study find","does switching to reusable bottles reduce plastic","what is carbon leakage","how do heat pumps matter for buildings in europe","what does the study say about hydrogen in industry","what assumptions are behind the current policies scenario","how much mitigation can forests deliver?","who won the 2022 world cup"]) {
  const f = matchFaq(q); if (f) { console.log(`\n# ${q}\nFAQ ${f.faq.id}: ${f.faq.headline}`); continue; }
  const hits = searchKnowledge(q, { limit: 4 }); const tr: any[] = [];
  const a = await writeAnswer(q, hits.map(h => h.passage), complete, tr);
  console.log(`\n# ${q}\n   ${hits.map(h => `${h.passage.kind}:${h.passage.title}/${h.passage.heading ?? ""} ${h.score.toFixed(1)}`).join(" | ")}\n   ${a ? `**${a.headline}** ${a.text}` : "—"}\n   ${tr.map(t => `${t.outcome} ${t.ms}ms ${t.outcome === "accepted" ? "" : t.reason}`)}`);
}
const b = studyBrief("study-4"); console.log(JSON.stringify(b).slice(0, 900));
