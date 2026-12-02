"""Test three ways to preserve a pickup opportunity. Run with TLA_JAVA and TLA_JAR."""

import itertools
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path
from shutil import copyfile

root = Path(__file__).resolve().parent
rows = []
with tempfile.TemporaryDirectory() as workspace:
    d = Path(workspace)
    copyfile(root / "FoxfireInvite.tla", d / "FoxfireInvite.tla")
    for gate, method in itertools.product(
        ["open", "blink", "closed"], ["moment", "scan", "atomic"]
    ):
        cfg = f'SPECIFICATION Shift\nCONSTANTS GateKind = "{gate}" Method = "{method}"\nINVARIANT ReceiptSound\nPROPERTY Collected\nCHECK_DEADLOCK FALSE\n'
        (d / "Run.cfg").write_text(cfg)
        out = subprocess.run(
            [
                os.environ.get("TLA_JAVA", "java"),
                "-XX:+UseParallelGC",
                "-Xmx256m",
                "-jar",
                os.environ["TLA_JAR"],
                "-workers",
                "1",
                "-config",
                "Run.cfg",
                "FoxfireInvite",
            ],
            cwd=d,
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            timeout=45,
        )
        report = out.stdout
        ok = "Model checking completed. No error has been found." in report
        assert ok or "Temporal property Collected was violated" in report, report
        assert ok == (gate == "open" or (gate == "blink" and method == "atomic"))
        rows.append(
            dict(
                gate=gate,
                method=method,
                collected=ok,
                distinct=int(
                    re.search(r"(\d+) distinct states found", report).group(1)
                ),
            )
        )
(root / "invite-checks.json").write_text(json.dumps(rows, indent=2) + "\n")
print(
    "PASS nine TLC invitation configurations checked against receipt integrity and eventual pickup."
)
