"""Check incremental lesson publishing in a temporary course, never in dist."""
from pathlib import Path
import importlib.util
import tempfile

root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('course', root / 'tools/build_cs329z.py')
course = importlib.util.module_from_spec(spec)
spec.loader.exec_module(course)

with tempfile.TemporaryDirectory() as temp:
    course.SRC = src = Path(temp) / 'src'
    course.DIST = dist = Path(temp) / 'dist'
    course.ASSETS = assets = dist / 'cs329z'
    src.mkdir()
    assets.mkdir(parents=True)
    (src / 'schedule.json').write_bytes((root / 'src/cs329z/schedule.json').read_bytes())
    (src / 'island.html').write_text('__STATIONS____CLASSES__')
    (src / '01.html').write_text('__HISTORY__')
    second = src / '02.html'
    second.write_text('__NUMBER__ __TITLE__ __FILM__ __PDF__')
    (src / '02-talk.html').write_text('__TITLE__')
    (src / '14.html').write_text('__TITLE__ __FILM__')
    (assets / '03.html').write_text('This obsolete page must not get a link.')
    course.build_cs329z()
    links = (dist / 'island-cs329z.html').read_text()
    assert links.count('class="study"') == 3 and 'cs329z/03.html' not in links
    assert 'lecture01.pdf#page=18' in (assets / '01.html').read_text()
    expected = '02 给开发者的语言模型 https://youtu.be/Vr1NzH8bT44 ' + course.HANDOUT.format(2)
    assert (assets / '02.html').read_text() == expected
    assert (assets / '02-talk.html').read_text() == '给开发者的语言模型'
    assert 'cs329z/14.html' in links and 'lecture14.pdf' not in links
    (src / '14.html').write_text('__PDF__')
    try:
        course.build_cs329z()
    except ValueError as error:
        assert 'Unfilled template in 14.html' in str(error)
    else:
        raise AssertionError('Do not invent a handout for a talk with no published slides')
print('PASS source-driven companion links, recording and handout mapping, and missing materials')
