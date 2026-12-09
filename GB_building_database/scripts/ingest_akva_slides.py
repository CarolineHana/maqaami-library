"""Add the MIT Aga Khan Visual Archive slide scans (66434, box 93) and the 66436 slide set to the image database.

66434 frames are matched to "Slide Record Table - Slide Records copy.csv" by roll and frame number
(file AKVA_B93_R29_29-13.jpg = roll 29, frame 13). 66436 slides are not in that table; their own
mount labels are transcribed below.

Usage (from Arch_data/):
  python3 -I GB_building_database/scripts/ingest_akva_slides.py <66434 dir> <66436 dir> "<slide record csv>"
Writes web JPEGs (2400 px) to images/construction/gilgit_baltistan/, 480 px thumbs to images/_thumbs/,
and replaces any earlier akva_* rows in metadata/images.csv + images.json and sources/sources.json.
"""
import csv, json, os, re, sys
from PIL import Image, ImageOps

DB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D66434, D66436, CSVF = sys.argv[1:4]
OUTDIR = os.path.join(DB, "images", "construction", "gilgit_baltistan")
TDIR = os.path.join(DB, "images", "_thumbs")

# ---------- slide record table: (roll, frame) -> list of rows
rec = {}
for r in csv.DictReader(open(CSVF, encoding="utf-8-sig")):
    roll = re.match(r"\d+", r["Roll"]).group()
    for fr in re.split(r"\s*,\s*", r["Frame(s)"]):
        rec.setdefault((roll, fr.strip().upper()), []).append(r)

# ---------- per-image curation (from looking at each scan)
# t = title, d = what the photo shows, sys = structural system, m = materials, ty = image type,
# rot = degrees counter-clockwise, csv = False when the slide record row does not match the picture
C = {
 "0-01": dict(t="Map of Pakistan showing Gilgit", d="Presentation board: map of Pakistan with Gilgit marked.", sys="", m="", ty="map"),
 "0-02": dict(t="Map of the Northern Areas and the Karakoram Highway", d="Presentation board: map of the Northern Areas with the Karakoram Highway from Islamabad to Kashgar.", sys="", m="", ty="map"),
 "0-03": dict(t="Baltit Fort, floor plans", d="Presentation board: measured floor plans of Baltit Fort built up of square rooms.", sys="timber-laced stone masonry; square rooms", m="stone; timber; mud", ty="drawing"),
 "0-04": dict(t="Baltit Fort, section and wall construction", d="Presentation board: section of Baltit Fort and a diagram of its walls, stone with horizontal timber beams (cator and cribbage).", sys="timber-laced stone masonry (horizontal timber beams)", m="stone; timber; mud", ty="drawing"),
 "0-5": dict(t="Roof opening of stacked square timber frames", d="Presentation board: axonometric of the central roof opening built from square timber frames laid on top of each other, and the sequence of construction of Baltit Fort.", sys="ha roof opening; lantern of stacked square timber frames", m="timber", ty="drawing"),
 "0-06": dict(t="Rurkan Shah's residence, plan and section", d="Presentation board: floor plan and section of a Karimabad house in stone, mud and timber, about 60 years old in 1987; central roof opening.", sys="stone and timber house; flat earth roof with central opening", m="stone; mud; timber", ty="drawing"),
 "0-07": dict(t="Taighoon Shah's residence, plan and section", d="Presentation board: floor plan and section of a Karimabad house in stone, mud and timber, about 50 years old; central roof opening.", sys="stone and timber house; flat earth roof with central opening", m="stone; mud; timber", ty="drawing"),
 "7-21": dict(t="Chinar Inn under construction", d="Timber stair and floor framing above a concrete arch in a new stone building.", sys="stone masonry with cement mortar; RCC roof; timber stair", m="stone; cement; concrete; timber"),
 "7-27": dict(t="Setting a timber vent frame in a stone wall", d="A mason fixes a continuous timber frame for ventilation openings on top of a dressed stone wall.", sys="dressed stone masonry in cement mortar; continuous timber frame", m="dressed stone; cement mortar; timber"),
 "7-33": dict(t="Horizontal lintel band for earthquakes", d="Dressed stone walls in cement mortar with a continuous concrete band and slab at lintel level; masons working on top.", sys="dressed stone masonry with seismic band; lintel band; RCC slab roof", m="dressed stone; cement mortar; reinforced concrete"),
 "11-12": dict(t="Aga Khan Academy, entrance", d="Deep entrance porch in concrete block walls with a carved timber door.", sys="concrete block masonry; carved timber door frame", m="concrete block; timber"),
 "11-14": dict(t="Openings framed in concrete for earthquakes", d="Concrete block wall with door and window openings framed by cast concrete surrounds; a timber ladder leans on the wall.", sys="concrete block masonry; RC frame around openings (sill band, lintel band)", m="concrete block; reinforced concrete"),
 "11-28": dict(t="Concrete blocks made on site", d="Rows of cement blocks curing on the ground at the Aga Khan Academy site, workers stacking them.", sys="concrete block masonry production", m="cement block"),
 "24-16": dict(t="Laying a new flat earth roof", d="New roof over timber joists being covered; plastic sheets laid under the earth for water control.", sys="flat earth roof on timber joists; plastic sheet waterproofing", m="timber; earth; plastic sheet"),
 "24-21": dict(t="Sherali's residence, roof", d="Whitewashed house with a thick flat earth roof edge, built the same way as stone houses.", sys="flat earth roof; plastered block walls", m="concrete block; lime plaster; earth; timber"),
 "24-22": dict(t="Sherali's residence, plastered block walls", d="Whitewashed walls of concrete blocks plastered with lime; blue-painted timber windows and doors.", sys="concrete block masonry with lime plaster; flat earth roof", m="concrete block; lime plaster; timber"),
 "24-33": dict(t="Taighoon Shah's residence, doorway", d="Timber door frame and lintel set in a thick mud-plastered stone wall, looking into the dark interior.", sys="rubble stone masonry in mud mortar; timber door frame", m="stone; mud; timber"),
 "24-34": dict(t="Alley between rubble-stone houses", d="Narrow passage between mud-plastered rubble-stone walls; a small timber window.", sys="rubble stone masonry in mud mortar", m="stone; mud plaster; timber", rot=90),
 "27-29": dict(t="Altit Fort, carved door in a timber-laced wall", d="Carved timber door set in a wall of stone with horizontal timber bands; boys sit in front.", sys="timber-laced stone masonry (cator and cribbage); carved timber door frame", m="stone; timber; mud"),
 "27-30": dict(t="Altit Fort, carved window in a timber-laced wall", d="Small carved timber window in a wall of stone laced with closely spaced horizontal timbers.", sys="timber-laced stone masonry (cator and cribbage); carved window frame", m="stone; timber; mud"),
 "27-36": dict(t="Altit rooftops from the fort", d="Housing cluster seen from above: flat earth roofs with square roof openings, used for drying and storage.", sys="flat earth roofs with central square opening (ha)", m="earth; timber; stone"),
 "28-04": dict(t="Houses on the slope below Baltit Fort", d="Timber-framed upper room on tall posts above a rubble-stone wall on a steep slope.", sys="rubble stone walls; timber post frame on a slope", m="stone; timber; mud"),
 "28-11": dict(t="Houses stepped down the slope", d="Rubble-stone houses and terraces stepping down the hillside below Baltit Fort.", sys="rubble stone masonry; stepped houses on a slope", m="stone; mud; timber"),
 "29-02": dict(t="Qurban Shah residence, door from the verandah", d="Whitewashed verandah wall with a green-painted timber door frame.", sys="plastered stone masonry; timber door frame; verandah", m="stone; lime wash; timber"),
 "29-03": dict(t="Qurban Shah residence, summer kitchen on the balcony", d="Covered balcony in front of the door used as a summer kitchen.", sys="covered resting space / verandah used as summer kitchen", m="stone; timber"),
 "29-04": dict(t="Qurban Shah residence, entrance to upper and lower house", d="Steps lead down to a sunken door of the lower house beside the raised upper level; rubble-stone retaining wall.", sys="raised door with sunken vestibule; rubble stone masonry", m="stone; mud; timber"),
 "29-05": dict(t="Residents on the verandah", d="A family sits on the verandah of a Karimabad house.", sys="verandah", m="", csv=False, note="Frame 5 is not on the slide record; the record lists 'Residents' under frame 9 of the same roll."),
 "29-07": dict(t="Roof corner, layered timbers", d="Corner of a whitewashed house where layers of timber and stone at roof level project past the wall.", sys="flat earth roof; timber layers at roof edge", m="timber; stone; earth"),
 "29-09": dict(t="Rubble-stone wall along a lane", d="Dry-laid rubble-stone wall topped with brushwood along a lane.", sys="dry rubble stone wall without mortar", m="stone; brushwood", csv=False, note="The slide record lists frame 9 as 'Residents', which does not match this picture."),
 "29-10": dict(t="Looking out to the entrance door", d="View from inside a house through the open timber entrance door.", sys="timber door frame", m="timber; stone"),
 "29-11": dict(t="Tawalut Shah residence, eaves", d="Projecting eaves and a timber balcony above rubble-stone walls.", sys="timber balcony; projecting eaves; rubble stone masonry", m="timber; stone"),
 "29-13": dict(t="Tawalut Shah residence, entrance to the inner courtyard", d="Timber door frame set in a rubble-stone courtyard wall.", sys="rubble stone masonry in mud mortar; timber door frame", m="stone; mud; timber"),
 "29-14": dict(t="Tawalut Shah residence, entrance", d="Plastered entrance with a timber door frame and lintel.", sys="plastered stone masonry; timber door frame", m="stone; mud plaster; timber"),
 "29-15": dict(t="Houses with very small openings", d="Rubble-stone walls with one small window.", sys="rubble stone masonry; small window with timber lintel", m="stone; mud; timber"),
 "29-19": dict(t="House set among boulders", d="A house built against rock and boulders on the slope.", sys="house beside the rock; rubble stone masonry", m="stone; mud; timber"),
 "29-21": dict(t="Timber balconies on a stone house", d="Two storeys of timber balconies and posts over rubble-stone walls.", sys="timber balcony on posts; rubble stone masonry", m="timber; stone"),
 "29-22": dict(t="Roof opening with ladder", d="Looking up through the square roof opening (ha) with a timber ladder.", sys="ha roof opening; ladder", m="timber; earth"),
 "29-23": dict(t="Roof opening from above", d="The square roof opening seen from the flat earth roof.", sys="ha roof opening; flat earth roof", m="earth; timber"),
 "29-24": dict(t="Interior of a house", d="Dark interior with cooking pots, timber posts and smoke-blackened walls.", sys="house interior; timber posts", m="timber; stone"),
 "29-25": dict(t="Close-up of roof construction", d="Flat earth roofs with timber edges and stacked timber in the foreground.", sys="flat earth roof on timber joists", m="earth; timber"),
 "29-28": dict(t="Houses on the mountain slope", d="Houses on terraces against the mountain, Karimabad.", sys="stepped houses on a slope; rubble stone masonry", m="stone; mud; timber"),
 "29-30": dict(t="Houses, Karimabad", d="Rubble-stone houses with flat roofs.", sys="rubble stone masonry; flat earth roofs", m="stone; mud; timber"),
 "29-32": dict(t="Houses, Karimabad", d="Timber balcony above rubble-stone walls.", sys="timber balcony; rubble stone masonry", m="timber; stone"),
 "29-35": dict(t="Street with retaining wall", d="A street climbing past a stone retaining wall (right).", sys="rubble stone retaining wall", m="stone"),
 "29-36": dict(t="Stream along the street", d="Stone-lined water channel running beside a street.", sys="stone-lined irrigation channel", m="stone"),
 "29-37": dict(t="Stream along the street", d="Stone-lined water channel crossed by a stone slab bridge.", sys="stone-lined irrigation channel", m="stone"),
 "29-37a": dict(t="Baltit Fort, carved doorway", d="Carved timber doorframe in a mud-plastered wall of the fort.", sys="carved timber door frame; timber-laced stone masonry", m="timber; stone; mud", note="The slide record describes frame 37A as 'Window detail of Baltit Fort'; the picture shows a carved doorway."),
 "29-38": dict(t="Baltit Fort wall with timber beams", d="Mud-plastered fort wall with horizontal timber beams showing through.", sys="timber-laced stone masonry (horizontal timber beams)", m="stone; timber; mud"),
 "29-39": dict(t="Baltit Fort, timber bay windows", d="Projecting timber bay windows on the fort, braced by diagonal timber props.", sys="projecting bay window; timber-laced stone masonry", m="timber; stone; glass"),
 "29-40": dict(t="Baltit Fort, timber bay window and props", d="A projecting timber bay window carried on long diagonal props.", sys="projecting bay window; cantilever", m="timber; stone"),
 "29-41": dict(t="Baltit Fort above the village", d="Exterior of Baltit Fort, about 650 years old, above village roofs.", sys="timber-laced stone masonry; projecting bay windows", m="stone; timber; mud"),
 "30-12": dict(t="New house built the old way", d="New rubble-stone house with mud mortar and large timber window frames.", sys="rubble stone masonry in mud mortar; timber window frames", m="stone; mud; timber"),
 "30-27": dict(t="Timber laced into a stone wall", d="Stone wall with horizontal timbers built in to stabilise it.", sys="timber-laced stone masonry (timber bands)", m="stone; timber"),
 "31-03": dict(t="New construction, Altit", d="New rubble-stone walls with timber window frames, roof timbers waiting.", sys="rubble stone masonry; timber window frame", m="stone; mud; timber"),
 "31-23": dict(t="New construction, Altit", d="Mason on a new rubble-stone wall plastered with mud.", sys="rubble stone masonry in mud mortar", m="stone; mud"),
 "38-03": dict(t="Roof rafters and stone/mud covering", d="Edge of a roof: timber rafters projecting over a rubble wall, covered with stones and mud.", sys="flat earth roof on timber rafters", m="timber; stone; mud"),
 "38-07": dict(t="Organised construction in a community building", d="Timber stair and floor framing of a community building.", sys="timber floor framing; timber stair", m="timber"),
 "38-16": dict(t="Door frame", d="Timber door frame and lintel in a rubble-stone wall.", sys="rubble stone masonry; timber door frame", m="stone; timber"),
 "38-24": dict(t="New house: stone walls with timber frame", d="New house going up: rubble-stone walls in mud mortar built around a timber frame of posts and braces.", sys="rubble stone masonry with timber frame; mud mortar", m="stone; timber; mud"),
}
# 66436 slides (mount labels transcribed)
C2 = {
 "Roll3_sheet1_3-16": dict(t="Karimabad housing cluster, Jamat Khana", lab="PA 92 K. DUNHAM 19 / PAKISTAN/KARIMABAD / HOUSING CLUSTER/JAMAT KHANA/ROOF/ELECTRICAL",
     d="Flat earth roofs seen from above with square roof openings, apricots drying, and a Jamat Khana with a metal roof.", sys="flat earth roofs with central square opening (ha)", m="earth; timber; CGI sheet", ph="K. Dunham", yr="1992"),
 "Roll3_sheet1_3-19": dict(t="New exterior stairs, Karimabad", lab="PA 92 K. DUNHAM 21 / PAKISTAN/KARIMABAD/KHURUKUSHAL [reading uncertain] / DETAIL NEW EXTERIOR STAIRS",
     d="New exterior stair of dressed stone blocks climbing beside timber framing.", sys="dressed stone stair", m="dressed stone; timber", ph="K. Dunham", yr="1992"),
 "Roll5_sheet1_5-13": dict(t="Overhanging mosque and mill, Karimabad", lab="PA 92 N. ELIAS 13 / PAKISTAN/KARIMABAD / OVERHANGING MOSQUE / MILL (FORMER TOWER) AT RIGHT",
     d="A timber mosque projecting over a rubble-stone base, with a mill in a former tower at right.", sys="cantilevered timber room; rubble stone masonry", m="timber; stone", ph="N. Elias", yr="1992"),
 "Roll6_sheet1_6-9": dict(t="Old house with a private mosque on the roof, Gulmit", lab="PA 92 N. ELIAS 38 / PAKISTAN/HUNZA/GULMIT / \"OLD HOUSE\" PRIVATE / MOSQUE ON ROOF",
     d="A small timber mosque room on the flat roof of an old rubble-stone house.", sys="flat earth roof; timber roof pavilion; rubble stone masonry", m="stone; mud; timber", ph="N. Elias", yr="1992", place="Gulmit", region="GB – Hunza (Gojal)"),
 "Roll5_sheet2_5-31": dict(t="Two-storey house with a balcony", lab="(no label; mount number 5-31)",
     d="Two-storey house of block or dressed stone with a long timber balcony and hipped metal roof.", sys="concrete block or dressed stone masonry; timber balcony", m="block; timber; CGI sheet", ph="", yr=""),
 "Roll3_sheet1_3-03": dict(t="Doorway seen from a dark interior", lab="(no label; mount number 03)",
     d="Looking out through a doorway in a thick wall from a dark room.", sys="door opening in thick wall", m="stone; mud", ph="", yr=""),
 "Roll14_sheet2_12": dict(t="Single-storey house among trees", lab="(no label)",
     d="A single-storey plastered house with a flat roof among cut poplars.", sys="plastered masonry; flat roof", m="", ph="", yr=""),
}

def save(src, iid, rot=0):
    im = ImageOps.exif_transpose(Image.open(src))
    if im.mode not in ("RGB", "L"):
        im = im.convert("RGB")
    if rot:
        im = im.rotate(rot, expand=True)
    im = im.convert("RGB")
    big = im.copy(); big.thumbnail((2400, 2400), Image.LANCZOS)
    big.save(os.path.join(OUTDIR, iid + ".jpg"), quality=86, optimize=True)
    th = im.copy(); th.thumbnail((480, 480), Image.LANCZOS)
    th.save(os.path.join(TDIR, iid + ".jpg"), quality=78)

ROW = dict(category="construction", folder_bucket="gilgit_baltistan", caption_verbatim="", building_type="",
           period="", review_confidence="high", duplicate_of="", page="", crop_bbox_pt="", crop_px="", notes="")
rows = []
for fn in sorted(os.listdir(D66434)):
    m = re.match(r"AKVA_B93_R(\d+)_\d+-(\w+)\.(jpg|tif)$", fn)
    if not m: continue
    roll, fr = m.group(1), m.group(2)
    key = f"{roll}-{fr}"
    c = C[key]
    hits = rec.get((roll, str(int(fr)) if fr.isdigit() else fr.upper()), []) if c.get("csv", True) else []
    loc = hits[0]["Location"] if hits else ("Karimabad" if roll in ("29", "30", "38", "24", "22") else "")
    place = re.sub(r"\s*\(.*?\)", "", loc).strip() or "Karimabad"
    if roll == "0": place = "Karimabad" if fr not in ("01", "02") else "Northern Areas"
    if roll in ("7",): place = "Gilgit"
    iid = f"akva_b93_r{roll}_{fr.lower()}"
    cap = " | ".join(f"Sheet {h['Sheet no.']}: {h['Building / Subject']}" + (f" ({h['View']})" if h["View"] else "") for h in hits)
    tnote = "; ".join(h["Transcription note"] for h in hits if h["Transcription note"])
    notes = "; ".join(x for x in [c.get("note", ""), f"Slide record note: {tnote}" if tnote else "",
                                  "Matched to the slide record by roll and frame." if hits else ""] if x)
    save(os.path.join(D66434, fn), iid, c.get("rot", 0))
    region = "GB – Gilgit" if place == "Gilgit" else ("GB – Northern Areas" if roll == "0" and fr in ("01", "02") else "GB – Hunza (Central)")
    rows.append({**ROW, "image_id": iid, "region": region, "place": place, "title": c["t"], "description": c["d"],
        "caption_verbatim": cap, "structural_system": c["sys"], "materials": c["m"],
        "period": "presentation boards dated Nov 1987" if roll == "0" else "traditional and new construction, late 1980s–1990s",
        "image_type": c.get("ty", "photo_colour"), "source_id": "akva_pirani",
        "source_citation": f"MIT Libraries, Aga Khan Visual Archive (AKVA), box 93, roll {roll}, frame {fr}; photograph by Khalil Pirani",
        "source_file": f"66434 - MIT Archive Images/{fn}", "extraction": "scan converted to JPEG (2400 px)" + (", rotated upright" if c.get("rot") else ""),
        "rights_note": "MIT Libraries / Aga Khan Visual Archive. Photographer Khalil Pirani. Check MIT's rights statement before public reuse.",
        "notes": notes, "file": f"images/construction/gilgit_baltistan/{iid}.jpg"})

for stem, c in C2.items():
    src = os.path.join(D66436, stem + "_transmissive.tif")
    if not os.path.exists(src): src = os.path.join(D66436, stem + "_reflective.tif")
    m = re.match(r"Roll(\d+)_sheet(\d+)_(?:\d+-)?(\w+)", stem)
    iid = f"akva66436_r{m.group(1)}_{m.group(3).lower()}"
    save(src, iid)
    by = f"photograph by {c['ph']} (per slide-mount label)" if c["ph"] else "photographer not marked on the mount"
    rows.append({**ROW, "image_id": iid, "region": c.get("region", "GB – Hunza (Central)"), "place": c.get("place", "Karimabad" if "KARIMABAD" in c["lab"] else ""),
        "title": c["t"], "description": c["d"], "caption_verbatim": c["lab"], "structural_system": c["sys"], "materials": c["m"],
        "period": f"{c['yr']} (mount label 'PA 92')" if c["yr"] else "", "image_type": "photo_colour", "source_id": "akva_66436",
        "review_confidence": "high" if c["ph"] else "medium",
        "source_citation": f"MIT Aga Khan Visual Archive slide set 66436, roll {m.group(1)}, sheet {m.group(2)}; {by}",
        "source_file": f"66436/{os.path.basename(src)}", "extraction": "transmissive scan converted to JPEG (2400 px)",
        "rights_note": "MIT Libraries / Aga Khan Visual Archive. Check MIT's rights statement before public reuse.",
        "notes": "Not in the slide record table; title and description from the mount label and the picture.",
        "file": f"images/construction/gilgit_baltistan/{iid}.jpg"})

# ---------- write metadata (replace earlier akva rows)
mcsv = os.path.join(DB, "metadata", "images.csv")
old = list(csv.DictReader(open(mcsv, encoding="utf-8")))
cols = list(old[0].keys())
keep = [r for r in old if not r["image_id"].startswith("akva")]
with open(mcsv, "w", encoding="utf-8", newline="") as fh:
    w = csv.DictWriter(fh, fieldnames=cols); w.writeheader(); w.writerows(keep + [{k: r.get(k, "") for k in cols} for r in rows])
mj = os.path.join(DB, "metadata", "images.json")
js = [r for r in json.load(open(mj, encoding="utf-8")) if not r["image_id"].startswith("akva")]
json.dump(js + [{k: r.get(k, "") for k in cols} for r in rows], open(mj, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

sj = os.path.join(DB, "sources", "sources.json")
S = json.load(open(sj, encoding="utf-8"))
S["sources"] = [s for s in S["sources"] if not s["source_id"].startswith("akva")] + [
    {"source_id": "akva_pirani", "file": "66434 - MIT Archive Images (zip); Slide Record Table - Slide Records copy.csv",
     "title": "Khalil Pirani, slides of Gilgit and Hunza · MIT Aga Khan Visual Archive", "author_or_body": "Khalil Pirani (photographer)", "year": "",
     "publisher_or_venue": "MIT Libraries, Aga Khan Visual Archive", "doi_isbn": "",
     "scope": "GB – Gilgit, Karimabad (Baltit), Altit; houses, forts, new construction. Photographs late 1980s–1990s; roll 0 presentation boards dated Nov 1, 1987. Box 93."},
    {"source_id": "akva_66436", "file": "66436 (zip)", "title": "Slide set 66436 (K. Dunham, N. Elias) · MIT Aga Khan Visual Archive",
     "author_or_body": "K. Dunham, N. Elias (per mount labels)", "year": "1992 (mount labels 'PA 92')",
     "publisher_or_venue": "MIT Libraries, Aga Khan Visual Archive", "doi_isbn": "", "scope": "GB – Hunza: Karimabad, Gulmit"}]
json.dump(S, open(sj, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(rows), "images added;", sum(1 for r in rows if "Matched" in r["notes"]), "matched to slide record")
