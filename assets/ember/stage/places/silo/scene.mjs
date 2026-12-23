/* Place 11: The Silo.
   Launch control, sixty feet down, some time in the Cold War. We sit at the console; past it runs the capsule
   to its eight-ton door, a red lamp turning over it, racks of lamps down both walls. In place of Ember there is a
   round scope in the middle of the console: it is the talk control, and it shows what the wire is doing (it
   searches, it receives, it decodes, it transmits). Two officers answer, each on his own small monitor, and the
   one spoken to comes forward. When a turn starts to think, a hand slides an eight-inch disk into the drive bay.
   Layers, far to near: the capsule (a photograph; its lamps are worked one by one from a map), the scope unit
   (a photograph on clear ground; what its tube shows is drawn here), the drive bay, the page's furniture, then
   the disk and the hand. Faces, words and the monitors' pictures are the page's own (93-place-silo.jsx).
   Every number about a picture comes from scripts/stage/bake_silo.py. */

const ROOM = [2720, 1530], BEACON = [1358, 560];                  // the capsule, and the lamp over its door (px of the picture)
const UNIT = [2420, 1115], ASP = UNIT[0] / UNIT[1];               // the scope unit as it was cut
const GLASS = [0.49963, 0.50215, 0.31525];                        // its tube: centre (of its width, of its height), radius (heights)
const BAY = [100, 110, 1900, 1642];                               // what the bay shows of the drive's picture (2336 x 1752)
// the disk in the hand, as a square laid into that picture: square to picture, and back
const H = [868.9578, 256.6896, 680, -69.01511, 295.337, 760, 0.1516415, -0.1079147, 1];
const HI = [0.00137543643, -0.00120310042, -0.0209404506, 0.000671631466, 0.00279146828, -2.57822529, -0.000136094333, 0.000483680283, 1];
const GRIP = [0.93, 0.86], ARM = [0.8, 0.6];                      // where the thumb holds the disk, and which way the arm runs back
const POP = 0.84;                                                 // how far in the disk stays when the drive lets it out again
const LABELS = ["misc", "mail", "schedule", "calls", "weather", "files", "web", "today"];
const TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, out3 = (t) => 1 - (1 - cl(t)) ** 3, in2 = (t) => cl(t) ** 2;
const hom = (M, x, y) => { const w = M[6] * x + M[7] * y + M[8]; return [(M[0] * x + M[1] * y + M[2]) / w, (M[3] * x + M[4] * y + M[5]) / w]; };
const move = (x, y) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, 0, 1];
const G0 = hom(H, GRIP[0], GRIP[1]), K0 = Math.hypot(hom(H, GRIP[0] + 0.05, GRIP[1])[0] - G0[0], hom(H, GRIP[0] + 0.05, GRIP[1])[1] - G0[1]);

/* The scope unit for the free space the page gives it: as tall as fits, on the console's top. Its foot (the last
   3% of its picture) runs on behind the frame of the text window. On a phone it is wider than the screen and
   only its middle shows. The stylesheet repeats this sum (--uh in 93-place-silo.jsx). */
export function heroRect(box, shape) {
  const k = shape === "wide" ? 0.86 : shape === "square" ? 0.78 : shape === "tall" ? 0.74 : 0.8;
  const h = shape === "tall" || shape === "low" ? box.h * k : Math.min(box.h * k, box.w / ASP), w = h * ASP;
  return [box.x + box.w / 2 - w / 2, box.y + box.h - h * 0.97, w, h];
}
/* Where the capsule's picture lies on the screen: [left, top, px for one px of the picture]. The lamp over the door
   stands over the middle of the scope; the picture is big enough to reach the console and both sides. */
function roomMap(v, top = 0) {
  const W = v.w, H_ = v.h;
  let s, bx = W / 2, by;
  if (v.shape === "wide") { s = Math.max(W / 2100, H_ / 1175); by = 0.073 * H_; }
  else if (v.shape === "square") { s = Math.max(W / 1700, H_ / 1650); by = 14 + cl(0.104 * H_, 92, 104) + 22; }
  else if (v.shape === "tall") { s = Math.max(W / 1080, H_ / 2350); by = top + 58; }
  else { s = H_ / 840; bx = 0.175 * W; by = 0.13 * H_; }
  return [bx - BEACON[0] * s, by - BEACON[1] * s, s];
}
/* The drive's picture inside its bay: it fills the bay, its top edge on the bay's, the drive in the middle. */
function bayMap(b) {
  const s = Math.max(b.w / BAY[2], b.h / BAY[3]);
  return [b.x + (b.w - BAY[2] * s) / 2 - BAY[0] * s, b.y - BAY[1] * s, s];
}

/* ---------- the disk and the hand: one move, told by the clock ----------
   s: how far the disk is in (0 at the slot's mouth as the hand holds it, 1 all in). The hand's picture goes with
   the point it holds, and backs away down the arm when it is done. */
const T_IN = 1.8, T_PUSH = 1.15, T_TAKE = 1.15, FAR = 1500;
function grip(hs, hdu, back) {
  const g = hom(H, GRIP[0] + hdu, GRIP[1] - hs), e = hom(H, GRIP[0] + hdu + 0.05, GRIP[1] - hs);
  return [g[0] + ARM[0] * back, g[1] + ARM[1] * back, Math.hypot(e[0] - g[0], e[1] - g[1]) / K0];
}
function pose(d) {
  const t = d.t;
  if (d.phase === "in") {
    if (t < 0.6) { const a = out3(t / 0.6), s = mix(-1.5, 0, a), du = mix(0.36, 0, a); return { disk: [s, du, mix(0.12, 0, a)], hand: grip(s, du, 0), led: 0 }; }
    if (t < 0.7) return { disk: [0, 0, 0], hand: grip(0, 0, 0), led: 0 };
    if (t < 1.12) { const s = mix(0, 0.86, ease((t - 0.7) / 0.42)); return { disk: [s, 0, 0], hand: grip(s, 0, 0), led: 0 }; }
    if (t < 1.3) { const a = ease((t - 1.12) / 0.18); return { disk: [mix(0.86, 1, a), 0, 0], hand: grip(mix(0.86, 0.9, a), 0, 0), led: a > 0.85 ? 1 : 0 }; }
    if (t < 1.42) return { disk: null, hand: grip(0.9, 0, 0), led: 1 };
    const a = in2((t - 1.42) / (T_IN - 1.42)); return { disk: null, hand: grip(mix(0.9, 0.72, a), 0, a * FAR), led: 1 };
  }
  if (d.phase === "push") {         // the disk is still in the mouth from the last errand: the thumb sends it home again
    if (t < 0.45) return { disk: [POP, 0, 0], hand: grip(POP, 0, (1 - out3(t / 0.45)) * FAR), led: 0 };
    if (t < 0.65) { const a = ease((t - 0.45) / 0.2); return { disk: [mix(POP, 1, a), 0, 0], hand: grip(mix(POP, 0.9, a), 0, 0), led: a > 0.85 ? 1 : 0 }; }
    if (t < 0.78) return { disk: null, hand: grip(0.9, 0, 0), led: 1 };
    const a = in2((t - 0.78) / (T_PUSH - 0.78)); return { disk: null, hand: grip(mix(0.9, 0.72, a), 0, a * FAR), led: 1 };
  }
  if (d.phase === "take") {         // nobody asked again: the hand comes back for the disk
    if (t < 0.45) return { disk: [POP, 0, 0], hand: grip(POP, 0, (1 - out3(t / 0.45)) * FAR), led: 0 };
    if (t < 0.56) return { disk: [POP, 0, 0], hand: grip(POP, 0, 0), led: 0 };
    const a = in2((t - 0.56) / (T_TAKE - 0.56)), s = mix(POP, -1.5, a), du = mix(0, 0.36, a); return { disk: [s, du, mix(0, 0.12, a)], hand: grip(s, du, 0), led: 0 };
  }
  if (d.phase === "out") { const a = cl(t / 0.32), spring = 1 - Math.exp(-6 * a) * Math.cos(9 * a); return { disk: [mix(1, POP, cl(spring, 0, 1.12)), 0, 0], hand: null, led: 0 }; }
  if (d.phase === "loaded") return { disk: null, hand: null, led: 1 };
  return { disk: null, hand: null, led: 0 };
}

/* ---------- the capsule ---------- */
const ROOM_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex, uLamps;
uniform vec4 uMap;       // the picture on the screen: left, top, px for one px of it, softness
uniform vec4 uMood;      // how busy the racks are, the lamp over the door, alarm, light in the room
uniform float uTime;
const vec2 SIZE = vec2(2720.0, 1530.0), LAMP = vec2(1358.0, 560.0);
void main(){
  vec2 p = (vW - uMap.xy)/uMap.z, uv = p/SIZE;
  vec3 c = vec3(0.0);
  if (uv.x > 0.0 && uv.y > 0.0 && uv.x < 1.0 && uv.y < 1.0) {
    c = textureLod(uTex, uv, uMap.w).rgb;
    // every lamp of the racks by itself: red ones burn, green ones wink slowly, the white and amber ones work
    vec3 lm = texture(uLamps, uv).rgb;
    if (lm.r > 0.02) {
      float ph = floor(lm.g*15.0 + 0.5)/15.0, on = 1.0;
      if (lm.b > 0.65) { float rate = mix(1.1, 5.2, uMood.x)*(0.55 + ph); on = step(0.40, hash12(vec2(floor(uTime*rate + ph*31.0), ph*97.0 + 3.0))); }
      else if (lm.b > 0.35) on = ph > 0.5 ? step(0.5, fract(uTime*0.42 + ph*7.0)) : 1.0;
      else on = ph > 0.8 ? step(0.3, fract(uTime*0.7 + ph*5.0)) : 1.0;
      c *= mix(1.0, mix(0.2, 1.5, on), lm.r);
    }
    // the lamp over the door turns: its red on the door and the ceiling comes and goes
    vec2 d = p - LAMP; float r2 = dot(d, d), near = exp(-r2/(460.0*460.0)), core = exp(-r2/(40.0*40.0));
    float red = clamp((c.r - max(c.g, c.b))*3.2, 0.0, 1.0);
    c *= 1.0 + near*(0.35 + 0.65*red)*(uMood.y*1.7 - 0.62);
    c += vec3(1.0, 0.2, 0.1)*core*uMood.y*1.1;
    c = mix(c, c*vec3(1.3, 0.5, 0.45), uMood.z*0.6);
  }
  c *= uMood.w;
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 q = (uLP[i].xy - vW)/uLP[i].w; glow += uLC[i].rgb/(1.0 + dot(q, q)*3.0); }
  c += c*glow*0.45;
  o = vec4(c, 1.0);
}
`;

/* ---------- the scope unit: a photograph, lit by the room; its six jewel lamps are worked here ---------- */
const UNIT_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uRect;
uniform vec4 uTone;      // gain, how much the lamps of the room colour it, -, alpha
uniform float uJewel[6]; // left: red, amber, green; right: red, amber, green
const vec2 AT[6] = vec2[6](vec2(0.0835, 0.722), vec2(0.140, 0.722), vec2(0.111, 0.809), vec2(0.860, 0.722), vec2(0.916, 0.724), vec2(0.8885, 0.809));
const vec3 COL[3] = vec3[3](vec3(1.0, 0.10, 0.05), vec3(1.0, 0.56, 0.10), vec3(0.16, 1.0, 0.42));
void main(){
  vec4 t = texture(uTex, vQ);
  if (t.a < 0.004) discard;
  vec3 c = t.rgb*uTone.x;
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 q = (uLP[i].xy - vW)/uLP[i].w; glow += uLC[i].rgb/(1.0 + dot(q, q)*3.0); }
  c += c*glow*uTone.y;
  vec2 px = vQ*uRect.zw; float R = 0.0103*uRect.z;
  for (int i = 0; i < 6; i++) {
    vec2 d = px - AT[i]*uRect.zw; float l2 = dot(d, d)/(R*R);
    if (l2 > 60.0) continue;
    vec3 lc = COL[i - (i/3)*3];
    c += lc*uJewel[i]*t.a*(1.5*exp(-l2/0.5) + 0.22*exp(-l2/9.0));
  }
  o = vec4(c, t.a)*uTone.w;
}
`;

/* ---------- what the tube shows ----------
   Drawn over the photograph's own glass, which keeps its reflections. Four pictures, mixed as the state changes:
   the search (a beam goes round, the rings light as it passes, returns bloom and fade), the trace (what comes in,
   moved only by words really heard), the decode (five-letter groups, typed and settling), the carrier (a ring
   that speaks). And snow when there is no copy. */
const SCOPE_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform float uTime;
uniform vec4 uMode;      // search, trace, decode, carrier
uniform vec4 uLive;      // no copy, brightness, voice, heard
uniform vec4 uBeam;      // angle of the beam, a conversation is open, 1 when nothing may move, px across the glass
uniform float uHist[24]; // what was heard, oldest first
uniform vec3 uPhos;
const float TAU = 6.2831853;
const int FONT[36] = int[36](11245, 27566, 14627, 27502, 31143, 31140, 14699, 23533, 29847, 4714, 23469, 18727, 24557, 27501, 11114, 27556, 11123, 27565, 14478, 29842, 23407, 23402, 23549, 23213, 23186, 29351, 31599, 11415, 25255, 25230, 23497, 31118, 14762, 29330, 10922, 10958);
float ring(float r, float at, float w){ return 1.0 - smoothstep(0.0, w, abs(r - at)); }
float glyph(int g, vec2 cu){        // a letter of three dots by five, in its cell
  vec2 dg = cu*vec2(4.0, 7.0); vec2 di = floor(dg), df = abs(fract(dg) - 0.5);
  if (di.x > 2.5 || di.y < 0.5 || di.y > 5.5) return 0.0;
  int bit = 14 - (int(di.y - 1.0)*3 + int(di.x));
  return float((FONT[g] >> bit) & 1)*smoothstep(0.5, 0.34, max(df.x, df.y));
}
void main(){
  vec2 p = vQ*2.0 - 1.0; float r0 = length(p);
  if (r0 > 1.0) discard;
  float px = 2.0/uBeam.w, lw = max(px*1.25, 0.009), still = uBeam.z;
  vec2 q = p*(1.0 + 0.09*r0*r0); float r = length(q), ang = atan(q.y, q.x);
  float a = 0.0;
  if (uMode.x > 0.003) {
    float da = mod(uBeam.x - ang, TAU), trail = exp(-da*1.2);
    float beam = (1.0 - smoothstep(0.0, lw*1.7, abs(r*sin(da))))*step(0.0, cos(da))*step(r, 0.965);
    float sp = abs(fract(ang/TAU*12.0 + 0.5) - 0.5)*TAU/12.0*r;
    float grat = max(max(ring(r, 0.25, lw), ring(r, 0.5, lw)), max(ring(r, 0.75, lw), ring(r, 0.965, lw*1.5)))*0.55 + (1.0 - smoothstep(0.0, lw, sp))*0.28*step(0.07, r)*step(r, 0.965);
    float s = grat*(0.16 + 1.0*trail) + trail*0.34*(0.5 + 0.5*vnoise(q*19.0 + 3.0))*step(r, 0.965) + beam*1.3;
    for (int i = 0; i < 6; i++) {
      vec2 h = hash22(vec2(float(i)*7.31 + 2.0, 4.7));
      float br = 0.2 + 0.68*h.x + 0.02*sin(uTime*0.11 + float(i)), ba = TAU*h.y + uTime*0.011*(h.x - 0.5)*4.0;
      vec2 bp = br*vec2(cos(ba), sin(ba)); float dd = length(q - bp), age = mod(uBeam.x - ba, TAU);
      s += exp(-dd*dd/(0.0011 + 0.0012*h.y))*exp(-age*0.55)*2.2;
    }
    float pulse = fract(uTime*0.55);
    s += uBeam.y*ring(r, pulse*0.9, lw*2.2)*(1.0 - pulse)*0.9;
    s += (1.0 - smoothstep(0.012, 0.03, r))*0.8;
    a += s*uMode.x;
  }
  if (uMode.y > 0.003) {
    float x = clamp(q.x*0.54 + 0.5, 0.0, 1.0), fi = x*23.0; int i0 = int(floor(fi));
    float e = mix(uHist[i0], uHist[min(i0 + 1, 23)], fract(fi)), win = smoothstep(1.0, 0.7, abs(q.x)*1.04);
    float car = sin(x*74.0 - uTime*17.0)*0.55 + sin(x*33.0 + uTime*9.0)*0.3 + sin(x*151.0 - uTime*31.0)*0.15;
    float y = (e*0.46*car + 0.014*sin(x*11.0 + uTime*2.1))*win, d = abs(q.y - y);
    float line = (1.0 - smoothstep(0.0, lw*1.5 + 0.03*e, d))*1.25 + 0.3*exp(-d*d/0.004);
    float base = (1.0 - smoothstep(0.0, lw, abs(q.y)))*step(0.5, fract(q.x*9.0))*0.16;
    float ticks = (1.0 - smoothstep(0.0, lw, abs(fract(q.x*4.0 + 0.5) - 0.5)/4.0))*(1.0 - smoothstep(0.03, 0.05, abs(q.y)))*0.3;
    a += (line*win + base + ticks + ring(r, 0.965, lw*1.5)*0.3)*uMode.y;
  }
  if (uMode.z > 0.003) {
    vec2 g = vec2(q.x/1.32 + 0.5, q.y/0.98 + 0.52); float s = 0.0;
    if (g.x > 0.0 && g.x < 1.0 && g.y > 0.0 && g.y < 1.0) {
      const vec2 N = vec2(17.0, 7.0); const float T = 1.25;
      float tt = uTime/T, line = floor(tt), f = fract(tt);
      vec2 cell = floor(g*N), cu = fract(g*N);
      float id = line - (N.y - 1.0 - cell.y);                      // which line of the message stands in this row
      float cur = cell.y > N.y - 1.5 ? floor(f*1.3*N.x) : 99.0;    // only the last row is still being typed
      float gap = step(4.5, mod(cell.x, 6.0));                     // groups of five
      float len = 11.0 + floor(hash12(vec2(id, 5.0))*7.0);
      if (gap < 0.5 && cell.x < len && cell.x <= cur && id >= 0.0) {
        float fresh = step(cur - 2.5, cell.x)*step(cell.x, cur - 0.5);      // the last few are not settled yet
        float seed = fresh > 0.5 ? floor(uTime*17.0)*(1.0 - still) : 0.0;
        int gi = int(floor(hash12(vec2(cell.x*3.7 + id*13.1, id*0.37 + seed))*35.99));
        s = cell.x > cur - 0.5 ? 0.9*step(0.12, cu.x)*step(cu.x, 0.8)*step(0.14, cu.y)*step(cu.y, 0.86) : glyph(gi, cu)*(fresh > 0.5 ? 0.7 : 1.0)*(0.55 + 0.45*smoothstep(-1.0, 3.0, cell.y));
      }
    }
    float w = fract(uTime*0.8);
    s += ring(r, 0.965, lw*1.5)*0.3 + ring(r, 0.86, lw)*0.3*step(0.75, fract(ang/TAU*24.0 - floor(uTime*8.0)/24.0 + 0.5*still));
    a += s*uMode.z;
  }
  if (uMode.w > 0.003) {
    float v = uLive.z;
    float wob = sin(ang*9.0 + uTime*6.0)*0.5 + sin(ang*17.0 - uTime*9.5)*0.3 + sin(ang*31.0 + uTime*14.0)*0.2;
    float rr = 0.815 + wob*0.085*v, d = abs(r - rr);
    float s = (1.0 - smoothstep(0.0, lw*1.5 + 0.014*v, d))*(0.75 + 0.6*v) + exp(-d*d/0.0026)*0.3*(0.35 + v);
    s += ring(r, 0.66, lw)*0.22 + ring(r, 0.965, lw*1.5)*0.3;
    s += (1.0 - smoothstep(0.0, lw, abs(fract(ang/TAU*36.0 + 0.5) - 0.5)*TAU/36.0*r))*step(0.92, r)*step(r, 0.965)*0.35;
    a += s*uMode.w;
  }
  if (uLive.x > 0.003) {
    float snow = hash12(floor(vQ*uBeam.w*0.5) + floor(uTime*24.0*(1.0 - still))*17.0);
    float bar = smoothstep(0.0, 0.3, fract(q.y*0.4 + 0.5 - uTime*0.31*(1.0 - still)));
    a = mix(a, snow*snow*0.85*(0.5 + 0.5*bar), uLive.x);
  }
  a *= mix(1.0, 0.12, smoothstep(0.30, 0.62, p.y));                  // the foot of the glass is kept dark: the state is written there
  a = (a + 0.03)*(0.9 + 0.2*hash12(gl_FragCoord.xy*0.71 + floor(uTime*30.0*(1.0 - still))));
  float edge = smoothstep(1.0, 0.93, r0);
  vec3 c = uPhos*a*uLive.y + vec3(0.55, 0.85, 0.62)*max(a - 0.95, 0.0)*0.45*uLive.y;
  o = vec4(c*edge, 0.5*edge);
}
`;

/* ---------- the drive bay: the drive in its panel, and the small red lamp in its push bar ---------- */
const BAY_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uPic;       // the drive's picture on the screen: left, top, px for one px of it, gain
uniform vec4 uLed;       // the lamp, -, -, -
void main(){
  vec2 P = (vW - uPic.xy)/uPic.z, uv = (P - vec2(100.0, 110.0))/vec2(1900.0, 1642.0);
  vec3 c = texture(uTex, clamp(uv, 0.001, 0.999)).rgb*uPic.w;
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 q = (uLP[i].xy - vW)/uLP[i].w; glow += uLC[i].rgb/(1.0 + dot(q, q)*3.0); }
  c += c*glow*0.4;
  vec2 d = P - vec2(1485.0, 587.0); float r2 = dot(d, d);
  c += vec3(1.0, 0.09, 0.04)*uLed.x*(1.7*exp(-r2/110.0) + 0.32*exp(-r2/2600.0) + 0.07*exp(-r2/30000.0));
  o = vec4(c, 1.0);
}
`;

/* ---------- the disk and the hand ----------
   The disk is a flat square laid into the drive's picture by the photograph's own perspective; it slides in its own
   plane and is cut off at the slot's lip. The hand is one photograph: all of it under the disk, its thumb once more on top. */
const HAND_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uDisk, uHand, uLabels;
uniform vec4 uPic;       // the drive's picture on the screen: left, top, px for one px of it, gain
uniform vec3 uHi[3];     // picture to the disk's own square
uniform vec4 uPose;      // how far in, sideways, turned, 1 if there is a disk
uniform vec4 uGrip;      // where the held point is now (px of the picture), how big the hand is, 1 if there is a hand
uniform vec4 uOpt;       // which label (0 to 7), -, -, -
const vec2 G0 = vec2(1630.2721, 906.1130);
const vec4 LAB = vec4(0.545, 0.705, 0.965, 0.925);
vec3 toDisk(vec2 P){
  vec3 h = vec3(dot(uHi[0], vec3(P, 1.0)), dot(uHi[1], vec3(P, 1.0)), dot(uHi[2], vec3(P, 1.0)));
  vec2 uv = h.xy/max(h.z, 1e-4); uv = vec2(uv.x - uPose.y, uv.y + uPose.x);
  float c = cos(uPose.z), s = sin(uPose.z); vec2 a = uv - 1.0; uv = 1.0 + vec2(a.x*c - a.y*s, a.x*s + a.y*c);
  return vec3(uv, h.z);
}
void main(){
  vec2 P = (vW - uPic.xy)/uPic.z;
  float below = smoothstep(-1.5, 1.5, P.y - (-0.236*P.x + 905.0));          // nothing of the disk shows above the slot's lip
  vec4 acc = vec4(0.0); float m = 0.0; vec3 dc = vec3(0.0);
  if (uPose.w > 0.5) {
    vec3 t = toDisk(P); vec2 uv = t.xy, fw = max(fwidth(uv), vec2(1e-5)), e = min(uv, 1.0 - uv)/fw;
    m = t.z > 0.02 ? clamp(min(e.x, e.y) + 0.5, 0.0, 1.0)*below : 0.0;
    vec3 ts = toDisk(P + vec2(12.0, -30.0)); vec2 es = min(ts.xy, 1.0 - ts.xy);
    float sh = ts.z > 0.02 ? smoothstep(-0.07, 0.05, min(es.x, es.y))*below : 0.0;
    acc = vec4(0.0, 0.0, 0.0, 0.42*sh);
    dc = texture(uDisk, clamp(uv, 0.003, 0.997)).rgb;
    vec2 l = (uv - LAB.xy)/(LAB.zw - LAB.xy);
    if (l.x > 0.04 && l.x < 0.96 && l.y > 0.16 && l.y < 0.95) dc *= 1.0 - 0.86*texture(uLabels, vec2(l.x, (uOpt.x + clamp((l.y - 0.16)/0.79, 0.02, 0.98))/8.0)).r;
    dc *= uPic.w;
  }
  vec4 top = vec4(0.0);
  if (uGrip.w > 0.5) {
    vec2 q = (G0 + (P - uGrip.xy)/uGrip.z - vec2(1300.0, 760.0))/vec2(1456.0, 1412.0);
    if (q.x > 0.0 && q.y > 0.0 && q.x < 0.999 && q.y < 0.999) {
      vec4 whole = texture(uHand, vec2(q.x*0.5, q.y)); whole.rgb *= uPic.w;
      top = texture(uHand, vec2(0.5 + q.x*0.5, q.y)); top.rgb *= uPic.w;
      acc = whole + acc*(1.0 - whole.a);
    }
  }
  acc = vec4(dc*m, m) + acc*(1.0 - m);
  acc = top + acc*(1.0 - top.a);
  o = acc;
}
`;

let S = null;
function fresh() {
  return { mode: [1, 0, 0, 0], err: 0, level: 0.9, beam: 0.7, ready: 0, busy: 0.25, beacon: 0.6, hush: 0, who: "commander", side: [1, 0], fwd: 0, jewel: [0, 0, 0.5, 0, 0, 0.5],
    hist: new Array(24).fill(0), histAt: 0, disk: { phase: "none", t: 0, label: 0, next: -1, pop: false, held: 0 }, led: 0, lamp: 0, reduced: false };
}

// painted steel: the unit's own pale green, as a picture that repeats; old paint is no mirror
const steel = { metal: "wood", rough: 0.15, wear: 0.5, patina: 0.5, mat: "steel", matScale: 300, matGain: 1.25, matMix: 1 };
const black = { metal: "steel", rough: 0.52, wear: 0.35, patina: 0.3, tint: [0.9, 0.95, 0.92] };
const tube = (opacity, sheen = 1) => ({ kind: "glass", color: [0.028, 0.062, 0.045], opacity, sheen });

export default {
  id: "silo",
  name: "The Silo",
  assets: 1,
  heroRect,
  face: [GLASS[0] - GLASS[2] / ASP, GLASS[1] - GLASS[2], 2 * GLASS[2] / ASP, 2 * GLASS[2]],        // the tube: what must stay in view and uncovered
  textures: {
    room: { src: "room.webp", phone: "room-phone.webp", size: ROOM, mips: true },
    lamps: { src: "lamps.webp" },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    steel: { src: "steel.webp", repeat: true, mips: true },
    drive: { src: "drive.webp", mips: true },
    disk: { src: "disk.webp", mips: true },
    hand: { src: "hand.webp", premul: true, mips: true },
    labels: { src: "labels.webp" },
  },
  shaders: (G) => ({
    room: { vs: G.PLATE_VS, fs: G.HEAD + G.NOISE + G.LIGHTS + ROOM_FS },
    unit: { vs: G.PLATE_VS, fs: G.HEAD + G.LIGHTS + UNIT_FS },
    scope: { vs: G.PLATE_VS, fs: G.HEAD + G.NOISE + SCOPE_FS },
    bay: { vs: G.PLATE_VS, fs: G.HEAD + G.LIGHTS + BAY_FS },
    hand: { vs: G.PLATE_VS, fs: G.HEAD + HAND_FS },
  }),
  ambient: [0.27, 0.31, 0.28],
  sky: [0.40, 0.47, 0.42],                // what paint and glass mirror: the capsule's own pale green under its tubes
  camera: { x: 22, y: 12, glass: 1 },
  grade: { exposure: 1.0, contrast: 1.07, saturation: 0.97, bloom: 0.85, vignette: 0.5, vignetteReach: 0.42, grain: 0.05, lift: [0.003, 0.009, 0.007], gain: [0.985, 1.0, 0.97] },
  // the room hushes a little when it listens and goes dark and red when there is no copy; the scope tells the rest
  stateLook: { listening: [0.86, 0.95, 0.10, 1, 1, 1], thinking: [1.05, 1, 0, 0.96, 1, 1.05], speaking: [1.07, 1.03, 0, 1.03, 1, 0.95], error: [0.72, 0.7, 0.2, 1.08, 0.92, 0.92] },

  /* Furniture: black bezels and dark green tubes for everything that is read, the console's own painted steel for
     everything that is a box. Slotted screws, as on the scope unit. */
  skins: {
    console: { ...steel, radius: 6, frame: 12, bevel: 5, bead: 2, rivet: { pitch: 150, r: 4.2, inset: 8, kind: 3 }, fill: { kind: "plate", color: [0.96, 0.98, 0.96], extra: 0.7, scale: 0 }, shadow: { y: -8, blur: 30, a: 0.7 } },
    window: { ...steel, radius: 14, frame: 18, bevel: 7, bead: 3.5, rivet: { pitch: 190, r: 3, inset: 9, kind: 3 }, fill: tube(0.94), shadow: { y: 10, blur: 28, a: 0.8 } },
    "window-s": { ...steel, radius: 10, frame: 10, bevel: 4, bead: 2.2, fill: tube(0.94), shadow: { y: 6, blur: 18, a: 0.8 } },
    reading: { ...steel, radius: 9, frame: 11, bevel: 4.5, bead: 2.4, rivet: { pitch: 120, r: 2.4, inset: 5.5, kind: 3 }, fill: tube(0.9, 1.2), shadow: { y: 8, blur: 22, a: 0.75 } },
    "reading-s": { ...steel, radius: 6, frame: 6, bevel: 3, bead: 1.6, fill: tube(0.92), shadow: { y: 5, blur: 14, a: 0.75 } },
    drawer: { ...steel, radius: 8, frame: 15, bevel: 5.5, bead: 3, rivet: { pitch: 130, r: 3.6, inset: 7.5, kind: 3 }, fill: tube(0.975, 0.8), shadow: { y: 16, blur: 44, a: 0.85 } },
    "drawer-s": { ...steel, radius: 7, frame: 9, bevel: 3.6, bead: 2, fill: tube(0.975, 0.8), shadow: { y: 10, blur: 30, a: 0.85 } },
    key: { ...steel, radius: 5, frame: 5, bevel: 3, bead: 1.5, fill: { kind: "enamel", color: [0.27, 0.39, 0.32] }, press: true, lamp: { x: 13, y: 13, r: 4.2, color: [1, 0.66, 0.16] }, shadow: { y: 3, blur: 7, a: 0.6 } },
    "key-s": { ...steel, radius: 5, frame: 4, bevel: 2.6, bead: 1.3, fill: { kind: "enamel", color: [0.27, 0.39, 0.32] }, press: true, lamp: { x: 11, r: 3.4, rh: 0.1, color: [1, 0.66, 0.16] } },
    chip: { ...black, radius: 4, frame: 3.6, bevel: 2.4, bead: 1.1, fill: { kind: "enamel", color: [0.05, 0.065, 0.058] }, press: true },
    go: { metal: "iron", rough: 0.4, wear: 0.7, patina: 0.2, tint: [1.1, 0.6, 0.55], radius: 7, frame: 6, bevel: 3.6, bead: 1.8, fill: { kind: "enamel", color: [1.25, 0.16, 0.1] }, press: true, shadow: { y: 3, blur: 8, a: 0.6 } },
    monitor: { ...steel, radius: 11, frame: 12, bevel: 5, bead: 3, fill: tube(0.985, 0.6), press: true, shadow: { y: 12, blur: 30, a: 0.85 } },
    "monitor-s": { ...steel, radius: 7, frame: 7, bevel: 3, bead: 2, fill: tube(0.985, 0.6), press: true, shadow: { y: 6, blur: 16, a: 0.85 } },
    board: { ...steel, radius: 6, frame: 9, bevel: 4, bead: 2.2, rivet: { pitch: 170, r: 3.2, inset: 4.6, kind: 3 }, fill: { kind: "enamel", color: [0.03, 0.036, 0.034] }, shadow: { y: 5, blur: 14, a: 0.7 } },
    "board-s": { ...steel, radius: 4, frame: 5, bevel: 2.4, bead: 1.4, fill: { kind: "enamel", color: [0.03, 0.036, 0.034] }, shadow: { y: 3, blur: 8, a: 0.7 } },
    bay: { ...steel, radius: 6, frame: 11, bevel: 4.5, bead: 2.4, rivet: { pitch: 150, r: 3.6, inset: 5.5, kind: 3 }, fill: { kind: "enamel", color: [0.02, 0.025, 0.022] } },
    "bay-s": { ...steel, radius: 4, frame: 6, bevel: 2.6, bead: 1.6, fill: { kind: "enamel", color: [0.02, 0.025, 0.022] } },
  },

  /* A still of the place with nobody at the console (1280 by 800): the same sums as the stylesheet. */
  stillLayout(w, h) {
    const m = 14, hang = cl(0.104 * h, 92, 104), rest = cl(0.27 * h, 228, 300), ww = Math.min(940, 0.54 * w), side = (w - ww) / 2 - m - 10;
    const P = (id, skin, x, y, pw, ph) => ({ id, skin, x, y, w: pw, h: ph });
    return { view: [w, h], boxes: { ember: [m, m + hang + 6, w - 2 * m, h - m - rest - 4 - (m + hang + 6)], bay: [w / 2 + ww / 2 + 10, h - m - rest * 1.2, side + m, rest * 1.2 + m] },
      parts: [P("console", "console", -40, h - m - rest - 10, w + 80, m + rest + 50), P("bay", "bay", w / 2 + ww / 2 + 10, h - m - rest * 1.2, side + m + 24, rest * 1.2 + m + 24)] };
  },

  /* What the drive is doing, for the browser check: none, in, loaded, out, take or push, how long, and which disk. */
  drive() { const st = S || fresh(), d = st.disk; return { phase: d.phase, t: d.t, label: LABELS[d.label], led: st.led }; },

  lights(f) {
    const st = S || fresh(), v = f.view, box = f.box("ember"), g = f.glass;
    const r = box ? heroRect(box, v.shape) : [v.w * 0.25, v.h * 0.25, v.w * 0.5, v.w * 0.5 / ASP];
    const gc = [r[0] + GLASS[0] * r[2] + g[0], r[1] + GLASS[1] * r[3] + g[1]], R = GLASS[2] * r[3];
    const map = roomMap(v, box && v.shape === "tall" ? box.y : 0), far = f.shift(0.3);
    const mon = f.parts("monitor").sort((a, b) => b.w - a.w)[0];
    return [
      { x: gc[0], y: gc[1], z: R * 0.9, reach: R * 2.6, color: [0.25, 1.0, 0.5], power: (0.3 + 0.5 * st.level) * (1 - 0.6 * st.err) },
      { x: map[0] + BEACON[0] * map[2] + far[0], y: map[1] + BEACON[1] * map[2] + far[1], z: 120, reach: 520 * map[2], color: [1, 0.16, 0.08], power: 0.5 * st.beacon + 0.7 * f.ch.alarm * (0.6 + 0.4 * Math.sin(f.t * 6)) },
      { x: v.w * 0.5, y: -v.h * 0.25, z: 420, reach: v.w * 0.9, color: [0.82, 0.95, 0.86], power: 0.34 * (1 - 0.35 * st.hush) * (1 - 0.6 * f.ch.alarm) },
      mon ? { x: mon.x + mon.w / 2 + g[0], y: mon.y + mon.h / 2 + g[1], z: 150, reach: mon.w * 1.5, color: [0.7, 0.9, 0.78], power: 0.5 * st.fwd } : { x: 0, y: 0, z: 100, reach: 1, color: [0, 0, 0], power: 0 },
    ];
  },

  build(f) {
    const st = S || fresh(), v = f.view, box = f.box("ember"), g = f.glass, phone = f.tier === "phone";
    st.reduced = f.reduced;
    // the capsule
    const map = roomMap(v, box && v.shape === "tall" ? box.y : 0), far = f.shift(0.3);
    const room = f.custom("room", { blend: "none", tex: { uTex: "room", uLamps: "lamps" },
      u: { uMap: [map[0] + far[0], map[1] + far[1], map[2], phone ? 0 : 0.35], uMood: [st.busy, st.beacon, f.ch.alarm, 0.74 * (1 - 0.3 * st.hush)] } });
    room.clear = [0, 0, 0, 0]; room.layer = "plate";
    if (!box) return;
    // the scope unit and its shadow on what stands behind it
    const r = heroRect(box, v.shape), x = r[0] + g[0], y = r[1] + g[1], w = r[2], h = r[3];
    if (!f.noShadows) f.push({ prog: "shadow", target: "scene", mesh: "quad", blend: "premul", tex: {}, u: { uM: move(x + w * 0.012, y + h * 0.03), uSize: [w * 0.976, h * 0.95], uView: [v.w, v.h], uShape: [h * 0.05, 0, 0, 0], uGrow: 70, uShadow: [0, h * 0.035, h * 0.11, 0.72] } });
    f.custom("unit", { rect: [x, y, w, h], tex: { uTex: "hero" }, u: { uTone: [0.56, 0.95, 0, 1], uJewel: st.jewel.slice() } }).layer = "hero";
    const R = GLASS[2] * h, gx = x + GLASS[0] * w, gy = y + GLASS[1] * h;
    f.custom("scope", { rect: [gx - R, gy - R, 2 * R, 2 * R], u: { uMode: st.mode.slice(), uLive: [st.err, st.level, f.ch.voice, cl(f.ch.hear)], uBeam: [st.beam, st.ready, f.reduced ? 1 : 0, 2 * R], uHist: st.hist.slice(), uPhos: [0.3, 1.0, 0.5] } }).layer = "hero";
  },

  /* The drive bay is let into the console, so it is drawn after the console's steel: the drive's picture inside the
     bay's frame, then the disk and the hand, which are nearer than any furniture. */
  front(f) {
    const st = S || fresh(), bay = f.box("bay"); if (!bay) return;
    const g = f.glass, v = f.view, pic = bayMap(bay), x = bay.x + g[0], y = bay.y + g[1], tall = v.shape === "tall" || v.shape === "low";
    const fr = tall ? 5 : 10, uPic = [pic[0] + g[0], pic[1] + g[1], pic[2], 0.86 + 0.24 * st.lamp];
    f.custom("bay", { rect: [x + fr, y + (tall ? 0 : fr), bay.w - fr, bay.h - (tall ? fr : fr)], blend: "none", tex: { uTex: "drive" }, u: { uPic, uLed: [st.led, 0, 0, 0] } }).layer = "bay";
    const p = pose(st.disk); if (!p.disk && !p.hand) return;
    const y1 = tall ? Math.min(v.h, y + bay.h * 1.75) : Math.min(v.h, y + bay.h), x1 = Math.min(v.w, x + bay.w + 12);
    f.custom("hand", { rect: [x + fr, y + (tall ? 0 : fr), x1 - x - fr, y1 - y - (tall ? 0 : fr)], tex: { uDisk: "disk", uHand: "hand", uLabels: "labels" },
      u: { uPic, uHi: HI.slice(), uPose: p.disk ? [p.disk[0], p.disk[1], p.disk[2], 1] : [0, 0, 0, 0], uGrip: p.hand ? [p.hand[0], p.hand[1], p.hand[2], 1] : [0, 0, 1, 0], uOpt: [st.disk.label, 0, 0, 0] } });
  },

  setup(core) {
    S = fresh();
    // dust in the light of the tubes overhead
    core.emitter({ kind: 2, max: 30, layer: "front", depth: 1.5, fadeIn: 0.25, fadeOut: 0.6, warm: 200,
      rate: () => 1.6,
      spawn(f) { return { x: f.random() * f.view.w, y: f.random() * f.view.h * 0.6, vx: (f.random() - 0.5) * 5, vy: 1 + 3 * f.random(), life: 9 + 8 * f.random(), size: (0.9 + 2.2 * f.random() * f.random()) * f.k + 0.4, color: [0.85, 1, 0.9], a: 0.035 + 0.05 * f.random() }; } });
  },

  /* What the page tells the place: who has the floor ("crew") and whether his window has come forward ("forward"),
     that a turn has gone to work and on what ("disk", a label's name or number), and that its answer is whole ("done"). */
  signal(core, kind, value) {
    const st = S; if (!st) return;
    if (kind === "crew") st.who = value === "deputy" ? "deputy" : "commander";
    else if (kind === "forward") st.fwdWant = value ? 1 : 0;
    else if (kind === "disk") {
      const d = st.disk, label = Math.max(0, typeof value === "number" ? value : LABELS.indexOf(String(value))) % 8;
      if (core.reduced) { d.phase = "loaded"; d.t = 0; d.label = label; d.pop = false; return; }
      if (d.phase === "none") { d.phase = "in"; d.t = 0; d.label = label; d.pop = false; }
      else if (d.phase === "out") { if (label === d.label) { d.phase = "push"; d.t = 0; d.pop = false; } else { d.phase = "take"; d.t = 0; d.next = label; } }
      else if (d.phase === "take") d.next = label;
    } else if (kind === "clear") { st.disk.phase = "none"; st.disk.t = 0; st.disk.pop = false; st.disk.next = -1; }      // the drive is empty again (the browser check asks, before its pictures of the hand)
    else if (kind === "done") {
      const d = st.disk;
      if (d.phase === "loaded" && (d.t > 0.5 || core.reduced)) { d.phase = "out"; d.t = core.reduced ? 1 : 0; }
      else if (d.phase === "in" || d.phase === "push" || d.phase === "loaded") d.pop = true;
      else if (d.phase === "take") d.next = -1;
    }
  },

  update(core, dt) {
    const st = S; if (!st) return;
    const ch = core.ch, phase = core.phase, still = core.reduced ? 0 : 1, k = (rate) => Math.min(1, dt * rate);
    const listen = phase === "listening" ? 1 : 0, think = phase === "thinking" ? 1 : 0, speak = phase === "speaking" ? 1 : 0, open = phase === "open" ? 1 : 0, error = phase === "error" ? 1 : 0;
    // what the tube shows
    const want = [listen || think || speak ? 0 : 1, listen, think, speak];
    for (let i = 0; i < 4; i++) st.mode[i] = core.reduced ? want[i] : st.mode[i] + (want[i] - st.mode[i]) * k(7);
    st.err += (error - st.err) * (core.reduced ? 1 : k(6));
    st.ready += (open - st.ready) * k(4);
    st.level += ((error ? 0.7 : listen ? 1.05 : think ? 1.0 : speak ? 1.0 + 0.25 * ch.voice.x : open ? 1.0 : 0.82) - st.level) * k(4);
    st.beam = (st.beam + dt * still * (open ? 2.3 : 1.5)) % TAU;
    st.hush += (listen - st.hush) * k(2.5);
    st.busy += ((think ? 1 : speak ? 0.6 : listen ? 0.1 : 0.28) * (1 - error) - st.busy) * k(3);
    // the lamp over the door turns slowly; when there is no copy it goes round fast
    const turn = 0.5 + 0.5 * Math.sin(core.time * (error ? 7 : 2.1));
    st.beacon = core.reduced ? 0.6 : 0.34 + 0.66 * turn * turn * turn;
    // what was heard: one step of the trace 24 times a second
    st.histAt += dt * still;
    while (st.histAt > 1 / 24) { st.histAt -= 1 / 24; st.hist.shift(); st.hist.push(listen ? cl(0.06 + ch.hear.x * 0.9, 0, 1.1) : 0); }
    // the six jewel lamps: the left three are the commander's line, the right three the deputy's. Green: ready. Amber: at work. Red: no copy.
    const blink = Math.sin(core.time * 9) > 0 ? 1 : 0.15;
    for (let s = 0; s < 2; s++) {
      const mine = (st.who === "deputy") === (s === 1) ? 1 : 0, busy = mine * (think ? (core.reduced ? 1 : blink) : listen ? 0.85 : 0);
      const to = [error * (core.reduced ? 1 : blink), busy, error ? 0 : mine && speak ? 0.75 + 0.5 * ch.voice.x : busy ? 0.12 : 0.42];
      for (let i = 0; i < 3; i++) st.jewel[s * 3 + i] += (to[i] - st.jewel[s * 3 + i]) * (core.reduced ? 1 : k(16));
    }
    st.fwd += ((st.fwdWant || 0) - st.fwd) * k(3);
    // the drive
    const d = st.disk; d.t += dt;
    if (d.phase === "in" && d.t >= T_IN) { d.phase = "loaded"; d.t = 0; }
    else if (d.phase === "push" && d.t >= T_PUSH) { d.phase = "loaded"; d.t = 0; }
    else if (d.phase === "loaded" && d.pop && d.t > 0.5) { d.phase = "out"; d.t = 0; d.pop = false; }
    else if (d.phase === "out" && d.t > 9 && !core.reduced) { d.phase = "take"; d.t = 0; d.next = -1; }
    else if (d.phase === "take" && d.t >= T_TAKE) { if (d.next >= 0) { d.phase = "in"; d.label = d.next; d.next = -1; } else d.phase = "none"; d.t = 0; }
    const p = pose(d), chatter = d.phase === "loaded" && think && still ? 0.55 + 0.45 * (Math.sin(core.time * 43) * Math.sin(core.time * 17.3) > -0.2 ? 1 : 0) : 1;
    st.led += (p.led * chatter - st.led) * k(30);
    // somebody turns the light over the drive up while there is a hand in it
    st.lamp += ((p.hand ? 1 : d.phase === "loaded" ? 0.5 : 0) - st.lamp) * (core.reduced ? 1 : k(5));
  },
};
