/* Place 7: The Deep.
   The bridge of a brass and iron submarine on the bottom of a northern lake. One great porthole: green water under
   the ice, weeds, and the fish of the north going by. Ember is the helm: a diving-helmet skull with lamp eyes, two
   depth gauges and two ballast wheels on her shoulders. The text window is the plotting glass.
   Layers, far to near: the lake, the fish, the bulkhead (its glass cut out, its handwheels turning inside their
   rims), Ember, the machinery the scene draws itself (gauge hands, the training gear, the pump, the sonar),
   then the page's furniture. */

const HERO = [1817, 2272];
const WALL = [2720, 1530], PORT = [0.49984, 0.42339, 0.22271];      // the glass in the bulkhead picture: centre (uv), radius (heights)
const ASP = WALL[0] / WALL[1];
// where things are on her picture, as fractions of its width and height
const EYE_L = [0.3687, 0.3257], EYE_R = [0.6313, 0.3257], MOUTH = [0.501, 0.544], NOSE = [0.501, 0.4115];
const GAUGE_L = [0.1673, 0.7513], GAUGE_R = [0.8327, 0.7513], WHEEL_L = [0.2141, 0.864], WHEEL_R = [0.7837, 0.864];
const TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;

/* Her whole picture for the free space the page gives her. The foot of her console (the last 7% of the picture) runs
   on behind the plotting glass. The stylesheet repeats these sums for her button (--hero-k, 1.3, .07). */
export function heroRect(box, shape) {
  const k = shape === "wide" ? 0.855 : shape === "square" ? 0.907 : shape === "tall" ? 1 : 0.95;
  const h = Math.min(box.h * k, box.w * 1.3), w = h * HERO[0] / HERO[1];
  return [box.x + box.w / 2 - w / 2, box.y + box.h - h * 0.93, w, h];
}
/* The free space she has when the text window is at rest, by the same sums as the stylesheet (93-place-deep.jsx).
   The bulkhead hangs on this and not on her, so it stays where it is when the window grows and she makes room. */
function restBox(v) {
  const W = v.w, H = v.h;
  if (v.shape === "wide") { const ww = Math.min(980, 0.6 * W), rest = cl(0.28 * H, 224, 310); return { x: W / 2 - ww / 2, y: 8, w: ww, h: H - 82 - rest }; }
  if (v.shape === "square") { const rest = cl(0.285 * H, 214, 300), top = 14 + cl(0.105 * H, 94, 108) + 4; return { x: 0, y: top, w: W, h: H - top - (14 + 56 + rest + 4) }; }
  if (v.shape === "tall") return { x: 0, y: 0, w: W, h: 0.38 * H };
  return { x: 0, y: 0, w: 0.35 * W, h: H };
}
/* Everything that depends on the shape of the window: the bulkhead's place, the glass, the corners for machinery.
   The porthole stands above and behind her: its middle is at her brow, and the water over her head is clear. */
function lay(f) {
  const v = f.view, rb = restBox(v), rr = heroRect(rb, v.shape);
  const c = [rr[0] + rr[2] / 2, rr[1] + rr[3] * 0.38], r = rr[3] * ({ wide: 0.62, square: 0.58, tall: 0.52 }[v.shape] || 0.48);
  const s = r / (PORT[2] * WALL[1]);                              // screen px for one px of the bulkhead picture
  const map = [c[0] - PORT[0] * WALL[0] * s, c[1] - PORT[1] * WALL[1] * s, WALL[0] * s, WALL[1] * s];
  return { rb, rr, c, r, s, map, at: (x, y) => [map[0] + x * s, map[1] + y * s] };
}
/* The two round instruments on the bulkhead, where its picture has a big handwheel each side of the helm: the
   sonar on the left and the reduction gear on the right. They keep clear of the plotting glass. */
function modules(L, v, box) {
  if (v.shape !== "wide" && v.shape !== "square") {
    // a phone: two small instruments let into the bulkhead in the top corners of her part of the screen
    if (!box) return null;
    const Rm = Math.max(20, Math.min(30, box.w * 0.07)), e = Rm * 1.14 + 3;
    return { Rm, left: [box.x + e, box.y + e], right: [box.x + box.w - e, box.y + e], phone: true };
  }
  const Rm = 104 * L.s, B = L.at(796, 946), wx = v.shape === "wide" ? v.w / 2 - Math.min(980, 0.6 * v.w) / 2 : v.w * 0.18;
  const x = Math.max(Rm * 1.13 + 6, Math.min(B[0], wx - Rm * 1.13 - 4));
  return { Rm, left: [x, B[1]], right: [v.w - x, B[1]] };
}
const at = (r, uv) => [r[0] + uv[0] * r[2], r[1] + uv[1] * r[3]];

/* ---------- the fish of the north ---------- */
// cell in the sheet (x, y, w, h), length over height, length as a share of the glass's radius when it passes close, speed
const FISH = {
  pike:    { uv: [0.00681, 0.0123, 0.54428, 0.26814], asp: 3.6651, len: 1.15, v: 0.085, beat: 1.5 },
  muskie:  { uv: [0.00681, 0.29274, 0.54632, 0.28659], asp: 3.4421, len: 1.45, v: 0.07, beat: 1.25 },
  walleye: { uv: [0.00681, 0.59164, 0.48569, 0.33087], asp: 2.6506, len: 0.72, v: 0.10, beat: 2.1 },
  lmb:     { uv: [0.55995, 0.0123, 0.43324, 0.32472], asp: 2.4091, len: 0.56, v: 0.075, beat: 1.9 },
  smb:     { uv: [0.55995, 0.34932, 0.42166, 0.31611], asp: 2.4086, len: 0.52, v: 0.085, beat: 2.2 },
  perch:   { uv: [0.55995, 0.67774, 0.3842, 0.30996], asp: 2.2381, len: 0.30, v: 0.11, beat: 3.2 },
};
const FISH_PHONE = { pike: [0.01185, 0.02088, 0.53673, 0.25887], muskie: [0.01185, 0.30063, 0.53791, 0.27557], walleye: [0.01185, 0.59708, 0.47867, 0.31733], lmb: [0.56161, 0.02088, 0.42654, 0.31315], smb: [0.56161, 0.35491, 0.41588, 0.3048], perch: [0.56161, 0.68058, 0.37915, 0.29854] };
// who comes by, and how often
const CAST = [["walleye", 5], ["perch", 3], ["smb", 3], ["lmb", 3], ["pike", 3], ["muskie", 1.4]];

let S = null;        // what the place remembers between frames: fish, wheel angles, the sweep
function rnd(seed) { let a = seed >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function newFish(R, start) {
  let pick = R() * CAST.reduce((n, c) => n + c[1], 0), kind = CAST[0][0];
  for (const [k, w] of CAST) { pick -= w; if (pick <= 0) { kind = k; break; } }
  const z = Math.pow(R(), 1.5), dir = R() < 0.5 ? -1 : 1;                 // z: 0 close to the glass, 1 far off in the haze
  const one = (dx, dy, dz) => ({ kind, dir, z: cl(z + dz), x: (start ? (R() * 2 - 1) * 1.2 : -dir * (1.55 + R() * 0.5)) + dx, y: (R() - 0.42) * 1.0 + dy, ph: R() * TAU, bob: R() * TAU, k: 0.85 + R() * 0.3, wait: 0 });
  // perch keep together
  if (kind === "perch") { const lead = one(0, 0, 0); return [lead, ...[1, 2, 3].slice(0, 2 + (R() < 0.5 ? 1 : 0)).map((i) => ({ ...one(0, 0, 0), x: lead.x - dir * (0.16 * i + R() * 0.08), y: lead.y + (R() - 0.5) * 0.22, z: cl(lead.z + (R() - 0.5) * 0.12) }))]; }
  return [one(0, 0, 0)];
}

/* ---------- programs of this place's own ---------- */
const WATER_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex; uniform float uTime;
uniform vec4 uGlass;     // centre.xy, radius (px), zoom
uniform vec4 uDrift;     // how far the lake has slid behind the glass (uv), -, -
uniform vec4 uMood;      // daylight, lamp sweeping outside, alarm, voice
uniform vec4 uBeam;      // the boat's lamp: angle, half width, how far the sonar's ring has gone, its strength
void main(){
  vec2 q = (vW - uGlass.xy)/uGlass.z; float r = length(q);
  vec2 uv = 0.5 + q*0.455/uGlass.w + uDrift.xy;
  uv -= q*pow(min(r, 1.2), 5.0)*0.03;                                   // thick glass bends the view near its rim
  float weed = smoothstep(0.24, 0.46, abs(uv.x - 0.5))*smoothstep(0.22, 0.6, uv.y)*(1.0 - smoothstep(0.72, 0.95, uv.y));
  uv.x += (sin(uTime*0.62 + uv.y*8.0 + uv.x*5.0) + 0.5*sin(uTime*1.07 + uv.y*17.0))*0.0034*weed;      // weeds lean in the current
  vec3 c = texture(uTex, clamp(uv, 0.002, 0.998)).rgb;
  float sx = uv.x*6.0 + uv.y*2.4;
  float ray = fbm(vec2(sx + uTime*0.025, uTime*0.045))*fbm(vec2(sx*2.3 - uTime*0.018, 3.0 + uTime*0.02));
  ray = smoothstep(0.16, 0.46, ray)*smoothstep(1.0, 0.1, uv.y);
  c += vec3(0.50, 0.86, 0.68)*ray*0.20;                                 // shafts of daylight from the ice
  c *= 1.0 + 0.16*smoothstep(0.5, 0.05, uv.y)*(fbm(uv*vec2(12.0, 26.0) + vec2(uTime*0.10, uTime*0.03)) - 0.5);
  c *= uMood.x;
  // the boat's own lamp, sweeping the water while she thinks
  vec2 b = q - vec2(0.0, 1.25); float ba = atan(b.x, -b.y), bw = uBeam.y;
  float beam = exp(-pow((ba - uBeam.x)/bw, 2.0))*smoothstep(0.1, 0.5, length(b))*uMood.y;
  vec2 mp = vW*0.045 + vec2(uTime*0.035, -uTime*0.05), mg = floor(mp), mo = hash22(mg)*0.7 + 0.15;
  float mote = (1.0 - smoothstep(0.0, 0.085 + 0.07*hash12(mg + 3.0), length(fract(mp) - mo)))*step(0.45, hash12(mg + 9.0));
  c += vec3(0.62, 0.95, 0.80)*beam*(0.30 + 0.9*mote) + vec3(0.6, 0.9, 0.8)*mote*0.07*uMood.x;
  float pr = length(b)*0.5 - uBeam.z, ping = exp(-pr*pr*900.0) + 0.35*exp(-pow(pr + 0.16, 2.0)*500.0);        // the sonar's ring going out through the water
  c += vec3(0.45, 1.0, 0.72)*ping*uBeam.w*(0.5 + 0.5*c.g*3.0)*smoothstep(1.25, 0.2, uBeam.z);
  c = mix(c, vec3(lum(c))*vec3(0.55, 0.16, 0.12), uMood.z*0.75)*(1.0 - 0.45*uMood.z);
  c *= 1.0 - 0.34*smoothstep(0.80, 1.02, r);                             // the rim's own shadow
  o = vec4(c, 1.0);
}`;

const FISH_VS = `
in vec4 aA; in vec4 aB; in vec4 aC; in vec2 aD;
uniform vec2 uView;
out vec2 vL; out vec4 vR; out vec4 vP; out vec2 vE; out vec2 vW;
void main(){ vL = aA.zw; vR = aB; vP = aC; vE = aD; vW = aA.xy; gl_Position = vec4(aA.x/uView.x*2.0-1.0, 1.0-aA.y/uView.y*2.0, 0.0, 1.0); }`;
const FISH_FS = `
in vec2 vL; in vec4 vR; in vec4 vP; in vec2 vE; in vec2 vW; out vec4 o;
uniform sampler2D uTex; uniform float uTime;
uniform vec4 uGlass; uniform vec4 uMood; uniform vec4 uBeam; uniform vec3 uHaze;
void main(){
  vec2 q = (vW - uGlass.xy)/uGlass.z; vec2 b = q - vec2(0.0, 1.25);
  float beam = exp(-pow((atan(b.x, -b.y) - uBeam.x)/uBeam.y, 2.0))*smoothstep(0.1, 0.5, length(b))*uMood.y;
  if (vP.w > 0.5) {                                                      // a bubble
    float r = length(vL); if (r > 1.0) discard;
    float ring = smoothstep(1.0, 0.86, r)*smoothstep(0.5, 0.9, r), spot = exp(-dot(vL + 0.38, vL + 0.38)*14.0);
    float a = (ring*0.42 + spot*0.9 + 0.05)*vE.y;
    o = vec4(vec3(0.72, 1.0, 0.88)*a*(0.6 + 0.6*uMood.x + beam), a*0.5); return;
  }
  // x: 0 at the nose, 1 at the tail. A fish seen from the side bends toward us and away: its length shortens and
  // lengthens in a wave that runs to the tail, and the flank catches the light as it turns.
  float x = vL.x, env = 0.08 + 0.92*x*x, wave = 5.4*x - vP.x;
  float xs = x + vP.y*env*sin(wave)*0.055;
  float y = (vL.y - 0.5)*(1.0 + vP.y*env*cos(wave)*0.10*step(0.7, x)) + 0.5;
  if (xs < 0.0 || xs > 1.0 || y < 0.0 || y > 1.0) discard;
  vec4 t = texture(uTex, vR.xy + vec2(xs, y)*vR.zw);
  if (t.a < 0.004) discard;
  vec3 c = t.rgb/max(t.a, 0.001);
  float turn = 1.0 + 0.30*vP.y*env*cos(wave);
  float top = smoothstep(0.75, 0.2, y);
  float ca = fbm(vW*0.03 + vec2(uTime*0.35, uTime*0.22))*fbm(vW*0.055 - vec2(uTime*0.27, 0.0));
  vec3 lit = c*vec3(0.62, 0.96, 0.80)*(0.50 + 0.62*top)*turn*uMood.x;      // lake light: green, from above
  lit += c*vec3(0.7, 1.0, 0.85)*ca*top*1.5*uMood.x + c*vec3(0.75, 1.0, 0.9)*beam*0.75;
  float fog = vP.z;
  lit = mix(lit, uHaze*uMood.x, fog*0.86);
  lit = mix(lit, vec3(lum(lit))*vec3(0.5, 0.15, 0.12), uMood.z*0.7);
  float a = t.a*vE.y*(1.0 - fog*0.25);
  o = vec4(lit*a, a);
}`;

const WALL_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex; uniform float uTime; uniform float uPx;
uniform vec4 uMap;        // the whole bulkhead picture on the screen: x, y, w, h (px)
uniform vec4 uHole;       // the glass in that picture: centre.xy (uv), radius (heights), width over height
uniform vec4 uWheel[12];  // handwheels: centre.xy (uv), radius of what turns (heights), angle
uniform vec4 uNeedle[4];  // gauge hands: centre.xy (uv), length (heights), angle from straight up
uniform vec4 uLamp[2];    // caged lamps: centre.xy (uv), reach (heights), level
uniform vec4 uTone;       // room gain, response to the lights, alarm, sheen on the glass
uniform vec3 uTint; uniform vec2 uCam;
uniform vec4 uHide[2];   // painted wheels behind the two instruments: centre.xy (uv), radius (heights), on
float spoke(vec3 c, vec3 soft){ return smoothstep(0.92, 1.22, lum(c)/max(lum(soft), 0.02)); }
void main(){
  vec2 uv = (vW - uMap.xy)/uMap.zw; float asp = uHole.w;
  if (uv.y > 0.985) uv.y = 0.985 - abs(mod(uv.y - 0.985, 0.34) - 0.17);          // below the picture: more of the console
  uv.x = abs(mod(uv.x + 1.0, 2.0) - 1.0);
  vec2 p = vec2(uv.x*asp, uv.y);
  vec3 c = texture(uTex, uv).rgb;
  // Handwheels turn inside their rims. What is behind a wheel is taken as round: the average of each ring, which
  // stays still. Only what is brighter than its ring (spokes, the nut) turns, and the light of the place is divided
  // out and put back so it stays where it was.
  for (int i = 0; i < 12; i++) {
    vec4 w = uWheel[i]; if (w.z <= 0.0) continue;
    vec2 d = p - vec2(w.x*asp, w.y); float r = length(d);
    if (r < w.z) {
      vec3 ring = vec3(0.0);
      for (int k = 0; k < 10; k++) { float a = float(k)*0.6283; vec2 dk = vec2(d.x*cos(a) - d.y*sin(a), d.x*sin(a) + d.y*cos(a)); ring += textureLod(uTex, vec2(w.x + dk.x/asp, w.y + dk.y), 1.5).rgb; }
      ring *= 0.1;
      float cs = cos(w.w), sn = sin(w.w); vec2 dr = vec2(d.x*cs + d.y*sn, -d.x*sn + d.y*cs);
      vec2 uvr = vec2(w.x + dr.x/asp, w.y + dr.y);
      vec3 there = texture(uTex, uvr).rgb;
      vec3 sh = textureLod(uTex, uv, 5.0).rgb + 0.015, st = textureLod(uTex, uvr, 5.0).rgb + 0.015;
      float m = smoothstep(1.02, 1.30, (lum(there) + 0.02)/(lum(ring) + 0.02));
      vec3 back = ring*clamp(sh/(textureLod(uTex, vec2(w.x, w.y), 5.0).rgb + 0.015), 0.7, 1.4)*0.82;
      vec3 moved = there*clamp(sh/st, 0.6, 1.7);
      c = mix(c, mix(back, moved, m), 1.0 - smoothstep(w.z*0.92, w.z, r));
    }
  }
  for (int i = 0; i < 2; i++) { vec2 d = p - vec2(uHide[i].x*asp, uHide[i].y); c = mix(c, textureLod(uTex, uv, 4.5).rgb*0.42, uHide[i].w*(1.0 - smoothstep(uHide[i].z*0.92, uHide[i].z*1.12, length(d)))); }
  float px = 1.0/(uMap.w*uPx);
  for (int i = 0; i < 4; i++) {
    vec4 n = uNeedle[i]; if (n.z <= 0.0) continue;
    vec2 d = p - vec2(n.x*asp, n.y); if (length(d) > n.z*1.3) continue;
    vec2 dir = vec2(sin(n.w), -cos(n.w));
    for (int k = 0; k < 2; k++) {
      vec2 dd = k == 0 ? d - vec2(0.05, 0.08)*n.z : d; float al = dot(dd, dir), ac = abs(dot(dd, vec2(-dir.y, dir.x)));
      float wdt = mix(0.055, 0.012, clamp(al/n.z, 0.0, 1.0))*n.z;
      float a = (1.0 - smoothstep(wdt, wdt + 1.5*px, ac))*step(-0.22*n.z, al)*(1.0 - smoothstep(n.z*0.97, n.z, al));
      c = k == 0 ? c*(1.0 - 0.38*a) : mix(c, vec3(0.045, 0.04, 0.035), a);
    }
    float hub = length(d)/n.z;
    c = mix(c, vec3(0.34, 0.26, 0.13)*(1.0 - 0.6*hub*8.0*0.1), 1.0 - smoothstep(0.10, 0.10 + 2.0*px/n.z, hub));
  }
  // the room's light on the paint
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 d = (uLP[i].xy - vW)/uLP[i].w; glow += uLC[i].rgb/(1.0 + dot(d, d)*3.0); }
  for (int i = 0; i < 2; i++) { vec2 d = (p - vec2(uLamp[i].x*asp, uLamp[i].y))/uLamp[i].z; c *= 1.0 + (uLamp[i].w - 1.0)*exp(-dot(d, d)); }
  c = c*uTint*uTone.x + c*glow*uTone.y;
  c = mix(c, vec3(lum(c))*vec3(1.0, 0.22, 0.16), uTone.z*0.55);
  // the glass
  vec2 hd = p - vec2(uHole.x*asp, uHole.y); float hr = length(hd)/uHole.z;
  float a = smoothstep(1.0 - 1.2*px/uHole.z, 1.0 + 1.2*px/uHole.z, hr);
  vec2 g = hd/uHole.z;
  float sheen = smoothstep(0.82, 1.0, sin((g.x*0.9 + g.y*0.55)*2.6 + uCam.x*0.9 + 0.6))*(1.0 - smoothstep(0.55, 1.0, hr))*0.045;
  float edge = smoothstep(0.90, 1.0, hr)*0.10;                             // the cut edge of the glass catches light
  vec3 lamp = vec3(1.0, 0.62, 0.28)*(exp(-dot(g - vec2(-0.72 - uCam.x*0.05, -0.34), g - vec2(-0.72 - uCam.x*0.05, -0.34))*42.0) + exp(-dot(g - vec2(0.74 - uCam.x*0.05, -0.30), g - vec2(0.74 - uCam.x*0.05, -0.30))*42.0))*0.10*uTone.x;
  vec3 refl = (vec3(0.55, 0.85, 0.75)*(sheen + edge) + lamp)*uTone.w*(1.0 - a);
  o = vec4(c*a + refl, a);
}`;

/* The machinery the place draws itself: every part is a few numbers in one batch, and one program turns them into
   metal. A part's shape is a distance field; its height gives the light something to catch; the same field, moved
   aside, is the shadow it throws on what is behind it. kind: 0 gear, 1 plate, 2 ring, 3 scope glass, 4 needle,
   5 gauge marks, 6 glass sheen, 7 rod, 8 ball, 9 recess. */
const MECH_VS = `
in vec4 aA; in vec4 aB; in vec4 aC; in vec2 aD;
uniform vec2 uView;
out vec2 vW; out vec2 vL; out vec4 vB; out vec4 vC; out vec2 vD;
void main(){ vW = aA.xy; vL = aA.zw; vB = aB; vC = aC; vD = aD; gl_Position = vec4(aA.x/uView.x*2.0-1.0, 1.0-aA.y/uView.y*2.0, 0.0, 1.0); }`;
const MECH_FS = `
in vec2 vW; in vec2 vL; in vec4 vB; in vec4 vC; in vec2 vD; out vec4 o;
uniform sampler2D uWall; uniform vec2 uView; uniform float uPx; uniform float uTime; uniform vec2 uCam;
uniform vec4 uMap;       // the bulkhead picture on the screen: what the metal mirrors
uniform vec4 uTone;      // room gain, alarm, scope glow, -
uniform vec4 uBlip[8];   // what the sonar sees: x, y on its glass (-1..1), strength, -
const float TAU = 6.2831853;
vec2 turn(vec2 p, float a){ float c = cos(a), s = sin(a); return vec2(p.x*c + p.y*s, -p.x*s + p.y*c); }
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float hexd(vec2 p, float r){ p = abs(p); return max(p.x*0.866 + p.y*0.5, p.y) - r; }
// distance to the outline of the part (below 0 inside), by kind
float outline(vec2 l){
  float k = vB.x, a = vB.y, b = vB.z;
  if (k < 0.5) {                                         // a gear: teeth, rim, spokes, hub
    vec2 q = turn(l, vB.w); float r = length(q), th = atan(q.y, q.x), m = 2.0*a/b;
    float t = abs(fract(th*b/TAU + 0.5) - 0.5)*2.0;
    float d = r - mix(a + 0.95*m, a - 1.2*m, smoothstep(0.30, 0.64, t));
    float sp = vC.y; if (sp > 0.5) {
      float sa = abs(fract(th*sp/TAU + 0.5) - 0.5)*TAU/sp;
      float hole = min(min(r - vC.x*1.45, (a - 3.4*m) - r), r*sin(min(sa, 1.5)) - max(m*1.15, a*0.14));
      d = max(d, hole - min(m*0.9, hole*0.0 + m*0.9)*0.0);
    }
    return max(d, vC.x*0.26 - r);                        // the bore
  }
  if (k > 9.5) { float r = length(l), th = atan(l.y, l.x) - vB.w, m = 2.0*a/b;
    float t = abs(fract(th*b/TAU + 0.5) - 0.5)*2.0;
    return max(r - mix(a + 0.95*m, a - 1.2*m, smoothstep(0.30, 0.64, t)), vC.x - r); }
  if (k < 1.5) return sdBox(l, vec2(a, b), vB.w);
  if (k < 2.5) return max(length(l) - a, b - length(l));
  if (k < 3.5) return length(l) - a;
  if (k < 4.5) { vec2 q = turn(l, vB.w); float along = -q.y, w = mix(b, b*0.22, clamp(along/a, 0.0, 1.0));
    return min(max(abs(q.x) - w, max(-along - a*0.24, along - a)), length(q) - vC.x); }
  if (k < 6.5) return length(l) - a;
  if (k < 7.5) return min(sdBox(l, vec2(a, b), b), min(length(l - vec2(a, 0.0)), length(l + vec2(a, 0.0))) - vC.x);
  return length(l) - a;
}
struct Mat { vec3 alb; float rough; float metal; };
Mat metalOf(float id, vec2 p, float cav, float edge, float seed){
  float n1 = fbm(p*0.03 + seed*7.0), n2 = fbm(p*0.16 + 31.0 + seed*3.0), n3 = vnoise(p*1.9 + seed);
  vec3 alb; float rough;
  if (id < 0.5) {                                        // old brass, as on the bulkhead: olive gold, green and brown in the corners
    alb = mix(vec3(0.21, 0.163, 0.068), vec3(0.61, 0.52, 0.265), 0.10 + 0.90*(n1*0.62 + n2*0.38));
    alb = mix(alb, mix(vec3(0.085, 0.060, 0.030), vec3(0.11, 0.21, 0.16), smoothstep(0.50, 0.74, n2)), clamp(cav*0.95 + smoothstep(0.52, 0.76, n1)*0.45, 0.0, 0.92));
    alb = mix(alb, vec3(0.93, 0.83, 0.56), edge*0.6);
    rough = mix(0.36, 0.72, n2) - edge*0.12;
  } else if (id < 1.5) {                                 // painted iron, rust at the seams
    alb = mix(vec3(0.050, 0.055, 0.052), vec3(0.135, 0.145, 0.135), n1*0.6 + n2*0.4);
    alb = mix(alb, vec3(0.26, 0.12, 0.05), clamp(cav*0.7 + smoothstep(0.62, 0.82, n2)*0.4, 0.0, 0.75));
    alb = mix(alb, vec3(0.40, 0.40, 0.37), edge*0.5);
    rough = mix(0.5, 0.82, n2) - edge*0.15;
  } else if (id < 2.5) {                                 // red bronze
    alb = mix(vec3(0.27, 0.15, 0.07), vec3(0.64, 0.41, 0.21), n1*0.6 + n2*0.4);
    alb = mix(alb, mix(vec3(0.10, 0.06, 0.035), vec3(0.14, 0.28, 0.23), smoothstep(0.55, 0.75, n2)), clamp(cav*0.9 + smoothstep(0.55, 0.78, n1)*0.4, 0.0, 0.9));
    alb = mix(alb, vec3(0.95, 0.72, 0.50), edge*0.55);
    rough = mix(0.34, 0.64, n2);
  } else {                                               // steel, gone grey
    alb = mix(vec3(0.11, 0.115, 0.12), vec3(0.34, 0.35, 0.36), n1*0.5 + n2*0.5);
    alb = mix(alb, vec3(0.16, 0.09, 0.05), clamp(cav*0.7, 0.0, 0.7));
    alb = mix(alb, vec3(0.70, 0.70, 0.68), edge*0.6);
    rough = mix(0.30, 0.56, n2);
  }
  alb *= 0.92 + 0.16*n3;
  return Mat(alb, clamp(rough, 0.08, 1.0), 1.0);
}
vec3 shade(Mat m, vec3 N, float ao){
  vec3 V = normalize(vec3(-uCam*0.25, 1.0));
  vec3 F0 = m.alb, dif = m.alb*0.42; float up = -N.y, sh = mix(120.0, 6.0, m.rough);
  // the light the bulkhead was painted in: soft and warm, from the upper left. It does not move.
  vec3 L0 = normalize(vec3(-0.50, -0.62, 0.60)), H0 = normalize(L0 + V); float n0 = max(dot(N, L0), 0.0);
  vec3 col = dif*vec3(0.19, 0.22, 0.20)*(1.0 + 0.8*up)*ao;
  col += vec3(1.0, 0.93, 0.80)*uTone.x*(dif*n0*0.9 + F0*(pow(max(dot(N, H0), 0.0), sh)*(sh + 8.0)/52.0*n0*1.5 + n0*0.24))*ao;
  for (int i = 0; i < 4; i++) {
    vec3 Lv = vec3(uLP[i].xy - vW, uLP[i].z); float d = length(Lv); vec3 L = Lv/d;
    float att = 1.0/(1.0 + (d*d)/(uLP[i].w*uLP[i].w));
    float nl = max(dot(N, L), 0.0); vec3 H = normalize(L + V);
    float sp = pow(max(dot(N, H), 0.0), sh)*(sh + 8.0)/52.0;
    col += uLC[i].rgb*att*(dif*nl*0.9 + F0*(sp*nl*1.9 + nl*0.30))*ao*0.42;
  }
  vec3 R = reflect(-V, N);
  vec2 wuv = (vW - uMap.xy)/uMap.zw + R.xy*vec2(0.06, -0.06)*(0.35 + m.rough);
  vec3 room = textureLod(uWall, clamp(wuv, 0.01, 0.99), 4.5).rgb*1.5 + vec3(0.10, 0.12, 0.11)*smoothstep(-0.25, 0.85, -R.y);
  return col + room*F0*(1.0 - 0.6*m.rough)*ao;
}
void main(){
  float k = vB.x, a = vB.y, b = vB.z, alpha = vD.x, seed = vD.y, px = 1.0/uPx;
  float d = outline(vL);
  float cover = 1.0 - smoothstep(-0.6*px, 0.6*px, d);
  // the shadow it throws: the same outline, moved away from the light and softened by its height
  float z = vC.w, shadow = 0.0;
  if (z > 0.0) { float ds = outline(vL - vec2(0.42, 0.62)*z); shadow = (1.0 - smoothstep(-z*0.5, z*0.9 + 1.0, ds))*0.62; }
  vec3 col = vec3(0.0);
  if (k < 0.5) {                                         // gear
    vec2 q = turn(vL, vB.w); float r = length(q), th = atan(q.y, q.x), m = 2.0*a/b, hub = vC.x;
    float bev = max(1.1*px, m*0.34);
    float h = smoothstep(0.0, bev, -d)*bev;
    float rimIn = a - 3.4*m, rim = smoothstep(rimIn - bev*0.2, rimIn + bev*0.8, r)*(1.0 - smoothstep(a - 1.55*m, a - 1.55*m + bev, r));
    float boss = 1.0 - smoothstep(hub*1.45 - bev, hub*1.45, r), nut = 1.0 - smoothstep(-bev*0.9, 0.0, hexd(q, hub*0.80));
    h += (rim*0.30 + boss*0.8 + nut*1.0)*bev*1.5;
    vec3 N = normalize(vec3(-dFdx(h)*uPx, dFdy(h)*uPx, 1.0)*vec3(1.3, 1.3, 1.0) + vec3(vL/a*0.30, 0.0));
    float tooth = abs(fract(th*b/TAU + 0.5) - 0.5)*2.0;
    float cav = clamp(1.0 - smoothstep(0.0, bev*2.0, -d) + 0.55*(1.0 - smoothstep(0.0, bev*1.4, abs(r - hub*1.45))) + 0.5*smoothstep(0.45, 0.95, tooth)*smoothstep(a - 1.9*m, a - 1.2*m, r), 0.0, 1.0);
    float edge = smoothstep(bev*0.5, bev*0.95, -d)*(1.0 - smoothstep(bev*0.95, bev*1.8, -d))*0.8 + 0.6*nut*(1.0 - smoothstep(-bev*2.2, -bev*0.7, hexd(q, hub*0.80)));
    // turned on a lathe: fine rings round its own middle, which turn with it
    float lathe = vnoise(vec2(r*2.3, seed*9.0))*0.6 + vnoise(vec2(r*0.7, th*2.0 + seed))*0.4;
    Mat mt = metalOf(vC.z, q*1.6 + seed*40.0, cav, clamp(edge, 0.0, 1.0), seed); mt.alb *= 0.86 + 0.26*lathe;
    col = shade(mt, N, 1.0 - 0.5*cav);
    col = mix(col, vec3(0.010, 0.010, 0.008), 1.0 - smoothstep(hub*0.26, hub*0.26 + 1.4*px, r));
    // its thickness: the side of the wheel shows below and to the right of its face
    float side = outline(vL - vec2(0.30, 0.46)*max(2.0, m*0.75));
    float wall = (1.0 - smoothstep(-0.6*px, 0.6*px, side))*(1.0 - cover);
    Mat ms = metalOf(vC.z, q*1.6 + seed*40.0, 0.75, 0.0, seed);
    col = mix(col, shade(ms, normalize(vec3(0.45, 0.62, 0.64)), 0.55)*0.8, wall*(1.0 - cover));
    cover = max(cover, wall);
  } else if (k > 9.5) {                                  // the training ring round the porthole: teeth outward, its inner edge under the flange
    float r = length(vL), th = atan(vL.y, vL.x) - vB.w, m = 2.0*a/b, bev = max(1.1*px, m*0.34);
    float h = smoothstep(0.0, bev, a + 0.95*m - r + min(0.0, -d - 0.0))*0.0 + smoothstep(0.0, bev, -d)*bev;
    float band = 1.0 - smoothstep(a - 1.9*m, a - 1.9*m + bev, r); h += band*bev*0.8;
    vec3 N = normalize(vec3(-dFdx(h)*uPx, dFdy(h)*uPx, 1.0)*vec3(1.3, 1.3, 1.0) + vec3(vL/a*0.22, 0.0));
    float tooth = abs(fract(th*b/TAU + 0.5) - 0.5)*2.0;
    float under = 1.0 - smoothstep(0.0, m*2.2, r - vC.x);                         // the flange's own shadow on it
    float cav = clamp(1.0 - smoothstep(0.0, bev*2.0, a + 0.95*m - r)*step(tooth, 0.5) + 0.5*smoothstep(0.45, 0.95, tooth)*smoothstep(a - 1.9*m, a - 1.2*m, r) + under*0.8, 0.0, 1.0);
    float edge = smoothstep(bev*0.5, bev*0.95, -d)*(1.0 - smoothstep(bev*0.95, bev*1.8, -d))*0.7;
    float lathe = vnoise(vec2(r*2.1, seed*9.0))*0.6 + vnoise(vec2(th*a*0.06, r*0.5))*0.4;
    Mat mt = metalOf(0.0, vec2(th*a, r)*1.4 + seed*40.0, cav, clamp(edge, 0.0, 1.0), seed); mt.alb *= 0.84 + 0.28*lathe;
    col = shade(mt, N, (1.0 - 0.5*cav)*(1.0 - 0.55*under));
    float side = outline(vL - vec2(0.30, 0.46)*max(2.0, m*0.75)), wall = (1.0 - smoothstep(-0.6*px, 0.6*px, side))*(1.0 - cover);
    Mat ms = metalOf(0.0, vec2(th*a, r)*1.4 + seed*40.0, 0.75, 0.0, seed);
    col = mix(col, shade(ms, normalize(vec3(0.45, 0.62, 0.64)), 0.55)*0.8, wall*(1.0 - cover)); cover = max(cover, wall);
  } else if (k < 1.5) {                                  // plate, with rivets round its edge
    float bev = min(3.0, a*0.08), h = smoothstep(0.0, bev, -d)*bev, rv = 0.0, cav = 1.0 - smoothstep(0.0, bev*3.0, -d);
    if (vC.x > 0.0) {
      vec2 hs = vec2(a, b) - vC.y, ap = abs(vL), q;
      if (ap.x - hs.x > ap.y - hs.y) { float n = max(1.0, floor(2.0*hs.y/vC.x + 0.5)), st = 2.0*hs.y/n; q = vec2(ap.x - hs.x, mod(vL.y + hs.y + st*0.5, st) - st*0.5); }
      else { float n = max(1.0, floor(2.0*hs.x/vC.x + 0.5)), st = 2.0*hs.x/n; q = vec2(mod(vL.x + hs.x + st*0.5, st) - st*0.5, ap.y - hs.y); }
      float rr = length(q), R0 = vC.y*0.36; rv = sqrt(max(0.0, 1.0 - rr*rr/(R0*R0)));
      h += rv*R0*0.9; cav = max(cav, (1.0 - smoothstep(R0, R0*1.7, rr))*(1.0 - step(rr, R0)));
    }
    vec3 N = normalize(vec3(-dFdx(h)*uPx, dFdy(h)*uPx, 1.0));
    Mat mt = metalOf(vC.z, vL + seed*40.0, clamp(cav, 0.0, 1.0), clamp(smoothstep(bev*0.5, bev, -d)*(1.0 - smoothstep(bev, bev*2.0, -d)) + rv*0.6, 0.0, 1.0), seed);
    col = shade(mt, N, 1.0 - 0.4*cav);
  } else if (k < 2.5) {                                  // ring: a bezel with bolts, and marks cut into it
    float r = length(vL), w = a - b, mid = (a + b)*0.5, th = atan(vL.y, vL.x);
    float h = sqrt(max(0.0, 1.0 - pow((r - mid)/(w*0.5), 2.0)))*w*0.42, bolt = 0.0, cav = 1.0 - smoothstep(0.0, w*0.22, min(a - r, r - b));
    if (vB.w > 0.5) { float st = TAU/vB.w, ba = (fract(th/st + 0.5) - 0.5)*st; vec2 q = vec2(r*cos(ba) - mid, r*sin(ba)); float rr = length(q), R0 = vC.x;
      bolt = 1.0 - smoothstep(-0.6, 0.6, hexd(q, R0)); h = mix(h, w*0.42 + R0*0.5, bolt); cav = max(cav, (1.0 - smoothstep(R0, R0*1.6, rr))*(1.0 - bolt)); }
    if (vC.y > 0.5) { float st = TAU/vC.y, ta = abs(fract(th/st + 0.5) - 0.5)*st*r; float mark = (1.0 - smoothstep(0.5, 1.3, ta))*smoothstep(b + w*0.12, b + w*0.2, r)*(1.0 - smoothstep(b + w*0.42, b + w*0.5, r)); h -= mark*1.2; cav = max(cav, mark*0.9); }
    vec3 N = normalize(vec3(-dFdx(h)*uPx, dFdy(h)*uPx, 1.0)*vec3(1.2, 1.2, 1.0));
    Mat mt = metalOf(vC.z, vL*1.3 + seed*40.0, clamp(cav, 0.0, 1.0), clamp(bolt*0.55 + smoothstep(w*0.34, w*0.5, min(a - r, r - b))*0.18, 0.0, 1.0), seed);
    col = shade(mt, N, 1.0 - 0.45*cav);
  } else if (k < 3.5) {                                  // the sonar's glass
    vec2 q = vL/a; float r = length(q), ang = atan(q.x, -q.y), since = mod(vB.w - ang, TAU);
    float line = exp(-since*since*700.0) + exp(-pow(TAU - since, 2.0)*700.0), trail = exp(-since*1.25);
    float rings = 0.0; for (int i = 1; i <= 3; i++) { float rr = abs(r - 0.305*float(i)); rings += 1.0 - smoothstep(0.004, 0.012, rr); }
    float cross = (1.0 - smoothstep(0.003, 0.010, min(abs(q.x), abs(q.y))))*0.7;
    float spokes = (1.0 - smoothstep(0.004, 0.012, abs(fract(ang/TAU*12.0 + 0.5) - 0.5)*r*0.5236))*smoothstep(0.84, 0.86, r);
    vec3 green = mix(vec3(0.16, 1.0, 0.52), vec3(1.0, 0.22, 0.10), uTone.y);
    col = vec3(0.004, 0.020, 0.014) + green*(0.055*rings + 0.04*cross + 0.07*spokes);
    float inside = 1.0 - smoothstep(0.90, 0.93, r);
    col += green*(trail*0.20 + line*0.95)*inside*uTone.z;
    for (int i = 0; i < 8; i++) { vec4 bl = uBlip[i]; if (bl.z <= 0.0) continue; vec2 e = q - bl.xy; float ba = atan(bl.x, -bl.y), bs = mod(vB.w - ba, TAU);
      col += mix(vec3(0.55, 1.0, 0.70), vec3(1.0, 0.4, 0.2), uTone.y)*exp(-dot(e, e)*(520.0 - 300.0*bl.w))*bl.z*(0.10 + 1.5*exp(-bs*0.85))*inside*uTone.z; }
    col *= (0.86 + 0.28*vnoise(vL*1.3 + uTime*17.0))*(1.0 - 0.55*smoothstep(0.55, 1.0, r));
    col += vec3(0.5, 0.8, 0.7)*(smoothstep(0.80, 1.0, sin((q.x*0.9 + q.y*0.6)*2.2 + 0.9 + uCam.x))*0.035 + exp(-dot(q - vec2(-0.38, -0.46), q - vec2(-0.38, -0.46))*9.0)*0.05)*uTone.x;
  } else if (k < 4.5) {                                  // a hand
    vec2 q = turn(vL, vB.w); float hubd = length(q) - vC.x;
    col = mix(vC.y > 0.5 ? vec3(0.50, 0.06, 0.035) : vec3(0.035, 0.035, 0.04), vec3(0.42, 0.33, 0.15)*(0.6 + 0.9*clamp(-hubd/vC.x, 0.0, 1.0)), 1.0 - smoothstep(-0.5*px, 0.5*px, hubd));
    col *= 0.6 + 0.5*uTone.x; shadow *= 0.6;
  } else if (k < 5.5) {                                  // marks on a gauge's face
    float r = length(vL), th = atan(vL.x, -vL.y), u = (th - vB.w)/vC.x;
    float st = 1.0/b, t = abs(fract(u/st + 0.5) - 0.5)*st*vC.x*r, big = step(abs(fract(u/(st*5.0) + 0.5) - 0.5), 0.1/5.0 + 0.001);
    float mark = (1.0 - smoothstep(0.35*px + 0.25, 0.9*px + 0.25, t - big*0.3))*smoothstep(a*(0.80 - 0.10*big), a*(0.82 - 0.10*big), r)*(1.0 - smoothstep(a*0.94, a*0.96, r))*step(-0.004, u)*step(u, 1.004);
    cover = mark*0.82; col = vec3(0.04, 0.035, 0.03); shadow = 0.0;
  } else if (k < 6.5) {                                  // sheen on a round glass
    vec2 q = vL/a; float r = length(q);
    float s1 = smoothstep(0.78, 1.0, sin((q.x*0.9 + q.y*0.6)*2.4 + 0.7 + uCam.x*0.8))*0.05*(1.0 - smoothstep(0.7, 1.0, r));
    float s2 = exp(-dot(q - vec2(-0.40, -0.48), q - vec2(-0.40, -0.48))*10.0)*0.10 + smoothstep(0.86, 1.0, r)*0.10;
    col = vec3(0.60, 0.85, 0.75)*(s1 + s2)*uTone.x; o = vec4(col*cover*alpha, 0.10*cover*alpha); return;
  } else if (k < 7.5) {                                  // rod with an eye at each end
    float bev = b*0.8, h = sqrt(max(0.0, 1.0 - pow(vL.y/b, 2.0)))*b*0.8;
    float e1 = length(vL - vec2(a, 0.0)), e2 = length(vL + vec2(a, 0.0)), ee = min(e1, e2);
    h = max(h*step(abs(vL.x), a), sqrt(max(0.0, 1.0 - pow(ee/vC.x, 2.0)))*vC.x*0.55 + (1.0 - smoothstep(vC.x*0.34, vC.x*0.42, ee))*vC.x*0.3);
    vec3 N = normalize(vec3(-dFdx(h)*uPx, dFdy(h)*uPx, 1.0));
    float cav = clamp(1.0 - smoothstep(0.0, bev*0.5, -d) + 0.5*(1.0 - smoothstep(0.0, vC.x*0.2, abs(ee - vC.x*0.42))), 0.0, 1.0);
    Mat mt = metalOf(vC.z, vL + seed*40.0, cav, 0.2, seed);
    col = shade(mt, N, 1.0 - 0.4*cav);
  } else if (k < 8.5) {                                  // ball
    vec2 q = vL/a; float zz = sqrt(max(0.0, 1.0 - dot(q, q)));
    Mat mt = metalOf(vC.z, vL + seed*40.0, 1.0 - zz, 0.15, seed);
    col = shade(mt, normalize(vec3(q, zz + 0.05)), 0.55 + 0.45*zz);
  } else {                                               // the inside of a housing: a back plate turned in rings, in the shadow of its rim
    float r = length(vL)/a, th = atan(vL.y, vL.x);
    float rings = vnoise(vec2(r*a*1.1, 3.0))*0.6 + vnoise(vec2(r*a*0.33, th*1.5))*0.4;
    vec3 N = normalize(vec3(vL/a*0.25 + vec2(sin(r*a*0.9), 0.0)*0.05, 1.0));
    Mat mt = metalOf(1.0, vL*1.2 + 7.0, 0.25 + 0.5*smoothstep(0.7, 1.0, r), 0.0, 0.37); mt.alb = mt.alb*(0.8 + 0.5*rings)*1.5;
    col = shade(mt, N, 1.0);
    col *= 0.30 + 0.70*smoothstep(-0.25, 0.55, length(vL/a - vec2(-0.20, -0.30)) - 0.72 + 0.45); shadow = 0.0;
  }
  col *= mix(1.0, 0.62, uTone.w);
  col = mix(col, vec3(lum(col))*vec3(1.0, 0.25, 0.18), uTone.y*0.5*step(k, 2.5) + uTone.y*0.5*step(6.5, k)*step(k, 9.5) + uTone.y*0.5*step(9.5, k));
  float a1 = cover*alpha;
  o = vec4(col*a1, a1 + shadow*alpha*(1.0 - a1));
}`;

/* The batch: each part is a square of two triangles carrying its numbers, written straight into one block of
   memory that every frame uses again (build() starts it at 0). A batch is finished before the next is begun. */
let POOL = new Float32Array(84 * 128), TOP = 0;
const CX = [-1, 1, -1, -1, 1, 1], CY = [-1, -1, 1, 1, -1, 1];
function corner(x, y, lx, ly, b0, b1, b2, b3, c0, c1, c2, c3, d0, d1) {
  if (TOP + 14 > POOL.length) { const big = new Float32Array(POOL.length * 2); big.set(POOL); POOL = big; }
  const p = POOL, i = TOP; p[i] = x; p[i + 1] = y; p[i + 2] = lx; p[i + 3] = ly; p[i + 4] = b0; p[i + 5] = b1; p[i + 6] = b2; p[i + 7] = b3; p[i + 8] = c0; p[i + 9] = c1; p[i + 10] = c2; p[i + 11] = c3; p[i + 12] = d0; p[i + 13] = d1; TOP = i + 14;
}
function batch() {
  const from = TOP;
  // sq flattens a part on the screen without changing its own measure: a round ring seen from the side
  const quad = (cx, cy, hw, hh, B, C, D, ang = 0, sq = 1) => { const c = Math.cos(ang), s = Math.sin(ang);
    for (let k = 0; k < 6; k++) { const lx = CX[k] * hw, ly = CY[k] * hh; corner(cx + lx * c - ly * sq * s, cy + lx * s + ly * sq * c, lx, ly, B[0], B[1], B[2], B[3], C[0], C[1], C[2], C[3], D[0], D[1]); } };
  const pad = (z) => z * 1.7 + 4;
  return {
    data: () => POOL.subarray(from, TOP), count: () => (TOP - from) / 14,
    gear(x, y, R, N, ang, { hub = R * 0.22, spokes = 0, mat = 0, z = 5, alpha = 1, seed = 0.3 } = {}) { const m = 2 * R / N, e = R + m + pad(z); quad(x, y, e, e, [0, R, N, ang], [hub, spokes, mat, z], [alpha, seed]); },
    plate(x, y, hw, hh, r, { rivet = 0, inset = 8, mat = 1, z = 4, alpha = 1, seed = 0.5 } = {}) { quad(x, y, hw + pad(z), hh + pad(z), [1, hw, hh, r], [rivet, inset, mat, z], [alpha, seed]); },
    ring(x, y, R, r, { bolts = 0, bolt = 3, marks = 0, mat = 0, z = 4, alpha = 1, seed = 0.7 } = {}) { quad(x, y, R + pad(z), R + pad(z), [2, R, r, bolts], [bolt, marks, mat, z], [alpha, seed]); },
    scope(x, y, R, ang, alpha = 1) { quad(x, y, R + 1, R + 1, [3, R, 0, ang], [0, 0, 0, 0], [alpha, 0]); },
    hand(x, y, len, w, ang, { hub = w * 1.6, red = 0, z = 2, alpha = 1 } = {}) { const e = len + pad(z); quad(x, y, e, e, [4, len, w, ang], [hub, red, 0, z], [alpha, 0]); },
    marks(x, y, R, n, from, sweep, alpha = 1) { quad(x, y, R, R, [5, R, n, from], [sweep, 0, 0, 0], [alpha, 0]); },
    sheen(x, y, R, alpha = 1) { quad(x, y, R, R, [6, R, 0, 0], [0, 0, 0, 0], [alpha, 0]); },
    rod(x0, y0, x1, y1, w, { eye = w * 1.9, mat = 3, z = 3, alpha = 1, seed = 0.2 } = {}) { const L = Math.hypot(x1 - x0, y1 - y0) / 2; quad((x0 + x1) / 2, (y0 + y1) / 2, L + eye + pad(z), eye + pad(z), [7, L, w, 0], [eye, 0, mat, z], [alpha, seed], Math.atan2(y1 - y0, x1 - x0)); },
    ball(x, y, R, { mat = 0, z = 3, alpha = 1, seed = 0.1 } = {}) { quad(x, y, R + pad(z), R + pad(z), [8, R, 0, 0], [0, 0, mat, z], [alpha, seed]); },
    // a big ring is drawn as pieces along its band, so the program is not run over all it surrounds; view = [w, h] leaves out what is off the screen
    toothed(x, y, R, N, ang, inner, { z = 4, alpha = 1, seed = 0.4, view = null } = {}) {
      const tip = R * (1 + 2 / N) + pad(z), rm = (inner - 2 + tip) / 2, hr = (tip - inner + 2) / 2, n = 28, ht = rm * Math.tan(Math.PI / n) + hr * 0.3;
      for (let i = 0; i < n; i++) { const t = (i + 0.5) * TAU / n, ct = Math.cos(t), sn = Math.sin(t), mx = x + rm * ct, my = y + rm * sn;
        if (view && (mx < -ht - hr || my < -ht - hr || mx > view[0] + ht + hr || my > view[1] + ht + hr)) continue;
        for (let k = 0; k < 6; k++) { const u = CX[k], w = CY[k], lx = (rm + w * hr) * ct - u * ht * sn, ly = (rm + w * hr) * sn + u * ht * ct; corner(x + lx, y + ly, lx, ly, 10, R, N, ang, inner, 0, 0, z, alpha, seed); } }
    },
    recess(x, y, R, alpha = 1) { quad(x, y, R, R, [9, R, 0, 0], [0, 0, 0, 0], [alpha, 0]); },
  };
}
// the angle of a gear that is in mesh with another: its tooth sits in the other's gap where they touch
const inMesh = (x1, y1, a1, n1, x2, y2, n2) => { const phi = Math.atan2(y2 - y1, x2 - x1); return phi + Math.PI - (0.5 - ((phi - a1) * n1) / TAU) * TAU / n2; };

const brass = { metal: "brass", rough: 0.62, wear: 0.5, patina: 0.95, tint: [0.60, 0.61, 0.56] };
const iron = { metal: "iron", rough: 0.6, wear: 0.5, patina: 0.75, tint: [0.9, 0.95, 0.92] };
const glass = (opacity, sheen = 1) => ({ kind: "glass", color: [0.05, 0.085, 0.075], opacity, sheen });

export default {
  id: "deep",
  name: "The Deep",
  assets: 1,
  heroRect,
  face: [0.235, 0.195, 0.53, 0.475],        // her face inside her picture: what must stay in view and uncovered
  textures: {
    wall: { src: "wall.webp", phone: "wall-phone.webp", size: WALL, mips: true },
    water: { src: "water.webp", phone: "water-phone.webp", mips: true },
    fish: { src: "fish.webp", phone: "fish-phone.webp", premul: true, mips: true },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
    inner: { src: "inner.webp" },
  },
  shaders: (G) => ({
    water: { vs: G.PLATE_VS, fs: G.HEAD + G.NOISE + WATER_FS },
    fish: { vs: G.HEAD + FISH_VS, fs: G.HEAD + G.NOISE + FISH_FS },
    wall: { vs: G.PLATE_VS, fs: G.HEAD + G.NOISE + G.LIGHTS + WALL_FS },
    mech: { vs: G.HEAD + MECH_VS, fs: G.HEAD + G.NOISE + G.LIGHTS + MECH_FS },
  }),
  ambient: [0.085, 0.105, 0.095],
  sky: [0.36, 0.52, 0.44],                // what metal mirrors from in front: the lake through the glass
  camera: { x: 30, y: 16, glass: 1 },
  grade: { exposure: 1.03, contrast: 1.06, saturation: 1.03, bloom: 0.8, vignette: 0.5, vignetteReach: 0.42, grain: 0.04, lift: [0.0, 0.007, 0.006], gain: [1.0, 1.0, 0.985] },
  moods: { listening: { heat: 0.10 }, thinking: { heat: 0.5 }, speaking: { heat: 0.74 } },

  /* Furniture: black iron and old brass, dark green glass. */
  skins: {
    window: { ...brass, radius: 10, frame: 22, bevel: 7, bead: 4.5, rivet: { pitch: 46, r: 3.3, inset: 11.5, kind: 1 }, gusset: { len: 50, bolt: 4.6 }, fill: glass(0.93), shadow: { y: 12, blur: 30, a: 0.8 } },
    "window-s": { ...brass, radius: 8, frame: 12, bevel: 4.2, bead: 2.8, rivet: { pitch: 38, r: 2.1, inset: 6.5, kind: 1 }, fill: glass(0.93), shadow: { y: 8, blur: 20, a: 0.8 } },
    reading: { ...iron, radius: 8, frame: 13, bevel: 5, bead: 3, rivet: { pitch: 40, r: 2.5, inset: 6.5, kind: 1 }, fill: glass(0.90, 1.3), shadow: { y: 9, blur: 22, a: 0.75 } },
    "reading-s": { ...iron, radius: 6, frame: 7, bevel: 3.2, bead: 1.8, fill: glass(0.92), shadow: { y: 5, blur: 14, a: 0.75 } },
    drawer: { ...brass, radius: 10, frame: 17, bevel: 6, bead: 4, rivet: { pitch: 48, r: 2.9, inset: 9, kind: 1 }, gusset: { len: 42, bolt: 4 }, fill: glass(0.975, 0.8), shadow: { y: 16, blur: 44, a: 0.85 } },
    "drawer-s": { ...brass, radius: 8, frame: 10, bevel: 4, bead: 2.4, fill: glass(0.975, 0.8), shadow: { y: 10, blur: 30, a: 0.85 } },
    key: { ...iron, radius: 6, frame: 5.5, bevel: 3.2, bead: 1.6, fill: { kind: "enamel", color: [0.035, 0.055, 0.05] }, press: true, lamp: { x: 15, r: 4.4, rh: 0.11, color: [1, 0.62, 0.2] } },
    chip: { ...brass, radius: 5, frame: 4.2, bevel: 2.8, bead: 1.3, fill: { kind: "enamel", color: [0.04, 0.06, 0.055] }, press: true },
    go: { metal: "copper", rough: 0.45, wear: 0.8, patina: 0.5, radius: 7, frame: 6, bevel: 3.6, bead: 1.8, fill: { kind: "enamel", color: [0.55, 0.20, 0.05] }, press: true },
    plate: { ...brass, radius: 4, frame: 4.2, bevel: 2.6, bead: 1.2, fill: { kind: "enamel", color: [0.035, 0.055, 0.05] } },
    dial: { ...brass, rough: 0.5, wear: 0.8, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", color: [0.86, 0.84, 0.70] }, shadow: { y: 7, blur: 18, a: 0.75 } },
    clock: { ...brass, rough: 0.5, wear: 0.8, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", clock: true, color: [0.86, 0.84, 0.70] }, shadow: { y: 7, blur: 18, a: 0.75 } },
  },

  lights(f) {
    const L = lay(f), box = f.box("ember"), r = box ? heroRect(box, f.view.shape) : L.rr, eyes = at(r, [0.5, 0.33]);
    const heat = Math.max(0, f.ch.heat), day = S ? S.day : 1, flick = 0.94 + 0.06 * Math.sin(f.t * 9.1) * Math.sin(f.t * 5.3 + 1);
    return [
      { x: L.c[0], y: L.c[1], z: L.r * 0.5, reach: L.r * 2.3, color: [0.20, 0.78, 0.56], power: 0.95 * day * (1 - f.ch.alarm) },
      { x: eyes[0], y: eyes[1] + r[3] * 0.1, z: r[2] * 0.45, reach: r[2] * (0.9 + 0.35 * (S ? S.warm : 0)), color: [1, 0.66, 0.34], power: (0.18 + 0.75 * f.ch.eye + 0.62 * heat) * flick },
      { x: f.view.w * 0.5, y: -f.view.h * 0.3, z: 420, reach: f.view.w * 0.9, color: [1, 0.74, 0.46], power: 0.42 * (S ? S.lamps : 1) },
      { x: f.view.w * 0.5, y: f.view.h * 1.15, z: 300, reach: f.view.w * 0.6, color: [1, 0.10, 0.05], power: 1.1 * f.ch.alarm * (0.6 + 0.4 * Math.sin(f.t * 5.5)) },
    ];
  },

  build(f) {
    const L = lay(f), v = f.view, box = f.box("ember"), st = S || fresh(), heat = Math.max(0, f.ch.heat);
    st.reduced = f.reduced; TOP = 0;
    const far = f.shift(0.06), mid = f.shift(0.34), mood = [st.day, st.beam, f.ch.alarm, f.ch.voice];
    const c = [L.c[0] + mid[0], L.c[1] + mid[1]], g = [c[0], c[1], L.r, 1.0], beam = [st.beamA, 0.17, st.ping, st.beam * 0.5];
    // the lake, a long way behind the glass
    const drift = [(far[0] - mid[0]) / (L.r * 2.2) + 0.012 * Math.sin(f.t * 0.05), (far[1] - mid[1]) / (L.r * 2.2), 0, 0];
    const lake = f.custom("water", { rect: [c[0] - L.r * 1.06, c[1] - L.r * 1.06, L.r * 2.12, L.r * 2.12], blend: "none", tex: { uTex: "water" }, u: { uGlass: g, uDrift: drift, uMood: mood, uBeam: beam } });
    lake.clear = [0, 0, 0, 0];
    // the fish and the bubbles
    const q0 = TOP, sheet = f.tier === "phone" ? FISH_PHONE : null;
    const quad = (x0, y0, x1, y1, u0, v0, u1, v1, B, C, D) => { for (let k = 0; k < 6; k++) { const r = CX[k] > 0, t = CY[k] > 0; corner(r ? x1 : x0, t ? y1 : y0, r ? u1 : u0, t ? v1 : v0, B[0], B[1], B[2], B[3], C[0], C[1], C[2], C[3], D[0], D[1]); } };
    for (const one of [...st.fish].sort((a, b) => b.z - a.z)) {
      const k = FISH[one.kind], size = L.r * k.len * one.k * mix(1, 0.34, one.z), h = size / k.asp, par = f.shift(mix(0.30, 0.10, one.z));
      const x = L.c[0] + par[0] + one.x * L.r * mix(1, 0.62, one.z), y = L.c[1] + par[1] + (one.y + 0.035 * Math.sin(one.bob)) * L.r * mix(1, 0.6, one.z);
      const uv = sheet ? sheet[one.kind] : k.uv, m = 0.2;                 // the quad has room for the tail to swing
      const hx = x - one.dir * -1 * 0 - (one.dir < 0 ? size / 2 : -size / 2), dx = one.dir < 0 ? size : -size;          // hx: where the nose is; dx: one body length toward the tail
      quad(hx - 0.04 * dx, y - h * (0.5 + m), hx + 1.13 * dx, y + h * (0.5 + m), -0.04, -m, 1.13, 1 + m, uv, [one.ph, one.amp ?? 1, cl(one.z * 0.95 + 0.04), 0], [0, cl(one.fade ?? 1)]);
    }
    for (const b of st.bubbles) { const par = f.shift(0.26), x = L.c[0] + par[0] + b.x * L.r, y = L.c[1] + par[1] + b.y * L.r, s = b.s * L.r; quad(x - s, y - s, x + s, y + s, -1, -1, 1, 1, [0, 0, 0, 0], [0, 0, 0, 1], [0, b.a]); }
    if (TOP > q0) f.push({ prog: "fish", target: "scene", mesh: { dyn: POOL.subarray(q0, TOP), attrs: [["aA", 4], ["aB", 4], ["aC", 4], ["aD", 2]], count: (TOP - q0) / 14 }, blend: "premul", tex: { uTex: "fish" },
      u: { uView: [v.w, v.h], uTime: f.t, uGlass: g, uMood: mood, uBeam: beam, uHaze: [0.055, 0.20, 0.17] } });
    // the bulkhead
    const M0 = modules(L, v, box), big = M0 && !M0.phone;
    const map = [L.map[0] + mid[0], L.map[1] + mid[1], L.map[2], L.map[3]];
    const wheels = new Array(48).fill(0); WHEELS.forEach(([x, y, r, k], i) => { if (big && (i === 1 || i === 4)) return; const q = L.at(x, y); if (q[0] < -r * L.s || q[0] > v.w + r * L.s || q[1] < -r * L.s || q[1] > v.h + r * L.s) return; wheels[i * 4] = x / WALL[0]; wheels[i * 4 + 1] = y / WALL[1]; wheels[i * 4 + 2] = r / WALL[1]; wheels[i * 4 + 3] = st.turn[i] * k; });
    const needles = new Array(16).fill(0); NEEDLES.forEach(([x, y, r], i) => { needles[i * 4] = x / WALL[0]; needles[i * 4 + 1] = y / WALL[1]; needles[i * 4 + 2] = r / WALL[1]; needles[i * 4 + 3] = (st.hand[i] - 0.5) * 4.2; });
    const hide = big ? [796 / WALL[0], 946 / WALL[1], 100 / WALL[1], 1, 1921 / WALL[0], 947 / WALL[1], 100 / WALL[1], 1] : [0, 0, 0, 0, 0, 0, 0, 0];
    const lampL = st.lamps * (0.93 + 0.07 * Math.sin(f.t * 7.3) * Math.sin(f.t * 3.1)), lampR = st.lamps * (0.93 + 0.07 * Math.sin(f.t * 6.1 + 2) * Math.sin(f.t * 2.3));
    f.custom("wall", { rect: [0, 0, v.w, v.h], tex: { uTex: "wall" }, u: { uPx: v.scale, uMap: map, uHole: [PORT[0], PORT[1], PORT[2], ASP], uWheel: wheels, uNeedle: needles, uHide: hide,
      uLamp: [72 / WALL[0], 400 / WALL[1], 0.17, lampL, 2645 / WALL[0], 400 / WALL[1], 0.17, lampR], uTone: [0.80 * mix(1, 0.42, st.hush) * (1 - 0.14 * st.beam) * (1 + 0.20 * st.warm), 0.55, f.ch.alarm, 1], uTint: [1 + 0.03 * st.warm, 1, 0.97 - 0.04 * st.warm], uCam: [f.cam.x, f.cam.y] } });
    // with nobody in the room (the still picture) the bulkhead keeps its machinery; only what is hers is left out
    const sh = f.shift(0.8), r0 = box ? heroRect(box, v.shape) : [0, 0, 1, 1], r = [r0[0] + sh[0], r0[1] + sh[1], r0[2], r0[3]];
    if (box) f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", innerTex: "inner", depth: 0.30, distance: 2.6, pivot: [0.5, 0.62, 0.3], turn: 0.7, gaze: 0.8,
      regions: [[NOSE[0], NOSE[1], 0.05, 0.045], [MOUTH[0], MOUTH[1], 0.15, 0.045], [EYE_L[0], EYE_L[1], 0.058, 0.0465], [EYE_R[0], EYE_R[1], 0.058, 0.0465]],
      inner: [0.3522, 0.5062, 0.3027, 0.1276], jaw: { y: 0.4577, depth: 0.24, rest: 0, open: 0.10 },
      spin: [[WHEEL_L[0], WHEEL_L[1], 0.047, st.turn[12]], [WHEEL_R[0], WHEEL_R[1], 0.047, -st.turn[13]]],
      hot: [1, 0.62, 0.22], cool: [0.16, 0.62, 0.44], coolDir: [-f.cam.x * 0.5, -0.25, 0.55, 0.42 * st.day * (1 - f.ch.alarm)] });
    // the machinery the place draws itself
    const b = batch(), blips = new Array(32).fill(0);
    // her two gauges: depth on her right shoulder, pressure on her left
    const gr = r[2] * 0.0465;
    if (box) [[GAUGE_L, 4], [GAUGE_R, 5]].forEach(([uv, i]) => { const [gx, gy] = at(r, uv); b.marks(gx, gy, gr, 24, -2.2, 4.4); b.hand(gx, gy, gr * 0.80, gr * 0.075, -2.2 + 4.4 * cl(st.hand[i]), { red: i === 5 ? 1 : 0, z: 1.5 }); b.sheen(gx, gy, gr); });
    // the training ring: a toothed ring round the flange of the porthole, 180 teeth, driven by a pinion of 12
    if (v.shape === "wide" || v.shape === "square") {
      const Rp = 521 * L.s, mm = 2 * Rp / 180, pa = v.shape === "wide" ? 3.02 : 2.83, pc = [c[0] + (Rp + 6 * mm) * Math.cos(pa), c[1] + (Rp + 6 * mm) * Math.sin(pa)];
      b.toothed(c[0], c[1], Rp, 180, st.ring, 499 * L.s, { z: 5, seed: 0.47, view: [v.w, v.h] });
      b.gear(pc[0], pc[1], 6 * mm, 12, inMesh(c[0], c[1], st.ring, 180, pc[0], pc[1], 12), { hub: 2.2 * mm, mat: 3, z: 6, seed: 0.77 });
    }
    const M = M0;
    if (M) {
      const Rm = M.Rm, [lx, ly] = [M.left[0] + mid[0], M.left[1] + mid[1]], [rx, ry] = [M.right[0] + mid[0], M.right[1] + mid[1]];
      // the sound room: a sonar glass that sees the fish outside
      b.ring(lx, ly, Rm * 1.14, Rm * 0.9, { bolts: 12, bolt: Rm * 0.035, mat: 1, z: 7, seed: 0.31 });
      b.scope(lx, ly, Rm * 0.84, st.sweep);
      b.ring(lx, ly, Rm, Rm * 0.80, { bolts: 6, bolt: Rm * 0.052, marks: 36, z: 4, seed: 0.62 });
      st.fish.slice(0, 8).forEach((one, i) => { const bear = cl(one.x, -1.35, 1.35) * 0.85, range = 0.24 + 0.58 * one.z; blips[i * 4] = Math.sin(bear) * range; blips[i * 4 + 1] = -Math.cos(bear) * range; blips[i * 4 + 2] = cl(one.fade ?? 1) * mix(1, 0.55, one.z); blips[i * 4 + 3] = FISH[one.kind].len > 1 ? 1 : 0; });
      // the reduction gear behind its inspection glass: three wheels in mesh, 8 teeth driving 18 driving 8
      const m = Rm / 18, gB = [rx - 0.27 * Rm, ry - 0.02 * Rm], aA = -0.70, aC = 0.73;
      const gA = [gB[0] + 13 * m * Math.cos(aA), gB[1] + 13 * m * Math.sin(aA)], gC = [gB[0] + 13 * m * Math.cos(aC), gB[1] + 13 * m * Math.sin(aC)];
      const angB = inMesh(gA[0], gA[1], st.gear, 8, gB[0], gB[1], 18), angC = inMesh(gB[0], gB[1], angB, 18, gC[0], gC[1], 8);
      b.ring(rx, ry, Rm * 1.14, Rm * 0.9, { bolts: 12, bolt: Rm * 0.035, mat: 1, z: 7, seed: 0.83 });
      b.recess(rx, ry, Rm * 0.9);
      b.gear(gB[0], gB[1], 9 * m, 18, angB, { spokes: 5, hub: 1.9 * m, z: 3, seed: 0.21 });
      b.gear(gC[0], gC[1], 4 * m, 8, angC, { hub: 1.5 * m, mat: 3, z: 4, seed: 0.57 });
      b.gear(gA[0], gA[1], 4 * m, 8, st.gear, { hub: 1.5 * m, mat: 2, z: 4, seed: 0.93 });
      const gD = [gA[0] + 8.5 * m * Math.cos(1.05), gA[1] + 8.5 * m * Math.sin(1.05)];
      b.gear(gD[0], gD[1], 4.5 * m, 9, inMesh(gA[0], gA[1], st.gear, 8, gD[0], gD[1], 9), { hub: 1.6 * m, z: 5, seed: 0.68 });
      b.sheen(rx, ry, Rm * 0.84);
      b.ring(rx, ry, Rm, Rm * 0.82, { bolts: 6, bolt: Rm * 0.052, z: 4, seed: 0.44 });
    }
    f.push({ prog: "mech", target: "scene", mesh: { dyn: b.data(), attrs: [["aA", 4], ["aB", 4], ["aC", 4], ["aD", 2]], count: b.count() }, blend: "premul", tex: { uWall: "wall" },
      u: { uView: [v.w, v.h], uPx: v.scale, uTime: f.t, uCam: [f.cam.x, f.cam.y], uMap: map, uTone: [mix(1, 0.5, st.hush) * (1 + 0.3 * st.warm), f.ch.alarm, st.scope, 0], uBlip: blips, uLP: f.lights.p, uLC: f.lights.c, uAmb: f.lights.amb, uSky: f.lights.sky } });
  },

  setup(core) {
    S = fresh();
    // bubbles from the vents in front of the glass, and dust in the lamp light inside
    core.emitter({ kind: 2, max: 36, layer: "front", depth: 1.6, fadeIn: 0.25, fadeOut: 0.6, warm: 200,
      rate: () => 2.0,
      spawn(f) { return { x: f.random() * f.view.w, y: f.random() * f.view.h * 0.7, vx: (f.random() - 0.5) * 6, vy: -1 - 4 * f.random(), life: 9 + 8 * f.random(), size: (1.0 + 2.4 * f.random() * f.random()) * f.k + 0.4, color: [0.8, 1, 0.85], a: 0.05 + 0.07 * f.random() }; } });
  },

  update(core, dt) {
    const st = S; if (!st) return;
    const ch = core.ch, phase = core.phase, work = ch.work.x, voice = ch.voice.x, alarm = ch.alarm.x, R = st.R;
    const listen = phase === "listening" ? 1 : 0, still = st.reduced ? 0 : 1;
    // how the whole room answers her state: daylight in the water, the lamps inside, the hush of the machinery
    const think = phase === "thinking" ? 1 : 0, speak = phase === "speaking" ? 1 : 0;
    st.day += (mix(1, 1.75, listen) * (1 - 0.3 * think) + 0.2 * voice - st.day) * Math.min(1, dt * 2.2);
    st.warm += (speak * Math.min(1, 0.35 + 0.9 * voice) - st.warm) * Math.min(1, dt * (voice > st.warm ? 14 : 5));
    st.ping = think || st.ping < 1.3 ? (st.ping + dt * still * 0.55) % 1.5 : st.ping;
    st.hush += (listen - st.hush) * Math.min(1, dt * 2.5);
    st.lamps += ((1 - 0.6 * listen) * (1 - 0.8 * alarm) * (1 + 0.5 * voice + 0.25 * work) - st.lamps) * Math.min(1, dt * 3);
    st.beam += (think - st.beam) * Math.min(1, dt * 1.6);
    st.beamT += dt * still * (0.35 + 0.9 * work); st.beamA = 0.62 * Math.sin(st.beamT);
    const run = still * (1 - 0.92 * st.hush) * (1 - alarm) * (1 + 2.6 * work + 0.6 * voice);      // how fast the machinery goes
    st.run = run;
    // ballast wheels: each is worked a little one way, held, and worked back, with weight
    for (let i = 0; i < st.turn.length; i++) {
      const w = st.wheel[i]; w.t -= dt * (0.3 + run);
      if (w.t <= 0) { w.t = 2.5 + R() * 6; w.to = w.to > 0 ? -(0.4 + R() * 1.6) : 0.4 + R() * 1.6; }
      w.v += ((w.to - st.turn[i]) * 1.1 - w.v * 1.9) * dt * (0.5 + 0.8 * run); st.turn[i] += w.v * dt * still;
    }
    // the driving pinion of the reduction gear, and the sonar's beam
    st.gear += dt * 0.42 * run; st.ring += dt * 0.021 * run; st.sweep = (st.sweep + dt * still * (1 - alarm) * (1.05 + 2.2 * work) * (1 - 0.6 * st.hush)) % TAU;
    st.scope += ((1 - 0.75 * alarm) * (1 + 0.5 * work) - st.scope) * Math.min(1, dt * 3);
    // gauge hands have a life of their own
    for (let i = 0; i < st.hand.length; i++) {
      const base = [0.46, 0.60, 0.52, 0.38, 0.42, 0.58][i], want = alarm > 0.5 ? 0.06 : base + 0.10 * Math.sin(core.time * (0.17 + i * 0.05) + i * 2) + 0.16 * work * Math.sin(core.time * 1.3 + i) + 0.10 * voice + 0.012 * Math.sin(core.time * (9 + i * 3)) * (0.4 + run);
      st.hv[i] += ((want - st.hand[i]) * 26 - st.hv[i] * 5.5) * dt; st.hand[i] += st.hv[i] * dt * still;
    }
    // the fish
    const calm = 1 - 0.55 * st.hush, flee = alarm > 0.3 ? 3.2 : 1, pace = still * calm * flee * (1 + 0.5 * work);
    for (const one of st.fish) {
      const k = FISH[one.kind];
      if (one.wait > 0) { one.wait -= dt; continue; }
      const sp = k.v * one.k * mix(1, 0.7, one.z) * pace;
      one.x += one.dir * sp * dt * 3.2; one.ph += dt * k.beat * TAU * (0.35 + 0.65 * pace) * still; one.bob += dt * 0.8 * still;
      one.amp = 0.55 + 0.55 * Math.min(1.6, pace);
      one.fade = Math.min(1, (one.fade ?? 0) + dt * 0.7);
    }
    st.fish = st.fish.filter((one) => Math.abs(one.x) < 2.3);
    st.next -= dt * still * (0.6 + 0.4 * calm);
    if (st.next <= 0 && st.fish.length < 9) { st.fish.push(...newFish(R, false).map((o) => ({ ...o, fade: 1 }))); st.next = 3 + R() * 7; }
    // bubbles: a slow string from the vent below the glass, a burst with every word she speaks
    st.vent += dt * still * (0.9 + 9 * voice + 2.5 * work);
    while (st.vent > 1 && st.bubbles.length < 60) { st.vent -= 1; const side = R() < 0.5 ? -0.55 : 0.6; st.bubbles.push({ x: side + (R() - 0.5) * 0.16, y: 1.05, vx: (R() - 0.5) * 0.04, vy: -(0.16 + R() * 0.2), s: 0.008 + R() * R() * 0.022, a: 0.5 + R() * 0.5, w: R() * TAU }); }
    for (const b of st.bubbles) { b.y += b.vy * dt * still; b.w += dt * 3.1; b.x += (b.vx + 0.02 * Math.sin(b.w)) * dt * still; b.vy -= 0.02 * dt; }
    st.bubbles = st.bubbles.filter((b) => b.y > -1.15);
  },
};

// handwheels painted on the bulkhead: centre x, y, radius of what turns (px of the picture), gearing
const WHEELS = [[645, 787, 66, 1], [796, 946, 78, -0.8], [2183, 583, 55, 1.2], [2078, 790, 66, -1], [1921, 947, 77, 0.8], [340, 1058, 31, 1.6], [463, 1058, 31, -1.3], [586, 1058, 31, 1.5], [2127, 1055, 31, 1.4], [2250, 1055, 31, -1.6], [2372, 1055, 32, 1.3], [0, 0, 0, 0]];
// gauges painted on the bulkhead: centre x, y, length of the hand
const NEEDLES = [[412, 350, 62], [228, 432, 38], [2298, 345, 64], [2497, 432, 36]];

function fresh() {
  const R = rnd(20261223), st = { R, day: 1, hush: 0, lamps: 1, beam: 0, beamT: 0, beamA: 0, run: 1, reduced: false, next: 2.5, vent: 0, bubbles: [],
    gear: 0, ring: 0, sweep: 1.2, scope: 1, warm: 0, ping: 1.4, turn: new Array(14).fill(0), wheel: Array.from({ length: 14 }, () => ({ t: R() * 5, to: 0.5, v: 0 })), hand: [0.46, 0.60, 0.52, 0.38, 0.42, 0.58], hv: [0, 0, 0, 0, 0, 0], fish: [] };
  for (let i = 0; i < 3; i++) st.fish.push(...newFish(R, true).map((o) => ({ ...o, fade: 1 })));
  for (let i = 0; i < 14; i++) st.bubbles.push({ x: (R() < 0.5 ? -0.55 : 0.6) + (R() - 0.5) * 0.2, y: 1 - R() * 2, vx: 0, vy: -(0.16 + R() * 0.2), s: 0.008 + R() * R() * 0.022, a: 0.5 + R() * 0.5, w: R() * TAU });
  return st;
}
