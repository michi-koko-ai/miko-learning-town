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


def recording(number, item):
    return FILM if number == 1 else 'https://youtu.be/' + item['video']


def timetable(stops, companions):
    buttons, groups = [], []
    seen, stop_ids = set(), set()
    for i, stop in enumerate(stops):
        name = stop['id']
        if name in stop_ids or not re.fullmatch('[a-z]+', name) or not stop['lectures']:
            raise ValueError(f'Invalid, duplicate or empty stop {name}')
        stop_ids.add(name)
        start = len(seen) + 1
        rows = []
        for item in stop['lectures']:
            video = item['video']
            if video in seen or not re.fullmatch(r'[-_a-zA-Z0-9]{11}', video):
                raise ValueError(f'Invalid or duplicate video at {name}')
            seen.add(video)
            num = len(seen)
            key = f'{num:02}'
            link = recording(num, item)
            ref = f'第 {key} 讲'
            materials = f'<a href="{link}" aria-label="{ref}视频">视频 <span aria-hidden="true">↗</span></a>'
            if item['slides']:
                materials += f'<a href="{HANDOUT.format(num)}" aria-label="{ref}讲义">讲义 <span aria-hidden="true">↗</span></a>'
            if key in companions:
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


# Keep timestamps and page ranges next to the titles they describe. The seven
# sections below are an editorial grouping for the first companion.
OUTLINE = [
    ('intro', '课程主线', '学完这门课，能独立做什么？', '00:00', '1–17'),
    ('history', '智能体简史', '有了大模型，智能体改变了什么？', '07:40', '18–28'),
    ('loop', '架构实验', '谁决定下一步？', '22:05', '29–32'),
    ('reason', '推理与行动', '推得很顺，第一步就错了呢？', '28:19', '33–44'),
    ('memory', '记忆与工具', '记得放映厅，却忘了问你', '43:12', '45–53'),
    ('systems', '复合系统', '哪一步交给模型，哪一步写进代码？', '53:31', '54–60'),
    ('safety', '可靠与安全', '结果对了，过程也可靠吗？', '1:01:05', '61–71'),
]


def first_lecture_outline():
    fields = {}
    links = []
    for n, (key, name, title, time, pages) in enumerate(OUTLINE, 1):
        seconds = 0
        for part in time.split(':'):
            seconds = seconds * 60 + int(part)
        movie = f"{FILM.split('?')[0]}?t={seconds}" if seconds else FILM
        slide = f"{HANDOUT.format(1)}#page={pages.split('–')[0]}"
        links.append(f'<a href="#{key}"><span>{n:02}</span>{name}</a>')
        fields[key.upper()] = f'''<div class="chapter-top">
        <div><div class="edition"><span>{n:02}</span><i></i>{name}</div>
          <h2 id="{key}-title">{title}</h2></div>
        <div class="citations">
          <a href="{movie}" aria-label="原课 {time}，{name}">▷ {time}</a>
          <a href="{slide}" aria-label="讲义 {pages} 页，{name}">讲义 {pages} 页 ↗</a>
          <a class="live-only" href="#share" data-start="{key}" aria-label="分享本节 · {name}">分享本节</a>
        </div>
      </div>'''
    fields['CONTENTS'] = '\n        '.join(links)
    fields['STARTS'] = '\n                '.join(
        f'<option value="{key}">{n:02} · {name}</option>'
        for n, (key, name, *_) in enumerate(OUTLINE, 1))
    return fields


def build_cs329z():
    stops = json.loads((SRC / 'schedule.json').read_text())
    lessons = {f'{i:02}': row for i, row in enumerate(
        (row for stop in stops for row in stop['lectures']), start=1)}
    # Source files, not old files in dist, determine which links are offered.
    companions = {p.stem for p in SRC.glob('[0-9][0-9].html')}
    if not companions <= lessons.keys() or '01' not in companions:
        raise ValueError('The reading pages must match the course schedule and include 01')
    stations, classes = timetable(stops, companions)
    for key in sorted(companions):
        item = lessons[key]
        fields = dict(NUMBER=key, TITLE=escape(item['title']), EN=escape(item['en']),
                      DATE=escape(item['date']), QUESTION=escape(item['question']),
                      FILM=recording(int(key), item))
        if item['slides']:
            fields['PDF'] = HANDOUT.format(int(key))
        if key == '01':
            fields.update(first_lecture_outline())
        render(f'{key}.html', ASSETS / f'{key}.html', fields)
        talk = f'{key}-talk.html'
        if (SRC / talk).is_file():
            qr = SRC / f'qr-{key}.svg'
            if qr.is_file():
                fields['QR'] = qr.read_text().strip()
            render(talk, ASSETS / talk, fields)
    render('island.html', DIST / 'island-cs329z.html',
           dict(STATIONS=stations, CLASSES=classes, FIRST='cs329z/01.html', FILM=FILM))


if __name__ == '__main__':
    build_cs329z()
