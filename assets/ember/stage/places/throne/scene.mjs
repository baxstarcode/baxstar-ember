/* Place 1: The Furnace Throne.
   A brass skull the size of a building, a furnace in her chest, enthroned in a foundry hall.
   Layers, far to near: the hall, a slow wheel, Ember, sparks and steam, the brass console. */

const HERO = [1817, 2272];
// where things are on her picture, as fractions of its width and height
const FURNACE = [0.5005, 0.8407], MOUTH = [0.5, 0.566], EYE_L = [0.3772, 0.3335], EYE_R = [0.6218, 0.3335];

export function heroRect(box) {
  // The page gives the free space above the text window. The bottom of her furnace door sits on the
  // bottom of that box; her shoulders run on below it, behind the console. In a narrow box (she has
  // stepped aside for a drawer) she is as wide as the box and still stands on its bottom edge.
  const h = Math.min(box.h / 0.945, box.w * HERO[1] / HERO[0]), w = h * HERO[0] / HERO[1];
  return [box.x + box.w / 2 - w / 2, box.y + box.h - h * 0.945, w, h];
}
const at = (r, uv) => [r[0] + uv[0] * r[2], r[1] + uv[1] * r[3]];

const brass = { metal: "brass", rough: 0.5, wear: 0.7, patina: 0.75 };
const iron = { metal: "iron", rough: 0.55, wear: 0.55, patina: 0.6 };

export default {
  id: "throne",
  assets: 2,          // raise when a picture of this place changes, so browsers fetch it again
  name: "The Furnace Throne",
  heroRect,
  face: [0.27, 0.06, 0.46, 0.56],          // her face inside her picture: what must stay in view and uncovered
  textures: {
    hall: { src: "hall.webp", phone: "hall-phone.webp", size: [2720, 1530], mips: true },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
    inner: { src: "inner.webp" },
  },
  ambient: [0.115, 0.095, 0.075],
  sky: [0.62, 0.52, 0.40],        // what polished metal mirrors from overhead: the hall's warm skylights
  camera: { x: 30, y: 18, glass: 1 },
  grade: { exposure: 1.0, contrast: 1.06, saturation: 1.04, bloom: 0.85, vignette: 0.62, vignetteReach: 0.36, grain: 0.04, lift: [0.012, 0.007, 0.004], gain: [1.02, 0.99, 0.95] },

  /* Furniture. frame, bevel and bead are in CSS px; the page reads --stage-<name>-frame for its padding. */
  skins: {
    console: { ...iron, wear: 0.8, radius: 2, frame: 16, bevel: 7, bead: 3, rivet: { pitch: 64, r: 3.6, inset: 8, kind: 1 }, fill: { kind: "plate", color: [1.9, 1.75, 1.6], scale: 232 }, shadow: { y: -10, blur: 40, a: 0.75 } },
    window: { ...brass, radius: 13, frame: 26, bevel: 8, bead: 5.5, rivet: { pitch: 54, r: 3.6, inset: 14, kind: 1 }, gusset: { len: 58, bolt: 5 },
      fill: { kind: "glass", color: [0.17, 0.12, 0.085], opacity: 0.9, sheen: 1 }, shadow: { y: 12, blur: 34, a: 0.75 } },
    reading: { ...brass, radius: 11, frame: 18, bevel: 6, bead: 4, rivet: { pitch: 46, r: 2.9, inset: 9.5, kind: 1 }, gusset: { len: 38, bolt: 3.8 },
      fill: { kind: "glass", color: [0.17, 0.12, 0.085], opacity: 0.84, sheen: 1.4 }, shadow: { y: 10, blur: 28, a: 0.7 } },
    drawer: { ...brass, radius: 12, frame: 18, bevel: 6, bead: 4.5, rivet: { pitch: 50, r: 3, inset: 10, kind: 1 }, gusset: { len: 44, bolt: 4.2 },
      fill: { kind: "glass", color: [0.14, 0.098, 0.066], opacity: 0.972, sheen: 0.8 }, shadow: { y: 16, blur: 44, a: 0.8 } },
    key: { ...brass, radius: 7, frame: 6, bevel: 3.6, bead: 1.8, fill: { kind: "enamel", color: [0.085, 0.062, 0.046] }, shadow: { y: 3, blur: 8, a: 0.6 }, press: true,
      lamp: { x: 17, r: 4.6, rh: 0.115, color: [1, 0.5, 0.14] } },      // rh: the lamp grows with a taller key
    chip: { ...brass, rough: 0.42, radius: 6, frame: 4.6, bevel: 3, bead: 1.4, fill: { kind: "enamel", color: [0.10, 0.072, 0.052] }, shadow: { y: 2, blur: 6, a: 0.55 }, press: true },
    go: { metal: "copper", rough: 0.4, wear: 0.85, patina: 0.3, radius: 8, frame: 6, bevel: 3.6, bead: 1.8, fill: { kind: "enamel", color: [0.62, 0.17, 0.05] }, shadow: { y: 3, blur: 9, a: 0.6 }, press: true },
    strut: { ...brass, rough: 0.46, patina: 0.9, radius: 7, frame: 7, bevel: 7, bead: 0.01, fill: { kind: "plate", color: [0.9, 0.8, 0.7] }, shadow: { y: 6, blur: 14, a: 0.5 } },
    // the brass housing around the whole screen
    bezel: { ...brass, rough: 0.5, wear: 0.8, patina: 0.9, radius: 0, frame: 9, bevel: 4, bead: 2.2, rivet: { pitch: 96, r: 2.4, inset: 4.6, kind: 1 }, fill: { kind: "none" } },
    // two round instruments on the posts: her fire, and the time
    dial: { ...brass, rough: 0.36, wear: 0.9, patina: 0.5, radius: 999, frame: 11, bevel: 5, bead: 2.6, fill: { kind: "dial", color: [0.93, 0.85, 0.66] }, shadow: { y: 8, blur: 20, a: 0.75 } },
    clock: { ...brass, rough: 0.36, wear: 0.9, patina: 0.5, radius: 999, frame: 11, bevel: 5, bead: 2.6, fill: { kind: "dial", clock: true, color: [0.93, 0.85, 0.66] }, shadow: { y: 8, blur: 20, a: 0.75 } },
    // thinner furniture for a phone
    "window-s": { ...brass, radius: 9, frame: 13, bevel: 4.5, bead: 3, rivet: { pitch: 40, r: 2.2, inset: 7, kind: 1 }, fill: { kind: "glass", color: [0.16, 0.115, 0.08], opacity: 0.9, sheen: 1 }, shadow: { y: 8, blur: 22, a: 0.75 } },
    "reading-s": { ...brass, radius: 7, frame: 8, bevel: 3.4, bead: 2, fill: { kind: "glass", color: [0.15, 0.105, 0.07], opacity: 0.88, sheen: 1 }, shadow: { y: 5, blur: 14, a: 0.7 } },
    "drawer-s": { ...brass, radius: 9, frame: 11, bevel: 4, bead: 2.6, rivet: { pitch: 40, r: 2.1, inset: 6, kind: 1 }, fill: { kind: "glass", color: [0.15, 0.105, 0.07], opacity: 0.96, sheen: 0.8 }, shadow: { y: 10, blur: 30, a: 0.8 } },
    // the engraved plate under her that says what she is doing
    plate: { ...brass, rough: 0.4, wear: 0.9, patina: 0.35, radius: 5, frame: 4.5, bevel: 2.8, bead: 1.2, fill: { kind: "enamel", color: [0.075, 0.05, 0.035] }, shadow: { y: 3, blur: 8, a: 0.65 } },
  },

  lights(f) {
    const box = f.box("ember"); if (!box) return [];
    const r = heroRect(box), fu = at(r, FURNACE), mo = at(r, MOUTH), heat = Math.max(0, f.ch.heat), flick = 0.9 + 0.2 * Math.sin(f.t * 11.3) * Math.sin(f.t * 7.1 + 1);
    return [
      { x: fu[0], y: fu[1], z: r[2] * 0.3, reach: r[2] * 0.95, color: [1, 0.5, 0.16], power: (0.35 + 1.9 * heat) * flick },
      { x: mo[0], y: mo[1] - r[3] * 0.1, z: r[2] * 0.32, reach: r[2] * 0.7, color: [1, 0.42, 0.12], power: 0.12 + 0.9 * f.ch.eye * 0.6 + 0.7 * f.ch.mouth * 0.5 },
      { x: f.view.w * 0.5, y: -f.view.h * 0.35, z: 420, reach: f.view.w * 0.9, color: [0.62, 0.52, 0.42], power: 0.55 },
      { x: f.view.w * 0.5, y: f.view.h * 1.2, z: 300, reach: f.view.w * 0.5, color: [1, 0.12, 0.05], power: 0.9 * f.ch.alarm * (0.6 + 0.4 * Math.sin(f.t * 6)) },
    ];
  },

  build(f) {
    const box = f.box("ember"), far = f.box("far") || { x: 0, y: 0, w: f.view.w, h: f.view.h };
    const heat = Math.max(0, f.ch.heat);
    const r = box ? heroRect(box) : null, fu = r ? at(r, FURNACE) : [f.view.w / 2, f.view.h * 0.7];
    f.plate({ tex: "hall", size: [2720, 1530], rect: [far.x, far.y, far.w, far.h], focus: [0.5, 0.44], depth: 0.28, zoom: 1.07, gain: 0.74, tint: [1, 0.96, 0.9], soft: f.tier === "phone" ? 0.6 : 0.9, light: 0.75, clear: true,
      fog: { amount: 0.10 + 0.05 * heat, scale: 1.1, drift: 0.018, lift: 0.9, color: [0.16, 0.105, 0.07] },
      haze: r ? { x: fu[0], y: fu[1] - r[3] * 0.2, r: r[2] * 0.42, k: 0.0035 * (0.4 + heat) } : null,
      fade: far.h < f.view.h - 2 ? [0, 0, 0, far.h * 0.22] : [0, 0, 0, 0] });
    if (!r) return;
    f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", innerTex: "inner",
      depth: 0.34, distance: 2.4, pivot: [0.5, 0.36, 0.25], turn: 1,
      regions: [[FURNACE[0], FURNACE[1], 0.118, 0.094], [MOUTH[0], MOUTH[1], 0.16, 0.062], [EYE_L[0], EYE_L[1], 0.056, 0.0448], [EYE_R[0], EYE_R[1], 0.056, 0.0448]],
      inner: [0.3302, 0.4974, 0.3467, 0.2245], jaw: { y: 0.4621, depth: 0.15, rest: 0, open: 0.115 },
      spin: [[0.6363, 0.1452, 0.0385, f.t * (0.5 + 2.2 * f.ch.work)]],
      hot: [1, 0.55, 0.16], cool: [0.55, 0.5, 0.45], coolDir: [-0.45 - f.cam.x * 0.5, -0.55, 0.7, 0.35] });
  },

  setup(core) {
    const R = () => { const b = core.box("ember"); return b ? heroRect(b) : null; };
    // sparks thrown out of the furnace; more when she works or speaks
    core.emitter({ kind: 0, max: 90, layer: "mid", depth: 0.75, streak: 0.016, fadeIn: 0.02, fadeOut: 0.5, warm: 40,
      rate: (f) => (R() ? 2 + 26 * Math.max(0, f.ch.heat - 0.2) + 20 * f.ch.voice : 0),
      spawn(f) { const r = R(), p = at(r, FURNACE), a = -Math.PI / 2 + (f.random() - 0.5) * 1.5, v = r[2] * (0.25 + 0.5 * f.random());
        return { x: p[0] + (f.random() - 0.5) * r[2] * 0.12, y: p[1] + (f.random() - 0.3) * r[2] * 0.06, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gy: r[2] * 0.22, drag: 0.9, life: 0.7 + f.random() * 1.1, size: (1.1 + f.random() * 1.6) * f.k + 0.6, color: [1, 0.5 + 0.3 * f.random(), 0.15], a: 0.9 }; } });
    // embers that float up past her face
    core.emitter({ kind: 0, max: 46, layer: "front", depth: 1.25, streak: 0.004, fadeIn: 0.15, fadeOut: 0.55, warm: 120,
      rate: () => (R() ? 3.2 : 0),
      spawn(f) { const r = R(); return { x: r[0] + f.random() * r[2], y: r[1] + r[3] * (0.55 + 0.5 * f.random()), vx: (f.random() - 0.5) * 16, vy: -(18 + 30 * f.random()), life: 5 + 5 * f.random(), size: (1.0 + 1.5 * f.random()) * f.k + 0.5, color: [1, 0.42 + 0.3 * f.random(), 0.1], a: 0.55 + 0.4 * f.random(), seed: f.random() }; },
      move(p, f, h) { p.vx += Math.sin(f.t * 0.9 + p.seed * 20) * 9 * h; } });
    // steam from the collar, rolling up and out when she thinks, bursting when something fails
    core.emitter({ kind: 1, max: 34, layer: "mid", depth: 0.85, fadeIn: 0.2, fadeOut: 0.35, warm: 80,
      rate: (f) => (R() ? 1.3 + 7 * f.ch.work + 16 * f.ch.alarm : 0),
      spawn(f) { const r = R(), side = f.random() < 0.5 ? -1 : 1;
        return { x: r[0] + r[2] * (0.5 + side * (0.19 + 0.06 * f.random())), y: r[1] + r[3] * (0.66 + 0.05 * f.random()), vx: side * (10 + 26 * f.random()), vy: -(20 + 34 * f.random()), drag: 0.25, life: 3.2 + 2.6 * f.random(), size: r[2] * (0.05 + 0.04 * f.random()), grow: r[2] * 0.05, spin: (f.random() - 0.5) * 0.5, turn: f.random() * 6, color: [0.62, 0.52, 0.44], a: 0.11 + 0.08 * f.random(), seed: f.random() }; } });
    // dust in the light, near the glass
    core.emitter({ kind: 2, max: 40, layer: "front", depth: 1.7, fadeIn: 0.25, fadeOut: 0.6, warm: 200,
      rate: () => 2.2,
      spawn(f) { return { x: f.random() * f.view.w, y: f.random() * f.view.h * 0.9, vx: (f.random() - 0.5) * 8, vy: -2 - 5 * f.random(), life: 9 + 8 * f.random(), size: (1.2 + 3.2 * f.random() * f.random()) * f.k + 0.4, color: [1, 0.78, 0.5], a: 0.07 + 0.1 * f.random() }; } });
  },
};
