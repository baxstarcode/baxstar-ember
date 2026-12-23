/* Place 9: The Footlights.
   An old theatre, seen from the wings. On one side the stage: Ember stands centre stage in the limelight, a great
   brass skull built like the head of a 1930s microphone, in its yoke on a stand; beyond her the row of shell
   footlights, the red curtain and the dark house with its gilded balconies. On the other side, close to the eye, the
   fly wall: five sheaves on their beam, a counterweight travelling in its rails, the winch with its brass gear and
   two iron ones in mesh, the thunder run with its cannonballs, the pin rail with the ropes made off.
   Nothing on the fly wall is a film: the wall is one picture, and the wheels, the gears, the counterweight and its
   ropes are separate pieces drawn over it, turned and moved by one sum (see update): the counterweight's travel
   turns the sheaves its ropes run over, the ropes run down to the winch, and the gears turn at their true ratios.
   Layers, far to near: the house, the beam of the limelight, Ember, the shade and the light of the footlights on her,
   the fly wall, dust, then the furniture (cue boards, the slate, keys), which this place draws with a program of its
   own (PANEL_FS). Every state of hers changes the whole theatre: see ROOM below. */

const HERO = [1752, 2336], HOUSE = [2720, 1530], WALL = [1377, 1530];
// where things are on her picture, as fractions of its width and height
const NOSE = [0.5023, 0.4452], MOUTH = [0.5023, 0.595], EYE_L = [0.3653, 0.3664], EYE_R = [0.6416, 0.3664], BROW = [0.5023, 0.22];
// how her picture sits in the space the page gives her: [height as a share of the box, widest she may be as a share
// of the box, where her middle is]. Her skull fills the box; the yoke and the stand go on below it, behind the
// cue boards. The stylesheet repeats these (--hero-k, -kw, -cx).
const FIT = { wide: [1.32, 1.7, 0.5], square: [1.32, 1.7, 0.5], tall: [1.36, 0.683, 0.5], low: [1.3, 1.7, 0.5] };
export function heroRect(box, shape) {
  const [k, kw, cx] = FIT[shape] || FIT.wide, asp = HERO[0] / HERO[1];
  const h = Math.min(box.h * k, box.w * kw / asp), w = h * asp;
  return [box.x + box.w * cx - w / 2, box.y + box.h - h / k, w, h];
}
const at = (r, uv) => [r[0] + uv[0] * r[2], r[1] + uv[1] * r[3]];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const TAU = Math.PI * 2;

/* What each state does to the theatre.
   house: the lamps of the house; foots: the footlights; spot: the limelight on her and how wide it is (reach);
   wall: the light on the fly wall; work: the cold working light that comes on when something fails;
   run: how hard the machinery works; rec, think, talk: the lamps on the cue boards (red, amber running, green). */
const ROOM = {
  idle:      { house: 0.50, foots: 0.62, spot: 0.62, reach: 1.00, wall: 0.66, work: 0, run: 0.16, rec: 0, think: 0, talk: 0, dark: 0.16 },
  open:      { house: 0.56, foots: 0.70, spot: 0.72, reach: 1.00, wall: 0.70, work: 0, run: 0.20, rec: 0, think: 0, talk: 0, dark: 0.12 },
  listening: { house: 0.15, foots: 0.20, spot: 1.00, reach: 0.64, wall: 0.24, work: 0, run: 0.02, rec: 1, think: 0, talk: 0, dark: 0.60 },
  thinking:  { house: 0.34, foots: 0.46, spot: 0.70, reach: 0.92, wall: 0.96, work: 0, run: 1.00, rec: 0, think: 1, talk: 0, dark: 0.30 },
  speaking:  { house: 0.86, foots: 1.00, spot: 1.00, reach: 1.25, wall: 0.80, work: 0, run: 0.30, rec: 0, think: 0, talk: 1, dark: 0.00 },
  error:     { house: 0.05, foots: 0.00, spot: 0.00, reach: 1.00, wall: 0.50, work: 1, run: 0.00, rec: 0, think: 0, talk: 0, dark: 0.60 },
};

/* The fly wall, measured on its picture (px of wall.webp at full size, 1377 by 1530; scripts/stage/bake_footlights.py
   prints these). A positive angle is clockwise. */
const SHEAVE = { x: [135, 414, 694], y: 185, groove: 110 };       // the three sheaves a moving rope runs over; the other two carry the sling of the thunder ball
const GEAR = [654.5, 812, 158, 61], PINION = [857, 814.5, 51, 18], THIRD = [871.5, 898.5, 39, 14];      // centre, radius to the tips, teeth
const TRAVEL = { mid: -128, a: 132, b: 22, rho: 108 };           // the counterweight: px above where it was photographed, how far it swings, px of travel for one radian of the brass gear
// the thunder run: a ball goes down seven boards, each from its high end to its low end (centre of the ball)
const RUN = [[[944, 436], [1198, 510]], [[1214, 592], [1032, 640]], [[1012, 690], [1198, 746]], [[1214, 816], [1032, 870]], [[1012, 916], [1198, 972]], [[1214, 1040], [1032, 1092]], [[1012, 1136], [1262, 1226]]];
const SHELLS_Y = 1035;                                            // the row of footlights on the picture of the house

/* Which part of the house the page shows, as px of the page for one of the picture and where its corner lies.
   The row of footlights sits a little above the foot of the space the page keeps clear for the view. A computer
   looks from the wings, so the picture starts at the near curtain; a phone looks straight down the middle. */
// With nothing of the page measured (the still picture of the place), the house and the wall stand as on a computer.
function given(f, name) {
  const b = f.box(name); if (b) return b;
  if (f.box("desk") || f.box("ember") || f.box("wall") || f.box("house")) return null;
  const W = f.view.w, H = f.view.h, wh = H - 70, ww = wh * 0.68;
  return name === "house" ? { x: 0, y: 0, w: W - ww, h: H * 0.56 } : name === "wall" ? { x: W - ww, y: 0, w: ww, h: wh } : null;
}
function houseView(f) {
  const b = given(f, "house"); if (!b) return null;
  const side = f.view.shape === "wide" || f.view.shape === "square";
  const s = Math.max(b.h * 0.93 / SHELLS_Y, side ? 0 : b.w / (HOUSE[0] * 0.56));
  return { s, x: side ? b.x - 92 * s : b.x + b.w / 2 - HOUSE[0] / 2 * s, y: b.y + b.h * 0.93 - SHELLS_Y * s, edge: side ? b.x + b.w : 1e5 };
}
/* The fly wall in the space the page keeps for it. A computer sees it from the wings: all of it, going away from the
   eye toward the stage, so its far end is smaller (persp: the far end's scale as a share of the near end's, and
   where the eye's height lies on it), with a post at that end. A phone sees the row of sheaves, straight on. */
function wallView(f) {
  const b = given(f, "wall"); if (!b || b.w < 8 || b.h < 8) return null;
  if (f.view.shape === "wide" || f.view.shape === "square") return { rect: [b.x, b.y, b.w, b.h], uv: [0, 0, 1, 1], persp: [0.78, 0.55], post: 1 };
  const a = b.w / b.h, pa = WALL[0] / WALL[1];
  let uv;
  if (a > pa * 1.04) { const dv = Math.min(1, pa / a); uv = [0, a > 2.4 ? 0.028 : 0, 1, dv]; }      // broader: from the top, the sheaves first
  else if (a < pa * 0.96) { const du = a / pa; uv = [clamp(0.62 - du / 2, 0, 1 - du), 0, du, 1]; }      // narrower: the winch in the middle
  else uv = [0, 0, 1, 1];
  return { rect: [b.x, b.y, b.w, b.h], uv, persp: [1, 0.5], post: 0 };
}

// The house: its lamps, its footlights and its curtain answer to the state of the theatre.
const HOUSE_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform float uTime;
uniform vec4 uMap;       // where the picture's corner lies on the page (px), px of the page for one of the picture, the edge of the fly wall (px)
uniform vec4 uRoom;      // the lamps of the house, the footlights, the cold working light, the limelight
uniform vec4 uVoice;     // her voice, the alarm, -, -
uniform vec4 uSpot;      // where she stands: x and y of the pool of light on the boards (px of the page), its radius
const vec2 SIZE = vec2(2720.0, 1530.0);
void main(){
  vec2 p = (vW - uMap.xy)/uMap.z;
  // the curtain is never quite still: it hangs from above, so its foot swings most
  float cur = smoothstep(540.0, 330.0, p.x) + smoothstep(2190.0, 2400.0, p.x);
  p.x += cur*sin(uTime*0.46 + p.y*0.0042 + p.x*0.002)*3.2*smoothstep(150.0, 1000.0, p.y);
  vec2 uv = p/SIZE; float over = max(uv.y - 1.0, 0.0);
  uv.y = uv.y > 1.0 ? 1.0 - over*0.55 : uv.y;                               // below the picture the boards go on
  float side = max(max(-uv.x, uv.x - 1.0), 0.0);
  vec3 c = texture(uTex, clamp(uv, 0.001, 0.999)).rgb;
  c *= (1.0 - 0.55*smoothstep(0.0, 0.35, over))*(1.0 - smoothstep(0.0, 0.08, side));
  float l = lum(c), bright = smoothstep(0.30, 0.85, l);
  float foot = smoothstep(950.0, 1010.0, p.y);                              // from the footlights down: the lamps and their light on the boards
  // the house: its walls go dark with its lamps, and the lamps themselves go from a glow to full
  vec3 house = c*mix(0.10, 1.0, uRoom.x)*(1.0 + bright*(uRoom.x*1.5 - 0.55));
  // the footlights: each shell has its own slight life, and all of them swell with her voice
  float k = floor((p.x - 542.0)/91.6), life = 0.94 + 0.06*sin(uTime*(5.0 + 2.0*hash12(vec2(k, 3.0))) + k*2.4);
  float swell = uRoom.y*life*(1.0 + 0.30*uVoice.x*(0.6 + 0.4*sin(uTime*11.0 + k*1.9)));
  vec3 feet = c*(0.12 + 0.98*swell)*(1.0 + bright*(swell*0.9 - 0.35));
  vec3 col = mix(house, feet, foot);
  // the pool of the limelight on the boards where she stands
  vec2 q = (vW - uSpot.xy)/vec2(uSpot.z, uSpot.z*0.30);
  col += c*vec3(1.0, 0.92, 0.74)*uRoom.w*1.1*exp(-dot(q, q))*foot;
  // the working light: cold, flat, from overhead. It shows the place as it is
  vec3 work = vec3(l)*vec3(0.62, 0.78, 1.0)*0.62 + c*0.10;
  col = mix(col, work, uRoom.z*0.85);
  col *= 1.0 - 0.50*smoothstep(uMap.w - 110.0, uMap.w + 4.0, vW.x);         // the fly wall stands between the eye and that side of the stage
  o = vec4(col, 1.0);
}`;

// The fly wall and everything that moves on it.
const WALL_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex; uniform sampler2D uParts;
uniform float uTime;
uniform vec4 uUV;        // the part of the wall shown
uniform vec4 uTurn;      // the angles of the three sheaves that turn; 1 when nothing may move
uniform vec4 uGear;      // the angles of the brass gear, the pinion and the third gear
uniform vec4 uBay;       // how far the counterweight is from where it was photographed (px, down is +), -, -, -
uniform vec4 uRoom;      // the light on the wall, the cold working light, the alarm, the limelight spilling over
uniform vec4 uBall;      // the ball on the thunder run: x, y, how much of it shows, how far it has rolled (radians)
uniform vec4 uPost;      // 1 when its end post stands at the far end, by the stage; -, -, -
uniform vec4 uPersp;     // the scale of its far end as a share of the near end's, the height of the eye on it (0 top, 1 foot), -, -
const float POSTW = 66.0;
const vec2 WALL = vec2(1377.0, 1530.0), SHEET = vec2(1024.0, 512.0);
const vec4 C_GEAR = vec4(0.0, 0.0, 336.0, 336.0), C_ARBOR = vec4(344.0, 0.0, 226.0, 464.0), C_WHEEL = vec4(584.0, 0.0, 256.0, 256.0), C_PINION = vec4(848.0, 0.0, 128.0, 128.0),
  C_THIRD = vec4(848.0, 136.0, 96.0, 96.0), C_ROPE = vec4(984.0, 0.0, 32.0, 256.0), C_FIXED = vec4(848.0, 240.0, 128.0, 128.0);
const float PITCH = 48.0;                                                   // one turn of the lay of the rope, px of the wall
vec2 rot(vec2 d, float a){ float s = sin(a), c = cos(a); return vec2(c*d.x + s*d.y, -s*d.x + c*d.y); }
vec4 cell(vec4 c, vec2 q){ vec2 k = step(vec2(0.0), q)*step(q, c.zw); return texture(uParts, (c.xy + clamp(q, vec2(0.75), c.zw - 0.75))/SHEET)*k.x*k.y; }
vec3 cellSoft(vec4 c, vec2 q, float lod){ return textureLod(uParts, (c.xy + clamp(q, vec2(6.0), c.zw - 6.0))/SHEET, lod).rgb; }
vec3 wallAt(vec2 p){ return texture(uTex, p/WALL).rgb; }
// a rope of the picture that runs: inside its outline the picture is read a little further along, one lay at most
vec3 runs(vec3 col, vec2 p, float x0, float slope, float y0, float y1, float travel){
  float xc = x0 + slope*(p.y - 365.0), in_ = (1.0 - smoothstep(6.4, 8.0, abs(p.x - xc)))*step(y0, p.y)*step(p.y, y1);
  if (in_ <= 0.0) return col;
  float sh = mod(travel, PITCH), y = p.y - sh; if (y < y0) y += PITCH;
  return mix(col, wallAt(vec2(p.x - slope*(p.y - y), y)), in_);
}
// a turning piece keeps the light it was photographed in: its own soft picture is divided out where it comes from
// and put back where it lands
vec4 turned(vec4 c, vec2 d, float a, float lod){
  vec2 h = c.zw*0.5, q = rot(d, a) + h; vec4 s = cell(c, q);
  s.rgb = (s.rgb + 0.03)/(cellSoft(c, q, lod) + 0.03)*(cellSoft(c, d + h, lod) + 0.03) - 0.03;
  return s;
}
void main(){
  // the wall goes away from the eye: across the space, the scale grows from the far end to the near one
  float pr = uPersp.x, sc = mix(pr, 1.0, vQ.x), far = vQ.x/(pr + vQ.x*(1.0 - pr)), pw = uPost.x;
  vec2 p = vec2(pw > 0.5 ? mix(-POSTW, WALL.x, far) : (uUV.x + far*uUV.z)*WALL.x, (uUV.y + (uPersp.y + (vQ.y - uPersp.y)/sc)*uUV.w)*WALL.y);      // left of 0 is the end post
  vec3 col = wallAt(p);
  float still = uTurn.w, dy = uBay.x;
  if (still < 0.5) {
    col = runs(col, p, 27.0, 0.0094, 300.0, 1236.0, -dy);                    // the fall from the first sheave, at the edge
    col = runs(col, p, 523.5, -0.008, 300.0, 742.0, -dy);                    // the two falls to the winch
    col = runs(col, p, 582.5, 0.0039, 300.0, 990.0, dy);
    // the drum: its turns of rope move along it as it winds, and the teeth of its gear pass
    if (p.x > 588.0 && p.x < 734.0 && p.y > 992.0 && p.y < 1150.0) { float sh = mod(dy*0.25, 27.5); col = mix(col, wallAt(vec2(p.x - sh + (p.x - sh < 588.0 ? 27.5 : 0.0), p.y)), smoothstep(588.0, 596.0, p.x)*smoothstep(734.0, 726.0, p.x)); }
    if (p.x > 766.0 && p.x < 810.0 && p.y > 962.0 && p.y < 1180.0) { float sh = mod(dy*0.6, 14.3); col = mix(col, wallAt(vec2(p.x, p.y - sh + (p.y - sh < 962.0 ? 14.3 : 0.0))), smoothstep(962.0, 972.0, p.y)*smoothstep(1180.0, 1170.0, p.y)); }
  }
  // the three sheaves that turn. The strap that holds each one stays where it is
  for (int i = 0; i < 3; i++) {
    vec2 d = p - vec2(i == 0 ? 135.5 : i == 1 ? 414.5 : 694.5, 185.5); float r = length(d);
    if (r < 123.0 && still < 0.5) {
      float a = i == 0 ? uTurn.x : i == 1 ? uTurn.y : uTurn.z;
      vec2 q = rot(d, a) + 128.0; vec4 s = cell(C_WHEEL, q);
      vec3 soft = textureLod(uTex, p/WALL, 3.5).rgb;
      vec3 w = (s.rgb + 0.03)/(cellSoft(C_WHEEL, q, 3.5) + 0.03)*(soft + 0.03) - 0.03;
      float strap = texture(uParts, (C_FIXED.xy + clamp((d + 128.0)*0.5, vec2(0.75), vec2(127.25)))/SHEET).r;
      col = mix(col, w, s.a*(1.0 - strap));
    }
  }
  // the two ropes of the counterweight: they come off the sheaves and go down to its block, and they run as it travels
  float yb = 826.0 + dy;
  for (int i = 0; i < 2; i++) {
    float t = clamp((p.y - 205.0)/(yb - 205.0), 0.0, 1.0), xc = i == 0 ? mix(246.5, 248.5, t) : mix(304.5, 300.5, t);
    if (abs(p.x - xc) < 16.0 && p.y > 205.0 && p.y < yb) {
      vec4 s = cell(C_ROPE, vec2(p.x - xc + 16.0, mod((p.y - dy)*1.0667, 256.0)));
      col = mix(col, s.rgb*(0.80 + 0.20*smoothstep(205.0, 330.0, p.y)), s.a);
    }
  }
  // its tail down to the pin rail
  if (abs(p.x - 279.5) < 16.0 && p.y > 1236.0 + dy && p.y < 1354.0) { vec4 s = cell(C_ROPE, vec2(p.x - 279.5 + 16.0, mod((p.y - dy)*1.0667, 256.0))); col = mix(col, s.rgb*0.72, s.a); }
  // the counterweight, and the shadow it lays on the wall and the rails behind it
  vec2 qa = p - vec2(166.0, 782.0 + dy);
  col *= 1.0 - 0.50*textureLod(uParts, (C_ARBOR.xy + clamp(qa - vec2(9.0, 13.0), vec2(2.0), C_ARBOR.zw - 2.0))/SHEET, 2.2).a*step(0.0, qa.x - 9.0)*step(qa.x - 9.0, C_ARBOR.z)*step(0.0, qa.y - 13.0)*step(qa.y - 13.0, C_ARBOR.w);
  vec4 ar = cell(C_ARBOR, qa); col = mix(col, ar.rgb, ar.a);
  // the winch: the third gear, the pinion and the brass gear, each with its shadow
  vec2 dg = p - (GEAR_C + 0.5), dp = p - (PINION_C + 0.5), dt = p - (THIRD_C + 0.5);
  float sg = turned(C_GEAR, dg - vec2(7.0, 11.0), uGear.x, 2.0).a, sp_ = turned(C_PINION, dp - vec2(4.0, 7.0), uGear.y, 1.0).a, st_ = turned(C_THIRD, dt - vec2(4.0, 7.0), uGear.z, 1.0).a;
  col *= 1.0 - 0.42*max(sg*smoothstep(0.0, 1.0, textureLod(uParts, (C_GEAR.xy + clamp(rot(dg - vec2(7.0, 11.0), uGear.x) + 168.0, vec2(2.0), vec2(334.0)))/SHEET, 2.5).a), max(sp_, st_)*0.9);
  vec4 g3 = turned(C_THIRD, dt, uGear.z, 2.5); col = mix(col, g3.rgb, g3.a);
  vec4 g2 = turned(C_PINION, dp, uGear.y, 2.5); col = mix(col, g2.rgb, g2.a);
  vec4 g1 = turned(C_GEAR, dg, uGear.x, 3.2); col = mix(col, g1.rgb, g1.a);
  // the ball that comes down the thunder run when something fails
  if (uBall.z > 0.0) {
    vec2 q = (p - uBall.xy)/31.0; float r = length(q);
    if (r < 1.25) {
      col *= 1.0 - 0.5*uBall.z*(1.0 - smoothstep(0.9, 1.25, length(q - vec2(0.10, 0.16))));
      vec3 n = vec3(q, sqrt(max(1.0 - r*r, 0.0)));
      vec2 tq = rot(q, uBall.w)*3.0; float pit = fbm(tq*2.0 + n.z*2.0);
      vec3 iron = vec3(0.16, 0.14, 0.125)*(0.55 + 0.9*pit)*(0.30 + 0.85*max(dot(n, normalize(vec3(-0.45, -0.62, 0.64))), 0.0)) + vec3(0.9, 0.82, 0.7)*pow(max(dot(n, normalize(vec3(-0.35, -0.55, 0.76))), 0.0), 26.0)*0.22;
      col = mix(col, iron, (1.0 - smoothstep(0.94, 1.0, r))*uBall.z);
    }
  }
  // the end post: the head beam of the wall stood on its end. Its side faces the stage, and it shades the wall behind it
  if (p.y < 0.0) col = wallAt(vec2(p.x, min(-p.y*0.6, 42.0)))*0.40*smoothstep(-300.0, -16.0, p.y);       // over the head beam: the next beam up, and the dark of the loft
  if (p.y > WALL.y) {                                                                                     // under it: the boards it stands on
    float fy = p.y - WALL.y, row = floor(fy/50.0), y = fy - row*50.0;
    vec3 bd = texture(uTex, vec2(349.0 + abs(mod(p.x*0.8 + 310.0*row, 2048.0) - 1024.0), 6.0 + y*0.62)/WALL).rgb;
    col = bd*0.60*(1.0 - 0.7*(1.0 - smoothstep(0.0, 2.5, y)))*(0.28 + 0.72*smoothstep(0.0, 100.0, fy));
  }
  col *= mix(0.80, 1.0, smoothstep(0.0, 0.7, vQ.x)*step(0.5, 1.5 - pr) + step(pr, 0.999)*0.0 + step(0.999, pr));       // its far end is the darker
  if (pw > 0.5) {
    col *= 1.0 - 0.55*(1.0 - smoothstep(0.0, 46.0, p.x))*step(0.0, p.x);
    if (p.x < 0.0 && p.y > 0.0 && p.y < WALL.y) {
      float ax = p.x + POSTW, along = clamp(p.y*0.9, 3.0, 1374.0), sidef = 1.0 - smoothstep(10.0, 12.5, ax);
      vec3 front = texture(uTex, vec2(along, 4.0 + 38.0*(1.0 - clamp((ax - 11.0)/(POSTW - 11.0), 0.0, 1.0)))/WALL).rgb;
      vec3 flank = texture(uTex, vec2(1377.0 - along, 14.0 + ax)/WALL).rgb*(0.30 + 0.5*uRoom.w);
      col = mix(front, flank, sidef)*(1.0 - 0.30*(1.0 - smoothstep(POSTW - 6.0, POSTW, ax)));
    }
  }
  // the light on the wall: warm from the stage, or the cold working light
  float l = lum(col);
  vec3 warm = col*vec3(1.05, 0.96, 0.84)*(0.16 + 1.02*uRoom.x) + col*vec3(1.0, 0.86, 0.6)*uRoom.w*0.28*smoothstep(0.55, 0.0, vQ.x);
  vec3 cold = vec3(l)*vec3(0.66, 0.80, 1.0)*0.95 + col*0.12;
  col = mix(warm, cold, uRoom.y*0.82);
  o = vec4(col, 1.0);
}`.replace(/GEAR_C/g, `vec2(${GEAR[0].toFixed(1)}, ${GEAR[1].toFixed(1)})`).replace(/PINION_C/g, `vec2(${PINION[0].toFixed(1)}, ${PINION[1].toFixed(1)})`).replace(/THIRD_C/g, `vec2(${THIRD[0].toFixed(1)}, ${THIRD[1].toFixed(1)})`);

// The prompt desk under her and the sill along the foot of the page. Their timber is the head beam of the fly wall.
const DESK_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform sampler2D uTex;
uniform vec4 uBox;       // width and height in px of the page, which piece (0 the desk, 1 the sill), px of the page for one of the beam
uniform vec4 uRoom;      // the light on the furniture, the cold working light, the footlights, -
const vec2 WALL = vec2(1377.0, 1530.0);
vec3 board(float x, float y){ x = 349.0 + abs(mod(x, 2048.0) - 1024.0); return texture(uTex, vec2(x, 6.0 + clamp(y, 0.0, 31.0))/WALL).rgb; }
void main(){
  vec2 px = vQ*uBox.xy; float k = uBox.w; vec3 col;
  if (uBox.z < 0.5) {
    // the desk: boards one over the other, and a ledge along the top that catches the footlights
    float bh = 31.0*k, row = floor(px.y/bh), y = px.y - row*bh;
    col = board(260.0*row + (mod(row, 2.0) < 0.5 ? px.x : -px.x)/k, y/k)*0.50;
    col *= 1.0 - 0.7*(1.0 - smoothstep(0.0, 1.8, y));
    float top = 1.0 - smoothstep(5.0, 6.5, px.y);
    col = mix(col, board(700.0 + px.x/k, 25.0 + px.y*0.8)*vec3(1.0, 0.86, 0.66)*(0.75 + 1.0*uRoom.z), top);
    col *= 1.0 - 0.62*(1.0 - smoothstep(6.5, 17.0, px.y))*(1.0 - top);
    col *= 0.78 + 0.22*smoothstep(0.0, 30.0, min(px.x, uBox.x - px.x));
  } else {
    // the sill: one long board, worn pale along its upper edge
    col = board(40.0 + px.x/k, px.y/k)*0.86;
    col *= 1.0 + 0.55*(1.0 - smoothstep(0.0, 2.2, abs(px.y - 2.0)));
    col *= 0.70 + 0.30*smoothstep(uBox.y, uBox.y - 7.0, px.y);
  }
  float l = dot(col, vec3(0.3, 0.55, 0.15));
  vec3 warm = col*vec3(1.05, 0.96, 0.84)*(0.26 + 0.98*uRoom.x), cold = vec3(l)*vec3(0.66, 0.80, 1.0)*0.9 + col*0.12;
  o = vec4(mix(warm, cold, uRoom.y*0.82), 1.0);
}`;

// The beam of the limelight, from high on one side down to her. Light, so it is added.
const BEAM_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform float uTime;
uniform vec4 uFrom;      // where it comes from (px of the page), how wide it is there, -
uniform vec4 uTo;        // where it lands, how wide it is there, how strong
uniform vec4 uColor;
void main(){
  vec2 ab = uTo.xy - uFrom.xy; float len = length(ab); vec2 dir = ab/len, n = vec2(-dir.y, dir.x);
  float t = dot(vW - uFrom.xy, dir)/len, d = dot(vW - uFrom.xy, n);
  float w = mix(uFrom.z, uTo.z, clamp(t, 0.0, 1.4));
  float core = exp(-pow(abs(d)/w, 2.4)*1.6);
  float along = smoothstep(-0.05, 0.25, t)*(1.0 - smoothstep(0.96, 1.22, t));
  float dust = 0.80 + 0.34*fbm(vec2(d*0.012 + uTime*0.035, t*5.0 - uTime*0.06)) + 0.10*vnoise(vec2(uTime*8.5, 1.0));     // it breathes, as burning lime does
  vec2 q = (vW - uTo.xy)/(uTo.z*vec2(1.25, 1.45));
  float pool = exp(-dot(q, q)*1.1);
  o = vec4(uColor.rgb*uTo.w*(core*along*dust*0.20 + pool*0.16), 0.0);
}`;

// The shade over the stage: where the limelight does not reach it is dark, and when the light is cut it is cold.
const SHADE_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform vec4 uAt;        // the middle of the light on her, its radius across and down
uniform vec4 uShade;     // how dark outside the light, how dark everywhere, the cold of the working light, the edge of the fly wall
void main(){
  vec2 q = (vW - uAt.xy)/uAt.zw; float r = length(q);
  float a = clamp(uShade.x*smoothstep(0.55, 1.5, r) + uShade.y, 0.0, 0.92);
  a *= 1.0 - smoothstep(uShade.w - 2.0, uShade.w, vW.x);
  o = vec4(vec3(0.010, 0.016, 0.030)*uShade.z*a, a);
}`;

// The footlights on her, from below and behind: light, so it is added.
const GLOW_FS = `
in vec2 vQ; in vec2 vW; out vec4 o;
uniform float uTime; uniform vec4 uColor;
void main(){
  vec2 q = vQ*2.0 - 1.0; float r = length(q);
  float a = exp(-r*r*2.6)*(0.94 + 0.06*vnoise(vec2(uTime*6.0, 3.0)));
  o = vec4(uColor.rgb*a*uColor.a*(1.0 - smoothstep(0.82, 1.0, r)), 0.0);
}`;

const PANEL_VS = (GLSL) => GLSL.HEAD + `
in vec2 aPos;
uniform mat4 uM; uniform vec2 uSize; uniform vec2 uView; uniform float uGrow;
out vec2 vP; out vec2 vW;
void main(){ vP = aPos*(uSize + 2.0*uGrow) - uGrow; vec4 p = uM * vec4(vP, 0.0, 1.0); vW = p.xy/p.w;
  gl_Position = vec4(p.x/uView.x*2.0 - p.w, p.w - p.y/uView.y*2.0, 0.0, p.w); }
`;
// The furniture of the prompt corner. Which piece a part is comes in uFillC.a (the skin's fill.extra); the fourth
// light carries the state of the theatre: the lamps on the cue boards, the light on the furniture, the alarm.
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
// oak, dark with a hundred years of hands: the grain runs along x
Mat oak(vec2 p, float edge, float cav){
  vec2 q = vec2(p.x*0.011, p.y*0.17) + uSeed*11.0;
  float g1 = fbm(q), g2 = vnoise(vec2(p.x*0.045 + g1*3.0, p.y*0.95 + uSeed*3.0)), ray = smoothstep(0.66, 0.92, vnoise(vec2(p.x*0.02 + 5.0, p.y*0.55 + uSeed)));
  vec3 alb = mix(vec3(0.140, 0.092, 0.058), vec3(0.345, 0.240, 0.152), g1*0.62 + g2*0.38);
  alb = mix(alb, vec3(0.41, 0.30, 0.20), ray*0.22);                         // the flecks of quartered oak
  alb = mix(alb, vec3(0.50, 0.39, 0.26), edge*0.5*smoothstep(0.25, 0.7, vnoise(p*0.12 + uSeed*5.0)));      // worn pale on the edges
  alb = mix(alb, vec3(0.085, 0.058, 0.04), cav*0.72);                       // dirt in the corners
  return Mat(alb, 0.56 + 0.2*g2 - edge*0.14, 0.0);
}
// slate that has been written on and wiped for years
vec3 slate(vec2 p){
  float n = fbm(p*0.013 + uSeed*3.0), wipe = vnoise(p*vec2(0.035, 0.6) + uSeed*7.0), fine = vnoise(p*0.9 + uSeed);
  float haze = smoothstep(0.42, 0.85, fbm(p*vec2(0.0055, 0.011) + uSeed*5.0 + 17.0));
  return vec3(0.106, 0.111, 0.114)*(0.80 + 0.30*n + 0.07*fine) + vec3(0.030, 0.030, 0.029)*smoothstep(0.55, 0.95, wipe)*n + vec3(0.034, 0.034, 0.032)*haze;
}
// green baize, a little faded
vec3 baize(vec2 p){
  float n = fbm(p*0.02 + uSeed*3.0), w = vnoise(p*1.7 + uSeed*9.0);
  return vec3(0.050, 0.115, 0.082)*(0.80 + 0.34*n)*(0.90 + 0.2*w);
}
// across a frame, from its outer edge (0) to the face (1): up, a bead, and the rebate down
float prof(float v){ return smoothstep(0.0, 0.2, v) + 0.5*exp(-pow((v - 0.66)/0.11, 2.0)) - 1.5*smoothstep(0.86, 1.0, v); }
void main(){
  vec2 hs = uSize*0.5, c = vP - hs;
  float rad = uShape.x, d = sdBox(c, hs, rad), aa = 0.6/uPx, cov = 1.0 - smoothstep(-aa, aa, d);
  if (cov <= 0.0) discard;
  float fw = uShape.y, bw = max(uShape.z, 0.01), t = -d, press = uState.x, st = uFillC.a, alpha = 1.0;
  vec4 D = uLP[3]; float think = floor(D.x)/255.0, talk = fract(D.x), bl = D.y, rec = D.z - 8.0, alarm = D.w - 1.0;
  vec2 ex = vec2(0.75, 0.0);
  vec2 g = vec2(sdBox(c + ex.xy, hs, rad) - sdBox(c - ex.xy, hs, rad), sdBox(c + ex.yx, hs, rad) - sdBox(c - ex.yx, hs, rad)); g /= max(length(g), 1e-4);
  vec3 N = vec3(0.0, 0.0, 1.0), col = vec3(0.0); float ao = 1.0; Mat m = Mat(vec3(0.04), 0.5, 0.0); bool shaded = true;
  float ob = 1.0 - smoothstep(0.0, bw, t);                                 // 1 on the outer edge of the piece
  float edge = ob*ob, it = t - fw;
  vec2 isz = uSize - 2.0*fw, fp = vP - fw;
  // the lamps on the boards: red and steady while she listens, amber running from board to board while she thinks,
  // green while she speaks, red and flashing when something has failed
  float flash = step(0.5, fract(uTime*2.1)), chase = smoothstep(0.30, 0.42, fract(uTime*0.9 - uSeed*3.0))*(1.0 - smoothstep(0.66, 0.78, fract(uTime*0.9 - uSeed*3.0)));
  float cueLv = max(max(rec*0.9, alarm*flash), max(think*chase*0.95, talk*0.85));
  vec3 cueC = mix(mix(vec3(1.0, 0.58, 0.14), vec3(0.20, 1.0, 0.38), step(think, talk)*step(0.02, talk)), vec3(1.0, 0.08, 0.04), clamp(rec + alarm, 0.0, 1.0));

  if (st < 2.5 || (st > 5.5 && st < 6.5)) {
    // ---- 1 a cue board, 2 the slate of the conversation, 6 the call board: an oak frame, mitred, around a dark face
    if (it < 0.0) {
      float u = clamp(t/fw, 0.0, 1.0), ib = smoothstep(0.84, 1.0, u);     // ib: the rebate down to the face
      bool flat_ = (hs.y - abs(c.y)) < (hs.x - abs(c.x));                  // the top and bottom rails; else the stiles
      float mit = abs((hs.x - abs(c.x)) - (hs.y - abs(c.y)));
      N = normalize(vec3(g*(prof(u + 0.035) - prof(u - 0.035))*2.3, 1.0));
      float quirk = smoothstep(0.44, 0.50, u)*(1.0 - smoothstep(0.50, 0.57, u));
      float cav = ib*0.75 + (1.0 - smoothstep(0.0, 2.2, mit))*0.55 + quirk*0.5;
      m = oak(flat_ ? vP : vP.yx*vec2(1.0, 1.0) + 31.0, edge, cav); ao = (1.0 - 0.5*ib)*(1.0 - 0.3*(1.0 - smoothstep(0.0, 1.4, mit)))*(1.0 - 0.25*quirk);
      if (uRivet.w > 0.5) {
        // a brass plate over each corner, screwed down
        float cd = (hs.x - abs(c.x)) + (hs.y - abs(c.y)), lim = fw*2.6, cp = (1.0 - smoothstep(lim - 0.7, lim + 0.7, cd))*(1.0 - ib);
        if (cp > 0.0) {
          Mat b = brass(vP, max(edge, 1.0 - smoothstep(0.0, 1.8, lim - cd))*0.8, 0.25);
          b.alb = mix(vec3(dot(b.alb, vec3(0.3, 0.5, 0.2))), b.alb, 0.68)*0.74;
          m = Mat(mix(m.alb, b.alb, cp), mix(m.rough, min(1.0, b.rough + 0.12), cp), cp);
          N = normalize(mix(N, vec3(g*ob*0.9 + normalize(sign(c))*(1.0 - smoothstep(0.0, 1.6, lim - cd))*0.5, 1.0), cp)); ao = mix(ao, 1.0, cp*0.6);
        }
        frameScrews(c, hs, fw*0.62, uRivet.y, uRivet.x, m, N, ao);
      }
    } else {
      shaded = false;
      vec3 face = st > 5.5 ? baize(fp) : slate(fp);
      float lit_ = (0.50 + 0.62*bl)*(0.60 + 0.40*smoothstep(0.0, 14.0 + fw, it + fp.y*0.25));       // the frame shades the face, most under its top rail
      col = face*lit_;
      col += texture(uScene, clamp(gl_FragCoord.xy/(uView*uPx), 0.002, 0.998)).rgb*0.016;
      if (st < 1.5) {
        // a cue lamp in the corner of each board. At rest it glows with what the board has to say
        vec2 lp = vec2(isz.x - max(13.0, isz.y*0.13), max(13.0, isz.y*0.14)); float lr = clamp(isz.y*0.052, 4.0, 6.5);
        float own = clamp(uDial.x, 0.0, 1.0)*0.55*(1.0 - max(max(rec, talk), max(think, alarm)));
        col = jewel(col, fp - lp, lr, mix(vec3(1.0, 0.58, 0.14), cueC, step(0.02, cueLv)), max(own, cueLv));
      }
    }
  } else if (st < 3.5) {
    // ---- 3 a key: the front of a small drawer in the sill. A brass label holder with a dark card in its window, and a lamp on its tab
    vec2 w0 = vec2(22.0, 5.0), w1 = uSize - vec2(5.5, 5.0), wc = (w0 + w1)*0.5, wh = (w1 - w0)*0.5;
    float dw = sdBox(vP - wc, wh, 2.5);
    if (dw > 0.0) {
      vec2 gw = vec2(sdBox(vP - wc + ex.xy, wh, 2.5) - sdBox(vP - wc - ex.xy, wh, 2.5), sdBox(vP - wc + ex.yx, wh, 2.5) - sdBox(vP - wc - ex.yx, wh, 2.5)); gw /= max(length(gw), 1e-4);
      float lip = 1.0 - smoothstep(0.0, 2.4, dw);                           // the plate is pressed down round its window
      N = normalize(vec3(g*ob*1.1 - gw*lip*1.0, 1.0));
      m = brass(vP, max(edge, lip*0.5), lip*0.3);
      m.alb = mix(vec3(dot(m.alb, vec3(0.3, 0.5, 0.2))), m.alb, 0.70)*0.80; m.rough = min(1.0, m.rough + 0.10);
      ao = 1.0 - 0.3*lip;
    } else {
      m = Mat(uFillC.rgb*(0.82 + 0.36*vnoise(vP*0.7 + uSeed*5.0)), 0.85, 0.0);
      ao = (0.40 + 0.60*smoothstep(0.0, 3.6, -dw))*(0.72 + 0.28*smoothstep(0.0, 7.0, vP.y - w0.y));       // the plate shades its card
    }
    col = lit(m, N, ao); shaded = false;
    col *= 1.0 - 0.22*press; col += col*0.30*uState.y;
    if (dw <= 0.0) col += uLampC*uState.z*0.030;
  } else if (st > 4.5 && st < 5.5) {
    // ---- 5 the go key: a brass collar and an enamelled cap that goes down when pressed
    if (it < 0.0) {
      float u = clamp(t/fw, 0.0, 1.0);
      N = normalize(vec3(g*(1.0 - 2.0*u)*1.1, 1.0));
      m = brass(vP, 1.0 - abs(2.0*u - 1.0), smoothstep(0.6, 1.0, u)); ao = 1.0 - 0.5*smoothstep(0.55, 1.0, u);
      m.alb = mix(vec3(dot(m.alb, vec3(0.3, 0.5, 0.2))), m.alb, 0.72)*0.82; m.rough = min(1.0, m.rough + 0.10);
    } else {
      float sh = 1.0 - smoothstep(0.0, 5.5, it);
      N = normalize(vec3(g*sh*(0.95 - 1.5*press) + vec2(0.0, c.y/hs.y*0.20*(1.0 - press)), 1.0));        // the cap is a little domed
      m = bakelite(vP, vec3(0.34, 0.046, 0.038));
      ao = mix(0.50, 1.0, smoothstep(0.0, 2.6, it));
    }
    col = lit(m, N, ao); shaded = false;
    if (it >= 0.0) { col *= 1.0 - 0.25*press; col += col*0.35*uState.y; col += vec3(0.30, 0.026, 0.020)*(0.22 + 0.25*uState.y)*(0.6 + 0.4*smoothstep(0.0, 9.0, it)); }
  } else if (st < 4.5) {
    // ---- 4 a tag: a slip of slate in a thin brass edge
    float rim = 1.0 - smoothstep(1.3, 2.3, t);
    N = normalize(vec3(g*ob*0.8*(1.0 - 1.6*press), 1.0));
    float tl = clamp(0.5 - 0.55*g.y - 0.25*g.x, 0.0, 1.0);                    // its edge is lit from above
    m = Mat(mix(slate(vP)*0.9, vec3(0.42, 0.33, 0.19)*mix(0.35, 1.3, tl), rim*0.9), mix(0.62, 0.42, rim), rim);
    col = lit(m, N, 1.0); shaded = false; col *= 1.0 - 0.2*press; col += vec3(0.05, 0.035, 0.02)*uState.y*(1.0 - rim);
  } else {
    // ---- 10 the sign under her: a brass box with a glass that lights. Red while she listens, amber while she thinks, green while she speaks
    if (it < 0.0) { float u = clamp(t/fw, 0.0, 1.0); N = normalize(vec3(g*(1.0 - 2.0*u), 1.0)); m = brass(vP, 1.0 - abs(2.0*u - 1.0), 0.2); m.alb *= 0.8; }
    else {
      shaded = false;
      float lv = max(max(rec, alarm*flash), max(think*(0.55 + 0.45*sin(uTime*5.0)), talk));
      vec3 glass = vec3(0.050, 0.014, 0.010) + cueC*vec3(0.50, 0.42, 0.40)*lv*0.62;
      glass *= 0.75 + 0.25*smoothstep(0.0, 5.0, it); glass *= 0.9 + 0.2*vnoise(fp*0.9 + uSeed);
      col = glass + uSky*0.02*smoothstep(1.6, 0.2, it);
    }
  }
  if (shaded) col = lit(m, N, ao);
  if (uLamp.w > 0.5) col = jewel(col, vP - uLamp.xy, uLamp.z, uLampC, uState.z);
  o = vec4(col*cov*alpha, cov*alpha)*uState.w;
}`;

const SLATE = [0.112, 0.120, 0.127];
const face = (extra, color, more = {}) => ({ kind: "plate", color, extra, ...more });

export default {
  id: "footlights",
  name: "The Footlights",
  heroRect,
  face: [0.22, 0.27, 0.56, 0.44],          // her face inside her picture: what must stay in view and uncovered
  textures: {
    house: { src: "house.webp", phone: "house-phone.webp", size: HOUSE, mips: true },
    wall: { src: "wall.webp", phone: "wall-phone.webp", size: WALL, mips: true },
    parts: { src: "parts.webp", phone: "parts-phone.webp", mips: true },
    hero: { src: "hero.webp", phone: "hero-phone.webp", premul: true, mips: true },
    blaze: { src: "blaze.webp", phone: "blaze-phone.webp" },
    aux: { src: "aux.webp", phone: "aux-phone.webp" },
    inner: { src: "inner.webp" },
  },
  shaders: (GLSL) => ({
    fhouse: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + HOUSE_FS },
    fwall: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + WALL_FS },
    fdesk: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + DESK_FS },
    fbeam: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + BEAM_FS },
    fshade: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + SHADE_FS },
    fglow: { vs: GLSL.PLATE_VS, fs: GLSL.HEAD + GLSL.NOISE + GLOW_FS },
    panel: { vs: PANEL_VS(GLSL), fs: GLSL.HEAD + GLSL.NOISE + GLSL.LIGHTS + PANEL_FS },      // every piece of furniture here is drawn by this place
  }),
  ambient: [0.105, 0.088, 0.070],
  sky: [0.44, 0.38, 0.31],
  camera: { x: 26, y: 14, glass: 1 },
  grade: { exposure: 1.0, contrast: 1.05, saturation: 1.03, bloom: 0.85, vignette: 0.22, vignetteReach: 0.5, grain: 0.04, lift: [0.008, 0.006, 0.004], gain: [1.02, 0.99, 0.95] },
  /* fill.extra says which piece: 1 cue board, 2 the slate, 3 key (a label holder), 4 tag, 5 the go key, 6 the call board (the drawer),
     10 the sign under her. */
  skins: {
    reading: { radius: 4, frame: 11, bevel: 3.2, rivet: { pitch: 0, r: 2 }, fill: { kind: "dial", color: SLATE, extra: 1 }, shadow: { y: 7, blur: 18, a: 0.75 }, press: true },
    "reading-s": { radius: 3, frame: 6, bevel: 2.2, fill: { kind: "dial", color: SLATE, extra: 1 }, shadow: { y: 4, blur: 12, a: 0.75 }, press: true },
    window: { radius: 5, frame: 20, bevel: 4, rivet: { pitch: 0, r: 2.8 }, fill: face(2, SLATE), shadow: { y: 10, blur: 26, a: 0.78 } },
    "window-s": { radius: 4, frame: 11, bevel: 2.8, fill: face(2, SLATE), shadow: { y: 6, blur: 18, a: 0.78 } },
    drawer: { radius: 5, frame: 16, bevel: 3.6, rivet: { pitch: 0, r: 2.8 }, fill: face(6, [0.05, 0.115, 0.082]), shadow: { y: 14, blur: 40, a: 0.85 } },
    "drawer-s": { radius: 4, frame: 10, bevel: 2.6, fill: face(6, [0.05, 0.115, 0.082]), shadow: { y: 10, blur: 30, a: 0.85 } },
    key: { radius: 5, frame: 4.4, bevel: 2, fill: face(3, [0.085, 0.075, 0.068]), shadow: { y: 3, blur: 8, a: 0.8 }, press: true, lamp: { x: 11.5, r: 4, rh: 0.10, color: [1, 0.55, 0.16] } },
    chip: { radius: 3, frame: 0, bevel: 1.6, fill: face(4, SLATE), press: true },
    go: { radius: 6, frame: 4.4, bevel: 2, fill: face(5, [0.30, 0.030, 0.026]), shadow: { y: 3, blur: 9, a: 0.65 }, press: true },
    plate: { radius: 4, frame: 3.4, bevel: 1.6, fill: face(10, [0, 0, 0]), shadow: { y: 3, blur: 10, a: 0.7 } },
  },

  setup(core) {
    this.st = { phi: 0.6, dy: TRAVEL.mid, ball: -1, ...ROOM.idle, still: false };
    // dust in the beam of the limelight: it is only seen where the light is
    core.emitter({ kind: 2, max: 30, layer: "front", depth: 1.4, fadeIn: 0.3, fadeOut: 0.6, warm: 150,
      rate: () => 1.8,
      spawn(f) { const b = f.box && f.box("ember"); const x0 = b ? b.x : 0, w = b ? b.w : f.view.w * 0.5, h = b ? b.y + b.h : f.view.h * 0.6;
        return { x: x0 + f.random() * w, y: f.random() * h, vx: (f.random() - 0.5) * 6, vy: 1 + 3 * f.random(), life: 8 + 7 * f.random(), size: (0.9 + 2.2 * f.random() * f.random()) * f.k + 0.4, color: [1, 0.86, 0.62], a: 0.05 + 0.07 * f.random() }; } });
  },
  update(core, dt) {
    const s = this.st, p = core.phase, want = ROOM[p] || ROOM.idle;
    const ease = (k, tau) => { s[k] += (want[k] - s[k]) * Math.min(1, dt / tau); };
    ease("house", p === "listening" ? 0.7 : 0.5); ease("foots", 0.35); ease("spot", p === "error" ? 0.07 : 0.3); ease("reach", 0.45); ease("wall", 0.5); ease("work", p === "error" ? 0.12 : 0.4);
    ease("run", p === "error" ? 0.45 : p === "thinking" ? 0.9 : 1.6); ease("rec", 0.16); ease("think", 0.3); ease("talk", 0.25); ease("dark", p === "error" ? 0.1 : 0.4);
    // The counterweight travels up and down its rails, slowly, with a slower swing over it so that it is never long at
    // a stand. Everything else on the wall follows from where it is.
    if (!s.still) s.phi += (0.014 + 0.60 * s.run) * dt;
    s.dy = TRAVEL.mid + TRAVEL.a * Math.sin(s.phi) + TRAVEL.b * Math.sin(s.phi * 2.63 + 1.3);
    // thunder: when something fails, a ball goes down the run, faster on each board
    if (p === "error" && !s.still) s.ball = s.ball < 0 ? 0 : Math.min(RUN.length + 0.2, s.ball + dt * (1.25 + 0.30 * s.ball));
    else if (p !== "error") s.ball = -1;
  },

  lights(f) {
    const s = this.st, box = f.box("ember"), hv = houseView(f);
    const r = box ? heroRect(box, f.view.shape) : [0, 0, f.view.w * 0.4, f.view.h];
    const voice = f.ch.voice, footY = hv ? hv.y + SHELLS_Y * hv.s : f.view.h * 0.6;
    return [
      { x: r[0] + r[2] * 0.2, y: r[1] - r[3] * 0.35, z: r[2] * 0.8, reach: r[3] * 2.2, color: [1, 0.93, 0.78], power: 0.25 + 1.0 * s.spot },                    // the limelight
      { x: r[0] + r[2] * 0.5, y: footY, z: r[2] * 0.3, reach: r[2] * 1.5, color: [1, 0.66, 0.30], power: 0.9 * s.foots * (1 + 0.5 * voice) },                    // the footlights
      { x: f.view.w * 0.5, y: -f.view.h * 0.4, z: 600, reach: f.view.w * 1.4, color: [0.55, 0.72, 1.0], power: 0.85 * s.work },                                   // the working light
      { x: Math.floor(clamp(s.think) * 255) + Math.min(0.99, s.talk), y: clamp(0.36 + 0.5 * s.wall + 0.25 * s.work, 0, 1.2), z: 8 + s.rec, reach: 1 + f.ch.alarm, color: [0, 0, 0], power: 0 },      // not a light: the state of the theatre, for the furniture
    ];
  },

  build(f) {
    const s = this.st, box = f.box("ember"), hv = houseView(f), wv = wallView(f); s.still = f.reduced;
    const W = f.view.w, H = f.view.h, voice = f.ch.voice, heat = Math.max(0, f.ch.heat);
    const r = box ? heroRect(box, f.view.shape) : [0, 0, W * 0.4, H];
    const head = at(r, BROW), chin = at(r, MOUTH), edge = hv ? hv.edge : 1e5;
    // the house
    const far = f.shift(0.32);
    const footY = hv ? hv.y + SHELLS_Y * hv.s : H * 0.6;
    const house = f.custom("fhouse", { tex: { uTex: "house" }, u: { uMap: hv ? [hv.x + far[0], hv.y + far[1], hv.s, edge] : [1e6, 0, 1, 1e5],      // no view of the house: dark
     
      uRoom: [s.house, s.foots, s.work, s.spot], uVoice: [voice, f.ch.alarm, 0, 0], uSpot: [r[0] + r[2] * 0.5, footY + r[3] * 0.10, r[2] * 0.62, 0] } });
    house.blend = "none"; house.clear = [0, 0, 0, 0];
    const side = f.view.shape === "wide" || f.view.shape === "square", bl = clamp(0.36 + 0.5 * s.wall + 0.25 * s.work, 0, 1.2);
    if (box) {
    // the beam of the limelight
    const from = [r[0] - r[2] * 0.55, r[1] - r[3] * 0.62];
    f.custom("fbeam", { blend: "add", u: { uFrom: [from[0], from[1], r[2] * 0.07, 0], uTo: [head[0], head[1] + r[3] * 0.10, r[2] * 0.42 * s.reach, s.spot * (0.9 + 0.1 * Math.sin(f.t * 1.7))], uColor: [1, 0.93, 0.76, 1] } });
    // Ember
    f.hero({ rect: r, size: HERO, tex: "hero", blaze: "blaze", aux: "aux", innerTex: "inner", depth: 0.30, distance: 2.6, pivot: [0.5, 0.42, 0.35], turn: 0.9,
      regions: [[NOSE[0], NOSE[1] - 0.02, 0.22, 0.14], [MOUTH[0], MOUTH[1], 0.19, 0.08], [EYE_L[0], EYE_L[1], 0.078, 0.058], [EYE_R[0], EYE_R[1], 0.078, 0.058]],
      inner: [0.3368, 0.5565, 0.3311, 0.1798], jaw: { y: 0.4987, depth: 0.17, rest: 0, open: 0.11 },
      hot: [1, 0.62, 0.26], cool: [0.5, 0.56, 0.66], coolDir: [0.55 - f.cam.x * 0.4, -0.45, 0.7, 0.25 + 0.5 * s.work] });
    // the footlights on her, from below
    const gw = r[2] * 0.62;
    f.custom("fglow", { rect: [chin[0] - gw, chin[1] - gw * 0.30, gw * 2, gw * 1.25], blend: "add", u: { uColor: [1, 0.60, 0.26, 0.20 * s.foots * (1 + 0.8 * voice) + 0.10 * heat] } });
    // what the limelight does not reach
    f.custom("fshade", { u: { uAt: [head[0], head[1] + r[3] * 0.16, r[2] * 0.50 * s.reach, r[3] * 0.44 * s.reach], uShade: [s.dark, 0.5 * s.work, 1 + 2 * s.work, edge] } });
    }
    // the prompt desk she stands behind
    const desk = f.box("desk"), sill = f.box("sill");
    if (desk && desk.w > 8 && desk.h > 8) f.custom("fdesk", { rect: [desk.x, desk.y, desk.w, desk.h], tex: { uTex: "wall" }, u: { uBox: [desk.w, desk.h, 0, side ? 1.8 : 1.5], uRoom: [bl, s.work, s.foots * (1 + 0.5 * voice), 0] } });
    // the fly wall
    if (wv) {
      const near = f.shift(0.7), dy = s.dy, turn = dy / SHEAVE.groove, g = dy / TRAVEL.rho;
      let ball = [0, 0, 0, 0];
      if (s.ball >= 0 && s.ball < RUN.length) {
        const i = Math.floor(s.ball), u = s.ball - i, e = u * u * (3 - 2 * u) * 0.35 + u * u * 0.65, [a, b] = RUN[i];
        const x = a[0] + (b[0] - a[0]) * e, y = a[1] + (b[1] - a[1]) * e, len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        ball = [x, y, Math.min(1, u * 9, (1 - u) * 9), (i % 2 ? -1 : 1) * e * len / 31 + i * 2.1];
      } else if (s.ball >= RUN.length) ball = [RUN[6][1][0], RUN[6][1][1], 1, 5.2];
      f.custom("fwall", { rect: [wv.rect[0] + near[0], wv.rect[1] + near[1], wv.rect[2], wv.rect[3]], tex: { uTex: "wall", uParts: "parts" },
        u: { uPost: [wv.post, 0, 0, 0], uPersp: [wv.persp[0], wv.persp[1], 0, 0], uUV: wv.uv, uTurn: [turn, -turn, -turn, f.reduced ? 1 : 0], uGear: [g, -g * GEAR[3] / PINION[3] + 0.105, g * GEAR[3] / THIRD[3] + 0.20, 0], uBay: [dy, 0, 0, 0],
          uRoom: [s.wall, s.work, f.ch.alarm, s.spot * s.talk], uBall: ball } });
    }
    if (sill && sill.w > 8 && sill.h > 8) f.custom("fdesk", { rect: [sill.x, sill.y, sill.w, sill.h], tex: { uTex: "wall" }, u: { uBox: [sill.w, sill.h, 1, sill.h / 31], uRoom: [bl, s.work, s.foots, 0] } });
  },
};
