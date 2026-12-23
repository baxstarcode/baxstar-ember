/* Ember stage: every GLSL program the engine knows, as plain text.
   WebGL2 (GLSL ES 3.00). No DOM and no GL here, so tools/stage can read this file from Node
   and run the same programs in a headless renderer. A place may add programs of its own in
   its scene file (scene.shaders); they are compiled the same way.

   Conventions shared by all programs
   - positions are CSS pixels, origin top left, y down; uView is the viewport in CSS pixels
   - colour maths is done on display-referred values (the plates are photographs of paint)
   - every fragment shader writes premultiplied alpha
   - lights: uLP[i] = (x, y, height above the page, reach), uLC[i] = (r, g, b, unused) */

const HEAD = `#version 300 es
precision highp float;
precision highp sampler2D;
`;

const NOISE = `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
vec2 hash22(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.xx + p3.yz) * p3.zy); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash12(i), hash12(i+vec2(1.0,0.0)), f.x), mix(hash12(i+vec2(0.0,1.0)), hash12(i+vec2(1.0,1.0)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a*vnoise(p); p = p*2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
float lum(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`;

const LIGHTS = `
uniform vec4 uLP[4];
uniform vec4 uLC[4];
uniform vec3 uAmb;
uniform vec3 uSky;       // what polished metal and glass mirror from overhead
`;

/* ---------- a picture in a box: the far wall of a place ---------- */
const PLATE_VS = HEAD + `
in vec2 aPos;
uniform vec4 uRect; uniform vec2 uView;
out vec2 vQ; out vec2 vW;
void main(){ vQ = aPos; vW = uRect.xy + aPos*uRect.zw; gl_Position = vec4(vW.x/uView.x*2.0-1.0, 1.0-vW.y/uView.y*2.0, 0.0, 1.0); }
`;
const PLATE_FS = HEAD + NOISE + LIGHTS + `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uUV;        // scale.xy, offset.xy : box (0..1) to texture
uniform vec4 uTone;      // gain, softness (mip bias), light response, alpha
uniform vec3 uTint;
uniform vec4 uFade;      // fade to black over this many px at left, top, right, bottom of the box
uniform vec4 uRect;
uniform vec4 uFog;       // amount, scale, drift, lift near lights
uniform vec3 uFogC;
uniform vec4 uHaze;      // centre.xy (px), radius (px), strength (uv)
uniform float uTime;
void main(){
  vec2 uv = vQ*uUV.xy + uUV.zw;
  vec2 hz = vW - uHaze.xy; float hk = uHaze.w * exp(-dot(hz,hz)/(uHaze.z*uHaze.z));
  uv += hk * (vec2(vnoise(vW*0.035 + vec2(0.0, uTime*1.7)), vnoise(vW*0.035 + vec2(31.0, uTime*1.3))) - 0.5);
  vec3 c = textureLod(uTex, uv, uTone.y).rgb * uTint * uTone.x;
  vec3 glow = vec3(0.0); float near = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 d = (uLP[i].xy - vW) / uLP[i].w; float a = 1.0/(1.0 + dot(d,d)*3.0);
    glow += uLC[i].rgb * a; near += a * lum(uLC[i].rgb);
  }
  c += c * glow * uTone.z;
  float f = fbm(vW*uFog.y*0.01 + vec2(uTime*uFog.z, -uTime*uFog.z*0.4)) * fbm(vW*uFog.y*0.023 - vec2(uTime*uFog.z*0.7, 0.0));
  c += (uFogC + glow*uFog.w) * f * uFog.x;
  vec2 p = vQ*uRect.zw; vec2 q = uRect.zw - p;
  float k = 1.0;
  if (uFade.x > 0.0) k *= smoothstep(0.0, uFade.x, p.x);
  if (uFade.y > 0.0) k *= smoothstep(0.0, uFade.y, p.y);
  if (uFade.z > 0.0) k *= smoothstep(0.0, uFade.z, q.x);
  if (uFade.w > 0.0) k *= smoothstep(0.0, uFade.w, q.y);
  o = vec4(c*k*uTone.w, uTone.w);
}
`;

/* ---------- Ember: a picture raised into a relief by its depth map, lit two ways ----------
   uAux holds three grey tiles side by side: depth | moving jaw | cut-out behind the jaw. */
const HERO_VS = HEAD + `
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
const HERO_FS = HEAD + NOISE + `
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
uniform vec4 uSpin[2];   // a round part that turns in place: centre.xy, radius (u), angle
float tile(float i, vec2 uv){ return texture(uAux, vec2((clamp(uv.x, 0.004, 0.996) + i)/3.0, uv.y)).r; }
float ell(vec2 uv, vec4 r, float soft){ vec2 d = (uv - r.xy)/r.zw; return 1.0 - smoothstep(1.0 - soft, 1.0 + soft, length(d)); }
vec2 spin(vec2 uv){
  for (int i = 0; i < 2; i++) {
    vec4 s = uSpin[i]; if (s.z <= 0.0) continue;
    vec2 d = vec2(uv.x - s.x, (uv.y - s.y)*uGeo.z); float r = length(d);
    if (r < s.z) { float k = 1.0 - smoothstep(s.z*0.9, s.z, r); float a = s.w*k; float c = cos(a), sn = sin(a);
      d = vec2(d.x*c - d.y*sn, d.x*sn + d.y*c); uv = vec2(s.x + d.x, s.y + d.y/uGeo.z); }
  }
  return uv;
}
void main(){
  vec2 uv = spin(vUV);
  float jawM = tile(1.0, vUV), cutM = tile(2.0, vUV);
  vec4 A = texture(uA, uv);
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

/* ---------- a flat piece: gears, far wheels, near pipes ---------- */
const SPRITE_VS = HEAD + `
in vec2 aPos;
uniform mat4 uM; uniform vec2 uSize; uniform vec2 uView;
out vec2 vQ; out vec2 vW;
void main(){ vQ = aPos; vec4 p = uM * vec4(aPos*uSize, 0.0, 1.0); vW = p.xy/p.w;
  gl_Position = vec4(p.x/uView.x*2.0 - p.w, p.w - p.y/uView.y*2.0, 0.0, p.w); }
`;
const SPRITE_FS = HEAD + LIGHTS + `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uUVR;       // x, y, w, h of the piece in its texture
uniform vec4 uTint;      // rgb, alpha
uniform vec4 uOpt;       // light response, mip bias, turn (radians, about the middle), add (1 = light only)
void main(){
  vec2 q = vQ - 0.5; float c = cos(uOpt.z), s = sin(uOpt.z); q = vec2(q.x*c + q.y*s, -q.x*s + q.y*c) + 0.5;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) discard;
  vec4 t = textureLod(uTex, uUVR.xy + q*uUVR.zw, uOpt.y);
  vec3 glow = uAmb;
  for (int i = 0; i < 4; i++) { vec2 d = (uLP[i].xy - vW)/uLP[i].w; glow += uLC[i].rgb/(1.0 + dot(d,d)*3.0); }
  vec3 c3 = t.rgb * uTint.rgb * mix(vec3(1.0), glow, uOpt.x);
  o = vec4(c3, t.a*(1.0 - uOpt.w)) * uTint.a;
}
`;

/* ---------- furniture: frames, glass, paper, plates and keys drawn from distance fields ----------
   One rectangle with rounded corners. From the outside in: a bevel, a flat band that can carry
   rivets and corner plates, a bead, then the fill. Nothing is a picture, so it is sharp at any size
   and every pixel has a true normal for the lights. */
const PANEL_VS = HEAD + `
in vec2 aPos;
uniform mat4 uM; uniform vec2 uSize; uniform vec2 uView; uniform float uGrow;
out vec2 vP; out vec2 vW;
void main(){ vP = aPos*(uSize + 2.0*uGrow) - uGrow; vec4 p = uM * vec4(vP, 0.0, 1.0); vW = p.xy/p.w;
  gl_Position = vec4(p.x/uView.x*2.0 - p.w, p.w - p.y/uView.y*2.0, 0.0, p.w); }
`;
const PANEL_FS = HEAD + NOISE + LIGHTS + `
in vec2 vP; in vec2 vW; out vec4 o;
uniform vec2 uSize; uniform vec2 uView; uniform vec2 uCam; uniform float uTime; uniform float uPx; uniform float uSeed;
uniform vec4 uShape;     // corner radius, frame width, bevel width, bead width
uniform vec4 uRivet;     // pitch, radius, distance from the outer edge, kind (0 none, 1 dome, 2 hex, 3 slotted)
uniform vec4 uGusset;    // corner plate length, bolt radius, on, rise
uniform vec4 uFrameA;    // metal (0 brass, 1 iron, 2 copper, 3 wood, 4 black steel), roughness, wear, patina
uniform vec3 uFrameC;
uniform vec4 uFillA;     // kind (0 none, 1 smoked glass, 2 frost, 3 paper, 4 wood, 5 metal plate, 6 enamel), opacity, sheen, scale
uniform vec4 uFillC;     // rgb, extra (ruled line height for paper, plank height for wood, how clean a plate's face is)
uniform vec4 uState;     // pressed, hover, lamp level, alpha
uniform vec4 uDial;      // fill 7 only. A gauge: needle 0..1, -, -, 0. A clock: hour, minute, second hand in radians (second < 0 hides it), 1
uniform vec4 uLamp;      // x, y, radius, on
uniform vec3 uLampC;
uniform sampler2D uScene;
uniform sampler2D uMat;  // a picture of the place's own metal, repeating (optional)
uniform vec4 uMatA;      // on, size of one repeat in px, gain, how much of the metal's colour it replaces
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
struct Mat { vec3 alb; float rough; float metal; float aged; };
Mat metalOf(float id, vec2 p, float cav, float edge, vec4 A, vec3 tint){
  float n1 = fbm(p*0.021 + uSeed*7.0), n2 = fbm(p*0.13 + 31.0 + uSeed*3.0), n3 = vnoise(p*1.9 + uSeed);
  vec3 alb; float rough; float metal = 1.0, aged = 0.0;
  if (id < 0.5) {
    // Aged brass, as on the first test plate: a muted yellow-brown that wanders a little toward olive and toward
    // copper, grime in the corners, verdigris in patches, bare metal only on worn edges. Its shine is broad, not a mirror's.
    float n4 = fbm(p*0.0065 + 11.0 + uSeed*5.0);
    alb = mix(vec3(0.30, 0.25, 0.165), vec3(0.68, 0.60, 0.43), 0.12 + 0.88*(n1*0.6 + n2*0.4));
    alb = mix(alb, alb*vec3(0.90, 1.03, 0.92), smoothstep(0.42, 0.70, n4));
    alb = mix(alb, alb*vec3(1.10, 0.90, 0.78), smoothstep(0.58, 0.30, n4)*0.7);
    vec3 pat = mix(vec3(0.115, 0.085, 0.055), vec3(0.20, 0.26, 0.20), smoothstep(0.56, 0.78, n2));
    alb = mix(alb, pat, clamp(A.w*(cav*0.95 + smoothstep(0.50, 0.74, n1)*0.5), 0.0, 0.9));
    alb = mix(alb, vec3(0.88, 0.80, 0.62), edge*A.z*0.62);
    rough = mix(0.40, 0.78, n2) - edge*0.15; metal = 0.62; aged = 1.0;
  } else if (id < 1.5) {
    alb = mix(vec3(0.085, 0.08, 0.075), vec3(0.20, 0.185, 0.17), n1*0.6 + n2*0.4);
    alb = mix(alb, vec3(0.30, 0.13, 0.05), clamp(A.w*(cav*0.8 + smoothstep(0.6, 0.8, n2)*0.5), 0.0, 0.8));
    alb = mix(alb, vec3(0.46, 0.44, 0.42), edge*A.z);
    rough = mix(0.42, 0.78, n2) - edge*0.15;
  } else if (id < 2.5) {
    alb = mix(vec3(0.50, 0.22, 0.11), vec3(0.83, 0.45, 0.26), n1*0.6 + n2*0.4);
    alb = mix(alb, mix(vec3(0.16, 0.08, 0.05), vec3(0.20, 0.42, 0.36), smoothstep(0.55, 0.75, n2)), clamp(A.w*(cav + smoothstep(0.5, 0.75, n1)*0.5), 0.0, 0.9));
    alb = mix(alb, vec3(1.0, 0.66, 0.45), edge*A.z);
    rough = mix(0.28, 0.6, n2);
  } else if (id < 3.5) {
    float g = fbm(vec2(p.x*0.018 + uSeed*5.0, p.y*0.42)) * 0.7 + 0.3*fbm(vec2(p.x*0.06, p.y*1.6));
    alb = mix(vec3(0.085, 0.052, 0.03), vec3(0.30, 0.19, 0.105), g);
    alb *= 1.0 - 0.35*cav; alb = mix(alb, vec3(0.42, 0.30, 0.19), edge*A.z*0.6);
    rough = 0.82; metal = 0.0;
  } else {
    alb = mix(vec3(0.045, 0.045, 0.05), vec3(0.11, 0.105, 0.10), n1*0.5 + n2*0.5);
    alb = mix(alb, vec3(0.5, 0.48, 0.44), edge*A.z);
    rough = mix(0.3, 0.55, n2);
  }
  alb *= 0.92 + 0.16*n3;
  if (uMatA.x > 0.5) {
    // the place's own metal: its stains and its colour, with the dirt in the corners and the worn edges still worked out here
    vec3 t = texture(uMat, p/uMatA.y + uSeed*vec2(3.7, 6.1)).rgb*uMatA.z;
    t *= 1.0 - 0.55*cav*A.w; t = mix(t, t*1.35 + 0.04, edge*A.z*0.6);
    alb = mix(alb, t, uMatA.w);
  }
  return Mat(alb*tint, clamp(rough*A.y*2.0, 0.08, 1.0), metal, aged);
}
vec3 shade(Mat m, vec3 N, float ao){
  vec3 V = normalize(vec3(-uCam*0.25, 1.0));
  vec3 F0 = mix(vec3(0.04), m.alb, m.metal), dif = m.alb*(1.0 - 0.62*m.metal);
  float up = -N.y;
  // Old brass shows its own colour: a lamp tints it less than it tints the air, and the room's soft light does more of
  // the work than any one lamp. Without this a brass frame near a fire is an orange outline.
  float keep = 1.0 - 0.6*m.aged;
  // the room's own soft light from in front and above, so a piece far from the fire still reads as what it is made of
  vec3 soft = uAmb*(1.2 + 1.6*up) + uSky*((0.20 + 0.16*up)*(0.55 + 0.45*N.z) + m.aged*(0.14 + 0.46*max(up, 0.0)));
  vec3 col = dif * mix(vec3(lum(soft)), soft, keep) * (1.0 + 1.2*m.aged) * ao;
  float sh = mix(150.0, 7.0, m.rough);
  for (int i = 0; i < 4; i++) {
    vec3 Lv = vec3(uLP[i].xy - vW, uLP[i].z); float d = length(Lv); vec3 L = Lv/d;
    float att = 1.0/(1.0 + (d*d)/(uLP[i].w*uLP[i].w));
    float nl = max(dot(N, L), 0.0); vec3 H = normalize(L + V);
    float sp = pow(max(dot(N, H), 0.0), sh) * (sh + 8.0)/52.0;
    vec3 lc = mix(vec3(lum(uLC[i].rgb)), uLC[i].rgb, keep);
    col += lc * att * (dif*nl*0.9 + F0*(sp*nl*1.9 + nl*0.30)) * ao;
  }
  // what the metal mirrors: a soft light overhead, the fire below, and the room itself
  vec3 R = reflect(-V, N); float ru = -R.y;
  vec3 room = uSky*(0.30 + 1.25*smoothstep(-0.25, 0.85, ru)) + uLC[0].rgb*0.22*smoothstep(0.05, 0.95, -ru);
  vec2 suv = gl_FragCoord.xy/(uView*uPx) + R.xy*vec2(0.11, -0.11)*(0.35 + m.rough);
  room += texture(uScene, clamp(suv, 0.002, 0.998)).rgb * 1.1;
  col += mix(vec3(lum(room)), room, keep) * F0 * (1.05 - 0.6*m.rough) * ao * m.metal;
  return col;
}
// the cross-section of a frame, from its outer edge (t = 0) to the glass (t = fw); 1 is the top of the rails
float prof(float t, float fw, float bw, float bead){
  float rail = max(fw*0.17, 2.2), st = 1.5;
  float h = sin(clamp(t/bw, 0.0, 1.0)*1.5708);
  float chA = bw + rail, chB = fw - bead - rail*0.7;
  float ch = smoothstep(chA, chA + st, t)*(1.0 - smoothstep(chB - st, chB, t));
  h -= 0.46*ch;
  float bx = clamp((t - (fw - bead))/max(bead, 0.01), 0.0, 1.0);
  h += 0.24*sin(bx*3.1416)*step(fw - bead, t);
  h -= 2.6*smoothstep(fw - bead*0.36, fw, t);
  return h;
}
// a fastener at q (px from its middle): adds to the normal, returns (inside, shade)
vec2 fastener(vec2 q, float r, float kind, float seed, inout vec3 N){
  float l = length(q); if (l > r*2.0) return vec2(0.0, 1.0);
  float ring = smoothstep(r*1.9, r*1.02, l)*0.42;
  if (l > r) return vec2(0.0, 1.0 - ring);
  if (kind < 1.5) { N = normalize(vec3(q/r*0.95, sqrt(max(1.0 - l*l/(r*r), 0.05)))); return vec2(1.0, 1.0); }
  if (kind < 2.5) {
    float a = atan(q.y, q.x) + seed*6.28, seg = 1.0472, h = cos(floor(0.5 + a/seg)*seg - a)*l;
    float edge = smoothstep(r*0.70, r*0.86, h);
    float af = floor(0.5 + a/seg)*seg - seed*6.28;
    N = normalize(vec3(vec2(cos(af), sin(af))*edge*0.9, 1.0));
    float dim = smoothstep(r*0.30, r*0.22, l); N = normalize(N + vec3(-q/r*dim*1.2, 0.0));
    return vec2(1.0, 1.0 - 0.25*dim - 0.2*step(r*0.86, h));
  }
  float a = seed*3.14; vec2 ax = vec2(cos(a), sin(a)); float across = abs(dot(q, vec2(-ax.y, ax.x)));
  N = normalize(vec3(q/r*0.8, sqrt(max(1.0 - l*l/(r*r), 0.05))));
  float slot = 1.0 - smoothstep(r*0.10, r*0.2, across);
  return vec2(1.0, 1.0 - 0.75*slot);
}
void main(){
  vec2 hs = uSize*0.5, c = vP - hs;
  float d = sdBox(c, hs, uShape.x);
  float aa = 0.6/uPx;
  float cov = 1.0 - smoothstep(-aa, aa, d);
  if (cov <= 0.0) discard;
  float fw = uShape.y, bw = max(uShape.z, 0.01), bead = uShape.w, t = -d;
  float press = uState.x;
  vec3 col;
  if (t < fw || (uFillA.x > 4.5 && uFillA.x < 6.5)) {
    // ---- the metal (or wood) of the frame; kinds 5 and 6 are all frame, with a plate inside
    vec2 ex = vec2(0.75, 0.0);
    vec2 g = vec2(sdBox(c + ex.xy, hs, uShape.x) - sdBox(c - ex.xy, hs, uShape.x), sdBox(c + ex.yx, hs, uShape.x) - sdBox(c - ex.yx, hs, uShape.x));
    g = g/max(length(g), 1e-4);
    float H0 = bw*0.8, cav = 0.0, edge = 0.0;
    float e1 = 0.6, h0 = prof(t, fw, bw, bead), hA = prof(t - e1, fw, bw, bead), hB = prof(t + e1, fw, bw, bead);
    float dh = (hB - hA)/(2.0*e1)*H0, curv = (hA + hB - 2.0*h0)/(e1*e1);
    edge = clamp(-curv*1.4, 0.0, 1.0) + (1.0 - smoothstep(0.0, bw*0.3, t))*0.5;
    cav = clamp(curv*1.2, 0.0, 1.0) + (1.0 - smoothstep(0.35, 0.75, h0))*0.55*step(bw, t);
    cav = clamp(cav, 0.0, 1.0);
    // a plate (fill 5) may ask for a clean face: dirt only where it meets its rim (extra, 0 to 1)
    if (uFillA.x > 4.5 && uFillA.x < 5.5) cav *= 1.0 - 0.88*clamp(uFillC.a, 0.0, 1.0)*smoothstep(0.0, 9.0, t - fw);
    vec3 N = normalize(vec3(g*dh*(1.0 - 1.7*press), 1.0));
    float ao = 1.0 - 0.6*cav;
    // which side of the frame is this
    float dxe = hs.x - abs(c.x), dye = hs.y - abs(c.y);
    bool horiz = dye < dxe; float sx = c.x < 0.0 ? -1.0 : 1.0, sy = c.y < 0.0 ? -1.0 : 1.0;
    float gus = 0.0;
    if (uGusset.z > 0.5 && fw > 1.0) {
      float gl = uGusset.x, run = horiz ? dxe : dye;      // distance along the arm from the corner
      float gusIn = 1.0 - smoothstep(gl - 1.0, gl + 1.0, run);
      float inBand = step(bw*0.6, t)*step(t, fw - bead*0.5);
      gus = gusIn*inBand;
      float end = exp(-pow((run - gl)/1.6, 2.0))*inBand;
      vec2 along = horiz ? vec2(-sx, 0.0) : vec2(0.0, -sy);
      N = normalize(N + vec3(along*end*0.9, 0.0)); ao *= 1.0 - 0.3*end*step(gl, run);
      edge = max(edge, end*0.8);
      vec2 rc = vec2(sx*(hs.x - fw*0.5), sy*(hs.y - fw*0.5));
      vec2 f1 = fastener(c - rc, uGusset.y, 2.0, hash12(rc + uSeed), N);
      vec2 rc2 = horiz ? vec2(sx*(hs.x - gl + uGusset.y*1.9), sy*(hs.y - fw*0.5)) : vec2(sx*(hs.x - fw*0.5), sy*(hs.y - gl + uGusset.y*1.9));
      vec2 f2 = fastener(c - rc2, uGusset.y*0.8, 3.0, hash12(rc2 + uSeed), N);
      ao *= f1.y*f2.y; edge = max(edge, max(f1.x, f2.x)*0.5);
    }
    if (uRivet.w > 0.5 && fw > 1.0 && gus < 0.5) {
      float keep = (uGusset.z > 0.5 ? uGusset.x : uShape.x + fw) + uRivet.y*1.5;
      float half_ = (horiz ? hs.x : hs.y) - keep, s = horiz ? c.x : c.y;
      if (half_ > uRivet.x*0.4 && abs(s) < half_) {
        float n = max(1.0, floor(2.0*half_/uRivet.x + 0.5)), sp = 2.0*half_/n;
        float k = floor((s + half_)/sp), sr = (fract((s + half_)/sp) - 0.5)*sp;
        float across = (horiz ? dye : dxe) - uRivet.z;
        vec2 q = horiz ? vec2(sr, sy*-across) : vec2(sx*-across, sr);
        vec2 f = fastener(q, uRivet.y, uRivet.w, hash12(vec2(k, horiz ? sy : sx*3.0) + uSeed), N);
        ao *= f.y; edge = max(edge, f.x*0.55);
      }
    }
    // hammer marks and scratches, too small to model
    vec2 hp = vP*0.11 + uSeed*3.0;
    N = normalize(N + vec3(vnoise(hp) - vnoise(hp + vec2(1.7, 0.0)), vnoise(hp) - vnoise(hp + vec2(0.0, 1.7)), 0.0)*0.22*uFrameA.y*2.0);
    float scr = smoothstep(0.93, 1.0, vnoise(vec2(vP.x*0.05 + vP.y*0.9, vP.y*0.03 - vP.x*0.4) + uSeed));
    Mat m = metalOf(uFrameA.x, vP, cav, clamp(edge, 0.0, 1.0), uFrameA, uFrameC);
    m.rough = clamp(m.rough - scr*0.15, 0.06, 1.0);
    if (uFillA.x > 4.5 && t >= fw) {
      // a plate inside the rim: enamel (6) takes the fill colour and a gloss, plate (5) stays metal
      float inner = smoothstep(0.0, 7.0, t - fw);
      if (uFillA.x > 5.5) { m.alb = uFillC.rgb*(0.9 + 0.2*fbm(vP*0.05 + uSeed)); m.metal = 0.0; m.rough = 0.22; m.aged = 0.0; }
      else { m.alb *= uFillC.rgb; }
      ao *= mix(0.6, 1.0, inner);
      N = normalize(vec3(N.xy*0.4, 1.0));
      if (uFillA.x < 5.5 && uFillA.w > 40.0) {
        float sx_ = (fract((vP.x + uSeed*90.0)/uFillA.w) - 0.5)*uFillA.w, ax_ = abs(sx_);
        float groove = 1.0 - smoothstep(0.6, 2.2, ax_);
        N = normalize(N + vec3(sign(sx_)*(1.0 - smoothstep(1.0, 3.2, ax_))*0.8, 0.0, 0.0)); ao *= 1.0 - 0.75*groove;
        vec2 rq = vec2(ax_ - 11.0, mod(vP.y - fw - 16.0, 46.0) - 23.0);
        vec2 fr = fastener(rq, 2.7, 1.0, 0.3, N); ao *= fr.y; m.alb = mix(m.alb, m.alb*1.5 + 0.03, fr.x);
      }
    }
    col = shade(m, N, ao);
    col *= 1.0 - 0.16*press; col += col*0.10*uState.y;
  } else {
    // ---- the fill
    vec2 fp = vP - fw; float it = t - fw;
    float inner = smoothstep(0.0, 16.0, it);
    vec2 suv = gl_FragCoord.xy/(uView*uPx);
    vec3 glow = vec3(0.0);
    for (int i = 0; i < 4; i++) { vec2 dd = (uLP[i].xy - vW)/uLP[i].w; glow += uLC[i].rgb/(1.0 + dot(dd,dd)*3.0); }
    if (uFillA.x < 0.5) discard;
    if (uFillA.x < 2.5) {
      vec3 behind = texture(uScene, suv).rgb;
      bool frost = uFillA.x > 1.5;
      vec2 fq = fp/max(uSize - 2.0*fw, vec2(1.0));
      behind = min(behind, vec3(0.8));                                   // a lamp behind dark glass is a glow, never a hole in it
      vec3 base = mix(behind*(frost ? vec3(0.7, 0.85, 0.95) : uFillC.rgb*3.4), uFillC.rgb*(frost ? 0.55 : 0.24), uFillA.y);
      base += uSky*uFillA.z*0.085*pow(1.0 - clamp(fq.y, 0.0, 1.0), 2.2)*(0.55 + 0.45*fbm(vW*0.006 + uSeed));      // the sky in the top of the pane
      float rim = min(min(fp.x, uSize.x - 2.0*fw - fp.x), uSize.y - 2.0*fw - fp.y);
      base *= (0.50 + 0.50*smoothstep(0.0, 24.0, fp.y))*(0.78 + 0.22*smoothstep(0.0, 14.0, rim));                 // the shadow of the rails
      float band = smoothstep(0.80, 1.0, sin((vW.x*0.85 + vW.y*0.5)*0.0031 + uCam.x*1.5 + uSeed*4.0));
      float dust = smoothstep(0.972, 1.0, vnoise(vP*0.7 + uSeed*13.0));
      float lit = smoothstep(2.4, 0.4, it);                                                       // the cut edge of the glass catches light
      vec3 refl = glow*0.035 + (uSky*0.7 + glow*0.5)*band*0.06*uFillA.z + glow*dust*0.07 + (uSky*0.45 + glow*0.4)*lit*0.6;
      if (frost) { float fr = fbm(fp*0.05 + uSeed*9.0)*fbm(fp*0.21); base += vec3(0.55, 0.75, 0.85)*fr*0.10*(1.0 - inner*0.7); }
      col = base*mix(0.5, 1.0, inner) + refl;
    } else if (uFillA.x < 3.5) {
      float fib = fbm(fp*vec2(0.8, 0.22) + uSeed*5.0), blot = fbm(fp*0.011 + uSeed);
      vec3 pc = uFillC.rgb*(0.96 + 0.04*fib)*mix(0.94, 1.0, blot);
      pc *= mix(0.86, 1.0, smoothstep(0.0, 30.0, it));
      if (uFillC.a > 1.0) pc *= 1.0 - 0.07*(1.0 - smoothstep(0.0, 1.1, abs(fract(fp.y/uFillC.a) - 0.5)*uFillC.a - (uFillC.a*0.5 - 1.2)));
      vec2 psz = uSize - 2.0*fw; float lk = lum(uAmb*1.6 + glow*0.55), lw = smoothstep(0.22, 1.25, lk);
      lw = min(lw, 0.22 + 0.78*smoothstep(1.0, 0.16, length((fp - vec2(0.32, -0.12)*psz.x)/psz.x)));      // the pool of a lamp hung over its upper left
      col = pc*mix(vec3(0.775, 0.80, 0.825), vec3(1.0, 0.975, 0.91), lw)*uFillA.z;     // paper is for reading: the lamp warms it and the far corners cool, but it never goes dark
      col *= mix(0.82, 1.0, inner);
    } else if (uFillA.x > 6.5) {
      // an instrument face: ticks, a red zone, and hands that the page or her state moves
      vec2 isz = uSize - 2.0*fw, q = fp - isz*0.5; float R = min(isz.x, isz.y)*0.5, r = length(q)/R, ang = atan(q.x, -q.y), px = 1.2/R;
      vec3 face = uFillC.rgb*(0.95 + 0.07*fbm(fp*0.07 + uSeed*3.0))*(1.0 - 0.20*r*r);
      float ink = 0.0, red = 0.0; bool clock = uDial.w > 0.5;
      if (!clock) {
        float arc = step(abs(ang), 2.376), u = (ang + 2.3562)/4.7124;
        float major = abs(fract(u*10.0 + 0.5) - 0.5)/10.0*4.7124*r, minor = abs(fract(u*50.0 + 0.5) - 0.5)/50.0*4.7124*r;
        ink = arc*(1.0 - smoothstep(0.013, 0.013 + px, major))*step(0.72, r)*step(r, 0.92);
        ink = max(ink, arc*(1.0 - smoothstep(0.005, 0.005 + px, minor))*step(0.84, r)*step(r, 0.92));
        red = arc*step(0.8, u)*smoothstep(0.62, 0.63, r)*(1.0 - smoothstep(0.685, 0.695, r));
      } else {
        float major = abs(fract(ang/6.2832*12.0 + 0.5) - 0.5)/12.0*6.2832*r, minor = abs(fract(ang/6.2832*60.0 + 0.5) - 0.5)/60.0*6.2832*r;
        ink = (1.0 - smoothstep(0.02, 0.02 + px, major))*step(0.74, r)*step(r, 0.92);
        ink = max(ink, (1.0 - smoothstep(0.005, 0.005 + px, minor))*step(0.86, r)*step(r, 0.92));
      }
      ink = max(ink, smoothstep(0.945, 0.955, r)*(1.0 - smoothstep(0.972, 0.982, r))*0.7);
      vec3 c7 = mix(face, vec3(0.07, 0.05, 0.04), ink); c7 = mix(c7, vec3(0.66, 0.11, 0.06), red);
      // hands: x = angle, y = length, z = half width (px), drawn with a soft shadow under each
      vec3 hands[3]; int n = 1;
      if (clock) { hands[0] = vec3(uDial.x, 0.50, 2.3); hands[1] = vec3(uDial.y, 0.76, 1.6); hands[2] = vec3(uDial.z, 0.84, 0.8); n = uDial.z < 0.0 ? 2 : 3; }
      else hands[0] = vec3(mix(-2.3562, 2.3562, clamp(uDial.x, -0.04, 1.04)), 0.82, 1.3);
      for (int i = 0; i < 3; i++) { if (i >= n) break;
        vec2 dir = vec2(sin(hands[i].x), -cos(hands[i].x));
        for (int k = 0; k < 2; k++) {
          vec2 qq = k == 0 ? q - vec2(2.0, 3.0) : q; float along = clamp(dot(qq, dir), -0.16*R, hands[i].y*R), dist = length(qq - dir*along);
          float a = 1.0 - smoothstep(hands[i].z, hands[i].z + 1.1, dist);
          vec3 hc = (clock && i == 2) || (!clock && along > 0.5*R) ? vec3(0.62, 0.09, 0.05) : vec3(0.05, 0.04, 0.035);
          c7 = k == 0 ? c7*(1.0 - 0.38*a) : mix(c7, hc, a);
        } }
      float hub = length(q)/R;
      c7 = mix(c7, vec3(0.62, 0.45, 0.20)*(0.75 + 0.5*clamp(-q.y/(0.09*R), -1.0, 1.0)*0.5), 1.0 - smoothstep(0.075, 0.09, hub));
      c7 = mix(c7, vec3(0.05), (1.0 - smoothstep(0.02, 0.03, hub))*0.8);
      vec3 L7 = clamp(uAmb*1.9 + uSky*0.35 + glow*0.55, vec3(0.42), vec3(1.08));
      col = c7*L7*mix(0.5, 1.0, smoothstep(0.0, 9.0, it));
      col += vec3(1.0, 0.96, 0.9)*smoothstep(0.5, 0.0, length(q/R - vec2(-0.36, -0.44)))*0.09;         // the glass over the face
    } else {
      float ph = max(uFillC.a, 8.0), row = floor(fp.y/ph), fy = fract(fp.y/ph);
      float gr = fbm(vec2(fp.x*0.016 + row*7.3 + uSeed*5.0, fp.y*0.4))*0.7 + 0.3*fbm(vec2(fp.x*0.07 + row*3.1, fp.y*1.7));
      vec3 wc = mix(vec3(0.07, 0.043, 0.026), vec3(0.27, 0.17, 0.095), gr)*uFillC.rgb*(0.82 + 0.3*hash12(vec2(row, uSeed)));
      float seam = smoothstep(0.0, 0.06, fy)*smoothstep(1.0, 0.94, fy);
      vec3 N = normalize(vec3(0.0, (1.0 - seam)*(fy < 0.5 ? -0.7 : 0.7), 1.0));
      vec3 L = uAmb;
      for (int i = 0; i < 4; i++) { vec3 Lv = vec3(uLP[i].xy - vW, uLP[i].z); float dl = length(Lv); L += uLC[i].rgb * max(dot(N, Lv/dl), 0.0)/(1.0 + (dl*dl)/(uLP[i].w*uLP[i].w)); }
      col = wc*L*(0.35 + 0.65*seam)*mix(0.6, 1.0, inner);
    }
  }
  // a jewel lamp set into the piece
  if (uLamp.w > 0.5) {
    vec2 q = vP - uLamp.xy; float l = length(q), r = uLamp.z;
    float lv = uState.z;
    col += uLampC*lv*exp(-l*l/(r*r*7.0))*0.55;
    if (l < r*1.45) {
      float ringK = smoothstep(r*1.45, r*1.3, l)*smoothstep(r*0.92, r*1.02, l);
      vec3 dome = uLampC*(0.10 + 1.9*lv)*(1.0 - 0.5*l/r) + vec3(1.0)*exp(-dot(q + r*0.32, q + r*0.32)/(r*r*0.05))*(0.35 + 0.4*lv);
      col = mix(col, dome, smoothstep(r*1.0, r*0.9, l));
      col = mix(col, vec3(0.62, 0.45, 0.2)*(0.5 + 0.5*clamp(-q.y/r, -1.0, 1.0)*0.5 + 0.3), ringK);
    }
  }
  o = vec4(col*cov, cov)*uState.w;
}
`;

/* ---------- the shadow a piece of furniture throws on what is behind it ---------- */
const SHADOW_FS = HEAD + `
in vec2 vP; in vec2 vW; out vec4 o;
uniform vec2 uSize; uniform vec4 uShape; uniform vec4 uShadow;   // offset.xy, blur, strength
float sdBox(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
void main(){
  float d = sdBox(vP - uSize*0.5 - uShadow.xy, uSize*0.5, uShape.x);
  float a = uShadow.w*(1.0 - smoothstep(-uShadow.z*0.35, uShadow.z, d));
  o = vec4(0.0, 0.0, 0.0, a);
}
`;

/* ---------- sparks, embers, steam, snow, dust ---------- */
const PART_VS = HEAD + `
in vec4 aA;      // x, y, size, turn
in vec4 aB;      // corner.xy, kind, life 0..1
in vec4 aC;      // rgb, strength
in vec2 aD;      // stretch along the motion, seed
uniform vec2 uView;
out vec2 vC; out vec4 vCol; out vec3 vK;
void main(){
  vec2 c = aB.xy; float cs = cos(aA.w), sn = sin(aA.w);
  vec2 q = vec2(c.x*(1.0 + aD.x), c.y); q = vec2(q.x*cs - q.y*sn, q.x*sn + q.y*cs);
  vec2 p = aA.xy + q*aA.z;
  vC = c; vCol = aC; vK = vec3(aB.z, aB.w, aD.y);
  gl_Position = vec4(p.x/uView.x*2.0-1.0, 1.0-p.y/uView.y*2.0, 0.0, 1.0);
}
`;
const PART_FS = HEAD + NOISE + `
in vec2 vC; in vec4 vCol; in vec3 vK; out vec4 o;
uniform float uTime;
void main(){
  float r = length(vC); if (r > 1.0) discard;
  float a;
  if (vK.x < 0.5) { a = exp(-r*r*5.0)*0.55 + exp(-r*r*28.0); }                         // spark: additive
  else if (vK.x < 1.5) { float n = fbm(vC*1.6 + vK.z*17.0 + vec2(0.0, uTime*0.25)); a = (1.0 - smoothstep(0.25, 1.0, r))*smoothstep(0.2, 0.75, n); }   // steam
  else { a = (1.0 - smoothstep(0.55, 1.0, r))*(0.7 + 0.3*smoothstep(0.8, 0.5, r)); }   // snow, dust: a soft disc
  a *= vCol.a;
  o = vK.x < 0.5 ? vec4(vCol.rgb*a, 0.0) : vec4(vCol.rgb*a, a);
}
`;

/* ---------- blur ladder, then the last pass to the screen ---------- */
const FULL_VS = HEAD + `
in vec2 aPos; out vec2 vUV;
void main(){ vUV = aPos; gl_Position = vec4(aPos*2.0-1.0, 0.0, 1.0); }
`;
const DOWN_FS = HEAD + `
in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel;
void main(){
  vec3 c = texture(uTex, vUV).rgb*4.0;
  c += texture(uTex, vUV + uTexel*vec2(-1.0, -1.0)).rgb + texture(uTex, vUV + uTexel*vec2(1.0, -1.0)).rgb;
  c += texture(uTex, vUV + uTexel*vec2(-1.0, 1.0)).rgb + texture(uTex, vUV + uTexel*vec2(1.0, 1.0)).rgb;
  o = vec4(min(c/8.0, vec3(12.0)), 1.0);
}
`;
const POST_FS = HEAD + NOISE + `
in vec2 vUV; out vec4 o;
uniform sampler2D uTex, uB1, uB2, uB3;
uniform vec4 uGrade;     // exposure, contrast, saturation, bloom
uniform vec3 uLift; uniform vec3 uGain;
uniform vec4 uFilm;      // vignette, vignette reach, grain, time
uniform vec2 uView;
void main(){
  vec4 px = texture(uTex, vUV); vec3 c = px.rgb;
  vec3 b = texture(uB1, vUV).rgb*0.5 + texture(uB2, vUV).rgb*0.3 + texture(uB3, vUV).rgb*0.2;
  vec3 hi = max(b - 0.42, 0.0);
  c += hi*uGrade.w*(0.6 + 0.4*hi)*(1.0 - 0.86*clamp(px.a, 0.0, 1.0));      // px.a: how much of this pixel is furniture, which the glow behind it does not pass
  c *= uGrade.x;
  c = c/(1.0 + max(c - 0.82, 0.0)*0.9);                      // roll the highlights off instead of clipping them
  c = (c - 0.5)*uGrade.y + 0.5;
  float l = lum(c); c = mix(vec3(l), c, uGrade.z);
  c = c*uGain + uLift*(1.0 - c);
  vec2 q = vUV - 0.5; float v = smoothstep(uFilm.y, uFilm.y + 0.75, length(q)*1.55);            // the same falloff to every edge, whatever the window's shape
  c *= 1.0 - uFilm.x*v;
  float g = hash12(gl_FragCoord.xy + fract(uFilm.w)*913.0) - 0.5;
  c += g*uFilm.z*(0.35 + 0.65*(1.0 - smoothstep(0.0, 0.6, l)));
  c += (hash12(gl_FragCoord.xy*1.7 + 3.1) - 0.5)/255.0;
  o = vec4(max(c, 0.0), 1.0);
}
`;

export const SHADERS = {
  plate: { vs: PLATE_VS, fs: PLATE_FS },
  hero: { vs: HERO_VS, fs: HERO_FS },
  sprite: { vs: SPRITE_VS, fs: SPRITE_FS },
  panel: { vs: PANEL_VS, fs: PANEL_FS },
  shadow: { vs: PANEL_VS, fs: SHADOW_FS },
  part: { vs: PART_VS, fs: PART_FS },
  down: { vs: FULL_VS, fs: DOWN_FS },
  post: { vs: FULL_VS, fs: POST_FS },
};
export const GLSL = { HEAD, NOISE, LIGHTS, PLATE_VS, FULL_VS, SPRITE_VS, HERO_VS, PANEL_VS };
