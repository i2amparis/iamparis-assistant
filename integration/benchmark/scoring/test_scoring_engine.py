import copy
import json
from pathlib import Path
import tempfile
import unittest
import scoring_engine as s


def cases():
    out={}
    for id in s.PILOT:
        category={'MODEL-01':'model_discovery','YEAR-10':'year_discovery','SCI-01':'scientific','CTX-01':'multi_turn','SCP-02':'scope_isolation','NOD-01':'no_data'}[id]
        ref={'id':id,'category':category,'turns':['query '+id],'scope':{'workspace_code':['a']},'expected':['M'],'target':'model'}
        if id=='YEAR-10':ref.update(target='year',expected=['2050'])
        if id=='SCI-01':ref.update(expected=1.5,bindings={'unit':'u'})
        if id in ('CTX-01','SCP-02'):
            ref.update(workspace_code='a',turns=['query '+id,'follow-up '+id],expected={('turns' if id=='CTX-01' else 'sessions'):[{'target':'model','scope':{'scenario':'S'},'options':['M']},{'target':'model','scope':{},'options':['M','N']}]})
        if id=='NOD-01':ref.update(expected={'scope':{'model':'ABSENT'}},workspace_code='a')
        out[id]=ref
    return out

def wrap(reply):return {'messages':[{'reply':reply}]}
def payload():return {'target':'modelName','filters':{'workspace_code':['a']},'years':{'mode':'all'},'status':'ok','options':[{'value':'M'}],'provenance':{'snapshot_id':'snap','source_digest':'a'*64}}

def generate(folder,engine,by):
    py=engine=='python_legacy_query';native=engine=='typescript_native';turns=[];creations=[];cid=None;browser=None;history=[];n=0
    def capture(body,name,**extra):
        raw=json.dumps(body).encode();(folder/name).write_bytes(raw)
        return {'response':body,'raw_response_file':name,'response_sha256':s.digest(raw),'status':'captured_unscored','capture_error':None,'latency_ms':10,'http_status':200,**extra}
    for id in s.PILOT:
        case=by[id]
        for t,query in enumerate(case['turns'],1):
            fresh=t==1 or id=='SCP-02';base=f'{id}-r1-t{t}';meta={'case_id':id,'turn':t,'repeat':1}
            if fresh:
                n+=1;cid='c'+str(n);browser='b'+str(n);history=[]
                if not py:creations.append(capture({'id':cid},base+'.create.response',browser_session_id=browser,**meta))
            if py:body={'answer':'unknown','session_id':cid};meta.update(request_session_id=cid,reset_session=fresh)
            else:
                history.append({'reply':{'kind':'answer','text':'unknown'}});body={'id':cid,'messages':copy.deepcopy(history)};meta.update(conversation_id=cid,browser_session_id=browser,new_session=fresh)
            turns.append(capture(body,base+'.response',query=query,category=case['category'],**meta))
    def write_rows(name,x):(folder/name).write_text(''.join(json.dumps(r)+'\n' for r in x))
    write_rows('turns.jsonl',turns)
    if not py:write_rows('sessions.jsonl',creations)
    head=s.ENGINES[engine]+'0'*33
    summary={'engine':engine,'typescript_head':head,'dataset_sha256':s.SHA,'official_scoring_allowed':False,'reviewed_count':0,'status':'captured_unscored','stop':None,'counts':{'captured_unscored':8},'planned_cases':6,'planned_turns':8,'planned_sessions':7}
    if py:summary['python_head']='eec30d506ee66e11fe2b5e591d6054700d2f47dc'
    else:summary.update(session_counts={'captured_unscored':7},launcher_receipt={'head':head,'address':'127.0.0.1','port':3013 if native else 3014,'flags':{'IAM_HYBRID_DISCOVERY_ENABLED':'0' if native else '1','IAM_DISCOVERY_ACTIVE_ENABLED':'0' if native else '1','IAM_HYBRID_DISCOVERY_MODE':'off' if native else 'active'}})
    (folder/'summary.json').write_text(json.dumps(summary))

class ScoringTests(unittest.TestCase):
    def test_exact_options(self):self.assertEqual(s.option_check(['a','b'],['b','a'])['status'],'match')
    def test_wrong_options(self):self.assertEqual(s.option_check(['a','b'],['a','c'])['recall'],.5)
    def test_duplicate_options(self):
        with self.assertRaises(ValueError):s.option_check(['a'],['a','a'])
    def test_numeric(self):
        self.assertEqual(s.numeric_compare(1.0,1.0000001,'u','u')['status'],'match')
        self.assertEqual(s.numeric_compare(1,1,'u','v')['status'],'mismatch')
        with self.assertRaises(ValueError):s.numeric_compare(1,True,'u','u')
    def test_scope(self):
        self.assertEqual(s.scope_check({'modelName':['M']},s.norm_scope({'models':['M']}))['status'],'observed_match')
        self.assertEqual(s.scope_check({'modelName':['M']},{})['status'],'incomplete')
        self.assertEqual(s.scope_check({'modelName':['M']},{'modelName':['m']})['status'],'mismatch')
    def test_scope_alias_conflict(self):
        with self.assertRaises(ValueError):s.norm_scope({'model':'a','models':['b']})
    def test_preview_not_scored(self):
        r=s.evaluate(cases()['MODEL-01'],1,wrap({'kind':'answer','facts':['M'],'text':'first of 100'}),'typescript_native');self.assertEqual(r['answer_status'],'review_required')
    def test_draft_separate(self):
        r=s.evaluate(cases()['MODEL-01'],1,wrap({'kind':'answer','state':{'draft':{'filters':{'workspace_code':['wrong']}}}}),'typescript_native');self.assertEqual(r['draft_status'],'mismatch');self.assertEqual(r['scope_status'],'not_observed')
    def test_discovery_candidate(self):
        r=s.evaluate(cases()['MODEL-01'],1,wrap({'kind':'answer','discovery':payload()}),'typescript_hybrid_enabled');self.assertEqual(r['answer_status'],'candidate_match');self.assertEqual(r['provenance'],'structured_present_unverified')
    def test_discovery_wrong_scope(self):
        d=payload();d['filters']['workspace_code']=['wrong'];r=s.evaluate(cases()['MODEL-01'],1,wrap({'kind':'answer','discovery':d}),'typescript_hybrid_enabled');self.assertEqual(r['answer_status'],'review_required');self.assertEqual(r['scope_status'],'mismatch')
    def test_discovery_wrong_time(self):
        d=payload();d['years']={'mode':'discrete','years':[2050]};self.assertEqual(s.evaluate(cases()['MODEL-01'],1,wrap({'kind':'answer','discovery':d}),'typescript_hybrid_enabled')['answer_status'],'review_required')
    def test_free_text_numeric_not_scored(self):
        self.assertEqual(s.evaluate(cases()['SCI-01'],1,{'answer':'1.5 u'},'python_legacy_query')['answer_status'],'review_required')
    def test_percentiles(self):self.assertEqual(s.latency([1,2,3,4])['p95_ms'],4);self.assertIsNone(s.latency([])['p50_ms'])
    def test_duplicate_json(self):
        with self.assertRaises(ValueError):s.parse(b'{"a":1,"a":2}')
    def test_all_three_runs(self):
        with tempfile.TemporaryDirectory() as d:
            for i,engine in enumerate(s.ENGINES):
                f=Path(d)/str(i);f.mkdir();generate(f,engine,cases());r,n=s.audit_run(f,cases(),engine);self.assertEqual(len(r),8);self.assertEqual(n,8 if i==0 else 15)
    def test_tampered_capture(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d);generate(f,'typescript_native',cases());(f/'MODEL-01-r1-t1.response').write_text('{}')
            with self.assertRaisesRegex(ValueError,'checksum'):s.audit_run(f,cases(),'typescript_native')
    def test_changed_query(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d);generate(f,'python_legacy_query',cases());p=f/'turns.jsonl';r=s.rows(p);r[0]['query']='different';p.write_text(''.join(json.dumps(x)+'\n' for x in r))
            with self.assertRaisesRegex(ValueError,'request mismatch'):s.audit_run(f,cases(),'python_legacy_query')
    def test_scoring_gate(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d);generate(f,'python_legacy_query',cases());p=f/'summary.json';r=s.load(p);r['official_scoring_allowed']=True;p.write_text(json.dumps(r))
            with self.assertRaisesRegex(ValueError,'summary mismatch'):s.audit_run(f,cases(),'python_legacy_query')
    def test_session_reuse(self):
        with tempfile.TemporaryDirectory() as d:
            f=Path(d);generate(f,'python_legacy_query',cases());p=f/'turns.jsonl';r=s.rows(p);r[1]['request_session_id']=r[0]['request_session_id'];p.write_text(''.join(json.dumps(x)+'\n' for x in r))
            with self.assertRaisesRegex(ValueError,'reused Python session'):s.audit_run(f,cases(),'python_legacy_query')
    def test_policy_log_not_complete(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'policy.log';p.write_text('Tests 11 passed (12)')
            with self.assertRaisesRegex(ValueError,'not complete'):s.audit_policy(p,cases())
if __name__=='__main__':unittest.main()
