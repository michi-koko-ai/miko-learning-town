"""Check a ticket invariant and a pickup eventuality using independent TLC runs."""

import itertools
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parent


def counterexample(report):
    """TLC may print the state variables in any order."""
    trace = []
    loop = None
    pattern = r"^State (\d+): ([^\n]+)\n((?:/\\ [^\n]*\n)*)"
    for match in re.finditer(pattern, report, re.MULTILINE):
        _, action, body = match.groups()
        if action == "Stuttering":
            loop = len(trace)
            continue
        fields = dict(re.findall(r"^/\\ (\w+) = (\w+)$", body, re.MULTILINE))
        if fields:
            trace.append(
                dict(
                    action=action.split()[0].strip("<>"),
                    coins=int(fields["coins"]),
                    picked=fields["picked"] == "TRUE",
                    gate=fields["gate"] == "TRUE",
                )
            )
    back = re.search(r"Back to state (\d+):", report)
    if back:
        loop = int(back.group(1))
    return trace, loop


def check(directory, config, name):
    (directory / "Run.cfg").write_text(config)
    command = [
        os.environ.get("TLA_JAVA", "java"),
        "-XX:+UseParallelGC",
        "-Xmx256m",
        "-jar",
        os.environ["TLA_JAR"],
        "-workers",
        "1",
        "-seed",
        "1",
        "-config",
        "Run.cfg",
        "Kitsunebi",
    ]
    run = subprocess.run(
        command,
        cwd=directory,
        text=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        timeout=45,
    )
    report = run.stdout
    success = "Model checking completed. No error has been found." in report
    if not success:
        violation = (
            "Invariant OneCoin is violated"
            if name == "safe"
            else "Temporal property GetsCoin was violated"
        )
        assert violation in report, report
    trace, loop = counterexample(report)
    if not success:
        assert trace
        if name == "live":
            assert loop in range(1, len(trace) + 1)
        else:
            assert trace[-1]["coins"] == 2
    distinct = int(re.search(r"(\d+) distinct states found", report).group(1))
    return {"pass": success, "distinct": distinct, "trace": trace, "loop": loop}


def run():
    specs = {"none": "Base", "weak": "Weak", "strong": "Strong"}
    records = []
    with tempfile.TemporaryDirectory() as workspace:
        directory = Path(workspace)
        copyfile(ROOT / "Kitsunebi.tla", directory / "Kitsunebi.tla")
        for seal, blinks, duty in itertools.product(
            [False, True], [False, True], specs
        ):
            row = dict(seal=seal, blinks=blinks, duty=duty)
            for name, clause in [
                ("safe", "INVARIANT OneCoin"),
                ("live", "PROPERTY GetsCoin"),
            ]:
                config = f"SPECIFICATION {specs[duty]}\nCONSTANTS Seal = {str(seal).upper()} Blinks = {str(blinks).upper()}\n{clause}\nCHECK_DEADLOCK FALSE\n"
                result = check(directory, config, name)
                succeeds = result["pass"]
                expected = (
                    seal
                    if name == "safe"
                    else duty == "strong" or duty == "weak" and not blinks
                )
                assert succeeds == expected, (row, name)
                row[name] = result
            records.append(row)
    (ROOT / "results.json").write_text(json.dumps(records, indent=2) + "\n")
    print(
        "PASS 24 independent TLC checks, including finite and looping counterexamples."
    )


if __name__ == "__main__":
    run()
