#!/usr/bin/env python3
"""
Reproducible Wave 1 through Wave 4 asset packer for Scenes 3D.
Reads untouched source files from raw-assets/wave1/ and raw-assets/wave2-4/
and regenerates the 41 Wave 1-4 runtime WebPs and core JSON atlases in assets/3d/.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pipeline import (
    adaptive_chroma_key_rgba,
    extract_components,
    make_seamless,
    pack_bird_sheet,
    pack_shelf,
    save_webp_under_budget,
)

REPO_ROOT = Path(__file__).resolve().parents[2]
RAW_W1 = REPO_ROOT / "raw-assets" / "wave1"
RAW_W24 = REPO_ROOT / "raw-assets" / "wave2-4"
OUT_3D = REPO_ROOT / "assets" / "3d"

WAVE1_TEXTURES = [
    ("tx-floor", "tx-floor.jpg", 1024, 120),
    ("tx-stone", "tx-stone.jpg", 512, 40),
    ("tx-moss", "tx-moss.jpg", 512, 40),
    ("tx-grass", "tx-grass.jpg", 512, 40),
    ("tx-terracotta", "tx-terracotta.jpg", 512, 40),
    ("tx-bark", "tx-bark.jpg", 512, 40),
    ("tx-paper", "tx-paper.jpg", 512, 30),
]

WAVE1_PLANT_SHEETS = [
    ("pad", "cards-pads.jpg", "magenta", 2000, 176),
    ("hibiscus", "cards-hibiscus.jpg", "cyan", 1200, 152),
    ("lotus", "cards-lotus.jpg", "cyan", 1200, 152),
    ("bush", "cards-bush.jpg", "magenta", 1500, 168),
    ("reed", "cards-reeds.jpg", "magenta", 1200, 160),
    ("petal", "cards-petals.jpg", "cyan", 600, 96),
]

WAVE1_KOI = [
    ("kohaku", "tancho", "koi-kohaku.jpg"),
    ("sanke", "showa", "koi-sanke.jpg"),
    ("ogon", "yamabuki", "koi-ogon.jpg"),
    ("asagi", "bekko", "koi-asagi.jpg"),
]

WAVE1_BIRDS = [
    ("bulbul", "cyan", {"wave": "1", "region": "india", "sex": "any", "season": "all"}),
    ("myna", "magenta", {"wave": "1", "region": "india", "sex": "any", "season": "all"}),
    ("sparrow", "magenta", {"wave": "1", "region": "india", "sex": "male", "season": "all", "pairedWith": "sparrow-f"}),
    ("parakeet", "magenta", {"wave": "1", "region": "india", "sex": "male", "season": "all", "pairedWith": "parakeet-f"}),
    ("robin", "cyan", {"wave": "1", "region": "india", "sex": "male", "season": "all", "pairedWith": "robin-f"}),
    ("sunbird", "magenta", {"wave": "1", "region": "india", "sex": "male", "season": "all", "pairedWith": "sunbird-f"}),
]

WAVE2_4_BIRDS = [
    ("sparrow-f", "magenta", {"wave": "2a", "region": "india", "sex": "female", "season": "all", "pairedWith": "sparrow"}),
    ("parakeet-f", "magenta", {"wave": "2a", "region": "india", "sex": "female", "season": "all", "pairedWith": "parakeet"}),
    ("robin-f", "magenta", {"wave": "2a", "region": "india", "sex": "female", "season": "all", "pairedWith": "robin"}),
    ("sunbird-f", "magenta", {"wave": "2a", "region": "india", "sex": "female", "season": "all", "pairedWith": "sunbird"}),
    ("cuckoo", "magenta", {"wave": "2c", "region": "india", "sex": "any", "season": "monsoon"}),
    ("wagtail", "magenta", {"wave": "2c", "region": "india", "sex": "any", "season": "winter"}),
    ("cardinal", "cyan", {"wave": "3", "region": "us", "sex": "male", "season": "all"}),
    ("bluejay", "magenta", {"wave": "3", "region": "us", "sex": "any", "season": "all"}),
    ("american-robin", "cyan", {"wave": "3", "region": "us", "sex": "any", "season": "all"}),
    ("chickadee", "magenta", {"wave": "3", "region": "us", "sex": "any", "season": "all"}),
    ("american-goldfinch", "magenta", {"wave": "3", "region": "us", "sex": "male", "season": "all"}),
    ("hummingbird", "magenta", {"wave": "3", "region": "us", "sex": "male", "season": "all"}),
    ("european-robin", "cyan", {"wave": "4", "region": "uk", "sex": "any", "season": "all"}),
    ("bluetit", "magenta", {"wave": "4", "region": "uk", "sex": "any", "season": "all"}),
    ("blackbird", "magenta", {"wave": "4", "region": "uk", "sex": "male", "season": "all"}),
    ("european-goldfinch", "cyan", {"wave": "4", "region": "uk", "sex": "any", "season": "all"}),
    ("woodpigeon", "magenta", {"wave": "4", "region": "uk", "sex": "any", "season": "all"}),
    ("wren", "cyan", {"wave": "4", "region": "uk", "sex": "any", "season": "all"}),
]

SEASON_SPECS = [
    ("monsoon", "magenta", 900, 45),
    ("diwali", "cyan", 1800, 45),
    ("winter", "magenta", 1200, 45),
    ("spring", "cyan", 700, 45),
    ("autumn", "cyan", 2500, 45),
    ("snow", "magenta", 2500, 45),
]


def main() -> None:
    OUT_3D.mkdir(parents=True, exist_ok=True)

    # 1. Wave 1 seamless textures
    for tid, fname, size, budget in WAVE1_TEXTURES:
        im = make_seamless(Image.open(RAW_W1 / fname), size)
        sz = save_webp_under_budget(im, OUT_3D / f"{tid}.webp", budget)
        print(f"  [tex] {tid}.webp -> {sz / 1024:.1f} KB")

    # 2. Wave 1 plants atlas (1024x1024)
    raw_items = []
    for grp, fname, mode, min_area, dim in WAVE1_PLANT_SHEETS:
        rgba = adaptive_chroma_key_rgba(Image.open(RAW_W1 / fname), mode)
        parts = extract_components(rgba, min_area=min_area)
        for idx, (_box, spr) in enumerate(parts, 1):
            raw_items.append((f"{grp}-{idx}", spr, grp, dim))
    scale = 1.0
    while scale >= 0.55:
        sized = []
        for name, spr, grp, dim in raw_items:
            s = spr.copy()
            d = max(24, int(round(dim * scale)))
            s.thumbnail((d, d), Image.Resampling.LANCZOS)
            sized.append((name, s, {"group": grp, "anchor": [0.5, 0.5]}))
        try:
            plants_atlas, plants_meta = pack_shelf(sized, 1024, 1024, pad=4)
            break
        except RuntimeError:
            scale -= 0.05
    p_sz = save_webp_under_budget(plants_atlas, OUT_3D / "plants-atlas.webp", 150)
    plants_meta["file"] = "plants-atlas.webp"
    (OUT_3D / "plants-atlas.json").write_text(json.dumps(plants_meta, indent=2) + "\n")
    print(f"  [plants] plants-atlas.webp ({len(plants_meta['sprites'])} sprites) -> {p_sz / 1024:.1f} KB")

    # 3. Wave 1 koi atlas (1024x1024, 2x4 tiles)
    koi_atlas = Image.new("RGB", (1024, 1024))
    koi_sprites = {}
    for row, (left_id, right_id, fname) in enumerate(WAVE1_KOI):
        im = Image.open(RAW_W1 / fname).convert("RGB")
        w, h = im.size
        margin_x, margin_y = int(w * 0.025), int(h * 0.05)
        mid = w // 2
        halves = [
            (left_id, im.crop((margin_x, margin_y, mid - margin_x, h - margin_y))),
            (right_id, im.crop((mid + margin_x, margin_y, w - margin_x, h - margin_y))),
        ]
        for col, (kid, crop) in enumerate(halves):
            tile = crop.resize((512, 256), Image.Resampling.LANCZOS)
            x, y = col * 512, row * 256
            koi_atlas.paste(tile, (x, y))
            koi_sprites[kid] = {
                "x": x, "y": y, "w": 512, "h": 256,
                "u0": round(x / 1024, 6), "v0": round(1.0 - (y + 256) / 1024, 6),
                "u1": round((x + 512) / 1024, 6), "v1": round(1.0 - y / 1024, 6),
            }
    k_sz = save_webp_under_budget(koi_atlas, OUT_3D / "koi-atlas.webp", 150)
    (OUT_3D / "koi-atlas.json").write_text(json.dumps({"file": "koi-atlas.webp", "width": 1024, "height": 1024, "sprites": koi_sprites}, indent=2) + "\n")
    print(f"  [koi] koi-atlas.webp (8 skins) -> {k_sz / 1024:.1f} KB")

    # 4. Wave 1 + Waves 2-4 birds (24 species; run pack_waves5_9.py afterward for all 30)
    birds_meta = {"atlasSize": 512, "species": {}}
    for sp, mode, meta in WAVE1_BIRDS:
        _, parts_meta, sz = pack_bird_sheet(RAW_W1 / f"bird-{sp}.jpg", mode, OUT_3D / f"bird-{sp}.webp", budget_kb=30)
        birds_meta["species"][sp] = {"file": f"bird-{sp}.webp", **meta, "kb": round(sz / 1024, 1), "parts": parts_meta}
        print(f"  [bird] bird-{sp}.webp -> {sz / 1024:.1f} KB")
    for sp, mode, meta in WAVE2_4_BIRDS:
        _, parts_meta, sz = pack_bird_sheet(RAW_W24 / f"bird-{sp}.jpg", mode, OUT_3D / f"bird-{sp}.webp", budget_kb=30)
        birds_meta["species"][sp] = {"file": f"bird-{sp}.webp", **meta, "kb": round(sz / 1024, 1), "parts": parts_meta}
        print(f"  [bird] bird-{sp}.webp -> {sz / 1024:.1f} KB")
    (OUT_3D / "birds-atlas.json").write_text(json.dumps(birds_meta, indent=2) + "\n")

    # 5. Wave 1 ginger cat
    fur = make_seamless(Image.open(RAW_W1 / "cat-fur.jpg"), 512)
    fur_sz = save_webp_under_budget(fur, OUT_3D / "cat-fur.webp", 36)
    faces_rgba = adaptive_chroma_key_rgba(Image.open(RAW_W1 / "cat-faces.jpg"), "magenta")
    face_parts = sorted(extract_components(faces_rgba, min_area=5000), key=lambda p: p[0][0])[:3]
    faces_atlas = Image.new("RGBA", (512, 256), (0, 0, 0, 0))
    face_sprites = {}
    for idx, (label, (_box, spr)) in enumerate(zip(["sleeping", "half-lidded", "alert"], face_parts)):
        s = spr.copy()
        s.thumbnail((160, 232), Image.Resampling.LANCZOS)
        x = idx * 170 + (170 - s.width) // 2
        y = (256 - s.height) // 2
        faces_atlas.paste(s, (x, y), s)
        face_sprites[label] = {
            "x": x, "y": y, "w": s.width, "h": s.height,
            "u0": round(x / 512, 6), "v0": round(1.0 - (y + s.height) / 256, 6),
            "u1": round((x + s.width) / 512, 6), "v1": round(1.0 - y / 256, 6),
        }
    faces_sz = save_webp_under_budget(faces_atlas, OUT_3D / "cat-faces.webp", 24)
    cat_meta = {
        "fur": {"file": "cat-fur.webp", "width": 512, "height": 512, "kb": round(fur_sz / 1024, 1)},
        "faces": {"file": "cat-faces.webp", "width": 512, "height": 256, "kb": round(faces_sz / 1024, 1), "sprites": face_sprites},
    }
    (OUT_3D / "cat-atlas.json").write_text(json.dumps(cat_meta, indent=2) + "\n")
    print(f"  [cat] cat-fur.webp ({fur_sz/1024:.1f} KB) + cat-faces.webp ({faces_sz/1024:.1f} KB)")

    # 6. Wave 2b seasonal sheets (6 x 512x512)
    seasons_meta = {"atlasSize": 512, "seasons": {}}
    for season, mode, min_area, budget_kb in SEASON_SPECS:
        rgba = adaptive_chroma_key_rgba(Image.open(RAW_W24 / f"season-{season}.jpg"), mode)
        parts = extract_components(rgba, min_area=min_area)
        scale = 1.0
        while scale >= 0.55:
            items = []
            for idx, (_box, spr) in enumerate(parts, 1):
                s = spr.copy()
                d = max(24, int(round(136 * scale)))
                s.thumbnail((d, d), Image.Resampling.LANCZOS)
                items.append((f"{season}-{idx}", s, {"group": season, "anchor": [0.5, 0.5]}))
            try:
                atlas_im, meta_out = pack_shelf(items, 512, 512, pad=4)
                break
            except RuntimeError:
                scale -= 0.06
        s_sz = save_webp_under_budget(atlas_im, OUT_3D / f"season-{season}.webp", budget_kb)
        seasons_meta["seasons"][season] = {
            "file": f"season-{season}.webp", "wave": "2b", "width": 512, "height": 512,
            "kb": round(s_sz / 1024, 1), "sprites": meta_out["sprites"],
        }
        print(f"  [season] season-{season}.webp ({len(meta_out['sprites'])} sprites) -> {s_sz / 1024:.1f} KB")
    (OUT_3D / "seasons-atlas.json").write_text(json.dumps(seasons_meta, indent=2) + "\n")


if __name__ == "__main__":
    main()
