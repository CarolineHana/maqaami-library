"""Keep only house images in images/; move every other image (unchanged) to images_non_house/.

Nothing is deleted. metadata/images.{csv,json} keep the house rows; the rest go to
metadata/images_non_house.{csv,json}. Re-running is safe. To undo, move the folders back and
re-run build_image_db.py.
Usage: python filter_houses.py <db_dir>
"""
import csv, json, os, shutil, sys

db = sys.argv[1]
meta = os.path.join(db, "metadata")
rows = json.load(open(os.path.join(meta, "images.json")))
other_path = os.path.join(meta, "images_non_house.json")
if os.path.exists(other_path):
    rows += json.load(open(other_path))

is_house = lambda r: "house" in (r.get("building_type") or "").lower()
house, other = [], []
for r in rows:
    if is_house(r):
        if r["file"].startswith("images_non_house/"):
            new = "images/" + r["file"][len("images_non_house/"):]
            os.makedirs(os.path.dirname(os.path.join(db, new)), exist_ok=True)
            shutil.move(os.path.join(db, r["file"]), os.path.join(db, new)); r["file"] = new
        house.append(r)
    else:
        if r["file"].startswith("images/"):
            new = "images_non_house/" + r["file"][len("images/"):]
            os.makedirs(os.path.dirname(os.path.join(db, new)), exist_ok=True)
            shutil.move(os.path.join(db, r["file"]), os.path.join(db, new)); r["file"] = new
        other.append(r)

def write(name, data):
    json.dump(data, open(os.path.join(meta, name + ".json"), "w"), indent=1, ensure_ascii=False)
    with open(os.path.join(meta, name + ".csv"), "w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(data)
write("images", house); write("images_non_house", other)

# remove folders left empty by the move (only empty ones)
for top in ("images", "images_non_house"):
    for d, subs, files in sorted(os.walk(os.path.join(db, top)), key=lambda x: -len(x[0])):
        if not os.listdir(d) and d != os.path.join(db, top):
            os.rmdir(d)
print("house", len(house), "non-house", len(other))
