import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { handleTurn } from './turn.ts';
import { scientificRequest } from './scientific-binding.ts';
import { targets, errorStatus, type ErrorCode, type DiscoveryRequest } from '../integrations/discovery-v1/schema.ts';
import type { Conversation, Reply, ResultRow } from '../shared/types.ts';
const bytes=readFileSync(new URL('../../../../integration/benchmark/freeze-v2/candidates-v2.json',import.meta.url));
if(createHash('sha256').update(bytes).digest('hex')!=='7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1')throw Error('frozen dataset mismatch');
const cases: {id:string;turns:string[];scope:Record<string,string[]>}[]=JSON.parse(bytes.toString()).scenarios;
const pick=(id:string)=>{const s=cases.find(c=>c.id===id);if(!s)throw Error('missing fixture');return s;};
const flags=['IAM_DISCOVERY_EXPLICIT_MODEL_SCENARIO_ENABLED','IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED','IAM_DISCOVERY_EXPLICIT_YEAR_ENABLED','IAM_DISCOVERY_EXPLICIT_CONTEXT_ENABLED'];
function configure(){for(const k of ['IAM_HYBRID_DISCOVERY_ENABLED','IAM_DISCOVERY_ACTIVE_ENABLED',...flags])vi.stubEnv(k,'1');vi.stubEnv('IAM_HYBRID_DISCOVERY_MODE','active');vi.stubEnv('IAM_DISCOVERY_SHADOW_ENABLED','0');vi.stubEnv('IAM_DISCOVERY_BASE_URL','http://127.0.0.1:8000');vi.stubEnv('IAM_DISCOVERY_API_KEY','synthetic-secret');vi.stubEnv('IAM_DISCOVERY_ACTIVE_BUDGET_MS','1000');}
const digest='a'.repeat(64), snapshot='00000000-0000-4000-8000-000000000001';
const caps={schema_version:'1.0',engine:'iam-data-chatbot',discovery:{targets:[...targets],max_options:500,year_modes:['all','discrete','range'],stateful:false},source_digest:digest};
const json=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers:{'Content-Type':'application/json'}});
type Fault='ok'|'no_data'|'TRANSPORT'|'wrong_scope'|ErrorCode;
function remote(fault:Fault='ok'){const requests:DiscoveryRequest[]=[];const fetcher=vi.fn(async(url:string,init?:RequestInit)=>{if(String(url).endsWith('/capabilities')){if(fault==='TRANSPORT')throw Error('synthetic-secret');return json(caps);}if(!String(url).endsWith('/discovery'))throw Error('unexpected path');const req=JSON.parse(String(init?.body)) as DiscoveryRequest;requests.push(req);if(Object.hasOwn(errorStatus,fault)){const code=fault as ErrorCode;return json({schema_version:'1.0',request_id:req.request_id,code,message:'synthetic-secret',retryable:['RATE_LIMITED','NOT_READY','DEADLINE_EXCEEDED'].includes(code)},errorStatus[code]);}const {snapshot_id:_pin,...base}=req;const values=fault==='no_data'?[]:req.target==='year'?['2005','2050']:['synthetic-option'];return json({...base,filters:fault==='wrong_scope'?{...base.filters,workspace_code:['wrong']}:base.filters,engine:'iam-data-chatbot',status:values.length?'ok':'no_data',options:values.map(value=>({value,label:value,series_count:1})),provenance:{snapshot_id:snapshot,cache_timestamp:null,source_digest:digest,matched_series_count:values.length?1:0}});});vi.stubGlobal('fetch',fetcher);return {fetcher,requests};}
const fresh=():Conversation=>({id:'combined',title:'combined',messages:[]});
function setup(){const denied=vi.fn(async():Promise<never>=>{throw Error('unexpected native or classifier call');});return {denied,api:{distinct:denied,rows:denied,exactRows:denied,models:denied}};}
const followup='And which years are available for the same scope across all source units?';
function remember(c:Conversation,text:string,r:Reply){c.messages.push({id:'u',role:'user',text},{id:'a',role:'assistant',text:r.text,reply:r});}
const activeTrace=(r:Reply)=>r.trace.find(x=>x.subject==='hybrid-discovery-active');
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe('Phase 4G.6e.5e.4 combined full-turn fault protection',()=>{
  for(const id of ['MODEL-09','SCENARIO-09','VARIABLE-04','REGION-04','YEAR-10','context'])it(`${id} fail closed and recover with every opt-in`,async()=>{
    configure();const c=fresh(),{denied,api}=setup();let text:string;
    if(id==='context'){text=pick('MODEL-09').turns[0];remote();const prior=await handleTurn(c,{text},api,denied);expect(prior).toHaveProperty('discovery.status','ok');remember(c,text,prior);text=followup;}else text=pick(id).turns[0];
    const before=structuredClone(c);
    for(const [fault,code,calls] of [['TRANSPORT','TRANSPORT',1],['RATE_LIMITED','RATE_LIMITED',2],['SOURCE_CONFLICT','SOURCE_CONFLICT',2],['wrong_scope','INVALID_RESPONSE',2]] as const){
      const m=remote(fault);const r=await handleTurn(c,{text},api,denied);expect(r.kind).toBe('error');expect(r).toHaveProperty('discovery_error.code',code);expect(r).not.toHaveProperty('discovery');expect(activeTrace(r)?.reason).toBe(`${code}; failed closed`);expect(JSON.stringify(r)).not.toContain('synthetic-secret');expect(m.fetcher).toHaveBeenCalledTimes(calls);expect(c).toEqual(before);
      const recovery=remote();const next=await handleTurn(c,{text},api,denied);expect(next).toHaveProperty('discovery.status','ok');expect(activeTrace(next)?.outcome).toBe('accepted');expect(recovery.fetcher).toHaveBeenCalledTimes(2);if(id==='context')expect(recovery.requests[0].snapshot_id).toBe(snapshot);expect(c).toEqual(before);
    }
    const empty=remote('no_data');const r=await handleTurn(c,{text},api,denied);expect(r).toHaveProperty('discovery.status','no_data');expect(r).toHaveProperty('discovery.options',[]);expect(empty.fetcher).toHaveBeenCalledTimes(2);expect(denied).not.toHaveBeenCalled();expect(c).toEqual(before);
  });
  it('deterministic scientific value with all 16 explicit flag subsets',async()=>{configure();const text=pick('SCI-01').turns[0],req=scientificRequest(text);if(!req)throw Error('missing scientific intent');const row:ResultRow={...req.scope,years:{'2005':12}};const {denied,api}=setup();vi.stubGlobal('fetch',denied);for(let mask=0;mask<16;mask++){flags.forEach((k,i)=>vi.stubEnv(k,mask&(1<<i)?'1':'0'));const c=fresh(),before=structuredClone(c),exactRows=vi.fn(async()=>[row]);const r=await handleTurn(c,{text},{...api,exactRows},denied);expect(r.kind).toBe('answer');expect(r.text).toContain('12 million t DM/yr');expect(r).not.toHaveProperty('discovery');expect(activeTrace(r)).toBeUndefined();expect(exactRows).toHaveBeenCalledTimes(1);expect(c).toEqual(before);}expect(denied).not.toHaveBeenCalled();});
});
