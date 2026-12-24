/* Lips that follow the voice.

   Nothing is asked of a server and the voice never waits for this. Every spoken clip is already here, whole, before it
   plays, so the page can listen to it first: which sound is made in each hundredth of a second (a small net that has
   learned this man's voice), what lips make that sound, and which real pictures of his mouth, in which order, come
   closest while still moving the way a mouth moves. Those pictures are laid over a film of the man looking at you, in
   the place where his head is at that moment.

   The film, the mouths and the net are made by scripts/stage/lips/ (docs/SILO-LIPS.md says how). */

const RATE = 16000, WIN = 400, HOP = 160, FFT = 512, BANDS = 32, AROUND = 14, FPS = 25;
const LEAD = 0.055;      // lips are in place a little before the sound, as they are on a real face
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer;
const floats = (s) => new Float32Array(bytes(s));

/* ----- what is heard: 32 bands of loudness, a hundred times a second ----- */
const hann = Float32Array.from({ length: WIN }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / WIN));
const bandsOf = (() => {
  const mel = (f) => 2595 * Math.log10(1 + f / 700), hz = (m) => 700 * (10 ** (m / 2595) - 1), lo = mel(80), hi = mel(7600);
  const edge = Array.from({ length: BANDS + 2 }, (_, i) => (hz(lo + ((hi - lo) * i) / (BANDS + 1)) * FFT) / RATE);
  return Array.from({ length: BANDS }, (_, b) => { const [a, c, d] = edge.slice(b, b + 3), out = []; for (let k = Math.ceil(a); k < d; k++) { const w = Math.min((k - a) / (c - a), (d - k) / (d - c)); if (w > 0) out.push(k, w); } return Float64Array.from(out); });
})();
const cos = Float64Array.from({ length: FFT / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / FFT)), sin = Float64Array.from({ length: FFT / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / FFT));
const flip = Uint16Array.from({ length: FFT }, (_, i) => { let r = 0; for (let b = 0; b < 9; b++) r |= ((i >> b) & 1) << (8 - b); return r; });
const re = new Float64Array(FFT), im = new Float64Array(FFT), power = new Float64Array(FFT / 2 + 1);
function bands(pcm, i, out, at) {
  re.fill(0); im.fill(0);
  for (let k = 0, p = i * HOP - WIN / 2; k < WIN; k++, p++) re[flip[k]] = p >= 0 && p < pcm.length ? pcm[p] * hann[k] : 0;
  for (let size = 2; size <= FFT; size *= 2) for (let half = size / 2, step = FFT / size, s = 0; s < FFT; s += size) for (let k = 0; k < half; k++) {
    const a = s + k, b = a + half, c = cos[k * step], d = sin[k * step], x = re[b] * c + im[b] * d, y = im[b] * c - re[b] * d;
    re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y;
  }
  for (let k = 0; k <= FFT / 2; k++) power[k] = re[k] * re[k] + im[k] * im[k];
  for (let b = 0; b < BANDS; b++) { let s = 0; const w = bandsOf[b]; for (let k = 0; k < w.length; k += 2) s += power[w[k]] * w[k + 1]; out[at + b] = Math.max(-9, Math.log(s + 1e-5)); }
}

/* ----- the net and the man, unpacked once ----- */
export function unpack(data) {
  const layer = (l) => { const w = new Int8Array(bytes(l.w)), s = floats(l.s), n = s.length, m = w.length / n, t = new Float32Array(w.length); for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) t[j * m + i] = w[i * n + j] * s[j]; return { w: t, b: floats(l.b), n, m }; };
  const e = data.ears; return { mu: floats(e.mu), sd: floats(e.sd), one: layer(e.one), two: layer(e.two), sounds: e.sounds, lips: e.sounds.indexOf("P"), pull: data.pull };
}
export function man(d) {
  const want = floats(d.want), shape = floats(d.shape), look = floats(d.look), next = new Int16Array(bytes(d.next)), n = next.length, L = look.length / n, far = new Float32Array(n * n);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { let s = 0; for (let k = 0; k < L; k++) s += (look[a * L + k] - look[b * L + k]) ** 2; far[a * n + b] = s; }
  // the cost of showing picture b after picture a: nothing if b came next in life, more the less they look alike
  const step = new Float32Array(n * n);
  for (let a = 0; a < n; a++) { const f = next[a] >= 0 ? next[a] : a; for (let b = 0; b < n; b++) step[b * n + a] = 0.12 * (5 * far[f * n + b] + (f === b ? 0 : 1) + (a === b ? 1.5 : 0)); }
  return { ...d, want, shape, next, step, n, pose: floats(d.pose) };
}

/* The whole way from sound to pictures. A generator, so that a long clip can be worked through in small bites
   between two frames of the scene. It ends with one picture number for each 25th of a second. */
export function* follow(pcm, ear, who) {
  const T = Math.floor(pcm.length / HOP) + 1, S = ear.sounds.length, heard = new Float32Array(T * BANDS), p = new Float32Array(T * S);
  for (let i = 0; i < T; i++) { bands(pcm, i, heard, i * BANDS); if (i % 40 === 39) yield; }
  const x = new Float32Array(ear.mu.length), h = new Float32Array(ear.one.n);
  for (let i = 0; i < T; i++) {
    for (let k = -AROUND, q = 0; k <= AROUND; k += 2) { const r = Math.min(T - 1, Math.max(0, i + k)) * BANDS; for (let b = 0; b < BANDS; b++, q++) x[q] = (heard[r + b] - ear.mu[q]) / ear.sd[q]; }
    const { w, b, n, m } = ear.one; for (let j = 0; j < n; j++) { let s = b[j]; for (let k = 0, o = j * m; k < m; k++) s += w[o + k] * x[k]; h[j] = s > 0 ? s : 0; }
    let top = -1e9, sum = 0; const o2 = ear.two;
    for (let j = 0; j < S; j++) { let s = o2.b[j]; for (let k = 0, o = j * o2.m; k < o2.m; k++) s += o2.w[o + k] * h[k]; p[i * S + j] = s; if (s > top) top = s; }
    for (let j = 0; j < S; j++) sum += p[i * S + j] = Math.exp((p[i * S + j] - top) * 1.5);
    for (let j = 0; j < S; j++) p[i * S + j] /= sum;
    if (i % 16 === 15) yield;
  }
  // the lips each picture should have: every sound near by pulls on them, some harder and longer than others
  const F = Math.ceil((T * FPS) / 100), A = 4, goal = new Float32Array(F * A), must = new Float32Array(F), pull = ear.pull.map(([a, before, after]) => Float32Array.from({ length: 29 }, (_, k) => { const t = (k - 14) / 100; return (a * Math.exp(-0.5 * (t / (t < 0 ? after : before)) ** 2)) / 5; }));
  const shut = Float32Array.from({ length: 29 }, (_, k) => Math.exp(-0.5 * ((k - 14) / 1.8) ** 2) / 1.8);
  for (let f = 0; f < F; f++) {
    let sum = 1e-6, closed = 0; const c = Math.round((f / FPS + LEAD) * 100);
    for (let k = 0; k < 29; k++) { const i = Math.min(T - 1, Math.max(0, c + k - 14)) * S; closed += p[i + ear.lips] * shut[k]; for (let j = 0; j < S; j++) { const w = p[i + j] * pull[j][k]; sum += w; for (let a = 0; a < A; a++) goal[f * A + a] += w * who.want[j * A + a]; } }
    for (let a = 0; a < A; a++) goal[f * A + a] /= sum;
    closed = Math.min(1, closed); must[f] = 1 + 3 * closed; goal[f * A] += (who.want[ear.lips * A] - goal[f * A]) * closed;      // M, B and P always meet
  }
  yield;
  // the best run of real pictures through those lips
  const n = who.n, back = new Int16Array(F * n); let cost = new Float32Array(n), then = new Float32Array(n);
  for (let f = 0; f < F; f++) {
    for (let b = 0; b < n; b++) {
      let d = must[f] * (goal[f * A] - who.shape[b * A]) ** 2; for (let a = 1; a < A; a++) d += (goal[f * A + a] - who.shape[b * A + a]) ** 2;      // lips that must meet count for more than a smooth run
      if (f) { let best = 1e9, at = 0; for (let a = 0, r = b * n; a < n; a++) { const v = cost[a] + who.step[r + a]; if (v < best) { best = v; at = a; } } d += best; back[f * n + b] = at; }
      then[b] = d;
    }
    [cost, then] = [then, cost]; if (f % 12 === 11) yield;
  }
  const run = new Int16Array(F); let b = 0; for (let a = 1; a < n; a++) if (cost[a] < cost[b]) b = a;
  for (let f = F - 1; f >= 0; f--) { run[f] = b; b = back[f * n + b]; }
  return run;
}
const all = (g) => { for (;;) { const s = g.next(); if (s.done) return s.value; } };
export const followNow = (pcm, ear, who) => all(follow(pcm, ear, who));

/* ----- on the page ----- */
const breath = () => new Promise((r) => setTimeout(r, 0));
async function gently(g) { for (let t = performance.now(); ;) { const s = g.next(); if (s.done) return s.value; if (performance.now() - t > 5) { await breath(); t = performance.now(); } } }
const pcmOf = async (blob) => { const C = window.OfflineAudioContext || window.webkitOfflineAudioContext, b = await new C(1, 1, RATE).decodeAudioData(await blob.arrayBuffer()); return b.getChannelData(0); };

/* open("/assets/…/silo/", ["cmd"], small) gives, once everything is here: hear(blob, id) when a clip arrives, say(blob,
   clock, id) when it starts to play (clock tells how far it is, in seconds, or null when it is over), show(id, canvas)
   to put a man on a canvas (it gives back the way to take him off), has(id) and shut(). small: the half-size film and
   mouths, which are all that a phone's monitor can show. */
export async function open(base, ids, small) {
  const need = async (f) => { const r = await fetch(base + f); if (!r.ok) throw new Error(f); return r; };
  const data = await (await need(`lips.json${new URL(import.meta.url).search}`)).json(), ear = unpack(data), men = {}, runs = new WeakMap(), urls = [], s = small ? "-s" : "";
  for (const id of ids) {
    if (!data[id]) continue;
    const m = man(data[id]), [film, still, lips] = await Promise.all([`${m.film}${s}.mp4`, `${m.film}${s}.jpg`, `${m.lips}${s}.webp`].map((f) => need(`${f}?v=${data[id].v}`).then((r) => r.blob())));
    m.url = URL.createObjectURL(new Blob([film], { type: "video/mp4" })); urls.push(m.url);
    m.still = await createImageBitmap(still); m.sheet = await createImageBitmap(lips); m.k = small ? 0.5 : 1; men[id] = m;
  }
  let now = null;      // the clip that is playing: { blob, clock }
  /* A clip that comes in while another plays is worked through at once, in small bites. The first clip of a turn is not
     touched before it has begun to play: getting his first word out is worth more than a fiftieth of a second of lips. */
  const hear = async (blob, id) => {
    const m = men[id]; if (!m || !blob || runs.has(blob)) return;
    const got = { run: null, id }; runs.set(blob, got);
    try {
      const pcm = await pcmOf(blob), first = RATE * 1.6;
      if (now && now.blob === blob && pcm.length > first * 1.5) got.run = followNow(pcm.subarray(0, first), ear, m);      // he is talking already: the opening words first, then all of it
      got.run = await gently(follow(pcm, ear, m)); m.ok = true;
    } catch { m.deaf = !m.ok; }      // if not even one clip can be taken apart here, the film loops stand in for him
  };
  const mouth = (id, m) => { const r = now && runs.get(now.blob); if (!r || !r.run || r.id !== id) return m.rest; const t = now.clock(); return t == null ? m.rest : r.run[Math.min(r.run.length - 1, Math.max(0, Math.round(t * FPS)))]; };
  const show = (id, canvas) => {
    const m = men[id], [W, H] = m.size, [tw, th, cols] = m.tile, half = m.pose.length / 4, round = 2 * half - 2, pen = canvas.getContext("2d"), v = document.createElement("video");
    // One mouth at a time is cut from the sheet on this small canvas, by the processor: the whole sheet (52 MB unpacked) never goes to the graphics chip, only the mouth does.
    const patch = new OffscreenCanvas(tw, th), ink = patch.getContext("2d", { willReadFrequently: true }), oval = new OffscreenCanvas(tw, th), o = oval.getContext("2d", { willReadFrequently: true }), [cx, cy, rx, ry, turn] = m.oval, g = o.createRadialGradient(0, 0, 0, 0, 0, 1.3);
    for (let i = 0; i <= 20; i++) { const r = (i / 20) * 1.3, s = Math.min(1, Math.max(0, (1.2 - r) / 0.4)); g.addColorStop(i / 20, `rgba(0,0,0,${(s * s * (3 - 2 * s)).toFixed(3)})`); }
    o.translate(cx, cy); o.rotate((turn * Math.PI) / 180); o.scale(rx, ry); o.fillStyle = g; o.fillRect(-2, -2, 4, 4);
    canvas.width = W * m.k; canvas.height = H * m.k;
    Object.assign(v, { src: m.url, muted: true, loop: true, playsInline: true, autoplay: true }); v.play()?.catch?.(() => {});
    let was = m.rest, off = false, timer = 0, last = 0;
    const tile = (i) => ink.drawImage(m.sheet, (i % cols) * tw * m.k, Math.floor(i / cols) * th * m.k, tw * m.k, th * m.k, 0, 0, tw, th);
    const draw = (time) => {
      const alive = v.readyState > 1, f = alive ? Math.round((time ?? v.currentTime) * FPS) % round : 0, at = (f < half ? f : round - f) * 4, [c, s, x, y] = m.pose.subarray(at, at + 4), i = mouth(id, m);
      pen.setTransform(m.k, 0, 0, m.k, 0, 0); pen.drawImage(alive ? v : m.still, 0, 0, W, H);
      ink.globalCompositeOperation = "source-over"; ink.globalAlpha = 1; tile(i);
      if (i !== was && m.next[was] !== i) { ink.globalAlpha = 0.5; tile(m.next[was] >= 0 ? m.next[was] : was); ink.globalAlpha = 1; }      // a cut between two pictures is softened for one frame
      ink.globalCompositeOperation = "destination-in"; ink.drawImage(oval, 0, 0); was = i;
      pen.setTransform(c * m.k, s * m.k, -s * m.k, c * m.k, x * m.k, y * m.k); pen.drawImage(patch, 0, 0);
      canvas.dataset.lips = i;
    };
    const tick = (_, meta) => { if (off) return; last = performance.now(); draw(meta.mediaTime); v.requestVideoFrameCallback(tick); };
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(tick);
    // where the film cannot run, or gives no word of its frames, the mouth still moves
    timer = setInterval(() => { if (performance.now() - last > 110) draw(); }, 40); draw();
    return () => { off = true; clearInterval(timer); v.pause(); v.removeAttribute("src"); v.load(); };
  };
  return {
    hear: (blob, id) => { if (now && now.clock() != null) hear(blob, id); },
    say: (blob, clock, id) => { now = { blob, clock }; hear(blob, id); },
    show, has: (id) => Boolean(men[id] && !men[id].deaf),
    shut: () => { now = null; urls.forEach((u) => URL.revokeObjectURL(u)); for (const m of Object.values(men)) { m.sheet.close(); m.still.close(); } },
  };
}
