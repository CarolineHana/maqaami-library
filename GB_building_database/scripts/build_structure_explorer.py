"""Build the data bundle for ../../index.html (the archive-style structure explorer).

Each structure type is defined below by hand (name, umbrella category, local name, region)
and linked to facts and images in the database: curated fact ids first, then facts and
images matched by pattern. Output: ../../material-explorer-v2-data.js

Run:  python3 -I scripts/build_structure_explorer.py   (from GB_building_database/)
"""
import csv, json, re, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.path.dirname(ROOT), "material-explorer-v2-data.js")

facts = {r["id"]: r for r in csv.DictReader(open(os.path.join(ROOT, "data/facts.csv"), encoding="utf-8"))}
images = [r for r in csv.DictReader(open(os.path.join(ROOT, "metadata/images.csv"), encoding="utf-8")) if r["file"]]
sources = {s["source_id"]: s for s in json.load(open(os.path.join(ROOT, "sources/sources.json"), encoding="utf-8"))["sources"]}

CATS = [
    ("roof", "Roof"), ("ceiling", "Ceiling"), ("wall", "Wall"), ("foundation", "Foundation"),
    ("window", "Window"), ("door", "Door"), ("balcony", "Balcony & veranda"),
    ("column", "Column & post"), ("interior", "Niche & platform"),
]

# fx = curated fact ids (shown first); fr = extra fact pattern; ir = image pattern;
# ix = image ids to put first; gb = restrict pattern images to GB architecture/construction
T = [
    # ---------------- ROOF
    dict(id="flat-earth-roof", cat="roof", name="Flat earth roof", local="", region="Hunza · Baltistan", period="Traditional",
         mat="Timber beams · willow · birch bark · earth", draw="flat",
         fx=["dpc1579-086", "dpc1579-218", "dpc1579-275", "haqqi_stone-039"],
         fr=r"flat (earth|mud|timber)|earth roof|mud roof|roof insulation|damul|birch|roof use",
         ir=r"flat (earth |mud )?roofs?|roof terrace|earth roof|roof maintenance|rooftops|roofs of", ix=["dpc1579_p113_01", "dpc1579_p095_01"]),
    dict(id="ha-lantern-roof", cat="roof", name="Ha roof with central opening", local="Ha (Burushaski) · got (Shina)", region="Hunza · Nager", period="Traditional",
         mat="Timber posts · beams laid diagonally · earth", draw="lantern",
         fx=["dpc1579-077", "dpc1579-146"], fr=r"\bha\b|smoke vent|central opening",
         ir=r"lantern roof opening|roof opening|smoke|skylight|ha\b|house construction", ix=["dpc1579_p104_01", "dpc1579_p104_02"]),
    dict(id="pyramidal-lantern-roof", cat="roof", name="Pyramidal roof with lantern and spire", local="Masjid (lantern) · cholo (spire) · qubbah (crown)", region="Baltistan · Hunza · Nager", period="Historic",
         mat="Timber · metal finial", draw="spire",
         fx=["dpc1579-169", "dpc1579-173", "dpc1579-177", "dpc1579-161", "dpc1579-157"], fr=r"lantern|spire|qubbah|pyramidal",
         ir=r"spire|pyramid|lantern(?! roof opening)|qubbah", ix=["dpc1579_p119_01"]),
    dict(id="pitched-plank-roof", cat="roof", name="Pitched timber-plank roof", local="", region="Valleys south of Gilgit", period="Traditional",
         mat="Timber planks", draw="pitched",
         fx=["dpc1579-087"], fr=r"pitched roof|gable|hip roof|slopy", ir=r"pitched roof|gable|hip(ped)? roof|sloped|mono-pitch|roof types: hipped", gb=False),
    dict(id="cgi-truss-roof", cat="roof", name="Light truss roof with CGI sheets", local="", region="Northern Pakistan guidelines · GB", period="Modern",
         mat="Timber or steel truss · corrugated iron", draw="truss",
         fx=["confined_masonry_gb-002", "erra_rural-033", "erra_rural-044"], fr=r"truss|CGI|corrugated",
         ir=r"truss|corrugated|CGI|rafters", gb=False, ix=["archnet_130159"]),
    dict(id="rcc-slab-roof", cat="roof", name="Reinforced concrete slab roof", local="", region="Gilgit-Baltistan", period="Modern",
         mat="Reinforced concrete", draw="slab",
         fx=["haqqi_stone-039", "dpc1579-193"], fr=r"RCC slab|RC slab|concrete slab|slab roof",
         ir=r"RCC (slab|roof)|roof slab|slab (span|height|mesh)|continuous slab|parapet on RCC|heavy parapet|parapet bars|RC slabs", gb=False),
    # ---------------- CEILING
    dict(id="gandeleksi-ceiling", cat="ceiling", name="Gandeleksi ceiling", local="Gandeleksi", region="Hunza", period="Traditional · oldest type",
         mat="Timber", draw="ceil-a", fx=["dpc1579-217"], ir=r"^$"),
    dict(id="pangtani-ceiling", cat="ceiling", name="Pangtani ceiling", local="Pangtani", region="Hunza", period="Traditional",
         mat="Timber · five columns", draw="ceil-b", fx=["dpc1579-217"], ir=r"^$"),
    dict(id="gasiraski-ceiling", cat="ceiling", name="Gasiraski ceiling", local="Gasiraski", region="Hunza", period="Traditional",
         mat="Timber", draw="ceil-c", fx=["dpc1579-217"], ir=r"^$"),
    dict(id="uzwariski-ceiling", cat="ceiling", name="Uzwariski ceiling", local="Uzwariski", region="Upper Hunza", period="Traditional",
         mat="Timber", draw="ceil-d", fx=["dpc1579-217"], ir=r"^$"),
    dict(id="uzwariski-modified-ceiling", cat="ceiling", name="Uzwariski ceiling, modified", local="Uzwariski (modified)", region="Upper Hunza", period="Traditional",
         mat="Timber", draw="ceil-d2", fx=["dpc1579-217"], ir=r"^$"),
    dict(id="takhta-ceiling", cat="ceiling", name="Takhta ceiling", local="Takhta", region="Hunza", period="Traditional",
         mat="Timber boards", draw="ceil-e", fx=["dpc1579-217"], ir=r"^$"),
    dict(id="khatamband-ceiling", cat="ceiling", name="Khatamband ceiling", local="Khatamband", region="Baltistan", period="Historic",
         mat="Small timber pieces in geometric patterns", draw="khatam",
         fx=["dpc1579-184", "dpc1579-182"], fr=r"khatamband",
         ir=r"ornamental ceiling|carved ceiling|carved timber ceiling|lantern ceiling|khatamband"),
    # ---------------- WALL
    dict(id="cator-cribbage-wall", cat="wall", name="Timber-laced stone wall: cator and cribbage", local="Thatar (Baltistan) · cator · cribbage", region="Baltistan · Hunza · Nager", period="Traditional",
         mat="Stone · juniper or poplar timbers · mud mortar", draw="cator",
         fx=["dpc1579-140", "dpc1579-143", "dpc1579-141", "dpc1579-142", "dpc1579-072", "dpc1579-079"],
         fr=r"cribbage|cator|timber-laced|thatar|timber lac", ir=r"cribbage|cator|timber-laced|timber laced|timber bands|wooden bracing",
         ix=["dpc1579_p131_01", "dpc1579_p132_01", "archnet_130136"]),
    dict(id="bhatar-wall", cat="wall", name="Bhatar wall", local="Bhatar", region="Northern Pakistan (KP, AJK)", period="Traditional · guideline",
         mat="Stone · horizontal timber bands", draw="bhatar",
         fx=["erra_rural-026"], fr=r"bhatar", ir=r"bhatar", gb=False),
    dict(id="rubble-mud-wall", cat="wall", name="Rubble stone wall in mud mortar", local="", region="Gilgit-Baltistan", period="Traditional · current",
         mat="Field stone · mud mortar", draw="rubble",
         fx=["dpc1579-114", "dpc1579-128", "dpc1579-124", "dpc1579-091"], fr=r"rubble (stone )?(wall|masonry)|mud mortar", fonly=True,
         ir=r"rubble.?stone (house|wall)|rubble walls?|rubble masonry|rubble-stone", ix=["user_chupursan_2026-02-22_1", "user_chupursan_2026-02-22_3", "user_chupursan_2026-02-22_4"]),
    dict(id="dressed-stone-wall", cat="wall", name="Dressed and coursed stone wall", local="Dosalu (through stone)", region="Gilgit-Baltistan (mason guide)", period="Current",
         mat="Dressed stone · cement or mud mortar", draw="ashlar",
         fx=[], fr=r"dosalu|through.stone|ashlar|dressing|coursed", ir=r"through.stone|ashlar|dressed|coursed|dressing", gb=False),
    dict(id="banded-stone-wall", cat="wall", name="Stone wall with seismic bands", local="", region="GB · Northern Pakistan", period="Modern · guideline",
         mat="Stone · reinforced concrete bands", draw="banded",
         fx=["haqqi_stone-032", "haqqi_stone-036", "himalayan_stone-018"], fr=r"seismic band|RC band|RCC band|lintel band",
         ir=r"band", gb=False, ix=["haqqi_stone_p044_03"]),
    dict(id="dhajji-wall", cat="wall", name="Dhajji wall", local="Dhajji-dewari (patchwork quilt)", region="Northern Pakistan (AJK, KP)", period="Traditional · guideline",
         mat="Timber frame · stone or brick infill · mud", draw="dhajji",
         fx=["erra_rural-024", "erra_rural-033"], fr=r"dhajji", ir=r"dhajji", gb=False),
    dict(id="confined-masonry-wall", cat="wall", name="Confined masonry wall", local="", region="GB · Northern Pakistan", period="Modern",
         mat="Concrete block or stone · RC ties", draw="confined",
         fx=["confined_masonry_gb-003", "erra_rural-019", "inventory_np-018"], fr=r"confined masonry",
         ir=r"confined|toothing|tie column", gb=False),
    dict(id="block-masonry-wall", cat="wall", name="Concrete block wall", local="", region="Gilgit-Baltistan", period="Modern",
         mat="Cement block · cement mortar", draw="block",
         fx=[], fr=r"block masonry|concrete block|cement block", ir=r"concrete block|cement block|block masonry|block walls?", gb=False, ix=["archnet_163951"]),
    dict(id="earth-block-wall", cat="wall", name="Earth block and rammed earth wall", local="CSEB · adobe · cob", region="GB · Northern Pakistan", period="Traditional · modern",
         mat="Earth · stabiliser", draw="earth",
         fx=[], fr=r"CSEB|rammed earth|adobe|\bcob\b", ir=r"CSEB|rammed|adobe|earth block", gb=False),
    dict(id="plank-wall", cat="wall", name="Timber plank wall", local="", region="Northern Pakistan", period="Traditional",
         mat="Timber boards", draw="plank",
         fx=[], fr=r"plank wall|timber boarding|board wall", ir=r"plank wall|boarding|board wall|plank", gb=False),
    dict(id="retaining-wall", cat="wall", name="Stone terrace and retaining wall", local="", region="Gilgit-Baltistan", period="Traditional · current",
         mat="Dry stone · stone with bands", draw="retain",
         fx=["erra_leepa-002", "erra_rural-036", "erra_rural-050"], fr=r"retaining|terrace wall",
         ir=r"retaining|terrace walls?", ix=["dpc1579_p186_01"]),
    # ---------------- FOUNDATION
    dict(id="dry-stone-footing", cat="foundation", name="Dry-stone strip footing", local="", region="Gilgit-Baltistan", period="Traditional",
         mat="Dry stone · pad stones", draw="footing",
         fx=["dpc1579-114", "dpc1579-113"], fr=r"dry.stone (foundation|footing)|pad stone",
         ir=r"foundation stage|repairing foundations|laid out in rubble", ix=["dpc1579_p104_04", "dpc1579_p192_03"]),
    dict(id="mother-stone", cat="foundation", name="Mother-stone anchor", local="Mother-stone", region="Gilgit-Baltistan", period="Traditional",
         mat="Bedrock or large boulder", draw="boulder",
         fx=["dpc1579-082", "dpc1579-136"], fr=r"mother.stone|rock outcrop", ir=r"beside the rock|on the rock|on cliff|rock outcrop|around the rock"),
    dict(id="raised-plinth", cat="foundation", name="Raised stone plinth", local="", region="GB · Northern Pakistan", period="Traditional · guideline",
         mat="Packed stone masonry", draw="plinth",
         fx=["erra_rural-005", "erra_leepa-001", "dhajji_ndma-010", "dpc1579-113"], fr=r"\bplinth\b(?! band)",
         ir=r"plinth(?! band)", gb=False, ix=["dpc1579_p139_01"]),
    dict(id="banded-strip-foundation", cat="foundation", name="Strip foundation with plinth band", local="Plinth band", region="GB · Northern Pakistan", period="Modern · guideline",
         mat="Stone or concrete · reinforced band", draw="stripband",
         fx=["haqqi_stone-031", "confined_masonry_gb-007", "confined_masonry_gb-008", "erra_rural-017", "erra_rural-030"], fr=r"plinth band|plinth beam|PCC bed",
         ir=r"plinth band|plinth beam|foundation", gb=False, ix=["haqqi_stone_p041_01"]),
    dict(id="retaining-basement", cat="foundation", name="Retaining plinth on a slope", local="", region="GB · Northern Pakistan", period="Traditional · guideline",
         mat="Stone · buttresses · RC band", draw="slope",
         fx=["erra_leepa-002", "erra_rural-036", "dpc1579-088", "dpc1579-235"], fr=r"terraced along|buttress|stepped",
         ir=r"stepped houses|terraced houses|retaining wall behind|consolidating the slope|sections across|long section", ix=["dpc1579_p105_01"]),
    # ---------------- WINDOW
    dict(id="small-lintel-window", cat="window", name="Small window with timber lintel", local="", region="Gilgit-Baltistan", period="Traditional",
         mat="Timber frame · short timber lintel", draw="win-small",
         fx=["dpc1579-118"], fr=r"timber lintels?|lintels are",
         ir=r"window frame|carved window|window of"),
    dict(id="panjira-window", cat="window", name="Lattice window", local="Panjira (Kashmiri lattice) · jali", region="Baltistan · Hunza · Nager", period="Historic · 19th c.",
         mat="Carved timber lattice", draw="lattice",
         fx=["dpc1579-148", "dpc1579-184", "dpc1579-339", "dpc1579-263"], fr=r"panjira|jali|lattice",
         ir=r"lattice|jali|panjira", ix=["dpc1579_p203_02"]),
    dict(id="bay-window", cat="window", name="Projecting bay window", local="", region="Hunza (Baltit fort)", period="Colonial · 1920s",
         mat="Timber · glass", draw="bay",
         fx=["dpc1579-236", "dpc1579-263"], fr=r"bay window|colonial", ir=r"bay window|coloured.glass|projecting room"),
    dict(id="glazed-window", cat="window", name="Large glazed window", local="", region="Gilgit-Baltistan", period="Modern",
         mat="Timber or metal frame · glass", draw="glazed",
         fx=["dpc1579-193", "ora_videos-001", "kohistan_guide-009", "kohistan_guide-026"], fr=r"large windows|glazed|south.facing|Trombe",
         ir=r"glazed|green.painted window|green.framed|window frames among", ix=["archnet_130149"]),
    dict(id="banded-window", cat="window", name="Window framed by seismic bands", local="Sill band · lintel band", region="GB · Northern Pakistan", period="Modern · guideline",
         mat="Reinforced concrete frame around opening", draw="win-band",
         fx=["confined_masonry_gb-012", "haqqi_stone-028", "dhajji_ndma-007", "kohistan_guide-017"], fr=r"openings? (should|must)|opening.*corner|sill band",
         ir=r"sill band|lintel band|stitch", gb=False),
    # ---------------- DOOR
    dict(id="carved-door", cat="door", name="Carved timber door frame", local="", region="Hunza · Baltistan · Nager", period="Traditional · historic",
         mat="Carved timber · stone surround", draw="door-carved",
         fx=["dpc1579-182", "dpc1579-339", "dpc1579-104"], fr=r"carved door|door frame|doorframe|woodcarv",
         ir=r"door ?frame|doorway|carved door|carved portal|door carving|entrance door", ix=["archnet_130138", "dpc1579_p020_01"]),
    dict(id="baloski-hing", cat="door", name="Balti door", local="Baloski hing", region="Hunza (from Baltistan)", period="Historic",
         mat="Timber, with finger recesses", draw="door-balti",
         fx=["dpc1579-161"], ir=r"^$"),
    dict(id="mosaic-door", cat="door", name="Glass mosaic door", local="", region="Hunza (from Gilgit)", period="Late 1970s",
         mat="Timber · glass mosaic", draw="door-mosaic",
         fx=["dpc1579-159"], ir=r"mosaic"),
    dict(id="sunken-entrance", cat="door", name="Raised door with sunken vestibule", local="Khunji gash · soroi (entrance lobby)", region="Hunza", period="Traditional",
         mat="Stone · timber", draw="door-sunk",
         fx=["dpc1579-206"], fr=r"vestibule|entrance lobby|soroi|khunji", ir=r"entrance|vestibule"),
    dict(id="banded-door", cat="door", name="Door framed by RC verticals", local="", region="GB · Northern Pakistan", period="Modern · guideline",
         mat="Reinforced concrete verticals", draw="door-band",
         fx=["confined_masonry_gb-012", "himalayan_stone-018", "haqqi_stone-028"], ir=r"bands? on house|vertical reinforcement|door vertical|confining element|houses? with bands", gb=False),
    # ---------------- BALCONY
    dict(id="jharoq", cat="balcony", name="Half-octagonal balcony", local="Jharoq", region="Baltistan (Shigar)", period="Historic",
         mat="Timber · jali screens", draw="jharoq",
         fx=["dpc1579-263"], ir=r"jharo"),
    dict(id="jaroka", cat="balcony", name="Three-storey timber portico", local="Jaroka", region="Baltistan (Skardu, Khaplu)", period="Historic",
         mat="Timber", draw="jaroka",
         fx=["dpc1579-182"], ir=r"Khaplu (fort|palace)|portico"),
    dict(id="angun", cat="balcony", name="Loggia", local="Angun", region="Baltistan", period="Historic",
         mat="Timber", draw="loggia", fx=["dpc1579-182"], ir=r"loggia"),
    dict(id="baldi", cat="balcony", name="Covered loggia", local="Baldi", region="Hunza", period="Traditional · rare",
         mat="Timber posts · roof", draw="baldi",
         fx=["dpc1579-212", "dpc1579-196"], fr=r"baldi", ir=r"baldi|resting space|covered resting"),
    dict(id="baramdah", cat="balcony", name="Frontal veranda", local="Baramdah · wacha", region="Baltistan", period="Historic",
         mat="Timber columns · arches", draw="veranda",
         fx=["dpc1579-170", "dpc1579-171", "dpc1579-258"], fr=r"veranda",
         ir=r"veranda|arcade", ix=["dpc1579_p123_03"]),
    dict(id="cantilever-veranda", cat="balcony", name="Cantilevered balcony", local="", region="Hunza (Baltit) · current GB", period="Historic · current",
         mat="Timber beams · tall posts", draw="cantilever",
         fx=["dpc1579-235", "ora_videos-001"], fr=r"cantilever",
         ir=r"timber balconies|carved balcony|balcon", ix=["dpc1579_p104_06", "archnet_130149"]),
    dict(id="leepa-veranda", cat="balcony", name="Timber-frame veranda", local="", region="Northern Pakistan · GB", period="Guideline · current",
         mat="Timber posts · knee braces · balustrade", draw="leepa",
         fx=["erra_leepa-014", "dhajji_ndma-017", "ora_videos-002", "dhajji_ndma-007"], fr=r"verandah?",
         ir=r"verandah?", gb=False),
    # ---------------- COLUMN
    dict(id="ha-posts", cat="column", name="Four posts of the ha", local="Ha", region="Hunza", period="Traditional",
         mat="Carved timber", draw="posts4",
         fx=["dpc1579-077", "dpc1579-104", "dpc1579-221"], fr=r"carv(ed|ing) (post|column)", ir=r"carved post|timber posts|setting timber posts", ix=["dpc1579_p134_01", "dpc1579_p104_02"]),
    dict(id="shiri-dako", cat="column", name="Ceremonial pillar", local="Shiri dako", region="Hunza", period="Traditional",
         mat="Timber", draw="pillar", fx=["dpc1579-066"], ir=r"^$"),
    dict(id="voluted-capital", cat="column", name="Carved column with voluted capital", local="", region="Hunza · Nager · Baltistan", period="Historic",
         mat="Carved timber", draw="capital",
         fx=["dpc1579-104", "dpc1579-171"], fr=r"capital|ornamented column",
         ir=r"capital|carved post|columns? and beamed|wrapped central column"),
    dict(id="cribbage-column", cat="column", name="Cribbage box column", local="Cribbage", region="Baltistan · Hunza", period="Traditional",
         mat="Short squared timbers, stacked and pegged", draw="cribcol",
         fx=["dpc1579-143", "dpc1579-079", "dpc1579-176"], fr=r"cribbage",
         ir=r"cribbage", ix=["dpc1579_p132_01", "dpc1579_p192_01"]),
    dict(id="leepa-post-beam", cat="column", name="Timber post-and-beam frame", local="Leepa type", region="Northern Pakistan (AJK)", period="Traditional · guideline",
         mat="Timber posts · base plate (dasa) · knee braces", draw="postbeam",
         fx=["erra_leepa-012", "erra_leepa-021", "erra_rural-027"], fr=r"leepa|post.and.beam",
         ir=r"leepa", gb=False),
    dict(id="rc-column", cat="column", name="Reinforced concrete column", local="", region="GB · Northern Pakistan", period="Modern",
         mat="Reinforced concrete", draw="rccol",
         fx=["confined_masonry_gb-006", "erra_rural-030", "kohistan_guide-024", "erra_leepa-021"], fr=r"RCC column|RC column|concrete column",
         ir=r"concrete column|RC column|RCC column|column reinforcement|column bars", gb=False),
    # ---------------- INTERIOR
    dict(id="mun-platform", cat="interior", name="Raised sitting platform", local="Mun (uyum mun · jot mun · berichu mun)", region="Hunza", period="Traditional",
         mat="Earth · timber edge", draw="mun",
         fx=[], fr=r"\bmuns?\b", fonly=True, ir=r"raised platforms?|platforms", ix=["dpc1579_p194_05", "dpc1579_p180_03"]),
    dict(id="shahnashin", cat="interior", name="Sleeping niche", local="Shahnashin", region="Baltistan (Shigar)", period="Historic",
         mat="Multi-arched timber dividers", draw="shahnashin", fx=["dpc1579-262"], ir=r"sleeping niche|shahnashin"),
    dict(id="taqchi", cat="interior", name="Wall niche", local="Taqchi · lamp niche", region="Baltistan · Hunza", period="Traditional",
         mat="Hollowed in wall thickness", draw="taqchi", fx=["dpc1579-262", "dpc1579-160"], ir=r"carved niche|panels with niches|lamp niche"),
]

# cover = the one image shown on the home page; "draw" = use the line drawing
COVER = {
    "pitched-plank-roof": "draw", "rcc-slab-roof": "draw", "khatamband-ceiling": "dpc1579_p120_02",
    "cator-cribbage-wall": "archnet_130136", "confined-masonry-wall": "draw", "block-masonry-wall": "haqqi_stone_p059_01",
    "earth-block-wall": "draw", "plank-wall": "erra_leepa_p007_02", "mother-stone": "dpc1579_p221_01",
    "small-lintel-window": "dpc1579_p117_03", "bay-window": "dpc1579_p188_01", "banded-window": "draw",
    "sunken-entrance": "draw", "jaroka": "dpc1579_p120_01", "leepa-veranda": "draw", "voluted-capital": "dpc1579_p138_03",
    "cribbage-column": "dpc1579_p192_01", "leepa-post-beam": "draw", "taqchi": "dpc1579_p162_01",
}

# MIT Aga Khan Visual Archive slides (Khalil Pirani, box 93; set 66436), added 2026-12-06 by
# scripts/ingest_akva_slides.py. Listed per type; they go first in that type's archive.
A = "akva_b93_r"
AKVA = {
    "flat-earth-roof": [A+"27_36", A+"24_16", A+"29_25", A+"38_03", A+"29_07", A+"24_21", "akva66436_r3_16", "akva66436_r6_9"],
    "ha-lantern-roof": [A+"29_23", A+"29_22", A+"0_5", A+"0_06", A+"0_07", A+"27_36", "akva66436_r3_16"],
    "rcc-slab-roof": [A+"7_33", A+"7_21"],
    "cator-cribbage-wall": [A+"27_30", A+"27_29", A+"29_38", A+"30_27", A+"0_04", A+"0_03", A+"38_24"],
    "rubble-mud-wall": [A+"30_12", A+"31_23", A+"31_03", A+"38_24", A+"24_34", A+"29_13", A+"29_30", A+"29_09"],
    "dressed-stone-wall": [A+"7_27", A+"7_33", A+"7_21", "akva66436_r3_19"],
    "banded-stone-wall": [A+"7_33", A+"7_27"],
    "block-masonry-wall": [A+"11_28", A+"11_14", A+"24_22", A+"11_12", "akva66436_r5_31"],
    "retaining-wall": [A+"29_35", A+"28_11"],
    "mother-stone": [A+"29_19"],
    "retaining-basement": [A+"28_11", A+"29_28", A+"28_04"],
    "small-lintel-window": [A+"29_15", A+"27_30", A+"30_12", A+"31_03"],
    "bay-window": [A+"29_39", A+"29_40", A+"29_41"],
    "banded-window": [A+"11_14"],
    "carved-door": [A+"29_37a", A+"27_29", A+"38_16", A+"29_13", A+"11_12", A+"24_33"],
    "sunken-entrance": [A+"29_04", A+"29_02", A+"29_10", A+"29_14"],
    "baldi": [A+"29_03", A+"29_05"],
    "cantilever-veranda": [A+"29_40", A+"29_21", A+"29_11", A+"29_32", "akva66436_r5_13", A+"28_04"],
    "leepa-veranda": [A+"29_02"],
    "ha-posts": [A+"29_24"],
}
for t in T:
    if t["id"] in AKVA:
        t["ix"] = AKVA[t["id"]] + [i for i in t.get("ix", []) if i not in AKVA[t["id"]]]
COVER.update({
    "flat-earth-roof": A+"27_36", "ha-lantern-roof": A+"29_23", "cator-cribbage-wall": A+"27_30",
    "banded-stone-wall": A+"7_33", "block-masonry-wall": A+"11_28", "bay-window": A+"29_39",
    "banded-window": A+"11_14", "carved-door": A+"29_37a", "sunken-entrance": A+"29_04", "baldi": A+"29_03",
    "ha-posts": "dpc1579_p134_01",
})
# 2026-12-09: every home-page card gets a picture. Types with no photo of their own get the closest
# image from the same source; the ceiling, pillar and door picks are representative, not confirmed as that exact type.
COVER.update({
    "pitched-plank-roof": "dhajji_ndma_p024_04", "rcc-slab-roof": "erra_rural_p105_01",
    "confined-masonry-wall": "erra_rural_p018_02", "earth-block-wall": "kohistan_guide_p072_01",
    "leepa-veranda": "dpc1579_p020_03", "leepa-post-beam": "erra_leepa_p010_03",
    "gandeleksi-ceiling": "dpc1579_p180_03", "pangtani-ceiling": "dpc1579_p194_02", "gasiraski-ceiling": "dpc1579_p198_02",
    "uzwariski-ceiling": "dpc1579_p180_01", "uzwariski-modified-ceiling": "dpc1579_p194_04", "takhta-ceiling": "dpc1579_p230_01",
    "baloski-hing": "dpc1579_p221_02", "mosaic-door": "dpc1579_p141_01", "jharoq": "dpc1579_p219_02",
    "angun": "dpc1579_p120_03", "shiri-dako": "dpc1579_p201_01", "shahnashin": "dpc1579_p232_06",
})

def norm(s):
    return re.sub(r"\s+", " ", s or "").strip()

def is_gb(im):
    return im["folder_bucket"].startswith("gilgit") or im["category"] == "architecture"

def fact_out(f):
    return dict(id=f["id"], t=norm(f["statement"]), q=norm(f["quote"]), v=norm(f["values"]), s=f["source_id"], p=f["page"],
                sc=f["scope"][:1], ev=f["evidence"], lt=norm(f["local_terms"]))

from PIL import Image as _PIL
def aspect(iid):
    """height / width of the thumbnail, for the home-page masonry"""
    try:
        with _PIL.open(os.path.join(ROOT, "images", "_thumbs", iid + ".jpg")) as t:
            return round(t.height / t.width, 3)
    except OSError:
        return 1.25

def img_out(im):
    return dict(a=aspect(im["image_id"]), id=im["image_id"], f=im["file"], ti=norm(im["title"]), d=norm(im["description"]), c=norm(im["caption_verbatim"]),
                pl=norm(im["place"]) or norm(im["region"]), ty=im["image_type"], s=im["source_id"], p=im["page"],
                r=norm(im["rights_note"]), gb=is_gb(im))

imgs_by_id = {im["image_id"]: im for im in images}
used_imgs, used_facts, out_types = {}, {}, []
for t in T:
    fl = [facts[i] for i in t.get("fx", []) if i in facts]
    missing = [i for i in t.get("fx", []) if i not in facts]
    if missing:
        print("missing fact ids", t["id"], missing)
    if t.get("fr"):
        rx = re.compile(t["fr"], re.I)
        extra = [f for f in facts.values() if f not in fl and rx.search(f["statement"] if t.get("fonly") else f["statement"] + " " + f["local_terms"] + " " + f["building_system"] + " " + f["topic"])]
        extra.sort(key=lambda f: (f["scope"][:1], f["evidence"] != "published"))
        fl += extra[: max(0, 9 - len(fl))]
    il = [imgs_by_id[i] for i in t.get("ix", []) if i in imgs_by_id]
    rx = re.compile(t["ir"], re.I)
    gbonly = t.get("gb", True)
    pool = [im for im in images if im not in il and rx.search(im["title"] + " " + im["description"] + " " + im["caption_verbatim"] + " " + im["structural_system"])]
    if gbonly:
        pool = [im for im in pool if is_gb(im)]
    pool.sort(key=lambda im: (not is_gb(im), im["image_type"] in ("chart", "map"), im["review_confidence"] != "high"))
    il += pool[: max(0, 16 - len(il))]
    cv = COVER.get(t["id"])
    if cv and cv != "draw" and cv in imgs_by_id:
        il = [imgs_by_id[cv]] + [im for im in il if im["image_id"] != cv]
    cover = None if cv == "draw" or not il else il[0]["image_id"]
    for f in fl: used_facts[f["id"]] = fact_out(f)
    for im in il: used_imgs[im["image_id"]] = img_out(im)
    out_types.append(dict(id=t["id"], cat=t["cat"], name=t["name"], local=t["local"], region=t["region"], period=t["period"],
                          mat=t["mat"], draw=t["draw"], cover=cover, facts=[f["id"] for f in fl], imgs=[im["image_id"] for im in il]))
    print(f'{t["id"]:28s} facts {len(fl):2d}  imgs {len(il):2d}')

used_src = sorted({f["s"] for f in used_facts.values()} | {i["s"] for i in used_imgs.values()})
src_out = {s: dict(t=sources[s]["title"], a=sources[s].get("author_or_body", ""), y=sources[s].get("year", ""),
                   v=sources[s].get("publisher_or_venue", ""), d=sources[s].get("doi_isbn", ""), f=sources[s].get("file", ""))
           for s in used_src if s in sources}
data = dict(cats=[dict(id=a, name=b) for a, b in CATS], types=out_types, facts=used_facts, imgs=used_imgs, sources=src_out,
            imgRoot="GB_building_database/", thumbRoot="GB_building_database/images/_thumbs/")
with open(OUT, "w", encoding="utf-8") as fh:
    fh.write("/* generated by GB_building_database/scripts/build_structure_explorer.py */\nwindow.SX_DATA = ")
    json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
    fh.write(";\n")
print("types", len(out_types), "facts", len(used_facts), "images", len(used_imgs), "->", OUT)
