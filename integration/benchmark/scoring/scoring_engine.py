"""Phase 4G.5: offline, exploratory evidence scoring; no official accuracy claims."""
import argparse
from collections import Counter
import hashlib
import json
import math
from pathlib import Path
import re
import subprocess

SHA = '7b372e81eeddc79a9c8f879c4e919bdab1812600824eb21a0beb50f4d56217e1'
PILOT = ('MODEL-01','YEAR-10','SCI-01','CTX-01','SCP-02','NOD-01')
ENGINES = {'python_legacy_query':'3450028','typescript_native':'7a53efd','typescript_hybrid_enabled':'3657462'}
MAX = 16*1024*1024
DIMS = {'model':'modelName','models':'modelName','modelName':'modelName','variable':'variable','variables':'variable','region':'region','regions':'region','scenario':'scenario','scenarios':'scenario','workspace_code':'workspace_code','unit':'unit','year':'year','years':'year'}

def check(ok,msg):
    if not ok: raise ValueError(msg)

def digest(raw): return hashlib.sha256(raw).hexdigest()
def read(path):
    check(path.is_file() and not path.is_symlink() and path.stat().st_size<=MAX,'missing/unsafe/oversize input: '+path.name)
    return path.read_bytes()
def unique(pairs):
    d={}
    for k,v in pairs:
        check(k not in d,'duplicate JSON key');d[k]=v
    return d
def reject(x): raise ValueError('nonfinite JSON constant')
def parse(raw): return json.loads(raw,object_pairs_hook=unique,parse_constant=reject)
def load(path): return parse(read(path))
def rows(path): return [parse(line) for line in read(path).splitlines() if line.strip()]
def number(x): return type(x) in (float,int) and math.isfinite(x)
def norm_scope(obj):
    if not isinstance(obj,dict): return {}
    result={}
    for k,v in obj.items():
        if k not in DIMS: continue
        vals=v if isinstance(v,list) else [v]
        if not vals or not all(isinstance(x,str) or (DIMS[k]=='year' and type(x)==int) for x in vals): continue
        vs=sorted(set(str(x) for x in vals))
        key=DIMS[k]
        check(key not in result or result[key]==vs,'conflicting scope aliases')
        result[key]=vs
    return result

def load_dataset(path):
    raw=read(path);check(digest(raw)==SHA,'dataset checksum mismatch')
    d=parse(raw);check(d['state']=='candidate_only' and d['reviewed_count']==0 and len(d['scenarios'])==150,'candidate gate mismatch')
    by={s['id']:s for s in d['scenarios']};check(len(by)==150,'duplicate scenario');return by

def reference(s,turn):
    e=s['expected'];cat=s['category'];target=s.get('target');scope=s.get('scope',{});options=None
    if cat.endswith('_discovery'): options=e
    elif cat in ('multi_turn','scope_isolation'):
        p=(e.get('turns') or e['sessions'])[turn-1];scope=p['scope'];target=p.get('target',e.get('target'));options=p['options']
    elif cat=='no_data': scope=e['scope']
    scope=norm_scope(scope)
    if s.get('workspace_code'): scope['workspace_code']=[s['workspace_code']]
    if cat=='scientific':
        scope['unit']=[s['bindings']['unit']]
    return {'scope':scope,'target':DIMS.get(target,target),'options':options}

def scope_check(expected,actual):
    mismatches=[k for k in expected if k in actual and actual[k]!=expected[k]]
    missing=[k for k in expected if k not in actual]
    return {'status':'mismatch' if mismatches else 'incomplete' if missing else 'observed_match' if expected else 'not_applicable','mismatched_fields':mismatches,'missing_fields':missing,'extra_fields':sorted(set(actual)-set(expected))}

def option_check(expected,actual):
    check(isinstance(expected,list) and isinstance(actual,list) and all(isinstance(v,str) for v in expected+actual),'invalid options')
    check(len(actual)==len(set(actual)),'duplicate options')
    e=set(expected);a=set(actual);missing=e-a;extra=a-e
    return {'status':'match' if not missing and not extra else 'mismatch','expected_count':len(e),'actual_count':len(a),'missing_count':len(missing),'extra_count':len(extra),'precision':len(e&a)/len(a) if a else None,'recall':len(e&a)/len(e) if e else None}

def numeric_compare(expected,actual,unit,actual_unit,rel_tol=1e-6,abs_tol=1e-8):
    """Proposed strict comparator for explicitly extracted answers, not raw text or source rows."""
    check(number(expected) and number(actual),'nonfinite or nonnumeric value')
    return {'status':'match' if unit==actual_unit and math.isclose(expected,actual,rel_tol=rel_tol,abs_tol=abs_tol) else 'mismatch','unit_match':unit==actual_unit}

def provenance(p):
    if not isinstance(p,dict) or not p:return 'not_observed'
    if isinstance(p.get('source_digest'),str) and re.fullmatch('[0-9a-f]{64}',p['source_digest']) and isinstance(p.get('snapshot_id'),str) and p['snapshot_id']:
        return 'structured_present_unverified'
    return 'reported_unverified'

def evaluate(s,turn,body,engine):
    ref=reference(s,turn);expected=ref['scope'];cat=s['category']
    result={'category':cat,'answer_status':'review_required','scope_status':'not_observed','draft_status':'not_observed','provenance':'not_observed','route':'not_observed','reason':'free_text_or_unverified_answer_semantics'}
    if engine=='python_legacy_query':
        actual=norm_scope(body.get('data_scope'))
        result['provenance']=provenance(body.get('data_provenance'))
        result['reply_kind']='legacy_text'
        if actual:
            result['scope_diagnostic']=scope_check(expected,actual);result['scope_status']=result['scope_diagnostic']['status']
        return result
    reply=body['messages'][-1]['reply'];result['reply_kind']=reply['kind']
    trace=reply.get('trace',[]);active=[t for t in trace if isinstance(t,dict) and t.get('subject')=='hybrid-discovery-active'] if isinstance(trace,list) else []
    result['route']='active_trace' if active else 'no_active_trace'
    draft=reply.get('state',{});draft=draft.get('draft',{}) if isinstance(draft,dict) else {};draft=norm_scope(draft.get('filters')) if isinstance(draft,dict) else {}
    if draft:
        result['draft_diagnostic']=scope_check(expected,draft);result['draft_status']=result['draft_diagnostic']['status']
    plan=reply.get('plan');actual=norm_scope(plan.get('filters')) if isinstance(plan,dict) else norm_scope(reply.get('filters'))
    if isinstance(plan,dict) and plan.get('filters') and reply.get('filters'):
        check(norm_scope(plan['filters'])==norm_scope(reply['filters']),'conflicting reply scopes')
    if actual:
        result['scope_diagnostic']=scope_check(expected,actual);result['scope_status']=result['scope_diagnostic']['status']
    if reply.get('source'): result['provenance']='reported_unverified'
    d=reply.get('discovery')
    if isinstance(d,dict):
        actual=norm_scope(d.get('filters'));result['scope_diagnostic']=scope_check(expected,actual);result['scope_status']=result['scope_diagnostic']['status'];result['provenance']=provenance(d.get('provenance'))
        opts=d.get('options');target=DIMS.get(d.get('target'),d.get('target'))
        # Only exact known target and explicit identical scope, all years or exact discrete year filter.
        expected_filters={k:v for k,v in expected.items() if k!='year'}
        years={'mode':'all'}  # only all-year payloads supported by this pilot scorer
        eligible=('year' not in expected and ref['options'] is not None and target==ref['target'] and actual==expected_filters and d.get('years')==years and d.get('status') in ('ok','no_data') and isinstance(opts,list) and all(isinstance(o,dict) and isinstance(o.get('value'),str) for o in opts) and ((d['status']=='ok' and bool(opts)) or (d['status']=='no_data' and not opts)) and result['provenance']=='structured_present_unverified')
        if eligible:
            cmp=option_check(ref['options'],[o['value'] for o in opts]);result['answer_status']='candidate_'+cmp['status'];result['option_comparison']=cmp;result['reason']='structured_discovery_payload_only'
        else: result['reason']='structured_discovery_not_comparable'
    elif reply.get('kind')=='ask': result['reason']='clarification_not_a_complete_answer'
    elif isinstance(reply.get('facts'),list): result['reason']='facts_may_be_preview_or_noncanonical_labels'
    return result

def verify_raw(folder,row,name):
    check(row.get('raw_response_file')==name,'raw filename mismatch')
    raw=read(folder/name);check(digest(raw)==row.get('response_sha256'),'raw response checksum mismatch: '+name)
    body=parse(raw);check(type(body)==dict and json.dumps(body,sort_keys=True)==json.dumps(row.get('response'),sort_keys=True),'raw/parsed response mismatch: '+name)
    check(number(row.get('latency_ms')) and row['latency_ms']>=0,'invalid latency')
    check(row['status']=='captured_unscored' and row.get('capture_error') is None,'capture not successful')
    return body

def latency(values):
    vs=sorted(values);return {'n':len(vs),'p50_ms':vs[math.ceil(.5*len(vs))-1] if vs else None,'p95_ms':vs[math.ceil(.95*len(vs))-1] if vs else None,'p99_ms':vs[math.ceil(.99*len(vs))-1] if vs else None,'method':'nearest_rank; pilot sample only'}

def audit_run(folder,by,engine):
    summary=load(folder/'summary.json');check(summary['engine']==engine and summary['typescript_head'].startswith(ENGINES[engine]),'engine/head mismatch')
    check(summary['dataset_sha256']==SHA and summary['official_scoring_allowed'] is False and summary['reviewed_count']==0 and summary['status']=='captured_unscored' and summary['stop'] is None,'capture summary mismatch')
    check(summary['counts']=={'captured_unscored':8} and (summary['planned_cases'],summary['planned_turns'],summary['planned_sessions'])==(6,8,7),'pilot counts mismatch')
    py=engine=='python_legacy_query'
    if py: check(summary['python_head']=='eec30d506ee66e11fe2b5e591d6054700d2f47dc','Python HEAD mismatch')
    else:
        rec=summary['launcher_receipt'];flags=rec['flags'];native=engine=='typescript_native'
        check(rec['head']==summary['typescript_head'] and rec['address']=='127.0.0.1' and rec['port']==(3013 if native else 3014) and flags['IAM_HYBRID_DISCOVERY_ENABLED']==('0' if native else '1') and flags['IAM_DISCOVERY_ACTIVE_ENABLED']==('0' if native else '1') and flags['IAM_HYBRID_DISCOVERY_MODE']==('off' if native else 'active'),'launcher receipt mismatch')
        check(summary['session_counts']=={'captured_unscored':7},'session counts mismatch')
    schedule=[(id,t) for id in PILOT for t in range(1,len(by[id]['turns'])+1)]
    turns=rows(folder/'turns.jsonl');check([(r['case_id'],r['turn']) for r in turns]==schedule,'turn schedule mismatch')
    creations=[] if py else rows(folder/'sessions.jsonl');check(py or len(creations)==7,'creation count mismatch')
    used=set();browser_used=set();previous=0;cid=None;browser=None;out=[];create_index=0
    for row,(id,t) in zip(turns,schedule):
        s=by[id];base=f'{id}-r1-t{t}';fresh=t==1 or id=='SCP-02'
        check(row['repeat']==1 and row['query']==s['turns'][t-1] and row['category']==s['category'] and row['http_status']==200,'turn request mismatch')
        body=verify_raw(folder,row,base+'.response')
        if py:
            requested=row['request_session_id'];returned=body['session_id'];check(isinstance(requested,str) and bool(requested) and isinstance(returned,str) and bool(returned) and isinstance(body['answer'],str),'invalid Python response')
            check(row['reset_session'] is fresh,'reset mismatch')
            if fresh:check(requested not in used and returned not in used,'reused Python session');used.update((requested,returned))
            else:check(requested==cid==returned,'Python session continuity mismatch')
            cid=returned
        else:
            check(row['new_session'] is fresh,'session layout mismatch')
            if fresh:
                c=creations[create_index];create_index+=1
                check((c['case_id'],c['repeat'],c['turn'])==(id,1,t) and c['http_status'] in (200,201),'creation schedule mismatch')
                b=verify_raw(folder,c,base+'.create.response');cid=b['id'];browser=c['browser_session_id'];previous=0
                check(isinstance(cid,str) and cid and cid not in used and isinstance(browser,str) and browser and browser not in browser_used,'reused TypeScript session');used.add(cid);browser_used.add(browser)
            check(row['conversation_id']==cid and row['browser_session_id']==browser and body.get('id',cid)==cid,'TypeScript session mismatch')
            messages=body['messages'];check(isinstance(messages,list) and len(messages)>previous,'history did not grow');previous=len(messages)
            reply=messages[-1]['reply'];check(isinstance(reply['kind'],str) and isinstance(reply['text'],str),'reply contract mismatch')
        score=evaluate(s,t,body,engine)
        out.append({'engine':engine,'case_id':id,'turn':t,'repeat':1,'response_sha256':row['response_sha256'],'latency_ms':row['latency_ms'],**score})
    check(py or create_index==len(creations),'unused creations')
    return out, len(turns)+len(creations)

POLICY={'CONTROL-MOCK':('ok',2),'FBK-01':('TRANSPORT',1),'FBK-02':('TIMEOUT',1),'FBK-03':('TRANSPORT',1),'FBK-04':('NOT_READY',2),'FBK-05':('RATE_LIMITED',2),'FBK-06':('INVALID_RESPONSE',2),'FBK-07':('INVALID_RESPONSE',2),'FBK-08':('INVALID_RESPONSE',2),'FBK-09':('no_data',2),'FBK-10':('TRANSPORT_then_ok_fresh_verified_fixture',3)}
def audit_policy(path,by):
    raw=read(path);s=re.sub(r'\x1b\[[0-9;]*m','',raw.decode());check(re.search(r'Tests\s+12 passed\s*\(12\)',s) is not None,'policy suite not complete')
    actual={};live=None
    for line in s.splitlines():
        if line.startswith('PHASE4G4-POLICY '):
            r=parse(line.split(' ',1)[1]);id=r['id'];check(id not in actual and r['mode']=='controlled' and r['official_scoring_allowed'] is False,'policy marker mismatch');actual[id]=(r['code'],r['calls'])
        elif line.startswith('PHASE4G4-HEALTHY-LIVE '):
            check(live is None,'duplicate live control');live=parse(line.split(' ',1)[1])
    check(actual==POLICY and live is not None,'policy observations mismatch')
    for id,(code,_) in POLICY.items():
        if id.startswith('FBK') and id!='FBK-10':check(by[id]['execution_plan']['expected_code_or_status']==code,'frozen policy mismatch '+id)
    ref=reference(by['YEAR-10'],1);check(norm_scope(live['scope'])==ref['scope'] and live['controlled_native_fixture'] is True and live['official_scoring_allowed'] is False,'live control scope mismatch')
    cmp=option_check(ref['options'],[o['value'] for o in live['options']]);check(live['trace']['choice']=='python-discovery' and live['trace']['outcome']=='accepted' and provenance(live['provenance'])=='structured_present_unverified','live trace mismatch')
    return {'log_sha256':digest(raw),'controlled_fault_cases_reported_pass':10,'mock_control_reported_pass':1,'live_control_reported_pass':1,'live_candidate_options':cmp,'active_route_latency_ms':live['trace']['ms'],'mode':'reported test assertions; controlled fixture; not independent rerun'}

def summarize(entries):
    return {'captures':len(entries),'answer_status':dict(Counter(x['answer_status'] for x in entries)),'scope_status':dict(Counter(x['scope_status'] for x in entries)),'draft_status':dict(Counter(x['draft_status'] for x in entries)),'provenance':dict(Counter(x['provenance'] for x in entries)),'route':dict(Counter(x['route'] for x in entries)),'latency':latency([x['latency_ms'] for x in entries]),'by_category':{c:dict(Counter(x['answer_status'] for x in entries if x['category']==c)) for c in sorted({x['category'] for x in entries})}}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--root',type=Path,default=Path.cwd());p.add_argument('--python',type=Path,required=True);p.add_argument('--native',type=Path,required=True);p.add_argument('--hybrid',type=Path,required=True);p.add_argument('--policy',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
    try:
        root=a.root.resolve(strict=True);head=subprocess.check_output(['git','-C',str(root),'rev-parse','--short=7','HEAD'],text=True).strip();check(head=='1df3439','unexpected repo HEAD')
        check(subprocess.check_output(['git','-C',str(root),'branch','--show-current'],text=True).strip()=='feature/hybrid-discovery-v1','unexpected branch')
        by=load_dataset(root/'integration/benchmark/freeze-v2/candidates-v2.json');folders=[a.python.resolve(strict=True),a.native.resolve(strict=True),a.hybrid.resolve(strict=True)];check(len(set(folders))==3,'duplicate run folder')
        out=a.out.resolve();check(not out.exists() and all(not out.is_relative_to(x) for x in [root,root.parent/'iam-data-chatbot',*folders]),'fresh output outside inputs/repos required')
        results=[];n=0;metrics={}
        for engine,folder in zip(ENGINES,folders):
            entries,count=audit_run(folder,by,engine);results.extend(entries);n+=count;metrics[engine]=summarize(entries)
        policy=audit_policy(a.policy,by)
        report={'state':'exploratory_only','official_scoring_allowed':False,'reviewed_count':0,'dataset_sha256':SHA,'verified_raw_response_files':n,'captures':len(results),'engines':metrics,'policy':policy,'limitations':['Candidate references not finally reviewed','Availability instruction not delivered in pilots','Numeric snapshot equivalence not verified','Draft mismatch is not proof of returned data leakage','No automatic numerical or free-text answer extraction','No official accuracy or ranking']}
        out.mkdir(mode=0o700);(out/'scoring-summary.json').write_text(json.dumps(report,indent=2)+'\n');(out/'turn-diagnostics.json').write_text(json.dumps(results,indent=2)+'\n')
        review=[{**x,'reference':reference(by[x['case_id']],x['turn']),'expected':by[x['case_id']]['expected'],'review_status':'pending'} for x in results]
        (out/'review-queue.json').write_text(json.dumps(review,indent=2)+'\n');print(json.dumps(report,indent=2));return 0
    except (ValueError,OSError,KeyError,TypeError,IndexError,subprocess.CalledProcessError) as e:
        print('FAIL:',str(e));return 1
if __name__=='__main__':raise SystemExit(main())
