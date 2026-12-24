// node run.mjs clip.f32 out.json cmd|dep: the page's own module on a clip (16 kHz floats), with the time it takes
import { readFileSync, writeFileSync } from "node:fs"; import { unpack, man, followNow } from "../../../assets/ember/stage/places/silo/lips.mjs";
const d = JSON.parse(readFileSync("web/lips.json")), ear = unpack(d), who = man(d[process.argv[4] || "cmd"]);
const f = readFileSync(process.argv[2]), pcm = new Float32Array(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)); followNow(pcm.subarray(0, 20000), ear, who);
let t = performance.now(); followNow(pcm.subarray(0, 25600), ear, who); const a = performance.now() - t; t = performance.now(); const run = followNow(pcm, ear, who); const b = performance.now() - t;
console.log("opening 1.6 s worked out in", a.toFixed(1), "ms; whole", (pcm.length / 16000).toFixed(1), "s in", b.toFixed(1), "ms"); writeFileSync(process.argv[3], JSON.stringify([...run]));
