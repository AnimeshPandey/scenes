# Scenes 3D Asset Pipeline Playbook

This folder contains the self-contained processing scripts and prompt catalog used to turn untouched generated source plates (`raw-assets/`) into validated, WebP-compressed runtime textures, sprite atlases, OpenGL/Three.js UV maps (`assets/3d/`), and Steamworks / Workshop store capsules & 1920×1080 biome screenshots (`store-art/`).

Any future contributor or agent can re-pack existing waves or add new birds, fish, companions, rooms, seasonal drops, or whole-scene art styles with Python 3 + Pillow (`pip install pillow`).

## Folder Separation (Why `raw-assets/`, `tools/`, and `store-art/` sit outside `assets/`)

`scripts/package.sh` copies `assets LICENSE ART-LICENSE` into Wallpaper Engine and Lively zip builds. Keeping raw originals in `raw-assets/`, scripts in `tools/assets/`, and store art in `store-art/` ensures **zero raw JPEGs or build tools ever bloat web or wallpaper downloads**.

## Core Art & Chroma-Key Rules

1. **Style anchor:** Pass `raw-assets/wave1/style-anchor.jpg` as a reference image for all gouache sprite sheets (birds, plants, critters, seasonal props). For pure seamless surface textures (`tx-*`, `cat-*-fur`, `pet-*-fur`), reference an existing seamless texture of the same material (e.g., `raw-assets/wave1/tx-floor.jpg`, `tx-stone.jpg`, `cat-fur.jpg`) rather than `style-anchor.jpg` so floating flowers or birds never bleed onto a flat tile.
2. **Alternate full-scene art styles (6 complete anchors archived in `raw-assets/`):**
   - Gouache plate (`raw-assets/wave1/style-anchor.jpg`)
   - Japanese *shin-hanga* Woodblock (`raw-assets/wave5-9/style-anchor-woodblock.jpg`)
   - Layered *kirigami* Papercut (`raw-assets/wave5-9/style-anchor-papercut.jpg`)
   - Moonlit Night Mode (`raw-assets/wave10-13/style-anchor-night.jpg`)
   - Cyanotype Architectural Blueprint (`raw-assets/wave14-16/style-anchor-blueprint.jpg`)
   - Silk Embroidery on Woven Linen (`raw-assets/wave14-16/style-anchor-linen.jpg`)
3. **Chroma-key backdrop choice:**
   - Default subjects (greens, browns, blues, whites, blacks): flat `#FF00FF` magenta.
   - Pink, crimson, red, orange, or rust subjects (cardinals, robins, goldfinches, hoopoes, barbets, bee-eaters, puffins, cranes, weather particles, Diwali, spring, autumn, flower pots): flat `#00FFFF` cyan.
   - Multi-hued pink + blue + teal subjects (coral reef): flat `#00FF00` lime green.
4. **Top-down strictness:** Every 3D sprite part (birds, critters, frogs, turtles, plants, stones) must be seen strictly from 90° directly above (`no cast shadows`, `no outlines`, `no text`).
5. **Bird parts sheet layout:** Left half = whole perched bird (head top, tail bottom, no legs/perch); top right = right wing spread (shoulder left, tip right); bottom right = fanned tail (base top). Always verify all three parts match the same species/sex (watch dimorphic females so male plumage never leaks into the wing/tail).
6. **Fish skin swatches:** Two flat edge-to-edge rectangular scale patterns stacked vertically on solid cyan or magenta — strictly no fish silhouette, eyes, or fins.
7. **Store key art & screenshots:** Always generate text-free illustrations so titles and localized copy overlay cleanly at native resolution.

## Commands

```bash
# Re-pack Waves 1–4 from raw-assets/wave1/ and raw-assets/wave2-4/ into assets/3d/
python3 tools/assets/pack_waves1_4.py

# Re-pack Waves 5–9 from raw-assets/wave5-9/ into assets/3d/ and store-art/
python3 tools/assets/pack_waves5_9.py

# Re-pack Waves 10–13 (motion/FX, global/nocturnal wildlife, companions, Zen room, toys & UI)
python3 tools/assets/pack_waves10_13.py

# Re-pack Waves 14–16 (6 global birds, Rooms 6–8 Tidepool/Terrarium/Bioluminescent, weather atlas, 4 companions, 8 Steam screenshots)
python3 tools/assets/pack_waves14_16.py

# Re-pack Waves 17–19 (18 Field Guide bird portraits, 16 achievement badges, app/PWA/Steam icons, og.jpg, water normal + canopy gobo, bird actions FX, 6 final flagship birds -> 48 species, 2 courtyard fish -> 26 fish, Rooms 9–10 Haveli & Conservatory + screenshots)
python3 tools/assets/pack_waves17_19.py

# Validate every WebP header, dimensions, alpha channel, size budget, UV rect, pack union, icons, store art, and all 8 motion-rig physics solvers
node test/check.js

# Visually inspect all 10 rooms, canopy gobo, weather modes, theme papers & biological animations live
python3 -m http.server 8000  # open http://localhost:8000/tools/motion-preview.html

# Build a file://-safe data-URI bundle for Wallpaper Engine / Lively
node scripts/build-3d-data-uris.mjs --pack=wave1 build/scenes-3d-assets.js
node scripts/build-3d-data-uris.mjs --pack=wave1,motion-fx build/scenes-3d-assets.js
node scripts/build-3d-data-uris.mjs build/scenes-3d-assets.js
```

## Extending With a New Wave

1. Add the new raw untouched `.jpg`/`.png` files under `raw-assets/wave<N>/`.
2. Add their prompt spec to `tools/assets/prompts-catalog.json` for reproducibility.
3. Process using `tools/assets/pipeline.py` (`make_seamless`, `adaptive_chroma_key_rgba`, `pack_bird_sheet`, `pack_shelf`, `save_webp_under_budget`).
4. Visually inspect the generated split light/dark checkerboard QA contact sheet (`build_qa_sheet`) before committing.
5. Register new files and packs in `assets/3d/manifest.json` and update assertions in `test/check.js`, then run `node test/check.js`.
