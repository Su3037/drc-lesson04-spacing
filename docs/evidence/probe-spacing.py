"""Bounded source inspection probes; does not build or publish the course."""
import ast
import copy
import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'snapshots/yongfu-li/eda-learning/courses/learn_drc'
namespace = {'Any': Any, 'copy': copy}
for filename, names in [
    ('common/drcutil.py', {'clone', 'on_layer', 'deck_by_type', 'projects_overlap_x', 'horiz_gap'}),
    ('common/solvers.py', {'check_spacing'}),
]:
    tree = ast.parse((SOURCE / filename).read_text())
    selected = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name in names]
    assert len(selected) == len(names)
    exec(compile(ast.Module(body=selected, type_ignores=[]), filename, 'exec'), namespace)

def shape(name, box, layer='M1'):
    return dict(zip(['id', 'layer', 'x0', 'y0', 'x1', 'y1'], [name, layer, *box]))

a = shape('A', [0, 0, 4, 2])
def case(name, b, expected, value=None, limit=2):
    return {'name': name, 'input': {'layers': ['M1', 'M2'], 'shapes': [a, b],
        'deck': [{'id': 'S.M1', 'type': 'space', 'layer': 'M1', 'limit': limit}]},
        'expected_count': expected, 'expected_gap': value}

fixtures = [
    case('below-limit', shape('B', [5, 0, 8, 2]), 1, 1),
    case('equal-limit-is-allowed', shape('B', [6, 0, 9, 2]), 0, 2),
    case('above-limit', shape('B', [7, 0, 10, 2]), 0, 3),
    case('vertical-only-not-checked', shape('B', [0, 3, 4, 5]), 0, None),
    case('touch-y-projections-not-checked', shape('B', [5, 2, 8, 4]), 0, None),
    case('touch-x-gap-zero', shape('B', [4, 0, 7, 2]), 1, 0),
    case('area-overlap-gap-zero', shape('B', [2, 1, 6, 3]), 1, 0),
    case('different-layer-not-paired', shape('B', [5, 0, 8, 2], 'M2'), 0, 1),
    case('overlap-zero-limit-no-hit', shape('B', [2, 1, 6, 3]), 0, 0, limit=0),
]
results = []
for f in fixtures:
    actual = namespace['check_spacing'](f['input'])
    gap = namespace['horiz_gap'](*f['input']['shapes'])
    assert actual['count'] == f['expected_count'], (f['name'], actual)
    assert gap == f['expected_gap'], (f['name'], gap)
    reversed_input = copy.deepcopy(f['input'])
    reversed_input['shapes'].reverse()
    assert namespace['check_spacing'](reversed_input)['count'] == actual['count']
    translated = copy.deepcopy(f['input'])
    for s in translated['shapes']:
        for k in ('x0', 'x1'): s[k] += 11
        for k in ('y0', 'y1'): s[k] -= 7
    assert namespace['check_spacing'](translated)['count'] == actual['count']
    results.append({'name': f['name'], 'actual': actual, 'gap': gap, 'passed': True,
                    'permutation_count_check': True, 'translation_count_check': True})

toy = json.loads((SOURCE / 'common/tiny_drc.json').read_text())
toy_result = namespace['check_spacing'](toy)
assert toy_result['count'] == 1
assert toy_result['violations'][0]['shapes'] == ['A', 'B']
assert toy_result['violations'][0]['value'] == 1
(ROOT / 'hand-fixtures.json').write_text(json.dumps(fixtures, indent=2) + '\n')
(ROOT / 'source-probes.json').write_text(json.dumps({
    'scope': 'Selected inspected Python functions only; no new browser, movie or deployed-site tests.',
    'case_results': results, 'teacher_tiny_result': toy_result,
    'observations': [
        'Strict y-projection overlap; horizontal edge-to-edge gap only.',
        'Helper projects_overlap_x actually tests y intervals; keep precise public wording.',
        'Overlap has gap zero; with a zero limit spacing alone does not flag it.',
        'Python int conversion truncates noninteger gaps; the lesson must enforce integer-grid inputs or explicitly separate a new model.',
        'Passing this toy spacing check is not complete DRC clearance.'
    ]}, indent=2) + '\n')
print(f'{len(fixtures)} boundary fixtures passed; each also passed order/count and translation/count checks; teacher tiny fixture passed.')
