#!/usr/bin/env python3
"""Bake the Clock Tower (place 5) from its generated originals into what the page loads.

  python3 scripts/stage/bake_clock.py <folder with the originals> [--debug <folder>]

Originals (kept outside the repo; ElevenLabs flow 4gtTlt3pNXdRetoCCfrM, model gemini-nano-banana-3):
  c-hero.png   1817x2272 RGBA  the brass skull with a round porthole in her forehead
  c-blaze.png   895x1120 RGBA  the same skull with eyes, mouth and porthole lit (an edit of the hero)
  c-depth.png   895x1120 RGBA  its depth map (an edit of the hero)
  c-dial.jpg   2048x2048 RGB   the inside face of the great dial: opal glass in an iron frame, no numerals, no hands

Writes assets/ember/stage/places/clock/*.webp and prints their weights and the numbers the scene file needs.
Nothing that turns is baked: every wheel is drawn by the place's own shader. What is made here besides her
pictures: the hour numerals as a mask (as read from behind), a brick tile cut from the plate's corner, and a
small tile of stains and scratches that the wheels wear.
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, poly_mask, report, resize, save_webp, to_img  # noqa: E402

SRC = sys.argv[1]
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/clock")

hero = load_rgba(f"{SRC}/c-hero.png")
H, W = hero.shape[:2]
rgb, alpha = hero[..., :3], hero[..., 3]
lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

# ---- the jaw, traced on the full-size picture (pixels). The lower jaw is its own casting: two straps rise to
# the hinge pins beside the cheekbones, and a gap of dark shows between the rows of teeth.
JAW = [(420, 1285), (535, 1285), (538, 1400), (550, 1500), (575, 1560), (600, 1585),
       (1210, 1585), (1238, 1560), (1262, 1500), (1280, 1400), (1284, 1285), (1398, 1285),
       (1408, 1400), (1402, 1600), (1404, 1700), (1382, 1750), (1338, 1800), (1292, 1850), (1253, 1905), (1203, 1955), (1150, 1992),
       (1100, 2017), (1000, 2040), (905, 2042), (800, 2034), (705, 2012), (655, 1988), (598, 1950), (553, 1900), (508, 1850),
       (468, 1800), (424, 1750), (405, 1700), (410, 1600), (412, 1400)]
# a line through the middle of the gap between the upper and the lower teeth
BITE = [(540, 1560), (600, 1568), (650, 1586), (700, 1606), (760, 1619), (900, 1623), (1040, 1619), (1100, 1607), (1150, 1589), (1210, 1568), (1270, 1560)]
# the lowest points of the upper teeth, and the tips of the lower teeth
UPPER = [(590, 1540), (650, 1556), (700, 1574), (760, 1586), (900, 1590), (1040, 1586), (1100, 1576), (1160, 1556), (1220, 1540)]
LOWER = [(590, 1590), (650, 1612), (700, 1640), (760, 1656), (900, 1662), (1040, 1656), (1100, 1640), (1160, 1612), (1220, 1590)]
# where the dark of the open mouth can be
MOUTH = [(585, 1520), (1225, 1520), (1235, 1600), (1190, 1690), (1050, 1700), (760, 1700), (620, 1690), (575, 1600)]

xs = np.arange(W, dtype=np.float32)
ys = np.arange(H, dtype=np.float32)[:, None]
curve = lambda pts: np.interp(xs, [p[0] for p in pts], [p[1] for p in pts])[None, :]
inside_x = ((xs > 560) & (xs < 1250)).astype(np.float32)[None, :]
below = np.maximum((ys > curve(BITE)).astype(np.float32), 1 - inside_x)      # beside the mouth the whole strap moves
gap = ((ys > curve(UPPER) - 10) & (ys < curve(LOWER) + 10)).astype(np.float32)
zone = poly_mask((W, H), MOUTH)
brass = (blur((lum > 0.17).astype(np.float32), 1.2) > 0.5).astype(np.float32)
cut = zone * (1 - brass) * gap * (alpha > 0.5)                  # the open mouth: always shows the throat
jaw = poly_mask((W, H), JAW) * below * (1 - cut) * (alpha > 0.3)
jaw = np.maximum(jaw, zone * below * np.maximum(brass, 1 - gap) * (alpha > 0.3))
jaw, cut = blur(jaw, 1.1), blur(cut, 1.1)

# ---- the throat: the painted dark of the mouth, grown outward so it fills everything the jaw can uncover
IN = (540, 1480, 1280, 2080)                          # x0, y0, x1, y1
ix0, iy0, ix1, iy1 = IN
inner_known = (zone * (1 - brass) * (alpha > 0.5))[iy0:iy1, ix0:ix1]
inner = bleed(rgb[iy0:iy1, ix0:ix1] * inner_known[..., None], inner_known, rounds=9)
inner = blur(inner, 3.0) * 0.9
fall = np.clip((np.arange(iy1 - iy0, dtype=np.float32)[:, None] - 200) / 220.0, 0, 1)
inner = inner * (1 - 0.8 * fall[..., None])

# ---- depth: near is white. Grown past the outline so the mesh does not fold at the edge. The edit left the
# open mouth as near as the teeth, so it is pushed back by hand, and so is the inside of the porthole.
dep = load_rgba(f"{SRC}/c-depth.png")
dh, dw = dep.shape[:2]
dal = dep[..., 3]
d = bleed(np.dstack([dep[..., :3].mean(axis=2)] * 3), dal, rounds=8)[..., 0]
d = resize(d, (W, H))
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
PORT = (905.0, 417.0, 183.0, 155.0)                   # the porthole's dark opening: centre x, y, radii
port = np.clip(1.25 - np.hypot((xx - PORT[0]) / PORT[2], (yy - PORT[1]) / PORT[3]), 0, 1)
port = np.clip(port / 0.25, 0, 1)
d = d * (1 - 0.55 * blur(cut, 6)) * (1 - 0.35 * port)
d = blur(d, 5.0)
lo, hi = np.percentile(d[alpha > 0.5], [1, 99.5])
d = np.clip((d - lo) / (hi - lo), 0, 1)

# ---- the lit picture, colour grown past the outline
bz = load_rgba(f"{SRC}/c-blaze.png")
bz_rgb = bleed(bz[..., :3], bz[..., 3], rounds=6)

# ---- the great dial
dial = load_rgba(f"{SRC}/c-dial.jpg")[..., :3]
DS = dial.shape[0]
DC = (1023.0, 1025.0)                                 # centre of the dial on the plate (measured: least variance around each ring)
RINGS = {"hub": 104, "a": 456, "b": 721, "c": 842, "glass": 930, "iron": 968}      # px from the centre, on the 2048 plate

# The plate has a glazing bar at every hour, from the hub to the rim. Between rings a and b the numerals stand,
# so the bars are taken out of that band: each bar's wedge is filled with the glass five degrees to either side.
yy, xx = np.mgrid[0:DS, 0:DS].astype(np.float32)
rr = np.hypot(xx - DC[0], yy - DC[1])
th = np.degrees(np.arctan2(xx - DC[0], -(yy - DC[1])))            # 0 at twelve, clockwise
off = np.abs((th + 15.0) % 30.0 - 15.0)                           # degrees to the nearest bar
wedge = np.clip((3.0 - off) / 0.9, 0, 1) * np.clip((rr - (RINGS["a"] + 13)) / 8, 0, 1) * np.clip(((RINGS["b"] - 13) - rr) / 8, 0, 1)
pil = to_img(dial)
turned = [np.asarray(pil.rotate(d, resample=Image.BICUBIC, center=DC), dtype=np.float32) / 255.0 for d in (6.0, -6.0)]
side = np.where((((th + 15.0) % 30.0) - 15.0 > 0)[..., None], turned[0], turned[1])      # each half of the wedge from its own side
fill = 0.72 * side + 0.28 * 0.5 * (turned[0] + turned[1])
dial = dial * (1 - wedge[..., None]) + fill * wedge[..., None]

# Hour numerals and the minute track, drawn as they are read from outside, then turned over: we stand behind the
# glass. Tower numerals are cast iron: every stroke points at the centre and grows wider toward the rim, and one
# slab joins the strokes of a numeral at its head and its foot. Four is IIII, as on every tower dial.
NS = 4096
k = NS / DS
ring = Image.new("L", (NS, NS), 0)
dr = ImageDraw.Draw(ring)
ROMAN = ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"]
r_in, r_out = (RINGS["a"] + 58) * k, (RINGS["b"] - 30) * k          # the numerals stand in the wide band of glass
r_mid = (r_in + r_out) / 2
GH = r_out - r_in
THICK, THIN, SLAB, GAP = 0.165, 0.07, 0.075, 0.085                  # in parts of a numeral's height
WIDE = {"I": THICK, "V": 0.50, "X": 0.52}


def polar(hour_deg, x, y):
    """A point of a numeral: x across (parts of its height, 0 in the middle), y from foot (0, nearest the centre) to head (1)."""
    r = r_in + y * GH
    a = np.radians(hour_deg) + x * GH / r_mid
    return (DC[0] * k + r * np.sin(a), DC[1] * k - r * np.cos(a))


def quad(hour_deg, x0, y0, x1, y1, w, steps=10):
    """A stroke from (x0, y0) to (x1, y1), w wide across, as a polygon that follows the curve of the ring."""
    left, right = [], []
    for i in range(steps + 1):
        t = i / steps
        x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        left.append(polar(hour_deg, x - w / 2, y))
        right.append(polar(hour_deg, x + w / 2, y))
    dr.polygon(left + right[::-1], fill=255)


for i, word in enumerate(ROMAN):
    total = sum(WIDE[c] for c in word) + GAP * (len(word) - 1)
    x = -total / 2
    ang = i * 30.0
    for c in word:
        w = WIDE[c]
        if c == "I":
            quad(ang, x + w / 2, 0, x + w / 2, 1, THICK)
        elif c == "V":                                             # heavy stroke first, light stroke second, meeting at the foot
            quad(ang, x + THICK / 2, 1, x + w / 2 - 0.01, 0, THICK)
            quad(ang, x + w - THIN / 2, 1, x + w / 2 + 0.03, 0, THIN)
        else:                                                      # X: the heavy stroke falls to the right
            quad(ang, x + THICK / 2, 1, x + w - THICK / 2, 0, THICK)
            quad(ang, x + w - THIN / 2, 1, x + THIN / 2, 0, THIN)
        x += w + GAP
    for y in (SLAB / 2, 1 - SLAB / 2):                             # the slabs at foot and head, a little past the strokes
        pts_a = [polar(ang, -total / 2 - 0.035 + (total + 0.07) * j / 16, y - SLAB / 2) for j in range(17)]
        pts_b = [polar(ang, -total / 2 - 0.035 + (total + 0.07) * j / 16, y + SLAB / 2) for j in range(17)]
        dr.polygon(pts_a + pts_b[::-1], fill=255)
# the minute track in the narrow band of glass outside the numerals: a mark a minute, a lozenge every five
t0, t1 = (RINGS["b"] + 20) * k, (RINGS["c"] - 20) * k
for m in range(60):
    a = np.radians(m * 6.0)
    s, c = np.sin(a), np.cos(a)
    five = m % 5 == 0
    w = (11 if five else 3.6) * k
    ra, rb = (t0, t1) if five else (t0 + (t1 - t0) * 0.22, t1 - (t1 - t0) * 0.22)
    pts = []
    if five:
        rmid = (ra + rb) / 2
        pts = [(ra, 0), (rmid, w), (rb, 0), (rmid, -w)]
    else:
        pts = [(ra, w / 2), (rb, w / 2), (rb, -w / 2), (ra, -w / 2)]
    dr.polygon([(DC[0] * k + r * s + t * c, DC[1] * k - r * c + t * s) for r, t in pts], fill=255)
numerals = np.asarray(ring.resize((1024, 1024), Image.LANCZOS), dtype=np.float32) / 255.0
numerals = numerals[:, ::-1]                           # read from behind
# the same turn puts the centre at 2048 - cx; the scene mirrors its sampling instead, see NUM_MIRROR there

# ---- brick: one corner of the plate, laid as four mirrored quarters so it repeats without a seam
B = 300
corner = dial[0:B, 0:B]
corner = corner / np.maximum(blur(corner.mean(axis=2), 40)[..., None], 0.01) * corner.mean()      # even out the light across it
tile = np.vstack([np.hstack([corner, corner[:, ::-1]]), np.hstack([corner[::-1], corner[::-1, ::-1]])])
brick = np.clip(resize(tile, (384, 384)), 0, 1)

# ---- stains, mottling and scratches for the wheels: a tile that repeats in both directions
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
for tier, hw, q, aw, bw_, dialw, dq in (("desk", 1500, 86, 760, 895, 1600, 82), ("phone", 860, 82, 480, 560, 1000, 78)):
    sfx = "" if tier == "desk" else "-phone"
    hh = round(hw * H / W)
    rows[tier].append((f"hero{sfx}.webp", save_webp(resize(hero_out, (hw, hh)), f"{OUT}/hero{sfx}.webp", q)))
    rows[tier].append((f"blaze{sfx}.webp", save_webp(resize(bz_rgb, (bw_, round(bw_ * H / W))), f"{OUT}/blaze{sfx}.webp", 80)))
    rows[tier].append((f"aux{sfx}.webp", save_webp(tiles((aw, round(aw * H / W))), f"{OUT}/aux{sfx}.webp", 92)))
    rows[tier].append((f"dial{sfx}.webp", save_webp(resize(dial, (dialw, dialw)), f"{OUT}/dial{sfx}.webp", dq)))
shared = [("inner.webp", save_webp(resize(inner, (296, 240)), f"{OUT}/inner.webp", 84)),
          ("numerals.webp", save_webp(np.dstack([numerals] * 3), f"{OUT}/numerals.webp", 86)),
          ("brick.webp", save_webp(brick, f"{OUT}/brick.webp", 80)),
          ("grime.webp", save_webp(grime, f"{OUT}/grime.webp", 82))]
for tier in rows:
    rows[tier] += shared
    print(tier)
    report(rows[tier])

# numbers the scene file needs
uv = lambda x, y: (round(x / W, 4), round(y / H, 4))
print("hero size", [W, H])
print("porthole centre", uv(PORT[0], PORT[1]), "radii", uv(PORT[2], PORT[3]), "depth there", round(float(d[int(PORT[1]), int(PORT[0])]), 3), "ring depth", round(float(d[int(PORT[1]), int(PORT[0] - PORT[2] - 40)]), 3))
print("eyes", uv(617, 917), uv(1220, 918), "lens radii", uv(118, 118))
print("mouth", uv(905, 1622))
print("jaw hinge y", round(1300 / H, 4), "depth at hinge", round(float(d[1310, 440]), 3), round(float(d[1310, 1370]), 3), "depth of the front teeth", round(float(d[1700, 905]), 3))
print("inner rect uv", [round(ix0 / W, 4), round(iy0 / H, 4), round((ix1 - ix0) / W, 4), round((iy1 - iy0) / H, 4)])
print("dial centre uv", [round(DC[0] / DS, 4), round(DC[1] / DS, 4)], "rings as part of half the plate", {n: round(r / (DS / 2), 4) for n, r in RINGS.items()})

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)
    x0, y0, x1, y1 = 300, 1200, 1520, 2120
    base = rgb[y0:y1, x0:x1].copy() * alpha[y0:y1, x0:x1, None] + 0.18 * (1 - alpha[y0:y1, x0:x1, None])
    ov = base.copy()
    ov[..., 1] = np.clip(ov[..., 1] + 0.55 * jaw[y0:y1, x0:x1], 0, 1)          # jaw green
    ov[..., 2] = np.clip(ov[..., 2] + 0.8 * cut[y0:y1, x0:x1], 0, 1)           # cut blue
    to_img(np.hstack([base, ov])).resize((1220, 460), Image.LANCZOS).save(f"{DEBUG}/clock-masks.jpg", quality=90)
    to_img(np.hstack([resize(d, (454, 568)), resize(jaw, (454, 568)), resize(cut, (454, 568))])).save(f"{DEBUG}/clock-aux.jpg", quality=88)
    to_img(inner).save(f"{DEBUG}/clock-inner.jpg", quality=90)
    small = resize(dial, (1024, 1024)).copy()
    small = small * (1 - 0.85 * numerals[:, ::-1][..., None])                 # as from outside, to read it
    to_img(small).save(f"{DEBUG}/clock-dial-numerals.jpg", quality=88)
    to_img(np.hstack([brick, np.dstack([grime[..., 0]] * 3)[:384 - 128, :256].repeat(1, 0)[:256] if False else resize(grime, (384, 384))])).save(f"{DEBUG}/clock-tiles.jpg", quality=90)
