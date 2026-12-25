import { readFileSync, readdirSync } from "node:fs";
import { rewrite, rewritePrompt } from "./brain/rewrite.ts";
import { complete } from "./brain/llm.ts";
const R="../../evals/conversations/"; let n=0,ms=0,tin=0;
for (const [dir,jf] of [["transcripts-unseen","judgements-unseen.json"],["transcripts-3","judgements-3.json"]] as const) {
  const j=JSON.parse(readFileSync(R+jf,"utf8"));
  for (const f of readdirSync(R+dir).filter(f=>f.endsWith(".json"))) {
    const c=JSON.parse(readFileSync(`${R}${dir}/${f}`,"utf8")); const messages:any[]=[];
    for (const [i,l] of c.log.entries()) {
      const req=l.reply.trace.find((t:any)=>t.subject==="request");
      const v=j[c.id][i];
      if (i && (req && (dir==="transcripts-unseen"||v!=="good"||process.argv[2]==="all") || v==="wrong")) {
        const trace:any[]=[]; const line=undefined;
        const full=await rewrite(l.said,{messages,last:line} as any,complete,trace);
        n++; ms+=trace[0]?.ms??0; tin+=trace[0]?.tokens?.input??0;
        console.log(`${c.id}.${i+1} ${v}${req?"":" (rule)"} | ${l.said} -> ${trace[0]?.choice?full:`[${trace[0]?.reason?.slice(0,22)} ${trace[0]?.options[0].label}]`}`);
      }
      messages.push({role:"user",text:l.said},{role:"assistant",reply:l.reply});
    }
  }
}
console.log(n, "calls", ms/n, "ms", tin/n, "tokens in; prompt words", rewritePrompt.split(/\s+/).length);
