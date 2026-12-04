"""Phase 4G.2 engineering pilot: capture Python /query responses, never score."""
import argparse
import collections
import hashlib
import http.client
import json
import os
from pathlib import Path
import subprocess
import time
import urllib.request
import urllib.error
import uuid

FROZEN_SHA = '7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1'
INDEPENDENT = {'SCP-02','SCP-04','SCP-06','SCP-08','SCP-10'}
PILOT = ('MODEL-01','YEAR-10','SCI-01','CTX-01','SCP-02','NOD-01')
MAX_BYTES = 16*1024*1024
URL = 'http://127.0.0.1:8001/query'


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


def schedule(cases, repeats=1):
    require(1<=repeats<=3,'repeats must be 1..3')
    for r in range(1,repeats+1):
        for case in cases:
            yield dict(case,repeat=r)


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None


def post(query, sid, reset, key, timeout, url=URL):
    # Only the query and session control go over the wire. No expectations, scope hints or score.
    body={'query':query,'session_id':sid,'reset_session':reset}
    req=urllib.request.Request(url,data=json.dumps(body).encode(),headers={'Content-Type':'application/json','X-API-Key':key},method='POST')
    opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
    start=time.monotonic(); result={'http_status':None,'response':None,'capture_error':None}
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


def reject_constant(value):
    raise ValueError("nonfinite JSON constant")


def classify(result):
    if result['capture_error']: return result['capture_error']
    if result['http_status']!=200: return 'http_error'
    b=result['response']
    if not isinstance(b,dict) or not isinstance(b.get('answer'),str) or not isinstance(b.get('session_id'),str) or not b['session_id'].strip(): return 'response_contract_error'
    return 'captured_unscored'


def run(cases,out,key,timeout=180,pause=1,send=post):
    out.mkdir(mode=0o700,parents=False,exist_ok=False)
    used=set(); counts=collections.Counter(); stop=None
    with (out/'turns.jsonl').open('x',encoding='utf-8') as f:
        for case in cases:
            sid=None
            for i,query in enumerate(case['turns'],1):
                fresh=i==1 or case['independent']
                if fresh: sid=uuid.uuid4().hex; used.add(sid)
                result=send(query,sid,fresh,key,timeout)
                status=classify(result)
                raw=result.pop('_raw',None)
                if raw is not None:
                    name=f'{case["id"]}-r{case["repeat"]}-t{i}.response'
                    (out/name).write_bytes(raw)
                    result['raw_response_file']=name
                if status=='captured_unscored':
                    returned=result['response']['session_id']
                    if (fresh and returned!=sid and returned in used) or (not fresh and returned!=sid): status='session_integrity_error'
                    else: used.add(returned); sid_next=returned
                row={'case_id':case['id'],'category':case['category'],'repeat':case['repeat'],'turn':i,'query':query,'request_session_id':sid,'reset_session':fresh,'status':status,**result}
                # Store full parsed response locally; no headers or API key written.
                f.write(json.dumps(row,ensure_ascii=False)+'\n');f.flush();counts[status]+=1
                print(case['id'],i,status,flush=True)
                if status!='captured_unscored': stop={'id':case['id'],'turn':i,'reason':status};break
                sid=sid_next
                if pause: time.sleep(pause)
            if stop: break
    return {'status':'partial' if stop else 'captured_unscored','counts':dict(counts),'stop':stop,'official_scoring_allowed':False,'reviewed_count':0,'availability_instruction_delivered':False,'numeric_snapshot_equivalence_verified':False}


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--root',type=Path,default=Path.cwd());p.add_argument('--out',type=Path);p.add_argument('--live-pilot',action='store_true');a=p.parse_args()
    try:
        root=a.root.resolve(strict=True)
        require(git(root,'rev-parse','--short=7','HEAD')=='3450028','unexpected TypeScript HEAD')
        require(git(root,'branch','--show-current')=='feature/hybrid-discovery-v1','unexpected branch')
        py=root.parent/'iam-data-chatbot'
        require(git(py,'rev-parse','HEAD')=='eec30d506ee66e11fe2b5e591d6054700d2f47dc','unexpected Python HEAD')
        cases=load_plan(root/'integration/benchmark/freeze-v2/candidates-v2.json')
        pilot=[next(s for s in cases if s['id']==i) for i in PILOT]
        print(f'PLAN: {len(cases)} common cases; {sum(len(s["turns"]) for s in cases)} turns; {sum(2 if s["independent"] else 1 for s in cases)} independent sessions per repeat; 10 hybrid-only excluded')
        print('PILOT:',', '.join(PILOT),'; 8 turns; 7 sessions')
        if not a.live_pilot: print('DRY RUN ONLY: no network or writes');return 0
        require(a.out is not None,'--out required for live pilot')
        out=a.out.resolve();require(not out.exists() and not out.is_relative_to(root) and not out.is_relative_to(py),'fresh output outside repositories required')
        key=os.environ.get('IAM_BENCH_API_KEY','');require(bool(key),'set IAM_BENCH_API_KEY for local server')
        summary=run(schedule(pilot),out,key)
        summary.update({'dataset_sha256':FROZEN_SHA,'typescript_head':git(root,'rev-parse','HEAD'),'python_head':git(py,'rev-parse','HEAD'),'planned_cases':6,'planned_turns':8,'planned_sessions':7,'engine':'python_legacy_query','source_provenance_note':'as returned by /query; not independently verified','python_worktree_status':git(py,'status','--short')})
        (out/'summary.json').write_text(json.dumps(summary,indent=2)+'\n')
        print(json.dumps(summary,indent=2));return 2 if summary['stop'] else 0
    except (ValueError,OSError,KeyError,subprocess.CalledProcessError) as e:
        print('FAIL:',str(e));return 1


if __name__=='__main__': raise SystemExit(main())
