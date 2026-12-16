/** Exercise the real Python API using Phase 2 independently cache-checked cases. */
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { createDiscoveryClient, DiscoveryClientError } from "../apps/server/src/integrations/discovery-v1/client.ts";
import { parseRequest, parseResponse } from "../apps/server/src/integrations/discovery-v1/schema.ts";
import type { DiscoveryRequest } from "../apps/server/src/integrations/discovery-v1/schema.ts";
const [auditPath,out]=process.argv.slice(2);
if(!auditPath||!out||auditPath===out) throw Error("Usage: node integration/live-discovery-v1.ts PHASE2-AUDIT.json OUTPUT.json");
const audit=JSON.parse(readFileSync(auditPath,"utf8"));
if(audit.passed!==true||audit.complete!==true||audit.queries?.length!==10||audit.queries.some((q:any)=>q.passed!==true||Object.values(q.checks??{}).some(v=>v!==true))) throw Error("Require a passing Phase 2 audit with ten cases.");
const rows: Record<string,unknown>[]=[];
const report: Record<string,unknown>={complete:false,passed:false,baseline:"882c936fc4d183fd45683662519b99d34ce7d090",reference_cache_timestamp:audit.cache_timestamp,reference_source_digest:audit.local_build?.source_digest,queries:rows};
function save(){writeFileSync(out+".tmp",JSON.stringify(report,null,2)+"\n");renameSync(out+".tmp",out);}
function code(e:unknown){return e instanceof DiscoveryClientError?e.code:"UNEXPECTED";}
let snapshot:string|undefined;
try {
 const c=createDiscoveryClient();if(!c)throw new DiscoveryClientError("DISABLED");
 const cap=await c.capabilities();report.capabilities=cap;
 if(cap.source_digest!==audit.local_build?.source_digest)throw Error("Source manifest mismatch: rerun Phase 2 audit.");
 for(const q of audit.queries){
  // Recheck the recorded reference response, not just its passed flag.
  const original=parseRequest(q.request);parseResponse(q.response,original,cap.source_digest);
  const req:DiscoveryRequest={...original,request_id:randomUUID()};delete req.snapshot_id;if(snapshot)req.snapshot_id=snapshot;
  const started=performance.now();
  try{
   const res=await c.discover(req,cap.source_digest);snapshot??=res.provenance.snapshot_id;
   const actual=Object.fromEntries(res.options.map(o=>[o.value,o.series_count]));
   const expected=q.expected_counts;const checks={counts:Object.keys(actual).length===Object.keys(expected).length&&Object.entries(expected).every(([k,v])=>Object.hasOwn(actual,k)&&actual[k]===v),total:res.provenance.matched_series_count===q.expected_total,status:res.status===q.response.status,snapshot:res.provenance.snapshot_id===snapshot,timestamp:res.provenance.cache_timestamp===audit.cache_timestamp,digest:res.provenance.source_digest===cap.source_digest};
   rows.push({request:req,response:res,checks,passed:Object.values(checks).every(Boolean),latency_ms:performance.now()-started});
  }catch(e){rows.push({request:req,passed:false,code:code(e),latency_ms:performance.now()-started});}
  save();
 }
 const base:DiscoveryRequest={...parseRequest(audit.queries[0].request),request_id:randomUUID()};delete base.snapshot_id;
 const errors:Record<string,unknown>[]=[];report.errors=errors;
 async function reject(name:string,expected:string,fn:()=>Promise<unknown>){try{await fn();errors.push({name,passed:false,expected});}catch(e){errors.push({name,expected,actual:code(e),passed:code(e)===expected});}}
 await reject("stale snapshot","SNAPSHOT_CHANGED",()=>c.discover({...base,snapshot_id:randomUUID()},cap.source_digest));
 const wrong=createDiscoveryClient({...process.env,IAM_DISCOVERY_API_KEY:randomUUID()})!;
 await reject("wrong key","UNAUTHENTICATED",()=>wrong.capabilities());
 await reject("invalid request","INVALID_REQUEST",()=>c.discover({...base,filters:{}}));
 report.summary={queries_passed:rows.filter(r=>r.passed===true).length,queries_total:rows.length,errors_passed:errors.filter(r=>r.passed===true).length,errors_total:errors.length};
 report.complete=true;report.passed=rows.length===10&&rows.every(r=>r.passed===true)&&errors.length===3&&errors.every(r=>r.passed===true);
}catch(e){report.blocked=code(e);console.error("Discovery audit blocked; verify service readiness and matching Phase 2 reference.");}
save();console.log(JSON.stringify({complete:report.complete,passed:report.passed,summary:report.summary,output:out}));if(!report.passed)process.exitCode=1;
