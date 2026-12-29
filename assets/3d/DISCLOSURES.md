# 3D Room Art Disclosures (Ready for 3D Cutover)

Use these strings when switching the live `scenes` room from the 2D traced-plate build to the Three.js diorama backed by `assets/3d/`. Keep the live `README.md`, `ART-LICENSE`, and `index.html` accurate to whichever renderer is currently live.

## `README.md` (Art & Credits section)

The pond garden's surfaces, plants, koi skins, birds and cat are rendered from AI-generated painted textures and sprite sheets, cut out and packed into WebP atlases by script and lit in Three.js. The six Indian garden birds follow real-species morphology and plumage references; no public-domain plate is traced or bundled in the 3D build.

## `ART-LICENSE`

All code in this repository is MIT-licensed (see `LICENSE`). The painted textures, sprite sheets, and atlases under `assets/3d/` were AI-generated, cleaned, seam-blended, and packed by the repository author for this scene. The arrangement, shader grading, animation, and finished room composition are reserved by the author.

## `index.html` (drawer colophon line)

Painted surfaces, plants, koi, birds and the cat come from AI-generated artwork, lit in real time; the water, day cycle and flock behaviour are code.

## Wallpaper Engine (`wallpaper/wallpaper-engine/project.json`) & Lively (`wallpaper/lively/LivelyInfo.json`)

Add to the description field when packaging the 3D build:

Painted textures and sprites are AI-generated; water, lighting and visits run in real time.
