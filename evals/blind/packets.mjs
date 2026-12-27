import fs from "node:fs";import crypto from "node:crypto";
// node evals/blind/packets.mjs <folder with one folder per arm> <out> <key file> [arm ...]
const [,,root,out,keyf,...given]=process.argv;const arms=given.length?given:["off","on"];const letters="ABCDEF".slice(0,arms.length).split("");const key={};
const show=r=>{const o=[`${r.headline?`**${r.headline}** `:""}${r.text??""}`];
for(const b of r.blocks??[]){const s=b.type==="cards"?b.items.map(i=>`${i.title}${i.path||i.url?` (${i.path??i.url})`:""}${i.summary?`: ${i.summary}`:""}`).join("; "):b.type==="list"?b.items.join("; "):b.type==="table"?[b.columns.map(c=>c.label),...b.rows].slice(0,12).map(x=>x.join(" , ")).join(" // "):b.type==="chart"?`${b.title} [${b.unit}] ${b.years?.[0]}-${b.years?.at(-1)}, ${b.series.length} lines: ${b.series.slice(0,6).map(x=>x.label).join("; ")}`:JSON.stringify(b);o.push(`  ${b.type}${b.title&&b.type!=="chart"?` "${b.title}"`:""}: ${s.slice(0,900)}`)}
if(r.scope?.length)o.push(`  about: ${r.scope.map(c=>`${c.assumed?"(assumed) ":""}${c.key}=${c.value}`).join(" · ").slice(0,400)}`);
if(r.notes?.length)o.push(`  notes: ${r.notes.join(" / ").slice(0,400)}`);
if(r.sources?.length)o.push(`  sources: ${r.sources.map(s=>`[${s.n}] ${s.title} ${s.path??s.url??""}`).join(" | ")}`);
if(r.actions?.length)o.push(`  buttons: ${r.actions.map(a=>`${a.label}${a.path?` ${a.path}`:""}`).join(" | ")}`);
if(r.followups?.length)o.push(`  next: ${r.followups.map(f=>f.label).join(" | ")}`);return o.join("\n")};
for(const f of fs.readdirSync(`${root}/${arms[0]}`).filter(f=>/^c\d+\.json$/.test(f))){const id=f.slice(0,-5);const mix=[...arms];for(let i=mix.length-1;i>0;i--){const j=crypto.randomInt(i+1);[mix[i],mix[j]]=[mix[j],mix[i]]}key[id]=Object.fromEntries(letters.map((l,i)=>[l,mix[i]]));
let t=[];for(const L of letters){const c=JSON.parse(fs.readFileSync(`${root}/${key[id][L]}/${f}`));if(L==="A")t.push(`# ${id}  visitor: ${c.persona}${c.context?`  open page: ${c.context.path}`:""}`);t.push(`\n===== ASSISTANT ${L} =====`);c.log.forEach((l,i)=>t.push(`\n${i+1}> ${l.said}\n(a good answer: ${l.want})\n${l.error?"ERROR":show(l.reply)}`))}
fs.writeFileSync(`${out}/${id}.txt`,t.join("\n"))}
fs.writeFileSync(keyf,JSON.stringify(key));
