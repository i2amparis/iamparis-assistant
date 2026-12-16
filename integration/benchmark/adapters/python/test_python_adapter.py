import functools
import hashlib
import json
from pathlib import Path
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from python_adapter import run, schedule, post, classify, load_plan

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_POST(self):
        data=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        self.server.requests.append((data,self.headers.get('X-API-Key')))
        if data['query']=='redirect':
            self.send_response(302);self.send_header('Location','/query');self.end_headers();return
        if data['query']=='bad':
            raw=b'not JSON'
        else:
            raw=json.dumps({'answer':'mock','session_id':data['session_id'],'route':{'agent':'data_query'},'data_scope':{'region':'EU'}}).encode()
        self.send_response(429 if data['query']=='limited' else 200);self.send_header('Content-Type','application/json');self.end_headers();self.wfile.write(raw)

class Tests(unittest.TestCase):
    def setUp(self):
        self.server=ThreadingHTTPServer(('127.0.0.1',0),Handler);self.server.requests=[]
        self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
        self.send=functools.partial(post,url=f'http://127.0.0.1:{self.server.server_port}/query')
        self.tmp=tempfile.TemporaryDirectory();self.out=Path(self.tmp.name)/'out'
    def tearDown(self):
        self.server.shutdown();self.server.server_close();self.thread.join();self.tmp.cleanup()
    def case(self,id='CTX-01',turns=('one','two'),independent=False):
        return {'id':id,'category':'test','turns':turns,'independent':independent}
    def execute(self,cases,**kw): return run(schedule(cases,kw.pop('repeats',1)),self.out,'mock-key',timeout=2,pause=0,send=kw.pop('send',self.send))
    def test_context_and_request_fields(self):
        s=self.execute([self.case()]);a,b=[x[0] for x in self.server.requests]
        self.assertEqual(set(a),{'query','session_id','reset_session'});self.assertEqual(a['session_id'],b['session_id']);self.assertTrue(a['reset_session']);self.assertFalse(b['reset_session']);self.assertEqual(s['counts'],{'captured_unscored':2})
        self.assertTrue(all(x[1]=='mock-key' for x in self.server.requests));self.assertNotIn('mock-key',(self.out/'turns.jsonl').read_text())
    def test_independent_and_repeat(self):
        self.execute([self.case(independent=True)],repeats=3);req=[x[0] for x in self.server.requests];self.assertEqual(len({x['session_id'] for x in req}),6);self.assertTrue(all(x['reset_session'] for x in req))
    def test_scenario_isolation(self):
        self.execute([self.case(),self.case('SCP-01')]);r=[x[0] for x in self.server.requests];self.assertNotEqual(r[0]['session_id'],r[2]['session_id'])
    def test_error_stops(self):
        s=self.execute([self.case(turns=('limited','two'))]);self.assertEqual(s['stop']['reason'],'http_error');self.assertEqual(len(self.server.requests),1)
    def test_redirect(self):
        s=self.execute([self.case(turns=('redirect',))]);self.assertEqual(s['stop']['reason'],'invalid_json');self.assertEqual(len(self.server.requests),1)
    def test_bad_json(self):
        s=self.execute([self.case(turns=('bad',))]);self.assertEqual(s['stop']['reason'],'invalid_json')
    def test_raw_hash(self):
        self.execute([self.case(turns=('one',))]);r=json.loads((self.out/'turns.jsonl').read_text());self.assertEqual(hashlib.sha256((self.out/r['raw_response_file']).read_bytes()).hexdigest(),r['response_sha256'])
    def test_session_change(self):
        def change(q,sid,reset,key,t):
            r=self.send(q,sid,reset,key,t)
            if not reset:r['response']['session_id']='different'
            return r
        s=self.execute([self.case()],send=change);self.assertEqual(s['stop']['reason'],'session_integrity_error')
    def test_scoring_blocked(self):
        s=self.execute([self.case(turns=('one',))]);self.assertFalse(s['official_scoring_allowed']);self.assertFalse(s['availability_instruction_delivered'])
    def test_hash_rejected(self):
        p=Path(self.tmp.name)/'bad.json';p.write_text('{}');self.assertRaises(ValueError,load_plan,p)

if __name__=='__main__':unittest.main()
