/* Place 4: The Night Train.
   The cab of a locomotive at speed, at night. The backhead fills the screen: gauges, valves, pipes, two gauge
   glasses. Her face is the firebox door, a brass skull cast into an iron oval, with the fire behind her eyes and
   teeth. A side wall with two windows stands at each end of the screen, and the dark country streams past them.
   What moves is of three kinds. Painted things on the cab picture that this file moves in place: seven gauge
   needles (the painted ones are taken off in the bake), six handwheels that turn inside their rims, the water in
   the two glasses. Things this file draws from nothing with the same two programs as the Clock Tower, so the light
   stays where it is while they turn: a flyball governor with its gears on the left, a lubricator with a ratchet,
   pawl arm, rod and crank on the right, a lantern and a whistle cord that swing with the cab. And the country
   outside, which is all sums: sky, moon, hills, trees, lit windows, poles and wires, her steam and sparks.
   The whole cab sways a hair and takes a small knock at every rail joint. */

const HERO = [1817, 2272], CAB = [2720, 1530];
// where things are on her picture, as fractions of its width and height
const EYE_L = [0.3742, 0.4401], EYE_R = [0.6219, 0.4379], NOSE = [0.4981, 0.5106], MOUTH = [0.4981, 0.695];
// The door stands over the painted firebox of the cab picture: its middle on this column, its bottom rim on this row
const DOOR = { x: 1360, bottom: 1215 };
const SCALE = 0.00097;                 // screen px to one px of the cab picture, for each px of her height
const WALL = { end: 520, from: 290 };  // a side wall is the first 520 columns; on a narrow screen it slides in and shows from column 290 (the inner pane)
// gauges on the cab picture: centre, face radius, where the needle rests (0..1), how far it follows her fire
const GAUGES = [[829.6, 292.5, 42, 0.42, 0.34], [728.8, 419.6, 50, 0.50, 0.42], [1086.7, 434.2, 47, 0.36, 0.30], [792.8, 682, 40, 0.58, 0.22],
  [1895, 300, 42.7, 0.46, 0.38], [2010, 528, 30, 0.30, 0.5], [1204.2, 321.7, 55.6, 0.52, 0.40]];
// handwheels on the cab picture: centre, the radius inside the rim that turns, how far it is turned (radians), seed
const HANDS = [[732, 880, 45, 0.9, 0.0], [1957, 877, 48, 1.0, 2.1], [2133, 970, 46, 0.8, 4.4], [587, 1107, 38, 0.8, 1.3], [2085, 760, 35, 0.9, 5.2], [607, 612, 32, 0.7, 3.3]];
const GLASS = [[898, 474, 952, 674], [1771, 480, 1823, 673]];        // the two gauge glasses: x0, y0, x1, y1
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

export function heroRect(box, shape) {
  // The page gives the free space above the text window. The door's bottom rim stands a little above the bottom of
  // that box, behind the plate that says what she is doing. The stylesheet repeats this sum for her button (--hero-fit).
  const fit = shape === "tall" ? 0.94 : 0.965;
  const h = Math.min(box.h / fit, box.w * HERO[1] / HERO[0]), w = h * HERO[0] / HERO[1];
  return [box.x + box.w / 2 - w / 2, box.y + box.h - h * fit, w, h];
}

/* ---------- programs of this place ---------- */
const COMMON = `
const float PI = 3.14159265; const float TAU = 6.2831853;
uniform vec4 uG[12];     // everything a piece needs, handed over in one call. Rows 0 to 6 are the piece's own shape (see each program)
#define uLook uG[7]      // metal (0 brass, 1 bronze, 2 steel, 3 black iron), roughness, age, seed
#define uAir uG[8]       // haze 0..1, softness (px), gain, pass (0 the piece, 1 its shadow)
#define uBack uG[9]      // a light behind everything: centre.xy (px), radius (px), strength (none in this place)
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

/* A wheel, from its tooth count (the same program as the Clock Tower's, with two kinds more). Kinds: 0 a
   crossed-out wheel (no teeth: a handwheel or a pulley), 1 a pinion, 2 an escape wheel, 3 a turned disc,
   4 a ratchet, 5 a fly with two vanes, 6 a bell seen from the side, 7 a ball. */
const GEAR_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
#define uGear uG[0]      // centre.xy (px), tip radius (px), angle
#define uTeeth uG[1]     // count, tooth depth (px), rim width (px), hub radius (px)
#define uSpoke uG[2]     // count, half width at the hub (px), half width at the rim (px), arbor radius (px)
#define uForm uG[3]      // kind, thickness (px), squash (1 = face on), bevel (px)
#define uSide uG[4]      // where the back face shows: offset.xy (px); z: how strongly the piece glows red of itself
#define uClip uG[5]      // an ellipse the piece is seen through: centre.xy, radii.xy (0 = none)
#define uShade uG[6]     // shadow strength, shadow softness (px), px to one repeat of the stains, lathe lines per px
float smax(float a, float b, float k){ float h = clamp(0.5 + 0.5*(a - b)/k, 0.0, 1.0); return mix(b, a, h) + k*h*(1.0 - h); }
float gCorner;
float shape(vec2 p){
  float r = length(p), a = atan(p.y, p.x), R = uGear.z, kind = uForm.x, n = uTeeth.x, dep = uTeeth.y;
  float rho = R; gCorner = 0.0;
  if (kind > 6.5) return r - R;                        // a ball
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
  if (kind > 6.5) {                                                // a ball: every way it turns, it turns away
    float z = sqrt(max(1.0 - r*r/(R*R), 0.0)); N = vec3(radS*(r/R), max(z, 0.05)); lathe = 0.0; ao *= 0.5 + 0.5*z;
    if (uSide.z > 0.0) { alb = vec3(0.14, 0.016, 0.012); rough = 0.14; }                      // ruby glass
  } else if (kind > 5.5) {                                         // a bell is round: its sides turn away, and a moulding runs round the mouth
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
  col += vec3(1.0, 0.11, 0.045)*uSide.z*(0.45 + 0.9*exp(-r*r/(R*R)*2.2));      // red glass with a lamp behind it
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

/* The cab: the picture of it, lit by the lamp, the fire, the moon and the red lantern. What moves in the picture is
   drawn over it piece by piece, each in a small box of its own, so that no pixel pays for what it does not show:
   a handwheel turned inside its rim, the water in a gauge glass, a needle on its face, the country in the panes. */
// (each program declares exactly the rows it reads, so that every row it is handed has a place to go)
const cabCommon = (rows) => `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uPlate, uMask;
uniform vec4 uC[${rows}];
#define uMap uC[0]       // the picture's x and y at the screen's top left corner, picture px to one screen px, time
#define uSlide uC[1]     // how far each side wall is slid in over the backhead (picture px): left, right; where a wall ends; -
#define uLamp uC[2]      // the cab lamp's gain, the fire's strength, the moon's strength, the red lantern's strength
#define uFireAt uC[3]    // the fire on the screen: xy, reach (px), flicker
#define uAlarmAt uC[4]   // the red lantern on the screen: xy, reach (px), -
#define uA uC[5]         // the piece's own numbers
#define uB uC[6]
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float gSeam, gDF, gDA;
// where a point of the screen falls in the picture; on a screen narrower than the cab each side wall slides in over the edge of the backhead
vec2 plateAt(vec2 w){
  vec2 P = uMap.xy + w*uMap.z; gSeam = 0.0;
  if (P.x - uSlide.x < uSlide.z) P.x -= uSlide.x; else gSeam = uSlide.x > 1.0 ? 1.0 - smoothstep(0.0, 70.0, P.x - uSlide.x - uSlide.z) : 0.0;
  if (P.x + uSlide.y > ${CAB[0]}.0 - uSlide.z) P.x += uSlide.y; else gSeam = max(gSeam, uSlide.y > 1.0 ? 1.0 - smoothstep(0.0, 70.0, ${CAB[0]}.0 - uSlide.z - P.x - uSlide.y) : 0.0);
  return P;
}
bool inCab(vec2 P){ return P.x > 0.0 && P.x < ${CAB[0]}.0 && P.y < ${CAB[1]}.0; }
vec3 plate(vec2 S){ return texture(uPlate, vec2(S.x/${CAB[0]}.0, max(S.y, 0.0)/${CAB[1]}.0)).rgb; }
vec2 maskAt(vec2 P){ return texture(uMask, vec2(P.x/${CAB[0]}.0, max(P.y, 0.0)/${CAB[1]}.0)).rg; }
// the light in the cab: its lamp, the fire in the door, the moon through the windows, the red lantern
vec3 lightAt(vec2 P){
  gDF = length(vW - uFireAt.xy)/uFireAt.z; gDA = length(vW - uAlarmAt.xy)/uAlarmAt.z;
  return (vec3(1.0, 0.97, 0.93)*uLamp.x + vec3(1.0, 0.50, 0.17)*uLamp.y*uFireAt.w/(1.0 + gDF*gDF*2.4)
        + vec3(0.36, 0.52, 1.0)*uLamp.z*(0.42 + 1.4*maskAt(P).g) + vec3(1.0, 0.10, 0.05)*uLamp.w/(1.0 + gDA*gDA*2.2))*(1.0 - 0.6*gSeam);
}`;
const CAB_FS = cabCommon(5) + `
void main(){
  vec2 P = plateAt(vW);
  o = vec4(inCab(P) ? plate(P)*lightAt(P) : vec3(0.014, 0.011, 0.008), 1.0);
}`;
// a handwheel turns inside its rim: the rim's painted light stays where it is. uA: centre.xy, the radius that turns, turn
const HAND_FS = cabCommon(6) + `
void main(){
  vec2 P = plateAt(vW), d = P - uA.xy; float r = length(d);
  if (r >= uA.z) discard;
  float a = uA.w*(1.0 - smoothstep(uA.z*0.84, uA.z, r)), ca = cos(a), sa = sin(a);
  o = vec4(plate(uA.xy + vec2(d.x*ca + d.y*sa, -d.x*sa + d.y*ca))*lightAt(P), 1.0);
}`;
// water in a gauge glass: it stands a little lighter than the empty glass, with a bright line on top. uA: x0, y0, x1, y1; uB: level 0..1, time, which glass
const GLASS_FS = cabCommon(7) + `
void main(){
  vec2 P = plateAt(vW); vec4 g = uA;
  if (P.x <= g.x || P.x >= g.z || P.y <= g.y || P.y >= g.w) discard;
  vec3 p = plate(P);
  float yl = mix(g.w, g.y, uB.x), under = smoothstep(yl - 1.0, yl + 1.0, P.y), u = (P.x - g.x)/(g.z - g.x), tube = smoothstep(0.0, 0.2, u)*smoothstep(1.0, 0.8, u);
  p = mix(p, p*1.35 + vec3(0.018, 0.030, 0.026), under*tube*0.85);
  p += vec3(0.30, 0.34, 0.30)*tube*exp(-pow((P.y - yl)/1.6, 2.0));
  float bx = floor(u*3.0), by = fract(uB.y*(0.25 + 0.2*h1(bx + uB.z*7.0)) + h1(bx*3.0 + uB.z));
  vec2 bd = vec2((fract(u*3.0) - 0.5)*(g.z - g.x)/3.0, P.y - mix(g.w, yl, by));
  p += vec3(0.22, 0.25, 0.22)*under*exp(-dot(bd, bd)/5.0)*step(0.35, h1(bx + 11.0 + uB.z*3.0));
  o = vec4(p*lightAt(P), 1.0);
}`;
// a gauge's needle, with its shadow on the face and a brass boss. uA: centre.xy, face radius, needle angle (0 points right, grows clockwise)
const NEEDLE_FS = cabCommon(6) + `
void main(){
  vec2 P = plateAt(vW), d = P - uA.xy; float R = uA.z, px = uMap.z;
  if (dot(d, d) >= R*R) discard;
  vec3 p = plate(P);
  float ca = cos(uA.w), sa = sin(uA.w);
  for (int k = 0; k < 2; k++) {
    vec2 e = d - (k == 0 ? vec2(2.0, 3.0)*R/45.0 : vec2(0.0));
    float al = e.x*ca + e.y*sa, ac = abs(-e.x*sa + e.y*ca);
    float w = al > 0.56*R ? 0.105*R*(0.82*R - al)/(0.26*R) : mix(0.034, 0.022, clamp(al/(0.56*R), 0.0, 1.0))*R;
    float dn = max(ac - w, max(-al - 0.30*R, al - 0.82*R));
    dn = min(dn, length(e + vec2(ca, sa)*0.24*R) - 0.075*R);              // the counterweight on its tail
    float cov = 1.0 - smoothstep(-0.5*px, 0.7*px + (k == 0 ? 1.6 : 0.0), dn);
    p = mix(p, k == 0 ? p*0.55 : vec3(0.030, 0.026, 0.022), cov*(k == 0 ? 0.6 : 0.96));
  }
  p = mix(p, vec3(0.34, 0.27, 0.14)*(0.75 + 0.5*smoothstep(0.09*R, 0.0, length(d + vec2(0.03, 0.04)*R))), 1.0 - smoothstep(0.085*R - 0.5*px, 0.085*R + 0.7*px, length(d)));
  o = vec4(p*lightAt(P), 1.0);
}`;
// the country at night, laid over the glass of one wall's panes. uA: distance travelled (picture px, nearest layer), speed (1 = cruising), steam 0..1, sparks 0..1
const NIGHT_FS = cabCommon(6) + `
#define uNight uA
float n1(float x){ float i = floor(x), f = fract(x); f = f*f*(3.0 - 2.0*f); return mix(h1(i), h1(i + 1.0), f); }
float ridge(float x){ return n1(x)*0.6 + n1(x*2.7 + 3.1)*0.28 + n1(x*7.3 + 9.2)*0.12; }
// The country at night through a pane. side: -1 the left wall, 1 the right. Everything streams to the back of the train:
// the far hills hardly at all, the villages slowly, the poles and their sagging wires fast, the lit bank under the cab fastest.
vec3 night(vec2 P, float side){
  float T = uNight.x, v = uNight.y, tm = uMap.w;
  float y = (P.y - 110.0)/790.0;                          // 0 at the top of the panes, 1 at the sill
  float x = side < 0.0 ? P.x : 9000.0 - P.x;
  // the sky: black overhead, the last light lying along the horizon
  float hz = smoothstep(-0.05, 0.64, y);
  vec3 c = mix(vec3(0.007, 0.012, 0.032), vec3(0.080, 0.128, 0.215), hz*hz) + vec3(0.050, 0.075, 0.100)*exp(-pow((y - 0.63)/0.085, 2.0));
  vec2 sc = floor(P/8.0); float st = hash12(sc + side*31.0), sb = hash12(sc + 3.0);
  c += vec3(0.60, 0.68, 0.86)*step(0.972, st)*(0.12 + 0.88*sb*sb)*(1.0 - smoothstep(0.40, 0.60, y))*(0.72 + 0.28*sin(tm*(1.5 + 4.0*st) + st*40.0))*smoothstep(3.2, 0.5, length(fract(P/8.0) - 0.5 - 0.3*(vec2(st, sb) - 0.5))*8.0);
  // the moon stands still, on the left: a worn disc with its seas, and a ring of light in the thin air round it
  float moonlit = 0.0, disc = 0.0;
  if (side < 0.0) {
    vec2 mp = P - vec2(118.0, 322.0); float dm = length(mp), R = 24.0; disc = smoothstep(R + 0.9, R - 0.9, dm);
    float seas = 0.60 + 0.40*smoothstep(0.30, 0.62, fbm(mp/9.5 + 11.0)), limb = sqrt(max(0.0, 1.0 - dm*dm/(R*R)));
    c = mix(c + vec3(0.50, 0.60, 0.80)*(0.22*exp(-dm*dm/3600.0) + 0.075*exp(-dm/140.0)), vec3(0.96, 0.95, 0.86)*seas*(0.70 + 0.30*limb), disc);
    moonlit = exp(-dm/250.0);
  }
  // thin cloud drifts over, silvered where the moon is behind it
  float cl = fbm(vec2((x + T*0.012 + tm*2.0)/360.0, y*3.6 + 1.7));
  c = mix(c, vec3(0.046, 0.062, 0.096)*(1.0 + 4.5*moonlit), smoothstep(0.46, 0.80, cl)*(1.0 - smoothstep(0.30, 0.60, y))*0.8*(1.0 - 0.7*disc));
  // far mountains, and water lying in the valley under them with the moon's road across it
  float my = 0.600 + 0.12*(ridge((x + T*0.02)/1300.0 + 5.0) - 0.5);
  c = mix(c, vec3(0.034, 0.054, 0.096) + vec3(0.020, 0.030, 0.045)*exp(-(y - my)/0.018), smoothstep(my - 0.004, my + 0.004, y));
  float lake = smoothstep(0.40, 0.58, n1((x + T*0.05)/1700.0 + 2.0)), wy = 0.676;
  float glit = step(0.62, vnoise(vec2(P.x/6.0, y*520.0 + tm*1.1)))*exp(-pow((P.x - 118.0)/(20.0 + (y - wy)*1500.0), 2.0))*step(side, 0.0);
  c = mix(c, vec3(0.046, 0.078, 0.132) + vec3(0.016, 0.026, 0.040)*vnoise(vec2(x/40.0, y*300.0)) + vec3(0.62, 0.68, 0.72)*glit, lake*smoothstep(wy - 0.002, wy + 0.002, y));
  // nearer hills with mist in their hollows
  float hx = (x + T*0.07)/700.0, hy = 0.708 + 0.07*(ridge(hx) - 0.5);
  c = mix(c, vec3(0.018, 0.029, 0.054) + vec3(0.022, 0.034, 0.052)*exp(-(y - hy)/0.014), smoothstep(hy - 0.004, hy + 0.004, y));
  c = mix(c, vec3(0.060, 0.086, 0.130), 0.50*exp(-pow((y - 0.735)/0.034, 2.0))*(0.35 + 0.65*n1(hx*1.9 + 4.0)));
  // the line of trees, with a farm's lit window now and then and sometimes a whole village
  float tx = (x + T*0.22)/260.0, ty = 0.752 + 0.06*(ridge(tx) - 0.5) + 0.012*n1(tx*23.0);
  c = mix(c, vec3(0.007, 0.011, 0.022), smoothstep(ty - 0.003, ty + 0.003, y));
  float fy = smoothstep(ty + 0.040, ty + 0.075, y), fxx = (x + T*0.40)/1.0;
  c = mix(c, mix(vec3(0.010, 0.016, 0.030), vec3(0.036, 0.056, 0.090), smoothstep(0.30, 0.70, vnoise(vec2(fxx/380.0, y*11.0 + 2.0)))*(0.6 + 0.4*vnoise(vec2(fxx/60.0, y*90.0)))), fy);
  float town = smoothstep(0.58, 0.82, n1(tx*0.17 + 3.0));
  for (int i = 0; i < 2; i++) {
    float cells = i == 0 ? 1.3 : 4.1, cell = floor(tx*cells) + float(i)*57.0, on = step(i == 0 ? 0.80 : 1.0 - 0.62*town, h1(cell));
    float lx = (fract(tx*cells) - 0.5 - 0.3*(h1(cell + 7.0) - 0.5))*260.0/cells, ly = (y - (0.775 + 0.040*h1(cell + 2.0)))*790.0, dd = lx*lx + ly*ly*1.8;
    c += mix(vec3(1.0, 0.70, 0.34), vec3(0.75, 0.86, 1.0), step(0.86, h1(cell + 13.0)))*on*(exp(-dd/5.5)*1.2 + exp(-dd/90.0)*0.10);
  }
  // poles go by close to the track, and the wires between them sink and climb; the faster, the more the poles smear
  float f = fract((x + T)/1500.0), pole = min(f, 1.0 - f)*1500.0, smear = 5.0 + 9.0*v, wtop = 0.392, wires = 0.0;
  for (int i = 0; i < 4; i++) { float wi = float(i), sag = (0.060 + 0.012*wi)*4.0*f*(1.0 - f), w0 = wtop + (i < 2 ? 0.0 : 0.034) + (i == 1 || i == 3 ? 0.007 : 0.0);
    wires = max(wires, 1.0 - smoothstep(0.0010, 0.0036, abs(y - w0 - sag))); }
  c = mix(c, vec3(0.004, 0.006, 0.012), wires*0.62);
  float poleM = (1.0 - smoothstep(smear*0.5, smear, pole))*step(wtop - 0.030, y);
  float arms = (1.0 - smoothstep(38.0 + smear*0.5, 44.0 + smear, pole))*(step(abs(y - wtop - 0.002), 0.0065) + step(abs(y - wtop - 0.036), 0.0065));
  c = mix(c, vec3(0.004, 0.006, 0.011), max(poleM, arms)*clamp(11.0/smear, 0.35, 0.92));
  // now and then a signal lamp on its post shows green
  float pc = floor((x + T)/1500.0 + 0.5); vec2 sg = vec2(pole*sign(0.5 - f) - 16.0, (y - 0.47)*790.0);
  c += vec3(0.20, 1.0, 0.55)*step(0.80, h1(pc*1.7 + 4.0))*(exp(-(sg.x*sg.x/(smear*smear*0.6) + sg.y*sg.y/9.0))*1.3 + exp(-dot(sg, sg)/700.0)*0.12);
  // trees close by, standing in clumps
  float nx = (x + T*0.7)/210.0, clump = smoothstep(0.50, 0.74, n1(nx*0.23 + 9.0));
  float top = 0.955 - clump*(0.10 + 0.22*(n1(nx)*0.6 + n1(nx*3.1 + 1.7)*0.4));
  c = mix(c, vec3(0.004, 0.006, 0.011), smoothstep(top - 0.018, top + 0.018, y)*0.95);
  // the bank beside the track, rushing through the light the fire throws down from the cab
  float bx = x + T*1.5, by = 0.875 + 0.022*n1(bx/170.0), bank = smoothstep(by - 0.006, by + 0.008, y);
  float rush = vnoise(vec2(bx/170.0, y*110.0))*0.7 + 0.3*vnoise(vec2(bx/64.0, y*230.0));
  c = mix(c, vec3(0.006, 0.008, 0.012) + vec3(1.30, 0.52, 0.15)*uLamp.y*uFireAt.w*rush*rush*smoothstep(by - 0.02, 1.0, y), bank);
  // her steam goes back past the windows, lit from below by the fire, and sparks ride in it
  vec2 sp = vec2((x + T*0.55)/560.0, y*2.0 - tm*0.05);
  float steam = fbm(sp)*fbm(sp*2.1 + 4.0);
  float sa = uNight.z*smoothstep(0.13, 0.40, steam)*(1.0 - smoothstep(0.10, 0.80, y));
  c = mix(c, mix(vec3(0.105, 0.125, 0.165)*(1.0 + 1.6*moonlit), vec3(0.80, 0.39, 0.13), clamp(uLamp.y*0.45, 0.0, 0.8)*smoothstep(0.0, 0.6, y)), sa*0.85);
  if (uNight.w > 0.01) {
    vec2 g = vec2((x + T*2.4)/120.0, y*24.0), gi = floor(g); float hs = hash12(gi + side*17.0);
    float along = fract(g.x), across = fract(g.y) - 0.3 - 0.4*hash12(gi + 5.0);
    c += vec3(1.0, 0.55, 0.18)*step(1.0 - 0.10*uNight.w, hs)*smoothstep(0.0, 0.2, along)*smoothstep(1.0, 0.45, along)*exp(-across*across*90.0)*1.7*(1.0 - smoothstep(0.1, 0.8, y));
  }
  return c;
}
void main(){
  vec2 P = plateAt(vW);
  float m = inCab(P) ? maskAt(P).r : 0.0;
  if (m < 0.004) discard;
  vec3 L = lightAt(P);
  vec3 n = night(P, P.x < ${CAB[0] / 2}.0 ? -1.0 : 1.0);
  n += vec3(1.0, 0.5, 0.18)*uLamp.y*uFireAt.w*0.012/(1.0 + gDF*gDF) + vec3(1.0, 0.1, 0.05)*uLamp.w*0.02/(1.0 + gDA*gDA);      // the fire and the lantern in the glass
  o = vec4(n*m, m);
}`;
/* ---------- what moves, and how it answers her ---------- */
// Nothing here measures sound: it is told her state and the words she is on.
const still = () => ({ t: 3.1, workT: 0, speed: 1, travel: 4200, swayX: 0.9, swayY: 0, bump: 0, bumpV: 0, joint: 0.3, need: GAUGES.map((g) => g[3]), needV: GAUGES.map(() => 0),
  gov: 0.7, alpha: 44 * RAD, crank: 1.1, hang: 0.03, hangV: 0, hang2: -0.02, hang2V: 0, water: 0.56, steam: 0.25, sparks: 0 });
let M = still();
const STILL = still();
function stepMachine(core, dt) {
  const ph = core.phase, ch = core.ch, work = ch.work.x, voice = ch.voice.x, heat = ch.heat.x, alarm = clamp(ch.alarm.x);
  const ease = (from, to, per) => from + (to - from) * (1 - Math.exp(-dt * per));
  const spring = (x, v, to, w, z) => { const steps = Math.max(1, Math.ceil(dt / 0.006)), h = dt / steps; for (let i = 0; i < steps; i++) { M[v] += (-2 * z * w * M[v] - w * w * (M[x] - to)) * h; M[x] += M[v] * h; } };
  M.t += dt; M.workT += dt * (work + 0.5 * voice);
  // how fast she runs: the land slows while she listens, she gathers speed to think, and she stands when something is wrong
  const want = ph === "error" ? 0 : ph === "listening" ? 0.14 : ph === "thinking" ? 1.75 : ph === "speaking" ? 1.25 : 1;
  M.speed = ease(M.speed, want, want < M.speed ? (ph === "error" ? 0.9 : 1.6) : 0.9);
  M.travel += M.speed * dt * 620;
  // the cab rocks on its springs and takes a small knock at every rail joint
  const go = clamp(M.speed * 1.2);
  M.swayX = go * (Math.sin(M.t * 1.05) * 1.5 + Math.sin(M.t * 2.3 + 1.0) * 0.7);
  M.joint += dt * M.speed * 1.15;
  if (M.joint >= 1) { M.joint -= 1; M.bumpV += 30 * go; }
  spring("bump", "bumpV", 0, 26, 0.32);
  M.swayY = M.bump;
  // what hangs from the roof swings against the rocking; the lantern swings on while something is wrong
  const acc = -go * (Math.sin(M.t * 1.05) * 1.65 + Math.sin(M.t * 2.3 + 1.0) * 3.7);
  spring("hang", "hangV", -acc * 0.010 + Math.sin(M.t * 3.4) * 0.034 * alarm, 3.4, 0.05);
  spring("hang2", "hang2V", -acc * 0.008, 2.6, 0.04);
  // steam pressure: each needle rests at its own mark, climbs with her fire and her work, trembles at speed, and falls back when the fire sinks
  for (let i = 0; i < GAUGES.length; i++) {
    const g = GAUGES[i];
    const to = clamp(g[3] + g[4] * (heat - 0.3) * 1.4 + 0.5 * g[4] * work + 0.10 * voice - 0.9 * alarm * g[3], 0.02, 0.97) + (ph === "listening" ? 0 : 0.012 * Math.sin(M.t * (7 + i * 1.7) + i * 2.1) * go);
    const w = 5 + i * 0.6, z = 0.42, steps = Math.max(1, Math.ceil(dt / 0.006)), h = dt / steps;
    for (let k = 0; k < steps; k++) { M.needV[i] += (-2 * z * w * M.needV[i] - w * w * (M.need[i] - to)) * h; M.need[i] += M.needV[i] * h; }
  }
  // the governor is driven off the axle: its balls fly out as she gathers speed and hang when she stands
  M.gov += dt * TAU * (0.08 + 0.32 * M.speed) * clamp(M.speed / 0.05);
  M.alpha = ease(M.alpha, (15 + 29 * Math.min(M.speed, 1.9) ** 0.8) * RAD, 2.2);
  // the little engine on the right wall turns with her too
  M.crank += dt * TAU * 0.42 * M.speed;
  M.water = 0.56 + 0.012 * Math.sin(M.t * 1.05 + 0.6) * go + M.bump * 0.01 + 0.05 * work - 0.2 * alarm;
  M.steam = ease(M.steam, clamp(0.22 * M.speed + 0.75 * work + 0.35 * voice), 1.4);
  M.sparks = ease(M.sparks, clamp(voice * 1.6 + 0.5 * work + ch.kick.x * 0.3), 6);
}

/* ---------- where everything stands, for one frame ---------- */
function stageOf(f, m) {
  const box = f.box("ember"), win = f.box("window"), V = f.view, shape = V.shape, k = f.k;
  let r;
  if (box) r = heroRect(box, shape);
  else { const h = V.h * (shape === "tall" ? 0.40 : shape === "low" ? 0.95 : 0.61), w = h * HERO[0] / HERO[1]; r = [(shape === "low" ? V.w * 0.175 : V.w / 2) - w / 2, shape === "tall" ? 0 : V.h * 0.12, w, h]; }      // nobody in the room (the still): where she stands on a computer
  const sway = f.reduced ? [0, 0] : [m.swayX * k, m.swayY * k];
  const sh = f.shift(0.8), ps = f.shift(0.5), hh = r[3];
  const s = Math.max(V.w / CAB[0], hh * SCALE, box ? 0 : V.h / CAB[1]), inv = 1 / s;      // (the still fills its frame)
  const cxp = r[0] + r[2] / 2;                        // the door's middle on the screen, before the camera moves anything
  const rowBottom = box ? box.y - 4 : V.h * 0.11;     // the readings hang above her box
  let y0 = r[1] + 0.955 * hh - DOOR.bottom * s; y0 = Math.min(0, Math.max(y0, rowBottom - 205 * s));      // the top gauges stay clear of the readings where they can
  if (!box) y0 = Math.min(0, Math.max(y0, V.h - CAB[1] * s));      // (the still shows the cab down to its floor)
  const xl = DOOR.x - cxp * inv, xr = DOOR.x + (V.w - cxp) * inv;       // the columns of the picture at the two edges of the screen
  const dl = Math.max(0, xl - WALL.from), dr = Math.max(0, CAB[0] - WALL.from - xr);
  const ox = ps[0] + sway[0], oy = ps[1] + sway[1];
  // a point of the cab picture on the screen; a wall's own columns move with their wall
  const PP = (X, Y) => [((X < WALL.end ? X + dl : X > CAB[0] - WALL.end ? X - dr : X) - xl) * s + ox, y0 + Y * s + oy];
  // what is bolted to a wall goes with its wall, also where it reaches out over the backhead
  const PPL = (X, Y) => [(X + dl - xl) * s + ox, y0 + Y * s + oy], PPR = (X, Y) => [(X - dr - xl) * s + ox, y0 + Y * s + oy];
  return { box, r: [r[0] + sh[0] + sway[0], r[1] + sh[1] + sway[1], r[2], r[3]], hh, s, inv, xl, y0, dl, dr, ox, oy, PP, PPL, PPR, shape, floor: win ? win.y - 20 : V.h * 0.9,
    vp: [V.w / 2 - f.cam.x * V.w * 0.22, V.h * 0.44 - f.cam.y * V.h * 0.2] };
}
const at = (r, uv) => [r[0] + uv[0] * r[2], r[1] + uv[1] * r[3]];
function mood(f) {
  const ch = f.ch, listen = clamp((ch.lean - 0.45) / 0.5), work = clamp(ch.work), alarm = clamp(ch.alarm), voice = clamp(ch.voice), heat = Math.max(0, ch.heat);
  const lamp = (1 - 0.78 * listen) * (1 - 0.85 * alarm) * (1 - 0.42 * work);      // the cab lamp goes down while she listens
  const fire = heat * (1 - 0.2 * listen) + 0.55 * voice;                           // what the door throws into the cab
  const moon = 0.2 + 1.15 * listen + 0.3 * alarm;
  return { lamp, fire, moon, alarm, listen, work, voice };
}
// the lantern hangs in front of the left inner pane; the whistle cord in front of the right one
const LANTERN = { pivot: [392, 40], len: 205 }, CORD = { pivot: [CAB[0] - 392, 40], len: 330 }, CORD_TALL = { pivot: [CAB[0] - 322, 40], len: 300 };
const glassOf = (S, m) => { const [, e] = swing(S, LANTERN, m.hang); return [e[0] + Math.sin(m.hang) * 71 * S.s, e[1] + Math.cos(m.hang) * 71 * S.s]; };
const swing = (S, o, a) => { const p = S.PP(o.pivot[0], o.pivot[1]), L = o.len * S.s; return [p, [p[0] + Math.sin(a) * L, p[1] + Math.cos(a) * L]]; };

/* ---------- drawing ---------- */
// Every piece hands its numbers over as one array of twelve rows: seven of its own, then look, air and the room.
function pack(rows) { const a = new Array(48).fill(0); for (let i = 0; i < 12; i++) { const r = rows[i]; if (r) for (let j = 0; j < r.length && j < 4; j++) a[i * 4 + j] = r[j]; } return a; }
const FOG = [0.03, 0.022, 0.016], NOBACK = [0, 0, 1, 0];
const seen = (f, x, y, grow) => x + grow > 0 && y + grow > 0 && x - grow < f.view.w && y - grow < f.view.h;
function gearItem(f, S, o, shadowPass) {
  const k = f.k, x = o.x + (shadowPass ? o.shadow.x : 0), y = o.y + (shadowPass ? o.shadow.y : 0);
  const th = o.thick || 0, off = shadowPass ? [0, 0] : [(S.vp[0] - x) / (f.view.h * 0.8) * th, (S.vp[1] - y) / (f.view.h * 0.8) * th];
  const grow = o.R * Math.max(1, o.squash || 1) + 4 + (o.blur || 0) * 2 + (shadowPass ? o.shadow.blur * 1.5 : Math.hypot(off[0], off[1]));
  if (!seen(f, x, y, grow)) return null;
  return f.custom("gear", { rect: [x - grow, y - grow, grow * 2, grow * 2], tex: { uGrime: "grime" }, u: { uG: pack([
    [x, y, o.R, o.ang || 0], [o.n || 0, o.dep || 0, o.rim || 0, o.hub || 0], [o.spokes || 0, o.sw ? o.sw[0] : 0, o.sw ? o.sw[1] : 0, o.arbor || 0],
    [o.kind || 0, th, o.squash || 1, o.bevel ?? Math.max(1.2, o.R * 0.022)], [off[0], off[1], o.glow || 0, 0], (shadowPass ? o.shadow.clip : o.clip) || null,
    [shadowPass ? o.shadow.a : 0, shadowPass ? o.shadow.blur : 0, 150 * k * (o.grain || 1), 1.7 / Math.max(k, 0.5)],
    [o.metal || 0, o.rough ?? 0.5, o.age ?? 0.8, o.seed || 0], [o.fog || 0, o.blur || 0, o.gain ?? 1, shadowPass ? 1 : 0], NOBACK, null, o.fogC || FOG]) } });
}
function gear(f, S, o) { if (o.shadow) gearItem(f, S, o, true); gearItem(f, S, o, false); }
function barItem(f, S, o, shadowPass) {
  const k = f.k, dx = shadowPass ? o.shadow.x : 0, dy = shadowPass ? o.shadow.y : 0;
  const ax = o.a[0] + dx, ay = o.a[1] + dy, bx = o.b[0] + dx, by = o.b[1] + dy, len = Math.hypot(bx - ax, by - ay) / 2, bossR = o.boss ? o.boss.r : 0;
  const cx = (ax + bx) / 2, cy = (ay + by) / 2, grow = o.w + bossR + 6 + (shadowPass ? o.shadow.blur * 1.5 : 0) + (o.blur || 0) * 2;
  const x0 = Math.min(ax, bx) - grow, y0 = Math.min(ay, by) - grow, x1 = Math.max(ax, bx) + grow, y1 = Math.max(ay, by) + grow;
  if (x1 < 0 || y1 < 0 || x0 > f.view.w || y0 > f.view.h) return null;
  const at6 = [1e6, 1e6, 1e6, 1e6, 1e6, 1e6]; if (o.boss) o.boss.at.slice(0, 6).forEach((v, i) => { at6[i] = v; });
  return f.custom("bar", { rect: [x0, y0, x1 - x0, y1 - y0], tex: { uGrime: "grime" }, u: { uG: pack([
    [cx, cy, len + (o.cap ?? 0), o.w], [Math.atan2(by - ay, bx - ax), o.round ? 1 : 0, o.radius ?? 2, o.taper ?? 1], [o.bolt ? o.bolt.r : 0, o.bolt ? o.bolt.pitch : 0, bossR, o.boss ? o.boss.arbor : 0],
    at6.slice(0, 4), at6.slice(4), (shadowPass ? o.shadow.clip : o.clip) || null, [shadowPass ? o.shadow.a : 0, shadowPass ? o.shadow.blur : 0, 150 * k, 0],
    [o.metal ?? 2, o.rough ?? 0.45, o.age ?? 0.8, o.seed || 0], [o.fog || 0, o.blur || 0, o.gain ?? 1, shadowPass ? 1 : 0], NOBACK, null, o.fogC || FOG]) } });
}
function bar(f, S, o) { if (o.shadow) barItem(f, S, o, true); barItem(f, S, o, false); }

const IRON = { metal: 3, rough: 0.55, age: 0.75 }, STEEL = { metal: 2, rough: 0.34, age: 0.6 }, BRASS = { metal: 0, rough: 0.38, age: 0.75 }, BRONZE = { metal: 1, rough: 0.42, age: 0.8 };
// a wheel that is driven by another: where it stands and how it is turned so that a tooth meets a gap
function meshed(a, n, dirDeg) {
  const dir = dirDeg * RAD, rp = a.m * n / 2, dist = a.rp + rp;
  return { n, m: a.m, rp, R: rp + a.m * 0.95, dep: a.m * 2.15, at: [a.at[0] + dist * Math.cos(dir), a.at[1] + dist * Math.sin(dir)], k: -a.k * a.n / n, phase: dir + Math.PI + Math.PI / n - (a.n / n) * (a.phase - dir) };
}
/* Where the two machines stand. On a computer the governor is on the post between the left wall's inner pane and the
   backhead, and the engine on the post across from it; both stay above the desk at every size. On a phone held upright
   they are smaller and stand in front of each wall's pane. On a phone on its side there is no room for them. */
const GOV = { arm: 156, link: 156, ball: 40 }, ENG = { R: 78, crank: 24, rod: 128 };
const G2 = { n: 16, m: 4.6, rp: 36.8, R: 41.2, dep: 9.9, at: [-100, 407], k: -1.5, phase: 0.2 };
const G1_SIDE = meshed(G2, 30, 205), G1_UNDER = meshed(G2, 30, 128);      // the big wheel beside the small one where the desk is near, under it where the wall is narrow
function placing(S) {
  if (S.shape === "low") return null;
  const tall = S.shape === "tall", eng = tall ? { x: CAB[0] - 432, y: 770, g: 0.62 } : { x: CAB[0] - 452, y: 855, g: 1 };
  const rim = S.r[0] + 0.10 * S.r[2];                  // the rim of her door, which the governor must not cross
  if (!tall && S.PPL(495, 0)[0] + 165 * S.s < rim) return { gov: { x: 495, top: 540, g: 1, wheel: S.shape === "square" ? G1_UNDER : G1_SIDE }, eng };
  const xs = S.PPL(405, 0)[0];                         // no room beside her door: a smaller governor in front of the pane
  return { gov: { x: 405, top: tall ? 500 : 560, g: clamp(Math.min(rim - xs, xs - 2) / (165 * S.s), 0.45, 0.62), wheel: null }, eng };
}

/* The governor: two brass balls on arms, spinning about an upright spindle. Seen from the side they cross in
   front of and behind it. As she gathers speed they fly out and lift the sleeve, and the lever follows. */
function governor(f, S, m, at) {
  const g = at.g, P = (x, y) => S.PPL(at.x + x * g, at.top + y * g), sp = (v) => v * S.s * g, a = m.alpha, c = Math.cos(m.gov), sn = Math.sin(m.gov);
  const bx = GOV.arm * Math.sin(a), by = GOV.arm * Math.cos(a), sy = by + Math.sqrt(Math.max(0, GOV.link * GOV.link - bx * bx));
  const fine = g > 0.9, shadow = fine ? { x: sp(8), y: sp(10), blur: sp(12), a: 0.38 } : null, lit = { gain: 1.6 }, G1 = at.wheel, base = G1 ? 397 : 372;
  // the bracket on the wall, the two wheels that bring the motion up from the axle, and the box that turns it upright
  if (G1) for (const w of [G1, G2]) { const q = P(w.at[0], w.at[1]);
    gear(f, S, { x: q[0], y: q[1], R: sp(w.R), ang: w.phase + w.k * m.gov, n: w.n, dep: sp(w.dep), rim: sp(w === G1 ? 10 : 8), hub: sp(w === G1 ? 17 : 13), spokes: w === G1 ? 5 : 4, sw: [sp(6.5), sp(5)], arbor: sp(5.5), kind: 0, thick: sp(9), ...(w === G1 ? BRONZE : BRASS), seed: w.n, gain: 1.6, shadow }); }
  bar(f, S, { ...IRON, a: P(-76, base), b: P(76, base), w: sp(G1 ? 33 : 17), radius: sp(6), bolt: { r: sp(5.4), pitch: sp(60) }, seed: 81, gain: 1.6, shadow });
  bar(f, S, { ...BRASS, a: P(-26, base - 38), b: P(26, base - 38), w: sp(9), radius: sp(3), seed: 82, ...lit });                // the gland the spindle comes up through
  const ball = (side) => {
    const q = P(side * bx * c, by), z = side * sn, R = sp(GOV.ball) * (1 + 0.10 * z), topQ = P(side * 11 * c, 0), sl = P(side * 15 * c, sy);
    bar(f, S, { ...STEEL, a: topQ, b: q, w: sp(9.5), radius: sp(3), seed: 83 + side, gain: 1.9 });
    bar(f, S, { ...STEEL, a: q, b: sl, w: sp(7.5), radius: sp(2.5), seed: 85 + side, gain: 1.9 });
    gear(f, S, { x: q[0], y: q[1], R, kind: 7, ...BRASS, rough: 0.26, age: 0.5, seed: 87 + side, gain: 1.7 + 0.2 * z });
  };
  ball(sn > 0 ? -1 : 1);                               // the ball that is behind the spindle first
  bar(f, S, { ...STEEL, a: P(0, base - 38), b: P(0, -18), w: sp(9.5), round: true, seed: 90, gain: 1.9 });
  { const q = P(0, -30); gear(f, S, { x: q[0], y: q[1], R: sp(17), kind: 7, ...BRASS, rough: 0.26, age: 0.5, seed: 91, ...lit }); }
  bar(f, S, { ...BRASS, a: P(-24, 0), b: P(24, 0), w: sp(8), radius: sp(3), seed: 94, ...lit });                                // the head the arms hang from
  bar(f, S, { ...BRASS, a: P(-25, sy + 6), b: P(25, sy + 6), w: sp(13), radius: sp(4), seed: 92, ...lit });                     // the sleeve
  { const e = P(172, 231), sv = P(22, sy + 6);
    bar(f, S, { ...STEEL, a: sv, b: e, w: sp(5.6), radius: sp(2), seed: 93, gain: 1.9, boss: { r: sp(12), arbor: sp(4.4), at: [Math.hypot(e[0] - sv[0], e[1] - sv[1]) / 2 - sp(3)] } }); }      // the lever it lifts, on its pivot
  ball(sn > 0 ? 1 : -1);
}

/* A small upright engine on the right-hand post turns the dynamo for the cab lamp: a brass cylinder on top, its
   piston rod and crosshead between two guide bars, a connecting rod and a crank, and a heavy flywheel below. Steam
   comes down to it in a copper pipe from the roof. It runs with her speed and stands when she stands. */
function engine(f, S, m, at) {
  const g = at.g, fine = g > 0.9, P = (x, y) => S.PPR(at.x + x * g, at.y + y * g), sp = (v) => v * S.s * g, th = m.crank;
  const pin = [ENG.crank * Math.sin(th), -ENG.crank * Math.cos(th)], yc = pin[1] - Math.sqrt(ENG.rod * ENG.rod - pin[0] * pin[0]);      // the crosshead's pin, above the shaft
  const shadow = { x: sp(9), y: sp(11), blur: sp(13), a: 0.48 }, lit = { gain: 1.8 };
  const level = (x0, x1, y, o) => bar(f, S, { a: P(x0, y), b: P(x1, y), ...o }), upright = (x, y0, y1, o) => bar(f, S, { a: P(x, y0), b: P(x, y1), ...o });
  // what it throws on the wall behind it: one shadow for the cylinder and its chest, one for the frame under them
  if (fine) { barItem(f, S, { a: P(-20, -350), b: P(-20, -204), w: sp(50), radius: sp(8), shadow }, true); barItem(f, S, { a: P(0, -200), b: P(0, 104), w: sp(58), radius: sp(10), shadow: { ...shadow, a: 0.34, blur: sp(18) } }, true); }
  // the steam pipe from the roof, and the two standards that carry the cylinder over the shaft
  upright(-47, -790, -330, { ...BRONZE, rough: 0.4, w: sp(6.5), round: true, seed: 101, gain: 1.9, shadow: fine ? shadow : null });
  for (const sd of [-1, 1]) bar(f, S, { ...IRON, rough: 0.45, a: P(sd * 37, -204), b: P(sd * 64, 98), w: sp(8), taper: 1.35, radius: sp(2.5), seed: 104 + sd, gain: 2.0 });
  level(-86, 86, 102, { ...IRON, rough: 0.45, w: sp(7.5), radius: sp(3), bolt: { r: sp(3.2), pitch: sp(46) }, seed: 106, gain: 2.1 });                        // the foot, bolted to the post
  // the valve chest on its side, the cylinder in its brass jacket with an iron band at each end, the oil cup on top
  upright(-47, -336, -220, { ...IRON, rough: 0.42, w: sp(14), radius: sp(3), bolt: { r: sp(2.4), pitch: sp(38) }, seed: 108, gain: 2.1 });
  upright(0, -348, -206, { ...BRASS, rough: 0.34, age: 0.65, w: sp(31), round: true, seed: 110, gain: 1.9 });
  if (fine) for (const y of [-322, -234]) level(-31.5, 31.5, y, { ...IRON, w: sp(3.2), radius: 1, seed: 111 + y, gain: 1.9 });
  for (const y of [-352, -202]) level(-38, 38, y, { ...IRON, rough: 0.42, w: sp(5.6), radius: sp(2), bolt: { r: sp(2.3), pitch: sp(15.5) }, seed: 113 + y, gain: 2.2 });
  { const q = P(0, -368); gear(f, S, { x: q[0], y: q[1], R: sp(10), kind: 7, ...BRASS, rough: 0.28, age: 0.5, seed: 109, gain: 2.0 }); }
  upright(0, -198, -182, { ...BRASS, w: sp(9), round: true, seed: 115, ...lit });                                                 // the gland the rod runs through
  // the guide bars, the piston rod and the crosshead that slides between them
  for (const sd of [-1, 1]) upright(sd * 22, -184, -84, { ...STEEL, w: sp(3.8), radius: 1, seed: 116 + sd, gain: 2.0 });
  upright(0, -186, yc - 12, { ...STEEL, rough: 0.25, w: sp(4.2), round: true, seed: 121, gain: 2.1 });
  upright(0, yc - 15, yc + 15, { ...BRASS, rough: 0.34, w: sp(17.5), radius: sp(3.5), seed: 122, ...lit });
  // the flywheel, the crank on its face, the connecting rod
  { const q = P(0, 0); gear(f, S, { x: q[0], y: q[1], R: sp(ENG.R), ang: th, n: 0, rim: sp(15), hub: sp(20), spokes: 6, sw: [sp(9.5), sp(7)], arbor: sp(6.5), kind: 0, thick: sp(14), ...BRONZE, seed: 123, gain: 1.75, shadow });
    gear(f, S, { x: q[0], y: q[1], R: sp(29), ang: th, kind: 3, ...BRASS, rough: 0.4, seed: 124, gain: 1.7 }); }
  { const a = P(pin[0], pin[1]), b = P(0, yc), half = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
    bar(f, S, { ...STEEL, rough: 0.3, a, b, w: sp(7), taper: 0.72, radius: sp(2), seed: 125, gain: 2.0, boss: { r: sp(11.5), arbor: sp(4.5), at: [-half, half] }, shadow: fine ? { ...shadow, a: 0.3 } : null }); }
}

/* What hangs from the roof and swings with the cab: a signal lantern on the left, the whistle cord on the right. */
function hanging(f, S, m, md) {
  const sp = (v) => v * S.s;
  { const [p, e] = swing(S, LANTERN, m.hang), a = m.hang, dir = [Math.sin(a), Math.cos(a)], nrm = [dir[1], -dir[0]];
    const along = (d, c = 0) => [e[0] + dir[0] * sp(d) + nrm[0] * sp(c), e[1] + dir[1] * sp(d) + nrm[1] * sp(c)];
    const across = (d, L, o) => bar(f, S, { a: along(d, -L), b: along(d, L), ...o });
    const wire = { ...STEEL, radius: 1, gain: 1.7 };
    bar(f, S, { ...wire, a: p, b: e, w: sp(2.2), seed: 121 });                                            // the wire it hangs by
    bar(f, S, { ...wire, a: along(0), b: along(40, -25), w: sp(1.9), seed: 122 });                         // its bail
    bar(f, S, { ...wire, a: along(0), b: along(40, 25), w: sp(1.9), seed: 123 });
    { const g = along(71); gear(f, S, { x: g[0], y: g[1], R: sp(25), kind: 7, ...IRON, rough: 0.2, seed: 124, glow: 0.05 + 2.6 * md.alarm * (f.reduced ? 1 : 0.75 + 0.25 * Math.sin(f.t * 6)), gain: 1.3 }); }      // its red glass
    for (const c of [-26, 26]) bar(f, S, { ...wire, a: along(42, c), b: along(100, c), w: sp(1.8), seed: 125 });      // the guard round the glass
    across(23, 9, { ...IRON, w: sp(6.5), round: true, seed: 127, gain: 1.6 });                             // the chimney and its cap
    across(42, 28, { ...BRASS, w: sp(5), radius: sp(2.5), seed: 129, gain: 1.6 });
    across(106, 27, { ...BRASS, rough: 0.45, w: sp(9), radius: sp(4), seed: 130, gain: 1.6 }); }           // the fount the oil is in
  { const [p, e] = swing(S, S.shape === "tall" ? CORD_TALL : CORD, m.hang2), a = m.hang2, dir = [Math.sin(a), Math.cos(a)];
    bar(f, S, { ...STEEL, rough: 0.6, a: p, b: e, w: sp(2.4), radius: 1, seed: 126, gain: 1.6 });
    bar(f, S, { ...BRONZE, rough: 0.5, a: e, b: [e[0] + dir[0] * sp(56), e[1] + dir[1] * sp(56)], w: sp(9.5), round: true, seed: 127, gain: 1.5 });
    const q = [e[0] + dir[0] * sp(62), e[1] + dir[1] * sp(62)]; gear(f, S, { x: q[0], y: q[1], R: sp(11), kind: 7, ...BRASS, rough: 0.3, age: 0.5, seed: 128, gain: 1.6 }); }
}

const iron = { metal: "iron", rough: 0.5, wear: 0.75, patina: 0.5 };
const brass = { metal: "brass", rough: 0.55, wear: 0.6, patina: 0.9, tint: [0.56, 0.56, 0.60] };
const slate = (opacity) => ({ kind: "glass", color: [0.085, 0.078, 0.07], opacity, sheen: 0.7 });

export default {
  id: "train",
  name: "The Night Train",
  assets: 1,
  heroRect,
  face: [0.24, 0.20, 0.52, 0.66],          // the skull on the door, brow to chin: what must stay in view and uncovered
  textures: {
    cab: { src: "cab.webp", phone: "cab-phone.webp", mips: true },
    cabmask: { src: "cabmask.webp" },
    grime: { src: "grime.webp", mips: true, repeat: true },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
    inner: { src: "inner.webp" },
  },
  shaders: (GLSL) => ({
    cab: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + CAB_FS },
    hand: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + HAND_FS },
    glass: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLASS_FS },
    needle: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + NEEDLE_FS },
    night: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + NIGHT_FS },
    gear: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + GLSL.LIGHTS + COMMON + GEAR_FS },
    bar: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + GLSL.LIGHTS + COMMON + BAR_FS },
  }),
  ambient: [0.10, 0.085, 0.07],
  sky: [0.58, 0.50, 0.40],
  camera: { x: 30, y: 16, glass: 1 },
  grade: { exposure: 1.0, contrast: 1.07, saturation: 0.90, bloom: 0.75, vignette: 0.5, vignetteReach: 0.4, grain: 0.04, lift: [0.010, 0.007, 0.005], gain: [1.02, 1.0, 0.96] },
  moods: { listening: { heat: 0.12 }, thinking: { heat: 0.85 }, speaking: { heat: 0.72 } },

  /* Furniture: black iron with brass screws, and dark slate. Nothing glows that is not a lamp or the fire. */
  skins: {
    console: { ...iron, wear: 0.85, radius: 2, frame: 16, bevel: 7, bead: 3, rivet: { pitch: 66, r: 3.8, inset: 8, kind: 1 }, fill: { kind: "plate", color: [1.45, 1.4, 1.3], scale: 248 }, shadow: { y: -10, blur: 40, a: 0.8 } },
    window: { ...iron, radius: 9, frame: 20, bevel: 6.5, bead: 4, rivet: { pitch: 60, r: 3.2, inset: 10, kind: 3 }, gusset: { len: 48, bolt: 4.4 }, fill: slate(0.94), shadow: { y: 12, blur: 34, a: 0.8 } },
    reading: { ...iron, radius: 7, frame: 14, bevel: 5, bead: 3.2, rivet: { pitch: 50, r: 2.7, inset: 7, kind: 1 }, fill: slate(0.9), shadow: { y: 10, blur: 28, a: 0.75 } },
    drawer: { ...iron, radius: 9, frame: 16, bevel: 6, bead: 4, rivet: { pitch: 56, r: 2.9, inset: 8, kind: 1 }, gusset: { len: 42, bolt: 4 }, fill: slate(0.975), shadow: { y: 16, blur: 44, a: 0.85 } },
    key: { ...iron, wear: 0.9, radius: 6, frame: 5.5, bevel: 3.4, bead: 1.6, fill: { kind: "enamel", color: [0.066, 0.058, 0.05] }, shadow: { y: 3, blur: 8, a: 0.65 }, press: true, lamp: { x: 14.5, r: 4.2, rh: 0.105, color: [1, 0.55, 0.18] } },
    chip: { ...iron, wear: 0.95, radius: 5, frame: 4.2, bevel: 2.8, bead: 1.3, fill: { kind: "enamel", color: [0.08, 0.07, 0.058] }, shadow: { y: 2, blur: 6, a: 0.6 }, press: true },
    go: { metal: "copper", rough: 0.45, wear: 0.8, patina: 0.45, radius: 7, frame: 6, bevel: 3.6, bead: 1.8, fill: { kind: "enamel", color: [0.55, 0.13, 0.045] }, shadow: { y: 3, blur: 9, a: 0.65 }, press: true },
    strut: { ...iron, radius: 5, frame: 7, bevel: 6, bead: 0.01, fill: { kind: "plate", color: [1.3, 1.25, 1.2] }, shadow: { y: 6, blur: 14, a: 0.55 } },
    bezel: { ...iron, wear: 0.85, radius: 0, frame: 9, bevel: 4, bead: 2.2, rivet: { pitch: 104, r: 2.4, inset: 4.6, kind: 1 }, fill: { kind: "none" } },
    dial: { ...brass, rough: 0.4, wear: 0.9, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", color: [0.92, 0.88, 0.76] }, shadow: { y: 8, blur: 20, a: 0.8 } },
    clock: { ...brass, rough: 0.4, wear: 0.9, radius: 999, frame: 10, bevel: 5, bead: 2.4, fill: { kind: "dial", clock: true, color: [0.92, 0.88, 0.76] }, shadow: { y: 8, blur: 20, a: 0.8 } },
    "window-s": { ...iron, radius: 8, frame: 12, bevel: 4.2, bead: 2.8, rivet: { pitch: 42, r: 2.1, inset: 6.5, kind: 3 }, fill: slate(0.94), shadow: { y: 8, blur: 22, a: 0.8 } },
    "reading-s": { ...iron, radius: 6, frame: 8, bevel: 3.3, bead: 2, fill: slate(0.92), shadow: { y: 5, blur: 14, a: 0.75 } },
    "drawer-s": { ...iron, radius: 8, frame: 10, bevel: 4, bead: 2.4, rivet: { pitch: 42, r: 2, inset: 5.5, kind: 1 }, fill: slate(0.97), shadow: { y: 10, blur: 30, a: 0.85 } },
    plate: { ...brass, rough: 0.45, wear: 0.9, radius: 4, frame: 4.2, bevel: 2.6, bead: 1.2, fill: { kind: "enamel", color: [0.06, 0.05, 0.04] }, shadow: { y: 3, blur: 8, a: 0.7 } },
  },

  lights(f) {
    const m = f.reduced ? STILL : M, S = stageOf(f, m), md = mood(f), hh = S.hh, V = f.view;
    const door = at(S.r, [0.5, 0.56]), lan = glassOf(S, m);
    const flick = f.reduced ? 1 : 0.9 + 0.1 * Math.sin(f.t * 9.1) * Math.sin(f.t * 5.3 + 1) + 0.05 * Math.sin(f.t * 17.3);
    return [
      // the cab lamp, overhead
      { x: V.w * 0.5, y: -V.h * 0.12, z: hh * 0.9, reach: V.w * 0.75, color: [1, 0.86, 0.66], power: 1.3 * md.lamp },
      // the fire in the door
      { x: door[0], y: door[1], z: hh * 0.5, reach: hh * 1.25, color: [1, 0.5, 0.16], power: (0.22 + 1.5 * md.fire) * flick },
      // the moon, through the left windows
      { x: -V.w * 0.08, y: V.h * 0.22, z: hh * 0.5, reach: V.w * 0.8, color: [0.42, 0.58, 1], power: md.moon },
      // the red lantern, when something is wrong
      { x: lan[0], y: lan[1], z: hh * 0.3, reach: hh * 2.2, color: [1, 0.1, 0.05], power: 2.4 * md.alarm },
    ];
  },

  build(f) {
    const m = f.reduced ? STILL : M, S = stageOf(f, m), md = mood(f), hh = S.hh, V = f.view;
    const door = at(S.r, [0.5, 0.56]), lan = glassOf(S, m);
    const flick = f.reduced ? 1 : 0.9 + 0.1 * Math.sin(f.t * 9.1) * Math.sin(f.t * 5.3 + 1) + 0.05 * Math.sin(f.t * 17.3);
    // the cab's picture, then what moves in it, each piece in its own small box
    const common = [S.xl - S.ox * S.inv, -(S.y0 + S.oy) * S.inv, S.inv, f.t, S.dl, S.dr, WALL.end, 0, 0.16 + 0.95 * md.lamp, 0.08 + 1.25 * md.fire, md.moon, 1.7 * md.alarm, door[0], door[1], hh * 0.95, flick, lan[0], lan[1], hh * 1.25, 0];
    const tex = { uPlate: "cab", uMask: "cabmask" };
    const piece = (prog, x0, y0, x1, y1, a, b) => { if (x1 <= 0 || y1 <= 0 || x0 >= V.w || y0 >= V.h) return; f.custom(prog, { rect: [x0, y0, x1 - x0, y1 - y0], tex, u: { uC: b ? common.concat(a, b) : common.concat(a) } }); };
    const it = f.custom("cab", { tex, blend: "none", u: { uC: common } });
    it.clear = [0, 0, 0, 0];
    HANDS.forEach((h) => { const c = S.PP(h[0], h[1]), R = h[2] * S.s + 1.5;
      piece("hand", c[0] - R, c[1] - R, c[0] + R, c[1] + R, [h[0], h[1], h[2], h[3] * Math.tanh(2.2 * Math.sin(m.t * (0.30 + 0.05 * h[4]) + h[4] * 1.7)) + 0.3 * h[3] * Math.sin(m.workT * 1.7 + h[4])]); });
    GLASS.forEach((g, i) => { const a = S.PP(g[0], g[1]), b = S.PP(g[2], g[3]); piece("glass", a[0] - 1, a[1] - 1, b[0] + 1, b[1] + 1, g, [m.water + 0.03 * i, m.t, i, 0]); });
    GAUGES.forEach((g, i) => { const c = S.PP(g[0], g[1]), R = g[2] * S.s + 1.5; piece("needle", c[0] - R, c[1] - R, c[0] + R, c[1] + R, [g[0], g[1], g[2], (135 + 270 * m.need[i]) * RAD]); });
    { const a = S.PP(0, 60), b = S.PP(WALL.end - 0.01, 940); piece("night", Math.max(0, a[0]), a[1], b[0], b[1], [m.travel, m.speed, m.steam, m.sparks]); }
    { const a = S.PP(CAB[0] - WALL.end + 0.01, 60), b = S.PP(CAB[0], 940); piece("night", a[0], a[1], Math.min(V.w, b[0]), b[1], [m.travel, m.speed, m.steam, m.sparks]); }
    const where = placing(S), machines = () => { if (where) { governor(f, S, m, where.gov); engine(f, S, m, where.eng); } };
    if (S.shape !== "tall") machines();
    hanging(f, S, m, md);
    // Ember: the firebox door, and the shadow it throws on the backhead
    if (S.box) {
      const r = S.r, c = at(r, [0.5, 0.5]);
      gearItem(f, S, { x: c[0], y: c[1], R: r[2] * 0.40, squash: 1.36, kind: 3, shadow: { x: r[2] * 0.012, y: r[2] * 0.03, blur: r[2] * 0.05, a: 0.62 } }, true);
      f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", innerTex: "inner", depth: 0.24, distance: 2.8, pivot: [0.5, 0.5, 0.25], turn: 0.5,
        regions: [[NOSE[0], NOSE[1], 0.05, 0.06], [MOUTH[0], MOUTH[1], 0.19, 0.055], [EYE_L[0], EYE_L[1], 0.072, 0.058], [EYE_R[0], EYE_R[1], 0.072, 0.058]],
        inner: [0.3082, 0.5722, 0.3853, 0.2905], jaw: { y: 0.582, depth: 0.47, rest: 0, open: 0.085 },
        hot: [1, 0.55, 0.16], cool: [0.42 * md.moon, 0.58 * md.moon, 1.0 * md.moon], coolDir: [-0.7, -0.25, 0.55, 0.5] });
    }
    if (S.shape === "tall") machines();                // on a phone the walls stand in front of her door, and so does what is bolted to them
  },

  setup(core) {
    M = still();
    const stand = (f) => { const b = f.box("ember"); return b ? heroRect(b, f.view.shape) : null; };
    // sparks blown out between her teeth and through her eyes
    core.emitter({ kind: 0, max: 70, layer: "mid", depth: 0.85, streak: 0.016, fadeIn: 0.02, fadeOut: 0.5, warm: 30,
      rate: (f) => 1.5 + 9 * Math.max(0, f.ch.heat) + 30 * f.ch.voice + 10 * f.ch.kick,
      spawn(f) { const r = stand(f); if (!r) return null; const eye = f.random() < 0.3, side = f.random() < 0.5 ? EYE_L : EYE_R, u = eye ? side[0] + (f.random() - 0.5) * 0.08 : MOUTH[0] + (f.random() - 0.5) * 0.26, v = eye ? side[1] : MOUTH[1] - 0.01;
        return { x: r[0] + u * r[2], y: r[1] + v * r[3], vx: (f.random() - 0.5) * 190 * f.k, vy: (-30 - 170 * f.random()) * f.k, gy: 150 * f.k, drag: 0.9, life: 0.7 + 1.1 * f.random(), size: (1.6 + 2.2 * f.random()) * f.k, color: [1, 0.55 + 0.3 * f.random(), 0.16], a: 0.7 + 0.3 * f.random() }; } });
    // steam weeping from the glands beside the door, more when she works
    core.emitter({ kind: 1, max: 30, layer: "mid", depth: 0.9, fadeIn: 0.25, fadeOut: 0.35, warm: 80,
      rate: (f) => 1.2 + 7 * f.ch.work + 3 * f.ch.voice + 9 * f.ch.alarm,
      spawn(f) { const r = stand(f); if (!r) return null; const side = f.random() < 0.5 ? -1 : 1;
        return { x: r[0] + r[2] * (0.5 + side * (0.56 + 0.1 * f.random())), y: r[1] + r[3] * (0.62 + 0.3 * f.random()), vx: side * (6 + 16 * f.random()) * f.k, vy: (-22 - 26 * f.random()) * f.k, life: 2.6 + 2.4 * f.random(), size: (26 + 34 * f.random()) * f.k, grow: 22 * f.k, spin: (f.random() - 0.5) * 0.4, seed: f.random(), color: [0.62, 0.56, 0.5], a: 0.10 + 0.10 * f.random() }; } });
    // dust and soot in the lamplight
    core.emitter({ kind: 2, max: 34, layer: "front", depth: 1.7, fadeIn: 0.25, fadeOut: 0.6, warm: 200,
      rate: () => 1.8,
      spawn(f) { return { x: f.random() * f.view.w, y: f.random() * f.view.h * 0.9, vx: (f.random() - 0.5) * 12, vy: -2 - 6 * f.random(), life: 8 + 8 * f.random(), size: (1.3 + 3.0 * f.random() * f.random()) * f.k + 0.4, color: [1, 0.8, 0.55], a: 0.05 + 0.08 * f.random() }; } });
  },
  update(core, dt) { stepMachine(core, dt); },
};
