"""Check curriculum integrity, embedded game data, local assets and field-note links."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit
import json
from hashlib import sha256
import re
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
quests=json.loads((dist/'quests.json').read_text())
assert [q['id'] for q in quests]==[f'q{i:02d}' for i in range(1,25)]
assert [q['district'] for q in quests]==[d for d in range(6) for _ in range(4)]
assert sum(len(q['rounds']) for q in quests)==58
assert all(q['title'] in (root/'CURRICULUM.md').read_text() for q in quests)
for q in quests:
    assert q['story'] and q['source']['url'].startswith('https://') and q['takeaway']
    for r in q['rounds']:
        if r['kind']=='choice':
            assert 0<=r['correct']<len(r['options']) and all(o['feedback'] for o in r['options'])
        elif r['kind']=='pack':
            assert len(set(r['target']))==len(r['target']) and sum(r['cards'][i]['cost'] for i in r['target'])<=r['capacity']
        elif r['kind']=='order':
            assert len(set(r['pieces']))==len(r['pieces']) and len(r['pieces'])>=2
        elif r['kind']=='dial':
            assert r['min']<=r['correct']<=r['max']
        elif r['kind']=='satchel':
            assert q['id']=='q03' and r['order'] in {'today','yesterday','missing'}
        elif r['kind']=='mistbell':
            assert q['id']=='q04' and r['floor'] in {'wick','echo','cloud'}
        else:
            raise ValueError(r['kind'])
index=(dist/'index.html').read_text()
data=json.loads(re.search(r'<script type="application/json" id="learning-data">(.*?)</script>',index,re.S)[1])
assert data['quests']==quests and len(data['readings'])==40
class Dependencies(HTMLParser):
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k not in ('href','src') or not v or v.startswith(('https://','#','data:')):continue
            assert (dist/urlsplit(v).path).is_file(),v
catalog_hash = sha256((dist / 'town-catalog.js').read_bytes()).hexdigest()[:12]
syllabus_hash = sha256((dist / 'school-path.js').read_bytes()).hexdigest()[:12]
assert f'school-path.js?v={syllabus_hash}' in (dist / 'school.html').read_text()
for f in dist.glob('*.html'):
    markup = f.read_text()
    Dependencies().feed(markup)
    if f.stem in {'walk', 'school', 'journey', 'tram'}:
        scripts = re.findall(r'<script[^>]+src="([^"]+)"', markup)
        assert scripts.count('town-catalog.js?v=' + catalog_hash) == 1, f
        assert not {'trail-catalog.js', 'archive-book.js', 'lantern-book.js'}.intersection(scripts), f
assert all((dist/u).exists() for u in re.findall(r'url\(([^)]+)\)',(dist/'town.css').read_text()))
assert [r['order'] for r in quests[2]['rounds'] if r['kind']=='satchel']==['today','yesterday','missing']
assert [r['floor'] for r in quests[3]['rounds'] if r['kind']=='mistbell']==['wick','echo','cloud']
print('PASS 24 quests, 58 rounds, six districts, six mechanics, embedded curriculum, local assets and article links.')
