"""Build a single-file chart, including core quests and same-tab navigation."""
from base64 import b64encode
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
TOWN = "https://michi-koko-ai.github.io/miko-learning-town/"


def read(name):
    return (DIST / name).read_text()


def images(page, names):
    for name in names:
        path = "assets/" + name
        assert path in page
        encoded = b64encode((DIST / path).read_bytes()).decode()
        page = page.replace(path, f"data:image/{name.split('.')[-1]};base64,{encoded}")
    return page


def core_quests():
    # Keep the engine and lesson data identical to the deployed game. The
    # original map, background renderer and course directory aren't needed.
    html = read("index.html")
    html = html[html.index("<body>"):html.index("</body>")]
    html = html.replace("<body>", '<body data-initial-quest="__INITIAL_QUEST__">')
    html = re.sub(r'<img [^>]*>', '', html)
    css = "\n".join(read(name + ".css") for name in
                   ("town", "learning-flow", "furoshiki-counter", "mistbell-tower"))
    js = "\n;\n".join(read(name + ".js") for name in (
        "passport", "learning-flow", "examples/furoshiki", "furoshiki-counter",
        "examples/mistbell", "mistbell-tower", "town"))
    assert "</script" not in js.lower()
    doc = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="{TOWN}">'
           '<meta name="viewport" content="width=device-width,initial-scale=1">'
           f'<style>{css}</style></head>{html}<script>{js}</script></body></html>')
    return images(doc, ("mistbell-tower.webp", "sakura-bento.webp"))


page = read("islands.html").replace('<script src="passport.js"></script>', '').replace("<body>", f'<body data-preview="{TOWN}">')
# The single-file map keeps its original offline subset. The complete curriculum ships in dist/.
page = re.sub(r'<(?:link rel="stylesheet" href|script defer src)="voyage/[^"]+">(?:</script>)?', '', page)
page = re.sub(r'<link rel="stylesheet" href="islands\.css(?:\?[^"]*)?">', lambda _: '<style>' + read("islands.css") + '</style>', page)
page = re.sub(r'<script defer src="(?:town-catalog|islands)\.js[^"]*"></script>', '', page)
code = '\n;\n'.join(read(file) for file in ('passport.js', 'town-catalog.js', 'islands.js'))
assert '</script' not in code.lower()
page = images(page, ("sea-chart.webp", "sea-chart-mobile.webp", "voyagers.webp", "paw.png"))
attention = read('attention.html').replace('<script src="passport.js"></script>', '<script>' + read("passport.js") + '</script>').replace('<script defer src="course-ticket.js"></script>', '')
attention = json.dumps(images(attention, ("voyagers.webp",)), ensure_ascii=False).replace("<", r"\u003c")
page = page.replace('</body>', f'<script type="application/json" id="attention-bundle">{attention}</script>\n</body>')
core = json.dumps(core_quests(), ensure_ascii=False).replace("<", r"\u003c")
page = page.replace('</body>', f'<script type="application/json" id="core-quests">{core}</script>\n'
                    f'<script>\n{code}\n</script></body>')
(ROOT / 'Miko-Islands.html').write_text(page)
