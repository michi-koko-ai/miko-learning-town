"""Verify every playable lesson maps to a concrete example and an explanatory flow."""
from pathlib import Path
import json
import re
from html.parser import HTMLParser
root=Path(__file__).resolve().parents[1]
def embedded(file, identifier):
    markup=(root/'dist'/file).read_text()
    return json.loads(re.search(r'<script type="application/json" id="'+identifier+r'">(.*?)</script>',markup,re.S)[1])
town=embedded('index.html','learning-data')
harbor=embedded('harbor.html','harbor-data')
needed=set(q['id'] for q in town['quests'])|{'festival'}
for entry in town['readings']:
    assert entry['sources'],entry['title']
    if entry['title'] not in {q['title'] for q in town['quests']}: needed.add(entry['title'])
assert set(town['examples'])==needed
assert len(needed)==41 and len(harbor['examples'])==12
for model in [*town['examples'].values(),*harbor['examples'].values()]:
    assert model['example'] and 3<=len(model['stages'])<=5
    assert all(s['detail'] and s['label'] for s in model['stages'])
h=harbor['handbook']
assert [len(h[k]) for k in ('profiles','papers','glossary')]==[9,13,36]
for item in h['profiles']+h['papers']+h['glossary']:
    assert item['example'] and len(item['flowDetails'])==len(item['flow'])>=3
    assert item.get('sources') or item.get('url')
assert set(harbor['comparisons'])=={p['name'] for p in h['profiles']}
for name in ('01','02','03'):
    assert '<town-flow ' in (root/'dist'/('field-note-'+name+'.html')).read_text()
print('PASS 41 town examples, 12 mission diagrams,',len(h['profiles']),'harness profiles,',len(h['papers']),'research entries and',len(h['glossary']),'glossary concepts with aligned illustrated steps and source links.')
