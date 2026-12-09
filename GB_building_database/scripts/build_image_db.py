"""Assemble the image part of the database from reviewed candidates.

Inputs : candidate crops + manifest (from extract_image_candidates.py) and the review
         files (classify/out_*.json), plus the user-supplied photos in Arch_data/.
Outputs: images/{architecture,construction,data_figures}/<bucket>/<image_id>.jpg
         metadata/images.csv, metadata/images.json (every kept image, one row each)
         metadata/review_log.csv (every candidate incl. rejects, for audit)
Usage  : python build_image_db.py <candidate_dir> <classify_dir> <arch_data_dir> <db_dir>
"""
import csv, glob, json, os, re, shutil, sys
from PIL import Image, ImageOps

cand, cls_dir, arch, db = sys.argv[1:5]

SOURCES = {  # short citation + rights note per source
    "dpc1579": ("Bianca, S. (ed.) Karakoram: Hidden Treasures in the Northern Areas of Pakistan. Aga Khan Trust for Culture / Umberto Allemandi, 2005", "DPC1579.pdf"),
    "rafi2017": ("Rafi, Lodi, Kumar & Verjee. Seismic risk reduction in northern Pakistan. Municipal Engineer (ICE), 2017", "JMUEN.16.00047.pdf"),
    "inventory_np": ("Development of building inventory for northern Pakistan for seismic risk reduction", "33DevelopmentofbuildinginventoryfornorthernPakistanforseismicriskreduction.pdf"),
    "himalayan_stone": ("Seismic Performance of Stone Masonry Buildings Used in the Himalayan Belt. Earthquake Spectra", "SeismicPerformanceofStoneMasonryBuildingsUsedintheHimalayanBelt.pdf"),
    "timberlaced": ("Seismic behaviour of timber-laced stone masonry buildings (shake-table study)", "Seismic_behaviour_of_timber-laced_stone_masonry_bu.pdf"),
    "recon_pk": ("Post-earthquake rehabilitation and reconstruction in Pakistan (2005 Kashmir, 2013 Awaran). Nepal Engineers' Association, Gorkha Earthquake 2015 special issue", "Pagesfromfile_SaiwH4rRdnAkHh1Oz2mR.pdf"),
    "gb_drr_roadmap": ("Fahim, W. Road Map for Gilgit Baltistan Disaster Risk Reduction Policy, 2025", "discourse-2025-04-14-road-map-for-gilgit-baltistan-disaster-risk-reduction-policy-gb-drr-policy.pdf"),
    "erra_rural": ("ERRA. Guidelines for the Compliant Rural Houses, 2008", "2008 ERRA Guidelines for the Compliant Rural Houses.pdf"),
    "erra_leepa": ("ERRA / UN-Habitat. Guidelines for Compliant Leepa-type Timber Post-and-Beam Houses, 2008", "2008 ERRA Guidelines for the Compliant Leepa-type Timber post and beam houses UN HABITAT.pdf"),
    "dhajji_ndma": ("NDMA & UN-Habitat. Dhajji Construction Guidebook for one & two storey earthquake resistant houses, 2009", "2009 Dhajji Construction Guidebook for one & two storey earthquake resistant houses NDMA & UN.pdf"),
    "kohistan_guide": ("Usman, Z. et al. Construction Guidelines for Dir Kohistan, Vol. 1", "02-Construction Guidelines for Dir Kohistan V-1 Zahid Usman.pdf"),
    "confined_masonry_gb": ("SDC. Confined Masonry Guidebook, Mansehra, Jan 2007", "conf. masonry guidebook engl. jan.07b.pdf"),
    "haqqi_stone": ("Haqqi, Inam ul Haq. Stone Masonry (Urdu). Rupani Foundation, Gilgit", "Stone Masonry By Inam ul Haq Haqqi.pdf"),
    "archnet": ("Archnet (archnet.org) image record, downloaded by the user", ""),
    "user_photo": ("User-supplied field photograph", ""),
}
RIGHTS = ("Cropped from a copyrighted publication for private research. Copyright stays with the "
          "original publisher and photographer; do not republish without permission.")

# guideline tables with real engineering values, promoted from reject to data_figure on review
PROMOTE = {"dhajji_ndma_p017_03", "dhajji_ndma_p021_03", "dhajji_ndma_p033_01", "dhajji_ndma_p033_03",
           "dhajji_ndma_p034_02", "dhajji_ndma_p035_02", "dhajji_ndma_p036_02"}
EXTRA_DUPES = {"dpc1579_p195_01": "dpc1579_p200_01", "dpc1579_p279_02": "dpc1579_p265_01"}

def slug(s):
    return re.sub(r"[^a-z0-9]+", "_", s.lower()).strip("_")

def bucket(row):
    c, r = row["class"], row.get("region", "")
    if c == "architecture":
        for key, b in [("Hunza", "hunza"), ("Nager", "nager"), ("Nagar", "nager"), ("Baltistan", "baltistan"), ("Gilgit", "gilgit")]:
            if key in r: return "gilgit_baltistan/" + b
        return "gilgit_baltistan/general"
    if c == "data_figure":
        return ""
    if r.startswith("GB"):                      return "gilgit_baltistan"
    if r.startswith("laboratory"):              return "lab_and_shake_table_tests"
    if re.match(r"(AJK|KP|Northern Pakistan|Himalayan belt)", r): return "northern_pakistan_ajk_kp"
    return "comparative_other_regions"

man = {m["candidate_id"]: m for m in json.load(open(os.path.join(cand, "manifest.json")))}
rows = []
for f in sorted(glob.glob(os.path.join(cls_dir, "out_*.json"))):
    rows += json.load(open(f))

kept, log = [], []
for r in rows:
    cid = r["candidate_id"]; m = man[cid]
    if cid in PROMOTE and r["class"] == "reject":
        r.update(class_="data_figure")
        r["class"] = "data_figure"; r.setdefault("region", "AJK/KP (guideline drawing)")
        r.setdefault("title", "Dhajji guidebook design table"); r["notes"] = "Table with engineering values; promoted from reject on review."
    dup = EXTRA_DUPES.get(cid)
    mm = re.search(r"(?:near-)?duplicate of (\w+)", r.get("notes", "") or "")
    if mm and mm.group(1) in man: dup = mm.group(1)
    log.append(dict(candidate_id=cid, source_id=m["source_id"], page=m["page"], decision=r["class"],
                    duplicate_of=dup or "", region=r.get("region", ""), title=r.get("title", "")))
    if r["class"] not in ("architecture", "construction", "data_figure"):
        continue
    b = bucket(r)
    folder = os.path.join("images", {"architecture": "architecture", "construction": "construction", "data_figure": "data_figures"}[r["class"]], b)
    rel = os.path.join(folder, cid + ".jpg") if not dup else ""
    if rel:
        os.makedirs(os.path.join(db, folder), exist_ok=True)
        shutil.copy2(os.path.join(cand, cid + ".jpg"), os.path.join(db, rel))
    cite, sfile = SOURCES[m["source_id"]]
    kept.append(dict(image_id=cid, file=rel, category=r["class"], folder_bucket=b,
        region=r.get("region", ""), place=r.get("place", ""), title=r.get("title", ""),
        description=r.get("description", ""), caption_verbatim=r.get("caption_verbatim", ""),
        building_type=r.get("building_type", ""), structural_system=r.get("structural_system", ""),
        materials="; ".join(r.get("materials") or []), period=r.get("period", ""),
        image_type=r.get("image_type", ""), review_confidence=r.get("confidence", ""),
        duplicate_of=dup or "", source_id=m["source_id"], source_citation=cite, source_file=sfile,
        page=m["page"], crop_bbox_pt=" ".join(map(str, m["bbox_pt"])), crop_px="x".join(map(str, m["px"])),
        extraction="cropped from PDF page at 200 dpi", rights_note=RIGHTS, notes=r.get("notes", "")))

# ---- user-supplied photos (copied, originals untouched) ----
def archnet(aid, fname, cat, b, title_extra, ss, mats, period, desc):
    meta_txt = open(os.path.join(arch, f"{aid}_sv.json")).read()
    title = re.search(r'"title":\s*"([^"]*)"', meta_txt).group(1)
    caption = re.search(r'"description":\s*"([^"]*)"', meta_txt).group(1)
    kws = re.findall(r'"keyword":\s*"([^"]*)"', meta_txt)
    date = (re.search(r'"commonData":\s*"([^"]*)"', meta_txt) or [None, ""])[1]
    return dict(image_id=f"archnet_{aid}", fname=fname, category=cat, folder_bucket=b, region="GB – Northern Areas (per Archnet keywords)",
        place=title_extra, title=title, description=desc, caption_verbatim=caption, building_type="house" if "House" in title else "settlement",
        structural_system=ss, materials=mats, period=period, image_type="photo_colour", review_confidence="high",
        duplicate_of="", source_id="archnet", source_citation=f"Archnet media record {aid}; keywords: {', '.join(kws)}; {date}",
        source_file=f"{aid}_sv.json", page="", crop_bbox_pt="", crop_px="", extraction="original download, unchanged",
        rights_note="Archnet media; usage rights not recorded locally (archnet.org refused automated access on 16 Nov 2026). Check the record's rights statement before any reuse.",
        notes="Archnet site 6666 page could not be fetched (HTTP 429); metadata is from the locally saved JSON.")

extra = [
    archnet("130136", "130136_sv.jpg", "construction", "gilgit_baltistan", "", "timber-laced stone masonry (horizontal timber bands with vertical posts)", "stone; timber; mud", "traditional",
            "Stone masonry house wall with horizontal timber bands at regular heights and timber posts carrying a projecting roof; low stone plinth."),
    archnet("130138", "130138_sv.jpeg", "architecture", "gilgit_baltistan/general", "", "timber-laced stone masonry", "stone; timber (carved door frame)", "traditional",
            "Carved timber door and frame set in a stone wall with timber bands above."),
    archnet("130149", "130149_sv.jpeg", "architecture", "gilgit_baltistan/hunza", "Karimabad", "", "stone; plaster; timber", "traditional/modern mix",
            "Terraced cluster of plastered houses with timber balconies and green-painted window frames on a slope, mountains behind."),
    archnet("130159", "130159_sv.jpeg", "architecture", "gilgit_baltistan/hunza", "Ghulkin", "timber post-and-beam roof structure", "timber; corrugated metal sheet", "modern",
            "View from a covered school terrace: timber posts and beams carrying a corrugated sheet roof, village fields and mountains below."),
    archnet("163951", "163951_sv.jpeg", "architecture", "gilgit_baltistan/general", "between Gilgit and Hunza (Karakoram Highway)", "", "block or stone masonry; timber window frames", "modern",
            "Rural houses with grey block or stone walls and timber window frames among fruit trees, seen from the highway."),
]
for name in ["22 Feb 2026 Chupursan Hunza.jpg", "22 Feb 2026 3 Chupursan Hunza.jpg", "22 Feb 2026 4 Chupursan Hunza.jpg"]:
    n = re.search(r"2026 (\d?) ?Chupursan", name).group(1) or "1"
    extra.append(dict(image_id=f"user_chupursan_2026-02-22_{n}", fname=name, category="construction", folder_bucket="gilgit_baltistan",
        region="GB – Hunza (Gojal)", place="Chupursan", title="Damaged rubble-stone house, Chupursan",
        description={"1": "Close view of a wall corner: rubble stone in mud mortar with cracked and spalling mud plaster; vertical and diagonal cracking.",
                     "3": "Single-storey rubble-stone house with mud-plastered walls; part of a wall has collapsed and stones lie on the ground; timber lintel and roof joist ends visible.",
                     "4": "Same or a neighbouring house: wall below a timber-framed opening has collapsed outward; rubble stone and mud mortar visible in section."}[n],
        caption_verbatim="", building_type="house", structural_system="rubble stone masonry in mud mortar, timber roof",
        materials="rubble stone; mud mortar; mud plaster; timber", period="traditional", image_type="photo_colour", review_confidence="medium",
        duplicate_of="", source_id="user_photo", source_citation="User-supplied photo, filename dated 22 Feb 2026, Chupursan, Hunza",
        source_file=name, page="", crop_bbox_pt="", crop_px="", extraction="original file, copied unchanged",
        rights_note="User-supplied; photographer and permissions to be recorded.",
        notes="Cause of damage (earthquake, frost, settlement) is not stated in the file; the filename date may be the photo date."))
DOCX = "Post disaster Reconstruction in GB.docx"
for n, title, desc, ss, conf in [
    ("1", "Irrigation channel works beside an orchard", "Workers building or repairing an irrigation channel: dry-laid stone edging and excavated channel bed along a slope with poplar trees.", "irrigation channel, dry-laid stone edging", "medium"),
    ("2", "Dry-stone protection wall on a river floodplain", "Long low wall of loosely stacked stones running across a gravel floodplain, mountains behind.", "dry-stone wall (flood/river protection)", "medium"),
    ("3", "Community clearing flood debris and boulders", "Many people with spades and bars clearing boulders and gravel from a flood-damaged slope or channel route.", "post-flood debris clearance (community labour)", "low")]:
    extra.append(dict(image_id=f"recon_gb_docx_image{n}", fname=None, src=os.path.join(cls_dir, "..", "facts", "docx_media", f"image{n}.jpeg"),
        category="construction", folder_bucket="gilgit_baltistan", region="GB – general", place="", title=title, description=desc,
        caption_verbatim="", building_type="infrastructure (irrigation / flood protection)", structural_system=ss, materials="stone; earth",
        period="contemporary", image_type="photo_colour", review_confidence=conf, duplicate_of="", source_id="recon_gb_docx",
        source_citation="Post disaster Reconstruction in GB (compiled articles): §1 Darjat, 'Building Climate-Resilient Infrastructure in Gilgit-Baltistan' (images 1-2); §2 AKRSP news item 'From ruin to recovery' (image 3)",
        source_file=DOCX, page=f"embedded image{n}", crop_bbox_pt="", crop_px="", extraction="embedded image extracted from .docx, unchanged",
        rights_note=RIGHTS, notes="Place not named in the document; region from the article's GB scope."))
for e in extra:
    folder = os.path.join("images", e["category"], e["folder_bucket"]); os.makedirs(os.path.join(db, folder), exist_ok=True)
    src = e.pop("src", None) or os.path.join(arch, e["fname"])
    e.pop("fname", None)
    ext = os.path.splitext(src)[1].lower().replace(".jpeg", ".jpg")
    rel = os.path.join(folder, e["image_id"] + ext)
    shutil.copy2(src, os.path.join(db, rel))
    e["file"] = rel
    kept.append(e)

# the Karakoram book stores digits as private-use glyphs U+F730-F739; restore them in every text field
PUA = {0xF730 + i: str(i) for i in range(10)}
for r in kept:
    for k, v in r.items():
        if isinstance(v, str): r[k] = v.translate(PUA)

cols = list(kept[0].keys())
os.makedirs(os.path.join(db, "metadata"), exist_ok=True)
with open(os.path.join(db, "metadata", "images.csv"), "w", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=cols); w.writeheader(); [w.writerow({k: r.get(k, "") for k in cols}) for r in kept]
json.dump(kept, open(os.path.join(db, "metadata", "images.json"), "w"), indent=1, ensure_ascii=False)
with open(os.path.join(db, "metadata", "review_log.csv"), "w", newline="", encoding="utf-8") as fh:
    w = csv.DictWriter(fh, fieldnames=list(log[0].keys())); w.writeheader(); w.writerows(log)
from collections import Counter
print(Counter((k["category"], k["folder_bucket"]) for k in kept if k["file"]))
print("kept", len(kept), "files", sum(1 for k in kept if k["file"]), "dupes", sum(1 for k in kept if k["duplicate_of"]))
