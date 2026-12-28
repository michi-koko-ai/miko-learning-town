"""Create the reader's guide from the lesson graph, notes, seminars and original citations."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = 'https://michi-koko-ai.github.io/miko-learning-town/'
MAP = SITE + 'islands.html#'


def build(book, courses, sources):
    intro = (ROOT / 'src/voyage/guide.md').read_text(encoding='utf-8').strip()
    parts = [intro.replace('](dist/', '](' + SITE)]
    add = parts.append

    def link(label, target):
        caption = label.replace('[', r'\[').replace(']', r'\]').replace('|', r'\|')
        return '[' + caption + '](' + target.replace('(', '%28').replace(')', '%29') + ')'

    def refs(keys):
        known = set()
        items = []
        for key in keys:
            title, url = sources[key]
            if url not in known:
                items.append(link(title, url))
            known.add(url)
        return ' · '.join(items)

    stages, order = {}, []
    add('## 四条学习航线')
    for route in book['paths']:
        slug = 'routes' + ('' if route['id'] == 'zero' else '/' + route['id'])
        add('### ' + link(route['name'] + ' · ' + route['verb'], MAP + slug))
        add(route['intro'] + ' 学完后，' + route['outcome'])
        legs = []
        for label, *targets in route['legs']:
            stops = []
            for key in targets:
                stages[key] = route['name']
                if key in book['special']:
                    title, dest = book['special'][key][0], MAP + key
                elif key in book['labs']:
                    title, dest = book['labs'][key]['title'], MAP + 'lab/' + key
                    order.append(key)
                else:
                    island, n = key.split('.')
                    title = book['notes'][key]['title']
                    dest = SITE + 'island-' + island + '.html#course/' + n
                    order.append(key)
                stops.append(link(title, dest))
            legs.append('- **' + label + '**　' + ' → '.join(stops))
        add('\n'.join(legs))
        add('**离开前试答**　' + route['check'])

    add('## 六座岛的课表和原始资料')
    add('每节课先列问题，再给原文和读法。外部页面可能需要登录或订阅。公开视频即使暂时无法播放，也可以独立完成站内实验。表中两种 MCP 流程按协议版本分别解释。船票与港口案例采用教学数据，引用的论文数字和真实提交单独标注。')
    for port, (name, question, objective, _) in book['ports'].items():
        base = SITE + f'island-{port}.html'
        add('### ' + link(name, base) + '　' + question)
        add(objective)
        for n, level in enumerate(courses[port]['levels'], 1):
            key = port + '.' + str(n)
            entry = book['notes'][key]
            local = [row[2] for row in level['history'] + level['cases']] + level['refs'] + level['tech']['refs']
            keys = [entry['source']] + entry.get('more', []) + [port + '.' + k for k in local]
            keys += [ref for ref, _ in book['guides'].get(key, [])]
            url = base + '#course/' + str(n)
            label = f"{n:02d}　{entry['title']} · {entry['en']}"
            add('#### ' + link(label, url) + '　' + stages[key])
            add('**' + entry['question'] + '**　' + link('深读', url + '/insight') + ' · ' +
                link('练习册', SITE + 'voyage/workbook.html#q' + str(order.index(key)+1)))
            add(entry['guide'])
            add(refs(keys))
        for key in order:
            lab = book['labs'].get(key)
            if not lab or lab['port'] != port:
                continue
            add('#### ' + link('实验 · ' + lab['title'], MAP + 'lab/' + key) + '　' + stages[key])
            add('**' + lab['question'] + '**　' + lab['goal'])
            for ref, guide in lab['sources']:
                add('- ' + refs([ref]) + '　' + guide)
        workshop = book['workshops'][port]
        add('#### ' + link('代码工坊 · ' + workshop['title'], MAP + 'workshop/' + port))
        add(workshop['task'] + ' ' + workshop['stretch'])
        add(link('练习本', f'dist/voyage/notebooks/{port}.ipynb')+' · ' +
            link('Python 参考实现', f'examples/voyage/{port}.py') + ' · ' + refs(workshop['sources']))

    add('## 用不同证据检验同一个说法')
    for i, (_, problem, _, _, _, experiment, keys, _) in enumerate(book['comparisons'], 1):
        add('### ' + link(problem, MAP + 'research/' + str(i)))
        add(experiment)
        add(refs(keys))
    add('### ' + link('两份解决清单如何对齐', MAP + 'benchmark'))
    add('用题号对齐两份历史提交。先从 44 道 Sphinx 任务开始，再回到全部 500 道。困惑时重读提交说明、逐题记录和分仓库汇总，记下你最后采信的文件和理由。')
    add(refs(['sweData', 'eval.s8', 'sweSummary', 'sweRun', 'sweTotals', 'openSummary', 'openRun', 'openTotals', 'sweReview']))

    add('## 按问题找公开课')
    for stage in book['paths']:
        add('### ' + stage['name'])
        for tier, problem, teacher, primary, other, guide, _, _ in book['seminars']:
            if tier == stage['name']:
                add('**' + problem + '**　' + teacher)
                add(guide)
                add(refs([primary, other]))

    add('## 技术年表')
    add('选择一个问题，沿行动、模型、记忆、验证、规划任一主题向前或向后走。大致时期、论文预印本、发布公告和规范版本各有自己的时间含义。')
    timeline = []
    for i, (date, question, term, _, _, source, _, _, *extra) in enumerate(book['history'], 1):
        timeline.append('- ' + link(date+' · '+term, MAP+'history/'+str(i)) + '　' + question + '　' + refs([source]+extra))
    add('\n'.join(timeline))
    add('## 维护')
    add('本文件由 `python3 build.py` 生成。编辑 `src/voyage/guide.md`、`src/voyage/` 中的课程资料或 `src/courses/` 的主课后再构建。研究方法与使用限制见[课程审计](ISLANDS-AUDIT.md)。')
    (ROOT / 'COURSES.md').write_text('\n\n'.join(parts)+'\n', encoding='utf-8')
