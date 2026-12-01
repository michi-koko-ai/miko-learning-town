"""Exercise two worker processes and the bell ledger against fresh temporary SQLite stores."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

PROGRAM = str(Path(__file__).resolve().parents[1] / "examples/clocktower_runtime.py")


def command(db, action, *args):
    return [sys.executable, PROGRAM, str(db), action, *map(str,args)]


def run(db, action, *args):
    return json.loads(subprocess.check_output(command(db, action, *args), text=True))


def check(db, expected, action, *args):
    result = run(db, action, *args)
    assert result["status"] == expected, (action, result)
    return result


with tempfile.TemporaryDirectory() as directory:
    db = Path(directory) / "rush.db"
    assert not run(db,"show")["chimes"]
    workers = [subprocess.Popen(command(db,"claim","--worker",who),stdout=subprocess.PIPE,text=True)
               for who in ["michi","koko"]]
    results = [json.loads(p.communicate()[0]) for p in workers]
    assert sorted(r["status"] for r in results) == ["busy","claimed"]
    seed = run(db,"show")["job"]
    first = seed["worker"]
    other = "koko" if first=="michi" else "michi"
    assert check(db,"advanced","tick","--ticks",2)["now"]==2
    assert check(db,"renewed","renew","--worker",first,"--epoch",1)["until"]==5
    check(db,"busy","claim","--worker",other)
    check(db,"advanced","tick","--ticks",3)
    check(db,"no_live_lease","renew","--worker",first,"--epoch",1)
    assert check(db,"claimed","claim","--worker",other)["epoch"]==2
    check(db,"missing_matching_receipt","ack","--worker",other,"--epoch",2)
    check(db,"fenced","fence","--epoch",2)
    check(db,"stale_epoch","deliver","--epoch",1)
    receipt=check(db,"rang","deliver","--epoch",2)["receipt"]
    assert check(db,"replayed","deliver","--epoch",2)["receipt"]==receipt
    check(db,"intent_conflict","deliver","--epoch",2,"--tone","amber")
    check(db,"missing_matching_receipt","ack","--epoch",2,"--worker",other,"--tone","amber")
    check(db,"no_live_lease","ack","--epoch",1,"--worker",first)
    assert check(db,"acked","ack","--epoch",2,"--worker",other)["receipt"]==receipt
    check(db,"complete","claim","--worker",first)
    assert len(run(db,"show")["chimes"])==1
    old_first = Path(directory)/"unseen.db"
    check(old_first,"claimed","claim","--worker","michi")
    check(old_first,"advanced","tick","--ticks",3)
    check(old_first,"claimed","claim","--worker","koko")
    check(old_first,"rang","deliver","--epoch",1)
    check(old_first,"replayed","deliver","--epoch",2)
    check(old_first,"stale_epoch","deliver","--epoch",1)
    assert len(run(old_first,"show")["chimes"])==1
print("PASS Real worker processes competed for a lease, renewed, expired, fenced stale writes, replayed one receipt, rejected a changed intent, and verified both delivery orders.")
