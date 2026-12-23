/* Place 2: The Ice House.
   A fish house on the lake at night. Ember is the stove: a potbelly with a brass skull for a door, an ice
   hole glowing at her feet. The window behind shows the northern lights, and they move. The text window is
   the logbook on the bench, lit by a lantern: dark ink on paper, the one bright surface in a dark room.
   Layers, far to near: the cabin, the lights in its window, the things that work on its shelf and wall, the stove,
   mist and ice dust, wood and frost glass.
   What works at rest: a skeleton clock on the shelf (its escape wheel let on half a tooth at each beat by a rocking
   anchor and crutch), a barograph beside it (the chart drum goes round under the pen), the needle of the gauge on the
   wall and the thread in the thermometer (the stove's heat), two hand wheels on the stove's flank that hunt, and the
   gear of the tip-up reel at her feet, creeping as the line settles. Her states are the whole cabin's: listening
   dims the lantern and the room and slows the clock under a brighter sky; thinking runs the reel, the drum and the
   clock and opens the draught; speaking warms the room; a failure stops the clock and the reel and drops the needle. */

const HERO = [1664, 2496], CABIN = [2720, 1530], SHEET = [1650, 1230];
// Where the working things are. px of the cabin picture, of her picture and of the props sheet (scripts/stage/bake_icehouse_props.py).
const CLOCK_AT = [1385, 818, 0.26], BARO_AT = [1105, 827, 0.26];      // middle of the base, its bottom edge, px of the room per px of the sheet
const GAUGE = [1831.5, 511.5, 33, 53];                                 // the wall gauge's face, seen from the side: middle, half width, half height
const THERMO = [1676.5, 0, 552, 600];                                  // the thermometer: the tube's x, -, the top of its scale, where the painted thread ends
const WHEELS = [[1437.1, 975.8, 58.0, 23.5, 1.40, 0.27], [1420.6, 1451.3, 56.6, 22.4, 1.81, 0.27], [337.3, 1853.4, 68.3, 50.7, 1.391, 0]];      // middle, half long axis, half short axis, the long axis' direction, the still boss
const TOOTH = 2 * Math.PI / 50, STEAM = [0.842, 0.372];              // the reel gear's pitch; where the upper hand wheel's stem leaks
const FACE = [0.50, 0.505], MOUTH = [0.515, 0.565], EYE_L = [0.435, 0.463], EYE_R = [0.568, 0.468], HOLE = [0.405, 0.836];

export function heroRect(box, shape) {
  // A computer, and a phone on its side: the whole stove, its pipe leaving through the top of the screen and the
  // ice hole on the floor. A squarer window: most of it. A phone upright: her face fills the box, the stove around it.
  // The page's stylesheet repeats these three numbers (--hero-k, --hero-up, --hero-cx) for her button.
  const [k, up, cx] = shape === "tall" ? [2.5, 0.305, 0.5] : shape === "square" ? [1 / 0.87, 0.10, 0.62] : [1.08, 0.055, 0.55];
  const h = box.h * k, w = h * HERO[0] / HERO[1];
  return [box.x + box.w * cx - w / 2, box.y - up * h, w, h];
}
const at = (r, uv) => [r[0] + uv[0] * r[2], r[1] + uv[1] * r[3]];
const wood = { metal: "wood", rough: 0.8, wear: 0.5, patina: 0.5 };
const iron = { metal: "steel", rough: 0.5, wear: 0.7, patina: 0.4 };
const frost = (opacity) => ({ kind: "frost", color: [0.075, 0.115, 0.14], opacity, sheen: 1 });
const TAU = Math.PI * 2, clamp01 = (x) => Math.min(1, Math.max(0, x));
// a weight on a spring, pulled toward t
const pull = (s, t, dt, hz, zeta) => { const w = TAU * hz, n = Math.max(1, Math.min(20, Math.ceil(dt / 0.008))), h = dt / n; for (let i = 0; i < n; i++) { s.v += (-2 * zeta * w * s.v - w * w * (s.x - t)) * h; s.x += s.v * h; } };
/* What the machinery is doing. One beat a second at rest: at each beat the anchor rocks over and the escape wheel
   goes on by half a tooth. */
let K = null;
const fresh = (core) => ({ core, t: 0, rate: 1, beat: 0.5, side: 1, wheelT: 0, wheel: { x: 0, v: 0 }, anchor: { x: 0.058, v: 0 }, drum: 0.9, needle: { x: 0.38, v: 0 }, warm: 0.4,
  reel: 0, reelV: 0.16, valve: [{ x: 0, v: 0 }, { x: 0, v: 0 }] });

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

/* The working things in the room: the clock and the barograph on the shelf, the needle of the wall gauge, the
   thread in the thermometer. They are drawn in the cabin picture's own px, so they sit in it and move with it. */
const PROPS_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uUV; uniform vec2 uSrc; uniform vec2 uSheet;
uniform vec4 uClock; uniform vec4 uBaro;      // where each stands: middle of its base, its bottom edge, px of the room per px of the sheet
uniform vec4 uMove;      // the escape wheel's turn, the anchor's lean, the drum's turn, -
uniform vec4 uGauge;     // the wall gauge's needle (radians from straight up), the thermometer's thread 0..1, -, -
uniform vec4 uNeedle;    // the gauge's face: middle.xy, half its width, half its height
uniform vec4 uThermo;    // the tube's x, -, the top of the scale, where the painted thread ends
uniform vec4 uTone;      // gain, how much the lights add, -, -
uniform vec3 uTint;
vec2 rot(vec2 d, float a){ float c = cos(a), s = sin(a); return vec2(d.x*c - d.y*s, d.x*s + d.y*c); }
vec4 over(vec4 under, vec4 top){ return top + under*(1.0 - top.a); }
void main(){
  vec2 p = (vQ*uUV.xy + uUV.zw)*uSrc;
  vec2 gx = dFdx(p)/(uClock.z*uSheet), gy = dFdy(p)/(uClock.z*uSheet);
  vec4 acc = vec4(0.0);
  // the clock: the escape wheel turns behind the frame, the anchor and its crutch rock in front of it
  vec2 L = (p - uClock.xy)/uClock.z + vec2(339.5, 1230.0);
  if (L.x > 1.0 && L.x < 679.0 && L.y > 1.0 && L.y < 1230.0) {
    vec2 d = L - vec2(339.5, 277.0);
    if (dot(d, d) < 25281.0 && L.y < 292.5) acc = textureGrad(uTex, (vec2(860.0, 176.0) + rot(d, uMove.x))/uSheet, gx, gy)*clamp((292.5 - L.y)/1.5, 0.0, 1.0);
    acc = over(acc, textureGrad(uTex, L/uSheet, gx, gy));
    vec2 q = rot(L - vec2(339.5, 72.0), uMove.y) + vec2(339.5, 72.0);
    if (q.x > 171.0 && q.x < 485.0 && q.y > 47.0 && q.y < 245.0) acc = over(acc, textureGrad(uTex, (q + vec2(870.0, -30.0))/uSheet, gx, gy));
  }
  // the barograph: the chart on its drum goes round under the pen; a brass clip holds the chart's two ends
  vec2 B = (p - uBaro.xy)/uBaro.z + vec2(485.0, 660.0);
  if (B.x > 1.0 && B.x < 969.0 && B.y > 1.0 && B.y < 660.0) {
    vec2 at = B + vec2(680.0, 570.0); vec4 b = textureGrad(uTex, at/uSheet, gx, gy);
    float u = (B.x - 250.5)/152.5;
    float paper = step(abs(u), 0.985)*smoothstep(102.0, 106.0, B.y)*(1.0 - smoothstep(412.0, 416.0, B.y));
    paper *= 1.0 - step(238.0, B.x)*smoothstep(228.0, 234.0, B.y)*(1.0 - smoothstep(272.0, 278.0, B.y));      // the pen and its arm stay
    float m = mod(asin(clamp(u, -0.985, 0.985)) + uMove.z + 1.2566, 2.5133) - 1.2566;
    vec2 at2 = vec2(930.5 + 152.5*sin(m), at.y);
    vec4 s2 = textureGrad(uTex, at2/uSheet, gx, gy), h0 = textureLod(uTex, at/uSheet, 4.0), h1 = textureLod(uTex, at2/uSheet, 4.0);
    vec3 keep = (h0.rgb/max(h0.a, 0.05) + 0.02)/(h1.rgb/max(h1.a, 0.05) + 0.02);
    vec3 c2 = s2.rgb/max(s2.a, 0.001)*clamp(keep, 0.6, 1.5);
    float seam = 1.2566 - abs(m);
    c2 = mix(c2, vec3(0.36, 0.28, 0.15)*(0.65 + 0.9*(1.0 - smoothstep(0.0, 0.03, abs(seam - 0.04)))), 1.0 - smoothstep(0.06, 0.09, seam));
    b.rgb = mix(b.rgb, c2*b.a, paper);
    acc = over(acc, b);
  }
  vec3 c = acc.rgb*uTint*uTone.x, glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 d = (uLP[i].xy - vW)/uLP[i].w; glow += uLC[i].rgb/(1.0 + dot(d, d)*3.0); }
  c += c*glow*uTone.y;
  // each stands in its own shadow on the shelf
  vec2 s1 = (p - vec2(uClock.x + 8.0, uClock.y - 2.0))/vec2(96.0, 8.0), s3 = (p - vec2(uBaro.x + 10.0, uBaro.y - 2.0))/vec2(138.0, 8.0);
  vec4 res = over(vec4(0.0, 0.0, 0.0, max(exp(-dot(s1, s1)*1.2), exp(-dot(s3, s3)*1.2))*0.6), vec4(c, acc.a));
  // the wall gauge's needle, on a face that is seen from the side
  vec2 g = (p - uNeedle.xy)/uNeedle.zw, n = vec2(sin(uGauge.x), -cos(uGauge.x)), g2 = g - vec2(0.07, 0.05);
  float along = dot(g, n), across = abs(g.x*n.y - g.y*n.x), along2 = dot(g2, n), across2 = abs(g2.x*n.y - g2.y*n.x), face = 1.0 - smoothstep(0.86, 0.92, length(g));
  float ndl = max((1.0 - smoothstep(0.035, 0.08, across))*smoothstep(-0.26, -0.18, along)*(1.0 - smoothstep(0.68, 0.78, along)), 1.0 - smoothstep(0.08, 0.14, length(g)))*face;
  float shd = (1.0 - smoothstep(0.04, 0.11, across2))*smoothstep(-0.26, -0.18, along2)*(1.0 - smoothstep(0.68, 0.78, along2))*0.3*face;
  res = over(res, vec4(vec3(0.03, 0.035, 0.045)*ndl, max(ndl, shd)));
  // the thread in the thermometer
  float th = (1.0 - smoothstep(0.8, 1.6, abs(p.x - uThermo.x)))*step(mix(uThermo.w, uThermo.z, uGauge.y), p.y)*step(p.y, uThermo.w + 2.0);
  res = over(res, vec4(vec3(0.50, 0.075, 0.05)*uTone.x*th, th));
  o = res;
}`;

/* Her own program: the engine's hero program as it stands, with turned() in place of spin(): two hand wheels on her
   flank and the gear of the tip-up reel at her feet are seen from the side, so they turn in their own ovals. */
const STOVE_VS = `
in vec2 aUV;
uniform vec4 uBox; uniform vec2 uView;
uniform vec3 uRot;       // yaw, pitch (radians), roll
uniform vec4 uGeo;       // depth scale, camera distance (both in box widths), aspect h/w, unused
uniform vec4 uJaw;       // hinge y (uv), hinge depth (0..1), angle, 1 for the jaw pass
uniform vec3 uPivot;     // uv.x, uv.y, depth of the point the head turns about
uniform sampler2D uAux;
out vec2 vUV;
void main(){
  vUV = aUV;
  float d = textureLod(uAux, vec2(clamp(aUV.x, 0.004, 0.996)/3.0, aUV.y), 0.0).r;
  vec3 p = vec3(aUV.x-0.5, (aUV.y-0.5)*uGeo.z, (d-0.5)*uGeo.x);
  if (uJaw.w > 0.5) {
    vec3 h = vec3(0.0, (uJaw.x-0.5)*uGeo.z, (uJaw.y-0.5)*uGeo.x);
    vec3 q = p - h; float c = cos(uJaw.z), s = sin(uJaw.z);
    p = h + vec3(q.x, q.y*c + q.z*s, -q.y*s + q.z*c);
  }
  vec3 pv = vec3(uPivot.x-0.5, (uPivot.y-0.5)*uGeo.z, (uPivot.z-0.5)*uGeo.x);
  vec3 q = p - pv;
  float cy = cos(uRot.x), sy = sin(uRot.x), cx = cos(uRot.y), sx = sin(uRot.y), cr = cos(uRot.z), sr = sin(uRot.z);
  q = vec3(q.x*cy + q.z*sy, q.y, -q.x*sy + q.z*cy);
  q = vec3(q.x, q.y*cx - q.z*sx, q.y*sx + q.z*cx);
  q = vec3(q.x*cr - q.y*sr, q.x*sr + q.y*cr, q.z);
  p = pv + q;
  float w = (uGeo.y - p.z)/uGeo.y;
  vec2 px = uBox.xy + 0.5*uBox.zw + (p.xy/w)*uBox.z;
  vec2 clip = vec2(px.x/uView.x*2.0-1.0, 1.0-px.y/uView.y*2.0);
  gl_Position = vec4(clip*w, -p.z*0.5*w, w);
}
`;
const STOVE_FS = `
in vec2 vUV; out vec4 o;
uniform sampler2D uA, uB, uAux, uIn;
uniform vec4 uJaw; uniform vec4 uGeo; uniform vec3 uRot;
uniform float uTime;
uniform vec4 uFire;      // heat, eyes, mouth, overall alpha
uniform vec4 uReg[4];    // ellipses in uv: centre.xy, radii.xy ; 0 fire door, 1 mouth, 2 and 3 eyes
uniform vec4 uInRect;    // where the inside-of-the-mouth picture sits, in uv: x, y, w, h
uniform vec3 uGaze;      // x, y (-1..1), blink 0..1
uniform vec3 uHot;       // colour of her own light
uniform vec3 uCool;      // a second, cold light from the place (rim)
uniform vec4 uCoolDir;   // direction xyz (y down), strength
float tile(float i, vec2 uv){ return texture(uAux, vec2((clamp(uv.x, 0.004, 0.996) + i)/3.0, uv.y)).r; }
float ell(vec2 uv, vec4 r, float soft){ vec2 d = (uv - r.xy)/r.zw; return 1.0 - smoothstep(1.0 - soft, 1.0 + soft, length(d)); }
uniform vec2 uSrc;        // her picture's size in px: the parts below were measured on it
uniform vec4 uWheel[3];   // a wheel seen from the side: middle.xy, half its long axis, half its short one. 0, 1: the hand wheels, inside their rims. 2: the reel's gear
uniform vec4 uWheelT[3];  // the long axis' direction, how far it has turned, the still boss in its middle (of its radius), -
uniform vec4 uReel;       // the gear's tooth pitch in radians, -, -, -
vec2 rot2(vec2 d, float a){ float c = cos(a), s = sin(a); return vec2(d.x*c - d.y*s, d.x*s + d.y*c); }
float capsule(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba*clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0)); }
// what stands in front of the reel's gear: its bearing, the crank, the upright that carries it. Below zero: covered
float cover(vec2 p){
  float d = min(length(p - vec2(330.4, 1850.6)) - 17.5, length(p - vec2(317.3, 1857.7)) - 11.0);
  d = min(d, capsule(p, vec2(317.3, 1857.7), vec2(276.6, 1778.4)) - 8.5);
  return min(d, max(max(304.0 - 0.024*(p.y - 1850.0) - p.x, p.x - 347.0 - 0.006*(p.y - 1850.0)), 1848.0 - p.y));
}
vec2 turned(vec2 uv, out float lay){
  vec2 p = uv*uSrc, q = p; lay = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 W = uWheel[i], T = uWheelT[i]; vec2 d = p - W.xy; float c = cos(T.x), s = sin(T.x);
    vec2 ax = vec2(c, s), ay = vec2(-s, c), e = vec2(dot(d, ax)/W.z, dot(d, ay)/W.w), e2 = e; float r = length(e);
    if (i < 2) {      // a hand wheel: its spokes swing between the boss and the rim, which stay
      if (r < 1.0) { e2 = rot2(e, T.y*(1.0 - smoothstep(0.90, 0.98, r))*smoothstep(T.z, T.z + 0.04, r)); q = W.xy + ax*(e2.x*W.z) + ay*(e2.y*W.w); }
    } else if (r < 1.08 && cover(p) > 0.0) {
      if (r < 0.80) {      // the gear's spokes: what the upright hides is taken from the next of its six
        e2 = rot2(e, T.y);
        for (int k = 0; k < 5; k++) { if (cover(W.xy + ax*(e2.x*W.z) + ay*(e2.y*W.w)) < 2.0) e2 = rot2(e2, 1.0471976); else break; }
        lay = 1.0;
      } else {             // its rim and teeth: never more than one tooth away, taken from the side nothing covers
        float f = 1.0 - smoothstep(1.02, 1.08, r), dl = mod(T.y, uReel.x)*f;
        e2 = rot2(e, dl);
        if (cover(W.xy + ax*(e2.x*W.z) + ay*(e2.y*W.w)) < 2.0) e2 = rot2(e, dl - uReel.x*f);
      }
      q = W.xy + ax*(e2.x*W.z) + ay*(e2.y*W.w);
    }
  }
  return q/uSrc;
}
void main(){
  float lay; vec2 uv = turned(vUV, lay);
  float jawM = tile(1.0, vUV), cutM = tile(2.0, vUV);
  vec4 A = textureGrad(uA, uv, dFdx(vUV), dFdy(vUV)), O = texture(uA, vUV);
  if (lay > 0.5) {      // the reel's spokes pass over whatever shows between them, and that stays where it is
    float sp = smoothstep(0.10, 0.18, lum(A.rgb))*step(0.5, A.a), op = smoothstep(0.10, 0.18, lum(O.rgb))*step(0.5, O.a);
    A = mix(mix(O, vec4(0.030, 0.026, 0.022, 1.0), op), A, sp);
  }
  float alpha = A.a;
  bool jaw = uJaw.w > 0.5;
  if (jaw) alpha *= jawM;
  if (alpha < 0.003) discard;
  vec3 a = A.rgb / max(A.a, 0.001);
  float fD = ell(vUV, uReg[0], 0.35), fM = ell(vUV, uReg[1], 0.3), fE = max(ell(vUV, uReg[2], 0.25), ell(vUV, uReg[3], 0.25));
  float region = max(fD, max(fM, fE));
  float heat = uFire.x, cold = clamp(-heat, 0.0, 1.0); heat = max(heat, 0.0);
  float fl = 0.86 + 0.28*vnoise(vec2(uTime*5.3, 3.7)) * (0.4 + 0.6*vnoise(vec2(uTime*13.0, 9.1)));
  // the blaze picture, pushed around like rising flame where it is fire
  vec2 flow = vec2(vnoise(vUV*vec2(38.0, 26.0) + vec2(0.0, uTime*2.3)), vnoise(vUV*vec2(30.0, 20.0) + vec2(7.3, uTime*3.1))) - 0.5;
  float warp = fD*0.016 + fM*0.007 + fE*0.004;
  vec4 Bw = texture(uB, uv + flow*warp); vec3 b = Bw.rgb / max(Bw.a, 0.001);
  vec4 Bs = texture(uB, uv); vec3 bs = Bs.rgb / max(Bs.a, 0.001);
  b = mix(bs, b, smoothstep(0.10, 0.34, lum(bs)));
  vec4 Al = textureLod(uA, uv, 1.6); vec3 al = Al.rgb / max(Al.a, 0.001);
  vec3 ratio = clamp((bs + 0.015)/(al + 0.015), 0.0, 7.0);
  float kR = mix(heat, uFire.y, fE); kR = mix(kR, max(uFire.z, heat*0.6), fM);
  kR = clamp(kR*fl, 0.0, 1.35);
  vec3 lit = a * mix(vec3(1.0), ratio, kR);
  float hot = smoothstep(0.34, 0.8, max(b.r, max(b.g, b.b))) * region;
  lit = mix(lit, b * (0.9 + 0.3*fl), hot * clamp(kR, 0.0, 1.0));
  // cold: what glows in the resting picture goes down to coals
  float own = smoothstep(0.25, 0.7, a.r - a.b*1.3) * region;
  lit *= 1.0 - cold*own*0.85; lit = mix(lit, vec3(lum(lit))*vec3(0.85, 0.9, 1.0), cold*0.35);
  // the shape, from the depth tile and from the paint itself
  float e = 1.0/420.0;
  float dx = tile(0.0, vUV + vec2(e, 0.0)) - tile(0.0, vUV - vec2(e, 0.0));
  float dy = tile(0.0, vUV + vec2(0.0, e/uGeo.z)) - tile(0.0, vUV - vec2(0.0, e/uGeo.z));
  float l0 = lum(a), lx = lum(textureOffset(uA, uv, ivec2(2, 0)).rgb), ly = lum(textureOffset(uA, uv, ivec2(0, 2)).rgb);
  vec3 N = normalize(vec3(-dx*26.0 - (lx - l0)*1.6, -dy*26.0 - (ly - l0)*1.6, 1.0));
  N = normalize(N + vec3(uRot.x*1.4, -uRot.y*1.4, 0.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  float metal = smoothstep(0.06, 0.42, l0) * (1.0 - region);
  // her own fire, from below
  vec3 L1 = normalize(vec3(0.0, 0.82, 0.55)); vec3 H1 = normalize(L1 + V);
  float s1 = pow(max(dot(N, H1), 0.0), 34.0);
  lit += a * uHot * s1 * metal * (0.25 + 1.5*heat*fl);
  // the place's cold light, moving as she turns
  vec3 L2 = normalize(uCoolDir.xyz); vec3 H2 = normalize(L2 + V);
  float n2 = max(dot(N, L2), 0.0), s2 = pow(max(dot(N, H2), 0.0), 22.0);
  lit += (a * n2 * 0.5 + a * s2 * 1.6) * uCool * uCoolDir.w * metal;
  // eyes: a core that looks where the pointer is, behind a shutter that can blink
  for (int i = 2; i < 4; i++) {
    vec2 d = (vUV - uReg[i].xy)/uReg[i].zw; float r = length(d);
    if (r < 1.25) {
      vec2 q = d - uGaze.xy*0.34; float core = exp(-dot(q,q)*4.5), pin = exp(-dot(q,q)*26.0);
      float lens = 1.0 - smoothstep(0.82, 1.02, r);
      float lid = smoothstep(1.0 - uGaze.z*1.05, 1.0 - uGaze.z*1.05 + 0.12, abs(d.y) + 0.02);
      float open = 1.0 - lid*step(0.02, uGaze.z);
      lit += (uHot*core*1.5 + vec3(1.0, 0.9, 0.7)*pin*1.3) * lens * uFire.y * open * (1.0 - cold*0.9);
      lit *= mix(1.0, 0.25, (1.0 - open)*lens);
    }
  }
  // behind the jaw and between the teeth: the throat
  if (!jaw) {
    float cut = max(jawM, cutM);
    if (cut > 0.003) {
      vec2 iu = (vUV - uInRect.xy)/uInRect.zw;
      vec3 inn = texture(uIn, clamp(iu + flow*0.03, 0.002, 0.998)).rgb;
      float glow = exp(-dot((vUV - uReg[1].xy)/(uReg[1].zw*1.4), (vUV - uReg[1].xy)/(uReg[1].zw*1.4)));
      inn = inn*(0.35 + 0.9*max(uFire.z, heat*0.5)*fl) + uHot*glow*(0.05 + 1.25*uFire.z*fl)*(1.0 - cold);
      lit = mix(lit, inn, cut);
    }
  }
  o = vec4(lit*alpha, alpha) * uFire.w;
}
`;

export default {
  id: "icehouse",
  name: "The Ice House",
  assets: 2,
  heroRect,
  face: [0.335, 0.40, 0.33, 0.21],         // her face inside her picture: what must stay in view and uncovered
  textures: {
    cabin: { src: "cabin.webp", phone: "cabin-phone.webp", size: [2720, 1530], mips: true },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
    panes: { src: "panes.webp" },
    props: { src: "props.webp", phone: "props-phone.webp", premul: true, mips: true },
  },
  // programs of this place's own; the engine hands over its shared pieces of GLSL
  shaders: (GLSL) => ({ aurora: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + AURORA_FS }, water: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + WATER_FS },
    props: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.LIGHTS + PROPS_FS }, hero: { vs: GLSL.HEAD + STOVE_VS, fs: GLSL.HEAD + GLSL.NOISE + STOVE_FS } }),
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
      win ? { x: win.x + win.w * 0.32, y: win.y - 30, z: 190, reach: Math.max(win.w, 380) * 0.95, color: [1, 0.80, 0.50], power: 1.5 * (0.96 + 0.04 * Math.sin(f.t * 8.1)) * (1 - 0.55 * gutter) * (1 - 0.30 * Math.max(0, f.ch.lean) + 0.10 * f.ch.voice) }
          : { x: 0, y: 0, z: 100, reach: 1, color: [0, 0, 0], power: 0 },
      // the sky in the window
      { x: f.view.w * 0.3, y: f.view.h * 0.18, z: 520, reach: f.view.w * 0.9, color: [0.22 + 0.6 * f.ch.alarm, 0.85 - 0.5 * f.ch.alarm, 0.62], power: 0.22 + 0.25 * f.ch.eye },
    ];
  },

  update(core, dt) {
    if (!K || K.core !== core) K = fresh(core);
    const ch = core.ch, ph = core.phase, heat = Math.max(0, ch.heat.x), voice = ch.voice.x, work = ch.work.x, fail = clamp01(ch.alarm.x);
    K.t += dt;
    K.rate += ((ph === "error" ? 0 : ph === "listening" ? 0.5 : ph === "thinking" ? 2.4 : ph === "speaking" ? 1.4 : ph === "open" ? 1.1 : 1) - K.rate) * Math.min(1, dt * 2.5);
    K.beat -= dt * K.rate * 1.05;
    if (K.beat <= 0 && K.rate > 0.08) { K.beat += 1; K.side = -K.side; K.wheelT += Math.PI / 30; }
    pull(K.wheel, K.wheelT, dt, 8, 0.55); pull(K.anchor, K.side * 0.058, dt, 6.5, 0.6);
    K.drum += dt * (0.05 + 0.5 * work + 0.12 * voice) * (1 - fail);
    // the stove's heat: quickly on the wall gauge, slowly in the thermometer
    pull(K.needle, clamp01(0.20 + 0.62 * heat + 0.2 * voice) * (1 - fail) + 0.012 * Math.sin(K.t * 9.1) * (0.3 + voice), dt, 1.6, 0.42);
    K.warm += (clamp01(0.25 + 0.8 * heat) - K.warm) * Math.min(1, dt * 0.35);
    // the tip-up: its gear creeps as the line settles, runs while she works something out, stands when something fails
    K.reelV += ((ph === "thinking" ? 3.2 : ph === "speaking" ? 0.5 : ph === "listening" ? 0.04 : ph === "error" ? 0 : 0.16) - K.reelV) * Math.min(1, dt * 1.8);
    K.reel += K.reelV * dt;
    // the hand wheels hunt a little, and she opens the draught to think and to speak
    const open = ph === "thinking" ? 0.24 : ph === "speaking" ? 0.13 : ph === "listening" ? -0.13 : ph === "error" ? -0.24 : 0;
    pull(K.valve[0], open + 0.05 * Math.sin(K.t * 0.9) * K.rate + 0.03 * voice * Math.sin(K.t * 17), dt, 0.9, 0.8);
    pull(K.valve[1], -0.8 * open + 0.04 * Math.sin(K.t * 0.7 + 2) * K.rate, dt, 0.7, 0.8);
  },

  build(f) {
    const box = f.box("ember"), a = f.view.w / f.view.h, heat = Math.max(0, f.ch.heat), k = K || fresh(null);
    // the room itself answers: darker and bluer while she listens, warmer while she speaks, cold and dim when something fails
    const lean = Math.max(0, f.ch.lean), fail = clamp01(f.ch.alarm), gain = 0.84 * (1 - 0.20 * lean - 0.14 * fail) * (1 + 0.10 * heat + 0.05 * f.ch.voice);
    const tint = [0.95 + 0.10 * heat - 0.05 * lean + 0.05 * fail, 0.98 + 0.01 * lean - 0.06 * fail, 1.04 - 0.10 * heat + 0.07 * lean - 0.05 * fail];
    const focus = a > 1.25 ? [0.5, 0.5] : a > 0.8 ? [0.6, 0.5] : [0.42, 0.42];
    const plate = f.plate({ tex: "cabin", size: CABIN, focus, depth: 0.3, zoom: 1.05, gain, tint, soft: f.tier === "phone" ? 0.2 : 0.35, light: 0.38, clear: true,
      fog: { amount: 0.045, scale: 0.9, drift: 0.012, lift: 0.5, color: [0.07, 0.11, 0.13] } });
    // the northern lights: brighter when she listens, quicker when she thinks, rose when something is wrong
    f.custom("aurora", { rect: plate.u.uRect, blend: "add", tex: { uMask: "panes" },
      u: { uUV: plate.u.uUV, uAurora: [0.55 + 0.55 * f.ch.eye + 0.35 * f.ch.voice, 1 + 2.4 * f.ch.work, f.ch.alarm, f.ch.alarm] } });
    // the clock, the barograph, the gauge's needle and the thermometer's thread, in the cabin's own px
    f.custom("props", { rect: plate.u.uRect, tex: { uTex: "props" },
      u: { uUV: plate.u.uUV, uSrc: CABIN, uSheet: SHEET, uClock: [...CLOCK_AT, 0], uBaro: [...BARO_AT, 0], uMove: [k.wheel.x, k.anchor.x, k.drum, 0],
        uGauge: [(k.needle.x - 0.5) * 4.4, k.warm, 0, 0], uNeedle: GAUGE, uThermo: THERMO, uTone: [0.62 * gain, 0.5, 0, 0], uTint: [tint[0] * 1.03, tint[1], tint[2] * 0.95] } });
    if (!box) return;
    const sh = f.shift(0.85), r0 = heroRect(box, f.view.shape), r = [r0[0] + sh[0], r0[1] + sh[1], r0[2], r0[3]];
    f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", depth: 0.30, distance: 2.8, pivot: [0.5, 0.5, 0.45], turn: 0.55, gaze: 0.6,
      regions: [[FACE[0], FACE[1], 0.165, 0.105], [MOUTH[0], MOUTH[1], 0.10, 0.03], [EYE_L[0], EYE_L[1], 0.046, 0.031], [EYE_R[0], EYE_R[1], 0.046, 0.031]],
      hot: [1, 0.56, 0.18], cool: [0.20, 0.50, 0.55], coolDir: [-0.6 - f.cam.x * 0.4, -0.5, 0.65, 0.3] });
    // her hand wheels and the reel's gear turn inside her own picture
    const turn = [k.valve[0].x, k.valve[1].x, k.reel];
    Object.assign(f.items[f.items.length - 1].u, { uSrc: HERO, uWheel: WHEELS.flatMap((w) => w.slice(0, 4)), uWheelT: WHEELS.flatMap((w, i) => [w[4], turn[i], w[5], 0]), uReel: [TOOTH, 0, 0, 0] });
    // light moving in the open water
    const hole = at(r, HOLE), hw = r[2] * 0.135, hh = r[3] * 0.031;
    f.custom("water", { rect: [hole[0] - hw, hole[1] - hh, hw * 2, hh * 2], blend: "add", u: { uColor: [0.2, 1.0, 0.9, 0.5 + 0.25 * f.ch.work + 0.2 * heat] } });
  },

  setup(core) {
    K = fresh(core);
    const R = () => { const b = core.box("ember"); return b ? heroRect(b, core.view.shape) : null; };
    // a wisp of steam at the upper hand wheel's stem when the draught is open
    core.emitter({ kind: 1, max: 10, layer: "mid", depth: 0.85, fadeIn: 0.2, fadeOut: 0.5, warm: 0,
      rate: (f) => (R() ? 0.25 + 2.2 * f.ch.work + 1.4 * f.ch.voice : 0),
      spawn(f) { const r = R(), p = at(r, STEAM);
        return { x: p[0], y: p[1], vx: r[2] * (0.03 + 0.03 * f.random()), vy: -r[2] * (0.035 + 0.03 * f.random()), drag: 0.6, life: 1.1 + 0.9 * f.random(), size: r[2] * 0.012, grow: r[2] * 0.03, spin: (f.random() - 0.5) * 0.6, turn: f.random() * 6.28, color: [0.85, 0.9, 0.92], a: 0.07 + 0.05 * f.random(), seed: f.random() }; } });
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
