/** Two live bounded native Results lookups; then replay the captured adapter rows through
 * the real handleTurn in each routing configuration. Not an HTTP/SQLite or LLM benchmark.
 */
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync } from "node:fs";
import { resolve, dirname, basename, relative, isAbsolute, join } from "node:path";
import { config } from "../apps/server/src/config.ts";
import { liveResults, type Results } from "../apps/server/src/tools/results.ts";
import { handleTurn } from "../apps/server/src/turn/turn.ts";
import type { Conversation, Filters, ResultRow } from "../apps/server/src/shared/types.ts";
import { explicitModelAvailability } from "../apps/server/src/turn/model-availability.ts";

const sha=(x: string|Buffer)=>createHash("sha256").update(x).digest("hex");
const bytes=readFileSync(new URL("./benchmark/freeze-v2/candidates-v2.json",import.meta.url));
assert.equal(sha(bytes),"7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1");
type Case={id:string;turns:string[];workspace_code:string;bindings:{model:string};expected:{turns:{target:string;options:string[]}[]}};
const ids=["CTX-05","CTX-09","CTX-13","CTX-17"];
const cases:Case[]=JSON.parse(bytes.toString()).scenarios.filter((c:Case)=>ids.includes(c.id));
assert.equal(cases.length,4);
const root=realpathSync(process.cwd());
assert.ok(process.argv[2],"provide a fresh output directory outside the repository");
const out=resolve(process.argv[2]!);const parent=realpathSync(dirname(out));
for(const repo of [root,resolve(root,"../iam-data-chatbot")]){const rel=relative(repo,join(parent,basename(out)));assert.ok(rel===".."||rel.startsWith("../")||isAbsolute(rel),"output must be outside repositories");}
assert.ok(!existsSync(out));
process.umask(0o077);mkdirSync(out,{mode:0o700});
const write=(name:string,value:unknown)=>writeFileSync(join(out,name),JSON.stringify(value,null,2)+"\n",{flag:"wx",mode:0o600});
const endpoint="https://api.iamparis.eu/results/";
assert.equal(config.resultsUrl.replace(/\/$/,"")+"/results/",endpoint,"unexpected native results endpoint");
const sourceModels=["ATOM","OSeMOSYS-GR"];
const sourceRows=new Map<string,ResultRow[]>();
const originalFetch=globalThis.fetch;let sourceStage=true,requests=0,unexpected=0;
const receipts:unknown[]=[],diagnostics:unknown[]=[];let passed=0;
const deny=async():Promise<never>=>{unexpected++;throw Error("unexpected classifier or native API call");};
globalThis.fetch=async (url,init)=>{
 if(!sourceStage){unexpected++;throw Error("network forbidden during replay");}
 assert.equal(String(url),endpoint);assert.equal(init?.method,"POST");
 const body=JSON.parse(String(init?.body));assert.deepEqual(body,{workspace_code:["decarb-potentials"],modelName:[sourceModels[requests]],limit:1000,offset:0});
 assert.ok(++requests<=2);return originalFetch(url,init);
};
try {
 const api=liveResults();if (!api.exactRows) throw Error("Missing exactRows adapter");
 for(const model of sourceModels){
  const rows=await api.exactRows({workspace_code:["decarb-potentials"],modelName:[model]});
  const name=`${model}-adapter-rows.json`;write(name,rows);sourceRows.set(model,rows);
  const receipt={model,adapter_rows:rows.length,file:name,sha256:sha(readFileSync(join(out,name)))};receipts.push(receipt);console.log("LIVE ADAPTER ROWS",JSON.stringify(receipt));
 }
 assert.equal(requests,2);sourceStage=false;
 const replayApi:Results={distinct:deny,rows:deny,models:deny,exactRows:async(f:Filters)=>{assert.deepEqual(f.workspace_code,["decarb-potentials"]);assert.equal(Object.keys(f).length,2);assert.equal(f.modelName?.length,1);const rows=sourceRows.get(f.modelName![0]!);if (!rows) throw Error("Unknown exact model scope");return structuredClone(rows);}};
 for(const hybrid of [false,true]){
  const mode=hybrid?"hybrid-enabled":"native";
  for(const key of ["IAM_HYBRID_DISCOVERY_ENABLED","IAM_DISCOVERY_ACTIVE_ENABLED","IAM_DISCOVERY_EXPLICIT_MODEL_SCENARIO_ENABLED","IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED","IAM_DISCOVERY_EXPLICIT_YEAR_ENABLED","IAM_DISCOVERY_EXPLICIT_CONTEXT_ENABLED"])process.env[key]=hybrid?"1":"0";
  process.env.IAM_HYBRID_DISCOVERY_MODE=hybrid?"active":"off";process.env.IAM_DISCOVERY_SHADOW_ENABLED="0";
  for(const c of cases){
   let history:Conversation={id:randomUUID(),title:c.id,messages:[]};
   const s=explicitModelAvailability(c.turns[0]!);if (!s) throw Error("Unexpected frozen grammar");assert.equal(s.model,c.bindings.model);assert.equal(s.workspace,c.workspace_code);
   for(const [i,text] of c.turns.entries()){
    const before=JSON.stringify(history);const reply=await handleTurn(history,{text},replayApi,deny);
    const expected=[...c.expected.turns[i]!.options].sort();
    const matches=reply.kind==="answer"&&JSON.stringify(reply.facts)===JSON.stringify(expected)&&JSON.stringify(reply.filters)===JSON.stringify({workspace_code:[s.workspace],modelName:[s.model]})&&reply.trace.some(t=>t.subject==="native-model-availability"&&t.choice===c.expected.turns[i]!.target&&t.outcome==="accepted")&&!reply.discovery&&!reply.plan&&!reply.options&&!reply.token&&JSON.stringify(history)===before;
    passed+=Number(matches);diagnostics.push({mode,case_id:c.id,turn:i+1,text,expected,reply,reference_agreement:matches});
    console.log("CONTEXT REPLAY",JSON.stringify({mode,case_id:c.id,turn:i+1,expected_count:expected.length,actual_count:reply.facts?.length??0,reference_agreement:matches,kind:reply.kind}));
    history.messages.push({id:randomUUID(),role:"user",text},{id:randomUUID(),role:"assistant",text:reply.text,reply});history=JSON.parse(JSON.stringify(history)) as Conversation;
   }
  }
 }
} catch(e){console.error("CHECK STOP:",e instanceof Error?e.name:"unknown");process.exitCode=1;}
finally{globalThis.fetch=originalFetch;write("context-replay-diagnostics.json",diagnostics);const summary={state:passed===16&&unexpected===0&&requests===2?"candidate_agreement_unscored":"not_validated",live_native_source_requests:requests,full_turn_replays:diagnostics.length,reference_matches:passed,unexpected_calls:unexpected,source_receipts:receipts,official_scoring_allowed:false};write("summary.json",summary);console.log(JSON.stringify(summary,null,2));if(summary.state!=="candidate_agreement_unscored")process.exitCode=1;else console.log("=== MODEL AVAILABILITY LIVE-SOURCE REPLAY COMPLETE ===");}
