# Gilgit-Baltistan building practice database

Images, data and video notes on building practice, materials and climate in Gilgit-Baltistan (GB). The wider mountain north of Pakistan (AJK, KP) is included for comparison and labelled as such. Built 16 Nov 2026 from the PDFs, Word document, photos and videos in `Arch_data/`.

## What's here

```
GB_building_database/
├── README.md                        this file
├── browse.html                      open in a browser to search and browse images, facts and sources (works offline)
├── browse_data.js                   data bundle for browse.html (rebuild with scripts/build_browser.py)
├── images/
│   ├── architecture/gilgit_baltistan/   GB only: buildings, settlements, details, measured drawings
│   │   ├── hunza/       (116)
│   │   ├── baltistan/   (119)
│   │   ├── nager/       (15)
│   │   └── general/     (2)
│   ├── construction/                    how things are built: works in progress, joints, lacing, damage, details
│   │   ├── gilgit_baltistan/            (111)  GB sources, conservation works, Chupursan damage photos
│   │   ├── northern_pakistan_ajk_kp/    (579)  ERRA, Dhajji, Leepa, Dir Kohistan, Mansehra guides; NP surveys
│   │   ├── lab_and_shake_table_tests/   (45)   scaled models (incl. a Hunza house model)
│   │   └── comparative_other_regions/   (5)    Greece, Balochistan, unspecified
│   └── data_figures/                    (34)   hazard maps, test graphs, typology charts, design tables
├── metadata/
│   ├── images.csv / images.json     one row per kept image (1,083 rows, 1,026 files)
│   └── review_log.csv               every one of the 1,537 PDF crops, kept or rejected, with the decision
├── data/
│   ├── GB_building_context.md       readable digest: 1,003 facts by theme → region, with quotes and page refs
│   ├── facts.csv / facts.jsonl      the same facts as a table
├── sources/
│   ├── sources.csv / sources.json   29 sources: title, author, year, scope, DOI/ISBN
├── video_analysis/
│   ├── ora_hunza_video_analysis.md  materials and construction read from the 3 ORA videos, with confidence levels
│   └── frames/video1–3/             one frame per second
└── scripts/                         the code that built all of the above (re-runnable)
```

## Images

**Which images went where**
- **Architecture** keeps only images placed in GB by a caption, the page text or the source's scope. Kashmir and Leepa (AJK) building photos were rejected as out of region.
- **Construction** imagery comes from any northern-Pakistan source, and each image's region is recorded in its metadata.

**How they were made.** Each figure was cut from its PDF page at 200 dpi using the figure's own boundary, for both photos and line drawings. Each crop was then reviewed by eye against its caption.

**Duplicates.** 57 near-duplicates (repeated drawings and reused photos) are listed in `images.csv` with `duplicate_of` filled and no file of their own.

**Fields in `images.csv`**

| field | meaning |
|---|---|
| image_id | `<source_id>_p<page>_<n>`; the file is named the same |
| file | path inside the database (empty for duplicates) |
| category | architecture, construction or data_figure |
| region, place | as specific as the caption or text allows |
| title, description | description covers only what is visible |
| caption_verbatim | the source's own caption, where one clearly belongs to the image |
| building_type, structural_system, materials, period, image_type | |
| review_confidence | high, medium or low: how sure the review is about the category and region |
| source_id, source_citation, source_file, page, crop_bbox_pt, crop_px | lets you trace every image back to its page |
| rights_note | see Rights below |

**Images not cropped from the PDFs**
- **Archnet:** the five images you downloaded with their metadata files (130136, 130138, 130149, 130159, 163951).
- **Chupursan:** your three photos of damaged rubble-stone houses (22 Feb 2026).
- **Word document:** three images from *Post disaster Reconstruction in GB.docx*.

## Data

`data/GB_building_context.md` is the readable version. `facts.csv` is the same content as a table you can filter.

**Fields in `facts.csv`**

| field | meaning |
|---|---|
| theme / category | climate, water & irrigation, hazards, seismic engineering, materials, material properties, structural systems, construction practice, building types, climate-informed design, modern construction, hybrid systems, conservation, settlement, policy & codes, socio-economic |
| scope | 1 Gilgit-Baltistan · 2 Northern Pakistan (AJK/KP) · 3 Pakistan national · 4 comparative / laboratory |
| statement | paraphrase of the source |
| quote | verbatim, at most 45 words; checked by script against the PDF text |
| values | every number with its unit, kept as the source gives it |
| local_terms | for example *ha*, *cator*, *bhatar*, *dasi*, with the source's own gloss |
| evidence | published · guideline (prescriptive rule) · testimony (interviewee) · review (author's claim without data, or flagged) · visual_observation (ORA videos) |
| source_id, page | page is the 1-based PDF page, not the printed page number |

**Facts by scope:** GB 614, northern Pakistan 261, national 68, comparative 60.

**Richest sources for GB**
- Karakoram book, ch. 5 (Hughes on vernacular construction): cator and cribbage dimensions, foundations, loads, soils and timber.
- Karakoram book, ch. 2: climate data.
- Rafi et al. 2017 and the building-inventory paper: GB building-stock shares and the Hunza *ha* shake-table test.
- Haqqi, *Stone Masonry* (Gilgit): mason training rules.

## Things to know

- **Quotes from page images are not script-checked.** The Urdu booklets (Haqqi; the KSTDP consultation document), the decoded ERRA Leepa text and the Bhutan manual were read from page images. Their quotes are transcriptions and their statements are translations; each record's notes say so.
- **Sources disagree in places, and both versions are kept and flagged.**
  - Largest GB building type: block masonry 38% (Rafi) or confined masonry (the inventory paper).
  - Seismic zone for Gilgit: 2B (the new hazard study) or 3 (the 2007 Building Code of Pakistan).
  - Several dates in the Karakoram book (the Altit fort's age, the Shigar opening).
- **Guideline rules conflict on hybrids.** ERRA prohibits mixing RCC columns with timber frames, while the Dir Kohistan guide promotes 9×9 in RCC columns with bhatar timbers. This matters for hybrid construction in GB.
- **Video analysis.** The ORA video notes separate *observed* from *likely* from *cannot be determined*. The structural system, wall build-up and stone type cannot be seen in the videos; see the questions list at the end of that file.
- **Archnet site 6666.** The page refused automated access (HTTP 429), so the site description and full media list are missing. The five records here use the metadata you saved.
- **Excluded from the image extraction**
  - The Kumrat tourism plan (KP; tourism imagery). Its climate, hazard and building-code text is in the facts.
  - The Bhutan SATREPS manual (it has no text layer). Its key construction rules are in the facts as comparative entries.
  - The GB Disaster Management Acts (no images).

## Rights

The crops come from copyrighted publications: AKTC/Allemandi, ICE, ERRA/UN-Habitat, NDMA and others. They are collected here for private research. Copyright stays with the publishers and photographers, so check permissions before you publish or share any image. Archnet reuse terms were not recorded locally.

## Rebuilding

The scripts in `scripts/` are the full pipeline. Run them with Python 3 plus `pymupdf` and `pillow`; the build scripts take their input folders as arguments.
1. `extract_image_candidates.py`: crops every figure, with nearby caption text, into a candidates folder.
2. Review: done by hand against each crop and its caption. The decisions are saved in `scripts/working/review/` (with the reviewer brief and the crop manifest) and summarised in `metadata/review_log.csv`. The per-source fact files are in `scripts/working/facts/`.
3. `build_image_db.py`: copies the kept images into `images/` and writes `metadata/`.
4. `build_text_db.py`: merges the per-source fact files into `data/` and `sources/`.
