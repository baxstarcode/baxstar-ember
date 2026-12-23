#!/usr/bin/env node
/* Build the frames of a short moving picture of a place without a browser: the same core and scene as the page,
   stepped at a steady rate through a script of her states. render.py --seq draws them; ffmpeg joins them.

     node scripts/stage/clip.mjs --place engine --size 1440x900 --layout layout.json --out /tmp/clip
          [--fps 24] [--script idle:3,thinking:2.5,speaking:2.5] [--phrase "words she says"] [--scale 1] [--tier desk|phone]
          [--layouts thinking=asked.json,speaking=answer.json]      the page as it stands in a later state (the window grown for a conversation)
          [--signals disk=weather@3.2,done@8]                       what the page tells the place (its scene.signal): kind=value@seconds from the start
          [--layout-at 3=asked.json,5.5=answer.json]                the page as it stands from a moment on, whatever the state
     python3 scripts/stage/render.py --seq /tmp/clip /tmp/clip
     ffmpeg -y -framerate 24 -i /tmp/clip/f-%04d.png -c:v libx264 -pix_fmt yuv420p -crf 18 out.mp4

   Nobody holds the pointer, so the view drifts by itself as it does on the page. While she thinks, text "arrives"
   five times a second; when she starts to speak she is given the phrase, and again when it has run out. */
import fs from "node:fs";
import path from "node:path";
import { createCore, speechBeats } from "../../assets/ember/stage/core.mjs";
import { SHADERS, GLSL } from "../../assets/ember/stage/shaders.mjs";
import { roughLayout } from "./layouts.mjs";

const arg = (name, fallback) => { const i = process.argv.indexOf("--" + name); return i < 0 ? fallback : process.argv[i + 1]; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const place = arg("place", "throne"), scale = +arg("scale", 1), fps = +arg("fps", 24), out = arg("out", "/tmp/stage-clip");
const [w, h] = arg("size", "1440x900").split("x").map(Number);
const script = arg("script", "idle:3,thinking:2.5,speaking:2.5").split(",").map((s) => { const [phase, sec] = s.split(":"); return { phase, sec: +sec }; });
const phrase = arg("phrase", "Your next thing is the staff meeting at eight, in one hour and thirty five minutes. Two people are waiting on you.");
const dir = path.join(root, "assets/ember/stage/places", place);
const scene = { ...(await import(path.join(dir, "scene.mjs"))).default };
if (typeof scene.shaders === "function") scene.shaders = scene.shaders(GLSL);
const layoutFile = arg("layout", "");
const layout = layoutFile ? JSON.parse(fs.readFileSync(layoutFile, "utf8")) : roughLayout(place, w, h, { scene });
const tier = arg("tier", Math.min(w, h) < 520 ? "phone" : "desk");
const later = Object.fromEntries(arg("layouts", "").split(",").filter(Boolean).map((s) => { const [phase, file] = s.split("="); return [phase, JSON.parse(fs.readFileSync(file, "utf8"))]; }));
const core = createCore(scene, { tier, seed: 11 });
core.setView(w, h, scale); core.setLayout(layout); core.pointerGone();
for (let i = 0; i < 4 * 30; i++) core.step(1 / 30);          // the room has been running for a while before the picture starts
const textures = {};
for (const [name, t] of Object.entries(scene.textures || {})) textures[name] = { file: path.join(dir, tier === "phone" && t.phone ? t.phone : t.src), premul: Boolean(t.premul), mips: Boolean(t.mips), repeat: Boolean(t.repeat) };
const shaders = { ...SHADERS, ...(scene.shaders || {}) };
fs.mkdirSync(out, { recursive: true });
const told = arg("signals", "").split(",").filter(Boolean).map((one) => { const [what, at] = one.split("@"), [kind, value = "1"] = what.split("="); return { kind, value: /^-?[\d.]+$/.test(value) ? +value : value, at: +at || 0 }; });
const moves = arg("layout-at", "").split(",").filter(Boolean).map((one) => { const [at, file] = one.split("="); return { at: +at, layout: JSON.parse(fs.readFileSync(file, "utf8")) }; });
let n = 0, now = layout;
for (const { phase, sec } of script) {
  if (later[phase]) { now = later[phase]; core.setLayout(now); }      // the page has changed: its boxes glide there as they do in the browser
  core.setPhase(phase);
  let said = -1e9; const length = speechBeats(phrase).end;
  for (let i = 0; i < Math.round(sec * fps); i++) {
    const t = i / fps;
    for (const one of told) if (!one.sent && n / fps >= one.at) { one.sent = true; core.signal(one.kind, one.value); }
    for (const one of moves) if (!one.done && n / fps >= one.at) { one.done = true; now = one.layout; core.setLayout(now); }
    if (phase === "thinking" && i % Math.max(1, Math.round(fps / 5)) === 0) core.signal("delta", 12);
    if (phase === "listening" && i % Math.max(1, Math.round(fps / 3)) === 0) core.signal("heard", 1);
    if (phase === "speaking" && t - said > length + 0.5) { core.signal("phrase", phrase); said = t; }
    core.step(1 / fps);
    const frame = core.frame();
    const items = frame.items.map((it) => (it.mesh && it.mesh.dyn ? { ...it, mesh: { attrs: it.mesh.attrs, count: it.mesh.count, b64: Buffer.from(it.mesh.dyn.buffer, it.mesh.dyn.byteOffset, it.mesh.dyn.byteLength).toString("base64") } } : it));
    n++;
    fs.writeFileSync(path.join(out, `f-${String(n).padStart(4, "0")}.json`), JSON.stringify({ place, view: { w, h, scale }, glass: frame.glass, targets: core.targets(), shaders: n === 1 ? shaders : undefined, textures, items, layout: n === 1 ? layout : { labels: now.labels || [] }, glass: frame.glass, phase, mats: Object.fromEntries(core.partIds().filter((id) => core.part(id).tilt).map((id) => [id, core.partMatrix(id)])), parts: core.partIds().map((id) => { const q = core.part(id); return { id, x: q.x, y: q.y, w: q.w, h: q.h }; }) }));
  }
}
console.log(`${place} ${w}x${h}: ${n} frames at ${fps} a second -> ${out}`);
