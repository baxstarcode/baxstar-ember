#!/usr/bin/env python3
"""Bake the machine wall behind the Furnace Throne: the wall with its moving parts taken out, and the two
flywheels as pictures of their own.

  python3 scripts/stage/bake_throne_wall.py <folder with the original> [--debug <folder>]

Original (kept outside the repo; ElevenLabs flow fdw7ieBAEUiCau9vIAD2, model gemini-nano-banana-3):
  t-wall.jpg  2720x1530 RGB  an arch into the foundry hall between two vertical steam engines: governor,
                             cylinder, crosshead in a slotted guide, flywheel, chains, gauges, a valve wheel
What moves is drawn by the scene (places/throne/scene.mjs): the flywheels turn as cut-out pictures; the piston
rod, crosshead, connecting rod, governor balls and gauge needles are drawn fresh over the places they were
painted, which are cleaned here. All numbers are pixels of the original, for the left engine; the right one is
its mirror image about x = MIRROR / 2.
Writes assets/ember/stage/places/throne/wall*.webp and wheels*.webp and prints their weights.
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, poly_mask, report, resize, save_webp, to_img  # noqa: E402

SRC = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "/home/claude/stage-work/cipherplus/throne"
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/throne")

wall = load_rgba(f"{SRC}/t-wall.jpg")[..., :3]
H, W = wall.shape[:2]
MIRROR = 2718.0                                   # x of a point of the right engine = MIRROR - x of the same point on the left
xs = np.arange(W, dtype=np.float32)[None, :]
ys = np.arange(H, dtype=np.float32)[:, None]
both = lambda f: np.maximum(f(xs), f(MIRROR - xs))      # the same shape on both engines

# ---- the flywheels: a rim, a hub and eight spokes, face-on
WHEEL = (666.0, 1124.0)
RIM = (183.0, 230.0)
HUB = 50.0
SPOKE = (17.0, 12.5)                              # half width at the hub and at the rim


def wheel_mask(cx, cy):
    dx, dy = xs - cx, ys - cy
    r = np.sqrt(dx * dx + dy * dy)
    th = np.arctan2(dy, dx)
    k = np.round(th / (math.pi / 4)) * (math.pi / 4)
    perp = np.abs(r * np.sin(th - k))
    half = SPOKE[0] + (SPOKE[1] - SPOKE[0]) * np.clip((r - HUB) / (RIM[0] - HUB), 0, 1)
    spoke = np.clip(half + 1.5 - perp, 0, 1) * (r > HUB - 4) * (r < RIM[0] + 4)
    rim = np.clip(r - RIM[0] + 1, 0, 1) * np.clip(RIM[1] - r + 1, 0, 1)
    hub = np.clip(HUB + 1 - r, 0, 1)
    return np.maximum(np.maximum(spoke, rim), hub).astype(np.float32)


wheels = [(WHEEL[0], WHEEL[1]), (MIRROR - WHEEL[0], WHEEL[1])]
wm = [wheel_mask(cx, cy) for cx, cy in wheels]

# ---- what is painted where the moving parts will be drawn
AXIS = 686.0                                      # the piston rod's own middle
def slot(x):                                    # inside of the crosshead guide: a slot with round ends
    dx, dy = np.abs(x - 690.0), np.maximum(np.abs(ys - 733.0) - (141.0 - 36.0), 0.0)
    return (np.sqrt(dx * dx + dy * dy) < 36.0) * 1.0



rod = lambda x: (np.abs(x - AXIS) < 17.0) * (ys > 546) * (ys <= 592)                         # the piston rod above the guide
con = lambda x: (np.abs(x - (688.0 + (ys - 785.0) * (716.0 - 688.0) / (1075.0 - 785.0))) < 20.0) * (ys > 780) * (ys < 1085)      # the connecting rod
gov = lambda x: (((x > 579) & (x < 663)) | ((x > 735) & (x < 821))) * (ys > 92) * (ys < 282) + ((x >= 663) & (x <= 735)) * (ys > 128) * (ys < 204) * (np.abs(x - 698.0) > 13.0)      # the governor's balls, arms and links, in their dark recess
erase = np.clip(both(slot) + both(rod) + both(con), 0, 1).astype(np.float32)
unknown = np.clip(erase + wm[0] + wm[1], 0, 1)
unknown = (blur(unknown, 1.6) > 0.04).astype(np.float32)           # a little wider than the parts: their soft edges and shadows go too
base = bleed(wall * (1 - unknown[..., None]), 1 - unknown, rounds=10)
base = np.where(unknown[..., None] > 0.5, blur(base, 2.5), base)
# behind a flywheel nothing keeps its shape: a soft dark ground, so no shadow of a spoke stands still while the wheel turns
for (cx, cy), m in zip(wheels, wm):
    disc = np.clip((RIM[1] + 6 - np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2)) / 10.0, 0, 1)[..., None]
    y0, y1, x0, x1 = int(cy) - 250, int(cy) + 250, int(cx) - 250, int(cx) + 250
    soft = blur(base[y0:y1, x0:x1], 14.0) * 0.82
    base[y0:y1, x0:x1] = base[y0:y1, x0:x1] * (1 - disc[y0:y1, x0:x1]) + soft * disc[y0:y1, x0:x1]
# the inside of the guide is a dark back plate, and so is the recess behind the governor
inside = blur(both(slot).astype(np.float32), 0.8)[..., None]
base = base * (1 - inside) + inside * np.array([0.030, 0.027, 0.025], dtype=np.float32)
recess = blur(np.clip(both(gov), 0, 1).astype(np.float32), 2.0)[..., None]
base = base * (1 - recess) + recess * np.array([0.040, 0.036, 0.033], dtype=np.float32)
erase = np.clip(erase + both(gov), 0, 1)

# ---- the gauges: the painted needle is taken off each face by turning the face about its own middle
GAUGES = [(538.7, 460.0, 34.0), (900.0, 460.0, 34.0), (473.0, 657.0, 26.0)]      # x, y, radius of the face
gauges = GAUGES + [(MIRROR - x, y, r) for x, y, r in GAUGES]


def bil(img, x, y):
    x = np.clip(x, 0, img.shape[1] - 1.001); y = np.clip(y, 0, img.shape[0] - 1.001)
    x0 = x.astype(np.int32); y0 = y.astype(np.int32); fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    return (img[y0, x0] * (1 - fx) + img[y0, x0 + 1] * fx) * (1 - fy) + (img[y0 + 1, x0] * (1 - fx) + img[y0 + 1, x0 + 1] * fx) * fy


for gx, gy, gr in gauges:
    R = int(gr) + 2
    yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32)
    rr = np.sqrt(xx * xx + yy * yy)
    turns = [bil(base, gx + xx * math.cos(a) - yy * math.sin(a), gy + xx * math.sin(a) + yy * math.cos(a)) for a in np.arange(12) * (math.pi / 6)]
    med = np.median(np.stack(turns), axis=0)
    k = np.clip((gr * 0.90 - rr) / 3.0, 0, 1)[..., None]
    y0, x0 = int(round(gy)) - R, int(round(gx)) - R
    base[y0:y0 + 2 * R + 1, x0:x0 + 2 * R + 1] = base[y0:y0 + 2 * R + 1, x0:x0 + 2 * R + 1] * (1 - k) + med * k

# ---- the flywheels as pictures of their own, colour grown past their outline
S = 240
sprites = []
for (cx, cy), m in zip(wheels, wm):
    x0, y0 = int(round(cx)) - S, int(round(cy)) - S
    rgb = bleed(wall[y0:y0 + 2 * S, x0:x0 + 2 * S] * m[y0:y0 + 2 * S, x0:x0 + 2 * S, None], m[y0:y0 + 2 * S, x0:x0 + 2 * S], rounds=5)
    sprites.append(np.dstack([rgb, blur(m[y0:y0 + 2 * S, x0:x0 + 2 * S], 0.7)]))
atlas = np.hstack(sprites)

rows = {"desk": [], "phone": []}
for tier, ww, q, aw in (("desk", 2560, 82, 960), ("phone", 1440, 76, 560)):
    sfx = "" if tier == "desk" else "-phone"
    rows[tier].append((f"wall{sfx}.webp", save_webp(resize(base, (ww, round(ww * H / W))), f"{OUT}/wall{sfx}.webp", q)))
    rows[tier].append((f"wheels{sfx}.webp", save_webp(resize(atlas, (aw, aw // 2)), f"{OUT}/wheels{sfx}.webp", 84)))
for tier in rows:
    print(tier)
    report(rows[tier])

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)
    for name, (x0, y0, x1, y1) in {"l": (380, 0, 1040, 1400), "r": (1680, 0, 2340, 1400)}.items():
        ov = wall[y0:y1, x0:x1].copy()
        ov[..., 0] = np.clip(ov[..., 0] + 0.5 * erase[y0:y1, x0:x1], 0, 1)
        ov[..., 1] = np.clip(ov[..., 1] + 0.4 * (wm[0] + wm[1])[y0:y1, x0:x1], 0, 1)
        to_img(np.hstack([ov, base[y0:y1, x0:x1]])).resize((1320 * 3 // 4, 1400 * 3 // 4)).save(f"{DEBUG}/wall-{name}.jpg", quality=88)
