#!/usr/bin/env python3
"""Bake the Cipher Desk (place 8) from its generated originals into what the page loads.

  python3 scripts/stage/bake_cipher.py <folder with the originals> [--debug <folder>]

Originals (kept outside the repo; ElevenLabs flow fdw7ieBAEUiCau9vIAD2, model gemini-nano-banana-3):
  c-crown.png  2720x1530 RGBA  the crown of the machine: brass skull, lamp board, rotor banks, tape reels
  c-blaze.png  1344x756  RGBA  the same crown switched on (an edit of the crown): eyes, all 24 lamps, the mouth
  c-depth.png  1344x756  RGBA  a clay render of the same crown, used as its depth (an edit of the crown)
  c-room.jpg   2720x1530 RGB   the code room behind her: drum cabinets, flywheels, belts, a line shaft
Writes assets/ember/stage/places/cipher/*.webp in two sizes and prints their weights.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, poly_mask, report, resize, save_webp, to_img  # noqa: E402

SRC = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "/home/claude/stage-work/cipherplus"
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/cipher")

crown = load_rgba(f"{SRC}/c-crown.png")
H, W = crown.shape[:2]
rgb, alpha = crown[..., :3], crown[..., 3]
lum = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
xs = np.arange(W, dtype=np.float32)[None, :]
ys = np.arange(H, dtype=np.float32)[:, None]

# ---- depth: near is white. The clay render carries shading and seams, so it is smoothed, and the deep black rings
# around the eye lamps are lifted (a groove that deep tears when she turns). Grown past the outline so the mesh
# does not fold at the edge.
dep = load_rgba(f"{SRC}/c-depth.png")
dal = dep[..., 3]
d = bleed(np.dstack([dep[..., :3].mean(axis=2)] * 3), dal, rounds=8)[..., 0]
d = blur(d, 2.2)
lo, hi = np.percentile(d[dal > 0.5], [2, 99.5])
d = np.clip((d - lo) / (hi - lo), 0, 1)
dh, dw = d.shape
dy, dx = np.mgrid[0:dh, 0:dw].astype(np.float32)
du, dv = dx / dw, dy / dh
# the skull: never further back than a floor that follows its dome
skull = np.exp(-(((du - 0.4955) / 0.105) ** 2 + ((dv - 0.40) / 0.36) ** 2) ** 2.0)
d = np.maximum(d, 0.62 * skull * (d > 0.05))
d = blur(d, 1.2)

# ---- the lit picture, colour grown past the outline
bz = load_rgba(f"{SRC}/c-blaze.png")
bz_rgb = bleed(bz[..., :3], bz[..., 3], rounds=6)

# ---- the jaw (tile 2) and the open mouth (tile 3), traced on the full-size picture (pixels). The outline is
# generous where the neighbour is dark and exact where it is bright. The arms of the jaw start under the
# cheekbones; in the teeth its upper edge is the line between the two rows.
JAW = [(1086, 742), (1168, 742), (1170, 800), (1174, 850), (1184, 876),
       (1196, 880), (1230, 884), (1262, 888), (1290, 892), (1320, 894), (1360, 895), (1400, 894), (1430, 892), (1456, 889), (1480, 885), (1508, 880),
       (1552, 874), (1560, 850), (1562, 800), (1562, 742), (1646, 742),
       (1642, 800), (1638, 860), (1630, 920), (1616, 975), (1590, 1022), (1550, 1056), (1502, 1078), (1448, 1090), (1400, 1094), (1350, 1096),
       (1300, 1094), (1256, 1089), (1206, 1076), (1160, 1050), (1124, 1012), (1102, 962), (1093, 910), (1088, 850), (1086, 800)]
BITE = [(1196, 880), (1230, 884), (1262, 888), (1290, 892), (1320, 894), (1360, 895), (1400, 894), (1430, 892), (1456, 889), (1480, 885), (1508, 880)]
TEETH = [(1190, 858), (1512, 858), (1514, 906), (1482, 918), (1220, 918), (1188, 906)]
bite = np.interp(xs[0], [q[0] for q in BITE], [q[1] for q in BITE])[None, :]
in_teeth = ((xs > 1196) & (xs < 1508)).astype(np.float32)
below = np.maximum((ys > bite).astype(np.float32), 1 - in_teeth)       # beside the teeth the whole arm moves
zone = poly_mask((W, H), TEETH)
bright = (blur((lum > 0.17).astype(np.float32), 1.0) > 0.5).astype(np.float32)
cut = zone * (1 - bright) * (np.abs(ys - bite) < 8) * in_teeth          # the dark line between the rows: always the throat
jaw = poly_mask((W, H), JAW) * below * (1 - cut)
jaw = np.maximum(jaw, zone * bright * (ys > bite - 2) * (ys < bite + 30) * in_teeth * (lum > 0.17) * (ys > bite))      # tips of the lower teeth
jaw, cut = blur(jaw, 1.0) * (alpha > 0.5), blur(cut, 1.0)

# ---- the room
room = load_rgba(f"{SRC}/c-room.jpg")[..., :3]
rh, rw = room.shape[:2]


def tiles(size):
    return np.clip(np.hstack([resize(d, size), resize(jaw, size), resize(cut, size)]), 0, 1)


rows = {"desk": [], "phone": []}
os.makedirs(OUT, exist_ok=True)
hero_out = np.dstack([bleed(rgb, alpha, rounds=5), alpha])
for tier, hw, q, aw, bw_, roomw, rq in (("desk", 2048, 86, 1024, 1344, 2560, 80), ("phone", 1280, 80, 640, 768, 1440, 74)):
    sfx = "" if tier == "desk" else "-phone"
    rows[tier].append((f"hero{sfx}.webp", save_webp(resize(hero_out, (hw, round(hw * H / W))), f"{OUT}/hero{sfx}.webp", q)))
    rows[tier].append((f"blaze{sfx}.webp", save_webp(resize(bz_rgb, (bw_, round(bw_ * H / W))), f"{OUT}/blaze{sfx}.webp", 80)))
    rows[tier].append((f"aux{sfx}.webp", save_webp(tiles((aw, round(aw * H / W))), f"{OUT}/aux{sfx}.webp", 92)))
    rows[tier].append((f"room{sfx}.webp", save_webp(resize(room, (roomw, round(roomw * rh / rw))), f"{OUT}/room{sfx}.webp", rq)))
for tier in rows:
    print(tier)
    report(rows[tier])

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)
    to_img(resize(d, (1344, 756))).save(f"{DEBUG}/cipher-depth.jpg", quality=88)
    x0, y0, x1, y1 = 1040, 700, 1680, 1140
    ov = rgb[y0:y1, x0:x1].copy()
    ov[..., 1] = np.clip(ov[..., 1] + 0.45 * jaw[y0:y1, x0:x1], 0, 1)          # jaw green
    ov[..., 2] = np.clip(ov[..., 2] + 0.9 * cut[y0:y1, x0:x1], 0, 1)           # the open mouth blue
    to_img(resize(ov, ((x1 - x0) * 2, (y1 - y0) * 2))).save(f"{DEBUG}/cipher-jaw.jpg", quality=90)
    print("depth at the hinge", [round(float(resize(d, (W, H))[720, x]), 3) for x in (1130, 1600)], "at the chin", round(float(resize(d, (W, H))[1040, 1350]), 3), "teeth", round(float(resize(d, (W, H))[900, 1350]), 3))
