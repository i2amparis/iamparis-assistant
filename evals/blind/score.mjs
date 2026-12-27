import fs from "node:fs";
const [,,keyf,...js]=process.argv;const key=JSON.parse(fs.readFileSync(keyf)),J=js.map(f=>JSON.parse(fs.readFileSync(f)));
const T={};let agree=0,n=0;const rows=[];
for(const id in key)for(const L of ["A","B"]){const arm=key[id][L];for(let i=0;i<5;i++){const v=J.map(j=>j[id][L][i]);v.forEach((x,k)=>{const t=(T[`${arm} judge${k+1}`]??={good:0,weak:0,wrong:0,first:0});t[x[0]]++;if(i==0&&x[0]=="good")t.first++});n++;if(v[0][0]===v[1]?.[0])agree++;rows.push({id:`${id}.${i+1}`,arm,v})}}
console.table(T);console.log("same verdict",agree,"of",n);
const at=(id,arm)=>rows.find(r=>r.id==id&&r.arm==arm);let up=0,down=0;const d=[],conv={};
for(const r of rows.filter(r=>r.arm=="on")){const o=at(r.id,"off");const s=x=>x.v.filter(v=>v[0]=="good").length;const c=s(r)-s(o);(conv[r.id.split(".")[0]]??=[]).push(c/js.length);if(c==js.length)up++;if(c==-js.length){down++;d.push(r.id+" | "+r.v.map(v=>v.join(": ")).join(" || "))}}
console.log("both judges: better with agent",up,"worse",down);
const cs=Object.values(conv).map(x=>x.reduce((a,b)=>a+b));const B=[];for(let i=0;i<20000;i++){let s=0;for(let k=0;k<cs.length;k++)s+=cs[Math.random()*cs.length|0];B.push(s)}B.sort((a,b)=>a-b);console.log("gain in good per 100:",cs.reduce((a,b)=>a+b),"95% by conversation",B[500],B[19500]);
if(process.env.DETAIL){console.log("\nWORSE\n"+d.join("\n"));console.log("\nNOT GOOD WITH AGENT (both)\n"+rows.filter(r=>r.arm=="on"&&r.v.every(v=>v[0]!="good")).map(r=>r.id+" "+r.v.map(v=>v.join(": ")).join(" || ")).join("\n"))}
