#!/usr/bin/env python3
"""Bake The Footlights (place 9) from its generated originals into what the page loads.

  python3 scripts/stage/bake_footlights.py <folder with the originals> [--debug <folder>]

Originals (kept outside the repo; ElevenLabs flow tOhbbWFp9maHhyT1G5XO, model gemini-nano-banana-3):
  f-hero.png       1752x2336 RGBA  Ember: a brass skull built as a 1930s microphone head, in a yoke on a stand
  f-blaze.png       864x1152 RGBA  the same at full power (an edit of the hero)
  f-depth.png       864x1152 RGBA  its depth map (an edit of the hero)
  f-house.jpg      2720x1530 RGB   the house seen from upstage: footlights, red curtain, balconies
  f-fly.jpg        2720x1530 RGB   the fly wall: eight sheaves, counterweights, winch gears, thunder run, pin rail
  f-fly-empty.jpg  2720x1530 RGB   an edit of the fly wall with the gears, the crank and the counterweights taken away
Writes assets/ember/stage/places/footlights/*.webp in two sizes and prints their weights.

The wall the page shows is put together here from the fly wall: one counterweight bay, then the winch and the
thunder run, five sheaves above them. Everything that turns or travels is cut out as its own piece (parts.webp):
one clean sheave wheel (the middle value of all eight wheels in all six positions a six-spoked wheel has, which
leaves the bracket strap out), the brass gear with its windows open, the two iron gears, the counterweight, a
length of rope. The scene file draws them over the wall, turned and moved. Its numbers are printed at the end.
"""
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, poly_mask, report, resize, save_webp, to_img  # noqa: E402

SRC = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "/home/claude/lanes/vf-work/gen"
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
ONLY = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else ""
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/footlights")
os.makedirs(OUT, exist_ok=True)
if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)


def lum(a):
    return a[..., 0] * 0.30 + a[..., 1] * 0.59 + a[..., 2] * 0.11


def turned(a, deg, center):
    """a (float, h x w x c) turned clockwise on the screen by deg about center."""
    out = []
    for k in range(a.shape[2]):
        im = Image.fromarray(a[..., k].astype(np.float32), mode="F")
        out.append(np.asarray(im.rotate(-deg, resample=Image.BICUBIC, center=center)))
    return np.dstack(out)


def crop(a, cx, cy, half):
    x0, y0 = int(round(cx - half)), int(round(cy - half))
    return a[y0:y0 + 2 * half, x0:x0 + 2 * half].copy()


def radial(size):
    c = (size - 1) / 2.0
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    return np.hypot(x - c, y - c), np.arctan2(y - c, x - c)


def fold(a, n, center):
    """The middle value of a over its n turned copies: what an n-fold part looks like with nothing in front of it."""
    return np.median(np.stack([turned(a, 360.0 * k / n, center) for k in range(n)]), axis=0)


# ======================================================================================================
# the fly wall
# ======================================================================================================
fly = load_rgba(f"{SRC}/f-fly.jpg")[..., :3]
bare = load_rgba(f"{SRC}/f-fly-empty.jpg")[..., :3]
FH, FW = fly.shape[:2]

WHEELS = [382.5, 662.0, 941.0, 1221.0, 1499.0, 1779.0, 2058.0, 2337.0]      # centres of the eight sheaves, all at y 185
WY, WR = 185.0, 120.0
GEAR = (1739.5, 812.0, 158.0, 61)          # the brass gear: centre, tip radius, teeth
PINION = (1942.0, 814.5, 51.0, 18)
THIRD = (1956.5, 898.5, 39.0, 14)          # the small gear the crank sat on
BAY = (972, 782, 1198, 1246)               # the third counterweight with its block

# ---- 1. the bay: its two ropes are drawn by the scene (they run with the weight), so the wall loses them here
wallsrc = bare.copy()
for x0, x1, shift in ((1036, 1067, 31), (1097, 1128, -30)):
    ys = slice(306, 1356)
    patch = wallsrc[ys, x0 + shift:x1 + shift].copy()
    ramp = np.clip(np.minimum(np.arange(x1 - x0) + 1, (x1 - x0) - np.arange(x1 - x0)) / 3.0, 0, 1)[None, :, None]
    wallsrc[ys, x0:x1] = wallsrc[ys, x0:x1] * (1 - ramp) + patch * ramp

# ---- 2. the wall of the page: [806..1218] and [1497..2462] below the wheels, [806..1100] and [1379..2462] at the wheels
X0, CUT_A, CUT_B, X1 = 806, 1218, 1497, 2462
TOP_A, TOP_B, YS = 1100, 1379, 318
WW = (CUT_A - X0) + (X1 - CUT_B)
low = np.hstack([wallsrc[:, X0:CUT_A], wallsrc[:, CUT_B:X1]])
top = np.hstack([wallsrc[:, X0:TOP_A], wallsrc[:, TOP_B:X1]])
k = np.clip((np.arange(FH, dtype=np.float32) - (YS - 10)) / 20.0, 0, 1)[:, None, None]
wall = top * (1 - k) + low * k
# the join below the wheels: a short cross-fade so the grain of the beams does not step
JOIN = CUT_A - X0
w = 10
for i in range(-w, w):
    t = (i + w) / (2.0 * w)
    a_ = wallsrc[YS + 10:, min(CUT_A + i, CUT_A + w - 1)] if i < 0 else wallsrc[YS + 10:, CUT_A - 1]
    b_ = wallsrc[YS + 10:, CUT_B + i] if i >= 0 else wallsrc[YS + 10:, CUT_B]
    wall[YS + 10:, JOIN + i] = a_ * (1 - t) + b_ * t


def wx(x, upper=False):
    """Where a place of the original lies on the page's wall."""
    if upper:
        return x - X0 if x < TOP_A else x - TOP_B + (TOP_A - X0)
    return x - X0 if x < CUT_A else x - CUT_B + JOIN


W_WHEELS = [wx(941.0, True), wx(1499.0, True), wx(1779.0, True), wx(2058.0, True), wx(2337.0, True)]

# ---- 3. the wheel that turns: the fourth sheave, which faces the camera squarely. Its strap and the rope at its rim
#         stay behind on the wall, so under them the wheel is filled in from itself, turned by one spoke
HALF = 128
WSRC = 1221.0
wc = crop(fly, WSRC, WY, HALF)
wctr = (HALF - 0.5 + (WSRC - round(WSRC)), HALF - 0.5 + (WY - round(WY)))
rr, aa = radial(2 * HALF)
dx = np.arange(2 * HALF, dtype=np.float32)[None, :] - wctr[0]
dy = np.arange(2 * HALF, dtype=np.float32)[:, None] - wctr[1]
plus, minus = turned(wc, 60.0, wctr), turned(wc, -60.0, wctr)
m_strap = np.clip((24.0 - np.abs(dx)) / 4.0, 0, 1) * np.clip((-dy - 26.0) / 4.0, 0, 1)
m_left = np.clip((-dx - 96.0) / 5.0, 0, 1) * np.clip((dy + 14.0) / 6.0, 0, 1)
m_right = np.clip((dx - 96.0) / 5.0, 0, 1) * np.clip((dy + 14.0) / 6.0, 0, 1)
whole = wc * (1 - m_strap[..., None]) + plus * m_strap[..., None]
whole = whole * (1 - m_left[..., None]) + minus * m_left[..., None]
whole = whole * (1 - m_right[..., None]) + plus * m_right[..., None]
med = fold(wc, 6, wctr)
iron = np.clip((blur(lum(med), 1.2) - 0.085) / 0.05, 0, 1)                     # what is wheel and what is the dark seen between the spokes
iron = np.where((rr > 86) | (rr < 34), 1.0, iron)
wheel_rgb = whole * iron[..., None] + med * (1 - iron[..., None]) * 0.8
disc = np.clip((WR + 1.5 - rr) / 2.0, 0, 1)
wheel_rgba = np.dstack([bleed(wheel_rgb, disc, rounds=4), disc])
# what stays put on every wheel: the strap from the beam down to the hub. In the sheet as a mask
strap = np.clip((19.5 - np.abs(dx)) / 1.5, 0, 1) * np.clip(-dy / 2.0, 0, 1) * np.clip((rr - 30.0) / 2.0, 0, 1)

# ---- 4. the gears
def gear_piece(center, tip, teeth, size, brass):
    cx, cy = center
    half = size // 2
    c = crop(fly, cx, cy, half)
    e = crop(wallsrc, cx, cy, half)
    ctr = (half - 0.5 + (cx - round(cx)), half - 0.5 + (cy - round(cy)))
    r, _ = radial(size)
    if brass:
        # brass against iron, rope and shadow: warm, strong in colour and not pale
        mx, mn = c.max(axis=2), c.min(axis=2)
        sat = (mx - mn) / np.maximum(mx, 1e-3)
        warm = (c[..., 0] > c[..., 2] * 1.35) & (c[..., 1] > c[..., 2] * 1.15)
        is_brass = (warm & (sat > 0.30) & (mx > 0.16)).astype(np.float32)
        # the hub, the rim and six straight spokes, as measured on the picture (hub 40, rim from 127.5, spokes 21 wide, one upright)
        gy, gx = np.mgrid[0:size, 0:size].astype(np.float32)
        th = np.degrees(np.arctan2(gy - ctr[1], gx - ctr[0]))
        off = np.abs(((th - 90.0 + 30.0) % 60.0) - 30.0)
        solid = ((r < 40.0) | (r > 127.5) | (r * np.sin(np.radians(off)) < 10.5)).astype(np.float32)
        window = (blur(1.0 - solid, 3.0) > 0.5).astype(np.float32)             # the corners of the windows are rounded
        body = 1.0 - blur(window, 0.9)
        tooth = fold(blur(is_brass, 1.0)[..., None], teeth, ctr)[..., 0]
        root = tip - 15.5
        alpha = np.where(r < root - 2, np.clip((body - 0.3) / 0.4, 0, 1), np.clip((tooth - 0.35) / 0.3, 0, 1))
        alpha = np.where((r > root - 22) & (r < root - 1), 1.0, alpha)          # the rim is whole
        alpha = np.where(r < 34, 1.0, alpha)                                   # and the hub
        alpha *= np.clip((tip + 1.5 - r) / 2.0, 0, 1)
        return np.dstack([bleed(c, (alpha > 0.5).astype(np.float32), rounds=5), blur(alpha, 0.7)]), ctr
    # an iron gear: what is there and not on the bare wall, the same all the way round
    d = blur(np.abs(c - e).max(axis=2), 1.0)
    there = (d > 0.07).astype(np.float32)
    sil = fold(blur(there, 0.8)[..., None], teeth, ctr)[..., 0]
    root = tip - 11.0
    alpha = np.where(r < root, 1.0, np.clip((sil - 0.40) / 0.25, 0, 1)) * np.clip((tip + 1.5 - r) / 2.0, 0, 1)
    rgb = fold(c, teeth, ctr)
    return np.dstack([bleed(rgb, (alpha > 0.5).astype(np.float32), rounds=5), blur(alpha, 0.7)]), ctr


gear_rgba, _ = gear_piece(GEAR[:2], GEAR[2], GEAR[3], 336, True)
pinion_rgba, _ = gear_piece(PINION[:2], PINION[2], PINION[3], 128, False)
# the third gear sat half behind the crank, so it is made from the pinion: the same teeth, fourteen of them on a smaller wheel
def regeared(piece, tip_from, teeth_from, tip_to, teeth_to, size):
    half_from = piece.shape[0] / 2.0 - 0.5
    c = size / 2.0 - 0.5
    gy, gx = np.mgrid[0:size, 0:size].astype(np.float32)
    r, th = np.hypot(gx - c, gy - c), np.arctan2(gy - c, gx - c)
    rs, ts = r * tip_from / tip_to, th * teeth_to / teeth_from
    sx, sy = half_from + rs * np.cos(ts), half_from + rs * np.sin(ts)
    x0, y0 = np.clip(np.floor(sx).astype(int), 0, piece.shape[1] - 2), np.clip(np.floor(sy).astype(int), 0, piece.shape[0] - 2)
    fx, fy = np.clip(sx - x0, 0, 1)[..., None], np.clip(sy - y0, 0, 1)[..., None]
    out = (piece[y0, x0] * (1 - fx) + piece[y0, x0 + 1] * fx) * (1 - fy) + (piece[y0 + 1, x0] * (1 - fx) + piece[y0 + 1, x0 + 1] * fx) * fy
    out[..., 3] *= (rs < half_from - 1)
    return out


third_rgba = regeared(pinion_rgba, PINION[2], PINION[3], THIRD[2], 14, 96)

# ---- 5. the counterweight with its block
bx0, by0, bx1, by1 = BAY
aw, ah = bx1 - bx0, by1 - by0
ay, ax = np.mgrid[by0:by1, bx0:bx1].astype(np.float32)
am = np.zeros((ah, aw), np.float32)
for (x0, y0, x1, y1) in ((1064, 786, 1099, 888), (977, 884, 1192, 928), (1021, 872, 1041, 886), (1124, 872, 1144, 886), (1012, 926, 1151, 1201), (977, 1197, 1192, 1243)):
    am = np.maximum(am, ((ax >= x0) & (ax < x1) & (ay >= y0) & (ay < y1)).astype(np.float32))
am = np.maximum(am, (np.hypot(ax - 1080.5, ay - 822.0) < 29.5).astype(np.float32))
arbor_rgba = np.dstack([bleed(fly[by0:by1, bx0:bx1], am, rounds=4), blur(am, 0.8)])

# ---- 6. a length of rope that joins on to itself: from the long straight rope at the right
RX, RY0, RY1 = 2444, 420, 1180
strip = fly[RY0:RY1, RX - 16:RX + 16]
prof = lum(strip)[:, 10:22].mean(axis=1)
prof = prof - blur(prof[:, None], 20.0)[:, 0]
ac = np.array([np.mean(prof[:-s] * prof[s:]) for s in range(8, 60)])
pitch = int(np.argmax(ac)) + 8
turns = max(1, int(round(224.0 / pitch)))
seg = strip[40:40 + pitch * turns]
seg = resize(seg, (32, 256))
ramp = np.clip(np.arange(256) / 10.0, 0, 1)[:, None, None]
seg = seg * ramp + np.roll(seg, 0, axis=0)[::1] * 0 + (1 - ramp) * seg[::-1][:256][::-1] * 0 + (1 - ramp) * seg      # (kept whole: the pitch was cut to fit)
rl = lum(seg)
ralpha = np.clip((blur(rl, 0.8) - 0.22) / 0.12, 0, 1) * np.clip(1.0 - (np.abs(np.arange(32) - 15.5) - 9.5) / 2.5, 0, 1)[None, :]
rope_rgba = np.dstack([bleed(seg, (ralpha > 0.5).astype(np.float32), rounds=4), ralpha])
ROPE_PITCH = pitch * 256.0 / (pitch * turns)        # px of the cell for one turn of the lay

# ---- 7. the sheet of pieces
SHEET = (1024, 512)
sheet = np.zeros((SHEET[1], SHEET[0], 4), np.float32)
CELLS = {}


def put(name, piece, x, y):
    h, w_ = piece.shape[:2]
    sheet[y:y + h, x:x + w_] = piece
    CELLS[name] = [x, y, w_, h]


put("gear", gear_rgba, 0, 0)
put("arbor", arbor_rgba, 344, 0)
put("wheel", wheel_rgba, 584, 0)
put("pinion", pinion_rgba, 848, 0)
put("third", third_rgba, 848, 136)
put("rope", rope_rgba, 984, 0)
fixed = np.dstack([strap, strap, strap, np.ones_like(strap)])       # the strap, as a mask
put("fixed", resize(fixed, (128, 128)), 848, 240)

# ======================================================================================================
# Ember: the brass skull microphone
# ======================================================================================================
hero = load_rgba(f"{SRC}/f-hero.png")
H, W = hero.shape[:2]
rgb, alpha = hero[..., :3].copy(), hero[..., 3].copy()
xs = np.arange(W, dtype=np.float32)[None, :]
ys = np.arange(H, dtype=np.float32)[:, None]

# the line between the upper teeth and the lower jaw, traced on the full-size picture
BITE = [(595, 1362), (650, 1368), (700, 1374), (760, 1380), (820, 1385), (880, 1388), (940, 1385), (1000, 1380), (1060, 1374), (1110, 1368), (1162, 1362)]
# the lower jaw with its arms up to the hinges and the cable gland under the chin; generous where the neighbour is dark
JAW = [(445, 1160), (525, 1160), (590, 1362), (1165, 1362), (1225, 1160), (1305, 1160), (1305, 1400), (1290, 1540), (1250, 1620),
       (1150, 1685), (990, 1712), (935, 1716), (930, 1748), (822, 1748), (818, 1716), (770, 1712), (600, 1685), (500, 1620), (460, 1540), (445, 1400)]
# both rows of teeth and what shows between them
MOUTH = [(590, 1180), (1168, 1180), (1178, 1365), (1165, 1640), (880, 1660), (595, 1640), (582, 1365)]
HINGE_Y = 1165

curve = lambda pts: np.interp(xs[0], [q[0] for q in pts], [q[1] for q in pts])[None, :]
bite = curve(BITE)
inside_x = ((xs > 598) & (xs < 1160)).astype(np.float32)
below = np.maximum((ys > bite).astype(np.float32), 1 - inside_x)       # beside the mouth the whole arm moves
zone = poly_mask((W, H), MOUTH)
dark = zone * (alpha >= 0.5) * ((rgb.max(axis=2) < 0.17) & (np.abs(ys - bite) < 16)).astype(np.float32)      # the dark line of the bite
cut = np.clip(dark, 0, 1)
jaw = poly_mask((W, H), JAW) * below * (1 - cut) * (alpha > 0.02)
jaw, cut = blur(jaw, 1.1), blur(cut, 1.0)

# what the jaw uncovers when it drops: the dark of the capsule behind the grille, lit from inside
IN = (590, 1300, 1170, 1720)
ix0, iy0, ix1, iy1 = IN
iy, ix = np.mgrid[0:210, 0:290].astype(np.float32)
u, v = ix / 289.0, iy / 209.0
glow = np.exp(-(((u - 0.5) / 0.36) ** 2 + ((v - 0.22) / 0.30) ** 2))
inner = np.stack([0.035 + 0.95 * glow, 0.018 + 0.42 * glow ** 1.5, 0.010 + 0.10 * glow ** 2.2], axis=-1)
mesh = (0.5 + 0.5 * np.sin(u * 150.0)) * (0.5 + 0.5 * np.sin(v * 110.0))                # the wire mesh of the capsule
inner *= (0.62 + 0.38 * mesh)[..., None] * (1 - 0.7 * np.clip((v - 0.35) / 0.6, 0, 1))[..., None]

# depth: near is white. Grown past the outline so the mesh does not fold at the edge
dep = load_rgba(f"{SRC}/f-depth.png")
dal = dep[..., 3]
d = bleed(np.dstack([dep[..., :3].mean(axis=2)] * 3), dal, rounds=8)[..., 0]
d = blur(d, 1.6)
lo, hi = np.percentile(d[dal > 0.5], [1, 99.5])
d = np.clip((d - lo) / (hi - lo), 0, 1)
bz = load_rgba(f"{SRC}/f-blaze.png")
bz_rgb = bleed(bz[..., :3], bz[..., 3], rounds=6)


def tiles(size):
    return np.clip(np.hstack([resize(d, size), resize(jaw, size), resize(cut, size)]), 0, 1)


# ======================================================================================================
# the house
# ======================================================================================================
house = load_rgba(f"{SRC}/f-house.jpg")[..., :3]
HH, HW = house.shape[:2]

if DEBUG:
    to_img(wall).save(f"{DEBUG}/f-wall.jpg", quality=90)
    bg = np.array([0.25, 0.30, 0.45], np.float32)
    to_img(sheet[..., :3] * sheet[..., 3:] + bg * (1 - sheet[..., 3:])).save(f"{DEBUG}/f-parts.png")
    to_img(np.hstack([wc, whole, wheel_rgb, np.dstack([iron] * 3), np.dstack([strap] * 3)])).save(f"{DEBUG}/f-wheel.png")
    x0_, y0_, x1_, y1_ = 380, 1100, 1380, 1800
    base = rgb[y0_:y1_, x0_:x1_].copy()
    ov = base.copy()
    ov[..., 1] = np.clip(ov[..., 1] + 0.55 * jaw[y0_:y1_, x0_:x1_], 0, 1)          # jaw green
    ov[..., 2] = np.clip(ov[..., 2] + 0.85 * cut[y0_:y1_, x0_:x1_], 0, 1)          # cut blue
    to_img(np.hstack([base, ov])).save(f"{DEBUG}/footlights-masks.jpg", quality=90)
    to_img(np.hstack([resize(d, (438, 584)), resize(jaw, (438, 584)), resize(cut, (438, 584))])).save(f"{DEBUG}/footlights-aux.jpg", quality=88)

rows = {"desk": [], "phone": []}
if ONLY in ("", "wall"):
    for tier, ww_, q, sw in (("desk", WW, 82, 1024), ("phone", 720, 76, 512)):
        sfx = "" if tier == "desk" else "-phone"
        rows[tier].append((f"wall{sfx}.webp", save_webp(resize(wall, (ww_, round(ww_ * FH / WW))), f"{OUT}/wall{sfx}.webp", q)))
        rows[tier].append((f"parts{sfx}.webp", save_webp(resize(sheet, (sw, sw // 2)), f"{OUT}/parts{sfx}.webp", 88)))

hero_out = np.dstack([bleed(rgb, alpha, rounds=5), alpha])
if ONLY in ("", "hero"):
    for tier, hw_, q, aw_, bw_, housew, hq in (("desk", 1280, 86, 640, 864, 2176, 80), ("phone", 720, 80, 400, 480, 1280, 74)):
        sfx = "" if tier == "desk" else "-phone"
        rows[tier].append((f"hero{sfx}.webp", save_webp(resize(hero_out, (hw_, round(hw_ * H / W))), f"{OUT}/hero{sfx}.webp", q)))
        rows[tier].append((f"blaze{sfx}.webp", save_webp(resize(bz_rgb, (bw_, round(bw_ * H / W))), f"{OUT}/blaze{sfx}.webp", 80)))
        rows[tier].append((f"aux{sfx}.webp", save_webp(tiles((aw_, round(aw_ * H / W))), f"{OUT}/aux{sfx}.webp", 92)))
        rows[tier].append((f"house{sfx}.webp", save_webp(resize(house, (housew, round(housew * HH / HW))), f"{OUT}/house{sfx}.webp", hq)))
    rows["desk"].append(("inner.webp", save_webp(inner, f"{OUT}/inner.webp", 84)))
    rows["phone"].append(rows["desk"][-1])
dfull = resize(d, (W, H))
print("hero size", [W, H], "jaw hinge y", round(HINGE_Y / H, 4), "depth at the hinges", round(float(dfull[HINGE_Y, 470]), 3), round(float(dfull[HINGE_Y, 1280]), 3))
print("inner rect uv", [round(ix0 / W, 4), round(iy0 / H, 4), round((ix1 - ix0) / W, 4), round((iy1 - iy0) / H, 4)])
print("eyes uv", [round(640 / W, 4), round(856 / H, 4)], [round(1124 / W, 4), round(856 / H, 4)], "radius", round(118 / W, 4), round(118 / H, 4))
print("nose uv", [round(880 / W, 4), round(1040 / H, 4)], "mouth uv", [round(880 / W, 4), round(1390 / H, 4)], "house size", [HW, HH])
print("wall size", [WW, FH], "join at x", JOIN, "wheels at x", [round(v, 1) for v in W_WHEELS], "y", WY, "r", WR)
print("gear", [round(wx(GEAR[0]), 1), GEAR[1], GEAR[2], GEAR[3]], "pinion", [round(wx(PINION[0]), 1), PINION[1], PINION[2], PINION[3]], "third", [round(wx(THIRD[0]), 1), THIRD[1], THIRD[2], THIRD[3]])
print("bay", [wx(bx0), by0, aw, ah], "rope pitch in the cell", round(ROPE_PITCH, 2), "turns", turns, "pitch on the wall", pitch)
print("cells", CELLS, "sheet", SHEET)
for tier in rows:
    print(tier)
    report(rows[tier])
