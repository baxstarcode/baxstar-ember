/* Place 1: The Engine Room.
   The owner's first test plate, come alive: the brass skull with red lens eyes, the furnace door in her chest, a bay
   of riveted brass with copper pipes, gauges, hand-wheels, glowing tubes and levers. Every picture here is an edit of
   that one plate (scripts/stage/bake_engine.py), so she stays her.

   She is one picture drawn as three pieces, so that her skull can be bigger in the frame than her chest was painted
   for: the skull (it turns, its jaw drops, its eyes look and blink), the ear housings with the pipes that run up
   the wall (at the skull's size), and the chest with the furnace and the boiler columns (smaller, and tucked up
   under her chin). The room is a bay: a far wall of pipes, two side walls of brass that stand at an angle (flat
   pictures set up in space), and the console under her.

   Layers, far to near: the far wall, gears and valve wheels on it, her pipes, the side walls with their
   instruments, her chest, her skull, sparks and steam, then the page's own furniture in the place's own brass,
   and the tubes and levers on its keys.

   What moves, and by what rule: everything turns off one shaft (st.phi), so gears stay in mesh and the room speeds
   up and runs down as one machine. The shaft has weight: it takes a second to spin up and several to coast. */

const HERO = 2048;                       // her picture is 2048 px square
const CHIN = [1022, 1335], BODY_K = 0.75, CROWN = 95;
const HV = 1750;                         // how tall she stands, in px of her picture: her chest is drawn at BODY_K of its size and tucked up under her chin
const BODY_UP = CHIN[1] + (HERO - CHIN[1]) * BODY_K - HV;
const SPLIT = 1000;                      // above this line of her picture everything is at the skull's size
const SK = [480, 60, 1090, 1310];        // the skull's own picture: x, y, w, h in hers
const DOOR = [1022, 1730, 215, 335];     // the furnace: centre, the opening's radius, the ring's radius
const EYES = [[832, 658], [1210, 658]], LENS = 75, SOCKET = 128;
const MOUTH = [1022, 1090, 215, 85];
const JAW = { y: 893, depth: 0.25, open: 0.135 };
const GEAR = [882, 292, 82];             // the gear on her forehead
const CHEST_WHEELS = [[270, 1690, 62], [265, 1885, 84], [1775, 1885, 84]];
const CHEST_GAUGES = [[275, 1450, 0.553], [1765, 1450, 0.565]];      // x, y, depth
// the side wall's picture (1332 x 2336): a row of three gauges and two hand-wheels, a pipe along the top and down the far edge
const WING = [1332, 2336], WG_GAUGES = [262, 647, 1032], WG_WHEELS = [453, 845], WG_ROW = 381, WG_PIPE = 1145, WG_FOOT = 575;
// the sheet of spare parts (1024 x 1024). The same numbers are printed by the bake.
const U = (x, y, w, h) => [x / 1024, y / 1024, w / 1024, h / 1024];
const AT = {
  valve: U(8, 8, 280, 280), fly: U(304, 8, 280, 280), gearL: U(600, 8, 280, 280), tubeLit: U(904, 8, 100, 178), tubeDark: U(904, 202, 100, 178),
  gearM: U(8, 304, 236, 236), pinion: U(260, 304, 102, 102), wheel4: U(378, 304, 120, 120), wheel6: U(514, 304, 120, 120), ring: U(650, 304, 180, 180),
  cyl: U(8, 556, 280, 117), rod: U(304, 556, 320, 65), cross: U(640, 556, 84, 88), leverUp: U(740, 556, 90, 108), leverDown: U(846, 556, 90, 108),
  needle: U(304, 690, 256, 28), glow: U(8, 700, 128, 128), bar: U(304, 740, 128, 16), nut: U(450, 736, 40, 40),
};
const TEETH = { gearL: 48, gearM: 40, pinion: 16 };       // each has a tooth pointing right when it has not turned
const TILT = { wide: 20, square: 15 };                    // how far the side walls stand turned, in degrees
const RAD = Math.PI / 180, TAU = Math.PI * 2;

const FIT = { wide: [18, 1010, 0.5], square: [18, 1010, 0.5], tall: [8, 1700, 0.3], low: [6, 1010, 0.5] };       // room above her crown in px; what must fit across, in px of her picture; the share of the page's height her skull keeps in a short box
const SINK = 1470;      // under her collar, in px of her picture: in a short box her chest goes down behind the text window as far as this (the top of the furnace door still shows, and her label stands under her chin)
export function heroRect(box, shape = "wide", view) {
  // The page gives the free space above the text window. She stands on its bottom edge (the furnace door sits on
  // the console) and her crown comes to the top of it; in a narrow box (she has stepped aside for a drawer, or a
  // phone) she is as wide as the box lets her be. In a short box (a conversation has opened the window, or a
  // phone) she keeps her size instead of shrinking to fit: her crown stays at the top and her chest goes down
  // behind the window, never past her collar, and only until her skull has its share of the page's height (half
  // on a computer, three tenths on a phone upright, where she stands whole at rest).
  // The stylesheet repeats this sum for her button (--u).
  const [pad, across, share] = FIT[shape] || FIT.wide, room = box.h - pad;
  const keep = view ? Math.min(room / (SINK - CROWN), view.h * share / (CHIN[1] - CROWN)) : 0;
  const s = Math.max(0.02, Math.min(Math.max(room / (HV - CROWN), keep), box.w / across));
  return [box.x + box.w / 2 - CHIN[0] * s, Math.max(box.y + box.h - HV * s, box.y + pad - CROWN * s), HERO * s, HV * s];
}
const lower = (x, y) => [CHIN[0] + (x - CHIN[0]) * BODY_K, CHIN[1] - BODY_UP + (y - CHIN[1]) * BODY_K];      // a point of her chest, where it stands in her figure
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const noise1 = (t, k = 0) => { const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f), r = (n) => { const x = Math.sin((n + k * 57.3) * 127.1) * 43758.5453; return x - Math.floor(x); }; return r(i) + (r(i + 1) - r(i)) * u; };
function spring(s, target, dt, hz, zeta) { const w = TAU * hz, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (-2 * zeta * w * s.v - w * w * (s.x - target)) * h; s.x += s.v * h; } return s.x; }

// 4x4 matrices, column-major, the same sums as core.mjs (a scene imports nothing)
const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const move = (x, y) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, 0, 1];
const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; };
const persp = (d) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, -1 / d, 0, 0, 0, 1];
/* The plane a side wall stands in: turned by `deg` about the upright line at page x = hinge, seen from 1500 px in
   front of the middle of the view. core.mjs stands the page's own pieces in the same plane (tilt, tiltAt). */
const wallPlane = (view, glass, hinge, deg) => [move(glass[0], glass[1]), move(view.w / 2, view.h / 2), persp(1500), move(-view.w / 2, -view.h / 2), move(hinge, 0), rotY(deg * RAD), move(-hinge, 0)].reduce(mul);
const IDENT = move(0, 0);

/* Her relief, in her picture's px: a piece of the picture raised by its depth map, turned about a point, seen from a distance. */
const RELIEF_VS = `
in vec2 aUV;
uniform vec4 uCrop;      // the piece of her picture this draw covers: x, y, w, h in px
uniform vec4 uXf;        // where the piece stands in her figure: scale, x, y (figure = xf.yz + picture*xf.x)
uniform vec4 uBox;       // her figure on the page: x, y, page px for one px of her picture
uniform vec2 uView;
uniform vec3 uRot;       // yaw, pitch, roll
uniform vec4 uGeo;       // height of the relief, distance of the eye (both in px of her picture)
uniform vec4 uJaw;       // hinge y (px), hinge depth 0..1, angle, 1 for the jaw's own pass
uniform vec3 uPivot;     // x, y (px) and depth 0..1 of the point the piece turns about
uniform sampler2D uAux;
out vec2 vH;
void main(){
  vec2 h = uCrop.xy + aUV*uCrop.zw; vH = h/2048.0;
  float d = textureLod(uAux, vH, 0.0).r;
  vec3 p = vec3(h, d*uGeo.x);
  if (uJaw.w > 0.5) {
    vec3 hg = vec3(h.x, uJaw.x, uJaw.y*uGeo.x), q = p - hg; float c = cos(uJaw.z), s = sin(uJaw.z);
    p = hg + vec3(q.x, q.y*c + q.z*s, -q.y*s + q.z*c);
  }
  vec3 pv = vec3(uPivot.xy, uPivot.z*uGeo.x), q = p - pv;
  float cy = cos(uRot.x), sy = sin(uRot.x), cx = cos(uRot.y), sx = sin(uRot.y), cr = cos(uRot.z), sr = sin(uRot.z);
  q = vec3(q.x*cy + q.z*sy, q.y, -q.x*sy + q.z*cy);
  q = vec3(q.x, q.y*cx - q.z*sx, q.y*sx + q.z*cx);
  q = vec3(q.x*cr - q.y*sr, q.x*sr + q.y*cr, q.z);
  float w = (uGeo.y - q.z)/uGeo.y;
  vec2 px = uBox.xy + (uXf.yz + (pv.xy + q.xy/w)*uXf.x)*uBox.z;
  vec2 clip = vec2(px.x/uView.x*2.0 - 1.0, 1.0 - px.y/uView.y*2.0);
  gl_Position = vec4(clip*w, (0.5 - (pv.z + q.z)/uGeo.x)*1.1*w, w);
}`;

const SKULL_FS = `
in vec2 vH; out vec4 o;
uniform sampler2D uA, uB, uAux;
uniform vec4 uCrop; uniform vec4 uJaw; uniform vec3 uRot;
uniform float uTime;
uniform vec4 uFire;      // heat, eyes, mouth, overall alpha
uniform vec4 uEye[2];    // centre x, y; radius of the lens; radius of the socket (px of her picture)
uniform vec4 uMouth;     // centre x, y; radii
uniform vec3 uGaze;      // x, y (-1..1), blink 0..1
uniform vec3 uHot;       // the furnace's light
uniform vec3 uEyeC;      // the colour of her eyes
uniform vec4 uSpin;      // the gear on her forehead: x, y, radius, angle
uniform vec4 uLook;      // the room's light on her, alarm, flicker of the fire, unused
uniform vec4 uCool;      // the room's lamp: direction x, y, strength, unused
float ell(vec2 h, vec4 r, float soft){ vec2 d = (h - r.xy)/r.zw; return 1.0 - smoothstep(1.0 - soft, 1.0 + soft, length(d)); }
void main(){
  vec2 h = vH*2048.0, su = (h - uCrop.xy)/uCrop.zw;
  vec4 A = texture(uA, su);
  vec3 ax = texture(uAux, vH).rgb;
  float jawM = ax.g, cutM = ax.b, mz = ell(h, uMouth, 0.25);
  bool jaw = uJaw.w > 0.5;
  // the jaw is drawn by its own pass; where it was, the throat shows inside her mouth and nothing shows under it
  float alpha = A.a * (jaw ? jawM : 1.0 - jawM*(1.0 - mz));
  if (alpha < 0.004) discard;
  vec3 a = A.rgb/max(A.a, 0.001);
  // the gear on her forehead turns in place; the light on it stays where it was painted
  vec2 gd = h - uSpin.xy; float gr = length(gd);
  if (gr < uSpin.z) {
    float k = 1.0 - smoothstep(uSpin.z*0.9, uSpin.z, gr), c = cos(uSpin.w), s = sin(uSpin.w);
    vec2 u2 = (uSpin.xy + vec2(gd.x*c - gd.y*s, gd.x*s + gd.y*c) - uCrop.xy)/uCrop.zw;
    vec3 rc = texture(uA, u2).rgb, lowR = textureLod(uA, u2, 4.0).rgb, lowS = textureLod(uA, su, 4.0).rgb;
    a = mix(a, rc/max(lowR, vec3(0.03))*lowS, k);
  }
  // Her finish is the test plate's: old brass, a little darker and less yellow than the cut-out came back (measured on her face and forehead against the plate).
  a = mix(vec3(lum(a)), a, 0.85)*0.84;
  float heat = max(uFire.x, 0.0), cold = clamp(-uFire.x, 0.0, 1.0), fl = uLook.z;
  // The same skull painted with every fire up. What differs between the two pictures is put on by how hot she is,
  // around her eyes by how bright they are, around her mouth by her voice: so eyes and fire throw light on the brass.
  vec3 bs = texture(uB, vH).rgb; vec4 Al = textureLod(uA, su, 1.6); vec3 al = Al.rgb/max(Al.a, 0.001);
  vec3 ratio = clamp((bs + 0.015)/(al + 0.015), 0.0, 7.0);
  float wE = 0.0;
  for (int i = 0; i < 2; i++) wE = max(wE, 1.0 - smoothstep(uEye[i].z*0.9, uEye[i].w*1.9, length(h - uEye[i].xy)));
  float wM = ell(h, vec4(uMouth.xy, uMouth.zw*1.5), 0.5)*(1.0 - wE);
  float kR = mix(mix(heat*fl*0.85, uFire.y, wE), max(uFire.z, heat*0.6)*fl, wM);
  vec3 lit = a*max(vec3(uLook.x) + (ratio - 1.0)*clamp(kR, 0.0, 1.35), 0.0);
  lit = mix(lit, vec3(lum(lit))*vec3(0.82, 0.92, 1.08), cold*0.45);
  // the shape under the paint, for two lights that move: the fire below her, the room's lamp above
  float dx = texture(uAux, vH + vec2(3.0, 0.0)/2048.0).r - texture(uAux, vH - vec2(3.0, 0.0)/2048.0).r;
  float dy = texture(uAux, vH + vec2(0.0, 3.0)/2048.0).r - texture(uAux, vH - vec2(0.0, 3.0)/2048.0).r;
  vec3 N = normalize(vec3(-dx*22.0, -dy*22.0, 1.0)); N = normalize(N + vec3(uRot.x*1.4, -uRot.y*1.4, 0.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  float metal = smoothstep(0.06, 0.42, lum(a));
  vec3 H1 = normalize(normalize(vec3(0.0, 0.82, 0.55)) + V);
  lit += a*uHot*pow(max(dot(N, H1), 0.0), 30.0)*metal*(0.2 + 1.5*heat*fl)*(1.0 - cold);
  vec3 L2 = normalize(vec3(uCool.xy, 0.7)), H2 = normalize(L2 + V);
  lit += a*vec3(0.78, 0.72, 0.62)*(max(dot(N, L2), 0.0)*0.2 + pow(max(dot(N, H2), 0.0), 20.0)*1.1)*uCool.z*metal*uLook.x;
  // her eyes: a red lens that looks where the pointer is, behind a shutter of six blades that closes for a blink
  for (int i = 0; i < 2; i++) {
    vec2 d = (h - uEye[i].xy)/uEye[i].z; float r = length(d);
    if (r < 1.3) {
      float lens = 1.0 - smoothstep(0.86, 1.0, r);
      vec2 q = d - uGaze.xy*0.30; float core = exp(-dot(q, q)*4.2), pin = exp(-dot(q, q)*24.0);
      vec3 eye = a*(0.22 + 1.25*uFire.y) + (uEyeC*core*1.35 + vec3(1.0, 0.86, 0.66)*pin*1.2)*uFire.y;
      float open = 1.0 - uGaze.z, an = atan(d.y, d.x) + 0.5 + uGaze.z*0.9, sect = mod(an, 1.0472);
      float hexR = r*cos(sect - 0.5236)/0.866;
      float shut = smoothstep(open*1.02 - 0.05, open*1.02 + 0.03, hexR)*step(0.03, uGaze.z);
      vec3 blade = vec3(0.20, 0.145, 0.085)*(0.55 + 0.6*(0.5 + 0.5*cos(sect*6.0)))*(0.5 + 0.5*uLook.x) + uEyeC*0.10*uFire.y;
      lit = mix(lit, mix(eye, blade, shut), lens);
      lit += uEyeC*uFire.y*(1.0 - 0.6*shut)*exp(-r*r*1.1)*0.16*(1.0 - lens);
    }
  }
  // behind her teeth: the throat, lit from the furnace below
  float cut = jaw ? 0.0 : max(jawM*mz, cutM);
  if (cut > 0.004) {
    vec2 m = (h - uMouth.xy)/uMouth.zw; float glow = exp(-dot(m, m)*0.9), fn = vnoise(vec2(h.x*0.02, h.y*0.03 - uTime*2.0));
    vec3 inn = vec3(0.05, 0.02, 0.012)*(0.6 + 0.4*uLook.x) + uHot*glow*(0.04 + 1.15*uFire.z*fl*(0.7 + 0.6*fn))*(1.0 - cold);
    lit = mix(lit, inn, cut);
  }
  lit += a*vec3(1.0, 0.1, 0.05)*uLook.y*0.45*(0.6 + 0.4*sin(uTime*6.3));
  o = vec4(lit*alpha, alpha)*uFire.w;
}`;

const BODY_FS = `
in vec2 vH; out vec4 o;
uniform sampler2D uA, uB, uAux;
uniform float uTime;
uniform vec4 uFire;      // heat (-1..1), flicker, voice, overall alpha
uniform vec4 uDoor;      // the furnace in her picture: x, y, radius of the opening, radius of the ring
uniform vec4 uSpin[3];   // hand-wheels that turn in place: x, y, radius, angle
uniform vec3 uHot;
uniform vec4 uLook;      // the room's light on her, alarm, unused, unused
void main(){
  vec2 h = vH*2048.0;
  vec4 A = texture(uA, vH);
  if (A.a < 0.004) discard;
  vec3 a = A.rgb/max(A.a, 0.001);
  for (int i = 0; i < 3; i++) {
    vec4 s = uSpin[i]; vec2 d = h - s.xy; float r = length(d);
    if (s.z > 0.0 && r < s.z) {
      float k = 1.0 - smoothstep(s.z*0.9, s.z, r), c = cos(s.w), sn = sin(s.w);
      vec2 u2 = (s.xy + vec2(d.x*c - d.y*sn, d.x*sn + d.y*c))/2048.0;
      vec3 rc = texture(uA, u2).rgb, lowR = textureLod(uA, u2, 4.2).rgb, lowS = textureLod(uA, vH, 4.2).rgb;
      a = mix(a, rc/max(lowR, vec3(0.03))*lowS, k);
    }
  }
  a = mix(vec3(lum(a)), a, 0.85)*0.84;      // the same finish as her skull
  float heat = max(uFire.x, 0.0), cold = clamp(-uFire.x, 0.0, 1.0), fl = uFire.y;
  vec3 bs = texture(uB, vH).rgb; vec4 Al = textureLod(uA, vH, 1.6); vec3 al = Al.rgb/max(Al.a, 0.001);
  vec3 ratio = clamp((bs + 0.015)/(al + 0.015), 0.0, 6.0);
  vec3 lit = a*max(vec3(uLook.x) + (ratio - 1.0)*clamp(heat*fl*1.1, 0.0, 1.35), 0.0);
  lit = mix(lit, vec3(lum(lit))*vec3(0.82, 0.92, 1.08), cold*0.5);
  // the fire behind the grate: the painted flames pushed about like rising flame, brighter and whiter as she heats
  float fm = texture(uAux, vH).g;
  if (fm > 0.004) {
    vec2 p = (h - uDoor.xy)/uDoor.z;
    vec2 flow = vec2(vnoise(p*3.1 + vec2(0.0, uTime*2.3)), vnoise(p*2.6 + vec2(7.3, uTime*3.1))) - 0.5;
    vec4 Fa = texture(uA, vH + flow*0.010); vec3 fa = Fa.rgb/max(Fa.a, 0.001), fb = texture(uB, vH + flow*0.016).rgb;
    float rise = fbm(vec2(p.x*2.4, p.y*1.7 + uTime*1.6));
    float tongue = smoothstep(0.2, 0.85, rise + (0.35 - 0.5*p.y)*0.6 + heat*0.5 - 0.3);
    vec3 fire = mix(fa, fb, clamp(heat*1.2, 0.0, 1.0))*(0.26 + 0.5*tongue + 0.62*heat*fl) + uHot*tongue*heat*0.4;
    fire *= mix(vec3(1.0, 0.72, 0.42), vec3(1.0), clamp(heat*1.5 + tongue*0.35, 0.0, 1.0));          // a low fire is red, a high one goes yellow and white
    vec3 coal = vec3(0.17, 0.035, 0.012)*(0.4 + 0.9*vnoise(p*9.0 + uTime*0.4));
    lit = mix(lit, mix(fire, coal, cold), fm);
  }
  lit += a*vec3(1.0, 0.1, 0.05)*uLook.y*0.45*(0.6 + 0.4*sin(uTime*6.3));
  o = vec4(lit*A.a, A.a)*uFire.w;
}`;

/* A side wall: a flat picture standing in space, lit by the room, with hand-wheels that turn in place. */
const WING_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uUVR;       // x, y, w, h of the piece in the picture (w below zero mirrors it)
uniform vec4 uTint;      // rgb, the room's light
uniform vec4 uOpt;       // how much the lamps play on it, how much darker the far end of the wall is, then how far along the wall this piece starts and how far it runs (0 the near edge, 1 the far)
uniform vec2 uPx;        // the picture's size in px
uniform vec4 uSpin[2];   // hand-wheels: x, y, radius (px of the picture), angle
void main(){
  vec2 uv = uUVR.xy + vQ*uUVR.zw, h = uv*uPx;
  vec3 c = texture(uTex, uv).rgb;
  for (int i = 0; i < 2; i++) {
    vec4 s = uSpin[i]; vec2 d = h - s.xy; float r = length(d);
    if (s.z > 0.0 && r < s.z) {
      float k = 1.0 - smoothstep(s.z*0.88, s.z, r), cs = cos(s.w), sn = sin(s.w);
      vec2 u2 = (s.xy + vec2(d.x*cs - d.y*sn, d.x*sn + d.y*cs))/uPx;
      vec3 rc = texture(uTex, u2).rgb, lowR = textureLod(uTex, u2, 4.0).rgb, lowS = textureLod(uTex, uv, 4.0).rgb;
      c = mix(c, rc/max(lowR, vec3(0.03))*lowS, k);
    }
  }
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 d = (uLP[i].xy - vW)/uLP[i].w; glow += uLC[i].rgb/(1.0 + dot(d, d)*3.0); }
  float far = uOpt.z + vQ.x*uOpt.w;
  float shade = (1.0 - uOpt.y*smoothstep(0.35, 1.0, far))*(0.86 + 0.14*smoothstep(0.0, 0.35, vQ.y));
  o = vec4(c*uTint.rgb*(uTint.a*shade + glow*uOpt.x), 1.0);
}`;

/* Spare parts, many to a draw: wheels and gears that turn, needles, rods, tubes, and the light they give. */
const MECH_VS = `
in vec4 aA;      // centre x, y on its plane (px); half width, half height
in vec4 aB;      // corner (-1..1), turn (radians), kind: 0 a piece the room lights, 1 light only, 2 shade only, 3 a piece that glows by itself
in vec4 aC;      // its place on the sheet: x, y, w, h (0..1)
in vec2 aD;      // strength; for a lit piece how much the lamp overhead shows on it, for light its colour (0 tube, 1 eye red, 2 fire), for a piece that glows 1 makes it a lamp's glass
uniform mat4 uM; uniform vec2 uView;
out vec2 vUV; out vec2 vS; out vec2 vW; out vec3 vK;
void main(){
  float cs = cos(aB.z), sn = sin(aB.z); vec2 c = aB.xy*aA.zw, off = vec2(c.x*cs - c.y*sn, c.x*sn + c.y*cs);
  vUV = aC.xy + (aB.xy*0.5 + 0.5)*aC.zw; vS = off/max(aA.z, aA.w); vK = vec3(aB.w, aD);
  vec4 p = uM*vec4(aA.xy + off, 0.0, 1.0); vW = p.xy/p.w;
  gl_Position = vec4(p.x/uView.x*2.0 - p.w, p.w - p.y/uView.y*2.0, 0.0, p.w);
}`;
const MECH_FS = `
in vec2 vUV; in vec2 vS; in vec2 vW; in vec3 vK; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uLook;      // the room's light, alarm, unused, unused
void main(){
  vec4 t = texture(uTex, vUV);
  if (vK.x > 0.5 && vK.x < 1.5) { vec3 tint = vK.z < 0.5 ? vec3(1.0, 0.62, 0.25) : vK.z < 1.5 ? vec3(1.0, 0.16, 0.06) : vec3(1.0, 0.44, 0.12); o = vec4(t.rgb*tint*vK.y, 0.0); return; }
  if (t.a < 0.004) discard;
  if (vK.x > 1.5 && vK.x < 2.5) { o = vec4(0.0, 0.0, 0.0, t.a*vK.y); return; }
  if (vK.x > 2.5) {
    if (vK.z < 0.5) { o = t*vK.y; return; }
    // a lamp's glass: what is bright in its picture glows amber, the rest is dark glass; its brass foot is left to the room's light
    float l = dot(t.rgb/max(t.a, 0.001), vec3(0.3, 0.55, 0.15)), bulb = 1.0 - smoothstep(0.46, 0.54, vS.y);
    o = vec4(t.a*mix(vec3(0.07, 0.048, 0.03), vec3(1.7, 0.98, 0.40), pow(l, 5.5)), t.a)*vK.y*bulb; return;
  }
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 d = (uLP[i].xy - vW)/uLP[i].w; glow += uLC[i].rgb/(1.0 + dot(d, d)*3.0); }
  vec3 c = t.rgb*(uLook.x*(1.0 - vK.z*0.32*vS.y) + glow*0.34) + t.rgb*vec3(1.0, 0.1, 0.05)*uLook.y*0.4;
  o = vec4(c, t.a)*vK.y;
}`;

/* ---- many pieces in one draw ---- */
const CORN = [-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1], ATTRS = [["aA", 4], ["aB", 4], ["aC", 4], ["aD", 2]];
const batch = (max) => ({ a: new Float32Array(max * 84), n: 0 });
function put(b, x, y, hw, hh, turn, kind, uv, k = 1, e = 0) {
  if ((b.n + 1) * 84 > b.a.length || !(k > 0.003)) return;      // nothing faint, and nothing that is not a number
  const a = b.a; let o = b.n * 84;
  for (let i = 0; i < 12; i += 2) { a[o++] = x; a[o++] = y; a[o++] = hw; a[o++] = hh; a[o++] = CORN[i]; a[o++] = CORN[i + 1]; a[o++] = turn; a[o++] = kind; a[o++] = uv[0]; a[o++] = uv[1]; a[o++] = uv[2]; a[o++] = uv[3]; a[o++] = k; a[o++] = e; }
  b.n++;
}
/* a gauge's pointer: its pivot at (x, y), `len` from pivot to tip. v 0..1 sweeps three quarters of a turn, from lower left over the top */
function needle(b, x, y, len, v, k = 1) {
  const a = (135 + 270 * clamp(v, -0.03, 1.03)) * RAD, T = len / 0.78, c = 0.28 * T;
  put(b, x + Math.cos(a) * c, y + Math.sin(a) * c, T / 2, Math.max(1.3, T * 0.062), a, 0, AT.needle, k, 0);
}
/* the angle of a gear that is in mesh with another: psi is the direction from the driver to it */
const mesh = (psi, aDriver, nDriver, n) => psi + Math.PI - Math.PI / n + (psi - aDriver) * nDriver / n;

const SPEED = { idle: 1, open: 0.85, listening: 0, thinking: 3.3, speaking: 1.7, error: 0 };
const ROOM = { idle: 1, open: 1.03, listening: 0.4, thinking: 1.12, speaking: 0.8, error: 0.34 };
const GRADE = { exposure: 1.0, contrast: 1.06, saturation: 0.97, bloom: 0.78, vignette: 0.44, vignetteReach: 0.38, grain: 0.04, lift: [0.012, 0.009, 0.007], gain: [1.0, 0.995, 0.975] };

const brass = { metal: "brass", rough: 0.56, wear: 0.75, patina: 0.8, mat: "brass", matScale: 300, matGain: 1.5, matMix: 0.9 };
const glass = (opacity, sheen = 1.2) => ({ kind: "glass", color: [0.15, 0.11, 0.08], opacity, sheen });

export default {
  id: "engine",
  assets: 1,          // raise when a picture of this place changes, so browsers fetch it again
  name: "The Engine Room",
  heroRect,
  face: [640 / HERO, 108 / HV, 760 / HERO, 1188 / HV],          // her face inside her figure: what must stay in view and uncovered
  textures: {
    wall: { src: "wall.webp", phone: "wall-phone.webp", mips: true },
    wing: { src: "wing.webp", phone: "wing-phone.webp", mips: true },
    skull: { src: "skull.webp", phone: "skull-phone.webp", premul: true, mips: true },
    body: { src: "body.webp", phone: "body-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
    parts: { src: "parts.webp", phone: "parts-phone.webp", premul: true, mips: true },
    brass: { src: "brass.webp", phone: "brass-phone.webp", repeat: true, mips: true },
  },
  shaders: (G) => ({
    skull: { vs: G.HEAD + RELIEF_VS, fs: G.HEAD + G.NOISE + SKULL_FS },
    body: { vs: G.HEAD + RELIEF_VS, fs: G.HEAD + G.NOISE + BODY_FS },
    wing: { vs: G.SPRITE_VS, fs: G.HEAD + G.LIGHTS + WING_FS },
    mech: { vs: G.HEAD + MECH_VS, fs: G.HEAD + G.LIGHTS + MECH_FS },
  }),
  ambient: [0.105, 0.09, 0.07],
  sky: [0.60, 0.53, 0.42],
  camera: { x: 30, y: 18, glass: 1 },
  grade: GRADE,
  stateLook: false,   // this room lights its states itself (update() below)
  // thinking is steam and lamplight, speaking is firelight: so the fire is kept lower while she thinks than while she speaks
  moods: { thinking: { heat: 0.46, eye: 0.3, work: 0.75 }, speaking: { heat: 0.78 }, listening: { heat: 0.12 } },

  /* Furniture, in the room's own brass (mat). frame, bevel and bead are in CSS px; the page reads --stage-<name>-frame for its padding. */
  skins: {
    console: { ...brass, rough: 0.62, wear: 0.85, radius: 3, frame: 14, bevel: 6, bead: 3, rivet: { pitch: 58, r: 3.8, inset: 7, kind: 1 }, fill: { kind: "plate", color: [1.0, 0.98, 0.95], scale: 264, extra: 1 }, shadow: { y: -12, blur: 44, a: 0.8 } },
    window: { ...brass, radius: 12, frame: 22, bevel: 7, bead: 5, rivet: { pitch: 50, r: 3.4, inset: 11.5, kind: 1 }, gusset: { len: 52, bolt: 4.6 }, fill: glass(0.92, 1), shadow: { y: 6, blur: 16, a: 0.5 } },
    reading: { ...brass, radius: 9, frame: 14, bevel: 5, bead: 3.6, rivet: { pitch: 42, r: 2.6, inset: 7.4, kind: 1 }, gusset: { len: 30, bolt: 3.2 }, fill: { kind: "glass", color: [0.17, 0.118, 0.074], opacity: 0.72, sheen: 1.9 }, shadow: { y: 8, blur: 22, a: 0.7 } },
    drawer: { ...brass, radius: 11, frame: 18, bevel: 6, bead: 4.5, rivet: { pitch: 50, r: 3, inset: 10, kind: 1 }, gusset: { len: 44, bolt: 4.2 }, fill: { kind: "glass", color: [0.13, 0.095, 0.066], opacity: 0.972, sheen: 0.8 }, shadow: { y: 16, blur: 44, a: 0.8 } },
    key: { ...brass, radius: 6, frame: 6, bevel: 3.4, bead: 1.6, fill: { kind: "plate", color: [0.30, 0.29, 0.28], extra: 1 }, press: true },
    // the readings in a short computer window: a thinner frame, so three lines of words still fit (the stylesheet's --rf follows)
    "reading-m": { ...brass, radius: 8, frame: 10, bevel: 4.2, bead: 2.8, rivet: { pitch: 38, r: 2.2, inset: 5.4, kind: 1 }, gusset: { len: 24, bolt: 2.6 }, fill: { kind: "glass", color: [0.17, 0.118, 0.074], opacity: 0.72, sheen: 1.9 }, shadow: { y: 7, blur: 18, a: 0.7 } },
    // a key that stands in the console (a computer's wide window): a dark module that carries a tube and a lever
    module: { ...brass, rough: 0.6, radius: 7, frame: 5, bevel: 3, bead: 1.4, fill: { kind: "plate", color: [0.21, 0.20, 0.19], extra: 1 }, press: true },
    chip: { ...brass, rough: 0.46, radius: 6, frame: 4.4, bevel: 3, bead: 1.3, fill: { kind: "enamel", color: [0.09, 0.066, 0.048] }, press: true },
    go: { metal: "copper", rough: 0.42, wear: 0.85, patina: 0.35, radius: 8, frame: 6, bevel: 3.6, bead: 1.8, fill: { kind: "enamel", color: [0.60, 0.16, 0.05] }, press: true },
    bezel: { ...brass, wear: 0.8, patina: 0.9, radius: 0, frame: 9, bevel: 4, bead: 2.2, rivet: { pitch: 96, r: 2.4, inset: 4.6, kind: 1 }, fill: { kind: "none" } },
    dial: { ...brass, rough: 0.4, wear: 0.9, patina: 0.5, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", color: [0.90, 0.84, 0.68] }, shadow: { y: 6, blur: 16, a: 0.7 } },
    clock: { ...brass, rough: 0.4, wear: 0.9, patina: 0.5, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", clock: true, color: [0.90, 0.84, 0.68] }, shadow: { y: 6, blur: 16, a: 0.7 } },
    plate: { ...brass, rough: 0.42, wear: 0.9, patina: 0.4, radius: 4, frame: 4.5, bevel: 2.8, bead: 1.2, fill: { kind: "enamel", color: [0.07, 0.048, 0.034] }, shadow: { y: 3, blur: 8, a: 0.65 } },
    // thinner furniture for a phone
    "window-s": { ...brass, radius: 9, frame: 12, bevel: 4.4, bead: 3, rivet: { pitch: 40, r: 2.2, inset: 6.4, kind: 1 }, fill: glass(0.92, 1), shadow: { y: 8, blur: 22, a: 0.75 } },
    "reading-s": { ...brass, radius: 7, frame: 8, bevel: 3.4, bead: 2, fill: glass(0.9, 1), shadow: { y: 5, blur: 14, a: 0.7 } },
    "drawer-s": { ...brass, radius: 9, frame: 11, bevel: 4, bead: 2.6, rivet: { pitch: 40, r: 2.1, inset: 6, kind: 1 }, fill: { kind: "glass", color: [0.14, 0.10, 0.07], opacity: 0.965, sheen: 0.8 }, shadow: { y: 10, blur: 30, a: 0.8 } },
  },

  /* Where the page's boxes and columns stand in a wide window, by the sums of the stylesheet (93-place-engine.jsx): only for the
     still picture of the room (scripts/stage/stills.py), which has no page to measure. */
  stillLayout(w, h) {
    const cl = (a, x, b) => Math.min(b, Math.max(a, x)), m = 18, rest = cl(206, 0.26 * h, 300), winW = Math.min(1000, 0.56 * w), col = (w - winW) / 2 - 2 * m;
    const top = Math.min(Math.min(col * 0.958, 253) - 0.04 * h + 6, 0.21 * h), floor = m + rest + 6, now = cl(96, 0.135 * h, 150), dial = Math.min(col / 2 - 8, cl(92, 0.15 * h, 170)), gap = cl(10, 0.018 * h, 16);
    const P = (id, skin, x, y, pw, ph) => ({ id, skin, x, y, w: pw, h: ph }), rx = w - m - col;
    return { view: [w, h], boxes: { ember: [w / 2 - winW / 2, 8, winW, h - 8 - (m + rest + 4)] },
      parts: [P("console", "console", -40, h - floor, w + 80, floor + 40), P("read-next", "reading", m, top, col, 120), P("read-now", "reading", rx, top, col, now),
        P("dial-fire", "dial", rx + col / 4 - dial / 2, top + now + gap, dial, dial), P("dial-clock", "clock", rx + col * 0.75 - dial / 2, top + now + gap, dial, dial)] };
  },

  /* The side walls stand at an angle, and so does everything the page hangs on them. */
  arrange(parts, boxes, view) {
    for (const p of parts) { if (p.skin === "key" && p.h > p.w * 1.6) p.skin = "module"; if (p.skin === "reading" && view.h <= 800) p.skin = "reading-m"; }
    const deg = TILT[view.shape]; if (!deg) return;
    for (const p of parts) {
      if (!/^(read-|dial-)/.test(p.id)) continue;
      const left = p.x + p.w / 2 < view.w / 2;
      p.tilt = left ? deg : -deg; p.tiltAt = left ? 0 : view.w;
    }
  },

  lights(f) {
    const box = f.box("ember"); if (!box) return [];
    const st = this.st, r = heroRect(box, f.view.shape, f.view), s = r[2] / HERO, d = lower(DOOR[0], DOOR[1]);
    const heat = Math.max(0, f.ch.heat), cold = clamp(-f.ch.heat), room = st ? st.room.x : 1, fl = st ? st.flick : 1, steam = st ? st.steam : 0;
    return [
      { x: r[0] + d[0] * s, y: r[1] + d[1] * s, z: r[2] * 0.2, reach: r[2] * (0.6 + 0.6 * heat), color: [1, 0.52, 0.18], power: (0.1 + 2.5 * heat ** 1.5) * fl * (1 - cold) },
      { x: r[0] + 1021 * s, y: r[1] + 658 * s, z: r[2] * 0.22, reach: r[2] * 0.55, color: [1, 0.14, 0.05], power: 0.04 + 1.1 * Math.max(0, f.ch.eye) ** 2 },
      { x: f.view.w * 0.5, y: -f.view.h * 0.25, z: 520, reach: f.view.w * 1.1, color: [0.80 + 0.06 * steam, 0.75 + 0.1 * steam, 0.66 + 0.16 * steam], power: (1.0 + 0.3 * steam) * room },
      { x: f.view.w * 0.5, y: f.view.h * 1.15, z: 300, reach: f.view.w * 0.6, color: [1, 0.1, 0.04], power: f.ch.alarm * (0.55 + 0.45 * Math.sin(f.t * 6.3)) },
    ];
  },

  build(f) {
    const st = this.st, V = f.view, shape = V.shape, box = f.box("ember"), phone = f.tier === "phone";
    const room = st.room.x, heat = Math.max(0, f.ch.heat), fl = st.flick, look = [room, f.ch.alarm, fl, 0];
    const lit = { uLP: f.lights.p, uLC: f.lights.c, uAmb: f.lights.amb, uSky: f.lights.sky };
    if (!box) { f.plate({ tex: "wall", size: [1, 1], gain: 0.7 * room, clear: true }).layer = "plate"; return; }
    const r0 = heroRect(box, shape, V), s = r0[2] / HERO, sh = f.shift(0.55), shW = f.shift(0.3);
    const r = [r0[0] + sh[0], r0[1] + sh[1], r0[2], r0[3]];
    const fig = (x, y) => [r[0] + x * s, r[1] + y * s];
    const door = fig(...lower(DOOR[0], DOOR[1]));
    const deg = TILT[shape], col = deg ? f.part("read-next") : null;

    // ---- the far wall: dark iron and copper pipes. At her own scale, and never narrower than the bay between the
    // side walls (or the screen, where there are none): when she is small, the wall and what hangs on it are nearer.
    const bay = col ? V.w - 2 * (col.x + col.w) : shape === "tall" ? V.w : box.w;
    const side = Math.max(HERO * 1.12 * s, bay * 1.02), kw = side / (HERO * 1.12 * s), cxw = r0[0] + CHIN[0] * s, wx = cxw - side / 2, wy = Math.min(0, r0[1] - 60 * s);
    const onWall = (x, y) => [cxw + (x - CHIN[0]) * s * kw + shW[0], wy + (r0[1] + y * s - wy) * kw + shW[1]];
    st.wall = [wy, kw];
    f.plate({ tex: "wall", size: [1, 1], rect: [wx, wy, side, side], focus: [0.5, 0.45], depth: 0.3, zoom: 1.05, gain: 0.68 * room, tint: [0.84, 0.97, 1.14], light: 0.34, clear: true,
      fog: { amount: 0.07 + 0.05 * heat + 0.3 * st.steam, scale: 1.2, drift: 0.02 + 0.03 * st.steam, lift: 0.9, color: [0.16 + 0.1 * st.steam, 0.12 + 0.1 * st.steam, 0.09 + 0.1 * st.steam] },
      haze: { x: door[0], y: door[1] - 150 * s, r: 330 * s, k: 0.003 * (0.4 + heat) } }).layer = "plate";

    // ---- on the far wall: two pairs of gears in mesh behind her head, and the valve wheels beside her jaw
    const B = st.back; B.n = 0;
    const mod = 5.4, R = (n) => mod * (n + 2) / 2 * s * kw, gear = (name, x, y, a) => { const p = onWall(x, y); put(B, p[0], p[1], R(TEETH[name]), R(TEETH[name]), a, 0, AT[name], 1, 1); };
    const aP1 = st.phi * 0.5, psi1 = 118 * RAD, d1 = mod * 32;
    gear("gearL", 606 + Math.cos(psi1) * d1, 177 + Math.sin(psi1) * d1, mesh(psi1, aP1, 16, 48)); gear("pinion", 606, 177, aP1);
    const aP2 = -st.phi * 0.5 + 0.3, psi2 = 62 * RAD, d2 = mod * 28;
    gear("gearM", 1424 + Math.cos(psi2) * d2, 201 + Math.sin(psi2) * d2, mesh(psi2, aP2, 16, 40)); gear("pinion", 1424, 201, aP2);
    for (const [x, dir] of [[452, 1], [1592, -1]]) { const p = onWall(x, 962); put(B, p[0], p[1], 106 * s * kw, 106 * s * kw, dir * st.valve, 0, AT.valve, 1, 1); }
    f.push({ prog: "mech", layer: "plate", target: "scene", mesh: { dyn: B.a.subarray(0, B.n * 84), attrs: ATTRS, count: B.n * 6 }, blend: "premul", tex: { uTex: "parts" }, u: { uM: IDENT, uView: [V.w, V.h], uLook: [room * 0.92, f.ch.alarm, 0, 0], ...lit } });

    // ---- her ear housings and the pipes that run up the wall
    const camRot = [f.cam.x * 0.035, f.cam.y * 0.024, 0], geoB = [260, 2600, 0, 0], pvB = [CHIN[0], 1100, 0];
    const bodyU = { uBox: [r[0], r[1], s, 0], uView: [V.w, V.h], uRot: camRot, uGeo: geoB, uJaw: [0, 0, 0, 0], uPivot: pvB, uTime: f.t, uFire: [f.ch.heat, fl, f.ch.voice, 1], uDoor: DOOR, uHot: [1, 0.55, 0.16], uLook: look };
    const bodyT = { uA: "body", uB: "blaze", uAux: "aux" };
    f.push({ prog: "body", layer: "hero", target: "scene", mesh: { grid: phone ? [40, 20] : [64, 32] }, blend: "premul", tex: bodyT, u: { ...bodyU, uCrop: [0, 0, HERO, SPLIT], uXf: [1, 0, 0, 0], uSpin: new Array(12).fill(0) } });

    // ---- the side walls
    if (deg && col) this.wings(f, st, col, deg, lit, room);

    // ---- her chest: the furnace, the boiler columns, their wheels turning
    const xf = [BODY_K, CHIN[0] * (1 - BODY_K), CHIN[1] - BODY_UP - CHIN[1] * BODY_K, 0];
    const spin = []; CHEST_WHEELS.forEach(([x, y, rad], i) => spin.push(x, y, rad, st.wheels[i]));
    f.push({ prog: "body", layer: "hero", target: "scene", mesh: { grid: phone ? [56, 30] : [96, 50] }, blend: "premul", tex: bodyT, u: { ...bodyU, uCrop: [0, SPLIT, HERO, HERO - SPLIT], uXf: xf, uSpin: spin } });
    // the pointers of her two gauges, and the furnace's glow on the air in front of it
    const C = st.chest; C.n = 0;
    const cy = Math.cos(camRot[0]), sy = Math.sin(camRot[0]), cx = Math.cos(camRot[1]), sx = Math.sin(camRot[1]);
    const onChest = (x, y, d) => { let q = [x - pvB[0], y - pvB[1], (d - pvB[2]) * geoB[0]]; q = [q[0] * cy + q[2] * sy, q[1], -q[0] * sy + q[2] * cy]; q = [q[0], q[1] * cx - q[2] * sx, q[1] * sx + q[2] * cx];
      const w = (geoB[1] - q[2]) / geoB[1]; return fig(xf[1] + (pvB[0] + q[0] / w) * xf[0], xf[2] + (pvB[1] + q[1] / w) * xf[0]); };
    CHEST_GAUGES.forEach(([x, y, d], i) => { const p = onChest(x, y, d + 0.04); needle(C, p[0], p[1], 56 * BODY_K * s, st.needles[i].x); });
    const glow = (0.10 + 0.5 * heat) * fl * (1 - clamp(-f.ch.heat));
    put(C, door[0], door[1], DOOR[3] * BODY_K * s * 1.7, DOOR[3] * BODY_K * s * 1.7, 0, 1, AT.glow, glow, 2);
    f.push({ prog: "mech", layer: "hero", target: "scene", mesh: { dyn: C.a.subarray(0, C.n * 84), attrs: ATTRS, count: C.n * 6 }, blend: "premul", tex: { uTex: "parts" }, u: { uM: IDENT, uView: [V.w, V.h], uLook: look, ...lit } });

    // ---- her skull, then her jaw
    const rot = [f.pose.yaw.x, f.pose.pitch.x, f.pose.roll.x], eye = clamp(f.ch.eye, 0, 1.3);
    const skullU = { uCrop: SK, uXf: [1, 0, 0, 0], uBox: [r[0], r[1], s, 0], uView: [V.w, V.h], uRot: rot, uGeo: [430, 2500, 0, 0], uPivot: [CHIN[0], 720, 0.35], uTime: f.t,
      uFire: [f.ch.heat, eye, f.ch.mouth, 1], uEye: [EYES[0][0], EYES[0][1], LENS, SOCKET, EYES[1][0], EYES[1][1], LENS, SOCKET], uMouth: MOUTH, uGaze: [f.pose.gx.x, f.pose.gy.x, f.pose.blink],
      uHot: [1, 0.55, 0.16], uEyeC: [1, 0.2, 0.07], uSpin: [GEAR[0], GEAR[1], GEAR[2], st.fore], uLook: look, uCool: [-0.4 - f.cam.x * 0.5, -0.6, 0.30 * room, 0] };
    const skullT = { uA: "skull", uB: "blaze", uAux: "aux" }, grid = phone ? [96, 116] : [150, 180];
    f.push({ prog: "skull", layer: "hero", target: "scene", mesh: { grid }, blend: "premul", depth: 2, tex: skullT, u: { ...skullU, uJaw: [JAW.y, JAW.depth, 0, 0] } });
    f.push({ prog: "skull", layer: "hero", target: "scene", mesh: { grid }, blend: "premul", depth: 2, tex: skullT, u: { ...skullU, uJaw: [JAW.y, JAW.depth, JAW.open * f.ch.jaw, 1] } });
  },

  /* The two side walls: the wall's picture cut after the instruments that fit the page's column, its far pipe set
     against the cut, and on it the pointers of its gauges. The right wall is the left one mirrored, and carries the
     little engine. Between a wall and her the far wall shows, as on the plate. */
  wings(f, st, col, deg, lit, room) {
    // the row of instruments fits the column: all five on a broad column, the first three on a narrower one, never bigger than 0.44 of the picture
    const V = f.view, five = col.w >= 420, ws = Math.min(col.w / (five ? 966 : 600), 0.44), rowC = five ? 647 : 454.5, cut = five ? WG_PIPE : 737;
    const x0 = col.x + col.w / 2 - rowC * ws;                       // page x of the picture's left edge, on the left wall
    const from = Math.max(0, (-6 - x0) / ws), xCut = x0 + cut * ws, pipeW = (WING[0] - WG_PIPE) * ws, wingW = xCut + pipeW;
    const farK = wingW * Math.sin(deg * RAD) / 1500, need = -(V.h / 2) * farK - 4;      // how far above the view the wall must start so its far corner still reaches the top
    const y0 = Math.min(col.y - 10 - WG_FOOT * ws, need), hgt = Math.min(WING[1] * ws, V.h - y0 + 40 + V.h * farK);
    const cons = f.part("console"), floor = cons ? cons.y : V.h;
    for (const left of [true, false]) {
      const M = wallPlane(V, f.glass, left ? 0 : V.w, left ? deg : -deg), X = (x) => (left ? x : V.w - x), ww = left ? st.wheelL : st.wheelR;
      const base = { uView: [V.w, V.h], uTint: [0.76, 0.84, 0.98, room], uPx: WING, ...lit };
      const piece = (px, pw, a0, a1, spin) => f.push({ prog: "wing", layer: "plate", target: "scene", mesh: "quad", blend: "none", tex: { uTex: "wing" },
        u: { ...base, uM: mul(M, move(left ? px : V.w - px - pw, y0)), uSize: [pw, hgt], uSpin: spin, uOpt: left ? [0.3, 0.5, px / wingW, pw / wingW] : [0.3, 0.5, (px + pw) / wingW, -pw / wingW],
          uUVR: left ? [a0 / WING[0], 0, (a1 - a0) / WING[0], hgt / ws / WING[1]] : [a1 / WING[0], 0, (a0 - a1) / WING[0], hgt / ws / WING[1]] } });
      piece(x0 + from * ws, xCut - (x0 + from * ws), from, cut, [WG_WHEELS[0], WG_ROW, 76, ww[0], WG_WHEELS[1], WG_ROW - 2, 76, ww[1]]);
      piece(xCut, pipeW, WG_PIPE, WING[0], new Array(8).fill(0));
      // on the wall: pointers, a valve wheel on the far pipe, and on the right the engine
      const B = left ? st.wingL : st.wingR; B.n = 0;
      const gy = y0 + WG_ROW * ws, nd = left ? st.needles.slice(2, 5) : st.needles.slice(5, 8);
      WG_GAUGES.forEach((gx, i) => { if (gx < cut - 80) needle(B, X(x0 + gx * ws), gy, 54 * ws, nd[i].x); });
      const vy = lerp(col.y, floor, 0.46), vr = Math.min(34 * ws / 0.34, pipeW * 0.62);
      put(B, X(xCut + pipeW * 0.5), vy, vr, vr, (left ? 1 : -1) * st.valve * 1.7 + 0.6, 0, AT.wheel6, 1, 1);
      if (!left) {
        const fire = f.part("dial-fire"), clock = f.part("dial-clock"), now = f.part("read-now");
        if (now) { const top = Math.max(now.y + now.h, fire ? fire.y + fire.h : 0, clock ? clock.y + clock.h : 0) + 8, bottom = floor - 10; if (bottom - top > 44) this.engine(B, st, now.x, top, now.w, bottom - top); }
      }
      f.push({ prog: "mech", layer: "plate", target: "scene", mesh: { dyn: B.a.subarray(0, B.n * 84), attrs: ATTRS, count: B.n * 6 }, blend: "premul", tex: { uTex: "parts" }, u: { uM: M, uView: [V.w, V.h], uLook: [room, f.ch.alarm, 0, 0], ...lit } });
    }
  },

  /* A small horizontal engine in a rectangle of the right wall: a cylinder, a crosshead on its rod, a connecting rod
     to the crank of a flywheel. The geometry is a real slider and crank, so it runs true at any speed. */
  engine(B, st, x, y, w, h) {
    const R = Math.min(h * 0.5 - 2, w * 0.19, 78), fx = x + w - R - 3, fy = y + h * 0.5, c = R * 0.5, L = R * 1.55, hw = R * 0.27;
    const px = fx + c * Math.cos(st.phi), py = fy + c * Math.sin(st.phi), cxh = px - Math.sqrt(L * L - (py - fy) ** 2);
    const cylR = fx - c - L - hw - 4, cw = Math.max(20, Math.min(w * 0.38, R * 2.2, cylR - x + 6)), ch = cw * 117 / 280;
    put(B, (cylR - 4 + cxh) / 2, fy, (cxh - cylR) / 2 + 6, Math.max(1.6, R * 0.055), 0, 0, AT.bar, 1, 0.6);
    put(B, cylR - cw / 2, fy, cw / 2, ch / 2, 0, 0, AT.cyl, 1, 0.3);
    put(B, fx, fy, R, R, st.phi, 0, AT.fly, 1, 1);
    put(B, cxh, fy, hw, hw * 88 / 84, 0, 0, AT.cross, 1, 0.3);
    const T = L / 0.818, a = Math.atan2(fy - py, cxh - px), k = (0.5 - 0.096) * T;
    put(B, px + Math.cos(a) * k, py + Math.sin(a) * k, T / 2, T / 2 * 65 / 320, a, 0, AT.rod, 1, 0.5);
    put(B, fx, fy, R * 0.16, R * 0.16, st.phi, 0, AT.nut, 1, 1);
  },

  /* On the page's keys: a glass tube that glows when the key has something to tell, and a lever that is thrown while its drawer is open. */
  front(f) {
    const st = this.st, V = f.view, B = st.keys; B.n = 0;
    const ids = f.partIds ? f.partIds() : [], work = f.ch.work, room = st.room.x;
    let i = 0;
    for (const id of ids) {
      if (id.slice(0, 4) !== "key-") continue;
      const p = f.part(id); i++;
      if (!p || p.show < 0.02) continue;
      const flick = f.reduced ? 1 : 0.9 + 0.1 * noise1(f.t * 9, i) * (0.5 + 0.5 * noise1(f.t * 23, i + 9));
      const chase = f.reduced ? 0 : work * Math.max(0, Math.sin(f.t * 5.2 - i * 0.85)) ** 6;
      const lamp = clamp(p.lamp, 0, 1.2);      // the lamp's spring swings a little past its ends: below nothing there is no power of it
      const glowing = clamp((0.62 + 0.9 * lamp ** 0.7 + 0.5 * chase) * flick * (0.45 + 0.55 * Math.min(1, room + 0.25)) * (1 - 0.8 * clamp(f.ch.alarm)), 0, 1.3) * p.show;
      const on = clamp((lamp - 0.6) / 0.3);
      if (p.h > p.w * 1.6) {
        // A key that stands: a module of the console. Its tube stands on top and reaches over the console's edge; a key
        // with something behind it shows its figure in the tube (the page writes the figure, the glass here stays dark for
        // it), any other glows by its filament. Under the tube its lever, thrown while its drawer is open.
        if (p.lit < 0.99) st.fig[id] = p.lit > 0.05;
        const fig = st.fig[id], k = p.w, H = p.h, th = Math.min(0.39 * H, 1.75 * k), tw = th * 100 / 178, cx = p.x + k / 2, dy = p.press * 2, ty = p.y + 0.27 * H - th / 2 + dy;
        put(B, cx, ty, tw / 2, th / 2, 0, 0, AT.tubeDark, p.show, 0);
        put(B, cx, ty, tw / 2, th / 2, 0, 3, AT.tubeDark, p.show, 1);                                       // dark amber glass
        if (fig) put(B, cx, ty - th * 0.085, tw * 0.42, th * 0.30, 0, 2, AT.glow, 0.6 * p.show, 0);         // and darker still behind its figure
        else put(B, cx, ty, tw / 2, th / 2, 0, 3, AT.tubeLit, Math.min(1, glowing), 1);                     // its filament alight
        put(B, cx, ty - th * 0.08, th * 0.92, th * 0.92, 0, 1, AT.glow, glowing * (fig ? 0.22 : 0.46), 0);
        const lh = Math.min(0.26 * H, 1.05 * k), lw = lh * 90 / 108, ly = p.y + 0.585 * H + dy;
        put(B, cx, ly, lw / 2, lh / 2, 0, 0, AT.leverUp, p.show * (1 - on), 0); put(B, cx, ly, lw / 2, lh / 2, 0, 0, AT.leverDown, p.show * on, 0);
        const nr = clamp(k * 0.065, 2.4, 4.6); for (const sx of [-1, 1]) put(B, cx + sx * (k / 2 - nr - 6), p.y + 0.405 * H + dy, nr, nr, i * 1.7 * sx, 0, AT.nut, p.show, 0);
        continue;
      }
      const long = p.w > 150, th = Math.min(p.h - 6, 46, long ? 99 : p.w * 0.42), tw = th * 100 / 178, tx = p.x + (long ? 9 : 5) + tw / 2, ty = p.y + p.h / 2 - 1 + p.press * 1.5;
      const dim = clamp((0.34 + 1.3 * lamp ** 0.7 + 0.5 * chase) * glowing / (0.62 + 0.9 * lamp ** 0.7 + 0.5 * chase), 0, 1.25);      // a small plate's tube says more by how bright it is
      put(B, tx, ty, tw / 2, th / 2, 0, 0, AT.tubeDark, p.show, 0);
      put(B, tx, ty, tw / 2, th / 2, 0, 3, AT.tubeDark, p.show, 1);
      put(B, tx, ty, tw / 2, th / 2, 0, 3, AT.tubeLit, Math.min(1, dim), 1);
      put(B, tx, ty - th * 0.08, th * 1.1, th * 1.1, 0, 1, AT.glow, dim * 0.42, 0);
      if (long) { const lh = Math.min(p.h - 4, 44), lw = lh * 90 / 108; put(B, p.x + p.w - 7 - lw / 2, ty, lw / 2, lh / 2, 0, 0, AT.leverUp, p.show * (1 - on), 0); put(B, p.x + p.w - 7 - lw / 2, ty, lw / 2, lh / 2, 0, 0, AT.leverDown, p.show * on, 0); }
    }
    if (!B.n) return;
    f.push({ prog: "mech", target: "scene", mesh: { dyn: B.a.subarray(0, B.n * 84), attrs: ATTRS, count: B.n * 6 }, blend: "premul", tex: { uTex: "parts" },
      u: { uM: move(f.glass[0], f.glass[1]), uView: [V.w, V.h], uLook: [0.55 + 0.45 * room, f.ch.alarm, 0, 0], uLP: f.lights.p, uLC: f.lights.c, uAmb: f.lights.amb, uSky: f.lights.sky } });
  },

  setup(core) {
    const sp = (x = 0) => ({ x, v: 0 }), scene = core.scene;
    const st = scene.st = { phi: 0, speed: 1, valve: 0, fore: 0, foreT: 0, flick: 1, steam: 0, room: sp(1), wheels: [0, 0, 0], wheelL: [0, 0], wheelR: [0, 0], needles: Array.from({ length: 8 }, () => sp(0.3)),
      wall: [0, 1], back: batch(8), chest: batch(4), wingL: batch(8), wingR: batch(16), keys: batch(84), fig: {} };
    scene.grade = { ...GRADE, lift: GRADE.lift.slice(), gain: GRADE.gain.slice() };
    scene.ambient = scene.ambient.slice(); scene.sky = scene.sky.slice();
    const R = () => { const b = core.box("ember"); return b ? heroRect(b, core.view.shape, core.view) : null; };
    const at = (r, x, y) => { const s = r[2] / HERO; return [r[0] + x * s, r[1] + y * s]; };
    // sparks thrown out through the grate; more when she works or speaks
    core.emitter({ kind: 0, max: 80, layer: "mid", depth: 0.75, streak: 0.016, fadeIn: 0.02, fadeOut: 0.5, warm: 40,
      rate: (f) => (R() ? 1.5 + 22 * Math.max(0, f.ch.heat - 0.25) + 22 * f.ch.voice : 0),
      spawn(f) { const r = R(), p = at(r, ...lower(DOOR[0] + (f.random() - 0.5) * 300, DOOR[1] + (f.random() - 0.4) * 160)), a = -Math.PI / 2 + (f.random() - 0.5) * 1.7, v = r[2] * (0.16 + 0.34 * f.random());
        return { x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, gy: r[2] * 0.2, drag: 0.9, life: 0.6 + f.random() * 1.0, size: (1.0 + f.random() * 1.5) * f.k + 0.6, color: [1, 0.5 + 0.3 * f.random(), 0.15], a: 0.9 }; } });
    // steam from the joints at her shoulders: a wisp at rest, rolling when she thinks, a burst when something fails
    core.emitter({ kind: 1, max: 70, layer: "mid", depth: 0.85, fadeIn: 0.2, fadeOut: 0.35, warm: 80,
      rate: (f) => (R() ? 3 + 20 * f.ch.work + 15 * f.ch.alarm : 0),
      spawn(f) { const r = R(), side = f.random() < 0.5 ? -1 : 1, p = at(r, ...lower(CHIN[0] + side * (455 + 60 * f.random()), 1200 + 50 * f.random()));
        return { x: p[0], y: p[1], vx: side * (8 + 22 * f.random()), vy: -(18 + 30 * f.random()), drag: 0.25, life: 3.0 + 2.6 * f.random(), size: r[2] * (0.04 + 0.035 * f.random()), grow: r[2] * (0.045 + 0.03 * f.ch.work), spin: (f.random() - 0.5) * 0.5, turn: f.random() * 6, color: [0.66, 0.60, 0.53], a: 0.24 + 0.1 * f.random() - 0.11 * f.ch.work, seed: f.random() }; } });
    // a jet from each valve beside her jaw while she works
    core.emitter({ kind: 1, max: 40, layer: "mid", depth: 0.6, fadeIn: 0.1, fadeOut: 0.3, warm: 0,
      rate: (f) => (R() ? 30 * Math.max(0, f.ch.work - 0.2) + 10 * f.ch.alarm : 0),
      spawn(f) { const r = R(), side = f.random() < 0.5 ? -1 : 1, q = at(r, CHIN[0], 900), [wy, kw] = st.wall, p = [q[0] + side * 570 * (r[2] / HERO) * kw, wy + (q[1] - wy) * kw];
        return { x: p[0], y: p[1], vx: side * (30 + 40 * f.random()), vy: -(50 + 60 * f.random()), drag: 0.9, life: 1.2 + 1.2 * f.random(), size: r[2] * 0.022, grow: r[2] * 0.058, spin: (f.random() - 0.5), turn: f.random() * 6, color: [0.76, 0.70, 0.63], a: 0.13 + 0.08 * f.random(), seed: f.random() }; } });
    // embers that float up past her face, and dust in the light near the glass
    core.emitter({ kind: 0, max: 40, layer: "front", depth: 1.25, streak: 0.004, fadeIn: 0.15, fadeOut: 0.55, warm: 120,
      rate: () => (R() ? 2.6 : 0),
      spawn(f) { const r = R(); return { x: r[0] + r[2] * (0.2 + 0.6 * f.random()), y: r[1] + r[3] * (0.6 + 0.4 * f.random()), vx: (f.random() - 0.5) * 16, vy: -(18 + 30 * f.random()), life: 5 + 5 * f.random(), size: (1.0 + 1.5 * f.random()) * f.k + 0.5, color: [1, 0.42 + 0.3 * f.random(), 0.1], a: 0.5 + 0.4 * f.random(), seed: f.random() }; },
      move(p, f, h) { p.vx += Math.sin(f.t * 0.9 + p.seed * 20) * 9 * h; } });
    core.emitter({ kind: 2, max: 36, layer: "front", depth: 1.7, fadeIn: 0.25, fadeOut: 0.6, warm: 200,
      rate: () => 2,
      spawn(f) { return { x: f.random() * f.view.w, y: f.random() * f.view.h * 0.75, vx: (f.random() - 0.5) * 8, vy: -2 - 5 * f.random(), life: 9 + 8 * f.random(), size: (1.2 + 3.2 * f.random() * f.random()) * f.k + 0.4, color: [1, 0.8, 0.55], a: 0.06 + 0.09 * f.random() }; } });
  },

  /* The machine itself: one shaft with weight, and everything that hangs on it. */
  update(core, dt) {
    const st = this.st, ph = core.phase, ch = core.ch, still = core.reduced, t = core.time;
    const heat = Math.max(0, ch.heat.x), work = ch.work.x, voice = ch.voice.x, alarm = ch.alarm.x;
    // the shaft spins up in about a second and coasts for several: it is heavy
    const want = still ? 0 : SPEED[ph] ?? 1;
    st.speed += (want - st.speed) * (1 - Math.exp(-dt * (want > st.speed ? 1.3 : 0.5)));
    const turn = st.speed * 0.85 * dt;
    st.phi += turn; st.valve += turn * 0.12;
    st.wheels[0] += turn * 0.22; st.wheels[1] -= turn * 0.13; st.wheels[2] += turn * 0.16;
    st.wheelL[0] += turn * 0.2; st.wheelL[1] -= turn * 0.14; st.wheelR[0] -= turn * 0.17; st.wheelR[1] += turn * 0.23;
    // the gear on her forehead: an escapement, one tooth at a time, each landing with a little weight
    st.foreT += turn * 0.62; const n = Math.floor(st.foreT), x = st.foreT - n, e = x < 0.3 ? 1 - (1 - x / 0.3) ** 3 * (1 - 2.2 * (x / 0.3)) : 1;
    st.fore = (n + e) * (TAU / 14);
    st.flick = still ? 1 : 0.9 + 0.2 * Math.sin(t * 11.3) * Math.sin(t * 7.1 + 1);
    st.steam += (clamp(work + alarm) - st.steam) * (1 - Math.exp(-dt * 0.8));
    if (still) { st.room.x = ROOM[ph] ?? 1; st.room.v = 0; } else spring(st.room, ROOM[ph] ?? 1, dt, 0.9, 1);
    // pointers: each reads something true, and each has a little mass
    const b = 0.5 + 0.5 * Math.sin(t * 0.7), dead = alarm > 0.5, part = (id) => core.part(id)?.value ?? 0;
    const wants = [0.16 + 0.62 * heat + 0.12 * voice, 0.36 + 0.2 * b + 0.3 * work, clamp(part("read-next")), clamp(0.12 + part("read-needs")), 0.3 + 0.5 * heat,
      0.14 + 0.72 * work + 0.06 * Math.sin(t * 2.1), 0.1 + 0.8 * voice + 0.1 * clamp(ch.hear.x), 0.42 + 0.14 * Math.sin(t * 0.31) + 0.2 * st.speed / 3.3];
    st.needles.forEach((s, i) => {
      const target = dead ? 0 : wants[i] + (still ? 0 : 0.012 * Math.sin(t * (13 + i * 3.1) + i) * (0.3 + st.speed));
      if (still) { s.x = target; s.v = 0; } else spring(s, target, dt, 1.5 + (i % 3) * 0.3, 0.32);
    });
    // each state changes the whole room, so it can be named from across it
    const g = core.scene.grade, room = st.room.x, cold = clamp(-ch.heat.x), k = clamp(1 - room, 0, 1);
    g.exposure = GRADE.exposure * (1 + 0.05 * voice);
    g.saturation = GRADE.saturation * (1 - 0.34 * cold - 0.1 * k);
    g.bloom = GRADE.bloom * (1 + 0.5 * heat + 0.5 * k);
    g.vignette = GRADE.vignette + 0.26 * k;
    g.gain[0] = GRADE.gain[0] - 0.08 * cold; g.gain[2] = GRADE.gain[2] + 0.10 * cold;
    const amb = core.scene.ambient, sky = core.scene.sky, lvl = 0.3 + 0.7 * room;
    [0.105, 0.09, 0.07].forEach((v, i) => { amb[i] = v * lvl; }); [0.60, 0.53, 0.42].forEach((v, i) => { sky[i] = v * lvl; });
  },
};
