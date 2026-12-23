/* Place 2: The Ice House.
   A fish house on the lake at night. Ember is the stove: a potbelly with a brass skull for a door, an ice
   hole glowing at her feet. The window behind shows the northern lights, and they move. The text window is
   the logbook on the bench, lit by a lantern: dark ink on paper, the one bright surface in a dark room.
   Layers, far to near: the cabin, the lights in its window, the stove, mist and ice dust, wood and frost glass. */

const HERO = [1664, 2496];
const FACE = [0.50, 0.505], MOUTH = [0.515, 0.565], EYE_L = [0.435, 0.463], EYE_R = [0.568, 0.468], HOLE = [0.405, 0.836];

export function heroRect(box, shape) {
  // A computer, and a phone on its side: the whole stove, its pipe leaving through the top of the screen and the
  // ice hole on the floor. A squarer window: most of it. A phone upright: the stove's body fills the box.
  // The page's stylesheet repeats these three numbers (--hero-k, --hero-up, --hero-cx) for her button.
  const [k, up, cx] = shape === "tall" ? [1 / 0.60, 0.17, 0.5] : shape === "square" ? [1 / 0.87, 0.10, 0.62] : [1.08, 0.055, 0.55];
  const h = box.h * k, w = h * HERO[0] / HERO[1];
  return [box.x + box.w * cx - w / 2, box.y - up * h, w, h];
}
const at = (r, uv) => [r[0] + uv[0] * r[2], r[1] + uv[1] * r[3]];
const wood = { metal: "wood", rough: 0.8, wear: 0.5, patina: 0.5 };
const iron = { metal: "steel", rough: 0.5, wear: 0.7, patina: 0.4 };
const frost = (opacity) => ({ kind: "frost", color: [0.075, 0.115, 0.14], opacity, sheen: 1 });

const AURORA_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uMask;     // r: the window's glass, g: the part of it that is sky
uniform vec4 uUV; uniform float uTime;
uniform vec4 uAurora;        // strength, speed, warmth (0 green and teal .. 1 rose), flicker
void main(){
  vec2 uv = vQ*uUV.xy + uUV.zw; vec3 m = texture(uMask, uv).rgb;
  if (m.r < 0.004) { o = vec4(0.0); return; }
  float t = uTime*uAurora.y;
  float foot = 0.245 + 0.095*(fbm(vec2(uv.x*2.6 - t*0.045, t*0.06)) - 0.5)*2.0;          // where the curtain ends, along the window
  float x = uv.x*34.0 + fbm(vec2(uv.x*2.2 + t*0.05, uv.y*1.3 - t*0.03))*9.0;
  float rays = pow(vnoise(vec2(x, t*0.4)), 1.6) * (0.6 + 0.4*vnoise(vec2(x*2.7, uv.y*9.0 - t*0.8)));
  float fall = smoothstep(foot + 0.018, foot - 0.012, uv.y) * smoothstep(0.085, foot - 0.02, uv.y);
  float veil = fbm(vec2(uv.x*3.5 + t*0.07, uv.y*2.0 + t*0.02)) * smoothstep(0.36, 0.16, uv.y);
  vec3 c = mix(vec3(0.16, 1.0, 0.52), vec3(0.10, 0.72, 0.95), vnoise(vec2(uv.x*3.0 + 5.0, t*0.1)));
  c = mix(c, vec3(0.95, 0.22, 0.5), clamp(uAurora.z + 0.4*smoothstep(foot - 0.05, foot - 0.17, uv.y), 0.0, 1.0)*0.85);
  float a = (fall*rays*0.62 + veil*0.10) * uAurora.x * (1.0 - uAurora.w*0.6*step(0.6, vnoise(vec2(uTime*11.0, 3.0))));
  o = vec4(c*a*m.g + c*0.012*m.r*uAurora.x, 0.0);
}`;
const WATER_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform float uTime; uniform vec4 uColor;
void main(){
  vec2 q = vQ*2.0 - 1.0; float r = length(q), a = smoothstep(1.0, 0.25, r);
  float c = fbm(q*vec2(3.0, 5.0) + vec2(uTime*0.22, -uTime*0.16)) * fbm(q*vec2(5.0, 8.0) - vec2(uTime*0.18, uTime*0.27));
  o = vec4(uColor.rgb * a * (0.10 + 2.6*c) * uColor.a, 0.0);
}`;

export default {
  id: "icehouse",
  name: "The Ice House",
  assets: 1,
  heroRect,
  face: [0.335, 0.40, 0.33, 0.21],         // her face inside her picture: what must stay in view and uncovered
  textures: {
    cabin: { src: "cabin.webp", phone: "cabin-phone.webp", size: [2720, 1530], mips: true },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
    panes: { src: "panes.webp" },
  },
  // programs of this place's own; the engine hands over its shared pieces of GLSL
  shaders: (GLSL) => ({ aurora: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + AURORA_FS }, water: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + WATER_FS } }),
  ambient: [0.085, 0.10, 0.125],
  sky: [0.30, 0.50, 0.52],               // what metal and frost mirror: the lights in the window
  camera: { x: 34, y: 14, glass: 1 },
  grade: { exposure: 1.02, contrast: 1.05, saturation: 1.06, bloom: 0.8, vignette: 0.34, vignetteReach: 0.5, grain: 0.045, lift: [0.0, 0.006, 0.014], gain: [1.0, 0.99, 0.98] },
  moods: { listening: { heat: 0.14 }, speaking: { heat: 0.66 } },

  /* Furniture: planks, black iron and frosted glass. The logbook is paper. */
  skins: {
    window: { ...wood, radius: 7, frame: 20, bevel: 6, bead: 3, rivet: { pitch: 74, r: 3.0, inset: 10, kind: 3 }, gusset: { len: 42, bolt: 3.6 },
      fill: { kind: "paper", color: [0.97, 0.91, 0.77], opacity: 1, sheen: 1, extra: 0 }, shadow: { y: 14, blur: 34, a: 0.8 } },
    "window-s": { ...wood, radius: 6, frame: 11, bevel: 4, bead: 2, fill: { kind: "paper", color: [0.97, 0.91, 0.77], opacity: 1, sheen: 1, extra: 0 }, shadow: { y: 8, blur: 22, a: 0.8 } },
    reading: { ...wood, radius: 6, frame: 12, bevel: 4.5, bead: 2.4, rivet: { pitch: 60, r: 2.2, inset: 6, kind: 3 }, fill: frost(0.955), shadow: { y: 10, blur: 22, a: 0.75 } },
    "reading-s": { ...wood, radius: 5, frame: 7, bevel: 3, bead: 1.6, fill: frost(0.955), shadow: { y: 5, blur: 14, a: 0.75 } },
    drawer: { ...wood, radius: 8, frame: 16, bevel: 5.5, bead: 3, rivet: { pitch: 70, r: 2.8, inset: 8, kind: 3 }, gusset: { len: 40, bolt: 3.6 }, fill: frost(0.978), shadow: { y: 16, blur: 44, a: 0.85 } },
    "drawer-s": { ...wood, radius: 7, frame: 10, bevel: 4, bead: 2, fill: frost(0.978), shadow: { y: 10, blur: 30, a: 0.85 } },
    key: { ...wood, radius: 5, frame: 5.5, bevel: 3.2, bead: 1.6, fill: { kind: "enamel", color: [0.045, 0.075, 0.085] }, shadow: { y: 3, blur: 8, a: 0.65 }, press: true, lamp: { x: 15, r: 4.4, color: [0.3, 1.0, 0.8] } },
    chip: { ...iron, radius: 5, frame: 4, bevel: 2.6, bead: 1.2, fill: { kind: "enamel", color: [0.05, 0.07, 0.08] }, shadow: { y: 2, blur: 6, a: 0.55 }, press: true },
    go: { metal: "copper", rough: 0.4, wear: 0.85, patina: 0.3, radius: 7, frame: 6, bevel: 3.6, bead: 1.8, fill: { kind: "enamel", color: [0.62, 0.19, 0.05] }, shadow: { y: 3, blur: 9, a: 0.6 }, press: true },
    plate: { ...iron, radius: 4, frame: 4, bevel: 2.6, bead: 1.2, fill: { kind: "enamel", color: [0.04, 0.06, 0.07] }, shadow: { y: 3, blur: 8, a: 0.65 } },
    clock: { ...iron, wear: 0.9, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", clock: true, color: [0.9, 0.9, 0.84] }, shadow: { y: 8, blur: 20, a: 0.75 } },
    dial: { ...iron, wear: 0.9, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", color: [0.9, 0.9, 0.84] }, shadow: { y: 8, blur: 20, a: 0.75 } },
  },

  lights(f) {
    const box = f.box("ember"); if (!box) return [];
    const r = heroRect(box, f.view.shape), face = at(r, FACE), hole = at(r, HOLE), win = f.box("window"), heat = Math.max(0, f.ch.heat);
    const flick = 0.9 + 0.2 * Math.sin(f.t * 10.7) * Math.sin(f.t * 6.3 + 1), gutter = f.ch.alarm * (0.5 + 0.5 * Math.sin(f.t * 23) * Math.sin(f.t * 7.7));
    return [
      { x: face[0], y: face[1], z: r[2] * 0.4, reach: r[2] * 0.95, color: [1, 0.52, 0.18], power: (0.25 + 1.8 * heat) * flick },
      { x: hole[0], y: hole[1] - r[3] * 0.02, z: r[2] * 0.2, reach: r[2] * 0.55, color: [0.14, 0.9, 0.82], power: 0.55 + 0.12 * Math.sin(f.t * 1.3) },
      // the lantern over the logbook
      win ? { x: win.x + win.w * 0.32, y: win.y - 30, z: 190, reach: Math.max(win.w, 380) * 0.95, color: [1, 0.80, 0.50], power: 1.5 * (0.96 + 0.04 * Math.sin(f.t * 8.1)) * (1 - 0.55 * gutter) }
          : { x: 0, y: 0, z: 100, reach: 1, color: [0, 0, 0], power: 0 },
      // the sky in the window
      { x: f.view.w * 0.3, y: f.view.h * 0.18, z: 520, reach: f.view.w * 0.9, color: [0.22 + 0.6 * f.ch.alarm, 0.85 - 0.5 * f.ch.alarm, 0.62], power: 0.22 + 0.25 * f.ch.eye },
    ];
  },

  build(f) {
    const box = f.box("ember"), a = f.view.w / f.view.h, heat = Math.max(0, f.ch.heat);
    const focus = a > 1.25 ? [0.5, 0.5] : a > 0.8 ? [0.6, 0.5] : [0.42, 0.42];
    const plate = f.plate({ tex: "cabin", size: [2720, 1530], focus, depth: 0.3, zoom: 1.05, gain: 0.84, tint: [0.95, 0.98, 1.04], soft: f.tier === "phone" ? 0.2 : 0.35, light: 0.38, clear: true,
      fog: { amount: 0.045, scale: 0.9, drift: 0.012, lift: 0.5, color: [0.07, 0.11, 0.13] } });
    // the northern lights: brighter when she listens, quicker when she thinks, rose when something is wrong
    f.custom("aurora", { rect: plate.u.uRect, blend: "add", tex: { uMask: "panes" },
      u: { uUV: plate.u.uUV, uAurora: [0.55 + 0.55 * f.ch.eye + 0.35 * f.ch.voice, 1 + 2.4 * f.ch.work, f.ch.alarm, f.ch.alarm] } });
    if (!box) return;
    const sh = f.shift(0.85), r0 = heroRect(box, f.view.shape), r = [r0[0] + sh[0], r0[1] + sh[1], r0[2], r0[3]];
    f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", depth: 0.30, distance: 2.8, pivot: [0.5, 0.5, 0.45], turn: 0.55, gaze: 0.6,
      regions: [[FACE[0], FACE[1], 0.165, 0.105], [MOUTH[0], MOUTH[1], 0.10, 0.03], [EYE_L[0], EYE_L[1], 0.046, 0.031], [EYE_R[0], EYE_R[1], 0.046, 0.031]],
      hot: [1, 0.56, 0.18], cool: [0.20, 0.50, 0.55], coolDir: [-0.6 - f.cam.x * 0.4, -0.5, 0.65, 0.3] });
    // light moving in the open water
    const hole = at(r, HOLE), hw = r[2] * 0.135, hh = r[3] * 0.031;
    f.custom("water", { rect: [hole[0] - hw, hole[1] - hh, hw * 2, hh * 2], blend: "add", u: { uColor: [0.2, 1.0, 0.9, 0.5 + 0.25 * f.ch.work + 0.2 * heat] } });
  },

  setup(core) {
    const R = () => { const b = core.box("ember"); return b ? heroRect(b, core.view.shape) : null; };
    // sparks out of her eyes and teeth when the fire is up
    core.emitter({ kind: 0, max: 60, layer: "mid", depth: 0.85, streak: 0.016, fadeIn: 0.02, fadeOut: 0.5, warm: 30,
      rate: (f) => (R() ? 0.6 + 18 * Math.max(0, f.ch.heat - 0.3) + 16 * f.ch.voice : 0),
      spawn(f) { const r = R(), p = at(r, f.random() < 0.6 ? MOUTH : f.random() < 0.5 ? EYE_L : EYE_R), a = -Math.PI / 2 + (f.random() - 0.5) * 2.2, v = r[2] * (0.16 + 0.4 * f.random());
        return { x: p[0] + (f.random() - 0.5) * r[2] * 0.08, y: p[1], vx: Math.cos(a) * v - r[2] * 0.08, vy: Math.sin(a) * v, gy: r[2] * 0.3, drag: 1.1, life: 0.6 + f.random() * 0.9, size: (1.0 + f.random() * 1.4) * f.k + 0.6, color: [1, 0.5 + 0.3 * f.random(), 0.16], a: 0.9 }; } });
    // mist off the open water; it rises faster while she thinks
    core.emitter({ kind: 1, max: 30, layer: "mid", depth: 0.9, fadeIn: 0.3, fadeOut: 0.3, warm: 90,
      rate: (f) => (R() ? 1.4 + 5 * f.ch.work + 2 * f.ch.alarm : 0),
      spawn(f) { const r = R(), p = at(r, HOLE);
        return { x: p[0] + (f.random() - 0.5) * r[2] * 0.2, y: p[1] - r[3] * 0.005, vx: (f.random() - 0.5) * 10, vy: -(9 + 18 * f.random()) * (1 + 1.5 * f.ch.work), drag: 0.2, life: 3.5 + 3 * f.random(), size: r[2] * (0.04 + 0.03 * f.random()), grow: r[2] * 0.035, spin: (f.random() - 0.5) * 0.4, turn: f.random() * 6.28, color: [0.5, 0.95, 0.9], a: 0.10 + 0.08 * f.random(), seed: f.random() }; } });
    // ice dust hanging in the lantern light
    core.emitter({ kind: 2, max: 34, layer: "front", depth: 1.6, fadeIn: 0.25, fadeOut: 0.6, warm: 200,
      rate: () => 2.0,
      spawn(f) { return { x: f.random() * f.view.w, y: f.view.h * (0.02 + 0.4 * f.random()), vx: (f.random() - 0.5) * 7, vy: 2 + 5 * f.random(), life: 8 + 7 * f.random(), size: (0.7 + 1.5 * f.random() * f.random()) * f.k + 0.4, color: [0.75, 0.95, 1], a: 0.06 + 0.08 * f.random() }; } });
  },
};
