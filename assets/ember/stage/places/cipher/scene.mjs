/* Place 8: The Cipher Desk.
   A great brass cipher and typing machine in a code room at night. Ember is the crown of the machine: a brass
   skull with lamps for eyes, two tape reels at her shoulders, a bank of rotor wheels on each side and a board
   of 24 lamps under her chin. The paper stands in front of her; the platen, the type bars and the round keys
   run under it. Behind: two glass cabinets of drums that turn, a line shaft and its belts.
   Layers, far to near: the room (two halves, each held to its own edge of the screen), the crown, the
   carriage under the paper, dust in the lamp light, then the page's own furniture.

   What moves, and why it is cheap: nothing here is a sprite. A wheel turns inside its own rim by reading the
   same picture turned about the wheel's centre, and the slow light on it is put back where it was, so the
   painted highlights stay put. One draw for each half of the room, one for the crown, one for the carriage. */

const HERO = [2720, 1530], ROOM = [2720, 1530];
const ASPECT = HERO[0] / HERO[1], FIT = 0.885, TOP = 0.035;      // the paper's top edge meets the crown under the lamps; the bare strip above her head is left off the screen
// where things are on the crown, in pixels of the picture as it was made
const EYE_L = [1188, 543], EYE_R = [1507, 543], MOUTH = [1351, 900], BOARD = [1360, 1238], JAW = { y: 720 / 1530, depth: 0.35, open: 0.22 };
const SPINS = [[437.5, 433.8, 277, 1], [2283, 434.5, 277, -1], [815, 546, 49, -4.2], [745, 673, 49, 4.2], [1903.5, 546, 49, 4.2], [1967.5, 673.5, 49, -4.2]];   // x, y, radius, turns for one turn of a reel
const BANKS = [[299.5, 97.6, 16, 13.5], [2127, 97, -10, 13.5]];       // first wheel's teeth at their lowest, pitch between wheels, lean toward the top, half width
const BANK_G = [950, 178, 768, 987], TOOTH = 0.0677;                   // axle height, radius, where the teeth show, and one tooth in radians
const LAMP_G = [863, 90.55, 1194.5, 1281.5], LAMP_R = [23, 46];        // first lamp, pitch, the two rows; glass and reach of a lamp
// the room
const CABS = [[156, 405, 175, 181.5], [2564, 405, -175, 181.5]], DRUM_R = 75, POST = [-56, -1, 10];      // the door post over each middle wheel: its two edges from the wheel's centre, and where its shadow ends
const FLY = [[832.25, 1094.25, 111], [1887.75, 1094.25, 111]], BELTS = [[829, 22, 64, 596], [1891, 22, 64, 596]];
const at = (r, p) => [r[0] + p[0] / HERO[0] * r[2], r[1] + p[1] / HERO[1] * r[3]];
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

export function heroRect(box, shape) {
  // As tall as the free space above the paper allows: the lamp board stands on the paper's top edge and the bare
  // strip over her head is left off the screen. On a computer her reels stop short of the plates beside her;
  // on a phone the skull fills the height and the reels run off both sides.
  let h = box.h / (FIT - TOP), w = h * ASPECT;
  if (shape === "wide") { const cap = (box.w + 76) / 0.92; if (w > cap) { w = cap; h = w / ASPECT; } }
  return [box.x + box.w / 2 - w / 2, box.y + box.h - h * FIT, w, h];
}

const brass = { metal: "brass", rough: 0.52, wear: 0.6, patina: 0.9, tint: [0.80, 0.84, 0.86] };
const steel = { metal: "steel", rough: 0.5, wear: 0.7, patina: 0.4 };
const lacquer = (c = [0.030, 0.031, 0.034]) => ({ kind: "enamel", color: c });

/* ---------- programs of this place ---------- */
const CROWN_VS = `
in vec2 aUV;
uniform vec4 uBox; uniform vec2 uView; uniform vec3 uRot; uniform vec4 uGeo; uniform vec4 uJaw; uniform vec3 uPivot;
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
}`;
const CROWN_FS = `
in vec2 vUV; out vec4 o;
uniform sampler2D uA, uB, uAux;
uniform vec4 uJaw; uniform vec4 uGeo; uniform vec3 uRot; uniform float uTime;
uniform vec4 uFire;      // the room's light on her, eyes, mouth, overall alpha
uniform vec4 uEye[2];    // centre.xy, radii.xy, in uv
uniform vec4 uMouth;     // centre.xy, radii.xy
uniform vec3 uGaze;      // -, -, blink
uniform vec3 uHot; uniform vec3 uCool; uniform vec4 uCoolDir; uniform vec4 uKey;
uniform vec2 uSrc;       // the size the parts below were measured at
uniform vec4 uSpin[6];   // a round part that turns in place: centre.xy, radius, angle
uniform vec4 uBank[2];   // rotor wheels: first band's x at its lowest, pitch, lean toward the top, half width
uniform vec4 uBankG;     // axle y, radius, top and bottom of what shows
uniform float uTurn[8];  // how far each rotor wheel has turned within one tooth, radians
uniform vec4 uLampG;     // first lamp x, pitch, y of the two rows
uniform vec4 uLampR;     // glass radius, reach
uniform float uLamp[24]; // level of each lamp; below zero it burns red
float tile(float i, vec2 uv){ return texture(uAux, vec2((clamp(uv.x, 0.004, 0.996) + i)/3.0, uv.y)).r; }
float ell(vec2 uv, vec4 r, float soft){ vec2 d = (uv - r.xy)/r.zw; return 1.0 - smoothstep(1.0 - soft, 1.0 + soft, length(d)); }
vec2 turned(vec2 uv, out float moved, out float lod){
  vec2 p = uv*uSrc; moved = 0.0; lod = 3.0;
  float tw = float(textureSize(uA, 0).x)/uSrc.x;
  for (int i = 0; i < 6; i++) { vec4 s = uSpin[i]; vec2 d = p - s.xy; float r = length(d);
    if (r < s.z) { float k = 1.0 - smoothstep(s.z*0.95, s.z, r); float a = s.w*k; float c = cos(a), sn = sin(a);
      p = s.xy + vec2(d.x*c - d.y*sn, d.x*sn + d.y*c); moved = k; lod = clamp(log2(s.z*tw/1.6), 2.0, 8.0); } }      // the light is read so coarsely that the spokes and holes are gone from it
  if (p.y > uBankG.z && p.y < uBankG.w) {
    for (int b = 0; b < 2; b++) { vec4 B = uBank[b];
      float t = clamp((960.0 - p.y)/160.0, 0.0, 1.4), lean = B.z*t*t;
      float k = floor((p.x - lean - B.x)/B.y + 0.5);
      if (k < 0.0 || k > 3.0) continue;
      float dx = abs(p.x - (B.x + k*B.y + lean)); if (dx > B.w) continue;
      float m = (1.0 - smoothstep(B.w*0.7, B.w, dx)) * smoothstep(uBankG.z, uBankG.z + 10.0, p.y) * (1.0 - smoothstep(uBankG.w - 8.0, uBankG.w, p.y));
      float phi = asin(clamp((p.y - uBankG.x)/uBankG.y, -1.0, 1.0));
      float y2 = uBankG.x + uBankG.y*sin(max(phi - uTurn[b*4 + int(k)]*m, -1.52));
      float t2 = clamp((960.0 - y2)/160.0, 0.0, 1.4);
      p = vec2(p.x + B.z*(t2*t2 - t*t), y2); moved = max(moved, m); lod = 4.0;
    }
  }
  return p/uSrc;
}
void main(){
  float jawM = tile(1.0, vUV), cutM = tile(2.0, vUV);
  if (uJaw.w > 0.5 && jawM < 0.004) discard;      // the second pass draws her jaw alone
  float moved, lod; vec2 uv = turned(vUV, moved, lod);
  vec4 A = texture(uA, uv);
  float alpha = A.a;
  bool jaw = uJaw.w > 0.5;
  if (jaw) alpha *= jawM;
  if (alpha < 0.003) discard;
  vec3 a = A.rgb / max(A.a, 0.001);
  if (moved > 0.001) {      // the slow light stays where it was while the part turns under it
    vec4 h0 = textureLod(uA, vUV, lod), h1 = textureLod(uA, uv, lod);
    vec3 keep = (h0.rgb/max(h0.a, 0.05) + 0.02)/(h1.rgb/max(h1.a, 0.05) + 0.02);
    a *= mix(vec3(1.0), clamp(keep, 0.55, 1.8), moved*min(h0.a, h1.a));
  }
  vec2 p = vUV*uSrc;
  float fE = max(ell(vUV, uEye[0], 0.3), ell(vUV, uEye[1], 0.3)), fM = ell(vUV, uMouth, 0.3);
  float fl = 0.90 + 0.20*vnoise(vec2(uTime*5.3, 3.7)) * (0.4 + 0.6*vnoise(vec2(uTime*13.0, 9.1)));
  vec4 Bs = texture(uB, uv); vec3 bs = Bs.rgb / max(Bs.a, 0.001);
  vec4 Al = textureLod(uA, uv, 1.6); vec3 al = Al.rgb / max(Al.a, 0.001);
  vec3 ratio = clamp((bs + 0.015)/(al + 0.015), 0.0, 8.0);
  float kR = clamp(max(fE*uFire.y, fM*uFire.z)*fl, 0.0, 1.3);
  vec3 lit = a * uFire.x * mix(vec3(1.0), ratio/max(uFire.x, 0.3), kR);
  float top = max(lit.r, max(lit.g, lit.b)); lit *= mix(1.0, (0.62 + (top - 0.62)*0.45)/max(top, 0.001), step(0.62, top)*(1.0 - kR));
  float hot = smoothstep(0.42, 0.85, max(bs.r, max(bs.g, bs.b))) * max(fE, fM);
  lit = mix(lit, bs*(0.92 + 0.25*fl), hot*clamp(kR, 0.0, 1.0));
  // the lamp board: each lamp is lit by its own level
  if (p.y > uLampG.z - 70.0 && p.y < uLampG.w + 70.0 && p.x > uLampG.x - 70.0 && p.x < uLampG.x + 11.0*uLampG.y + 70.0) {
    float col = clamp(floor((p.x - uLampG.x)/uLampG.y + 0.5), 0.0, 11.0), row = step(0.5*(uLampG.z + uLampG.w), p.y);
    vec2 c = vec2(uLampG.x + col*uLampG.y, mix(uLampG.z, uLampG.w, row));
    float lv = uLamp[int(row)*12 + int(col)]; bool red = lv < 0.0; lv = min(abs(lv), 1.2);
    float d = length(p - c), reach = 1.0 - smoothstep(uLampR.x*0.7, uLampR.y, d);
    vec3 on = red ? vec3(lum(bs))*vec3(1.7, 0.10, 0.05) : bs;
    lit = mix(lit, on*(0.95 + 0.2*lv), clamp(lv, 0.0, 1.0)*reach);
    lit += (red ? vec3(1.0, 0.08, 0.04) : uHot) * lv * exp(-d*d/(uLampR.y*uLampR.y*0.55)) * 0.16;
  }
  // the shape, from the depth tile and from the paint itself, for the light that moves as she turns
  float e = 1.0/520.0;
  float dx = tile(0.0, vUV + vec2(e, 0.0)) - tile(0.0, vUV - vec2(e, 0.0));
  float dy = tile(0.0, vUV + vec2(0.0, e/uGeo.z)) - tile(0.0, vUV - vec2(0.0, e/uGeo.z));
  float l0 = lum(a);
  vec3 N = normalize(vec3(-dx*22.0, -dy*22.0, 1.0));
  N = normalize(N + vec3(uRot.x*1.6, -uRot.y*1.6, 0.0));
  vec3 V = vec3(0.0, 0.0, 1.0);
  float metal = smoothstep(0.08, 0.45, l0) * (1.0 - max(fE, fM)*0.8);
  vec3 L1 = normalize(uKey.xyz); vec3 H1 = normalize(L1 + V);
  lit += a * vec3(1.0, 0.90, 0.72) * pow(max(dot(N, H1), 0.0), 26.0) * metal * uKey.w * uFire.x;
  vec3 L2 = normalize(uCoolDir.xyz); vec3 H2 = normalize(L2 + V);
  lit += (a*max(dot(N, L2), 0.0)*0.5 + a*pow(max(dot(N, H2), 0.0), 20.0)*1.5) * uCool * uCoolDir.w * metal;
  // her eyes can blink: the filament dies for a moment
  for (int i = 0; i < 2; i++) {
    vec2 d = (vUV - uEye[i].xy)/(uEye[i].zw*0.56); float r = length(d);
    if (r < 1.2) { float lens = 1.0 - smoothstep(0.86, 1.04, r);
      lit += (uHot*exp(-r*r*3.2)*0.9 + vec3(1.0, 0.92, 0.75)*exp(-r*r*22.0)*1.2) * lens * uFire.y * (1.0 - 0.55*uGaze.z);
      lit *= mix(1.0, 0.72, uGaze.z*lens); }
  }
  if (!jaw) {      // behind the jaw and between the teeth: the throat, dark until she speaks
    float cut = max(jawM, cutM);
    if (cut > 0.003) {
      vec2 gq = (vUV - uMouth.xy)/(uMouth.zw*vec2(0.95, 0.62)); float fall = exp(-dot(gq, gq));
      vec3 inn = vec3(0.034, 0.018, 0.011)*(0.4 + fall) + uHot*fall*(0.04 + 0.85*uFire.z*fl);
      lit = mix(lit, inn, cut);
    }
  }
  o = vec4(lit*alpha, alpha) * uFire.w;
}`;

/* The room: one half of the picture, with its drums and flywheel turning inside their rims and marks running
   down the belt. The tone is the engine's own plate, so nothing shows where a turning part meets what stays. */
const ROOM_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uUV; uniform vec4 uTone; uniform vec3 uTint; uniform vec4 uFade; uniform vec4 uRect; uniform vec4 uFog; uniform vec3 uFogC; uniform float uTime;
uniform vec2 uSrc;
uniform vec4 uCab[2];    // first drum's centre, pitch across (signed) and down, in px of the picture
uniform vec4 uCabG;      // wheel radius; the door post's two edges from a middle wheel's centre, and where its shadow ends
uniform vec4 uFly[2];    // flywheel: centre.xy, radius, angle
uniform vec4 uBelt[2];   // belt: centre x, half width, top, bottom
uniform vec4 uRun;       // the drums' angle (the fastest row), the belt's travel in px, belt mark strength, -
vec2 rot(vec2 d, float a){ float c = cos(a), s = sin(a); return vec2(d.x*c - d.y*s, d.x*s + d.y*c); }
void main(){
  vec2 uv = vQ*uUV.xy + uUV.zw, p = uv*uSrc, q = p; float moved = 0.0, lod = 3.5, shade = 1.0;
  for (int c = 0; c < 2; c++) { vec4 C = uCab[c];
    float col = floor((p.x - C.x)/C.z + 0.5), row = floor((p.y - C.y)/C.w + 0.5);
    if (col < 0.0 || col > 2.0 || row < 0.0 || row > 4.0) continue;
    vec2 ctr = vec2(C.x + col*C.z, C.y + row*C.w), d = p - ctr; float r = length(d);
    if (r > uCabG.x) continue;
    float side = sign(C.z), u = d.x*side; bool mid = col > 0.5 && col < 1.5;      // the door post stands in front of half of each middle wheel
    if (mid && u > uCabG.y && u < uCabG.z) continue;
    float ang = uRun.x*exp2((row - 4.0)*0.55)*(mod(col + float(c), 2.0) < 0.5 ? 1.0 : -1.0) + hash12(vec2(col + 7.0*float(c), row))*6.283;
    vec2 s = rot(d, -ang);
    if (mid) {      // what the post hides is taken from the next spoke round: the wheel has eight alike
      if (r < 14.0) s *= 14.0/max(r, 0.5);
      for (int k = 0; k < 7; k++) { float us = s.x*side; if (us > uCabG.y - 3.0 && us < uCabG.w) s = rot(s, 0.7853982); else break; }
      shade = u > 0.0 ? mix(0.6, 1.0, smoothstep(uCabG.z, uCabG.w + 4.0, u)) : 0.8;
    }
    float k = 1.0 - smoothstep(uCabG.x*0.93, uCabG.x, r);
    q = ctr + mix(d, s, k); moved = k; lod = 5.4;
  }
  for (int i = 0; i < 2; i++) { vec2 d = p - uFly[i].xy; float r = length(d);
    if (r < uFly[i].z) { float k = 1.0 - smoothstep(uFly[i].z*0.94, uFly[i].z, r); q = uFly[i].xy + rot(d, -uFly[i].w*k); moved = k; lod = 6.0; } }
  vec2 uq = q/uSrc;
  vec3 c = textureLod(uTex, uq, uTone.y).rgb;
  if (moved > 0.001) { vec3 keep = (textureLod(uTex, uv, lod).rgb + 0.012)/(textureLod(uTex, uq, lod).rgb + 0.012); c *= mix(vec3(1.0), clamp(keep, 0.5, 2.0)*shade, moved); }
  for (int i = 0; i < 2; i++) { vec4 B = uBelt[i];        // lacing and a splice travelling with the belt
    if (p.y > B.z && p.y < B.w) { float x = (p.x - B.x - (p.y - B.z)*0.012)/B.y;
      if (abs(x) < 1.0) { float along = (i == 0 ? p.y - uRun.y : -p.y - uRun.y), ends = smoothstep(B.z, B.z + 40.0, p.y)*(1.0 - smoothstep(B.w - 60.0, B.w, p.y));
        float s = fract(along/168.0), seam = 1.0 - smoothstep(0.0, 0.035, abs(s - 0.5));
        float st = fract(along/14.0), lace = (1.0 - smoothstep(0.10, 0.2, abs(st - 0.5)))*(1.0 - smoothstep(0.035, 0.11, abs(s - 0.5)))*smoothstep(0.55, 0.62, abs(x))*(1.0 - smoothstep(0.82, 0.9, abs(x)));
        float edge = 1.0 - smoothstep(0.8, 1.0, abs(x));
        c *= 1.0 - (0.42*seam - 0.0)*edge*ends*uRun.z; c += vec3(0.20, 0.15, 0.10)*lace*ends*uRun.z; } } }
  c *= uTint*uTone.x;
  if (uRun.w > 0.003) for (int k = 0; k < 2; k++) { vec4 C = uCab[k];      // while she works, light comes up inside the cabinets, row by row
    vec2 g = vec2((p.x - C.x)/C.z, (p.y - C.y)/C.w);
    if (g.x > -0.62 && g.x < 2.62 && g.y > -0.6 && g.y < 4.6) { float row = floor(g.y + 0.5), fl = 0.74 + 0.26*sin(uTime*(2.3 + row*0.7) + row*2.1 + float(k)*1.3);
      float edge = smoothstep(-0.62, -0.3, g.x)*(1.0 - smoothstep(2.3, 2.62, g.x))*smoothstep(-0.6, -0.3, g.y)*(1.0 - smoothstep(4.3, 4.6, g.y));
      c += (c*vec3(1.30, 0.86, 0.44) + vec3(0.050, 0.026, 0.009))*uRun.w*fl*edge; } }
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 4; i++) { vec2 d = (uLP[i].xy - vW)/uLP[i].w; float a = 1.0/(1.0 + dot(d, d)*3.0); glow += uLC[i].rgb*a; }
  c += c*glow*uTone.z;
  float f = fbm(vW*uFog.y*0.01 + vec2(uTime*uFog.z, -uTime*uFog.z*0.4)) * fbm(vW*uFog.y*0.023 - vec2(uTime*uFog.z*0.7, 0.0));
  c += (uFogC + glow*uFog.w)*f*uFog.x;
  vec2 pp = vQ*uRect.zw, qq = uRect.zw - pp; float k = 1.0;
  if (uFade.x > 0.0) k *= smoothstep(0.0, uFade.x, pp.x);
  if (uFade.y > 0.0) k *= smoothstep(0.0, uFade.y, pp.y);
  if (uFade.z > 0.0) k *= smoothstep(0.0, uFade.z, qq.x);
  if (uFade.w > 0.0) k *= smoothstep(0.0, uFade.w, qq.y);
  o = vec4(c*k*uTone.w, uTone.w);
}`;

/* The front of the machine under the paper: the platen and its knobs, the scale and its pointer, the basket of
   type bars, the two ribbon spools, the return lever, and the black apron the keys stand on. All of it is drawn
   from distances, so it is sharp at any size, and all of it is one draw. One unit is uPaper.w pixels. */
const DESK_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform vec4 uRect; uniform float uTime;
uniform vec4 uPaper;     // middle x and bottom y of the paper, its half width, the size of one unit, all in px
uniform vec4 uCar;       // the pointer's place across the scale (-1..1), the return lever's swing, the knobs' turn, the spools' turn
uniform vec4 uShow;      // how much of it all shows, the basket and spools, the scale and lever, and how far down the apron runs (px below the paper; 0 = none)
uniform vec4 uBar[6];    // a type bar in flight: its place on the basket (-1..1), how far it has come (0..1), strength, -
float box(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h); }
vec3 alb = vec3(0.0), N = vec3(0.0, 0.0, 1.0), glowC = vec3(0.0); float rough = 0.5, metal = 0.0, A = 0.0, occ = 1.0;
void put(float m, vec3 a, vec3 n, float r, float me){ alb = mix(alb, a, m); N = normalize(mix(N, n, m)); rough = mix(rough, r, m); metal = mix(metal, me, m); occ = mix(occ, 1.0, m); A += m*(1.0 - A); }
void main(){
  float u = uPaper.w, hw = uPaper.z/u, aa = 0.9/u; vec2 q = (vW - uPaper.xy)/u; float ax = abs(q.x);
  float n = vnoise(vW*0.9), n2 = fbm(vW*0.03);
  vec3 BR = mix(vec3(0.30, 0.22, 0.10), vec3(0.62, 0.51, 0.28), n2), ST = vec3(0.46, 0.46, 0.47), LQ = vec3(0.052, 0.054, 0.060);      // colours here are what the screen shows, as everywhere in the stage
  float yEnd = uShow.w/u;
  if (yEnd > 0.0 && q.y > 11.0) {                       // the apron: black lacquer in a brass edge, down behind the keys
    float d = box(q - vec2(0.0, (11.0 + yEnd)*0.5 + 4.0), vec2(hw + 30.0, (yEnd - 11.0)*0.5 + 4.0), 6.0), m = 1.0 - smoothstep(-aa, aa, d);
    if (m > 0.0) { float rail = smoothstep(-6.4, -5.4, d), bead = clamp((d + 3.0)/3.0, -1.0, 1.0);
      float slope = 1.0 - smoothstep(24.0, 64.0, q.y);                    // the top of the apron leans back, then it stands upright
      vec3 nl = normalize(vec3((vnoise(vW*0.07) - 0.5)*0.05, -0.62*slope - 0.06 + (vnoise(vW*0.07 + 7.0) - 0.5)*0.05, 1.0));
      vec2 g = normalize(vec2(sign(q.x)*step(hw + 24.0, ax), -1.0 + step(hw + 24.0, ax)) + 0.0001);
      float pin = (1.0 - smoothstep(0.5, 0.5 + aa*1.5, abs(d + 12.0)))*step(34.0, q.y)*(1.0 - rail);      // a gilt line, the way these machines were finished
      put(m, mix(mix(LQ*(0.8 + 0.6*n2), vec3(0.50, 0.40, 0.18), pin*0.9), BR, rail), mix(nl, normalize(vec3(g*bead*0.8, 0.7)), rail), mix(0.16, 0.40, max(rail, pin)), max(rail, pin)); }
  }
  float ea = min(hw*0.42, 250.0), eb = 31.0; vec2 S = vec2(0.0, 20.0);
  if (uShow.y > 0.5) {
    vec2 e = (q - S)/vec2(ea, eb); float rr = length(e), th = atan(e.y, e.x);
    if (e.y > -0.3 && rr < 1.3) {                         // the basket: a well in the apron with the type bars lying in a fan
      float well = (1.0 - smoothstep(1.05, 1.10, rr))*smoothstep(-0.25, -0.05, e.y);
      put(well*A, LQ*0.45, vec3(0.0, 0.0, 1.0), 0.7, 0.0); occ = mix(occ, 0.5 + 0.5*smoothstep(0.2, 1.0, rr), well);
      float lip = (1.0 - smoothstep(0.0, 0.035, abs(rr - 1.075)))*smoothstep(-0.2, 0.0, e.y); put(lip, BR*1.1, normalize(vec3(e*sign(rr - 1.075)*-0.6, 0.8)), 0.36, 1.0);
      float ring = min(rr - 0.50, 1.0 - rr), wedge = min(th - 0.13, 3.0116 - th), m = smoothstep(0.0, 0.03, ring)*smoothstep(0.0, 0.04, wedge);
      if (m > 0.0) { float sl = fract(th/0.0628 + 0.5), head = smoothstep(0.84, 0.87, rr)*(1.0 - smoothstep(0.955, 0.985, rr));
        float bar = (1.0 - smoothstep(mix(0.17, 0.30, head), mix(0.30, 0.44, head), abs(sl - 0.5)))*smoothstep(0.53, 0.58, rr)*(1.0 - smoothstep(0.955, 0.985, rr));
        vec2 tang = normalize(vec2(-sin(th)*ea, cos(th)*eb));
        put(m, mix(LQ*1.4, ST*(0.72 + 0.4*n + 0.25*head), bar), normalize(vec3(tang*(sl - 0.5)*-2.2*bar + vec2(0.0, -0.5), 0.86)), mix(0.5, 0.34, bar), bar);
        float seat = smoothstep(0.045, 0.0, rr - 0.50)*smoothstep(0.0, 0.04, wedge); put(seat*m, BR, vec3(0.0, -0.5, 0.86), 0.36, 1.0); }
    }
    for (int i = 0; i < 2; i++) {                         // the ribbon spools, lying flat, and the ribbon to the printing point
      float sx = i == 0 ? -1.0 : 1.0; vec2 c = vec2(sx*(ea + 50.0), 36.0), er = vec2(29.0, 11.5);
      float rib = seg(q, c + vec2(-sx*27.0, 3.0), vec2(sx*5.0, 27.0)); put((1.0 - smoothstep(1.1, 1.1 + aa*2.0, rib))*step(ax, abs(c.x)), vec3(0.20, 0.03, 0.02), vec3(0.0, -0.3, 0.95), 0.7, 0.0);
      vec2 e2 = (q - c)/er; float r2 = length(e2), r3 = length((q - c - vec2(0.0, 7.0))/er);
      float wall = max(1.0 - smoothstep(0.94, 1.0, r3), step(abs(q.x - c.x), er.x - 0.4)*step(c.y, q.y)*step(q.y, c.y + 7.0)), top = 1.0 - smoothstep(0.94, 1.0, r2);
      if (max(wall, top) > 0.0) {
        float sh = smoothstep(c.y, c.y + 7.0, q.y);
        put(wall*(1.0 - top), mix(vec3(0.13, 0.02, 0.02), BR*0.7, step(0.86, sh) + step(sh, 0.14)), normalize(vec3((q.x - c.x)/er.x, 0.5, 0.75)), 0.6, step(0.86, sh) + step(sh, 0.14));
        float ang = uCar.w*sx, holes = 0.0; for (int j = 0; j < 3; j++) { float a2 = ang + float(j)*2.0944; holes = max(holes, 1.0 - smoothstep(0.19, 0.23, length(e2 - 0.56*vec2(cos(a2), sin(a2))))); }
        float hub = 1.0 - smoothstep(0.17, 0.20, r2), spoke = 0.5 + 0.5*cos((atan(e2.y, e2.x) - ang)*3.0);
        put(top, mix(mix(BR*(0.82 + 0.18*spoke), vec3(0.12, 0.02, 0.02), holes), ST, hub), normalize(vec3(e2.x*0.2*(1.0 - hub), -0.75 - 0.2*holes, 0.62)), mix(0.40, 0.7, holes), 1.0 - holes); }
    }
  }
  float py = (q.y - 13.0)/11.0;
  if (abs(py) < 1.0 && ax < hw + 47.0) {                  // the platen: black rubber between two brass collars, a steel shaft, a knurled knob at each end
    float cyl = sqrt(max(1.0 - py*py, 0.0)), m = 1.0 - smoothstep(1.0 - aa/5.0, 1.0, abs(py));
    if (ax < hw + 9.0) { bool collar = ax > hw + 2.0;
      if (collar) put(m, BR, vec3(0.0, py, cyl), 0.34, 1.0); else { put(m, vec3(0.135, 0.130, 0.125)*(0.85 + 0.3*n), vec3(0.0, py, cyl), 0.56, 0.0); occ = mix(occ, 0.55 + 0.45*smoothstep(-0.9, -0.3, py), m); } }
    else if (ax < hw + 17.0) { float ys = (q.y - 13.0)/3.6; if (abs(ys) < 1.0) put(1.0 - smoothstep(0.8, 1.0, abs(ys)), ST, vec3(0.0, ys, sqrt(max(1.0 - ys*ys, 0.0))), 0.28, 1.0); }
  }
  { float yk = (q.y - 13.0)/15.5;                        // the knobs stand a little prouder than the platen
    if (abs(yk) < 1.0 && ax > hw + 17.0 && ax < hw + 47.0) { float m = (1.0 - smoothstep(1.0 - aa/7.0, 1.0, abs(yk)))*(1.0 - smoothstep(hw + 46.0, hw + 47.0, ax))*smoothstep(hw + 17.0, hw + 18.0, ax);
      float phi = asin(clamp(yk, -1.0, 1.0)), kn = fract((phi + uCar.z)/0.21), ridge = kn - 0.5;
      float cap = smoothstep(hw + 41.5, hw + 46.5, ax) + (1.0 - smoothstep(hw + 17.0, hw + 20.5, ax));
      vec3 nk = normalize(vec3(sign(q.x)*cap*0.9, sin(phi) + ridge*0.9*(1.0 - cap)*cos(phi), cos(phi) + 0.15));
      put(m, mix(vec3(0.115, 0.108, 0.10)*(0.7 + 0.6*smoothstep(0.0, 0.25, abs(ridge))), BR, cap), nk, mix(0.44, 0.36, cap), cap); } }
  if (uShow.z > 0.5) {
    { float lv = uCar.y; vec2 a0 = vec2(-hw - 31.0, 6.0), a1 = vec2(-hw - 49.0 + 16.0*lv, -24.0 + 5.0*lv);   // the return lever
      float d = seg(q, a0, a1), m = 1.0 - smoothstep(2.3 - aa, 2.3 + aa, d); vec2 dir = normalize(a1 - a0);
      put(m, ST*0.8, normalize(vec3(vec2(-dir.y, dir.x)*dot(q - a0, vec2(-dir.y, dir.x))/2.3*0.8, 0.6)), 0.3, 1.0);
      float kd = length(q - a1) - 5.6; put(1.0 - smoothstep(-aa, aa, kd), vec3(0.23, 0.085, 0.05), normalize(vec3((q - a1)/5.6*0.8, 0.6)), 0.22, 0.0); }      // a bakelite knob on its end
    float sy = (q.y - 26.0)/3.7;
    if (abs(sy) < 1.0 && ax < hw - 3.0) {                 // the scale
      float m = (1.0 - smoothstep(1.0 - aa/1.8, 1.0, abs(sy)))*(1.0 - smoothstep(hw - 4.0, hw - 3.0, ax));
      float tk = fract(q.x/4.0), five = step(abs(fract(q.x/20.0 + 0.5) - 0.5), 0.1), tick = (1.0 - smoothstep(0.07, 0.15, abs(tk - 0.5)))*step(mix(0.1, -0.55, five), sy)*step(sy, 0.8);
      put(m, mix(vec3(0.74, 0.69, 0.56), vec3(0.05), tick*0.92), normalize(vec3(0.0, sy*0.5 - 0.45, 0.85)), 0.5, 0.0); }
    vec2 c = q - vec2(uCar.x*(hw - 14.0), 20.5); float tri = max(abs(c.x)*1.3 + c.y*0.9 - 4.4, -c.y - 4.8), pm = 1.0 - smoothstep(-aa, aa, tri);
    put(pm, vec3(0.62, 0.06, 0.03), normalize(vec3(c.x*0.25, -0.4, 1.0)), 0.35, 0.0); glowC += vec3(0.5, 0.07, 0.03)*pm*0.25;
  }
  { vec2 c = vec2(ax - 4.4, q.y - 7.0); float fk = box(c, vec2(1.2, 5.6), 0.6);      // the guide at the printing point
    put((1.0 - smoothstep(-aa, aa, fk))*step(0.0, q.y), ST*1.1, normalize(vec3(c.x*0.6, -0.2, 1.0)), 0.3, 1.0); }
  for (int i = 0; i < 6; i++) { vec4 B = uBar[i]; if (B.z <= 0.0 || uShow.y < 0.5) continue;      // bars in flight, from their place in the basket up to the platen
    float t0 = 1.5708 - B.x*1.28; vec2 dir = vec2(cos(t0)*ea, sin(t0)*eb), piv = S + 0.54*dir, T = mix(S + 0.93*dir, vec2(0.0, 9.0), B.y);
    float along = clamp(dot(q - piv, T - piv)/max(dot(T - piv, T - piv), 0.01), 0.0, 1.0), w = mix(1.2, 2.0, along), d = seg(q, piv, T);
    float head = box(q - T, vec2(3.0, 3.6), 0.9), m = max(1.0 - smoothstep(w - aa, w + aa, d), 1.0 - smoothstep(-aa, aa, head))*B.z;
    vec2 nrm = normalize(vec2(-(T - piv).y, (T - piv).x) + 0.0001);
    put(m, ST*(1.0 + 0.3*n), normalize(vec3(nrm*dot(q - piv, nrm)/w*0.9, 0.6)), 0.26, 1.0); glowC += vec3(0.05)*m; }
  if (A < 0.004) discard;
  vec3 V = vec3(0.0, 0.0, 1.0), F0 = mix(vec3(0.07), alb, metal), dif = alb*(1.0 - 0.75*metal);
  vec3 col = dif*(uAmb*1.5 + uSky*0.25*(0.5 + 0.5*-N.y)); float sh = mix(150.0, 9.0, rough);
  for (int i = 0; i < 4; i++) { vec3 Lv = vec3(uLP[i].xy - vW, uLP[i].z); float d = length(Lv); vec3 L = Lv/d;
    float att = 1.0/(1.0 + (d*d)/(uLP[i].w*uLP[i].w)), nl = max(dot(N, L), 0.0); vec3 H = normalize(L + V);
    col += uLC[i].rgb*att*(dif*nl + F0*(pow(max(dot(N, H), 0.0), sh)*(sh + 8.0)/40.0*nl*mix(2.6, 1.7, metal) + nl*0.26*metal)); }
  vec3 R = reflect(-V, N);
  col += uSky*(0.25 + smoothstep(-0.2, 0.9, -R.y))*F0*(1.0 - 0.6*rough)*mix(0.7, 1.0, metal);
  o = vec4((col*occ + glowC)*A, A)*uShow.x;
}`;

/* ---------- what the machine is doing: one small record, moved along by update() ---------- */
let M = null;
const sp = (x = 0) => ({ x, v: 0, t: x });
function pull(s, dt, hz, zeta) { const w = TAU * hz, n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (-2 * zeta * w * s.v - w * w * (s.x - s.t)) * h; s.x += s.v * h; } }
function fresh() {
  return { rate: sp(1), run: 0, belt: 0, reel: 0, rot: Array.from({ length: 8 }, (_, i) => sp(Math.floor(hash(i) * 40))), lamp: new Float32Array(24), red: -1, bars: [], car: sp(-1), lever: sp(0), knob: sp(0), spool: sp(0),
    chase: 0, idleAt: 1.5, idleLamp: 9, tick: [0.6, 1.4], beatUp: false, lastBar: 0, keys: 0, t: 0 };
}
const SLOT = "qazwsxedcrfvtgbyhnujmikolp";       // where each letter's bar lives in the basket, left to right
function strike(slot, strength = 1) { if (M.bars.length >= 6) M.bars.shift(); M.bars.push({ slot: clamp(slot, -1, 1), t: 0, k: strength }); M.lastBar = M.t; M.spool.t += 0.22; }
function step(i, n = 1) { const r = M.rot[i]; r.t += n; if (i % 4 < 3 && Math.round(r.t) % 6 === 0) step(i + 1, 1); }      // every sixth notch carries to the next wheel of its bank
function feed() { M.car.t = -1; M.lever.x = 1; M.lever.v = 0; M.knob.t += 0.42; }                                         // the carriage comes back and the paper moves up a line

export default {
  id: "cipher",
  name: "The Cipher Desk",
  assets: 1,
  heroRect,
  face: [0.385, 0.055, 0.23, 0.70],         // her face inside her picture: what must stay in view and uncovered
  textures: {
    room: { src: "room.webp", phone: "room-phone.webp", size: ROOM, mips: true },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
  },
  shaders: (GLSL) => ({
    hero: { vs: GLSL.HEAD + CROWN_VS, fs: GLSL.HEAD + GLSL.NOISE + CROWN_FS },      // her own program: the engine's, with the turning parts and the lamp board added
    room: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + GLSL.LIGHTS + ROOM_FS },
    desk: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + GLSL.LIGHTS + DESK_FS },
  }),
  ambient: [0.078, 0.080, 0.084],
  sky: [0.50, 0.44, 0.34],                 // what polished metal mirrors: the lamp over the desk
  camera: { x: 26, y: 14, glass: 1 },
  grade: { exposure: 1.0, contrast: 1.06, saturation: 1.0, bloom: 0.8, vignette: 0.5, vignetteReach: 0.4, grain: 0.04, lift: [0.004, 0.006, 0.008], gain: [1.0, 0.99, 0.965] },
  moods: { listening: { heat: 0.1, eye: 1 }, thinking: { heat: 0.5, eye: 0.5 }, speaking: { heat: 0.6, eye: 0.85 } },

  /* Furniture: black lacquer plates in thin brass, round typewriter keys, and paper. */
  skins: {
    window: { ...steel, radius: 3, frame: 0, bevel: 0.01, bead: 0.01, fill: { kind: "paper", color: [0.985, 0.945, 0.83], opacity: 1, sheen: 1.07, extra: 0 }, shadow: { y: -7, blur: 15, a: 0.6 } },
    "window-s": { ...steel, radius: 2, frame: 0, bevel: 0.01, bead: 0.01, fill: { kind: "paper", color: [0.985, 0.945, 0.83], opacity: 1, sheen: 1.07, extra: 0 }, shadow: { y: -5, blur: 11, a: 0.6 } },
    reading: { ...brass, radius: 6, frame: 7, bevel: 3.2, bead: 1.6, rivet: { pitch: 120, r: 2.6, inset: 3.6, kind: 3 }, fill: lacquer(), shadow: { y: 8, blur: 20, a: 0.7 } },
    "reading-s": { ...brass, radius: 5, frame: 5, bevel: 2.6, bead: 1.2, fill: lacquer(), shadow: { y: 5, blur: 12, a: 0.7 } },
    drawer: { ...brass, radius: 8, frame: 12, bevel: 4.5, bead: 2.4, rivet: { pitch: 64, r: 2.6, inset: 6, kind: 3 }, gusset: { len: 34, bolt: 3.2 },
      fill: { kind: "glass", color: [0.10, 0.105, 0.11], opacity: 0.975, sheen: 0.7 }, shadow: { y: 14, blur: 40, a: 0.8 } },
    "drawer-s": { ...brass, radius: 7, frame: 8, bevel: 3.4, bead: 1.8, fill: { kind: "glass", color: [0.10, 0.105, 0.11], opacity: 0.975, sheen: 0.7 }, shadow: { y: 10, blur: 28, a: 0.8 } },
    key: { ...brass, rough: 0.4, wear: 0.9, patina: 0.5, radius: 999, frame: 6.5, bevel: 3.4, bead: 1.6, fill: lacquer([0.036, 0.036, 0.040]), shadow: { y: 5, blur: 9, a: 0.75 }, lamp: { x: 32, y: 13, r: 3.4, color: [1, 0.62, 0.16] }, press: true },
    chip: { ...steel, radius: 4, frame: 3.6, bevel: 2.4, bead: 1.1, fill: lacquer([0.040, 0.041, 0.045]), press: true },
    go: { metal: "copper", rough: 0.4, wear: 0.85, patina: 0.3, radius: 999, frame: 6, bevel: 3.4, bead: 1.6, fill: { kind: "enamel", color: [0.56, 0.10, 0.05] }, shadow: { y: 3, blur: 8, a: 0.55 }, press: true },
    plate: { ...steel, radius: 4, frame: 3.6, bevel: 2.4, bead: 1.1, fill: lacquer() },
    dial: { ...brass, rough: 0.4, wear: 0.9, patina: 0.6, radius: 999, frame: 9, bevel: 4.5, bead: 2.2, fill: { kind: "dial", color: [0.90, 0.86, 0.72] }, shadow: { y: 8, blur: 18, a: 0.75 } },
    clock: { ...brass, rough: 0.4, wear: 0.9, patina: 0.6, radius: 999, frame: 9, bevel: 4.5, bead: 2.2, fill: { kind: "dial", clock: true, color: [0.90, 0.86, 0.72] }, shadow: { y: 8, blur: 18, a: 0.75 } },
  },

  /* A key struck in the box, her words arriving, a message sent: the machine answers each. */
  signal(core, kind, value) {
    if (!M) return;
    if (kind === "key") {
      const ch = String(value && value.ch != null ? value.ch : value || "").slice(-1).toLowerCase(), i = SLOT.indexOf(ch), code = ch ? ch.charCodeAt(0) : 0;
      M.keys++;
      strike(i >= 0 ? (i / 25) * 2 - 1 : hash(code + M.keys) * 2 - 1);
      step(0, 1);
      if (ch.trim()) M.lamp[(code * 7 + Math.round(M.rot[0].t) * 5 + Math.round(M.rot[1].t) * 3) % 24] = 1.15;      // the letter comes out as another letter's lamp
      const len = value && Number.isFinite(value.len) ? value.len : M.keys;
      if (ch === "\n") feed(); else M.car.t = -1 + 2 * ((len % 64) / 64);
    } else if (kind === "sent") { feed(); for (let i = 0; i < 8; i++) M.rot[i].t += 1 + (i % 3); for (let i = 0; i < 24; i++) M.lamp[i] = Math.max(M.lamp[i], 0.5 + 0.5 * hash(i + M.keys)); M.keys = 0; }
    else if (kind === "delta") { if (M.t - M.lastBar > 0.05) { strike(hash(M.t * 91.7) * 2 - 1, 0.9); M.lamp[Math.floor(hash(M.t * 37.1) * 24)] = 1; if (M.car.t > 0.94) feed(); else M.car.t += 0.04; step(4, 1); } }
  },

  update(core, dt) {
    if (!M || M.core !== core) { M = fresh(); M.core = core; }
    const ch = core.ch, ph = core.phase; M.t += dt;
    const voice = ch.voice.x, hear = clamp(ch.hear.x, 0, 1.2);
    // how fast the room runs: it stops to listen, races to think, and jams on an error
    M.rate.t = ph === "listening" ? 0 : ph === "error" ? 0 : ph === "thinking" ? 4.4 : ph === "speaking" ? 1.9 : ph === "open" ? 1.25 : 1;
    pull(M.rate, dt, ph === "listening" || ph === "error" ? 0.9 : 0.42, 1);
    const rate = Math.max(0, M.rate.x);
    M.run += dt * rate * 0.42; M.belt += dt * rate * 62; M.reel += dt * rate * 0.20;
    // the rotor wheels: the first of each bank is driven a notch at a time, like a clock; every sixth notch carries
    for (let b = 0; b < 2; b++) { M.tick[b] -= dt * rate; if (M.tick[b] <= 0) { M.tick[b] += b ? 1.9 : 1.15; step(b * 4, 1); } }
    for (const r of M.rot) pull(r, dt, 7.5, 0.5);
    pull(M.car, dt, M.car.t < M.car.x - 0.5 ? 3.2 : 9, 0.8); pull(M.lever, dt, 2.4, 0.9); pull(M.knob, dt, 4, 0.75); pull(M.spool, dt, 5, 0.9);
    // the lamps
    const L = M.lamp, fade = Math.exp(-dt / (ph === "thinking" ? 0.16 : 0.3));
    for (let i = 0; i < 24; i++) L[i] *= fade;
    M.red = -1;
    if (ph === "error") { for (let i = 0; i < 24; i++) L[i] *= 0.8; M.red = 23; }
    else if (ph === "listening") { for (let i = 0; i < 24; i++) { const c = Math.abs((i % 12) - 5.5) / 6; L[i] = Math.max(L[i], 0.10 + (c < 0.12 + hear * 0.95 ? 0.25 + 0.6 * hear : 0)); } }
    else if (ph === "thinking") { M.chase += dt * 15; const a = Math.floor(M.chase) % 24, snake = (k) => (k < 12 ? k : 35 - k); for (let j = 0; j < 2; j++) for (let t = 0; t < 5; t++) { const i = snake((a + j * 12 - t + 24) % 24); L[i] = Math.max(L[i], 1 - t * 0.2); } }
    else if (ph === "speaking") { const up = voice > 0.3; if (up && !M.beatUp) { const n = 4 + Math.floor(hash(M.t * 5.1) * 5); for (let k = 0; k < n; k++) L[Math.floor(hash(M.t * 13.7 + k * 3.1) * 24)] = 0.7 + 0.45 * voice; strike(hash(M.t * 17.3) * 2 - 1, 0.85); if (M.car.t > 0.94) feed(); else M.car.t += 0.05; } M.beatUp = up; for (let i = 0; i < 24; i++) L[i] = Math.max(L[i], 0.07); }
    else { M.idleAt -= dt; if (M.idleAt <= 0) { M.idleAt = 3.4; M.idleLamp = Math.floor(hash(M.t * 2.9) * 24); } const u = 1 - M.idleAt / 3.4; L[M.idleLamp] = Math.max(L[M.idleLamp], 0.62 * Math.sin(Math.PI * clamp(u * 1.25)) ** 2); }
    for (let i = M.bars.length - 1; i >= 0; i--) { M.bars[i].t += dt / 0.17; if (M.bars[i].t >= 1) M.bars.splice(i, 1); }
  },

  lights(f) {
    const box = f.box("ember"); if (!box) return [];
    const r = heroRect(box, f.view.shape), eyes = at(r, [1348, 543]), board = at(r, BOARD), lean = Math.max(0, f.ch.lean), alarm = f.ch.alarm;
    let lamps = 0; if (M) for (let i = 0; i < 24; i++) lamps += Math.abs(M.lamp[i]); lamps /= 24;
    const gutter = alarm * (0.45 + 0.55 * Math.sin(f.t * 21) * Math.sin(f.t * 6.7));
    return [
      // the lamp over the desk: it dims while she listens and gutters when something fails
      { x: f.view.w * 0.5, y: box.y + box.h * 0.9, z: 300 * f.k, reach: Math.max(f.view.w * 0.55, f.view.h * 0.7), color: [1, 0.86, 0.64], power: (1.15 - 0.55 * lean + 0.10 * f.ch.work + 0.22 * f.ch.voice) * (1 - 0.6 * gutter) },
      { x: eyes[0], y: eyes[1], z: r[2] * 0.16, reach: r[2] * 0.36, color: [1, 0.62, 0.22], power: 0.25 + 1.5 * f.ch.eye },
      { x: board[0], y: board[1], z: r[2] * 0.10, reach: r[2] * 0.42, color: M && M.red >= 0 ? [1, 0.12, 0.05] : [1, 0.58, 0.20], power: M && M.red >= 0 ? 0.5 + 0.4 * Math.sin(f.t * 5) : 0.1 + 2.6 * lamps },
      { x: f.view.w * 0.5, y: f.view.h * 1.15, z: 260, reach: f.view.w * 0.5, color: [1, 0.10, 0.04], power: 0.8 * alarm * (0.6 + 0.4 * Math.sin(f.t * 5)) },
    ];
  },

  build(f) {
    const box = f.box("ember"), W = f.view.w, H = f.view.h, lean = Math.max(0, f.ch.lean), alarm = f.ch.alarm, still = f.reduced || !M;
    const run = still ? 0.6 : M.run, belt = still ? 0 : M.belt;
    // the room: two halves, each held to its own edge so the cabinets stand whole at any shape of window. A window
    // wider than the picture takes it in one piece.
    const gain = 0.86 - 0.40 * lean + 0.10 * f.ch.work - 0.34 * alarm, tint = [1 + 0.25 * alarm, 0.98 - 0.12 * alarm, 0.96 - 0.16 * alarm], zoom = 1.045;
    const fog = { amount: 0.05 + 0.03 * f.ch.work, scale: 1.0, drift: 0.014, lift: 0.6, color: [0.10, 0.09, 0.075] }, soft = f.tier === "phone" ? 0.2 : 0.4;
    const su = (W / 2 / H) / (ROOM[0] / ROOM[1]) / zoom, halves = su < 0.5 ? 2 : 1;
    for (let i = 0; i < halves; i++) {
      const it = f.plate({ tex: "room", size: ROOM, rect: halves === 2 ? [i * Math.floor(W / 2), 0, i ? W - Math.floor(W / 2) : Math.floor(W / 2), H] : [0, 0, W, H], focus: halves === 2 ? [i ? 1 - 0.010 - su / 2 : 0.010 + su / 2, 0.5] : [0.5, 0.5], depth: 0.3, zoom, gain, tint, soft, light: 0.55, clear: i === 0, fog });
      it.prog = "room";
      Object.assign(it.u, { uSrc: ROOM, uCab: CABS.flat(), uCabG: [DRUM_R, POST[0], POST[1], POST[2]], uFly: FLY.flatMap((w, k) => [w[0], w[1], w[2], run * 1.6 * (k ? -1 : 1)]), uBelt: BELTS.flat(), uRun: [run * 2.0, belt, 1, clamp(f.ch.work * 1.25 - 0.05) * (1 - alarm)] });
    }
    if (!box) return;
    const sh = f.shift(0.8), r0 = heroRect(box, f.view.shape), r = [r0[0] + sh[0], r0[1] + sh[1], r0[2], r0[3]];
    // the front of the machine under the paper. It is drawn before her, so the crown's foot stands in front of the apron's top
    const win = f.part("window"), keys = f.parts("key").filter((k) => !k.hidden);
    if (win && win.show > 0.01 && f.view.shape !== "low") {
      const tall = f.view.shape === "tall", cx = win.x + win.w / 2 + f.glass[0], yb = win.y + win.h + f.glass[1], hw = win.w / 2;
      const keyTop = keys.length ? Math.min(...keys.map((k) => k.y)) + f.glass[1] : H, gap = clamp(keyTop - yb, 16, 90), k = gap / (tall ? 25 : 57);
      const bars = new Array(24).fill(0); if (M) M.bars.forEach((b, i) => { const t = b.t, go = t < 0.34 ? (t / 0.34) ** 1.6 : t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) / 0.5) ** 1.4; bars[i * 4] = b.slot; bars[i * 4 + 1] = go; bars[i * 4 + 2] = b.k * clamp(t * 14) * clamp((1 - t) * 6); });
      const top = tall ? 0 : 30 * k;
      f.custom("desk", { rect: [Math.max(0, cx - hw - 58 * k), yb - top, Math.min(W, cx + hw + 58 * k) - Math.max(0, cx - hw - 58 * k), H - yb + top], blend: "premul",
        u: { uPaper: [cx, yb, hw, k], uCar: [M ? clamp(M.car.x, -1, 1) : -1, M ? clamp(M.lever.x, 0, 1) : 0, M ? M.knob.x : 0, M ? M.spool.x : 0], uShow: [win.show, tall ? 0 : 1, tall ? 0 : 1, H - yb + 12], uBar: bars } });
    }
    // the crown
    const pose = f.pose, turn = 0.62, uv = (p) => [p[0] / HERO[0], p[1] / HERO[1]];
    const lamp = new Array(24).fill(0), turns = new Array(8).fill(0);
    if (M) { for (let i = 0; i < 24; i++) lamp[i] = (M.red === i ? -(0.55 + 0.45 * Math.sin(f.t * 5)) : M.lamp[i]); for (let i = 0; i < 8; i++) { const x = M.rot[i].x; turns[i] = (x - Math.floor(x)) * TOOTH; } }
    const reel = still ? 0.4 : M.reel;
    const u = { uBox: r, uView: [W, H], uRot: [pose.yaw.x * turn, pose.pitch.x * turn, pose.roll.x * turn], uGeo: [0.115, 2.8, HERO[1] / HERO[0], 0], uPivot: [0.4955, 0.42, 0.5], uTime: f.t,
      uFire: [0.97 - 0.42 * lean - 0.36 * alarm + 0.06 * f.ch.work, f.ch.eye, f.ch.mouth, 1], uEye: [...uv(EYE_L), 0.050, 0.089, ...uv(EYE_R), 0.050, 0.089], uMouth: [...uv(MOUTH), 0.066, 0.050],
      uGaze: [0, 0, pose.blink], uHot: [1, 0.60, 0.20], uCool: [0.30, 0.42, 0.40], uCoolDir: [-0.5 - f.cam.x * 0.5, -0.5, 0.7, 0.22], uKey: [-0.35 - f.cam.x * 0.6, -0.62 - f.cam.y * 0.3, 0.7, 0.55],
      uSrc: HERO, uSpin: SPINS.flatMap((s) => [s[0], s[1], s[2], reel * s[3]]), uBank: BANKS.flat(), uBankG: BANK_G, uTurn: turns, uLampG: LAMP_G, uLampR: [LAMP_R[0], LAMP_R[1], 0, 0], uLamp: lamp };
    const item = { prog: "hero", target: "scene", mesh: { grid: f.tier === "phone" ? [128, 72] : [208, 117] }, blend: "premul", depth: 2, tex: { uA: "hero", uB: "blaze", uAux: "aux" } };
    f.push({ ...item, u: { ...u, uJaw: [JAW.y, JAW.depth, 0, 0] } });
    f.push({ ...item, u: { ...u, uJaw: [JAW.y, JAW.depth, JAW.open * f.ch.jaw, 1] } });      // her jaw, over the rest of her
  },

  setup(core) {
    M = fresh(); M.core = core;
    // dust in the light of the lamp
    core.emitter({ kind: 2, max: 46, layer: "front", depth: 1.6, fadeIn: 0.25, fadeOut: 0.6, warm: 200,
      rate: () => 2.4,
      spawn(f) { return { x: f.view.w * (0.2 + 0.6 * f.random()), y: f.random() * f.view.h * 0.75, vx: (f.random() - 0.5) * 7, vy: 1.5 + 4 * f.random(), life: 9 + 8 * f.random(), size: (1.0 + 2.6 * f.random() * f.random()) * f.k + 0.4, color: [1, 0.86, 0.62], a: 0.06 + 0.09 * f.random() }; } });
  },
};
