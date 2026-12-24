// The officers' lips (assets/ember/stage/places/silo/lips.mjs): from the sound of a clip to the pictures of a mouth.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { unpack, man, follow, followNow } from "../assets/ember/stage/places/silo/lips.mjs";

const at = (f) => new URL(`../assets/ember/stage/places/silo/${f}`, import.meta.url), src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
const data = JSON.parse(readFileSync(at("lips.json"), "utf8")), ear = unpack(data), men = ["cmd", "dep"].filter((id) => data[id]);
/* Four seconds of each man saying a line that no picture of him was taken from. Where he says an M, a B or a P was marked
   beforehand, in seconds. */
const wav = (f) => { const b = readFileSync(new URL(`fixtures/${f}`, import.meta.url)); return Float32Array.from(new Int16Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + b.length)), (v) => v / 32768); };
const LINE = { cmd: { pcm: wav("commander-4s.wav"), closed: [0.76, 1.93, 2.14, 3.17, 3.78] }, dep: { pcm: wav("deputy-4s.wav"), closed: [0.31, 0.88, 1.64, 2.05, 3.88] } };
const gap = (who, i) => who.shape[i * 4], shutAt = (who) => who.want[ear.lips * 4], openAt = (who) => who.want[ear.sounds.indexOf("AA") * 4];

for (const id of men) test(`${id}: his lips meet where he says M, B and P, and part between them`, () => {
  const who = man(data[id]), { pcm, closed } = LINE[id], run = followNow(pcm, ear, who), half = (shutAt(who) + openAt(who)) / 2, met = closed.filter((t) => { const f = Math.round(t * 25); return [f - 2, f - 1, f, f + 1].some((k) => run[k] !== undefined && gap(who, run[k]) < half / 2); });
  assert.equal(run.length, 101); assert.ok(met.length >= 4, `${met.length} of ${closed.length}: ${met}`);
  assert.ok([...run].some((i) => gap(who, i) > half)); assert.ok(new Set(run).size > 25, `${new Set(run).size} different pictures`);
});
test("worked through in small bites it comes to the same mouths", () => {
  const who = man(data.cmd), { pcm } = LINE.cmd, g = follow(pcm, ear, who); let bites = 0, s; while (!(s = g.next()).done) bites++;
  assert.deepEqual([...s.value], [...followNow(pcm, ear, who)]); assert.ok(bites > 20);
});
test("in silence his mouth is shut, and a very short clip is no trouble", () => {
  for (const id of men) { const who = man(data[id]), run = followNow(new Float32Array(16000), ear, who), half = (shutAt(who) + openAt(who)) / 2; assert.ok([...run].every((i) => gap(who, i) < half)); assert.ok(gap(who, who.rest) < half); assert.ok(followNow(new Float32Array(300), ear, who).length >= 1); }
});
test("every man in lips.json has his film, his still and his mouths, in both sizes, and all of it is deployed", () => {
  for (const id of men) for (const s of ["", "-s"]) for (const f of [`${data[id].film}${s}.mp4`, `${data[id].film}${s}.jpg`, `${data[id].lips}${s}.webp`]) assert.ok(existsSync(at(f)), f);
  assert.match(readFileSync(new URL("../scripts/stage-pages.mjs", import.meta.url), "utf8"), /\|json\|/);
});
test("the voice does not wait for the lips", () => {
  const app = src("baxstar-ember.jsx"); assert.doesNotMatch(app, /await[^;\n]*(__emberLips|\blips\()/);
  assert.match(app, /src\.start\(\); lips\(blob,/);      // told of a clip only once it is playing
  assert.equal(app.match(/__emberLips\?\.hear\(/g).length, 1); assert.match(readFileSync(at("lips.mjs"), "utf8"), /hear: \(blob, id\) => \{ if \(now && now\.clock\(\) != null\) hear\(blob, id\); \}/);
});
