# 3D Asset Ledger & Loading Guide (Waves 1–13)

Staged on 2026-12-29 for the Three.js diorama engine (`assets/3d/`), biological motion engine (`assets/3d/motion-rig.js`), Steam/Workshop store art (`store-art/`), raw source archive (`raw-assets/`), and reproducible Python/Pillow processing pipeline (`tools/assets/`).

## Master Index & Lazy-Loading Packs

Start from `assets/3d/manifest.json`. All textures and atlases use `THREE.SRGBColorSpace`:
- **Tileable surfaces** (`manifest.textures.*`, 22 total): `RepeatWrapping` on `wrapS` and `wrapT`, 4-way toroidal seam-blended (including `fx-water-caustics.webp` for `AdditiveBlending` dual-layer sunlight refraction and `fx-night-sky.webp` for midnight starry water reflections).
- **Sprite atlases** (`manifest.atlases.*`, 19 JSON maps): `ClampToEdgeWrapping`, `alphaTest: 0.45` (or `transparent: true` for translucent fins, ripples, splashes, mist, blooms, foam, and jellyfish). Every sprite entry carries pixel rects (`x`, `y`, `w`, `h`) AND OpenGL/Three.js UV bounds (`u0`, `v0`, `u1`, `v1`, `flipY = true`), plus `anchor` or `pivot`.
- **Selective wave / room / motion packs** (`manifest.packs.*`, 19 packs covering **92 unique WebPs**): boot with `wave1` (~747 KB) + `motion-fx` (~453 KB), then lazy-load seasonal drops (`wave2b`), regional birds (`wave2a`, `wave2c`, `wave3`, `wave4`, `wave5a`, `wave11-global-night`), extra fish/critters/companions (`wave5b`, `wave5c`, `wave12-fish-companions`), alternate rooms (`room-river`, `room-mountain`, `room-reef`, `room-zen`), wildlife-gardening (`planting`), interactive toys & painted HUD (`toys-ui`), or shader theme papers (`themes`).

## Biological Motion Engine & Live Preview

- **`assets/3d/motion-rig.js`:** Classic UMD/IIFE script (compatible with `file://` Wallpaper Engine, browser `<script src>`, and Node tests) implementing `KoiSpineSolver` (arc-length spine chain + subcarangiform traveling wave + burst-and-glide + pectoral/caudal fin kinematics), `BirdMotionRig` (flap-bounding, turn banking, landing flare, ground shadow parallax, saccadic head glances, parabolic hops, hover blur), `CompanionRig` (asymmetric breathing, 6-segment tail chain, directional ear twitch, paw strike), `CritterMotionRig` (dragonfly, butterfly, frog, turtle, jellyfish), `BotanicalWindField` (coherent traveling gusts + spring lily pads), and `WaterCausticStepper`.
- **`tools/motion-preview.html`:** Standalone browser testbench loading the real `assets/3d/*.webp` atlases + `motion-rig.js` for live interactive animation verification.

## Wallpaper `file://` Builds

```bash
# Lightweight Wave 1 build (17 WebPs)
node scripts/build-3d-data-uris.mjs --pack=wave1 build/scenes-3d-assets.js

# Wave 1 + Motion/FX pack (22 WebPs)
node scripts/build-3d-data-uris.mjs --pack=wave1,motion-fx build/scenes-3d-assets.js

# Full Waves 1–13 runtime bundle (92 WebPs, 19 JSON atlases)
node scripts/build-3d-data-uris.mjs build/scenes-3d-assets.js
```

## Pack Summary (92 Runtime WebPs + 19 JSON Atlases)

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
| `room-zen` | 3 WebPs (~240 KB) | Room 5 (Japanese Zen Courtyard): `tx-zen-gravel.webp`, `tx-tatami-wood.webp`, `room-zen-atlas.webp` (tsukubai, toro lantern, moss mounds, red maple, matcha bowl) |
| `planting` | 2 WebPs (~184 KB) | Wildlife-gardening mechanic: `tx-soil-bed.webp` + `planting-atlas.webp` (29 sprites) |
| `themes` | 4 WebPs (~74 KB) | Whole-scene shader paper textures: `tx-theme-{woodblock,linen,blueprint,papercut}.webp` |
| `motion-fx` | 5 WebPs (~453 KB) | `motion-fins-atlas.webp` (12 translucent fish fins in 4 palettes + 4 soft ground shadows + dragonfly wings + frog legs + jellyfish tentacles), `motion-cat-parts.webp` (5 paws + 5 furry tails), `motion-fx-atlas.webp` (water ripples, splashes, wake arcs, mist, firefly glow), `fx-water-caustics.webp`, `fx-night-sky.webp` |
| `wave11-global-night` | 7 WebPs (~224 KB) | 6 birds: Spotted Owlet (`owl`, nocturnal), `kookaburra`, `fairywren`, `cockatoo`, `rosella`, `toucanet` (**36 total species**) + `critters-nocturnal-atlas.webp` (firefly, Luna moth, garden moth, snail, water strider, gecko) |
| `wave12-fish-companions` | 6 WebPs (~311 KB) | `fish-exotic-atlas.webp` (6 skins: Royal Betta, Calico Shubunkin, Mandarinfish, Yellow Tang, Moorish Idol, Regal Angelfish -> **22 total fish**) + 4 more companions (`tortoiseshell`, `ragdoll`, `shiba-inu`, `red-panda` -> **9 total companions**) |
| `toys-ui` | 2 WebPs (~125 KB) | `toys-atlas.webp` (10 interactive cozy pond/desk toys) + `ui-icons-atlas.webp` (16 hand-painted gouache field-guide HUD icons) |

## Out-of-Bundle Directories (Excluded from `scripts/package.sh`)

- **`store-art/` (7 text-free files + `store-manifest.json`):** Steam Header, Main, Small, Library Hero, Vertical Library, Store Page BG, and Workshop Preview.
- **`raw-assets/` (121 untouched source JPEGs):** `wave1/` (27), `wave2-4/` (24), `wave5-9/` (42), `wave10-13/` (28).
- **`tools/assets/` & `tools/motion-preview.html`:** Pure Python 3 + Pillow pipeline (`pipeline.py`, `pack_waves1_4.py`, `pack_waves5_9.py`, `pack_waves10_13.py`, `prompts-catalog.json`, `README.md`) + live motion testbench.
