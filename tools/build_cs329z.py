"""Render the course island from the public schedule, with optional Miko companions."""
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'src/cs329z'
DIST = ROOT / 'dist'
ASSETS = DIST / 'cs329z'
FILM = 'https://youtu.be/DGI4vucR71w?si=fl2WiWECWq1pVKPr'
HANDOUT = 'https://web.stanford.edu/class/cs329z/slides/lecture{:02}.pdf'


def timetable(stops):
    buttons, groups = [], []
    seen = set()
    for i, stop in enumerate(stops):
        name = stop['id']
        if not re.fullmatch('[a-z]+', name):
            raise ValueError(f'Invalid stop {name}')
        start = len(seen) + 1
        rows = []
        for item in stop['lectures']:
            video = item['video']
            if video in seen or not re.fullmatch(r'[-_a-zA-Z0-9]{11}', video):
                raise ValueError(f'Invalid or duplicate video at {name}')
            seen.add(video)
            num = len(seen)
            key = f'{num:02}'
            link = FILM if num == 1 else 'https://youtu.be/' + video
            ref = f'第 {key} 讲'
            materials = f'<a href="{link}" aria-label="{ref}视频">视频 <span aria-hidden="true">↗</span></a>'
            if item['slides']:
                materials += f'<a href="{HANDOUT.format(num)}" aria-label="{ref}讲义">讲义 <span aria-hidden="true">↗</span></a>'
            if (SRC / f'{key}.html').is_file():
                materials = f'<a class="study" href="cs329z/{key}.html" aria-label="互动伴读 · {ref}">互动伴读 →</a>' + materials
            rows.append(f'''<li id="lecture-{key}">
            <div class="date"><b>{key}</b><small>{escape(item['date'])}</small></div>
            <div class="subject"><h4>{escape(item['title'])}</h4>
              <span lang="en">{escape(item['en'])}</span><p>{escape(item['question'])}</p></div>
            <div class="materials">{materials}</div></li>''')
        label = f'{start:02}–{len(seen):02}'
        buttons.append(f'''<a href="#{name}" class="station">
          <span class="spot spot-{i}" aria-hidden="true"></span><i aria-hidden="true"></i>
          <b>{escape(stop['label'])}</b><small>{label}</small></a>''')
        groups.append(f'''<section class="group" id="{name}" aria-labelledby="{name}-name">
          <div class="group-title"><h3 id="{name}-name">{escape(stop['title'])}</h3>
          <p>{escape(stop['question'])}</p></div><ol start="{start}">{''.join(rows)}</ol></section>''')
    if len(seen) != 19 or len(stops) != 5 or FILM.split('?')[0].split('/')[-1] != stops[0]['lectures'][0]['video']:
        raise ValueError('Check the Fall 2026 schedule and the first lecture link')
    return '\n'.join(buttons), '\n'.join(groups)


def render(source, destination, fields):
    page = (SRC / source).read_text()
    for key, value in fields.items():
        page = page.replace('__' + key + '__', value)
    if re.search(r'__[A-Z_]+__', page):
        raise ValueError(f'Unfilled template in {source}')

    def revision(match):
        path = match[1]
        fingerprint = sha256((destination.parent / path).read_bytes()).hexdigest()[:12]
        return f'"{path}?v={fingerprint}"'

    page = re.sub(r'"((?:cs329z/)?[\w-]+\.(?:css|js))"', revision, page)
    destination.write_text(page)


def build_cs329z():
    stops = json.loads((SRC / 'schedule.json').read_text())
    stations, classes = timetable(stops)
    first = 'cs329z/01.html' if (SRC / '01.html').is_file() else '#listen'
    render('island.html', DIST / 'island-cs329z.html',
           dict(STATIONS=stations, CLASSES=classes, FIRST=first, FILM=FILM,
                READ_LABEL='进入第一讲' if first != '#listen' else '观看原课',
                READ_LINK=first if first != '#listen' else FILM))


if __name__ == '__main__':
    build_cs329z()
