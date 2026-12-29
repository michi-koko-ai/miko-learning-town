"""Check bilingual reading paths and publish a sample lesson in a temporary course."""
from html import escape
from pathlib import Path
import re
import importlib.util
import tempfile

root = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('course', root / 'tools/build_cs329z.py')
course = importlib.util.module_from_spec(spec)
spec.loader.exec_module(course)

# Validate the actual book. Keep these checks independent of the lesson count.
groups, terms = course.read_terms()
assert (terms['agentic-systems']['zh'], terms['agentic-systems']['en']) == ('智能体系统', 'Agentic Systems')
assert (terms['robustness']['zh'], terms['robustness']['en']) == ('鲁棒性', 'Robustness')
assert terms['rag']['abbr'] == 'RAG'
glossary = (course.ASSETS / 'glossary.html').read_text()
assert glossary.count('class="entry"') == len(terms)
pages = {}
for source in course.SRC.glob('[0-9][0-9]*.html'):
    page = pages[source.name] = (course.ASSETS / source.name).read_text()
    assert 'lang="en"' in page and 'glossary.html' in page, source
    for slug in re.findall(r'href="glossary.html#([^"]+)"', page):
        assert slug in terms, (source, slug)
for group in groups:
    for term in group['terms']:
        target, fragment = term.get('link', group['link']).split('#')
        assert f'id="{fragment}"' in pages[target], term['id']
        slug = term['id']
        # Every entry should actually be taught on its associated reading page.
        page = group['link'].split('#')[0]
        assert pages[page].count(f'id="word-{slug}"') == 1, f'Missing pair for {slug} on {page}'
        dest = term.get('link', f'{page}#word-{slug}')
        assert f'href="{dest}" aria-label="回课堂，看{escape(term["zh"])}的例子"' in glossary, slug
        assert glossary.count(f'class="entry" id="{term["id"]}"') == 1, term['id']
        assert escape(term['zh']) in glossary and course.english(term) in glossary
        assert escape(term['meaning']) in glossary
print(f'PASS {len(terms)} Chinese and English terms, lecture links and return destinations')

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
    second.write_text('[[robustness]] [[label:rag]] [[en:agentic-systems]]')
    course.render('02.html', assets / '02.html', {}, terms)
    text = (assets / '02.html').read_text()
    assert text.count('<a ') == 1 and 'href="glossary.html#robustness"' in text
    assert '鲁棒性' in text and 'Robustness' in text and '检索增强生成' in text
    assert 'Retrieval-Augmented Generation · RAG' in text
    assert 'Agentic Systems' in text and '智能体系统' not in text
    second.write_text('[[misspelled]]')
    try:
        course.render('02.html', assets / '02.html', {}, terms)
    except ValueError as error:
        assert 'Unknown course term misspelled' in str(error)
    else:
        raise AssertionError('Unresolved terms should stop a build')
    second.write_text('__TITLE__')
    (src / '14.html').write_text('__PDF__')
    try:
        course.build_cs329z()
    except ValueError as error:
        assert 'Unfilled template in 14.html' in str(error)
    else:
        raise AssertionError('Do not invent a handout for a talk with no published slides')
print('PASS source-driven companion links, recording and handout mapping, and missing materials')
