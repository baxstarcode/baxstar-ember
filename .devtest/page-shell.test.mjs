// The page's own footing: the shape of the window, the on-screen keyboard, and what the offline copy keeps.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const stage = readFileSync(new URL("../src/ember2/30-stage.jsx", import.meta.url), "utf8"), sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const reader = (win) => {
  const body = stage.match(/const read = \(\) => \{([\s\S]*?)\n {2}\};/)[1], document = { activeElement: null };
  const read = new Function("window", "document", "innerWidth", "innerHeight", `${stage.match(/const e2ShapeOf = [^\n]*/)[0]}\n${stage.match(/const e2ShapeMem = [^\n]*/)[0]}\nreturn () => {${body}\n};`)(win, document, win.visualViewport.width, win.visualViewport.height);
  return { read, document };
};
const view = (width, height, coarse) => ({ visualViewport: { width, height, scale: 1, offsetTop: 0 }, matchMedia: () => ({ matches: coarse }) });

test("a shorter window on a computer is not a keyboard", () => {
  const win = view(1440, 900, false), { read, document } = reader(win); assert.deepEqual([read().shape, read().kb], ["wide", false]);
  document.activeElement = { tagName: "TEXTAREA" }; win.visualViewport.height = 700; assert.deepEqual([read().shape, read().kb, read().h], ["wide", false, 700]);
  win.visualViewport.height = 900; assert.equal(read().kb, false);
});
test("on a phone the keyboard is seen while typing, until it is all the way down", () => {
  const win = view(390, 844, true), { read, document } = reader(win); read();
  document.activeElement = { tagName: "TEXTAREA" }; win.visualViewport.height = 500; assert.deepEqual([read().shape, read().kb], ["tall", true]);
  document.activeElement = null; win.visualViewport.height = 620; assert.deepEqual([read().shape, read().kb], ["tall", true]);
  win.visualViewport.height = 844; assert.deepEqual([read().shape, read().kb], ["tall", false]);
  win.visualViewport.width = 844; win.visualViewport.height = 390; assert.deepEqual([read().shape, read().kb], ["low", false], "turned on its side");
});
test("pinching in does not change the page", () => {
  const win = view(1440, 900, false), { read } = reader(win); read();
  Object.assign(win.visualViewport, { width: 1440 / 1.5, height: 900 / 1.5, scale: 1.5 }); assert.deepEqual([read().shape, read().w, read().h, read().kb], ["wide", 1440, 900, false]);
});

function worker() {
  const stores = new Map(), key = (r) => (typeof r === "string" ? new URL(r, "https://e.example/").href : r.url), bare = (u) => u.split("?")[0];
  class Store {
    constructor() { this.m = new Map(); } async match(r) { return this.m.get(key(r)); } async put(r, v) { this.m.delete(key(r)); this.m.set(key(r), v); } async delete(r) { return this.m.delete(key(r)); }
    async keys(r, o) { const u = r && key(r); return [...this.m.keys()].filter((k) => !u || (o?.ignoreSearch ? bare(k) === bare(u) : k === u)).map((url) => ({ url })); }
  }
  const caches = { open: async (n) => { if (!stores.has(n)) stores.set(n, new Store()); return stores.get(n); }, keys: async () => [...stores.keys()], delete: async (n) => stores.delete(n) };
  const net = { up: true }, page = (u) => ({ ok: true, type: "basic", u, clone() { return this; } }), on = {};
  const self = { location: { origin: "https://e.example" }, addEventListener: (k, f) => { on[k] = f; }, skipWaiting() {}, clients: { claim: async () => {} } };
  new Function("self", "caches", "fetch", "Response", sw)(self, caches, async (r) => { if (!net.up) throw new TypeError("offline"); return page(r.url); }, { error: () => ({ u: "error" }) });
  const get = async (path, mode = "no-cors", headers = {}) => { let out; const wait = []; on.fetch({ request: { method: "GET", url: `https://e.example${path}`, mode, headers: new Headers(headers) }, respondWith: (p) => { out = p; }, waitUntil: (p) => wait.push(p) }); if (!out) return "left alone"; const r = await out; await Promise.all(wait); return r.u; };
  return { caches, net, page, get, activate: async () => { let p; on.activate({ waitUntil: (x) => { p = x; } }); await p; } };
}
test("the first open after an update works without a signal", async () => {
  const w = worker(); await (await w.caches.open("ember-shell-v5")).put("https://e.example/", w.page("the page he had"));
  await w.activate(); assert.deepEqual(await w.caches.keys(), ["ember-shell-v6"]); w.net.up = false; assert.equal(await w.get("/", "navigate"), "the page he had");
});
test("an old open tab does not push the new build out of the offline copy, and copies do not pile up", async () => {
  const w = worker(); for (const v of ["1", "2", "3", "2"]) await w.get(`/stage/engine.mjs?v=${v}`);
  w.net.up = false; assert.equal(await w.get("/stage/engine.mjs?v=3"), "https://e.example/stage/engine.mjs?v=3"); assert.equal(await w.get("/stage/engine.mjs?v=1"), "error");
});
test("a clip asked for a piece at a time goes straight to the network, and is copied when asked for whole", async () => {
  const w = worker(), clip = "/stage/places/silo/clip.mp4?v=1";
  assert.equal(await w.get(clip, "no-cors", { range: "bytes=0-" }), "left alone"); assert.equal(await w.get(clip), `https://e.example${clip}`);
  w.net.up = false; assert.equal(await w.get(clip), `https://e.example${clip}`);
});
test("a place's clips are part of what is deployed", () => assert.match(readFileSync(new URL("../scripts/stage-pages.mjs", import.meta.url), "utf8"), /\|mp4\)/));
