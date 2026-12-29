"""Compile and validate the shared six-island curriculum. No network or third-party modules."""
from pathlib import Path
from hashlib import sha256
from collections import Counter
import json
import runpy

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
SRC = ROOT / "src" / "voyage"


def read(file):
    return json.loads((SRC / (file + ".json")).read_text(encoding="utf-8"))


def build_voyage(courses):
    data = read("chart")
    data["placement"] = read("placement")
    data.update(history=read("history"), seminars=read("seminars"), system=read("system"))
    sources = read("readings")
    notes, references = {}, set()
    for port, course in courses.items():
        sources.update({f"{port}.{key}": pair for key, pair in course["sources"].items()})
        items = read("notes/" + port)
        for j, (note, lesson) in enumerate(zip(items, course["levels"], strict=True), 1):
            if note["title"] != lesson["zh"] or not 0 <= note["correct"] < len(note["options"]):
                raise ValueError(f"Invalid lesson note for {port} {j}")
            note["source"] = f"{port}." + note["source"]
            references.add(note["source"])
            references.update(note.get("more", []))
            notes[f"{port}.{j}"] = dict(note, en=lesson["en"])
    data["notes"] = notes
    data["guides"] = read("guides")
    for lesson, rows in data["guides"].items():
        if lesson not in notes or not all(ref and comment for ref, comment in rows):
            raise ValueError("Reading notes need a lesson and source: "+lesson)
        references.update(ref for ref, _ in rows)
    workshops = read("notebooks")
    if set(workshops) != set(courses):
        raise ValueError("Each island must have one working offline exercise")
    compiler = runpy.run_path(str(ROOT / "tools" / "build_workshops.py"))
    data["workshops"] = compiler["build"](workshops, sources)
    # Use the same rows and consistency checks as the downloadable Python analysis.
    example = ROOT / "examples" / "voyage" / "paired.py"
    audit = runpy.run_path(str(example))
    table = audit["load"](SRC / "paired.csv")
    audit["check"](table)
    data["bench"] = [[key, *flags] for key, flags in table.items()]
    for path in [example, SRC / "paired.csv"]:
        (DIST / "voyage" / path.name).write_bytes(path.read_bytes())
    references.update(["eval.s8", "sweData", "sweReview", "sweRun", "sweSummary",
                       "sweTotals", "openRun", "openSummary", "openTotals"])
    labs = [read("studios/" + p.stem) for p in sorted((SRC / "studios").glob("*.json"))]
    data["labs"] = {item["id"]: item for item in labs}
    if len(labs) != len(data["labs"]):
        raise ValueError("Studio identifiers must be unique")
    if Counter(item['port'] for item in labs) != {key: 2 for key in courses}:
        raise ValueError("Each port needs both cross-course labs")
    targets = set(notes) | set(data["labs"]) | set(data["special"])
    selected = [key for path in data["paths"] for leg in path["legs"] for key in leg[1:]]
    if Counter(selected) != Counter(targets):
        raise ValueError(f"Check missing and duplicate path steps {set(selected)^targets}")
    destinations = {note["studio"] for note in notes.values()}
    data["practice"] = {}
    prompts = {row["prompt"] for row in [*notes.values(), *labs]}
    for port in courses:
        rounds = read("practice/" + port)
        expected = {k for k in notes if k.startswith(port + ".")}
        expected.update(lab["id"] for lab in labs if lab["port"] == port)
        if set(rounds) != expected:
            raise ValueError("Missing or extra practice prompts on " + port)
        for course, pairs in rounds.items():
            if len(pairs) != 2:
                raise ValueError("Need a delayed and a transfer exercise for " + course)
            for prompt, answer in pairs:
                if not prompt or not answer or prompt in prompts:
                    raise ValueError("Invalid repeated exercise for " + course)
                prompts.add(prompt)
        data["practice"].update(rounds)
    data["glossary"] = read("glossary")
    if set(data["glossary"]) != set(notes) | set(data["labs"]):
        raise ValueError("Each course and lab needs its own in-place definitions")
    terms = set()
    for parent, rows in data["glossary"].items():
        if not rows:
            raise ValueError("No glossary terms for "+parent)
        for row in rows:
            if len(row) not in (2, 3) or not all(row) or row[0] in terms:
                raise ValueError("Invalid glossary entry "+str(row))
            terms.add(row[0])
            if len(row) == 3:
                destinations.add(row[2])
    for workshop in workshops.values():
        references.update(workshop["sources"])
        destinations.update([workshop["lesson"], workshop["lab"]])
    for item in labs:
        references.update(ref for ref, _ in item["sources"])
        destinations.update([item["prereq"], item["after"]])
        if len(item["steps"]) != 3 or item["id"] not in sum(
                [leg[1:] for leg in data["paths"][item["tier"]]["legs"]], []):
            raise ValueError(f"Bad placement for {item['id']}")
    if len(data["placement"]) != len(data["paths"]):
        raise ValueError("Each level needs a placement question")
    for item in data["placement"]:
        destinations.add(item["lesson"])
        if len(item["choices"]) != 3 or not 0 <= item["answer"] < 3:
            raise ValueError("Check placement choices")
    data["comparisons"] = read("comparisons")
    if Counter(row[0] for row in data["comparisons"]) != Counter(courses.keys()):
        raise ValueError("Each island needs one evidence comparison")
    for port, question, topic, facts, limits, proposal, refs, lesson in data["comparisons"]:
        if not all((question, topic, facts, limits, proposal)) or len(refs) < 2:
            raise ValueError("Incomplete comparison for " + port)
        references.update(refs)
        destinations.add(lesson)
    for row in data["history"]:
        references.add(row[5])
        references.update(row[8:])
        if row[7] not in {"行动","模型","记忆","验证","规划"}:
            raise ValueError("Missing history strand: "+row[2])
        destinations.add(row[6])
    data["classroom"] = read("classroom")
    if set(data["classroom"]) != set(data["practice"]):
        raise ValueError("Missing seminar connections")
    for ref in data["classroom"].values():
        if sum(ref in x[3:5] for x in data["seminars"]) != 1:
            raise ValueError("Unresolved or ambiguous seminar: " + ref)
    references.update(["binomial", "exactbinom"])
    for row in data["seminars"]:
        references.update(row[3:5])
        destinations.add(row[-1])
    destinations.update(node[6] for node in data["system"]["nodes"])
    for name, _, steps in data["system"]["routes"]:
        for node, detail, trace in steps:
            if not detail or not trace or not 0 <= node < len(data["system"]["nodes"]):
                raise ValueError(f"Unresolved step in {name}")
    chapter_keys = {"memory", "architecture", "types", "retrieve", "dream", "evolve", "research", "challenge"}
    unresolved = destinations - targets - {"attention"} - {"memory.1." + k for k in chapter_keys}
    if unresolved:
        raise ValueError(f"Unresolved destination {unresolved}")
    # Include explicitly curated full texts and the cross-island references used in the new UI.
    references.update(read("readings"))
    references.update(["start.fun", "memory.s19", "start.anth", "start.codex", "start.ctx", "start.long", "start.eval",
                       "memory.ggen", "memory.chatgpt", "memory.s13", "memory.anatomy", "memory.dreams",
                       "memory.wikiPass", "tools.s16", "tools.s17", "tools.s14", "tools.s31",
                       "plan.research", "plan.scale", "eval.s13", "eval.s21", "eval.s28", "eval.s24",
                       "serving.s24", "serving.s19", "serving.s22", "memory.s14", "start.retry"])
    data["sources"] = {k: sources[k] for k in sorted(references)}
    if not all(url.startswith("https://") and title for title, url in data["sources"].values()):
        raise ValueError("Use HTTPS references with titles")
    runpy.run_path(str(ROOT / "tools" / "build_workbook.py"))["build"](data, courses)
    runpy.run_path(str(ROOT / "tools" / "course_guide.py"))["build"](data, courses, sources)
    # Keep the larger definitions on the island. The shared search needs only
    # the names and stable destinations; no query or answer travels in the URL.
    vocabulary = json.loads((ROOT / "src/cs329z/terms.json").read_text(encoding="utf-8"))
    data["cs329zTerms"] = [
        [term["id"], term["zh"], term["en"], term.get("abbr", ""), *term.get("aliases", [])]
        for topic in vocabulary for term in topic["terms"]
    ]
    packed = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')
    (DIST / "voyage/book.js").write_text(
        "// Generated by tools/build_voyage.py from src/voyage, src/courses and src/cs329z.\n"
        f"window.MikoBook = {packed};\n", encoding="utf-8")
    assets = ["voyage/ui.css", "voyage/labs.css", "voyage/paired.css", "voyage/book.js",
              "voyage/project-model.js", "voyage/labs.js",
              "voyage/evidence.js", "voyage/workshop.js", "voyage/paired.js", "voyage/ui.js"]
    tags = []
    for file in assets:
        fingerprint = sha256((DIST / file).read_bytes()).hexdigest()[:12]
        url = f"{file}?v={fingerprint}"
        tags.append(f'<link rel="stylesheet" href="{url}">' if file.endswith(".css") else
                    f'<script defer src="{url}"></script>')
    return "\n  ".join(tags)


if __name__ == '__main__':
    print(build_voyage({file.stem: json.loads(file.read_text())
                        for file in (ROOT / 'src/courses').glob('*.json')}))
