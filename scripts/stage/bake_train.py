#!/usr/bin/env python3
"""Bake the Night Train (place 4) from its generated originals into what the page loads.

  python3 scripts/stage/bake_train.py <folder with the originals> [--debug <folder>]

Originals (kept outside the repo; ElevenLabs flow 4gtTlt3pNXdRetoCCfrM, model gemini-nano-banana-3):
  t-hero.png   1817x2272 RGBA  the firebox door: an iron oval with her brass skull cast into it, the jaw a hinged piece
  t-blaze.png   895x1120 RGBA  the same door with the fire roaring behind it (an edit of the hero)
  t-depth.png   895x1120 RGBA  its depth map (an edit of the hero)
  t-cab.jpg    2720x1530 RGB   the cab: the backhead with its gauges, valves and pipes, a wall with two windows at each side

Writes assets/ember/stage/places/train/*.webp and prints their weights and the numbers the scene file needs.
What is made here besides her pictures: the cab with the painted needles taken off its gauge faces (the scene
draws needles that move), a mask of the window glass (the scene draws the night country there), and the small
tile of stains and scratches that the scene's own metal parts wear.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, poly_mask, report, resize, save_webp, to_img  # noqa: E402

SRC = sys.argv[1]
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/train")

hero = load_rgba(f"{SRC}/t-hero.png")
H, W = hero.shape[:2]
rgb, alpha = hero[..., :3], hero[..., 3]
lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

# ---- the jaw, traced on the full-size picture (pixels). It is a casting of its own: two straps rise to a hinge
# bolt at each side of the skull, and the fire shows between the rows of teeth and beside the straps.
JAW = [(520, 1300), (600, 1300), (605, 1400), (615, 1480), (640, 1530), (690, 1552),
       (1125, 1552), (1180, 1530), (1205, 1480), (1215, 1400), (1222, 1300), (1300, 1300),
       (1292, 1400), (1282, 1500), (1270, 1600), (1252, 1680), (1218, 1770), (1152, 1850), (1062, 1896),
       (920, 1910), (780, 1900), (690, 1862), (618, 1792), (573, 1700), (550, 1600), (538, 1500), (528, 1400)]
# a line through the middle of the gap between the upper and the lower teeth
BITE = [(620, 1500), (700, 1527), (760, 1543), (850, 1578), (905, 1580), (960, 1578), (1050, 1543), (1110, 1527), (1205, 1500)]
# the lowest points of the upper teeth, and the tips of the lower teeth
UPPER = [(640, 1470), (700, 1495), (760, 1508), (800, 1535), (850, 1545), (905, 1548), (960, 1545), (1010, 1535), (1050, 1508), (1110, 1495), (1180, 1470)]
LOWER = [(640, 1540), (700, 1558), (760, 1580), (800, 1605), (850, 1612), (905, 1614), (960, 1612), (1010, 1605), (1050, 1580), (1110, 1558), (1180, 1540)]
# where the dark of the open mouth can be
MOUTH = [(605, 1340), (690, 1345), (700, 1470), (800, 1520), (1010, 1520), (1110, 1470), (1125, 1345), (1215, 1340),
         (1222, 1480), (1195, 1560), (1120, 1640), (1010, 1650), (800, 1650), (700, 1640), (628, 1560), (600, 1480)]

xs = np.arange(W, dtype=np.float32)
ys = np.arange(H, dtype=np.float32)[:, None]
curve = lambda pts: np.interp(xs, [p[0] for p in pts], [p[1] for p in pts])[None, :]
inside_x = ((xs > 618) & (xs < 1208)).astype(np.float32)[None, :]
below = np.maximum((ys > curve(BITE)).astype(np.float32), 1 - inside_x)      # beside the mouth the whole strap moves
gap = ((ys > curve(UPPER) - 10) & (ys < curve(LOWER) + 10)).astype(np.float32)
zone = poly_mask((W, H), MOUTH)
brass = (blur(((lum > 0.20) & (rgb[..., 1] > rgb[..., 2] * 1.15)).astype(np.float32), 1.2) > 0.5).astype(np.float32)   # fire is bright too, but it has no green
cut = zone * (1 - brass) * gap * (alpha > 0.5)                  # the open mouth: always shows the throat
jaw = poly_mask((W, H), JAW) * below * (1 - cut) * (alpha > 0.3)
jaw = np.maximum(jaw, zone * below * np.maximum(brass, 1 - gap) * (alpha > 0.3))
jaw, cut = blur(jaw, 1.1), blur(cut, 1.1)

# ---- the throat: the fire painted between the teeth, grown outward so it fills everything the jaw can uncover
IN = (560, 1300, 1260, 1960)                          # x0, y0, x1, y1
ix0, iy0, ix1, iy1 = IN
inner_known = (zone * (1 - brass) * (alpha > 0.5))[iy0:iy1, ix0:ix1]
inner = bleed(rgb[iy0:iy1, ix0:ix1] * inner_known[..., None], inner_known, rounds=9)
inner = blur(inner, 3.0)
fall = np.clip((np.arange(iy1 - iy0, dtype=np.float32)[:, None] - 330) / 260.0, 0, 1)
inner = inner * (1 - 0.75 * fall[..., None])

# ---- depth: near is white. Grown past the outline so the mesh does not fold at the edge.
dep = load_rgba(f"{SRC}/t-depth.png")
dal = dep[..., 3]
d = bleed(np.dstack([dep[..., :3].mean(axis=2)] * 3), dal, rounds=8)[..., 0]
d = resize(d, (W, H))
d = d * (1 - 0.5 * blur(cut, 6))
d = blur(d, 5.0)
lo, hi = np.percentile(d[alpha > 0.5], [1, 99.5])
d = np.clip((d - lo) / (hi - lo), 0, 1)

# ---- the lit picture, colour grown past the outline
bz = load_rgba(f"{SRC}/t-blaze.png")
bz_rgb = bleed(bz[..., :3], bz[..., 3], rounds=6)

# ---- the cab
cab = load_rgba(f"{SRC}/t-cab.jpg")[..., :3].copy()
CH, CW = cab.shape[:2]
clum = cab @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

# Gauge faces: centre x, y and the radius of the cream face, measured on the plate. The painted needle lies
# across the middle of each face. It is taken off by laying a quarter-turned copy of the face over it (the face
# is the same all the way round inside its ring of marks), and the scene draws a needle that moves.
GAUGES = {"A": (829.6, 292.5, 42.0), "B": (728.8, 419.6, 50.0), "C": (1086.7, 434.2, 47.0), "D": (792.8, 682.0, 40.0),
          "E": (1895.0, 300.0, 42.7), "F": (2010.0, 528.0, 30.0), "G": (1204.2, 321.7, 55.6)}
pil = to_img(cab)
yy, xx = np.mgrid[0:CH, 0:CW].astype(np.float32)
for name, (gx, gy, gr) in GAUGES.items():
    x0, y0, x1, y1 = int(gx - gr - 4), int(gy - gr - 4), int(gx + gr + 5), int(gy + gr + 5)
    sub = cab[y0:y1, x0:x1]
    rr = np.hypot(xx[y0:y1, x0:x1] - gx, yy[y0:y1, x0:x1] - gy)
    face = np.median(sub[(rr < 0.6 * gr) & (clum[y0:y1, x0:x1] > 0.4)], axis=0)
    dark = (clum[y0:y1, x0:x1] < 0.62 * (face @ np.array([0.2126, 0.7152, 0.0722]))) & (rr < 0.70 * gr)
    need = np.asarray(Image.fromarray((dark * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7)), dtype=np.float32) / 255.0
    need = blur(need, 1.2) * (rr < 0.74 * gr)
    turned = np.asarray(pil.rotate(90, resample=Image.BICUBIC, center=(gx, gy)).crop((x0, y0, x1, y1)), dtype=np.float32) / 255.0
    turned2 = np.asarray(pil.rotate(45, resample=Image.BICUBIC, center=(gx, gy)).crop((x0, y0, x1, y1)), dtype=np.float32) / 255.0
    tl = turned @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    fill = np.where((tl > 0.75 * (face @ np.array([0.2126, 0.7152, 0.0722])))[..., None], turned, turned2)      # where the quarter turn lands on the needle's other half
    fl = fill @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    fill = np.where((fl > 0.7 * (face @ np.array([0.2126, 0.7152, 0.0722])))[..., None], fill, face[None, None, :] * (0.9 + 0.1 * (rr[..., None] < 0.5 * gr)))
    cab[y0:y1, x0:x1] = sub * (1 - need[..., None]) + blur(fill, 0.8) * need[..., None]

# The glass of the four window panes: traced, then cut to what is really dark, so the iron frames keep their edges.
PANES = [[(0, 112), (60, 140), (120, 170), (180, 202), (205, 222), (220, 250), (224, 300), (224, 860), (210, 880), (0, 905)],
         [(313, 268), (360, 285), (420, 305), (452, 322), (468, 345), (472, 400), (472, 810), (462, 838), (440, 845), (313, 850)]]
PANES += [[(CW - x, y) for x, y in p] for p in PANES]
panes = np.zeros((CH, CW), dtype=np.float32)
for p in PANES:
    panes = np.maximum(panes, poly_mask((CW, CH), p))
glass = blur(panes, 3.0) * (1 - np.clip((blur(clum, 2.0) - 0.035) / 0.03, 0, 1))
glass = np.clip(blur(glass, 1.2) * 1.15, 0, 1)
# how far each point of the cab is from a window: the cold light that comes in falls off with it
reach = blur(blur(panes, 60.0), 60.0)
reach = np.clip(reach / max(reach.max(), 1e-4), 0, 1)
mask = np.dstack([glass, reach, np.zeros_like(glass)])

# ---- stains, mottling and scratches for the parts the scene draws: a tile that repeats in both directions
rng = np.random.default_rng(11)


def noise(n, lo_, hi_, slope=1.3):
    f = np.fft.fft2(rng.standard_normal((n, n)))
    kk = np.hypot(np.fft.fftfreq(n)[:, None], np.fft.fftfreq(n)[None]) * n
    a = np.fft.ifft2(f * np.where((kk >= lo_) & (kk <= hi_), 1 / np.maximum(kk, 1) ** slope, 0)).real
    a = (a - a.mean()) / a.std()
    return np.clip(0.5 + a * 0.22, 0, 1).astype(np.float32)


GN = 256
stain = noise(GN, 1, 9, 1.0)
mottle = noise(GN, 6, 60, 1.2)
fine = noise(GN, 30, 128, 0.4)
scr = Image.new("L", (GN * 3, GN * 3), 0)
sd = ImageDraw.Draw(scr)
for _ in range(70):
    x, y, a, ln = rng.uniform(0, GN), rng.uniform(0, GN), rng.uniform(0, np.pi), rng.uniform(8, 70)
    for ox in (0, GN, 2 * GN):
        for oy in (0, GN, 2 * GN):
            sd.line([(x + ox, y + oy), (x + ox + np.cos(a) * ln, y + oy + np.sin(a) * ln)], fill=int(rng.uniform(90, 255)), width=1)
scratch = np.asarray(scr, dtype=np.float32)[GN:2 * GN, GN:2 * GN] / 255.0
grime = np.dstack([stain, mottle, np.clip(fine * 0.75 + scratch * 0.6, 0, 1)])


def tiles(size):
    return np.clip(np.hstack([resize(d, size), resize(jaw, size), resize(cut, size)]), 0, 1)


rows = {"desk": [], "phone": []}
os.makedirs(OUT, exist_ok=True)
hero_out = np.dstack([bleed(rgb, alpha, rounds=5), alpha])
for tier, hw, q, aw, bw_, cw, cq in (("desk", 1400, 86, 760, 895, 2400, 80), ("phone", 860, 82, 480, 560, 1600, 76)):
    sfx = "" if tier == "desk" else "-phone"
    hh = round(hw * H / W)
    rows[tier].append((f"hero{sfx}.webp", save_webp(resize(hero_out, (hw, hh)), f"{OUT}/hero{sfx}.webp", q)))
    rows[tier].append((f"blaze{sfx}.webp", save_webp(resize(bz_rgb, (bw_, round(bw_ * H / W))), f"{OUT}/blaze{sfx}.webp", 80)))
    rows[tier].append((f"aux{sfx}.webp", save_webp(tiles((aw, round(aw * H / W))), f"{OUT}/aux{sfx}.webp", 92)))
    rows[tier].append((f"cab{sfx}.webp", save_webp(resize(cab, (cw, round(cw * CH / CW))), f"{OUT}/cab{sfx}.webp", cq)))
shared = [("inner.webp", save_webp(resize(inner, (350, 330)), f"{OUT}/inner.webp", 84)),
          ("cabmask.webp", save_webp(resize(mask, (1360, 765)), f"{OUT}/cabmask.webp", 88)),
          ("grime.webp", save_webp(grime, f"{OUT}/grime.webp", 86))]
for tier in rows:
    print(tier)
    report(rows[tier] + shared)

jm = jaw > 0.5
jy = np.nonzero(jm.any(axis=1))[0]
print("hero size", [W, H], "cab size", [CW, CH])
print("jaw rows", int(jy.min()), int(jy.max()), "as part of the height", round(jy.min() / H, 4), round(jy.max() / H, 4))
for name, (px, py) in (("hinge bolt left", (470, 1322)), ("hinge bolt right", (1330, 1322)), ("front teeth", (905, 1500)), ("brow", (905, 800)), ("door plate", (400, 1900))):
    print(f"depth at {name}: {d[py, px]:.3f}")
print("inner rect uv", [round(ix0 / W, 4), round(iy0 / H, 4), round((ix1 - ix0) / W, 4), round((iy1 - iy0) / H, 4)])
print("gauges on the plate", {k: (round(v[0], 1), round(v[1], 1), round(v[2], 1)) for k, v in GAUGES.items()})
print("glass covers", round(float(glass.mean()) * 100, 2), "% of the plate")

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)
    view = rgb * alpha[..., None] + np.array([0.15, 0.2, 0.3]) * (1 - alpha[..., None])
    over = view.copy()
    over[..., 0] = np.clip(over[..., 0] + 0.6 * jaw, 0, 1)
    over[..., 2] = np.clip(over[..., 2] + 0.8 * cut, 0, 1)
    to_img(resize(over, (W // 2, H // 2))).save(f"{DEBUG}/train-masks.jpg", quality=88)
    to_img(resize(np.hstack([d, jaw, cut]), (W * 3 // 4, H // 4))).save(f"{DEBUG}/train-aux.jpg", quality=88)
    to_img(inner).save(f"{DEBUG}/train-inner.jpg", quality=90)
    cv = cab.copy()
    cv[..., 2] = np.clip(cv[..., 2] + 0.5 * glass, 0, 1)
    cv[..., 1] = np.clip(cv[..., 1] + 0.12 * reach, 0, 1)
    to_img(resize(cv, (1360, 765))).save(f"{DEBUG}/train-cab.jpg", quality=88)
    g = [cab[int(y - 70):int(y + 70), int(x - 70):int(x + 70)] for (x, y, r) in GAUGES.values()]
    to_img(np.hstack(g)).resize((140 * 7 * 2, 280), Image.LANCZOS).save(f"{DEBUG}/train-gauges.jpg", quality=92)
