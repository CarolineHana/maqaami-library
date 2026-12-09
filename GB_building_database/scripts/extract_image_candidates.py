"""Crop every figure (raster images and vector drawing clusters) out of the source PDFs,
with nearby caption text, into a candidate folder for review.
Usage: python extract_image_candidates.py <pdf_dir> <out_dir> <source_id>=<file.pdf> ...
"""
import pymupdf, sys, os, json, re

pdf_dir, out_dir = sys.argv[1], sys.argv[2]
pairs = [a.split("=", 1) for a in sys.argv[3:]]
os.makedirs(out_dir, exist_ok=True)
DPI = 200

def merge(rects, gap=4):
    rects = [pymupdf.Rect(r) for r in rects]
    changed = True
    while changed:
        changed = False
        out = []
        while rects:
            r = rects.pop()
            for i, o in enumerate(out):
                if (r + (-gap, -gap, gap, gap)).intersects(o):
                    out[i] = o | r; changed = True; break
            else:
                out.append(r)
        rects = out
    return rects

def caption_for(page, r):
    """text blocks touching the figure's band just below/above, or starting with Fig/Plate/Photo"""
    near, figlike = [], []
    for b in page.get_text("blocks"):
        br = pymupdf.Rect(b[:4]); t = " ".join(b[4].split())
        if not t or br.intersects(r) and (br & r).get_area() > 0.6 * br.get_area():
            continue
        hov = min(br.x1, r.x1) - max(br.x0, r.x0)
        below = 0 <= br.y0 - r.y1 <= 45 and hov > 0
        above = 0 <= r.y0 - br.y1 <= 25 and hov > 0
        side = 0 <= br.x0 - r.x1 <= 30 and br.y0 < r.y1 and br.y1 > r.y0 and len(t) < 400
        if re.match(r"(fig(ure)?|plate|photo|picture|image)\.?\s*\d", t, re.I):
            figlike.append(t)
        if below or above or side:
            near.append(t)
    return " | ".join(dict.fromkeys(figlike + near))[:900]

manifest = []
for sid, fname in pairs:
    doc = pymupdf.open(os.path.join(pdf_dir, fname))
    for pno, page in enumerate(doc):
        pr = page.rect; parea = pr.get_area()
        rects = []
        for info in page.get_image_info():
            r = pymupdf.Rect(info["bbox"]) & pr
            if r.is_empty: continue
            rects.append(r)
        kinds = {}
        for r in merge(rects):
            kinds[tuple(r)] = "raster"
        try:
            for r in page.cluster_drawings():
                r = pymupdf.Rect(r) & pr
                if r.width > 120 and r.height > 90 and r.get_area() < 0.92 * parea:
                    if not any(pymupdf.Rect(k).contains(r) for k in kinds):
                        kinds[tuple(r)] = "vector"
        except Exception:
            pass
        n = 0
        for k, kind in kinds.items():
            r = pymupdf.Rect(k)
            if r.width < 90 or r.height < 70 or r.get_area() < 0.025 * parea:
                continue  # icons, logos, bullets
            if r.get_area() > 0.97 * parea and kind == "raster" and len(page.get_text().strip()) > 1500:
                continue  # page background behind text
            n += 1
            cid = f"{sid}_p{pno+1:03d}_{n:02d}"
            pix = page.get_pixmap(clip=r, dpi=DPI)
            path = os.path.join(out_dir, cid + ".jpg")
            pix.pil_save(path, quality=88) if hasattr(pix, "pil_save") else pix.save(path)
            manifest.append(dict(candidate_id=cid, source_id=sid, source_file=fname, page=pno + 1,
                                 kind=kind, bbox_pt=[round(x, 1) for x in r], px=[pix.width, pix.height],
                                 caption_text=caption_for(page, r),
                                 page_text_head=" ".join(page.get_text().split())[:500]))
    print(sid, sum(1 for m in manifest if m["source_id"] == sid), file=sys.stderr)
json.dump(manifest, open(os.path.join(out_dir, "manifest.json"), "w"), indent=1, ensure_ascii=False)
