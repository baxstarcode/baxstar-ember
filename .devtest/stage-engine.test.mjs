// The stage engine, unchanged, in a small stand-in for a browser: what must hold when looks change quickly, while she
// talks, when the graphics chip is taken away, on a phone in Low Power Mode, and on weak signal.
import test from "node:test";
import assert from "node:assert/strict";

const ROOT = new URL("../", import.meta.url).href;
let rafs = [], rid = 0, T = 0, slowUrls = {}, failing = 0;
const tick = (dt, n = 1) => { for (let i = 0; i < n; i++) { T += dt; const q = rafs; rafs = []; for (const [, f] of q) f(T); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
class El {
  constructor() { this.h = {}; this.dataset = {}; this.style = { setProperty(k, v) { this[k] = v; }, removeProperty(k) { delete this[k]; } }; this.clientWidth = 1440; this.clientHeight = 900; }
  addEventListener(k, f) { (this.h[k] ??= []).push(f); } removeEventListener(k, f) { this.h[k] = (this.h[k] || []).filter((x) => x !== f); }
  querySelectorAll() { return []; } getBoundingClientRect() { return { left: 0, top: 0, width: 10, height: 10 }; } fire(k) { for (const f of (this.h[k] || []).slice()) f({ preventDefault() {} }); }
}
const gl = () => { const log = { draws: 0, lost: false, freed: 0 }; return new Proxy({ log }, { get(t, k) {
  if (k === "log") return log; if (k === "isContextLost") return () => log.lost;
  if (k === "getExtension") return (n) => (n === "WEBGL_lose_context" ? { loseContext() { log.freed++; } } : {});
  if (k === "getProgramParameter") return (p, q) => (q === "LINK_STATUS" ? true : 0);
  if (k === "drawArrays" || k === "drawElements") return () => { log.draws++; };
  if (typeof k === "string" && /^[A-Z0-9_]+$/.test(k)) return k; return () => ({});
} }); };
const canvas = () => { const c = new El(); c.gl = gl(); c.getContext = () => c.gl; return c; };
const win = new El();
Object.assign(globalThis, {
  window: globalThis, addEventListener: win.addEventListener.bind(win), removeEventListener: win.removeEventListener.bind(win),
  requestAnimationFrame: (f) => { rafs.push([++rid, f]); return rid; }, cancelAnimationFrame: (i) => { rafs = rafs.filter((r) => r[0] !== i); },
  document: { baseURI: ROOT, hidden: false, documentElement: new El(), createElement: canvas },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  ResizeObserver: class { observe() {} disconnect() {} }, ImageBitmap: class { close() {} }, devicePixelRatio: 2,
  fetch: async (u) => { const k = Object.keys(slowUrls).find((x) => u.includes(x)); if (k) await sleep(slowUrls[k]); if (failing > 0) { failing--; throw new Error("offline"); } return { ok: true, status: 200, blob: async () => ({}) }; },
  createImageBitmap: async () => new ImageBitmap(),
});
const eng = await import(`${ROOT}assets/ember/stage/engine.mjs?v=test`);
const mount = (root, place, more = {}) => { const c = more.canvas || canvas(); return eng.mount(root, { canvas: c, glass: root, place, base: "assets/ember/stage/", ...more }); };
const listeners = () => Object.values(win.h).reduce((n, l) => n + l.length, 0);

test("two looks picked quickly: the late one leaves the page to the new one", async () => {
  const root = new El(), before = listeners(); let gaveUp = false;
  slowUrls = { "/engine/": 300 };
  const a = mount(root, "engine", { cancelled: () => gaveUp }); await sleep(20); gaveUp = true;
  const b = await mount(root, "icehouse"); tick(40, 3); assert.equal(root.dataset.live, "1");
  await assert.rejects(a, /cancelled/); tick(34, 20);
  assert.equal(root.dataset.live, "1", "the new look stays on the page"); assert.ok(b.stats().live);
  b.destroy(); assert.equal(root.dataset.live, undefined); assert.equal(listeners(), before, "nothing is left listening"); slowUrls = {};
});

test("a late look that finished anyway is taken away without touching the new one", async () => {
  const root = new El(), a = await mount(root, "engine"), b = await mount(root, "icehouse"); tick(40, 3);
  a.destroy(); tick(34, 3); assert.equal(root.dataset.live, "1"); b.destroy();
});

test("a look picked after a voice turn comes alive while the voice panel is still open", async () => {
  const root = new El(); root.dataset.talking = "true"; root.dataset.turn = "open";
  const s = await Promise.race([mount(root, "icehouse"), sleep(4000)]); assert.ok(s, "it does not wait for the panel to close"); s.destroy();
});

test("nothing is loaded into the graphics chip while she thinks or speaks", async () => {
  const root = new El(); root.dataset.turn = "busy"; let done = null; const p = mount(root, "icehouse").then((s) => { done = s; });
  await sleep(900); assert.equal(done, null); delete root.dataset.turn; await p; done.destroy();
});

test("a graphics chip taken away and given back never shows an empty room", async () => {
  const root = new El(), c = canvas(), s = await mount(root, "icehouse", { canvas: c }); tick(34, 4); assert.equal(root.dataset.live, "1");
  c.fire("webglcontextlost"); assert.equal(root.dataset.live, undefined, "the still picture shows");
  slowUrls = { "/icehouse/": 400 }; c.fire("webglcontextrestored"); await sleep(50); tick(34, 4);
  assert.equal(root.dataset.live, undefined, "and stays until every picture is back"); await sleep(900); tick(34, 4);
  assert.equal(root.dataset.live, "1"); slowUrls = {}; s.destroy();
});

test("30 frames a second, as in Low Power Mode, keeps the full picture; a machine that is truly slow gets a lighter one", async () => {
  const root = new El(), s = await mount(root, "icehouse"); tick(33.4, 400); const full = s.stats().size[0];
  for (const f of win.h.pointermove || []) f({ clientX: 300, clientY: 300 });
  tick(33.4, 200); assert.equal(s.stats().size[0], full);
  tick(80, 200); const light = s.stats().size[0]; assert.ok(light < full, `${light} of ${full}`); tick(33.4, 1000); assert.ok(s.stats().size[0] > light, "and it comes back"); s.destroy();
});

test("weak signal: a picture that fails to load is asked for again", async () => {
  const root = new El(); failing = 2; const s = await mount(root, "icehouse"); tick(34, 3); assert.equal(root.dataset.live, "1"); s.destroy();
  failing = 1e9; const c = canvas(), before = listeners(); await assert.rejects(mount(new El(), "icehouse", { canvas: c }), /offline/); failing = 0;
  assert.equal(c.gl.log.freed, 1, "and what was started is given back"); assert.equal(listeners(), before);
});
