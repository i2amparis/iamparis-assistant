import copy
import hashlib
from pathlib import Path
import tempfile
import unittest
import verify_freeze as v

class FreezeTests(unittest.TestCase):
    def setUp(self):
        self.d=v.read(v.BASE/'candidates-v2.json');self.r=v.read(v.BASE/'review-register.json')
    def test_baseline(self): self.assertEqual(v.validate(self.d,self.r),150)
    def test_manifest(self): self.assertEqual(set(v.verify_manifest(v.BASE)),v.FILES)
    def test_no_promotion(self):
        self.d['reviewed_count']=150
        with self.assertRaises(ValueError): v.validate(self.d,self.r)
    def test_no_scoring(self):
        self.r['official_scoring_allowed']=True
        with self.assertRaises(ValueError): v.validate(self.d,self.r)
    def test_duplicate(self):
        self.d['scenarios'][1]=copy.deepcopy(self.d['scenarios'][0])
        with self.assertRaises(ValueError): v.validate(self.d,self.r)
    def test_bad_register(self):
        self.r['cases'][0]['final_review_status']='reviewed'
        with self.assertRaises(ValueError): v.validate(self.d,self.r)
    def test_raw(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp);(p/'slot-1').mkdir();f=p/'slot-1/response-01.json';f.write_bytes(b'{}');e={'slot-1/response-01.json':hashlib.sha256(b'{}').hexdigest()}
            self.assertEqual(v.verify_raw(p,e),1);f.write_bytes(b'[]')
            with self.assertRaises(ValueError): v.verify_raw(p,e)
    def test_path(self):
        self.d['scenarios'][0]['source_locator']='../secret.json'
        with self.assertRaises(ValueError): v.evidence_map(self.d)

if __name__=='__main__':unittest.main()
