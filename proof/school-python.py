"""Exercise the downloadable starter as separate, crash-recoverable processes."""
import pathlib
import runpy
import sqlite3
import subprocess
import sys
import tempfile

root = pathlib.Path(__file__).resolve().parents[1]
script = root / "dist" / "examples" / "bakery_agent.py"
assert script.read_bytes() == (root / "examples" / script.name).read_bytes()
grade = runpy.run_path(str(script))["checked_answer"]
for unsupported, evidence in [
    ("Reserved one sesame bun. Receipt BUN-7.", {"read_stock": {"count": 1}}),
    ("Reserved one sesame bun. Receipt BUN-9.", {"reserve_bun": {"receipt": "BUN-7"}}),
    ("The live tray is empty. No bun was reserved.", {"read_stock": {"count": 1}}),
]:
    try:
        grade({"final": unsupported}, evidence)
    except ValueError:
        continue
    raise AssertionError(f"Accepted an unsupported reply: {unsupported}")
with tempfile.TemporaryDirectory() as directory:
    for case in ("available", "empty"):
        db = pathlib.Path(directory) / f"{case}.sqlite"
        command = [sys.executable, str(script), "--case", case, "--db", str(db)]
        if case == "available":
            assert "Paused" in subprocess.check_output(command + ["--pause-after-effect"], text=True)
        for _ in range(2):
            output = subprocess.check_output(command, text=True)
            assert ("Receipt BUN-7." if case == "available" else "No bun was reserved.") in output
        with sqlite3.connect(db) as connection:
            assert connection.execute("SELECT count FROM tray").fetchone()[0] == 0
            assert connection.execute("SELECT count(*) FROM slips").fetchone()[0] == int(case == "available")
print("PASS downloaded Python agent rejected three unsupported replies, served both inventory cases, recovered across processes and made exactly one local reservation.")
