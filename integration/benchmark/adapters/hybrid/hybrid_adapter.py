"""Phase 4G.4: capture hybrid-enabled TypeScript assistant HTTP responses; never score."""
import argparse
import collections
import hashlib
import http.client
import json
import os
from pathlib import Path
import re
import subprocess
import time
import urllib.error
import urllib.request
import uuid

FROZEN_SHA = '7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1'
INDEPENDENT = {'SCP-02','SCP-04','SCP-06','SCP-08','SCP-10'}
PILOT = ('MODEL-01','YEAR-10','SCI-01','CTX-01','SCP-02','NOD-01')
MAX_BYTES = 16*1024*1024
PORT = 3014
HEAD = '3657462'
BRANCH = 'feature/hybrid-discovery-v1'
FLAGS = {'IAM_HYBRID_DISCOVERY_ENABLED':'1', 'IAM_HYBRID_DISCOVERY_MODE':'active',
         'IAM_DISCOVERY_ACTIVE_ENABLED':'1','IAM_DISCOVERY_SHADOW_ENABLED':'0',
         'IAM_DISCOVERY_ACTIVE_LIVE':'0','IAM_DISCOVERY_SHADOW_LIVE':'0',
         'IAM_DISCOVERY_BASE_URL':'http://127.0.0.1:8000','IAM_DISCOVERY_ACTIVE_BUDGET_MS':'5000'}
ID = re.compile(r'[A-Za-z0-9_-]{1,128}\Z')


def require(ok, message):
    if not ok: raise ValueError(message)


def git(root,*args):
    return subprocess.check_output(['git','-C',str(root),*args],text=True).strip()


def load_plan(path):
    raw=path.read_bytes()
    require(hashlib.sha256(raw).hexdigest()==FROZEN_SHA,'frozen candidate hash mismatch')
    d=json.loads(raw)
    require(d['state']=='candidate_only' and d['reviewed_count']==0,'unexpected dataset state')
    cases=[s for s in d['scenarios'] if s['track']=='common']
    require(len(cases)==len({s['id'] for s in cases})==140,'common track mismatch')
    require({s['id'] for s in cases if isinstance(s['expected'],dict) and 'sessions' in s['expected']}==INDEPENDENT,'session layout mismatch')
    return [{'id':s['id'],'category':s['category'],'turns':tuple(s['turns']),
             'independent':s['id'] in INDEPENDENT} for s in cases]


def schedule(cases,repeats=1):
    require(1<=repeats<=3,'repeats must be 1..3')
    for r in range(1,repeats+1):
        for case in cases: yield dict(case,repeat=r)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None


def reject_constant(value):
    raise ValueError('nonfinite JSON constant')


def post(path,body,browser,timeout,port=PORT):
    require(path=='/api/conversations' or re.fullmatch(r'/api/conversations/[A-Za-z0-9_-]{1,128}/turn',path),'invalid path')
    require(isinstance(port,int) and 1<=port<=65535,'invalid local port')
    req=urllib.request.Request(f'http://127.0.0.1:{port}'+path,data=json.dumps(body).encode(),headers={'Content-Type':'application/json','X-IAMPARIS-Session':browser},method='POST')
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
    start=time.monotonic();result={'http_status':None,'response':None,'capture_error':None}
    try:
        try: res=opener.open(req,timeout=timeout)
        except urllib.error.HTTPError as e: res=e
        with res:
            result['http_status']=res.code
            raw=res.read(MAX_BYTES+1)
            if len(raw)>MAX_BYTES: result['capture_error']='response_too_large'
            else:
                result['response_sha256']=hashlib.sha256(raw).hexdigest()
                result['_raw']=raw
                try: result['response']=json.loads(raw,parse_constant=reject_constant)
                except (ValueError,UnicodeError): result['capture_error']='invalid_json'
    except (OSError,ValueError,urllib.error.URLError,http.client.HTTPException): result['capture_error']='transport_error'
    result['latency_ms']=round((time.monotonic()-start)*1000,3)
    return result


def common_status(result,allowed):
    if result['capture_error']: return result['capture_error']
    if result['http_status'] not in allowed: return 'http_error'
    if not isinstance(result['response'],dict): return 'response_contract_error'
    return None


def creation_status(result,used):
    status=common_status(result,{200,201})
    if status:return status
    cid=result['response'].get('id')
    if not isinstance(cid,str) or not ID.fullmatch(cid):return 'response_contract_error'
    if cid in used:return 'session_integrity_error'
    return 'captured_unscored'


def turn_status(result,cid,previous):
    status=common_status(result,{200})
    if status:return status
    body=result['response']
    if 'id' in body and body['id']!=cid:return 'session_integrity_error'
    messages=body.get('messages')
    if not isinstance(messages,list) or not messages or not isinstance(messages[-1],dict):return 'response_contract_error'
    reply=messages[-1].get('reply')
    if not isinstance(reply,dict) or not isinstance(reply.get('kind'),str) or not reply['kind'].strip():return 'response_contract_error'
    if not isinstance(reply.get('text'),str):return 'response_contract_error'
    # The known HTTP contract returns conversation messages, not just a reply.
    # Require growth across follow-up turns; do not treat a repeated old history as new capture.
    if len(messages)<=previous:return 'session_integrity_error'
    return 'captured_unscored'


def save_raw(out,name,result):
    raw=result.pop('_raw',None)
    if raw is not None:
        with (out/name).open('xb') as f:f.write(raw)
        result['raw_response_file']=name


def write_row(f,row):
    f.write(json.dumps(row,ensure_ascii=False)+'\n');f.flush()


def run(cases,out,timeout=180,pause=1,send=post):
    out.mkdir(mode=0o700,parents=False,exist_ok=False)
    used=set();counts=collections.Counter();sessions=collections.Counter();stop=None;routes=collections.Counter()
    with (out/'turns.jsonl').open('x',encoding='utf-8') as f,(out/'sessions.jsonl').open('x',encoding='utf-8') as sf:
        for case in cases:
            cid=None;browser=None;previous=0
            for i,query in enumerate(case['turns'],1):
                fresh=i==1 or case['independent']
                base=f'{case["id"]}-r{case["repeat"]}-t{i}'
                if fresh:
                    browser=str(uuid.uuid4());previous=0
                    result=send('/api/conversations',{},browser,timeout)
                    status=creation_status(result,used)
                    save_raw(out,base+'.create.response',result)
                    write_row(sf,{'case_id':case['id'],'repeat':case['repeat'],'turn':i,'browser_session_id':browser,'status':status,**result})
                    sessions[status]+=1
                    if status!='captured_unscored':
                        stop={'id':case['id'],'turn':i,'stage':'create','reason':status};break
                    cid=result['response']['id'];used.add(cid)
                result=send(f'/api/conversations/{cid}/turn',{'text':query,'context':{'path':'/results'}},browser,timeout)
                status=turn_status(result,cid,previous)
                save_raw(out,base+'.response',result)
                write_row(f,{'case_id':case['id'],'category':case['category'],'repeat':case['repeat'],'turn':i,'query':query,'conversation_id':cid,'browser_session_id':browser,'new_session':fresh,'status':status,**result})
                counts[status]+=1;print(case['id'],i,status,flush=True)
                if status!='captured_unscored':stop={'id':case['id'],'turn':i,'stage':'turn','reason':status};break
                reply=result['response']['messages'][-1]['reply']
                trace=reply.get('trace')
                active=[x for x in trace if isinstance(x,dict) and x.get('subject')=='hybrid-discovery-active'] if isinstance(trace,list) else []
                routes['active_trace' if active else 'no_active_trace']+=1
                if reply.get('discovery') is not None: routes['discovery_payload']+=1
                if reply.get('discovery_error') is not None: routes['discovery_error']+=1
                previous=len(result['response']['messages'])
                if pause:time.sleep(pause)
            if stop:break
    return {'status':'partial' if stop else 'captured_unscored','counts':dict(counts),'session_counts':dict(sessions),'route_observations':dict(routes),'stop':stop,'official_scoring_allowed':False,'reviewed_count':0,'availability_instruction_delivered':False,'numeric_snapshot_equivalence_verified':False}


def verify_receipt(root,receipt):
    require(receipt.is_file() and not receipt.is_symlink(),'launcher receipt missing')
    d=json.loads(receipt.read_text())
    require(d.get('status')=='listening' and d.get('root')==str(root),'unexpected launcher receipt')
    require(d.get('head')==git(root,'rev-parse','HEAD') and d.get('branch')==BRANCH,'launcher version mismatch')
    require(d.get('flags')==FLAGS and d.get('address')=='127.0.0.1' and d.get('port')==PORT,'hybrid mode or binding mismatch')
    require(isinstance(d.get('pid'),int) and d['pid']>0,'invalid server pid')
    os.kill(d['pid'],0)
    db=Path(d['database_path']).resolve();require(db.parent==receipt.resolve().parent and db.name=='conversations.db' and db.is_file(),'isolated database missing')
    require(not db.is_relative_to(root) and not db.is_relative_to(root.parent/'iam-data-chatbot'),'database is inside repository')
    return d


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--root',type=Path,default=Path.cwd());p.add_argument('--out',type=Path);p.add_argument('--receipt',type=Path);p.add_argument('--live-pilot',action='store_true');a=p.parse_args()
    try:
        root=a.root.resolve(strict=True)
        require(git(root,'rev-parse','--short=7','HEAD')==HEAD,'unexpected TypeScript HEAD')
        require(git(root,'branch','--show-current')==BRANCH,'unexpected branch')
        require(not git(root,'status','--porcelain'),'TypeScript worktree must be clean')
        cases=load_plan(root/'integration/benchmark/freeze-v2/candidates-v2.json')
        pilot=[next(s for s in cases if s['id']==i) for i in PILOT]
        print(f'PLAN: {len(cases)} common cases; {sum(len(s["turns"]) for s in cases)} turns; {sum(2 if s["independent"] else 1 for s in cases)} independent sessions per repeat; 10 hybrid-only excluded')
        print('PILOT:',', '.join(PILOT),'; 8 turns; 7 sessions')
        if not a.live_pilot:print('DRY RUN ONLY: no network or writes');return 0
        require(a.out is not None and a.receipt is not None,'--out and --receipt required for live pilot')
        out=a.out.resolve();require(not out.exists() and not out.is_relative_to(root) and not out.is_relative_to(root.parent/'iam-data-chatbot'),'fresh output outside repositories required')
        receipt=verify_receipt(root,a.receipt)
        print('HYBRID LAUNCH RECEIPT: verified; loopback port 3014; active enabled')
        summary=run(schedule(pilot),out)
        summary.update({'dataset_sha256':FROZEN_SHA,'typescript_head':git(root,'rev-parse','HEAD'),'planned_cases':6,'planned_turns':8,'planned_sessions':7,'engine':'typescript_hybrid_enabled','source_provenance_note':'as returned by hybrid-enabled assistant; not independently verified','launcher_receipt':receipt})
        (out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
        print(json.dumps(summary,indent=2));return 2 if summary['stop'] else 0
    except (ValueError,OSError,KeyError,subprocess.CalledProcessError) as e:
        print('FAIL:',str(e));return 1


if __name__=='__main__':raise SystemExit(main())
