"""Merge the per-source fact files into one database and write the readable context document.

Usage: python build_text_db.py <facts_dir> <db_dir>
Outputs: data/facts.jsonl, data/facts.csv, data/GB_building_context.md, sources/sources.csv, sources/sources.json
"""
import csv, json, os, re, sys
from collections import Counter, defaultdict

facts_dir, db = sys.argv[1:3]
PUA = {0xF730 + i: str(i) for i in range(10)}

facts = []
for name in ["dpc1579", "engineering", "guidelines", "policy_social"]:
    for line in open(os.path.join(facts_dir, name + ".jsonl"), encoding="utf-8"):
        if line.strip():
            facts.append(json.loads(line.translate(PUA)))

# visual observations from the ORA videos (see video_analysis/), only items marked "Observed"
VID = dict(region="GB – Hunza", place="(ORA project; village not confirmed)", period="contemporary", evidence="visual_observation",
           source_id="ora_videos", source_file="WhatsApp Video 2026-11-16 at 10.42.24/25/28 AM.mp4", quote="", values=[], local_terms=[])
for i, (cat, topic, stmt, bs, page) in enumerate([
    ("hybrid_system", "Contemporary stone, timber and glass house", "A contemporary two-storey building combines coursed grey stone walls, exposed timber posts, joists, eaves and balconies, and large timber-framed glazed bays.", "stone masonry + timber frame + glazing (structural system not visible)", "video 3, 0–6 s; video 2"),
    ("climate_responsive_design", "Deep timber eaves and covered veranda", "Low-pitch or flat roofs with deep timber overhangs and a ground-floor veranda on timber posts with an exposed timber soffit are visible.", "timber roof/eaves", "video 2, 1–8 s"),
    ("modern_construction", "Single-storey wing in uniform buff block units", "A single-storey wing has walls of uniform buff rectangular units in running bond over a darker grey plinth, with a flat roof and projecting coping; whether the units are cut stone, concrete or stabilised earth blocks cannot be determined.", "block masonry (unit type unconfirmed)", "video 3, 7–11 s"),
    ("construction_practice", "Polygonal stone boundary and retaining wall", "The site boundary wall is grey stone in a fitted random-polygonal pattern with recessed joints, a flat stone coping, small square openings near mid-height, and a painted timber rail fence between dressed-stone piers.", "random polygonal stone masonry", "video 1"),
    ("water_irrigation", "Open lined water channel along the boundary wall", "An open lined channel runs at the foot of the boundary wall beside a planted strip; whether it belongs to a village irrigation network is not shown.", "", "video 1"),
    ("structural_system", "No visible timber lacing in stone walls", "No horizontal timber bands are visible in the stone faces of the main house; concealed bands or concrete bands cannot be ruled out from the video.", "stone masonry (lacing not visible)", "videos 2–3"),
]):
    facts.append(dict(VID, id=f"ora_videos-{i+1:03d}", category=cat, subcategory="visual analysis", topic=topic, statement=stmt,
                      building_system=bs, page=page, notes="From frame-by-frame visual inspection only; see video_analysis/ora_hunza_video_analysis.md."))

def scope(region):
    r = region or ""
    if re.match(r"(GB|Gilgit|Hunza|Baltistan)", r) or "incl. GB" in r or r.startswith("GB"):
        return "1 Gilgit-Baltistan"
    if re.search(r"Bhutan|Greece|Nepal|Balochistan|Sindh|Laborator|HKH", r, re.I):
        return "4 Comparative / laboratory / other regions"
    if re.search(r"AJK|KP|Kohistan|Chitral|Northern Pakistan|Himalayan|Mansehra", r):
        return "2 Northern Pakistan (AJK, KP, mixed)"
    return "3 Pakistan – national / unspecified"
for f in facts:
    f["scope"] = scope(f.get("region"))

THEMES = [
    ("Climate and environment", ["climate"]),
    ("Water, irrigation and land", ["water_irrigation"]),
    ("Hazards", ["hazard"]),
    ("Seismic engineering and test data", ["seismic_engineering"]),
    ("Materials", ["material"]),
    ("Material properties (scientific and engineering data)", ["material_property"]),
    ("Local structural systems", ["structural_system"]),
    ("Construction practice and detailing", ["construction_practice"]),
    ("Building types", ["building_typology"]),
    ("Climate-informed design", ["climate_responsive_design"]),
    ("Modern construction", ["modern_construction"]),
    ("Hybrid systems (traditional + modern)", ["hybrid_system"]),
    ("Conservation and rehabilitation", ["conservation"]),
    ("Settlement planning and land use", ["settlement_planning"]),
    ("Policy, codes and regulation", ["policy_regulation"]),
    ("Socio-economic context of building", ["socio_economic"]),
]
cat2theme = {c: t for t, cs in THEMES for c in cs}

# ---------------- sources ----------------
src = []
for s in json.load(open(os.path.join(facts_dir, "engineering_sources.json"))):
    src.append(dict(source_id=s["source_id"], file=s["file"], title=s["title"], author_or_body=", ".join(s["authors"]) if isinstance(s["authors"], list) else s["authors"],
                    year=s["year"], publisher_or_venue=s.get("venue", ""), doi_isbn=s.get("doi", ""), scope=s["geographic_scope"]))
for s in json.load(open(os.path.join(facts_dir, "guidelines_sources.json"))):
    src.append(dict(source_id=s["source_id"], file=s["file"], title=s["title"], author_or_body=s["issuing_body"], year=s["year"], publisher_or_venue="", doi_isbn="", scope=s["geographic_scope"]))
for s in json.load(open(os.path.join(facts_dir, "policy_sources.json"))):
    src.append(dict(source_id=s["source_id"], file=s["file"] + (f" (duplicate: {s['duplicate_file']})" if s.get("duplicate_file") else ""), title=s["title"],
                    author_or_body=s["author_or_body"], year=s["year"], publisher_or_venue="", doi_isbn="", scope=s["scope"]))
d = json.load(open(os.path.join(facts_dir, "dpc1579_source.json")))
src.append(dict(source_id="dpc1579", file=d["source_file"], title=d["title"], author_or_body=f"{d['editor']} (ed.)", year=d["year"],
                publisher_or_venue=d["publisher"], doi_isbn=d.get("isbn", ""), scope="Gilgit-Baltistan (Northern Areas) – whole book"))
src += [
    dict(source_id="archnet", file="130136_sv.json, 130138_sv.json, 130149_sv.json, 130159_sv.json, 163951_sv.json", title="Archnet media records (site 6666 and related)",
         author_or_body="Archnet / Aga Khan Documentation Center, MIT", year="", publisher_or_venue="archnet.org", doi_isbn="",
         scope="Northern Areas (GB). Site page https://www.archnet.org/sites/6666 could not be fetched (HTTP 429, 16 Nov 2026)."),
    dict(source_id="user_photo", file="22 Feb 2026 [3|4] Chupursan Hunza.jpg", title="Field photographs, Chupursan", author_or_body="user-supplied", year="2026",
         publisher_or_venue="", doi_isbn="", scope="GB – Hunza (Gojal), Chupursan"),
    dict(source_id="ora_videos", file="WhatsApp Video 2026-11-16 at 10.42.24/25/28 AM.mp4", title="Phone videos of an ORA building in Hunza", author_or_body="user-supplied; architect ORA (per user)",
         year="2026 (received)", publisher_or_venue="", doi_isbn="", scope="GB – Hunza"),
]
os.makedirs(os.path.join(db, "sources"), exist_ok=True)
cols = list(src[0].keys())
with open(os.path.join(db, "sources", "sources.csv"), "w", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=cols); w.writeheader(); w.writerows(src)
json.dump(dict(sources=src, karakoram_book_detail=d), open(os.path.join(db, "sources", "sources.json"), "w"), indent=1, ensure_ascii=False)
srcname = {s["source_id"]: s["title"] for s in src}

# ---------------- facts ----------------
os.makedirs(os.path.join(db, "data"), exist_ok=True)
order = {c: i for i, (_, cs) in enumerate(THEMES) for c in cs}
facts.sort(key=lambda f: (order.get(f["category"], 99), f["scope"], f["source_id"], str(f["page"])))
with open(os.path.join(db, "data", "facts.jsonl"), "w", encoding="utf-8") as fh:
    for f in facts: fh.write(json.dumps(f, ensure_ascii=False) + "\n")
fv = lambda vs: "; ".join(f"{v.get('quantity','')} = {v.get('value','')} {v.get('unit','') or ''}".strip() for v in vs or [])
ccols = ["id", "theme", "category", "subcategory", "scope", "region", "place", "topic", "statement", "values", "quote", "building_system",
         "local_terms", "period", "evidence", "source_id", "source_file", "page", "notes"]
with open(os.path.join(db, "data", "facts.csv"), "w", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=ccols); w.writeheader()
    for f in facts:
        w.writerow({**{k: f.get(k, "") for k in ccols}, "theme": cat2theme.get(f["category"], ""), "values": fv(f.get("values")),
                    "local_terms": "; ".join(f.get("local_terms") or [])})

# ---------------- readable document ----------------
L = ["# Gilgit-Baltistan building practice and climate: source digest", "",
     "Every entry below is a fact stated in one of the sources, with the source and PDF page. Nothing is inferred.",
     "Entries are grouped by theme, then by geographic scope: Gilgit-Baltistan first, then the wider north of Pakistan (AJK, KP), then national, then comparative regions and laboratory tests.",
     "Evidence: **published** = stated in the source; **guideline** = a prescriptive rule; **testimony** = an interviewee in a thesis; **review** = the author's claim without data, or a point the source itself flags; **visual_observation** = seen in the ORA videos.",
     "", f"Total: {len(facts)} entries from {len(set(f['source_id'] for f in facts))} sources. Machine-readable versions: `facts.csv`, `facts.jsonl`.", "",
     "## Contents", ""]
by = defaultdict(lambda: defaultdict(list))
for f in facts: by[cat2theme.get(f["category"], "Other")][f["scope"]].append(f)
for t, _ in THEMES:
    if t in by: L.append(f"- [{t}](#{re.sub(r'[^a-z0-9 -]', '', t.lower()).replace(' ', '-')}) ({sum(len(v) for v in by[t].values())})")
L.append("")
for t, _ in THEMES:
    if t not in by: continue
    L += [f"## {t}", ""]
    for sc in sorted(by[t]):
        L += [f"### {sc[2:]}", ""]
        for f in by[t][sc]:
            vals = fv(f.get("values"))
            meta = " · ".join(x for x in [f.get("region", ""), f.get("place", ""), f.get("building_system", "")] if x)
            L.append(f"- **{f['topic']}** ({meta}). {f['statement']}"
                     + (f" *Values:* {vals}." if vals else "")
                     + (f" *Local terms:* {'; '.join(f['local_terms'])}." if f.get("local_terms") else "")
                     + f" [{f['evidence']}; {f['source_id']}, p. {f['page']}]")
            if f.get("quote"):
                L.append(f"  > {f['quote']}")
        L.append("")
L += ["## Sources", "", "| id | title | author / body | year | scope |", "|---|---|---|---|---|"]
for s in src:
    L.append(f"| {s['source_id']} | {s['title']} | {s['author_or_body']} | {s['year']} | {s['scope'][:160]} |")
open(os.path.join(db, "data", "GB_building_context.md"), "w", encoding="utf-8").write("\n".join(L) + "\n")

print(len(facts), Counter(f["scope"] for f in facts))
print(Counter(cat2theme.get(f["category"], "Other") for f in facts))
