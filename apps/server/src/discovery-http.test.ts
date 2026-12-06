import { afterEach, describe, expect, it, vi } from "vitest";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serve } from "@hono/node-server";
import { createApp } from "./app.ts";
import { openStore } from "./db/store.ts";
import { verifiedConversationScope } from "./integrations/discovery-v1/context.ts";
import { targets, type DiscoveryRequest, type DiscoveryResponse } from "./integrations/discovery-v1/schema.ts";
import type { Choose } from "./jev/client.ts";
import type { Conversation, ResultRow, TurnInput } from "./shared/types.ts";
import type { Results } from "./tools/results.ts";

// A fresh analysis through the real HTTP handler, not a pre-seeded conversation.
// Controlled native data/classifier; the optional live test replaces only the Python transport.
const row: ResultRow = {workspace_code:"world-headed",variable:"Capacity|Electricity|Wind",region:"EU",modelName:"gcam",scenario:"PR_Baseline",unit:"GW",years:{"2030":0,"2050":20}};
const initialText = "Show wind electricity capacity in EU using GCAM under PR_Baseline in the world study";
const discoveryText = "Which years have data for this across all source units?";
const digest = "a".repeat(64), snapshot = "00000000-0000-4000-8000-000000000001";
const mockKey = "fixture-key-never-expose";
const mockOrigin = "http://127.0.0.1:8000";
const response = (x: unknown, status=200) => new Response(JSON.stringify(x),{status,headers:{"Content-Type":"application/json"}});
const cleanup: Array<()=>void> = [];
const choose: Choose = async questions=>Object.fromEntries(Object.entries(questions).map(([k,q])=>{
  const wanted: Record<string,string> = {route:"analysis",study:row.workspace_code!};
  const choice = q.options.find(o=>o.id===wanted[k])?.id;
  return [k,{question:q.question,options:q.options,probabilities:choice?{[choice]:0.99}:{},choice,noneProbability:choice?0.01:0.99,ms:0,source:"jev"}];
}));
function mode(active=true){
  vi.stubEnv("IAM_HYBRID_DISCOVERY_ENABLED",active?"1":"0");
  vi.stubEnv("IAM_HYBRID_DISCOVERY_MODE",active?"active":"off");
  vi.stubEnv("IAM_DISCOVERY_ACTIVE_ENABLED",active?"1":"0");
  vi.stubEnv("IAM_DISCOVERY_SHADOW_ENABLED","0");
  vi.stubEnv("IAM_DISCOVERY_ACTIVE_BUDGET_MS","5000");
}
function mockConfig(){vi.stubEnv("IAM_DISCOVERY_API_KEY",mockKey);vi.stubEnv("IAM_DISCOVERY_BASE_URL",mockOrigin);}
function native(){
  const distinct = vi.fn<Results["distinct"]>(async dimension=>[row[dimension]!]);
  const rows = vi.fn<Results["rows"]>(async filters=>Object.entries(filters).every(([key,values])=>!values?.length||values.includes(row[key as keyof ResultRow] as string))?[structuredClone(row)]:[]);
  return {distinct,rows};
}
function setup(){
  const dir=mkdtempSync(join(tmpdir(),"iam-phase4f-")),path=join(dir,"test.db"),api=native(),classifier=vi.fn(choose);
  let store=openStore(path);
  cleanup.push(()=>{try{store.close();}finally{rmSync(dir,{recursive:true,force:true});}});
  let app=createApp(store,api,classifier);
  return {api,classifier,get app(){return app;},reopen(){store.close();store=openStore(path);app=createApp(store,api,classifier);}};
}
type App = ReturnType<typeof createApp>;
type Requester = (path:string, init?:RequestInit)=>Promise<Response>;
const local = (app:App):Requester => async (path,init)=>await app.request("http://localhost"+path,init);
const headers = (session:string)=>({"Content-Type":"application/json","X-IAMPARIS-Session":session});
async function create(request:Requester, session:string){const r=await request("/api/conversations",{method:"POST",headers:headers(session)});expect(r.status).toBe(201);return await r.json() as Conversation;}
const route = (id:string)=>`/api/conversations/${id}`;
async function turn(request:Requester,c:Conversation,session:string,input:TurnInput){const r=await request(route(c.id)+"/turn",{method:"POST",headers:headers(session),body:JSON.stringify(input)});expect(r.status).toBe(200);expect(r.headers.get("cache-control")).toBe("no-store");return await r.json() as Conversation;}
async function read(request:Requester,c:Conversation,session:string){const r=await request(route(c.id),{headers:headers(session)});expect(r.status).toBe(200);return await r.json() as Conversation;}
function last(c:Conversation){const reply=c.messages.at(-1)?.reply;expect(reply).toBeDefined();return reply!;}
async function seed(request:Requester,session:string){
  const created=await create(request,session),c=await turn(request,created,session,{text:initialText});
  expect(c.messages).toHaveLength(2);expect(last(c).kind).toBe("result");expect(last(c).plan?.rows).toEqual([row]);
  expect(c.draft?.assumed??[]).toEqual([]);
  expect(verifiedConversationScope(c,{text:discoveryText})).toMatchObject({origin:"verified-raw-scope",filters:{workspace_code:["world-headed"],variable:[row.variable],region:["EU"],modelName:["gcam"],scenario:["PR_Baseline"]},years:{mode:"all"}});
  return c;
}
function preserved(before:Conversation,after:Conversation){
  expect(after.id).toBe(before.id);expect(after.session).toBe(before.session);expect(after.title).toBe(before.title);
  expect(after.draft).toEqual(before.draft);expect(after.pending).toEqual(before.pending);
  expect(after.brief).toEqual(before.brief);expect(after.finder).toEqual(before.finder);expect(after.subject).toEqual(before.subject);
  expect(after.messages).toHaveLength(before.messages.length+2);expect(after.messages.slice(0,before.messages.length)).toEqual(before.messages);
}
function mockRemote(kind:"ok"|"no_data"|"invalid"|"transport"="ok"){
  const requests:DiscoveryRequest[]=[];
  const remote=vi.fn(async (url:string,init?:RequestInit)=>{
    expect(new Headers(init?.headers).get("x-api-key")).toBe(mockKey);
    expect(new Headers(init?.headers).has("x-iamparis-session")).toBe(false);
    if(kind==="transport")throw Error(mockKey);
    if(url===mockOrigin+"/api/v1/capabilities")return response({schema_version:"1.0",engine:"iam-data-chatbot",discovery:{targets:[...targets],max_options:500,year_modes:["all","discrete","range"],stateful:false},source_digest:digest});
    expect(url).toBe(mockOrigin+"/api/v1/discovery");
    const request=JSON.parse(String(init?.body)) as DiscoveryRequest;requests.push(request);
    return response({...request,engine:"iam-data-chatbot",status:kind==="no_data"?"no_data":"ok",options:kind==="no_data"?[]:[{value:"2030",label:"2030",series_count:1},{value:"2050",label:"2050",series_count:1}],provenance:{snapshot_id:snapshot,cache_timestamp:null,source_digest:kind==="invalid"?"b".repeat(64):digest,matched_series_count:kind==="no_data"?0:1}});
  });
  vi.stubGlobal("fetch",remote);return {remote,requests};
}
function activeChoice(c:Conversation){return last(c).trace.find(d=>d.subject==="hybrid-discovery-active");}
function assertReadOnly(c:Conversation){for(const key of ["plan","options","token","actions","url"])expect(last(c)).not.toHaveProperty(key);expect(JSON.stringify(c)).not.toContain(mockKey);}
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();for(const f of cleanup.splice(0))f();});

describe("Phase 4F HTTP conversation integration",()=>{
  it("creates native result, delegates, persists provenance, and reloads SQLite",async()=>{
    mode();mockConfig();const {remote,requests}=mockRemote(),s=setup(),session=randomUUID();let request=local(s.app);
    const before=await seed(request,session);expect(remote).not.toHaveBeenCalled();s.api.rows.mockClear();s.api.distinct.mockClear();s.classifier.mockClear();
    // Force a real DB close/reopen before delegation; do not rely on an in-memory object.
    s.reopen();request=local(s.app);expect(await read(request,before,session)).toEqual(before);
    const after=await turn(request,before,session,{text:discoveryText});preserved(before,after);assertReadOnly(after);
    expect(last(after).kind).toBe("answer");expect(last(after)).toHaveProperty("discovery.status","ok");expect(last(after)).toHaveProperty("discovery.provenance.source_digest",digest);expect(last(after)).toHaveProperty("discovery.provenance.snapshot_id",snapshot);
    expect(activeChoice(after)?.choice).toBe("python-discovery");expect(last(after).text).toContain("all source units");expect(remote).toHaveBeenCalledTimes(2);
    expect(requests).toHaveLength(1);expect(requests[0]).toMatchObject({target:"year",filters:before.draft!.filters,years:{mode:"all"}});
    expect(Object.keys(requests[0]!).sort()).toEqual(["filters","request_id","schema_version","target","years"]);
    expect(s.api.rows).not.toHaveBeenCalled();expect(s.api.distinct).not.toHaveBeenCalled();expect(s.classifier).not.toHaveBeenCalled();
    s.reopen();expect(await read(local(s.app),after,session)).toEqual(after);
  });
  it("isolates sessions and refuses cross-session turns before calling either engine",async()=>{
    mode();mockConfig();const {remote}=mockRemote(),s=setup(),request=local(s.app),a=randomUUID(),b=randomUUID();const c=await seed(request,a),other=await create(request,b);s.api.rows.mockClear();s.api.distinct.mockClear();
    expect((await request(route(c.id),{headers:headers(b)})).status).toBe(404);
    expect((await request(route(c.id)+"/turn",{method:"POST",headers:headers(b),body:JSON.stringify({text:discoveryText})})).status).toBe(404);
    expect((await request(route(c.id)+"/turn",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:discoveryText})})).status).toBe(401);
    const listed=await (await request("/api/conversations",{headers:headers(b)})).json() as Array<{id:string}>;expect(listed.map(x=>x.id)).toEqual([other.id]);
    expect(await read(request,c,a)).toEqual(c);expect(await read(request,other,b)).toEqual(other);expect(remote).not.toHaveBeenCalled();expect(s.api.rows).not.toHaveBeenCalled();expect(s.api.distinct).not.toHaveBeenCalled();
  });
  it("keeps valid no_data read-only, without native fallback",async()=>{
    mode();mockConfig();const {remote}=mockRemote("no_data"),s=setup(),request=local(s.app),session=randomUUID();const before=await seed(request,session);s.api.rows.mockClear();s.api.distinct.mockClear();
    const after=await turn(request,before,session,{text:discoveryText});preserved(before,after);assertReadOnly(after);expect(last(after)).toHaveProperty("discovery.status","no_data");expect(last(after)).toHaveProperty("discovery.options",[]);expect(remote).toHaveBeenCalledTimes(2);expect(s.api.rows).not.toHaveBeenCalled();expect(s.api.distinct).not.toHaveBeenCalled();
  });
  it("fails closed on invalid source digest and stores no scientific result",async()=>{
    mode();mockConfig();const {remote}=mockRemote("invalid"),s=setup(),request=local(s.app),session=randomUUID();const before=await seed(request,session);s.api.rows.mockClear();
    const after=await turn(request,before,session,{text:discoveryText});preserved(before,after);assertReadOnly(after);expect(last(after).kind).toBe("error");expect(last(after)).toHaveProperty("discovery_error.code","INVALID_RESPONSE");expect(last(after)).not.toHaveProperty("discovery");expect(remote).toHaveBeenCalledTimes(2);expect(s.api.rows).not.toHaveBeenCalled();expect(await read(request,after,session)).toEqual(after);
  });
  it("marks transport fallback and never presents it as Python availability",async()=>{
    mode();mockConfig();const {remote}=mockRemote("transport"),s=setup(),request=local(s.app),session=randomUUID();const before=await seed(request,session);
    const after=await turn(request,before,session,{text:discoveryText});expect(last(after).text).toContain("Native assistant response follows");expect(last(after)).not.toHaveProperty("discovery");expect(activeChoice(after)?.reason).toBe("TRANSPORT; native fallback");expect(remote).toHaveBeenCalledTimes(1);expect(JSON.stringify(after)).not.toContain(mockKey);expect(await read(request,after,session)).toEqual(after);
  });
  it("does not delegate ambiguous, disabled or stale-context requests",async()=>{
    mode();mockConfig();const {remote}=mockRemote(),s=setup(),request=local(s.app),session=randomUUID();
    const a=await seed(request,session);const ambiguous=await turn(request,a,session,{text:"Which years have data for this?"});expect(last(ambiguous)).not.toHaveProperty("discovery");expect(remote).not.toHaveBeenCalled();
    const b=await seed(request,session);mode(false);const disabled=await turn(request,b,session,{text:discoveryText});expect(last(disabled)).not.toHaveProperty("discovery");expect(remote).not.toHaveBeenCalled();
    mode();const c=await seed(request,session);const active=await turn(request,c,session,{text:discoveryText});expect(last(active)).toHaveProperty("discovery.status","ok");expect(remote).toHaveBeenCalledTimes(2);
    const stale=await turn(request,active,session,{text:discoveryText});expect(last(stale)).not.toHaveProperty("discovery");expect(remote).toHaveBeenCalledTimes(2);
  });
  it("rejects extra client-supplied scope and malformed messages at the HTTP boundary",async()=>{
    mode();mockConfig();const {remote}=mockRemote(),s=setup(),request=local(s.app),session=randomUUID(),before=await seed(request,session);
    for(const input of [{text:discoveryText,filters:{region:["USA"]}},{text:discoveryText,discovery:{target:"year"}},{text:""}]){
      const r=await request(route(before.id)+"/turn",{method:"POST",headers:headers(session),body:JSON.stringify(input)});expect(r.status).toBe(400);
    }
    expect(remote).not.toHaveBeenCalled();expect(await read(request,before,session)).toEqual(before);
  });
  it("returns owner 409 but identical foreign and missing 404 during an in-flight turn",async()=>{
    mode();mockConfig();const s=setup(),request=local(s.app),session=randomUUID(),foreign=randomUUID(),before=await seed(request,session);
    const other=await create(request,foreign);s.api.rows.mockClear();s.api.distinct.mockClear();s.classifier.mockClear();
    let release!:()=>void,entered!:()=>void;const hold=new Promise<void>(r=>{release=r;}),started=new Promise<void>(r=>{entered=r;});
    const {remote}=mockRemote();vi.stubGlobal("fetch",vi.fn(async (url:string,init?:RequestInit)=>{if(url.endsWith("/capabilities")){entered();await hold;}return remote(url,init);}));
    const first=turn(request,before,session,{text:discoveryText});
    try{
      let timer:ReturnType<typeof setTimeout>|undefined;
      try{await Promise.race([started,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error("active request not reached")),1000);})]);}finally{clearTimeout(timer);}
      const duplicate=await request(route(before.id)+"/turn",{method:"POST",headers:headers(session),body:JSON.stringify({text:discoveryText})});expect(duplicate.status).toBe(409);
      const denied=await request(route(before.id)+"/turn",{method:"POST",headers:headers(foreign),body:JSON.stringify({text:discoveryText})});
      const missing=await request(route(randomUUID())+"/turn",{method:"POST",headers:headers(foreign),body:JSON.stringify({text:discoveryText})});
      expect(denied.status).toBe(404);expect(missing.status).toBe(404);
      expect(await denied.json()).toEqual({error:"Conversation not found."});expect(await missing.json()).toEqual({error:"Conversation not found."});
      expect((await request(route(before.id),{headers:headers(foreign)})).status).toBe(404);
      expect(await read(request,before,session)).toEqual(before);expect(await read(request,other,foreign)).toEqual(other);
      expect(remote).not.toHaveBeenCalled();expect(s.api.rows).not.toHaveBeenCalled();expect(s.api.distinct).not.toHaveBeenCalled();expect(s.classifier).not.toHaveBeenCalled();
    }finally{release();await first;}
    const saved=await read(request,before,session);preserved(before,saved);expect(last(saved)).toHaveProperty("discovery.status","ok");expect(remote).toHaveBeenCalledTimes(2);
    expect(await read(request,other,foreign)).toEqual(other);
  });
  it("checks ownership before the full-capacity gate without weakening owner limits",async()=>{
    // The HTTP gate admits eight turns, but the active Discovery router admits only two.
    // Hold controlled native rows instead, to exercise the HTTP gate independently.
    mode(false);mockConfig();const {remote}=mockRemote(),s=setup(),request=local(s.app),session=randomUUID(),foreign=randomUUID();
    const occupied:Conversation[]=[];for(let i=0;i<8;i++)occupied.push(await create(request,session));
    const idle=await create(request,session),other=await create(request,foreign);
    let release!:()=>void,entered!:()=>void;let arrivals=0;
    const hold=new Promise<void>(r=>{release=r;}),started=new Promise<void>(r=>{entered=r;});
    const originalRows=s.api.rows.getMockImplementation()!;
    s.api.rows.mockImplementation(async (...args)=>{if(++arrivals===8)entered();await hold;return originalRows(...args);});
    const running=occupied.map(c=>turn(request,c,session,{text:initialText}));
    const settled=Promise.allSettled(running);
    const post=(id:string,owner:string)=>request(route(id)+"/turn",{method:"POST",headers:headers(owner),body:JSON.stringify({text:initialText})});
    try{
      let timer:ReturnType<typeof setTimeout>|undefined;
      try{await Promise.race([started,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error(`eight native turns not reached: ${arrivals}`)),2000);})]);}finally{clearTimeout(timer);}
      expect(arrivals).toBe(8);
      const callCounts=()=>[s.api.rows.mock.calls.length,s.api.distinct.mock.calls.length,s.classifier.mock.calls.length,remote.mock.calls.length];
      const beforeCounts=callCounts();
      for(const id of [occupied[0]!.id,idle.id,randomUUID()]){const r=await post(id,foreign);expect(r.status).toBe(404);expect(await r.json()).toEqual({error:"Conversation not found."});}
      expect((await post(occupied[0]!.id,session)).status).toBe(409);
      expect((await post(idle.id,session)).status).toBe(429);
      expect((await post(other.id,foreign)).status).toBe(429);
      for(const c of occupied)expect(await read(request,c,session)).toEqual(c);
      expect(await read(request,idle,session)).toEqual(idle);expect(await read(request,other,foreign)).toEqual(other);
      expect(callCounts()).toEqual(beforeCounts);expect(remote).not.toHaveBeenCalled();
    }finally{release();await settled;}
    const completed=await settled;expect(completed.every(r=>r.status==="fulfilled")).toBe(true);
    for(const c of occupied){const saved=await read(request,c,session);expect(saved.id).toBe(c.id);expect(saved.session).toBe(session);expect(saved.messages).toHaveLength(2);expect(last(saved).kind).toBe("result");expect(last(saved).plan?.rows).toEqual([row]);}
    expect(remote).not.toHaveBeenCalled();expect(await read(request,idle,session)).toEqual(idle);expect(await read(request,other,foreign)).toEqual(other);
  },15000);
  it.skipIf(process.env.IAM_DISCOVERY_E2E_LIVE!=="1")("live TCP HTTP conversation + SQLite + real Python",async()=>{
    mode();const s=setup(),session=randomUUID();
    const server=serve({fetch:s.app.fetch,hostname:"127.0.0.1",port:0});
    try{
      if(!server.listening)await new Promise<void>((resolve,reject)=>{server.once("listening",resolve);server.once("error",reject);});
      const address=server.address();if(!address||typeof address==="string")throw Error("No local TCP address");
      const request:Requester=(path,init)=>fetch(`http://127.0.0.1:${address.port}${path}`,{...init,signal:AbortSignal.timeout(10000)});
      const before=await seed(request,session);s.api.rows.mockClear();s.api.distinct.mockClear();s.classifier.mockClear();
      const after=await turn(request,before,session,{text:discoveryText});preserved(before,after);assertReadOnly(after);expect(last(after)).toHaveProperty("discovery.status","ok");expect(activeChoice(after)?.choice).toBe("python-discovery");expect(s.api.rows).not.toHaveBeenCalled();expect(s.api.distinct).not.toHaveBeenCalled();expect(s.classifier).not.toHaveBeenCalled();expect(await read(request,after,session)).toEqual(after);
      // Actual Python payload, not a claim that the fixture values equal the live dataset.
      const reply=last(after) as ReturnType<typeof last> & {discovery?:DiscoveryResponse};
      expect(reply.discovery?.options.map(x=>x.value)).toEqual(expect.arrayContaining(["2030","2050"]));
      console.log("PHASE4F-LIVE-HTTP",JSON.stringify({trace:activeChoice(after),years:reply.discovery?.options.map(x=>x.value),provenance:reply.discovery?.provenance,messages:after.messages.length}));
    }finally{await new Promise<void>((resolve,reject)=>server.close(err=>err?reject(err):resolve()));}
  },20000);
});
