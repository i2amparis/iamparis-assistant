"""Development-time schema/semantic contract tests; no server or network."""
import copy
import json
from pathlib import Path
import unittest
from jsonschema import Draft202012Validator, FormatChecker, ValidationError

ROOT = Path(__file__).resolve().parent


def load(name):
    return json.loads((ROOT / name).read_text(encoding='utf-8'))


def validate(kind, payload):
    Draft202012Validator(load(kind + '.schema.json'), format_checker=FormatChecker()).validate(payload)


def require(condition, message):
    if not condition:
        raise ValidationError(message)


def validate_request(request):
    validate('discovery.request', request)
    years = request['years']
    if years['mode'] == 'range':
        require(years['start'] <= years['end'], 'Inverted year range')
    if years['mode'] == 'discrete':
        require(years['values'] == sorted(years['values']), 'Years must be ascending')


def validate_exchange(request, response):
    validate_request(request)
    validate('discovery.response', response)
    for key in ('schema_version', 'request_id', 'target', 'filters', 'years'):
        require(request[key] == response[key], 'Request/response mismatch: ' + key)
    provenance = response['provenance']
    if 'snapshot_id' in request:
        require(request['snapshot_id'] == provenance['snapshot_id'], 'Snapshot mismatch')
    options = response['options']
    keys = [o['value'] for o in options]
    require(len(keys) == len(set(keys)), 'Duplicate raw option')
    count = provenance['matched_series_count']
    require(all(o['series_count'] <= count for o in options), 'Option count exceeds scope count')
    if request['target'] == 'year':
        require(all(len(k) == 4 and k.isascii() and k.isdigit() and 1900 <= int(k) <= 2999 for k in keys), 'Invalid year option')
        require(keys == sorted(keys), 'Years not sorted')
        require(sum(o['series_count'] for o in options) >= count, 'Unaccounted series')
    else:
        require(keys == sorted(keys, key=lambda x: x.encode('utf-8')), 'Options not sorted by raw UTF-8 identifier')
        require(sum(o['series_count'] for o in options) == count, 'Counts do not partition scope')


class ContractTests(unittest.TestCase):
    def setUp(self):
        example = load('fixtures/model-discovery.json')
        self.req, self.res = example['request'], example['response']

    def reject(self):
        with self.assertRaises(ValidationError):
            validate_exchange(self.req, self.res)

    def test_schemas(self):
        for path in ROOT.glob('*.schema.json'):
            Draft202012Validator.check_schema(load(path.name))

    def test_model_fixture(self):
        validate_exchange(self.req, self.res)

    def test_no_data_fixture(self):
        x = load('fixtures/no-data.json')
        validate_exchange(x['request'], x['response'])

    def test_year_fixture(self):
        x = load('fixtures/year-discovery-synthetic.json')
        validate_exchange(x['request'], x['response'])

    def test_capabilities(self):
        validate('capabilities', load('fixtures/capabilities.json'))

    def test_error(self):
        validate('error', load('fixtures/error.json'))

    def test_target_filter_not_allowed(self):
        self.req['filters']['modelName'] = ['gcam']
        self.reject()

    def test_missing_study(self):
        del self.req['filters']['workspace_code']
        self.reject()

    def test_no_session(self):
        self.req['session_id'] = 'unexpected'
        self.reject()

    def test_no_implicit_years(self):
        del self.req['years']
        self.reject()

    def test_inverted_range(self):
        self.req['years'] = {'mode':'range','start':2050,'end':2030}
        self.reject()

    def test_unsorted_years(self):
        self.req['years']['values'] = [2050,2030]
        self.reject()

    def test_echo_mismatch(self):
        self.res['filters']['region'] = ['World']
        self.reject()

    def test_snapshot_mismatch(self):
        self.req['snapshot_id'] = '00000000-0000-4000-8000-000000000003'
        self.reject()

    def test_snapshot_match(self):
        self.req['snapshot_id'] = self.res['provenance']['snapshot_id']
        validate_exchange(self.req, self.res)

    def test_duplicate_option(self):
        self.res['options'][1] = copy.deepcopy(self.res['options'][0])
        self.reject()

    def test_wrong_count(self):
        self.res['provenance']['matched_series_count'] = 3
        self.reject()

    def test_no_data_with_options(self):
        self.res['status'] = 'no_data'
        self.reject()

    def test_no_hidden_numeric_rows(self):
        self.res['rows'] = []
        self.reject()

    def test_year_projection_cannot_filter_years(self):
        self.req['target'] = 'year'
        self.reject()

    def test_not_more_than_one_study(self):
        self.req['filters']['workspace_code'] = ['world-headed','eu-headed']
        self.reject()

    def test_no_empty_filter(self):
        self.req['filters']['scenario'] = []
        self.reject()


if __name__ == '__main__':
    unittest.main(verbosity=2)
