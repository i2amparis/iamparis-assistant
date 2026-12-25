/** Two changes to the prompts, each against the prompt as it was: node --import tsx prompts-ab.ts read|write */
import { readFileSync } from "node:fs";
import { complete, type Complete } from "../../apps/server/src/brain/llm.ts";
import { searchKnowledge } from "../../apps/server/src/brain/knowledge.ts";
import { writeAnswer } from "../../apps/server/src/brain/write.ts";
import { understandPrompt } from "../../apps/server/src/brain/prompts.ts";
const dev = JSON.parse(readFileSync(new URL("../questions/dev.json", import.meta.url), "utf8")).questions as { text: string }[];
const first = (t: string) => t.split("\n")[0].trim();
if (process.argv[2] === "read") {
  const old = "Message: I work at the Greek energy ministry, anything useful for me?\nLine: studies | - | energy policy | Greece | - | - | -";
  const now = "Message: I work at an energy ministry, anything useful for me?\nLine: studies | - | energy policy | - | - | - | -";
  if (!understandPrompt.includes(old)) throw new Error("the prompt has changed");
  const extra = ["Show me the energy ministry's projects", "I work for the ministry of energy", "I am a policy officer, what is here for me?", "I work at the Greek energy ministry", "I am an adviser at the Spanish environment ministry, what can I use?", "I am a teacher in Portugal, anything for my class?", "our ministry needs energy scenarios", "useful studies for a utility in Italy"];
  let same = 0, n = 0;
  for (const q of [...extra, ...dev.map((d) => d.text).filter(Boolean)]) {
    const read = async (system: string) => first((await complete({ system, user: `Message: ${q}`, prefill: "Line:", stop: ["\n"], maxTokens: 70, temperature: 0 })).text);
    const [a, b] = [await read(understandPrompt), await read(understandPrompt.replace(old, now))];
    n++; if (a === b) same++; if (a !== b || extra.includes(q)) console.log(`${q}\n   was ${a}\n   now ${b}`);
  }
  console.log(`${same} of ${n} lines the same`);
} else {
  const rule = " When a passage gives the result of one study, country or scenario, the answer names it and does not make it a general rule.";
  const mark = " Plain British English";
  const other: Complete = (o) => complete({ ...o, system: o.prefill === "Answer:" ? o.system.replace(mark, rule + mark) : o.system });
  const extra = ["What is the energy mix made up of?", "In which units is energy measured?", "What drives emissions?", "What is a REMIND scenario?", "Write a summary of the IPCC", "What is energy intensity?", "Do heat pumps save energy?", "Does carbon pricing hurt jobs?"];
  const more = dev.map((d) => d.text).filter((t) => t && /^(why|what|how|does|do|can|is|are)\b/i.test(t)).filter((_, i) => i % 5 === 0).slice(0, 22);
  for (const q of [...extra, ...more]) {
    const ps = searchKnowledge(q, { limit: 4 }).map((h) => h.passage);
    const out = async (w: Complete) => { const t: any[] = []; const a = await writeAnswer(q, ps, w, t, undefined, "never"); return a ? `${a.headline} | ${a.text.replace(/\n+/g, " ")}` : `REFUSED ${t[0]?.reason?.slice(0, 110)}`; };
    const [a, b] = [await out(complete), await out(other)];
    console.log(a === b ? `= ${q}` : `${q}\n   was ${a}\n   now ${b}`);
  }
}
process.exit(0);
