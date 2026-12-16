"""Verify/install an immutable candidate baseline; never approve official scoring."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys

BASE = Path(__file__).resolve().parent
HEAD = '1451e690af113f5b0ce145303a26ac5ea9d79339'
BRANCH = 'feature/hybrid-discovery-v1'
COUNTS = dict(model_discovery=15, scenario_discovery=15, variable_discovery=15, region_discovery=15, year_discovery=10, scientific=20, multi_turn=20, ambiguous=10, no_data=10, scope_isolation=10, fallback_recovery=10)
FILES = {'candidates-v2.json','review-register.json','reconciliation-report.json','README.md','verify_freeze.py','test_verify_freeze.py'}

def require(ok, message):
    if not ok: raise ValueError(message)

def sha(path):
    with path.open('rb') as f:
        h=hashlib.sha256()
        for chunk in iter(lambda:f.read(1024*1024),b''): h.update(chunk)
    return h.hexdigest()

def read(path): return json.loads(path.read_text(encoding='utf-8'))

def evidence_map(d):
    out={}
    for s in d['scenarios']:
        for e in ([s] if 'source_locator' in s else s.get('evidence',[])):
            loc=e['source_locator']; digest=e['source_sha256']
            require(re.fullmatch(r'(?:slot|query)-[0-9]+/response-[0-9]+\.json',loc) is not None,'unsafe evidence locator')
            require(re.fullmatch(r'[0-9a-f]{64}',digest) is not None,'invalid evidence digest')
            require(out.setdefault(loc,digest)==digest,'conflicting evidence digest')
    return out

def verify_manifest(base):
    pairs={}
    for line in (base/'SHA256SUMS').read_text().splitlines():
        digest,name=line.split('  ',1)
        require(name in FILES and name not in pairs and re.fullmatch(r'[0-9a-f]{64}',digest),'invalid manifest entry')
        require(not (base/name).is_symlink() and sha(base/name)==digest,'checksum mismatch: '+name)
        pairs[name]=digest
    require(set(pairs)==FILES,'incomplete manifest')
    return pairs

def validate(d, r):
    require(d['state']=='candidate_only' and d['candidate_revision']==2 and d['reviewed_count']==0 and d['candidate_count']==150,'not candidate v2')
    require(d['completeness_verified'] is False and d['source_equivalence_verified'] is False,'unsupported source approval')
    require(r['state']=='frozen_candidate_baseline' and r['official_scoring_allowed'] is False and r['reviewed_count']==0,'invalid review gate')
    cases=d['scenarios']; by={x['id']:x for x in cases}
    require(len(cases)==len(by)==150 and Counter(x['category'] for x in cases)==COUNTS,'scenario coverage mismatch')
    require(Counter(x['track'] for x in cases)=={'common':140,'hybrid_only':10},'track mismatch')
    for s in cases:
        require(s['status']=='candidate_only' and s['expected'] is not None and all(isinstance(t,str) and t.strip() for t in s['turns']) and bool(s['turns']),'invalid candidate: '+s['id'])
        require((s['track']=='hybrid_only')==(s['category']=='fallback_recovery'),'track mismatch: '+s['id'])
    rows=r['cases']; require(len(rows)==150 and {x['id'] for x in rows}==set(by),'register coverage mismatch')
    require(all(x['final_review_status']=='pending' for x in rows),'unexpected reviewed case')
    require({s['id'] for s in cases if 'availability_revision' in s}=={'VARIABLE-01','VARIABLE-09','CTX-01','CTX-10'},'revision coverage mismatch')
    require(len(evidence_map(d))==47 and evidence_map(d)==r['raw_evidence_sha256'],'raw evidence manifest mismatch')
    return len(cases)

def verify_raw(folder, evidence):
    folder=folder.resolve(strict=True)
    for loc,digest in evidence.items():
        p=folder/loc
        require(p.resolve(strict=True).is_relative_to(folder) and p.is_file(),'unsafe evidence path: '+loc)
        require(sha(p)==digest,'raw checksum mismatch: '+loc)
    return len(evidence)

def git(root,*args): return subprocess.check_output(['git','-C',str(root),*args],text=True).strip()

def verify_repo(root,d,install):
    require(Path(git(root,'rev-parse','--show-toplevel')).resolve()==root,'run in TS repository root')
    draft=root/'integration/benchmark/scenarios.json'
    require(sha(draft)==d['source_files']['scenarios.json']['sha256'],'original template changed')
    if install:
        require(git(root,'rev-parse','HEAD')==HEAD and git(root,'branch','--show-current')==BRANCH,'unexpected baseline HEAD or branch')
        dest=root/'integration/benchmark/freeze-v2'
        require(dest.parent.resolve()==dest.parent and not dest.exists() and not dest.is_symlink(),'destination must be fresh and not symlinked')
        return dest

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--repo',type=Path);p.add_argument('--evidence',type=Path);p.add_argument('--install',action='store_true');p.add_argument('--require-ready',action='store_true');a=p.parse_args()
    try:
        hashes=verify_manifest(BASE);d=read(BASE/'candidates-v2.json');r=read(BASE/'review-register.json')
        require(r['candidate_sha256']==hashes['candidates-v2.json'],'candidate register hash mismatch')
        n=validate(d,r)
        require(not a.require_ready,'official scoring BLOCKED: no final reviewed references')
        print(f'FROZEN CANDIDATE PASS: {n} scenarios; 0 final reviewed; official scoring BLOCKED')
        if a.evidence: print(f'RAW EVIDENCE CHECKSUMS: {verify_raw(a.evidence,evidence_map(d))}/47 PASS')
        else: print('RAW EVIDENCE CHECKSUMS: not checked in this invocation')
        require(not a.install or (a.repo is not None and a.evidence is not None),'installation requires --repo and --evidence')
        if a.repo:
            dest=verify_repo(a.repo.resolve(strict=True),d,a.install)
            if a.install:
                dest.mkdir()
                for name in sorted(FILES|{'SHA256SUMS'}): shutil.copyfile(BASE/name,dest/name)
                verify_manifest(dest)
                print('INSTALLED:',dest)
        print('No source-completeness or runtime numeric-equivalence claim; no commit/push.')
    except (OSError,ValueError,KeyError,TypeError,subprocess.CalledProcessError) as exc:
        print('FAIL:',exc,file=sys.stderr);return 1
    return 0

if __name__=='__main__': sys.exit(main())
