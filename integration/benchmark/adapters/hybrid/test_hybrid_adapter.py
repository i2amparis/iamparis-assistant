import functools
import hashlib
import json
from pathlib import Path
import tempfile
import threading
import unittest
import uuid
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from hybrid_adapter import run,schedule,post,load_plan,turn_status,creation_status

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_POST(self):
        data=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        browser=self.headers.get('X-IAMPARIS-Session')
        self.server.requests.append((self.path,data,browser))
        status=200
        if self.path=='/api/conversations':
            cid='fixed' if self.server.duplicate else uuid.uuid4().hex
            self.server.conversations[cid]=[browser,[]]
            response={'id':cid};status=201
        else:
            cid=self.path.split('/')[3];owner,messages=self.server.conversations[cid]
            if owner!=browser:response={'error':'scope'};status=403
            else:
                q=data['text']
                if q=='redirect':
                    self.send_response(302);self.send_header('Location','/api/conversations');self.end_headers();return
                if q=='bad':response=None
                elif q=='limited':response={'error':'limit'};status=429
                elif q=='wrong-id':response={'id':'wrong','messages':[{'reply':{'kind':'result','text':'x'}}]}
                elif q=='stale':response={'id':cid,'messages':messages}
                else:
                    reply={'kind':'result','text':'mock'}
                    if q=='hybrid':reply['discovery']={'target':'year'}
                    if q=='no data':reply={'kind':'no_data','text':'No data'}
                    messages.append({'reply':reply});response={'id':cid,'messages':messages}
        raw=b'bad json' if response is None else json.dumps(response).encode()
        self.send_response(status);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(raw)

class Tests(unittest.TestCase):
    def setUp(self):
        self.s=ThreadingHTTPServer(('127.0.0.1',0),Handler);self.s.requests=[];self.s.conversations={};self.s.duplicate=False
        self.thread=threading.Thread(target=self.s.serve_forever,daemon=True);self.thread.start()
        self.send=functools.partial(post,port=self.s.server_port)
        self.tmp=tempfile.TemporaryDirectory();self.out=Path(self.tmp.name)/'out'
    def tearDown(self):
        self.s.shutdown();self.s.server_close();self.thread.join();self.tmp.cleanup()
    def case(self,id='CTX-01',turns=('one','two'),independent=False):return {'id':id,'category':'test','turns':turns,'independent':independent}
    def execute(self,cases,repeats=1):return run(schedule(cases,repeats),self.out,timeout=2,pause=0,send=self.send)
    def test_context_and_wire_fields(self):
        s=self.execute([self.case()]);a,b,c=self.s.requests
        self.assertEqual(a[0],'/api/conversations');self.assertEqual(a[1],{});self.assertEqual(a[2],b[2]);self.assertEqual(b[2],c[2]);self.assertEqual(b[0],c[0]);self.assertEqual(b[1],{'text':'one','context':{'path':'/results'}});self.assertEqual(s['counts'],{'captured_unscored':2});self.assertEqual(s['session_counts'],{'captured_unscored':1})
    def test_independent_and_repeats(self):
        s=self.execute([self.case('SCP-02',independent=True)],3);self.assertEqual(s['session_counts'],{'captured_unscored':6});self.assertEqual(len({r[2] for r in self.s.requests}),6);self.assertEqual(len(self.s.conversations),6)
    def test_case_isolation(self):
        self.execute([self.case(),self.case('SCP-01')]);self.assertEqual(len(self.s.conversations),2);self.assertEqual(len({r[2] for r in self.s.requests}),2)
    def test_duplicate_conversation(self):
        self.s.duplicate=True;s=self.execute([self.case(),self.case('SCP-01')]);self.assertEqual(s['stop']['stage'],'create');self.assertEqual(s['stop']['reason'],'session_integrity_error')
    def test_error_stop(self):
        s=self.execute([self.case(turns=('limited','two'))]);self.assertEqual(s['stop']['reason'],'http_error');self.assertEqual(len(self.s.requests),2)
    def test_redirect(self):
        s=self.execute([self.case(turns=('redirect',))]);self.assertIsNotNone(s['stop']);self.assertEqual(len(self.s.requests),2)
    def test_invalid_json(self):
        s=self.execute([self.case(turns=('bad',))]);self.assertEqual(s['stop']['reason'],'invalid_json')
    def test_changed_conversation(self):
        s=self.execute([self.case(turns=('wrong-id',))]);self.assertEqual(s['stop']['reason'],'session_integrity_error')
    def test_stale_history(self):
        s=self.execute([self.case(turns=('one','stale'))]);self.assertEqual(s['stop']['reason'],'session_integrity_error')
    def test_hybrid_capture(self):
        s=self.execute([self.case(turns=('hybrid',))]);self.assertIsNone(s['stop']);self.assertEqual(s['route_observations']['discovery_payload'],1)
    def test_no_data_capture_not_scored(self):
        s=self.execute([self.case(turns=('no data',))]);self.assertEqual(s['counts'],{'captured_unscored':1});self.assertFalse(s['official_scoring_allowed']);self.assertFalse(s['availability_instruction_delivered']);self.assertFalse(s['numeric_snapshot_equivalence_verified'])
    def test_raw_hashes(self):
        self.execute([self.case(turns=('one',))]);
        for name in ('sessions.jsonl','turns.jsonl'):
            r=json.loads((self.out/name).read_text());self.assertEqual(hashlib.sha256((self.out/r['raw_response_file']).read_bytes()).hexdigest(),r['response_sha256'])
    def test_invalid_frozen_hash(self):
        p=Path(self.tmp.name)/'bad.json';p.write_text('{}');self.assertRaises(ValueError,load_plan,p)

if __name__=='__main__':unittest.main()
