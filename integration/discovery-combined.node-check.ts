/** Controlled combined active-router matrix. No network or official scoring. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { executeActiveDiscovery, type ActiveOutcome } from '../apps/server/src/integrations/discovery-v1/active.ts';
import { targets, errorStatus, type ErrorCode, type DiscoveryRequest } from '../apps/server/src/integrations/discovery-v1/schema.ts';
const bytes=readFileSync(new URL('./benchmark/freeze-v2/candidates-v2.json',import.meta.url));
assert.equal(createHash('sha256').update(bytes).digest('hex'),'7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1');
type Case={id:string;turns:string[];scope:Record<string,string[]>;expected:string[]};
const cases:Case[]=JSON.parse(bytes.toString()).scenarios;
const pick=(id:string)=>{const c=cases.find(x=>x.id===id);assert.ok(c);return c;};
const flags=['IAM_DISCOVERY_EXPLICIT_MODEL_SCENARIO_ENABLED','IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED','IAM_DISCOVERY_EXPLICIT_YEAR_ENABLED','IAM_DISCOVERY_EXPLICIT_CONTEXT_ENABLED'] as const;
const env:Record<string,string>={IAM_HYBRID_DISCOVERY_ENABLED:'1',IAM_HYBRID_DISCOVERY_MODE:'active',IAM_DISCOVERY_ACTIVE_ENABLED:'1',IAM_DISCOVERY_SHADOW_ENABLED:'0',IAM_DISCOVERY_BASE_URL:'http://127.0.0.1:8000',IAM_DISCOVERY_API_KEY:'synthetic-secret',IAM_DISCOVERY_ACTIVE_BUDGET_MS:'1000',...Object.fromEntries(flags.map(k=>[k,'1']))};
const digest='a'.repeat(64), snapshot='00000000-0000-4000-8000-000000000001';
const caps={schema_version:'1.0',engine:'iam-data-chatbot',discovery:{targets:[...targets],max_options:500,year_modes:['all','discrete','range'],stateful:false},source_digest:digest};
const fresh=()=>({id:'c',title:'combined',messages:[] as Record<string,unknown>[]});
const json=(x:unknown,status=200)=>new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json'}});
function payload(req:DiscoveryRequest, empty=false){const {snapshot_id:_pin,...base}=req;const values=empty?[]:req.target==='year'?['2005','2050']:['synthetic-option'];return {...base,engine:'iam-data-chatbot',status:empty?'no_data':'ok',options:values.map(value=>({value,label:value,series_count:1})),provenance:{snapshot_id:snapshot,cache_timestamp:null,source_digest:digest,matched_series_count:empty?0:1}};}
const transient=new Set(['TRANSPORT','TIMEOUT','RATE_LIMITED','NOT_READY','DEADLINE_EXCEEDED']);
type Fault='ok'|'no_data'|'TRANSPORT'|'TIMEOUT'|'wrong_scope'|'wrong_digest'|'wrong_snapshot'|'malformed'|'bad_caps'|'caps_digest'|ErrorCode;
function remote(fault:Fault='ok') {const requests:DiscoveryRequest[]=[];let calls=0;const transport:typeof fetch=async(url,init)=>{calls++;if(String(url).endsWith('/capabilities')){
  if(fault==='TRANSPORT')throw Error('synthetic-secret');
  if(fault==='TIMEOUT')return await new Promise<Response>((_,reject)=>{const signal=init?.signal;assert.ok(signal);if(signal.aborted)reject(Error('aborted'));else signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true});});
  return json(fault==='bad_caps'?{}:fault==='caps_digest'?{...caps,source_digest:'b'.repeat(64)}:caps);
}assert.ok(String(url).endsWith('/discovery'));const req=JSON.parse(String(init?.body)) as DiscoveryRequest;requests.push(req);
  if(Object.hasOwn(errorStatus,fault)){const code=fault as ErrorCode;return json({schema_version:'1.0',request_id:req.request_id,code,message:'synthetic-secret',retryable:transient.has(code)},errorStatus[code]);}
  if(fault==='malformed')return new Response('bad json',{headers:{'Content-Type':'application/json'}});
  const p=payload(req,fault==='no_data');if(fault==='wrong_scope')p.filters={...p.filters,workspace_code:['wrong']};if(fault==='wrong_digest')p.provenance.source_digest='b'.repeat(64);if(fault==='wrong_snapshot')p.provenance.snapshot_id='00000000-0000-4000-8000-000000000002';return json(p);
};return {transport,requests,calls:()=>calls};}
function answer(out:ActiveOutcome|undefined){assert.ok(out?.kind==='reply'&&out.reply.kind==='answer'&&out.reply.discovery);assert.equal(out.reply.trace.at(-1)?.outcome,'accepted');return out.reply;}
function error(out:ActiveOutcome|undefined,code:string){assert.ok(out?.kind==='reply'&&'discovery_error' in out.reply);assert.equal(out.reply.discovery_error.code,code);assert.equal(out.reply.kind,'error');assert.equal(out.reply.trace.at(-1)?.reason,`${code}; failed closed`);assert.ok(!Object.hasOwn(out.reply,'discovery'));assert.ok(!JSON.stringify(out).includes('synthetic-secret'));}
const followup='And which years are available for the same scope across all source units?';
async function prior(){const c=fresh(),text=pick('MODEL-09').turns[0],m=remote(),r=answer(await executeActiveDiscovery(c,{text},env,m.transport));c.messages.push({role:'user',text},{role:'assistant',text:r.text,reply:r});return c;}
function legacy(){const filters=pick('YEAR-10').scope,draft={filters:structuredClone(filters),years:[] as string[],goal:'Explicit scope'},row={workspace_code:'afolu',variable:'Agricultural Demand',region:'Africa_Eastern',modelName:'GCAM-PR 7.0',scenario:'Cons_All',unit:'million t DM/yr',years:{'2005':1,'2050':2}};return {draft,pending:{kind:'review',token:'token'},messages:[{role:'assistant',reply:{kind:'result',token:'token',filters:structuredClone(filters),years:[],plan:{version:1,filters:structuredClone(filters),years:['2005','2050'],rows:[row]},state:{draft:structuredClone(draft),pending:{kind:'review'}}}}]};}
const routes=[{id:'MODEL-09',bit:0,target:'modelName'},{id:'SCENARIO-09',bit:0,target:'scenario'},{id:'VARIABLE-04',bit:1,target:'variable'},{id:'REGION-04',bit:1,target:'region'},{id:'YEAR-10',bit:2,target:'year'}] as const;
for(const master of ['0','1'])for(const mode of ['off','shadow','active'])for(const active of ['0','1'])test(`flag matrix master=${master} mode=${mode} active=${active}`,async()=>{
  const history=await prior();let checked=0;
  for(let mask=0;mask<16;mask++){const e={...env,IAM_HYBRID_DISCOVERY_ENABLED:master,IAM_HYBRID_DISCOVERY_MODE:mode,IAM_DISCOVERY_ACTIVE_ENABLED:active,...Object.fromEntries(flags.map((k,i)=>[k,mask&(1<<i)?'1':'0']))};const on=master==='1'&&mode==='active'&&active==='1';
    const check=async(c:unknown,text:string,eligible:boolean,target:string,filters:unknown,pin=false)=>{const before=structuredClone(c),m=remote(),out=await executeActiveDiscovery(c,{text},e,m.transport);if(eligible){const reply=answer(out);assert.equal(reply.discovery.target,target);assert.deepEqual(m.requests[0].filters,filters);assert.deepEqual(m.requests[0].years,{mode:'all'});assert.equal(m.requests[0].snapshot_id,pin?snapshot:undefined);assert.equal(m.calls(),2);}else{assert.equal(out,undefined);assert.equal(m.calls(),0);}assert.deepEqual(c,before);checked++;};
    for(const r of routes){const s=pick(r.id);await check(fresh(),s.turns[0],on&&Boolean(mask&(1<<r.bit)),r.target,s.scope);}
    await check(history,followup,on&&Boolean(mask&1)&&Boolean(mask&8),'year',pick('MODEL-09').scope,true);
    await check(legacy(),'Which years are available for this across all source units?',on,'year',pick('YEAR-10').scope);
    await check(fresh(),pick('SCI-01').turns[0],false,'',null);
  }assert.equal(checked,128);
});
const faults:readonly Fault[]=['TRANSPORT','TIMEOUT','RATE_LIMITED','NOT_READY','DEADLINE_EXCEEDED','SOURCE_CONFLICT','SNAPSHOT_CHANGED','UNAUTHENTICATED','SCOPE_TOO_BROAD','INTERNAL_ERROR','INVALID_REQUEST','wrong_scope','wrong_digest','malformed','bad_caps'];
for(const route of [...routes.map(r=>r.id),'context','legacy'])test(`fault matrix and recovery ${route}`,async()=>{
  const c=route==='context'?await prior():route==='legacy'?legacy():fresh();const text=route==='context'?followup:route==='legacy'?'Which years are available for this across all source units?':pick(route).turns[0];const before=structuredClone(c);
  for(const fault of faults){const m=remote(fault);const out=await executeActiveDiscovery(c,{text},{...env,IAM_DISCOVERY_ACTIVE_BUDGET_MS:'400'},m.transport);const code=['wrong_scope','wrong_digest','malformed','bad_caps'].includes(fault)?'INVALID_RESPONSE':fault;
    if(route==='legacy'&&transient.has(code)){assert.ok(out?.kind==='fallback');assert.equal(out.trace.reason,`${code}; native fallback`);}else error(out,code);
    assert.equal(m.calls(),['TRANSPORT','TIMEOUT','bad_caps'].includes(fault)?1:2);assert.deepEqual(c,before);
    const recovery=remote();answer(await executeActiveDiscovery(c,{text},env,recovery.transport));assert.equal(recovery.calls(),2);assert.deepEqual(c,before);
  }
  const empty=remote('no_data');const r=answer(await executeActiveDiscovery(c,{text},env,empty.transport));assert.equal(r.discovery.status,'no_data');assert.deepEqual(r.discovery.options,[]);assert.equal(empty.calls(),2);assert.deepEqual(c,before);
});
test('context digest change before POST and wrong pinned response fail closed',async()=>{const c=await prior();for(const [fault,code,count] of [['caps_digest','SNAPSHOT_CHANGED',1],['wrong_snapshot','INVALID_RESPONSE',2]] as const){const m=remote(fault);error(await executeActiveDiscovery(c,{text:followup},env,m.transport),code);assert.equal(m.calls(),count);}answer(await executeActiveDiscovery(c,{text:followup},env,remote().transport));});
