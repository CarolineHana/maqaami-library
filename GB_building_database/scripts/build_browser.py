"""Make thumbnails and the data bundle for browse.html.

Usage: python build_browser.py <db_dir>
Writes images/_thumbs/<image_id>.jpg (480 px) and browse_data.js (window.DB = {...}).
A .js bundle is used instead of .json so the page also works when opened straight from disk (file://).
"""
import json, os, sys
from PIL import Image, ImageOps

db = sys.argv[1]
imgs = json.load(open(os.path.join(db, "metadata", "images.json")))
tdir = os.path.join(db, "images", "_thumbs"); os.makedirs(tdir, exist_ok=True)
by_id = {r["image_id"]: r for r in imgs}
for r in imgs:
    src = r["file"] or (by_id.get(r["duplicate_of"], {}).get("file") or "")
    r["thumb"] = ""
    if not src: continue
    out = os.path.join(tdir, r["image_id"] + ".jpg")
    if not os.path.exists(out):
        im = ImageOps.exif_transpose(Image.open(os.path.join(db, src))).convert("RGB")
        im.thumbnail((480, 480)); im.save(out, quality=78)
    r["thumb"] = os.path.join("images", "_thumbs", r["image_id"] + ".jpg")
    r["full"] = src

facts = [json.loads(l) for l in open(os.path.join(db, "data", "facts.jsonl"), encoding="utf-8")]
THEME = {"climate": "Climate and environment", "water_irrigation": "Water, irrigation and land", "hazard": "Hazards",
         "seismic_engineering": "Seismic engineering and test data", "material": "Materials",
         "material_property": "Material properties", "structural_system": "Local structural systems",
         "construction_practice": "Construction practice and detailing", "building_typology": "Building types",
         "climate_responsive_design": "Climate-informed design", "modern_construction": "Modern construction",
         "hybrid_system": "Hybrid systems", "conservation": "Conservation and rehabilitation",
         "settlement_planning": "Settlement planning and land use", "policy_regulation": "Policy, codes and regulation",
         "socio_economic": "Socio-economic context"}
F = [dict(id=f["id"], theme=THEME.get(f["category"], f["category"]), scope=f["scope"][2:], region=f.get("region", ""),
          place=f.get("place", ""), topic=f["topic"], statement=f["statement"], quote=f.get("quote", ""),
          values="; ".join(f"{v.get('quantity','')} = {v.get('value','')} {v.get('unit','') or ''}".strip() for v in f.get("values") or []),
          system=f.get("building_system", ""), terms="; ".join(f.get("local_terms") or []), period=f.get("period", ""),
          evidence=f.get("evidence", ""), source=f["source_id"], page=str(f.get("page", "")), notes=f.get("notes", "")) for f in facts]
I = [{k: r.get(k, "") for k in ["image_id", "thumb", "full", "category", "folder_bucket", "region", "place", "title", "description",
      "caption_verbatim", "building_type", "structural_system", "materials", "period", "image_type", "review_confidence",
      "duplicate_of", "source_id", "source_citation", "source_file", "page", "rights_note", "notes"]} for r in imgs]
src = json.load(open(os.path.join(db, "sources", "sources.json")))["sources"]
with open(os.path.join(db, "browse_data.js"), "w", encoding="utf-8") as fh:
    fh.write("window.DB=" + json.dumps(dict(images=I, facts=F, sources=src), ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(I), "images", len(F), "facts", len(src), "sources")
