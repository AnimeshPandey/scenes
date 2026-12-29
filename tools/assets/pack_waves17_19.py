#!/usr/bin/env python3
"""
Waves 17-19 asset packer for Scenes 3D & Live Web UI:
  - Wave 17: Side-profile natural-history Field Guide bird portraits (India 9 + Global 9),
             16 circular enamel collector/Steam achievement badges, bird action/hover/splash/feeding FX,
             App/PWA/Favicon/Steam icons, and 1200x630 OpenGraph social preview (og.jpg).
  - Wave 18: Seamless Three.js water micro-ripple normal map & dappled canopy leaf-shadow gobo,
             6 final iconic birds (Peacock, Flamingo, Swallow, Mandarin Duck, Snowy Owl, Golden Oriole -> 48 species!),
             and 2 courtyard fish skins (Platinum Butterfly Koi + Calico Oranda -> 26 total fish!).
  - Wave 19: Room 9 (Indian Monsoon Haveli Stepwell) & Room 10 (Victorian Conservatory Sunroom)
             + their 2 Full-HD 1920x1080 Steam Store screenshots (10 rooms total!).
"""
from __future__ import annotations

import json
import sys
from collections import deque
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps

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
RAW = REPO_ROOT / "raw-assets" / "wave17-19"
OUT_3D = REPO_ROOT / "assets" / "3d"
OUT_ICONS = REPO_ROOT / "assets" / "icons"
OUT_STORE = REPO_ROOT / "store-art"
QA_ASSETS = REPO_ROOT.parent / "qa-waves17-19.png"

NEW_BIRDS = [
    ("peacock", "magenta", {"wave": "18", "region": "india", "sex": "male", "season": "monsoon"}),
    ("flamingo", "cyan", {"wave": "18", "region": "coastal", "sex": "any", "season": "all"}),
    ("swallow", "magenta", {"wave": "18", "region": "uk", "sex": "any", "season": "spring"}),
    ("mandarin-duck", "cyan", {"wave": "18", "region": "asia", "sex": "male", "season": "all"}),
    ("snowy-owl", "magenta", {"wave": "18", "region": "us", "sex": "any", "season": "winter"}),
    ("oriole", "magenta", {"wave": "18", "region": "india", "sex": "male", "season": "spring"}),
]

INDIA_PORTRAITS = [
    "bulbul", "myna", "sparrow",
    "parakeet", "robin", "sunbird",
    "cuckoo", "owl", "kingfisher",
]

GLOBAL_PORTRAITS = [
    "cardinal", "bluejay", "european-robin",
    "white-eye", "kookaburra", "fairywren",
    "quetzal", "lilac-roller", "puffin",
]

BADGE_IDS = [
    "first-visitor", "monsoon-dawn", "diwali-night", "aurora-watcher",
    "zen-master", "reef-diver", "night-owl", "green-thumb",
    "cat-whisperer", "koi-keeper", "tidepool-explorer", "biolum-dreamer",
    "rainforest-naturalist", "global-birder", "four-seasons", "haveli-courtyard",
]

ACTION_IDS = [
    ("kingfisher-plunge", "splash"), ("bathing-spray", "splash"), ("koi-food-pellets", "food"),
    ("nibble-bubbles", "ripple"), ("hover-hummingbird", "hover"), ("hover-sunbird", "hover"),
    ("bird-sleeping", "perch"), ("floating-petals", "flora"), ("duck-wake", "ripple"),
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


def border_floodfill_cream_rgba(im: Image.Image, bg: tuple[float, float, float], tol: float = 42.0) -> Image.Image:
    """Pad cell with 2px of global paper bg, then BFS from perimeter so even edge-touching tails clear 100% cleanly."""
    rgb0 = im.convert("RGB")
    w0, h0 = rgb0.size
    pad = 2
    w, h = w0 + pad * 2, h0 + pad * 2
    bg_int = (int(round(bg[0])), int(round(bg[1])), int(round(bg[2])))
    rgb = Image.new("RGB", (w, h), bg_int)
    rgb.paste(rgb0, (pad, pad))
    px = rgb.load()

    visited = bytearray(w * h)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        q.append((x, 0)); q.append((x, h - 1))
    for y in range(h):
        q.append((0, y)); q.append((w - 1, y))

    def dist(r: int, g: int, b: int) -> float:
        return ((r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2) ** 0.5

    while q:
        x, y = q.popleft()
        idx = y * w + x
        if visited[idx]:
            continue
        r, g, b = px[x, y]
        if dist(r, g, b) <= tol:
            visited[idx] = 1
            if x > 0 and not visited[idx - 1]: q.append((x - 1, y))
            if x + 1 < w and not visited[idx + 1]: q.append((x + 1, y))
            if y > 0 and not visited[idx - w]: q.append((x, y - 1))
            if y + 1 < h and not visited[idx + w]: q.append((x, y + 1))

    rgba = rgb.convert("RGBA")
    apx = rgba.load()
    for y in range(h):
        row = y * w
        for x in range(w):
            if visited[row + x]:
                r, g, b, _ = apx[x, y]
                apx[x, y] = (r, g, b, 0)
            else:
                adj_bg = (
                    (x > 0 and visited[row + x - 1])
                    or (x + 1 < w and visited[row + x + 1])
                    or (y > 0 and visited[row - w + x])
                    or (y + 1 < h and visited[row + w + x])
                )
                if adj_bg:
                    r, g, b, _ = apx[x, y]
                    d = dist(r, g, b)
                    if d < tol * 1.9:
                        alpha = int(max(0, min(255, ((d - tol * 0.65) / (tol * 1.25)) * 255)))
                        apx[x, y] = (r, g, b, alpha)
    return rgba.crop((pad, pad, w - pad, h - pad))


def extract_masked_components(rgba: Image.Image, min_area: int = 4000) -> list[tuple[tuple[int, int, int, int], Image.Image]]:
    """Extract connected opaque components with strict per-component pixel masking (zero neighbor corner bleed)."""
    w, h = rgba.size
    a = rgba.getchannel("A").load()
    seen = bytearray(w * h)
    out = []
    for y0 in range(h):
        for x0 in range(w):
            if seen[y0 * w + x0] or a[x0, y0] <= 12:
                continue
            q = deque([(x0, y0)])
            seen[y0 * w + x0] = 1
            pts = []
            minx = maxx = x0
            miny = maxy = y0
            while q:
                x, y = q.popleft()
                pts.append((x, y))
                if x < minx: minx = x
                if x > maxx: maxx = x
                if y < miny: miny = y
                if y > maxy: maxy = y
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h:
                        idx = ny * w + nx
                        if not seen[idx] and a[nx, ny] > 12:
                            seen[idx] = 1
                            q.append((nx, ny))
            if len(pts) < min_area:
                continue
            cw, ch = maxx - minx + 1, maxy - miny + 1
            spr = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
            spx = spr.load()
            rpx = rgba.load()
            for x, y in pts:
                spx[x - minx, y - miny] = rpx[x, y]
            out.append(((minx, miny, maxx + 1, maxy + 1), spr))
    return out


def pack_portrait_grid(src: Path, ids: list[str], out_webp: Path, out_json: Path, budget_kb: int = 125) -> tuple[Image.Image, int]:
    im = Image.open(src).convert("RGB")
    w, h = im.size
    px0 = im.load()
    corners = [px0[8, 8], px0[w - 9, 8], px0[8, h - 9], px0[w - 9, h - 9]]
    bg = tuple(sum(c[i] for c in corners) / 4.0 for i in range(3))
    full_rgba = border_floodfill_cream_rgba(im, bg=bg, tol=42.0)
    parts = extract_masked_components(full_rgba, min_area=4000)
    parts.sort(key=lambda p: (((p[0][1] + p[0][3]) // 2) // (h // 3), (p[0][0] + p[0][2]) // 2))
    cell_out = 256
    atlas = Image.new("RGBA", (cell_out * 3, cell_out * 3), (0, 0, 0, 0))
    sprites = {}
    for idx, (bid, (_b, spr)) in enumerate(zip(ids, parts[:9])):
        r, c = idx // 3, idx % 3
        s = spr.copy()
        s.thumbnail((cell_out - 14, cell_out - 14), Image.Resampling.LANCZOS)
        x = c * cell_out + (cell_out - s.width) // 2
        y = r * cell_out + (cell_out - s.height) // 2
        atlas.paste(s, (x, y), s)
        sprites[bid] = rect_uv(x, y, s.width, s.height, cell_out * 3, cell_out * 3)
    sz = save_webp_under_budget(atlas, out_webp, budget_kb)
    out_json.write_text(json.dumps({
        "file": out_webp.name, "width": cell_out * 3, "height": cell_out * 3, "sprites": sprites,
    }, indent=2) + "\n")
    return atlas, sz


def pack_auto_shelf(items_raw: list[tuple[str, Image.Image, dict, int]], aw: int, ah: int, pad: int = 5) -> tuple[Image.Image, dict, float]:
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

    # 1. Wave 17 — Field Guide Side-Profile Portraits (India 9 + Global 9)
    p_in, s_in = pack_portrait_grid(
        RAW / "portraits-birds-india.jpg", INDIA_PORTRAITS,
        OUT_3D / "portraits-birds-india-atlas.webp", OUT_3D / "portraits-birds-india-atlas.json", budget_kb=125,
    )
    qa_tiles.append((f"portraits-india ({s_in/1024:.1f}KB)", p_in))
    print(f"  [portraits] portraits-birds-india-atlas.webp (9 birds) -> {s_in/1024:.1f} KB")

    p_gl, s_gl = pack_portrait_grid(
        RAW / "portraits-birds-global.jpg", GLOBAL_PORTRAITS,
        OUT_3D / "portraits-birds-global-atlas.webp", OUT_3D / "portraits-birds-global-atlas.json", budget_kb=125,
    )
    qa_tiles.append((f"portraits-global ({s_gl/1024:.1f}KB)", p_gl))
    print(f"  [portraits] portraits-birds-global-atlas.webp (9 birds) -> {s_gl/1024:.1f} KB")

    # 2. Wave 17 — 16 Circular Enamel Achievement & Field-Guide Stamp Medallions
    bd_im = Image.open(RAW / "badges-achievements.jpg").convert("RGB")
    bw, bh = bd_im.size
    bcw, bch = bw // 4, bh // 4
    bd_atlas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    bd_sprites = {}
    for idx, bid in enumerate(BADGE_IDS):
        r, c = idx // 4, idx % 4
        cell = adaptive_chroma_key_rgba(bd_im.crop((c * bcw, r * bch, (c + 1) * bcw, (r + 1) * bch)), "cyan")
        bb = cell.getbbox()
        if bb:
            cell = cell.crop(bb)
        cell.thumbnail((118, 118), Image.Resampling.LANCZOS)
        x = c * 128 + (128 - cell.width) // 2
        y = r * 128 + (128 - cell.height) // 2
        bd_atlas.paste(cell, (x, y), cell)
        bd_sprites[bid] = rect_uv(x, y, cell.width, cell.height, 512, 512)
    bd_sz = save_webp_under_budget(bd_atlas, OUT_3D / "badges-achievements-atlas.webp", 95)
    (OUT_3D / "badges-achievements-atlas.json").write_text(json.dumps({
        "file": "badges-achievements-atlas.webp", "width": 512, "height": 512, "sprites": bd_sprites,
    }, indent=2) + "\n")
    qa_tiles.append((f"badges (16, {bd_sz/1024:.1f}KB)", bd_atlas))
    print(f"  [badges] badges-achievements-atlas.webp (16 medallions) -> {bd_sz/1024:.1f} KB")

    # 3. Wave 17 — Bird Actions, Hover Blur, Splash & Koi Feeding Atlas (3x3 on cyan)
    act_rgba = adaptive_chroma_key_rgba(Image.open(RAW / "motion-bird-actions.jpg"), "cyan")
    aw0, ah0 = act_rgba.size
    acw, ach = aw0 // 3, ah0 // 3
    act_atlas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    act_sprites = {}
    slot = 170
    for idx, (aid, grp) in enumerate(ACTION_IDS):
        r, c = idx // 3, idx % 3
        cell = act_rgba.crop((c * acw, r * ach, (c + 1) * acw, (r + 1) * ach))
        bb = cell.getbbox()
        if bb:
            cell = cell.crop(bb)
        cell.thumbnail((156, 156), Image.Resampling.LANCZOS)
        x = c * slot + (slot - cell.width) // 2
        y = r * slot + (slot - cell.height) // 2
        act_atlas.paste(cell, (x, y), cell)
        act_sprites[aid] = rect_uv(x, y, cell.width, cell.height, 512, 512, {"group": grp})
    act_sz = save_webp_under_budget(act_atlas, OUT_3D / "motion-bird-actions-atlas.webp", 75)
    (OUT_3D / "motion-bird-actions-atlas.json").write_text(json.dumps({
        "file": "motion-bird-actions-atlas.webp", "width": 512, "height": 512, "sprites": act_sprites,
    }, indent=2) + "\n")
    qa_tiles.append((f"bird-actions (9, {act_sz/1024:.1f}KB)", act_atlas))
    print(f"  [motion] motion-bird-actions-atlas.webp (9 sprites) -> {act_sz/1024:.1f} KB")

    # 4. Wave 17 — App/PWA/Favicon Icons + Steam Client Icon + 1200x630 og.jpg
    OUT_ICONS.mkdir(parents=True, exist_ok=True)
    master_icon = Image.open(RAW / "icon-app-master.jpg").convert("RGB")
    for fname, sz_px in [
        ("icon-512.png", 512),
        ("icon-192.png", 192),
        ("apple-touch-icon.png", 180),
        ("favicon-64.png", 64),
        ("favicon-32.png", 32),
    ]:
        master_icon.resize((sz_px, sz_px), Image.Resampling.LANCZOS).save(OUT_ICONS / fname, "PNG", optimize=True)
    steam_icon_p = OUT_STORE / "steam-client-icon-256x256.png"
    master_icon.resize((256, 256), Image.Resampling.LANCZOS).save(steam_icon_p, "PNG", optimize=True)
    qa_tiles.append(("app-icon-512", master_icon.resize((256, 256), Image.Resampling.LANCZOS)))
    print("  [icons] wrote assets/icons/{icon-512,icon-192,apple-touch-icon,favicon-64,favicon-32}.png + steam-client-icon")

    og_im = ImageOps.fit(Image.open(RAW / "og-scenes-card.jpg").convert("RGB"), (1200, 630), Image.Resampling.LANCZOS)
    og_im.save(REPO_ROOT / "og.jpg", "JPEG", quality=90, optimize=True)
    print(f"  [og] updated og.jpg (1200x630) -> {(REPO_ROOT / 'og.jpg').stat().st_size / 1024:.1f} KB")

    # 5. Wave 18 — Seamless Three.js Water Normal Map & Canopy Gobo Mask
    wn_tex = make_seamless(Image.open(RAW / "fx-water-normal.jpg"), 512)
    wn_sz = save_webp_under_budget(wn_tex, OUT_3D / "fx-water-normal.webp", 55)
    qa_tiles.append((f"fx-water-normal ({wn_sz/1024:.1f}KB)", wn_tex))
    print(f"  [fx] fx-water-normal.webp 512px -> {wn_sz/1024:.1f} KB")

    gb_tex = make_seamless(Image.open(RAW / "fx-canopy-gobo.jpg"), 512)
    gb_sz = save_webp_under_budget(gb_tex, OUT_3D / "fx-canopy-gobo.webp", 55)
    qa_tiles.append((f"fx-canopy-gobo ({gb_sz/1024:.1f}KB)", gb_tex))
    print(f"  [fx] fx-canopy-gobo.webp 512px -> {gb_sz/1024:.1f} KB")

    # 6. Wave 18 — 6 Final Iconic Birds (42 -> 48 TOTAL SPECIES!)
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

    # 7. Wave 18 — 2 Courtyard Fish Skins (24 -> 26 TOTAL FISH!)
    fc_im = Image.open(RAW / "fish-courtyard-pair.jpg").convert("RGB")
    fw, fh = fc_im.size
    fmid = fh // 2
    fc_atlas = Image.new("RGB", (1024, 256))
    fc_sprites = {}
    # Crop strictly inside cyan border margin (~6% sides, ~6% top/bottom/mid)
    mx, my = int(fw * 0.07), int(fh * 0.07)
    for col, (fid, box) in enumerate([
        ("platinum-butterfly", (mx, my, fw - mx, fmid - my)),
        ("calico-oranda", (mx, fmid + my, fw - mx, fh - my)),
    ]):
        tile = fc_im.crop(box).resize((512, 256), Image.Resampling.LANCZOS)
        fc_atlas.paste(tile, (col * 512, 0))
        fc_sprites[fid] = rect_uv(col * 512, 0, 512, 256, 1024, 256, {"wave": "18"})
    fc_sz = save_webp_under_budget(fc_atlas, OUT_3D / "fish-courtyard-atlas.webp", 65)
    (OUT_3D / "fish-courtyard-atlas.json").write_text(json.dumps({
        "file": "fish-courtyard-atlas.webp", "width": 1024, "height": 256, "sprites": fc_sprites,
    }, indent=2) + "\n")
    qa_tiles.append((f"fish-courtyard (2, {fc_sz/1024:.1f}KB)", fc_atlas))
    print(f"  [fish] fish-courtyard-atlas.webp (2 skins -> 26 total) -> {fc_sz/1024:.1f} KB")

    def clean_magenta_shadows(rgba: Image.Image) -> Image.Image:
        """Flood-fill from transparent background to scrub external dark-magenta drop-shadows without touching pink petals."""
        from collections import deque
        out = rgba.copy()
        w, h = out.size
        px = out.load()
        q = deque()
        visited = bytearray(w * h)
        for y in range(h):
            row = y * w
            for x in range(w):
                if px[x, y][3] == 0:
                    visited[row + x] = 1
                    q.append((x, y))
        while q:
            cx, cy = q.popleft()
            for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                if 0 <= nx < w and 0 <= ny < h:
                    idx = ny * w + nx
                    if visited[idx]:
                        continue
                    r, g, b, a = px[nx, ny]
                    me = min(r, b) - g
                    if me > 26 and g < 85 and r > 65 and b > 45:
                        visited[idx] = 1
                        px[nx, ny] = (0, 0, 0, 0)
                        q.append((nx, ny))
        return out

    # 8. Wave 19 — Room 9: Indian Monsoon Haveli Stepwell
    hv_tex = make_seamless(Image.open(RAW / "tx-haveli-stone.jpg"), 1024)
    hv_sz = save_webp_under_budget(hv_tex, OUT_3D / "tx-haveli-stone.webp", 120)
    qa_tiles.append((f"tx-haveli ({hv_sz/1024:.1f}KB)", hv_tex))
    print(f"  [tex] tx-haveli-stone.webp 1024px -> {hv_sz/1024:.1f} KB")

    hv_rgba = clean_magenta_shadows(adaptive_chroma_key_rgba(Image.open(RAW / "cards-haveli.jpg"), "magenta"))
    hv_parts = extract_components(hv_rgba, min_area=1400)
    hv_items = [(f"haveli-{i}", spr, {"group": "haveli", "anchor": [0.5, 0.5]}, 225) for i, (_b, spr) in enumerate(hv_parts, 1)]
    hv_atlas, hv_meta, sc = pack_auto_shelf(hv_items, 1024, 512, pad=5)
    hva_sz = save_webp_under_budget(hv_atlas, OUT_3D / "room-haveli-atlas.webp", 98)
    hv_meta["file"] = "room-haveli-atlas.webp"
    (OUT_3D / "room-haveli-atlas.json").write_text(json.dumps(hv_meta, indent=2) + "\n")
    qa_tiles.append((f"room-haveli ({len(hv_meta['sprites'])}sp, {hva_sz/1024:.1f}KB)", hv_atlas))
    print(f"  [room] room-haveli-atlas.webp ({len(hv_meta['sprites'])} sprites, scale {sc:.2f}) -> {hva_sz/1024:.1f} KB")

    # 9. Wave 19 — Room 10: Victorian Glasshouse Conservatory
    cv_tex = make_seamless(Image.open(RAW / "tx-conservatory-tile.jpg"), 1024)
    cv_sz = save_webp_under_budget(cv_tex, OUT_3D / "tx-conservatory-tile.webp", 150)
    qa_tiles.append((f"tx-conservatory ({cv_sz/1024:.1f}KB)", cv_tex))
    print(f"  [tex] tx-conservatory-tile.webp 1024px -> {cv_sz/1024:.1f} KB")

    cv_rgba = clean_magenta_shadows(adaptive_chroma_key_rgba(Image.open(RAW / "cards-conservatory.jpg"), "magenta"))
    cv_parts = extract_components(cv_rgba, min_area=1400)
    cv_items = [(f"conservatory-{i}", spr, {"group": "conservatory", "anchor": [0.5, 0.5]}, 230) for i, (_b, spr) in enumerate(cv_parts, 1)]
    cv_atlas, cv_meta, sc = pack_auto_shelf(cv_items, 1024, 512, pad=5)
    cva_sz = save_webp_under_budget(cv_atlas, OUT_3D / "room-conservatory-atlas.webp", 98)
    cv_meta["file"] = "room-conservatory-atlas.webp"
    (OUT_3D / "room-conservatory-atlas.json").write_text(json.dumps(cv_meta, indent=2) + "\n")
    qa_tiles.append((f"room-conservatory ({len(cv_meta['sprites'])}sp, {cva_sz/1024:.1f}KB)", cv_atlas))
    print(f"  [room] room-conservatory-atlas.webp ({len(cv_meta['sprites'])} sprites, scale {sc:.2f}) -> {cva_sz/1024:.1f} KB")

    # 10. Steam Store Art additions: Steam Client Icon + Room 9 & 10 Screenshots -> 18 store-art files!
    store_manifest_path = OUT_STORE / "store-manifest.json"
    store_manifest = json.loads(store_manifest_path.read_text())
    store_manifest["assets"]["steam-client-icon-256x256.png"] = {
        "width": 256, "height": 256, "kb": round(steam_icon_p.stat().st_size / 1024, 1),
        "usage": "Steam Client / Desktop App Square Icon",
    }
    for out_name, src_name, label in [
        ("steam-screenshot-9-haveli-1920x1080.jpg", "store-screenshot-haveli.jpg", "Room 9: Indian Haveli Stepwell"),
        ("steam-screenshot-10-conservatory-1920x1080.jpg", "store-screenshot-conservatory.jpg", "Room 10: Victorian Conservatory"),
    ]:
        fitted = ImageOps.fit(Image.open(RAW / src_name).convert("RGB"), (1920, 1080), Image.Resampling.LANCZOS)
        out_p = OUT_STORE / out_name
        fitted.save(out_p, "JPEG", quality=91, optimize=True)
        kb = round(out_p.stat().st_size / 1024, 1)
        store_manifest["assets"][out_name] = {
            "width": 1920, "height": 1080, "kb": kb, "usage": f"Steam Store Screenshot — {label}",
        }
        qa_tiles.append((label, fitted.resize((320, 180), Image.Resampling.LANCZOS)))
        print(f"  [store] {out_name} (1920x1080) -> {kb:.1f} KB")
    store_manifest_path.write_text(json.dumps(store_manifest, indent=2) + "\n")

    build_qa_sheet(qa_tiles, QA_ASSETS, cols=5, cell=240)
    print(f"Wrote Waves 17-19 QA contact sheet -> {QA_ASSETS}")


if __name__ == "__main__":
    main()
