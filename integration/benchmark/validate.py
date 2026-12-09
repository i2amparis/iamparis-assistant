"""Validate candidate benchmark integrity. No dependencies or network."""
import argparse
import collections
import json
from pathlib import Path
import re
import string
import sys

COUNTS = dict(model_discovery=15, scenario_discovery=15, variable_discovery=15,
              region_discovery=15, year_discovery=10, multi_turn=20,
              scientific=20, ambiguous=10, no_data=10, scope_isolation=10,
              fallback_recovery=10)
DEFAULT = Path(__file__).with_name('scenarios.json')

def validate(data, ready=False):
    if data.get('schema_version') != 1 or data.get('state') not in ('draft','reviewed'):
        raise ValueError('unsupported schema or state')
    rows = data['scenarios']
    if collections.Counter(r['category'] for r in rows) != COUNTS:
        raise ValueError('incorrect category counts')
    if len({r['id'] for r in rows}) != len(rows):
        raise ValueError('duplicate IDs')
    for r in rows:
        if not re.fullmatch(r'[A-Z]+-\d{2}', r['id']):
            raise ValueError('invalid ID')
        if not r['turns'] or any(not isinstance(t,str) or not t.strip() for t in r['turns']):
            raise ValueError('empty turn')
        fields = {f for t in r['turns'] for _,f,_,_ in string.Formatter().parse(t) if f is not None}
        if fields != set(r['bindings']) or len(r['bindings']) != len(fields):
            raise ValueError('binding mismatch: '+r['id'])
        hybrid = r['category']=='fallback_recovery'
        if r['track'] != ('hybrid_only' if hybrid else 'common') or bool(r['fault']) != hybrid:
            raise ValueError('track/fault mismatch: '+r['id'])
        if not r['expected_rule'].get('kind'):
            raise ValueError('missing expectation rule')
        if r['status'] not in ('pending_reference','reviewed'):
            raise ValueError('invalid review state')
        ref = r['reference']
        if r['status']=='pending_reference':
            if ref is not None or ready:
                raise ValueError('unresolved reference: '+r['id'])
        else:
            if not isinstance(ref,dict) or not isinstance(ref.get('bindings'),dict) or set(ref['bindings']) != fields:
                raise ValueError('invalid reference bindings: '+r['id'])
            if any(not isinstance(v,str) or not v.strip() for v in ref['bindings'].values()):
                raise ValueError('empty reference binding')
            if not re.fullmatch(r'[0-9a-f]{64}',ref.get('source_sha256','')) or not ref.get('source_locator') or not ref.get('reviewer') or not ref.get('method') or ref.get('expected') is None:
                raise ValueError('incomplete reference evidence: '+r['id'])
    if ready and data['state']!='reviewed':
        raise ValueError('dataset not marked reviewed')
    return len(rows), sum(r['status']=='reviewed' for r in rows)

def main():
    p=argparse.ArgumentParser(); p.add_argument('--dataset',type=Path,default=DEFAULT); p.add_argument('--require-ready',action='store_true'); a=p.parse_args()
    try:
        n,reviewed=validate(json.loads(a.dataset.read_text()),a.require_ready)
    except (ValueError, KeyError, TypeError, OSError) as exc:
        print('FAIL:',exc,file=sys.stderr); return 1
    print(f'PHASE4G1 STRUCTURE PASS: {n} scenarios; {reviewed} reviewed; {n-reviewed} pending')
    print('Structural validation only; source evidence and scientific correctness are not independently verified by this tool.')
    return 0

if __name__=='__main__':
    sys.exit(main())
