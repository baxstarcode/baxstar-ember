/* Ember stage: the part that touches the browser.
   It measures where the page put its boxes and furniture, feeds that and Ember's state to
   core.mjs, runs the list of draws it gets back in WebGL2, and moves the page's glass with the camera.
   The page keeps every word as HTML; this file only draws what is behind and around the words.

   mount(root, { canvas, glass, place, base, test }) -> stage
     stage.setPhase("idle" | "open" | "listening" | "thinking" | "speaking" | "error")
     stage.signal("phrase" | "heard" | "delta" | "sent", value)
     stage.relayout()      the page moved something
     stage.renderOnce({ settle })   one finished frame (checks and stills)
     stage.play() / stage.pause() / stage.stats() / stage.destroy()                       */

// The page asks for boot.mjs?v=<build>. Every other file of the stage is fetched under the same stamp,
// so a new page never runs against an older engine left in the offline cache.
const V = new URL(import.meta.url).search;
const [{ SHADERS, GLSL }, { createCore, clamp, dueNow }] = await Promise.all([import(`./shaders.mjs${V}`), import(`./core.mjs${V}`)]);

const ATTR = { aPos: 0, aUV: 0, aA: 0, aB: 1, aC: 2, aD: 3 };
const now = () => performance.now();

let can = null;
export function supported() {      // asked once: every try costs one of the few graphics contexts a browser allows
  if (can === null) try { const gl = document.createElement("canvas").getContext("webgl2"); can = Boolean(gl); gl?.getExtension("WEBGL_lose_context")?.loseContext(); } catch { can = false; }
  return can;
}

export async function mount(root, opts = {}) {
  const canvas = opts.canvas, glass = opts.glass || root, base = (opts.base || "assets/ember/stage/").replace(/\/?$/, "/"), test = opts.test || null;
  const placeUrl = new URL(`${base}places/${opts.place}/`, document.baseURI).href;
  const reducedQuery = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const mod = await import(`${placeUrl}scene.mjs${V}${opts.attempt ? `&r=${opts.attempt}` : ""}`);      // a file that failed once is asked for under a new name: browsers remember the failure
  if (opts.cancelled?.()) throw new Error("cancelled");
  const scene = { ...mod.default };
  if (typeof scene.shaders === "function") scene.shaders = scene.shaders(GLSL);
  const size0 = [root.clientWidth, root.clientHeight];
  const tier = opts.tier || (Math.min(size0[0], size0[1]) <= 520 ? "phone" : "desk");
  const core = createCore(scene, { tier, seed: test?.seed || 7, reduced: Boolean(reducedQuery?.matches) });

  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: true, powerPreference: "high-performance", preserveDrawingBuffer: Boolean(test) });
  if (!gl || gl.isContextLost()) throw new Error("no-webgl2");
  // Two looks can be on their way at once when he flips quickly. The page belongs to the last one that asked; an older one leaves it alone.
  const me = {}; root.__stageOwner = me;
  const mine = () => root.__stageOwner === me;
  const float = Boolean(gl.getExtension("EXT_color_buffer_half_float") || gl.getExtension("EXT_color_buffer_float"));
  const state = { live: false, dead: false, running: !test?.freeze, dirty: true, raf: 0, last: 0, due: 0, moved: 0, frames: 0, ms: 0, peak: 0, fps: 0, slow: 0, good: 0, climbs: 0, res: 1, lost: false, draws: 0, need: 3, errors: [] };
  const programs = new Map(), textures = new Map(), meshes = new Map(), targets = new Map(), elements = new Map();
  let dyn = null, sizeKey = "";

  /* ---------- pictures ---------- */
  async function loadTexture(name, t) {
    const url = placeUrl + (tier === "phone" && t.phone ? t.phone : t.src) + (scene.assets ? `?a=${scene.assets}` : "");
    let img;
    if (window.createImageBitmap) {
      let res = null;
      for (let go = 0; ; go++) {      // weak lake signal: ask three times before giving up
        try { res = await fetch(url); if (res.ok) break; throw new Error(`${name}: ${res.status}`); } catch (e) { if (go >= 2 || state.dead || opts.cancelled?.()) throw e; await new Promise((r) => setTimeout(r, 700 * (go + 1))); }
      }
      img = await createImageBitmap(await res.blob(), { premultiplyAlpha: t.premul ? "premultiply" : "none", colorSpaceConversion: "none" });
    } else { img = new Image(); img.src = url; await img.decode(); }
    return { name, t, img };
  }
  function uploadTexture({ name, t, img }) {
    const x = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, x);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !(img instanceof ImageBitmap) && Boolean(t.premul));
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    if (t.mips) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, t.mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const wrap = t.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    textures.set(name, x);
    if (img.close) img.close();
  }

  /* ---------- programs ---------- */
  function program(name) {
    let p = programs.get(name); if (p) return p;
    const src = (scene.shaders && scene.shaders[name]) || SHADERS[name];
    if (!src) throw new Error(`no program ${name}`);
    const make = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
    const vs = make(gl.VERTEX_SHADER, src.vs), fs = make(gl.FRAGMENT_SHADER, src.fs), id = gl.createProgram();
    gl.attachShader(id, vs); gl.attachShader(id, fs);
    for (const [n, i] of Object.entries(ATTR)) gl.bindAttribLocation(id, i, n);
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
      const log = `${name}: ${gl.getShaderInfoLog(vs) || ""} ${gl.getShaderInfoLog(fs) || ""} ${gl.getProgramInfoLog(id) || ""}`.trim();
      state.errors.push(log); throw new Error(`shader ${log}`);
    }
    const u = new Map(), n = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(id, i), key = info.name.replace(/\[0\]$/, ""); u.set(key, { loc: gl.getUniformLocation(id, info.name), type: info.type, size: info.size }); }
    p = { id, u }; programs.set(name, p); return p;
  }
  const LEN = { [gl.FLOAT]: 1, [gl.FLOAT_VEC2]: 2, [gl.FLOAT_VEC3]: 3, [gl.FLOAT_VEC4]: 4, [gl.FLOAT_MAT4]: 16 };
  function setUniform(p, name, value) {
    const u = p.u.get(name); if (!u) return;
    const n = LEN[u.type]; if (!n) return;
    if (n === 1 && u.size === 1) { gl.uniform1f(u.loc, typeof value === "number" ? value : value[0]); return; }
    let v = typeof value === "number" ? [value] : value; const want = n * u.size;
    if (v.length !== want) { const w = new Float32Array(want); for (let i = 0; i < Math.min(want, v.length); i++) w[i] = v[i]; v = w; }
    if (n === 1) gl.uniform1fv(u.loc, v); else if (n === 2) gl.uniform2fv(u.loc, v); else if (n === 3) gl.uniform3fv(u.loc, v); else if (n === 4) gl.uniform4fv(u.loc, v); else gl.uniformMatrix4fv(u.loc, false, v);
  }

  /* ---------- meshes ---------- */
  function mesh(m) {
    if (m === "quad") {
      let q = meshes.get("quad");
      if (!q) { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); q = { vao, count: 6 }; meshes.set("quad", q); }
      return q;
    }
    if (m.grid) {
      const [nx, ny] = m.grid, key = `g${nx}x${ny}`; let g = meshes.get(key);
      if (!g) {
        const v = new Float32Array((nx + 1) * (ny + 1) * 2); let o = 0;
        for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { v[o++] = i / nx; v[o++] = j / ny; }
        const idx = new Uint32Array(nx * ny * 6); o = 0;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx[o++] = a; idx[o++] = b; idx[o++] = c; idx[o++] = c; idx[o++] = b; idx[o++] = d; }
        const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
        const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
        g = { vao, count: idx.length, indexed: true }; meshes.set(key, g);
      }
      return g;
    }
    if (!dyn) {
      const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      let off = 0; const stride = 56; [4, 4, 4, 2].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, stride, off); off += n * 4; });
      dyn = { vao, buf: b };
    }
    gl.bindVertexArray(dyn.vao); gl.bindBuffer(gl.ARRAY_BUFFER, dyn.buf); gl.bufferData(gl.ARRAY_BUFFER, m.dyn, gl.DYNAMIC_DRAW);
    return { vao: dyn.vao, count: m.count };
  }

  /* ---------- where the draws land ---------- */
  function buildTargets() {
    for (const t of targets.values()) { gl.deleteFramebuffer(t.fbo); gl.deleteTexture(t.tex); if (t.depth) gl.deleteRenderbuffer(t.depth); }
    targets.clear();
    for (const t of core.targets()) {
      const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texStorage2D(gl.TEXTURE_2D, 1, float ? gl.RGBA16F : gl.RGBA8, t.w, t.h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      let depth = null;
      if (t.depth) { depth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, depth); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, t.w, t.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth); }
      targets.set(t.name, { fbo, tex, depth, w: t.w, h: t.h });
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function resize() {
    const w = Math.max(2, root.clientWidth), h = Math.max(2, root.clientHeight), dpr = window.devicePixelRatio || 1;
    const budget = (tier === "phone" ? 1.5e6 : 3.1e6) * state.res, scale = test?.scale || Math.max(0.5, Math.min(dpr, tier === "phone" ? 2 : 1.75, Math.sqrt(budget / (w * h))));
    const key = `${w}x${h}@${scale.toFixed(3)}`; core.view.shape = root.dataset.shape || core.view.shape; if (key === sizeKey) return;
    sizeKey = key; core.setView(w, h, scale, root.dataset.shape);
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    buildTargets(); state.need = 3;
  }

  /* ---------- reading the page ---------- */
  function rectOf(el) {
    let x = 0, y = 0, n = el;
    while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return n === root ? [x, y, el.offsetWidth, el.offsetHeight] : null;
  }
  function measure() {
    state.dirty = false; state.measured = (state.measured || 0) + 1; resize();
    const boxes = {}, parts = []; elements.clear();
    for (const el of root.querySelectorAll("[data-stage-box]")) { const r = rectOf(el); if (r && r[2] > 0 && r[3] > 0) boxes[el.dataset.stageBox] = r; }
    let n = 0;
    for (const el of root.querySelectorAll("[data-stage-part]")) {
      const d = el.dataset, r = rectOf(el), id = d.stageId || `${d.stagePart}:${n}`; n++;
      if (!r || r[2] < 2 || r[3] < 2) continue;
      elements.set(id, el);
      parts.push({ id, skin: d.stagePart, x: r[0], y: r[1], w: r[2], h: r[3], hinge: d.stageHinge || null, open: d.stageOpen !== "0", tilt: Number(d.stageTilt) || 0, lamp: Number(d.stageLamp) || 0,
        value: d.stageValue == null ? null : Number(d.stageValue), feed: d.stageFeed || null, fixed: d.stageFixed != null, parent: d.stageParent || null, under: Boolean(el.closest("[data-under]")), press: el.matches("button, a, [role=button], summary") && !el.disabled });
    }
    core.setLayout({ boxes, parts }); state.layout = { boxes, parts };
    for (const [k, v] of Object.entries(core.cssVars())) root.style.setProperty(k, v);
    root.dataset.tier = tier;
  }

  /* ---------- one frame ---------- */
  function draw(items) {
    let bound = null; state.draws = items.length;
    for (const it of items) {
      const p = program(it.prog), t = it.target === "screen" ? null : targets.get(it.target);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t ? t.fbo : null);
      gl.viewport(0, 0, t ? t.w : canvas.width, t ? t.h : canvas.height);
      // In the scene picture only furniture writes the fourth channel (see core.mjs, "mask").
      const alpha = it.target !== "scene" || it.mask === true;
      if (it.clear) { gl.colorMask(true, true, true, true); gl.clearColor(it.clear[0], it.clear[1], it.clear[2], it.clear[3]); gl.clear(gl.COLOR_BUFFER_BIT); }
      const blend = it.blend || "none";
      if (blend === "none") gl.disable(gl.BLEND); else { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, blend === "premul" ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE); }
      if (it.depth && t && t.depth) {
        if (it.depth === 2) { gl.colorMask(false, false, false, false); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); }
        gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true);
      } else gl.disable(gl.DEPTH_TEST);
      gl.colorMask(true, true, true, alpha);
      if (bound !== p) { gl.useProgram(p.id); bound = p; }
      let unit = 0;
      for (const [sampler, ref] of Object.entries(it.tex || {})) {
        const u = p.u.get(sampler); if (!u) continue;
        const x = ref[0] === "@" ? targets.get(ref.slice(1))?.tex : textures.get(ref); if (!x) continue;
        gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u.loc, unit); unit++;
      }
      for (const [name, value] of Object.entries(it.u || {})) setUniform(p, name, value);
      const m = mesh(it.mesh); gl.bindVertexArray(m.vao);
      if (m.indexed) gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_INT, 0); else gl.drawArrays(gl.TRIANGLES, 0, m.count);
    }
    gl.bindVertexArray(null); gl.colorMask(true, true, true, true);
  }
  const applied = new Map();
  function apply(fr) {
    if (!mine()) return;
    const g = `translate3d(${fr.glass[0].toFixed(2)}px,${fr.glass[1].toFixed(2)}px,0)`;
    if (applied.get("glass") !== g) { glass.style.transform = g; applied.set("glass", g); }
    if (fr.wall) hang(fr.wall, fr.glass);
    const seen = new Set();
    for (const d of fr.dom) {
      const el = elements.get(d.id); if (!el) continue; seen.add(d.id);
      const key = `${d.css}|${d.alpha.toFixed(3)}`; if (applied.get(d.id) === key) continue; applied.set(d.id, key);
      el.style.transformOrigin = "0 0"; el.style.transform = d.css; el.style.opacity = d.alpha >= 0.995 ? "" : d.alpha.toFixed(3);
      el.style.visibility = d.alpha < 0.02 ? "hidden" : "";
    }
    for (const id of [...applied.keys()]) if (id !== "glass" && !seen.has(id)) { applied.delete(id); const el = elements.get(id); if (el) { el.style.transform = ""; el.style.opacity = ""; el.style.visibility = ""; } }
  }
  /* What hangs on the painted wall goes with the wall, not with the glass the page is written on: the same small move,
     the same light, and the edge of whatever stands before the wall is in front of it. A word or a picture is never
     hidden: a piece of the room that would cover one stays behind it. */
  function hang(wall, glassAt) {
    const t = `translate3d(${(wall.at[0] - glassAt[0]).toFixed(2)}px,${(wall.at[1] - glassAt[1]).toFixed(2)}px,0)`, l = `brightness(${wall.light.toFixed(2)}) saturate(${wall.color.toFixed(2)})`;
    const look = state.hungAt !== state.measured; state.hungAt = state.measured;
    for (const el of root.querySelectorAll("[data-stage-wall]")) {
      if (el.style.transform !== t) el.style.transform = t;
      if (el.dataset.light !== l) { el.dataset.light = l; el.style.filter = l; }
      if (!look) continue;
      const r = rectOf(el), o = el.getBoundingClientRect(), words = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (r && w.nextNode()) { if (!w.currentNode.data.trim() || w.currentNode.parentElement.closest(".e2-sr")) continue; const g = document.createRange(); g.selectNodeContents(w.currentNode); for (const q of g.getClientRects()) words.push([q.left - o.left - 3, q.top - o.top, q.right - o.left + 3, q.bottom - o.top]); }
      for (const q of r ? [...el.querySelectorAll("img")].map((m) => m.getBoundingClientRect()) : []) words.push([q.left - o.left, q.top - o.top, q.right - o.left, q.bottom - o.top]);
      const clip = r ? behind(wall.before || [], r, words) : "";
      if (el.style.clipPath !== clip) el.style.clipPath = clip;
    }
  }
  function behind(things, r, words) {
    const n = (v) => v.toFixed(1), M = 90; let d = "";
    for (const it of things) {
      if (it.ball) {
        const [x, y, q] = [it.ball[0] - r[0], it.ball[1] - r[1], it.ball[2]];
        if (words.some((b) => Math.hypot(x - Math.min(Math.max(x, b[0]), b[2]), y - Math.min(Math.max(y, b[1]), b[3])) < q)) continue;
        d += `M${n(x - q)} ${n(y)}a${n(q)} ${n(q)} 0 1 0 ${n(2 * q)} 0a${n(q)} ${n(q)} 0 1 0 ${n(-2 * q)} 0Z`;
      } else {
        const p = it.edge.map(([x, y]) => [x - r[0], y - r[1]]), xs = p.map((v) => v[0]), ys = p.map((v) => v[1]);
        if (words.some((b) => b[2] > Math.min(...xs) && b[0] < Math.max(...xs) && b[3] > Math.min(...ys) && b[1] < Math.max(...ys))) continue;
        d += `M${p.map((v) => `${n(v[0])} ${n(v[1])}`).join("L")}Z`;
      }
    }
    return d ? `path(evenodd, "M${-M} ${-M}H${n(r[2] + M)}V${n(r[3] + M)}H${-M}Z${d}")` : "";
  }
  function frame(dt) {
    if (state.dirty) measure();
    core.step(dt);
    const fr = core.frame();
    draw(fr.items); apply(fr);
    if (!state.live && mine()) { state.live = true; root.dataset.live = "1"; opts.onLive?.(); state.dirty = true; state.need = 3; }      // some pieces (the dials) only take their place now, so look at the page once more
  }

  /* ---------- the loop: 60 a second while something moves under the hand, 30 otherwise and in a voice turn ---------- */
  function tick(t) {
    state.raf = requestAnimationFrame(tick);
    if (document.hidden || state.lost || !state.running) { state.last = t; return; }
    const talking = Boolean(root.dataset.turn), reduced = Boolean(reducedQuery?.matches);
    if (reduced) { if (state.need <= 0 && !state.dirty) { state.last = t; return; } state.need--; }
    const busy = !talking && (t - state.moved < 1800 || !core.settled());
    const gap = 1000 / (busy ? 60 : 30);
    if (!dueNow(state, t, gap)) return;
    const dt = Math.min(0.1, (t - (state.last || t)) / 1000); state.last = t;
    const t0 = now();
    try { frame(dt); } catch (e) { fail(e); return; }
    const cost = now() - t0; state.ms += (cost - state.ms) * 0.1; state.peak = Math.max(state.peak, cost); state.frames++;
    // a machine that cannot keep up gets fewer pixels and fewer sparks, never a slower voice
    const interval = dt * 1000;
    if (state.frames > 20) { state.fps += (1000 / Math.max(1, interval) - state.fps) * 0.08; // 30 a second is what a phone in Low Power Mode gives, and it is enough: only slower than that counts as not keeping up
      const slow = interval > Math.max(42, gap * 1.7) || cost > 24; state.slow = slow ? state.slow + 1 : Math.max(0, state.slow - 1); state.good = slow ? 0 : state.good + 1; }
    else state.fps = 1000 / gap;
    if (state.slow > 45 && !test) { state.slow = 0; if (state.res > 0.3) { state.res *= 0.72; core.quality.particles = Math.max(0.35, core.quality.particles * 0.75); sizeKey = ""; state.dirty = true; } }
    else if (state.res < 1 && state.good > 900 && state.climbs < 2) { state.good = 0; state.climbs++; state.res = Math.min(1, state.res / 0.72); core.quality.particles = Math.min(1, core.quality.particles / 0.75); sizeKey = ""; state.dirty = true; }      // a busy minute has passed: try the full picture again, twice at most
  }
  function fail(e) {
    state.errors.push(String(e && e.message || e)); state.running = false; state.live = false; if (mine()) delete root.dataset.live;
    opts.onError?.(e);
  }

  /* ---------- hands ---------- */
  const local = (e) => { const r = root.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const onMove = (e) => { const [x, y] = local(e); core.pointer(x, y, e.buttons > 0); state.moved = now(); state.need = 2; };
  const onDown = (e) => { const [x, y] = local(e); core.pointer(x, y, true); state.moved = now(); };
  const onUp = (e) => { const [x, y] = local(e); core.pointer(x, y, false); state.moved = now(); if (e.pointerType !== "mouse") core.pointerGone(); };
  const onGone = () => core.pointerGone();
  let tilt0 = null;
  const onTilt = (e) => { if (e.beta == null || e.gamma == null) return; if (!tilt0) tilt0 = [e.beta, e.gamma]; tilt0[0] += (e.beta - tilt0[0]) * 0.002; tilt0[1] += (e.gamma - tilt0[1]) * 0.002;
    core.tilt(clamp((e.gamma - tilt0[1]) / 22, -1, 1), clamp((e.beta - tilt0[0]) / 22, -1, 1)); };
  const onLost = (e) => { e.preventDefault(); state.lost = true; state.live = false; if (mine()) delete root.dataset.live; };
  const onBack = () => { programs.clear(); textures.clear(); meshes.clear(); targets.clear(); dyn = null; sizeKey = ""; start().then(() => { state.lost = false; state.dirty = true; state.need = 3; }).catch(fail); };      // nothing is drawn until every picture is back: the still shows meanwhile
  const onReduced = () => { core.setReduced(Boolean(reducedQuery?.matches)); state.need = 3; };
  const watch = new ResizeObserver(() => { state.dirty = true; state.need = 3; });

  async function start() {
    const loaded = await Promise.all(Object.entries(scene.textures || {}).map(([n, t]) => loadTexture(n, t)));
    const gone = () => state.dead || opts.cancelled?.();
    if (gone()) return;
    // never start this work while she thinks or speaks
    while (root.dataset.turn === "busy" && !test) { await new Promise((r) => setTimeout(r, 300)); if (gone()) return; }
    for (const one of loaded) { if (gone()) return; uploadTexture(one); if (!test) await new Promise((r) => setTimeout(r, 0)); }
    for (const name of ["plate", "hero", "sprite", "shadow", "panel", "part", "down", "post", ...Object.keys(scene.shaders || {})]) { if (gone()) return; program(name); if (!test) await new Promise((r) => setTimeout(r, 0)); }
    if (gone()) return;
    measure(); core.snap();
    if (!state.raf) state.raf = requestAnimationFrame(tick);
  }

  function destroy() {
    state.dead = true; cancelAnimationFrame(state.raf); watch.disconnect();
    window.removeEventListener("pointermove", onMove); window.removeEventListener("pointerdown", onDown); window.removeEventListener("pointerup", onUp);
    document.documentElement.removeEventListener("pointerleave", onGone); window.removeEventListener("blur", onGone); window.removeEventListener("deviceorientation", onTilt);
    canvas.removeEventListener("webglcontextlost", onLost); canvas.removeEventListener("webglcontextrestored", onBack); reducedQuery?.removeEventListener?.("change", onReduced);
    if (mine()) {
      glass.style.transform = ""; for (const [id, el] of elements) if (applied.has(id)) { el.style.transform = ""; el.style.opacity = ""; el.style.visibility = ""; }
      delete root.dataset.live; delete root.__stageOwner;
      for (const el of root.querySelectorAll("[data-stage-wall]")) { el.style.transform = el.style.filter = el.style.clipPath = ""; delete el.dataset.light; }
      for (const [k] of Object.entries(core.cssVars())) root.style.removeProperty(k);
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  window.addEventListener("pointermove", onMove, { passive: true }); window.addEventListener("pointerdown", onDown, { passive: true }); window.addEventListener("pointerup", onUp, { passive: true });
  document.documentElement.addEventListener("pointerleave", onGone); window.addEventListener("blur", onGone);
  if (tier === "phone" && typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function") window.addEventListener("deviceorientation", onTilt, { passive: true });
  canvas.addEventListener("webglcontextlost", onLost); canvas.addEventListener("webglcontextrestored", onBack);
  reducedQuery?.addEventListener?.("change", onReduced);
  watch.observe(root);
  try { await start(); if (opts.cancelled?.()) throw new Error("cancelled"); } catch (e) { destroy(); throw e; }

  const stage = {
    place: opts.place, tier, core,
    setPhase(p) { core.setPhase(p); state.need = 3; },
    signal(kind, value) { core.signal(kind, value); },
    relayout() { state.dirty = true; state.need = 3; if (test?.freeze && !state.settling) { state.settling = true; requestAnimationFrame(() => { state.settling = false; if (!state.dead) stage.settle(1.2); }); } },
    /* Move everything to where it is heading without drawing: the page's own parts follow, the picture does not. */
    settle(seconds = 1, step = 1 / 30) { if (state.dirty) measure(); for (let t = 0; t < seconds; t += step) core.step(step); apply(core.frame()); },
    layout() { if (state.dirty) measure(); return { view: [core.view.w, core.view.h], ...state.layout }; },
    play() { state.running = true; state.last = 0; },
    pause() { state.running = false; },
    /* One finished frame after `settle` seconds of her own motion; used for checks and stills. */
    async renderOnce({ settle = 0, step = 1 / 30 } = {}) {
      if (state.dirty) measure();
      for (let t = 0; t < settle; t += step) core.step(step);
      frame(1 / 60);
      for (let i = 0; i < 14 && core.blinking(); i++) frame(step);      // never a picture of a blink
      gl.finish();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    },
    /* ms: the page's own work for a frame, averaged; peak: the longest one since stats(true) */
    stats(reset = false) { if (reset) state.peak = 0; return { live: state.live, frames: state.frames, fps: Math.round(state.fps), ms: +state.ms.toFixed(2), peak: +state.peak.toFixed(1), draws: state.draws, size: [canvas.width, canvas.height], scale: core.view.scale, res: state.res, float, tier, errors: state.errors.slice(), parts: elements.size }; },
    destroy,
  };
  return stage;
}
