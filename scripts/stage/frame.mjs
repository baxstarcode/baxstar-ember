#!/usr/bin/env node
/* Build one frame of a place without a browser and write it as JSON for scripts/stage/render.py.
   The same core.mjs and scene.mjs the page uses decide every draw; only the layout comes from a
   file (measured in a real browser by the check, or a rough guess from layouts.mjs).

     node scripts/stage/frame.mjs --place throne --size 1440x900 --phase idle --t 8 --out /tmp/f.json
     options: --layout file.json  --scale 1  --tier desk|phone  --pointer 0.7,0.3  --phrase "words"
              --drawer left|right|none  --messages 0|1                                            */
import fs from "node:fs";
import path from "node:path";
import { createCore } from "../../assets/ember/stage/core.mjs";
import { SHADERS, GLSL } from "../../assets/ember/stage/shaders.mjs";
import { roughLayout } from "./layouts.mjs";

const arg = (name, fallback) => { const i = process.argv.indexOf("--" + name); return i < 0 ? fallback : process.argv[i + 1]; };
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const place = arg("place", "throne"), [w, h] = arg("size", "1440x900").split("x").map(Number), scale = +arg("scale", 1);
const tier = arg("tier", Math.min(w, h) < 520 ? "phone" : "desk"), phase = arg("phase", "idle"), T = +arg("t", 8);
const dir = path.join(root, "assets/ember/stage/places", place);
const scene = { ...(await import(path.join(dir, "scene.mjs"))).default };
if (typeof scene.shaders === "function") scene.shaders = scene.shaders(GLSL);
const layoutFile = arg("layout", "");
const layout = layoutFile ? JSON.parse(fs.readFileSync(layoutFile, "utf8")) : roughLayout(place, w, h, { drawer: arg("drawer", "none"), messages: +arg("messages", 0), scene });

const core = createCore(scene, { tier, seed: 11 });
core.setView(w, h, scale);
core.setLayout(layout);
const ptr = arg("pointer", "").split(",").map(Number);
if (ptr.length === 2) core.pointer(ptr[0] * w, ptr[1] * h, false);
// let everything settle in the resting state, then switch to the asked one and run a little longer
core.setPhase("idle");
for (let i = 0; i < 90; i++) core.step(1 / 30);
core.setPhase(phase);
if (phase === "speaking") core.signal("phrase", arg("phrase", "Your next thing is the staff meeting at eight, in one hour and thirty five minutes."));
const steps = Math.round(T * 30);
for (let i = 0; i < steps; i++) {
  if (phase === "listening" && i % 9 === 0) core.signal("heard", 1);
  if (phase === "thinking" && i % 5 === 0) core.signal("delta", 12);
  if (ptr.length === 2) core.pointer(ptr[0] * w, ptr[1] * h, false);
  core.step(1 / 30);
}
const frame = core.frame();
const textures = {};
for (const [name, t] of Object.entries(scene.textures || {})) textures[name] = { file: path.join(dir, tier === "phone" && t.phone ? t.phone : t.src), premul: Boolean(t.premul), mips: Boolean(t.mips), repeat: Boolean(t.repeat) };
const shaders = { ...SHADERS, ...(scene.shaders || {}) };
const items = frame.items.map((it) => {
  const mesh = it.mesh && it.mesh.dyn ? { attrs: it.mesh.attrs, count: it.mesh.count, b64: Buffer.from(it.mesh.dyn.buffer, it.mesh.dyn.byteOffset, it.mesh.dyn.byteLength).toString("base64") } : it.mesh;
  return { ...it, mesh };
});
const out = arg("out", "/tmp/stage-frame.json");
fs.writeFileSync(out, JSON.stringify({ place, view: { w, h, scale }, targets: core.targets(), shaders, textures, items, layout, glass: frame.glass, dom: frame.dom, css: core.cssVars() }));
console.log(`${place} ${w}x${h} ${phase}: ${items.length} draws -> ${out}`);
