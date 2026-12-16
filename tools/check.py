"""Pre-deploy check for the Ember & Oak demo. Run: python tools/check.py

There is no build step: the folder is deployed as it is. This script confirms it is
ready: menu data is consistent, every photo exists, local links resolve, pages follow
the Content-Security-Policy in _headers, and the folder fits GitHub's 100-file upload.
Exit code 0 means everything passed.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
problems = []

def fail(msg):
    problems.append(msg)

# ---- menu data ----
data = (ROOT / "js/menu-data.js").read_text(encoding="utf-8")
menu_block = data.split("EO.MENU = [", 1)[1].split("];", 1)[0]
groups_block = data.split("EO.GROUPS = {", 1)[1].split("EO.MENU", 1)[0]
group_ids = set(re.findall(r"^  (\w+): \{", groups_block, re.M))
cat_ids = set(re.findall(r'\{ id: "([\w-]+)", name:', data.split("EO.CATEGORIES", 1)[1].split("];", 1)[0]))
items = re.findall(r'\{ id: "([\w-]+)", category: "(\w+)", name: "([^"]+)", price: (\d+),(.*?)groups: \[([^\]]*)\] \}', menu_block, re.S)
ids = [i[0] for i in items]
if len(items) != menu_block.count('{ id: "'):
    fail("could not read every menu item (check formatting in menu-data.js)")
if len(ids) != len(set(ids)):
    fail("duplicate menu item ids")
for item_id, cat, name, price, body, groups in items:
    if cat not in cat_ids:
        fail(f"{item_id}: unknown category {cat}")
    if int(price) <= 0:
        fail(f"{item_id}: price must be positive cents")
    img = re.search(r'image: "([\w-]+)"', body)
    if not img or not (ROOT / "images/menu" / f"{img.group(1)}.webp").exists():
        fail(f"{item_id}: photo images/menu/{img.group(1) if img else '?'}.webp is missing")
    if not re.search(r'alt: "[^"]{10,}"', body):
        fail(f"{item_id}: missing alt text")
    for g in re.findall(r'"(\w+)"', groups):
        if g not in group_ids:
            fail(f"{item_id}: unknown option group {g}")
images = re.findall(r'image: "([\w-]+)"', menu_block)
if len(images) != len(set(images)):
    fail("two menu items share a photo")
for fav in re.findall(r'"([\w-]+)"', data.split("EO.FAVORITES", 1)[1]):
    if fav not in ids:
        fail(f"favorite {fav} is not on the menu")

# ---- pages ----
pages = sorted(ROOT.glob("*.html"))
for p in pages:
    html = p.read_text(encoding="utf-8")
    if re.search(r"\sstyle=", html):
        fail(f"{p.name}: inline style attribute (blocked by the CSP)")
    if re.search(r"<script(?![^>]*\ssrc=)[^>]*>", html):
        fail(f"{p.name}: inline script (blocked by the CSP)")
    if html.count("<h1") != 1 and p.name != "checkout.html":
        fail(f"{p.name}: should have exactly one h1")
    for ref in re.findall(r'(?:href|src)="([^"#?]+)', html):
        if re.match(r"(https?:|mailto:|tel:|data:)", ref):
            continue
        if not (ROOT / ref).exists():
            fail(f"{p.name}: broken link {ref}")
    for ref in re.findall(r'srcset="([^"]+)"', html):
        for part in ref.split(","):
            f = part.strip().split(" ")[0]
            if not (ROOT / f).exists():
                fail(f"{p.name}: missing image {f}")

# ---- size ----
files = [f for f in ROOT.rglob("*") if f.is_file() and ".git" not in f.parts]
if len(files) >= 100:
    fail(f"{len(files)} files: GitHub's web upload takes fewer than 100 at once")

print(f"{len(items)} menu items, {len(group_ids)} option groups, {len(pages)} pages, {len(files)} files")
if problems:
    print("\nProblems:")
    for m in problems:
        print(" -", m)
    sys.exit(1)
print("All checks passed.")
