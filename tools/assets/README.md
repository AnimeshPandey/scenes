# Scenes 3D Asset Pipeline Playbook

This folder contains the self-contained processing scripts and prompt catalog used to turn untouched generated source plates (`raw-assets/`) into validated, WebP-compressed runtime textures, sprite atlases, OpenGL/Three.js UV maps (`assets/3d/`), and Steamworks / Workshop store capsules (`store-art/`).

Any future contributor or agent can re-pack existing waves or add new birds, fish, cats, rooms, seasonal drops, or whole-scene art styles with Python 3 + Pillow (`pip install pillow`).

## Folder Separation (Why `raw-assets/`, `tools/`, and `store-art/` sit outside `assets/`)

`scripts/package.sh` copies `assets LICENSE ART-LICENSE` into Wallpaper Engine and Lively zip builds. Keeping raw originals in `raw-assets/`, scripts in `tools/assets/`, and store capsules in `store-art/` ensures **zero raw JPEGs or build tools ever bloat web or wallpaper downloads**.

## Core Art & Chroma-Key Rules

1. **Style anchor:** Pass `raw-assets/wave1/style-anchor.jpg` as a reference image for all gouache sprite sheets (birds, plants, critters, seasonal props). For pure seamless surface textures (`tx-*`, `cat-*-fur`), reference an existing seamless texture of the same material (e.g., `raw-assets/wave1/tx-floor.jpg`, `tx-stone.jpg`, `cat-fur.jpg`) rather than `style-anchor.jpg` so floating flowers or birds never bleed onto a flat tile.
2. **Alternate full-scene art styles:** Use `raw-assets/wave5-9/style-anchor-woodblock.jpg` (Japanese *shin-hanga* woodblock) or `raw-assets/wave5-9/style-anchor-papercut.jpg` (layered *kirigami* cardstock) when generating future full alternate-style packs.
3. **Chroma-key backdrop choice:**
   - Default subjects (greens, browns, blues, whites, blacks): flat `#FF00FF` magenta.
   - Pink, crimson, red, orange, or rust subjects (cardinals, robins, goldfinches, hoopoes, barbets, Diwali, spring, autumn, flower pots): flat `#00FFFF` cyan.
   - Multi-hued pink + blue + teal subjects (coral reef): flat `#00FF00` lime green.
4. **Top-down strictness:** Every 3D sprite part (birds, critters, frogs, turtles, plants, stones) must be seen strictly from 90° directly above (`no cast shadows`, `no outlines`, `no text`).
5. **Bird parts sheet layout:** Left half = whole perched bird (head top, tail bottom, no legs/perch); top right = right wing spread (shoulder left, tip right); bottom right = fanned tail (base top). Always verify all three parts match the same species/sex (watch dimorphic females so male plumage never leaks into the wing/tail).
6. **Fish skin swatches:** Two flat edge-to-edge rectangular scale patterns stacked vertically on solid cyan or magenta — strictly no fish silhouette, eyes, or fins.
7. **Store key art:** Always generate text-free illustrations so titles and localized copy overlay cleanly at native resolution.

## Commands

```bash
# Re-pack Waves 1–4 from raw-assets/wave1/ and raw-assets/wave2-4/ into assets/3d/
python3 tools/assets/pack_waves1_4.py

# Re-pack Waves 5–9 from raw-assets/wave5-9/ into assets/3d/ and store-art/
python3 tools/assets/pack_waves5_9.py

# Re-pack Waves 10–13 (motion/FX, global/nocturnal wildlife, companions, Zen room, toys & UI)
python3 tools/assets/pack_waves10_13.py

# Validate every WebP header, dimensions, alpha channel, size budget, UV rect, pack union, and motion-rig physics invariants
node test/check.js

# Visually inspect biological animations live in any local static server
python3 -m http.server 8000  # open http://localhost:8000/tools/motion-preview.html

# Build a file://-safe data-URI bundle for Wallpaper Engine / Lively
node scripts/build-3d-data-uris.mjs --pack=wave1 build/scenes-3d-assets.js
node scripts/build-3d-data-uris.mjs --pack=wave1,wave2a,wave2b,wave2c build/scenes-3d-assets.js
node scripts/build-3d-data-uris.mjs build/scenes-3d-assets.js
```

## Extending With a New Wave

1. Add the new raw untouched `.jpg`/`.png` files under `raw-assets/wave<N>/`.
2. Add their prompt spec to `tools/assets/prompts-catalog.json` for reproducibility.
3. Process using `tools/assets/pipeline.py` (`make_seamless`, `adaptive_chroma_key_rgba`, `pack_bird_sheet`, `pack_shelf`, `save_webp_under_budget`).
4. Visually inspect the generated split light/dark checkerboard QA contact sheet (`build_qa_sheet`) before committing.
5. Register new files and packs in `assets/3d/manifest.json` and update assertions in `test/check.js`, then run `node test/check.js`.
