"""Embed the curriculum for buildless, browser-local play and render the letters."""
from pathlib import Path
import ast
import html
import hashlib
import json
import re
import shutil
import textwrap
import runpy
import zipfile

ROOT = Path(__file__).resolve().parent
DIST = ROOT / 'dist'
guide = (ROOT / 'CURRICULUM.md').read_text()
quests = json.loads((DIST / 'quests.json').read_text())
readings = []
links = dict(re.findall(r'\[([^\]]+)\]\((https://[^)]+)\)', guide))
for part in re.split(r'^## ', guide, flags=re.M)[1:]:
    heading, _, body = part.partition('\n')
    if '| Quest |' in body:
        notes = [line for line in body.splitlines() if 'field note.' in line]
        sources = re.findall(r'\[([^\]]+)\]\((https://[^)]+)\)', notes[-1])
        for row in body.splitlines():
            if not row.startswith('| ') or row.startswith(('| ---','| Quest')):
                continue
            title, task, check = (col.strip() for col in row.strip('|').split('|'))
            readings.append(dict(title=title,category=heading,body=task+' '+check,sources=sources))
    if 'pocket dictionary' in body:
        table = body.split('### Koko’s pocket dictionary')[1].split('Michi’s reading shelf')[0]
        for line in table.splitlines():
            if line.startswith('| ') and not line.startswith(('| Word','| ---')):
                term, definition=(x.strip() for x in line.strip('|').split('|'))
                readings.append(dict(title=term,category='Pocket dictionary',body=definition,sources=[]))
    if heading == 'After the festival':
        for line in body.splitlines():
            if line.startswith('| ') and not line.startswith(('| Challenge','| ---')):
                title, text=(x.strip() for x in line.strip('|').split('|'))
                readings.append(dict(title=title,category='After the festival',body=text.split(' [')[0],sources=re.findall(r'\[([^\]]+)\]\((https://[^)]+)\)',text)))
harbor_source = ROOT / 'src' / 'harbor'
examples = json.loads((harbor_source / 'town-examples.json').read_text())
handbook = json.loads((harbor_source / 'handbook.json').read_text())
reading_map = json.loads((harbor_source / 'reading-map.json').read_text())
for entry in handbook['glossary']:
    title, url = reading_map[entry['term']]
    entry.setdefault('sources', [{'title': title, 'url': url}])
for reading in readings:
    if not reading['sources'] and reading['title'] in reading_map:
        reading['sources'] = [reading_map[reading['title']]]
harbor_examples = json.loads((harbor_source / 'mission-examples.json').read_text())
comparisons = json.loads((harbor_source / 'bench-comparisons.json').read_text())
harbor_data = json.dumps({'handbook':handbook, 'examples':harbor_examples, 'comparisons':comparisons}, ensure_ascii=False).replace('<', r'\u003c')
(DIST / 'harbor.html').write_text((harbor_source / 'harbor.template.html').read_text().replace('__HARBOR_DATA__',harbor_data))
(DIST / 'examples').mkdir(exist_ok=True)
shutil.copyfile(ROOT / 'examples' / 'harbor_swarm.py',DIST / 'examples' / 'harbor_swarm.py')
payload = dict(quests=quests, readings=readings, sources=list(links.items()), examples=examples)
packed = json.dumps(payload, ensure_ascii=False, separators=(',',':')).replace('<','\\u003c')
(DIST/'index.html').write_text((ROOT/'index.template.html').read_text().replace('__LEARNING_DATA__',packed))
trail = [{k: q[k] for k in ('id','title','concept','district')} for q in quests]
catalog_scripts = ['playhouse-data', 'harbor-missions', 'midway-lessons', 'dream-book', 'signal-contracts', 'trials-book', 'maker-book', 'archive-book', 'oven-book', 'orchard-book', 'stacks-book', 'costume-book', 'ticket-book', 'tram-book', 'trace-book', 'cafe-book', 'cinema-book', 'jelly-book', 'picnic-book', 'radio-book', 'reward-book', 'lighthouse-book', 'puppet-book', 'mill-book', 'prism-book', 'flight-book', 'news-book', 'clue-book', 'port-book', 'lantern-book', 'bazaar-book', 'onsen-book', 'post-book', 'dome-book', 'bento-book', 'vector-book', 'kite-book', 'koi-book', 'lake-book', 'trail-catalog']

def letter_number(path):
    return path.name.split('-', 1)[0]


letters = sorted((ROOT/'field-notes').glob('[0-9]*.md'), key=lambda path: int(letter_number(path)))
series_cards = []
for letter_index, path in enumerate(letters):
    def inline(line):
        line=html.escape(line)
        line=re.sub(r'`([^`]+)`',r'<code>\1</code>',line)
        line=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',line)
        def link(m):
            label, url=m.groups()
            public_root = 'https://michi-koko-ai.github.io/miko-learning-town/'
            if re.fullmatch(r'[0-9]+-[a-z0-9-]+\.md', url):
                url = 'field-note-' + letter_number(Path(url)) + '.html'
            elif url.startswith(public_root):
                url = url[len(public_root):]
                if not url or url.startswith('#'):
                    url = 'index.html' + url
            return '<a href="'+url+'">'+label+'</a>'
        return re.sub(r'\[([^\]]+)\]\(([^)]+)\)',link,line)
    title=path.read_text().splitlines()[0][2:]
    result=[]
    for block in path.read_text().strip().split('\n\n'):
        if block.startswith('# '):
            result.append('<h1>'+inline(block[2:])+'</h1>')
        elif block.startswith('## '):
            result.append('<h2>'+inline(block[3:])+'</h2>')
        elif block.startswith('1. '):
            result.append('<ol>'+''.join('<li>'+inline(line.split('. ',1)[1])+'</li>' for line in block.splitlines())+'</ol>')
        else:
            result.append('<p>'+inline(block)+'</p>')
    header='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+html.escape(title)+' · Miko Town</title><link rel="stylesheet" href="town.css"><main class="article"><a href="index.html#guide">‹ Field Guide</a>'
    number = letter_number(path)
    tea_tray = dict(example='Pip asks for caffeine-free tea. Fit the request, today’s menu and a reply into four spaces.', stages=[
        dict(label='Question · 1', detail='Pip asks which tea on the current menu is caffeine-free.'),
        dict(label='Menu · 2', detail='The current menu lists mint as caffeine-free.'),
        dict(label='Reply · 1', detail='With one space left, Michi can give the answer and name its source.')])
    fireflies = dict(example='Fig’s old note mentions a blue ribbon. Her new note calls the gold one a sash.', stages=[
        dict(label='Search memories', detail='The word lantern finds ribbon; the meaning lantern retrieves the tagged sash note.'),
        dict(label='Inspect source', detail='Read the author and date. Both color observations concern Fig, and the later one explicitly updates the earlier one.'),
        dict(label='Carry evidence', detail='Keep today’s slip with the answer that Fig now wears gold.')])
    existing_models = {'01':examples['q01'],'02':examples['q19'],'03':harbor_examples['three-piers'],'04':tea_tray,'05':fireflies}
    model = existing_models.get(number) or json.loads((ROOT / 'src' / 'letters' / (number + '.json')).read_text())
    from urllib.parse import quote
    diagram = '<town-flow data-model="' + quote(json.dumps(model),safe='') + '"></town-flow>'
    header = header.replace('<main ', '<link rel="stylesheet" href="learning-flow.css"><script defer src="learning-flow.js"></script><main ')
    result.insert(3,diagram)
    nav = ['<a href="letters.html">All letters</a>']
    if letter_index:
        nav.insert(0, '<a href="field-note-'+letter_number(letters[letter_index-1])+'.html">Previous letter</a>')
    if letter_index+1 < len(letters):
        nav.append('<a href="field-note-'+letter_number(letters[letter_index+1])+'.html">Next letter</a>')
    (DIST/('field-note-'+number+'.html')).write_text(header+''.join(result)+'<nav aria-label="Series navigation">'+' · '.join(nav)+'</nav></main></html>')
    headline=path.read_text().splitlines()[0].split(' · ',1)[-1]
    series_cards.append('<li><a href="field-note-'+number+'.html"><span>Letter '+number+'</span><strong>'+html.escape(headline)+'</strong><p>'+html.escape(model['example'])+'</p></a></li>')

series_template = (ROOT/'src/letters/index.template.html').read_text()
(DIST/'letters.html').write_text(series_template.replace('__LETTER_CARDS__',''.join(series_cards)))


# Keep the public Markdown companion in sync with the game’s research data.
runpy.run_path(str(harbor_source/'build_handbook.py'), run_name='__main__')


# Embed the actual portable example so the pattern table also exports offline.
cape_root = DIST / 'examples' / 'cape-fit'
cape_files = {file.relative_to(cape_root).as_posix(): file.read_text()
              for file in sorted(cape_root.rglob('*')) if file.is_file()}
(DIST / 'costume-pattern.js').write_text(
    cape_files['scripts/check-fit.cjs'] + '\nconst CapePatternFiles = ' + json.dumps(cape_files, ensure_ascii=False) + ';\n')

runpy.run_path(str(ROOT / 'src/clocktower/build_tower.py'), run_name='__main__')
picnic = json.loads((ROOT / 'src/hanami/picnic.json').read_text())
(DIST / 'hanami-lesson.js').write_text('const HanamiLesson = ' + json.dumps(picnic, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
shrine = json.loads((ROOT / 'src/shrine/lesson.json').read_text())
(DIST / 'shrine-lesson.js').write_text('const ShrineLesson = ' + json.dumps(shrine, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
ryokan = {
    'fixture': json.loads((ROOT / 'examples/ryokan-fixture.json').read_text()),
    'measured': json.loads((ROOT / 'src/ryokan/readbacks.json').read_text()),
    'lesson': json.loads((ROOT / 'src/ryokan/lesson.json').read_text()),
}
(DIST / 'ryokan-book.js').write_text('const RyokanBook = ' + json.dumps(ryokan, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
for filename in ('inspect_rulebooks.mjs', 'ryokan-fixture.json'):
    shutil.copyfile(ROOT / 'examples' / filename, DIST / 'examples' / filename)
parcels = {key: json.loads((ROOT / 'src/parcels' / filename).read_text())
           for key, filename in [('data', 'traces.json'), ('lesson', 'lesson.json')]}
(DIST / 'parcel-book.js').write_text('const ParcelBook = ' + json.dumps(parcels, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
shutil.copyfile(ROOT / 'examples/run_parcel_counters.py', DIST / 'examples/run_parcel_counters.py')
carp = dict(rules=json.loads((ROOT / 'src/koinobori/rules.json').read_text()),
            flow=json.loads((ROOT / 'src/letters/68.json').read_text()))
(DIST / 'koinobori-book.js').write_text('const KoinoboriBook = ' + json.dumps(carp, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c') + ';\n')
shutil.copyfile(ROOT / 'examples/koinobori_tailor.py', DIST / 'examples/koinobori_tailor.py')

# Derive the code shown at each counter from the exact downloadable program.
wish_script = ROOT / 'examples/tanabata_workshop.py'
wish_lines = wish_script.read_text().splitlines()
wish_recipes = {}
for item in ast.walk(ast.parse(wish_script.read_text())):
    if isinstance(item, ast.FunctionDef) and item.name in ('wish_window', 'stamp_star', 'stamp'):
        first = min([item.lineno] + [d.lineno for d in item.decorator_list])
        key = {'wish_window': 'graph', 'stamp_star': 'sdk', 'stamp': 'shop'}[item.name]
        wish_recipes[key] = textwrap.dedent('\n'.join(wish_lines[first-1:item.end_lineno]))
wish_records = ROOT / 'src/tanabata/receipts.json'
wish_book = dict(cases=json.loads(wish_records.read_text()), recipes=wish_recipes,
                 flow=json.loads((ROOT / 'src/letters/67.json').read_text()))
(DIST / 'tanabata-book.js').write_text('const WishWorkshop = ' + json.dumps(wish_book, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
shutil.copyfile(wish_script, DIST / 'examples' / wish_script.name)
shutil.copyfile(wish_records, DIST / 'examples/tanabata-receipts.json')
tengu_files = ('tengu-market.mjs', 'tengu-dispatch.mjs', 'play-tengu.mjs', 'check-tengu.py')
# The downloadable native experiment and the browser load the same schema.
shutil.copyfile(ROOT / 'examples/omoide.sql', DIST / 'examples/omoide.sql')
with zipfile.ZipFile(DIST / 'examples/omoide-desk.zip', 'w') as archive:
    for name in ('omoide.sql', 'omoide_lab.py'):
        info = zipfile.ZipInfo(name, date_time=(2026, 12, 1, 0, 0, 0))
        archive.writestr(info, (ROOT / 'examples' / name).read_bytes(), compress_type=zipfile.ZIP_DEFLATED)

candy_source = ROOT / 'src/katanuki'
candy_kit = DIST / 'examples/katanuki'
candy_data = {key: json.loads((candy_kit / filename).read_text())
              for key, filename in [('manual', 'puzzles.json'), ('native', 'agents.json'), ('verdicts', 'verdicts.json')]}
candy_room = (candy_source / 'room.template.html').read_text()
(DIST / 'katanuki.html').write_text(candy_room.replace('__FERRY_ROOM__', (candy_source / 'ferry.html').read_text())
                                    .replace('__CANDY_DATA__', json.dumps(candy_data, ensure_ascii=False).replace('<', r'\u003c')))

porch_source = ROOT / 'src/teruteru'
porch_room = (porch_source / 'room.template.html').read_text().replace('__GATE__', (porch_source / 'gate.html').read_text())
for marker, name in [('__WEEK__', 'week.json'), ('__RIBBONS__', 'ribbon-runs.json')]:
    data = json.loads((DIST / 'examples/teruteru' / name).read_text())
    porch_room = porch_room.replace(marker, json.dumps(data, ensure_ascii=False).replace('<', r'\u003c'))
(DIST / 'teruteru.html').write_text(porch_room)

rail_source = ROOT / 'src/hoshizora'
rail_room = (rail_source / 'room.template.html').read_text().replace('__PAPER_DESK__', (rail_source / 'calendar.html').read_text())
rail_room = rail_room.replace('__ROUTE_LAB__', (rail_source / 'trials.html').read_text())
rail_runs = json.loads((DIST / 'examples/hoshizora/signal-runs.json').read_text())
(DIST / 'hoshizora.html').write_text(rail_room.replace('__SIGNALS__', json.dumps(rail_runs, ensure_ascii=False).replace('<', r'\u003c')))

ehon_source = ROOT / 'src/ehon'
ehon_kit = DIST / 'examples/ehon'
ehon_data = json.loads((ehon_kit / 'shelf.json').read_text())
ehon_data['layout'] = json.loads((ehon_source / 'layout.json').read_text())
ehon_data['readings'] = json.loads((ehon_kit / 'rankings.json').read_text())
ehon_room = (ehon_source / 'room.template.html').read_text()
(DIST / 'ehon.html').write_text(ehon_room.replace('__MATERIALS__', json.dumps(ehon_data, ensure_ascii=False).replace('<', r'\u003c')))

press = ROOT / 'src/irodori'
press_room = (press / 'room.template.html').read_text().replace('__NIGHT__', (press / 'night.html').read_text())
press_data = json.loads((DIST / 'examples/irodori/study.json').read_text())
(DIST / 'irodori.html').write_text(press_room.replace('__STUDY__', json.dumps(press_data, ensure_ascii=False).replace('<', r'\u003c')))

bridge = DIST / 'examples/kakehashi'
bridge_records = {name: json.loads((bridge / (name + '.json')).read_text()) for name in ('capture', 'ledger')}
bridge_records['register'] = {'ticket': 'P17', 'mark': 'paw'}
bridge_room = (ROOT / 'src/kakehashi/room.template.html').read_text()
(DIST / 'kakehashi.html').write_text(bridge_room.replace('__RECORDS__', json.dumps(bridge_records, ensure_ascii=False).replace('<', r'\u003c')))

station = DIST / 'examples/yume'
station_data = {name: json.loads((station / (name + '.json')).read_text()) for name in ('station', 'readings')}
station_room = (ROOT / 'src/yume/room.template.html').read_text()
(DIST / 'yume.html').write_text(station_room.replace('__STATION__', json.dumps(station_data, ensure_ascii=False).replace('<', r'\u003c')))

keep_records = json.loads((DIST / 'examples/sunadokei/records.json').read_text())
keep_room = (ROOT / 'src/sunadokei/room.template.html').read_text()
(DIST / 'sunadokei.html').write_text(keep_room.replace('__KEEP__', json.dumps(keep_records, ensure_ascii=False).replace('<', r'\u003c')))

bell_records = json.loads((DIST / 'examples/suzunari/traces.json').read_text())
bell_room = (ROOT / 'src/suzunari/room.template.html').read_text()
(DIST / 'suzunari.html').write_text(bell_room.replace('__RECEIPTS__', json.dumps(bell_records, ensure_ascii=False).replace('<', r'\u003c')))

yard_records = json.loads((DIST / 'examples/sugoroku/training.json').read_text())
yard_room = (ROOT / 'src/sugoroku/room.template.html').read_text()
(DIST / 'sugoroku.html').write_text(yard_room.replace('__TRAINING__', json.dumps(yard_records, separators=(',', ':')).replace('<', r'\u003c')))

picnic_root = DIST / 'examples/ensoku'
picnic_data = json.loads((picnic_root / 'solver.json').read_text())
picnic_data['menu'] = json.loads((picnic_root / 'menu.json').read_text())
picnic_room = (ROOT / 'src/ensoku/room.template.html').read_text()
(DIST / 'ensoku.html').write_text(picnic_room.replace('__PICNIC_DATA__', json.dumps(picnic_data, separators=(',', ':')).replace('<', r'\u003c')))

lantern_records = json.loads((DIST / 'examples/hajimari/captures.json').read_text())
lantern_school = (ROOT / 'src/hajimari/room.template.html').read_text()
(DIST / 'hajimari.html').write_text(lantern_school.replace('__HAJI_DATA__', json.dumps(lantern_records, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')))

ribbon_exhibits = {name: json.loads((DIST / 'examples/azukari' / (name + '.json')).read_text()) for name in ('rooms', 'prompts', 'search', 'graph')}
ribbon_room = (ROOT / 'src/azukari/room.template.html').read_text()
(DIST / 'azukari.html').write_text(ribbon_room.replace('__RIBBON_DATA__', json.dumps(ribbon_exhibits, ensure_ascii=False).replace('<', r'\u003c')))

parlor_root = DIST / 'examples/tebukuro'
rush = json.loads((parlor_root / 'pi.json').read_text())
inspector_wire = {}
for schedule, guest in [('KMkm', 'K'), ('MKmk', 'M')]:
    shift = next(s for s in rush['shifts'] if s['schedule'] == schedule and s['binding'] == 'desk-board')
    inspector_wire[schedule] = next(msg for msg in shift['wire'][guest][1]['messages'] if msg['role'] == 'tool')
parlor_data = dict(bench=json.loads((parlor_root / 'bench.json').read_text()), openai=json.loads((parlor_root / 'requests.json').read_text()), pi=dict(
    shifts=[{k: s[k] for k in ('schedule', 'binding', 'events', 'delivered')} for s in rush['shifts']],
    inspectorWire=inspector_wire))
parlor_room = (ROOT / 'src/tebukuro/room.template.html').read_text()
(DIST / 'tebukuro.html').write_text(parlor_room.replace('__TEBUKURO_DATA__', json.dumps(parlor_data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')))

for workshop in ('kitsunebi', 'katanuki', 'teruteru', 'hoshizora', 'ehon', 'irodori', 'kakehashi', 'yume', 'sunadokei', 'suzunari', 'sugoroku', 'ensoku', 'hajimari', 'fude', 'suimon', 'mawari', 'azukari', 'tebukuro'):
    with zipfile.ZipFile(DIST / 'examples' / (workshop + '-workshop.zip'), 'w') as archive:
        workshop_root = DIST / 'examples' / workshop
        for source in sorted(workshop_root.rglob('*')):
            relative = source.relative_to(workshop_root)
            if source.is_file() and all(not part.startswith('.') and part != '__pycache__' for part in relative.parts):
                info = zipfile.ZipInfo(relative.as_posix(), date_time=(2026, 12, 2, 0, 0, 0))
                info.external_attr = 0o644 << 16
                archive.writestr(info, source.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)

with zipfile.ZipFile(DIST / 'examples/yoru-workers.zip', 'w') as archive:
    for name in ('yoru-quay.mjs', 'yoru-worker.mjs', 'yoru-crew.mjs'):
        info = zipfile.ZipInfo(name, date_time=(2026, 12, 1, 0, 0, 0))
        archive.writestr(info, (DIST / 'examples' / name).read_bytes(), compress_type=zipfile.ZIP_DEFLATED)

with zipfile.ZipFile(DIST / 'examples/yatai-lab.zip', 'w') as archive:
    sources = [ROOT / 'examples/yatai' / name for name in ('README.md', 'package.json', 'pi.mjs', 'agents_counter.py', 'check.py')]
    for source in sources + [DIST / 'yatai-runs.json']:
        filename = 'recorded-runs.json' if source.name == 'yatai-runs.json' else source.name
        info = zipfile.ZipInfo(filename, date_time=(2026, 12, 1, 0, 0, 0))
        archive.writestr(info, source.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)

with zipfile.ZipFile(DIST / 'examples/tengu-kit.zip', 'w') as archive:
    for name in tengu_files:
        source = ROOT / 'examples' / name
        if name.endswith('.mjs'):
            shutil.copyfile(source, DIST / 'examples' / name)
        info = zipfile.ZipInfo(name, date_time=(2026, 12, 1, 0, 0, 0))
        info.external_attr = 0o644 << 16
        archive.writestr(info, source.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
tengu_flow = json.loads((ROOT / 'src/letters/65.json').read_text())
(DIST / 'tengu-flow.js').write_text('const TenguFlow = ' + json.dumps(tengu_flow, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
furin = dict(model=json.loads((ROOT / 'src/furin/model.json').read_text()), flow=json.loads((ROOT / 'src/letters/64.json').read_text()))
(DIST / 'furin-data.js').write_text('const FurinData = ' + json.dumps(furin, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c') + ';\n')
shutil.copyfile(ROOT / 'src/furin/model.json', DIST / 'examples/furin-model.json')
for filename in ('furin-choir.cjs', 'train-furin.py'):
    shutil.copyfile(ROOT / 'examples' / filename, DIST / 'examples' / filename)
shutil.copyfile(ROOT / 'examples/furin-choir.cjs', DIST / 'furin-engine.js')
for filename in ('karuta-engine.cjs', 'train-karuta.py'):
    shutil.copyfile(ROOT / 'examples' / filename, DIST / 'examples' / filename)
shutil.copyfile(ROOT / 'examples/karuta-engine.cjs', DIST / 'karuta-engine.js')
shutil.copyfile(ROOT / 'src/karuta/models.json', DIST / 'examples/karuta-models.json')
karuta_flow = json.loads((ROOT / 'src/letters/63.json').read_text())
(DIST / 'karuta-flow.js').write_text('const KarutaFlow = ' + json.dumps(karuta_flow, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
shutil.copyfile(ROOT / 'examples/tsukimi-runbook.cjs', DIST / 'examples/tsukimi-runbook.cjs')
shutil.copyfile(ROOT / 'examples/tsukimi-runbook.cjs', DIST / 'tsukimi-engine.js')
tsukimi_flow = json.loads((ROOT / 'src/letters/62.json').read_text())
(DIST / 'tsukimi-flow.js').write_text('const TsukimiFlow = ' + json.dumps(tsukimi_flow, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
vault = json.loads((ROOT / 'src/moonvault/native.json').read_text())
vault['flow'] = json.loads((ROOT / 'src/letters/60.json').read_text())
(DIST / 'moonvault-book.js').write_text('const MoonVaultBook = ' + json.dumps(vault, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
shutil.copyfile(ROOT / 'examples/moonseal_lab.py', DIST / 'examples/moonseal_lab.py')
shutil.copyfile(ROOT / 'src/moonvault/native.json', DIST / 'examples/moonseal-native.json')
relay = json.loads((ROOT / 'src/relay/trails.json').read_text())
relay['flow'] = json.loads((ROOT / 'src/letters/59.json').read_text())
(DIST / 'relay-book.js').write_text('const RelayBook = ' + json.dumps(relay, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
shutil.copyfile(ROOT / 'examples/orchard-relay.cjs', DIST / 'relay-engine.js')
starlit = json.loads((ROOT / 'src/starlit/shifts.json').read_text())
starlit['flow'] = json.loads((ROOT / 'src/letters/58.json').read_text())
(DIST / 'starlit-book.js').write_text('const StarlitBook = ' + json.dumps(starlit, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
shutil.copyfile(ROOT / 'examples/starlit-engine.cjs', DIST / 'starlit-engine.js')
wisteria = {key: json.loads((ROOT / 'src/wisteria' / (key + '.json')).read_text()) for key in ('tickets', 'lesson')}
(DIST / 'wisteria-book.js').write_text('const WisteriaBook = ' + json.dumps(wisteria, ensure_ascii=False).replace('<', r'\u003c') + ';\n')
shutil.copyfile(ROOT / 'examples/wisteria-engine.cjs', DIST / 'wisteria-engine.js')
ink = json.loads((ROOT / 'src/ink/results.json').read_text())
(DIST / 'ink-scores.js').write_text('/* Recorded token losses from the pinned SmolLM2 base model. */\nconst InkScores = ' +
    json.dumps(ink, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c') +
    ';\nif(typeof module!=="undefined" && module.exports)module.exports=InkScores;\n')
# Keep the hosted lesson and the portable chart on the same model and content.
attention = ROOT / "src" / "attention"
lesson = (attention / "template.html").read_text()
for token, name in [("__STYLE__", "style.css"), ("__MODEL__", "model.js"), ("__LESSON__", "lesson.js")]:
    lesson = lesson.replace(token, (attention / name).read_text())
(DIST / "attention.html").write_text(lesson)

# A town entrance needs every route. Fetch the shared catalog in one request.
catalog = '\n;\n'.join((DIST / (name + '.js')).read_text() for name in catalog_scripts)
(DIST / 'town-catalog.js').write_text(catalog)
revision = hashlib.sha256(catalog.encode()).hexdigest()[:12]
script_tags = f'<script defer src="town-catalog.js?v={revision}"></script>'
for page in ('journey', 'tram', 'walk', 'islands'):
    source = (ROOT / 'src' / 'journey' / (page+'.template.html')).read_text()
    (DIST / (page+'.html')).write_text(source.replace('__CATALOG_SCRIPTS__', script_tags).replace(
        '__TRAIL_DATA__', json.dumps(trail, ensure_ascii=False).replace('<', r'\u003c')))
runpy.run_path(str(ROOT / 'src/school/build_school.py'))['build_school'](script_tags, trail)

# Give every island a document URL. Only the chart needs the map artwork.
chart = (DIST / 'islands.html').read_text()
courses = {key: json.loads((ROOT / 'src' / 'courses' / (key + '.json')).read_text())
           for key in ('start', 'memory', 'tools', 'serving', 'eval', 'plan')}
def catalogue_entry(lesson):
    nodes = lesson['tech']['nodes']
    aliases = ' '.join([lesson['story']] + [n[0] + ' ' + n[1] for n in nodes])
    return [lesson['zh'], lesson['en'], aliases]


voyage_assets = runpy.run_path(str(ROOT / 'tools/build_voyage.py'))['build_voyage'](courses)
chart = chart.replace('__VOYAGE_ASSETS__', voyage_assets)
directory = {key: [catalogue_entry(l) for l in book['levels']] for key, book in courses.items()}
encoded = json.dumps(directory, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
chart = chart.replace('</body>', f'<script type="application/json" id="course-index">{encoded}</script>\n</body>')
(DIST / 'islands.html').write_text(chart)
shell = chart[:chart.index('<main id="atlas"')] + chart[chart.index('<main id="destination"'):]
shell = shell.replace('<main id="destination" hidden>', '<main id="destination">')
shell = shell.replace('id="home-label">群岛海图', 'id="home-label">返回主海图')
shell = shell.replace('data-home class="current"', 'data-home')
for port, label in {
    'start': '启航岛', 'memory': '记忆岛', 'tools': '工具岛',
    'serving': '推理岛', 'eval': '评测岛', 'plan': '协作岛',
}.items():
    doc = shell.replace('<body>', f'<body class="reading" data-island="{port}">')
    doc = doc.replace('<title>Miko 学习群岛 · Miko Learning Town</title>',
                      f'<title>{label} · Miko 学习群岛</title>')
    course = courses[port]
    if course['id'] != port or len(course['levels']) != 6:
        raise ValueError(f'Expected six levels for {port}')
    packet = json.dumps(course, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    assets = ('<link rel="stylesheet" href="academy.css?v=3">\n'
              '<link rel="stylesheet" href="simulators.css?v=1">\n'
              '<script defer src="simulators.js?v=2"></script>\n'
              '<script defer src="academy.js?v=6"></script>\n')
    if port == 'memory':
        assets = assets.replace('<script defer src="academy.js?v=6"></script>',
                                '<link rel="stylesheet" href="memory-lab.css?v=2">\n'
                                '<script defer src="memory-lab.js?v=3"></script>\n'
                                '<script defer src="academy.js?v=6"></script>')
    doc = doc.replace('<script defer src="islands.js', assets + '<script defer src="islands.js')
    doc = doc.replace('</body>', f'<script type="application/json" id="course-data">{packet}</script>\n</body>')
    (DIST / f'island-{port}.html').write_text(doc)

runpy.run_path(str(ROOT / 'tools/build_cs329z.py'))['build_cs329z']()

# Run before the first game script, including inline scripts in older levels.
# Field notes only contain reading material and do not use the passport.
passport = '<script src="passport.js"></script>'
for path in sorted(DIST.glob('*.html')):
    if path.name.startswith('field-note-'):
        continue
    html_page = path.read_text()
    if '<script' in html_page and passport not in html_page:
        path.write_text(html_page.replace('<script', passport + '\n<script', 1))
