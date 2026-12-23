#!/usr/bin/env node
/* Build one frame of a place without a browser and write it as JSON for scripts/stage/render.py.
   The same core.mjs and scene.mjs the page uses decide every draw; only the layout comes from a
   file (measured in a real browser by the check, or a rough guess from layouts.mjs).

     node scripts/stage/frame.mjs --place throne --size 1440x900 --phase idle --t 8 --out /tmp/f.json
     options: --layout file.json  --scale 1  --tier desk|phone  --pointer 0.7,0.3  --phrase "words"
              --drawer left|right|none  --messages 0|1
              --signals disk=weather@0.2,done@2   what the page tells the place while the asked state runs: kind=value@seconds
     for stills (scripts/stage/stills.py uses these):
              --hero 440          her whole picture alone, 440 px wide; the view becomes her picture
              --only plate|hero   keep only those draws of the scene: a draw belongs to its `layer` if the scene gave it one, else to its program
              --still             the layout for the still of the place with nobody in the room: the scene's own stillLayout(w, h) if it
                                  has one (then only its "plate" layer is drawn), else an empty page
              --clear r,g,b       what is behind them
              --grade plain|flat  plain: the place's colours without vignette and grain; flat: no grade at all */
import fs from "node:fs";
import path from "node:path";
import { createCore } from "../../assets/ember/stage/core.mjs";
import { SHADERS, GLSL } from "../../assets/ember/stage/shaders.mjs";
import { roughLayout } from "./layouts.mjs";

const arg = (name, fallback) => { const i = process.argv.indexOf("--" + name); return i < 0 ? fallback : process.argv[i + 1]; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const place = arg("place", "throne"), scale = +arg("scale", 1);
let [w, h] = arg("size", "1440x900").split("x").map(Number), shape = null;
const phase = arg("phase", "idle"), T = +arg("t", 8), heroW = +arg("hero", 0), still = process.argv.includes("--still");
let only = arg("only", "");
const dir = path.join(root, "assets/ember/stage/places", place);
const scene = { ...(await import(path.join(dir, "scene.mjs"))).default };
if (typeof scene.shaders === "function") scene.shaders = scene.shaders(GLSL);
const grade = arg("grade", "");
if (grade === "plain") scene.grade = { ...scene.grade, vignette: 0, grain: 0 };
if (grade === "flat") scene.grade = { exposure: 1, contrast: 1, saturation: 1, bloom: 0, vignette: 0, grain: 0, lift: [0, 0, 0], gain: [1, 1, 1] };

let layout;
if (heroW) {
  // Find the box that makes heroRect() fill the view exactly: heroRect is a scale and a shift of its box.
  const rect = (b) => scene.heroRect({ x: b[0], y: b[1], w: b[2], h: b[3] }, "wide");
  let box = [0, 0, heroW, heroW * 1.3];
  for (let i = 0; i < 8; i++) { const k = heroW / rect(box)[2]; box = [0, 0, box[2] * k, box[3] * k]; const q = rect(box); box = [-q[0], -q[1], box[2], box[3]]; }
  const r = rect(box);
  if (Math.abs(r[0]) > 0.5 || Math.abs(r[1]) > 0.5 || Math.abs(r[2] - heroW) > 0.5) throw new Error(`could not fit her picture: ${r}`);
  w = Math.round(r[2]); h = Math.round(r[3]); shape = "wide";
  layout = { view: [w, h], boxes: { ember: box }, parts: [] };
} else if (still) {
  layout = scene.stillLayout ? scene.stillLayout(w, h) : { view: [w, h], boxes: {}, parts: [] };
  if (scene.stillLayout) only = only || "plate";
} else {
  const layoutFile = arg("layout", "");
  layout = layoutFile ? JSON.parse(fs.readFileSync(layoutFile, "utf8")) : roughLayout(place, w, h, { drawer: arg("drawer", "none"), messages: +arg("messages", 0), scene });
}
const tier = arg("tier", !heroW && Math.min(w, h) < 520 ? "phone" : "desk");

const core = createCore(scene, { tier, seed: 11 });
core.setView(w, h, scale, shape);
core.setLayout(layout);
const ptr = heroW ? [0.5, 0.5] : arg("pointer", "").split(",").map(Number);      // a still looks straight ahead
if (ptr.length === 2) core.pointer(ptr[0] * w, ptr[1] * h, false);
// let everything settle in the resting state, then switch to the asked one and run a little longer
core.setPhase("idle");
for (let i = 0; i < 90; i++) { if (ptr.length === 2) core.pointer(ptr[0] * w, ptr[1] * h, false); core.step(1 / 30); }
core.setPhase(phase);
if (phase === "speaking") core.signal("phrase", arg("phrase", "Your next thing is the staff meeting at eight, in one hour and thirty five minutes."));
const steps = Math.round(T * 30);
// a place's own signals (see its scene.signal), each given once at its time
const told = arg("signals", "").split(",").filter(Boolean).map((one) => { const [what, at] = one.split("@"), [kind, value = "1"] = what.split("="); return { kind, value: /^-?[\d.]+$/.test(value) ? +value : value, at: +at || 0 }; });
for (let i = 0; i < steps; i++) {
  for (const one of told) if (!one.sent && i / 30 >= one.at) { one.sent = true; core.signal(one.kind, one.value); }
  if (phase === "listening" && i % 9 === 0) core.signal("heard", 1);
  if (phase === "thinking" && i % 5 === 0) core.signal("delta", 12);
  if (ptr.length === 2) core.pointer(ptr[0] * w, ptr[1] * h, false);
  core.step(1 / 30);
}
for (let i = 0; i < 12 && core.blinking(); i++) core.step(1 / 30);      // never a picture of a blink
// A scene may rewrite its grade as it runs (The Engine Room lights its states itself), so the asked grade is put back for the picture.
// Without this her still was cut out of a picture that still had its vignette, and its clear background came out a dark haze.
if (grade === "plain") Object.assign(scene.grade, { vignette: 0, grain: 0 });
if (grade === "flat") Object.assign(scene.grade, { exposure: 1, contrast: 1, saturation: 1, bloom: 0, vignette: 0, grain: 0, lift: [0, 0, 0], gain: [1, 1, 1] });
const frame = core.frame();
const textures = {};
for (const [name, t] of Object.entries(scene.textures || {})) textures[name] = { file: path.join(dir, tier === "phone" && t.phone ? t.phone : t.src), premul: Boolean(t.premul), mips: Boolean(t.mips), repeat: Boolean(t.repeat) };
const shaders = { ...SHADERS, ...(scene.shaders || {}) };
let items = frame.items.map((it) => {
  const mesh = it.mesh && it.mesh.dyn ? { attrs: it.mesh.attrs, count: it.mesh.count, b64: Buffer.from(it.mesh.dyn.buffer, it.mesh.dyn.byteOffset, it.mesh.dyn.byteLength).toString("base64") } : it.mesh;
  return { ...it, mesh };
});
if (only) {
  items = items.filter((it) => (it.layer || it.prog) === only || it.target !== "scene");
  if (!items.length || items[0].target !== "scene") throw new Error(`nothing drawn by "${only}"`);
  items[0] = { ...items[0], clear: [...arg("clear", "0,0,0").split(",").map(Number), 0] };
}
const out = arg("out", "/tmp/stage-frame.json");
fs.writeFileSync(out, JSON.stringify({ place, view: { w, h, scale }, targets: core.targets(), shaders, textures, items, layout, glass: frame.glass, dom: frame.dom, css: core.cssVars(), mats: Object.fromEntries(core.partIds().filter((id) => core.part(id).tilt).map((id) => [id, core.partMatrix(id)])), parts: core.partIds().map((id) => { const q = core.part(id); return { id, x: q.x, y: q.y, w: q.w, h: q.h }; }) }));
console.log(`${place} ${w}x${h} ${phase}: ${items.length} draws -> ${out}`);
