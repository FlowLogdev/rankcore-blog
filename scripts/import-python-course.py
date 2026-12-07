"""Generate RankCore course content from the supplied notebooks and extracted book."""
import argparse
import difflib
import json
import re
from pathlib import Path
from zipfile import ZipFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("labs_zip", type=Path)
parser.add_argument("book_text", type=Path)
parser.add_argument("--write", action="store_true")
args = parser.parse_args()

root = Path(__file__).resolve().parents[1]
sections = ["Foundations", "Building programs", "Practical automation", "Professional practice"]
local = {11, 17, 18, 19, 21, 22, 23}
pages = re.split(r"\n--- PAGE \d+ ---\n", args.book_text.read_text().replace("\0", ""))
metadata, lessons, projects = [], {}, {}
def slugify(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")

with ZipFile(args.labs_zip) as archive:
    for number in range(1, 25):
        stem = f"lesson_{number:02d}"
        prefix = "RankCore-Python-Labs"
        cells = json.loads(archive.read(f"{prefix}/notebooks/{stem}.ipynb"))["cells"]
        introduction, example, exercise = ("".join(cell["source"]) for cell in cells)
        headline, _, body = introduction.partition("\n")
        title = headline.split(" · ", 1)[1]
        slug = slugify(title)
        page = next(page for page in pages if f"LESSON {number:02d} /" in page)
        output = page.split("Verified output\n", 1)[1].split("\nPractice lab", 1)[0].strip()
        script = archive.read(f"{prefix}/lessons/{stem}.py").decode().strip()
        assert example.strip() == script, stem
        metadata.append(dict(number=number, slug=slug, title=title, group=sections[(number-1)//6], browser=number not in local))
        lessons[slug] = dict(body=body.strip(), example=script, exercise=exercise.strip(), expected=output)
for index, file in enumerate(("route_game", "report_tool", "incident_tracker"), start=1):
    page = next(page for page in pages if f"PORTFOLIO PROJECT {index:02d}\n" in page)
    _, title, *lines = page.strip().splitlines()
    slug = slugify(title)
    metadata.append(dict(number=24+index, slug=slug, title=title, group="Portfolio projects", browser=False))
    body = "\n".join(lines[:-1])
    body = re.sub(r"(?m)^(Your brief|Build in stages|Acceptance check|Stretch assignment|What to submit)$", r"\n## \1\n", body)
    projects[slug] = dict(body=body, command=f"python -m projects.{file}")

outputs = {
    "syllabus.json": metadata,
    "materials.json": {"lessons": lessons, "projects": projects},
}
for name, data in outputs.items():
    path = root / ("src/lib/python-course" if name == "syllabus.json" else ".python-course-private") / name
    original = path.read_text() if path.exists() else ""
    updated = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if args.write:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(updated)
    elif original != updated:
        print("".join(difflib.unified_diff(original.splitlines(True), updated.splitlines(True), str(path), f"{path} (generated)")))
    else:
        print(f"{name}: up to date")
