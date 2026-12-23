#!/usr/bin/env node
/* Compile every stage shader with the Khronos reference compiler (glslangValidator), so a
   typo is caught here and not three minutes later in a browser. Scene files may add programs.
     node scripts/stage/check-shaders.mjs [place ...]                                         */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { SHADERS, GLSL } from "../../assets/ember/stage/shaders.mjs";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const all = { ...SHADERS };
for (const place of process.argv.slice(2)) {
  const scene = { ...(await import(path.join(root, "assets/ember/stage/places", place, "scene.mjs"))).default };
  if (typeof scene.shaders === "function") scene.shaders = scene.shaders(GLSL);
  for (const [k, v] of Object.entries(scene.shaders || {})) all[`${place}:${k}`] = v;
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "stage-glsl-"));
let bad = 0;
for (const [name, { vs, fs: frag }] of Object.entries(all)) {
  for (const [ext, src] of [["vert", vs], ["frag", frag]]) {
    const file = path.join(tmp, `${name.replace(/\W/g, "_")}.${ext}`);
    fs.writeFileSync(file, src);
    const r = spawnSync("glslangValidator", [file], { encoding: "utf8" });
    if (r.error) { console.log("glslangValidator is not installed (apt-get install glslang-tools)"); process.exit(2); }
    const out = (r.stdout + r.stderr).split("\n").filter((l) => /ERROR|WARNING/.test(l));
    if (r.status !== 0 || out.length) { bad++; console.log(`${name}.${ext}\n  ` + out.join("\n  ")); }
  }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `${bad} shader(s) with problems` : `ok: ${Object.keys(all).length} programs compile`);
process.exit(bad ? 1 : 0);
