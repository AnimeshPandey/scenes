#!/usr/bin/env python3
"""Matte studio-white character art into tight RGBA WebP sprites."""
from collections import deque
from pathlib import Path
from PIL import Image

SRC = Path("/Users/animeshpandey/.grok/agent-host-daemon/projects/Users-animeshpandey-Documents-Codebases/assets")
OUT = Path("/Users/animeshpandey/casebook-work/assets-wave1/scenes/assets/sprites")
OUT.mkdir(parents=True, exist_ok=True)

SPRITES = {
    "cat-sleep": "scenes-cat-sleep.jpg",
    "cat-curious": "scenes-cat-curious.jpg",
    "cat-happy": "scenes-cat-happy.jpg",
    "cat-dab": "scenes-cat-dab-clean.jpg",
    "bird-bulbul": "scenes-bird-bulbul.jpg",
    "bird-myna": "scenes-bird-myna.jpg",
    "bird-sparrow": "scenes-bird-sparrow.jpg",
    "bird-parakeet": "scenes-bird-parakeet.jpg",
    "bird-robin": "scenes-bird-robin.jpg",
    "bird-sunbird": "scenes-bird-sunbird.jpg",
}


def is_bg(r, g, b):
    return r >= 238 and g >= 236 and b >= 232 and max(r, g, b) - min(r, g, b) <= 18


def matte(im):
    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    seen = bytearray(w * h)
    q = deque()

    def push(x, y):
        i = y * w + x
        if seen[i]:
            return
        r, g, b, a = px[x, y]
        if a and is_bg(r, g, b):
            seen[i] = 1
            q.append((x, y))

    for x in range(w):
        push(x, 0)
        push(x, h - 1)
    for y in range(h):
        push(0, y)
        push(w - 1, y)
    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        if x:
            push(x - 1, y)
        if x + 1 < w:
            push(x + 1, y)
        if y:
            push(x, y - 1)
        if y + 1 < h:
            push(x, y + 1)

    # Recover a soft ink edge from the white fringe without leaving a pale halo.
    for y in range(1, h - 1):
        row = y * w
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if not (px[x - 1, y][3] == 0 or px[x + 1, y][3] == 0 or px[x, y - 1][3] == 0 or px[x, y + 1][3] == 0):
                continue
            white = min(r, g, b)
            sat = max(r, g, b) - min(r, g, b)
            if white >= 220 and sat <= 22:
                px[x, y] = (0, 0, 0, 0)
            elif white >= 188 and sat <= 30:
                cover = max(0.18, (255 - white) / 70.0)
                inv = 1.0 / cover
                px[x, y] = (
                    int(max(0, min(255, (r - 255 * (1 - cover)) * inv))),
                    int(max(0, min(255, (g - 255 * (1 - cover)) * inv))),
                    int(max(0, min(255, (b - 255 * (1 - cover)) * inv))),
                    int(cover * 255),
                )
    return im


def process(name, src_name):
    im = Image.open(SRC / src_name).convert("RGB")
    im.thumbnail((640, 640), Image.Resampling.LANCZOS)
    rgba = matte(im)
    box = rgba.getbbox()
    if not box:
        raise SystemExit("empty " + name)
    pad = 10
    crop = rgba.crop((max(0, box[0] - pad), max(0, box[1] - pad), min(rgba.width, box[2] + pad), min(rgba.height, box[3] + pad)))
    # Premultiply before the downscale so pale fringe does not bleed into the outline.
    pix = crop.load()
    for y in range(crop.height):
        for x in range(crop.width):
            r, g, b, a = pix[x, y]
            if a == 0:
                pix[x, y] = (0, 0, 0, 0)
            elif a < 255:
                pix[x, y] = (r * a // 255, g * a // 255, b * a // 255, a)
    crop.thumbnail((320, 320), Image.Resampling.LANCZOS)
    pix = crop.load()
    for y in range(crop.height):
        for x in range(crop.width):
            r, g, b, a = pix[x, y]
            if a == 0:
                pix[x, y] = (0, 0, 0, 0)
            elif a < 255:
                pix[x, y] = (min(255, r * 255 // a), min(255, g * 255 // a), min(255, b * 255 // a), a)
                if min(pix[x, y][0], pix[x, y][1], pix[x, y][2]) >= 236 and a < 180:
                    pix[x, y] = (0, 0, 0, 0)
    dest = OUT / (name + ".webp")
    crop.save(dest, "WEBP", quality=88, method=6)
    print(f"{name:14} {crop.size[0]}x{crop.size[1]}  {dest.stat().st_size/1024:.1f} KB")


if __name__ == "__main__":
    total = 0
    for k, v in SPRITES.items():
        process(k, v)
        total += (OUT / (k + ".webp")).stat().st_size
    print(f"total {total/1024:.1f} KB")
