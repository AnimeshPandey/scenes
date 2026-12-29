#!/usr/bin/env python3
"""
Waves 10-13 asset packer for Scenes 3D:
  - Wave 10: Dedicated motion/animation assets (fish fins, articulated cat paws/tails,
             critter limbs, soft ground shadows, water splashes/ripples, additive caustics, starry night sky)
  - Wave 11: 6 global/nocturnal birds (36 total species) + nocturnal critters atlas
  - Wave 12: 6 exotic/reef fish skins (22 total fish) + 4 companion furs & faces (9 total companions)
  - Wave 13: Room 5 Japanese Zen Courtyard, interactive cozy toys, and 16 painted field-guide UI icons

Reads raw originals from raw-assets/wave10-13/, packs WebPs + OpenGL UV JSONs into assets/3d/,
and renders a split light/dark checkerboard QA contact sheet.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path
from PIL import Image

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
RAW = REPO_ROOT / "raw-assets" / "wave10-13"
OUT_3D = REPO_ROOT / "assets" / "3d"
QA_OUT = REPO_ROOT.parent / "qa-waves10-13.png"

NEW_BIRDS = [
    ("owl", "magenta", {"wave": "11", "region": "india", "sex": "any", "season": "night"}),
    ("kookaburra", "magenta", {"wave": "11", "region": "australia", "sex": "any", "season": "all"}),
    ("fairywren", "magenta", {"wave": "11", "region": "australia", "sex": "male", "season": "all"}),
    ("cockatoo", "magenta", {"wave": "11", "region": "australia", "sex": "any", "season": "all"}),
    ("rosella", "cyan", {"wave": "11", "region": "australia", "sex": "any", "season": "all"}),
    ("toucanet", "magenta", {"wave": "11", "region": "neotropics", "sex": "any", "season": "all"}),
]

EXOTIC_FISH = [
    ("betta-royal", "shubunkin-calico", "fish-exotic-pair1.jpg"),
    ("mandarinfish", "yellow-tang", "fish-exotic-pair2.jpg"),
    ("moorish-idol", "regal-angelfish", "fish-reef-pair2.jpg"),
]

COMPANION_FURS = [
    ("tortoiseshell", "cat-tortie-fur.jpg", "cat-tortie-fur.webp"),
    ("ragdoll", "cat-ragdoll-fur.jpg", "cat-ragdoll-fur.webp"),
    ("shiba-inu", "pet-shiba-fur.jpg", "pet-shiba-fur.webp"),
    ("red-panda", "pet-redpanda-fur.jpg", "pet-redpanda-fur.webp"),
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


def global_magenta_fx_key(im: Image.Image) -> Image.Image:
    """
    Global color-distance un-mixing key for translucent/hollow FX sprites (concentric
    water ripple rings, soft white mist puffs, golden firefly glow) painted over pure
    #FF00FF magenta. Removes interior magenta holes AND converts soft pink-blended
    fringes into pure smooth alpha with zero magenta cast.
    """
    rgb = im.convert("RGB")
    w, h = rgb.size
    # Sample corner magenta color
    px = rgb.load()
    kr, kg, kb = px[4, 4]
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    opx = out.load()
    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            # Distance from measured magenta backdrop
            dr, dg, db = r - kr, g - kg, b - kb
            dist = (dr * dr + dg * dg + db * db) ** 0.5
            # Excess magenta chroma (high R & B relative to G)
            m_excess = min(r, b) - g
            if dist < 34 or (m_excess > 110 and g < 90):
                continue
            # Estimate opacity alpha from how far pixel moved away from pure magenta
            a = min(1.0, max(0.0, (dist - 28.0) / 155.0))
            if m_excess > 25:
                a = min(a, max(0.0, 1.0 - (m_excess - 25.0) / 120.0))
            if a < 0.03:
                continue
            # Un-mix backdrop magenta: C_obs = a*C_fg + (1-a)*K -> C_fg = (C_obs - (1-a)*K) / a
            inv = 1.0 / a
            nr = max(0, min(255, int(round((r - (1.0 - a) * kr) * inv))))
            ng = max(0, min(255, int(round((g - (1.0 - a) * kg) * inv))))
            nb = max(0, min(255, int(round((b - (1.0 - a) * kb) * inv))))
            # Final gentle magenta de-spill: prevent purple fringe on pure white/gold mist
            if nr > ng and nb > ng:
                cap = max(ng, min(nr, nb) - int(0.75 * (min(nr, nb) - ng)))
                if nb > ng + 18 and nr > ng + 18:
                    nb = min(nb, cap + 14)
                    if nr < nb + 30:
                        nr = min(nr, cap + 14)
            opx[x, y] = (nr, ng, nb, int(round(a * 255)))
    return out


def main() -> None:
    qa_tiles: list[tuple[str, Image.Image]] = []

    # ------------------------------------------------------------------
    # WAVE 10 — Motion & Animation Assets (fins, shadows, limbs, cat parts, water FX, caustics, night sky)
    # ------------------------------------------------------------------
    # 10a. Motion fins + shadows + critter limbs -> motion-fins-atlas.webp (1024x1024)
    fins_items: list[tuple[str, Image.Image, dict, int]] = []

    fins_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "motion-fish-fins.jpg"), "magenta")
    fin_parts = extract_components(fins_rgba, min_area=1800)
    # Sort into 4 rows (pearl, gold, sumi, aqua) x 3 cols (pectoral-l, pectoral-r, caudal)
    fin_parts.sort(key=lambda p: (p[0][1] // 220, p[0][0]))
    palettes = ["pearl", "gold", "sumi", "aqua"]
    roles = ["pectoral-1", "pectoral-2", "caudal"]
    for idx, (_box, spr) in enumerate(fin_parts[:12]):
        pal = palettes[idx // 3]
        role = roles[idx % 3]
        pivot = [0.08, 0.5] if role == "caudal" else [0.1, 0.72]
        fins_items.append((f"fin-{pal}-{role}", spr, {"group": "fish-fin", "palette": pal, "role": role, "pivot": pivot}, 188))

    # Extract ONLY bottom row's 4 pristine soft ground shadow silhouettes from motion-shadows-blur.jpg
    sh_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "motion-shadows-blur.jpg"), "magenta")
    sh_parts = [p for p in extract_components(sh_rgba, min_area=2000) if p[0][1] > 480]
    sh_parts.sort(key=lambda p: p[0][0])
    shadow_names = ["shadow-bird-perch", "shadow-bird-glide", "shadow-cat-curl", "shadow-fish"]
    for name, (_box, spr) in zip(shadow_names, sh_parts[:4]):
        fins_items.append((name, spr, {"group": "shadow", "anchor": [0.5, 0.5]}, 210))

    # Extract dragonfly wings (top-left y<330, x<540), frog kicking legs (380<x<680, 320<y<690), and jellyfish tentacles (y>660, x>400)
    cl_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "motion-critter-limbs.jpg"), "magenta")
    cl_parts = extract_components(cl_rgba, min_area=1000)
    df_idx = frog_idx = jelly_idx = 0
    for box, spr in sorted(cl_parts, key=lambda p: (p[0][1], p[0][0])):
        x0, y0, x1, y1 = box
        cx, cy = (x0 + x1) * 0.5, (y0 + y1) * 0.5
        if cy < 320 and cx < 540:
            df_idx += 1
            fins_items.append((f"dragonfly-wing-{df_idx}", spr, {"group": "dragonfly-wing", "pivot": [0.05, 0.5]}, 170))
        elif 330 < cx < 690 and 310 < cy < 690:
            frog_idx += 1
            fins_items.append((f"frog-leg-{frog_idx}", spr, {"group": "frog-leg", "pivot": [0.5, 0.08]}, 140))
        elif cy > 650 and cx > 400:
            jelly_idx += 1
            fins_items.append((f"jelly-tentacle-{jelly_idx}", spr, {"group": "jelly-tentacle", "pivot": [0.5, 0.05]}, 210))

    fins_atlas, fins_meta, sc = pack_auto_shelf(fins_items, 1024, 1024, pad=4)
    fins_sz = save_webp_under_budget(fins_atlas, OUT_3D / "motion-fins-atlas.webp", 150)
    fins_meta["file"] = "motion-fins-atlas.webp"
    (OUT_3D / "motion-fins-atlas.json").write_text(json.dumps(fins_meta, indent=2) + "\n")
    qa_tiles.append((f"motion-fins ({len(fins_meta['sprites'])}sp, {fins_sz/1024:.1f}KB)", fins_atlas))
    print(f"  [motion] motion-fins-atlas.webp ({len(fins_meta['sprites'])} sprites, scale {sc:.2f}) -> {fins_sz/1024:.1f} KB")

    # 10b. Articulated cat paws & furry tails -> motion-cat-parts.webp (1024x512)
    cp_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "motion-cat-parts.jpg"), "cyan")
    cp_parts = extract_components(cp_rgba, min_area=2500)
    paws = sorted([p for p in cp_parts if p[0][1] < 480], key=lambda p: p[0][0])[:5]
    tails = sorted([p for p in cp_parts if p[0][1] >= 480], key=lambda p: p[0][0])[:5]
    coat_order = ["ginger-tabby", "calico", "tuxedo", "siamese", "grey-tabby"]
    cat_part_items: list[tuple[str, Image.Image, dict, int]] = []
    for coat, (_b, spr) in zip(coat_order, paws):
        cat_part_items.append((f"paw-{coat}", spr, {"group": "paw", "coat": coat, "pivot": [0.5, 0.94]}, 240))
    for coat, (_b, spr) in zip(coat_order, tails):
        cat_part_items.append((f"tail-{coat}", spr, {"group": "tail", "coat": coat, "pivot": [0.5, 0.94]}, 230))
    cp_atlas, cp_meta, sc = pack_auto_shelf(cat_part_items, 1024, 512, pad=6)
    cp_sz = save_webp_under_budget(cp_atlas, OUT_3D / "motion-cat-parts.webp", 90)
    cp_meta["file"] = "motion-cat-parts.webp"
    (OUT_3D / "motion-cat-parts.json").write_text(json.dumps(cp_meta, indent=2) + "\n")
    qa_tiles.append((f"cat-parts ({len(cp_meta['sprites'])}sp, {cp_sz/1024:.1f}KB)", cp_atlas))
    print(f"  [motion] motion-cat-parts.webp ({len(cp_meta['sprites'])} sprites, scale {sc:.2f}) -> {cp_sz/1024:.1f} KB")

    # 10c. Water ripples, splashes, wake arcs, mist & firefly glow -> motion-fx-atlas.webp (1024x512)
    # Use global magenta un-mixing key so interior ripple holes & soft translucent mist/firefly glow have ZERO pink fringe
    fx_raw = Image.open(RAW / "motion-splashes-ripples.jpg")
    fx_rgba = global_magenta_fx_key(fx_raw)
    fx_crops = [
        ("ripple-1", (70, 50, 380, 320), "ripple"),
        ("ripple-2", (385, 50, 670, 320), "ripple"),
        ("splash-1", (75, 315, 375, 520), "splash"),
        ("splash-2", (375, 315, 650, 520), "splash"),
        ("wake-foam", (655, 325, 945, 515), "wake"),
        ("ripple-3", (110, 515, 345, 705), "ripple"),
        ("mist-1", (360, 520, 655, 705), "mist"),
        ("mist-2", (360, 710, 585, 930), "mist"),
        ("firefly-glow", (715, 705, 945, 945), "firefly-glow"),
    ]
    fx_items: list[tuple[str, Image.Image, dict, int]] = []
    for name, box, grp in fx_crops:
        sub = fx_rgba.crop(box)
        bb = sub.getbbox()
        if bb:
            sub = sub.crop(bb)
        fx_items.append((name, sub, {"group": grp, "anchor": [0.5, 0.5]}, 235))
    fx_atlas, fx_meta, sc = pack_auto_shelf(fx_items, 1024, 512, pad=6)
    fx_sz = save_webp_under_budget(fx_atlas, OUT_3D / "motion-fx-atlas.webp", 95)
    fx_meta["file"] = "motion-fx-atlas.webp"
    (OUT_3D / "motion-fx-atlas.json").write_text(json.dumps(fx_meta, indent=2) + "\n")
    qa_tiles.append((f"motion-fx ({len(fx_meta['sprites'])}sp, {fx_sz/1024:.1f}KB)", fx_atlas))
    print(f"  [motion] motion-fx-atlas.webp ({len(fx_meta['sprites'])} sprites, scale {sc:.2f}) -> {fx_sz/1024:.1f} KB")

    # 10d. Seamless additive caustics (512px) + seamless starry night sky (1024px)
    caustics_im = make_seamless(Image.open(RAW / "fx-water-caustics.jpg"), 512)
    c_sz = save_webp_under_budget(caustics_im, OUT_3D / "fx-water-caustics.webp", 55)
    qa_tiles.append((f"fx-caustics ({c_sz/1024:.1f}KB)", caustics_im))
    print(f"  [fx] fx-water-caustics.webp 512px -> {c_sz/1024:.1f} KB")

    night_im = make_seamless(Image.open(RAW / "fx-night-sky.jpg"), 1024)
    n_sz = save_webp_under_budget(night_im, OUT_3D / "fx-night-sky.webp", 120)
    qa_tiles.append((f"fx-night-sky ({n_sz/1024:.1f}KB)", night_im))
    print(f"  [fx] fx-night-sky.webp 1024px -> {n_sz/1024:.1f} KB")

    # ------------------------------------------------------------------
    # WAVE 11 — 6 Nocturnal / Australian / Neotropical Birds (36 TOTAL) + Nocturnal Critters
    # ------------------------------------------------------------------
    birds_json_path = OUT_3D / "birds-atlas.json"
    birds_meta = json.loads(birds_json_path.read_text())
    for sp, mode, meta in NEW_BIRDS:
        raw_path = RAW / f"bird-{sp}.jpg"
        if sp == "toucanet":
            # Align toucanet's sideways fanned tail vertically (base at top) before packing
            rgba = adaptive_chroma_key_rgba(Image.open(raw_path), mode)
            parts = sorted(
                extract_components(rgba, min_area=4000),
                key=lambda item: (item[0][2] - item[0][0]) * (item[0][3] - item[0][1]),
                reverse=True,
            )[:3]
            by_x = sorted(parts, key=lambda item: item[0][0])
            b_copy = by_x[0][1].copy()
            right_two = sorted(by_x[1:], key=lambda item: item[0][1])
            w_copy = right_two[0][1].copy()
            t_copy = right_two[1][1].rotate(90, expand=True, resample=Image.Resampling.BICUBIC)
            bb = t_copy.getbbox()
            if bb:
                t_copy = t_copy.crop(bb)
            b_copy.thumbnail((236, 492), Image.Resampling.LANCZOS)
            w_copy.thumbnail((252, 236), Image.Resampling.LANCZOS)
            t_copy.thumbnail((248, 248), Image.Resampling.LANCZOS)
            atlas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
            bx, by = (248 - b_copy.width) // 2, (512 - b_copy.height) // 2
            wx, wy = 254, 10
            tx, ty = 254 + (250 - t_copy.width) // 2, 258
            atlas.paste(b_copy, (bx, by), b_copy)
            atlas.paste(w_copy, (wx, wy), w_copy)
            atlas.paste(t_copy, (tx, ty), t_copy)
            sz = save_webp_under_budget(atlas, OUT_3D / f"bird-{sp}.webp", 30)
            entry = {
                "file": f"bird-{sp}.webp", **meta, "kb": round(sz / 1024, 1),
                "parts": {
                    "body": rect_uv(bx, by, b_copy.width, b_copy.height, 512, 512, {"pivot": [0.5, 0.42]}),
                    "wing": rect_uv(wx, wy, w_copy.width, w_copy.height, 512, 512, {"pivot": [0.0, 0.35]}),
                    "tail": rect_uv(tx, ty, t_copy.width, t_copy.height, 512, 512, {"pivot": [0.5, 0.0]}),
                },
            }
        else:
            atlas, parts_meta, sz = pack_bird_sheet(raw_path, mode, OUT_3D / f"bird-{sp}.webp", budget_kb=30)
            entry = {"file": f"bird-{sp}.webp", **meta, "kb": round(sz / 1024, 1), "parts": parts_meta}
        birds_meta["species"][sp] = entry
        qa_tiles.append((f"bird-{sp} ({entry['kb']:.1f}KB)", atlas))
        print(f"  [bird] bird-{sp}.webp ({meta['region']}) -> {entry['kb']:.1f} KB")
    birds_json_path.write_text(json.dumps(birds_meta, indent=2) + "\n")

    # Nocturnal critters (6 creatures in 512x512)
    nc_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "critters-nocturnal.jpg"), "magenta")
    nc_parts = extract_components(nc_rgba, min_area=1200)
    nc_parts.sort(key=lambda p: (p[0][1] // 300, p[0][0]))
    nc_names = ["firefly", "luna-moth", "garden-moth", "pond-snail", "water-strider", "garden-gecko"]
    nc_items = []
    for name, (_b, spr) in zip(nc_names, nc_parts[:6]):
        nc_items.append((name, spr, {"group": "nocturnal", "anchor": [0.5, 0.5]}, 215))
    nc_atlas, nc_meta, sc = pack_auto_shelf(nc_items, 512, 512, pad=4)
    nc_sz = save_webp_under_budget(nc_atlas, OUT_3D / "critters-nocturnal-atlas.webp", 45)
    nc_meta["file"] = "critters-nocturnal-atlas.webp"
    (OUT_3D / "critters-nocturnal-atlas.json").write_text(json.dumps(nc_meta, indent=2) + "\n")
    qa_tiles.append((f"nocturnal ({len(nc_meta['sprites'])}sp, {nc_sz/1024:.1f}KB)", nc_atlas))
    print(f"  [critters] critters-nocturnal-atlas.webp ({len(nc_meta['sprites'])} sprites, scale {sc:.2f}) -> {nc_sz/1024:.1f} KB")

    # ------------------------------------------------------------------
    # WAVE 12 — 6 Exotic/Reef Fish Skins (22 TOTAL) + 4 Companion Furs & Faces (9 TOTAL)
    # ------------------------------------------------------------------
    fish_atlas = Image.new("RGB", (1024, 768))
    fish_sprites = {}
    for row, (top_id, bot_id, fname) in enumerate(EXOTIC_FISH):
        im = Image.open(RAW / fname).convert("RGB")
        w, h = im.size
        mid = h // 2
        pad_y = int(h * 0.03)
        halves = [
            (top_id, im.crop((0, pad_y, w, mid - pad_y))),
            (bot_id, im.crop((0, mid + pad_y, w, h - pad_y))),
        ]
        for col, (fid, crop) in enumerate(halves):
            tile = crop.resize((512, 256), Image.Resampling.LANCZOS)
            x, y = col * 512, row * 256
            fish_atlas.paste(tile, (x, y))
            fish_sprites[fid] = rect_uv(x, y, 512, 256, 1024, 768, {"wave": "12"})
    fe_sz = save_webp_under_budget(fish_atlas, OUT_3D / "fish-exotic-atlas.webp", 140)
    (OUT_3D / "fish-exotic-atlas.json").write_text(json.dumps({
        "file": "fish-exotic-atlas.webp", "width": 1024, "height": 768, "sprites": fish_sprites,
    }, indent=2) + "\n")
    qa_tiles.append((f"fish-exotic (6, {fe_sz/1024:.1f}KB)", fish_atlas))
    print(f"  [fish] fish-exotic-atlas.webp (6 skins) -> {fe_sz/1024:.1f} KB")

    # 4 Companion Furs + 2x2 Companion Faces
    cat_json_path = OUT_3D / "cat-atlas.json"
    cat_meta = json.loads(cat_json_path.read_text())
    for cid, raw_name, out_name in COMPANION_FURS:
        fur = make_seamless(Image.open(RAW / raw_name), 512)
        f_sz = save_webp_under_budget(fur, OUT_3D / out_name, 40)
        cat_meta["coats"][cid] = {
            "fur": out_name,
            "furKb": round(f_sz / 1024, 1),
            "faces": "pet-companions-faces.webp",
            "faceSprite": cid,
            "wave": "12",
        }
        qa_tiles.append((f"fur-{cid} ({f_sz/1024:.1f}KB)", fur))
        print(f"  [companion] {out_name} -> {f_sz/1024:.1f} KB")

    pf_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "pet-companions-faces.jpg"), "cyan")
    pf_parts = extract_components(pf_rgba, min_area=5000)
    pf_parts.sort(key=lambda p: (p[0][1] // 450, p[0][0]))
    pf_atlas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    pf_sprites = {}
    pf_labels = ["tortoiseshell", "ragdoll", "shiba-inu", "red-panda"]
    for idx, (label, (_b, spr)) in enumerate(zip(pf_labels, pf_parts[:4])):
        s = spr.copy()
        s.thumbnail((236, 236), Image.Resampling.LANCZOS)
        cx, cy = (idx % 2) * 256, (idx // 2) * 256
        x = cx + (256 - s.width) // 2
        y = cy + (256 - s.height) // 2
        pf_atlas.paste(s, (x, y), s)
        pf_sprites[label] = rect_uv(x, y, s.width, s.height, 512, 512)
    pf_sz = save_webp_under_budget(pf_atlas, OUT_3D / "pet-companions-faces.webp", 45)
    cat_meta["companionFaces"] = {
        "file": "pet-companions-faces.webp", "width": 512, "height": 512,
        "kb": round(pf_sz / 1024, 1), "sprites": pf_sprites,
    }
    cat_json_path.write_text(json.dumps(cat_meta, indent=2) + "\n")
    qa_tiles.append((f"companion-faces ({pf_sz/1024:.1f}KB)", pf_atlas))
    print(f"  [companion] pet-companions-faces.webp (4 companions) -> {pf_sz/1024:.1f} KB")

    # ------------------------------------------------------------------
    # WAVE 13 — Room 5 Zen Courtyard + Interactive Pond Toys + 16 Painted Field-Guide UI Icons
    # ------------------------------------------------------------------
    zg_im = make_seamless(Image.open(RAW / "tx-zen-gravel.jpg"), 1024)
    zg_sz = save_webp_under_budget(zg_im, OUT_3D / "tx-zen-gravel.webp", 120)
    qa_tiles.append((f"tx-zen-gravel ({zg_sz/1024:.1f}KB)", zg_im))
    print(f"  [tex] tx-zen-gravel.webp 1024px -> {zg_sz/1024:.1f} KB")

    tw_im = make_seamless(Image.open(RAW / "tx-tatami-wood.jpg"), 512)
    tw_sz = save_webp_under_budget(tw_im, OUT_3D / "tx-tatami-wood.webp", 45)
    qa_tiles.append((f"tx-tatami-wood ({tw_sz/1024:.1f}KB)", tw_im))
    print(f"  [tex] tx-tatami-wood.webp 512px -> {tw_sz/1024:.1f} KB")

    zen_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-zen-courtyard.jpg"), "magenta")
    zen_parts = extract_components(zen_rgba, min_area=1200)
    zen_items = [(f"zen-{i}", spr, {"group": "zen", "anchor": [0.5, 0.5]}, 220) for i, (_b, spr) in enumerate(zen_parts, 1)]
    zen_atlas, zen_meta, sc = pack_auto_shelf(zen_items, 1024, 512, pad=5)
    zen_sz = save_webp_under_budget(zen_atlas, OUT_3D / "room-zen-atlas.webp", 95)
    zen_meta["file"] = "room-zen-atlas.webp"
    (OUT_3D / "room-zen-atlas.json").write_text(json.dumps(zen_meta, indent=2) + "\n")
    qa_tiles.append((f"room-zen ({len(zen_meta['sprites'])}sp, {zen_sz/1024:.1f}KB)", zen_atlas))
    print(f"  [room] room-zen-atlas.webp ({len(zen_meta['sprites'])} sprites, scale {sc:.2f}) -> {zen_sz/1024:.1f} KB")

    # Toys: crop cleanly by 3x3 layout cells (keeping koi pellets together as one sprite!)
    toys_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-pond-toys.jpg"), "cyan")
    toy_cells = [
        ("origami-crane", (130, 110, 380, 340)),
        ("toy-sailboat", (400, 90, 635, 340)),
        ("clay-diya", (670, 130, 880, 340)),
        ("lotus-candle", (130, 390, 380, 610)),
        ("yarn-ball", (415, 385, 625, 600)),
        ("koi-windchime", (700, 345, 885, 610)),
        ("brass-bell", (155, 650, 305, 855)),
        ("koi-pellets", (305, 725, 415, 845)),
        ("paper-boat", (415, 685, 645, 835)),
        ("bamboo-fan", (675, 615, 880, 890)),
    ]
    toy_items = []
    for name, box in toy_cells:
        sub = toys_rgba.crop(box)
        bb = sub.getbbox()
        if bb:
            sub = sub.crop(bb)
        toy_items.append((name, sub, {"group": "toy", "anchor": [0.5, 0.5]}, 225))
    toys_atlas, toys_meta, sc = pack_auto_shelf(toy_items, 1024, 512, pad=6)
    toys_sz = save_webp_under_budget(toys_atlas, OUT_3D / "toys-atlas.webp", 90)
    toys_meta["file"] = "toys-atlas.webp"
    (OUT_3D / "toys-atlas.json").write_text(json.dumps(toys_meta, indent=2) + "\n")
    qa_tiles.append((f"pond-toys ({len(toys_meta['sprites'])}sp, {toys_sz/1024:.1f}KB)", toys_atlas))
    print(f"  [toys] toys-atlas.webp ({len(toys_meta['sprites'])} sprites, scale {sc:.2f}) -> {toys_sz/1024:.1f} KB")

    # 16 Painted Field-Guide UI Icons (clean 4x4 grid crop -> 512x512 crisp 128px cells)
    ui_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "ui-fieldguide-icons.jpg"), "cyan")
    ui_names = [
        "sun", "moon", "rain", "snow",
        "blossom", "autumn-leaf", "binoculars", "quill",
        "journal", "seed-packet", "watering-can", "camera",
        "music-note", "cat-paw", "koi-fish", "compass",
    ]
    ui_atlas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    ui_sprites = {}
    uw, uh = ui_rgba.size
    cw, ch = uw // 4, uh // 4
    for idx, name in enumerate(ui_names):
        r, c = idx // 4, idx % 4
        cell = ui_rgba.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
        bb = cell.getbbox()
        if bb:
            cell = cell.crop(bb)
        cell.thumbnail((116, 116), Image.Resampling.LANCZOS)
        x = c * 128 + (128 - cell.width) // 2
        y = r * 128 + (128 - cell.height) // 2
        ui_atlas.paste(cell, (x, y), cell)
        ui_sprites[name] = rect_uv(x, y, cell.width, cell.height, 512, 512)
    ui_sz = save_webp_under_budget(ui_atlas, OUT_3D / "ui-icons-atlas.webp", 65)
    (OUT_3D / "ui-icons-atlas.json").write_text(json.dumps({
        "file": "ui-icons-atlas.webp", "width": 512, "height": 512, "sprites": ui_sprites,
    }, indent=2) + "\n")
    qa_tiles.append((f"ui-icons (16, {ui_sz/1024:.1f}KB)", ui_atlas))
    print(f"  [ui] ui-icons-atlas.webp (16 icons) -> {ui_sz/1024:.1f} KB")

    # Add Night Style Anchor to QA sheet too
    qa_tiles.append(("anchor-night", Image.open(RAW / "style-anchor-night.jpg").convert("RGB")))

    build_qa_sheet(qa_tiles, QA_OUT, cols=6, cell=240)
    print(f"Wrote Waves 10-13 QA contact sheet -> {QA_OUT}")


if __name__ == "__main__":
    main()
