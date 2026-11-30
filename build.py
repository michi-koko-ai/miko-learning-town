"""Embed the curriculum for buildless, browser-local play and render the letters."""
from pathlib import Path
import html
import json
import re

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
payload = dict(quests=quests, readings=readings, sources=list(links.items()))
packed = json.dumps(payload, ensure_ascii=False, separators=(',',':')).replace('<','\\u003c')
(DIST/'index.html').write_text((ROOT/'index.template.html').read_text().replace('__LEARNING_DATA__',packed))
letters = sorted((ROOT/'field-notes').glob('[0-9]*.md'))
for path in letters:
    def inline(line):
        line=html.escape(line)
        line=re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',line)
        def link(m):
            label, url=m.groups()
            if url.endswith('.md'):
                url='field-note-'+url[:2]+'.html'
            if url.startswith('https://michi-koko-ai.github.io/miko-learning-town/#'):
                url='index.html#'+url.split('#',1)[1]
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
    (DIST/('field-note-'+path.name[:2]+'.html')).write_text(header+''.join(result)+'</main></html>')
