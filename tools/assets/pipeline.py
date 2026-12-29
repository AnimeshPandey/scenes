#!/usr/bin/env python3
"""
Reusable pure-Python + Pillow asset processing primitives for Scenes 3D.

Provides:
- make_seamless(): 4-way toroidal cosine seam blending for tileable surfaces
- adaptive_chroma_key_rgba(): exterior flood-fill chroma key + anti-aliased fringe un-mixing + hue de-spill
- extract_components(): connected-component sprite extraction with tight alpha crop
- pack_shelf(): tallest-first shelf packer returning RGBA atlas + pixel rects + OpenGL/Three.js UVs
- save_webp_under_budget(): iterative quality WebP encoder respecting per-asset KB limits
- pack_bird_sheet(): standardized 512x512 3-part (body, wing, tail) bird atlas packer
- build_qa_sheet(): split light/dark checkerboard visual QA contact-sheet builder
"""
from __future__ import annotations

from collections import deque
import math
from pathlib import Path
from PIL import Image, ImageDraw


def clamp(v: float) -> int:
    return 0 if v < 0 else (255 if v > 255 else int(round(v)))


def median_corner_color(im: Image.Image) -> tuple[int, int, int]:
    rgb = im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    pts = [
        (4, 4), (w - 5, 4), (4, h - 5), (w - 5, h - 5),
        (w // 2, 4), (w // 2, h - 5), (4, h // 2), (w - 5, h // 2),
    ]
    rs = sorted(px[x, y][0] for x, y in pts)
    gs = sorted(px[x, y][1] for x, y in pts)
    bs = sorted(px[x, y][2] for x, y in pts)
    m = len(pts) // 2
    return (rs[m], gs[m], bs[m])


def make_seamless(im: Image.Image, target_size: int, blend_frac: float = 0.20) -> Image.Image:
    """
    Create a genuinely tileable square texture via toroidal half-shift + cosine crossfade.
    Guarantees zero visible seam when tiled with THREE.RepeatWrapping.
    """
    src = im.convert("RGB").resize((target_size, target_size), Image.Resampling.LANCZOS)
    w, h = src.size
    half_x, half_y = w // 2, h // 2

    # Roll by half-size so original borders move to the center
    rolled = Image.new("RGB", (w, h))
    rolled.paste(src.crop((half_x, half_y, w, h)), (0, 0))
    rolled.paste(src.crop((0, half_y, half_x, h)), (w - half_x, 0))
    rolled.paste(src.crop((half_x, 0, w, half_y)), (0, h - half_y))
    rolled.paste(src.crop((0, 0, half_x, half_y)), (w - half_x, h - half_y))

    # Build smooth raised-cosine mask peaking at center cross (where seams landed)
    bw = max(8, int(w * blend_frac))
    mask = Image.new("L", (w, h), 0)
    mpx = mask.load()
    for y in range(h):
        dy = abs(y - half_y)
        wy = 0.5 * (1.0 + math.cos(math.pi * dy / bw)) if dy < bw else 0.0
        for x in range(w):
            dx = abs(x - half_x)
            wx = 0.5 * (1.0 + math.cos(math.pi * dx / bw)) if dx < bw else 0.0
            mpx[x, y] = clamp(max(wx, wy) * 255.0)

    # Composite original interior over the rolled seam bands
    blended = Image.composite(src, rolled, mask)
    return blended


def adaptive_chroma_key_rgba(
    im: Image.Image,
    mode: str,
    seed_dist: float = 42.0,
    lo_dist: float = 18.0,
    hi_dist: float = 64.0,
) -> Image.Image:
    """
    Exterior flood-fill chroma key using Euclidean RGB distance to the measured
    corner backdrop color (works cleanly for rose-magenta, cyan, and lime green),
    with anti-aliased fringe alpha, exact backdrop un-mixing, and mild hue de-spill.
    """
    rgb = im.convert("RGB")
    w, h = rgb.size
    kr, kg, kb = median_corner_color(rgb)
    src = rgb.tobytes()
    n = w * h

    dists = [0.0] * n
    for i in range(n):
        j = i * 3
        dr = src[j] - kr
        dg = src[j + 1] - kg
        db = src[j + 2] - kb
        dists[i] = math.sqrt(dr * dr + dg * dg + db * db)

    ext = bytearray(n)
    q: deque[int] = deque()

    def try_seed(idx: int) -> None:
        if not ext[idx] and dists[idx] <= seed_dist:
            ext[idx] = 1
            q.append(idx)

    for x in range(w):
        try_seed(x)
        try_seed((h - 1) * w + x)
    for y in range(h):
        try_seed(y * w)
        try_seed(y * w + (w - 1))

    while q:
        idx = q.popleft()
        x = idx % w
        y = idx // w
        if x > 0:
            ni = idx - 1
            if not ext[ni] and dists[ni] <= seed_dist:
                ext[ni] = 1
                q.append(ni)
        if x + 1 < w:
            ni = idx + 1
            if not ext[ni] and dists[ni] <= seed_dist:
                ext[ni] = 1
                q.append(ni)
        if y > 0:
            ni = idx - w
            if not ext[ni] and dists[ni] <= seed_dist:
                ext[ni] = 1
                q.append(ni)
        if y + 1 < h:
            ni = idx + w
            if not ext[ni] and dists[ni] <= seed_dist:
                ext[ni] = 1
                q.append(ni)

    band = bytearray(ext)
    cur = [i for i in range(n) if ext[i]]
    for _ in range(3):
        nxt = []
        for idx in cur:
            x = idx % w
            y = idx // w
            for ni in (
                idx - 1 if x > 0 else -1,
                idx + 1 if x + 1 < w else -1,
                idx - w if y > 0 else -1,
                idx + w if y + 1 < h else -1,
            ):
                if ni >= 0 and not band[ni]:
                    band[ni] = 1
                    nxt.append(ni)
        cur = nxt

    out = bytearray(n * 4)
    span = max(1.0, hi_dist - lo_dist)
    for i in range(n):
        j = i * 3
        o = i * 4
        r, g, b = src[j], src[j + 1], src[j + 2]
        if ext[i]:
            continue
        if not band[i]:
            out[o] = r
            out[o + 1] = g
            out[o + 2] = b
            out[o + 3] = 255
            continue
        d = dists[i]
        if d <= lo_dist:
            continue
        af = min(1.0, (d - lo_dist) / span)
        a = int(round(af * 255))
        if a <= 8:
            continue
        inv = max(0.28, af)
        ur = clamp((r - (1.0 - af) * kr) / inv)
        ug = clamp((g - (1.0 - af) * kg) / inv)
        ub = clamp((b - (1.0 - af) * kb) / inv)
        if a < 240:
            if mode == "magenta" and ur > ug + 25 and ub > ug + 10:
                spill = min(ur - ug, ub - ug) * 0.45
                ur = clamp(ur - spill)
                ub = clamp(ub - spill * 0.6)
            elif mode == "cyan" and ug > ur + 25 and ub > ur + 25:
                spill = min(ug - ur, ub - ur) * 0.45
                ug = clamp(ug - spill)
                ub = clamp(ub - spill)
            elif mode == "green" and ug > max(ur, ub) + 20:
                spill = (ug - max(ur, ub)) * 0.60
                ug = clamp(ug - spill)
        out[o] = ur
        out[o + 1] = ug
        out[o + 2] = ub
        out[o + 3] = a
    return Image.frombytes("RGBA", (w, h), bytes(out))


def extract_components(
    im: Image.Image,
    alpha_thresh: int = 32,
    min_area: int = 1200,
    pad: int = 3,
) -> list[tuple[tuple[int, int, int, int], Image.Image]]:
    """Find connected opaque components on a half-res grid, refine tight crops at full res."""
    w, h = im.size
    sw, sh = w // 2, h // 2
    alpha = im.split()[3].resize((sw, sh), Image.Resampling.NEAREST).tobytes()
    small = bytes(1 if b >= alpha_thresh else 0 for b in alpha)

    visited = bytearray(sw * sh)
    boxes: list[tuple[int, int, int, int]] = []
    for start in range(sw * sh):
        if not small[start] or visited[start]:
            continue
        q: deque[int] = deque([start])
        visited[start] = 1
        x0 = x1 = start % sw
        y0 = y1 = start // sw
        area = 0
        while q:
            idx = q.popleft()
            x = idx % sw
            y = idx // sw
            area += 1
            if x < x0: x0 = x
            if x > x1: x1 = x
            if y < y0: y0 = y
            if y > y1: y1 = y
            for ni in (
                idx - 1 if x > 0 else -1,
                idx + 1 if x + 1 < sw else -1,
                idx - sw if y > 0 else -1,
                idx + sw if y + 1 < sh else -1,
            ):
                if ni >= 0 and small[ni] and not visited[ni]:
                    visited[ni] = 1
                    q.append(ni)
        if area * 4 >= min_area:
            boxes.append((
                max(0, x0 * 2 - pad),
                max(0, y0 * 2 - pad),
                min(w, (x1 + 1) * 2 + pad),
                min(h, (y1 + 1) * 2 + pad),
            ))

    results = []
    for bx0, by0, bx1, by1 in boxes:
        sub = im.crop((bx0, by0, bx1, by1))
        tb = sub.getbbox()
        if not tb:
            continue
        tx0 = max(0, bx0 + tb[0] - 2)
        ty0 = max(0, by0 + tb[1] - 2)
        tx1 = min(w, bx0 + tb[2] + 2)
        ty1 = min(h, by0 + tb[3] + 2)
        results.append(((tx0, ty0, tx1, ty1), im.crop((tx0, ty0, tx1, ty1))))

    results.sort(key=lambda item: (item[0][1] // 140, item[0][0]))
    return results


def save_webp_under_budget(
    im: Image.Image,
    path: Path,
    budget_kb: int,
    start_q: int = 86,
    min_q: int = 42,
) -> int:
    path.parent.mkdir(parents=True, exist_ok=True)
    q = start_q
    while q >= min_q:
        im.save(path, "WEBP", quality=q, method=6)
        size = path.stat().st_size
        if size <= budget_kb * 1024:
            return size
        q -= 6
    return path.stat().st_size


def rect_uv(x: int, y: int, w: int, h: int, atlas_w: int, atlas_h: int) -> dict:
    return {
        "x": x, "y": y, "w": w, "h": h,
        "u0": round(x / atlas_w, 6),
        "v0": round(1.0 - (y + h) / atlas_h, 6),
        "u1": round((x + w) / atlas_w, 6),
        "v1": round(1.0 - y / atlas_h, 6),
    }


def pack_shelf(
    items: list[tuple[str, Image.Image, dict]],
    atlas_w: int,
    atlas_h: int,
    pad: int = 4,
) -> tuple[Image.Image, dict]:
    """Shelf packer returning RGBA atlas and sprite metadata with pixel rects + OpenGL UVs."""
    ordered = sorted(items, key=lambda t: (-t[1].height, -t[1].width))
    canvas = Image.new("RGBA", (atlas_w, atlas_h), (0, 0, 0, 0))
    x, y, row_h = pad, pad, 0
    rects = {}
    for name, spr, extra in ordered:
        sw, sh = spr.size
        if x + sw + pad > atlas_w:
            x = pad
            y += row_h + pad
            row_h = 0
        if y + sh + pad > atlas_h:
            raise RuntimeError(f"Atlas overflow ({atlas_w}x{atlas_h}) placing {name} ({sw}x{sh})")
        canvas.paste(spr, (x, y), spr)
        entry = rect_uv(x, y, sw, sh, atlas_w, atlas_h)
        entry.update(extra)
        rects[name] = entry
        x += sw + pad
        row_h = max(row_h, sh)
    return canvas, {"width": atlas_w, "height": atlas_h, "sprites": rects}


def pack_bird_sheet(
    src_path: Path,
    mode: str,
    out_path: Path,
    budget_kb: int = 30,
) -> tuple[Image.Image, dict, int]:
    """Chroma-key and pack a 3-part top-down bird sheet into a standardized 512x512 RGBA WebP."""
    rgba = adaptive_chroma_key_rgba(Image.open(src_path), mode)
    parts = extract_components(rgba, min_area=4000)
    assert len(parts) >= 3, f"Expected >=3 bird parts in {src_path.name}, got {len(parts)}"
    largest = sorted(
        parts,
        key=lambda item: (item[0][2] - item[0][0]) * (item[0][3] - item[0][1]),
        reverse=True,
    )[:3]
    by_x = sorted(largest, key=lambda item: item[0][0])
    body_spr = by_x[0][1].copy()
    right_two = sorted(by_x[1:], key=lambda item: item[0][1])
    wing_spr = right_two[0][1].copy()
    tail_spr = right_two[1][1].copy()

    body_spr.thumbnail((236, 492), Image.Resampling.LANCZOS)
    wing_spr.thumbnail((252, 236), Image.Resampling.LANCZOS)
    tail_spr.thumbnail((248, 248), Image.Resampling.LANCZOS)

    atlas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    bx, by = (248 - body_spr.width) // 2, (512 - body_spr.height) // 2
    wx, wy = 254, 10
    tx, ty = 254 + (250 - tail_spr.width) // 2, 258
    atlas.paste(body_spr, (bx, by), body_spr)
    atlas.paste(wing_spr, (wx, wy), wing_spr)
    atlas.paste(tail_spr, (tx, ty), tail_spr)

    sz = save_webp_under_budget(atlas, out_path, budget_kb=budget_kb)
    parts_meta = {
        "body": {**rect_uv(bx, by, body_spr.width, body_spr.height, 512, 512), "pivot": [0.5, 0.42]},
        "wing": {**rect_uv(wx, wy, wing_spr.width, wing_spr.height, 512, 512), "pivot": [0.0, 0.35]},
        "tail": {**rect_uv(tx, ty, tail_spr.width, tail_spr.height, 512, 512), "pivot": [0.5, 0.0]},
    }
    return atlas, parts_meta, sz


def build_checkerboard(w: int, h: int, tile: int = 12, dark: bool = False) -> Image.Image:
    im = Image.new("RGB", (w, h))
    px = im.load()
    c1 = (38, 42, 48) if dark else (228, 232, 236)
    c2 = (54, 59, 68) if dark else (204, 210, 216)
    for y in range(h):
        for x in range(w):
            px[x, y] = c1 if ((x // tile) + (y // tile)) % 2 == 0 else c2
    return im


def build_qa_sheet(
    tiles: list[tuple[str, Image.Image]],
    out_path: Path,
    cols: int = 6,
    cell: int = 256,
) -> None:
    """Render a split light/dark checkerboard contact sheet for alpha & seam inspection."""
    rows = (len(tiles) + cols - 1) // cols
    hdr = 22
    sheet = Image.new("RGB", (cols * cell, rows * (cell + hdr)), (22, 24, 30))
    draw = ImageDraw.Draw(sheet)
    for idx, (label, im) in enumerate(tiles):
        c, r = idx % cols, idx // cols
        x0, y0 = c * cell, r * (cell + hdr)
        bg = Image.new("RGB", (cell, cell))
        bg.paste(build_checkerboard(cell // 2, cell, 12, dark=False), (0, 0))
        bg.paste(build_checkerboard(cell - cell // 2, cell, 12, dark=True), (cell // 2, 0))
        thumb = im.convert("RGBA").resize((cell, cell), Image.Resampling.LANCZOS)
        bg.paste(thumb, (0, 0), thumb)
        sheet.paste(bg, (x0, y0 + hdr))
        draw.rectangle([x0, y0, x0 + cell - 1, y0 + hdr - 1], fill=(18, 20, 26))
        draw.text((x0 + 6, y0 + 5), label, fill=(235, 240, 245))
    out_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_path, "PNG")
