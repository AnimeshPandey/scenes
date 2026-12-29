#!/usr/bin/env python3
"""
Pack Waves 5–9 (expanded birds, fish, pond critters, resident cat coats,
River/Mountain/Reef rooms, planting mechanic, shader theme papers, and
Steamworks / Wallpaper Workshop store art) from `raw-assets/wave5-9/` into
`assets/3d/` and `store-art/`.

Run from repo root:
    python3 tools/assets/pack_waves5_9.py
"""
from __future__ import annotations

import json
from pathlib import Path
from PIL import Image, ImageOps

from pipeline import (
    adaptive_chroma_key_rgba,
    build_qa_sheet,
    extract_components,
    make_seamless,
    pack_bird_sheet,
    pack_shelf,
    rect_uv,
    save_webp_under_budget,
)

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / "raw-assets" / "wave5-9"
OUT_3D = ROOT / "assets" / "3d"
OUT_STORE = ROOT / "store-art"
QA_DIR = Path("/Users/animeshpandey/casebook-work/assets-wave1")

WAVE5_BIRDS = [
    ("kingfisher", "magenta", {"wave": "5a", "region": "asia", "sex": "any", "season": "all", "rooms": ["pond", "river"]}),
    ("white-eye", "magenta", {"wave": "5a", "region": "asia", "sex": "any", "season": "spring", "rooms": ["pond"]}),
    ("japanese-tit", "magenta", {"wave": "5a", "region": "asia", "sex": "any", "season": "all", "rooms": ["pond", "mountain"]}),
    ("azure-magpie", "magenta", {"wave": "5a", "region": "asia", "sex": "any", "season": "all", "rooms": ["pond", "river"]}),
    ("hoopoe", "cyan", {"wave": "5a", "region": "india", "sex": "any", "season": "spring", "rooms": ["pond"]}),
    ("barbet", "cyan", {"wave": "5a", "region": "india", "sex": "any", "season": "all", "rooms": ["pond"]}),
]

WAVE5_FISH_SHEETS = [
    ("fish-koi-extra1.jpg", "cyan", ("shusui", "pond"), ("kujaku", "pond")),
    ("fish-koi-extra2.jpg", "cyan", ("hi-utsuri", "pond"), ("platinum-ogon", "pond")),
    ("fish-stream-trout.jpg", "magenta", ("brook-trout", "river"), ("golden-mahseer", "river")),
    ("fish-reef-pair.jpg", "magenta", ("clownfish", "reef"), ("blue-tang", "reef")),
]

SEAMLESS_TEXTURES = [
    # Room 2 — River
    ("tx-river-bed", "tx-river-bed.jpg", 1024, 120, "room-river"),
    ("tx-river-slate", "tx-river-slate.jpg", 512, 40, "room-river"),
    # Room 3 — Mountain Lake
    ("tx-lake-bed", "tx-lake-bed.jpg", 1024, 120, "room-mountain"),
    ("tx-granite", "tx-granite.jpg", 512, 40, "room-mountain"),
    ("tx-aurora-sky", "cards-aurora-sky.jpg", 1024, 110, "room-mountain"),
    # Room 4 — Coral Reef
    ("tx-reef-sand", "tx-reef-sand.jpg", 1024, 120, "room-reef"),
    # Wave 7 — Planting soil bed
    ("tx-soil-bed", "plant-soil-bed.jpg", 512, 40, "planting"),
    # Wave 8 — Whole-scene shader theme papers
    ("tx-theme-woodblock", "tx-theme-woodblock.jpg", 512, 35, "themes"),
    ("tx-theme-linen", "tx-theme-linen.jpg", 512, 35, "themes"),
    ("tx-theme-blueprint", "tx-theme-blueprint.jpg", 512, 35, "themes"),
    ("tx-theme-papercut", "tx-theme-papercut.jpg", 512, 35, "themes"),
]

ALT_CAT_FURS = [
    ("calico", "cat-calico-fur.jpg"),
    ("tuxedo", "cat-tuxedo-fur.jpg"),
    ("siamese", "cat-siamese-fur.jpg"),
    ("grey-tabby", "cat-grey-tabby-fur.jpg"),
]


def pack_auto_shelf(
    named_sprites: list[tuple[str, Image.Image, dict, int]],
    atlas_w: int,
    atlas_h: int,
    pad: int = 4,
) -> tuple[Image.Image, dict, float]:
    """Iteratively adjust scale down from 1.0 until all sprites fit cleanly inside (atlas_w, atlas_h)."""
    scale = 1.0
    while scale >= 0.48:
        items = []
        for name, spr, extra, max_dim in named_sprites:
            dim = max(24, int(round(max_dim * scale)))
            s = spr.copy()
            s.thumbnail((dim, dim), Image.Resampling.LANCZOS)
            items.append((name, s, extra))
        try:
            atlas, meta = pack_shelf(items, atlas_w, atlas_h, pad=pad)
            return atlas, meta, scale
        except RuntimeError:
            scale -= 0.05
    raise RuntimeError(f"Could not fit {len(named_sprites)} sprites into {atlas_w}x{atlas_h}")


def crop_cover(im: Image.Image, tw: int, th: int, center: tuple[float, float] = (0.5, 0.5)) -> Image.Image:
    return ImageOps.fit(im.convert("RGB"), (tw, th), method=Image.Resampling.LANCZOS, centering=center)


def trim_white_letterbox(im: Image.Image, thresh: int = 246) -> Image.Image:
    """Trim pure-white top/bottom letterbox bars from wide panoramic key art."""
    rgb = im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    y0 = 0
    while y0 < h // 2:
        row_nonwhite = sum(1 for x in range(0, w, 4) if min(px[x, y0]) < thresh)
        if row_nonwhite > w // 12:
            break
        y0 += 1
    y1 = h - 1
    while y1 > h // 2:
        row_nonwhite = sum(1 for x in range(0, w, 4) if min(px[x, y1]) < thresh)
        if row_nonwhite > w // 12:
            break
        y1 -= 1
    # Step 4px inward for crisp edge
    return rgb.crop((0, min(y0 + 4, h // 2), w, max(y1 - 4, h // 2 + 1)))


def main() -> None:
    OUT_3D.mkdir(parents=True, exist_ok=True)
    OUT_STORE.mkdir(parents=True, exist_ok=True)
    qa_tiles: list[tuple[str, Image.Image]] = []

    # ------------------------------------------------------------------
    # 1. Wave 5a: 6 new birds -> append to birds-atlas.json (total 30!)
    # ------------------------------------------------------------------
    birds_path = OUT_3D / "birds-atlas.json"
    birds_meta = json.loads(birds_path.read_text())
    for sp, mode, meta in WAVE5_BIRDS:
        out_p = OUT_3D / f"bird-{sp}.webp"
        atlas, parts_meta, sz = pack_bird_sheet(RAW / f"bird-{sp}.jpg", mode, out_p, budget_kb=30)
        birds_meta["species"][sp] = {
            "file": f"bird-{sp}.webp",
            **meta,
            "kb": round(sz / 1024, 1),
            "parts": parts_meta,
        }
        qa_tiles.append((f"bird-{sp} ({sz/1024:.1f}KB)", atlas))
        print(f"  [bird] bird-{sp}.webp -> {sz/1024:.1f} KB")
    birds_path.write_text(json.dumps(birds_meta, indent=2) + "\n")

    # ------------------------------------------------------------------
    # 2. Wave 5b: 8 new fish skins -> fish-extra-atlas.webp (1024x1280)
    # ------------------------------------------------------------------
    fish_canvas = Image.new("RGB", (1024, 1280), (255, 255, 255))
    fish_meta = {"width": 1024, "height": 1280, "skinSize": [512, 320], "sprites": {}}
    slot = 0
    for fname, mode, top_spec, bot_spec in WAVE5_FISH_SHEETS:
        rgba = adaptive_chroma_key_rgba(Image.open(RAW / fname), mode)
        parts = extract_components(rgba, min_area=40000)
        parts.sort(key=lambda item: item[0][1])
        assert len(parts) >= 2, f"Expected 2 fish swatches in {fname}, got {len(parts)}"
        for (vname, habitat), (_, spr) in zip((top_spec, bot_spec), parts[:2]):
            sw, sh = spr.size
            trimmed = spr.crop((6, 6, max(7, sw - 6), max(7, sh - 6))).convert("RGB")
            skin = trimmed.resize((512, 320), Image.Resampling.LANCZOS)
            col, row = slot % 2, slot // 2
            x, y = col * 512, row * 320
            fish_canvas.paste(skin, (x, y))
            fish_meta["sprites"][vname] = {
                **rect_uv(x, y, 512, 320, 1024, 1280),
                "habitat": habitat,
                "wave": "5b",
            }
            slot += 1
    f_sz = save_webp_under_budget(fish_canvas, OUT_3D / "fish-extra-atlas.webp", budget_kb=150)
    (OUT_3D / "fish-extra-atlas.json").write_text(json.dumps(fish_meta, indent=2) + "\n")
    qa_tiles.append((f"fish-extra (8, {f_sz/1024:.1f}KB)", fish_canvas))
    print(f"  [fish] fish-extra-atlas.webp (8 skins) -> {f_sz/1024:.1f} KB")

    # ------------------------------------------------------------------
    # 3. Wave 5b: Pond critters -> critters-atlas.webp (512x512, <=45 KB)
    # ------------------------------------------------------------------
    crit_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "critters-pond.jpg"), "magenta")
    crit_parts = extract_components(crit_rgba, min_area=2000)
    assert len(crit_parts) == 7, f"Expected 7 critters, got {len(crit_parts)}"
    crit_names = [
        ("dragonfly-blue", "dragonfly", 164),
        ("dragonfly-amber", "dragonfly", 164),
        ("damselfly-green", "dragonfly", 156),
        ("butterfly-blue", "butterfly", 148),
        ("butterfly-gold", "butterfly", 148),
        ("frog-green", "amphibian", 136),
        ("turtle-painted", "reptile", 148),
    ]
    crit_items = [
        (name, spr, {"group": grp, "anchor": [0.5, 0.5]}, dim)
        for (name, grp, dim), (_, spr) in zip(crit_names, crit_parts)
    ]
    crit_atlas, crit_meta, c_scale = pack_auto_shelf(crit_items, 512, 512, pad=4)
    c_sz = save_webp_under_budget(crit_atlas, OUT_3D / "critters-atlas.webp", budget_kb=45)
    (OUT_3D / "critters-atlas.json").write_text(json.dumps(crit_meta, indent=2) + "\n")
    qa_tiles.append((f"critters (7, {c_sz/1024:.1f}KB)", crit_atlas))
    print(f"  [critters] critters-atlas.webp (7 sprites, scale {c_scale:.2f}) -> {c_sz/1024:.1f} KB")

    # ------------------------------------------------------------------
    # 4. Wave 5c: Alternate resident cat coats + faces -> update cat-atlas.json
    # ------------------------------------------------------------------
    cat_meta = json.loads((OUT_3D / "cat-atlas.json").read_text())
    cat_meta.setdefault("coats", {})
    cat_meta["coats"]["ginger-tabby"] = {
        "fur": cat_meta["fur"]["file"],
        "faces": cat_meta["faces"]["file"],
        "wave": "1",
    }
    for coat_id, fname in ALT_CAT_FURS:
        raw_fur = Image.open(RAW / fname)
        if coat_id == "tuxedo":
            # Use upper velvety charcoal-black band so toroidal wrapping produces an even sleek tuxedo coat
            rw, rh = raw_fur.size
            raw_fur = raw_fur.crop((0, 0, rw, int(rh * 0.72)))
        fur_im = make_seamless(raw_fur, 512)
        out_p = OUT_3D / f"cat-{coat_id}-fur.webp"
        sz = save_webp_under_budget(fur_im, out_p, budget_kb=40)
        cat_meta["coats"][coat_id] = {
            "fur": f"cat-{coat_id}-fur.webp",
            "furKb": round(sz / 1024, 1),
            "faces": "cat-alt-faces.webp",
            "faceSprite": coat_id,
            "wave": "5c",
        }
        qa_tiles.append((f"cat-{coat_id} ({sz/1024:.1f}KB)", fur_im))
        print(f"  [cat] cat-{coat_id}-fur.webp -> {sz/1024:.1f} KB")

    alt_faces_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cat-alt-faces.jpg"), "cyan")
    af_parts = extract_components(alt_faces_rgba, min_area=5000)
    # Sort strictly: top row (y < 512) L->R, bottom row (y >= 512) L->R
    af_parts.sort(key=lambda item: (0 if item[0][1] < 512 else 1, item[0][0]))
    assert len(af_parts) == 4, f"Expected 4 alt cat faces, got {len(af_parts)}"
    af_names = ["calico", "tuxedo", "siamese", "grey-tabby"]
    af_canvas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    af_sprites = {}
    for idx, (cname, (_, spr)) in enumerate(zip(af_names, af_parts)):
        s = spr.copy()
        s.thumbnail((236, 236), Image.Resampling.LANCZOS)
        col, row = idx % 2, idx // 2
        fx = col * 256 + (256 - s.width) // 2
        fy = row * 256 + (256 - s.height) // 2
        af_canvas.paste(s, (fx, fy), s)
        af_sprites[cname] = {**rect_uv(fx, fy, s.width, s.height, 512, 512), "anchor": [0.5, 0.5]}
    af_sz = save_webp_under_budget(af_canvas, OUT_3D / "cat-alt-faces.webp", budget_kb=35)
    cat_meta["altFaces"] = {
        "file": "cat-alt-faces.webp",
        "width": 512,
        "height": 512,
        "kb": round(af_sz / 1024, 1),
        "sprites": af_sprites,
    }
    (OUT_3D / "cat-atlas.json").write_text(json.dumps(cat_meta, indent=2) + "\n")
    qa_tiles.append((f"cat-alt-faces ({af_sz/1024:.1f}KB)", af_canvas))
    print(f"  [cat] cat-alt-faces.webp (4 coats) -> {af_sz/1024:.1f} KB")

    # ------------------------------------------------------------------
    # 5. Seamless Room, Soil & Theme Textures (11 textures)
    # ------------------------------------------------------------------
    tex_sizes: dict[str, dict] = {}
    for tex_id, fname, sz_px, budget_kb, pack in SEAMLESS_TEXTURES:
        im = make_seamless(Image.open(RAW / fname), sz_px)
        out_p = OUT_3D / f"{tex_id}.webp"
        b = save_webp_under_budget(im, out_p, budget_kb=budget_kb)
        tex_sizes[tex_id] = {"file": f"{tex_id}.webp", "width": sz_px, "height": sz_px, "kb": round(b / 1024, 1), "pack": pack}
        qa_tiles.append((f"{tex_id} ({b/1024:.1f}KB)", im))
        print(f"  [tex] {tex_id}.webp {sz_px}px -> {b/1024:.1f} KB (budget {budget_kb} KB)")

    # ------------------------------------------------------------------
    # 6. Wave 6: Room 2 (River), Room 3 (Mountain), Room 4 (Reef) sprite atlases
    # ------------------------------------------------------------------
    # 6a. River atlas (flora + stones + driftwood + 3 unique foam motifs)
    river_items: list[tuple[str, Image.Image, dict, int]] = []
    rf_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-river-flora.jpg"), "magenta")
    rf_parts = extract_components(rf_rgba, min_area=2000)
    r_idx = 0
    for (x0, y0, x1, y1), spr in rf_parts:
        # Skip the stray brown bird in bottom-right corner
        if x0 > 640 and y0 > 620:
            continue
        r_idx += 1
        river_items.append((f"river-prop-{r_idx}", spr, {"group": "flora-stone", "anchor": [0.5, 0.5]}, 146))
    foam_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-river-foam.jpg"), "magenta")
    foam_parts = extract_components(foam_rgba, min_area=2000)
    # Keep top row (3 unique foam motifs: ribbon, boulder-wake, eddy-curl)
    top_foam = [p for p in foam_parts if p[0][1] < 380]
    top_foam.sort(key=lambda item: item[0][0])
    for fname_id, (_, spr) in zip(("foam-ribbon", "foam-wake", "foam-eddy"), top_foam[:3]):
        river_items.append((fname_id, spr, {"group": "foam", "anchor": [0.5, 0.5]}, 140))
    river_atlas, river_meta, r_sc = pack_auto_shelf(river_items, 512, 512, pad=4)
    riv_sz = save_webp_under_budget(river_atlas, OUT_3D / "room-river-atlas.webp", budget_kb=60)
    (OUT_3D / "room-river-atlas.json").write_text(json.dumps(river_meta, indent=2) + "\n")
    qa_tiles.append((f"room-river ({len(river_meta['sprites'])}sp, {riv_sz/1024:.1f}KB)", river_atlas))
    print(f"  [room] room-river-atlas.webp ({len(river_meta['sprites'])} sprites, scale {r_sc:.2f}) -> {riv_sz/1024:.1f} KB")

    # 6b. Mountain lake atlas (pine boughs, pine cones, heather, wildflowers)
    mf_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-mountain-flora.jpg"), "magenta")
    mf_parts = extract_components(mf_rgba, min_area=2000)
    mtn_items = [
        (f"mountain-prop-{i+1}", spr, {"group": "alpine-flora", "anchor": [0.5, 0.5]}, 142)
        for i, (_, spr) in enumerate(mf_parts)
    ]
    mtn_atlas, mtn_meta, m_sc = pack_auto_shelf(mtn_items, 512, 512, pad=4)
    mtn_sz = save_webp_under_budget(mtn_atlas, OUT_3D / "room-mountain-atlas.webp", budget_kb=60)
    (OUT_3D / "room-mountain-atlas.json").write_text(json.dumps(mtn_meta, indent=2) + "\n")
    qa_tiles.append((f"room-mountain ({len(mtn_meta['sprites'])}sp, {mtn_sz/1024:.1f}KB)", mtn_atlas))
    print(f"  [room] room-mountain-atlas.webp ({len(mtn_meta['sprites'])} sprites, scale {m_sc:.2f}) -> {mtn_sz/1024:.1f} KB")

    # 6c. Coral reef atlas (1024x1024: corals + shells + starfish + kelp + sea fans + sea glass + 4 jellyfish!)
    reef_items: list[tuple[str, Image.Image, dict, int]] = []
    corals_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-reef-corals.jpg"), "green", seed_dist=48.0, hi_dist=72.0)
    coral_parts = extract_components(corals_rgba, min_area=2500)
    for i, (_, spr) in enumerate(coral_parts):
        reef_items.append((f"coral-{i+1}", spr, {"group": "coral", "anchor": [0.5, 0.5]}, 164))

    kelp_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-reef-kelp.jpg"), "magenta")
    kelp_parts = extract_components(kelp_rgba, min_area=1200)
    for i, (_, spr) in enumerate(kelp_parts):
        grp = "seaglass" if max(spr.width, spr.height) < 110 else "kelp"
        reef_items.append((f"{grp}-{i+1}", spr, {"group": grp, "anchor": [0.5, 0.5]}, 146 if grp == "kelp" else 76))

    jelly_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "cards-jellyfish.jpg"), "magenta")
    jelly_parts = extract_components(jelly_rgba, min_area=5000)
    jelly_parts.sort(key=lambda item: (0 if item[0][1] < 512 else 1, item[0][0]))
    for jname, (_, spr) in zip(("jelly-moon", "jelly-nettle", "jelly-crystal", "jelly-ice"), jelly_parts[:4]):
        reef_items.append((jname, spr, {"group": "jellyfish", "anchor": [0.5, 0.5]}, 172))

    reef_atlas, reef_meta, rf_sc = pack_auto_shelf(reef_items, 1024, 1024, pad=4)
    reef_sz = save_webp_under_budget(reef_atlas, OUT_3D / "room-reef-atlas.webp", budget_kb=150)
    (OUT_3D / "room-reef-atlas.json").write_text(json.dumps(reef_meta, indent=2) + "\n")
    qa_tiles.append((f"room-reef ({len(reef_meta['sprites'])}sp, {reef_sz/1024:.1f}KB)", reef_atlas))
    print(f"  [room] room-reef-atlas.webp ({len(reef_meta['sprites'])} sprites, scale {rf_sc:.2f}) -> {reef_sz/1024:.1f} KB")

    # ------------------------------------------------------------------
    # 7. Wave 7: Planting & Wildlife-Gardening Mechanic Atlas (1024x1024)
    # ------------------------------------------------------------------
    plant_mech_items: list[tuple[str, Image.Image, dict, int]] = []

    pf_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "plant-stages-flower.jpg"), "cyan")
    pf_parts = extract_components(pf_rgba, min_area=3000)
    pf_parts.sort(key=lambda item: (0 if item[0][1] < 512 else 1, item[0][0]))
    pf_names = [
        ("stage-1-seeds", "growth", 152),
        ("stage-2-sprout", "growth", 152),
        ("stage-3-bud", "growth", 160),
        ("stage-4-bloom", "growth", 168),
        ("pot-empty", "pot", 148),
        ("pot-herb", "pot", 156),
        ("bloom-zinnia", "flower", 156),
        ("bloom-jasmine", "flower", 156),
    ]
    for (name, grp, dim), (_, spr) in zip(pf_names, pf_parts):
        plant_mech_items.append((name, spr, {"group": grp, "anchor": [0.5, 0.5]}, dim))

    ps_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "plant-stages-seed.jpg"), "magenta")
    ps_parts = extract_components(ps_rgba, min_area=3000)
    ps_parts.sort(key=lambda item: (item[0][1] // 320, item[0][0]))
    ps_names = [
        ("shrub-millet", "seed-plant", 156),
        ("shrub-sunflower", "seed-plant", 164),
        ("shrub-berry-1", "berry-plant", 156),
        ("shrub-berry-2", "berry-plant", 156),
        ("shrub-salvia", "nectar-plant", 156),
        ("feeder-clay", "feeder", 152),
        ("feeder-bamboo", "feeder", 152),
        ("shrub-oatgrass", "seed-plant", 156),
        ("sapling-guava", "tree", 156),
    ]
    for (name, grp, dim), (_, spr) in zip(ps_names, ps_parts):
        plant_mech_items.append((name, spr, {"group": grp, "anchor": [0.5, 0.5]}, dim))

    pt_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "plant-tools-decor.jpg"), "magenta")
    pt_parts = extract_components(pt_rgba, min_area=3000)
    pt_parts.sort(key=lambda item: (item[0][1] // 250, item[0][0]))
    pt_names = [
        ("tool-watering-can", "tool", 156),
        ("decor-birdbath", "decor", 164),
        ("decor-lantern", "decor", 148),
        ("decor-stepstone-1", "decor", 148),
        ("tool-seed-bowl", "tool", 132),
        ("tool-trowel-1", "tool", 132),
        ("tool-trowel-2", "tool", 132),
        ("decor-mat-1", "decor", 136),
        ("decor-mat-2", "decor", 136),
        ("decor-stepstone-2", "decor", 148),
        ("decor-celadon-dish", "decor", 132),
        ("decor-grass-tuft", "decor", 140),
    ]
    for (name, grp, dim), (_, spr) in zip(pt_names, pt_parts):
        plant_mech_items.append((name, spr, {"group": grp, "anchor": [0.5, 0.5]}, dim))

    pm_atlas, pm_meta, pm_sc = pack_auto_shelf(plant_mech_items, 1024, 1024, pad=4)
    pm_sz = save_webp_under_budget(pm_atlas, OUT_3D / "planting-atlas.webp", budget_kb=150)
    (OUT_3D / "planting-atlas.json").write_text(json.dumps(pm_meta, indent=2) + "\n")
    qa_tiles.append((f"planting ({len(pm_meta['sprites'])}sp, {pm_sz/1024:.1f}KB)", pm_atlas))
    print(f"  [planting] planting-atlas.webp ({len(pm_meta['sprites'])} sprites, scale {pm_sc:.2f}) -> {pm_sz/1024:.1f} KB")

    # ------------------------------------------------------------------
    # 8. Wave 9: Steamworks Store Capsules & Wallpaper Workshop Previews
    # ------------------------------------------------------------------
    wide_im = Image.open(RAW / "store-keyart-wide.jpg")
    hero_im = trim_white_letterbox(Image.open(RAW / "store-hero-panoramic.jpg"))
    vert_im = Image.open(RAW / "store-capsule-vertical.jpg")
    sq_im = Image.open(RAW / "store-preview-square.jpg")

    store_specs = [
        ("steam-header-920x430.png", crop_cover(wide_im, 920, 430, (0.55, 0.5)), "PNG"),
        ("steam-main-capsule-616x353.png", crop_cover(wide_im, 616, 353, (0.55, 0.5)), "PNG"),
        ("steam-small-capsule-462x174.png", crop_cover(hero_im, 462, 174, (0.55, 0.5)), "PNG"),
        ("steam-library-hero-1920x620.png", crop_cover(hero_im, 1920, 620, (0.5, 0.5)), "PNG"),
        ("steam-library-capsule-600x900.png", crop_cover(vert_im, 600, 900, (0.5, 0.5)), "PNG"),
        ("steam-page-bg-1438x810.jpg", crop_cover(wide_im, 1438, 810, (0.5, 0.5)), "JPEG"),
        ("workshop-preview-1024x1024.jpg", crop_cover(sq_im, 1024, 1024, (0.5, 0.5)), "JPEG"),
    ]
    store_manifest = {"generatedDate": "2026-12-29", "textFree": True, "assets": {}}
    for fname, out_im, fmt in store_specs:
        out_p = OUT_STORE / fname
        if fmt == "JPEG":
            out_im.save(out_p, "JPEG", quality=90, optimize=True)
        else:
            out_im.save(out_p, "PNG", optimize=True)
        kb = round(out_p.stat().st_size / 1024, 1)
        store_manifest["assets"][fname] = {"width": out_im.width, "height": out_im.height, "kb": kb}
        print(f"  [store] {fname} ({out_im.width}x{out_im.height}) -> {kb:.1f} KB")
    (OUT_STORE / "store-manifest.json").write_text(json.dumps(store_manifest, indent=2) + "\n")

    # Save visual QA contact sheet for ALL packed Waves 5–8 runtime assets
    build_qa_sheet(qa_tiles, QA_DIR / "qa-waves5-8.png", cols=6, cell=256)
    print(f"Wrote Waves 5-8 QA contact sheet -> {QA_DIR / 'qa-waves5-8.png'}")

    # Save visual QA sheet for Wave 9 Store & Alternate Style Anchors
    store_qa = [
        ("steam-header 920x430", crop_cover(wide_im, 512, 240, (0.55, 0.5))),
        ("steam-hero 1920x620", crop_cover(hero_im, 512, 166, (0.5, 0.5))),
        ("steam-vertical 600x900", crop_cover(vert_im, 340, 512, (0.5, 0.5))),
        ("workshop-sq 1024x1024", crop_cover(sq_im, 512, 512, (0.5, 0.5))),
        ("anchor-woodblock", Image.open(RAW / "style-anchor-woodblock.jpg").resize((512, 512), Image.Resampling.LANCZOS)),
        ("anchor-papercut", Image.open(RAW / "style-anchor-papercut.jpg").resize((512, 512), Image.Resampling.LANCZOS)),
    ]
    build_qa_sheet(store_qa, QA_DIR / "qa-wave9-store-and-styles.png", cols=3, cell=320)
    print(f"Wrote Wave 9 Store & Alt-Styles QA sheet -> {QA_DIR / 'qa-wave9-store-and-styles.png'}")


if __name__ == "__main__":
    main()
