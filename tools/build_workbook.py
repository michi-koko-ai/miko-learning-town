"""Produce the self-contained print edition using the very same texts as the course."""
from base64 import b64encode
from html import escape
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'dist'
OUT = WEB / 'voyage' / 'workbook.html'
ROUNDS = [('今天', '用自己的话解释'), ('隔天', '凭记忆重画'), ('下周', '换个场景试试')]
COMPASS = """<svg class="wind" viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke="currentColor">
<circle cx="60" cy="60" r="50"/><circle cx="60" cy="60" r="40" stroke-dasharray="1.2 4.04"/>
<path d="M22 22 60 49 98 22 71 60 98 98 60 71 22 98 49 60Z"/>
<path d="M60 3 68 52 117 60 68 68 60 117 52 68 3 60 52 52Z" fill="#fff8e9"/>
<path d="M60 3 60 60 52 52ZM117 60 60 60 68 52ZM60 117 60 60 68 68ZM3 60 60 60 52 68Z" fill="currentColor"/>
<circle cx="60" cy="60" r="5" fill="#fff8e9"/></svg>"""


def clean(s):
    return escape(str(s).replace('–', '-').replace('—', '-').replace('‑', '-'))


def image(key):
    return 'data:image/webp;base64,' + b64encode((WEB / 'assets' / (key+'.webp')).read_bytes()).decode('ascii')


def build(book, courses):
    items = []
    for path in book['paths']:
        for leg in path['legs']:
            for key in leg[1:]:
                if key in book['notes']:
                    port, index = key.split('.')
                    source = courses[port]['levels'][int(index)-1]
                    entry = book['notes'][key]
                elif key in book['labs']:
                    entry = book['labs'][key]
                    port, source = entry['port'], None
                else:
                    continue
                items.append((key, port, source, entry, path['name']))
    assert len(items) == 48
    pages = []
    def add(body, style, section, link, caption, anchor=''):
        number = len(pages)+1
        heading = f"""<header><a href="#contents">MIKO　 /　 学习群岛</a>
            <span>{clean(section)}</span></header>"""
        footer = f"""<footer><a class="page-link" href="#{link}">{clean(caption)}　›</a>
            <span>AI AGENTS　 /　 <b>{number:02d}</b></span></footer>"""
        pages.append(f'<section class="sheet {style}" id="{anchor or "p"+str(number)}">'
                     + heading + '<div class="inside">' + body + '</div>'+footer+'</section>')

    def source_link(ref):
        name, url = book['sources'][ref]
        return f'<a class="ref" rel="noreferrer" href="{escape(url)}">{clean(name)}　↗</a>'

    pages.append(f"""<section class="sheet cover" id="start"><div class="cover-art" role="img" aria-label="Michi 和 Koko 看着海图上的发光纸船"></div>
    <div class="cover-info">{COMPASS}<div class="kicker">MIKO　/　学习群岛　　·　　AI AGENTS</div>
    <h1>和双猫学 AI 智能体</h1>
    <div class="sub">从查证一班船，到评审一套系统</div>
    <div class="cover-end"><div><strong>航海练习册</strong><span>48 个主题　·　144 道练习　·　附参考思路</span></div>
    <a href="#contents">翻到目录　›</a></div></div></section>""")
    intro = """<div class="kicker">试航　/　第一道题</div>
    <h2>两张纸，两个时间。你信哪张？</h2>
    <div class="opening"><p>现在是 16:20。Michi 想赶今天的东线末班船。旧票写着 18:00，码头牌写着 17:00。Koko 能向港口查两次，只能查，不能买。先停在这里，说说你会怎么问。</p></div>
    <div class="journey" role="img" aria-label="学习群岛的灯塔、书院、工具港、冰晶、枫叶和星象台"></div>
    <h3>如果第一张回执写的是西线呢？</h3>
    <p>再查一次，明确写出今天、东线和末班。若仍无有效回执，就说明暂时无法确认。模型可以提议下一步，程序负责执行，结果会改变下一次决定。把这条回路画出来，你就画出了一个智能体循环。</p>
    <h3>一本练习册可以用三次</h3>
    <ol class="guide">
    <li><b>今天</b>先为开头的情境做决定，再试第一题。卡住时翻到对应的参考页，读完合上书，用自己的话复述。</li>
    <li><b>隔天</b>凭记忆画流程、表格或算式。补一笔，标明最容易漏掉的条件。</li>
    <li><b>下周</b>换个行业试第三题。对照参考思路，给自己的方案添一个可能失败的例子。</li></ol>
    <p class="fine">练习间隔可以调整。目录中的页码、每页的跳转和参考页的原文标题都可以点击。题中人物、业务与计算样本均用于教学。研究结论请按对应来源与实验范围理解。</p>"""
    add(intro, 'brief', '怎样使用这本练习册', 'contents', '按问题选课')
    for first in [1, 25]:
        parts = ['<div class="kicker">CONTENTS　/　'+('01' if first==1 else '02')+'</div>',
                 '<h2>'+('从一次行动走到系统设计' if first==1 else '从定位故障走到架构评审')+'</h2>',
                 '<div class="index-label"><span>序号与主题</span><span>航线</span><span>练习</span><span>参考</span></div>']
        for n in range(first, first+24):
            _, port, _, entry, stage = items[n-1]
            parts.append(f"""<div class="row {port}">
            <a href="#q{n}"><i>{n:02d}</i><span>{clean(entry['title'])}</span></a>
            <span>{stage}</span><a href="#q{n}">{n+4:02d}</a><a href="#a{n}">{n+52:02d}</a></div>""")
        if first==1:
            add(''.join(parts),'index','主题目录　/　01 - 24','contents2','继续浏览 25 - 48','contents')
        else:
            add(''.join(parts),'index','主题目录　/　25 - 48','q1','从第一题开始','contents2')

    for n, (key,port,lesson,entry,stage) in enumerate(items,1):
        name = book['ports'][port][0]
        intro = lesson['mission'] if lesson else entry['story']
        rows = [(entry['prompt'],entry['answer']), *book['practice'][key]]
        questions = ''.join(f"""<div class="attempt work{i}"><div class="round"><b>{i:02d}</b>
            <span>{when}　/　{action}</span></div><p>{clean(question)}</p><div class="space"></div></div>"""
            for i, ((question,_), (when,action)) in enumerate(zip(rows,ROUNDS),1))
        body = f"""<div class="title-block"><div><div class="kicker">练习 {n:02d}　/　{stage}　·　{name}</div>
        <h2>{clean(entry['title'])}</h2><span class="latin">{clean(entry['en'])}</span></div>
        <div class="scene" role="img" aria-label="双猫的{name}插画"></div></div>
        <div class="case"><b>{clean(entry['question'])}</b><p>{clean(intro)}</p></div>
        <div class="exercise-body">{questions}</div>"""
        add(body, 'exercise '+port, '航海练习册　/　'+name, 'a'+str(n), f'对照第 {n+52} 页的参考思路', 'q'+str(n))

    for n, (key,port,lesson,entry,stage) in enumerate(items,1):
        name=book['ports'][port][0]
        pairs=[(entry['prompt'],entry['answer']), *book['practice'][key]]
        if lesson:
            tech=lesson['tech']
            example,steps=tech['runs'][0]
            nodes=''.join(f"<span>{clean(tech['nodes'][j][0])}</span>" for j,_,_ in steps)
            primer=f"""<h3>{clean(entry['claim'])}</h3><p>{clean(entry['analysis'])}</p>
            <div class="signal"><b>沿案例走一遍　/　{clean(example)}</b><div>{nodes}</div></div>"""
            citation=entry['source']
        else:
            primer='<div class="mechanism">'+''.join(f"<p><b>{clean(title)}</b>　{clean(detail)}</p>"
                           for title,detail in entry['steps'])+'</div>'
            citation=entry['sources'][0][0]
        answers=''.join(f"""<div class="answer"><b>{when}</b><p>{clean(answer)}</p></div>"""
                        for (_,answer),(when,_) in zip(pairs,ROUNDS))
        course=next(r for r in book['seminars'] if book['classroom'][key] in r[3:5])
        body=f"""<div class="answer-title"><div><div class="kicker">参考 {n:02d}　/　{stage}　·　{name}</div>
          <h2>{clean(entry['title'])}</h2></div>{COMPASS}</div>
          <div class="primer">{primer}</div>
          <div class="answers">{answers}</div>
          <div class="caution"><b>再检查一个条件</b><p>{clean(entry['limit'])}</p></div>
          <div class="reading"><div><b>原文</b>{source_link(citation)}</div>
          <div><b>选读</b>{source_link(course[3])}</div></div>"""
        add(body, 'solution '+port, '参考思路　/　'+name,'q'+str(n),f'回到第 {n+4} 页的练习','a'+str(n))

    css=(ROOT/'src'/'voyage'/'workbook.css').read_text(encoding='utf-8')
    for key in ['paper-boat','academy-scenes','sea-chart']:
        css=css.replace('asset:'+key,image(key))
    assert len(pages)==100 and 'asset:' not in css
    html='''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<title>Miko 学习群岛 · 和双猫学 AI 智能体 · 航海练习册</title><style>'''+css+'</style></head><body><main>\n'
    OUT.write_text(html+'\n'.join(pages)+'\n</main></body></html>\n',encoding='utf-8')


if __name__ == '__main__':
    book=json.loads((WEB/'voyage'/'book.js').read_text(encoding='utf-8').split(
        'window.MikoBook = ',1)[1].strip().removesuffix(';'))
    courses={p.stem: json.loads(p.read_text(encoding='utf-8')) for p in (ROOT/'src'/'courses').glob('*.json')}
    build(book,courses)
