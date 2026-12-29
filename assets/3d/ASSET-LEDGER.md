# 3D Asset Ledger & Loading Guide (Waves 1–4)

Staged on 2026-12-29 for the Three.js pond-garden diorama (`assets/3d/`). All images are AI-generated painted surfaces and sprite sheets locked to a single gouache style anchor, cleaned, seam-blended (textures), chroma-keyed with de-spill (alpha atlases), and packed into WebP + JSON metadata.

## Master Index & Lazy-Loading Packs

Start from `assets/3d/manifest.json`. All textures and atlases use `THREE.SRGBColorSpace`:
- **Tileable surfaces** (`manifest.textures.*`): `RepeatWrapping` on `wrapS` and `wrapT`, seam-blended across all four edges.
- **Sprite atlases** (`manifest.atlases.*`): `ClampToEdgeWrapping`, `alphaTest: 0.45` (or `transparent: true` for translucent blooms/feathers). Every sprite entry exposes pixel rects (`x`, `y`, `w`, `h`) AND OpenGL/Three.js UV bounds (`u0`, `v0`, `u1`, `v1` with `flipY = true`), plus `anchor` or `pivot` coordinates.
- **Wave & region packs** (`manifest.packs.*`): load `wave1` (~747 KB) at boot, then lazy-load `wave2a` (female dimorphs), `wave2b` (active season sheet only, 27–45 KB), `wave2c` (monsoon/winter migrants), `wave3` (US birds), or `wave4` (UK birds) on demand. Every species in `birds-atlas.json` carries `wave`, `region` (`india` | `us` | `uk`), `sex` (`male` | `female` | `any`), `season` (`all` | `monsoon` | `winter`), and optional `pairedWith`.

## Wallpaper `file://` Builds

Chromium blocks WebGL texture uploads from `file://` URLs inside Wallpaper Engine and Lively zip packages. Bundle all waves or specific packs:

```bash
# Lightweight Wave 1 build (17 WebPs)
node scripts/build-3d-data-uris.mjs --pack=wave1 build/scenes-3d-assets.js

# Full Waves 1–4 build (41 WebPs, 5 JSON atlases)
node scripts/build-3d-data-uris.mjs build/scenes-3d-assets.js
```

Include the generated script before the Three.js scene boots. When `window.SCENES_3D_ASSETS` is present, resolve texture URLs from `window.SCENES_3D_ASSETS.uris[filename]` and sprite JSON from `window.SCENES_3D_ASSETS.atlases[metaFilename]`.

## Wave 1 — Core Pond, Plants, Koi, Cat & Indian Birds (17 WebPs, ~747 KB)

| File | Group | Dimensions | Size | Budget | Alpha | Notes |
|---|---|---|---:|---:|---|---|
| `tx-floor.webp` | Surface | 1024×1024 | 92.1 KB | ≤120 KB | No | Seamless pond pebble bed |
| `tx-stone.webp` | Surface | 512×512 | 34.0 KB | ≤40 KB | No | Seamless river stone |
| `tx-moss.webp` | Surface | 512×512 | 38.9 KB | ≤40 KB | No | Seamless damp bank moss |
| `tx-grass.webp` | Surface | 512×512 | 39.0 KB | ≤40 KB | No | Seamless soft lawn turf |
| `tx-terracotta.webp` | Surface | 512×512 | 14.9 KB | ≤40 KB | No | Seamless planter clay |
| `tx-bark.webp` | Surface | 512×512 | 36.9 KB | ≤40 KB | No | Seamless guava tree bark |
| `tx-paper.webp` | Surface | 512×512 | 13.5 KB | ≤30 KB | No | Seamless paper-boat deckle |
| `plants-atlas.webp` | Plants | 1024×1024 | 150.0 KB | ≤150 KB | Yes | 58 sprites (`plants-atlas.json`): pads, blooms, hibiscus, guava, tufts, petals, duckweed |
| `koi-atlas.webp` | Koi | 1024×1280 | 123.3 KB | ≤150 KB | No | 8 dorsal skins at 512×320 (`koi-atlas.json`) |
| `bird-bulbul.webp` | India | 512×512 | 26.5 KB | ≤30 KB | Yes | Red-vented bulbul (`birds-atlas.json`) |
| `bird-myna.webp` | India | 512×512 | 28.0 KB | ≤30 KB | Yes | Common myna (`birds-atlas.json`) |
| `bird-sparrow.webp` | India (M) | 512×512 | 25.9 KB | ≤30 KB | Yes | Male house sparrow (`pairedWith: sparrow-f`) |
| `bird-parakeet.webp` | India (M) | 512×512 | 23.9 KB | ≤30 KB | Yes | Male rose-ringed parakeet (`pairedWith: parakeet-f`) |
| `bird-robin.webp` | India (M) | 512×512 | 27.3 KB | ≤30 KB | Yes | Male oriental magpie-robin (`pairedWith: robin-f`) |
| `bird-sunbird.webp` | India (M) | 512×512 | 29.5 KB | ≤30 KB | Yes | Male purple sunbird (`pairedWith: sunbird-f`) |
| `cat-fur.webp` | Cat | 512×512 | 28.4 KB | ≤60 KB (pair) | No | Seamless ginger tabby fur (`cat-atlas.json`) |
| `cat-faces.webp` | Cat | 512×256 | 14.6 KB | ≤60 KB (pair) | Yes | 3 expression overlays (`calm`, `sleep`, `alert`) |

## Wave 2a & 2c — Indian Female Dimorphs & Seasonal Migrants (6 WebPs, ~160 KB)

| File | Wave | Dimensions | Size | Budget | Alpha | Notes |
|---|---|---|---:|---:|---|---|
| `bird-sparrow-f.webp` | 2a | 512×512 | 28.7 KB | ≤30 KB | Yes | Female house sparrow (sandy brown, buff eye-stripe, streaked back) |
| `bird-parakeet-f.webp` | 2a | 512×512 | 22.6 KB | ≤30 KB | Yes | Female rose-ringed parakeet (emerald, no rose/black neck collar) |
| `bird-robin-f.webp` | 2a | 512×512 | 26.4 KB | ≤30 KB | Yes | Female oriental magpie-robin (slate-grey back, white wing patch) |
| `bird-sunbird-f.webp` | 2a | 512×512 | 28.5 KB | ≤30 KB | Yes | Female purple sunbird (olive-brown above, pale yellow-olive flanks) |
| `bird-cuckoo.webp` | 2c | 512×512 | 27.5 KB | ≤30 KB | Yes | Pied / Jacobin cuckoo (`season: monsoon`) |
| `bird-wagtail.webp` | 2c | 512×512 | 26.1 KB | ≤30 KB | Yes | White wagtail (`season: winter`) |

## Wave 2b — Seasonal Prop & Flora Sheets (6 WebPs, ~242 KB, 91 Sprites)

Indexed in `seasons-atlas.json` (each 512×512 RGBA WebP is independent for lazy loading):

| File | Season | Sprites | Size | Budget | Groups |
|---|---|---:|---:|---:|---|
| `season-monsoon.webp` | `monsoon` | 18 | 44.2 KB | ≤45 KB | 12 raindrop/wet leaves, 6 white blossoms |
| `season-diwali.webp` | `diwali` | 16 | 43.8 KB | ≤45 KB | 9 orange/yellow marigolds, 6 rose petals, 1 rangoli medallion |
| `season-winter.webp` | `winter` | 16 | 43.7 KB | ≤45 KB | 9 dry curled leaves, 7 woody pods & star seed heads |
| `season-spring.webp` | `spring` | 20 | 41.4 KB | ≤45 KB | 8 red semal flowers, 3 sakura clusters, 9 loose petals |
| `season-autumn.webp` | `autumn` | 12 | 40.9 KB | ≤45 KB | 12 golden, amber & rust fallen leaves |
| `season-snow.webp` | `snow` | 9 | 27.5 KB | ≤45 KB | 9 soft rounded snow cushions & stone/pad caps |

## Wave 3 — US Garden Birds (6 WebPs, ~164 KB)

| File | Species | Dimensions | Size | Budget | Notes |
|---|---|---|---:|---:|---|
| `bird-cardinal.webp` | Northern cardinal | 512×512 | 26.9 KB | ≤30 KB | Male crimson crest, black facial mask |
| `bird-bluejay.webp` | Blue jay | 512×512 | 26.9 KB | ≤30 KB | Cobalt blue, black collar, white bars & barred tail |
| `bird-american-robin.webp` | American robin | 512×512 | 25.6 KB | ≤30 KB | Slate back, charcoal head, rufous flank rims |
| `bird-chickadee.webp` | Black-capped chickadee | 512×512 | 26.5 KB | ≤30 KB | Black cap, white cheeks, olive-grey back |
| `bird-american-goldfinch.webp` | American goldfinch | 512×512 | 28.7 KB | ≤30 KB | Male lemon-yellow back, black cap & barred wings |
| `bird-hummingbird.webp` | Ruby-throated hummingbird | 512×512 | 29.3 KB | ≤30 KB | Emerald crown/back, needle-thin black bill |

## Wave 4 — UK Garden Birds (6 WebPs, ~165 KB)

| File | Species | Dimensions | Size | Budget | Notes |
|---|---|---|---:|---:|---|
| `bird-european-robin.webp` | European robin | 512×512 | 29.1 KB | ≤30 KB | Warm olive-brown back, orange-red forehead band |
| `bird-bluetit.webp` | Eurasian blue tit | 512×512 | 28.8 KB | ≤30 KB | Cobalt crown ringed in white, olive-green back |
| `bird-blackbird.webp` | Eurasian blackbird | 512×512 | 23.3 KB | ≤30 KB | Male velvety black, golden-yellow bill & eye-ring |
| `bird-european-goldfinch.webp` | European goldfinch | 512×512 | 29.0 KB | ≤30 KB | Crimson face, sandy back, bold golden-yellow wing bar |
| `bird-woodpigeon.webp` | Common wood pigeon | 512×512 | 25.6 KB | ≤30 KB | Blue-grey plumage, white neck patches & wing bar |
| `bird-wren.webp` | Eurasian wren | 512×512 | 29.2 KB | ≤30 KB | Tiny rufous-chestnut back, fine dark barring |

Total staged WebP weight across all four waves: **~1.48 MB across 41 files** (747 KB Wave 1 core + 731 KB lazy-loadable Waves 2–4 packs), verified automatically by `node test/check.js`.
