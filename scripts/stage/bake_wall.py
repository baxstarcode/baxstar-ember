"""The two plates of the Map Room's wall: a framed sheet and a brass plaque, cut to stretch as nine pieces.

    python3 scripts/stage/bake_wall.py <frame.png> <plaque.png> assets/ember/stage/places/maps

The originals are blank on purpose: every word and every picture on the wall is the owner's own board data."""
import sys
from PIL import Image, ImageChops, ImageFilter

frame, plaque, out = sys.argv[1:4]


def cut(path):
    im = Image.open(path).convert("RGBA")
    return im.crop(im.getchannel("A").point(lambda a: 255 if a > 140 else 0).getbbox())


def ring(im, edge, inner, size):
    """Keep the outer `edge` pixels, and draw what lies inside `inner` (left, top) out to meet it: less mat, less bare wood."""
    w, h = im.size
    core = im.crop((inner[0], inner[1], w - inner[0], h - inner[1])).resize((w - 2 * edge, h - 2 * edge), Image.LANCZOS)
    im.paste(core, (edge, edge))
    return im.resize((size, round(size * h / w)), Image.LANCZOS)


def even(im, box, level):
    """Words are engraved across the whole plate, so its dark end is lifted toward `level`: the sheen stays, the murk goes."""
    part = im.crop(box).convert("RGB")
    soft = part.convert("L").filter(ImageFilter.GaussianBlur(70))
    gain = soft.point(lambda v: min(255, round(128 * (level / max(v, 1)) ** 0.75)))
    lifted = Image.merge("RGB", [ImageChops.multiply(c, gain).point(lambda v: min(255, v * 2)) for c in part.split()])
    mask = Image.new("L", part.size, 0)
    mask.paste(255, (12, 12, part.width - 12, part.height - 12))
    im.paste(lifted, box[:2], mask.filter(ImageFilter.GaussianBlur(6)))
    return im


# How far in the corners reach, for border-image-slice: frame 11.4 % of the width, plaque 14 %.
for name, path, edge, inner in (("frame", frame, 168, (258, 258)), ("plaque", plaque, 70, (160, 172))):
    plate = ring(cut(path), edge, inner, 600)
    if name == "plaque":
        plate = even(plate, (46, 46, plate.width - 46, plate.height - 46), 178)
    plate.save(f"{out}/wall-{name}.webp", quality=82, method=6, alpha_quality=90)
    print(name, plate.size)
