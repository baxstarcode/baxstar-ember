#!/usr/bin/env python3
"""Bake the two pictures a place shows before the engine has drawn, and where it cannot draw at all.

  python3 scripts/stage/stills.py icehouse            both pictures
  python3 scripts/stage/stills.py throne --only hero  one of them (hero | plate)
  options: --hero 440   width of her picture in px (default: what the place has now, else 440)

  still.webp       the place with nobody in the room, 1280 by 800: one frame of it (a scene may give the layout for it: stillLayout)
  still-hero.webp  Ember alone, lit as she is at rest, on a clear background, in the shape of her picture

Both are drawn by the same core, scene and shaders as the page (frame.mjs, then render.py), so the still is the
live scene standing still. Her picture is drawn three times: on black and on grey without any grade, which gives
her outline, and once with the place's own grade for her colours.
"""
import os
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.dirname(os.path.dirname(here))
args = sys.argv[1:]
if not args or args[0].startswith("-"):
    sys.exit(__doc__)
place = args[0]
opt = lambda name, fallback=None: args[args.index("--" + name) + 1] if "--" + name in args else fallback
only = opt("only", "")
out_dir = os.path.join(root, "assets/ember/stage/places", place)
tmp = tempfile.mkdtemp(prefix="stills-")


def draw(name, *frame_args):
    f, png = os.path.join(tmp, name + ".json"), os.path.join(tmp, name + ".png")
    subprocess.run(["node", os.path.join(here, "frame.mjs"), "--place", place, "--phase", "idle", "--t", "3", "--out", f, *frame_args], check=True, stdout=subprocess.DEVNULL)
    subprocess.run([sys.executable, os.path.join(here, "render.py"), f, png], check=True, stdout=subprocess.DEVNULL)
    return np.asarray(Image.open(png).convert("RGB"), dtype=np.float32) / 255.0


if only in ("", "plate"):
    # --still: an empty page, or the place's own layout for its still (scene.stillLayout) when the room needs to know where the page's columns stand
    plate = draw("plate", "--size", "1280x800", "--still", "--grade", "plain", "--pointer", "0.5,0.5")
    Image.fromarray((plate * 255 + 0.5).astype(np.uint8)).save(os.path.join(out_dir, "still.webp"), quality=80, method=6)
    print("still.webp", plate.shape[1], "x", plate.shape[0], os.path.getsize(os.path.join(out_dir, "still.webp")), "bytes")

if only in ("", "hero"):
    target = os.path.join(out_dir, "still-hero.webp")
    width = int(opt("hero", Image.open(target).width if os.path.exists(target) else 440))
    big = str(width * 2)                                   # drawn at twice the size, then made smaller
    black = draw("hero-black", "--hero", big, "--only", "hero", "--grade", "flat", "--clear", "0,0,0")
    grey = draw("hero-grey", "--hero", big, "--only", "hero", "--grade", "flat", "--clear", "0.5,0.5,0.5")
    lit = draw("hero-lit", "--hero", big, "--only", "hero", "--grade", "plain", "--clear", "0,0,0")
    alpha = np.clip(1.0 - 2.0 * (grey - black).mean(axis=2), 0.0, 1.0)
    alpha = np.where(alpha > 0.985, 1.0, np.where(alpha < 0.015, 0.0, alpha))
    rgb = np.clip(lit / np.maximum(alpha[..., None], 0.08), 0.0, 1.0)
    rgba = np.dstack([rgb, alpha])
    im = Image.fromarray((rgba * 255 + 0.5).astype(np.uint8), "RGBA").resize((width, round(width * rgba.shape[0] / rgba.shape[1])), Image.LANCZOS)
    im.save(target, quality=84, method=6)
    print("still-hero.webp", im.width, "x", im.height, os.path.getsize(target), "bytes")
