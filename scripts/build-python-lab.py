"""Bundle the Python practice for the in-browser interpreter (site/python-lab/exercise.json)."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
EXERCISE = ROOT / 'exercises/python'
RUNNER = '''import json, types
from pathlib import Path
import grader

# Scenes whose records are drawn under the editor (same ids as the page's fixtures; shapes are copied in here).
VIZ = json.loads(Path('fixtures/viz.json').read_text())

def _viz(mod):
    out = {}
    for sid, layout in VIZ.items():
        try:
            recs = mod.check_spacing(json.loads(json.dumps(layout)))
            out[sid] = {'violations': grader.plain(recs)[:200] if isinstance(recs, (list, tuple)) else None}
        except NotImplementedError:
            out[sid] = {'error': 'not implemented yet'}
        except Exception as e:
            out[sid] = {'error': f'{type(e).__name__}: {e}'}
    return out

def execute(source, mode):
    mod = types.ModuleType('__main__' if mode == 'run' else 'student_solution')
    mod.__file__ = 'spacing_starter.py'
    try:
        exec(compile(source, 'spacing_starter.py', 'exec'), mod.__dict__)
    except SystemExit as e:
        if mode != 'run' or e.code not in (None, 0):
            raise
    if mode == 'run':
        return json.dumps({'kind': 'run'})
    data = json.loads(Path('fixtures/cases.json').read_text())
    rows = []
    for case in data['cases']:
        passed, info = grader.run_case(mod, case, data)
        status = 'pass' if passed else 'incomplete' if info == 'not implemented yet' else 'fail'
        rows.append({'name': case['name'], 'status': status, 'detail': info})
    return json.dumps({'kind': 'tests', 'rows': rows, 'viz': _viz(mod)})
'''
SAMPLE = '''# The hand example, worked pair by pair (not the exercise: just plain arithmetic to compare with).
A = {"id": "A", "layer": "M1", "x0": 0, "y0": 0, "x1": 4, "y1": 2}
B = {"id": "B", "layer": "M1", "x0": 5, "y0": 0, "x1": 8, "y1": 2}
C = {"id": "C", "layer": "M1", "x0": 10, "y0": 0, "x1": 13, "y1": 2}
limit = 2
for a, b in [(A, B), (A, C), (B, C)]:
    y_ok = a["y0"] < b["y1"] and b["y0"] < a["y1"]
    gap = b["x0"] - a["x1"]  # b is to the right of a in every pair here
    print(a["id"], b["id"], "y overlap:", y_ok, "gap:", gap, "violation" if gap < limit else "allowed")
'''
FX = json.loads((ROOT / 'fixtures/spacing-fixtures.json').read_text())
VIZ_SCENES = ['hand', 'tiny', 'mix', 'transfer']
data = {'id': 'drc04', 'filename': 'spacing_starter.py',
        'starter': (EXERCISE / 'spacing_starter.py').read_text(),
        'reference': (EXERCISE / 'reference/spacing_reference.py').read_text(),
        'grader': (EXERCISE / 'check.py').read_text(),
        'fixtures': json.loads((EXERCISE / 'fixtures/cases.json').read_text()),
        'viz': {k: {'shapes': FX['scenes'][k]['shapes'], 'deck': FX['scenes'][k]['deck']} for k in VIZ_SCENES},
        'runner': RUNNER, 'sample': SAMPLE}
destination = ROOT / 'site/python-lab/exercise.json'
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
print(f'Browser Python exercise: {len(data["fixtures"]["cases"])} cases')
