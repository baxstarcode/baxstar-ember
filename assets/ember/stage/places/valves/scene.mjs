/* Place 3: The Valve Room.
   A recording room built inside a giant tube amplifier. Ember is the biggest valve in it: a brass skull under a
   glass dome with the filament where her brain would be, standing behind the mixing desk. Behind everything, five
   tiers of glowing valves. Beside her the rack: four backlit meters whose needles have weight, a tape transport
   whose reels, flywheel, belt and rollers run, the conversation behind smoked glass, and a row of heavy keys.
   Layers, far to near: the wall of valves, the tape transport (in the box the page calls "band"), Ember, dust,
   then the rack's furniture, which this place draws with a program of its own (see PANEL_FS).
   Every state of hers changes the whole room: see ROOM below. */

const HERO = [1752, 2336], DECK = [3061, 1312], WALL = [2720, 1530];
// where things are on her picture, as fractions of its width and height
const FIL = [0.5023, 0.2932], MOUTH = [0.5023, 0.6421], EYE_L = [0.3779, 0.4366], EYE_R = [0.6221, 0.4366];
// how her picture sits in the space the page gives her: [height as a share of the box, widest she may be as a share
// of the box (her cables may run out of it), where her middle is]. The stylesheet repeats these (--hero-k, -kw, -cx).
const FIT = { wide: [1.12, 1.24, 0.47], square: [1.12, 1.3, 0.5], tall: [1.27, 3, 0.5], low: [1.2, 1.5, 0.5] };
export function heroRect(box, shape) {
  const [k, kw, cx] = FIT[shape] || FIT.wide, asp = HERO[0] / HERO[1];
  const h = Math.min(box.h * k, box.w * kw / asp), w = h * asp;
  return [box.x + box.w * cx - w / 2, box.y + box.h - h / k, w, h];
}
const at = (r, uv) => [r[0] + uv[0] * r[2], r[1] + uv[1] * r[3]];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const TAU = Math.PI * 2;

/* What each state does to the room. room: the light on the wall and the rack; valve: how hot the valves glow;
   wave: a wave of heat that runs along the shelves; bl: the lamps behind the meters; deck: the light on the tape
   machine; rec and play: its two lamps; tape: tape speed; fly: turns a second of the flywheel; prog: where the
   programme needles rest. */
const ROOM = {
  idle:      { room: 0.62, valve: 0.50, wave: 0.0, bl: 0.93, deck: 0.86, rec: 0, play: 0.22, tape: 1.0, fly: 0.11, prog: 0.05 },
  open:      { room: 0.64, valve: 0.56, wave: 0.0, bl: 0.96, deck: 0.88, rec: 0, play: 0.40, tape: 1.2, fly: 0.13, prog: 0.07 },
  listening: { room: 0.30, valve: 0.30, wave: 0.0, bl: 0.76, deck: 0.52, rec: 1, play: 0.00, tape: 2.2, fly: 0.08, prog: 0.08 },
  thinking:  { room: 0.55, valve: 0.60, wave: 0.9, bl: 1.00, deck: 0.90, rec: 0, play: 0.22, tape: 10.0, fly: 0.42, prog: 0.42 },
  speaking:  { room: 0.74, valve: 0.78, wave: 0.0, bl: 1.05, deck: 1.00, rec: 0, play: 1.00, tape: 2.2, fly: 0.20, prog: 0.20 },
  error:     { room: 0.30, valve: 0.08, wave: 0.0, bl: 0.62, deck: 0.46, rec: 0, play: 0.00, tape: 0.0, fly: 0.00, prog: -0.05 },
};

/* The tape transport, measured on its picture (pixels of the original, 3061 by 1312).
   Each wheel: centre, the radius inside which it turns, and what drives it. A positive angle is clockwise. */
const PACK_L = 270, PACK_R = 160;        // how much tape is on each reel: the fuller reel turns slower
const WHEELS = [
  { c: [1102.5, 521], r: 362, drive: "reelL" }, { c: [1958.5, 521], r: 363, drive: "reelR" },
  { c: [407, 903], r: 231, drive: "fly" }, { c: [828, 990.5], r: 66, drive: "pulley" },
  { c: [1133, 993], r: 34, drive: "roll" }, { c: [1930, 991.5], r: 37, drive: "roll" }, { c: [1785.5, 1013], r: 54, drive: "pinch" },
];
const GAUGE = [2605, 634.5, 118];        // the blank pressure gauge: centre and the radius of its face
const LAMP_REC = [1470, 212, 44], LAMP_PLAY = [1592, 212, 44];      // two jewel lamps this place adds, between the reels
const COUNTER = [400, 372, 108];         // and a tape counter, above the flywheel: centre and the height of its window
// which part of the transport is shown: all of it in a broad space, the two reels in a squarer one, one reel in a narrow one
const FULL = [0.012, 0.0, 0.988, 1.0], CORE = [0.228, 0.03, 0.772, 0.97], LEFT = [0.20, 0.03, 0.62, 0.97];
/* The belt from the flywheel to the pulley: where a point s px along it is, and which way it runs there. */
const BELT = (() => {
  const C1 = [407, 903], R1 = 244, C2 = [828, 990.5], R2 = 78, dx = C2[0] - C1[0], dy = C2[1] - C1[1], D = Math.hypot(dx, dy);
  const phi = Math.atan2(dy, dx), beta = Math.acos((R1 - R2) / D), arc1 = R1 * (TAU - 2 * beta), run = Math.sqrt(D * D - (R1 - R2) ** 2), arc2 = R2 * 2 * beta;
  return { C1, R1, C2, R2, phi, beta, arc1, run, arc2, len: arc1 + 2 * run + arc2 };
})();
function beltAt(s) {
  const b = BELT, on = (c, r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), -Math.sin(a), Math.cos(a)];
  s = ((s % b.len) + b.len) % b.len;
  if (s < b.arc1) return on(b.C1, b.R1, b.phi + b.beta + s / b.R1);
  s -= b.arc1;
  if (s < b.run) { const p = on(b.C1, b.R1, b.phi - b.beta); return [p[0] + p[2] * s, p[1] + p[3] * s, p[2], p[3]]; }
  s -= b.run;
  if (s < b.arc2) return on(b.C2, b.R2, b.phi - b.beta + s / b.R2);
  s -= b.arc2;
  const p = on(b.C2, b.R2, b.phi + b.beta); return [p[0] + p[2] * s, p[1] + p[3] * s, p[2], p[3]];
}

/* A picture's box inside a rectangle: cover it, keep `focus` in view, never leave `sub` (u0, v0, u1, v1). */
function cover(rect, size, sub, focus = [0.5, 0.5]) {
  const sw = (sub[2] - sub[0]) * size[0], sh = (sub[3] - sub[1]) * size[1], ra = rect[2] / rect[3];
  let su, sv; if (ra > sw / sh) { su = sub[2] - sub[0]; sv = su * size[0] / ra / size[1]; } else { sv = sub[3] - sub[1]; su = sv * size[1] * ra / size[0]; }
  return [su, sv, clamp(sub[0] + (sub[2] - sub[0]) * focus[0] - su / 2, sub[0], sub[2] - su), clamp(sub[1] + (sub[3] - sub[1]) * focus[1] - sv / 2, sub[1], sub[3] - sv)];
}
/* Where the transport is on the page: its rectangle, the part of the picture in it, and a way from picture to page. */
function deckView(f) {
  const band = f.box("band"); if (!band || band.w < 120 || band.h < 90) return null;
  const rect = [band.x + f.glass[0], band.y + f.glass[1], band.w, band.h], a = band.w / band.h;
  const uv = cover(rect, DECK, a > 1.75 ? FULL : a > 1.0 ? CORE : LEFT, [0.5, 0.5]);
  uv[3] = Math.min(uv[3], 0.105);        // a low space cuts the picture's foot, never the tops of the reels
  return { rect, uv, at: (p) => [rect[0] + (p[0] / DECK[0] - uv[2]) / uv[0] * rect[2], rect[1] + (p[1] / DECK[1] - uv[3]) / uv[1] * rect[3]], scale: rect[2] / (uv[0] * DECK[0]) };
}

/* ---------- programs of this place's own ---------- */
// The wall: every valve is told how hot it is. What glows in the picture, and what that glow lights, follows it.
const WALL_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uUV; uniform float uTime;
uniform vec4 uRoom;      // light of the room, heat of the valves, strength of the wave, alarm
uniform vec4 uBeat;      // her voice, a valve that fails (column, tier), soft focus
float heatOf(vec2 cell){
  float id = hash12(cell + 3.1);
  float breath = 0.88 + 0.12*sin(uTime*0.55 + id*6.283);
  float wave = 0.5 + 0.5*sin(cell.x*0.62 - uTime*2.1 + cell.y*0.9);
  float h = uRoom.y*breath + uRoom.z*(wave*wave*1.15 - 0.25) + uBeat.x*(0.55 + 0.35*id);
  // one valve fails: it flashes and goes dark
  float dead = step(abs(cell.x - uBeat.y), 0.5)*step(abs(cell.y - uBeat.z), 0.5);
  float flash = smoothstep(0.04, 0.22, uRoom.w)*(1.0 - smoothstep(0.22, 0.7, uRoom.w));
  h = mix(h, flash*3.2, dead*step(0.02, uRoom.w));
  return max(h, 0.0);
}
void main(){
  vec2 uv = vQ*uUV.xy + uUV.zw;
  vec3 c = textureLod(uTex, uv, uBeat.w).rgb;
  vec2 g = vec2((uv.x - 0.0371)/0.06618, uv.y/0.1987 - 0.02);          // fourteen across, five tiers
  vec2 cell = floor(g), f = fract(g);
  // the heat of this valve, blended a little into its neighbours so the light on the shelf has no seams
  float h0 = heatOf(cell), hx = heatOf(cell + vec2(f.x < 0.5 ? -1.0 : 1.0, 0.0));
  float heat = mix(h0, hx, smoothstep(0.32, 0.5, abs(f.x - 0.5))*0.5);
  float glow = smoothstep(0.10, 0.42, c.r - c.b*1.15);                 // what the valves' own light reaches
  float core = smoothstep(0.50, 0.92, c.r)*smoothstep(0.06, 0.26, c.r - c.b*1.4);      // the filaments themselves
  vec3 lit = c*uRoom.x*mix(vec3(1.0), vec3(0.72, 0.86, 1.12), uRoom.w*0.7);
  lit = mix(lit, c*(0.20 + 0.98*heat), glow);
  lit += c*core*max(heat - 0.55, 0.0)*vec3(1.5, 1.0, 0.55);
  lit = mix(lit, vec3(1.0, 0.97, 0.9)*2.2, core*clamp(heat - 1.6, 0.0, 1.0));
  o = vec4(lit, 1.0);
}`;
// The tape transport: wheels turn inside their rims. The paint is turned, the light on it is not.
const DECK_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uUV; uniform float uTime;
uniform vec2 uTexSize;
uniform vec4 uBand;        // where the picture is on the page; the rectangle drawn is a little bigger, for its shadow
uniform vec4 uWheel[8];    // centre (px of the picture), radius, angle
uniform vec4 uMark[2];     // a splice in the belt: where it is, and which way the belt runs there
uniform vec4 uRoom;        // light on the machine, warmth from her side, the gauge's needle (0..1), alarm
uniform vec4 uGauge;       // centre, radius of the face (px), -
uniform vec4 uLampA;       // the red lamp: centre, radius, how lit
uniform vec4 uLampB;       // the amber lamp
uniform vec4 uCountP;      // the tape counter: centre, height of its window (px of the picture), -
uniform vec4 uCountW;      // what each of its four wheels shows, units first: the figure, and how far it has rolled on to the next
vec3 lightOff(vec3 c, vec3 soft){ return (c + 0.02)/(soft + 0.02); }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba*clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0)); }
// a figure painted on a counter wheel: square-shouldered, as on an old odometer. p: x from -1 to 1, y from -1.5 (top) to 1.5
float figure(vec2 p, float n){
  const int MASK[10] = int[10](0x7E, 0x00, 0x6D, 0x79, 0x33, 0x5B, 0x5F, 0x00, 0x7F, 0x7B);
  int k = int(mod(n + 0.5, 10.0)), m = MASK[k]; float d = 9.0;
  if (k == 1) return min(sdSeg(p, vec2(0.12, -1.5), vec2(0.12, 1.5)), sdSeg(p, vec2(-0.42, -0.98), vec2(0.12, -1.5)));
  if (k == 7) return min(sdSeg(p, vec2(-0.7, -1.5), vec2(0.7, -1.5)), sdSeg(p, vec2(0.7, -1.5), vec2(-0.05, 1.5)));
  if ((m & 0x40) != 0) d = min(d, sdSeg(p, vec2(-0.7, -1.5), vec2(0.7, -1.5)));
  if ((m & 0x20) != 0) d = min(d, sdSeg(p, vec2(0.7, -1.5), vec2(0.7, 0.0)));
  if ((m & 0x10) != 0) d = min(d, sdSeg(p, vec2(0.7, 0.0), vec2(0.7, 1.5)));
  if ((m & 0x08) != 0) d = min(d, sdSeg(p, vec2(-0.7, 1.5), vec2(0.7, 1.5)));
  if ((m & 0x04) != 0) d = min(d, sdSeg(p, vec2(-0.7, 0.0), vec2(-0.7, 1.5)));
  if ((m & 0x02) != 0) d = min(d, sdSeg(p, vec2(-0.7, -1.5), vec2(-0.7, 0.0)));
  if ((m & 0x01) != 0) d = min(d, sdSeg(p, vec2(-0.7, 0.0), vec2(0.7, 0.0)));
  return d;
}
vec3 lampOn(vec3 c, vec2 px, vec4 L, vec3 tint, float room){
  vec2 q = px - L.xy; float l = length(q), r = L.z, lv = L.w;
  c *= 1.0 - 0.5*smoothstep(r*2.3, r*1.2, length(q - vec2(r*0.20, r*0.26)));        // the collar's shadow on the plate
  c += c*tint*lv*7.0*exp(-l*l/(r*r*16.0));                                             // its light on the plate
  if (l < r*1.5) {
    float k = (l - r)/(r*0.5);
    vec3 n = normalize(vec3(q/max(l, 1e-3)*(k*2.0 - 1.0)*0.95, 0.7));
    float hi = max(dot(n, normalize(vec3(-0.5, -0.62, 0.6))), 0.0);
    vec3 collar = mix(vec3(0.10, 0.075, 0.04), vec3(0.72, 0.60, 0.36), pow(hi, 2.4))*room + tint*lv*0.12;
    c = mix(c, collar, smoothstep(r*1.5, r*1.44, l));
    float fa = atan(q.y, q.x);
    vec3 dome = tint*(0.05 + 2.6*lv)*(1.0 - 0.5*l/r)*(0.86 + 0.14*cos(fa*8.0)*smoothstep(0.2, 0.9, l/r));
    dome += vec3(1.0)*exp(-dot(q + r*0.33, q + r*0.33)/(r*r*0.045))*(0.16 + 0.5*lv);
    c = mix(c, dome, smoothstep(r, r*0.93, l));
  }
  return c;
}
void main(){
  vec2 bq = (vW - uBand.xy)/uBand.zw;
  vec2 away = max(max(-bq, bq - 1.0), 0.0)*uBand.zw; float far = length(away);
  if (far > 0.0) { o = vec4(0.0, 0.0, 0.0, 0.66*exp(-far*far/70.0)); return; }
  vec2 uv = bq*uUV.xy + uUV.zw, px = uv*uTexSize;
  vec3 c = texture(uTex, uv).rgb;
  for (int i = 0; i < 8; i++) {
    vec4 w = uWheel[i]; if (w.z <= 0.0) continue;
    vec2 d = px - w.xy; float r = length(d);
    if (r < w.z) {
      float cs = cos(w.w), sn = sin(w.w);
      vec2 q = w.xy + vec2(d.x*cs + d.y*sn, -d.x*sn + d.y*cs), quv = q/uTexSize;
      float lod = log2(max(w.z/7.0, 2.0)*float(textureSize(uTex, 0).x)/uTexSize.x);       // a blur about a seventh of the wheel wide
      vec3 turned = lightOff(texture(uTex, quv).rgb, textureLod(uTex, quv, lod).rgb)*(textureLod(uTex, uv, lod).rgb + 0.02) - 0.02;
      c = mix(c, max(turned, 0.0), 1.0 - smoothstep(w.z*0.955, w.z, r));
      if (i > 2) {                                                         // a drilled hole in the pulley and the rollers, a dab of paint on the rubber wheel
        vec2 l = (q - w.xy)/w.z; float hole = 1.0 - smoothstep(0.085, 0.13, length(l - vec2(0.62, 0.0)));
        c = i == 6 ? mix(c, vec3(0.62, 0.59, 0.50)*(0.35 + lum(c)*4.0), (1.0 - smoothstep(0.07, 0.11, length(l - vec2(0.78, 0.0))))*0.9) : mix(c, c*0.16, hole*0.92);
        if (i == 3) c = mix(c, c*0.3, (1.0 - smoothstep(0.02, 0.045, abs(l.y)))*step(0.22, -l.x)*step(-l.x, 0.80)*0.7);      // and a scribed line on the pulley
      }
    }
  }
  // the belt's splice goes round with it
  for (int i = 0; i < 2; i++) {
    vec2 dm = px - uMark[i].xy; float al = dot(dm, uMark[i].zw), ac = dot(dm, vec2(-uMark[i].w, uMark[i].z));
    float k = (1.0 - smoothstep(10.0, 14.0, abs(al)))*(1.0 - smoothstep(6.0, 8.5, abs(ac)))*(i == 0 ? 1.0 : 0.6);
    c = mix(c, c*0.5 + vec3(0.050, 0.028, 0.014), k*0.9);
    c = mix(c, vec3(0.50, 0.44, 0.33), (1.0 - smoothstep(1.4, 2.8, length(vec2(abs(al) - 5.5, ac))))*k);
  }
  // the pressure gauge: a face with marks and a needle with a little weight
  vec2 gq = (px - uGauge.xy)/uGauge.z; float gr = length(gq);
  if (gr < 1.0) {
    float ang = atan(gq.x, -gq.y), arc = step(abs(ang), 2.36);
    float u = (ang + 2.356)/4.712;
    float major = abs(fract(u*8.0 + 0.5) - 0.5)/8.0*4.712*gr, minor = abs(fract(u*40.0 + 0.5) - 0.5)/40.0*4.712*gr;
    float ink = arc*(1.0 - smoothstep(0.012, 0.022, major))*step(0.70, gr)*step(gr, 0.90);
    ink = max(ink, arc*(1.0 - smoothstep(0.005, 0.012, minor))*step(0.82, gr)*step(gr, 0.90));
    float red = arc*step(0.78, u)*smoothstep(0.60, 0.62, gr)*(1.0 - smoothstep(0.66, 0.68, gr));
    c = mix(c, c*vec3(0.16, 0.13, 0.11), ink*0.85); c = mix(c, vec3(0.50, 0.10, 0.06), red*0.8);
    float a = mix(-2.356, 2.356, clamp(uRoom.z, -0.03, 1.03)); vec2 dir = vec2(sin(a), -cos(a));
    for (int k = 0; k < 2; k++) {
      vec2 qq = k == 0 ? gq - vec2(0.03, 0.045) : gq; float along = clamp(dot(qq, dir), -0.2, 0.8), dist = length(qq - dir*along);
      float n = 1.0 - smoothstep(0.018, 0.034, dist);
      c = k == 0 ? c*(1.0 - 0.4*n) : mix(c, vec3(0.06, 0.045, 0.04), n);
    }
    c = mix(c, vec3(0.42, 0.33, 0.17)*(0.8 - 0.4*gq.y/0.11), 1.0 - smoothstep(0.085, 0.11, gr));
    c = mix(c, vec3(0.05), 1.0 - smoothstep(0.02, 0.035, gr));
  }
  // the tape counter: four wheels behind a small window in a brass frame
  vec2 cq = px - uCountP.xy; float ch_ = uCountP.z, cw = ch_*0.60, bz = ch_*0.20;
  float over = max(abs(cq.x) - cw*2.0, abs(cq.y) - ch_*0.5);
  if (over < bz*1.9) {
    c *= 1.0 - 0.45*smoothstep(bz*1.9, bz*0.9, max(abs(cq.x - bz*0.3) - cw*2.0, abs(cq.y - bz*0.45) - ch_*0.5))*step(bz, over);     // the frame's shadow on the plate
    if (over < bz && over > 0.0) {
      float t = over/bz; vec2 dirn = abs(cq.x) - cw*2.0 > abs(cq.y) - ch_*0.5 ? vec2(sign(cq.x), 0.0) : vec2(0.0, sign(cq.y));
      vec3 n = normalize(vec3(dirn*(t*2.0 - 1.0)*1.1, 0.8));
      float hi = max(dot(n, normalize(vec3(-0.5, -0.62, 0.6))), 0.0);
      c = mix(vec3(0.15, 0.11, 0.06), vec3(0.74, 0.60, 0.35), pow(hi, 2.2))*(0.85 + 0.3*vnoise(px*0.05));
    } else if (over <= 0.0) {
      float wx = (cq.x + cw*2.0)/cw, wi = clamp(floor(wx), 0.0, 3.0), lx = (fract(wx) - 0.5)*2.0, ly = cq.y/(ch_*0.5);
      float v = uCountW[int(3.0 - wi)], f = fract(v), d0 = floor(v);
      vec2 g0 = vec2(lx*1.55, (ly + 2.0*f)*2.0), g1 = vec2(lx*1.55, (ly + 2.0*f - 2.0)*2.0);
      float ink = 1.0 - smoothstep(0.15, 0.25, min(figure(g0, d0), figure(g1, d0 + 1.0)));
      float round_ = 0.30 + 0.70*cos(ly*1.32);                             // the wheel curves away above and below
      vec3 wheel = mix(vec3(0.045, 0.042, 0.040), vec3(0.88, 0.84, 0.72), ink)*round_;
      wheel *= 1.0 - 0.75*smoothstep(0.86, 1.0, abs(lx));                  // the gaps between the wheels
      wheel *= 0.55 + 0.45*smoothstep(-1.0, -0.55, ly);                    // the frame shades the top
      c = wheel;
    }
  }
  vec3 lit = c*uRoom.x + c*vec3(1.0, 0.55, 0.22)*uRoom.y*(1.0 - bq.x*0.7);
  lit = mix(lit, vec3(lum(lit))*vec3(0.8, 0.9, 1.1), uRoom.w*0.35);
  lit = lampOn(lit, px, uLampA, vec3(1.0, 0.10, 0.04), uRoom.x);
  lit = lampOn(lit, px, uLampB, vec3(1.0, 0.56, 0.16), uRoom.x);
  float rim = min(min(bq.x, 1.0 - bq.x)*uBand.z, min(bq.y, 1.0 - bq.y)*uBand.w);
  lit *= 0.55 + 0.45*smoothstep(0.0, 2.2, rim);
  o = vec4(lit, 1.0);
}`;
// Light inside her glass: added on top, so the dome fills with it.
const GLOW_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform float uTime; uniform vec4 uColor;
void main(){
  vec2 q = vQ*2.0 - 1.0; float r = length(q);
  float a = exp(-r*r*3.2)*(0.9 + 0.1*vnoise(vec2(uTime*7.0, 2.0))) + 0.35*exp(-r*r*14.0);
  o = vec4(uColor.rgb*a*uColor.a*(1.0 - smoothstep(0.85, 1.0, r)), 0.0);
}`;
const PANEL_VS = (GLSL) => GLSL.HEAD + `
in vec2 aPos;
uniform mat4 uM; uniform vec2 uSize; uniform vec2 uView; uniform float uGrow;
out vec2 vP; out vec2 vW;
void main(){ vP = aPos*(uSize + 2.0*uGrow) - uGrow; vec4 p = uM * vec4(vP, 0.0, 1.0); vW = p.xy/p.w;
  gl_Position = vec4(p.x/uView.x*2.0 - p.w, p.w - p.y/uView.y*2.0, 0.0, p.w); }
`;
// The rack's furniture. Which piece a part is comes in uFillC.a (the skin's fill.extra); the fourth light carries the
// state of the room: the programme needle, the meters' lamps, the red lamp, the alarm.
const PANEL_FS = `
in vec2 vP; in vec2 vW; out vec4 o;
uniform vec2 uSize; uniform vec2 uView; uniform vec2 uCam; uniform float uTime; uniform float uPx; uniform float uSeed;
uniform vec4 uShape;     // corner radius, frame width, bevel width, -
uniform vec4 uRivet;     // pitch of the screws along the frame, their radius, -, on
uniform vec4 uFillA;     // -, -, -, a size the piece needs (see each piece)
uniform vec4 uFillC;     // rgb of its face, which piece this is
uniform vec4 uState;     // pressed, hover, lamp level, alpha
uniform vec4 uDial;      // what a needle or a ladder of lamps shows, 0..1
uniform vec4 uLamp;      // x, y, radius, on
uniform vec3 uLampC;
uniform sampler2D uScene;
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
struct Mat { vec3 alb; float rough; float metal; };
float uTex_ = 0.42;                                                       // how deep the wrinkles of the paint are on this piece
float wr(vec2 q){ return vnoise(q)*0.65 + vnoise(q*2.13 + 7.0)*0.35; }
// black wrinkle paint on steel, worn through to the metal at the edges and rusty where damp sat
Mat wrinkle(vec2 p, float edge, float cav, inout vec3 N){
  vec2 q = p*0.46 + uSeed*17.0;
  float a = wr(q), b = wr(q + vec2(0.7, 0.0)), c = wr(q + vec2(0.0, 0.7)), big = fbm(p*0.02 + uSeed*5.0);
  N = normalize(N + vec3(a - b, a - c, 0.0)*uTex_);
  vec3 alb = mix(vec3(0.235, 0.228, 0.22), vec3(0.30, 0.29, 0.275), a*0.45 + big*0.55);
  float rust = smoothstep(0.55, 1.0, big*0.5 + cav*0.75 + edge*0.6)*smoothstep(0.30, 0.70, vnoise(p*0.21 + 40.0 + uSeed));
  alb = mix(alb, vec3(0.36, 0.22, 0.13), rust*0.6);
  alb = mix(alb, vec3(0.66, 0.60, 0.49), edge*smoothstep(0.30, 0.72, vnoise(p*0.16 + uSeed*3.0))*0.8);     // paint worn through on the edges
  alb = mix(alb, vec3(0.17, 0.15, 0.125), cav*0.6);                       // grime in the corners
  return Mat(alb, 0.46 + 0.2*a - edge*0.2, 0.0);
}
// brass that has been handled for fifty years: brown, dull, bright only where fingers and cloths reach
Mat brass(vec2 p, float edge, float cav){
  float n1 = fbm(p*0.023 + uSeed*7.0), n2 = fbm(p*0.14 + 31.0 + uSeed*3.0);
  vec3 alb = mix(vec3(0.42, 0.30, 0.15), vec3(0.84, 0.67, 0.39), 0.15 + 0.85*(n1*0.6 + n2*0.4));
  vec3 pat = mix(vec3(0.21, 0.14, 0.075), vec3(0.27, 0.33, 0.25), smoothstep(0.60, 0.82, n2));
  alb = mix(alb, pat, clamp(cav*0.9 + smoothstep(0.50, 0.76, n1)*0.5, 0.0, 0.9));
  alb = mix(alb, vec3(0.96, 0.84, 0.58), edge*0.75);
  return Mat(alb, clamp(mix(0.34, 0.66, n2) - edge*0.12, 0.1, 1.0), 1.0);
}
Mat bakelite(vec2 p, vec3 tint){
  float n = fbm(p*vec2(0.05, 0.11) + uSeed*9.0);
  return Mat(tint*(0.82 + 0.36*n), 0.24 + 0.1*n, 0.0);
}
vec3 lit(Mat m, vec3 N, float ao){
  vec3 V = normalize(vec3(-uCam*0.25, 1.0));
  vec3 F0 = mix(vec3(0.045), m.alb, m.metal), dif = m.alb*(1.0 - 0.68*m.metal);
  float up = -N.y;
  vec3 col = dif*(uAmb*(2.2 + 2.2*up) + uSky*(0.42 + 0.28*up)*(0.55 + 0.45*N.z))*ao;
  float sh = mix(110.0, 6.0, m.rough);
  for (int i = 0; i < 4; i++) {                                           // the fourth carries the state of the room and has no colour
    vec3 Lv = vec3(uLP[i].xy - vW, uLP[i].z); float d = length(Lv); vec3 L = Lv/d;
    float att = 1.0/(1.0 + (d*d)/(uLP[i].w*uLP[i].w));
    float nl = max(dot(N, L), 0.0); vec3 H = normalize(L + V);
    float sp = pow(max(dot(N, H), 0.0), sh)*(sh + 8.0)/52.0;
    col += uLC[i].rgb*att*(dif*nl*0.9 + F0*(sp*nl*1.9 + nl*0.30))*ao;
  }
  vec3 R = reflect(-V, N); float ru = -R.y;
  vec3 room = uSky*(0.30 + 1.25*smoothstep(-0.25, 0.85, ru));
  vec2 suv = gl_FragCoord.xy/(uView*uPx) + R.xy*vec2(0.11, -0.11)*(0.35 + m.rough);
  room += texture(uScene, clamp(suv, 0.002, 0.998)).rgb;
  col += room*F0*(1.05 - 0.6*m.rough)*ao*mix(0.5, 1.0, m.metal);
  return col;
}
// a slotted screw at q (px from its middle)
void screw(vec2 q, float r, float seed, inout Mat m, inout vec3 N, inout float ao){
  float l = length(q); if (l > r*2.4) return;
  ao *= 1.0 - 0.5*smoothstep(r*2.2, r*1.0, l)*step(r, l);
  if (l > r) return;
  float a = seed*3.1416; vec2 ax = vec2(cos(a), sin(a)); float across = abs(dot(q, vec2(-ax.y, ax.x)));
  float slot = 1.0 - smoothstep(r*0.10, r*0.26, across);
  N = normalize(vec3(q/r*0.9, sqrt(max(1.0 - l*l/(r*r), 0.06))));
  m = Mat(mix(vec3(0.80, 0.63, 0.36), vec3(0.62, 0.58, 0.52), step(0.5, fract(seed*7.3)))*(1.0 - 0.85*slot)*(0.8 + 0.4*hash12(vec2(seed, 9.0))), 0.36, 1.0);
}
// screws along a frame: one in each corner and more between them, a pitch apart
void frameScrews(vec2 c, vec2 hs, float inset, float r, float pitch, inout Mat m, inout vec3 N, inout float ao){
  vec2 a = hs - inset, s = sign(c);
  screw(c - s*a, r, hash12(s + uSeed), m, N, ao);
  if (pitch > 1.0) {
    float nx = floor(2.0*a.x/pitch + 0.5), ny = floor(2.0*a.y/pitch + 0.5);
    if (nx > 1.5) { float sp = 2.0*a.x/nx, k = floor((c.x + a.x)/sp + 0.5); if (k > 0.5 && k < nx - 0.5) screw(vec2(c.x + a.x - k*sp, c.y - s.y*a.y), r, hash12(vec2(k, s.y) + uSeed), m, N, ao); }
    if (ny > 1.5) { float sp = 2.0*a.y/ny, k = floor((c.y + a.y)/sp + 0.5); if (k > 0.5 && k < ny - 0.5) screw(vec2(c.x - s.x*a.x, c.y + a.y - k*sp), r, hash12(vec2(s.x, k) + uSeed*2.0), m, N, ao); }
  }
}
// a jewel lamp: its glass, the light in it, and the ring that holds it
vec3 jewel(vec3 col, vec2 q, float r, vec3 tint, float lv){
  float l = length(q);
  col += tint*lv*exp(-l*l/(r*r*8.0))*0.5;
  if (l < r*1.5) {
    vec3 dome = tint*(0.07 + 2.1*lv)*(1.0 - 0.55*l/r) + vec3(1.0)*exp(-dot(q + r*0.34, q + r*0.34)/(r*r*0.05))*(0.30 + 0.45*lv);
    col = mix(col, dome, smoothstep(r, r*0.88, l));
    float ring = smoothstep(r*1.5, r*1.36, l)*smoothstep(r*0.92, r*1.04, l);
    col = mix(col, vec3(0.40, 0.31, 0.16)*(0.55 + 0.6*clamp(-q.y/r, -1.0, 1.0)*0.5 + 0.25), ring);
  }
  return col;
}
void lay(inout vec3 col, inout float a, vec3 c2, float a2){ float n = a2 + a*(1.0 - a2); if (n > 1e-4) col = (c2*a2 + col*a*(1.0 - a2))/n; a = n; }
void main(){
  vec2 hs = uSize*0.5, c = vP - hs;
  float rad = uShape.x, d = sdBox(c, hs, rad), aa = 0.6/uPx, cov = 1.0 - smoothstep(-aa, aa, d);
  if (cov <= 0.0) discard;
  float fw = uShape.y, bw = max(uShape.z, 0.01), t = -d, press = uState.x, st = uFillC.a, alpha = 1.0;
  vec4 D = uLP[3]; float prog = D.x, bl = D.y, rec = D.z - 8.0, alarm = D.w - 1.0;
  vec2 ex = vec2(0.75, 0.0);
  vec2 g = vec2(sdBox(c + ex.xy, hs, rad) - sdBox(c - ex.xy, hs, rad), sdBox(c + ex.yx, hs, rad) - sdBox(c - ex.yx, hs, rad)); g /= max(length(g), 1e-4);
  vec3 N = vec3(0.0, 0.0, 1.0), col = vec3(0.0), paperC = vec3(0.0); float ao = 1.0, paperK = 0.0; Mat m = Mat(vec3(0.04), 0.5, 0.0); bool shaded = true;
  float ob = 1.0 - smoothstep(0.0, bw, t);                                 // 1 on the outer edge of the piece
  float edge = ob*ob, it = t - fw;
  vec2 isz = uSize - 2.0*fw, fp = vP - fw;
  vec2 suv = gl_FragCoord.xy/(uView*uPx);

  if (st < 2.5) {
    // ---- 1 a meter, 2 the conversation unit: a steel housing around a window
    if (it < 0.0) {
      if (st < 1.5) uTex_ = 0.12;
      float ib = smoothstep(fw - bw*1.3, fw, t);                           // the step down to the glass
      N = normalize(vec3(g*(ob*0.95 - ib*1.25), 1.0));
      float cav = ib*0.8 + (1.0 - smoothstep(0.0, 9.0, min(hs.x - abs(c.x), hs.y - abs(c.y)) - 2.0))*0.25;
      m = wrinkle(vP, edge, cav, N); ao = 1.0 - 0.55*ib;
      float trim = smoothstep(fw - 3.2, fw - 2.2, t);                      // a nickel lip holds the glass
      if (trim > 0.0) { Mat nk = Mat(vec3(0.74, 0.70, 0.63)*(0.75 + 0.5*vnoise(vP*0.3 + uSeed)), 0.32, 1.0); m.alb = mix(m.alb, nk.alb, trim); m.rough = mix(m.rough, nk.rough, trim); m.metal = trim; ao = mix(ao, 0.9, trim); }
      if (uRivet.w > 0.5) frameScrews(c, hs, fw*0.5, uRivet.y, uRivet.x, m, N, ao);
    } else if (st < 1.5) {
      shaded = false;
      float zh = isz.y*uFillA.w;                                           // the needle's part of the window
      vec3 paper = uFillC.rgb*(0.985 + 0.03*fbm(fp*0.33 + uSeed*5.0));
      float hot = 0.90 + 0.13*exp(-pow((fp.x/isz.x - 0.5)*1.9, 2.0));      // the bulbs sit behind the middle
      float vig = 1.0 - 0.15*pow(length((fp/isz - 0.5)*vec2(1.0, 0.85))*1.42, 2.4);
      float flick = 1.0 - alarm*0.35*step(0.55, vnoise(vec2(uTime*13.0, uSeed*9.0)));
      vec3 warm = mix(vec3(1.0, 0.80, 0.54), vec3(1.0, 0.965, 0.87), clamp(bl*1.1 - 0.1, 0.0, 1.0));   // a dim bulb is a redder bulb
      vec3 face = paper*warm*bl*hot*vig*flick;
      if (fp.y < zh + 1.0) {
        float P = max(isz.x*1.15, pow(isz.x*0.43, 2.0)/(0.7*zh)), ra = P; vec2 piv = vec2(isz.x*0.5, zh*0.60 + P);      // a low window gets a flatter scale
        vec2 q = fp - piv; float r = length(q), ang = atan(q.x, -q.y), amax = asin(clamp(isz.x*0.43/ra, 0.0, 1.0));
        float u = (ang + amax)/(2.0*amax), on = step(-0.006, u)*step(u, 1.006);
        float nmaj = isz.x > 130.0 ? 10.0 : 5.0, nmin = isz.x > 130.0 ? 20.0 : 10.0;
        float major = abs(fract(u*nmaj + 0.5) - 0.5)/nmaj*(2.0*amax)*r, minor = abs(fract(u*nmin + 0.5) - 0.5)/nmin*(2.0*amax)*r;
        float lenA = max(zh*0.24, 3.0), lenB = max(zh*0.13, 2.0);
        float ink = on*(1.0 - smoothstep(0.55, 1.25, abs(r - ra)));
        ink = max(ink, on*(1.0 - smoothstep(0.65, 1.35, major))*step(ra, r)*step(r, ra + lenA));
        ink = max(ink, on*(1.0 - smoothstep(0.30, 0.95, minor))*step(ra, r)*step(r, ra + lenB));
        float red = on*step(0.745, u)*smoothstep(ra - zh*0.13 - 0.8, ra - zh*0.13, r)*(1.0 - smoothstep(ra - 2.2, ra - 1.4, r));
        face = mix(face, face*vec3(0.80, 0.13, 0.07), red*0.92);
        face = mix(face, face*vec3(0.07, 0.06, 0.055), ink*0.94);
        float v = max(uDial.x, 0.0); v += prog*(0.78 + 0.44*fract(uSeed*7.31))*mix(1.0, 0.10, smoothstep(0.03, 0.09, v)); v = clamp(v, -0.045, 1.05);      // no two meters agree exactly
        float na = mix(-amax, amax, v); vec2 nd = vec2(sin(na), -cos(na));
        vec2 qs = q - vec2(2.2, 2.6); float as_ = dot(qs, nd), ds = length(qs - nd*as_);
        face *= 1.0 - 0.30*(1.0 - smoothstep(0.7, 2.8, ds))*step(0.0, as_)*step(as_, ra + lenA + 3.0);
        float al = dot(q, nd), dn = length(q - nd*al);
        face = mix(face, vec3(0.022, 0.018, 0.016), (1.0 - smoothstep(0.55, 1.30, dn))*step(0.0, al)*step(al, ra + lenA + 3.0));
        face *= 1.0 - 0.30*smoothstep(zh - 6.0, zh, fp.y);                 // the label card stands in front of the scale
      }
      if (fp.y >= zh) { face *= vec3(0.985, 0.975, 0.945); face *= 1.0 + 0.12*(1.0 - smoothstep(0.0, 1.6, fp.y - zh)); } else face *= 1.045;
      face *= (0.56 + 0.44*smoothstep(0.0, 8.0, fp.y))*(0.80 + 0.20*smoothstep(0.0, 3.0, min(min(fp.x, isz.x - fp.x), isz.y - fp.y)));     // the housing shades the face, mostly from above
      float glare = smoothstep(0.86, 1.0, sin((vW.x*0.8 + vW.y*0.55)*0.0042 + uCam.x*1.6 + uSeed*4.0));
      face += uSky*glare*0.030*step(fp.y, zh) + texture(uScene, clamp(suv + vec2(0.03, -0.02), 0.002, 0.998)).rgb*0.025;
      face += vec3(1.0, 0.97, 0.9)*0.05*smoothstep(0.55, 0.0, length(fp/isz - vec2(0.16, 0.10))/0.5)*step(fp.y, zh);       // the lamp in the glass
      col = face;
    } else {
      shaded = false;
      // smoked glass: the valves behind it are a glow in its depth, never bright enough to fight the words
      vec3 behind = min(texture(uScene, suv).rgb, vec3(0.9));
      vec3 base = uFillC.rgb*(0.92 + 0.16*fbm(fp*0.012 + uSeed)) + behind*vec3(1.0, 0.72, 0.5)*0.085;
      base *= 0.55 + 0.45*smoothstep(0.0, 22.0, it);                       // the shadow of the housing
      float edgeLit = exp(-fp.y/20.0);                                     // lamps hidden under the upper lip
      base += vec3(1.0, 0.52, 0.20)*0.030*edgeLit*bl;
      float band = smoothstep(0.80, 1.0, sin((vW.x*0.85 + vW.y*0.5)*0.0031 + uCam.x*1.5 + uSeed*4.0));
      base += uSky*band*0.012 + (uSky*0.30)*smoothstep(2.2, 0.3, it)*0.5;
      col = base;
    }
  } else if (st < 3.5 || (st > 4.5 && st < 5.5)) {
    // ---- 3 a key, 5 the red key: a brass collar and a heavy cap that goes down when pressed
    bool hot = st > 4.5;
    if (it < 0.0) {
      float u = clamp(t/fw, 0.0, 1.0);
      N = normalize(vec3(g*(1.0 - 2.0*u)*1.1, 1.0));
      m = brass(vP, 1.0 - abs(2.0*u - 1.0), smoothstep(0.6, 1.0, u)); ao = 1.0 - 0.5*smoothstep(0.55, 1.0, u);
      m.alb = mix(vec3(dot(m.alb, vec3(0.3, 0.5, 0.2))), m.alb, 0.70)*0.80; m.rough = min(1.0, m.rough + 0.10);      // old brass that many thumbs have dulled, not a gold line
    } else {
      float sh = 1.0 - smoothstep(0.0, 5.5, it);                           // the rounded shoulder of the cap
      N = normalize(vec3(g*sh*(0.95 - 1.5*press), 1.0));
      m = bakelite(vP, hot ? vec3(0.50, 0.060, 0.035) : uFillC.rgb);
      ao = mix(0.50, 1.0, smoothstep(0.0, 2.6, it));
    }
    col = lit(m, N, ao); shaded = false;
    if (it >= 0.0) {
      col *= 1.0 - 0.25*press; col += col*0.35*uState.y;
      if (hot) col += vec3(0.42, 0.035, 0.016)*(0.42 + 0.25*uState.y)*(0.6 + 0.4*smoothstep(0.0, 9.0, it));      // lit from inside
      else col += uLampC*uState.z*0.035*smoothstep(0.0, 8.0, it);
    }
  } else if (st < 4.5) {
    // ---- 4 an engraved tag: black laminate, its white core showing along the cut edge
    float core = smoothstep(0.2, 0.9, t)*(1.0 - smoothstep(1.5, 2.3, t));
    m = Mat(mix(uFillC.rgb*(0.9 + 0.2*vnoise(vP*0.6 + uSeed)), vec3(0.86, 0.82, 0.72), core*0.9), mix(0.5, 0.7, core), 0.0);
    N = normalize(vec3(g*ob*0.8*(1.0 - 1.6*press), 1.0));
    col = lit(m, N, 1.0); shaded = false; col *= 1.0 - 0.2*press; col += vec3(0.05, 0.035, 0.02)*uState.y*(1.0 - core);
  } else if (st < 6.5) {
    // ---- 6 the bay door: a steel frame around a painted sheet
    if (it < 0.0) {
      float ib = smoothstep(fw - bw, fw, t);
      N = normalize(vec3(g*(ob*0.95 - ib*0.9), 1.0)); m = wrinkle(vP, edge, ib*0.7, N); ao = 1.0 - 0.45*ib;
      if (uRivet.w > 0.5) frameScrews(c, hs, fw*0.5, uRivet.y, uRivet.x, m, N, ao);
    } else {
      float n = fbm(fp*0.02 + uSeed*3.0);
      m = Mat(uFillC.rgb*(0.85 + 0.3*n), 0.42, 0.0); ao = mix(0.6, 1.0, smoothstep(0.0, 14.0, it));
    }
  } else if (st < 7.5) {
    // ---- 7 the mixing desk: one steel panel, a strip of console tape along the bottom for the names
    float tapeH = uFillA.w, ty0 = uSize.y - fw - tapeH - 5.0;
    N = normalize(vec3(g*ob*0.95, 1.0)); uTex_ = 0.16;
    m = wrinkle(vP, edge, 0.0, N); m.alb *= 0.92 + 0.10*vnoise(vec2(vP.x*0.04, vP.y*1.3) + uSeed);      // a satin panel, brushed across
    m.rough = 0.36;
    float cols = 6.0, sw = (uSize.x - 2.0*fw)/cols, sx = (fract((vP.x - fw)/sw) - 0.5)*sw;      // a scribed line between channels
    float line = (1.0 - smoothstep(0.4, 1.3, abs(abs(sx) - sw*0.5)))*step(fw + 6.0, vP.y)*step(vP.y, ty0 - 6.0)*step(fw, vP.x)*step(vP.x, uSize.x - fw);
    m.alb = mix(m.alb, vec3(0.05), line*0.85); ao *= 1.0 - 0.3*line;
    if (uRivet.w > 0.5) frameScrews(c, hs, fw*0.5 + 1.0, uRivet.y, uRivet.x, m, N, ao);
    float tx = vP.x - fw - 4.0, tw = uSize.x - 2.0*fw - 8.0, tyy = vP.y - ty0;
    float ragged = (vnoise(vec2(vP.y*0.9, uSeed*7.0)) - 0.5)*5.0;
    float tape = step(0.0, tyy)*step(tyy, tapeH)*smoothstep(-0.5, 0.8, tx + ragged)*smoothstep(-0.5, 0.8, tw - tx + ragged);
    if (tape > 0.0) {
      float fib = fbm(vec2(vP.x*0.5, vP.y*0.12) + uSeed*5.0);
      vec3 pc = uFillC.rgb*(0.94 + 0.07*fib)*(0.90 + 0.10*smoothstep(0.0, 3.0, tyy)*smoothstep(0.0, 3.0, tapeH - tyy));
      paperC = pc; paperK = tape; m.alb = mix(m.alb, pc, tape); m.rough = mix(m.rough, 0.86, tape);
      N = normalize(mix(N, vec3(0.0, 0.0, 1.0), tape));
    }
    ao *= 1.0 - 0.35*(1.0 - tape)*(1.0 - smoothstep(0.0, 3.5, abs(tyy - tapeH*0.5) - tapeH*0.5))*step(-0.5, tx)*step(tx, tw + 0.5);   // the tape's thin shadow
  } else if (st < 8.5) {
    // ---- 8 a fader's slot: the groove, the marks beside it and a ladder of lamps for what got done
    shaded = false; alpha = 0.0;
    float k8 = uSize.x/44.0, capH = uSize.x*uFillA.w, y0 = uSize.y - capH*0.5, travel = uSize.y - capH, cx = c.x/k8;      // drawn for a slot 44 px wide, and scaled to this one
    vec3 day = uAmb*3.0 + uSky*0.25;
    float inY = step(capH*0.5 - 5.0*k8, vP.y)*step(vP.y, uSize.y - capH*0.5 + 5.0*k8);
    lay(col, alpha, vec3(0.34, 0.31, 0.26)*(cx < 0.0 ? 0.45 : 1.1)*day, (1.0 - smoothstep(3.3, 4.3, abs(cx)))*inY);      // a nickel liner: its far wall catches the light
    lay(col, alpha, vec3(0.002), (1.0 - smoothstep(1.9, 2.7, abs(cx)))*inY);
    float steps = 7.0, k = clamp(floor((y0 - vP.y)/travel*steps + 0.5), 0.0, steps), ty = y0 - k/steps*travel;
    float longT = (k < 0.5 || k > steps - 0.5) ? 1.0 : 0.0;
    lay(col, alpha, vec3(1.0, 0.94, 0.80)*day, (1.0 - smoothstep(0.45, 1.15, abs(vP.y - ty)/k8))*step(8.0, cx)*step(cx, mix(13.5, 18.0, longT)));
    if (k > 0.5) {
      float on = step(k - 0.5, uDial.x*steps), over = step(steps - 0.5, k)*step(0.99, uDial.x);
      vec2 q = vec2(cx + 12.5, (vP.y - ty)/k8); float l = length(q), r = 2.8;
      vec3 tint = over > 0.5 ? vec3(1.0, 0.16, 0.06) : vec3(1.0, 0.60, 0.19);
      lay(col, alpha, tint, exp(-l*l/(r*r*5.0))*on*0.5);
      lay(col, alpha, vec3(0.11, 0.09, 0.06)*day*2.0, 1.0 - smoothstep(r + 0.9, r + 1.7, l));
      lay(col, alpha, tint*(0.09 + 2.4*on)*(1.0 - 0.5*l/r) + vec3(1.0)*exp(-dot(q + 0.9, q + 0.9)/(r*r*0.07))*0.3, 1.0 - smoothstep(r - 0.6, r + 0.4, l));
    }
  } else if (st < 9.5) {
    // ---- 9 a fader's cap: black, ridged for the finger, with a pale line across the middle
    float yy = c.y/hs.y, ridge = sin(yy*3.1416*4.5);
    N = normalize(vec3(g.x*ob*0.9, g.y*ob*0.9 + ridge*0.55*(1.0 - ob)*step(0.12, abs(yy)), 1.0));
    m = bakelite(vP, uFillC.rgb); m.rough = 0.3;
    float mark = 1.0 - smoothstep(0.9, 1.7, abs(c.y));
    m.alb = mix(m.alb, vec3(1.0, 0.95, 0.80), mark*step(abs(c.x), hs.x - 3.0));
    float cheek = smoothstep(hs.x - 5.5, hs.x - 4.5, abs(c.x));          // worn nickel cheeks at both ends
    vec3 nk = vec3(0.50, 0.47, 0.42)*(0.78 + 0.4*vnoise(vP*0.35 + uSeed*9.0)); m.alb = mix(m.alb, nk, cheek); m.metal = cheek; m.rough = mix(m.rough, 0.46, cheek);
    col = lit(m, N, 1.0 - 0.25*ob); shaded = false;
    col += vec3(1.0, 0.55, 0.16)*mark*(0.10*uState.y + 0.55*uState.z)*step(abs(c.x), hs.x - 6.0);
  } else if (st < 10.5) {
    // ---- 10 the sign under her: a box of red glass that lights when she listens, amber when she speaks
    if (it < 0.0) { float u = clamp(t/fw, 0.0, 1.0); N = normalize(vec3(g*(1.0 - 2.0*u), 1.0)); m = wrinkle(vP, edge*0.6, 0.0, N); }
    else {
      shaded = false;
      float lv = max(rec, alarm*step(0.5, fract(uTime*1.6))), sp = clamp(prog*1.6 - 0.25, 0.0, 1.0)*(1.0 - rec);
      vec3 glass = vec3(0.060, 0.012, 0.008) + vec3(0.50, 0.050, 0.022)*lv + vec3(0.36, 0.13, 0.03)*sp*(1.0 - lv);
      glass *= 0.75 + 0.25*smoothstep(0.0, 5.0, it); glass *= 0.9 + 0.2*vnoise(fp*0.9 + uSeed);
      col = glass + uSky*0.02*smoothstep(1.6, 0.2, it);
    }
  } else {
    // ---- 11 a rail of the rack: a steel strip with a screw every so often
    float u = c.x/hs.x; N = normalize(vec3(u*abs(u)*0.9, 0.0, 1.0));
    m = wrinkle(vP, abs(u)*abs(u)*0.6, 0.0, N);
    if (uRivet.w > 0.5) { float sp = uRivet.x, sy = (fract(vP.y/sp) - 0.5)*sp; screw(vec2(c.x, sy), uRivet.y, hash12(vec2(floor(vP.y/sp), uSeed)), m, N, ao); }
  }
  if (shaded) col = lit(m, N, ao);
  if (st > 6.5 && st < 7.5) col = mix(col, paperC*(0.80 + 0.5*lum(col)), paperK);
  if (uLamp.w > 0.5) col = jewel(col, vP - uLamp.xy, uLamp.z, uLampC, uState.z);
  o = vec4(col*cov*alpha, cov*alpha)*uState.w;
}`;

const CREAM = [1.0, 0.925, 0.73], SMOKE = [0.050, 0.042, 0.035], TAPE = [0.86, 0.82, 0.71];
const face = (extra, color, more = {}) => ({ kind: "plate", color, extra, ...more });

export default {
  id: "valves",
  name: "The Valve Room",
  assets: 1,
  heroRect,
  face: [0.25, 0.33, 0.50, 0.385],         // her face inside her picture: what must stay in view and uncovered
  textures: {
    wall: { src: "wall.webp", phone: "wall-phone.webp", size: WALL, mips: true },
    deck: { src: "deck.webp", phone: "deck-phone.webp", size: DECK, mips: true },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
    inner: { src: "inner.webp" },
  },
  shaders: (GLSL) => ({
    vwall: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + WALL_FS },
    vdeck: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + DECK_FS },
    vglow: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + GLOW_FS },
    panel: { vs: PANEL_VS(GLSL), fs: GLSL.HEAD + GLSL.NOISE + GLSL.LIGHTS + PANEL_FS },      // every piece of furniture here is drawn by this place
  }),
  ambient: [0.12, 0.10, 0.085],
  sky: [0.50, 0.44, 0.36],
  camera: { x: 30, y: 16, glass: 1 },
  grade: { exposure: 1.0, contrast: 1.05, saturation: 1.0, bloom: 0.8, vignette: 0.24, vignetteReach: 0.52, grain: 0.04, lift: [0.008, 0.006, 0.004], gain: [1.01, 0.995, 0.97] },
  moods: { listening: { heat: 0.10 }, speaking: { heat: 0.62 } },

  /* fill.extra says which piece: 1 meter, 2 conversation unit, 3 key, 4 tag, 5 red key, 6 bay door, 7 desk, 8 fader slot,
     9 fader cap, 10 the sign under her, 11 rack rail. fill.scale is a size that piece needs: the needle's share of a
     meter's window, the height of the desk's tape, the height of a fader cap as a share of its slot's width. */
  skins: {
    reading: { radius: 7, frame: 13, bevel: 3, rivet: { pitch: 0, r: 2.2 }, fill: { kind: "dial", color: CREAM, extra: 1, scale: 0.36 }, shadow: { y: 8, blur: 20, a: 0.75 }, press: true },
    "reading-s": { radius: 5, frame: 7, bevel: 2.2, fill: { kind: "dial", color: CREAM, extra: 1, scale: 0.2 }, shadow: { y: 5, blur: 14, a: 0.75 }, press: true },
    window: { radius: 9, frame: 22, bevel: 3.5, rivet: { pitch: 190, r: 3.1 }, fill: face(2, SMOKE), shadow: { y: 10, blur: 26, a: 0.75 } },
    "window-s": { radius: 7, frame: 12, bevel: 2.6, rivet: { pitch: 0, r: 2.2 }, fill: face(2, SMOKE), shadow: { y: 6, blur: 18, a: 0.75 } },
    drawer: { radius: 8, frame: 16, bevel: 3.5, rivet: { pitch: 150, r: 3 }, fill: face(6, [0.085, 0.076, 0.068]), shadow: { y: 14, blur: 40, a: 0.85 } },
    "drawer-s": { radius: 7, frame: 10, bevel: 2.6, fill: face(6, [0.085, 0.076, 0.068]), shadow: { y: 10, blur: 30, a: 0.85 } },
    key: { radius: 6, frame: 3.2, bevel: 2, fill: face(3, [0.21, 0.15, 0.11]), press: true, lamp: { x: 15, r: 4.2, rh: 0.11, color: [1, 0.55, 0.16] } },
    chip: { radius: 3.5, frame: 0, bevel: 1.6, fill: face(4, [0.13, 0.12, 0.11]), press: true },
    go: { radius: 7, frame: 3.6, bevel: 2, fill: face(5, [0.30, 0.030, 0.018]), shadow: { y: 3, blur: 9, a: 0.65 }, press: true },
    plate: { radius: 4, frame: 3, bevel: 1.6, fill: face(10, [0, 0, 0]), shadow: { y: 3, blur: 10, a: 0.7 } },
    strut: { radius: 1.5, frame: 0, bevel: 2, rivet: { pitch: 58, r: 2.6 }, fill: face(11, [0, 0, 0]), shadow: { x: 3, y: 0, blur: 10, a: 0.55 } },
    desk: { radius: 7, frame: 9, bevel: 3.2, rivet: { pitch: 0, r: 3 }, fill: face(7, TAPE, { scale: 24 }), shadow: { y: 8, blur: 22, a: 0.75 } },
    slot: { radius: 2, frame: 0, bevel: 1, fill: { kind: "dial", color: [0, 0, 0], extra: 8, scale: 0.636 } },
    cap: { radius: 4, frame: 0, bevel: 3, fill: face(9, [0.19, 0.17, 0.15]), shadow: { y: 5, blur: 9, a: 0.75 } },
  },

  setup(core) {
    // what turns and what glows: angles, speeds and levels, all with weight
    this.st = { reelL: 0, reelR: 0, fly: 0, pulley: 0, roll: 0, pinch: 0, belt: 300, count: 1273.4, vTape: 1, vFly: 0.11, gauge: 0.3, gv: 0, prog: 0.05, pv: 0, ...ROOM.idle, still: false };
    core.emitter({ kind: 2, max: 36, layer: "front", depth: 1.6, fadeIn: 0.25, fadeOut: 0.6, warm: 200,
      rate: () => 2.0,
      spawn(f) { return { x: f.random() * f.view.w, y: f.random() * f.view.h * 0.85, vx: (f.random() - 0.5) * 7, vy: -2 - 4 * f.random(), life: 9 + 8 * f.random(), size: (1.0 + 2.6 * f.random() * f.random()) * f.k + 0.4, color: [1, 0.8, 0.55], a: 0.05 + 0.08 * f.random() }; } });
  },
  update(core, dt) {
    const s = this.st, p = core.phase, ch = core.ch, want = ROOM[p] || ROOM.idle, t = core.time;
    const ease = (k, tau) => { s[k] += (want[k] - s[k]) * Math.min(1, dt / tau); };
    ease("room", 0.45); ease("valve", p === "error" ? 0.22 : 0.7); ease("wave", 0.8); ease("bl", 0.35); ease("deck", 0.5); ease("rec", 0.16); ease("play", 0.25);
    // the tape creeps at rest, runs at one speed to record and to play, and winds fast while she thinks. A stop takes a while
    s.vTape += (want.tape - s.vTape) * Math.min(1, dt / (p === "error" ? 1.6 : 0.9));
    s.vFly += (want.fly - s.vFly) * Math.min(1, dt / (p === "error" ? 3.2 : 1.8));
    const tape = s.vTape * 100 * dt, small = Math.min(tape, 260 * dt);         // tape past the heads, in px of the picture
    s.reelL += tape / PACK_L; s.reelR += tape / PACK_R; s.roll -= small / 36; s.pinch += small / 56; s.count = (s.count + tape / 420) % 10000;
    const turn = s.vFly * TAU * dt; s.fly += turn; s.pulley += turn * (BELT.R1 / BELT.R2); s.belt += turn * BELT.R1;
    // the pressure gauge on the transport follows how hard she works
    const press = clamp(0.30 + 0.34 * ch.work.x + 0.2 * Math.max(0, ch.heat.x) + 0.12 * ch.voice.x - 0.3 * ch.alarm.x + 0.012 * Math.sin(t * 2.9) * (1 - ch.alarm.x), 0, 1);
    s.gv += ((press - s.gauge) * 30 - s.gv * 5.5) * dt; s.gauge += s.gv * dt;
    // the programme needles: they follow her voice and what she hears, with the weight a meter's needle has
    const level = p === "error" ? -0.05 : want.prog + (p === "speaking" ? 0.66 * ch.voice.x : 0) + (p === "listening" ? 0.5 * clamp(ch.hear.x, 0, 1) : 0)
      + (p === "thinking" ? 0.07 * Math.sin(t * 2.3) + 0.05 * Math.sin(t * 5.1 + 1) : 0) + 0.026 * Math.sin(t * 0.7) + 0.016 * Math.sin(t * 1.9 + 1) + 0.010 * Math.sin(t * 4.3);
    if (s.still) { s.prog = want.prog; s.pv = 0; } else { const w0 = TAU * 2.2; s.pv += ((level - s.prog) * w0 * w0 - 2 * 0.62 * w0 * s.pv) * dt; s.prog += s.pv * dt; }
  },

  lights(f) {
    const s = this.st, box = f.box("ember"), deck = deckView(f);
    const r = box ? heroRect(box, f.view.shape) : [0, 0, f.view.w * 0.3, f.view.h], fil = at(r, FIL);
    const heat = Math.max(0, f.ch.heat), flick = 0.94 + 0.06 * Math.sin(f.t * 9.1) * Math.sin(f.t * 5.3 + 1);
    const red = Math.max(s.rec, f.ch.alarm * (Math.sin(f.t * 10) > 0 ? 1 : 0.15)), lamp = deck ? deck.at(LAMP_REC) : [0, 0];
    return [
      { x: fil[0], y: fil[1], z: r[2] * 0.35, reach: r[2] * 1.2, color: [1, 0.62, 0.3], power: box ? (0.35 + 1.1 * heat) * flick : 0 },
      { x: f.view.w * 0.62, y: -f.view.h * 0.35, z: 420, reach: f.view.w, color: [0.9, 0.82, 0.7], power: 0.5 * s.room / 0.62 },
      { x: lamp[0], y: lamp[1], z: 50, reach: 150 * f.k, color: [1, 0.10, 0.04], power: deck ? 1.6 * red : 0 },
      { x: s.prog, y: s.bl, z: 8 + s.rec, reach: 1 + f.ch.alarm, color: [0, 0, 0], power: 0 },           // not a light: the state of the room, for the furniture
    ];
  },

  build(f) {
    const s = this.st, box = f.box("ember"), heat = Math.max(0, f.ch.heat); s.still = f.reduced;
    // the wall of valves
    const a = f.view.w / f.view.h, focus = a > 1.25 ? [0.36, 0.5] : a > 0.8 ? [0.3, 0.42] : [0.5, 0.3];
    const wall = f.plate({ tex: "wall", size: WALL, focus, depth: 0.3, zoom: 1.06, clear: true });
    // one valve near her left shoulder is the one that fails
    const r = box ? heroRect(box, f.view.shape) : [0, 0, f.view.w * 0.4, f.view.h];
    const su = wall.u.uUV[0], sv = wall.u.uUV[1], ou = clamp(focus[0] - su / 2, 0, 1 - su), ov = clamp(focus[1] - sv / 2, 0, 1 - sv);
    const bad = [(r[0] + r[2] * 0.13) / f.view.w * su + ou, (r[1] + r[3] * 0.24) / f.view.h * sv + ov];
    wall.prog = "vwall";
    wall.u.uRoom = [s.room, s.valve + 0.25 * heat, s.wave, f.ch.alarm];
    wall.u.uBeat = [f.ch.voice, Math.floor((bad[0] - 0.0371) / 0.06618), Math.floor(bad[1] / 0.1987 - 0.02), f.tier === "phone" ? 0.3 : 0.6];
    // the tape transport, in the space the page keeps for it
    const deck = deckView(f);
    if (deck) {
      const pad = 18, wheels = new Array(32).fill(0), m1 = beltAt(s.belt), m2 = beltAt(s.belt + BELT.len * 0.37);
      WHEELS.forEach((w, i) => { wheels[i * 4] = w.c[0]; wheels[i * 4 + 1] = w.c[1]; wheels[i * 4 + 2] = f.reduced ? 0 : w.r; wheels[i * 4 + 3] = s[w.drive]; });
      const red = Math.max(s.rec, f.ch.alarm * (Math.sin(f.t * 10) > 0 ? 1 : 0.1));
      const n = f.reduced ? Math.floor(s.count) : s.count, roll = n % 1, fig = [0, 1, 2, 3].map((j) => Math.floor(n / 10 ** j) % 10), wheelsC = [fig[0] + roll, 0, 0, 0];
      for (let j = 1, carry = fig[0] === 9; j < 4; j++) { wheelsC[j] = fig[j] + (carry ? roll : 0); carry = carry && fig[j] === 9; }
      f.custom("vdeck", { rect: [deck.rect[0] - pad, deck.rect[1] - pad, deck.rect[2] + 2 * pad, deck.rect[3] + 2 * pad], tex: { uTex: "deck" },
        u: { uBand: deck.rect, uUV: deck.uv, uTexSize: DECK, uWheel: wheels, uMark: [...m1, ...m2], uGauge: [GAUGE[0], GAUGE[1], GAUGE[2], 1],
          uRoom: [s.deck, 0.10 + 0.25 * heat, s.gauge, f.ch.alarm], uCountP: [...COUNTER, 0], uCountW: wheelsC, uLampA: [...LAMP_REC, red], uLampB: [...LAMP_PLAY, s.play * (0.8 + 0.2 * f.ch.voice) + (s.wave / 0.9) * 0.8 * (Math.sin(f.t * TAU * 1.5) > 0 ? 1 : 0)] } });
    }
    if (!box) return;
    const fil = at(r, FIL), jaw = f.ch.jaw * 2.6;
    f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", innerTex: "inner", depth: 0.30, distance: 2.6, pivot: [0.5, 0.5, 0.35], turn: 0.9,
      regions: [[FIL[0], FIL[1] - 0.01, 0.20, 0.10], [MOUTH[0], MOUTH[1], 0.15, 0.045], [EYE_L[0], EYE_L[1], 0.058, 0.0435], [EYE_R[0], EYE_R[1], 0.058, 0.0435]],
      inner: [0.3425, 0.5908, 0.3196, 0.1798], jaw: { y: 0.5929, depth: 0.47, rest: 0, open: 0.15 },
      spin: [[0.298, 0.595, 0.0217, jaw], [0.700, 0.592, 0.0217, -jaw]],              // the two small gears her jaw hangs on
      hot: [1, 0.6, 0.24], cool: [0.5, 0.52, 0.56], coolDir: [0.55 - f.cam.x * 0.4, -0.45, 0.7, 0.3] });
    // the light of the filament fills the glass
    const gw = r[2] * 0.34;
    f.custom("vglow", { rect: [fil[0] - gw, fil[1] - gw * 0.8, gw * 2, gw * 1.6], blend: "add", u: { uColor: [1, 0.55, 0.2, 0.10 + 0.5 * heat + 0.25 * f.ch.voice] } });
  },
};
