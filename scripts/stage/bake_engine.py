"""Bake the textures of the flagship, The Engine Room, from the generated originals.

  python3 scripts/stage/bake_engine.py <folder with the originals> [--debug <folder>]
  python3 scripts/stage/bake_engine.py --lamp        only tube.webp again, from the baked parts.webp

Every original is an edit of the owner's first test plate (ElevenLabs generation OkrvFUyI1hYru17HCbeU), made in
flow BDucC0B2Aj1STMqoEWH5 with gemini-nano-banana-3:
  e-hero.png   2048x2048 RGBA  her, cut out of the plate: skull, ear pipes, chest with the furnace door, boiler columns
  e-blaze.png  1024x1024 RGBA  the same with the furnace roaring and the eyes and mouth lit (aligned to the hero)
  e-depth.png  1024x1024 RGBA  a depth map of the same (aligned to the hero)
  e-wall.jpg   2048x2048 RGB   the back wall: dark riveted iron and copper pipes, flat
  e-wing.jpg   1752x2336 RGB   one side wall: riveted brass sheets, a pipe, a row of three gauges and two hand-wheels, flat
  e-parts.png  2048x2048 RGBA  spare parts on a clear background: wheels, gears, a flywheel, cylinder, rod, tubes, levers

She is baked as two pictures so that her head can turn on a body that is bolted to the wall:
  skull.webp  the skull alone (a crop of the hero)
  body.webp   everything else: ear housings, pipes, chest, furnace, boiler columns, with the neck carried on behind the jaw
tube.webp is one key's lamp for the page before the engine draws (and without it): the lit tube of the parts sheet with
its glass turned amber by the same sum as the scene's shader.
Positions the scene needs are printed at the end; they are also written to scripts/stage/bake_engine.json for reference
(the scene repeats them: a scene file imports nothing).
"""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

from bakelib import load_rgba, blur, bleed, poly_mask, resize, save_webp, to_img, report

SRC = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "/home/claude/lanes/engine-work/gen"
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/engine")
os.makedirs(OUT, exist_ok=True)
LUM = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
rows = {"desk": [], "phone": []}


def out(name, a, q, sizes, **kw):
    """Write a picture at the desk size and the phone size; sizes = ((w, h), (w, h))."""
    for tier, size, sfx in (("desk", sizes[0], ""), ("phone", sizes[1], "-phone")):
        rows[tier].append((f"{name}{sfx}.webp", save_webp(resize(a, size), f"{OUT}/{name}{sfx}.webp", q, **kw)))


def lamp(tube):
    """A key's lamp as a small picture: what is bright in the tube glows amber, the rest is dark glass, the brass foot stays (MECH_FS in the scene)."""
    rgb, a = tube[..., :3], tube[..., 3]
    lum = (rgb * np.array([0.3, 0.55, 0.15], dtype=np.float32)).sum(-1)
    y = (np.arange(tube.shape[0], dtype=np.float32) / (tube.shape[0] - 1) * 2 - 1)[:, None]
    bulb = 1 - np.clip((y - 0.46) / 0.08, 0, 1)
    bulb = (bulb * bulb * (3 - 2 * bulb))[..., None]
    k = (np.clip(lum, 0, 1) ** 5.5)[..., None]
    glass = np.clip(np.array([0.07, 0.048, 0.03]) * (1 - k) + np.array([1.7, 0.98, 0.40]) * k, 0, 1) ** (1 / 2.2)      # the scene's light is linear, a picture's is not
    return np.dstack([rgb * 0.82 * (1 - bulb) + glass * bulb, a]).astype(np.float32)


if "--lamp" in sys.argv:
    parts = load_rgba(f"{OUT}/parts.webp")
    print("tube.webp", save_webp(resize(lamp(parts[8:186, 904:1004]), (64, 114)), f"{OUT}/tube.webp", 84))
    sys.exit(0)

# ------------------------------------------------------------------ her: skull, body
hero = load_rgba(f"{SRC}/e-hero.png")
W = hero.shape[1]
rgb, alpha = hero[..., :3], hero[..., 3]
yy, xx = np.mgrid[0:W, 0:W].astype(np.float32)

# The line of the chin against the neck, traced on the picture; everywhere else the skull ends in clear air,
# except at the two ear housings, which stay with the pipes.
CHIN = [(712, 1178), (735, 1205), (760, 1232), (790, 1260), (820, 1283), (860, 1310), (900, 1330), (940, 1340), (985, 1338), (1010, 1330), (1022, 1328),
        (1040, 1332), (1070, 1340), (1110, 1342), (1150, 1332), (1190, 1310), (1225, 1285), (1260, 1255), (1290, 1225), (1312, 1200), (1330, 1178)]
SKULL = [(500, 0), (1550, 0), (1550, 522), (1406, 522), (1406, 700), (1436, 712), (1436, 790), (1420, 818), (1420, 1120), (1340, 1170)] + CHIN[::-1] + \
        [(700, 1170), (625, 1120), (625, 818), (648, 818), (648, 522), (500, 522)]
skull = poly_mask((W, W), SKULL, 1.0) * alpha
rest = np.clip(alpha - skull, 0, 1)
# Behind the jaw the neck goes on: a dark filling grown from the neck that shows, so nothing of the wall appears
# under her chin when her head turns or her jaw drops.
NECK = [(700, 1120), (1345, 1120)] + CHIN[::-1]
neck = poly_mask((W, W), [(690, 1090), (1350, 1090), (1350, 1200)] + CHIN[::-1] + [(690, 1200)], 2.0)
known = (rest > 0.5).astype(np.float32) * (yy > 1150)
fill = bleed(rgb * known[..., None], known, rounds=10)
fill = blur(fill, 6.0) * 0.55
body_a = np.clip(rest + neck * (1 - rest), 0, 1)
body_rgb = rgb * rest[..., None] + fill * (1 - rest[..., None])
body_rgb = bleed(body_rgb, body_a, rounds=5)
skull_rgb = bleed(rgb, skull, rounds=5)

SK = (480, 60, 1570, 1370)                     # the skull's crop in the hero picture: x0, y0, x1, y1
sx0, sy0, sx1, sy1 = SK
sw, sh = sx1 - sx0, sy1 - sy0
skull_out = np.dstack([skull_rgb, skull])[sy0:sy1, sx0:sx1]
out("skull", skull_out, 88, ((round(sw * 0.8), round(sh * 0.8)), (round(sw * 0.42), round(sh * 0.42))))
out("body", np.dstack([body_rgb, body_a]), 86, ((1280, 1280), (704, 704)))

# ------------------------------------------------------------------ blaze, and the three grey pictures in one
bz = load_rgba(f"{SRC}/e-blaze.png")
bz_rgb = resize(bleed(bz[..., :3], bz[..., 3], rounds=6), (W, W))
out("blaze", bz_rgb, 80, ((704, 704), (448, 448)))

dep = load_rgba(f"{SRC}/e-depth.png")
d = bleed(np.dstack([dep[..., :3].mean(axis=2)] * 3), dep[..., 3], rounds=8)[..., 0]
d = blur(resize(d, (W, W)), 2.6)
lo, hi = np.percentile(d[alpha > 0.5], [0.5, 99.7])
d = np.clip((d - lo) / (hi - lo), 0, 1)

# the jaw: all of the skull under the line where the teeth meet, with the two arms that run up to the hinge
BITE = [(836, 1052), (850, 1066), (880, 1078), (910, 1086), (950, 1090), (990, 1094), (1022, 1090), (1050, 1094), (1090, 1090), (1130, 1086), (1160, 1078),
        (1190, 1066), (1204, 1052)]
JAW = [(690, 892), (748, 892), (800, 1040)] + BITE + [(1240, 1040), (1292, 892), (1350, 892), (1350, 1185)] + CHIN[::-1] + [(690, 1185)]
jaw = poly_mask((W, W), JAW, 0.8) * skull
# the dark between the teeth: the throat shows there, more when she speaks
lum = rgb @ LUM
zone = poly_mask((W, W), [(826, 1040), (850, 1010), (1190, 1010), (1214, 1040), (1206, 1150), (834, 1150)], 2.0)
dark = 1 - np.clip((blur(lum, 1.0) - 0.10) / 0.14, 0, 1)
bite_y = np.interp(xx, [p[0] for p in BITE], [p[1] for p in BITE])
cut = zone * dark * skull * np.clip((yy - (bite_y - 30)) / 8.0, 0, 1)
# the fire behind the grate: what glows inside the door's opening
DOOR = (1022.0, 1730.0, 335.0, 215.0)          # centre x, y, the ring's outer radius, the opening's radius
rr = np.hypot(xx - DOOR[0], yy - DOOR[1])
r_, g_, b_ = rgb[..., 0], rgb[..., 1], rgb[..., 2]
hot = np.clip((r_ - 0.52) / 0.2, 0, 1) * np.clip((r_ - b_ - 0.30) / 0.2, 0, 1) * np.clip((g_ - 0.16) / 0.12, 0, 1)
fire = blur(hot * (rr < DOOR[3] + 4), 1.1)
aux = np.dstack([d, np.maximum(jaw, fire), cut])
out("aux", aux, 90, ((1024, 1024), (512, 512)))

# ------------------------------------------------------------------ walls
wall = load_rgba(f"{SRC}/e-wall.jpg")[..., :3]
out("wall", wall, 76, ((1536, 1536), (832, 832)))
wing = load_rgba(f"{SRC}/e-wing.jpg")[..., :3]
WG = (420, 0, 1752, 2336)                      # the part of the side wall that is used
wing_c = wing[WG[1]:WG[3], WG[0]:WG[2]]
out("wing", wing_c, 80, ((round((WG[2] - WG[0]) * 0.62), round((WG[3] - WG[1]) * 0.62)), (round((WG[2] - WG[0]) * 0.34), round((WG[3] - WG[1]) * 0.34))))

# The place's own brass for its furniture: a plain sheet of the side wall, its large light taken out, made to repeat.
bx = wing[720:1480, 300:1060]
bx = bx / np.maximum(blur(bx @ LUM, 90.0)[..., None], 0.05) * float((bx @ LUM).mean())
n = bx.shape[0]
ramp = np.clip((np.abs(np.arange(n, dtype=np.float32) - n / 2) - n * 0.18) / (n * 0.26), 0, 1)
ramp = ramp * ramp * (3 - 2 * ramp)
wx_, wy_ = ramp[None, :, None], ramp[:, None, None]
half = lambda a, ax: np.roll(a, n // 2, axis=ax)
t = bx * (1 - wx_) + half(bx, 1) * wx_
t = t * (1 - wy_) + half(t, 0) * wy_
for tier, size, sfx in (("desk", 512, ""), ("phone", 256, "-phone")):
    rows[tier].append((f"brass{sfx}.webp", save_webp(resize(np.clip(t, 0, 1), (size, size)), f"{OUT}/brass{sfx}.webp", 82)))

# ------------------------------------------------------------------ spare parts in one sheet
parts = load_rgba(f"{SRC}/e-parts.png")
P_rgb, P_a = bleed(parts[..., :3], parts[..., 3], rounds=4), parts[..., 3]
# name: (x0, y0, x1, y1) on the original, size in the sheet (w, h), turns (its large light is taken out, the scene lights it)
SRC_PARTS = {
    "valve": ((70, 93, 633, 659), (280, 280), True), "fly": ((709, 61, 1339, 692), (280, 280), True), "gearL": ((1413, 94, 1980, 662), (280, 280), True),
    "gearM": ((104, 739, 564, 1200), (236, 236), True), "pinion": ((660, 811, 976, 1128), (102, 102), True), "wheel4": ((1066, 777, 1451, 1162), (120, 120), True),
    "wheel6": ((1539, 765, 1947, 1174), (120, 120), True), "ring": ((1534, 1584, 1950, 1998), (180, 180), False),
    "cyl": ((92, 1245, 735, 1513), (280, 117), False), "rod": ((812, 1296, 1648, 1466), (320, 65), False), "cross": ((1735, 1270, 1947, 1492), (84, 88), False),
    "tubeLit": ((95, 1574, 333, 1999), (100, 178), False), "tubeDark": ((433, 1574, 670, 1999), (100, 178), False),
    "leverUp": ((787, 1609, 1049, 1923), (90, 108), False), "leverDown": ((1156, 1661, 1418, 1976), (90, 108), False),
}
# Wide gutters: the parts are drawn small through mips, and a neighbour 4 px away would show as a ghost along an edge.
PLACE = {"valve": (8, 8), "fly": (304, 8), "gearL": (600, 8), "tubeLit": (904, 8), "tubeDark": (904, 202),
         "gearM": (8, 304), "pinion": (260, 304), "wheel4": (378, 304), "wheel6": (514, 304), "ring": (650, 304),
         "cyl": (8, 556), "rod": (304, 556), "cross": (640, 556), "leverUp": (740, 556), "leverDown": (846, 556)}
S = 1024
sheet = np.zeros((S, S, 4), dtype=np.float32)
atlas = {}
teeth = {}
for name, ((x0, y0, x1, y1), (w, h), turns) in SRC_PARTS.items():
    c, a = P_rgb[y0:y1, x0:x1].copy(), P_a[y0:y1, x0:x1]
    if turns:
        # take the big light out (top bright, bottom dark) and keep the fine modelling; the scene puts light back where it stands
        l = c @ LUM
        den = blur(l * a, 34.0) / np.maximum(blur(a, 34.0), 0.05)
        mean = float((l * a).sum() / max(a.sum(), 1))
        c = np.clip(c / np.maximum(den[..., None], 0.04) * mean, 0, 1)
        # teeth: how many, and where the first one points (for gears that must mesh)
        cy, cx = (y1 - y0) / 2, (x1 - x0) / 2
        ang = np.linspace(0, 2 * np.pi, 2048, endpoint=False)
        best = (0, 0, 0)
        for rf in np.linspace(0.86, 0.99, 14):
            rad = rf * min(cx, cy)
            v = a[np.clip((cy + rad * np.sin(ang)).astype(int), 0, a.shape[0] - 1), np.clip((cx + rad * np.cos(ang)).astype(int), 0, a.shape[1] - 1)]
            f = np.fft.rfft(v - v.mean())
            k = int(np.argmax(np.abs(f[8:80])) + 8)
            if np.abs(f[k]) > best[0]:
                best = (float(np.abs(f[k])), k, float(-np.angle(f[k]) / k), rf)
        teeth[name] = {"n": best[1], "phase": round(best[2], 4), "power": round(best[0], 1)}
    px, py = PLACE[name]
    sheet[py:py + h, px:px + w] = resize(np.dstack([c, a]), (w, h))
    atlas[name] = [px, py, w, h]

# a pointer for the gauges, drawn here: a dark steel blade with a counterweight, the pivot at 0.22 of its length
NW, NH = 256, 28
im = Image.new("L", (NW * 4, NH * 4), 0)
dr = ImageDraw.Draw(im)
pv, mid = NW * 4 * 0.22, NH * 4 / 2
dr.polygon([(pv - 20, mid - 9), (NW * 4 - 8, mid - 1.5), (NW * 4 - 8, mid + 1.5), (pv - 20, mid + 9)], fill=255)
dr.polygon([(8, mid - 13), (pv - 10, mid - 9), (pv - 10, mid + 9), (8, mid + 13)], fill=255)
dr.ellipse([pv - 26, mid - 26, pv + 26, mid + 26], fill=255)
na = np.asarray(im.resize((NW, NH), Image.LANCZOS), dtype=np.float32) / 255.0
gx = np.linspace(0, 1, NW, dtype=np.float32)[None, :]
gy = np.linspace(-1, 1, NH, dtype=np.float32)[:, None]
ncol = np.dstack([np.full((NH, NW), v, dtype=np.float32) for v in (0.085, 0.07, 0.06)]) * (1.0 + 0.9 * np.clip(-gy, 0, 1)[..., None] * (1 - 0.4 * gx[..., None]))
hub = np.clip(1 - np.hypot((np.arange(NW)[None, :] - NW * 0.22) / 6.0, (np.arange(NH)[:, None] - NH / 2) / 6.0), 0, 1)
ncol = ncol * (1 - hub[..., None]) + np.array([0.55, 0.42, 0.22], dtype=np.float32) * hub[..., None] * (0.7 + 0.5 * np.clip(-gy, -1, 1)[..., None])
sheet[690:690 + NH, 304:304 + NW] = np.dstack([ncol, na])
atlas["needle"] = [304, 690, NW, NH]
# a soft round light, for glows
g = np.clip(1 - np.hypot(*np.meshgrid(np.linspace(-1, 1, 128), np.linspace(-1, 1, 128))), 0, 1).astype(np.float32)
g = g * g * (3 - 2 * g)
sheet[700:828, 8:136] = np.dstack([g, g, g, g])
atlas["glow"] = [8, 700, 128, 128]
# a round steel bar seen from the side (a piston rod), and a domed brass nut
by = np.linspace(-1, 1, 16, dtype=np.float32)[:, None] * np.ones((1, 128), dtype=np.float32)
bsh = np.clip(0.30 + 0.62 * np.exp(-((by + 0.35) / 0.42) ** 2) - 0.16 * np.clip(by, 0, 1), 0, 1)
sheet[740:756, 304:432] = np.dstack([bsh * 0.62, bsh * 0.58, bsh * 0.53, np.clip((1 - np.abs(by)) * 6, 0, 1)])
atlas["bar"] = [304, 740, 128, 16]
ny, nx = np.mgrid[-1:1:40j, -1:1:40j].astype(np.float32)
nr = np.hypot(nx, ny)
dome = np.sqrt(np.clip(1 - nr * nr, 0, 1))
nl = np.clip(0.34 + 0.5 * dome * np.clip(0.55 - 0.6 * ny - 0.35 * nx, 0, 1.4) + 0.5 * np.exp(-((nx + 0.3) ** 2 + (ny + 0.38) ** 2) / 0.05), 0, 1.25)
sheet[736:776, 450:490] = np.dstack([nl * 0.74, nl * 0.56, nl * 0.28, np.clip((1 - nr) * 14, 0, 1)])
atlas["nut"] = [450, 736, 40, 40]
sheet[..., :3] = bleed(sheet[..., :3], sheet[..., 3], rounds=3)
for tier, size, sfx in (("desk", S, ""), ("phone", 512, "-phone")):
    rows[tier].append((f"parts{sfx}.webp", save_webp(resize(sheet, (size, size)), f"{OUT}/parts{sfx}.webp", 88)))

rows["desk"].append(("tube.webp", save_webp(resize(lamp(sheet[8:186, 904:1004]), (64, 114)), f"{OUT}/tube.webp", 84)))
for tier in rows:
    print(tier)
    report(rows[tier])

info = {"hero": [W, W], "skull_crop": list(SK), "door": list(DOOR), "wing_crop": list(WG), "atlas_size": S, "atlas": atlas, "teeth": teeth,
        "depth": {"hinge_left": round(float(d[895, 720]), 3), "hinge_right": round(float(d[895, 1322]), 3), "nose": round(float(d[700, 1015]), 3), "teeth": round(float(d[1050, 1015]), 3)}}
json.dump(info, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "bake_engine.json"), "w"), indent=1)      # beside this script, never in the public folder
print(json.dumps(info))

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)
    v = rgb.copy()
    v[..., 0] = np.clip(v[..., 0] + 0.5 * jaw, 0, 1)
    v[..., 2] = np.clip(v[..., 2] + 0.8 * cut, 0, 1)
    v[..., 1] = np.clip(v[..., 1] + 0.8 * fire, 0, 1)
    to_img(v[820:1400, 640:1400]).save(f"{DEBUG}/engine-jaw.jpg", quality=90)
    to_img(v[1380:2048, 660:1400]).save(f"{DEBUG}/engine-fire.jpg", quality=90)
    bg = np.full((W, W, 3), (0.9, 0.1, 0.9), dtype=np.float32)
    to_img(resize(body_rgb * body_a[..., None] + bg * (1 - body_a[..., None]), (1024, 1024))).save(f"{DEBUG}/engine-body.jpg", quality=88)
    to_img(resize(d, (768, 768))).save(f"{DEBUG}/engine-depth.jpg", quality=88)
    sb = np.full((S, S, 3), (0.9, 0.1, 0.9), dtype=np.float32)
    to_img(sheet[..., :3] * sheet[..., 3:] + sb * (1 - sheet[..., 3:])).save(f"{DEBUG}/engine-parts.jpg", quality=90)
    to_img(np.tile(np.clip(t, 0, 1), (2, 2, 1))[::2, ::2]).save(f"{DEBUG}/engine-brass.jpg", quality=90)
