"""Check downloadable exercises, including the before/after learner experience.

Run with Python 3.10+ after building. nbformat, when installed, adds schema checks.
"""
from contextlib import redirect_stdout
from io import StringIO
import ast
import json
from pathlib import Path
import runpy

try:
    import nbformat
except ImportError:
    nbformat = None

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist' / 'voyage'
EXAMPLES = ROOT / 'examples' / 'voyage'
BOOK = json.loads((DIST / 'book.js').read_text(encoding='utf-8').split(
    'window.MikoBook = ', 1)[1].strip().removesuffix(';'))


def check(key, entry):
    src = (EXAMPLES / f'{key}.py').read_text(encoding='utf-8')
    path = DIST / 'notebooks' / f'{key}.py'
    assert path.read_text(encoding='utf-8') == src
    assert entry['code'] == src.splitlines()
    with redirect_stdout(StringIO()) as output:
        ref = runpy.run_path(str(path), run_name='__main__')
    assert all(name in output.getvalue() for name in ref['CASES'])
    assert list(entry['runs']) == list(ref['CASES'])
    for name, expected in entry['runs'].items():
        actual = ref['run'](name)
        assert json.loads(json.dumps(actual, allow_nan=False)) == expected
    for node in ast.parse(src).body:
        if isinstance(node, ast.FunctionDef):
            assert entry['functions'][node.name] == [node.lineno, node.end_lineno]

    doc = json.loads(path.with_suffix('.ipynb').read_text(encoding='utf-8'))
    if nbformat:
        nbformat.validate(doc)
    assert (doc['nbformat'], doc['nbformat_minor']) == (4, 5)
    assert len(doc['cells']) == len({c['id'] for c in doc['cells']}) == 7
    code = [''.join(c['source']) for c in doc['cells'] if c['cell_type'] == 'code']
    exercise, tests, trace = code
    todo, = (line for line in exercise.splitlines() if '# TODO' in line)
    answer, = (line.split('# 练习行')[0].rstrip() for line in src.splitlines() if '# 练习行' in line)
    assert todo.strip().startswith('raise NotImplementedError')
    env = {'__name__': '__main__'}
    exec(exercise, env)
    try:
        exec(tests, env)
    except NotImplementedError as e:
        assert '补上一行' in str(e)
    else:
        raise AssertionError(f'{key} should ask the learner to fill in one line')

    # Retry in the same kernel. Also run the trace cell in case rendering diverges.
    with redirect_stdout(StringIO()) as result:
        exec(exercise.replace(todo, answer), env)
        exec(tests, env)
        exec(trace, env)
    assert '断言通过' in result.getvalue()
    for name in ref['CASES']:
        assert name in result.getvalue()
        assert env['run'](name) == ref['run'](name)
    count = len(entry['runs'])
    steps = sum(len(rows) for rows in entry['runs'].values())
    print(f'PASS {key} ({count} cases, {steps} steps), TODO, assertions, replay and download')
    return count, steps


def benchmark():
    for src in (EXAMPLES / 'paired.py', ROOT / 'src/voyage/paired.csv'):
        assert src.read_bytes() == (DIST / src.name).read_bytes()
    case = runpy.run_path(str(DIST / 'paired.py'))
    rows = case['load'](DIST / 'paired.csv')
    case['check'](rows)
    assert [[key, *value] for key, value in rows.items()] == BOOK['bench']
    full, subset = (case['paired'](rows, complete=flag) for flag in [False, True])
    assert full['total'] == 500 and subset['total'] == 499
    assert full['disagreement'] == 73 and subset['disagreement'] == 72
    assert full['delta_pp'] == 3.8 and round(subset['delta_pp'], 2) == 4.01
    sphinx = case['paired'](rows, group='sphinx-doc/sphinx')
    assert sphinx['both'] == 24 and sphinx['a_only'] == sphinx['b_only'] == 4
    assert sphinx['total'] == 44 and sphinx['delta_pp'] == 0
    print('PASS 500 public task ids, 12 repositories, matched sets and missing log sensitivity')


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Please run without -O so assertions are enabled')
    entries = BOOK['workshops']
    benchmark()
    assert set(entries) == {p.stem for p in EXAMPLES.glob('*.py') if p.stem != 'paired'} == set(BOOK['ports'])
    runs, events = zip(*(check(k, e) for k, e in entries.items()))
    print(f'PASS {len(entries)} notebooks, {sum(runs)} cases and {sum(events)} trace events')
    print('nbformat schema validated' if nbformat else 'Optional nbformat schema check skipped')
