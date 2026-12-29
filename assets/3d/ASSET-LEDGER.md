# 3D Asset Ledger & Loading Guide (Waves 1–19)

Staged on 2026-12-29 for the Three.js diorama engine (`assets/3d/`), biological motion & weather engine (`assets/3d/motion-rig.js`), live botanical Field Guide UI (`index.html`, `assets/site.css`, `assets/garden.js`, `assets/icons/`), Steam/Workshop store capsules + 10-room screenshot gallery (`store-art/`), raw source archive (`raw-assets/`), and reproducible Python/Pillow processing pipeline (`tools/assets/`).

## Master Index & Lazy-Loading Packs

Start from `assets/3d/manifest.json` (v6). All textures and atlases use `THREE.SRGBColorSpace` except `fx-water-normal.webp` which uses linear `THREE.NoColorSpace`:
- **Tileable surfaces** (`manifest.textures.*`, **29 total**): `RepeatWrapping` on `wrapS` and `wrapT`, 4-way toroidal seam-blended across all 10 rooms, 4 shader theme papers, soil bed, additive water caustics, starry night sky, OpenGL tangent-space water normal map (`fx-water-normal.webp`), and multiply-blend dappled canopy shadow gobo (`fx-canopy-gobo.webp`).
- **Sprite atlases** (`manifest.atlases.*`, **31 JSON maps**): `ClampToEdgeWrapping`, `alphaTest: 0.45` (or `transparent: true` for translucent fins, ripples, splashes, weather particles, bird plunge/hover action FX, bubbles, mist, blooms, foam, and jellyfish). Every sprite entry carries pixel rects (`x`, `y`, `w`, `h`) AND OpenGL/Three.js UV bounds (`u0`, `v0`, `u1`, `v1`, `flipY = true`).
- **Selective wave / room / motion packs** (`manifest.packs.*`, **28 packs covering 126 unique WebPs**): boot with `wave1` (~747 KB) + `motion-fx` (~625 KB), then lazy-load seasonal drops (`wave2b`), global regional birds (`wave2a`, `wave2c`, `wave3`, `wave4`, `wave5a`, `wave11-global-night`, `wave14-global-birds`, `wave18-flagship-birds`), Field Guide portraits & collector badges (`wave17-fieldguide-badges`), extra fish/critters/companions (`wave5b`, `wave5c`, `wave12-fish-companions`, `wave15-companions`), alternate diorama rooms (`room-river`, `room-mountain`, `room-reef`, `room-zen`, `room-tidepool`, `room-terrarium`, `room-biolum`, `room-haveli`, `room-conservatory`), wildlife-gardening (`planting`), interactive toys & painted HUD (`toys-ui`), or shader theme papers (`themes`).

## Biological Motion & Weather Engine + Live 10-Room Studio

- **`assets/3d/motion-rig.js`:** Classic UMD/IIFE script (compatible with `file://` Wallpaper Engine, browser `<script src>`, and Node tests) implementing **8 biological kinematics & physics solvers**:
  1. `KoiSpineSolver` (arc-length spine chain + subcarangiform traveling wave + burst-and-glide + pectoral/caudal fin kinematics)
  2. `BirdMotionRig` (flap-bounding, turn banking, landing flare, ground shadow parallax, saccadic head glances, parabolic hops, hover blur)
  3. `CompanionRig` (asymmetric breathing, 6-segment tail chain, directional ear twitch, paw strike)
  4. `CritterMotionRig` (dragonfly, butterfly, frog, turtle, jellyfish)
  5. `BotanicalWindField` (coherent traveling gusts + spring lily pads)
  6. `WaterCausticStepper` (dual-layer counter-scrolling sunlight refraction)
  7. `WeatherParticleSystem` (`rain` with surface ripple impact events, `snow`, `petals`, `autumn`, `bubbles`)
  8. `AnemonePulseRig` (organic tidal swell breathing & twist for Coral Reef, Tidepool & Bioluminescent sea flora)
- **`tools/motion-preview.html`:** Standalone interactive 10-room live studio loading the real `assets/3d/*.webp` atlases + `motion-rig.js` with live Room (1–10), Weather, Theme Paper, Companion, and Canopy Gobo toggles + collapsible floating HUD (`H`).

## Wallpaper `file://` Builds

```bash
# Lightweight Wave 1 build (17 WebPs)
node scripts/build-3d-data-uris.mjs --pack=wave1 build/scenes-3d-assets.js

# Wave 1 + Motion/Weather FX pack (26 WebPs)
node scripts/build-3d-data-uris.mjs --pack=wave1,motion-fx build/scenes-3d-assets.js

# Full Waves 1–19 runtime bundle (126 WebPs, 31 JSON atlases)
node scripts/build-3d-data-uris.mjs build/scenes-3d-assets.js
```

## Pack Summary (126 Runtime WebPs + 31 JSON Atlases Across 28 Packs)

| Pack | Files | Highlights |
|---|---|---|
| `wave1` | 17 WebPs (~747 KB) | 7 seamless pond/garden textures, `plants-atlas.webp` (58 sprites), `koi-atlas.webp` (8 skins), 6 Indian male/neutral birds, ginger tabby cat fur + 3 expressions |
| `wave2a` | 4 WebPs (~106 KB) | Indian female dimorphs: `bird-{sparrow,parakeet,robin,sunbird}-f.webp` |
| `wave2b` | 6 WebPs (~242 KB) | 6 independent 512px seasonal atlases (`monsoon`, `diwali`, `winter`, `spring`, `autumn`, `snow` — 91 sprites) |
| `wave2c` | 2 WebPs (~54 KB) | Seasonal Indian migrants: `bird-cuckoo.webp` (monsoon), `bird-wagtail.webp` (winter) |
| `wave3` | 6 WebPs (~164 KB) | US garden birds: `cardinal`, `bluejay`, `american-robin`, `chickadee`, `american-goldfinch`, `hummingbird` |
| `wave4` | 6 WebPs (~165 KB) | UK garden birds: `european-robin`, `bluetit`, `blackbird`, `european-goldfinch`, `woodpigeon`, `wren` |
| `wave5a` | 6 WebPs (~161 KB) | East Asian, River & Rare birds: `kingfisher`, `white-eye`, `japanese-tit`, `azure-magpie`, `hoopoe`, `barbet` |
| `wave5b` | 2 WebPs (~173 KB) | `fish-extra-atlas.webp` (8 dorsal skins) + `critters-atlas.webp` (3 dragonflies, 2 butterflies, frog, turtle) |
| `wave5c` | 5 WebPs (~161 KB) | 4 alternate cat coats (`calico`, `tuxedo`, `siamese`, `grey-tabby`) + `cat-alt-faces.webp` |
| `room-river` | 3 WebPs (~200 KB) | Room 2 (Mountain Stream): `tx-river-bed.webp`, `tx-river-slate.webp`, `room-river-atlas.webp` |
| `room-mountain` | 4 WebPs (~290 KB) | Room 3 (Alpine Lake): `tx-lake-bed.webp`, `tx-granite.webp`, `tx-aurora-sky.webp`, `room-mountain-atlas.webp` |
| `room-reef` | 2 WebPs (~270 KB) | Room 4 (Coral Reef): `tx-reef-sand.webp`, `room-reef-atlas.webp` (38 corals/kelp/shells/4 jellyfish) |
| `room-zen` | 3 WebPs (~240 KB) | Room 5 (Japanese Zen Courtyard): `tx-zen-gravel.webp`, `tx-tatami-wood.webp`, `room-zen-atlas.webp` |
| `room-tidepool` | 3 WebPs (~276 KB) | Room 6 (Coastal Tidepool): `tx-tidepool-rock.webp`, `room-tidepool-atlas.webp` (13 sprites), `fish-tidepool-atlas.webp` (2 skins) |
| `room-terrarium` | 2 WebPs (~273 KB) | Room 7 (Rainforest Cloud-Forest Terrarium): `tx-terrarium-moss.webp`, `room-terrarium-atlas.webp` (9 sprites) |
| `room-biolum` | 2 WebPs (~201 KB) | Room 8 (Bioluminescent Midnight Lagoon): `tx-biolum-sand.webp`, `room-biolum-atlas.webp` (6 glowing sprites) |
| `room-haveli` | 3 WebPs (~275 KB) | Room 9 (Monsoon Indian Haveli Stepwell): `tx-haveli-stone.webp`, `room-haveli-atlas.webp` (brass urli, kulhad chai, jali block, lota, peacock feather, pipal leaf, lanterns), `fish-courtyard-atlas.webp` (Platinum Butterfly Koi + Calico Red-Cap Oranda -> **26 total fish**) |
| `room-conservatory` | 2 WebPs (~241 KB) | Room 10 (Victorian Botanical Conservatory): `tx-conservatory-tile.webp`, `room-conservatory-atlas.webp` (potted kumquat, ivy, cloche, brass compass, iron scrollwork, misting bottles) |
| `planting` | 2 WebPs (~184 KB) | Wildlife-gardening mechanic: `tx-soil-bed.webp` + `planting-atlas.webp` (29 sprites) |
| `themes` | 4 WebPs (~74 KB) | Whole-scene shader paper textures: `tx-theme-{woodblock,linen,blueprint,papercut}.webp` |
| `motion-fx` | 9 WebPs (~625 KB) | `motion-fins-atlas.webp`, `motion-cat-parts.webp`, `motion-fx-atlas.webp`, `motion-weather-atlas.webp`, `motion-bird-actions-atlas.webp` (kingfisher plunge, bathing spray, koi pellets, bubbles, hovering hummingbird/sunbird, sleeping songbird, wake), `fx-water-caustics.webp`, `fx-night-sky.webp`, `fx-water-normal.webp` (OpenGL tangent normal map), `fx-canopy-gobo.webp` (dappled overhead canopy shadow) |
| `wave11-global-night` | 7 WebPs (~224 KB) | 6 birds (`owl`, `kookaburra`, `fairywren`, `cockatoo`, `rosella`, `toucanet`) + `critters-nocturnal-atlas.webp` |
| `wave12-fish-companions` | 6 WebPs (~311 KB) | `fish-exotic-atlas.webp` (6 skins) + 4 companions (`tortoiseshell`, `ragdoll`, `shiba-inu`, `red-panda`) |
| `wave14-global-birds` | 6 WebPs (~166 KB) | 6 iconic global birds (`lilac-roller`, `bee-eater`, `quetzal`, `macaw`, `puffin`, `crane`) |
| `wave15-companions` | 3 WebPs (~110 KB) | 4 more curled companions (`river-otter`, `red-fox`, `golden-corgi`, `snow-persian` -> **13 total companions**) |
| `wave17-fieldguide-badges` | 3 WebPs (~267 KB) | 18 side-profile natural-history Field Guide bird portraits (`portraits-birds-india-atlas.webp` + `portraits-birds-global-atlas.webp`, wired live into `assets/garden.js`) + 16 painted circular enamel collector achievement badges (`badges-achievements-atlas.webp`) |
| `wave18-flagship-birds` | 6 WebPs (~172 KB) | 6 final global flagship birds (`peacock`, `flamingo`, `swallow`, `mandarin-duck`, `snowy-owl`, `oriole` -> **48 total bird species**) |
| `toys-ui` | 2 WebPs (~125 KB) | `toys-atlas.webp` (10 cozy desk/pond toys) + `ui-icons-atlas.webp` (16 gouache HUD icons) |

## App Branding & Out-of-Bundle Directories

- **`assets/icons/` (5 PNGs) + `og.jpg` (1200×630):** Full PWA/Apple-touch/favicon icon set (`icon-512.png`, `icon-192.png`, `apple-touch-icon.png`, `favicon-64.png`, `favicon-32.png`) and fresh social Open Graph preview card.
- **`store-art/` (18 text-free files + `store-manifest.json`, excluded from `scripts/package.sh`):** 7 Steam/Workshop capsules + 1 Steam Client 256×256 icon + 10 Full-HD 1920×1080 biome showcase screenshots covering every diorama room (`steam-screenshot-1-pond` through `steam-screenshot-10-conservatory`).
- **`raw-assets/` (168 untouched source JPEGs, excluded from `scripts/package.sh`):** `wave1/` (27), `wave2-4/` (24), `wave5-9/` (42), `wave10-13/` (28), `wave14-16/` (26), `wave17-19/` (21).
- **`tools/assets/` & `tools/motion-preview.html`:** Pure Python 3 + Pillow pipeline (`pipeline.py`, `pack_waves1_4.py`, `pack_waves5_9.py`, `pack_waves10_13.py`, `pack_waves14_16.py`, `pack_waves17_19.py`, `prompts-catalog.json`, `README.md`) + live 10-room motion studio.
