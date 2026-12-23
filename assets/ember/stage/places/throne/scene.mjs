/* Place 1: The Furnace Throne.
   A brass skull the size of a building, a furnace in her chest, enthroned in front of the engine wall of a
   foundry: an arch at her back and a vertical steam engine at each hand, both running.
   Layers, far to near: the wall with its engines, Ember, sparks and steam, the brass console.

   The wall is one picture and one draw. Its flywheels were cut out when it was baked (bake_throne_wall.py) and
   turn here as pictures of their own; the piston rods, crossheads, connecting rods, governor balls and gauge
   needles are drawn fresh, in the pixels of the picture, where the baked wall was cleaned for them. The right
   engine is the mirror image of the left, so both are worked out in the left one's numbers. */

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
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2;

// the wall, in pixels of its picture: the left engine (bake_throne_wall.py has the same numbers)
const WALL = [2720, 1530], MIRROR = 2718, WHEEL = [666, 1124], CRANK = 62, ROD = 392, AXIS = 686, FLOOR = 0.878;

const WALL_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex, uWheels;
uniform vec4 uRect; uniform float uTime;
uniform vec4 uMap;       // where the picture's middle is on the screen (x), where its top is (y), screen px for one of its px, and how much of its middle is left out on each side (in its px)
uniform vec4 uTone;      // gain, blur level of the wall, how much the room's lights add, blur level of a wheel
uniform vec3 uTint; uniform vec4 uFog; uniform vec3 uFogC; uniform vec4 uHaze;
uniform vec4 uEng[2];    // an engine: its crank's angle, the height of its crosshead, the turn of its governor, how far the balls stand out
uniform vec4 uGauge[2];  // its three needles and the turn of its valve wheel
uniform vec4 uChain;     // how far each engine's chain has run, in px of the picture
const vec2 SRC = vec2(2720.0, 1530.0);
vec2 rot(vec2 d, float a){ float c = cos(a), s = sin(a); return vec2(d.x*c - d.y*s, d.x*s + d.y*c); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h); }
vec3 shade(vec3 alb, vec3 N, float gloss){      // the light the wall was painted in: from above and a little to the left
  vec3 L = normalize(vec3(-0.40, -0.72, 0.56)); float nl = max(dot(N, L), 0.0); vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  return alb*(0.14 + 0.95*nl) + mix(alb, vec3(0.9, 0.85, 0.75), 0.4)*pow(max(dot(N, H), 0.0), gloss)*0.85;
}
void main(){
  float dx = (vW.x - uMap.x)/uMap.z, aa = 1.1/uMap.z;
  vec2 src = vec2(1359.0 + dx + sign(dx)*uMap.w, (vW.y - uMap.y)/uMap.z);
  if (src.x < 0.0) { float m = mod(-src.x, 670.0); src.x = m < 335.0 ? m : 670.0 - m; }                    // beyond the picture the blank plates go on
  if (src.x > 2718.0) { float m = mod(src.x - 2718.0, 670.0); src.x = 2718.0 - (m < 335.0 ? m : 670.0 - m); }
  float under = max(src.y - 1529.0, 0.0); src.y = clamp(src.y, 0.0, 1529.0);      // below its floor the wall goes dark
  bool right = src.x > 1359.0; vec2 e = vec2(right ? 2718.0 - src.x : src.x, src.y); float sgn = right ? -1.0 : 1.0;
  vec4 E = right ? uEng[1] : uEng[0], G = right ? uGauge[1] : uGauge[0];
  vec2 smp = src; { vec2 dv = e - vec2(486.7, 828.0); float rv = length(dv);      // the valve wheel turns in its own place
    if (rv < 47.0) { dv = rot(dv, -G.w*(1.0 - smoothstep(43.0, 47.0, rv))); smp = vec2(right ? 2718.0 - (486.7 + dv.x) : 486.7 + dv.x, 828.0 + dv.y); } }
  { // the chain: two runs and the two sprockets it goes round. Nothing is taken from more than one link away, so the wall stays whole
    float tr = right ? uChain.y : uChain.x, ph = mod(tr, 41.0), xr = 952.0 + 0.03*(e.y - 740.0);
    vec2 T = vec2(902.0, 715.0), Bm = vec2(905.0, 1225.0), dT = e - T, dB = e - Bm, q = e; float rT = length(dT), rB = length(dB);
    if (e.y >= 715.0 && e.y <= 1225.0 && abs(e.x - xr) < 12.0) q = vec2(e.x - 0.03*ph, e.y - ph);                      // the run going down
    else if (e.y >= 715.0 && e.y < 1010.0 && abs(e.x - 862.0) < 12.0) q = vec2(e.x, e.y + ph);                         // the run coming up
    else if (e.y < 715.0 && rT > 33.0 && rT < 58.0) q = T + rot(dT, -ph/45.0);                                         // over the top sprocket
    else if (e.y > 1225.0 && rB > 38.0 && rB < 66.0) q = Bm + rot(dB, -ph/52.0);                                       // under the bottom one
    else if (rT < 52.0) q = T + rot(dT, -(rT < 33.0 ? tr : mod(tr, 20.5))/45.0);                                       // the sprockets: the body, and the teeth that show
    else if (rB < 64.0) q = Bm + rot(dB, -(rB < 38.0 ? tr : mod(tr, 20.5))/52.0);
    if (q != e) smp = vec2(right ? 2718.0 - q.x : q.x, q.y);
  }
  vec3 c = textureLod(uTex, smp/SRC, uTone.y).rgb;
  if (e.x > 400.0 && e.x < 960.0) {
    float yC = E.y;
    // the piston rod, down to the crosshead
    if (abs(e.x - 686.0) < 13.0 && e.y > 546.0 && e.y < yC - 20.0) { float t = (e.x - 686.0)/11.5;
      c = mix(c, shade(vec3(0.46, 0.48, 0.52), normalize(vec3(t, -0.2, sqrt(max(1.0 - t*t, 0.0)) + 0.05)), 40.0), 1.0 - smoothstep(1.0 - aa/11.5, 1.0, abs(t))); }
    // the crosshead: a brass block that fills the guide from side to side, with the wrist pin in its middle
    vec2 b = e - vec2(690.0, yC);
    if (abs(b.x) < 37.0 && abs(b.y) < 41.0) {
      float inSlot = 1.0 - smoothstep(35.0, 36.5, length(vec2(abs(e.x - 690.0), max(abs(e.y - 733.0) - 105.0, 0.0))));
      float ex = 35.0 - abs(b.x), ey = 39.0 - abs(b.y), edge = min(ex, ey), bev = 1.0 - smoothstep(2.0, 7.0, edge);
      vec3 N = normalize(vec3(ex < ey ? sign(b.x)*bev : 0.0, ex < ey ? 0.0 : sign(b.y)*bev, 1.0));
      vec3 col = shade(vec3(0.55, 0.41, 0.19)*(0.82 + 0.3*vnoise(e*0.21)), N, 26.0);
      float pr = length(b); col *= 0.72 + 0.28*smoothstep(13.0, 18.0, pr);
      col = mix(col, shade(vec3(0.50, 0.50, 0.52), normalize(vec3(b/13.0*0.9, 0.5)), 50.0), 1.0 - smoothstep(11.5 - aa, 11.5, pr));
      c = mix(c, col, inSlot*(1.0 - smoothstep(39.0 - aa, 39.0, abs(b.y)))*(1.0 - smoothstep(35.0 - aa, 35.0, abs(b.x))));
    }
    // the connecting rod, from the wrist pin to the crank behind the wheel
    vec2 A = vec2(686.0, yC), B = vec2(666.0 + 62.0*sin(E.x), 1124.0 - 62.0*cos(E.x));
    if (e.y > yC - 22.0 && e.y < B.y + 24.0 && abs(e.x - 680.0) < 110.0) {
      float d = seg(e, A, B); vec2 ax = normalize(B - A), nr = vec2(-ax.y, ax.x); float t = dot(e - A, nr)/11.0;
      float bar = 1.0 - smoothstep(11.0 - aa, 11.0, d), eye = max(1.0 - smoothstep(17.0 - aa, 17.0, length(e - A)), 1.0 - smoothstep(19.0 - aa, 19.0, length(e - B)));
      vec3 col = shade(vec3(0.40, 0.43, 0.48), normalize(vec3(nr*clamp(t, -1.0, 1.0)*0.85, 0.55)), 36.0);
      col = mix(col, shade(vec3(0.52, 0.40, 0.20), normalize(vec3((e - A)/9.0*0.8, 0.6)), 40.0), 1.0 - smoothstep(8.0 - aa, 8.0, length(e - A)));
      c = mix(c, col, max(bar, eye));
    }
    // the flywheel: its own picture, turned, with the light on it kept where it was
    vec2 C = vec2(666.0, 1124.0), d = e - C; float r = length(d);
    if (r < 238.0) {
      vec2 s = rot(d, -E.x), su = vec2(sgn, 1.0)/480.0, at0 = vec2(right ? 0.75 : 0.25, 0.5), k = vec2(0.5, 1.0);
      vec4 w = textureLod(uWheels, at0 + s*su*k, uTone.w);
      vec4 h0 = textureLod(uWheels, at0 + d*su*k, 5.3), h1 = textureLod(uWheels, at0 + s*su*k, 5.3);
      vec3 keep = (h0.rgb/max(h0.a, 0.1) + 0.03)/(h1.rgb/max(h1.a, 0.1) + 0.03);
      w.rgb *= mix(vec3(1.0), clamp(keep, 0.6, 1.7), smoothstep(0.1, 0.4, min(h0.a, h1.a)));
      float sh = textureLod(uWheels, at0 + rot(d - vec2(5.0*sgn, 9.0), -E.x)*su*k, 3.0).a;      // its shadow on the wall behind
      c *= 1.0 - 0.42*sh*(1.0 - w.a);
      c = c*(1.0 - w.a) + w.rgb;
    }
    // the governor: two balls on arms round the spindle, flung wider the faster it turns
    if (e.y < 300.0 && e.x > 555.0 && e.x < 845.0 && e.y > 70.0) {
      float cs = cos(E.z), sn = sin(E.z), R = 25.0 + 135.0*sin(E.w), yb = 107.0 + 135.0*cos(E.w);
      for (int kk = 0; kk < 2; kk++) {      // the ball behind the spindle first, then the one in front of it
        float sg = (kk == 0) == (sn > 0.0) ? -1.0 : 1.0, z = sg*sn;
        if (kk == 0 && abs(e.x - 698.0) < 12.5) continue;
        vec2 Pv = vec2(698.0 + sg*25.0*cs, 107.0), Bc = vec2(698.0 + sg*R*cs, yb), Sv = vec2(698.0 + sg*15.0*cs, 222.0), Md = mix(Pv, Bc, 0.56);
        float lit = 0.78 + 0.22*z, rb = 34.0*(1.0 + 0.06*z);
        float da = seg(e, Pv, Bc), dl = seg(e, Md, Sv);
        vec3 bar = shade(vec3(0.50, 0.38, 0.18), vec3(0.0, -0.3, 0.95), 20.0)*lit;
        c = mix(c, bar*0.9, 1.0 - smoothstep(4.0 - aa, 4.0, dl));
        c = mix(c, bar, 1.0 - smoothstep(5.5 - aa, 5.5, da));
        vec2 q = e - Bc; float rq = length(q);
        if (rq < rb) { vec3 N = vec3(q/rb, sqrt(max(1.0 - rq*rq/(rb*rb), 0.0)));
          c = mix(c, shade(vec3(0.56, 0.43, 0.20)*(0.85 + 0.25*vnoise(q*0.3 + E.z)), N, 22.0)*lit, 1.0 - smoothstep(rb - aa, rb, rq)); }
      }
    }
    // the needles of the three gauges
    for (int i = 0; i < 3; i++) { vec3 g = i == 0 ? vec3(538.7, 460.0, 34.0) : i == 1 ? vec3(900.0, 460.0, 34.0) : vec3(473.0, 657.0, 26.0); vec2 q = e - g.xy;
      if (dot(q, q) < g.z*g.z) { float a = i == 0 ? G.x : i == 1 ? G.y : G.z; vec2 dir = vec2(sin(a), -cos(a));
        float dn = seg(e, g.xy - dir*g.z*0.22, g.xy + dir*g.z*0.80);
        c = mix(c, vec3(0.07, 0.045, 0.03), 1.0 - smoothstep(1.4, 1.4 + aa, dn));
        c = mix(c, vec3(0.34, 0.25, 0.11), 1.0 - smoothstep(4.0, 4.0 + aa, length(q))); } }
  }
  c *= uTint*uTone.x*exp(-under*0.03);
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 dl = (uLP[i].xy - vW)/uLP[i].w; float a = 1.0/(1.0 + dot(dl, dl)*3.0); glow += uLC[i].rgb*a; }
  c += c*glow*uTone.z;
  float f = fbm(vW*uFog.y*0.01 + vec2(uTime*uFog.z, -uTime*uFog.z*0.4)) * fbm(vW*uFog.y*0.023 - vec2(uTime*uFog.z*0.7, 0.0));
  c += (uFogC + glow*uFog.w)*f*uFog.x;
  vec2 hz = (vW - uHaze.xy)/max(uHaze.z, 1.0); c += uFogC*4.0*uHaze.w*exp(-dot(hz, hz))*(0.6 + 0.4*f);
  o = vec4(c, 1.0);
}`;

/* ---------- the two engines: one small record, moved along by update() ---------- */
let E = null;
const sp = (x = 0) => ({ x, v: 0, t: x });
function pull(s, dt, hz, zeta) { const w = TAU * hz, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (-2 * zeta * w * s.v - w * w * (s.x - s.t)) * h; s.x += s.v * h; } }
const freshE = () => ({ rate: sp(1), th: 0.6, gov: 0, spread: sp(0.42), needle: [0.42, 0.5, 0.3, 0.45, 0.5, 0.34].map((v) => sp(v)), valve: [sp(0), sp(0)], was: "idle", t: 0 });
const crosshead = (th) => { const bx = WHEEL[0] + CRANK * Math.sin(th), by = WHEEL[1] - CRANK * Math.cos(th); return by - Math.sqrt(ROD * ROD - (bx - AXIS) * (bx - AXIS)); };

const brass = { metal: "brass", rough: 0.5, wear: 0.7, patina: 0.75 };
const iron = { metal: "iron", rough: 0.55, wear: 0.55, patina: 0.6 };

export default {
  id: "throne",
  assets: 3,          // raise when a picture of this place changes, so browsers fetch it again
  shaders: (GLSL) => ({ wall: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + GLSL.LIGHTS + WALL_FS } }),
  name: "The Furnace Throne",
  heroRect,
  face: [0.27, 0.06, 0.46, 0.56],          // her face inside her picture: what must stay in view and uncovered
  textures: {
    wall: { src: "wall.webp", phone: "wall-phone.webp", size: WALL, mips: true },
    wheels: { src: "wheels.webp", phone: "wheels-phone.webp", premul: true, mips: true },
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

  /* How fast the engines run says what she is doing: they idle at rest, crawl while she listens, race while she
     thinks, keep time while she speaks, and stand still when something has failed. */
  update(core, dt) {
    if (!E || E.core !== core) { E = freshE(); E.core = core; }
    const ch = core.ch, ph = core.phase; E.t += dt;
    E.rate.t = ph === "listening" ? 0.22 : ph === "error" ? 0 : ph === "thinking" ? 3.4 : ph === "speaking" ? 1.7 + 0.5 * ch.voice.x : ph === "open" ? 1.2 : 1;
    pull(E.rate, dt, ph === "error" ? 0.7 : 0.3, 1);
    const rate = Math.max(0, E.rate.x);
    E.th += dt * rate * 0.62; E.gov += dt * (0.5 + rate * 2.4) * (rate > 0.02 ? 1 : rate * 50);
    E.spread.t = 0.30 + 0.62 * clamp(rate / 3.6); pull(E.spread, dt, 0.6, 0.8);
    // needles: steam pressure with her fire, speed with the engines, and a slow third; on an error they fall
    const heat = clamp(ch.heat.x), fall = ph === "error" ? 1 : 0, n = E.needle, wob = (k) => 0.012 * Math.sin(E.t * (2.1 + k * 0.7) + k * 2.3) * (1 - fall);
    const want = [0.30 + 0.5 * heat, 0.14 + 0.24 * rate, 0.36 + 0.1 * Math.sin(E.t * 0.21), 0.34 + 0.46 * heat, 0.16 + 0.23 * rate, 0.40 + 0.1 * Math.sin(E.t * 0.17 + 2)];
    for (let i = 0; i < 6; i++) { n[i].t = fall ? 0.04 : clamp(want[i]) + wob(i); pull(n[i], dt, 1.1, 0.55); }
    // a valve wheel opens when she starts to think and closes again after
    if (ph !== E.was) { const open = ph === "thinking" || ph === "speaking"; E.valve[0].t = open ? 2.6 : 0; E.valve[1].t = open ? 2.2 : 0; E.was = ph; }
    for (const v of E.valve) pull(v, dt, 0.35, 1);
  },

  build(f) {
    const box = f.box("ember"), W = f.view.w, H = f.view.h, shape = f.view.shape;
    const heat = Math.max(0, f.ch.heat), lean = Math.max(0, f.ch.lean), alarm = f.ch.alarm;
    const r = box ? heroRect(box) : null, fu = r ? at(r, FURNACE) : [W / 2, H * 0.7];
    // Where the wall stands. Its floor is the top of the console, so the flywheels are whole above it; its top is the
    // top of the screen. On a computer the engines stand between the readings and her; where that gap is too far
    // out, the middle of the arch (which she hides) is left out and the two halves move in.
    const con = f.part("console"), read = f.part("read-next"), small = shape === "tall" || shape === "low";
    const floorY = small || !con ? (box ? box.y + box.h + 6 : H * 0.6) : con.y + 2, scale = Math.max(floorY, H * 0.42) / FLOOR / WALL[1];
    const mid = shape === "low" && box ? box.x + box.w / 2 : W / 2, bust = r ? r[2] * 0.25 : W * 0.1;
    const axisX = !r || shape === "tall" ? -1e5 : shape === "low" ? mid - bust - 108 * scale : read ? (read.x + read.w + mid - bust) / 2 : mid - bust - 200 * scale;
    const cut = clamp(MIRROR / 2 - AXIS - (mid - axisX) / scale, 0, 236), sh = f.shift(0.28);
    const th = E && !f.reduced ? E.th : 0.6, e2 = th + Math.PI / 2, texW = f.tier === "phone" ? 1440 : 2560, wheelW = f.tier === "phone" ? 280 : 480;
    const needle = (i) => -2.15 + 4.3 * (E ? E.needle[i].x : 0.4);
    f.custom("wall", { rect: [0, 0, W, H], blend: "none", tex: { uTex: "wall", uWheels: "wheels" }, u: {
      uMap: [mid + sh[0], sh[1] - 6, scale, cut], uTone: [0.80 - 0.30 * lean - 0.30 * alarm + 0.06 * f.ch.work, Math.max(0, Math.log2(texW / WALL[0] / scale) - 0.35), 0.9, Math.max(0, Math.log2(wheelW / 480 / scale) - 0.35)],
      uTint: [1 + 0.2 * alarm, 0.97 - 0.1 * alarm, 0.92 - 0.14 * alarm], uFog: [0.09 + 0.05 * heat + 0.05 * f.ch.work, 1.1, 0.018, 0.9], uFogC: [0.16, 0.105, 0.07],
      uHaze: r ? [fu[0], fu[1] - r[3] * 0.2, r[2] * 0.6, 0.05 * (0.4 + heat)] : [0, 0, 1, 0],
      uEng: [th, crosshead(th), E ? E.gov : 0, E ? E.spread.x : 0.42, e2, crosshead(e2), E ? E.gov * 0.93 + 1 : 1, E ? E.spread.x : 0.42],
      uGauge: [needle(0), needle(1), needle(2), E ? E.valve[0].x : 0, needle(3), needle(4), needle(5), E ? E.valve[1].x : 0],
      uChain: [th * 60, e2 * 60, 0, 0] } }).clear = [0, 0, 0, 0];
    if (!r) return;
    f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", innerTex: "inner",
      depth: 0.34, distance: 2.4, pivot: [0.5, 0.36, 0.25], turn: 1,
      regions: [[FURNACE[0], FURNACE[1], 0.118, 0.094], [MOUTH[0], MOUTH[1], 0.16, 0.062], [EYE_L[0], EYE_L[1], 0.056, 0.0448], [EYE_R[0], EYE_R[1], 0.056, 0.0448]],
      inner: [0.3302, 0.4974, 0.3467, 0.2245], jaw: { y: 0.4621, depth: 0.15, rest: 0, open: 0.115 },
      spin: [[0.6363, 0.1452, 0.0385, f.t * (0.5 + 2.2 * f.ch.work)]],
      hot: [1, 0.55, 0.16], cool: [0.55, 0.5, 0.45], coolDir: [-0.45 - f.cam.x * 0.5, -0.55, 0.7, 0.35] });
  },

  setup(core) {
    E = freshE(); E.core = core;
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
