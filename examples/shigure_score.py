"""Run a drum parade recovery rehearsal with Python 3 and SQLite.

Use --all for 48 policies, or --serve for two real EventSource experiments on
localhost. Only a score in SQLite is transactional. Audible drum strokes are
separate effects. The background-agent examples in town are simulations.
"""

import argparse
import itertools
import json
import sqlite3
import tempfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

SETTINGS = None
OPTIONS = {
    "cursor": ("applied", "received", "pulse"),
    "write": ("atomic", "split"),
    "repeat": ("unique", "append"),
    "retention": ("full", "short"),
    "gap": ("handoff", "skip"),
}
DEFAULT = dict(
    cursor="received", write="split", repeat="append", retention="full", gap="skip"
)
CUTS = ("partial", "received", "effect", "committed")
CUES = ("bell", "drum", "bamboo", "drum", "seal")


def ink(db, cue):
    db.execute("insert or ignore into marks(run, cue) values ('rain', ?)", (cue,))


def snapshot(db):
    score = [
        r[0]
        for r in db.execute("select cue from marks where run='rain' order by rowid")
    ]
    applied = db.execute("select applied from checkpoint where run='rain'").fetchone()[
        0
    ]
    return score, applied


def checkpoint(db):
    score, _ = snapshot(db)
    applied = 0
    while applied + 1 in score:
        applied += 1
    db.execute("update checkpoint set applied=? where run='rain'", (applied,))


def rehearse(p, fault, cut):
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder, "score.sqlite")
        db = sqlite3.connect(path)
        db.executescript(
            "create table marks(run text,cue integer);"
            "create table checkpoint(run text primary key,applied integer);"
            "insert into checkpoint values('rain',0);"
        )
        if p["repeat"] == "unique":
            db.execute("create unique index seen_cue on marks(run, cue)")
        for cue in range(1, fault):
            ink(db, cue)
        checkpoint(db)
        db.commit()
        received = fault - 1 if cut == "partial" else fault
        if cut in {"effect", "committed"}:
            # Closing with an open transaction models a writer dying before commit.
            ink(db, fault)
            if p["write"] == "split":
                db.commit()
            if cut == "committed":
                checkpoint(db)
                db.commit()
        db.close()
        db = sqlite3.connect(path)
        try:
            score, applied = snapshot(db)
            before = dict(score=score, received=received, applied=applied)
            resume = {"applied": applied, "received": received, "pulse": 90}[
                p["cursor"]
            ]
            floor = 1 if p["retention"] == "full" else fault + 1
            attempts = []
            sealed = False
            if resume > len(CUES):
                status = "invalid"
            elif resume + 1 < floor and p["gap"] == "handoff":
                status = "handoff"
            else:
                for cue in range(max(floor, resume + 1), len(CUES) + 1):
                    attempts.append(cue)
                    received = cue
                    if cue == len(CUES):
                        sealed = True
                        break
                    with db:
                        ink(db, cue)
                        if p["write"] == "atomic":
                            checkpoint(db)
                    if p["write"] == "split":
                        with db:
                            checkpoint(db)
                score, applied = snapshot(db)
                status = "exact" if score == [1, 2, 3, 4] else "damaged"
            return dict(
                fault=fault,
                cut=cut,
                before=before,
                resume=resume,
                floor=floor,
                attempts=attempts,
                score=score,
                received=received,
                applied=applied,
                sealed=sealed,
                status=status,
                missing=[i for i in range(1, 5) if i not in score],
                duplicates=[n for i, n in enumerate(score) if n in score[:i]],
            )
        finally:
            db.close()


def audit(p):
    runs = [rehearse(p, event, cut) for event, cut in itertools.product((2, 3), CUTS)]
    return dict(
        policy=p,
        runs=runs,
        totals={
            s: sum(r["status"] == s for r in runs)
            for s in ("exact", "damaged", "handoff", "invalid")
        },
    )


PAGE = r"""<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Shigure live wire</title><main><h1>Shigure live wire</h1><p>Watch this browser reconnect to a local event source. The server keeps the cue history for this experiment.</p><button id="partial">Break inside a character</button> <button id="gap">Dispatch cue 2 without saving it</button> <button id="repair" disabled>Replay from saved position 1</button><pre id="log" role="status"></pre></main><script>
let source, score=new Set(),received=[];
function play(mode, repair=false) {
 if(source)source.close(); if(!repair){score=new Set();received=[]}
 document.getElementById('repair').disabled=true;
 source=new EventSource('/cues?mode='+mode+(repair?'&after=1':''));
 source.addEventListener('cue',e=>{const id=Number(e.lastEventId),note=JSON.parse(e.data);
 received.push(id);
 if(note.name==='seal'){source.close();document.getElementById('repair').disabled=!(mode==='gap'&&!repair)}
 else if(mode!=='gap'||id!==2||repair)score.add(id);
 document.getElementById('log').textContent='Dispatched: '+received.join(', ')+'\nSaved score: '+[...score].sort().join(', ')+'\nLatest cue: '+note.label+' '+note.name;
 });
}
for(const mode of ['partial','gap'])document.getElementById(mode).onclick=()=>play(mode);
document.getElementById('repair').onclick=()=>play('gap',true);
</script></html>"""


class Parade(BaseHTTPRequestHandler):
    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/":
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.end_headers()
            self.wfile.write(PAGE.encode())
            return
        if parsed.path != "/cues":
            self.send_error(404)
            return
        q = parse_qs(parsed.query)
        raw = self.headers.get("Last-Event-ID") or q.get("after", ["0"])[0]
        if raw not in {"0", "1", "2", "3", "4", "5"}:
            self.send_error(400, "Unknown cursor")
            return
        cursor = int(raw)
        if cursor == 5:
            self.send_response(204)
            self.end_headers()
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/event-stream; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.end_headers()
        self.wfile.write(b"retry: 60\n\n")
        for cue, name in enumerate(CUES, 1):
            if cue <= cursor:
                continue
            data = json.dumps(dict(name=name, label="雨"), ensure_ascii=False)
            frame = f"id: {cue}\r\nevent: cue\r\ndata: {data}\r\n\r\n".encode()
            if cursor == 0 and cue == 2:
                if q.get("mode") == ["partial"]:
                    frame = frame[: frame.index("雨".encode()) + 1]
                self.wfile.write(frame)
                break
            self.wfile.write(frame)


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--all", action="store_true")
    args.add_argument("--serve", action="store_true")
    flags = args.parse_args()
    if flags.serve:
        with ThreadingHTTPServer(("127.0.0.1", 0), Parade) as server:
            print(f"http://127.0.0.1:{server.server_port}/", flush=True)
            server.serve_forever()
    elif flags.all:
        print(
            json.dumps(
                [
                    audit(dict(zip(OPTIONS, v)))
                    for v in itertools.product(*OPTIONS.values())
                ]
            )
        )
    else:
        print(json.dumps(audit(SETTINGS or DEFAULT)))
