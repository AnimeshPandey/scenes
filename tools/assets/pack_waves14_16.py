#!/usr/bin/env python3
"""
Waves 14-16 asset packer for Scenes 3D:
  - Wave 14a: 8 Full-HD 1920x1080 text-free Steam Store biome screenshots (all 8 rooms!)
  - Wave 14b: 6 global/iconic birds (Africa, Neotropics, Coastal, East Asia -> 42 total bird species!)
  - Wave 15:  Room 6 Coastal Tidepool, tidepool fish pair (24 total fish), weather & bubble particles,
              and 4 more curled companions (River Otter, Red Fox, Corgi, Snow Persian -> 13 total companions!)
  - Wave 16:  Room 7 Rainforest Cloud-Forest Terrarium & Room 8 Bioluminescent Midnight Lagoon
              (+ Blueprint & Linen full-scene style anchors archived in raw-assets/wave14-16/)
"""
from __future__ import annotations

import json
import sys
from pathlib import Path
from PIL import Image, ImageOps

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pipeline import (
    adaptive_chroma_key_rgba,
    build_qa_sheet,
    extract_components,
    make_seamless,
    pack_bird_sheet,
    pack_shelf,
    save_webp_under_budget,
)

REPO_ROOT = Path(__file__).resolve().parents[2]
RAW = REPO_ROOT / "raw-assets" / "wave14-16"
RAW_W59 = REPO_ROOT / "raw-assets" / "wave5-9"
OUT_3D = REPO_ROOT / "assets" / "3d"
OUT_STORE = REPO_ROOT / "store-art"
QA_ASSETS = REPO_ROOT.parent / "qa-waves14-16.png"
QA_GALLERY = REPO_ROOT.parent / "qa-steam-gallery-8rooms.png"

NEW_BIRDS = [
    ("lilac-roller", "magenta", {"wave": "14b", "region": "africa", "sex": "any", "season": "all"}),
    ("bee-eater", "cyan", {"wave": "14b", "region": "africa", "sex": "any", "season": "all"}),
    ("quetzal", "magenta", {"wave": "14b", "region": "neotropics", "sex": "male", "season": "all"}),
    ("macaw", "magenta", {"wave": "14b", "region": "neotropics", "sex": "any", "season": "all"}),
    ("puffin", "cyan", {"wave": "14b", "region": "coastal", "sex": "any", "season": "all"}),
    ("crane", "cyan", {"wave": "14b", "region": "asia", "sex": "any", "season": "winter"}),
]

STEAM_SCREENSHOTS = [
    ("steam-screenshot-1-pond-1920x1080.jpg", RAW_W59 / "store-keyart-wide.jpg", "Room 1: Garden Koi Pond"),
    ("steam-screenshot-2-river-1920x1080.jpg", RAW / "store-screenshot-river.jpg", "Room 2: Mountain Stream"),
    ("steam-screenshot-3-mountain-1920x1080.jpg", RAW / "store-screenshot-mountain.jpg", "Room 3: Alpine Lake + Aurora"),
    ("steam-screenshot-4-reef-1920x1080.jpg", RAW / "store-screenshot-reef.jpg", "Room 4: Coral Reef"),
    ("steam-screenshot-5-zen-1920x1080.jpg", RAW / "store-screenshot-zen.jpg", "Room 5: Japanese Zen Courtyard"),
    ("steam-screenshot-6-tidepool-1920x1080.jpg", RAW / "store-screenshot-tidepool.jpg", "Room 6: Coastal Tidepool"),
    ("steam-screenshot-7-terrarium-1920x1080.jpg", RAW / "store-screenshot-terrarium.jpg", "Room 7: Rainforest Terrarium"),
    ("steam-screenshot-8-biolum-1920x1080.jpg", RAW / "store-screenshot-biolum.jpg", "Room 8: Bioluminescent Lagoon"),
]


def rect_uv(x: int, y: int, w: int, h: int, aw: int, ah: int, extra: dict | None = None) -> dict:
    d = {
        "x": x, "y": y, "w": w, "h": h,
        "u0": round(x / aw, 6), "v0": round(1.0 - (y + h) / ah, 6),
        "u1": round((x + w) / aw, 6), "v1": round(1.0 - y / ah, 6),
    }
    if extra:
        d.update(extra)
    return d


def pack_auto_shelf(
    items_raw: list[tuple[str, Image.Image, dict, int]],
    aw: int,
    ah: int,
    pad: int = 4,
) -> tuple[Image.Image, dict, float]:
    scale = 1.0
    while scale >= 0.45:
        sized = []
        for name, spr, meta, max_dim in items_raw:
            s = spr.copy()
            d = max(24, int(round(max_dim * scale)))
            s.thumbnail((d, d), Image.Resampling.LANCZOS)
            sized.append((name, s, meta))
        try:
            atlas, meta_out = pack_shelf(sized, aw, ah, pad=pad)
            return atlas, meta_out, scale
        except RuntimeError:
            scale -= 0.05
    raise RuntimeError(f"Failed to pack {len(items_raw)} sprites into {aw}x{ah}")


def main() -> None:
    qa_tiles: list[tuple[str, Image.Image]] = []

    # 1. Wave 14b — 6 Global Birds (36 -> 42 total species!)
    birds_json_path = OUT_3D / "birds-atlas.json"
    birds_meta = json.loads(birds_json_path.read_text())
    for sp, mode, meta in NEW_BIRDS:
        atlas, parts_meta, sz = pack_bird_sheet(RAW / f"bird-{sp}.jpg", mode, OUT_3D / f"bird-{sp}.webp", budget_kb=30)
        birds_meta["species"][sp] = {
            "file": f"bird-{sp}.webp", **meta, "kb": round(sz / 1024, 1), "parts": parts_meta,
        }
        qa_tiles.append((f"bird-{sp} ({sz/1024:.1f}KB)", atlas))
        print(f"  [bird] bird-{sp}.webp ({meta['region']}) -> {sz/1024:.1f} KB")
    birds_json_path.write_text(json.dumps(birds_meta, indent=2) + "\n")

    # 2. Wave 15 — Room 6 Coastal Tidepool + Tidepool Fish + Weather/Bubble Particles + 4 Companions
    tp_tex = make_seamless(Image.open(RAW / "tx-tidepool-rock.jpg"), 1024)
    tp_sz = save_webp_under_budget(tp_tex, OUT_3D / "tx-tidepool-rock.webp", 120)
    qa_tiles.append((f"tx-tidepool ({tp_sz/1024:.1f}KB)", tp_tex))
    print(f"  [tex] tx-tidepool-rock.webp 1024px -> {tp_sz/1024:.1f} KB")

    tp_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-tidepool.jpg"), "magenta")
    tp_parts = extract_components(tp_rgba, min_area=1200)
    tp_items = [(f"tidepool-{i}", spr, {"group": "tidepool", "anchor": [0.5, 0.5]}, 215) for i, (_b, spr) in enumerate(tp_parts, 1)]
    tp_atlas, tp_meta, sc = pack_auto_shelf(tp_items, 1024, 512, pad=5)
    tpa_sz = save_webp_under_budget(tp_atlas, OUT_3D / "room-tidepool-atlas.webp", 98)
    tp_meta["file"] = "room-tidepool-atlas.webp"
    (OUT_3D / "room-tidepool-atlas.json").write_text(json.dumps(tp_meta, indent=2) + "\n")
    qa_tiles.append((f"room-tidepool ({len(tp_meta['sprites'])}sp, {tpa_sz/1024:.1f}KB)", tp_atlas))
    print(f"  [room] room-tidepool-atlas.webp ({len(tp_meta['sprites'])} sprites, scale {sc:.2f}) -> {tpa_sz/1024:.1f} KB")

    # Tidepool fish pair (2 skins in 1024x256 -> 24 total fish!)
    ft_im = Image.open(RAW / "fish-tidepool-pair.jpg").convert("RGB")
    fw, fh = ft_im.size
    fmid, fpad = fh // 2, int(fh * 0.03)
    ft_atlas = Image.new("RGB", (1024, 256))
    ft_sprites = {}
    for col, (fid, crop) in enumerate([
        ("tidepool-blenny", ft_im.crop((0, fpad, fw, fmid - fpad))),
        ("coastal-damselfish", ft_im.crop((0, fmid + fpad, fw, fh - fpad))),
    ]):
        tile = crop.resize((512, 256), Image.Resampling.LANCZOS)
        ft_atlas.paste(tile, (col * 512, 0))
        ft_sprites[fid] = rect_uv(col * 512, 0, 512, 256, 1024, 256, {"wave": "15"})
    ft_sz = save_webp_under_budget(ft_atlas, OUT_3D / "fish-tidepool-atlas.webp", 65)
    (OUT_3D / "fish-tidepool-atlas.json").write_text(json.dumps({
        "file": "fish-tidepool-atlas.webp", "width": 1024, "height": 256, "sprites": ft_sprites,
    }, indent=2) + "\n")
    qa_tiles.append((f"fish-tidepool (2, {ft_sz/1024:.1f}KB)", ft_atlas))
    print(f"  [fish] fish-tidepool-atlas.webp (2 skins) -> {ft_sz/1024:.1f} KB")

    # Weather & underwater bubble particle atlas (4x4 clean grid cells on #00FFFF cyan!)
    wp_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "motion-weather-particles.jpg"), "cyan")
    ww, wh = wp_rgba.size
    cw, ch = ww // 4, wh // 4
    wp_names = [
        ("snow-1", "snow"), ("snow-2", "snow"), ("petal-1", "petal"), ("hibiscus-1", "petal"),
        ("snow-3", "snow"), ("petal-2", "petal"), ("maple-1", "autumn"), ("maple-2", "autumn"),
        ("hibiscus-2", "petal"), ("petal-3", "petal"), ("maple-3", "autumn"), ("rain-streak", "rain"),
        ("dandelion-1", "pollen"), ("dandelion-2", "pollen"), ("bubbles-1", "bubble"), ("bubbles-2", "bubble"),
    ]
    wp_atlas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    wp_sprites = {}
    for idx, (name, grp) in enumerate(wp_names):
        r, c = idx // 4, idx % 4
        cell = wp_rgba.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
        bb = cell.getbbox()
        if bb:
            cell = cell.crop(bb)
        cell.thumbnail((116, 116), Image.Resampling.LANCZOS)
        x = c * 128 + (128 - cell.width) // 2
        y = r * 128 + (128 - cell.height) // 2
        wp_atlas.paste(cell, (x, y), cell)
        wp_sprites[name] = rect_uv(x, y, cell.width, cell.height, 512, 512, {"group": grp})
    wp_sz = save_webp_under_budget(wp_atlas, OUT_3D / "motion-weather-atlas.webp", 65)
    (OUT_3D / "motion-weather-atlas.json").write_text(json.dumps({
        "file": "motion-weather-atlas.webp", "width": 512, "height": 512, "sprites": wp_sprites,
    }, indent=2) + "\n")
    qa_tiles.append((f"weather-fx (16, {wp_sz/1024:.1f}KB)", wp_atlas))
    print(f"  [motion] motion-weather-atlas.webp (16 sprites) -> {wp_sz/1024:.1f} KB")

    # Companions: River Otter fur + Red Fox fur + 4 Extra Companion Faces (13 TOTAL companions!)
    cat_json_path = OUT_3D / "cat-atlas.json"
    cat_meta = json.loads(cat_json_path.read_text())
    for cid, raw_name, out_name in [
        ("river-otter", "pet-otter-fur.jpg", "pet-otter-fur.webp"),
        ("red-fox", "pet-fox-fur.jpg", "pet-fox-fur.webp"),
    ]:
        fur = make_seamless(Image.open(RAW / raw_name), 512)
        f_sz = save_webp_under_budget(fur, OUT_3D / out_name, 40)
        cat_meta["coats"][cid] = {
            "fur": out_name, "furKb": round(f_sz / 1024, 1),
            "faces": "pet-extra-faces.webp", "faceSprite": cid, "wave": "15",
        }
        qa_tiles.append((f"fur-{cid} ({f_sz/1024:.1f}KB)", fur))
        print(f"  [companion] {out_name} -> {f_sz/1024:.1f} KB")
    # Corgi & Snow Persian reuse matching golden / snowy-cream seamless fur coats
    cat_meta["coats"]["golden-corgi"] = {
        "fur": "pet-shiba-fur.webp", "furKb": 35.9,
        "faces": "pet-extra-faces.webp", "faceSprite": "golden-corgi", "wave": "15",
    }
    cat_meta["coats"]["snow-persian"] = {
        "fur": "cat-ragdoll-fur.webp", "furKb": 36.6,
        "faces": "pet-extra-faces.webp", "faceSprite": "snow-persian", "wave": "15",
    }

    ef_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "pet-extra-faces.jpg"), "cyan")
    ef_parts = extract_components(ef_rgba, min_area=5000)
    ef_parts.sort(key=lambda p: (p[0][1] // 450, p[0][0]))
    ef_atlas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    ef_sprites = {}
    for idx, (label, (_b, spr)) in enumerate(zip(["river-otter", "red-fox", "golden-corgi", "snow-persian"], ef_parts[:4])):
        s = spr.copy()
        s.thumbnail((236, 236), Image.Resampling.LANCZOS)
        cx, cy = (idx % 2) * 256, (idx // 2) * 256
        x = cx + (256 - s.width) // 2
        y = cy + (256 - s.height) // 2
        ef_atlas.paste(s, (x, y), s)
        ef_sprites[label] = rect_uv(x, y, s.width, s.height, 512, 512)
    ef_sz = save_webp_under_budget(ef_atlas, OUT_3D / "pet-extra-faces.webp", 45)
    cat_meta["extraFaces"] = {
        "file": "pet-extra-faces.webp", "width": 512, "height": 512,
        "kb": round(ef_sz / 1024, 1), "sprites": ef_sprites,
    }
    cat_json_path.write_text(json.dumps(cat_meta, indent=2) + "\n")
    qa_tiles.append((f"extra-faces ({ef_sz/1024:.1f}KB)", ef_atlas))
    print(f"  [companion] pet-extra-faces.webp (4 companions -> 13 total) -> {ef_sz/1024:.1f} KB")

    # 3. Wave 16 — Room 7 Rainforest Terrarium & Room 8 Bioluminescent Lagoon
    tr_tex = make_seamless(Image.open(RAW / "tx-terrarium-moss.jpg"), 1024)
    tr_sz = save_webp_under_budget(tr_tex, OUT_3D / "tx-terrarium-moss.webp", 120)
    qa_tiles.append((f"tx-terrarium ({tr_sz/1024:.1f}KB)", tr_tex))
    print(f"  [tex] tx-terrarium-moss.webp 1024px -> {tr_sz/1024:.1f} KB")

    tr_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-terrarium.jpg"), "magenta")
    tr_parts = extract_components(tr_rgba, min_area=1200)
    tr_items = [(f"terrarium-{i}", spr, {"group": "terrarium", "anchor": [0.5, 0.5]}, 240) for i, (_b, spr) in enumerate(tr_parts, 1)]
    tr_atlas, tr_meta, sc = pack_auto_shelf(tr_items, 1024, 512, pad=5)
    tra_sz = save_webp_under_budget(tr_atlas, OUT_3D / "room-terrarium-atlas.webp", 98)
    tr_meta["file"] = "room-terrarium-atlas.webp"
    (OUT_3D / "room-terrarium-atlas.json").write_text(json.dumps(tr_meta, indent=2) + "\n")
    qa_tiles.append((f"room-terrarium ({len(tr_meta['sprites'])}sp, {tra_sz/1024:.1f}KB)", tr_atlas))
    print(f"  [room] room-terrarium-atlas.webp ({len(tr_meta['sprites'])} sprites, scale {sc:.2f}) -> {tra_sz/1024:.1f} KB")

    bl_tex = make_seamless(Image.open(RAW / "tx-biolum-sand.jpg"), 1024)
    bl_sz = save_webp_under_budget(bl_tex, OUT_3D / "tx-biolum-sand.webp", 120)
    qa_tiles.append((f"tx-biolum ({bl_sz/1024:.1f}KB)", bl_tex))
    print(f"  [tex] tx-biolum-sand.webp 1024px -> {bl_sz/1024:.1f} KB")

    # Bioluminescent Lagoon sprites: skip top-right cell (x0 > 500 and y0 < 360)
    bl_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-biolum.jpg"), "magenta")
    bl_parts = [p for p in extract_components(bl_rgba, min_area=1200) if not (p[0][0] > 500 and p[0][1] < 360)]
    bl_items = [(f"biolum-{i}", spr, {"group": "biolum", "anchor": [0.5, 0.5]}, 245) for i, (_b, spr) in enumerate(bl_parts, 1)]
    bl_atlas, bl_meta, sc = pack_auto_shelf(bl_items, 1024, 512, pad=6)
    bla_sz = save_webp_under_budget(bl_atlas, OUT_3D / "room-biolum-atlas.webp", 98)
    bl_meta["file"] = "room-biolum-atlas.webp"
    (OUT_3D / "room-biolum-atlas.json").write_text(json.dumps(bl_meta, indent=2) + "\n")
    qa_tiles.append((f"room-biolum ({len(bl_meta['sprites'])}sp, {bla_sz/1024:.1f}KB)", bl_atlas))
    print(f"  [room] room-biolum-atlas.webp ({len(bl_meta['sprites'])} sprites, scale {sc:.2f}) -> {bla_sz/1024:.1f} KB")

    # Add Blueprint & Linen style anchors to QA sheet
    qa_tiles.append(("anchor-blueprint", Image.open(RAW / "style-anchor-blueprint.jpg").convert("RGB")))
    qa_tiles.append(("anchor-linen", Image.open(RAW / "style-anchor-linen.jpg").convert("RGB")))

    build_qa_sheet(qa_tiles, QA_ASSETS, cols=6, cell=240)
    print(f"Wrote Waves 14-16 QA contact sheet -> {QA_ASSETS}")

    # 4. Wave 14a — Pack all 8 Full-HD 1920x1080 Steam Store Biome Screenshots + update store-manifest.json
    store_manifest_path = OUT_STORE / "store-manifest.json"
    store_manifest = json.loads(store_manifest_path.read_text())
    gallery_tiles: list[tuple[str, Image.Image]] = []
    for out_name, src_path, label in STEAM_SCREENSHOTS:
        im = Image.open(src_path).convert("RGB")
        fitted = ImageOps.fit(im, (1920, 1080), Image.Resampling.LANCZOS)
        out_p = OUT_STORE / out_name
        fitted.save(out_p, "JPEG", quality=91, optimize=True)
        kb = round(out_p.stat().st_size / 1024, 1)
        store_manifest["assets"][out_name] = {
            "width": 1920, "height": 1080, "kb": kb, "usage": f"Steam Store Screenshot — {label}",
        }
        gallery_tiles.append((label, fitted.resize((480, 270), Image.Resampling.LANCZOS)))
        print(f"  [store] {out_name} (1920x1080) -> {kb:.1f} KB")
    store_manifest_path.write_text(json.dumps(store_manifest, indent=2) + "\n")

    # Render 4x2 widescreen Steam gallery contact sheet
    cols, rows = 4, 2
    cw, ch, hdr = 400, 225, 24
    g_sheet = Image.new("RGB", (cols * cw, rows * (ch + hdr)), (20, 23, 29))
    from PIL import ImageDraw
    draw = ImageDraw.Draw(g_sheet)
    for idx, (label, thumb) in enumerate(gallery_tiles):
        c, r = idx % cols, idx // cols
        x0, y0 = c * cw, r * (ch + hdr)
        g_sheet.paste(thumb.resize((cw, ch), Image.Resampling.LANCZOS), (x0, y0 + hdr))
        draw.text((x0 + 8, y0 + 5), label, fill=(235, 240, 245))
    g_sheet.save(QA_GALLERY, "PNG")
    print(f"Wrote 8-Room Steam Gallery QA sheet -> {QA_GALLERY}")


if __name__ == "__main__":
    main()
