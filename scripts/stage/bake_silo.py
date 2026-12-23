#!/usr/bin/env python3
"""Bake The Silo (place 11) from its originals into what the page loads.

  python3 scripts/stage/bake_silo.py <plates> <generated> [--debug <folder>] [--only room,hero,steel,drive,disk,hand,labels]

Originals (kept outside the repo; ElevenLabs flows JmOiP5ovb1aMyJ8CGPpe and Q21QwsfKRFN2c26JUh9U, gemini-nano-banana-3):
  <plates>/room.jpg            2720x1530  the empty launch capsule seen down its middle
  <generated>/g1/scope.png     2720x1530 RGBA  the scope unit of our own console, on a clear ground
  <generated>/e1/empty.jpg     2336x1752  the disk drive in its panel, empty (an edit of the key picture)
  <generated>/e2/handdisk.png  2336x1752 RGBA  a hand holding the whole disk, same framing
  <generated>/e3/thumb.png     2336x1752 RGBA  the same hand after it has let go, same framing
Writes assets/ember/stage/places/silo/*.webp and prints their weights. The film loops of the two officers are
cut by scripts/stage/loops_silo.sh.
Every number that the scene needs (where the glass is, the slot, the disk's corners) is printed at the end and
repeated by hand at the top of assets/ember/stage/places/silo/scene.mjs.
"""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bakelib import bleed, blur, load_rgba, poly_mask, report, resize, save_jpg, save_webp, to_img  # noqa: E402

args = [a for a in sys.argv[1:] if not a.startswith("-")]
if len(args) < 2:
    sys.exit(__doc__)
PLATES, GEN = args[0], args[1]
DEBUG = sys.argv[sys.argv.index("--debug") + 1] if "--debug" in sys.argv else None
ONLY = set(sys.argv[sys.argv.index("--only") + 1].split(",")) if "--only" in sys.argv else None
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/ember/stage/places/silo")
rows, facts = [], {}
want = lambda name: ONLY is None or name in ONLY  # noqa: E731
FONT_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
_marker = os.path.join(os.path.dirname(PLATES.rstrip("/")), "fonts/marker/PermanentMarker.ttf")      # a marker hand, kept beside the originals (not shipped)
FONT_M = _marker if os.path.exists(_marker) else FONT_B
rng = np.random.default_rng(11)


def debug(a, name):
    if DEBUG:
        os.makedirs(DEBUG, exist_ok=True)
        to_img(np.clip(a, 0, 1)).save(os.path.join(DEBUG, name))


def homography(src, dst):
    """3x3 matrix taking each of four src points to its dst point."""
    A, b = [], []
    for (x, y), (u, v) in zip(src, dst):
        A += [[x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]]
        b += [u, v]
    h = np.linalg.solve(np.array(A, dtype=np.float64), np.array(b, dtype=np.float64))
    return np.append(h, 1.0).reshape(3, 3)


def sample(img, x, y):
    """Bilinear lookup of a float picture (H, W, C) at float positions; outside is clear."""
    H, W = img.shape[:2]
    x0, y0 = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    ok = ((x0 >= 0) & (y0 >= 0) & (x0 < W - 1) & (y0 < H - 1))[..., None]
    x0, y0 = np.clip(x0, 0, W - 2), np.clip(y0, 0, H - 2)
    out = img[y0, x0] * (1 - fx) * (1 - fy) + img[y0, x0 + 1] * fx * (1 - fy) + img[y0 + 1, x0] * (1 - fx) * fy + img[y0 + 1, x0 + 1] * fx * fy
    return out * ok


# =====================================================================================================================
# the room: the far end of the capsule. A hand-painted board hangs on the blast door, and every lit lamp of the racks
# is found and written into a second small picture, so the scene can work each lamp on its own.
# =====================================================================================================================
if want("room"):
    room = np.asarray(Image.open(f"{PLATES}/room.jpg").convert("RGB"), dtype=np.float32) / 255.0
    RH, RW = room.shape[:2]
    # ---- the board on the door (our own joke, not a copy of any real door): a piece of painted hardboard on a wire
    bw, bh = 132, 70
    board = Image.new("RGBA", (bw * 4, bh * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(board)
    d.rounded_rectangle([6, 6, bw * 4 - 7, bh * 4 - 7], radius=14, fill=(226, 214, 186, 255), outline=(60, 44, 30, 255), width=5)
    f1 = ImageFont.truetype(FONT_M, 100)
    for i, (word, y) in enumerate((("DO NOT", 8), ("DISTURB", 122))):
        x = (bw * 4 - d.textlength(word, font=f1)) / 2 - 4
        for j, ch in enumerate(word):       # each letter a little off its line, as a brush leaves it
            d.text((x, y + ((j * 7 + i * 3) % 5 - 2) * 2.2), ch, font=f1, fill=(142, 24, 18, 255))
            x += d.textlength(ch, font=f1) + 1
    for hx in (40, bw * 4 - 40):
        d.ellipse([hx - 9, 14, hx + 9, 32], fill=(40, 30, 22, 255))
    board = board.rotate(-3.2, resample=Image.BICUBIC, expand=True).resize((int(bw * 1.06), int(bh * 1.12)), Image.LANCZOS)
    b = np.asarray(board, dtype=np.float32) / 255.0
    # worn paint, and the light it hangs in: red from the lamp over the door, falling off downward
    wear = 0.86 + 0.14 * blur(rng.random(b.shape[:2]).astype(np.float32), 1.2) / 0.5
    b[..., :3] *= wear[..., None]
    bx, by = 1294, 628
    hh, ww = b.shape[:2]
    lit = np.array([0.78, 0.50, 0.44], dtype=np.float32) * (0.92 - 0.18 * np.linspace(0, 1, hh, dtype=np.float32))[:, None, None]
    patch = room[by:by + hh, bx:bx + ww]
    sh = blur(np.pad(b[..., 3], ((0, 0), (0, 0))), 3.0)            # its shadow on the door, down and to the right
    sh = np.roll(np.roll(sh, 5, axis=0), 3, axis=1)
    patch *= (1 - 0.45 * sh)[..., None]
    room[by:by + hh, bx:bx + ww] = patch * (1 - b[..., 3:4]) + b[..., :3] * lit * b[..., 3:4]
    wire = ImageDraw.Draw(im := Image.new("L", (RW, RH), 0))
    wire.line([(bx + 14, by + 9), (1359, 612), (bx + ww - 14, by + 12)], fill=255, width=1)
    room *= (1 - 0.7 * (np.asarray(im, dtype=np.float32) / 255.0))[..., None]
    facts["door"] = dict(frame=[1232 / RW, 600 / RH, 273 / RW, 355 / RH], beacon=[1358 / RW, 560 / RH], wheel=[1360 / RW, 765 / RH])

    # ---- the lamps: small bright spots inside the racks and on the two consoles
    lum = room @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    mx, mn = room.max(axis=2), room.min(axis=2)
    local = blur(lum, 9.0)
    zones = np.zeros((RH, RW), dtype=bool)
    for x0, y0, x1, y1 in ((840, 440, 1125, 835), (1600, 440, 1885, 835), (700, 812, 990, 958), (1740, 812, 2030, 958)):
        zones[y0:y1, x0:x1] = True
    hot = zones & (mx > 0.60) & (lum - local > 0.16) & ((mx - mn > 0.16) | (lum > 0.82))
    ys, xs = np.nonzero(hot)
    label = -np.ones((RH, RW), dtype=np.int32)
    blobs = []
    for y, x in zip(ys, xs):                                       # flood fill: the spots are a few pixels each
        if label[y, x] >= 0:
            continue
        stack, mine = [(y, x)], []
        label[y, x] = len(blobs)
        while stack:
            cy, cx = stack.pop()
            mine.append((cy, cx))
            for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                if 0 <= ny < RH and 0 <= nx < RW and hot[ny, nx] and label[ny, nx] < 0:
                    label[ny, nx] = len(blobs)
                    stack.append((ny, nx))
        blobs.append(mine)
    lamps = np.zeros((RH, RW, 3), dtype=np.float32)
    kept = 0
    for mine in blobs:
        if not 3 <= len(mine) <= 420:
            continue
        py, px = np.array(mine).T
        col = room[py, px].mean(axis=0)
        cy, cx, rad = py.mean(), px.mean(), max(2.5, math.sqrt(len(mine) / math.pi) * 1.9)
        y0, y1, x0, x1 = int(max(0, cy - 3 * rad)), int(min(RH, cy + 3 * rad + 1)), int(max(0, cx - 3 * rad)), int(min(RW, cx + 3 * rad + 1))
        gy, gx = np.mgrid[y0:y1, x0:x1]
        g = np.exp(-((gy - cy) ** 2 + (gx - cx) ** 2) / (rad * rad))
        red, green = col[0] > col[1] * 1.5, col[1] > col[0] * 1.15
        kind = 0.2 if red else 0.5 if green else 0.8            # how it behaves: red steady and rare, green slow, white and amber busy
        tile = lamps[y0:y1, x0:x1]
        better = g > tile[..., 0]
        tile[..., 0] = np.where(better, g, tile[..., 0])
        tile[..., 1] = np.where(better, rng.integers(0, 16) / 15.0, tile[..., 1])      # when it blinks: one of sixteen steps, so the picture's own noise cannot move it
        tile[..., 2] = np.where(better, kind, tile[..., 2])
        kept += 1
    facts["lamps"] = kept
    rows.append(("room.webp", save_webp(resize(room, (2400, 1350)), f"{OUT}/room.webp", q=76)))
    rows.append(("room-phone.webp", save_webp(resize(room, (1280, 720)), f"{OUT}/room-phone.webp", q=74)))
    rows.append(("lamps.webp", save_webp(resize(lamps, (1360, 765), Image.BILINEAR), f"{OUT}/lamps.webp", q=92)))
    debug(room[420:1000, 1100:1620], "door.png")
    debug(np.clip(room * 0.4 + lamps[..., :1], 0, 1)[380:1000, 560:2160], "lamps.png")

# =====================================================================================================================
# the scope unit: cut to its outline, colour grown past its edge
# =====================================================================================================================
SC = [150, 205, 2570, 1320]                                        # the cut, in the original's pixels
if want("hero"):
    sc = load_rgba(f"{GEN}/g1/scope.png")[SC[1]:SC[3], SC[0]:SC[2]]
    rgb, al = sc[..., :3], sc[..., 3]
    al = np.clip((al - 0.04) / 0.92, 0, 1)
    rgb = bleed(rgb, al, rounds=5)
    hero = np.dstack([rgb, al])
    HH, HW = hero.shape[:2]
    cx, cy, R = 1359.1 - SC[0], 764.9 - SC[1], 351.5
    facts["hero"] = dict(size=[HW, HH], glass=[round(cx / HW, 5), round(cy / HH, 5), round(R / HH, 5)], bezel=round(475 / HH, 4))
    rows.append(("hero.webp", save_webp(resize(hero, (2000, round(2000 * HH / HW))), f"{OUT}/hero.webp", q=84)))
    rows.append(("hero-phone.webp", save_webp(resize(hero, (1100, round(1100 * HH / HW))), f"{OUT}/hero-phone.webp", q=80)))

# =====================================================================================================================
# the console's own steel: a flat patch of the drive's panel, its light evened out, made to repeat
# =====================================================================================================================
if want("steel"):
    e1 = np.asarray(Image.open(f"{GEN}/e1/empty.jpg").convert("RGB"), dtype=np.float32) / 255.0
    # a clean square of the panel under the drive, its light evened out; laid mirrored, two by two, so it repeats without a seam
    src = e1[1020:1180, 960:1120]
    src = src / np.maximum(blur(src, 30.0), 1e-3) * src.reshape(-1, 3).mean(axis=0)
    src = src.reshape(-1, 3).mean(axis=0) + (src - src.reshape(-1, 3).mean(axis=0)) * 0.8
    t = np.concatenate([np.concatenate([src, src[:, ::-1]], axis=1), np.concatenate([src[::-1], src[::-1, ::-1]], axis=1)], axis=0)
    rows.append(("steel.webp", save_webp(resize(t, (256, 256)), f"{OUT}/steel.webp", q=86)))
    facts["steel"] = [round(float(v), 3) for v in t.reshape(-1, 3).mean(axis=0)]
    debug(np.tile(t, (2, 2, 1)), "steel.png")

# =====================================================================================================================
# the drive bay, the disk and the hand. All three pictures share one framing (2336x1752).
# =====================================================================================================================
BAY = [100, 110, 2000, 1752]                                       # what the bay shows of the empty drive
QUAD = [(680, 760), (1345, 600), (1730, 945), (1050, 1183)]         # the disk in the hand: far left, far right, near right, near left
HANDBOX = [1300, 760, 2336, 1752]
if want("drive"):
    e1 = np.asarray(Image.open(f"{GEN}/e1/empty.jpg").convert("RGB"), dtype=np.float32) / 255.0
    bay = e1[BAY[1]:BAY[3], BAY[0]:BAY[2]]
    bh_, bw_ = bay.shape[:2]
    small = np.asarray(resize(bay, (1000, round(1000 * bh_ / bw_))), dtype=np.float32)
    small = small / 255.0 if small.max() > 1.5 else small
    # A strip of embossed label tape on the panel over the drive: a tiny prop, so its words may be part of the picture.
    # Drawn flat at four times its size, then laid on the panel in the panel's own perspective (its lines fall to the right).
    K, TW, TH = 4, 372, 42
    tape = Image.new("RGBA", (TW * K, TH * K), (0, 0, 0, 0))
    d = ImageDraw.Draw(tape)
    d.rounded_rectangle([0, 0, TW * K - 1, TH * K - 1], radius=3 * K, fill=(27, 28, 31, 255))
    d.rectangle([2 * K, 3 * K, TW * K - 2 * K, 9 * K], fill=(52, 54, 58, 255))                      # the gloss along its upper edge
    font = ImageFont.truetype(FONT_B, 25 * K)
    words, x = "IT STILL WORKS", 15 * K
    for ch in words:                                                                                # letter by letter, as the wheel stamps them
        if ch != " ":
            jog = int(rng.integers(-1, 2)) * K // 2
            d.text((x + K, 6 * K + jog + K), ch, font=font, fill=(0, 0, 0, 255))
            d.text((x, 6 * K + jog), ch, font=font, fill=(206, 209, 203, 255))
        x += int(d.textlength(ch, font=font)) + 4 * K if ch != " " else 12 * K
    flat = np.asarray(tape.filter(ImageFilter.GaussianBlur(K * 0.6)).resize((TW, TH), Image.LANCZOS), dtype=np.float32) / 255.0
    O, ux, uy = np.array([104.0, 124.0]), np.array([0.988, -0.150]) * TW * 0.9, np.array([0.10, 1.0]) * TH * 0.9
    quad = [tuple(O), tuple(O + ux), tuple(O + ux + uy), tuple(O + uy)]
    Hl = homography(quad, [(0, 0), (TW, 0), (TW, TH), (0, TH)])
    yy, xx = np.mgrid[0:small.shape[0], 0:small.shape[1]].astype(np.float64)
    w_ = Hl[2, 0] * xx + Hl[2, 1] * yy + Hl[2, 2]
    lab = sample(flat, (Hl[0, 0] * xx + Hl[0, 1] * yy + Hl[0, 2]) / w_ - 0.5, (Hl[1, 0] * xx + Hl[1, 1] * yy + Hl[1, 2]) / w_ - 0.5)
    al = np.clip(lab[..., 3], 0, 1)
    shade = blur(np.roll(np.roll(al, 3, axis=0), 2, axis=1), 2.2)                                    # it stands a little off the paint
    small[..., :3] *= (1 - 0.42 * np.clip(shade - al, 0, 1))[..., None]
    grainy = lab[..., :3] * (0.92 + 0.16 * rng.random(al.shape)[..., None])
    small[..., :3] = small[..., :3] * (1 - al[..., None]) + grainy * al[..., None]
    rows.append(("drive.webp", save_webp(small, f"{OUT}/drive.webp", q=80)))
    facts["bay"] = dict(size=[bw_, bh_], slot=[-0.2360, 905.0], lamp=[1485, 587], origin=BAY[:2])

if want("disk"):
    e2 = load_rgba(f"{GEN}/e2/handdisk.png")
    N = 512
    Hm = homography([(0, 0), (1, 0), (1, 1), (0, 1)], QUAD)
    v, u = np.mgrid[0:N, 0:N].astype(np.float64)
    u, v = (u + 0.5) / N, (v + 0.5) / N
    w = Hm[2, 0] * u + Hm[2, 1] * v + Hm[2, 2]
    px, py = (Hm[0, 0] * u + Hm[0, 1] * v + Hm[0, 2]) / w, (Hm[1, 0] * u + Hm[1, 1] * v + Hm[1, 2]) / w
    flat = sample(e2, px, py).astype(np.float32)
    rgb, al = flat[..., :3], flat[..., 3]
    # what is skin: warm and lighter than the jacket. Everything it hides is filled from the other side of the disk.
    skin = (rgb[..., 0] - rgb[..., 2] > 0.075) & (rgb[..., 0] > 0.22) & (rgb[..., 1] > rgb[..., 0] * 0.52)
    skin = blur(skin.astype(np.float32), 5.0) > 0.12
    gone = skin | (al < 0.6)
    gone[:, :N // 2] &= False                                       # the hand only ever covers the right half
    yy, xx = np.mgrid[0:N, 0:N]
    gone |= (xx > 0.5 * N) & (yy > 0.62 * N)                        # and the photograph's own label goes with it
    ph, pw = int(0.20 * N), int(0.34 * N)                           # a plain piece of the jacket (its far left corner), laid mirrored over the gap
    plain = rgb[int(0.04 * N):int(0.04 * N) + ph, int(0.05 * N):int(0.05 * N) + pw]
    ty, tx = yy % (2 * ph), xx % (2 * pw)
    far = plain[np.where(ty < ph, ty, 2 * ph - 1 - ty), np.where(tx < pw, tx, 2 * pw - 1 - tx)]
    far = far * (rgb[int(0.75 * N):, :int(0.3 * N)].mean() / max(float(far.mean()), 1e-3))          # as bright as the near end of the jacket is
    soft = blur(gone.astype(np.float32), 6.0)[..., None]
    jacket = rgb * (1 - soft) + far * soft
    # On the photograph the head window lies between the hub and the hand. On a real disk it leads into the drive,
    # and the label is at the edge that is held. So the jacket is turned end for end and the label stays by the hand.
    jacket = jacket[::-1].copy()
    # the paper label: a clean one of our own, where the photograph has its own (the scene writes on it)
    LAB = [0.545, 0.705, 0.965, 0.925]                              # u0, v0, u1, v1 on the disk
    lx0, ly0, lx1, ly1 = [int(round(q * N)) for q in LAB]
    lab = Image.new("L", (N, N), 0)
    ImageDraw.Draw(lab).rounded_rectangle([lx0, ly0, lx1, ly1], radius=7, fill=255)
    inside = blur(np.asarray(lab, dtype=np.float32) / 255.0, 0.8)[..., None]
    grain = blur(rng.random((N, N)).astype(np.float32), 1.0)[..., None]
    paper = np.array([0.80, 0.78, 0.71], dtype=np.float32) * (0.90 + 0.2 * grain) * (0.9 + 0.1 * blur(rng.random((N, N)).astype(np.float32), 14.0)[..., None] * 2)
    edge = ((yy < ly0 + 11) | (yy > ly1 - 5) | (xx < lx0 + 5) | (xx > lx1 - 5))[..., None]
    paper = np.where(edge, np.array([0.66, 0.21, 0.18], dtype=np.float32) * (0.9 + 0.2 * grain), paper)
    for k in range(1, 4):                                           # faint ruled lines
        paper = np.where((np.abs(yy - (ly0 + 11 + k * (ly1 - ly0 - 16) / 4.0)) < 0.8)[..., None], paper * 0.86, paper)
    shade = 1 - 0.35 * np.clip(blur(np.asarray(lab, dtype=np.float32) / 255.0, 3.0) - np.asarray(lab, dtype=np.float32) / 255.0, 0, 1)[..., None] * 2
    jacket = jacket * shade
    jacket = jacket * (1 - inside) + paper * inside
    alpha = np.ones((N, N), dtype=np.float32)
    disk = np.dstack([jacket, alpha])
    rows.append(("disk.webp", save_webp(disk[..., :3], f"{OUT}/disk.webp", q=84)))
    facts["disk"] = dict(quad=QUAD, label=LAB)
    debug(disk[..., :3], "disk.png")
    debug(np.dstack([gone.astype(np.float32)] * 3), "disk-gone.png")

if want("hand"):
    # One hand does it all: the edit of the hand that has let go is whole and clean. It is drawn under the disk, and its
    # thumb once more over the disk, so the disk sits between thumb and fingers as it does in the key picture.
    im = load_rgba(f"{GEN}/e3/thumb.png")
    H2, W2 = im.shape[:2]
    # a sliver the edit left above the knuckles is taken off
    spike = poly_mask((W2, H2), [(1600, 840), (1810, 840), (1810, 892), (1788, 893), (1764, 903), (1742, 921), (1730, 940), (1724, 957), (1700, 943), (1660, 930), (1620, 924), (1600, 922)], 1.2)
    rgb, al = im[..., :3], im[..., 3] * (1 - spike)
    THUMB = [(1470, 950), (1484, 916), (1510, 898), (1560, 898), (1610, 912), (1660, 928), (1705, 948), (1740, 972), (1790, 998), (1850, 1040), (1850, 1120),
             (1770, 1094), (1700, 1069), (1640, 1047), (1590, 1031), (1540, 1014), (1500, 996), (1480, 976)]
    thumb = poly_mask((W2, H2), THUMB, 1.6)
    x0, y0, x1, y1 = HANDBOX
    rgb, al, thumb = rgb[y0:y1, x0:x1], al[y0:y1, x0:x1], thumb[y0:y1, x0:x1]
    # the sleeve runs out of the picture at the right and the foot: carried on along the arm, so the hand can come forward
    pad = 420
    hh, ww = al.shape
    gy, gx = np.mgrid[0:hh + pad, 0:ww + pad].astype(np.float32)
    over = np.maximum(np.maximum(gx - (ww - 3), 0) / 0.80, np.maximum(gy - (hh - 3), 0) / 0.60)   # how far back along the arm (down and right) the picture's edge lies
    sx, sy = np.clip(gx - over * 0.80, 0, ww - 1), np.clip(gy - over * 0.60, 0, hh - 1)
    big = sample(np.dstack([rgb, al, thumb]), sx, sy)
    cloth = 0.92 + 0.16 * blur(rng.random(big.shape[:2]).astype(np.float32), 1.6)[..., None] * 2 * 0.5
    big[..., :3] = np.where((over > 0)[..., None], blur(big[..., :3], 2.0) * cloth, big[..., :3])      # the carried-on cloth: no streaks
    rgbb = bleed(big[..., :3], big[..., 3], rounds=4)
    whole, top = np.dstack([rgbb, big[..., 3]]), np.dstack([rgbb, big[..., 3] * big[..., 4]])
    debug(rgbb * big[..., 3:4] + 0.35 * (1 - big[..., 3:4]), "hand.png")
    debug(rgbb * top[..., 3:4] + 0.35 * (1 - top[..., 3:4]), "hand-thumb.png")
    both = np.concatenate([whole, top], axis=1)
    bh2, bw2 = both.shape[:2]
    rows.append(("hand.webp", save_webp(resize(both, (1456, round(1456 * bh2 / bw2))), f"{OUT}/hand.webp", q=82)))
    facts["hand"] = dict(box=HANDBOX, pad=pad, size=[bw2 // 2, bh2])

# ---- the words on the disks: a marker hand on paper, one strip for each kind of errand
if want("labels"):
    names = ["MISC", "MAIL", "SCHEDULE", "CALLS", "WEATHER", "FILES", "WEB", "TODAY"]
    LW, LH = 384, 96
    sheet = Image.new("L", (LW, LH * len(names)), 0)
    d = ImageDraw.Draw(sheet)
    for i, word in enumerate(names):
        # the word stands in the outer half of the label, the half that shows when the drive lets the disk out an inch;
        # above it a line of the small scribble nobody can read
        size = 54
        f = ImageFont.truetype(FONT_M, size)
        while d.textlength(word, font=f) > LW - 36:
            size -= 3
            f = ImageFont.truetype(FONT_M, size)
        tile = Image.new("L", (LW, LH), 0)
        t = ImageDraw.Draw(tile)
        x = (LW - t.textlength(word, font=f)) / 2
        for j, ch in enumerate(word):
            t.text((x, LH - size - 14 + ((j * 5 + i) % 4 - 1.5) * 1.2), ch, font=f, fill=255)
            x += t.textlength(ch, font=f)
        sx = 26 + (i * 53) % 60
        pts = [(sx + k * 7, 17 + 5 * math.sin(k * 1.9 + i) * (1 if (k + i) % 5 else 0.2)) for k in range(int(12 + (i * 7) % 12))]
        t.line(pts, fill=150, width=3)
        tile = tile.rotate(((i * 37) % 5 - 2) * 0.8, resample=Image.BICUBIC)
        sheet.paste(tile, (0, i * LH))
    ink = np.asarray(sheet, dtype=np.float32) / 255.0
    ink = np.clip(blur(ink, 0.8) * 1.25, 0, 1) * (0.82 + 0.18 * blur(rng.random(ink.shape).astype(np.float32), 1.5) * 2)
    rows.append(("labels.webp", save_webp(np.dstack([ink] * 3), f"{OUT}/labels.webp", q=80)))
    facts["labels"] = names

print("\nweights")
report(rows)
print("\nfacts for scene.mjs")
for k, v in facts.items():
    print(f"  {k}: {v}")
