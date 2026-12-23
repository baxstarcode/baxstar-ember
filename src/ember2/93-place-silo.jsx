/* ============ place 11: The Silo ============
   Launch control, sixty feet down, some time in the Cold War. The round scope in the middle is the talk control;
   its tube says what the wire is doing. Two officers answer, each on his own monitor under the rail of readings,
   and the one spoken to comes forward: his monitor grows down and inward, over the machine, never over the text
   window, the readings or a drawer. The readings hang as a rail along the top, either side of the blast door; the
   text window is the terminal in the foot of the console, the status board and the ten keys stand left of it, and
   the drive bay is in the right corner, where a hand slides a disk in when a turn goes to work.

   The whole page has a ceiling on its weight (the browser check: 1190 KB to read) and this place came after it was
   set, so the stylesheet is written close. S, W, Q, T and L stand for the place and its four shapes, D for a
   computer (wide or square), P for a phone; the notes are out here, where the build drops them.
   --hang  the height of the rail of readings
   --uh    the scope unit's height: 86% of its box at most (78% in a squarer window, 74% on a phone). The ring of the
           tube, which is the talk control, is .852 of that, and the unit's foot runs .03 below the box. These repeat
           heroRect() in assets/ember/stage/places/silo/scene.mjs; the frame widths repeat its skins.
   --fh    the height of the scope's box, worked out from the window; --uw the unit's height from that
   --cam   a monitor at rest; its picture is 4:3 inside a frame of --cf, with the camera's tag (26 px) under it
   --big   a monitor that has come forward: 2.2 times at most, clear of the tube's ring (--st: how far the scope
           steps aside for it in a squarer window) and ending above the text window
   --rs, --ry  the still picture of the capsule, laid where the engine will draw it (roomMap() in the scene)
   The officers' pictures are film loops cut by scripts/stage/loops_silo.sh: invented men, no sound, no lip sync. */
E2_CSS_PLACES.push((() => {
  const S = '.e2-stage[data-place="silo"]', W = `${S}[data-shape="wide"]`, Q = `${S}[data-shape="square"]`, T = `${S}[data-shape="tall"]`, L = `${S}[data-shape="low"]`;
  const D = `${S}:is([data-shape="wide"],[data-shape="square"])`, P = `${S}:is([data-shape="tall"],[data-shape="low"])`, BOX = ".e2-ember-box", ON = '[data-fwd="true"]', OFF = `${S}:not([data-live])`;
  return `
html[data-e2="silo"] {--e-body:"Barlow",system-ui,sans-serif;--e-disp:"Barlow Condensed","Arial Narrow",sans-serif;--e-num:"Overpass Mono","Courier New",monospace;--e-bg:#040705;--e-ink:#dcf7e2;--e-soft:#a5c9b0;--e-head:#ffc266;--e-line:#2f4a3a;--e-rule:#1c2f24;--e-hot:#ff5a3c;--e-hot-ink:#1c0703;--e-hot-text:#ff9580;--e-focus:#ffd27a;--e-card:#0a130e;--e-card-solid:#0a130e;--e-sheet:#0a130e;--e-edge:1px solid #48655a;--e-r:6px;--e-br:4px;--e-ir:4px;--e-cr:4px;--e-key:#122019;--e-key-edge:1px solid #456152;--e-in:#030705;--e-in-edge:1px solid #3f5c4b;--e-ph:#9dbba8;--e-off:#17251e;--e-ok:#5fe08a;--e-ok-ink:#03150a;--e-ok-text:#8ff0ad;--e-warn:#ffb648;--e-bad:#ff5a48;--e-slot:#020403;--e-cap:linear-gradient(#cfd8cf,#7c8a80 48%,#4a564e 52%,#aab6ac);--e-cap-line:#10181b;--e-mine:transparent;--e-mine-ink:#ffc266;--e-alert:#7c1f10;--e-alert-ink:#ffe9dc;--e-toast:#dcf7e2;--e-toast-ink:#06140c;--still:url(assets/ember/stage/places/silo/still.webp);--stage-window-frame:18px;--stage-window-s-frame:10px;--stage-reading-frame:11px;--stage-reading-s-frame:6px;--stage-drawer-frame:15px;--stage-drawer-s-frame:9px;--s-plate:linear-gradient(#060d09f5,#030705f7);--s-brass:#73897a;--s-brass-hi:#a9bfae;--s-brass-lo:#222e26;--s-odo:#ffb648;--s-wheel:linear-gradient(#030504,#101b14 50%,#030504);--s-wheel-edge:#30463a;--ph:#a9ffc4}
${S} :is(.e2-post,.e2-bezel,.e2-dial){display:none}
${S} ${BOX}>*{--uh:min(100cqh*var(--k,.86),100cqw/2.1704)}
${P} ${BOX}>*{--uh:calc(100cqh*var(--k,.8))}
${S} .e2-orb.e2-ember{width:calc(var(--uh)*.852);height:calc(var(--uh)*.852);left:calc(50% - var(--uh)*.426);bottom:calc(var(--uh)*.04185);border-radius:50%}
${S} .e2-hero-still{inset:auto;max-width:none;width:calc(var(--uh)*2.1704);height:var(--uh);left:calc(50% - var(--uh)*1.0844);top:calc(50% - var(--uh)*.50215)}
${S} .e2-ember-say{left:calc(50% - var(--uh)*.21);width:calc(var(--uh)*.42);max-width:none;bottom:calc(var(--uh)*.2);margin:0;padding:0;background:none;box-shadow:none;text-align:center;white-space:normal;font:600 13px/1.2 var(--e-num);letter-spacing:.06em;color:var(--ph);text-shadow:0 0 8px #6effa099}
${S}[data-phase="error"] .e2-ember-say{color:#ffc9bd}
.silo-phrase{position:absolute;left:calc(50% - var(--uh)*.158);width:calc(var(--uh)*.316);bottom:calc(var(--uh)*.352);height:calc(var(--uh)*.235);margin:0;display:flex;flex-direction:column;justify-content:center;overflow:hidden;font:500 13px/1.3 var(--e-num);color:var(--ph);text-align:center}
${S} .e2-still{background-size:calc(var(--rs)*1880) auto;background-position:50% calc(var(--ry) - var(--rs)*85.8)}
${S} .e2-read-top{font-size:13px;letter-spacing:.1em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
${S} .e2-read strong{font-family:var(--e-disp);letter-spacing:.02em;color:var(--ph)}
${S} .e2-read.r-now strong{color:var(--e-ink)}
${S} :is(.e2-thread,.e2-box,.e2-try p){font-family:var(--e-num)}
${S} .e2-asked{align-self:flex-start;max-width:100%;text-align:left}
${S} .e2-asked p{padding:0}
${S} .e2-asked p::before{content:"> "}
${S} :is(.e2-thread .e2-chip,.e2-box){background:#060d09;border:1px solid #4e6c5b;border-radius:3px}
${S} .e2-box:focus{border-color:var(--ph);box-shadow:0 0 0 2px #6effa080}
${S} :is(.e2-drawer-body,.e2-thread){scrollbar-color:#456152 transparent}
${S} :is(.e2-key,.e2-hello,.e2-drawer-head h2){font-family:var(--e-disp);letter-spacing:.06em;text-transform:uppercase}
${OFF} :is(.e2-key,.e2-pin,.silo-cam,.silo-board){background:#0d1711;box-shadow:0 0 0 2px #73897a}
${OFF} .e2-send{background:#8a2015;box-shadow:0 0 0 2px #1c0703}
${OFF} .e2-console{background:#62786a;box-shadow:none}
${OFF} .silo-bay{background:url(assets/ember/stage/places/silo/drive.webp) 50% 0/cover}
.silo-cam{position:absolute;--cf:12px;--w:var(--cam);width:var(--w);height:calc(var(--w)*.75 + var(--cf)*.5 + 26px);padding:var(--cf);border:0;background:none;color:var(--e-ink);cursor:pointer;transition:.5s cubic-bezier(.25,.85,.3,1);transition-property:width,height,opacity}
.silo-tube{position:relative;display:block;aspect-ratio:4/3;overflow:hidden;border-radius:7%/9%;background:#050806 50%/cover}
.silo-tube video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.silo-tube::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(#0004 0 1px,#0000 1px 3px),radial-gradient(125% 125% at 50% 45%,#0000 52%,#0009)}
.silo-cam:not([data-fwd="false"]) .silo-tube{box-shadow:0 0 0 1.5px #a9ffc4bf,0 0 22px #6effa066}
.silo-tag{display:flex;gap:7px;height:26px;padding:7px 3px 0;font:600 13px/1 var(--e-disp);letter-spacing:.08em;text-transform:uppercase;white-space:nowrap;overflow:hidden}
.silo-tag b{color:var(--e-head)}
.silo-tag time{margin-left:auto}
.silo-board{position:absolute;display:grid;grid-template:auto 1fr/repeat(5,1fr);gap:5px 6px;padding:15px 16px;cursor:default}
.silo-board :is(b,small){grid-column:1/3;font:600 13px/1 var(--e-disp);letter-spacing:.16em;text-transform:uppercase;color:var(--e-head);white-space:nowrap}
.silo-board small{grid-column:3/-1;justify-self:end;letter-spacing:.05em;color:var(--e-soft)}
.silo-board i{display:grid;place-items:center;border-radius:3px;font:700 26px/1 var(--e-num);color:#b9bdb6;background:#070b09;box-shadow:inset 0 0 0 1px #24332a}
.silo-board i:nth-of-type(1){color:#5b93d0}
.silo-board i:nth-of-type(2){color:#57b872}
.silo-board i:nth-of-type(4){color:#e0685c}
.silo-board i[data-on]{color:#191303;background:#ffd23f;box-shadow:0 0 16px #ffd23f80;animation:silo-blink 2.2s steps(1) infinite}
@keyframes silo-blink{63%{color:#ffd23f;background:#070b09;box-shadow:none}}
.silo-bay{position:absolute;pointer-events:none}
.silo-bay>i{position:absolute;inset:0 -24px -24px 0}
${D}{--hang:clamp(92px,10.4cqh,104px);--fh:calc(100cqh - var(--dock,0px) - var(--hold) - var(--hang) - 38px);--uw:min(var(--fh)*var(--k,.86),(100cqw - 28px)/2.1704);--big:max(var(--cam),min(var(--cam)*2.2,50cqw + var(--st,0px) - 28px - var(--uw)*.426,(var(--fh) - 38px)*1.333))}
${D}[data-drawer="open"]{--win-h:var(--rest);--hold:var(--rest)}
${D}[data-drawer="open"][data-talking="true"]{--win-h:max(var(--rest),350px);--hold:max(var(--rest),350px)}
${D} ${BOX}{left:14px;width:calc(100% - 28px);top:calc(var(--hang) + 20px);bottom:calc(var(--dock,0px) + var(--hold) + 18px)}
${D} .e2-console{height:calc(var(--dock,0px) + var(--rest) + 64px)}
${D} .e2-col{top:14px;flex-direction:row;gap:10px;height:var(--hang)}
${D} .e2-read{flex:1 1 0;min-height:0;padding:15px 20px;gap:1px}
${D} .e2-read :is(strong,small){-webkit-line-clamp:1}
${D} .e2-read strong{font-size:clamp(16px,1.08cqw,19px)}
${D} .e2-col .e2-read .e2-odo{font-size:18px;vertical-align:-4px}
${D} .e2-col .e2-read .e2-odo i{padding:3px 2px 2px}
${D} .e2-drawer{top:calc(var(--hang) + 26px)}
${D} .silo-cam{top:calc(var(--hang) + 22px)}
${D} .silo-cam.l{left:14px}
${D} .silo-cam.r{right:14px}
${D} .silo-cam${ON}{--w:var(--big)}
${W}{--rest:clamp(228px,27cqh,300px);--win-w:min(940px,54cqw);--side:calc(50cqw - var(--win-w)/2 - 24px);--cam:clamp(196px,13cqw,236px);--rw:calc(25cqw - clamp(65px,4.5cqw,82px) - 12px);--bh:clamp(84px,9.6cqh,100px);--key-h:calc(var(--rest)/2 - var(--bh)/2 - 8px);--rs:max(100cqw/2100,100cqh/1175);--ry:7.3cqh}
${W}[data-tall="true"]{--win-h:calc(100% - var(--hang) - 40px)}
${W} .e2-col.l{width:calc(var(--rw)*2 + 10px)}
${W} .e2-col.r{width:var(--rw)}
${W} .r-step{position:absolute;top:0;height:100%;width:var(--rw);left:calc(100cqw - var(--rw)*2 - 38px)}
${W} .e2-chest{left:14px;right:auto;width:var(--side);height:var(--key-h);grid-template:none/repeat(5,1fr)}
${W} .e2-chest.a{bottom:calc(var(--key-h) + 22px)}
${W} .e2-key{align-items:flex-end;justify-content:center;padding:0 2px 10px;font-size:clamp(13px,.86cqw,15px)}
${W} .e2-key .full{display:none}
${W} .e2-key .short{display:inline}
${W} .silo-board{left:14px;width:var(--side);height:var(--bh);bottom:calc(var(--key-h)*2 + 30px)}
${W} .silo-bay{left:calc(50% + var(--win-w)/2 + 10px);right:0;top:calc(100% - var(--rest) - 14px);bottom:0}
@container (max-width:1560px){${W} :is(.e2-hint,.silo-board small){display:none}}
${Q}{--k:.78;--st:65px;--bw:clamp(230px,27cqw,300px);--win-w:calc(100cqw - var(--bw) - 24px);--cam:clamp(150px,18cqw,190px);--rs:max(100cqw/1700,100cqh/1650);--ry:calc(var(--hang) + 36px)}
${Q}[data-tall="true"]{--win-h:calc(100% - var(--dock) - var(--hang) - 40px)}
${Q} .e2-col.l{width:calc(75cqw - 26px)}
${Q} .e2-col.r{width:calc(25cqw - 12px)}
${Q}:has(.silo-cam.l${ON}) ${BOX}{left:144px;width:calc(100% - 158px)}
${Q}:has(.silo-cam.r${ON}) ${BOX}{width:calc(100% - 158px)}
${Q}[data-drawer="open"] ${BOX}{width:calc(100% - var(--dw) - 38px)}
${Q} .e2-win{left:14px}
${Q} .e2-chest{width:calc(var(--win-w)/2 - 3px)}
${Q} .e2-chest.b{right:auto;left:calc(var(--win-w)/2 + 17px)}
${Q} .e2-key{padding:0 2px 0 22px}
${Q} .e2-drawer{bottom:calc(var(--dock) + var(--hold) + 28px)}
${Q} .silo-bay{right:0;bottom:0;width:var(--bw);height:calc(var(--bw)*.8642)}
${Q} .silo-board{right:14px;width:calc(var(--bw) - 16px);top:calc(100% - var(--dock) - var(--rest) - 14px);height:calc(var(--dock) + var(--rest) + 4px - var(--bw)*.8642)}
${Q} .silo-cam{--cf:10px}
${Q} :is(.silo-tag b,.silo-board small){display:none}
${T}{--k:.74;--ember-h:44%;--cam:clamp(104px,30cqw,128px);--bw:clamp(118px,34cqw,140px);--rs:max(100cqw/1080,100cqh/2350);--ry:58px}
${T}:is([data-chat="true"],[data-talking="true"]){--ember-h:32%}
${T}[data-tall="true"]{--ember-h:20%}
${T}[data-kb="true"][data-kb]{--ember-h:22%}
${S}[data-kb="true"] :is(.silo-cam,.silo-bay,.silo-board),${L} :is(.silo-bay,.silo-board){display:none}
${P} .e2-ember-say{left:calc(50% - var(--uh)*.25);width:calc(var(--uh)*.5);bottom:calc(var(--uh)*.23);font-family:var(--e-disp)}
${P} :is(.silo-phrase,.silo-tag b,.silo-tag time,.e2-below){display:none}
${P} .silo-cam{--cf:7px;left:8px;top:calc(var(--top,0px) + 8px)}
${P} .silo-tag{justify-content:center}
${P} .e2-read small{font-size:13px}
${P} .e2-key{font-size:13.5px}
${T} .silo-bay{right:0;top:var(--top);width:var(--bw);height:calc(var(--bw)*.8642)}
${T} .silo-bay>i{inset:-12px -12px 0 0}
${T} .silo-board{left:calc(var(--cam) + 14px);right:calc(var(--bw) + 6px);top:calc(var(--top) + 6px);height:34px;padding:6px;gap:3px;grid-template-rows:1fr}
${T} .silo-board :is(b,small){display:none}
${T} .silo-board i{font-size:14px}
${L}{--cam:104px}
`;
})());

const E2_SILO = `${E2_STAGE_BASE}places/silo/`;
/* What a turn is about, for the label of the disk that goes in. A lookup has a kind; the rest is "misc". */
function e2SiloErrand(q) {
  if (WEATHER_Q.test(q)) return "weather";
  if (WEB_REQUEST.test(q)) return "web";
  return { calendar: "schedule", email: "mail", "calls and texts": "calls", files: "files", messages: "today" }[liveDataNeed(q)] || "misc";
}
/* What only this place has on the page: the two monitors, the status board, the drive bay and the words on the tube.
   A monitor is a man on camera. What he is doing (work, look, talk) picks the film loop; its still stands behind the
   film and the working still behind that, so the tube is never empty. data-fwd: false, true (grown) or "lit" (where
   it may not grow). The browser check takes its pictures at once, so there a window does not take half a second to grow. */
function E2SiloParts({ host, shape, small, phase, drawer, tall }) {
  const crew = useE2(e2CrewStore), v = host.voice, clips = useRef({}), last = useRef(0), [, redraw] = useState(0);
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches, active = phase !== "idle" && phase !== "error", stage = () => window.__emberStage;
  // who has the floor: while he is still speaking, whoever his words so far would go to
  const who = (phase === "listening" && v.draft && e2CrewFor(v.draft)?.id) || crew.who, lead = active && who;
  // his window grows, unless nothing may move, or the big window or (in a squarer window) a drawer needs the room: then it only lights up
  const grow = !still && !tall && !(drawer && shape === "square");
  const loop = (id) => (lead === id ? (phase === "speaking" ? "talk" : phase === "thinking" ? "work" : "look") : "work");
  /* The six loops, each fetched whole and kept as a blob, so they play at once and offline. Asked for only once the
     scene is up and while nobody is in the middle of a turn; given back when the place is left. */
  useEffect(() => {
    if (still) return undefined;
    let dead = false; const d = document.querySelector(".e2-stage").dataset;
    (async () => {
      for (const n of ["cmd-work", "dep-work", "cmd-look", "dep-look", "cmd-talk", "dep-talk"]) {
        while (!dead && !((d.live != null || d.stage === "none") && d.phase === "idle" && !d.turn)) await new Promise((r) => setTimeout(r, 500));
        const res = dead ? null : await fetch(`${E2_SILO}${n}.mp4`).catch(() => null);
        if (!res?.ok) return;
        const url = URL.createObjectURL(await res.blob());
        if (dead) { URL.revokeObjectURL(url); return; }
        clips.current[E2_SILO + n] = url; redraw((x) => x + 1);
      }
    })();
    const seen = () => redraw((x) => x + 1);
    document.addEventListener("visibilitychange", seen);
    return () => { dead = true; document.removeEventListener("visibilitychange", seen); Object.values(clips.current).forEach((u) => URL.revokeObjectURL(u)); clips.current = {}; };
  }, []);
  // the place is told who has the floor, and whether a window has come forward (its light falls on the console)
  useEffect(() => { stage()?.signal("crew", who); stage()?.signal("forward", lead && grow ? 1 : 0); });
  /* The disk. A lookup always gets one, at once; any other turn only when it has thought for most of a second;
     never a second one within a few seconds. When the answer is whole the drive lets the disk out again. */
  const thinking = phase === "thinking";
  useEffect(() => {
    if (!thinking) return undefined;
    const kind = e2SiloErrand((v.conversation && v.draft) || [...host.chatMsgs].reverse().find((m) => m.role === "user")?.content || v.draft || "");
    const id = setTimeout(() => { if (Date.now() - last.current > 4000) { last.current = Date.now(); stage()?.signal("disk", kind); } }, kind === "misc" && !window.__EMBER_STAGE_TEST ? 700 : 0);
    return () => clearTimeout(id);
  }, [thinking]);
  useEffect(() => { if (!active || phase === "open") stage()?.signal("done", 1); }, [phase]);
  // While a window grows the stage reads the page every frame, so the steel goes with the picture.
  useEffect(() => {
    if (still || window.__EMBER_STAGE_TEST) return undefined;
    let raf = 0; const t0 = performance.now(), step = () => { stage()?.relayout(); if (performance.now() - t0 < 720) raf = requestAnimationFrame(step); };
    step(); return () => cancelAnimationFrame(raf);
  }, [lead, grow, shape, Boolean(drawer)]);
  // A tap on a man: the next words are his. If nobody is talking, or he is the one talking, it does what the scope does.
  const call = (id) => { const same = lead === id; e2CrewCall(id); if (!active || same) v.mouth(); };
  const z = host.now.toISOString(), show = still || host.room || document.hidden ? {} : clips.current;
  // what is being said goes on the tube, inside the scope's own box (the browser check has no voice: it may put words there itself)
  const said = phase === "speaking" && !tall && (v.phrase || (window.__EMBER_STAGE_TEST && window.__emberSaid)), box = document.querySelector(".e2-ember-box");
  // under: the drawer (on the right) or the big window covers this monitor, so it steps out of sight and its film stops
  const cam = (id, side, under) => {
    const man = E2_CREW[id], f = `${E2_SILO}${id === "deputy" ? "dep" : "cmd"}-`, it = loop(id), on = lead === id && !under && (grow || "lit"), clip = !under && show[f + it];
    return <button key={side} type="button" className={`silo-cam ${side}`} data-fwd={on} data-under={under ? "" : undefined} data-stage-part={small ? "monitor-s" : "monitor"} data-stage-id={`cam-${side}`} style={window.__EMBER_STAGE_TEST ? { transition: "none" } : undefined} aria-label={`Talk to ${man.title.toLowerCase()}`} aria-pressed={on !== false} onClick={() => call(id)}>
      <span className="silo-tube" style={{ backgroundImage: `url(${f}${it}.jpg),url(${f}work.jpg)` }}>{clip && <video key={it} src={clip} autoPlay muted playsInline loop aria-hidden="true" />}</span>
      <span className="silo-tag" aria-hidden="true"><b>{side === "r" ? "Cam 2" : "Cam 1"}</b>{man.label}<time>{z.slice(11, 13)}{z.slice(14, 16)}Z</time></span>
    </button>;
  };
  return <>
    {said && box && ReactDOM.createPortal(<p className="silo-phrase" aria-hidden="true">{said}</p>, box)}
    {small ? cam(lead || crew.who, "one") : <>{cam(drawer && lead === "deputy" ? "deputy" : "commander", "l", tall && shape === "square")}{cam("deputy", "r", Boolean(drawer))}</>}
    <div className="silo-board" data-stage-part={small ? "board-s" : "board"} data-stage-id="defcon" role="img" aria-label="Defense condition 3"><b>Defcon</b><small>Days since last end of the world: 0</small>{[5, 4, 3, 2, 1].map((n) => <i key={n} data-on={n === 3 ? "" : undefined}>{n}</i>)}</div>
    <i className="silo-bay" data-stage-box="bay" aria-hidden="true"><i data-stage-part={small ? "bay-s" : "bay"} data-stage-id="bay" /></i>
  </>;
}
E2_PLACE_PARTS.silo = E2SiloParts;
