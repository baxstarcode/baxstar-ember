/* Place 5: The Clock Tower.
   Inside the movement of a great tower clock, behind its glowing glass dial. The dial tells the real time, read
   from behind. Every wheel here is drawn by this file's own shader, from its tooth count: nothing that turns is a
   picture, so the light stays where it is while the part turns, and the teeth are really in mesh. Ember is a brass
   skull at the hub of it all: the great wheel turns around her head, four idlers take its motion out between the
   hours, and a train of wheels stands on an iron upright at each side. The escapement runs in the round window in
   her forehead, one tick a second.
   Layers, far to near: brick, the dial with its numerals and the shadows of its hands, wheels far back in the dark,
   the great wheel, the trains in two planes, the uprights, bell, hammer and fly, the pendulum, Ember, dust. */

const HERO = [1817, 2272];
// where things are on her picture, as fractions of its width and height
const PORT = [0.4981, 0.1835, 0.1007, 0.0682];          // the porthole in her forehead: centre, radii
const EYE_L = [0.3396, 0.4036], EYE_R = [0.6714, 0.404], MOUTH = [0.4981, 0.7139];
const DIAL_AT = 0.43, DIAL_R = 0.72;                    // the dial's centre down her picture, and its glass radius, in her heights
const PLATE = { c: [0.4995, 0.5005], glass: 0.9082 };  // the dial on its plate: centre (uv), glass radius as a part of half the plate
// The numerals stand between 0.398 and 0.535 of her height from the dial's centre (bake_clock.py): just outside her
// skull, which is why the great wheel's teeth stop at 0.382 and the trains stand outside 0.535.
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
uniform vec4 uG[12];     // everything a piece needs, handed over in one call. Rows 0 to 6 are the piece's own shape (see each program)
#define uLook uG[7]      // metal (0 brass, 1 bronze, 2 steel, 3 black iron), roughness, age, seed
#define uAir uG[8]       // haze 0..1, softness (px), gain, pass (0 the piece, 1 its shadow)
#define uBack uG[9]      // the lit dial behind everything: centre.xy (px), glass radius (px), strength
#define uBackC uG[10].rgb
#define uFogC uG[11].rgb
uniform sampler2D uGrime;
float glassBehind(vec2 w){ return uBack.w*(1.0 - smoothstep(0.84, 1.25, length(w - uBack.xy)/uBack.z)); }
// Aged metal under the lamps of the room. N: normal, z toward the eye. T: the way a lathe left its lines (zero: none).
vec3 metalLight(vec3 alb, float rough, vec3 N, vec2 T, float ao, vec2 w){
  vec3 V = vec3(0.0, 0.0, 1.0), R = reflect(-V, N);
  vec3 col = alb*uAmb*1.5*ao;
  vec3 env = uSky*(0.20 + 0.5*smoothstep(-0.3, 0.9, -R.y))*smoothstep(-0.3, 0.7, R.z);     // the dim room in front and above
  env += uBackC*glassBehind(w)*smoothstep(0.25, -0.5, R.z)*0.5;                           // the glass behind, in the faces that turn right away
  col += env*alb*(1.0 - 0.45*rough)*ao;
  float sh = mix(70.0, 7.0, rough), lathe = step(0.001, dot(T, T));
  for (int i = 0; i < 4; i++) {
    vec3 Lv = vec3(uLP[i].xy - w, uLP[i].z); float dl = length(Lv); vec3 L = Lv/dl;
    float att = 1.0/(1.0 + dl*dl/(uLP[i].w*uLP[i].w));
    float nl = max(dot(N, L), 0.0); vec3 Hh = normalize(L + V);
    float nh = max(dot(N, Hh), 0.0), sp = pow(nh, sh)*(sh + 8.0)/36.0;
    float th = dot(T, Hh.xy), an = exp(-th*th*mix(70.0, 10.0, rough))*nh*nh*nh*lathe;   // the light smears across the lathe lines
    col += uLC[i].rgb*att*alb*(nl*0.46 + (sp*0.8 + an*0.8)*nl)*ao;
  }
  return col;
}
vec3 metalAlb(float id){ return id < 0.5 ? vec3(0.50, 0.42, 0.25) : id < 1.5 ? vec3(0.40, 0.295, 0.18) : id < 2.5 ? vec3(0.245, 0.235, 0.23) : vec3(0.135, 0.14, 0.135); }
vec3 metalTarnish(float id){ return id < 1.5 ? vec3(0.12, 0.088, 0.052) : id < 2.5 ? vec3(0.085, 0.062, 0.045) : vec3(0.05, 0.034, 0.024); }
vec3 metalWorn(float id){ return id < 0.5 ? vec3(0.78, 0.68, 0.46) : id < 1.5 ? vec3(0.66, 0.52, 0.34) : id < 2.5 ? vec3(0.56, 0.55, 0.55) : vec3(0.36, 0.35, 0.33); }
vec3 airOver(vec3 col, vec2 w){ return mix(col*uAir.z, uFogC + uBackC*glassBehind(w)*0.22, uAir.x); }
`;

/* A wheel, from its tooth count. Kinds: 0 a crossed-out wheel, 1 a pinion (solid, fat leaves), 2 an escape wheel
   (leaning points), 3 a turned disc with no teeth (the pendulum's bob), 4 a ratchet, 5 a fly with two vanes,
   6 a bell seen from the side (its mouth down). */
const GEAR_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
#define uGear uG[0]      // centre.xy (px), tip radius (px), angle
#define uTeeth uG[1]     // count, tooth depth (px), rim width (px), hub radius (px)
#define uSpoke uG[2]     // count, half width at the hub (px), half width at the rim (px), arbor radius (px)
#define uForm uG[3]      // kind, thickness (px), squash (1 = face on), bevel (px)
#define uSide uG[4]      // where the back face shows: offset.xy (px)
#define uClip uG[5]      // an ellipse the piece is seen through: centre.xy, radii.xy (0 = none)
#define uShade uG[6]     // shadow strength, shadow softness (px), px to one repeat of the stains, lathe lines per px
float smax(float a, float b, float k){ float h = clamp(0.5 + 0.5*(a - b)/k, 0.0, 1.0); return mix(b, a, h) + k*h*(1.0 - h); }
float gCorner;
float shape(vec2 p){
  float r = length(p), a = atan(p.y, p.x), R = uGear.z, kind = uForm.x, n = uTeeth.x, dep = uTeeth.y;
  float rho = R; gCorner = 0.0;
  if (kind > 5.5) {                                    // the bell: a crown, a shoulder and a flaring mouth
    float t = clamp((p.y + R*0.80)/(R*1.55), 0.0, 1.0);
    float w = R*(0.40*sqrt(clamp(t/0.14, 0.0, 1.0)) + 0.20*t + 0.40*t*t*t*t);
    float d = max(abs(p.x) - w, max(-p.y - R*0.80, p.y - R*0.75));
    return min(d, max(abs(p.x) - R*0.07, abs(p.y + R*0.90) - R*0.12));          // the stud it hangs by
  }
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
  float reach = uGear.z + 4.0 + uAir.y*2.0 + uShade.y*2.0 + length(uSide.xy);
  if (dot(pw, pw) > reach*reach) discard;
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
  alb = mix(alb, metalWorn(metal), clamp(edge*0.34 + tooth*0.16, 0.0, 0.55)*(0.35 + 0.65*gm.b));      // where hands and teeth have rubbed it bright
  rough = clamp(rough - tooth*0.10 - edge*0.06, 0.10, 1.0);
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
  if (kind > 0.5 && kind < 1.5) {                                  // a pinion's face is turned: a step down toward the arbor
    float st = R*0.52; N.xy += radS*exp(-pow((r - st)/max(R*0.05, 1.0), 2.0))*0.9; ao *= 1.0 - 0.35*smoothstep(st + R*0.06, st - R*0.02, r)*step(uSpoke.w*1.9, r);
  }
  if (kind > 5.5) {                                                // a bell is round: its sides turn away, and a moulding runs round the mouth
    float t = clamp((p.y + R*0.80)/(R*1.55), 0.0, 1.0), w = max(R*(0.40*sqrt(clamp(t/0.14, 0.0, 1.0)) + 0.20*t + 0.40*t*t*t*t), 1.0);
    float u = clamp(p.x/w, -1.0, 1.0); vec2 ax = vec2(ca, sa*uForm.z), up = vec2(-sa, ca*uForm.z);
    N = vec3(ax*u*1.35 - up*(0.25 + 1.4*t*t*t)*0.55, sqrt(max(1.0 - u*u, 0.03)));
    float band = exp(-pow((t - 0.90)/0.03, 2.0)) - 0.8*exp(-pow((t - 0.955)/0.02, 2.0)) + 0.6*exp(-pow((t - 0.30)/0.022, 2.0)) + 0.5*exp(-pow((t - 0.12)/0.02, 2.0));
    N.xy += up*band*0.6; ao *= 1.0 - 0.3*abs(band); lathe = 0.0;
    ao *= 0.42 + 0.58*sqrt(max(1.0 - u*u, 0.0));                    // a round thing: its sides turn into the dark
    alb = mix(alb, metalAlb(metal)*0.95, 0.55); rough = mix(rough, 0.3, 0.5);
  }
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

/* A straight piece: a rod, a lever, a bar of the frame. A bar of the frame can carry a row of bolts and up to
   six bosses, each with the end of an arbor turning in it. */
const BAR_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
#define uBar uG[0]       // centre.xy (px), half length, half width
#define uBarB uG[1]      // angle, form (0 a flat bar with bevels, 1 a round rod), corner radius (px), width at the far end as a part of the width
#define uBolt uG[2]      // bolt radius (px), bolt pitch along the bar (px, 0: none), boss radius (px), radius of the arbor in a boss (px)
#define uClip uG[5]      // an ellipse the piece is seen through: centre.xy, radii.xy (0 = none)
#define uShade uG[6]     // shadow strength, shadow softness (px), px to one repeat of the stains, 0
float bossAt(int i){ return i < 4 ? uG[3][i] : uG[4][i - 4]; }      // where the six bosses are along the bar, px from its middle (past its end: none)
void main(){
  float clipE = 0.0;
  if (uClip.z > 0.0) { clipE = length((vW - uClip.xy)/uClip.zw); if (clipE > 1.0) discard; }
  vec2 pw = vW - uBar.xy; float ca = cos(uBarB.x), sa = sin(uBarB.x);
  vec2 p = vec2(pw.x*ca + pw.y*sa, -pw.x*sa + pw.y*ca);        // along x, across y
  vec2 hs = uBar.zw; hs.y *= mix(1.0, uBarB.w, clamp(p.x/hs.x*0.5 + 0.5, 0.0, 1.0));
  float rr = min(uBarB.z, min(hs.x, hs.y));
  vec2 q = abs(p) - hs + rr; float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr;
  float lb = 1e5, Rb = uBolt.z;
  if (Rb > 0.5) for (int i = 0; i < 6; i++) if (abs(bossAt(i)) < hs.x + Rb) lb = min(lb, length(p - vec2(bossAt(i), 0.0)));
  float dBar = d; d = min(d, lb - Rb);
  if (uAir.w > 0.5) { float s = max(uShade.y, 0.5); o = vec4(0.0, 0.0, 0.0, (1.0 - smoothstep(-s, s, d))*uShade.x); return; }
  float soft = 0.7 + uAir.y, cov = 1.0 - smoothstep(-soft, soft, d);
  if (cov < 0.004) discard;
  vec2 g = vec2(dFdx(d), dFdy(d)); vec2 gn = g/max(length(g), 1e-3);
  vec3 gm = texture(uGrime, p/uShade.z + uLook.w*vec2(0.61, 0.23)).rgb;
  float metal = uLook.x;
  vec3 alb = metalAlb(metal)*(0.72 + 0.56*gm.g);
  float stain = smoothstep(0.50, 0.80, gm.r);
  alb = mix(alb, metalTarnish(metal), clamp(stain*0.8*uLook.z, 0.0, 0.9));
  float rough = clamp(uLook.y*(0.7 + 0.7*gm.g) + stain*0.25, 0.10, 1.0), ao = 1.0;
  vec2 across = vec2(-sa, ca);
  vec3 N; vec2 T = vec2(0.0);
  if (uBarB.y > 0.5) { float t = clamp(p.y/hs.y, -1.0, 1.0); N = normalize(vec3(across*t, sqrt(max(1.0 - t*t, 0.03)))); T = across; ao = 0.8 + 0.2*(1.0 - t*t); }
  else {
    float bev = min(2.6, hs.y*0.45), e = clamp(-d/bev, 0.0, 1.0);
    N = vec3(gn*(1.0 - e)*(1.0 - e)*1.4, 1.0); N.xy += (gm.gb - 0.5)*0.16;
    alb = mix(alb, metalWorn(metal), (1.0 - smoothstep(0.0, 2.0, -d))*0.55*(0.35 + 0.65*gm.b));
    ao *= 0.86 + 0.14*smoothstep(0.0, hs.y*0.8, -dBar);                       // a cast bar is hollowed a little along its middle
    float br = uBolt.x;
    if (br > 0.5 && uBolt.y > 0.5 && lb > Rb + br*2.0) {                      // a row of bolts
      float cx = (floor(p.x/uBolt.y) + 0.5)*uBolt.y, l = length(p - vec2(cx, 0.0));
      if (abs(cx) < hs.x - br*2.0 && l < br*1.6) { vec2 dir = (p - vec2(cx, 0.0))/max(l, 0.01), ds = vec2(dir.x*ca - dir.y*sa, dir.x*sa + dir.y*ca);
        if (l < br) { N = vec3(ds*(l/br)*1.2, 1.0); alb = metalWorn(metal)*(0.55 + 0.5*gm.g); rough = 0.38; }
        else ao *= 0.5 + 0.5*smoothstep(br, br*1.6, l); }
    }
    if (lb < Rb + 3.0) {                                                      // a brass boss with the arbor's end in it
      float c2 = 1e5; vec2 pc = p;
      for (int i = 0; i < 6; i++) { vec2 pb = p - vec2(bossAt(i), 0.0); float li = dot(pb, pb); if (li < c2) { c2 = li; pc = pb; } }
      float l = length(pc), Ra = uBolt.w; vec2 dir = pc/max(l, 0.01), ds = vec2(dir.x*ca - dir.y*sa, dir.x*sa + dir.y*ca);
      if (l < Rb) {
        alb = vec3(0.56, 0.46, 0.25)*(0.7 + 0.5*gm.g); alb = mix(alb, vec3(0.13, 0.10, 0.06), stain*0.6); rough = 0.4;
        N = vec3(ds*(smoothstep(Rb*0.62, Rb, l)*1.25 - smoothstep(Ra*1.7, Ra*1.15, l)*0.9*step(Ra, l)), 1.0);
        ao = mix(1.0, 0.4, exp(-pow((l - Ra*1.03)/max(Ra*0.14, 0.8), 2.0)));
        if (l < Ra) { alb = vec3(0.40, 0.40, 0.43)*(0.65 + 0.6*gm.g); rough = 0.28; N = vec3(ds*smoothstep(Ra*0.5, Ra, l)*1.1, 1.0); ao *= 1.0 - 0.55*exp(-pow(l/(Ra*0.2), 2.0)); }
      } else ao *= 0.55 + 0.45*smoothstep(Rb, Rb + 3.0, l);
    }
    N = normalize(N);
  }
  vec3 col = metalLight(alb, rough, N, T, ao, vW);
  if (uClip.z > 0.0) col *= 1.0 - 0.7*smoothstep(0.62, 1.0, clipE);
  col = airOver(col, vW);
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
    dark = max(dark, 1.0 - smoothstep(-sh, sh, hand(qd, uHands.x, 0.70, 0.058, 0.038, 0.2, 0.78)));       // the hour hand ends among the numerals
    dark = max(dark, 1.0 - smoothstep(-sh, sh, hand(qd, uHands.y, 0.885, 0.040, 0.018, 0.24, 2.0)));      // the minute hand reaches the minute track
    lit *= 1.0 - uHands.z*dark*glass*(1.0 - 0.5*num);
    c = mix(c, lit, 1.0 - smoothstep(1.035, 1.075, rg));
  }
  o = vec4(c, 1.0);
}`;

/* ---------- the movement ---------- */
// The wheels, as a clockmaker would list them. Tooth counts are real: a wheel's speed is its driver's speed
// times the ratio of their teeth, and its place is fixed by the two pitch circles touching.
// at: centre in her heights, from the middle of her picture's top edge. mesh: driven by that wheel; dir is where
// it stands from its driver (degrees, clockwise from the right), or x says which upright it pivots on and the
// direction follows. arbor: rides on the same arbor as that wheel. Two planes of wheels (z 0.56 and 0.7) stand
// behind the uprights; the last wheel of each train is in front of them.
const XL = -0.64, XR = 0.64;            // the two iron uprights the trains pivot on
const M0 = 0.0075;                      // the module (tooth size) of the great wheel and all that it drives directly
const idler = { n: 18, kind: 0, spokes: 3, rim: 0.012, hub: 0.022, sw: [0.0095, 0.0075], z: 0.56, thick: 0.014 };
const TRAIN = [
  { id: "great", n: 100, m: M0, at: [0, DIAL_AT], kind: 0, spokes: 5, rim: 0.034, hub: 0.12, sw: [0.02, 0.014], z: 0.42, metal: 1, thick: 0.016, seed: 1 },
  // four idlers take its motion out between the hours: past II and III, IX and VIII, IV and V, X and XI
  { ...idler, id: "i1", mesh: "great", dir: 195, metal: 0, seed: 2 },
  { ...idler, id: "i2", mesh: "great", dir: 15, metal: 0, seed: 3 },
  { ...idler, id: "i3", mesh: "great", dir: 135, metal: 1, seed: 4 },
  { ...idler, id: "i4", mesh: "great", dir: -45, metal: 1, seed: 5 },
  // the left train, down its upright
  { id: "aW", mesh: "i1", x: XL, up: true, n: 40, kind: 0, spokes: 5, rim: 0.02, hub: 0.034, sw: [0.012, 0.009], z: 0.56, metal: 0, thick: 0.012, seed: 6 },
  { id: "aP", arbor: "aW", n: 16, m: 0.0085, kind: 1, z: 0.7, metal: 2, thick: 0.03, seed: 7 },
  { id: "bW", mesh: "aP", dir: 90, n: 24, kind: 0, spokes: 4, rim: 0.018, hub: 0.03, sw: [0.011, 0.008], z: 0.7, metal: 1, thick: 0.012, seed: 8 },
  { id: "bP", arbor: "bW", n: 14, m: 0.0095, kind: 1, z: 0.56, metal: 2, thick: 0.03, seed: 9 },
  { id: "cW", mesh: "bP", dir: 90, n: 22, kind: 0, spokes: 4, rim: 0.019, hub: 0.03, sw: [0.012, 0.009], z: 0.56, metal: 0, thick: 0.014, seed: 10 },
  { id: "cP", arbor: "cW", n: 14, m: 0.0085, kind: 1, z: 0.7, metal: 2, thick: 0.03, seed: 11 },
  { id: "dW", mesh: "cP", dir: 90, n: 20, kind: 0, spokes: 4, rim: 0.017, hub: 0.028, sw: [0.011, 0.008], z: 0.7, metal: 1, thick: 0.012, seed: 12 },
  { id: "dP", arbor: "dW", n: 12, m: 0.0105, kind: 1, z: 1.0, front: true, metal: 2, thick: 0.03, seed: 13 },
  { id: "gW", mesh: "dP", dir: 55, n: 18, kind: 0, spokes: 3, rim: 0.02, hub: 0.03, sw: [0.013, 0.01], z: 1.0, front: true, metal: 0, thick: 0.02, seed: 14 },
  // the big wheel in the foreground: it stands behind the desk at the left and turns slowly, driven by the last wheel of the left train
  { id: "kW", mesh: "gW", dir: 168, n: 64, kind: 0, spokes: 6, rim: 0.034, hub: 0.075, sw: [0.021, 0.015], z: 1.0, front: true, open: true, metal: 1, thick: 0.012, seed: 24 },
  // the right train: down its upright to the last wheel, and up it to the fly
  { id: "rA", mesh: "i2", x: XR, up: false, n: 40, kind: 0, spokes: 6, rim: 0.02, hub: 0.034, sw: [0.011, 0.008], z: 0.56, metal: 1, thick: 0.012, seed: 15 },
  { id: "rB", mesh: "rA", dir: -90, n: 16, kind: 1, z: 0.56, metal: 2, thick: 0.03, seed: 16 },
  { id: "rC", arbor: "rB", n: 40, m: 0.006, kind: 0, spokes: 5, rim: 0.016, hub: 0.03, sw: [0.01, 0.0075], z: 0.7, metal: 0, thick: 0.01, seed: 17 },
  { id: "fP", mesh: "rC", dir: -90, n: 8, kind: 1, z: 0.7, metal: 2, thick: 0.03, seed: 18 },
  { id: "rP", arbor: "rA", n: 16, m: 0.0085, kind: 1, z: 0.7, metal: 2, thick: 0.03, seed: 19 },
  { id: "rE", mesh: "rP", dir: 90, n: 24, kind: 0, spokes: 4, rim: 0.018, hub: 0.03, sw: [0.011, 0.008], z: 0.7, metal: 0, thick: 0.012, seed: 20 },
  { id: "rEp", arbor: "rE", n: 12, m: 0.0105, kind: 1, z: 1.0, front: true, metal: 2, thick: 0.03, seed: 21 },
  { id: "rF", mesh: "rEp", dir: 125, n: 18, kind: 0, spokes: 3, rim: 0.02, hub: 0.03, sw: [0.013, 0.01], z: 1.0, front: true, metal: 1, thick: 0.02, seed: 22 },
  // other trains, far back in the dark. far says what they stand from: T her picture, L and R the two sides of the room
  { id: "fa", far: "L", n: 56, m: 0.0095, at: [0, 0], k: 0.8, kind: 0, spokes: 6, rim: 0.03, hub: 0.05, sw: [0.014, 0.01], z: 0.3, metal: 1, thick: 0, seed: 31 },
  { id: "fb", far: "L", mesh: "fa", dir: -48, n: 24, kind: 0, spokes: 4, rim: 0.024, hub: 0.036, sw: [0.012, 0.009], z: 0.3, metal: 0, thick: 0, seed: 32 },
  { id: "fc", far: "R", n: 48, m: 0.0095, at: [0, 0], k: -1.0, kind: 0, spokes: 6, rim: 0.03, hub: 0.05, sw: [0.014, 0.01], z: 0.3, metal: 0, thick: 0, seed: 33 },
  { id: "fd", far: "R", mesh: "fc", dir: 205, n: 26, kind: 0, spokes: 5, rim: 0.024, hub: 0.036, sw: [0.012, 0.009], z: 0.3, metal: 1, thick: 0, seed: 34 },
  { id: "fe", far: "T", n: 44, m: 0.0095, at: [XL - 0.06, -0.09], k: 0.9, kind: 0, spokes: 5, rim: 0.028, hub: 0.046, sw: [0.013, 0.01], z: 0.3, metal: 0, thick: 0, seed: 35 },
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
// bell, hammer and fly, at the top of the right upright
const BELL = [0.60, 0.098, 0.104], HAMMER = { pivot: [0.487, 0.268], len: 0.114, rest: -95, lift: -18 };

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
  // the great wheel: carried round a little by every tick, running free while she thinks, urged on by every syllable
  if (ph === "error" && M.was !== "error") M.slip = -0.35;
  M.slip = ease(M.slip, 0, 2.4);
  const want = M.rate * (0.5 + 1.5 * M.surge) + 6.5 * work * M.rate + 3.2 * voice + M.slip * 6;
  M.driveV = ease(M.driveV, want, ph === "listening" || ph === "error" ? 5 : 1.9);
  M.drive += M.driveV * dt * 2.0 * RAD;
  // the hammer lifts between syllables and falls on each one
  { const to = ph === "speaking" ? 1 - clamp(voice * 1.6) : 0, w = TAU * 6.5, z = 0.5, steps = Math.max(1, Math.ceil(dt / 0.004)), h = dt / steps, v0 = M.hamV;
    for (let i = 0; i < steps; i++) { M.hamV += (-2 * z * w * M.hamV - w * w * (M.ham - to)) * h; M.ham += M.hamV * h; }
    if (ph === "speaking" && v0 < -1.2 && M.ham < 0.12) M.ring = Math.max(M.ring, clamp(-v0 / 9)); }
  M.ring *= Math.exp(-dt * 3.2);
  M.was = ph;
}

/* ---------- where everything stands, for one frame ---------- */
function stageOf(f) {
  const box = f.box("ember"), win = f.box("window"), V = f.view, shape = V.shape;
  let r;
  if (box) r = heroRect(box, shape);
  else { const h = V.h * (shape === "tall" ? 0.42 : shape === "low" ? 1.0 : 0.669), w = h * HERO[0] / HERO[1]; r = [(shape === "low" ? V.w * 0.175 : V.w / 2) - w / 2, shape === "tall" ? 0 : V.h * 0.009, w, h]; }      // nobody in the room (the still): where she stands on a computer
  const sh = f.shift(0.85), hh = r[3], cx = r[0] + r[2] / 2 + sh[0], top = r[1] + sh[1];
  const P = (u, v) => [cx + u * hh, top + v * hh];
  const ds = f.shift(0.2), dial = { x: r[0] + r[2] / 2 + ds[0], y: r[1] + DIAL_AT * hh + ds[1], R: DIAL_R * hh };
  // the two sides of the room, where the side columns of the page are (the stylesheet's own sums), and its floor
  const big = shape === "wide" || shape === "square", floor = win ? win.y - 20 : V.h * 0.9;
  const col = Math.min(330, Math.max(214, V.w * 0.17));
  const side = shape === "wide" ? { l: 16 + col * 0.5, r: V.w - 16 - col * 0.5 } : { l: V.w * 0.06, r: V.w * 0.94 };
  return { box, r: [r[0] + sh[0], r[1] + sh[1], r[2], r[3]], hh, P, dial, cx, top, big, floor, side, vp: [V.w / 2 - f.cam.x * V.w * 0.22, V.h * 0.44 - f.cam.y * V.h * 0.2] };
}
const at = (r, uv) => [r[0] + uv[0] * r[2], r[1] + uv[1] * r[3]];
function mood(f) {
  const ch = f.ch, listen = clamp((ch.lean - 0.45) / 0.5), work = clamp(ch.work), alarm = clamp(ch.alarm), voice = clamp(ch.voice);
  const glow = ((0.56 + 0.04 * (ch.breath - 0.5)) * (1 - 0.45 * work) + 0.50 * listen + 0.36 * voice) * (1 - 0.94 * alarm) + 0.03 * alarm;
  let tint = mix3([1.0, 0.92, 0.78], [1.0, 0.66, 0.32], work);
  tint = mix3(tint, [1.0, 0.97, 0.90], listen); tint = mix3(tint, [0.50, 0.62, 0.95], alarm);
  return { glow, tint, listen, work, alarm, voice };
}

/* ---------- drawing ---------- */
// Every piece hands its numbers over as one array of twelve rows: seven of its own, then look, air and the room.
function pack(rows) { const a = new Array(48).fill(0); for (let i = 0; i < 12; i++) { const r = rows[i]; if (r) for (let j = 0; j < r.length && j < 4; j++) a[i * 4 + j] = r[j]; } return a; }
const FOG = [0.035, 0.026, 0.02];
const seen = (f, x, y, grow) => x + grow > 0 && y + grow > 0 && x - grow < f.view.w && y - grow < f.view.h;
function gearItem(f, S, B, o, shadowPass) {
  const k = f.k, sh = f.shift(o.z ?? 0.6), x = o.x + (o.fixed ? 0 : sh[0]) + (shadowPass ? o.shadow.x : 0), y = o.y + (o.fixed ? 0 : sh[1]) + (shadowPass ? o.shadow.y : 0);
  const th = o.thick || 0, off = shadowPass ? [0, 0] : [(S.vp[0] - x) / (f.view.h * 0.8) * th, (S.vp[1] - y) / (f.view.h * 0.8) * th];
  const grow = o.R + 4 + (o.blur || 0) * 2 + (shadowPass ? o.shadow.blur * 1.5 : Math.hypot(off[0], off[1]));
  if (!seen(f, x, y, grow)) return null;
  return f.custom("gear", { rect: [x - grow, y - grow, grow * 2, grow * 2], tex: { uGrime: "grime" }, u: { uG: pack([
    [x, y, o.R, o.ang || 0], [o.n || 0, o.dep || 0, o.rim || 0, o.hub || 0], [o.spokes || 0, o.sw ? o.sw[0] : 0, o.sw ? o.sw[1] : 0, o.arbor || 0],
    [o.kind || 0, th, o.squash || 1, o.bevel ?? Math.max(1.2, o.R * 0.022)], [off[0], off[1], 0, 0], (shadowPass ? o.shadow.clip : o.clip) || null,
    [shadowPass ? o.shadow.a : 0, shadowPass ? o.shadow.blur : 0, 150 * k * (o.grain || 1), 1.7 / Math.max(k, 0.5)],
    [o.metal || 0, o.rough ?? 0.5, o.age ?? 0.8, o.seed || 0], [o.fog || 0, o.blur || 0, o.gain ?? 1, shadowPass ? 1 : 0], B.back, B.backC, o.fogC || FOG]) } });
}
function gear(f, S, B, o) { if (o.shadow) gearItem(f, S, B, o, true); gearItem(f, S, B, o, false); }
function barItem(f, S, B, o, shadowPass) {
  const k = f.k, sh = f.shift(o.z ?? 0.6), dx = (o.fixed ? 0 : sh[0]) + (shadowPass ? o.shadow.x : 0), dy = (o.fixed ? 0 : sh[1]) + (shadowPass ? o.shadow.y : 0);
  const ax = o.a[0] + dx, ay = o.a[1] + dy, bx = o.b[0] + dx, by = o.b[1] + dy, len = Math.hypot(bx - ax, by - ay) / 2, bossR = o.boss ? o.boss.r : 0;
  const cx = (ax + bx) / 2, cy = (ay + by) / 2, grow = o.w + bossR + 6 + (shadowPass ? o.shadow.blur * 1.5 : 0) + (o.blur || 0) * 2;
  const x0 = Math.min(ax, bx) - grow, y0 = Math.min(ay, by) - grow, x1 = Math.max(ax, bx) + grow, y1 = Math.max(ay, by) + grow;
  if (x1 < 0 || y1 < 0 || x0 > f.view.w || y0 > f.view.h) return null;
  const at6 = [1e6, 1e6, 1e6, 1e6, 1e6, 1e6]; if (o.boss) o.boss.at.slice(0, 6).forEach((v, i) => { at6[i] = v; });
  return f.custom("bar", { rect: [x0, y0, x1 - x0, y1 - y0], tex: { uGrime: "grime" }, u: { uG: pack([
    [cx, cy, len + (o.cap ?? 0), o.w], [Math.atan2(by - ay, bx - ax), o.round ? 1 : 0, o.radius ?? 2, o.taper ?? 1], [o.bolt ? o.bolt.r : 0, o.bolt ? o.bolt.pitch : 0, bossR, o.boss ? o.boss.arbor : 0],
    at6.slice(0, 4), at6.slice(4), (shadowPass ? o.shadow.clip : o.clip) || null, [shadowPass ? o.shadow.a : 0, shadowPass ? o.shadow.blur : 0, 150 * k, 0],
    [o.metal ?? 2, o.rough ?? 0.45, o.age ?? 0.8, o.seed || 0], [o.fog || 0, o.blur || 0, o.gain ?? 1, shadowPass ? 1 : 0], B.back, B.backC, o.fogC || FOG]) } });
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
const brass = { metal: "brass", rough: 0.55, wear: 0.6, patina: 0.9, tint: [0.56, 0.56, 0.60] };
const slate = (opacity) => ({ kind: "glass", color: [0.105, 0.085, 0.07], opacity, sheen: 0.7 });

export default {
  id: "clock",
  name: "The Clock Tower",
  assets: 2,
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
  sky: [0.62, 0.55, 0.45],
  camera: { x: 34, y: 18, glass: 1 },
  grade: { exposure: 1.0, contrast: 1.07, saturation: 0.94, bloom: 0.7, vignette: 0.55, vignetteReach: 0.4, grain: 0.04, lift: [0.010, 0.007, 0.004], gain: [1.02, 1.0, 0.96] },
  moods: { listening: { heat: 0.2 }, thinking: { heat: 0.8 } },

  /* Furniture: japanned cast iron with brass screws, and dark glass. Nothing glows that is not a lamp. */
  skins: {
    console: { ...iron, wear: 0.85, radius: 2, frame: 16, bevel: 7, bead: 3, rivet: { pitch: 72, r: 3.6, inset: 8, kind: 2 }, fill: { kind: "plate", color: [1.5, 1.45, 1.35], scale: 248 }, shadow: { y: -10, blur: 40, a: 0.8 } },
    window: { ...iron, radius: 10, frame: 22, bevel: 7, bead: 4.5, rivet: { pitch: 58, r: 3.4, inset: 11, kind: 3 }, gusset: { len: 52, bolt: 4.6 }, fill: slate(0.93), shadow: { y: 12, blur: 34, a: 0.8 } },
    reading: { ...iron, radius: 8, frame: 15, bevel: 5.5, bead: 3.4, rivet: { pitch: 52, r: 2.7, inset: 7.5, kind: 3 }, gusset: { len: 34, bolt: 3.6 }, fill: slate(0.9), shadow: { y: 10, blur: 28, a: 0.75 } },
    drawer: { ...iron, radius: 10, frame: 16, bevel: 6, bead: 4, rivet: { pitch: 56, r: 2.9, inset: 8, kind: 3 }, gusset: { len: 42, bolt: 4 }, fill: slate(0.975), shadow: { y: 16, blur: 44, a: 0.85 } },
    key: { ...iron, wear: 0.9, radius: 6, frame: 5.5, bevel: 3.4, bead: 1.6, fill: { kind: "enamel", color: [0.07, 0.058, 0.048] }, shadow: { y: 3, blur: 8, a: 0.65 }, press: true, lamp: { x: 14.5, r: 4.2, rh: 0.105, color: [1, 0.62, 0.22] } },
    chip: { ...iron, wear: 0.95, radius: 5, frame: 4.2, bevel: 2.8, bead: 1.3, fill: { kind: "enamel", color: [0.085, 0.07, 0.056] }, shadow: { y: 2, blur: 6, a: 0.6 }, press: true },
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
    const S = stageOf(f), md = mood(f), hh = S.hh, face = S.P(0, 0.52), lamp = S.P(-0.06, 1.0);
    const flick = 0.95 + 0.05 * Math.sin(f.t * 9.1) * Math.sin(f.t * 5.3 + 1);
    return [
      // the dial: a broad light from the middle of the room
      { x: S.dial.x, y: S.dial.y, z: hh * 0.55, reach: hh * 1.5, color: md.tint, power: 0.5 * md.glow },
      // the keeper's lamp: on our side of the movement, low in the middle of the room
      { x: lamp[0], y: lamp[1], z: hh * 0.95, reach: hh * 2.2, color: [1, 0.89, 0.72], power: 1.5 * flick * (1 - 0.8 * md.alarm) * (1 - 0.3 * md.work) },
      // her own eyes and mouth
      { x: face[0], y: face[1], z: hh * 0.36, reach: hh * 0.6, color: [1, 0.52, 0.17], power: 0.15 + 0.75 * f.ch.eye + 0.6 * f.ch.mouth * (0.4 + 0.6 * md.voice) },
      // what comes up from below when something is wrong
      { x: f.view.w * 0.5, y: S.floor + hh * 0.12, z: hh * 0.5, reach: f.view.w * 0.6, color: [1, 0.12, 0.05], power: 2.2 * md.alarm * (0.6 + 0.4 * Math.sin(f.t * 6)) },
    ];
  },

  build(f) {
    const S = stageOf(f), md = mood(f), hh = S.hh, m = f.reduced ? STILL : M, k = f.k, V = f.view;
    const B = { back: [S.dial.x, S.dial.y, S.dial.R, md.glow], backC: md.tint.map((c) => c * 1.05) };
    const P = S.P, sx = (v) => v * hh;
    // the back of the room: brick, the dial, its numerals, and the hands telling the time from outside
    const [hr, mn, sc] = clockNow(), minutes = mn + sc / 60, hours = (hr % 12) + minutes / 60;
    const it = f.custom("dial", { tex: { uPlate: "dial", uNum: "numerals", uBrick: "brick" }, blend: "none",
      u: { uDial: [S.dial.x, S.dial.y, S.dial.R / PLATE.glass, PLATE.glass], uGlow: [md.glow, 0.22 + 0.5 * md.listen, 0.30 + 0.16 * md.glow, f.t], uTint: md.tint,
        uHands: [-hours * 30 * RAD, -minutes * 6 * RAD, 0.84, 1.5 * k] } });
    it.clear = [0, 0, 0, 0];
    // where a group of far wheels stands: by her, or at one side of the room
    const anchor = { T: [0, 0], L: [S.side.l - S.cx - sx(0.03), S.floor - S.top - sx(0.16)], R: [S.side.r - S.cx + sx(0.04), S.floor - S.top - sx(0.20)] };
    const centre = (w) => { const c = P(w.at[0], w.at[1]); if (w.far && w.far !== "T") { c[0] += anchor[w.far][0]; c[1] += anchor[w.far][1]; } return c; };
    const wheel = (w) => {
      if (w.far && w.far !== "T" && !S.big) return;
      const c = centre(w);
      gear(f, S, B, { x: c[0], y: c[1], R: sx(w.R), ang: w.phase + w.k * m.drive, n: w.n, dep: sx(w.dep), rim: sx(w.rim || 0), hub: sx(w.hub || 0), spokes: w.spokes, sw: w.sw ? [sx(w.sw[0]), sx(w.sw[1])] : null,
        arbor: sx(w.kind === 1 ? w.rp * 0.36 : Math.min(0.014, w.R * 0.12)), kind: w.kind, thick: sx(w.thick) * 2.2, z: w.z, metal: w.metal, rough: w.kind === 1 ? 0.42 : 0.55, age: 0.9, seed: w.seed,
        fog: w.far ? 0.42 : w.z < 0.5 ? 0.08 : 0, blur: w.far ? 1.2 * k : 0, gain: w.far ? 0.62 : w.z < 0.5 ? 0.9 : 1,
        shadow: w.kind === 1 || w.far || w.open ? null : w.front ? { x: sx(0.012), y: sx(-0.016), blur: sx(0.022), a: 0.42 } : w.z === 0.7 ? { x: sx(0.006), y: sx(-0.009), blur: sx(0.014), a: 0.3 } : null });
    };
    for (const w of WHEELS) if (w.far) wheel(w);
    for (const z of [0.42, 0.56, 0.7]) for (const w of WHEELS) if (!w.far && !w.front && w.z === z) wheel(w);
    // the fly: two vanes on the fastest arbor of the right train, beating the air
    { const w = BY.fP, c = P(w.at[0], w.at[1]);
      gear(f, S, B, { x: c[0], y: c[1], R: sx(0.082), ang: w.phase + w.k * m.drive, kind: 5, hub: sx(0.021), sw: [sx(0.0065), 0], arbor: sx(0.008), thick: sx(0.01), z: 0.74, metal: 0, rough: 0.5, age: 0.85, seed: 41, bevel: sx(0.003) }); }
    // the frame: an iron upright at each side, bolted, with a brass boss where each arbor turns
    for (const [x, ids, seed] of [[XL, ["aW", "bW", "cW", "dW"], 51], [XR, ["fP", "rB", "rA", "rE"], 52]]) {
      const a = P(x, -0.35), b = P(x, 1.25), mid = (a[1] + b[1]) / 2;
      bar(f, S, B, { metal: 3, rough: 0.55, age: 0.75, a, b, w: sx(0.0155), radius: 1, z: 0.8, seed, bolt: { r: sx(0.0048), pitch: sx(0.085) },
        boss: { r: sx(0.027), arbor: sx(0.0095), at: ids.map((id) => P(x, BY[id].at[1])[1] - mid) } });
    }
    // the bell at the top of the right upright, and the hammer that strikes it on every syllable
    if (P(BELL[0], BELL[1])[0] < V.w + sx(0.02)) { const c = P(BELL[0], BELL[1]), R = sx(BELL[2]), swing = m.ring * Math.sin(f.t * 21) * 0.03;
      gear(f, S, B, { x: c[0], y: c[1], R, kind: 6, ang: swing, thick: 0, z: 0.86, metal: 0, rough: 0.3, age: 0.55, seed: 43, bevel: sx(0.004), gain: 1.35 + 0.5 * m.ring });
      const pv = P(HAMMER.pivot[0], HAMMER.pivot[1]), ang = (HAMMER.rest + HAMMER.lift * m.ham) * RAD, tip = [pv[0] + Math.cos(ang) * sx(HAMMER.len), pv[1] + Math.sin(ang) * sx(HAMMER.len)];
      bar(f, S, B, { a: [pv[0] - Math.cos(ang) * sx(0.034), pv[1] - Math.sin(ang) * sx(0.034)], b: tip, w: sx(0.0065), round: true, metal: 2, rough: 0.35, age: 0.6, z: 0.86, seed: 44 });
      gear(f, S, B, { x: tip[0], y: tip[1], R: sx(0.026), kind: 3, z: 0.86, metal: 2, rough: 0.4, age: 0.7, seed: 45, bevel: sx(0.008), thick: sx(0.014) });
      gear(f, S, B, { x: pv[0], y: pv[1], R: sx(0.017), kind: 3, z: 0.86, metal: 0, rough: 0.4, age: 0.6, seed: 46, arbor: sx(0.006), bevel: sx(0.003) }); }
    // the pendulum hangs at the right of the room, where there is room for it to swing
    const pend = Math.sin(Math.PI * m.tm) * m.amp;
    if (S.big) {
      const R = sx(0.105), L = Math.max(V.h * 0.9, S.floor * 1.15), wide = V.shape === "wide", swing = (wide ? 3.4 : 2.3) * RAD, a = pend * swing, dir = [Math.sin(a), Math.cos(a)];
      const x0 = wide ? S.side.r + sx(0.02) : Math.min(S.side.r, V.w - R - L * Math.sin(swing) - 5);
      const piv = [x0, S.floor - R - sx(0.05) - L], bob = [piv[0] + dir[0] * L, piv[1] + dir[1] * L];
      bar(f, S, B, { a: piv, b: [bob[0] + dir[0] * (R + sx(0.05)), bob[1] + dir[1] * (R + sx(0.05))], w: sx(0.0075), radius: 1, metal: 2, rough: 0.36, age: 0.7, z: 0.92, seed: 61 });
      gear(f, S, B, { x: bob[0], y: bob[1], R, ang: -a + 0.5, kind: 3, thick: sx(0.05), z: 0.92, metal: 0, rough: 0.36, age: 0.8, seed: 62, arbor: sx(0.011), bevel: sx(0.01), gain: 1.15,
        shadow: wide ? null : { x: sx(0.014), y: sx(-0.008), blur: sx(0.02), a: 0.4 } });      // in a squarer room it swings just in front of the right train
      gear(f, S, B, { x: bob[0] + dir[0] * (R + sx(0.03)), y: bob[1] + dir[1] * (R + sx(0.03)), R: sx(0.02), ang: 0.2, n: 14, dep: sx(0.0045), kind: 1, thick: sx(0.012), z: 0.92, metal: 0, rough: 0.4, age: 0.6, seed: 63, arbor: 0 });
    }
    // Ember
    if (S.box) {
      const r = S.r;
      f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", innerTex: "inner", depth: 0.30, distance: 2.6, pivot: [0.5, 0.42, 0.3], turn: 0.9,
        regions: [[PORT[0], PORT[1], PORT[2] * 1.25, PORT[3] * 1.25], [MOUTH[0], MOUTH[1], 0.175, 0.05], [EYE_L[0], EYE_L[1], 0.066, 0.053], [EYE_R[0], EYE_R[1], 0.066, 0.053]],
        inner: [0.2972, 0.6514, 0.4073, 0.2641], jaw: { y: 0.5722, depth: 0.2, rest: 0, open: 0.10 },
        hot: [1, 0.56, 0.18], cool: md.tint.map((c) => c * 0.9), coolDir: [-0.35 - f.cam.x * 0.5, -0.6, 0.55, 0.30 * md.glow] });
      // the escapement in her forehead: thirty teeth, one let go at every tick, and the anchor that lets it
      const pc = at(r, PORT), rx = PORT[2] * r[2], ry = PORT[3] * r[3], clip = [pc[0], pc[1], rx * 0.985, ry * 0.985], sq = ry / rx;
      gear(f, S, B, { x: pc[0], y: pc[1] + ry * 0.26, R: rx * 0.70, ang: m.esc, n: 30, dep: rx * 0.14, rim: rx * 0.05, hub: rx * 0.14, spokes: 5, sw: [rx * 0.04, rx * 0.03], arbor: rx * 0.055, kind: 2, thick: 0, squash: sq, fixed: true, metal: 0, rough: 0.35, age: 0.4, seed: 71, clip, grain: 0.5, bevel: 1 });
      const rock = pend * 7 * RAD, pv = [pc[0], pc[1] - ry * 0.72];
      for (const side of [-1, 1]) {
        const a = Math.PI / 2 + side * 0.86 + rock, L = rx * 0.82, e = [pv[0] + Math.cos(a) * L, pv[1] + Math.sin(a) * L * sq];
        bar(f, S, B, { a: pv, b: e, w: rx * 0.056, taper: 1.9, radius: 1, metal: 2, rough: 0.28, age: 0.3, gain: 2.1, fixed: true, seed: 72 + side, clip });
      }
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
