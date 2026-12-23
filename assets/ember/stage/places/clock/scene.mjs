/* Place 5: The Clock Tower.
   Inside the movement of a great tower clock, behind its glowing glass dial. The dial tells the real time, read
   from behind. Every wheel here is drawn by this file's own shader, from its tooth count: nothing that turns is a
   picture, so the light stays where it is while the part turns, and the teeth are really in mesh. Ember is a brass
   skull at the hub of it all; the escapement runs in the round window in her forehead, one tick a second.
   Layers, far to near: brick, the dial with its numerals and the shadows of its hands, the great wheel behind her
   head, the two trains it drives, the pendulum, Ember, the wheels at her shoulders, bell and hammer, dust. */

const HERO = [1817, 2272];
// where things are on her picture, as fractions of its width and height
const PORT = [0.4981, 0.1835, 0.1007, 0.0682];          // the porthole in her forehead: centre, radii
const EYE_L = [0.3396, 0.4036], EYE_R = [0.6714, 0.404], MOUTH = [0.4981, 0.7139];
const DIAL_AT = 0.43, DIAL_R = 0.73;                    // the dial's centre down her picture, and its glass radius, in her heights
const PLATE = { c: [0.4995, 0.5005], glass: 0.9082 };  // the dial on its plate: centre (uv), glass radius as a part of half the plate
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

export function heroRect(box, shape) {
  // The page gives the free space above the text window. Her chin stands a little above the bottom of that box and
  // the iron yoke under it runs on behind the plate that says what she is doing. On a phone held upright she is
  // larger and the yoke is out of sight. The stylesheet repeats this sum for her button (--hero-fit).
  const fit = shape === "tall" ? 0.90 : 0.97;
  const h = Math.min(box.h / fit, box.w * HERO[1] / HERO[0]), w = h * HERO[0] / HERO[1];
  return [box.x + box.w / 2 - w / 2, box.y + box.h - h * fit, w, h];
}

/* ---------- programs of this place ---------- */
const COMMON = `
const float PI = 3.14159265; const float TAU = 6.2831853;
uniform vec4 uBack;      // the lit dial behind everything: centre.xy (px), glass radius (px), strength
uniform vec3 uBackC;
uniform vec4 uAir;       // haze 0..1, softness (px), gain, pass (0 the piece, 1 its shadow)
uniform vec3 uFogC;
uniform vec4 uLook;      // metal (0 brass, 1 bronze, 2 steel, 3 black iron), roughness, age, seed
uniform sampler2D uGrime;
float glassBehind(vec2 w){ return uBack.w*(1.0 - smoothstep(0.84, 1.25, length(w - uBack.xy)/uBack.z)); }
// Aged metal under the lamps of the room. N: normal, z toward the eye. T: the way a lathe left its lines (zero: none).
vec3 metalLight(vec3 alb, float rough, vec3 N, vec2 T, float ao, vec2 w){
  vec3 V = vec3(0.0, 0.0, 1.0), R = reflect(-V, N);
  vec3 col = alb*uAmb*1.5*ao;
  vec3 env = uSky*(0.20 + 0.5*smoothstep(-0.3, 0.9, -R.y))*smoothstep(-0.3, 0.7, R.z);     // the dim room in front and above
  env += uBackC*glassBehind(w)*smoothstep(0.5, -0.4, R.z);                                // the glass behind, in every face that turns away
  col += env*alb*(1.0 - 0.45*rough)*ao;
  float sh = mix(70.0, 7.0, rough), lathe = step(0.001, dot(T, T));
  for (int i = 0; i < 4; i++) {
    vec3 Lv = vec3(uLP[i].xy - w, uLP[i].z); float dl = length(Lv); vec3 L = Lv/dl;
    float att = 1.0/(1.0 + dl*dl/(uLP[i].w*uLP[i].w));
    float nl = max(dot(N, L), 0.0); vec3 Hh = normalize(L + V);
    float nh = max(dot(N, Hh), 0.0), sp = pow(nh, sh)*(sh + 8.0)/36.0;
    float th = dot(T, Hh.xy), an = exp(-th*th*mix(70.0, 10.0, rough))*nh*nh*nh*lathe;   // the light smears across the lathe lines
    col += uLC[i].rgb*att*alb*(nl*0.40 + (sp*1.1 + an*1.0)*nl)*ao;
  }
  return col;
}
vec3 metalAlb(float id){ return id < 0.5 ? vec3(0.60, 0.50, 0.29) : id < 1.5 ? vec3(0.50, 0.37, 0.21) : id < 2.5 ? vec3(0.44, 0.44, 0.47) : vec3(0.075, 0.08, 0.075); }
vec3 metalTarnish(float id){ return id < 1.5 ? vec3(0.14, 0.10, 0.055) : id < 2.5 ? vec3(0.11, 0.09, 0.08) : vec3(0.045, 0.028, 0.018); }
vec3 airOver(vec3 col, vec2 w){ return mix(col*uAir.z, uFogC + uBackC*glassBehind(w)*0.22, uAir.x); }
`;

/* A wheel, from its tooth count. Kinds: 0 a crossed-out wheel, 1 a pinion (solid, fat leaves), 2 an escape wheel
   (leaning points), 3 a turned disc with no teeth (the pendulum's bob), 4 a ratchet, 5 a fly with two vanes. */
const GEAR_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform vec4 uGear;      // centre.xy (px), tip radius (px), angle
uniform vec4 uTeeth;     // count, tooth depth (px), rim width (px), hub radius (px)
uniform vec4 uSpoke;     // count, half width at the hub (px), half width at the rim (px), arbor radius (px)
uniform vec4 uForm;      // kind, thickness (px), squash (1 = face on), bevel (px)
uniform vec4 uSide;      // where the back face shows: offset.xy (px)
uniform vec4 uClip;      // an ellipse the piece is seen through: centre.xy, radii.xy (0 = none)
uniform vec4 uShade;     // shadow strength, shadow softness (px), px to one repeat of the stains, lathe lines per px
float smax(float a, float b, float k){ float h = clamp(0.5 + 0.5*(a - b)/k, 0.0, 1.0); return mix(b, a, h) + k*h*(1.0 - h); }
float gCorner;
float shape(vec2 p){
  float r = length(p), a = atan(p.y, p.x), R = uGear.z, kind = uForm.x, n = uTeeth.x, dep = uTeeth.y;
  float rho = R; gCorner = 0.0;
  if (kind > 4.5) {                                    // the fly: a bar with a vane at each end
    vec2 q = abs(p);
    float bar = max(q.x - R*0.98, q.y - uSpoke.y);
    float vane = max(abs(q.x - R*0.66) - R*0.33, q.y - uTeeth.w);
    return min(min(bar, vane), r - uSpoke.w*1.9);
  }
  if (n > 0.5) {
    float s = fract(a*n/TAU);
    if (kind > 1.5 && kind < 2.5) rho = R - dep*(s < 0.10 ? 1.0 - s/0.10 : clamp((s - 0.10)/0.72, 0.0, 1.0));
    else if (kind > 3.5) rho = R - dep*(s < 0.12 ? 1.0 - s/0.12 : (s - 0.12)/0.88);
    else { float t = 1.0 - abs(s - 0.5)*2.0; rho = R - dep*(kind > 0.5 ? smoothstep(0.30, 0.80, t) : smoothstep(0.20, 0.66, t)); }
  }
  float d = r - rho;
  if (kind < 0.5 || (kind > 1.5 && kind < 2.5)) {      // a rim, spokes and a hub
    float Rin = R - dep - uTeeth.z, Rh = uTeeth.w, k = uSpoke.x;
    if (k > 0.5 && Rin > Rh + 2.0) {
      float as = mod(a + PI/k, TAU/k) - PI/k, t = clamp((r - Rh)/(Rin - Rh), 0.0, 1.0);
      float dSp = r*abs(sin(as)) - mix(uSpoke.y, uSpoke.z, t);
      float fil = min(uSpoke.y*1.5, (Rin - Rh)*0.22);
      float dH = smax(smax(Rh - r, r - Rin, fil), -dSp, fil);          // below zero in a window between two spokes
      gCorner = (exp(-pow((r - Rin)/(fil*1.3), 2.0)) + exp(-pow((r - Rh)/(fil*1.3), 2.0)))*exp(-pow(dSp/(fil*1.3), 2.0));
      d = max(d, -dH);
    }
  }
  return d;
}
void main(){
  vec2 pw = vW - uGear.xy; pw.y /= uForm.z;
  float ca = cos(uGear.w), sa = sin(uGear.w);
  vec2 p = vec2(pw.x*ca + pw.y*sa, -pw.x*sa + pw.y*ca);        // into the wheel's own frame, which turns with it
  float clipE = 0.0;
  if (uClip.z > 0.0) { clipE = length((vW - uClip.xy)/uClip.zw); if (clipE > 1.0) discard; }
  float d = shape(p), corner = gCorner;
  if (uAir.w > 0.5) { float s = max(uShade.y, 0.5); o = vec4(0.0, 0.0, 0.0, (1.0 - smoothstep(-s, s, d))*uShade.x); return; }
  vec2 g = vec2(dFdx(d), dFdy(d)); float gl = max(length(g), 1e-3); vec2 gn = g/gl;
  float dn = d/gl, soft = 0.7 + uAir.y, cov = 1.0 - smoothstep(-soft, soft, dn);
  float wallK = 0.0;
  if (uForm.y > 0.5 && cov < 0.995 && dn < length(uSide.xy) + 2.0) {
    vec2 ow = vec2(uSide.x, uSide.y/uForm.z), ol = vec2(ow.x*ca + ow.y*sa, -ow.x*sa + ow.y*ca);
    for (int i = 1; i <= 3; i++) { float di = shape(p - ol*(float(i)/3.0)); wallK = max(wallK, 1.0 - smoothstep(-soft, soft, di/gl)); }
  }
  if (cov + wallK < 0.004) discard;
  float R = uGear.z, r = length(p), kind = uForm.x, metal = uLook.x;
  vec2 rad = r > 0.5 ? p/r : vec2(1.0, 0.0);
  vec2 radS = vec2(rad.x*ca - rad.y*sa, (rad.x*sa + rad.y*ca)*uForm.z), tanS = normalize(vec2(-radS.y, radS.x) + 1e-5);
  vec3 gm = texture(uGrime, p/uShade.z + uLook.w*vec2(0.37, 0.71)).rgb;
  vec3 alb = metalAlb(metal)*(0.72 + 0.56*gm.g);
  float stain = smoothstep(0.50, 0.80, gm.r + corner*0.3);
  alb = mix(alb, metalTarnish(metal), clamp(stain*0.8*uLook.z + corner*0.55, 0.0, 0.92));
  if (metal < 1.5) alb = mix(alb, vec3(0.19, 0.33, 0.26), smoothstep(0.60, 0.95, gm.r*gm.b*2.3)*0.4*uLook.z);
  float rough = clamp(uLook.y*(0.7 + 0.7*gm.g) + stain*0.25, 0.08, 1.0);
  float edge = 1.0 - smoothstep(0.0, 2.4, -dn);
  float tooth = smoothstep(R - uTeeth.y*1.2, R - uTeeth.y*0.4, r)*step(0.5, uTeeth.x);
  alb = mix(alb, (metal < 1.5 ? vec3(0.90, 0.80, 0.56) : vec3(0.78))*0.9, clamp(edge*0.5 + tooth*0.3, 0.0, 0.75)*(0.4 + 0.6*gm.b));
  rough = clamp(rough - tooth*0.15 - edge*0.1, 0.08, 1.0);
  float bev = max(uForm.w, 0.5), e = clamp(-dn/bev, 0.0, 1.0), ao = 1.0 - 0.5*corner;
  vec3 N = vec3(gn*(1.0 - e)*(1.0 - e)*1.5, 1.0);
  float Rin = R - uTeeth.y - uTeeth.z, Rh = uTeeth.w, lathe = 1.0;
  if (kind < 0.5 || (kind > 1.5 && kind < 2.5)) {
    float st = 1.3 + bev*0.35;
    float sR = exp(-pow((r - Rin)/st, 2.0)), sH = exp(-pow((r - Rh)/st, 2.0));
    N.xy += radS*(sH - sR)*0.8;                                  // the rim and the hub stand proud of the spokes
    ao *= 1.0 - 0.3*(exp(-pow((r - Rin + st*1.6)/(st*1.6), 2.0)) + exp(-pow((r - Rh - st*1.6)/(st*1.6), 2.0)));
    lathe = (r > Rin || r < Rh) ? 1.0 : 0.3;
  }
  if (kind > 2.5 && kind < 3.5) { N.xy += radS*smoothstep(0.0, 1.0, r/R)*0.9; N.xy -= radS*exp(-pow((r - R*0.36)/3.0, 2.0))*0.7; }     // a bob is a lens with a boss
  N.xy += radS*sin(r*uShade.w)*0.06*lathe;
  N.xy += (gm.gb - 0.5)*0.15;
  float Ra = uSpoke.w;
  if (Ra > 0.5 && r < Ra*1.9 && kind < 4.5) {                    // the arbor's end in its collet
    float ring = smoothstep(Ra*1.9, Ra*1.7, r)*smoothstep(Ra*0.98, Ra*1.1, r);
    N = vec3(radS*((1.0 - smoothstep(Ra*1.45, Ra*1.9, r))*-0.0 + smoothstep(Ra*1.5, Ra*1.9, r)*1.2)*ring, 1.0);
    ao *= mix(1.0, 0.35, exp(-pow((r - Ra*1.02)/max(Ra*0.12, 0.8), 2.0)));
    if (r < Ra) { alb = vec3(0.42, 0.42, 0.45)*(0.65 + 0.6*gm.g); rough = 0.28; N = vec3(radS*smoothstep(Ra*0.55, Ra, r)*1.1 - radS*exp(-pow(r/(Ra*0.3), 2.0))*0.5, 1.0); ao *= 1.0 - 0.6*exp(-pow(r/(Ra*0.16), 2.0)); }
    lathe = 1.0;
  }
  N = normalize(N);
  vec3 col = metalLight(alb, rough, N, tanS*lathe, ao, vW);
  float alpha = cov;
  if (wallK > 0.0) {
    vec3 wc = metalLight(alb*0.5, min(rough + 0.25, 1.0), normalize(vec3(gn, 0.22)), vec2(0.0), 0.75, vW);
    col = mix(wc, col, cov); alpha = cov + (1.0 - cov)*wallK;
  }
  if (uClip.z > 0.0) col *= 1.0 - 0.7*smoothstep(0.62, 1.0, clipE);
  col = airOver(col, vW);
  o = vec4(col*alpha, alpha);
}`;

/* A straight piece: a rod, an arbor seen from the side, a lever, a bar of the frame. */
const BAR_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform vec4 uBar;       // centre.xy (px), half length, half width
uniform vec4 uBarB;      // angle, form (0 a flat bar with bevels, 1 a round rod), corner radius (px), bolt radius at both ends (0 none)
uniform vec4 uShade;     // shadow strength, shadow softness (px), px to one repeat of the stains, taper (width at the far end as a part of the width)
void main(){
  vec2 pw = vW - uBar.xy; float ca = cos(uBarB.x), sa = sin(uBarB.x);
  vec2 p = vec2(pw.x*ca + pw.y*sa, -pw.x*sa + pw.y*ca);        // along x, across y
  vec2 hs = uBar.zw; hs.y *= mix(1.0, uShade.w, clamp(p.x/hs.x*0.5 + 0.5, 0.0, 1.0));
  float rr = min(uBarB.z, min(hs.x, hs.y));
  vec2 q = abs(p) - hs + rr; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr;
  if (uAir.w > 0.5) { float s = max(uShade.y, 0.5); o = vec4(0.0, 0.0, 0.0, (1.0 - smoothstep(-s, s, d))*uShade.x); return; }
  float soft = 0.7 + uAir.y, cov = 1.0 - smoothstep(-soft, soft, d);
  if (cov < 0.004) discard;
  vec2 g = vec2(dFdx(d), dFdy(d)); vec2 gn = g/max(length(g), 1e-3);
  vec3 gm = texture(uGrime, p/uShade.z + uLook.w*vec2(0.61, 0.23)).rgb;
  float metal = uLook.x;
  vec3 alb = metalAlb(metal)*(0.72 + 0.56*gm.g);
  float stain = smoothstep(0.50, 0.80, gm.r);
  alb = mix(alb, metalTarnish(metal), clamp(stain*0.8*uLook.z, 0.0, 0.9));
  float rough = clamp(uLook.y*(0.7 + 0.7*gm.g) + stain*0.25, 0.08, 1.0), ao = 1.0;
  vec2 axis = vec2(ca, sa), across = vec2(-sa, ca);
  vec3 N; vec2 T = vec2(0.0);
  if (uBarB.y > 0.5) { float t = clamp(p.y/hs.y, -1.0, 1.0); N = normalize(vec3(across*t, sqrt(max(1.0 - t*t, 0.03)))); T = across; ao = 0.8 + 0.2*(1.0 - t*t); }
  else { float bev = 2.2, e = clamp(-d/bev, 0.0, 1.0); N = vec3(gn*(1.0 - e)*(1.0 - e)*1.4, 1.0); N.xy += (gm.gb - 0.5)*0.14;
    alb = mix(alb, (metal > 2.5 ? vec3(0.30, 0.29, 0.27) : vec3(0.9, 0.76, 0.46)), (1.0 - smoothstep(0.0, 1.8, -d))*0.45*(0.4 + 0.6*gm.b));
    float br = uBarB.w;
    if (br > 0.5) for (int i = 0; i < 2; i++) {
      vec2 c = vec2((i == 0 ? -1.0 : 1.0)*(hs.x - br*2.1), 0.0); float l = length(p - c);
      if (l < br*1.5) { vec2 dir = (p - c)/max(l, 0.01), ds = vec2(dir.x*ca - dir.y*sa, dir.x*sa + dir.y*ca);
        if (l < br) { N = vec3(ds*(l/br)*1.1, 1.0); alb = (metal > 2.5 ? vec3(0.50, 0.38, 0.18) : vec3(0.42, 0.42, 0.45))*(0.7 + 0.5*gm.g); rough = 0.35; }
        else ao *= 0.55 + 0.45*smoothstep(br, br*1.5, l); }
    }
    N = normalize(N); }
  vec3 col = airOver(metalLight(alb, rough, N, T, ao, vW), vW);
  o = vec4(col*cov, cov);
}`;

/* The back of the room: brick, the dial on its plate, the hour numerals (read from behind), and the shadows that
   the two hands throw on the glass from outside. */
const DIAL_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uPlate, uNum, uBrick;
uniform vec4 uDial;      // centre.xy (px), half the plate's side on the screen (px), glass radius as a part of that
uniform vec4 uGlow;      // gain of the glass, how hot the middle is, brick gain, time
uniform vec3 uTint;
uniform vec4 uHands;     // hour hand angle, minute hand angle (clockwise from the top as seen from inside), darkness, softness
float hand(vec2 q, float ang, float len, float w0, float w1, float tail, float spade){
  float c = cos(ang), s = sin(ang); vec2 p = vec2(q.x*c + q.y*s, -(-q.x*s + q.y*c));      // x across, y along the hand
  float t = clamp((p.y + tail)/(len + tail), 0.0, 1.0);
  float d = abs(p.x) - mix(w0, w1, t);
  d = max(d, max(-p.y - tail, p.y - len));
  d = min(d, length(p - vec2(0.0, len*spade)) - w0*2.1);          // the spade near the tip
  d = min(d, length(p + vec2(0.0, tail*0.86)) - w0*1.5);          // the counterweight
  return d;
}
void main(){
  vec2 q = (vW - uDial.xy)/uDial.z; float r = length(q), rg = r/uDial.w;
  vec3 wall = texture(uBrick, q*1.71 + 0.5).rgb;
  vec3 c = wall*uGlow.z*(0.55 + 1.9*exp(-max(rg - 1.02, 0.0)*4.5))*mix(vec3(1.0), uTint, 0.6);
  if (max(abs(q.x), abs(q.y)) < 1.0) {
    vec2 uv = q*0.5 + 0.5;
    vec3 p = texture(uPlate, uv).rgb; float pl = lum(p);
    float glass = smoothstep(0.16, 0.5, pl)*(1.0 - smoothstep(0.985, 1.01, rg));
    float breath = 0.94 + 0.06*vnoise(vec2(uGlow.w*0.35, 2.0)) ;
    vec3 lit = p*uTint*uGlow.x*breath*(1.0 + uGlow.y*exp(-rg*rg*3.2));
    lit = mix(p*uGlow.z*2.2, lit, glass);                           // iron and brick take the room's light, not the lamp's
    float num = texture(uNum, uv).r;
    lit *= 1.0 - 0.93*num;
    float sh = uHands.w/uDial.z, dark = 0.0;
    vec2 qd = q/uDial.w;
    dark = max(dark, 1.0 - smoothstep(-sh, sh, hand(qd, uHands.x, 0.60, 0.040, 0.024, 0.17, 0.70)));
    dark = max(dark, 1.0 - smoothstep(-sh, sh, hand(qd, uHands.y, 0.845, 0.028, 0.012, 0.22, 2.0)));
    lit *= 1.0 - uHands.z*dark*glass;
    c = mix(c, lit, 1.0 - smoothstep(1.035, 1.075, rg));
  }
  o = vec4(c, 1.0);
}`;

/* ---------- the movement ---------- */
// The wheels, as a clockmaker would list them. Tooth counts are real: a wheel's speed is its driver's speed
// times the ratio of their teeth, and its place is fixed by the two pitch circles touching.
// at: centre in her heights, from the middle of her picture's top edge. mesh: driven by that wheel; dir is where
// it stands from its driver (degrees, clockwise from the right), or x says which upright it pivots on and the
// direction follows. arbor: rides on the same arbor as that wheel.
const XL = -0.565, XR = 0.59;           // the two iron uprights the trains pivot on
const TRAIN = [
  { id: "great", n: 144, m: 0.0073, at: [0, DIAL_AT], kind: 0, spokes: 6, rim: 0.03, hub: 0.10, sw: [0.017, 0.012], z: 0.42, metal: 1, thick: 0.014, seed: 1 },
  // the left train, down its upright
  { id: "aP", mesh: "great", x: XL, up: true, n: 12, kind: 1, z: 0.44, metal: 2, thick: 0.03, seed: 2 },
  { id: "aW", arbor: "aP", n: 64, m: 0.0052, kind: 0, spokes: 5, rim: 0.02, hub: 0.036, sw: [0.012, 0.009], z: 0.62, metal: 0, thick: 0.012, seed: 3 },
  { id: "bW", mesh: "aW", dir: 90, n: 48, kind: 0, spokes: 4, rim: 0.018, hub: 0.03, sw: [0.011, 0.008], z: 0.62, metal: 1, thick: 0.012, seed: 4 },
  { id: "bP", arbor: "bW", n: 12, m: 0.0058, kind: 1, z: 0.76, metal: 2, thick: 0.03, seed: 5 },
  { id: "cW", mesh: "bP", dir: 90, n: 36, kind: 0, spokes: 4, rim: 0.02, hub: 0.03, sw: [0.012, 0.009], z: 0.76, metal: 0, thick: 0.014, seed: 6 },
  { id: "gW", mesh: "cW", dir: 14, n: 30, kind: 0, spokes: 3, rim: 0.019, hub: 0.027, sw: [0.012, 0.009], z: 1.06, front: true, metal: 1, thick: 0.016, seed: 7 },
  // the right train
  { id: "dP", mesh: "great", x: XR, up: true, n: 18, kind: 1, z: 0.44, metal: 2, thick: 0.03, seed: 8 },
  { id: "dW", arbor: "dP", n: 72, m: 0.0046, kind: 0, spokes: 6, rim: 0.019, hub: 0.036, sw: [0.011, 0.008], z: 0.6, metal: 0, thick: 0.012, seed: 9 },
  { id: "eW", mesh: "dW", dir: 90, n: 54, kind: 0, spokes: 5, rim: 0.018, hub: 0.03, sw: [0.011, 0.008], z: 0.6, metal: 1, thick: 0.012, seed: 10 },
  { id: "hW", mesh: "eW", dir: 152, n: 30, kind: 0, spokes: 3, rim: 0.019, hub: 0.027, sw: [0.012, 0.009], z: 1.06, front: true, metal: 0, thick: 0.016, seed: 13 },
  // far wheels, back in the dark at both sides
  { id: "fa", n: 80, m: 0.0072, at: [-0.98, 0.70], k: 2.0, kind: 0, spokes: 8, rim: 0.026, hub: 0.05, sw: [0.012, 0.009], z: 0.3, far: true, metal: 1, thick: 0, seed: 14 },
  { id: "fb", mesh: "fa", dir: -62, n: 40, kind: 0, spokes: 5, rim: 0.022, hub: 0.04, sw: [0.012, 0.009], z: 0.3, far: true, metal: 0, thick: 0, seed: 15 },
  { id: "fc", n: 72, m: 0.0072, at: [1.0, 0.62], k: -2.2, kind: 0, spokes: 6, rim: 0.026, hub: 0.05, sw: [0.013, 0.01], z: 0.3, far: true, metal: 0, thick: 0, seed: 16 },
  { id: "fd", mesh: "fc", dir: -110, n: 44, kind: 0, spokes: 5, rim: 0.022, hub: 0.04, sw: [0.012, 0.009], z: 0.3, far: true, metal: 1, thick: 0, seed: 17 },
];
function solveTrain(list) {
  const by = {};
  for (const g of list) {
    const w = { ...g };
    if (g.arbor) { const a = by[g.arbor]; w.at = a.at; w.k = a.k; w.phase = a.phase + 0.3; }
    else if (g.mesh) {
      const a = by[g.mesh]; w.m = g.m || a.m;
      const rp = w.m * w.n / 2, dist = a.rp + rp, p = TAU / w.n;
      let dir = (g.dir || 0) * RAD;
      if (g.x !== undefined) { const dx = g.x - a.at[0]; dir = Math.atan2((g.up ? -1 : 1) * Math.sqrt(Math.max(0, dist * dist - dx * dx)), dx); }
      w.at = [a.at[0] + dist * Math.cos(dir), a.at[1] + dist * Math.sin(dir)];
      w.k = -a.k * a.n / w.n;
      w.phase = dir + Math.PI + p / 2 - (a.n / w.n) * (a.phase - dir);       // a tooth of the driver on the line of centres meets a gap of this wheel
    } else { w.k = g.k ?? 1; w.phase = 0; }
    w.rp = w.m * w.n / 2; w.R = w.rp + w.m * 0.95; w.dep = w.m * (w.kind === 1 ? 2.0 : 2.15);
    by[g.id] = w;
  }
  return by;
}
const BY = solveTrain(TRAIN), WHEELS = Object.values(BY);

/* What moves, and how it answers her. Nothing here measures sound: it is told her state and the words she is on. */
const still = () => ({ tm: 0.31, rate: 1, amp: 1, drive: 0.9, driveV: 0.6, surge: 0, esc: 0.4, escV: 0, escTo: 0.4, ham: 0, hamV: 0, ring: 0, slip: 0, was: "idle" });
let M = still();
const STILL = still();
function stepMachine(core, dt) {
  const ph = core.phase, ch = core.ch, work = ch.work.x, voice = ch.voice.x;
  const ease = (from, to, per) => from + (to - from) * (1 - Math.exp(-dt * per));
  // the clock's own time: it holds its breath while she listens, and stops when something is wrong
  const rate = ph === "listening" || ph === "error" ? 0 : 1;
  M.rate = ease(M.rate, rate, rate < M.rate ? 7 : 2.2);
  M.amp = ease(M.amp, ph === "error" ? 0.03 : 1, ph === "error" ? 1.1 : 0.9);
  const before = M.tm; M.tm += dt * M.rate;
  if (Math.floor(M.tm) !== Math.floor(before)) { M.escTo += 6 * RAD; M.surge = 1; }        // tick: one tooth of the escape wheel is let go
  M.surge *= Math.exp(-dt * 3.4);
  // the escape wheel lands on the pallet and recoils a hair
  { const w = TAU * 7, z = 0.34, steps = Math.max(1, Math.ceil(dt / 0.004)), h = dt / steps;
    for (let i = 0; i < steps; i++) { M.escV += (-2 * z * w * M.escV - w * w * (M.esc - M.escTo)) * h; M.esc += M.escV * h; } }
  // the great train: carried round a little by every tick, running free while she thinks, urged on by every syllable
  if (ph === "error" && M.was !== "error") M.slip = -0.35;
  M.slip = ease(M.slip, 0, 2.4);
  const want = M.rate * (0.5 + 1.5 * M.surge) + 8.5 * work * M.rate + 3.6 * voice + M.slip * 6;
  M.driveV = ease(M.driveV, want, ph === "listening" || ph === "error" ? 5 : 1.9);
  M.drive += M.driveV * dt * 1.5 * RAD;
  // the hammer lifts between syllables and falls on each one
  { const to = ph === "speaking" ? 1 - clamp(voice * 1.6) : 0, w = TAU * 6.5, z = 0.5, steps = Math.max(1, Math.ceil(dt / 0.004)), h = dt / steps, v0 = M.hamV;
    for (let i = 0; i < steps; i++) { M.hamV += (-2 * z * w * M.hamV - w * w * (M.ham - to)) * h; M.ham += M.hamV * h; }
    if (ph === "speaking" && v0 < -1.2 && M.ham < 0.12) M.ring = Math.max(M.ring, clamp(-v0 / 9)); }
  M.ring *= Math.exp(-dt * 3.2);
  M.was = ph;
}

/* ---------- where everything stands, for one frame ---------- */
function stageOf(f) {
  const box = f.box("ember"), V = f.view, shape = V.shape;
  let r;
  if (box) r = heroRect(box, shape);
  else { const h = V.h * (shape === "tall" ? 0.42 : shape === "low" ? 1.0 : 0.66), w = h * HERO[0] / HERO[1]; r = [(shape === "low" ? V.w * 0.175 : V.w / 2) - w / 2, shape === "tall" ? 0 : V.h * 0.01, w, h]; }
  const sh = f.shift(0.85), hh = r[3], cx = r[0] + r[2] / 2 + sh[0], top = r[1] + sh[1];
  const P = (u, v) => [cx + u * hh, top + v * hh];
  const ds = f.shift(0.2), dial = { x: r[0] + r[2] / 2 + ds[0], y: r[1] + DIAL_AT * hh + ds[1], R: DIAL_R * hh };
  return { box, r: [r[0] + sh[0], r[1] + sh[1], r[2], r[3]], hh, P, dial, cx, top, vp: [V.w / 2 - f.cam.x * V.w * 0.22, V.h * 0.44 - f.cam.y * V.h * 0.2] };
}
const at = (r, uv) => [r[0] + uv[0] * r[2], r[1] + uv[1] * r[3]];
function mood(f) {
  const ch = f.ch, listen = clamp((ch.lean - 0.45) / 0.5), work = clamp(ch.work), alarm = clamp(ch.alarm), voice = clamp(ch.voice);
  const glow = ((0.60 + 0.04 * (ch.breath - 0.5)) * (1 - 0.45 * work) + 0.55 * listen + 0.38 * voice) * (1 - 0.94 * alarm) + 0.03 * alarm;
  let tint = mix3([1.0, 0.92, 0.78], [1.0, 0.66, 0.32], work);
  tint = mix3(tint, [1.0, 0.97, 0.90], listen); tint = mix3(tint, [0.50, 0.62, 0.95], alarm);
  return { glow, tint, listen, work, alarm, voice };
}

/* ---------- drawing ---------- */
function air(f, o) { return { uAir: [o.fog || 0, o.blur || 0, o.gain ?? 1, o.shadowPass ? 1 : 0], uFogC: o.fogC || [0.035, 0.026, 0.02] }; }
function gearItem(f, S, B, o, shadowPass) {
  const k = f.k, sh = f.shift(o.z ?? 0.6), x = o.x + (o.fixed ? 0 : sh[0]) + (shadowPass ? o.shadow.x : 0), y = o.y + (o.fixed ? 0 : sh[1]) + (shadowPass ? o.shadow.y : 0);
  const th = o.thick || 0, off = shadowPass ? [0, 0] : [(S.vp[0] - x) / (f.view.h * 0.8) * th, (S.vp[1] - y) / (f.view.h * 0.8) * th];
  const grow = o.R + 4 + (o.blur || 0) * 2 + (shadowPass ? o.shadow.blur * 1.5 : Math.hypot(off[0], off[1]));
  return f.custom("gear", { rect: [x - grow, y - grow, grow * 2, grow * 2], tex: { uGrime: "grime" }, u: {
    uGear: [x, y, o.R, o.ang || 0], uTeeth: [o.n || 0, o.dep || 0, o.rim || 0, o.hub || 0], uSpoke: [o.spokes || 0, o.sw ? o.sw[0] : 0, o.sw ? o.sw[1] : 0, o.arbor || 0],
    uForm: [o.kind || 0, th, o.squash || 1, o.bevel ?? Math.max(1.2, o.R * 0.022)], uSide: [off[0], off[1], 0, 0], uClip: (shadowPass ? o.shadow.clip : o.clip) || [0, 0, 0, 0],
    uShade: [shadowPass ? o.shadow.a : 0, shadowPass ? o.shadow.blur : 0, 150 * k * (o.grain || 1), 1.7 / Math.max(k, 0.5)],
    uLook: [o.metal || 0, o.rough ?? 0.5, o.age ?? 0.8, o.seed || 0], ...B, ...air(f, { ...o, shadowPass }) } });
}
function gear(f, S, B, o) { if (o.shadow) gearItem(f, S, B, o, true); gearItem(f, S, B, o, false); }
function barItem(f, S, B, o, shadowPass) {
  const k = f.k, sh = f.shift(o.z ?? 0.6), dx = sh[0] + (shadowPass ? o.shadow.x : 0), dy = sh[1] + (shadowPass ? o.shadow.y : 0);
  const ax = o.a[0] + dx, ay = o.a[1] + dy, bx = o.b[0] + dx, by = o.b[1] + dy, len = Math.hypot(bx - ax, by - ay) / 2, grow = len + o.w + 6 + (shadowPass ? o.shadow.blur * 1.5 : 0) + (o.blur || 0) * 2;
  const cx = (ax + bx) / 2, cy = (ay + by) / 2;
  return f.custom("bar", { rect: [cx - grow, cy - grow, grow * 2, grow * 2], tex: { uGrime: "grime" }, u: {
    uBar: [cx, cy, len + (o.cap ?? 0), o.w], uBarB: [Math.atan2(by - ay, bx - ax), o.round ? 1 : 0, o.radius ?? 2, o.bolt || 0],
    uShade: [shadowPass ? o.shadow.a : 0, shadowPass ? o.shadow.blur : 0, 150 * k, o.taper ?? 1], uLook: [o.metal ?? 2, o.rough ?? 0.45, o.age ?? 0.8, o.seed || 0], ...B, ...air(f, { ...o, shadowPass }) } });
}
function bar(f, S, B, o) { if (o.shadow) barItem(f, S, B, o, true); barItem(f, S, B, o, false); }

function clockNow() {
  const env = typeof process !== "undefined" && process.env && process.env.EMBER_CLOCK;      // a fixed time for a picture: "10:40:12"
  if (env) { const [h, m, s] = env.split(":").map(Number); return [h, m, s || 0]; }
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, +x.value]));
    return [p.hour, p.minute, p.second];
  } catch { const d = new Date(); return [d.getHours(), d.getMinutes(), d.getSeconds()]; }
}

const iron = { metal: "iron", rough: 0.5, wear: 0.75, patina: 0.5 };
const brass = { metal: "brass", rough: 0.55, wear: 0.6, patina: 0.9, tint: [0.66, 0.66, 0.70] };
const slate = (opacity) => ({ kind: "glass", color: [0.105, 0.085, 0.07], opacity, sheen: 0.7 });

export default {
  id: "clock",
  name: "The Clock Tower",
  assets: 1,
  heroRect,
  face: [0.20, 0.07, 0.60, 0.74],          // her face inside her picture, porthole to chin: what must stay in view and uncovered
  textures: {
    dial: { src: "dial.webp", phone: "dial-phone.webp", mips: true },
    numerals: { src: "numerals.webp", mips: true },
    brick: { src: "brick.webp", mips: true, repeat: true },
    grime: { src: "grime.webp", mips: true, repeat: true },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
    inner: { src: "inner.webp" },
  },
  shaders: (GLSL) => ({
    dial: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + DIAL_FS },
    gear: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + GLSL.LIGHTS + COMMON + GEAR_FS },
    bar: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + GLSL.LIGHTS + COMMON + BAR_FS },
  }),
  ambient: [0.105, 0.088, 0.07],
  sky: [0.50, 0.44, 0.36],
  camera: { x: 34, y: 18, glass: 1 },
  grade: { exposure: 1.0, contrast: 1.07, saturation: 1.0, bloom: 0.75, vignette: 0.55, vignetteReach: 0.4, grain: 0.04, lift: [0.010, 0.007, 0.004], gain: [1.02, 1.0, 0.96] },
  moods: { listening: { heat: 0.2 }, thinking: { heat: 0.8 } },

  /* Furniture: japanned cast iron with brass screws, and dark glass. Nothing glows that is not a lamp. */
  skins: {
    console: { ...iron, wear: 0.85, radius: 2, frame: 16, bevel: 7, bead: 3, rivet: { pitch: 72, r: 3.6, inset: 8, kind: 2 }, fill: { kind: "plate", color: [1.5, 1.45, 1.35], scale: 248 }, shadow: { y: -10, blur: 40, a: 0.8 } },
    window: { ...iron, radius: 10, frame: 22, bevel: 7, bead: 4.5, rivet: { pitch: 58, r: 3.4, inset: 11, kind: 3 }, gusset: { len: 52, bolt: 4.6 }, fill: slate(0.93), shadow: { y: 12, blur: 34, a: 0.8 } },
    reading: { ...iron, radius: 8, frame: 15, bevel: 5.5, bead: 3.4, rivet: { pitch: 52, r: 2.7, inset: 7.5, kind: 3 }, gusset: { len: 34, bolt: 3.6 }, fill: slate(0.9), shadow: { y: 10, blur: 28, a: 0.75 } },
    drawer: { ...iron, radius: 10, frame: 16, bevel: 6, bead: 4, rivet: { pitch: 56, r: 2.9, inset: 8, kind: 3 }, gusset: { len: 42, bolt: 4 }, fill: slate(0.975), shadow: { y: 16, blur: 44, a: 0.85 } },
    key: { ...iron, wear: 0.9, radius: 6, frame: 5.5, bevel: 3.4, bead: 1.6, fill: { kind: "enamel", color: [0.07, 0.058, 0.048] }, shadow: { y: 3, blur: 8, a: 0.65 }, press: true, lamp: { x: 17, r: 4.6, rh: 0.115, color: [1, 0.62, 0.22] } },
    chip: { ...brass, rough: 0.5, radius: 5, frame: 4.2, bevel: 2.8, bead: 1.3, fill: { kind: "enamel", color: [0.085, 0.07, 0.056] }, shadow: { y: 2, blur: 6, a: 0.6 }, press: true },
    go: { metal: "copper", rough: 0.45, wear: 0.8, patina: 0.45, radius: 7, frame: 6, bevel: 3.6, bead: 1.8, fill: { kind: "enamel", color: [0.52, 0.15, 0.05] }, shadow: { y: 3, blur: 9, a: 0.65 }, press: true },
    strut: { ...iron, radius: 5, frame: 7, bevel: 6, bead: 0.01, fill: { kind: "plate", color: [1.3, 1.25, 1.2] }, shadow: { y: 6, blur: 14, a: 0.55 } },
    bezel: { ...iron, wear: 0.85, radius: 0, frame: 9, bevel: 4, bead: 2.2, rivet: { pitch: 104, r: 2.4, inset: 4.6, kind: 2 }, fill: { kind: "none" } },
    dial: { ...brass, rough: 0.4, wear: 0.9, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", color: [0.92, 0.88, 0.76] }, shadow: { y: 8, blur: 20, a: 0.8 } },
    clock: { ...brass, rough: 0.4, wear: 0.9, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", clock: true, color: [0.92, 0.88, 0.76] }, shadow: { y: 8, blur: 20, a: 0.8 } },
    "window-s": { ...iron, radius: 8, frame: 12, bevel: 4.2, bead: 2.8, rivet: { pitch: 42, r: 2.1, inset: 6.5, kind: 3 }, fill: slate(0.93), shadow: { y: 8, blur: 22, a: 0.8 } },
    "reading-s": { ...iron, radius: 6, frame: 8, bevel: 3.3, bead: 2, fill: slate(0.92), shadow: { y: 5, blur: 14, a: 0.75 } },
    "drawer-s": { ...iron, radius: 8, frame: 10, bevel: 4, bead: 2.4, rivet: { pitch: 42, r: 2, inset: 5.5, kind: 3 }, fill: slate(0.97), shadow: { y: 10, blur: 30, a: 0.85 } },
    plate: { ...brass, rough: 0.45, wear: 0.9, radius: 4, frame: 4.2, bevel: 2.6, bead: 1.2, fill: { kind: "enamel", color: [0.06, 0.05, 0.04] }, shadow: { y: 3, blur: 8, a: 0.7 } },
  },

  lights(f) {
    const S = stageOf(f), md = mood(f), hh = S.hh, face = S.P(0, 0.52), lamp = S.P(-0.30, 0.98);
    const flick = 0.95 + 0.05 * Math.sin(f.t * 9.1) * Math.sin(f.t * 5.3 + 1);
    return [
      // the dial: a broad light from the middle of the room
      { x: S.dial.x, y: S.dial.y, z: hh * 0.55, reach: hh * 1.5, color: md.tint, power: 0.5 * md.glow },
      // the keeper's lamp: on our side of the movement, low and a little to the left
      { x: lamp[0], y: lamp[1], z: hh * 0.85, reach: hh * 2.1, color: [1, 0.89, 0.72], power: 1.15 * flick * (1 - 0.8 * md.alarm) * (1 - 0.3 * md.work) },
      // her own eyes and mouth
      { x: face[0], y: face[1], z: hh * 0.36, reach: hh * 0.6, color: [1, 0.52, 0.17], power: 0.15 + 0.75 * f.ch.eye + 0.6 * f.ch.mouth * (0.4 + 0.6 * md.voice) },
      // what comes up from below when something is wrong
      { x: f.view.w * 0.5, y: f.view.h * 1.15, z: 300, reach: f.view.w * 0.55, color: [1, 0.12, 0.05], power: 1.0 * md.alarm * (0.6 + 0.4 * Math.sin(f.t * 6)) },
    ];
  },

  build(f) {
    const S = stageOf(f), md = mood(f), hh = S.hh, m = f.reduced ? STILL : M, k = f.k;
    const B = { uBack: [S.dial.x, S.dial.y, S.dial.R, md.glow], uBackC: md.tint.map((c) => c * 1.05) };
    const P = S.P, sx = (v) => v * hh;
    // the back of the room: brick, the dial, its numerals, and the hands telling the time from outside
    const [hr, mn, sc] = clockNow(), minutes = mn + sc / 60, hours = (hr % 12) + minutes / 60;
    const it = f.custom("dial", { tex: { uPlate: "dial", uNum: "numerals", uBrick: "brick" }, blend: "none",
      u: { uDial: [S.dial.x, S.dial.y, S.dial.R / PLATE.glass, PLATE.glass], uGlow: [md.glow, 0.22 + 0.5 * md.listen, 0.30 + 0.16 * md.glow, f.t], uTint: md.tint,
        uHands: [-hours * 30 * RAD, -minutes * 6 * RAD, 0.9, 1.4 * k] } });
    it.clear = [0, 0, 0, 0];
    const wheel = (w) => {
      const c = P(w.at[0], w.at[1]);
      gear(f, S, B, { x: c[0], y: c[1], R: sx(w.R), ang: w.phase + w.k * m.drive, n: w.n, dep: sx(w.dep), rim: sx(w.rim || 0), hub: sx(w.hub || 0), spokes: w.spokes, sw: w.sw ? [sx(w.sw[0]), sx(w.sw[1])] : null,
        arbor: sx(w.kind === 1 ? w.rp * 0.36 : Math.min(0.014, w.R * 0.12)), kind: w.kind, thick: sx(w.thick) * 2.2, z: w.z, metal: w.metal, rough: w.kind === 1 ? 0.4 : 0.5, age: 0.85, seed: w.seed,
        fog: w.far ? 0.5 : w.z < 0.5 ? 0.1 : 0, blur: w.far ? 1.2 * k : 0, gain: w.far ? 0.55 : w.z < 0.5 ? 0.9 : 1,
        shadow: w.front ? { x: sx(0.012), y: sx(-0.016), blur: sx(0.022), a: 0.45 } : null });
    };
    for (const w of WHEELS) if (w.far) wheel(w);
    for (const w of WHEELS) if (!w.far && !w.front) wheel(w);
    // the frame: a beam across the top and two uprights, with a brass bush where each arbor turns
    const iron = { metal: 3, rough: 0.5, age: 0.7 };
    for (const [x, ids, seed] of [[XL, ["aW", "bW", "cW"], 41], [XR, ["dW", "eW"], 42]]) {
      bar(f, S, B, { ...iron, a: P(x, -0.2), b: P(x, 1.06), w: sx(0.017), z: 0.8, seed, shadow: { x: sx(0.01), y: 0, blur: sx(0.012), a: 0.4 } });
      for (const id of ids) { const c = P(x, BY[id].at[1]); gear(f, S, B, { x: c[0], y: c[1], R: sx(0.026), kind: 3, z: 0.8, metal: 0, rough: 0.4, age: 0.7, seed: seed + id.charCodeAt(0), arbor: sx(0.009), bevel: sx(0.004), ang: 0.4 }); }
    }
    // the pendulum, hung from above the screen
    const pend = Math.sin(Math.PI * m.tm) * m.amp;
    { const piv = P(0.70, -0.32), L = sx(1.12), a = pend * 3.6 * RAD, dir = [Math.sin(a), Math.cos(a)], bob = [piv[0] + dir[0] * L, piv[1] + dir[1] * L];
      bar(f, S, B, { a: piv, b: [bob[0] + dir[0] * sx(0.125), bob[1] + dir[1] * sx(0.125)], w: sx(0.0085), round: true, metal: 2, rough: 0.3, age: 0.5, z: 0.92, seed: 21, shadow: { x: sx(0.016), y: sx(-0.008), blur: sx(0.012), a: 0.35 } });
      gear(f, S, B, { x: bob[0], y: bob[1], R: sx(0.086), ang: -a + 0.5, kind: 3, thick: sx(0.05), z: 0.92, metal: 0, rough: 0.42, age: 0.8, seed: 22, arbor: sx(0.011), bevel: sx(0.007), shadow: { x: sx(0.018), y: sx(-0.01), blur: sx(0.022), a: 0.45 } });
      gear(f, S, B, { x: bob[0] + dir[0] * sx(0.108), y: bob[1] + dir[1] * sx(0.108), R: sx(0.018), ang: 0.2, n: 14, dep: sx(0.004), kind: 1, thick: sx(0.01), z: 0.92, metal: 0, rough: 0.4, age: 0.6, seed: 23, arbor: 0 }); }
    // Ember
    if (S.box) {
      const r = S.r;
      f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", innerTex: "inner", depth: 0.30, distance: 2.6, pivot: [0.5, 0.42, 0.3], turn: 0.9,
        regions: [[PORT[0], PORT[1], PORT[2] * 1.25, PORT[3] * 1.25], [MOUTH[0], MOUTH[1], 0.175, 0.05], [EYE_L[0], EYE_L[1], 0.066, 0.053], [EYE_R[0], EYE_R[1], 0.066, 0.053]],
        inner: [0.2972, 0.6514, 0.4073, 0.2641], jaw: { y: 0.5722, depth: 0.2, rest: 0, open: 0.10 },
        hot: [1, 0.56, 0.18], cool: md.tint.map((c) => c * 0.9), coolDir: [-0.35 - f.cam.x * 0.5, -0.6, 0.55, 0.30 * md.glow] });
      // the escapement in her forehead: thirty teeth, one let go at every tick
      const pc = at(r, PORT), rx = PORT[2] * r[2], ry = PORT[3] * r[3], clip = [pc[0], pc[1], rx * 0.985, ry * 0.985], sq = ry / rx;
      gear(f, S, B, { x: pc[0], y: pc[1] + ry * 0.2, R: rx * 0.74, ang: m.esc, n: 30, dep: rx * 0.14, rim: rx * 0.05, hub: rx * 0.14, spokes: 5, sw: [rx * 0.04, rx * 0.03], arbor: rx * 0.055, kind: 2, thick: 0, squash: sq, fixed: true, metal: 0, rough: 0.35, age: 0.4, seed: 31, clip, grain: 0.5, bevel: 1 });
    }
    for (const w of WHEELS) if (w.front) wheel(w);
  },

  setup(core) {
    M = still();
    // dust in the light of the dial
    core.emitter({ kind: 2, max: 46, layer: "mid", depth: 0.7, fadeIn: 0.25, fadeOut: 0.6, warm: 220,
      rate: () => 2.6,
      spawn(f) { return { x: f.random() * f.view.w, y: f.random() * f.view.h * 0.8, vx: (f.random() - 0.5) * 7, vy: -1 - 4 * f.random(), life: 9 + 8 * f.random(), size: (0.9 + 2.2 * f.random() * f.random()) * f.k + 0.4, color: [1, 0.86, 0.62], a: 0.07 + 0.11 * f.random() }; } });
    core.emitter({ kind: 2, max: 30, layer: "front", depth: 1.7, fadeIn: 0.25, fadeOut: 0.6, warm: 200,
      rate: () => 1.6,
      spawn(f) { return { x: f.random() * f.view.w, y: f.random() * f.view.h * 0.9, vx: (f.random() - 0.5) * 9, vy: -2 - 5 * f.random(), life: 9 + 8 * f.random(), size: (1.4 + 3.2 * f.random() * f.random()) * f.k + 0.4, color: [1, 0.82, 0.56], a: 0.05 + 0.08 * f.random() }; } });
  },
  update(core, dt) { stepMachine(core, dt); },
};
