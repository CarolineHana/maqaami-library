# Maqaami Library

An archive of the ways houses are built in Gilgit-Baltistan, from roofs and ceilings to walls and foundations.
Each structure has a page with its local names, materials, archive images, recorded facts and an
architectural memory diagram that shows, step by step, how it is built.

**Site:** https://carolinehana.github.io/maqaami-library/

## What's here

```
index.html                     the Library (English and Urdu)
dive.html                      prototype: the archive photographs floating in an open field (mouse or hand gestures)
studio.html                    prototype: a design collaborator that proposes concept directions from the Library's sources It opens on a guided walkthrough (six questions, three directions, 3D model); the full studio is one click away (or studio.html#full). Its final step, Model, generates a 3D concept model of the chosen direction (studio-model.js, three.js viewer) with OBJ/MTL and DXF downloads.
material-explorer-v2-data.js   structures, facts, sources and image index used by the page
memory-diagrams/
  engine.js                    draws the massing diagrams and their animation
  recipes.js                   one build-sequence recipe per structure
GB_building_database/
  scripts/                     the Python that builds the database and the data bundle
  metadata/  data/  sources/   image records, recorded facts and the source list
  images/                      only the images the Library shows are published here
```

## Rebuilding the data

```
python3 GB_building_database/scripts/build_structure_explorer.py   # writes material-explorer-v2-data.js
python3 GB_building_database/scripts/publish_image_list.py         # updates which images are published (.gitignore)
```

The source PDFs, archive zips and full image set stay offline; the build scripts take their paths as arguments.

## Images

Archive images are cropped from the publications and archives listed on each structure's page and in
`GB_building_database/sources/sources.csv`. Rights remain with their owners.
