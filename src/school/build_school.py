"""Build the first-agent classroom and the shared game-door teaching cards."""
from pathlib import Path
import json
from html import escape
from hashlib import sha256
import shutil
import textwrap

ROOT = Path(__file__).resolve().parents[2]
DIST = ROOT / "dist"
SRC = ROOT / "src" / "school"


def pack(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")


def build_school(script_tags, trail):
    # Attach the first apron handlers during HTML parsing, even on a slow module request.
    breakfast = (SRC / "breakfast.template.html").read_text().replace("__CRUMB_CASE__", (SRC / "crumb.template.html").read_text())
    # Native disclosures make the first comparison playable while scripts are loading.
    captures = json.loads((DIST / "examples/hajimari/captures.json").read_text())
    plum = {
        run["mode"]: record for run in captures["runs"] if run["price"] == 3
        for record in run["records"] if record["id"] == "plum"
    }
    agent = plum["bounded"]
    tray = agent["arguments"]["bun"]
    price = agent["observation"]["price_coins"]
    stock = agent["observation"]["stock"]
    responses = {
        "__ALONE_REPLY__": plum["alone"]["proposal"],
        "__TRAY_EVIDENCE__": f"{agent['tool']}({tray}) → stock {stock}, price {price} coins",
        "__FIXED_REPLY__": f"The {tray} bun costs {price} coins.",
        "__AGENT_REPLY__": agent["next"],
    }
    for marker, response in responses.items():
        breakfast = breakfast.replace(marker, escape(response))
    apron = (DIST / "bakery-blueprint.mjs").read_text()
    (DIST / "breakfast-order.html").write_text(breakfast.replace("__APRON_SCRIPT__", apron))
    # The builder view quotes the public, runnable file. A moved snippet must
    # still resolve unambiguously before a release can present its line number.
    code = (ROOT / "examples" / "bakery_agent.py").read_text().splitlines()
    lenses = json.loads((SRC / "breakfast-lenses.json").read_text())
    for lens in lenses.values():
        start, end = lens.pop("lines")
        starts = [i for i, line in enumerate(code) if line.strip() == start]
        if len(starts) != 1:
            raise ValueError(f"Missing or ambiguous bakery example line: {start}")
        i = starts[0]
        j = next(index for index in range(i, len(code)) if code[index].strip() == end)
        lens.update(line=i + 1, code=textwrap.dedent("\n".join(code[i:j + 1])))
    (DIST / "breakfast-code.js").write_text("const BreakfastLenses = " + pack(lenses) + ";\n")
    briefs = json.loads((SRC / "briefs.json").read_text())
    transfers = json.loads((SRC / "transfers.json").read_text())
    path = json.loads((SRC / "path.json").read_text())
    pairs = json.loads((SRC / "satchel.json").read_text())
    exercises = {case["unit"]: case for case in pairs}
    if len(exercises) != len(pairs) or set(exercises) != {unit["id"] for unit in path["units"]}:
        raise ValueError("Every course unit needs its own pair of study orders")
    ordered = []
    for unit in path["units"]:
        case = exercises[unit["id"]]
        if len(case["tickets"]) != 2 or {ticket["answer"] for ticket in case["tickets"]} != {0, 1}:
            raise ValueError(f"Expected two contrasting study orders in {unit['id']}")
        if len(case["moves"]) != 2 or len(case["witnesses"]) != 2:
            raise ValueError(f"Missing actions or evidence in {unit['id']}")
        reading = path["sources"][unit["reading"]["source"]]
        case.setdefault("reading", {"title": reading["title"], "url": reading["url"]})
        game, anchor = unit["pocket"]["game"].split("#", 1)
        case.update(tier=unit["tier"], game=f"{game}?study={unit['id']}#{anchor}",
                    unitUrl=f"school.html#unit/{unit['id']}")
        ordered.append(case)
    satchel = (SRC / "satchel.template.html").read_text()
    (DIST / "satchel.html").write_text(satchel.replace("__CASES__", pack(ordered)))
    tiers = []
    for i, tier in enumerate(path["tiers"]):
        cards_html = []
        for unit in path["units"]:
            if unit["tier"] != i:
                continue
            pocket = unit["pocket"]
            game = pocket["game"]
            page, anchor = game.split("#", 1)
            reading = path["sources"][unit["reading"]["source"]]
            title = escape(unit["title"])
            url = escape(unit["id"])
            followups = pocket.get("followups", [])
            if pocket.get("followup"):
                followups = [pocket["followup"], *followups]
            extra = ""
            for followup in followups:
                if followup["url"] not in {lab["url"] for lab in unit.get("labs", [])}:
                    raise ValueError(f"Unknown follow-up lab for {url}")
                dest = followup["url"].replace("#", "?study=" + unit["id"] + "#", 1)
                extra += f'<p><a href="{escape(dest)}">{escape(followup["title"])}</a></p>'
            cards_html.append(
                f'<li><span class="label">Unit {url[-2:]} · {title}</span><h3>{escape(pocket["case"])}</h3>'
                f'<p><b>You’ll learn</b> {escape(pocket["learn"])}</p>'
                f'<p><a href="{escape(page)}?study={url}#{escape(anchor)}">Play {escape(briefs[game]["name"])}</a></p>'
                f'<p><b>Can you do it?</b> {escape(pocket["check"])}</p>'
                f'<details><summary>Study and practice</summary><p>{escape(unit["reading"]["question"])}</p>'
                f'<a href="{escape(reading["url"])}">{escape(reading["title"])}</a> · '
                f'<a href="school.html#unit/{url}">Full unit</a> · <a href="satchel.html#{url}">Explain two orders to Koko</a>{extra}</details></li>')
        name = escape(tier["name"])
        project = tier["project"]
        course = path["sources"][tier["lessonPlan"]["course"]]
        reference = path["sources"][tier["lessonPlan"]["reference"]]
        tiers.append(f'<section class="tier" id="{name.lower()}"><p class="label">{name}</p>'
                     f'<h2>{escape(tier["apprenticeship"]["title"])}</h2><p>{escape(tier["lessonPlan"]["prior"])}</p>'
                     f'<div class="course-task"><b>Study assignment</b><p>{escape(tier["lessonPlan"]["assignment"])}</p>'
                     f'<a href="{escape(course["url"])}">{escape(course["title"])}</a> · '
                     f'<a href="{escape(reference["url"])}">{escape(reference["title"])}</a></div>'
                     f'<ol class="units">{"".join(cards_html)}</ol><p><b>Graduation project</b> · '
                     f'<a href="{escape(project["url"])}">{escape(project["title"])}</a></p>'
                     f'<p><b>Show what you learned</b> {escape(tier["apprenticeship"]["check"])}</p></section>' )
    pocket_template = (SRC / "pocket.template.html").read_text()
    pocket_styles = (DIST / "pocket-map.css").read_text()
    (DIST / "pocket-map.html").write_text(
        pocket_template.replace("__POCKET_STYLES__", pocket_styles)
        .replace("__POCKET_UNITS__", "".join(tiers))
    )
    cards = json.loads((SRC / "postcards.json").read_text())
    native = json.loads((ROOT / "src/moonvault/native.json").read_text())["candidates"]
    for card in cards:
        for source in (card["course"], card["reference"]):
            if source not in path["sources"]:
                raise ValueError(f"Missing postcard source {source}")
        for variant in card["variants"]:
            if "candidate" in variant:
                candidate = native[variant["candidate"]]
                gate = candidate["receipts"]["gate"]
                shelves = candidate["receipts"]["shelves"]
                if gate["revision"] != candidate["revision"] or shelves["revision"] != candidate["revision"]:
                    raise ValueError("Postcard receipts must belong to the selected revision")
                erased = next(r for r in shelves["results"] if r["id"] == "erased")
                variant.update(revision=candidate["revision"], observed=erased["actual"],
                               ordinary=[r["pass"] for r in gate["results"]])
    path["postcards"] = cards
    pages = {}
    for key, lesson in briefs.items():
        page = key.split("#")[0]
        if page not in pages:
            pages[page] = dict(first=key, area=lesson["area"], **transfers[page])
        for field in ("goal", "problem", "mechanism", "example"):
            if not lesson[field]:
                raise ValueError(f"Missing {field} in {key}")
    for level, tier in enumerate(path["tiers"]):
        plan = tier["lessonPlan"]
        if not plan["prior"] or not plan["assignment"] or any(plan[k] not in path["sources"] for k in ("course", "reference")):
            raise ValueError(f"Incomplete course assignment for {tier['name']}")
        project = tier["apprenticeship"]
        if not all(project.get(k) for k in ("title", "problem", "check")) or any(
            project[k] not in path["sources"] for k in ("course", "companion")
        ):
            raise ValueError(f"Incomplete stage guide for {tier['name']}")
        study = tier["study"]
        if study["source"] not in path["sources"] or not any(u["id"] == study["unit"] and u["tier"] == level for u in path["units"]):
            raise ValueError(f"Invalid course or practice unit in {tier['name']}")
        bridge = tier["apprenticeship"]["bridge"]
        if bridge not in briefs or briefs[bridge]["level"] != level:
            raise ValueError(f"Unknown guild commission for {tier['name']}")
        if tier.get("project") and tier["project"]["url"] not in briefs:
            raise ValueError(f"Unknown tier project for {tier['name']}")
    placements, routes = {}, {}
    for unit in path["units"]:
        if not unit.get("question"):
            raise ValueError(f"Missing opening question for {unit['id']}")
        stops = [stop["url"] for stop in unit["stops"]]
        for key in stops:
            if key not in briefs:
                raise ValueError(f"Unknown study stop {key}")
            placements.setdefault(key, unit["id"])
        for activity in unit.get("labs", []):
            lab = activity["url"]
            if lab not in briefs:
                raise ValueError(f"Unknown capstone lab {lab}")
            if activity.get("primary"):
                placements[lab] = unit["id"]
            else:
                placements.setdefault(lab, unit["id"])
            activity["studyUrl"] = lab.replace("#", "?study=" + unit["id"] + "#", 1)
        if unit["reading"]["source"] not in unit["sources"] or not unit["reading"]["question"]:
            raise ValueError(f"Missing first reading or practice question for {unit['id']}")
        for source in unit["sources"]:
            if source not in path["sources"]:
                raise ValueError(f"Missing source {source}")
        routes[unit["id"]] = dict(title=unit["title"], question=unit["question"], stops=stops,
                                 labs=[lab["url"] for lab in unit.get("labs", [])])
    for unit in path["units"]:
        for key in unit.get("electives", []):
            if key not in briefs or key in placements:
                raise ValueError(f"Unknown or already assigned elective {key}")
            placements[key] = unit["id"]
        unit["electives"] = [
            {"url": key, "title": briefs[key]["name"], "goal": briefs[key]["goal"], "level": briefs[key]["level"]}
            for key in unit.get("electives", [])
        ]
    unmapped = briefs.keys() - placements.keys()
    if unmapped:
        raise ValueError(f"Town doors missing a curriculum unit: {sorted(unmapped)}")
    (DIST / "school-guides.js").write_text("window.SchoolGuides = " + pack(dict(lessons=briefs, pages=pages, units=placements, routes=routes)) + ";\n")
    # The street guide uses the same ordered stops, readings and capstones as school.
    roadbook = []
    for level, tier in enumerate(path["tiers"]):
        units = []
        for unit in (u for u in path["units"] if u["tier"] == level):
            reading = unit["reading"]
            source = path["sources"][reading["source"]]
            units.append(dict(id=unit["id"], title=unit["title"], question=unit["question"],
                              stops=unit["stops"], reading=dict(title=source["title"], url=source["url"],
                                                               question=reading["question"])))
        roadbook.append(dict(name=tier["name"], units=units, project=tier["project"],
                             check=tier["apprenticeship"]["check"]))
    compass = pack(roadbook)
    (DIST / "compass-roadbook.json").write_text(compass + "\n")
    walk = DIST / "walk.html"
    walk.write_text(walk.read_text().replace("__COMPASS_REV__", sha256(compass.encode()).hexdigest()[:12]))
    syllabus = "window.StudyPath = " + pack(path) + ";\n"
    (DIST / "school-path.js").write_text(syllabus)
    template = (SRC / "school.template.html").read_text()
    template = template.replace("__SCHOOL_PATH_REV__", sha256(syllabus.encode()).hexdigest()[:12])
    (DIST / "school.html").write_text(template.replace("__CATALOG_SCRIPTS__", script_tags).replace("__TRAIL_DATA__", pack(trail)))
    for example in ("bakery_agent.py", "fold_chat_ribbon.py", "clocktower_runtime.py", "lantern_trio.py", "score_ink_runes.py", "forget_me_not.py"):
        shutil.copyfile(ROOT / "examples" / example, DIST / "examples" / example)
    # Each game has its own layout. Load the shared orientation before the return-ticket controller.
    marker = '<script defer src="course-ticket.js"></script>'
    insert = '<link rel="stylesheet" href="school-brief.css"><script defer src="school-guides.js"></script><script defer src="school-brief.js"></script>'
    for page in pages:
        if page == "school.html":
            continue
        target = DIST / page
        body = target.read_text()
        if 'src="school-brief.js' not in body:
            if marker not in body:
                raise ValueError(f"Missing game bootstrap in {page}")
            scripts = insert.replace('school-brief.js"', 'school-brief.js?v=119b"') if page in {"index.html", "harbor.html"} else insert
            target.write_text(body.replace(marker, scripts + marker, 1))
