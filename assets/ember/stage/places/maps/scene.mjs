/* Place 6: The Map Room.
   A chart room at night that is also a war room. Ember is the sun of a great brass orrery that stands in front of
   the arched window: a ring of 180 teeth round her, six planets on arms that turn at their true rates, the Moon
   round the Earth. In the glazed cabinet a tide-predicting machine adds two motions and draws their sum; on its
   stand the globe turns. The chart on the table is the text window, and the keys are the drawers of the plan
   chests. Layers, far to near: the room (stars in its window, its globe turning inside the painted rings), the
   tide machine behind the cabinet's glass, the orrery, Ember, then the page's furniture. */

const HERO = [1817, 2272], ROOM = [2720, 1530];
// where things are on her picture, as fractions of its width and height
const EYE_L = [0.3727, 0.369], EYE_R = [0.6328, 0.369], MOUTH = [0.5, 0.616], NOSE = [0.5, 0.469], SUN = [0.5, 0.42];
const TAU = Math.PI * 2, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
// the room picture, in its own pixels: the globe, the cabinet's two glass doors, the flames of the two lamps
const GLOBE = [1935, 770, 199], DOORS = [[637, 432, 776, 1094], [809, 432, 949, 1094]], LAMPS = [[323, 400], [2397, 400]];
const BARE = [[466.9, 414.8, 122.4, 290.1], [2118.2, 417.1, 150.7, 324.1]];      // the two bare panels (bake_bare.py says where): x, y, w, h
// What stands in front of the wall, so in front of whatever hangs on it: the cabinet, and the globe in its brass ring with the wooden one round it.
const BEFORE = [[[580, 374], [1030, 374], [1030, 1500], [600, 1500], [600, 404], [580, 388]], [1942.9, 773.2, 225.5], [[1688, 764], [2196, 764], [2196, 792], [1688, 792]]];

/* Her whole picture for the free space the page gives her. The foot of her spindle (the last fifth of the picture)
   runs on behind the chart. The stylesheet repeats these sums for her button (--hero-k, 1.45, .2). */
export function heroRect(box, shape) {
  const k = shape === "wide" ? 0.93 : shape === "square" ? 1.12 : shape === "tall" ? 1.25 : 1.2;
  const h = Math.min(box.h * k, box.w * 1.45), w = h * HERO[0] / HERO[1];
  return [box.x + box.w / 2 - w / 2, box.y + box.h - h * 0.8, w, h];
}
/* Where the room's picture lies on the screen. A computer shows all its height; a phone held upright shows the
   window behind her; on its side, the window behind her on the left. */
function lay(f) {
  const v = f.view, W = v.w, H = v.h; let s, px, py, cx, cy;
  if (v.shape === "tall") { s = 0.75 * W / 493; px = 1360; py = 616; cx = W / 2; cy = 0.19 * H; }
  else if (v.shape === "low") { s = H * 1.45 / ROOM[1]; px = 1360; py = 640; cx = 0.175 * W; cy = 0.5 * H; }
  else { s = Math.max(W / ROOM[0], H / ROOM[1]) * 1.015; px = 1360 + (W / s < 1640 ? 22 : 0); py = 765; cx = W / 2; cy = H / 2; }
  const map = [cx - px * s, cy - py * s, ROOM[0] * s, ROOM[1] * s];
  return { s, map, at: (x, y) => [map[0] + x * s, map[1] + y * s] };
}
const at = (r, uv) => [r[0] + uv[0] * r[2], r[1] + uv[1] * r[3]];

/* The planets: distance from the sun as a share of her height, size, what it is made of, and its year (Earth = 1). */
const PLANETS = [
  { name: "mercury", r: 0.392, size: 0.019, mat: 3, year: 0.2408, at: 5.2 },
  { name: "venus", r: 0.438, size: 0.027, mat: 0, year: 0.6152, at: 0.35 },
  { name: "earth", r: 0.488, size: 0.030, mat: 4, year: 1, at: 3.35 },
  { name: "mars", r: 0.538, size: 0.023, mat: 2, year: 1.8808, at: 4.05 },
  { name: "jupiter", r: 0.585, size: 0.044, mat: 6, year: 11.862, at: 6.15 },
  { name: "saturn", r: 0.628, size: 0.033, mat: 0, year: 29.457, at: 2.78 },
];
let S = null;        // what the place remembers between frames

/* ---------- the room ---------- */
const ROOM_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex; uniform sampler2D uWorld; uniform sampler2D uMask; uniform sampler2D uBare; uniform float uTime; uniform float uPx;
uniform float uHung;      // his own frames hang here: the painted barometer, sextant and small chart make room for them
uniform vec4 uMap;        // the room picture on the screen: x, y, w, h (px)
uniform vec4 uGlobe;      // the ball: centre.xy (uv of the picture), radius (heights of the picture), how far it has turned
uniform vec4 uBox;        // the piece of the picture the globe's mask covers (uv)
uniform vec4 uLampP;      // the two flames (uv)
uniform vec4 uTone;       // room gain, response to the lights, cold (something is wrong), the sky thrown on the walls (thinking)
uniform vec4 uNight;      // the night in the window, -, left lamp, right lamp
uniform vec3 uTint;
void main(){
  vec2 uv = (vW - uMap.xy)/uMap.zw; float asp = ${ROOM[0]}.0/${ROOM[1]}.0;
  uv.x = abs(mod(uv.x + 1.0, 2.0) - 1.0);
  if (uv.y > 0.985) uv.y = 0.985 - abs(mod(uv.y - 0.985, 0.2) - 0.1);
  uv.y = abs(uv.y);
  vec2 p = vec2(uv.x*asp, uv.y);
  vec3 c = texture(uTex, uv).rgb;
  if (uHung > 0.5) {
    vec2 px = uv*vec2(${ROOM[0]}.0, ${ROOM[1]}.0); vec4 r = px.x < 1360.0 ? vec4(${BARE[0].map((v) => v.toFixed(1)).join(", ")}) : vec4(${BARE[1].map((v) => v.toFixed(1)).join(", ")});
    vec2 q = (px - r.xy)/r.zw;
    if (all(greaterThan(q, vec2(0.0))) && all(lessThan(q, vec2(1.0)))) { vec4 b = texture(uBare, vec2(clamp(q.x, 0.004, 0.996)*0.5 + (px.x < 1360.0 ? 0.0 : 0.5), q.y)); c = mix(c, b.rgb, b.a); }
  }
  // The night in the window is the only blue in the room: stars there twinkle, and a few fall.
  float night = smoothstep(0.015, 0.07, c.b - max(c.r, c.g)*1.12);
  vec2 sp = p*190.0, sc = floor(sp), so = hash22(sc)*0.7 + 0.15; float sd = length(fract(sp) - so), sr = hash12(sc + 5.0);
  float star = (1.0 - smoothstep(0.0, 0.07 + 0.09*sr, sd))*step(0.66, hash12(sc + 11.0))*(0.55 + 0.45*sin(uTime*(0.7 + 2.6*sr) + 40.0*sr));
  c += vec3(0.72, 0.84, 1.0)*star*night*(0.35 + 0.5*uNight.x);
  c *= 1.0 + night*(uNight.x - 1.0)*0.7;
  // The globe: a ball turning on a leaning axis, drawn where the painted rings and stand are not in front of it,
  // and lit as the painted one was (the picture, blurred, says how bright each part of the ball is).
  vec2 gd = (p - vec2(uGlobe.x*asp, uGlobe.y))/uGlobe.z; float gr = length(gd);
  if (gr < 1.0) {
    float m = texture(uMask, (uv - uBox.xy)/uBox.zw).r;
    vec3 n = vec3(gd, sqrt(1.0 - gr*gr));
    vec3 q = vec3(n.x*0.917 + n.y*0.399, -n.x*0.399 + n.y*0.917, n.z);
    float lon = atan(q.x, q.z) + uGlobe.w, lat = asin(clamp(-q.y, -1.0, 1.0));
    vec3 land = textureLod(uWorld, vec2(fract(lon/6.2831853 + 0.5), clamp(0.54 - lat/3.14159*0.95, 0.01, 0.99)), 0.6).rgb;
    float lit = lum(textureLod(uTex, uv, 4.6).rgb)/0.60;
    vec3 ball = land*vec3(0.99, 0.92, 0.78)*clamp(lit, 0.10, 1.3)*(0.62 + 0.38*n.z);
    ball += vec3(1.0, 0.9, 0.7)*pow(max(dot(n, normalize(vec3(0.45, -0.55, 0.70))), 0.0), 40.0)*0.10;
    c = mix(c, ball, m);
  }
  // the two oil lamps breathe
  vec2 l0 = (p - vec2(uLampP.x*asp, uLampP.y))/0.20, l1 = (p - vec2(uLampP.z*asp, uLampP.w))/0.20;
  c *= 1.0 + (uNight.z - 1.0)*exp(-dot(l0, l0)) + (uNight.w - 1.0)*exp(-dot(l1, l1));
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 d = (uLP[i].xy - vW)/uLP[i].w; glow += uLC[i].rgb/(1.0 + dot(d, d)*3.0); }
  c = c*uTint*uTone.x + c*glow*uTone.y;
  // While she thinks the orrery's lamp throws the sky across the room: a net of hour circles and parallels that
  // turns about her, with stars riding on it. It lies on whatever is there, so bright things take it brightest.
  if (uTone.w > 0.004) {
    vec2 dv = (vW - uLP[0].xy)*vec2(1.0, 1.16); float rr = length(dv), th = atan(dv.y, dv.x) + uTime*0.034, unit = uMap.w*0.105;
    float mer = abs(fract(th/6.2831853*24.0 + 0.5) - 0.5)*6.2831853/24.0*rr, par = abs(fract(rr/unit - uTime*0.014 + 0.5) - 0.5)*unit;
    float net = max((1.0 - smoothstep(0.55, 1.8, mer))*smoothstep(unit*1.1, unit*1.9, rr), (1.0 - smoothstep(0.55, 1.8, par))*step(unit*1.4, rr));
    vec2 cp = vec2(th/6.2831853*48.0, rr/unit*2.0 - uTime*0.028), ci = floor(cp), cf = fract(cp) - 0.5;
    float big = hash12(ci + 7.0); vec2 sv = (cf - (hash22(ci) - 0.5)*0.66)*vec2(6.2831853/48.0*rr, unit*0.5);
    float star = (1.0 - smoothstep(0.0, 0.9 + 2.4*big*big, length(sv)))*step(0.42, hash12(ci + 3.0))*(0.7 + 0.3*sin(uTime*(1.5 + 3.0*big) + big*40.0));
    float glint = (1.0 - smoothstep(0.0, 0.55, min(abs(sv.x), abs(sv.y))))*(1.0 - smoothstep(0.0, 7.0*big, length(sv)))*step(0.78, big)*step(0.42, hash12(ci + 3.0));
    c += vec3(1.0, 0.84, 0.54)*(net*0.60 + star*2.6 + glint*1.4)*uTone.w*mix(min(0.16 + 1.1*lum(c), 0.62), 0.30, night);
  }
  c = mix(c, vec3(lum(c))*vec3(0.62, 0.78, 1.15), uTone.z*0.7);
  o = vec4(c, 1.0);
}`;

/* The machinery the place draws itself: every part is a few numbers in one batch, and one program turns them into
   metal. A part's shape is a distance field; its height gives the light something to catch; the same field, moved
   aside, is the shadow it throws on what is behind it. kind: 0 gear, 1 plate, 2 ring, 3 scope glass, 4 needle,
   5 gauge marks, 6 glass sheen, 7 rod, 8 ball, 9 recess, 10 toothed ring, 11 paper drum with its trace, 12 sunburst.
   A part whose alpha is given below zero is behind the cabinet's glass: it shows only inside the two doors. */
const MECH_VS = `
in vec4 aA; in vec4 aB; in vec4 aC; in vec2 aD;
uniform vec2 uView;
out vec2 vW; out vec2 vL; out vec4 vB; out vec4 vC; out vec2 vD;
void main(){ vW = aA.xy; vL = aA.zw; vB = aB; vC = aC; vD = aD; gl_Position = vec4(aA.x/uView.x*2.0-1.0, 1.0-aA.y/uView.y*2.0, 0.0, 1.0); }`;
const MECH_FS = `
in vec2 vW; in vec2 vL; in vec4 vB; in vec4 vC; in vec2 vD; out vec4 o;
uniform sampler2D uWall; uniform vec2 uView; uniform float uPx; uniform float uTime; uniform vec2 uCam;
uniform vec4 uMap;       // the bulkhead picture on the screen: what the metal mirrors
uniform vec4 uTone;      // room gain, cold (something is wrong), the sun's glow on the rays, thinking (a light runs round the rays)
uniform vec4 uClip[2];   // the two glass doors of the cabinet, in px: left, top, right, bottom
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
  if (k > 11.5) { vec2 q = turn(l, vB.w); float r = length(q), th = atan(q.y, q.x), u = th*b/TAU + 0.5, t = abs(fract(u) - 0.5)*2.0;
    return r - mix(a*mix(1.0, 0.86, mod(floor(u), 2.0)), vC.x, pow(t, 0.85)); }
  if (k > 10.5) return sdBox(l, vec2(a, b), a*0.12);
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
  vec3 alb; float rough; float metal = 1.0;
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
  } else if (id < 3.5) {                                 // steel, gone grey
    alb = mix(vec3(0.11, 0.115, 0.12), vec3(0.34, 0.35, 0.36), n1*0.5 + n2*0.5);
    alb = mix(alb, vec3(0.16, 0.09, 0.05), clamp(cav*0.7, 0.0, 0.7));
    alb = mix(alb, vec3(0.70, 0.70, 0.68), edge*0.6);
    rough = mix(0.30, 0.56, n2);
  } else if (id < 4.5) {                                 // blue enamel with green: the Earth
    alb = mix(vec3(0.035, 0.11, 0.30), vec3(0.09, 0.26, 0.17), smoothstep(0.42, 0.58, fbm(p*0.22 + seed*5.0))); rough = 0.30; metal = 0.0;
  } else if (id < 5.5) {                                 // ivory
    alb = vec3(0.72, 0.68, 0.56)*(0.8 + 0.3*n2); rough = 0.55; metal = 0.0;
  } else {                                               // gilt, in bands
    alb = mix(vec3(0.46, 0.31, 0.15), vec3(0.80, 0.66, 0.40), 0.5 + 0.5*sin(p.y*0.75 + 2.0*n1)); rough = 0.42;
  }
  alb *= 0.92 + 0.16*n3;
  return Mat(alb, clamp(rough, 0.08, 1.0), metal);
}
vec3 shade(Mat m, vec3 N, float ao){
  vec3 V = normalize(vec3(-uCam*0.25, 1.0));
  vec3 F0 = mix(vec3(0.05), m.alb, m.metal), dif = m.alb*mix(0.95, 0.42, m.metal); float up = -N.y, sh = mix(120.0, 6.0, m.rough);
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
  return col + room*F0*(1.0 - 0.6*m.rough)*ao*mix(0.5, 1.0, m.metal);
}
void main(){
  float k = vB.x, a = vB.y, b = vB.z, alpha = abs(vD.x), seed = vD.y, px = 1.0/uPx;
  if (vD.x < 0.0) { bool inL = vW.x > uClip[0].x && vW.x < uClip[0].z && vW.y > uClip[0].y && vW.y < uClip[0].w, inR = vW.x > uClip[1].x && vW.x < uClip[1].z && vW.y > uClip[1].y && vW.y < uClip[1].w; if (!inL && !inR) discard; }
  if (k > 1.5 && k < 2.5 && vB.w < -0.5 && vL.y < 0.0) discard;                 // the near half of a ring that goes round something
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
  } else if (k > 11.5) {                                 // the sunburst behind her head: gilt rays with a ridge down each
    vec2 q = turn(vL, vB.w); float r = length(q), th = atan(q.y, q.x), u = th*b/TAU + 0.5, t = abs(fract(u) - 0.5)*2.0;
    float sa = (fract(u) - 0.5)*2.0, rw = max(1.0, r*TAU/b*0.5);                  // which side of the ray's ridge, and half its width here
    vec3 N = normalize(vec3(vec2(-vL.y, vL.x)/max(r, 1.0)*clamp(sa*rw*0.9, -1.0, 1.0)*0.62, 1.0));
    Mat mt = metalOf(0.0, q*1.3 + seed*40.0, 0.12 + 0.5*t*t, (1.0 - smoothstep(0.0, 1.6/rw, t))*0.7, seed);
    col = shade(mt, N, 1.0) + vec3(1.0, 0.60, 0.20)*uTone.z*(0.10 + 0.55*pow(1.0 - clamp(r/a, 0.0, 1.0), 1.5))*(0.6 + 0.4*(1.0 - t));
    // while she thinks a light runs round the rays, two to a turn, and each ray flares as it passes
    float run = pow(0.5 + 0.5*cos(2.0*(atan(vL.y, vL.x) - uTime*1.9)), 6.0);
    col += vec3(1.0, 0.80, 0.42)*uTone.w*run*(0.25 + 0.75*(1.0 - t))*(0.35 + 0.65*smoothstep(vC.x*0.9, a*0.55, r));
  } else if (k > 10.5) {                                 // the paper drum: the curve the machine has drawn, going round with it
    float x = clamp(vL.x/a, -1.0, 1.0), y = vL.y, back = 1.25 - asin(x);
    vec3 N = normalize(vec3(x, 0.0, sqrt(max(0.0, 1.0 - x*x)) + 0.06));
    float D = b*(0.24*sin(vB.w - vC.y*back) + 0.33*sin(vC.x - vC.z*back));
    float slope = b*(0.24*vC.y*cos(vB.w - vC.y*back) + 0.33*vC.z*cos(vC.x - vC.z*back))/(a*max(0.12, sqrt(1.0 - x*x)));
    float ink = (1.0 - smoothstep(0.5*px + 0.25, 1.3*px + 0.35, abs(y - D)/sqrt(1.0 + slope*slope)))*step(0.0, back);
    float rule = (1.0 - smoothstep(0.2, 0.8, abs(fract(y/(b*0.25) + 0.5) - 0.5)*b*0.25))*0.22;
    float cap = smoothstep(b*0.86, b*0.88, abs(y));
    Mat paper = Mat(mix(vec3(0.78, 0.72, 0.58)*(0.9 + 0.2*vnoise(vL*0.6)), vec3(0.06, 0.05, 0.045), max(ink*0.9, rule)), 0.8, 0.0);
    Mat capm = metalOf(0.0, vL + seed*40.0, 0.3, 0.3, seed);
    col = mix(shade(paper, N, 1.0)*(0.30 + 0.70*N.z), shade(capm, N, 0.9), cap);
  } else if (k > 9.5) {                                  // the toothed ring of the orrery: teeth outward
    float r = length(vL), th = atan(vL.y, vL.x) - vB.w, m = 2.0*a/b, bev = max(1.1*px, m*0.34);
    float h = smoothstep(0.0, bev, a + 0.95*m - r + min(0.0, -d - 0.0))*0.0 + smoothstep(0.0, bev, -d)*bev;
    float band = 1.0 - smoothstep(a - 1.9*m, a - 1.9*m + bev, r); h += band*bev*0.8;
    vec3 N = normalize(vec3(-dFdx(h)*uPx, dFdy(h)*uPx, 1.0)*vec3(1.3, 1.3, 1.0) + vec3(vL/a*0.22, 0.0));
    float tooth = abs(fract(th*b/TAU + 0.5) - 0.5)*2.0;
    float under = 1.0 - smoothstep(0.0, m*0.7, r - vC.x);                         // the marks ring's own shadow on it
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
    vec2 rq = turn(vL, seed); float r = length(vL), w = a - b, mid = (a + b)*0.5, th = atan(rq.y, rq.x);
    float h = sqrt(max(0.0, 1.0 - pow((r - mid)/(w*0.5), 2.0)))*w*0.42, bolt = 0.0, cav = 1.0 - smoothstep(0.0, w*0.22, min(a - r, r - b));
    if (vB.w > 0.5) { float st = TAU/vB.w, ba = (fract(th/st + 0.5) - 0.5)*st; vec2 q = vec2(r*cos(ba) - mid, r*sin(ba)); float rr = length(q), R0 = vC.x;
      bolt = 1.0 - smoothstep(-0.6, 0.6, hexd(q, R0)); h = mix(h, w*0.42 + R0*0.5, bolt); cav = max(cav, (1.0 - smoothstep(R0, R0*1.6, rr))*(1.0 - bolt)); }
    if (vC.y > 0.5) { float st = TAU/vC.y, ta = abs(fract(th/st + 0.5) - 0.5)*st*r; float mark = (1.0 - smoothstep(0.5, 1.3, ta))*smoothstep(b + w*0.12, b + w*0.2, r)*(1.0 - smoothstep(b + w*0.42, b + w*0.5, r)); h -= mark*1.2; cav = max(cav, mark*0.9); }
    vec3 N = normalize(vec3(-dFdx(h)*uPx, dFdy(h)*uPx, 1.0)*vec3(1.2, 1.2, 1.0));
    Mat mt = metalOf(vC.z, rq*1.3 + 17.0, clamp(cav, 0.0, 1.0), clamp(bolt*0.55 + smoothstep(w*0.34, w*0.5, min(a - r, r - b))*0.18, 0.0, 1.0), 0.4);
    col = shade(mt, N, 1.0 - 0.45*cav);
  } else if (k < 3.5) {                                  // (not used in this place)
    col = vec3(0.0);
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
    float bev = b*0.8, sy = clamp(vL.y/b, -1.0, 1.0);
    vec2 gx = normalize(vec2(dFdx(vL.x), -dFdy(vL.x))), gy = normalize(vec2(dFdx(vL.y), -dFdy(vL.y)));     // the bar's own axes on the screen (the same all over it)
    vec2 ec = vL - vec2(vL.x > 0.0 ? a : -a, 0.0); float ee = length(ec), inEye = 1.0 - smoothstep(vC.x - px, vC.x, ee);
    vec3 N = normalize(vec3(gy*sy*0.95, sqrt(max(0.0, 1.0 - sy*sy)) + 0.10));
    if (vC.x > b*1.2) { vec2 en = ec/vC.x; float boss = smoothstep(vC.x*0.50, vC.x*0.36, ee);
      vec3 Ne = normalize(vec3((gx*en.x + gy*en.y)*mix(0.9, 0.25, boss), sqrt(max(0.0, 1.0 - dot(en, en))) + 0.25)); N = normalize(mix(N, Ne, inEye)); }
    float cav = clamp((1.0 - smoothstep(0.0, bev*0.5, -d))*0.6 + 0.6*inEye*(1.0 - smoothstep(0.0, vC.x*0.16, abs(ee - vC.x*0.44))), 0.0, 1.0);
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
  col = mix(col, vec3(lum(col))*vec3(0.62, 0.78, 1.15), uTone.y*0.7 + 0.0*0.0);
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
    ring(x, y, R, r, { bolts = 0, bolt = 3, marks = 0, mat = 0, z = 4, alpha = 1, seed = 0.7, tilt = 0, sq = 1 } = {}) { quad(x, y, R + pad(z), R + pad(z), [2, R, r, bolts], [bolt, marks, mat, z], [alpha, seed], tilt, sq); },   // bolts below zero: only the near half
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
    drum(x, y, hw, hh, tl, tr, kl, kr, { z = 4, alpha = 1, seed = 0.5 } = {}) { quad(x, y, hw + pad(z), hh + pad(z), [11, hw, hh, tl], [tr, kl, kr, z], [alpha, seed]); },
    burst(x, y, R, n, ang, inner, { z = 0, alpha = 1, seed = 0.6 } = {}) { quad(x, y, R + 2, R + 2, [12, R, n, ang], [inner, 0, 0, z], [alpha, seed]); },
    recess(x, y, R, alpha = 1) { quad(x, y, R, R, [9, R, 0, 0], [0, 0, 0, 0], [alpha, 0]); },
  };
}
// the angle of a gear that is in mesh with another: its tooth sits in the other's gap where they touch
const inMesh = (x1, y1, a1, n1, x2, y2, n2) => { const phi = Math.atan2(y2 - y1, x2 - x1); return phi + Math.PI - (0.5 - ((phi - a1) * n1) / TAU) * TAU / n2; };

/* The chart on the paper: a graticule, coasts and soundings that belong to no real place, and a compass rose.
   Faint, under the words. */
const CHART_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform vec4 uRect; uniform vec4 uInk;       // uInk: how much shows, cold, -, -
void main(){
  vec2 p = vW - uRect.xy, s = uRect.zw;
  vec2 g = abs(fract(p/72.0 + 0.5) - 0.5)*72.0; float lines = 1.0 - smoothstep(0.35, 1.1, min(g.x, g.y));
  float n = fbm(p*0.0042 + vec2(3.1, 7.7)) + 0.10*fbm(p*0.021);
  float coast = 1.0 - smoothstep(0.004, 0.011, abs(n - 0.545));
  float land = smoothstep(0.545, 0.56, n);
  float sound = (1.0 - smoothstep(0.02, 0.07, abs(fract(n*17.0) - 0.5)))*(1.0 - land)*smoothstep(0.30, 0.50, n);
  float hill = (1.0 - smoothstep(0.03, 0.09, abs(fract(n*11.0) - 0.5)))*land;
  // the rose, bottom right: rings and sixteen points
  float R = min(min(0.30*s.y, 118.0), 0.19*s.x); vec2 rc = p - vec2(s.x - R*0.533 - 40.0, max(0.50*s.y, s.y - R*1.13 - 64.0)); float rr = length(rc)/R, ra = atan(rc.y, rc.x);      // it keeps to the lower right when the chart is opened out
  float pt = abs(fract(ra/6.2831853*8.0 + 0.5) - 0.5)*2.0, big = step(0.5, fract(ra/6.2831853*4.0 + 0.25));
  float rose = (1.0 - smoothstep(0.0, 0.035, abs(rr - 1.0))) + (1.0 - smoothstep(0.0, 0.02, abs(rr - 0.78)))*0.6 + step(rr, mix(0.72, 1.0, big)*(1.0 - pt))*0.55;
  float edge = smoothstep(0.0, 14.0, min(min(p.x, p.y), min(s.x - p.x, s.y - p.y)));
  float a = (lines*0.065 + coast*0.14 + sound*0.04 + hill*0.045 + land*0.03 + rose*0.075)*edge*uInk.x;
  o = vec4(mix(vec3(0.22, 0.13, 0.06), vec3(0.10, 0.14, 0.24), uInk.y)*a, a);
}`;

const ROOM_DEPTH = 0.25;      // how far the painted room moves when the view turns: a quarter of what the page's glass does
const brass = { metal: "brass", rough: 0.56, wear: 0.6, patina: 0.75, tint: [0.78, 0.72, 0.60] };
const wood = { metal: "wood", rough: 0.8, wear: 0.5, patina: 0.6 };
const blue = (color = [0.060, 0.165, 0.60]) => ({ kind: "enamel", color });      // cobalt: enamel only shows its colour if it is far brighter than the room's light
const paper = { kind: "paper", color: [1.10, 1.01, 0.80], opacity: 1, sheen: 1, extra: 0 };      // no lamp stands near the chart, so the paper itself is a little brighter than paper is

export default {
  id: "maps",
  name: "The Map Room",
  assets: 1,
  heroRect,
  face: [0.2, 0.06, 0.6, 0.70],            // her face inside her picture: what must stay in view and uncovered
  textures: {
    room: { src: "room.webp", phone: "room-phone.webp", size: ROOM, mips: true },
    world: { src: "world.webp", phone: "world-phone.webp", mips: true },
    globe: { src: "globe.webp" },
    bare: { src: "wall-bare.webp" },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
    inner: { src: "inner.webp" },
  },
  shaders: (G) => ({
    room: { vs: G.PLATE_VS, fs: G.HEAD + G.NOISE + G.LIGHTS + ROOM_FS },
    mech: { vs: G.HEAD + MECH_VS, fs: G.HEAD + G.NOISE + G.LIGHTS + MECH_FS },
    chart: { vs: G.PLATE_VS, fs: G.HEAD + G.NOISE + CHART_FS },
  }),
  ambient: [0.10, 0.085, 0.075],
  sky: [0.42, 0.36, 0.30],                 // what metal mirrors from in front: lamplight on dark wood
  camera: { x: 26, y: 14, glass: 1 },
  grade: { exposure: 0.97, contrast: 1.06, saturation: 1.02, bloom: 0.55, vignette: 0.42, vignetteReach: 0.44, grain: 0.04, lift: [0.004, 0.004, 0.008], gain: [1.0, 0.99, 0.975] },
  moods: { idle: { heat: 0.2 }, open: { heat: 0.24 }, listening: { heat: 0.1 }, thinking: { heat: 0.45 }, speaking: { heat: 0.7 } },

  /* Furniture: dark wood and old brass. The readings are plates of deep blue enamel lettered in gold; the chart is paper. */
  skins: {
    window: { ...wood, radius: 6, frame: 22, bevel: 7, bead: 3.5, rivet: { pitch: 80, r: 3.0, inset: 11, kind: 3 }, gusset: { len: 46, bolt: 4 }, fill: paper, shadow: { y: 14, blur: 34, a: 0.8 } },
    "window-s": { ...wood, radius: 5, frame: 12, bevel: 4, bead: 2, fill: paper, shadow: { y: 8, blur: 22, a: 0.8 } },
    reading: { ...brass, radius: 7, frame: 12, bevel: 4.6, bead: 2.6, rivet: { pitch: 46, r: 2.2, inset: 6, kind: 1 }, fill: blue(), shadow: { y: 9, blur: 22, a: 0.75 } },
    "reading-s": { ...brass, radius: 5, frame: 7, bevel: 3, bead: 1.6, fill: blue(), shadow: { y: 5, blur: 14, a: 0.75 } },
    drawer: { ...brass, radius: 8, frame: 16, bevel: 5.5, bead: 3, rivet: { pitch: 76, r: 2.8, inset: 8, kind: 3 }, gusset: { len: 40, bolt: 3.6 }, fill: blue([0.045, 0.12, 0.42]), shadow: { y: 16, blur: 44, a: 0.85 } },
    "drawer-s": { ...brass, radius: 7, frame: 10, bevel: 4, bead: 2, fill: blue([0.045, 0.12, 0.42]), shadow: { y: 10, blur: 30, a: 0.85 } },
    key: { ...wood, radius: 4, frame: 5.5, bevel: 3.2, bead: 1.6, fill: { kind: "wood", color: [5.6, 3.1, 2.1], extra: 400 }, press: true, lamp: { x: 15, r: 4.4, rh: 0.11, color: [1, 0.72, 0.3] } },
    chip: { ...brass, radius: 4, frame: 4, bevel: 2.6, bead: 1.2, fill: blue([0.07, 0.19, 0.66]), press: true },
    go: { ...brass, rough: 0.45, radius: 6, frame: 6, bevel: 3.6, bead: 1.8, fill: { kind: "enamel", color: [1.3, 0.17, 0.09] }, press: true },
    plate: { ...brass, radius: 4, frame: 4.2, bevel: 2.6, bead: 1.2, fill: blue() },
    dial: { ...brass, rough: 0.5, wear: 0.8, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", color: [0.90, 0.84, 0.68] }, shadow: { y: 7, blur: 18, a: 0.75 } },
    clock: { ...brass, rough: 0.5, wear: 0.8, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", clock: true, color: [0.90, 0.84, 0.68] }, shadow: { y: 7, blur: 18, a: 0.75 } },
  },

  lights(f) {
    const L = lay(f), box = f.box("ember"), st = S, heat = Math.max(0, f.ch.heat), far = f.shift(ROOM_DEPTH);
    const r = box ? heroRect(box, f.view.shape) : [f.view.w / 2 - 100, f.view.h * 0.2, 200, 250], sun = at(r, SUN);
    const win = L.at(1360, 600), l0 = L.at(...LAMPS[0]), l1 = L.at(...LAMPS[1]), lamp = st ? st.lamps : 1, cold = f.ch.alarm;
    const flick = (k) => 0.93 + 0.07 * Math.sin(f.t * (7.1 + k)) * Math.sin(f.t * (3.3 + k * 0.7) + k);
    return [
      { x: sun[0], y: sun[1] + r[3] * 0.06, z: r[2] * 0.5, reach: r[2] * (1.0 + 0.4 * (st ? st.warm : 0)), color: [1, 0.66, 0.30], power: (0.07 + 0.34 * f.ch.eye + 0.34 * heat) * (1 - 0.8 * cold) },
      { x: win[0] + far[0], y: win[1] + far[1], z: 260, reach: L.s * 900, color: [0.30, 0.44, 0.95], power: 0.34 * (st ? st.sky : 1) + 0.5 * cold },
      { x: l0[0] + far[0], y: l0[1] + far[1], z: 150, reach: L.s * 620, color: [1, 0.70, 0.36], power: 0.62 * lamp * flick(0) * (1 - 0.7 * cold) },
      { x: l1[0] + far[0], y: l1[1] + far[1], z: 150, reach: L.s * 620, color: [1, 0.70, 0.36], power: 0.62 * lamp * flick(2) * (1 - 0.7 * cold) },
    ];
  },

  /* His frames hang on the painted wall: they move exactly as far as it does, dim and warm with the room, and go
     behind what stands before the wall. They stay readable while she listens, when the room itself goes darker. */
  wall(f) {
    const st = S || fresh(), L = lay(f), flick = 0.985 + 0.015 * Math.sin(f.t * 7.3) * Math.sin(f.t * 3.1);
    return { at: f.shift(ROOM_DEPTH), light: Math.max(0.6, mix(1, 0.30, st.hush) * (1 - 0.44 * st.stars) * (1 + 0.20 * st.warm) * (1 - 0.35 * f.ch.alarm) * (f.reduced ? 1 : flick)), color: 1 - 0.7 * f.ch.alarm,
      before: BEFORE.map((b) => (b.length === 3 && !b[0].length ? { ball: [...L.at(b[0], b[1]), b[2] * L.s] } : { edge: b.map((p) => L.at(...p)) })) };
  },

  build(f) {
    const L = lay(f), v = f.view, box = f.box("ember"), st = S || fresh(), far = f.shift(ROOM_DEPTH), cold = f.ch.alarm;
    st.reduced = f.reduced; TOP = 0;
    const map = [L.map[0] + far[0], L.map[1] + far[1], L.map[2], L.map[3]], A = (x, y) => [map[0] + x * L.s, map[1] + y * L.s];
    const lampL = st.lamps * (0.94 + 0.06 * Math.sin(f.t * 7.3) * Math.sin(f.t * 3.1)), lampR = st.lamps * (0.94 + 0.06 * Math.sin(f.t * 6.1 + 2) * Math.sin(f.t * 2.3));
    const room = f.custom("room", { rect: [0, 0, v.w, v.h], blend: "none", tex: { uTex: "room", uWorld: "world", uMask: "globe", uBare: "bare" },
      u: { uPx: v.scale, uMap: map, uHung: f.box("wall-l") || f.box("wall-r") ? 1 : 0, uGlobe: [GLOBE[0] / ROOM[0], GLOBE[1] / ROOM[1], GLOBE[2] / ROOM[1], st.globe], uBox: [1680 / ROOM[0], 540 / ROOM[1], 520 / ROOM[0], 480 / ROOM[1]],
        uLampP: [LAMPS[0][0] / ROOM[0], LAMPS[0][1] / ROOM[1], LAMPS[1][0] / ROOM[0], LAMPS[1][1] / ROOM[1]],
        uTone: [0.92 * mix(1, 0.30, st.hush) * (1 - 0.44 * st.stars) * (1 + 0.20 * st.warm), 0.5, cold, st.stars], uNight: [st.sky, 0, lampL, lampR], uTint: [1 + 0.03 * st.warm, 1, 1 - 0.05 * st.warm] } });
    room.clear = [0, 0, 0, 0];
    const tone = [mix(1, 0.42, st.hush) * (1 + 0.25 * st.warm), cold, st.sun, st.stars];
    const clip = [...A(DOORS[0][0], DOORS[0][1]), ...A(DOORS[0][2], DOORS[0][3]), ...A(DOORS[1][0], DOORS[1][1]), ...A(DOORS[1][2], DOORS[1][3])];
    const draw = (b, t) => { if (b.count()) f.push({ prog: "mech", target: "scene", mesh: { dyn: b.data(), attrs: [["aA", 4], ["aB", 4], ["aC", 4], ["aD", 2]], count: b.count() }, blend: "premul", tex: { uWall: "room" },
      u: { uView: [v.w, v.h], uPx: v.scale, uTime: f.t, uCam: [f.cam.x, f.cam.y], uMap: map, uTone: t, uClip: clip, uLP: f.lights.p, uLC: f.lights.c, uAmb: f.lights.amb, uSky: f.lights.sky } }); };

    /* The tide-predicting machine behind the cabinet's glass. A big wheel (36 teeth, half hidden by the post between
       the doors) drives two crank wheels of 16 and 20. Each crank works a pulley up and down. One wire runs from a
       fixed end over them all to the pen, so the pen moves by the sum of the two motions, and the drum under it
       turns: the curve on the paper is that sum, drawn as it happened. */
    if (v.shape === "wide" || v.shape === "square") {
      const b = batch(), s = L.s, m = 5 * s, C = A(792, 612), aL = -2.52, aR = -0.60;
      const gL = [C[0] + 26 * m * Math.cos(aL), C[1] + 26 * m * Math.sin(aL)], gR = [C[0] + 28 * m * Math.cos(aR), C[1] + 28 * m * Math.sin(aR)];
      const tL = inMesh(C[0], C[1], st.tide, 36, gL[0], gL[1], 16), tR = inMesh(C[0], C[1], st.tide, 36, gR[0], gR[1], 20);
      const cl_ = -1;                                                   // behind the glass
      b.gear(C[0], C[1], 18 * m, 36, st.tide, { spokes: 6, hub: 3.2 * m, z: 3 * s, alpha: cl_, seed: 0.23 });
      b.gear(gL[0], gL[1], 8 * m, 16, tL, { spokes: 4, hub: 2.4 * m, mat: 2, z: 4 * s, alpha: cl_, seed: 0.61 });
      b.gear(gR[0], gR[1], 10 * m, 20, tR, { spokes: 5, hub: 2.6 * m, z: 4 * s, alpha: cl_, seed: 0.87 });
      // crank pins and the pulleys they work
      const pin = (g, t, rho) => [g[0] + rho * Math.cos(t), g[1] + rho * Math.sin(t)], rod = 150 * s;
      const pL = pin(gL, tL, 4.6 * m), pR = pin(gR, tR, 6 * m);
      const yL = pL[1] + Math.sqrt(Math.max(1, rod * rod - (pL[0] - gL[0]) ** 2)), yR = pR[1] + Math.sqrt(Math.max(1, rod * rod - (pR[0] - gR[0]) ** 2));
      const yL0 = gL[1] + rod, yR0 = gR[1] + rod, pr = 15 * s;
      b.rod(pL[0], pL[1], gL[0], yL, 2.6 * s, { eye: 5 * s, z: 3 * s, alpha: cl_, seed: 0.3 });
      b.rod(pR[0], pR[1], gR[0], yR, 2.6 * s, { eye: 5 * s, z: 3 * s, alpha: cl_, seed: 0.5 });
      // the wire: fixed end, under the left pulley, over a fixed wheel, behind the post, over another, under the right pulley, up over the last, down to the pen
      const top = A(0, 462)[1], f1 = A(758, 462), f2 = A(828, 462), f3 = A(934, 462), fix = A(650, 462);
      const pen = A(934, 800)[1] + 2 * (yL - yL0) + 2 * (yR - yR0) * 0.9;
      const wire = (x0, y0, x1, y1) => b.rod(x0, y0, x1, y1, 0.75 * s + 0.25, { eye: 0.01, mat: 3, z: 1.5 * s, alpha: cl_ });
      wire(fix[0], top, gL[0] - pr, yL); wire(gL[0] + pr, yL, f1[0] - 9 * s, top); wire(f1[0], top - 9 * s, f2[0], top - 9 * s); wire(f2[0] + 9 * s, top, gR[0] - pr, yR); wire(gR[0] + pr, yR, f3[0] - 9 * s, top); wire(f3[0] + 9 * s, top, f3[0] + 9 * s, pen);
      for (const [x, y, r, ang] of [[gL[0], yL, pr, -(yL - yL0) / pr], [gR[0], yR, pr, (yR - yR0) / pr], [f1[0], top, 9 * s, st.tide * 2], [f2[0], top, 9 * s, st.tide * 2], [f3[0], top, 9 * s, -(pen) / (9 * s)]])
        b.gear(x, y, r, 30, ang, { hub: r * 0.42, mat: 0, z: 3 * s, alpha: cl_, seed: 0.4 + x * 0.001 });
      // the drum, and the pen on its wire
      const dr = A(880, 945), kL = (36 / 16) * 1.25, kR = (36 / 20) * 1.25;
      b.drum(dr[0], dr[1], 44 * s, 112 * s, tL, tR, kL, kR, { z: 4 * s, alpha: cl_, seed: 0.5 });
      b.plate(f3[0] + 9 * s, pen, 7 * s, 9 * s, 2 * s, { mat: 0, z: 2 * s, alpha: cl_, seed: 0.2 });
      draw(b, [tone[0] * 0.8, tone[1], tone[2], 0]);
    }
    if (!box) return;
    const sh = f.shift(0.8), r0 = heroRect(box, v.shape), r = [r0[0] + sh[0], r0[1] + sh[1], r0[2], r0[3]], h = r[3], O = at(r, SUN);

    /* The orrery. Its sun is her head, so everything here stands behind her: a sunburst, the arms and their
       planets, and a ring of 180 teeth that a pinion of 12 walks round. The Moon goes round the Earth. */
    const b = batch(), phone = v.shape === "tall" || v.shape === "low";
    // On a computer the orrery is as big as she is. On a phone it is a ring round her head that just fits the width she has.
    const oh = v.shape === "tall" ? v.w * 0.47 / 0.695 : v.shape === "low" ? box.w * 0.46 / 0.695 : h, pk = phone ? 1.3 : 1;
    const Rp = 0.695 * oh, mm = 2 * Rp / 180, bR = Math.min(h * 0.375, Rp * 0.93);
    b.burst(O[0], O[1], bR, 32, st.burst, bR * 0.533, { seed: 0.6 });
    b.ring(O[0], O[1], Rp - 1.7 * mm, Rp - 1.7 * mm - Math.max(3, oh * 0.022), { marks: 72, z: 3, seed: st.ring });
    b.toothed(O[0], O[1], Rp, 180, st.ring, Rp - 1.9 * mm, { z: 4, seed: 0.47, view: [v.w, v.h] });
    // what drives the ring: a steel pinion of 12 in mesh with it, and a spoked wheel of 20 in mesh with the pinion (two such trains on a phone, in the corners beside her jaw)
    const train = (pa, qa, seed) => {
      const pc = [O[0] + (Rp + 6 * mm) * Math.cos(pa), O[1] + (Rp + 6 * mm) * Math.sin(pa)], pAng = inMesh(O[0], O[1], st.ring, 180, pc[0], pc[1], 12);
      const qc = [pc[0] + 16 * mm * Math.cos(qa), pc[1] + 16 * mm * Math.sin(qa)];
      b.gear(qc[0], qc[1], 10 * mm, 20, inMesh(pc[0], pc[1], pAng, 12, qc[0], qc[1], 20), { spokes: 5, hub: 2.4 * mm, z: 5, seed });
      b.gear(pc[0], pc[1], 6 * mm, 12, pAng, { hub: 2.2 * mm, mat: 3, z: 6, seed: seed + 0.44 });
    };
    train(phone ? 2.36 : 2.80, phone ? 2.75 : 2.35, 0.33);
    if (phone) train(0.78, 0.39, 0.21);
    PLANETS.forEach((pl, i) => {
      const a = st.orb[i], x = O[0] + pl.r * oh * Math.cos(a), y = O[1] + pl.r * oh * Math.sin(a), R = pl.size * oh * pk;
      b.rod(O[0] + 0.2 * oh * Math.cos(a), O[1] + 0.2 * oh * Math.sin(a), x, y, Math.max(1.3, oh * 0.0042), { eye: Math.max(2.2, oh * 0.008), mat: 0, z: 3 + i * 0.5, seed: 0.1 * i });
      if (pl.name === "saturn") b.ring(x, y, R * 2.15, R * 1.36, { mat: 0, z: 1.5, seed: 0, tilt: -0.36, sq: 0.36 });
      b.ball(x, y, R, { mat: pl.mat, z: 4 + i * 0.5, seed: 0.13 + i * 0.17 });
      if (pl.name === "saturn") b.ring(x, y, R * 2.15, R * 1.36, { bolts: -1, mat: 0, z: 0, seed: 0, tilt: -0.36, sq: 0.36 });
      if (pl.name === "earth") { const mo = oh * 0.052 * pk, mx = x + mo * Math.cos(st.moon), my = y + mo * Math.sin(st.moon); b.rod(x, y, mx, my, Math.max(0.9, oh * 0.002), { eye: 0.01, mat: 0, z: 2 }); b.ball(mx, my, oh * 0.0105 * pk, { mat: 5, z: 3, seed: 0.5 }); }
    });
    draw(b, tone);
    f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", innerTex: "inner", depth: 0.30, distance: 2.6, pivot: [0.5, 0.45, 0.6], turn: 0.75, gaze: 0.85,
      regions: [[NOSE[0], NOSE[1], 0.05, 0.05], [MOUTH[0], MOUTH[1], 0.15, 0.04], [EYE_L[0], EYE_L[1], 0.058, 0.0465], [EYE_R[0], EYE_R[1], 0.058, 0.0465]],
      inner: [0.3522, 0.5722, 0.2972, 0.1144], jaw: { y: 0.504, depth: 0.60, rest: 0, open: 0.085 },
      hot: [0.85, 0.52, 0.2], cool: [0.20, 0.32, 0.80], coolDir: [-f.cam.x * 0.5 + 0.35, -0.3, 0.6, 0.16 * st.sky] });
  },

  /* over the furniture: the chart is drawn on the paper of the text window */
  front(f) {
    const w = f.part("window"); if (!w || w.hidden || w.show < 0.01) return;
    const fr = Math.min(f.view.w, f.view.h) < 520 ? 12 : 22;
    const quiet = 1 - 0.45 * cl((w.h - 300) / 260);                  // opened out it is full of writing, so its own drawing steps back
    f.custom("chart", { rect: [w.x + f.glass[0] + fr, w.y + f.glass[1] + fr, w.w - 2 * fr, w.h - 2 * fr], u: { uInk: [w.show * quiet, f.ch.alarm, 0, 0] } });
  },

  setup(core) {
    S = fresh();
    // dust in the lamplight
    core.emitter({ kind: 2, max: 30, layer: "front", depth: 1.6, fadeIn: 0.25, fadeOut: 0.6, warm: 200,
      rate: () => 1.6,
      spawn(f) { return { x: f.random() * f.view.w, y: f.random() * f.view.h * 0.75, vx: (f.random() - 0.5) * 5, vy: -1 - 3 * f.random(), life: 9 + 8 * f.random(), size: (1.0 + 2.2 * f.random() * f.random()) * f.k + 0.4, color: [1, 0.86, 0.6], a: 0.05 + 0.07 * f.random() }; } });
  },

  update(core, dt) {
    const st = S; if (!st) return;
    const ch = core.ch, phase = core.phase, work = ch.work.x, voice = ch.voice.x, cold = ch.alarm.x;
    const listen = phase === "listening" ? 1 : 0, think = phase === "thinking" ? 1 : 0, speak = phase === "speaking" ? 1 : 0, still = st.reduced ? 0 : 1, ease = (k) => Math.min(1, dt * k);
    // how the whole room answers her state
    st.hush += (listen - st.hush) * ease(2.5);
    st.lamps += ((1 - 0.62 * listen) * (1 - 0.75 * cold) * (1 + 0.3 * voice) - st.lamps) * ease(3);
    st.sky += (1 + 1.3 * listen + 0.5 * cold - st.sky) * ease(2.2);
    st.warm += (speak * Math.min(1, 0.35 + 0.9 * voice) - st.warm) * ease(voice > st.warm ? 14 : 5);
    st.sun += ((0.45 + 0.9 * listen + 0.35 * think + speak * (0.5 + 1.2 * voice)) * (1 - cold) - st.sun) * ease(6);
    st.stars += (think - st.stars) * ease(1.6);
    // the machinery: slow and heavy at rest, all but still while she listens, quick while she thinks; it coasts to a stop when something is wrong
    st.run += ((1 - 0.93 * listen) * (1 - cold) * (1 + 5 * work + 0.5 * voice) - st.run) * ease(cold > 0.5 ? 0.6 : 2);
    const run = st.run * still, year = TAU / 90;
    PLANETS.forEach((pl, i) => { st.orb[i] -= dt * run * year / pl.year; });
    st.moon -= dt * run * year * 12.37; st.ring += dt * run * 0.026; st.burst += dt * still * 0.03 * (1 + 2 * work);
    st.tide += dt * run * 0.25; st.globe += dt * still * (0.105 + 0.5 * work) * (1 - 0.8 * listen);
  },
};

function fresh() { return { reduced: false, hush: 0, lamps: 1, sky: 1, warm: 0, sun: 0.45, stars: 0, run: 1, orb: PLANETS.map((p) => p.at), moon: 1, ring: 0, burst: 0, tide: 0.4, globe: 1.9 }; }
