#!/usr/bin/env python3
"""Bake The Map Room (place 6) from its generated originals into what the page loads.

  python3 scripts/stage/bake_maps.py <folder with the originals> [--debug <folder>]

Originals (kept outside the repo; ElevenLabs flow sPWnK1wuLRpwLgRjvXug, model gemini-nano-banana-3):
  maps-hero.png   1817x2272 RGBA  the engraved brass skull with crystal eyes on its spindle
  maps-blaze.png   895x1120 RGBA  the same with the lamp inside at full (an edit of the hero)
  maps-depth.png   895x1120 RGBA  its depth map (an edit of the hero)
  maps-room.jpg   2720x1530 RGB   the chart room at night: window, glazed cabinet, globe, plan chests, table
  maps-world.jpg  1344x756  RGB   the world, flat, with no words on it: what the globe turns
Writes assets/ember/stage/places/maps/*.webp in two sizes and prints their weights and the numbers
the scene file repeats.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, poly_mask, report, resize, save_webp, to_img  # noqa: E402

SRC = sys.argv[1]
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/maps")
os.makedirs(OUT, exist_ok=True)

# ------------------------------------------------------------------ Ember
hero = load_rgba(f"{SRC}/maps-hero.png")
H, W = hero.shape[:2]
rgb, alpha = hero[..., :3], hero[..., 3]
lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

# The lower jaw, traced on the full-size picture: both arms up to the hinge, the body, the chin.
JAW = [(498, 1150), (560, 1140), (610, 1180), (628, 1260), (640, 1340), (655, 1378), (1158, 1378), (1172, 1340),
       (1186, 1260), (1205, 1180), (1250, 1140), (1312, 1150), (1318, 1250), (1310, 1400), (1296, 1500),
       (1262, 1560), (1200, 1610), (1120, 1660), (1020, 1695), (900, 1708), (790, 1695), (690, 1655),
       (610, 1605), (545, 1545), (512, 1480), (500, 1380), (494, 1250)]
# where the teeth of both rows meet
MOUTH = [(640, 1290), (1170, 1290), (1180, 1400), (1160, 1470), (1100, 1495), (900, 1500), (700, 1495), (650, 1470), (630, 1400)]
# the line between the upper and the lower teeth
BITE = [(640, 1368), (670, 1376), (700, 1384), (750, 1392), (800, 1396), (850, 1398), (900, 1398), (950, 1398),
        (1000, 1396), (1050, 1392), (1100, 1386), (1130, 1378), (1165, 1368)]
xs = np.arange(W, dtype=np.float32)
ys = np.arange(H, dtype=np.float32)[:, None]
bite = np.interp(xs, [p[0] for p in BITE], [p[1] for p in BITE])[None, :]
inside_x = ((xs > 652) & (xs < 1160)).astype(np.float32)[None, :]
below = np.maximum((ys > bite).astype(np.float32), 1 - inside_x)      # beside the mouth the whole arm of the jaw moves
gap = (np.abs(ys - bite) < 6).astype(np.float32)
zone = poly_mask((W, H), MOUTH)
brass = (blur((lum > 0.17).astype(np.float32), 1.2) > 0.5).astype(np.float32)
cut = zone * (1 - brass) * gap                         # the dark line between the rows: always the throat
jaw = poly_mask((W, H), JAW) * below * (1 - cut) * (alpha > 0.5)
jaw, cut = blur(jaw, 1.1), blur(cut, 1.1)

# Behind her teeth: the lamp that is the orrery's sun. Drawn here, because the painted mouth is shut.
IN = (640, 1300, 1180, 1560)
iw, ih = 324, 156
gy, gx = np.mgrid[0:ih, 0:iw].astype(np.float32)
rr = np.hypot((gx - iw / 2) / (iw * 0.5), (gy - ih * 0.36) / (ih * 0.8))
ang = np.arctan2(gy - ih * 0.36, gx - iw / 2)
facet = 0.82 + 0.18 * np.cos(ang * 9.0) * np.clip(rr * 1.6, 0, 1)        # cut like her eyes
core = np.clip(1.12 - rr, 0, 1) ** 1.5 * facet
inner = np.stack([1.0 * core, 0.60 * core ** 1.25, 0.20 * core ** 1.9], -1) * np.clip(1.0 - (gy / ih - 0.5) * 1.1, 0.25, 1)[..., None]

# depth: near is white; grown past the outline so the mesh does not fold at the edge
dep = load_rgba(f"{SRC}/maps-depth.png")
dh, dw = dep.shape[:2]
dal = dep[..., 3]
d = bleed(np.dstack([dep[..., :3].mean(axis=2)] * 3), dal, rounds=8)[..., 0]
d = blur(d, 2.4)
lo, hi = np.percentile(d[dal > 0.5], [1, 99.5])
d = np.clip((d - lo) / (hi - lo), 0, 1)

bz = load_rgba(f"{SRC}/maps-blaze.png")
bz_rgb = bleed(bz[..., :3], bz[..., 3], rounds=6)
# The edit lit her whole head as well as the lamp inside it. The page mixes this picture in everywhere as she warms,
# so away from her eyes, nose and mouth it is brought most of the way back to the resting picture: the lamp glows,
# the brass does not bleach.
base_s = resize(bleed(rgb, alpha, rounds=5), (dw, dh))
vy, vx = np.mgrid[0:dh, 0:dw].astype(np.float32)
vx, vy = vx / dw, vy / dh
ell = lambda cx, cy, rx, ry: np.clip(1.35 - np.hypot((vx - cx) / rx, (vy - cy) / ry), 0, 1)
keep = np.clip(np.maximum.reduce([ell(0.3727, 0.369, 0.085, 0.068), ell(0.6328, 0.369, 0.085, 0.068), ell(0.5, 0.475, 0.075, 0.075), ell(0.5, 0.615, 0.22, 0.07)]) * 1.6, 0.30, 1.0)
keep = blur(keep, 6)[..., None]
bz_rgb = base_s + (bz_rgb - base_s) * keep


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

# ------------------------------------------------------------------ the room, and the world for its globe
room = load_rgba(f"{SRC}/maps-room.jpg")[..., :3]
rh, rw = room.shape[:2]
world = load_rgba(f"{SRC}/maps-world.jpg")[..., :3]

# The globe in the room picture: a ball in a brass ring, a wooden ring round its middle, a stand in front of its
# lower half. The mask says where the turning ball may be drawn: on the ball, but not where wood is in front of it.
GC, GR = (1935.0, 770.0), 199.0
BOX = (1680, 540, 2200, 1020)                          # the piece of the picture the mask covers
bx0, by0, bx1, by1 = BOX
piece = room[by0:by1, bx0:bx1]
py, px = np.mgrid[by0:by1, bx0:bx1].astype(np.float32)
rad = np.hypot(px - GC[0], py - GC[1])
ball = np.clip((GR - rad) / 2.0, 0, 1)
plum = piece @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
ring_band = ((py > 766) & (py < 814)).astype(np.float32)               # the wooden ring round its middle
low = (py >= 814).astype(np.float32)
# the two arms of the stand that cross the lower half, traced
ARM_L = [(1810, 790), (1816, 840), (1830, 892), (1850, 942), (1876, 985), (1898, 976), (1872, 934), (1852, 886), (1838, 838), (1832, 790)]
ARM_R = [(2112, 790), (2108, 840), (2096, 890), (2078, 940), (2052, 980), (2030, 968), (2056, 930), (2074, 884), (2086, 838), (2090, 790)]
wood = np.maximum(poly_mask((rw, rh), ARM_L), poly_mask((rw, rh), ARM_R))[by0:by1, bx0:bx1]
wood = np.clip(blur(wood, 1.6) * 1.6, 0, 1)
ball = ball * np.clip((958 - py) / 6.0, 0, 1)            # the cradle at the foot of the ball stays
gmask = np.clip(ball * (1 - ring_band) * (1 - wood), 0, 1)
gmask = blur(gmask, 0.8)

for tier, roomw, rq, ww_, wq in (("desk", 2400, 80, 1024, 80), ("phone", 1280, 76, 640, 76)):
    sfx = "" if tier == "desk" else "-phone"
    rows[tier].append((f"room{sfx}.webp", save_webp(resize(room, (roomw, round(roomw * rh / rw))), f"{OUT}/room{sfx}.webp", rq)))
    rows[tier].append((f"world{sfx}.webp", save_webp(resize(world, (ww_, round(ww_ * world.shape[0] / world.shape[1]))), f"{OUT}/world{sfx}.webp", wq)))
gm = np.dstack([gmask] * 3)
rows["desk"].append(("globe.webp", save_webp(resize(gm, (260, 240)), f"{OUT}/globe.webp", 88)))
rows["phone"].append(rows["desk"][-1])

for tier in rows:
    print(tier)
    report(rows[tier])

dfull = resize(d, (W, H))
print("jaw hinge y", round(1145 / H, 4), "depth at the hinge", round(float(dfull[1145, 520]), 3), round(float(dfull[1145, 1300]), 3), "depth at the chin", round(float(dfull[1650, 900]), 3))
print("inner rect uv", [round(IN[0] / W, 4), round(IN[1] / H, 4), round((IN[2] - IN[0]) / W, 4), round((IN[3] - IN[1]) / H, 4)])
print("globe: centre", GC, "radius", GR, "mask box uv", [round(bx0 / rw, 5), round(by0 / rh, 5), round((bx1 - bx0) / rw, 5), round((by1 - by0) / rh, 5)])
print("lum in the ball: upper", np.percentile(plum[(rad < GR * 0.9) & (py < 760)], [5, 50, 95]).round(3), "lower", np.percentile(plum[(rad < GR * 0.9) & (py > 820)], [5, 50, 95]).round(3))

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)
    x0, y0, x1, y1 = 440, 1080, 1380, 1760
    base = rgb[y0:y1, x0:x1].copy()
    ov = base.copy()
    ov[..., 1] = np.clip(ov[..., 1] + 0.55 * jaw[y0:y1, x0:x1], 0, 1)
    ov[..., 2] = np.clip(ov[..., 2] + 0.85 * cut[y0:y1, x0:x1], 0, 1)
    to_img(np.hstack([base, ov])).save(f"{DEBUG}/maps-masks.jpg", quality=90)
    to_img(np.hstack([resize(d, (454, 568)), resize(jaw, (454, 568)), resize(cut, (454, 568))])).save(f"{DEBUG}/maps-aux.jpg", quality=88)
    to_img(inner).save(f"{DEBUG}/maps-inner.png")
    to_img(np.hstack([resize(base_s, (448, 560)), resize(bz_rgb, (448, 560))])).save(f"{DEBUG}/maps-blaze.jpg", quality=90)
    g = piece.copy()
    g[..., 1] = np.clip(g[..., 1] + 0.5 * gmask, 0, 1)
    to_img(np.hstack([piece, g])).save(f"{DEBUG}/maps-globe.jpg", quality=90)
