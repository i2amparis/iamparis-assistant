import {afterEach,describe,it,expect,vi} from 'vitest';
import {handleTurn} from './turn.ts';
import type {Conversation,Filters} from '../shared/types.ts';
import type {Results} from '../tools/results.ts';
const ws='decarb-potentials';
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
describe('exact single entity route via handleTurn',()=>{
 for(const active of [false,true])for(const [d,v] of [['model','Synthetic missing M'],['scenario','Synthetic missing S'],['variable','Synthetic|V'],['region','Synthetic R'],['year','9999']])it(`${d}, hybrid=${active}`,async()=>{
  for(const k of ['IAM_HYBRID_DISCOVERY_ENABLED','IAM_DISCOVERY_ACTIVE_ENABLED','IAM_DISCOVERY_EXPLICIT_MODEL_SCENARIO_ENABLED','IAM_DISCOVERY_EXPLICIT_VARIABLE_REGION_ENABLED','IAM_DISCOVERY_EXPLICIT_YEAR_ENABLED','IAM_DISCOVERY_EXPLICIT_CONTEXT_ENABLED'])vi.stubEnv(k,active?'1':'0');vi.stubEnv('IAM_HYBRID_DISCOVERY_MODE',active?'active':'off');vi.stubEnv('IAM_DISCOVERY_SHADOW_ENABLED','0');
  const deny=vi.fn(async():Promise<never>=>{throw Error('unexpected');});vi.stubGlobal('fetch',deny);const exactAvailabilityRows=vi.fn(async(_f:Filters)=>[]);const api:Results={distinct:deny,rows:deny,models:deny,exactRows:deny,exactAvailabilityRows};
  const c:Conversation={id:'c',title:'c',messages:[],draft:{goal:'old',filters:{modelName:['old']},years:['2030']}},before=structuredClone(c);
  const r=await handleTurn(c,{text:`In workspace ${ws}, What data are available for ${d} ${v}?`},api,deny);
  expect(r.text).toContain(v);expect(c).toEqual(before);expect(deny).not.toHaveBeenCalled();expect(r.discovery).toBeUndefined();
  if(d==='year'){expect(r.kind).toBe('error');expect(r.years).toEqual([v]);expect(r.text).toContain('invalid_filter');expect(exactAvailabilityRows).not.toHaveBeenCalled();}
  else{const filters={workspace_code:[ws],[d==='model'?'modelName':d]:[v]};expect(r.kind).toBe('answer');expect(r.facts).toEqual([]);expect(r.filters).toEqual(filters);expect(exactAvailabilityRows).toHaveBeenCalledTimes(1);expect(exactAvailabilityRows).toHaveBeenCalledWith(filters);}
 });
});
