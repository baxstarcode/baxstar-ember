#!/usr/bin/env python3
"""Bake the Valve Room (place 3) from its generated originals into what the page loads.

  python3 scripts/stage/bake_valves.py <folder with the originals> [--debug <folder>]

Originals (kept outside the repo; ElevenLabs flow tOhbbWFp9maHhyT1G5XO, model gemini-nano-banana-3):
  v-hero.png   1752x2336 RGBA  Ember: a skull of brass under a glass valve dome, on a tube socket
  v-blaze.png   864x1152 RGBA  the same at full power (an edit of the hero)
  v-depth.png   864x1152 RGBA  its depth map (an edit of the hero)
  v-wall.jpg   2720x1530 RGB   the wall: five tiers of fourteen valves
  v-deck.jpg   3061x1312 RGB   the tape transport, seen flat from the front
Writes assets/ember/stage/places/valves/*.webp in two sizes and prints their weights.
What the scene file needs to know about these pictures (where the wheels are, where her eyes are) is
measured on the originals and written in the scene file; this script prints the numbers again.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, poly_mask, report, resize, save_webp, to_img  # noqa: E402

SRC = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "/home/claude/lanes/vf-work/gen"
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/valves")

hero = load_rgba(f"{SRC}/v-hero.png")
H, W = hero.shape[:2]
rgb, alpha = hero[..., :3].copy(), hero[..., 3].copy()
xs = np.arange(W, dtype=np.float32)[None, :]
ys = np.arange(H, dtype=np.float32)[:, None]

# ---- the cables leave the picture at both sides: let them run out into the dark instead of ending on a line
edge = np.clip(np.minimum(xs, W - 1 - xs) / 210.0, 0, 1)
alpha *= edge * edge * (3 - 2 * edge)

# ---- the jaw, traced on the full-size picture (pixels)
# the line between the upper and the lower teeth
BITE = [(600, 1470), (640, 1478), (660, 1482), (680, 1486), (700, 1487), (720, 1492), (760, 1498), (800, 1503), (840, 1510),
        (900, 1511), (940, 1508), (980, 1503), (1020, 1497), (1060, 1488), (1080, 1484), (1100, 1478), (1120, 1470), (1160, 1462)]
# the jawbone with its arms up to the hinges, generous where the neighbour is clear or dark
JAW = [(538, 1322), (612, 1322), (640, 1440), (1118, 1440), (1146, 1322), (1222, 1322), (1236, 1420), (1232, 1560),
       (1214, 1640), (1168, 1700), (1100, 1748), (1000, 1778), (880, 1788), (760, 1778), (660, 1748), (592, 1700),
       (546, 1640), (528, 1560), (524, 1420)]
# the teeth of both rows and what shows between them
MOUTH = [(646, 1396), (1114, 1396), (1122, 1470), (1104, 1548), (1040, 1582), (880, 1592), (720, 1582), (656, 1548), (638, 1470)]
HINGE_Y = 1385

curve = lambda pts: np.interp(xs[0], [p[0] for p in pts], [p[1] for p in pts])[None, :]
bite = curve(BITE)
inside_x = ((xs > 648) & (xs < 1112)).astype(np.float32)
below = np.maximum((ys > bite).astype(np.float32), 1 - inside_x)       # beside the mouth the whole arm moves
zone = poly_mask((W, H), MOUTH)
# between the teeth the picture is clear in places: that is the throat, not the wall behind her
hole = zone * (alpha < 0.5)
dark = zone * (alpha >= 0.5) * ((rgb.max(axis=2) < 0.16) & (np.abs(ys - bite) < 34)).astype(np.float32)
cut = np.clip(hole + dark, 0, 1)
alpha = np.maximum(alpha, zone * (hole > 0))
rgb = np.where((hole > 0)[..., None], np.array([0.05, 0.03, 0.02], dtype=np.float32), rgb)
jaw = poly_mask((W, H), JAW) * below * (1 - cut) * (alpha > 0.02)
jaw, cut = blur(jaw, 1.1), blur(cut, 1.0)

# ---- the throat: what the jaw uncovers when it drops. Dark, with the glow of the filament coming up from inside
IN = (600, 1380, 1160, 1800)                          # x0, y0, x1, y1
ix0, iy0, ix1, iy1 = IN
bz = load_rgba(f"{SRC}/v-blaze.png")
bh, bw = bz.shape[:2]
bz_full = resize(bz[..., :3], (W, H))
iy, ix = np.mgrid[0:iy1 - iy0, 0:ix1 - ix0].astype(np.float32)
u, v = ix / (ix1 - ix0), iy / (iy1 - iy0)
glow = np.exp(-(((u - 0.5) / 0.34) ** 2 + ((v - 0.16) / 0.30) ** 2))
inner = np.stack([0.030 + 0.95 * glow, 0.016 + 0.40 * glow ** 1.5, 0.010 + 0.10 * glow ** 2.2], axis=-1)
# a hint of the back teeth and the ribs of the throat, so it is not a flat glow
ribs = 0.5 + 0.5 * np.sin(u * 46.0 + np.sin(v * 9.0) * 1.3)
inner *= (0.80 + 0.20 * ribs)[..., None] * (1 - 0.75 * np.clip((v - 0.30) / 0.6, 0, 1))[..., None]

# ---- depth: near is white. Grown past the outline so the mesh does not fold at the edge
dep = load_rgba(f"{SRC}/v-depth.png")
dh, dw = dep.shape[:2]
dal = dep[..., 3]
d = bleed(np.dstack([dep[..., :3].mean(axis=2)] * 3), dal, rounds=8)[..., 0]
d = blur(d, 1.6)
lo, hi = np.percentile(d[dal > 0.5], [1, 99.5])
d = np.clip((d - lo) / (hi - lo), 0, 1)

# ---- the full-power picture, colour grown past the outline
bz_rgb = bleed(bz[..., :3], bz[..., 3], rounds=6)

# ---- the wall and the tape transport
wall = load_rgba(f"{SRC}/v-wall.jpg")[..., :3]
wh, ww = wall.shape[:2]
deck = load_rgba(f"{SRC}/v-deck.jpg")[..., :3]
kh, kw = deck.shape[:2]


def tiles(size):
    return np.clip(np.hstack([resize(d, size), resize(jaw, size), resize(cut, size)]), 0, 1)


rows = {"desk": [], "phone": []}
os.makedirs(OUT, exist_ok=True)
hero_out = np.dstack([bleed(rgb, alpha, rounds=5), alpha])
for tier, hw, q, aw, bw_, wallw, wq, deckw, dq in (("desk", 1280, 86, 640, 864, 2560, 80, 2400, 82), ("phone", 720, 80, 400, 480, 1440, 74, 1280, 76)):
    sfx = "" if tier == "desk" else "-phone"
    rows[tier].append((f"hero{sfx}.webp", save_webp(resize(hero_out, (hw, round(hw * H / W))), f"{OUT}/hero{sfx}.webp", q)))
    rows[tier].append((f"blaze{sfx}.webp", save_webp(resize(bz_rgb, (bw_, round(bw_ * H / W))), f"{OUT}/blaze{sfx}.webp", 80)))
    rows[tier].append((f"aux{sfx}.webp", save_webp(tiles((aw, round(aw * H / W))), f"{OUT}/aux{sfx}.webp", 92)))
    rows[tier].append((f"wall{sfx}.webp", save_webp(resize(wall, (wallw, round(wallw * wh / ww))), f"{OUT}/wall{sfx}.webp", wq)))
    rows[tier].append((f"deck{sfx}.webp", save_webp(resize(deck, (deckw, round(deckw * kh / kw))), f"{OUT}/deck{sfx}.webp", dq)))
rows["desk"].append(("inner.webp", save_webp(resize(inner, (280, 210)), f"{OUT}/inner.webp", 84)))
rows["phone"].append(rows["desk"][-1])
for tier in rows:
    print(tier)
    report(rows[tier])

# numbers the scene file needs, in uv
dfull = resize(d, (W, H))
print("hero size", [W, H], "aspect", round(W / H, 4))
print("jaw hinge y", round(HINGE_Y / H, 4), "depth at the hinges", round(float(dfull[HINGE_Y, 540]), 3), round(float(dfull[HINGE_Y, 1215]), 3))
print("inner rect uv", [round(ix0 / W, 4), round(iy0 / H, 4), round((ix1 - ix0) / W, 4), round((iy1 - iy0) / H, 4)])
print("eyes uv", [round(662 / W, 4), round(1020 / H, 4)], [round(1090 / W, 4), round(1020 / H, 4)], "radius", round(105 / W, 4), round(105 / H, 4))
print("filament uv", [round(880 / W, 4), round(685 / H, 4)], "mouth uv", [round(880 / W, 4), round(1500 / H, 4)])
print("deck size", [kw, kh], "wall size", [ww, wh])

if DEBUG:
    from PIL import ImageDraw
    os.makedirs(DEBUG, exist_ok=True)
    x0, y0, x1, y1 = 460, 1260, 1300, 1820
    base = rgb[y0:y1, x0:x1].copy()
    ov = base.copy()
    ov[..., 1] = np.clip(ov[..., 1] + 0.55 * jaw[y0:y1, x0:x1], 0, 1)          # jaw green
    ov[..., 2] = np.clip(ov[..., 2] + 0.85 * cut[y0:y1, x0:x1], 0, 1)          # cut blue
    im = to_img(np.hstack([base, ov]))
    dr = ImageDraw.Draw(im)
    for x in range(500, x1, 100):
        dr.line([(x - x0, 0), (x - x0, 12)], fill=(0, 255, 255)); dr.text((x - x0 + 2, 0), str(x), fill=(0, 255, 255))
    for y in range(1300, y1, 100):
        dr.line([(0, y - y0), (12, y - y0)], fill=(0, 255, 255)); dr.text((14, y - y0 - 5), str(y), fill=(0, 255, 255))
    im.save(f"{DEBUG}/valves-masks.jpg", quality=90)
    to_img(np.hstack([resize(d, (438, 584)), resize(jaw, (438, 584)), resize(cut, (438, 584))])).save(f"{DEBUG}/valves-aux.jpg", quality=88)
    to_img(inner).save(f"{DEBUG}/valves-inner.jpg", quality=90)
