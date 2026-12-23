/* Ember stage: the part that decides what a frame is.
   No DOM and no WebGL in this file. It takes the size of the window, where the page put its
   boxes and furniture, what Ember is doing, and the time, and returns a list of draws.
   engine.mjs runs that list in a browser; scripts/stage/render.py runs the same list in a
   headless renderer, so a place can be looked at without a browser.

   A place is one scene object (see docs/EMBER-STAGE.md, "Adding a place"). */

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2, RAD = Math.PI / 180;
/* The four shapes of the page, by the same rule as the page itself (e2ShapeOf in src/ember2/30-stage.jsx). */
export const shapeOf = (w, h) => (h < 520 && w > h ? "low" : w / h < 0.8 ? "tall" : w / h < 1.25 || w < 1100 ? "square" : "wide");

/* When to draw. `clock` is { due }, `t` the time of this animation frame and `gap` the least time between two
   draws, all in ms. True at most once every `gap` on average, and never twice within gap - 5: so a 30-a-second
   voice turn stays at 30 on a 60, 120 or 144 Hz screen. */
export function dueNow(clock, t, gap) {
  if (t < clock.due - 1) return false;
  clock.due = Math.max(clock.due + gap, t + gap - 4);
  return true;
}

/* A value with mass: it is pulled to a target, overshoots a little if zeta < 1, and settles. */
export function spring(s, target, dt, hz = 2, zeta = 1) {
  const w = TAU * hz, steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
  for (let i = 0; i < steps; i++) { const a = -2 * zeta * w * s.v - w * w * (s.x - target); s.v += a * h; s.x += s.v * h; }
  return s.x;
}
const sp = (x = 0) => ({ x, v: 0 });

/* A small repeatable random source, so a picture taken twice is the same picture. */
export function rng(seed = 1) { let a = seed >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const noise1 = (t, k = 0) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f), r = (n) => { const x = Math.sin((n + k * 57.3) * 127.1) * 43758.5453; return x - Math.floor(x); }; return lerp(r(i), r(i + 1), u); };

/* ---------- 4x4 matrices, column-major, the same convention as CSS matrix3d ---------- */
export const m4 = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  move: (x, y, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  scale: (s) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  persp: (d) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1 / d, 0, 0, 0, 1],
  chain(...ms) { return ms.reduce((a, b) => m4.mul(a, b)); },
  point(m, x, y) { const w = m[3] * x + m[7] * y + m[15]; return [(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w]; },
  css: (m) => `matrix3d(${m.map((v) => +v.toFixed(6)).join(",")})`,
};

/* ---------- speech: when the jaw opens for the words of one phrase ---------- */
export function speechBeats(text) {
  const out = []; let t = 0.06;
  for (const word of String(text || "").trim().split(/\s+/).filter(Boolean)) {
    const n = Math.max(1, (word.toLowerCase().match(/[aeiouy]+/g) || []).length - (/[^aeiouy]e$/i.test(word) && word.length > 3 ? 1 : 0));
    for (let i = 0; i < n; i++) { out.push([t, 0.55 + 0.45 * hashStr(word + i)]); t += 0.2; }
    t += /[.!?]["')]*$/.test(word) ? 0.34 : /[,;:]$/.test(word) ? 0.2 : 0.045;
  }
  return { beats: out, end: t };
}
function speechLevel(sp_, tau) {
  if (!sp_ || !sp_.beats.length) return 0;
  let t = tau;
  if (t > sp_.end) t = sp_.end - 1.1 + ((t - sp_.end) % 1.1);     // past the guess: keep the last second of rhythm going
  let v = 0;
  for (const [t0, k] of sp_.beats) { const x = (t - t0) / 0.19; if (x > 0 && x < 1) v = Math.max(v, k * Math.sin(Math.PI * x) ** 0.8); }
  return t === tau ? v : v * 0.7;
}

/* ---------- what each state asks of her, before a place interprets it ---------- */
const MOODS = {
  idle:      { heat: 0.30, eye: 0.30, work: 0.00, lean: 0.00, alarm: 0 },
  open:      { heat: 0.40, eye: 0.55, work: 0.00, lean: 0.25, alarm: 0 },
  listening: { heat: 0.16, eye: 1.00, work: 0.00, lean: 1.00, alarm: 0 },
  thinking:  { heat: 0.62, eye: 0.34, work: 0.70, lean: 0.10, alarm: 0 },
  speaking:  { heat: 0.72, eye: 0.80, work: 0.15, lean: 0.35, alarm: 0 },
  error:     { heat: -0.75, eye: 0.04, work: 0.00, lean: -0.4, alarm: 1 },
};

/* What each state does to the whole picture, so that a state can be named from across the room even in a place that only
   changes Ember herself: exposure, saturation, more vignette, then gain for red, green and blue. A place sets its own table
   (scene.stateLook = { listening: [...], ... }) or turns this off (stateLook: false) when it lights its states itself. */
const LOOKS = {
  idle:      [1.00, 1.00, 0.00, 1.00, 1.00, 1.00],
  open:      [1.00, 1.00, 0.00, 1.00, 1.00, 1.00],
  listening: [0.74, 0.92, 0.18, 1.00, 1.00, 1.00],      // the room hushes
  thinking:  [1.06, 1.00, 0.00, 0.97, 1.00, 1.06],      // brighter and a little cooler
  speaking:  [1.08, 1.04, 0.00, 1.04, 1.00, 0.94],      // brighter and warmer
  error:     [0.68, 0.56, 0.20, 1.06, 0.93, 0.93],      // dark, grey, a little red
};

const METAL = { brass: 0, iron: 1, copper: 2, wood: 3, steel: 4 };
const FILL = { none: 0, glass: 1, frost: 2, paper: 3, wood: 4, plate: 5, enamel: 6, dial: 7 };

export function createCore(scene, opts = {}) {
  const view = { w: 1280, h: 720, scale: 1, shape: "wide" };
  const cam = { x: sp(), y: sp(), tx: 0, ty: 0, still: 0 };
  const ch = { heat: sp(0.3), eye: sp(0.3), work: sp(), lean: sp(), alarm: sp(), voice: sp(), hear: sp(), kick: sp(), breath: 0, jaw: sp(), mouth: sp() };
  const pose = { yaw: sp(), pitch: sp(), roll: sp(), gx: sp(), gy: sp(), blink: 0, nextBlink: 2.5, blinkT: -1 };
  const look = LOOKS.idle.map((v) => sp(v));
  const boxes = new Map(), parts = new Map();
  let order = [], phase = "idle", time = 0, speech = null, speechAt = 0, hover = null, down = null, reduced = Boolean(opts.reduced), first = true;
  const random = rng(opts.seed || 7), wall = opts.now || (() => Date.now());
  const skinOf = (name) => (scene.skins || {})[name] || (scene.skins || {})[String(name).replace(/-s$/, "")] || null;
  const emitters = [];
  const quality = { particles: 1, hero: 1, bloom: 1 };
  const tier = opts.tier || "desk";

  const core = {
    scene, view, ch, cam, pose, quality, tier,
    get time() { return time; }, get phase() { return phase; },
    setView(w, h, scale = 1, shape = null) { view.w = w; view.h = h; view.scale = scale; view.shape = shape || shapeOf(w, h); },
    setReduced(on) { reduced = Boolean(on); },
    targets() {
      const W = Math.max(2, Math.round(view.w * view.scale)), H = Math.max(2, Math.round(view.h * view.scale)), out = [{ name: "scene", w: W, h: H, depth: true }];
      let w = W, h = H;
      for (let i = 1; i <= 4; i++) { w = Math.max(1, Math.ceil(w / 2)); h = Math.max(1, Math.ceil(h / 2)); out.push({ name: "s" + i, w, h }); }
      return out;
    },
    /* layout = { boxes: { name: [x, y, w, h] }, parts: [{ id, skin, x, y, w, h, tilt, hinge, open, lamp, parent, hidden, under }] } in CSS px.
       under: the page has put this piece out of sight because a drawer or the big window covers it; it fades. */
    setLayout(layout) {
      for (const [name, r] of Object.entries(layout.boxes || {})) {
        const b = boxes.get(name);
        if (!b) boxes.set(name, { t: r.slice(), x: sp(r[0]), y: sp(r[1]), w: sp(r[2]), h: sp(r[3]) });
        else b.t = r.slice();
      }
      for (const name of [...boxes.keys()]) if (!(layout.boxes || {})[name]) boxes.delete(name);
      // A place may make the page's pieces stand differently (a tilt, a hinge line) before they are drawn: scene.arrange(parts, boxes, view).
      if (scene.arrange) scene.arrange(layout.parts || [], layout.boxes || {}, view);
      const seen = new Set(); order = [];
      for (const p of layout.parts || []) {
        seen.add(p.id); order.push(p.id);
        let s = parts.get(p.id);
        if (!s) { s = { open: sp(p.hinge ? 0 : 1), show: sp(p.under ? 0 : 1), press: sp(), hover: sp(), lamp: sp(p.lamp || 0), value: sp(0.02), tick: sp(0), sec: 0, lastSec: -1, seed: hashStr(String(p.id)) }; parts.set(p.id, s); }
        s.p = p;
      }
      for (const id of [...parts.keys()]) if (!seen.has(id)) parts.delete(id);
    },
    snap() { first = true; },
    pointer(x, y, isDown) {
      cam.tx = clamp((x / view.w) * 2 - 1, -1, 1); cam.ty = clamp((y / view.h) * 2 - 1, -1, 1); cam.still = 0;
      let hit = null;
      for (const id of order) { const s = parts.get(id), p = s.p; if (p.press && x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h) hit = id; }
      hover = hit; down = isDown ? hit : null;
    },
    tilt(x, y) { cam.tx = clamp(x, -1, 1); cam.ty = clamp(y, -1, 1); cam.still = 0; },
    pointerGone() { hover = null; down = null; cam.still = 3; },
    setPhase(p) { if (MOODS[p] && p !== phase) { phase = p; if (p !== "speaking") speech = null; } },
    blinking() { return pose.blinkT >= 0; },      // a picture taken for a check or a still waits for her eyes to open
    signal(kind, value) {
      if (kind === "phrase") { speech = speechBeats(value); speechAt = time; }
      else if (kind === "heard") { ch.hear.v += 7; }
      else if (kind === "delta") { ch.kick.v += 4.5; }
      else if (kind === "sent") { ch.kick.v += 9; }
      if (scene.signal) scene.signal(core, kind, value);      // a place may listen too, and may take signals of its own (a key struck, say)
    },
    emitter(e) { const em = { max: 120, layer: "mid", kind: 0, acc: 0, list: [], ...e }; emitters.push(em); return em; },
    box(name) { const b = boxes.get(name); return b ? { x: b.x.x, y: b.y.x, w: b.w.x, h: b.h.x } : null; },
    /* One piece of furniture as the page measured it, with where its motion is now: lamp, press, hover, open and show (0 to 1). */
    part(id) { const s = parts.get(id); if (!s) return null; const p = s.p; return { id, skin: p.skin, x: p.x, y: p.y, w: p.w, h: p.h, tilt: p.tilt || 0, value: p.value, under: Boolean(p.under), lamp: s.lamp.x, lit: p.lamp || 0, press: s.press.x, hover: s.hover.x, open: s.open.x, show: clamp(s.show.x), hidden: Boolean(p.hidden), fixed: Boolean(p.fixed) }; },
    partIds() { return order.slice(); },
    /* Every piece drawn with one skin (the small-screen name counts as the plain one), or every piece. x and y are the page's own: add f.glass to draw at them. */
    partsOf(skin) { const out = []; for (const id of order) { if (!skin || String(parts.get(id).p.skin).replace(/-s$/, "") === skin) out.push(core.part(id)); } return out; },
    /* The matrix a piece stands in (the same one its words are moved by), so a scene can draw on its plane. */
    partMatrix(id) { const s = parts.get(id); return s ? partMatrix(s, makeGlass()).gl : null; },
    get reduced() { return reduced; },
    cssVars() {
      const out = {};
      for (const [name, s] of Object.entries(scene.skins || {})) out[`--stage-${name}-frame`] = `${s.frame || 0}px`;
      return out;
    },

    step(dt) {
      dt = clamp(dt, 0, 0.1); time += dt;
      const mood = { ...MOODS[phase], ...(scene.moods && scene.moods[phase]) };
      const calm = reduced ? 0 : 1;
      // the camera: the pointer, or a slow drift when there is none
      cam.still += dt;
      const drift = cam.still > 2.5 ? smooth(2.5, 6, cam.still) : 0;
      const tx = lerp(cam.tx, 0.32 * Math.sin(time * 0.21) + 0.12 * Math.sin(time * 0.37 + 1.3), drift) * calm;
      const ty = lerp(cam.ty, 0.2 * Math.sin(time * 0.17 + 0.6), drift) * calm;
      spring(cam.x, tx, dt, 1.1, 1); spring(cam.y, ty, dt, 1.1, 1);
      // her channels
      ch.breath = 0.5 + 0.5 * Math.sin(time * TAU / (phase === "idle" ? 5.2 : 3.6));
      spring(ch.kick, 0, dt, 0.7, 1.1); spring(ch.hear, 0, dt, 2.2, 0.55);
      const talk = phase === "speaking" ? speechLevel(speech, time - speechAt) : 0;
      spring(ch.voice, talk, dt, 9, 0.8);
      spring(ch.heat, mood.heat + 0.07 * (ch.breath - 0.5) * (phase === "idle" || phase === "open" ? 1 : 0.3) + 0.34 * ch.voice.x + 0.16 * clamp(ch.kick.x, 0, 1.5), dt, phase === "error" ? 0.5 : 1.6, 0.9);
      spring(ch.eye, mood.eye + 0.25 * clamp(ch.hear.x, -0.4, 1) + (phase === "error" ? 0.5 * (noise1(time * 9) > 0.78 ? 1 : 0) : 0), dt, 3, 0.8);
      spring(ch.work, mood.work + 0.3 * clamp(ch.kick.x, 0, 1), dt, 1.2, 1);
      spring(ch.lean, mood.lean, dt, 1.4, 0.75);
      spring(ch.alarm, mood.alarm, dt, 2.5, 1);
      spring(ch.jaw, talk, dt, 11, 0.62);
      spring(ch.mouth, phase === "speaking" ? 0.45 + 0.75 * talk : phase === "thinking" ? 0.25 : 0.12, dt, 6, 0.9);
      // her head: follows the pointer, and has small habits of its own for each state
      const think = phase === "thinking" ? 1 : 0, listen = phase === "listening" ? 1 : 0;
      spring(pose.yaw, (cam.x.x * 0.085 + think * 0.035 * Math.sin(time * 0.9)) * calm, dt, 1.5, 0.9);
      spring(pose.pitch, (cam.y.x * 0.06 + ch.voice.x * 0.012 - listen * 0.02) * calm, dt, 1.5, 0.9);
      spring(pose.roll, (listen * 0.034 + think * 0.012 * Math.sin(time * 0.6 + 1)) * calm, dt, 1.2, 0.7);
      const scan = think ? Math.sin(time * 1.7) * 0.9 : 0;
      spring(pose.gx, listen ? 0 : scan || clamp(cam.tx * 1.25, -1, 1) * (1 - drift * 0.6), dt, think ? 4 : 2.4, 0.85);
      spring(pose.gy, listen ? -0.12 : think ? -0.35 : clamp(cam.ty * 1.1, -1, 1) * (1 - drift * 0.6), dt, 2.4, 0.85);
      if (!reduced) {
        if (pose.blinkT < 0 && time > pose.nextBlink) pose.blinkT = 0;
        if (pose.blinkT >= 0) { pose.blinkT += dt; pose.blink = Math.sin(Math.PI * clamp(pose.blinkT / 0.19)); if (pose.blinkT > 0.19) { pose.blinkT = -1; pose.blink = 0; pose.nextBlink = time + (random() < 0.18 ? 0.28 : (listen ? 5 : 2.6) + random() * 4.5); } }
      }
      // boxes glide to where the page moved them; the first layout is taken as it is
      for (const b of boxes.values()) for (const [i, k] of ["x", "y", "w", "h"].entries()) { if (first || reduced) { b[k].x = b.t[i]; b[k].v = 0; } else spring(b[k], b.t[i], dt, 2.6, 0.82); }
      for (const [id, s] of parts) {
        const p = s.p, want = p.open === false ? 0 : 1;
        if (first || reduced) { s.open.x = want; s.open.v = 0; s.show.x = p.under ? 0 : 1; s.show.v = 0; } else { spring(s.open, want, dt, 2.3, 0.72); spring(s.show, p.under ? 0 : 1, dt, p.under ? 4.2 : 2.6, 1); }
        spring(s.press, down === id ? 1 : 0, dt, 9, 0.5); spring(s.hover, hover === id ? 1 : 0, dt, 6, 1);
        spring(s.lamp, p.lamp || 0, dt, 5, 0.6);
        const k = skinOf(p.skin);
        if (k && k.fill && k.fill.kind === "dial") {
          if (k.fill.clock) {       // the second hand lands on each second with a little weight
            const sec = Math.floor(wall() / 1000); if (s.lastSec < 0) { s.lastSec = sec; s.sec = sec % 60; s.tick.x = s.sec; } else if (sec !== s.lastSec) { s.sec += sec - s.lastSec; s.lastSec = sec; }
            if (reduced) { s.tick.x = s.sec; s.tick.v = 0; } else spring(s.tick, s.sec, dt, 7, 0.36);
          } else {                  // a needle: what the page reads out, or her fire
            const want = p.feed === "fire" ? clamp(0.10 + 0.58 * Math.max(0, ch.heat.x) + 0.24 * ch.voice.x + 0.22 * ch.work.x + 0.08 * clamp(ch.hear.x, 0, 1), 0, 1) : clamp(p.value ?? 0, 0, 1);
            const shake = reduced ? 0 : 0.005 * Math.sin(time * 17 + s.seed * 40) * (0.4 + 2 * ch.work.x + ch.voice.x);
            if (reduced) { s.value.x = want; s.value.v = 0; } else spring(s.value, want + shake, dt, 1.7, 0.3);
          }
        }
      }
      // the whole picture's answer to her state
      const lk = scene.stateLook === false ? LOOKS.idle : (scene.stateLook && scene.stateLook[phase]) || LOOKS[phase] || LOOKS.idle;
      look.forEach((v, i) => { if (first || reduced) { v.x = lk[i]; v.v = 0; } else spring(v, lk[i], dt, 1.1, 1); });
      first = false;
      if (scene.update) scene.update(core, dt);
      for (const em of emitters) stepEmitter(em, dt);
    },
    /* true while something is still moving by its own momentum (used to decide whether a still page may stop drawing) */
    settled() {
      for (const s of parts.values()) if (Math.abs(s.open.v) > 0.01 || Math.abs(s.press.v) > 0.02 || Math.abs(s.show.v) > 0.01) return false;
      return true;
    },

    frame() {
      const items = [], f = makeFrame(items);
      f.lights = packLights(scene.lights ? scene.lights(f) : []);
      scene.build(f);
      drawParticles(f, "mid");
      // the blur ladder: glass and metal look at it, and so does the bloom
      const tg = core.targets();
      for (let i = 1; i <= 4; i++) items.push({ prog: "down", target: "s" + i, mesh: "quad", blend: "none", u: { uTexel: [1 / tg[i - 1].w, 1 / tg[i - 1].h] }, tex: { uTex: i === 1 ? "@scene" : "@s" + (i - 1) } });
      const dom = furniture(f);
      if (scene.front) scene.front(f);
      drawParticles(f, "front");
      const g = scene.grade || {};
      items.push({ prog: "post", target: "screen", mesh: "quad", blend: "none", tex: { uTex: "@scene", uB1: "@s2", uB2: "@s3", uB3: "@s4" },
        u: { uGrade: [(g.exposure ?? 1) * look[0].x, g.contrast ?? 1.04, (g.saturation ?? 1.02) * look[1].x, (g.bloom ?? 0.7) * quality.bloom], uLift: g.lift || [0, 0, 0], uGain: (g.gain || [1, 1, 1]).map((v, i) => v * look[3 + i].x),
          uFilm: [((g.vignette ?? 0.5) + look[2].x) * (tier === "phone" ? 0.6 : 1), g.vignetteReach ?? 0.42, g.grain ?? 0.035, reduced ? 0.37 : time], uView: [view.w, view.h] } });
      return { items, glass: f.glass, dom, wall: scene.wall ? scene.wall(f) : null };
    },
  };

  /* ---- what a scene's build() gets ---- */
  function makeFrame(items) {
    const par = scene.camera || {}, k = Math.min(view.w, view.h) / 900;
    const shift = (depth) => [-cam.x.x * (par.x ?? 26) * k * depth, -cam.y.x * (par.y ?? 16) * k * depth];
    // The page's own furniture moves with the camera too, but never far enough to leave the screen:
    // the page keeps a margin of 8px on a phone and 14px on a computer.
    const glassMax = Math.min(view.w, view.h) < 600 ? 5 : 11;
    const f = {
      items, view, t: time, ch: Object.fromEntries(Object.entries(ch).map(([n, v]) => [n, typeof v === "number" ? v : v.x])), cam: { x: cam.x.x, y: cam.y.x }, pose, phase, tier, quality, reduced,
      shift, box: core.box, part: core.part, parts: core.partsOf, partIds: core.partIds, partMatrix: core.partMatrix, glass: shift(par.glass ?? 1).map((v) => clamp(v, -glassMax, glassMax)), k,
      push(it) { items.push(it); return it; },
      /* a picture that covers a rectangle. focus = the point of the picture kept in view when it is cropped */
      plate({ tex, size, rect = [0, 0, view.w, view.h], focus = [0.5, 0.5], depth = 0.3, zoom = 1.05, gain = 1, tint = [1, 1, 1], soft = 0, light = 0.5, fade = [0, 0, 0, 0], fog = null, haze = null, alpha = 1, clear = false, flip = false }) {
        const [rx, ry, rw, rh] = rect, ia = size[0] / size[1], ra = rw / rh;
        let su, sv; if (ra > ia) { su = 1; sv = ia / ra; } else { sv = 1; su = ra / ia; }
        su /= zoom; sv /= zoom;
        const sh = shift(depth), ou = clamp(focus[0] - su / 2 - sh[0] / rw * su, 0, 1 - su), ov = clamp(focus[1] - sv / 2 - sh[1] / rh * sv, 0, 1 - sv);
        return f.push({ prog: "plate", target: "scene", mesh: "quad", blend: clear ? "none" : "premul", clear: clear ? [0, 0, 0, 0] : undefined,
          tex: { uTex: tex }, u: { uRect: rect, uView: [view.w, view.h], uUV: flip ? [-su, sv, ou + su, ov] : [su, sv, ou, ov], uTone: [gain, soft, light, alpha], uTint: tint, uFade: fade,
            uFog: fog ? [fog.amount ?? 0.1, fog.scale ?? 1, fog.drift ?? 0.02, fog.lift ?? 0.3] : [0, 1, 0, 0], uFogC: fog?.color || [0.2, 0.14, 0.1],
            uHaze: haze ? [haze.x, haze.y, haze.r, haze.k] : [0, 0, 1, 0], uTime: f.t, uLP: f.lights.p, uLC: f.lights.c, uAmb: f.lights.amb, uSky: f.lights.sky } });
      },
      /* Ember. rect is where the whole picture would sit if it were flat */
      hero(o) {
        const [x, y, w, h] = o.rect, asp = o.size[1] / o.size[0], grid = o.grid || (tier === "phone" ? [110, 138] : [176, 220]);
        const rot = [pose.yaw.x * (o.turn ?? 1), pose.pitch.x * (o.turn ?? 1), pose.roll.x * (o.turn ?? 1)];
        const reg = new Array(16).fill(0); (o.regions || []).forEach((r, i) => { reg[i * 4] = r[0]; reg[i * 4 + 1] = r[1]; reg[i * 4 + 2] = r[2]; reg[i * 4 + 3] = r[3]; });
        const spin = new Array(8).fill(0); (o.spin || []).forEach((s, i) => { spin[i * 4] = s[0]; spin[i * 4 + 1] = s[1]; spin[i * 4 + 2] = s[2]; spin[i * 4 + 3] = s[3]; });
        const base = { uBox: [x, y, w, h], uView: [view.w, view.h], uRot: rot, uGeo: [o.depth ?? 0.3, o.distance ?? 2.6, asp, 0], uPivot: o.pivot || [0.5, 0.4, 0.4],
          uTime: f.t, uFire: [o.heat ?? f.ch.heat, o.eye ?? f.ch.eye, o.mouth ?? f.ch.mouth, o.alpha ?? 1], uReg: reg, uInRect: o.inner || [0, 0, 1, 1],
          uGaze: [pose.gx.x * (o.gaze ?? 1), pose.gy.x * (o.gaze ?? 1), o.blink ?? pose.blink], uHot: o.hot || [1, 0.55, 0.16], uCool: o.cool || [0, 0, 0], uCoolDir: o.coolDir || [-0.5, -0.4, 0.75, 0], uSpin: spin };
        const tex = { uA: o.tex, uB: o.blaze || o.tex, uAux: o.aux, uIn: o.innerTex || o.tex };
        const jaw = o.jaw || null, ang = jaw ? (jaw.rest || 0) + (jaw.open || 0.12) * (o.jawLevel ?? f.ch.jaw) : 0;
        f.push({ prog: "hero", target: "scene", mesh: { grid }, blend: "premul", depth: 2, tex, u: { ...base, uJaw: [jaw ? jaw.y : 0, jaw ? jaw.depth : 0, 0, 0] } });
        if (jaw) f.push({ prog: "hero", target: "scene", mesh: { grid }, blend: "premul", depth: 2, tex, u: { ...base, uJaw: [jaw.y, jaw.depth, ang, 1] } });
      },
      /* a flat piece. rect in px; turn in radians about its middle; uv = [x, y, w, h] inside its texture */
      sprite({ tex, rect, uv = [0, 0, 1, 1], turn = 0, tint = [1, 1, 1], alpha = 1, light = 0, soft = 0, add = false, depth = null }) {
        const sh = depth == null ? [0, 0] : shift(depth);
        return f.push({ prog: "sprite", target: "scene", mesh: "quad", blend: add ? "add" : "premul", tex: { uTex: tex },
          u: { uM: m4.move(rect[0] + sh[0], rect[1] + sh[1]), uSize: [rect[2], rect[3]], uView: [view.w, view.h], uUVR: uv, uTint: [...tint, alpha], uOpt: [light, soft, turn, add ? 1 : 0], uLP: f.lights.p, uLC: f.lights.c, uAmb: f.lights.amb, uSky: f.lights.sky } });
      },
      /* a program of the place's own, over a rectangle. It gets uRect, uView, uTime and the lights */
      custom(prog, { rect = [0, 0, view.w, view.h], u = {}, tex = {}, blend = "premul", target = "scene" } = {}) {
        return f.push({ prog, target, mesh: "quad", blend, tex, u: { uRect: rect, uView: [view.w, view.h], uTime: f.t, uLP: f.lights.p, uLC: f.lights.c, uAmb: f.lights.amb, uSky: f.lights.sky, ...u } });
      },
    };
    f.lights = packLights([]);
    return f;
  }
  function packLights(list) {
    const p = new Array(16).fill(0), c = new Array(16).fill(0);
    for (let i = 0; i < 4; i++) { const l = list[i]; p[i * 4 + 3] = 1; p[i * 4 + 2] = 100; if (!l) continue;
      p[i * 4] = l.x; p[i * 4 + 1] = l.y; p[i * 4 + 2] = l.z ?? 140; p[i * 4 + 3] = l.reach ?? 500;
      const k = l.power ?? 1; c[i * 4] = l.color[0] * k; c[i * 4 + 1] = l.color[1] * k; c[i * 4 + 2] = l.color[2] * k; }
    return { p, c, amb: (scene.ambient || [0.1, 0.085, 0.07]).slice(), sky: (scene.sky || [0.5, 0.46, 0.4]).slice(), list };
  }

  function makeGlass() {
    const par = scene.camera || {}, k = Math.min(view.w, view.h) / 900, max = Math.min(view.w, view.h) < 600 ? 5 : 11;
    return [clamp(-cam.x.x * (par.x ?? 26) * k * (par.glass ?? 1), -max, max), clamp(-cam.y.x * (par.y ?? 16) * k * (par.glass ?? 1), -max, max)];
  }
  /* ---- furniture: one draw for the shadow and one for the piece ---- */
  function partMatrix(s, glass) {
    const p = s.p, open = s.open.x, D = 1500, cx = view.w / 2, cy = view.h / 2;
    let local = null;      // a turn in the part's own space, about a point
    if (p.hinge === "left" || p.hinge === "right") {
      const a = (1 - open) * 78 * RAD * (p.hinge === "left" ? 1 : -1), px = p.hinge === "left" ? 0 : p.w;
      local = m4.chain(m4.move(px, 0), m4.rotY(a), m4.move(-px, 0));
    } else if (p.hinge === "bottom") {
      local = m4.chain(m4.move(0, (1 - open) * (p.h + 40)), m4.move(0, p.h), m4.rotX(-(1 - open) * 14 * RAD), m4.move(0, -p.h));
    } else if (p.hinge === "top") {
      local = m4.chain(m4.move(0, -(1 - open) * (p.h + 40)));
    } else if (p.hinge === "fade") {       // no swing: it comes up a little and in, for a piece that takes another's place
      local = m4.move(0, (1 - open) * 26);
    }
    // tiltAt: the page x of the line the piece turns about, so several pieces can share one wall; without it, its own near edge
    if (p.tilt) { const px = p.tiltAt != null ? p.tiltAt - p.x : p.tilt > 0 ? 0 : p.w; const t = m4.chain(m4.move(px, p.h / 2), m4.rotY(p.tilt * RAD), m4.move(-px, -p.h / 2)); local = local ? m4.mul(local, t) : t; }
    const place = m4.move(p.x, p.y);
    if (p.fixed) glass = [0, 0];          // a piece of the screen's own housing does not move with the camera
    if (!local) return { gl: m4.move(p.x + glass[0], p.y + glass[1]), css: null, alpha: 1 };
    const P = m4.chain(m4.move(cx, cy), m4.persp(D), m4.move(-cx, -cy));
    const world = m4.chain(P, place, local);
    return { gl: m4.mul(m4.move(glass[0], glass[1]), world), css: m4.chain(m4.move(-p.x, -p.y), world), alpha: p.hinge ? smooth(0.02, p.hinge === "fade" ? 0.8 : 0.3, open) : 1 };
  }
  function furniture(f) {
    const dom = [], skins = scene.skins || {}, mats = new Map();
    for (const id of order) {
      const s = parts.get(id), p = s.p; if (p.hidden) continue;
      let m = partMatrix(s, f.glass);
      if (p.parent && mats.has(p.parent)) {       // a piece that rides on a turning piece turns with it
        const par = parts.get(p.parent), pm = mats.get(p.parent);
        m = { gl: m4.mul(pm.gl, m4.move(p.x - par.p.x, p.y - par.p.y)), css: null, alpha: pm.alpha };
      }
      const show = clamp(s.show.x); if (show < 0.999) m = { ...m, alpha: m.alpha * show };
      mats.set(id, m);
      if (m.css || p.hinge) dom.push({ id, css: m.css ? m4.css(m.css) : "none", alpha: m.alpha });
      const k = skinOf(p.skin); if (!k || m.alpha <= 0.004) continue;
      const press = k.press ? s.press.x : 0, sh = k.shadow;
      const shape = [Math.min(k.radius ?? 8, p.w / 2, p.h / 2), Math.min(k.frame ?? 0, p.w / 2, p.h / 2), k.bevel ?? 5, k.bead ?? 4];
      const common = { uM: m.gl, uSize: [p.w, p.h], uView: [view.w, view.h], uShape: shape };
      if (sh && !f.noShadows) f.push({ prog: "shadow", target: "scene", mesh: "quad", blend: "premul", tex: {}, u: { ...common, uGrow: (sh.blur ?? 24) * 1.4 + Math.abs(sh.y ?? 8) + Math.abs(sh.x ?? 0), uShadow: [(sh.x ?? 0) * (1 - 0.5 * press), (sh.y ?? 8) * (1 - 0.5 * press), sh.blur ?? 24, (sh.a ?? 0.5) * m.alpha * (1 - 0.3 * press)] } });
      const r = k.rivet, g = k.gusset, fl = k.fill || { kind: "none" }, lamp = k.lamp;
      // mask: the scene picture keeps, in its fourth channel, how much of each pixel is furniture. The glow of the
      // scene is held back there, so a lamp behind a plate does not shine through the plate.
      // mat: a picture of the place's own metal (a texture that repeats), so its furniture is made of what its walls are made of
      f.push({ prog: "panel", target: "scene", mesh: "quad", blend: "premul", mask: true, tex: k.mat ? { uScene: "@s3", uMat: k.mat } : { uScene: "@s3" },
        u: { ...common, uGrow: 1, uCam: [f.cam.x, f.cam.y], uTime: f.t, uPx: view.scale, uSeed: s.seed, uMatA: k.mat ? [1, k.matScale ?? 360, k.matGain ?? 1.5, k.matMix ?? 1] : [0, 1, 1, 0],
          uRivet: r ? [r.pitch ?? 44, r.r ?? 3, r.inset ?? (k.frame ?? 16) * 0.5, r.kind ?? 1] : [1, 1, 1, 0],
          uGusset: g ? [g.len ?? 40, g.bolt ?? 4, 1, 0] : [0, 0, 0, 0],
          uFrameA: [METAL[k.metal] ?? 0, k.rough ?? 0.5, k.wear ?? 0.6, k.patina ?? 0.6], uFrameC: k.tint || [1, 1, 1],
          uFillA: [FILL[fl.kind] ?? 0, fl.opacity ?? 0.9, fl.sheen ?? 1, fl.scale ?? 1], uFillC: [...(fl.color || [0.2, 0.15, 0.1]), fl.extra ?? 0],
          uState: [press, s.hover.x, s.lamp.x, m.alpha],
          uDial: fl.kind !== "dial" ? [0, 0, 0, 0] : fl.clock ? [((p.value ?? 0) / 720) * TAU, (((p.value ?? 0) % 60) + (s.sec % 60) / 60) / 60 * TAU, reduced ? -1 : (s.tick.x / 60) * TAU, 1] : [s.value.x, 0, 0, 0],
          uLamp: lamp ? [lamp.x < 0 ? p.w + lamp.x : lamp.x, lamp.y == null ? p.h / 2 : lamp.y < 0 ? p.h + lamp.y : lamp.y, Math.max(lamp.r ?? 4, (lamp.rh || 0) * Math.min(p.h, p.w / 4)), 1] : [0, 0, 1, 0], uLampC: lamp?.color || [1, 0.45, 0.12],
          uLP: f.lights.p, uLC: f.lights.c, uAmb: f.lights.amb, uSky: f.lights.sky } });
    }
    return dom;
  }

  /* ---- particles ---- */
  function stepEmitter(em, dt) {
    if (reduced && em.warmed) return;
    const f = { t: time, ch: Object.fromEntries(Object.entries(ch).map(([n, v]) => [n, typeof v === "number" ? v : v.x])), view, box: core.box, random, k: Math.min(view.w, view.h) / 900 };
    const run = (h) => {
      em.acc += Math.max(0, em.rate(f)) * h * quality.particles;
      while (em.acc >= 1 && em.list.length < em.max) { em.acc -= 1; const p = em.spawn(f); if (p) em.list.push({ age: 0, life: 1, vx: 0, vy: 0, size: 4, turn: 0, spin: 0, color: [1, 1, 1], a: 1, grow: 0, drag: 0, gx: 0, gy: 0, ...p }); }
      if (em.acc > 4) em.acc = 4;
      for (let i = em.list.length - 1; i >= 0; i--) { const p = em.list[i]; p.age += h; if (p.age >= p.life) { em.list.splice(i, 1); continue; }
        p.vx += p.gx * h - p.vx * p.drag * h; p.vy += p.gy * h - p.vy * p.drag * h; p.x += p.vx * h; p.y += p.vy * h; p.size += p.grow * h; p.turn += p.spin * h; if (em.move) em.move(p, f, h); }
    };
    if (!em.warmed) { em.warmed = true; const n = em.warm ?? 60; for (let i = 0; i < n; i++) run(1 / 20); } else run(dt);
  }
  function drawParticles(f, layer) {
    for (const add of [false, true]) {
      const list = []; for (const em of emitters) if (em.layer === layer && (em.kind === 0) === add) for (const p of em.list) list.push([em, p]);
      if (!list.length) continue;
      const data = new Float32Array(list.length * 6 * 14), corners = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]];
      let o = 0;
      for (const [em, p] of list) {
        const u = p.age / p.life, fade = smooth(0, em.fadeIn ?? 0.12, u) * (1 - smooth(em.fadeOut ?? 0.6, 1, u)), speed = Math.hypot(p.vx, p.vy);
        const turn = em.kind === 0 ? Math.atan2(p.vy, p.vx) : p.turn, stretch = em.kind === 0 ? Math.min(6, speed * (em.streak ?? 0.012)) : 0;
        const sh = f.shift(em.depth ?? 1);
        for (const c of corners) { data[o++] = p.x + sh[0]; data[o++] = p.y + sh[1]; data[o++] = p.size; data[o++] = turn; data[o++] = c[0]; data[o++] = c[1]; data[o++] = em.kind; data[o++] = u;
          data[o++] = p.color[0]; data[o++] = p.color[1]; data[o++] = p.color[2]; data[o++] = p.a * fade; data[o++] = stretch; data[o++] = p.seed ?? 0; }
      }
      f.push({ prog: "part", target: "scene", mesh: { dyn: data, attrs: [["aA", 4], ["aB", 4], ["aC", 4], ["aD", 2]], count: list.length * 6 }, blend: add ? "add" : "premul", tex: {}, u: { uView: [view.w, view.h], uTime: f.t } });
    }
  }

  if (scene.setup) scene.setup(core);
  return core;
}
