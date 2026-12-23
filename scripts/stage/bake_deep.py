#!/usr/bin/env python3
"""Bake The Deep (place 7) from its generated originals into what the page loads.

  python3 scripts/stage/bake_deep.py <folder with the originals> [--debug <folder>]

Originals (kept outside the repo; ElevenLabs flow sPWnK1wuLRpwLgRjvXug, model gemini-nano-banana-3):
  deep-hero.png   1817x2272 RGBA  the diving-helmet skull on its helm console
  deep-blaze.png   895x1120 RGBA  the same with every lamp at full (an edit of the hero)
  deep-depth.png   895x1120 RGBA  its depth map (an edit of the hero)
  deep-wall.jpg   2720x1530 RGB   the forward bulkhead; the porthole glass is one flat colour
  deep-water.jpg  2048x2048 RGB   the lake under the ice
  deep-fish.png   2720x1530 RGBA  six fish in side view, facing left
Writes assets/ember/stage/places/deep/*.webp in two sizes and prints their weights and the numbers
the scene file repeats.

  python3 scripts/stage/bake_deep.py --still

Run after `python3 scripts/stage/stills.py deep`: the still picture of her gets the marks and hands of her two
gauges, which the page draws itself when it is live and the still would otherwise show as blank faces.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, poly_mask, report, resize, save_webp, to_img  # noqa: E402

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/deep")
os.makedirs(OUT, exist_ok=True)

if "--still" in sys.argv:
    import math
    target = os.path.join(OUT, "still-hero.webp")
    im = Image.open(target).convert("RGBA")
    k = 4                                                   # drawn four times the size, then made smaller
    ink = Image.new("RGBA", (im.width * k, im.height * k), (0, 0, 0, 0)); d = ImageDraw.Draw(ink)
    R = im.width * 0.0465 * k                               # as in the scene: her gauges are 0.0465 of her width
    # centre (share of her picture), where the hand rests (0..1 of the scale), red hand?
    for (u, v), rest, red in (((0.1673, 0.7513), 0.34, False), ((0.8327, 0.7513), 0.58, True)):
        cx, cy = u * im.width * k, v * im.height * k
        for i in range(25):
            a = -2.2 + 4.4 * i / 24; big = i % 5 == 0; dx, dy = math.sin(a), -math.cos(a)
            d.line([(cx + dx * R * (0.70 if big else 0.80), cy + dy * R * (0.70 if big else 0.80)), (cx + dx * R * 0.94, cy + dy * R * 0.94)], fill=(10, 9, 8, 210), width=max(1, round(k * (1.3 if big else 0.8))))
        a = -2.2 + 4.4 * rest; dx, dy = math.sin(a), -math.cos(a)
        d.line([(cx - dx * R * 0.18, cy - dy * R * 0.18), (cx + dx * R * 0.80, cy + dy * R * 0.80)], fill=(128, 16, 9, 255) if red else (9, 9, 10, 255), width=max(2, round(R * 0.10)))
        d.ellipse([cx - R * 0.12, cy - R * 0.12, cx + R * 0.12, cy + R * 0.12], fill=(96, 76, 36, 255))
    ink = ink.resize(im.size, Image.LANCZOS)
    a = np.asarray(im, dtype=np.float32) / 255.0; b = np.asarray(ink, dtype=np.float32) / 255.0
    cov = b[..., 3:4] * a[..., 3:4]                         # only where she is
    a[..., :3] = a[..., :3] * (1 - cov) + b[..., :3] * cov
    Image.fromarray((a * 255 + 0.5).astype(np.uint8), "RGBA").save(target, quality=84, method=6)
    print("still-hero.webp with its gauges:", os.path.getsize(target), "bytes")
    sys.exit(0)

SRC = sys.argv[1]
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None

# ------------------------------------------------------------------ Ember
hero = load_rgba(f"{SRC}/deep-hero.png")
H, W = hero.shape[:2]
rgb, alpha = hero[..., :3], hero[..., 3]
lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

# The lower jaw, traced on the full-size picture. Generous where the neighbour is dark, exact where it is bright.
JAW = [(572, 1035), (640, 1035), (650, 1090), (655, 1150), (662, 1192), (700, 1150), (1130, 1150), (1168, 1192),
       (1180, 1150), (1188, 1090), (1192, 1035), (1255, 1035), (1265, 1100), (1265, 1200), (1250, 1300),
       (1228, 1345), (1185, 1420), (1120, 1472), (1040, 1502), (960, 1518), (860, 1518), (780, 1502),
       (700, 1472), (640, 1422), (596, 1345), (574, 1300), (560, 1200), (560, 1100)]
# where the teeth of both rows meet
MOUTH = [(655, 1140), (1175, 1140), (1185, 1240), (1160, 1300), (1100, 1322), (1000, 1328), (820, 1328),
         (730, 1322), (672, 1300), (648, 1240)]
# the line between the upper and the lower teeth
BITE = [(640, 1185), (660, 1195), (680, 1207), (700, 1220), (730, 1228), (760, 1232), (800, 1234), (850, 1236),
        (900, 1236), (950, 1236), (1000, 1234), (1040, 1232), (1080, 1230), (1110, 1226), (1135, 1218),
        (1155, 1205), (1170, 1195), (1190, 1185)]
xs = np.arange(W, dtype=np.float32)
ys = np.arange(H, dtype=np.float32)[:, None]
bite = np.interp(xs, [p[0] for p in BITE], [p[1] for p in BITE])[None, :]
inside_x = ((xs > 660) & (xs < 1170)).astype(np.float32)[None, :]
below = np.maximum((ys > bite).astype(np.float32), 1 - inside_x)      # beside the mouth the whole arm of the jaw moves
gap = (np.abs(ys - bite) < 7).astype(np.float32)
zone = poly_mask((W, H), MOUTH)
brass = (blur((lum > 0.16).astype(np.float32), 1.2) > 0.5).astype(np.float32)
cut = zone * (1 - brass) * gap                         # the dark line between the rows: always the throat
jaw = poly_mask((W, H), JAW) * below * (1 - cut)
jaw = np.maximum(jaw, zone * below * np.maximum(brass, 1 - gap))
# the iron straps that hold the jaw stay with the skull
STRAP_L = [(470, 1030), (552, 1030), (566, 1340), (500, 1345)]
STRAP_R = [(1352, 1030), (1270, 1030), (1256, 1340), (1322, 1345)]
jaw = jaw * (1 - poly_mask((W, H), STRAP_L)) * (1 - poly_mask((W, H), STRAP_R))
jaw, cut = blur(jaw, 1.1), blur(cut, 1.1)

# Behind her teeth: a brass speaking grille with a lamp behind it. Drawn here, because the painted mouth is shut.
IN = (640, 1150, 1190, 1440)
iw, ih = 330, 174
gy, gx = np.mgrid[0:ih, 0:iw].astype(np.float32)
cell = 13.0
bx, by = np.abs((gx / cell) % 1 - 0.5), np.abs((gy / cell) % 1 - 0.5)
bar = np.clip((np.maximum(bx, by) - 0.30) / 0.10, 0, 1)             # 1 on a bar, 0 in a hole
ridge = np.clip(1 - np.abs(np.maximum(bx, by) - 0.42) / 0.07, 0, 1)   # the lit crown of each bar
rr = np.hypot((gx - iw / 2) / (iw * 0.46), (gy - ih * 0.42) / (ih * 0.75))
hole = np.stack([0.95, 0.52, 0.16], 0)[:, None, None] * np.clip(1.15 - rr, 0, 1)[None] ** 1.6
metal = np.stack([0.30, 0.21, 0.10], 0)[:, None, None] * (0.35 + 0.65 * ridge[None]) * np.clip(1.25 - rr * 0.9, 0.15, 1)[None]
inner = (hole * (1 - bar[None]) + metal * bar[None]).transpose(1, 2, 0)
inner *= np.clip(1.0 - (gy / ih - 0.55) * 1.2, 0.2, 1)[..., None]     # darker toward the chin

# depth: near is white; grown past the outline so the mesh does not fold at the edge
dep = load_rgba(f"{SRC}/deep-depth.png")
dh, dw = dep.shape[:2]
dal = dep[..., 3]
d = bleed(np.dstack([dep[..., :3].mean(axis=2)] * 3), dal, rounds=8)[..., 0]
d = blur(d, 2.4)
lo, hi = np.percentile(d[dal > 0.5], [1, 99.5])
d = np.clip((d - lo) / (hi - lo), 0, 1)

# every lamp at full. The edit drew hands on the two gauges; the page draws its own, so they are painted out.
bz = load_rgba(f"{SRC}/deep-blaze.png")
bz_rgb = bleed(bz[..., :3], bz[..., 3], rounds=6)
GAUGES = [(304, 1707, 96), (1513, 1707, 96)]             # centre and face radius on the full-size hero
HANDWHEELS = [(389, 1963, 100), (1424, 1963, 100)]
kx, ky = dw / W, dh / H
byy, bxx = np.mgrid[0:dh, 0:dw].astype(np.float32)
for cx, cy, r in GAUGES:
    m = (np.hypot(bxx - cx * kx, byy - cy * ky) < r * kx * 0.86).astype(np.float32)
    soft = np.dstack([blur(bz_rgb[..., i] * m, 9) for i in range(3)]) / np.maximum(blur(m, 9), 1e-3)[..., None]
    dark = np.clip((soft.mean(axis=2) - bz_rgb.mean(axis=2) - 0.03) / 0.06, 0, 1) * m
    dark = np.clip(blur(dark, 1.2) * 2.5, 0, 1)[..., None]
    bz_rgb = bz_rgb * (1 - dark) + soft * dark


def tiles(size):
    return np.clip(np.hstack([resize(d, size), resize(jaw, size), resize(cut, size)]), 0, 1)


rows = {"desk": [], "phone": []}
hero_out = np.dstack([bleed(rgb, alpha, rounds=5), alpha])
for tier, hw, q, aw, bw_ in (("desk", 1280, 86, 640, 832), ("phone", 760, 80, 420, 480)):
    sfx = "" if tier == "desk" else "-phone"
    rows[tier].append((f"hero{sfx}.webp", save_webp(resize(hero_out, (hw, round(hw * H / W))), f"{OUT}/hero{sfx}.webp", q)))
    rows[tier].append((f"blaze{sfx}.webp", save_webp(resize(bz_rgb, (bw_, round(bw_ * H / W))), f"{OUT}/blaze{sfx}.webp", 80)))
    rows[tier].append((f"aux{sfx}.webp", save_webp(tiles((aw, round(aw * H / W))), f"{OUT}/aux{sfx}.webp", 92)))
rows["desk"].append(("inner.webp", save_webp(inner, f"{OUT}/inner.webp", 84)))
rows["phone"].append(rows["desk"][-1])

# ------------------------------------------------------------------ the bulkhead and the lake
wall = load_rgba(f"{SRC}/deep-wall.jpg")[..., :3]
wh, ww = wall.shape[:2]
r_, g_, b_ = wall[..., 0], wall[..., 1], wall[..., 2]
teal = (r_ < 0.12) & (g_ > 0.16) & (g_ < 0.40) & (b_ > 0.16) & (b_ < 0.42) & (np.abs(g_ - b_) < 0.08)
ty, tx = np.nonzero(teal)
near = np.hypot(tx - ww / 2, ty - wh * 0.43) < 520
tx, ty = tx[near], ty[near]
PC = (float(tx.mean()), float(ty.mean()))
PR = float(np.sqrt(len(tx) / np.pi))
water = load_rgba(f"{SRC}/deep-water.jpg")[..., :3]
for tier, wallw, wq, ws, sq in (("desk", 2720, 80, 1536, 80), ("phone", 1440, 76, 900, 76)):
    sfx = "" if tier == "desk" else "-phone"
    rows[tier].append((f"wall{sfx}.webp", save_webp(resize(wall, (wallw, round(wallw * wh / ww))), f"{OUT}/wall{sfx}.webp", wq)))
    rows[tier].append((f"water{sfx}.webp", save_webp(resize(water, (ws, ws)), f"{OUT}/water{sfx}.webp", sq)))

# ------------------------------------------------------------------ the fish, packed into one sheet
fish = load_rgba(f"{SRC}/deep-fish.png")
FISH = [("pike", 104, 108, 1436, 472), ("muskie", 104, 560, 1440, 948), ("walleye", 168, 1016, 1356, 1464),
        ("lmb", 1560, 72, 2620, 512), ("smb", 1572, 560, 2604, 988), ("perch", 1620, 1036, 2560, 1456)]
frgb = bleed(fish[..., :3], fish[..., 3], rounds=6)
fa = np.clip((fish[..., 3] - 0.04) / 0.92, 0, 1)
PAD = 10


def pack(scale):
    cells, colw, colh = [], [0, 0], [PAD, PAD]
    for i, (name, x0, y0, x1, y1) in enumerate(FISH):
        w, h = round((x1 - x0) * scale), round((y1 - y0) * scale)
        col = 0 if i < 3 else 1
        cells.append((name, col, colh[col], w, h, (x0, y0, x1, y1)))
        colh[col] += h + PAD
        colw[col] = max(colw[col], w)
    aw_, ah_ = PAD * 3 + colw[0] + colw[1], max(colh)
    sheet = np.zeros((ah_, aw_, 4), dtype=np.float32)
    uv = {}
    for name, col, y, w, h, (x0, y0, x1, y1) in cells:
        x = PAD if col == 0 else PAD * 2 + colw[0]
        piece = np.dstack([resize(frgb[y0:y1, x0:x1], (w, h)), np.clip(resize(fa[y0:y1, x0:x1], (w, h)), 0, 1)])
        sheet[y:y + h, x:x + w] = piece
        uv[name] = [round(x / aw_, 5), round(y / ah_, 5), round(w / aw_, 5), round(h / ah_, 5), round(w / h, 4)]
    sheet[..., :3] = bleed(sheet[..., :3], sheet[..., 3], rounds=4)
    return sheet, uv


for tier, scale, q in (("desk", 0.6, 86), ("phone", 0.34, 80)):
    sfx = "" if tier == "desk" else "-phone"
    sheet, uv = pack(scale)
    rows[tier].append((f"fish{sfx}.webp", save_webp(sheet, f"{OUT}/fish{sfx}.webp", q)))
    print(tier, "fish sheet", sheet.shape[1], "x", sheet.shape[0])
    for k, v in uv.items():
        print(f"  {k}: {v},")

for tier in rows:
    print(tier)
    report(rows[tier])

dfull = resize(d, (W, H))
print("porthole in the wall picture: centre", [round(PC[0] / ww, 5), round(PC[1] / wh, 5)], "glass radius / height", round(PR / wh, 5), "px", round(PC[0], 1), round(PC[1], 1), round(PR, 1))
print("jaw hinge y", round(1040 / H, 4), "depth at the hinge", round(float(dfull[1040, 575]), 3), round(float(dfull[1040, 1250]), 3))
print("inner rect uv", [round(IN[0] / W, 4), round(IN[1] / H, 4), round((IN[2] - IN[0]) / W, 4), round((IN[3] - IN[1]) / H, 4)])
print("gauges uv", [[round(x / W, 4), round(y / H, 4), round(r / W, 4)] for x, y, r in GAUGES], "depth", [round(float(dfull[y, x]), 3) for x, y, _ in GAUGES])
print("handwheels uv", [[round(x / W, 4), round(y / H, 4), round(r / W, 4)] for x, y, r in HANDWHEELS])

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)
    x0, y0, x1, y1 = 440, 980, 1380, 1560
    base = rgb[y0:y1, x0:x1].copy()
    ov = base.copy()
    ov[..., 1] = np.clip(ov[..., 1] + 0.55 * jaw[y0:y1, x0:x1], 0, 1)
    ov[..., 2] = np.clip(ov[..., 2] + 0.85 * cut[y0:y1, x0:x1], 0, 1)
    to_img(np.hstack([base, ov])).save(f"{DEBUG}/deep-masks.jpg", quality=90)
    to_img(np.hstack([resize(d, (454, 568)), resize(jaw, (454, 568)), resize(cut, (454, 568))])).save(f"{DEBUG}/deep-aux.jpg", quality=88)
    to_img(inner).save(f"{DEBUG}/deep-inner.png")
    to_img(resize(bz_rgb, (716, 896))).save(f"{DEBUG}/deep-blaze.jpg", quality=90)
    s, _ = pack(0.6)
    bg = np.full(s.shape[:2] + (3,), 0.25, dtype=np.float32)
    to_img(bg * (1 - s[..., 3:]) + s[..., :3] * s[..., 3:]).save(f"{DEBUG}/deep-fish.jpg", quality=88)
