"""Shared helpers for baking a place's textures from the generated originals.

Originals are not kept in the repo (they are large); each bake script names the folder it
reads them from. Needs Pillow and numpy only."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

Image.MAX_IMAGE_PIXELS = None


def load_rgba(path):
    return np.asarray(Image.open(path).convert("RGBA"), dtype=np.float32) / 255.0


def to_img(a):
    a = np.clip(a * 255.0 + 0.5, 0, 255).astype(np.uint8)
    return Image.fromarray(a, {1: "L", 3: "RGB", 4: "RGBA"}[1 if a.ndim == 2 else a.shape[2]])


def _box(a, r, axis):
    """Mean over 2r+1 samples along an axis, edges repeated."""
    if r <= 0:
        return a
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad, mode="edge"), axis=axis, dtype=np.float64)
    n = a.shape[axis]
    hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return ((hi - lo) / (2 * r + 1)).astype(np.float32)


def blur(a, sigma):
    """Close to a Gaussian blur (three box passes) of a float array (H, W) or (H, W, C)."""
    if sigma <= 0:
        return a
    w = np.sqrt(12.0 * sigma * sigma / 3.0 + 1.0)
    r = max(0, int(round((w - 1) / 2)))
    if r == 0:                       # under a pixel: a small 3-tap kernel keeps it honest
        k = min(0.25, sigma * sigma / 2.0)
        out = a.astype(np.float32)
        for axis in (0, 1):
            p = [(0, 0)] * a.ndim
            p[axis] = (1, 1)
            e = np.pad(out, p, mode="edge")
            sl = [slice(None)] * a.ndim
            lo, hi = list(sl), list(sl)
            lo[axis], hi[axis] = slice(0, -2), slice(2, None)
            out = out * (1 - 2 * k) + (e[tuple(lo)] + e[tuple(hi)]) * k
        return out
    out = a.astype(np.float32)
    for _ in range(3):
        out = _box(_box(out, r, 0), r, 1)
    return out


def bleed(rgb, alpha, rounds=7):
    """Spread colour outward into see-through pixels, so filtering at the edge never mixes in black."""
    out, known = rgb.copy(), (alpha > 0.5).astype(np.float32)
    for i in range(rounds):
        s = 2.0 * (i + 1)
        num, den = blur(out * known[..., None], s), blur(known, s)
        fill = num / np.maximum(den[..., None], 1e-4)
        grow = (den > 0.02).astype(np.float32)
        out = out * known[..., None] + fill * (1 - known[..., None]) * grow[..., None]
        known = np.maximum(known, grow)
    return out


def poly_mask(size, pts, feather=0.0):
    """size = (w, h); pts in pixels. Returns float (h, w)."""
    im = Image.new("L", size, 0)
    ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=255)
    m = np.asarray(im, dtype=np.float32) / 255.0
    return blur(m, feather) if feather else m


def resize(a, size, kind=Image.LANCZOS):
    """a float array; size = (w, h)."""
    if a.ndim == 2:
        return np.asarray(Image.fromarray(a.astype(np.float32), "F").resize(size, kind))
    return np.dstack([resize(a[..., i], size, kind) for i in range(a.shape[2])])


def save_webp(a, path, q=80, lossless=False, exact=True):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im = to_img(a)
    im.save(path, "WEBP", quality=q, method=6, lossless=lossless, exact=exact)
    return os.path.getsize(path)


def save_jpg(a, path, q=82):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    to_img(a).save(path, "JPEG", quality=q, optimize=True, progressive=True)
    return os.path.getsize(path)


def report(rows):
    total = 0
    for name, n in rows:
        total += n
        print(f"  {name:28s} {n/1024:8.1f} KB")
    print(f"  {'total':28s} {total/1024:8.1f} KB")
    return total
