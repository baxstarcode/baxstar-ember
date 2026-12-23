#!/usr/bin/env python3
"""Bake the working things on the Ice House's shelf, and take the painted needle off its wall gauge.

  python3 scripts/stage/bake_icehouse_props.py <folder with p2-cabin.jpg> <folder with i-parts.png> [--debug <folder>]

Originals (kept outside the repo; ElevenLabs flow fdw7ieBAEUiCau9vIAD2, model gemini-nano-banana-3):
  i-parts.png  2720x1530 RGBA  three things on wooden bases: a model steam engine, a skeleton clock, a barograph.
                               The clock and the barograph are used; the engine is not. The clock's escape wheel is
                               rebuilt whole from the sectors of it that nothing covers, its anchor and crutch are
                               lifted off, and the frame is left without them, so the three can move on their own.
  p2-cabin.jpg 2720x1530 RGB   the room (stage A). Its wall gauge is seen from the side; the needle painted on it
                               is taken off here so the scene can draw one that moves.
Writes props*.webp (the clock and the barograph, side by side) and cabin*.webp again, and prints their weights.
The scene (places/icehouse/scene.mjs) has the same numbers.
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, report, resize, save_webp, to_img  # noqa: E402

CABIN_SRC = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("-") else "/home/claude/stage-work/gen"
PARTS_SRC = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith("-") else "/home/claude/stage-work/cipherplus/ice"
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/icehouse")

# ---- the clock and the barograph: one sheet, each standing on its bottom edge, with the clock's moving parts beside them
parts = load_rgba(f"{PARTS_SRC}/i-parts.png")
CLOCK = (1020, 150, 1700, 1380)                   # x0, y0, x1, y1 on the sheet
BARO = (1730, 720, 2700, 1380)
ESC = (339.5, 277.0)                              # the escape wheel's middle, in px of the clock's cut: 30 teeth, 8 spokes
ESC_R = 160                                       # half the side of the wheel's own tile
PIVOT = (339.5, 72.0)                             # the anchor's arbor
ANCHOR = (170, 46, 486, 246)                      # the anchor and its crutch: x0, y0, x1, y1 in the clock's cut
BRIDGE = 291.0                                    # the frame's bridge: below this line the wheel is behind brass
WHEEL_AT, ANCHOR_AT = (700, 16), (1040, 16)       # where the two tiles sit on the sheet


def bil4(img, x, y):
    x = np.clip(x, 0, img.shape[1] - 1.001); y = np.clip(y, 0, img.shape[0] - 1.001)
    x0 = x.astype(np.int32); y0 = y.astype(np.int32); fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    return (img[y0, x0] * (1 - fx) + img[y0, x0 + 1] * fx) * (1 - fy) + (img[y0 + 1, x0] * (1 - fx) + img[y0 + 1, x0 + 1] * fx) * fy


clock = parts[CLOCK[1]:CLOCK[3], CLOCK[0]:CLOCK[2]].copy()
ch_, cw_ = clock.shape[:2]
pm = clock.copy(); pm[..., :3] *= pm[..., 3:4]

# the whole escape wheel, from the two places where nothing stands in front of it: one spoke and its rim (45 degrees), one tooth (12)
yy, xx = np.mgrid[-ESC_R:ESC_R, -ESC_R:ESC_R].astype(np.float32) + 0.5
rr = np.hypot(xx, yy); th = np.degrees(np.arctan2(-yy, xx)) % 360


def tiled(t0, period, fade):
    m = (th - t0) % period
    def at(deg):
        return bil4(pm, ESC[0] + rr * np.cos(np.radians(deg)), ESC[1] - rr * np.sin(np.radians(deg)))
    k = np.clip((m - (period - fade)) / fade, 0, 1)[..., None]
    return at(t0 + m) * (1 - k) + at(t0 + m - period) * k


wheel = tiled(22.5, 45.0, 8.0)
kz = np.clip((rr - 126.0) / 3.0, 0, 1)[..., None]
wheel = wheel * (1 - kz) + tiled(58.0, 12.0, 3.0) * kz
lat = rr * np.sin(np.radians(np.abs(((th + 22.5) % 45.0) - 22.5)))                   # px from the nearest spoke's middle line
keep = np.maximum(np.maximum(np.clip((12.5 - 0.055 * rr - lat) / 1.5, 0, 1), np.clip((34.0 - rr) / 1.5, 0, 1)), np.clip((rr - 110.0) / 2.0, 0, 1))
wheel *= (keep * np.clip((158.5 - rr) / 1.5, 0, 1))[..., None]
wa = wheel[..., 3]
wheel = np.dstack([bleed(wheel[..., :3] / np.maximum(wa[..., None], 1e-3), wa, rounds=4), wa])

# the anchor and its crutch are steel; everything else up there is brass
ax0, ay0, ax1, ay1 = ANCHOR
reg = clock[ay0:ay1, ax0:ax1]
rgb, al = reg[..., :3], reg[..., 3]
sat = (rgb.max(-1) - rgb.min(-1)) / np.maximum(rgb.max(-1), 1e-3)
steel = ((al > 0.5) & (sat < 0.20) & (rgb.max(-1) > 0.16)).astype(np.float32)
steel = (blur(steel, 2.0) > 0.5).astype(np.float32)                                  # the thin bright lines along brass edges are not steel
yy2, xx2 = np.mgrid[ay0:ay1, ax0:ax1].astype(np.float32) + 0.5
steel = np.maximum(steel, ((np.hypot(xx2 - 213.0, yy2 - 142.0) < 13.0) & (al > 0.5)).astype(np.float32))       # the rusty pin at its left end
steel = np.maximum(steel, ((np.hypot(xx2 - PIVOT[0], yy2 - PIVOT[1]) < 15.0) & (al > 0.5)).astype(np.float32))  # the screw it turns on
soft = np.clip(blur(steel, 1.0) * 2.0, 0, 1) * al
anchor = np.dstack([bleed(rgb, (soft > 0.6).astype(np.float32), rounds=4), soft])

# the frame without them: brass grown back where the crutch stood in front of the post, nothing where the wheel shows
frame = clock.copy()
gone = np.zeros((ch_, cw_), dtype=np.float32); gone[ay0:ay1, ax0:ax1] = np.clip(blur(steel, 1.6) * 3.0, 0, 1)
fy, fx = np.mgrid[0:ch_, 0:cw_].astype(np.float32) + 0.5
half = np.interp(fy, [46, 66, 67, 100, 150, 200, 235], [19, 19, 12, 12, 17, 22, 30])   # the post's half width, going down
post = (np.abs(fx - ESC[0]) < half) & (fy > 46) & (fy < 250)
known = frame[..., 3] * (1 - gone)
grown = bleed(frame[..., :3], (known > 0.6).astype(np.float32), rounds=9)
frame[..., :3] = frame[..., :3] * (1 - gone[..., None]) + grown * gone[..., None]
frame[..., 3] = np.where(post, np.maximum(frame[..., 3], gone), frame[..., 3] * (1 - gone))
fr = np.hypot(fx - ESC[0], fy - ESC[1])
shows = np.clip((BRIDGE - fy) / 1.5, 0, 1) * np.clip((158.0 - fr) / 1.5, 0, 1) * np.clip((fr - 37.0) / 1.5, 0, 1) * np.clip((np.abs(fx - ESC[0]) - half) / 1.5, 0, 1)
frame[..., 3] *= 1 - shows
frame[..., 3] *= 1 - ((fx > ax0) & (fx < ax1) & (fy < 250) & (np.abs(fx - ESC[0]) > half)).astype(np.float32)      # up there, beside the post, all was wheel or anchor
frame[..., :3] = bleed(frame[..., :3], (frame[..., 3] > 0.5).astype(np.float32), rounds=5)

baro = parts[BARO[1]:BARO[3], BARO[0]:BARO[2]]
baro = np.dstack([bleed(baro[..., :3], baro[..., 3], rounds=5), baro[..., 3]])
strip_h = CLOCK[3] - CLOCK[1]
strip = np.zeros((strip_h, (CLOCK[2] - CLOCK[0]) + (BARO[2] - BARO[0]), 4), dtype=np.float32)
strip[:, :cw_] = frame
strip[strip_h - baro.shape[0]:, cw_:cw_ + baro.shape[1]] = baro
strip[WHEEL_AT[1]:WHEEL_AT[1] + 2 * ESC_R, WHEEL_AT[0]:WHEEL_AT[0] + 2 * ESC_R] = wheel
strip[ANCHOR_AT[1]:ANCHOR_AT[1] + (ay1 - ay0), ANCHOR_AT[0]:ANCHOR_AT[0] + (ax1 - ax0)] = anchor

# ---- the room again, with a clean face on its wall gauge
cabin = load_rgba(f"{CABIN_SRC}/p2-cabin.jpg")[..., :3]
ch, cw = cabin.shape[:2]
GAUGE = (1831.5, 511.5, 33.0, 53.0)               # the face: its middle and its half width and half height (it is seen from the side)


def bil(img, x, y):
    x = np.clip(x, 0, img.shape[1] - 1.001); y = np.clip(y, 0, img.shape[0] - 1.001)
    x0 = x.astype(np.int32); y0 = y.astype(np.int32); fx = (x - x0)[..., None]; fy = (y - y0)[..., None]
    return (img[y0, x0] * (1 - fx) + img[y0, x0 + 1] * fx) * (1 - fy) + (img[y0 + 1, x0] * (1 - fx) + img[y0 + 1, x0 + 1] * fx) * fy


gx, gy, grx, gry = GAUGE
R = int(gry) + 2
yy, xx = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32)
nx, ny = xx / grx, yy / gry                        # the face as a circle
turns = []
for a in np.arange(12) * (math.pi / 6):
    tx, ty = nx * math.cos(a) - ny * math.sin(a), nx * math.sin(a) + ny * math.cos(a)
    turns.append(bil(cabin, gx + tx * grx, gy + ty * gry))
med = np.median(np.stack(turns), axis=0)
k = np.clip((0.86 - np.sqrt(nx * nx + ny * ny)) / 0.08, 0, 1)[..., None]
y0, x0 = int(round(gy)) - R, int(round(gx)) - R
cabin[y0:y0 + 2 * R + 1, x0:x0 + 2 * R + 1] = cabin[y0:y0 + 2 * R + 1, x0:x0 + 2 * R + 1] * (1 - k) + med * k

rows = {"desk": [], "phone": []}
for tier, pw, cww, cq in (("desk", 1024, 2560, 82), ("phone", 560, 1440, 76)):
    sfx = "" if tier == "desk" else "-phone"
    rows[tier].append((f"props{sfx}.webp", save_webp(resize(strip, (pw, round(pw * strip.shape[0] / strip.shape[1]))), f"{OUT}/props{sfx}.webp", 86)))
    rows[tier].append((f"cabin{sfx}.webp", save_webp(resize(cabin, (cww, round(cww * ch / cw))), f"{OUT}/cabin{sfx}.webp", cq)))
for tier in rows:
    print(tier)
    report(rows[tier])
print("strip", strip.shape[1], "x", strip.shape[0], "clock box", CLOCK, "barograph box", BARO)

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)

    def turned(tile, mid, deg, w, h, ox, oy):
        """The tile turned by deg about mid (in its own px), drawn into a w x h picture whose corner is at ox, oy of the tile."""
        y, x = np.mgrid[0:h, 0:w].astype(np.float32) + 0.5
        dx, dy = x + ox - mid[0], y + oy - mid[1]
        c, s_ = math.cos(math.radians(deg)), math.sin(math.radians(deg))
        sx, sy = mid[0] + dx * c - dy * s_, mid[1] + dx * s_ + dy * c
        t = np.dstack([tile[..., :3] * tile[..., 3:], tile[..., 3]])
        ok = ((sx >= 0) & (sx < tile.shape[1] - 1) & (sy >= 0) & (sy < tile.shape[0] - 1))[..., None]
        return bil4(t, sx, sy) * ok

    views = []
    for wdeg, adeg in ((0, 3.5), (6, -3.5), (15, 3.5)):
        x0, y0, w, h = 150, 20, 380, 330
        back = np.zeros((h, w, 3), dtype=np.float32) + np.array([0.2, 0.25, 0.32], dtype=np.float32)
        wl = turned(wheel, (ESC_R, ESC_R), wdeg, w, h, x0 - (ESC[0] - ESC_R), y0 - (ESC[1] - ESC_R))
        wl *= np.clip((BRIDGE - (np.mgrid[0:h, 0:w][0] + y0 + 0.5)) / 1.5, 0, 1)[..., None]
        back = back * (1 - wl[..., 3:]) + wl[..., :3]
        f = frame[y0:y0 + h, x0:x0 + w]
        back = back * (1 - f[..., 3:]) + f[..., :3] * f[..., 3:]
        an = turned(anchor, (PIVOT[0] - ax0, PIVOT[1] - ay0), adeg, w, h, x0 - ax0, y0 - ay0)
        back = back * (1 - an[..., 3:]) + an[..., :3]
        views.append(back)
    to_img(np.hstack(views)).save(f"{DEBUG}/ice-escapement.jpg", quality=90)
    to_img(cabin[380:730, 1690:1990]).resize((600, 700)).save(f"{DEBUG}/ice-gauge.jpg", quality=90)
    bg = strip[..., :3] * strip[..., 3:] + np.array([0.2, 0.25, 0.32], dtype=np.float32) * (1 - strip[..., 3:])
    to_img(bg).resize((strip.shape[1] // 2, strip.shape[0] // 2)).save(f"{DEBUG}/ice-props.jpg", quality=88)
