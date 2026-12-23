#!/usr/bin/env python3
"""Bake the Ice House (place 2) from its generated originals into what the page loads.

  python3 scripts/stage/bake_icehouse.py <folder with the originals> [--debug <folder>]

Originals (kept outside the repo): p2-hero.png (the stove, transparent), p2-blaze.png (the same stove with the
fire roaring), p2-depth.png (its depth map), p2-cabin.jpg (the room).
Writes assets/ember/stage/places/icehouse/*.webp in two sizes and prints their weights.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, report, resize, save_webp, to_img  # noqa: E402

SRC = sys.argv[1]
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/icehouse")

hero = load_rgba(f"{SRC}/p2-hero.png")
H, W = hero.shape[:2]
rgb, alpha = hero[..., :3], hero[..., 3]

# ---- depth: near is white; grown past the outline so the mesh does not fold at the edge
dep = load_rgba(f"{SRC}/p2-depth.png")
dh, dw = dep.shape[:2]
dal = dep[..., 3]
d = bleed(np.dstack([dep[..., :3].mean(axis=2)] * 3), dal, rounds=8)[..., 0]
d = blur(d, 1.6)
lo, hi = np.percentile(d[dal > 0.5], [1, 99.5])
d = np.clip((d - lo) / (hi - lo), 0, 1)

# ---- the fire picture, colour grown past the outline
bz = load_rgba(f"{SRC}/p2-blaze.png")
bz_rgb = bleed(bz[..., :3], bz[..., 3], rounds=6)

# ---- the room, and where its window glass is (for the moving northern lights)
cabin = load_rgba(f"{SRC}/p2-cabin.jpg")[..., :3]
ch, cw = cabin.shape[:2]
r, g, b = cabin[..., 0], cabin[..., 1], cabin[..., 2]
cold = np.clip((np.maximum(g, b) - r * 1.12) * 6.0, 0, 1) * np.clip((np.maximum(g, b) - 0.10) * 6.0, 0, 1)
yy, xx = np.mgrid[0:ch, 0:cw]
u, v = xx / cw, yy / ch
inside = ((u > 0.105) & (u < 0.595) & (v > 0.105) & (v < 0.50)).astype(np.float32)        # the window, frame and all
panes = blur(cold * inside, 2.0)
# sky only: not the snow on the lake, so the lights stay above the tree line
sky = panes * np.clip((0.385 - v) / 0.05, 0, 1)
mask = np.dstack([panes, sky, np.zeros_like(panes)])


def tiles(size):
    z = np.zeros((size[1], size[0]), dtype=np.float32)
    return np.clip(np.hstack([resize(d, size), z, z]), 0, 1)


rows = {"desk": [], "phone": []}
os.makedirs(OUT, exist_ok=True)
hero_out = np.dstack([bleed(rgb, alpha, rounds=5), alpha])
for tier, hw, q, aw, bw_, cabw, cq in (("desk", 1280, 86, 640, 832, 2560, 82), ("phone", 760, 80, 420, 480, 1440, 76)):
    sfx = "" if tier == "desk" else "-phone"
    rows[tier].append((f"hero{sfx}.webp", save_webp(resize(hero_out, (hw, round(hw * H / W))), f"{OUT}/hero{sfx}.webp", q)))
    rows[tier].append((f"blaze{sfx}.webp", save_webp(resize(bz_rgb, (bw_, round(bw_ * H / W))), f"{OUT}/blaze{sfx}.webp", 80)))
    rows[tier].append((f"aux{sfx}.webp", save_webp(tiles((aw, round(aw * H / W))), f"{OUT}/aux{sfx}.webp", 92)))
    rows[tier].append((f"cabin{sfx}.webp", save_webp(resize(cabin, (cabw, round(cabw * ch / cw))), f"{OUT}/cabin{sfx}.webp", cq)))
rows["desk"].append(("panes.webp", save_webp(resize(mask, (800, 450)), f"{OUT}/panes.webp", 80)))
rows["phone"].append(rows["desk"][-1])
for tier in rows:
    print(tier)
    report(rows[tier])

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)
    small = resize(cabin, (1280, 720))
    m = resize(mask, (1280, 720))
    ov = small.copy()
    ov[..., 0] = np.clip(ov[..., 0] + 0.7 * m[..., 1], 0, 1)
    ov[..., 1] = np.clip(ov[..., 1] + 0.4 * (m[..., 0] - m[..., 1]), 0, 1)
    to_img(ov).save(f"{DEBUG}/icehouse-panes.jpg", quality=88)
    to_img(resize(d, (416, 624))).save(f"{DEBUG}/icehouse-depth.jpg", quality=88)
