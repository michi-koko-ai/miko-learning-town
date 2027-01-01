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
          <div class="group-title"><h3 id="{name}-name">{escape(stop['title'])}<small lang="en">{escape(stop['en'])}</small></h3>
          <p>{escape(stop['question'])}</p></div><ol start="{start}">{''.join(rows)}</ol></section>''')
    if len(seen) != 19 or len(stops) != 5 or FILM.split('?')[0].split('/')[-1] != stops[0]['lectures'][0]['video']:
        raise ValueError('Check the Fall 2026 schedule and the first lecture link')
    return '\n'.join(buttons), '\n'.join(groups)


def read_terms():
    """One keyed vocabulary for the index, independent lessons and projection pages."""
    groups = json.loads((SRC / 'terms.json').read_text())
    words, topics = {}, set()
    for group in groups:
        key = group['id']
        if key in topics or not re.fullmatch('[a-z0-9-]+', key) or not group['terms']:
            raise ValueError(f'Check glossary group {key}')
        topics.add(key)
        for term in group['terms']:
            slug = term['id']
            destination = term.get('link', group['link'])
            if (not re.fullmatch('[a-z][a-z0-9-]*', slug) or slug in words
                    or not re.search('[一-鿿]', term['zh']) or not re.search('[a-zA-Z]', term['en'])
                    or not term['meaning'].strip()
                    or not re.fullmatch(r'[0-9]{2}\.html#[a-z0-9-]+', destination)):
                raise ValueError(f'Check Chinese, English, definition, anchor and unique id for {slug}')
            words[slug] = term
    return groups, words


def english(term):
    short = term.get('abbr')
    return escape(term['en']) + (' · ' + escape(short) if short else '')


def term_markup(match, words, glossary, mentions):
    kind, slug = match.groups()
    if slug not in words:
        raise ValueError(f'Unknown course term {slug}')
    term = words[slug]
    en = f'<span class="term-en" lang="en">{english(term)}</span>'
    if kind == 'en:':
        return en
    # The first full pair in each lesson has a stable target. English-only
    # fragments and subsequent mentions must not claim the same fragment.
    anchor = ''
    if mentions is not None and slug not in mentions:
        mentions.add(slug)
        anchor = f' id="word-{slug}"'
    zh = escape(term["zh"])
    if kind == 'label:':
        return f'<span class="term-zh"{anchor}>{zh}</span> {en}'
    pair = f'<span class="term-zh">{zh}</span> {en}'
    definition = escape(term['meaning'])
    return (f'<a class="term"{anchor} href="{glossary}#{slug}" '
            f'data-definition="{definition}">{pair}</a>')


def glossary_fields(groups, words, mentions):
    filters, chapters = [], []
    for num, group in enumerate(groups, 1):
        key = group['id']
        zh, en = escape(group['zh']), escape(group['en'])
        filters.append(f'<option value="{key}">{zh} · {en}</option>')
        items = []
        for term in group['terms']:
            slug = term['id']
            name = escape(term['zh'])
            desc = escape(term['meaning'])
            short = escape(term.get('abbr', ''))
            aliases = escape(' '.join(term.get('aliases', [])))
            # An explicitly chosen comparison or exercise wins over the
            # first occurrence. Otherwise go straight to the word in context.
            lesson = group['link'].split('#')[0]
            dest = term.get('link', group['link'])
            if 'link' not in term and slug in mentions.get(lesson, ()):
                dest = f'{lesson}#word-{slug}'
            items.append(f'''<li class="entry" id="{slug}" data-abbr="{short}" data-aliases="{aliases}">
            <h3><a href="#{slug}"><span>{name}</span> <span lang="en">{english(term)}</span></a></h3>
            <p>{desc}</p>
            <a class="example-link" href="{dest}" aria-label="回课堂，看{name}的例子">回课堂 <span aria-hidden="true">→</span></a>
          </li>''')
        chapters.append(f'''<section class="topic" data-topic="{key}" aria-labelledby="topic-{key}">
        <h2 id="topic-{key}"><span aria-hidden="true">{num:02}</span> {zh} <small lang="en">{en}</small></h2>
        <ol>{''.join(items)}</ol>
      </section>''')
    return dict(TOTAL=str(len(words)), FILTERS='\n          '.join(filters), ENTRIES='\n      '.join(chapters))


def render(source, destination, fields, words=None):
    page = (SRC / source).read_text()
    for key, value in fields.items():
        page = page.replace('__' + key + '__', value)
    # [[slug]] opens a definition in place. Label and English-only variants
    # avoid nested links and allow bilingual diagrams with two lines.
    glossary = 'cs329z/glossary.html' if destination.parent == DIST else 'glossary.html'
    mentions = set() if re.fullmatch(r'[0-9]{2}\.html', source) else None
    page = re.sub(r'\[\[(label:|en:)?([a-z0-9-]+)\]\]',
                  lambda m: term_markup(m, words or {}, glossary, mentions), page)
    if re.search(r'\[\[[a-zA-Z][\w:-]*\]\]|__[A-Z_]+__', page):
        raise ValueError(f'Unfilled template in {source}')

    def revision(match):
        path = match[1]
        fingerprint = sha256((destination.parent / path).read_bytes()).hexdigest()[:12]
        return f'"{path}?v={fingerprint}"'

    page = re.sub(r'"((?:cs329z/)?[\w-]+\.(?:css|js))"', revision, page)
    destination.write_text(page)
    return mentions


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


CHAPTER_EN = {
    'intro': 'Course Overview',
    'history': 'History of Agents',
    'loop': 'Agent Architecture',
    'reason': 'Reasoning & Acting',
    'memory': 'Memory & Tools',
    'systems': 'Compound AI Systems',
    'safety': 'Reliability & Safety',
}


# Page numbers are PDF pages. The clock follows the original Stanford recording,
# including the live questions (in particular the positional-embedding question).
BUILDERS = [
    ('intro', '预测', '下一格写什么？', '00:00', '1–23'),
    ('attention', '注意力', '两只猫换个位置，谁拿到了票？', '16:05', '24–60'),
    ('length', '长文本', '桌子够大，就能找到那张票吗？', '28:37', '61–91'),
    ('training', '训练', '猜错一个词，模型怎么学？', '36:05', '92–118'),
    ('inference', '读与写', '为什么第一格要等，后面还要等？', '52:42', '119–135'),
    ('draft', '草稿与核对', '先猜三格，真的能快一点吗？', '57:37', '136–148'),
    ('format', '输出格式', '每一栏都填对格式，信就能发吗？', '1:05:02', '149–159'),
    ('context', '上下文', '只能带三张纸条，你会带哪三张？', '1:10:17', '160–176'),
]
BUILDER_EN = {
    'intro': 'Next Token', 'attention': 'Attention', 'length': 'Long Context',
    'training': 'Training', 'inference': 'Inference', 'draft': 'Speculation',
    'format': 'Structured I/O', 'context': 'Context',
}


# Lecture 3/4 chapter clocks follow the recordings (transcript headings).
RAG = [
    ('why', '为什么检索', '资料库有正确答案，为什么还是没找到？', '05:53', ''),
    ('pipeline', '流水线', '先找页，再读页，最后才写答案', '08:55', ''),
    ('chunk', '切块与上下文', '一页切多碎，才找得到那一句？', '23:28', ''),
    ('index', '索引', '百万页里，怎样一眨眼翻到附近？', '45:14', ''),
    ('search', '关键词与语义', '查编号和查意思，是两种找法', '48:42', ''),
    ('rerank', '混合与重排', '两路都找，再请一位细读的裁判', '1:02:34', ''),
    ('agentic', '会自己查的检索', '查一次不够，谁决定再查？', '1:08:18', ''),
    ('failures', '失败与评测', '答错了，是没找到还是没读懂？', '1:14:29', ''),
]
RAG_EN = {
    'why': 'Why RAG', 'pipeline': 'Retriever–Reader', 'chunk': 'Chunking',
    'index': 'Indexing & ANN', 'search': 'BM25 vs DPR', 'rerank': 'Hybrid & Rerank',
    'agentic': 'Agentic RAG', 'failures': 'Failure Modes',
}
TOOLS = [
    ('why', '为什么要工具', '算不准、没见过、够不着', '14:46', ''),
    ('what', '什么是工具', '一句请求怎样变成有类型的参数？', '20:59', ''),
    ('train', '教模型用工具', '没人标注，它怎么学会伸手？', '30:58', ''),
    ('scale', '工具变多', '一万六千个接口，说明书放得下吗？', '49:02', ''),
    ('gorilla', '工具幻觉', '编一个不存在的接口，怎么办？', '56:11', ''),
    ('mcp', '统一接口', '每个应用都要重接一遍吗？', '1:04:28', ''),
    ('eval', '评测', '做对一次，和次次做对差多远？', '1:15:24', ''),
    ('safety', '安全与审批', '工具说的话，能当命令听吗？', '1:15:24', ''),
]
TOOLS_EN = {
    'why': 'Why Tools', 'what': 'Function Calling', 'train': 'Toolformer',
    'scale': 'ToolLLM', 'gorilla': 'Gorilla', 'mcp': 'MCP',
    'eval': 'BFCL & τ-bench', 'safety': 'Safety & Approval',
}

# Lecture 5 chapter clocks follow the recording (YouTube chapters).
FRAMEWORKS = [
    ('pillars', '三支柱', '数据、系统、评估，缺一会怎样？', '02:50', ''),
    ('dspy', 'DSPy 签名', '先签合同，再拼模块', '08:02', ''),
    ('optimizer', '优化器', '小模型 55% 到 100%，改了什么？', '26:30', ''),
    ('agent', '一行智能体', '把决定权交给模型', '35:48', ''),
    ('langgraph', 'LangGraph', '把控制流画成状态机', '42:20', ''),
    ('harness', '运行框架', '同一模型换外壳，成功率就变', '55:36', ''),
    ('temporal', '编排与遥测', '失败了，自动重试还要看得见', '1:02:21', ''),
    ('practices', '最佳实践', '先简单，用评估做决定', '1:07:47', ''),
]
FRAMEWORKS_EN = {
    'pillars': 'Three Pillars', 'dspy': 'DSPy Signatures', 'optimizer': 'GEPA Optimizer',
    'agent': 'ReAct & RLM', 'langgraph': 'LangGraph', 'harness': 'Agent Harnesses',
    'temporal': 'Temporal & Telemetry', 'practices': 'Best Practices',
}

# Lecture 6 chapter clocks follow the recording (YouTube chapters).
PATTERNS = [
    ('control', '控制流谱系', '谁决定下一步？', '03:29', ''),
    ('workflow', '工作流五模式', '顺序写死时，有哪五种基本图纸？', '06:45', ''),
    ('compose', '组合模式', '五种图纸拼起来是什么样？', '14:54', ''),
    ('react', 'ReAct', '先想，再动手', '33:40', ''),
    ('reflexion', '反思与批评', '没反馈的自我批评会帮倒忙', '37:41', ''),
    ('codeact', 'CodeAct', '代码是行动的正确形状', '45:25', ''),
    ('plan', '先规划再执行', '把计划编译成图', '49:09', ''),
    ('context', '上下文五招', '聚焦，又不丢连续性', '55:43', ''),
    ('pi', 'Pi 极简外壳', '强模型配简单外壳，安全自己扛', '1:12:05', ''),
]
PATTERNS_EN = {
    'control': 'Workflows vs Agents', 'workflow': 'Five Workflow Patterns',
    'compose': 'STORM & Archon', 'react': 'ReAct',
    'reflexion': 'Reflexion & CRITIC', 'codeact': 'CodeAct',
    'plan': 'ReWOO & LLMCompiler', 'context': 'Context Management',
    'pi': 'Pi Minimal Harness',
}

# Lecture 7 chapter clocks follow the recording (transcript boundaries).
MEMORY = [
    ('loss', '三种丢失', '存了却找不回，压缩掉约束', '02:38', ''),
    ('coala', 'CoALA 四类记忆', '先分类，再谈存储', '06:42', ''),
    ('param', '参数 vs 上下文', '记在权重里还是提示里', '17:03', ''),
    ('stores', 'What/When/How 与存储', '文件、数据库还是图谱', '21:08', ''),
    ('procedures', '模式① 学程序', '成功经验变技能库', '30:56', ''),
    ('tiered', '模式② 分层', '模型用工具管自己的记忆', '44:08', ''),
    ('reflect', '模式③ 反思巩固', '经历反思成教训', '54:27', ''),
    ('maintain', '模式④ 维护', '记忆要有人打理', '58:18', ''),
    ('eval', '评估与开放问题', '检索不等于会用', '1:07:04', ''),
]
MEMORY_EN = {
    'loss': 'Three Losses', 'coala': 'Four Memory Types',
    'param': 'Parametric vs Context', 'stores': 'Design Questions & Stores',
    'procedures': 'Learning Procedures', 'tiered': 'Tiered Hierarchy',
    'reflect': 'Reflective Consolidation', 'maintain': 'Memory Maintenance',
    'eval': 'Evaluation & Open Problems',
}

MULTI = [
    ('ladder', '复杂度阶梯', '每上一级，失控也多一点', '00:00', ''),
    ('evidence', '缩放证据', '看任务也看模型', '00:00', ''),
    ('orchestration', '编排', '谁指挥这支队伍', '00:00', ''),
    ('communication', '通信', '猫猫们怎么说话', '00:00', ''),
    ('coordination', '协调', '任务归谁，状态放哪', '00:00', ''),
    ('failures', '失败图谱', '没人把关时最可怕', '00:00', ''),
    ('compiler', '案例：C 编译器', '可切分、可验证、可归属', '00:00', ''),
    ('decision', '决策清单', '收益大于协调成本才组队', '00:00', ''),
]
MULTI_EN = {
    'ladder': 'Complexity Ladder', 'evidence': 'Scaling Evidence',
    'orchestration': 'Orchestration', 'communication': 'Communication',
    'coordination': 'Coordination', 'failures': 'Failure Modes',
    'compiler': 'Case Study', 'decision': 'Decision Checklist',
}


def lecture_outline(number, film, outline, labels, share=True):
    fields = {}
    links, replay = [], []
    for n, (key, name, title, time, pages) in enumerate(outline, 1):
        seconds = 0
        for part in time.split(':'):
            seconds = seconds * 60 + int(part)
        movie = f"{film.split('?')[0]}?t={seconds}" if seconds else film
        slide = f"{HANDOUT.format(number)}#page={pages.split('–')[0]}" if pages else HANDOUT.format(number)
        replay.append(f'<a href="{movie}"><time>{time}</time><span>{title}'
                      f'<small lang="en">{escape(labels[key])}</small></span></a>')
        links.append(f'<a href="#{key}" class="chapter-jump"><span>{n:02}</span><b>{name}</b>'
                     f'<small lang="en">{escape(labels[key])}</small></a>')
        fields[key.upper()] = f'''<div class="chapter-top">
        <div><div class="edition"><span>{n:02}</span><i></i>{name} <small lang="en">{escape(labels[key])}</small></div>
          <h2 id="{key}-title">{title}</h2></div>
        <div class="citations">
          <a href="{movie}" aria-label="原课 {time}，{name}">▷ {time}</a>
          <a href="{slide}" aria-label="讲义{(' ' + pages + ' 页') if pages else ''}，{name}">讲义{(' ' + pages + ' 页') if pages else ''} ↗</a>
          {f'<a class="live-only" href="#share" data-start="{key}" aria-label="分享本节 · {name}">分享本节</a>' if share else ''}
        </div>
      </div>'''
    fields['REPLAY'] = '\n        '.join(replay)
    fields['CONTENTS'] = '\n        '.join(links)
    fields['STARTS'] = '\n                '.join(
        f'<option value="{key}">{n:02} {name} · {escape(labels[key])}</option>'
        for n, (key, name, *_) in enumerate(outline, 1))
    return fields


def reading_list(groups):
    """Keep source titles, reading prompts and corresponding slide numbers together."""
    sections = []
    links = set()
    for group in groups:
        items = []
        for page, label, url, why in group['items']:
            if not url.startswith('https://') or url in links or not why:
                raise ValueError(f'Check reading {label}')
            links.add(url)
            source = (f'<a class="page-mark" href="{HANDOUT.format(2)}#page={page}"'
                      f' aria-label="原讲义第 {page} 页">第 {page} 页</a>') if page else '<span class="page-mark">延伸</span>'
            items.append(f'<li>{source}<div><a lang="en" href="{escape(url)}">{escape(label)}</a>'
                         f'<p>{escape(why)}</p></div></li>')
        sections.append(f'<details class="fold" id="{group["id"]}"><summary>{escape(group["title"])}'
                        f'<small>{len(items)} 篇</small></summary><div><ol class="books">'
                        + ''.join(items) + '</ol></div></details>')
    return '\n        '.join(sections)


def build_cs329z():
    stops = json.loads((SRC / 'schedule.json').read_text())
    lessons = {f'{i:02}': row for i, row in enumerate(
        (row for stop in stops for row in stop['lectures']), start=1)}
    # Source files, not old files in dist, determine which links are offered.
    companions = {p.stem for p in SRC.glob('[0-9][0-9].html')}
    if not companions <= lessons.keys() or '01' not in companions:
        raise ValueError('The reading pages must match the course schedule and include 01')
    stations, classes = timetable(stops, companions)
    words, groups, mentions = {}, [], {}
    if (SRC / 'glossary.html').is_file():
        groups, words = read_terms()
    replay = ''
    for key in sorted(companions):
        item = lessons[key]
        fields = dict(NUMBER=key, TITLE=escape(item['title']), EN=escape(item['en']),
                      DATE=escape(item['date']), QUESTION=escape(item['question']),
                      FILM=recording(int(key), item))
        if item['slides']:
            fields['PDF'] = HANDOUT.format(int(key))
        if key == '01':
            fields.update(lecture_outline(1, fields['FILM'], OUTLINE, CHAPTER_EN))
        if key == '03':
            fields.update(lecture_outline(3, fields['FILM'], RAG, RAG_EN, share=False))
        if key == '04':
            fields.update(lecture_outline(4, fields['FILM'], TOOLS, TOOLS_EN, share=False))
        if key == '05':
            fields.update(lecture_outline(5, fields['FILM'], FRAMEWORKS, FRAMEWORKS_EN, share=False))
        if key == '06':
            fields.update(lecture_outline(6, fields['FILM'], PATTERNS, PATTERNS_EN, share=False))
        if key == '07':
            fields.update(lecture_outline(7, fields['FILM'], MEMORY, MEMORY_EN, share=False))
        if key == '08':
            fields.update(lecture_outline(8, fields['FILM'], MULTI, MULTI_EN, share=False))
        if key == '02':
            fields.update(lecture_outline(2, fields['FILM'], BUILDERS, BUILDER_EN))
            replay = fields['REPLAY']
            for part in ('readings', 'questions'):
                path = SRC / ('02-' + part + '.json')
                if path.is_file():
                    data = json.loads(path.read_text())
                    fields[part.upper()] = (reading_list(data) if part == 'readings' else
                                            json.dumps(data, ensure_ascii=False).replace('<', r'\u003c'))
        page = f'{key}.html'
        mentions[page] = render(page, ASSETS / page, fields, words)
        talk = f'{key}-talk.html'
        if (SRC / talk).is_file():
            qr = SRC / f'qr-{key}.svg'
            if qr.is_file():
                fields['QR'] = qr.read_text().strip()
            render(talk, ASSETS / talk, fields, words)
    if groups:
        render('glossary.html', ASSETS / 'glossary.html', glossary_fields(groups, words, mentions))
    render('island.html', DIST / 'island-cs329z.html',
           dict(STATIONS=stations, CLASSES=classes, FIRST='cs329z/01.html', FILM=FILM, REPLAY=replay), words)


if __name__ == '__main__':
    build_cs329z()
