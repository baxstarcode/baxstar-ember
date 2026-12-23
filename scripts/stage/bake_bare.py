"""The Map Room's two wall panels with nothing on them: what the room shows once his own frames hang there.

    python3 scripts/stage/bake_bare.py assets/ember/stage/places/maps [--debug <folder>]

The painted room has a barometer on one panel and a sextant and a small chart on the other. Behind a frame they would
stick out, so this paints plain wood over them: the light of each row is taken from the clean wood beside them, the
grain from a clean piece of the same panelling. Both patches go side by side into wall-bare.webp, and where the globe
stands in front of the wall the patch is see-through."""
import sys

import numpy as np
from PIL import Image, ImageFilter

out = sys.argv[1]
room = np.asarray(Image.open(f"{out}/room.webp").convert("RGB")).astype(np.float32)
W, H = 256, 512                                        # one half of the atlas


def smooth(a, r):
    k = np.exp(-0.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2)
    k /= k.sum()
    return np.stack([np.convolve(np.pad(a[:, i], 3 * r, mode="edge"), k, mode="valid") for i in range(a.shape[1])], 1)


def grain(box, w, h):
    x0, y0, x1, y1 = box
    src = Image.fromarray(room[y0:y1, x0:x1].astype(np.uint8))
    low = np.asarray(src.filter(ImageFilter.GaussianBlur(14))).astype(np.float32)
    g = np.asarray(src).astype(np.float32) / np.maximum(low, 4)
    g = g[8:-8, 8:-8]
    g = np.concatenate([g, g[::-1]] * (h // (2 * g.shape[0]) + 1), 0)[:h]
    g = np.concatenate([g, g[:, ::-1]] * (w // (2 * g.shape[1]) + 1), 1)[:, :w]
    return g


def bare(box, left, right, source, globe=None):
    """box: what is painted over (picture px). left, right: clean columns beside it, or None below a row."""
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    rows = np.arange(y0, y1)
    a = room[y0:y1, left[0]:left[1]].mean(1)
    b = room[y0:y1, right[0]:right[1]].mean(1)
    if globe is not None:                              # low down the globe stands before the left side: that light is no guide
        gx = globe[0] + np.sqrt(np.maximum(0, globe[2] ** 2 - (rows - globe[1]) ** 2))
        bad = (gx > left[0] - 6) & (np.abs(rows - globe[1]) < globe[2])
        first = int(np.argmax(bad)) if bad.any() else h
        ratio = (a[max(0, first - 40):first].mean(0) + 1) / (b[max(0, first - 40):first].mean(0) + 1)
        a = np.where((np.arange(h) >= first)[:, None], b * ratio, a)
    a, b = smooth(a, 9), smooth(b, 9)
    t = np.linspace(0, 1, w)[None, :, None]
    base = a[:, None] * (1 - t) + b[:, None] * t
    pic = np.clip(base * grain(source, w, h), 0, 255)
    alpha = np.ones((h, w), np.float32)
    edge = 5
    ramp = lambda n: np.minimum(1, np.minimum(np.arange(n) + 1, np.arange(n)[::-1] + 1) / edge)
    alpha *= ramp(w)[None] * ramp(h)[:, None]
    if globe is not None:
        yy, xx = np.mgrid[y0:y1, x0:x1]
        alpha *= np.clip((np.hypot(xx - globe[0], yy - globe[1]) - globe[2] + 1) / 1.6, 0, 1)
    return np.dstack([pic, alpha * 255]).astype(np.uint8)


GLOBE = (1714.3, 682.2, 198.1)                          # the brass ring round it: a circle through six points of its outer edge
L = (412, 366, 520, 622)
R = (1869, 368, 2002, 654)
one = bare(L, (404, 414), (516, 526), (392, 122, 542, 252))
two = bare(R, (1868, 1872), (1998, 2003), (1688, 338, 1812, 470), GLOBE)
gap = (slice(630 - R[1], 645 - R[1]), slice(1879 - R[0], 1887 - R[0]))      # between ring and ball a sliver of the chart shows too
two[gap] = (52, 32, 20, 255)
atlas = Image.new("RGBA", (W * 2, H))
for i, p in enumerate((one, two)):
    atlas.paste(Image.fromarray(p, "RGBA").resize((W, H), Image.LANCZOS), (i * W, 0))
atlas.save(f"{out}/wall-bare.webp", quality=84, method=6, alpha_quality=90)
print("wall-bare", atlas.size, "in the room (2720 wide):", [[round(v * 2720 / 2400, 1) for v in b] for b in (L, R)])
if "--debug" in sys.argv:
    d = Image.fromarray(room.astype(np.uint8))
    for b, p in ((L, one), (R, two)):
        q = Image.fromarray(p, "RGBA")
        d.paste(q, b[:2], q)
    d.save(sys.argv[sys.argv.index("--debug") + 1] + "/bare.png")
