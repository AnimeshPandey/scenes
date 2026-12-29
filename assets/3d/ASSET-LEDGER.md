# 3D Asset Ledger & Loading Guide (Waves 1–9)

Staged on 2026-12-29 for the Three.js diorama engine (`assets/3d/`), Steam/Workshop store art (`store-art/`), raw source archive (`raw-assets/`), and reproducible Python/Pillow processing pipeline (`tools/assets/`).

## Master Index & Lazy-Loading Packs

Start from `assets/3d/manifest.json`. All textures and atlases use `THREE.SRGBColorSpace`:
- **Tileable surfaces** (`manifest.textures.*`, 18 total): `RepeatWrapping` on `wrapS` and `wrapT`, 4-way toroidal seam-blended.
- **Sprite atlases** (`manifest.atlases.*`, 11 JSON maps): `ClampToEdgeWrapping`, `alphaTest: 0.45` (or `transparent: true` for translucent blooms, foam, and jellyfish). Every sprite entry carries pixel rects (`x`, `y`, `w`, `h`) AND OpenGL/Three.js UV bounds (`u0`, `v0`, `u1`, `v1`, `flipY = true`), plus `anchor` or `pivot`.
- **Selective wave / room / theme packs** (`manifest.packs.*`, 14 packs covering 69 unique WebPs): boot with `wave1` (~747 KB), then lazy-load seasonal drops (`wave2b`), regional birds (`wave2a`, `wave2c`, `wave3`, `wave4`, `wave5a`), extra fish/critters/cats (`wave5b`, `wave5c`), alternate rooms (`room-river`, `room-mountain`, `room-reef`), wildlife-gardening (`planting`), or shader theme papers (`themes`).

## Wallpaper `file://` Builds

```bash
# Lightweight Wave 1 build (17 WebPs)
node scripts/build-3d-data-uris.mjs --pack=wave1 build/scenes-3d-assets.js

# Custom pack combination
node scripts/build-3d-data-uris.mjs --pack=wave1,wave2a,wave2b,wave2c,wave5b build/scenes-3d-assets.js

# Full Waves 1–9 runtime bundle (69 WebPs, 11 JSON atlases)
node scripts/build-3d-data-uris.mjs build/scenes-3d-assets.js
```

## Pack Summary (69 Runtime WebPs + 11 JSON Atlases)

| Pack | Files | Highlights |
|---|---|---|
| `wave1` | 17 WebPs (~747 KB) | 7 seamless pond/garden textures, `plants-atlas.webp` (58 sprites), `koi-atlas.webp` (8 skins), 6 Indian male/neutral birds, ginger tabby cat fur + 3 expressions |
| `wave2a` | 4 WebPs (~106 KB) | Indian female dimorphs: `bird-{sparrow,parakeet,robin,sunbird}-f.webp` (`pairedWith` linked) |
| `wave2b` | 6 WebPs (~242 KB) | 6 independent 512px seasonal atlases (`monsoon`, `diwali`, `winter`, `spring`, `autumn`, `snow` — 91 sprites in `seasons-atlas.json`) |
| `wave2c` | 2 WebPs (~54 KB) | Seasonal Indian migrants: `bird-cuckoo.webp` (monsoon), `bird-wagtail.webp` (winter) |
| `wave3` | 6 WebPs (~164 KB) | US garden birds: `cardinal`, `bluejay`, `american-robin`, `chickadee`, `american-goldfinch`, `hummingbird` |
| `wave4` | 6 WebPs (~165 KB) | UK garden birds: `european-robin`, `bluetit`, `blackbird`, `european-goldfinch`, `woodpigeon`, `wren` |
| `wave5a` | 6 WebPs (~161 KB) | East Asian, River & Rare birds: `kingfisher`, `white-eye`, `japanese-tit`, `azure-magpie`, `hoopoe`, `barbet` (**30 total birds** in `birds-atlas.json`) |
| `wave5b` | 2 WebPs (~173 KB) | `fish-extra-atlas.webp` (8 dorsal skins: Shusui, Kujaku, Hi Utsuri, Platinum Ogon, Brook Trout, Golden Mahseer, Clownfish, Blue Tang -> **16 total fish**) + `critters-atlas.webp` (3 dragonflies, 2 butterflies, frog, turtle) |
| `wave5c` | 5 WebPs (~164 KB) | 4 alternate resident cat coats (`calico`, `tuxedo`, `siamese`, `grey-tabby`) + `cat-alt-faces.webp` (**5 total resident cats** in `cat-atlas.json`) |
| `room-river` | 3 WebPs (~200 KB) | Room 2 (Mountain Stream): `tx-river-bed.webp` (1024px), `tx-river-slate.webp` (512px), `room-river-atlas.webp` (17 flora/stone/driftwood/foam sprites) |
| `room-mountain` | 4 WebPs (~290 KB) | Room 3 (Alpine Lake): `tx-lake-bed.webp` (1024px), `tx-granite.webp` (512px), `tx-aurora-sky.webp` (1024px night reflection), `room-mountain-atlas.webp` (12 alpine flora sprites) |
| `room-reef` | 2 WebPs (~270 KB) | Room 4 (Coral Reef): `tx-reef-sand.webp` (1024px), `room-reef-atlas.webp` (38 coral, shell, starfish, kelp, sea-fan, sea-glass & 4 jellyfish sprites) |
| `planting` | 2 WebPs (~184 KB) | Wildlife-gardening mechanic: `tx-soil-bed.webp` (512px) + `planting-atlas.webp` (29 sprites: 4 growth stages, pots, native blooms, berry/seed shrubs, feeders, brass watering can, birdbath, lantern, stepping stones) |
| `themes` | 4 WebPs (~74 KB) | Whole-scene shader paper textures: `tx-theme-{woodblock,linen,blueprint,papercut}.webp` (plus full alternate style anchors `style-anchor-{woodblock,papercut}.jpg` in `raw-assets/wave5-9/`) |

## Out-of-Bundle Directories (Excluded from `scripts/package.sh`)

- **`store-art/` (7 text-free files + `store-manifest.json`):** Steam Header (`920×430`), Main (`616×353`), Small (`462×174`), Library Hero (`1920×620`), Vertical Library (`600×900`), Store Page BG (`1438×810`), and Workshop Square Preview (`1024×1024`).
- **`raw-assets/` (93 untouched source JPEGs, ~24.4 MB):** `wave1/` (27), `wave2-4/` (24), and `wave5-9/` (42).
- **`tools/assets/`:** Pure Python 3 + Pillow pipeline (`pipeline.py`, `pack_waves5_9.py`, `prompts-catalog.json`, `README.md`) so any future contributor can re-pack or add Waves 10+.
