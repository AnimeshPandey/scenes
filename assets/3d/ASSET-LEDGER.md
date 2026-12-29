# Wave 1 3D Asset Ledger & Loading Guide

Staged on 2026-12-29 for the Three.js pond-garden diorama (`assets/3d/`). All images are AI-generated painted surfaces and sprite sheets, cleaned, seam-blended (textures), chroma-keyed with de-spill (alpha atlases), and packed into WebP + JSON metadata.

## Master Index

Start from `assets/3d/manifest.json`. All textures and atlases use `THREE.SRGBColorSpace`:
- Tileable surfaces (`manifest.textures.*`): `RepeatWrapping` on `wrapS` and `wrapT`, seam-blended across all four edges.
- Sprite atlases (`manifest.atlases.*`): `ClampToEdgeWrapping`, `alphaTest: 0.45` (or `transparent: true` for translucent blooms/feathers). Every sprite entry exposes pixel rects (`x`, `y`, `w`, `h`) AND ready-to-use OpenGL/Three.js UV bounds (`u0`, `v0`, `u1`, `v1` with `flipY = true`), plus `anchor` or `pivot` coordinates where relevant.

## Wallpaper `file://` Builds

Chromium blocks WebGL texture uploads from `file://` URLs inside Wallpaper Engine and Lively zip packages. Run:

```bash
node scripts/build-3d-data-uris.mjs build/scenes-3d-assets.js
```

and include the generated script before the Three.js scene boots. When `window.SCENES_3D_ASSETS` is present, resolve texture URLs from `window.SCENES_3D_ASSETS.uris[filename]` and sprite JSON from `window.SCENES_3D_ASSETS.atlases[metaFilename]`.

## File Inventory & Weight Budgets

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
| `koi-atlas.webp` | Koi | 1024×1280 | 123.3 KB | ≤150 KB | No | 8 dorsal skins at 512×320 (`koi-atlas.json`): kohaku, sanke, showa, tancho, ogon, asagi, goldfish-orange, goldfish-calico |
| `bird-bulbul.webp` | Birds | 512×512 | 26.5 KB | ≤30 KB | Yes | Red-vented bulbul parts (`birds-atlas.json`): body, wing, tail + pivots |
| `bird-myna.webp` | Birds | 512×512 | 28.0 KB | ≤30 KB | Yes | Common myna parts (`birds-atlas.json`) |
| `bird-sparrow.webp` | Birds | 512×512 | 26.0 KB | ≤30 KB | Yes | House sparrow parts (`birds-atlas.json`) |
| `bird-parakeet.webp` | Birds | 512×512 | 23.9 KB | ≤30 KB | Yes | Rose-ringed parakeet parts (`birds-atlas.json`) |
| `bird-robin.webp` | Birds | 512×512 | 27.0 KB | ≤30 KB | Yes | Oriental magpie-robin parts (`birds-atlas.json`) |
| `bird-sunbird.webp` | Birds | 512×512 | 29.5 KB | ≤30 KB | Yes | Purple sunbird parts (`birds-atlas.json`) |
| `cat-fur.webp` | Cat | 512×512 | 28.4 KB | ≤60 KB (pair) | No | Seamless ginger tabby fur (`cat-atlas.json`) |
| `cat-faces.webp` | Cat | 512×256 | 14.6 KB | ≤60 KB (pair) | Yes | 3 expression overlays (`calm`, `sleep`, `alert`) |

Total staged WebP weight: ~747 KB across 17 files, verified automatically by `node test/check.js`.
