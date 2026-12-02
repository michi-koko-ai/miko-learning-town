"""Render the same source-backed handbook as a readable GitHub companion."""
import json
from pathlib import Path

BASE = Path(__file__).resolve().parent
PUBLIC = 'https://michi-koko-ai.github.io/miko-learning-town/harbor.html'

def render():
    handbook = json.loads((BASE/'handbook.json').read_text())
    references = json.loads((BASE/'reading-map.json').read_text())
    lines = ['# The Miko harness field guide', '',
             'Follow a request from the user to a model, a tool, its observation and the next decision. Every workbench has a small town example you can follow in an interactive diagram. The timing and shell costs in the game are teaching fixtures.', '',
             f'[Play Harbor Dispatch]({PUBLIC}) · [Compare real harnesses]({PUBLIC}#benches) · [Open the research room]({PUBLIC}#research)', '',
             'In Ayatori Thread Theatre the same order reaches a bellkeeper by a specialist call, a graph edge or a swarm handoff. Compare five native Strands recordings and follow the actual pickup receipt. [Play the puppet theatre](https://michi-koko-ai.github.io/miko-learning-town/ayatori.html#play) · [Read the worked example](field-notes/184-the-string-that-stayed-with-michi.md).', '',
             '## Build a three-cat swarm', '',
             'Give Koko the north notice, Michi the east notice, and Tama the west notice. The lead must receive one verified slip per pier before issuing a bulletin.', '',
             '```mermaid','flowchart LR','  G[Lead splits three tasks] --> N[North scout]','  G --> E[East scout]','  G --> W[West scout]','  N --> J[Join three source slips]','  E --> J','  W --> J','  J --> Q{All three verified?}','  Q -->|Yes| B[Issue one bulletin]','  Q -->|No| H[Withhold and report missing evidence]','```','',
             '[Run the Python example](examples/harbor_swarm.py) · [Read how it works](field-notes/03-three-cats-three-piers.md)', '']
    for i,p in enumerate(handbook['profiles']):
        lines += ['## '+p['name'],'',p['subtitle'],'',p['example'],'','```mermaid','flowchart LR']
        for j,label in enumerate(p['flow']):
            lines.append(f'  S{j}["{label}"]')
            if j: lines.append(f'  S{j-1} --> S{j}')
        lines += ['```','','**How the request moves**','']+[f'{j}. {v}' for j,v in enumerate(p['steps'],1)]
        lines += ['', '**Build** · '+p['build'],'','**Use** · '+p['use'],'','**Trade-off** · '+p['tradeoff'],'',
                  f'[Play with this diagram]({PUBLIC}#benches/{i}) · '+' · '.join(f'[{s["title"]}]({s["url"]})' for s in p['sources']),'']
    lines += ['## Papers and engineering reports','']
    for p in handbook['papers']:
        lines += ['### '+p['title'],'',p['kind'].capitalize()+'. '+p['claim'],'',p['experiment'],'',
                  '**Town example** · '+p['example'],'',' → '.join(p['flow']),'',f'[Read the original]({p["url"]})','']
    lines += ['## Visual glossary','',f'[Tap any step in the interactive glossary]({PUBLIC}#research).','']
    for g in handbook['glossary']:
        label,url=references[g['term']]
        lines+=['### '+g['term'],'',g['definition'],'',g['example'],'',' → '.join(g['flow']),'',f'[{label}]({url})','']
    return '\n'.join(lines)
if __name__=='__main__':
    (BASE.parents[1]/'HARNESS-GUIDE.md').write_text(render())
