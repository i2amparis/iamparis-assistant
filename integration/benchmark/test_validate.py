import copy
import json
import unittest
from validate import DEFAULT, validate

class BenchmarkTests(unittest.TestCase):
    def setUp(self):
        self.data=json.loads(DEFAULT.read_text())
    def test_structure(self): self.assertEqual(validate(self.data),(150,0))
    def test_ready_rejects_draft(self):
        with self.assertRaises(ValueError): validate(self.data,True)
    def test_count(self):
        self.data['scenarios'].pop()
        with self.assertRaises(ValueError): validate(self.data)
    def test_duplicate(self):
        self.data['scenarios'][1]['id']=self.data['scenarios'][0]['id']
        with self.assertRaises(ValueError): validate(self.data)
    def test_missing_binding(self):
        self.data['scenarios'][1]['bindings']=[]
        with self.assertRaises(ValueError): validate(self.data)
    def test_track(self):
        self.data['scenarios'][0]['track']='hybrid_only'
        with self.assertRaises(ValueError): validate(self.data)
    def test_fault(self):
        self.data['scenarios'][-1]['fault']=None
        with self.assertRaises(ValueError): validate(self.data)
    def test_unreviewed_reference(self):
        self.data['scenarios'][0]['reference']={}
        with self.assertRaises(ValueError): validate(self.data)
    def test_reviewed_without_evidence(self):
        self.data['scenarios'][0]['status']='reviewed'
        with self.assertRaises(ValueError): validate(self.data)
    def test_single_review_shape(self):
        r=self.data['scenarios'][0]; r['status']='reviewed'; r['reference']={'bindings':{},'source_sha256':'a'*64,'source_locator':'synthetic test only','reviewer':'unit test','method':'unit test','expected':['synthetic']}
        self.assertEqual(validate(self.data),(150,1))

if __name__=='__main__': unittest.main()
