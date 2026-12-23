"""Bake the textures of place 1, The Furnace Throne, from the generated originals.

  python3 scripts/stage/bake_throne.py <folder with the originals> [--debug <folder>]

Originals (ElevenLabs flow vaELXoGkKuvS19ZHrGe6, model gemini-nano-banana-3):
  p1-hero.png   1817x2272 RGBA  the brass skull bust, resting fire
  p1-blaze.png   895x1120 RGBA  the same bust with the furnace roaring (an edit of the hero)
  p1-depth.png   895x1120 RGBA  a depth map of the same bust (an edit of the hero)
  p1-hall.jpg   2720x1530 RGB   the foundry hall
"""
import os
import sys
import numpy as np
from PIL import Image, ImageDraw
from bakelib import load_rgba, blur, bleed, poly_mask, resize, save_webp, save_jpg, to_img, report

SRC = sys.argv[1] if len(sys.argv) > 1 else "/home/claude/stage-work/gen"
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/throne")

hero = load_rgba(f"{SRC}/p1-hero.png")
H, W = hero.shape[:2]
rgb, alpha = hero[..., :3], hero[..., 3]
lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)

# ---- the jaw, traced on the full-size picture (pixels). The outline is generous where the
# neighbour is dark and exact where it is bright.
JAW = [(540, 1046), (612, 1046), (620, 1090), (630, 1140), (642, 1185), (658, 1215), (676, 1236),
       (1146, 1222), (1166, 1204), (1182, 1176), (1194, 1130), (1202, 1086), (1207, 1046), (1286, 1046),
       (1292, 1110), (1296, 1210), (1300, 1300), (1306, 1350), (1284, 1404), (1244, 1456), (1184, 1516),
       (1104, 1566), (1004, 1590), (904, 1596), (804, 1590), (716, 1562), (646, 1506), (598, 1446),
       (562, 1396), (534, 1350), (536, 1300), (538, 1200), (538, 1110)]
# where teeth of both rows and the dark of the mouth meet
MOUTH = [(655, 1150), (1175, 1150), (1186, 1250), (1166, 1322), (1112, 1368), (1010, 1384), (830, 1384),
         (742, 1368), (682, 1322), (646, 1250)]
# a line through the middle of the gap between the upper and the lower teeth: (x, y)
BITE = [(640, 1232), (680, 1238), (700, 1241), (740, 1262), (770, 1272), (800, 1277), (850, 1281), (910, 1281),
        (960, 1279), (1000, 1275), (1040, 1263), (1080, 1249), (1120, 1232), (1150, 1223), (1190, 1218)]

# the lowest points of the upper teeth and the tips of the lower teeth
UPPER = [(650, 1205), (690, 1215), (740, 1240), (760, 1250), (800, 1240), (860, 1245), (910, 1246), (960, 1242),
         (1010, 1246), (1040, 1235), (1060, 1226), (1100, 1206), (1130, 1196), (1185, 1190)]
LOWER = [(650, 1244), (690, 1252), (720, 1262), (760, 1290), (790, 1296), (830, 1308), (870, 1310), (950, 1310),
         (990, 1306), (1010, 1296), (1040, 1292), (1070, 1284), (1100, 1268), (1130, 1250), (1160, 1235), (1185, 1228)]

xs = np.arange(W, dtype=np.float32)
ys = np.arange(H, dtype=np.float32)[:, None]
curve = lambda pts: np.interp(xs, [p[0] for p in pts], [p[1] for p in pts])[None, :]
inside_x = ((xs > 652) & (xs < 1182)).astype(np.float32)[None, :]
below = np.maximum((ys > curve(BITE)).astype(np.float32), 1 - inside_x)       # beside the mouth the whole arm moves
gap = ((ys > curve(UPPER) - 12) & (ys < curve(LOWER) + 12)).astype(np.float32)

zone = poly_mask((W, H), MOUTH)
# brass (teeth, bone) against the dark and the orange glow of the throat
r, g = rgb[..., 0], rgb[..., 1]
brass = ((lum > 0.20) & ~((r > g * 1.75) & (lum < 0.5))).astype(np.float32)
brass = (blur(brass, 1.2) > 0.5).astype(np.float32)
cut = zone * (1 - brass) * gap                        # the open mouth: always shows the throat
jaw = poly_mask((W, H), JAW) * below * (1 - cut)      # moves
# the lower teeth belong to the jaw even where the generous outline missed their tips
jaw = np.maximum(jaw, zone * below * np.maximum(brass, 1 - gap))
jaw, cut = blur(jaw, 1.1), blur(cut, 1.1)

# ---- the throat: the painted mouth, grown outward so it fills everything the jaw can uncover
IN = (600, 1130, 1230, 1640)                          # x0, y0, x1, y1
ix0, iy0, ix1, iy1 = IN
inner_src = rgb[iy0:iy1, ix0:ix1]
inner_known = (zone * (1 - brass))[iy0:iy1, ix0:ix1]
inner = bleed(inner_src * inner_known[..., None], inner_known, rounds=9)
inner = blur(inner, 3.0) * 0.9
# darker toward the chin, so the neck behind the jaw is shadow
fall = np.clip((np.arange(iy1 - iy0, dtype=np.float32)[:, None] - 230) / 200.0, 0, 1)
inner = inner * (1 - 0.8 * fall[..., None])

# ---- depth: near is white. Grown past the outline so the mesh does not fold at the edge
dep = load_rgba(f"{SRC}/p1-depth.png")
dh, dw = dep.shape[:2]
dlum = dep[..., :3].mean(axis=2)
dal = dep[..., 3]
d = bleed(np.dstack([dlum] * 3), dal, rounds=8)[..., 0]
d = blur(d, 1.4)
lo, hi = np.percentile(d[dal > 0.5], [1, 99.5])
d = np.clip((d - lo) / (hi - lo), 0, 1)

# ---- blaze, colour grown past the outline
bz = load_rgba(f"{SRC}/p1-blaze.png")
bz_rgb = bleed(bz[..., :3], bz[..., 3], rounds=6)


def tiles(size):
    w, h = size
    t = [resize(d, size), resize(jaw, size), resize(cut, size)]
    return np.clip(np.hstack(t), 0, 1)


rows = {"desk": [], "phone": []}
os.makedirs(OUT, exist_ok=True)
hero_rgb = bleed(rgb, alpha, rounds=5)
hero_out = np.dstack([hero_rgb, alpha])
for tier, hw, q, aw, bw_, hallw, hq in (("desk", 1600, 87, 800, 895, 2560, 84), ("phone", 880, 82, 512, 560, 1440, 78)):
    hh = round(hw * H / W)
    sfx = "" if tier == "desk" else "-phone"
    rows[tier].append((f"hero{sfx}.webp", save_webp(resize(hero_out, (hw, hh)), f"{OUT}/hero{sfx}.webp", q)))
    rows[tier].append((f"blaze{sfx}.webp", save_webp(resize(bz_rgb, (bw_, round(bw_ * dh / dw))), f"{OUT}/blaze{sfx}.webp", 80)))
    rows[tier].append((f"aux{sfx}.webp", save_webp(tiles((aw, round(aw * H / W))), f"{OUT}/aux{sfx}.webp", 92)))
    hall = load_rgba(f"{SRC}/p1-hall.jpg")[..., :3]
    rows[tier].append((f"hall{sfx}.webp", save_webp(resize(hall, (hallw, round(hallw * hall.shape[0] / hall.shape[1]))), f"{OUT}/hall{sfx}.webp", hq)))
rows["desk"].append(("inner.webp", save_webp(resize(inner, (315, 255)), f"{OUT}/inner.webp", 84)))
rows["phone"].append(rows["desk"][-1])
for tier in rows:
    print(tier)
    report(rows[tier])

# numbers the scene file needs, in uv
print("jaw hinge y", round(1050 / H, 4), "depth at hinge", round(float(resize(d, (W, H))[1050, 560]), 3), round(float(resize(d, (W, H))[1050, 1270]), 3))
print("inner rect uv", [round(ix0 / W, 4), round(iy0 / H, 4), round((ix1 - ix0) / W, 4), round((iy1 - iy0) / H, 4)])

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)
    x0, y0, x1, y1 = 480, 1000, 1360, 1640
    base = rgb[y0:y1, x0:x1].copy()
    ov = base.copy()
    ov[..., 1] = np.clip(ov[..., 1] + 0.55 * jaw[y0:y1, x0:x1], 0, 1)          # jaw green
    ov[..., 2] = np.clip(ov[..., 2] + 0.75 * cut[y0:y1, x0:x1], 0, 1)          # cut blue
    im = to_img(np.hstack([base, ov]))
    dr = ImageDraw.Draw(im)
    for x in range(500, x1, 100):
        dr.line([(x - x0, 0), (x - x0, 12)], fill=(0, 255, 255)); dr.text((x - x0 + 2, 0), str(x), fill=(0, 255, 255))
    for y in range(1100, y1, 100):
        dr.line([(0, y - y0), (12, y - y0)], fill=(0, 255, 255)); dr.text((14, y - y0 - 5), str(y), fill=(0, 255, 255))
    im.save(f"{DEBUG}/throne-masks.jpg", quality=90)
    to_img(np.hstack([resize(d, (454, 568)), resize(jaw, (454, 568)), resize(cut, (454, 568))])).save(f"{DEBUG}/throne-aux.jpg", quality=88)
    to_img(inner).save(f"{DEBUG}/throne-inner.jpg", quality=90)
