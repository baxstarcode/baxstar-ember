#!/usr/bin/env python3
"""Run a frame written by frame.mjs in a headless renderer and save a picture.

  python3 scripts/stage/render.py /tmp/f.json out.png [--labels]
  python3 scripts/stage/render.py --seq <folder of frames from clip.mjs> <folder for the pictures> [--labels]

Needs moderngl with an EGL (Mesa llvmpipe is enough), Pillow and numpy:
  apt-get install libegl1 libgles2 libgl1-mesa-dri ; pip install moderngl
It does the same draws, in the same order, with the same programs as engine.mjs does in a browser.
--labels also writes the sample words of the layout on top, so the page can be judged as a whole.
"""
import base64
import json
import os
import sys

import numpy as np

os.environ.setdefault("EGL_PLATFORM", "surfaceless")
import moderngl  # noqa: E402
from PIL import Image, ImageDraw, ImageFont  # noqa: E402

SEQ = "--seq" in sys.argv
if SEQ:
    seq_in, seq_out = sys.argv[sys.argv.index("--seq") + 1], sys.argv[sys.argv.index("--seq") + 2]
    names = sorted(n for n in os.listdir(seq_in) if n.endswith(".json"))
    frame = json.load(open(os.path.join(seq_in, names[0])))
else:
    frame = json.load(open(sys.argv[1]))
    out = sys.argv[2]
shaders = frame["shaders"]
ctx = moderngl.create_standalone_context(backend="egl", require=330)
view = frame["view"]

# ---- textures
tex = {}
for name, t in frame["textures"].items():
    im = Image.open(t["file"])
    a = np.asarray(im.convert("RGBA"), dtype=np.float32) / 255.0
    if t.get("premul"):
        a[..., :3] *= a[..., 3:4]
    data = np.clip(a * 255.0 + 0.5, 0, 255).astype(np.uint8)
    x = ctx.texture((data.shape[1], data.shape[0]), 4, data.tobytes())
    if t.get("mips"):
        x.build_mipmaps()
        x.filter = (moderngl.LINEAR_MIPMAP_LINEAR, moderngl.LINEAR)
    else:
        x.filter = (moderngl.LINEAR, moderngl.LINEAR)
    x.repeat_x = x.repeat_y = bool(t.get("repeat"))
    tex[name] = x

# ---- render targets
targets = {}
for t in frame["targets"]:
    c = ctx.texture((t["w"], t["h"]), 4, dtype="f2")
    c.filter = (moderngl.LINEAR, moderngl.LINEAR)
    c.repeat_x = c.repeat_y = False
    d = ctx.depth_renderbuffer((t["w"], t["h"])) if t.get("depth") else None
    targets[t["name"]] = (ctx.framebuffer([c], d), c)
sw, sh = frame["targets"][0]["w"], frame["targets"][0]["h"]
screen_tex = ctx.texture((sw, sh), 4)
targets["screen"] = (ctx.framebuffer([screen_tex]), screen_tex)

# ---- programs and meshes
programs, meshes = {}, {}


def program(name):
    if name not in programs:
        s = shaders[name]
        programs[name] = ctx.program(vertex_shader=s["vs"], fragment_shader=s["fs"])
    return programs[name]


def vao_for(prog, mesh):
    if mesh == "quad":
        key = ("quad", id(prog))
        if key not in meshes:
            vbo = ctx.buffer(np.array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1], dtype="f4").tobytes())
            meshes[key] = (ctx.vertex_array(prog, [(vbo, "2f", "aPos")]), moderngl.TRIANGLES, 6)
        return meshes[key]
    if "grid" in mesh:
        nx, ny = mesh["grid"]
        key = ("grid", nx, ny, id(prog))
        if key not in meshes:
            u, v = np.meshgrid(np.linspace(0, 1, nx + 1), np.linspace(0, 1, ny + 1))
            verts = np.stack([u, v], axis=-1).astype("f4").reshape(-1, 2)
            i = np.arange(nx * ny).reshape(ny, nx)
            a = (i + i // nx).ravel()                # vertex index of each cell's top-left corner
            b, c, d = a + 1, a + nx + 1, a + nx + 2
            idx = np.stack([a, b, c, c, b, d], axis=-1).astype("i4").ravel()
            meshes[key] = (ctx.vertex_array(prog, [(ctx.buffer(verts.tobytes()), "2f", "aUV")], ctx.buffer(idx.tobytes())), moderngl.TRIANGLES, len(idx))
        return meshes[key]
    data = base64.b64decode(mesh["b64"])
    fmt, names = [], []
    for n, size in mesh["attrs"]:
        if n in prog:
            fmt.append(f"{size}f"); names.append(n)
        else:
            fmt.append(f"{size * 4}x")
    return (ctx.vertex_array(prog, [(ctx.buffer(data), " ".join(fmt), *names)]), moderngl.TRIANGLES, mesh["count"])


def set_uniform(prog, name, value):
    if name not in prog:
        return
    u = prog[name]
    u.write(np.array(value, dtype="f4").tobytes())


def draw(frame, out):
    for it in frame["items"]:
        prog = program(it["prog"])
        fbo, _ = targets[it["target"]]
        fbo.use()
        ctx.viewport = (0, 0, fbo.width, fbo.height)
        alpha = it["target"] != "scene" or it.get("mask") is True      # in the scene picture only furniture writes the fourth channel
        if it.get("clear"):
            fbo.color_mask = (True, True, True, True)
            fbo.use()
            fbo.clear(*it["clear"])
        blend = it.get("blend", "none")
        if blend == "none":
            ctx.disable(moderngl.BLEND)
        else:
            ctx.enable(moderngl.BLEND)
            ctx.blend_func = (moderngl.ONE, moderngl.ONE_MINUS_SRC_ALPHA) if blend == "premul" else (moderngl.ONE, moderngl.ONE)
        depth = it.get("depth", 0)
        if depth:
            if depth == 2:                       # a fresh depth buffer for this draw, colour untouched
                fbo.color_mask = (False, False, False, False)
                fbo.use()
                fbo.clear(depth=1.0)
            ctx.enable(moderngl.DEPTH_TEST)
            ctx.depth_func = "<"
        else:
            ctx.disable(moderngl.DEPTH_TEST)
        fbo.color_mask = (True, True, True, alpha)
        fbo.use()
        unit = 0
        for sampler, ref in (it.get("tex") or {}).items():
            if sampler not in prog:
                continue
            t = targets[ref[1:]][1] if ref.startswith("@") else tex[ref]
            t.use(unit)
            prog[sampler].value = unit
            unit += 1
        for name, value in (it.get("u") or {}).items():
            set_uniform(prog, name, value)
        vao, mode, count = vao_for(prog, it["mesh"])
        vao.render(mode, vertices=count)

    img = np.frombuffer(targets["screen"][0].read(components=3), dtype=np.uint8).reshape(sh, sw, 3)[::-1]
    im = Image.fromarray(img)

    if "--labels" in sys.argv:
        s = view["scale"]
        d = ImageDraw.Draw(im, "RGBA")
        gx, gy = frame.get("glass", [0, 0])
        fonts = {}

        def font(size, kind):
            key = (round(size), kind)
            if key not in fonts:
                for path in ({"b": "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf", "d": "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"}.get(kind, "/usr/share/fonts/opentype/inter/Inter-Regular.otf"), "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
                    try:
                        fonts[key] = ImageFont.truetype(path, max(6, round(size)))
                        break
                    except OSError:
                        continue
            return fonts[key]

        mats, where = frame.get("mats") or {}, {p["id"]: p for p in frame.get("parts") or frame["layout"].get("parts", [])}
        for lab in frame["layout"].get("labels", []):
            col = tuple(lab.get("color", [243, 233, 216])) + (int(255 * lab.get("a", 1)),)
            M, part = mats.get(lab.get("part")), where.get(lab.get("part"))
            if M is None or part is None:
                d.text(((lab["x"] + gx) * s, (lab["y"] + gy) * s), lab["text"], font=font(lab.get("size", 16) * s, lab.get("font", "")), fill=col, anchor=lab.get("anchor", "la"))
                continue
            # words on a piece that stands at an angle: drawn flat at twice the size, then set into the piece's own plane
            k = 2 * s
            f2 = font(lab.get("size", 16) * k, lab.get("font", ""))
            l, t, r, b = f2.getbbox(lab["text"], anchor=lab.get("anchor", "la"))
            tile = Image.new("RGBA", (r - l + 8, b - t + 8), (0, 0, 0, 0))
            ImageDraw.Draw(tile).text((4 - l, 4 - t), lab["text"], font=f2, fill=col, anchor=lab.get("anchor", "la"))
            x0, y0 = lab["x"] - part["x"] + (l - 4) / k, lab["y"] - part["y"] + (t - 4) / k
            quad = []
            for cx, cy in ((x0, y0), (x0 + tile.width / k, y0), (x0 + tile.width / k, y0 + tile.height / k), (x0, y0 + tile.height / k)):
                w = M[3] * cx + M[7] * cy + M[15]
                quad.append(((M[0] * cx + M[4] * cy + M[12]) / w * s, (M[1] * cx + M[5] * cy + M[13]) / w * s))
            bx, by = int(min(q[0] for q in quad)) - 1, int(min(q[1] for q in quad)) - 1
            bw, bh = int(max(q[0] for q in quad)) + 2 - bx, int(max(q[1] for q in quad)) + 2 - by
            src = ((0, 0), (tile.width, 0), (tile.width, tile.height), (0, tile.height))
            A, B = [], []
            for (qx, qy), (sx, sy) in zip(quad, src):       # the picture's point (qx, qy) shows the tile's point (sx, sy)
                X, Y = qx - bx, qy - by
                A.append([X, Y, 1, 0, 0, 0, -sx * X, -sx * Y]); B.append(sx)
                A.append([0, 0, 0, X, Y, 1, -sy * X, -sy * Y]); B.append(sy)
            co = np.linalg.solve(np.array(A, dtype=np.float64), np.array(B, dtype=np.float64))
            warped = tile.transform((bw, bh), Image.PERSPECTIVE, tuple(co), Image.BICUBIC)
            im.paste(warped, (bx, by), warped)
    im.save(out)
    return im.size


if SEQ:
    os.makedirs(seq_out, exist_ok=True)
    for n in names:
        fr = frame if n == names[0] else json.load(open(os.path.join(seq_in, n)))
        size = draw(fr, os.path.join(seq_out, n[:-5] + ".png"))
    print(len(names), "pictures in", seq_out, size)
else:
    print(out, draw(frame, out))
