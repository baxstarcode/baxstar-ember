/* ============ place 11: The Silo ============
   Launch control, sixty feet down, some time in the Cold War. The round scope in the middle is the talk control;
   its tube says what the wire is doing. Two officers answer, each on his own monitor under the rail of readings,
   and the one spoken to comes forward: his monitor grows down and inward, over the machine, never over the text
   window, the readings or a drawer. The readings hang as a rail along the top, either side of the blast door; the
   text window is the terminal in the foot of the console, the status board and the ten keys stand left of it, and
   the drive bay is in the right corner, where a hand slides a disk in when a turn goes to work.

   The page has a ceiling on its weight (the browser check: 1190 KB to read) and this place came after it was all
   but reached. So only what the first picture needs is here: the colour tokens and where the still of the capsule
   lies (the same sums as roomMap() in the scene). Everything else about how the place looks is its own stylesheet,
   assets/ember/stage/places/silo/place.css, which E2SiloParts asks for when the place is on; the service worker
   keeps it like the place's other files. Until it is in, the furniture stays out of sight for a moment (a third of
   a second at most, then the plain layout shows), so nothing is seen jumping into place. */
E2_CSS_PLACES.push(`
html[data-e2="silo"] { --e-body:"Barlow",system-ui,sans-serif; --e-disp:"Barlow Condensed","Arial Narrow",sans-serif; --e-num:"Overpass Mono","Courier New",monospace; --e-hs:19px;
  --e-bg:#040705; --e-ink:#dcf7e2; --e-soft:#a5c9b0; --e-head:#ffc266; --e-line:#2f4a3a; --e-rule:#1c2f24; --e-hot:#ff5a3c; --e-hot-ink:#1c0703; --e-hot-text:#ff9580; --e-focus:#ffd27a;
  --e-card:#0a130e; --e-card-solid:#0a130e; --e-sheet:#0a130e; --e-edge:1px solid #48655a; --e-r:6px; --e-br:4px; --e-ir:4px; --e-cr:4px; --e-pad:14px;
  --e-key:#122019; --e-key-edge:1px solid #456152; --e-in:#030705; --e-in-edge:1px solid #3f5c4b; --e-ph:#9dbba8; --e-off:#17251e; --e-ok:#5fe08a; --e-ok-ink:#03150a; --e-ok-text:#8ff0ad; --e-warn:#ffb648; --e-bad:#ff5a48; --e-slot:#020403;
  --e-cap:linear-gradient(#cfd8cf,#7c8a80 48%,#4a564e 52%,#aab6ac); --e-cap-line:#10181b; --e-mine:transparent; --e-mine-ink:#ffc266; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#dcf7e2; --e-toast-ink:#06140c;
  --still:url(assets/ember/stage/places/silo/still.webp);
  --stage-window-frame:18px; --stage-window-s-frame:10px; --stage-reading-frame:11px; --stage-reading-s-frame:6px; --stage-drawer-frame:15px; --stage-drawer-s-frame:9px;
  --s-plate:linear-gradient(rgba(6,13,9,.96),rgba(3,7,5,.97)); --s-brass:#73897a; --s-brass-hi:#a9bfae; --s-brass-lo:#222e26; --s-odo:#ffb648; --s-wheel:linear-gradient(#030504,#101b14 50%,#030504); --s-wheel-edge:#30463a; --ph:#a9ffc4; }
.e2-stage[data-place="silo"]:has(.silo-wait) .e2-glass { visibility:hidden; }
.e2-stage[data-place="silo"] .e2-still { --rs:max(100cqw / 2100,100cqh / 1175); --ry:7.3cqh; background-size:calc(var(--rs) * 1880) auto; background-position:50% calc(var(--ry) - var(--rs) * 85.8); }
.e2-stage[data-place="silo"][data-shape="square"] .e2-still { --rs:max(100cqw / 1700,100cqh / 1650); --ry:calc(clamp(92px,10.4cqh,104px) + 36px); }
.e2-stage[data-place="silo"][data-shape="tall"] .e2-still { --rs:max(100cqw / 1080,100cqh / 2350); --ry:58px; }
`);

const E2_SILO = `${E2_STAGE_BASE}places/silo/`;
/* What a turn is about, for the label of the disk that goes in. A lookup has a kind; the rest is "misc". */
function e2SiloErrand(q) {
  if (WEATHER_Q.test(q)) return "weather";
  if (WEB_REQUEST.test(q)) return "web";
  return { calendar: "schedule", email: "mail", "calls and texts": "calls", files: "files", messages: "today" }[liveDataNeed(q)] || "misc";
}
/* A film is never shown as a film: a video laid over the stage's canvas took Chrome on his Mac from 120 frames a second
   to 20 (measured there, 2026-12-23). So it plays unseen, and its picture is copied to a small canvas as often as it has frames. */
function E2SiloFilm({ src }) {
  const film = useRef(null), glass = useRef(null);
  useEffect(() => {
    const v = film.current, pen = glass.current.getContext("2d"), id = setInterval(() => { if (v.readyState > 1) pen.drawImage(v, 0, 0, 400, 300); }, 83);
    const go = v.play(); if (go) go.catch(() => {});
    return () => clearInterval(id);
  }, []);
  return <><video ref={film} src={src} autoPlay muted playsInline loop aria-hidden="true" /><canvas ref={glass} width="400" height="300" /></>;
}
/* A man whose lips follow his words: lips.mjs draws him, from the sound of the clip itself. */
function E2SiloFace({ face, id }) { const glass = useRef(null); useEffect(() => face.show(id, glass.current), []); return <canvas ref={glass} />; }
/* What only this place has on the page: the two monitors, the status board, the drive bay and the words on the tube.
   A monitor is a man on camera. What he is doing (work, look, talk) picks the film loop; its still stands behind the
   film and the working still behind that, so the tube is never empty. data-fwd: false, true (grown) or "lit" (where
   it may not grow). The browser check takes its pictures at once, so there a window does not take half a second to grow. */
function E2SiloParts({ host, shape, small, phase, drawer, tall }) {
  const crew = useE2(e2CrewStore), v = host.voice, clips = useRef({}), face = useRef(null), last = useRef(0), [, redraw] = useState(0), [css, setCss] = useState(0);
  const still = matchMedia("(prefers-reduced-motion:reduce)").matches, active = phase !== "idle" && phase !== "error";
  const tell = (kind, value) => { if (window.__emberStage) window.__emberStage.signal(kind, value); };
  // who has the floor: while he is still speaking, whoever his words so far would go to
  const heard = phase === "listening" && v.draft && e2CrewFor(v.draft), who = heard ? heard.id : crew.who, lead = active && who;
  // his window grows, unless nothing may move, or the big window or (in a squarer window) a drawer needs the room: then it only lights up
  const grow = !still && !tall && !(drawer && shape === "square");
  // the man with the floor listens, works or talks; while he talks the other one looks up from his work
  const loop = (id) => (lead === id ? (phase === "speaking" ? "talk" : phase === "thinking" ? "work" : "look") : lead && phase === "speaking" ? "look" : "work");
  // the place's stylesheet: 1 when it is in; 2 when a third of a second has gone by without it, and the plain layout shows meanwhile
  useEffect(() => { const id = setTimeout(() => setCss((c) => c || 2), 300); return () => clearTimeout(id); }, []);
  /* The film loops, each fetched whole and kept as a blob, so they play at once and offline. Asked for only once the
     scene is up and while nobody is in the middle of a turn; given back when the place is left. After the two men at
     work comes lips.mjs: a man it has listens and speaks through it, his lips following his own words. The look and
     talk loops are for a man it does not have, and for a browser that cannot run it. */
  useEffect(() => {
    if (still) return undefined;
    let dead = false; const d = document.querySelector(".e2-stage").dataset, id = () => (e2CrewNow().id === "deputy" ? "dep" : "cmd");
    const calm = async () => { while (!dead && !((d.live != null || d.stage === "none") && d.phase === "idle" && !d.turn)) await new Promise((r) => setTimeout(r, 500)); return !dead; };
    const get = async (n) => {
      const res = (await calm()) && await fetch(`${E2_SILO}${n}.mp4`).catch(() => null);
      if (!res || !res.ok) return;
      const url = URL.createObjectURL(new Blob([await res.blob()], { type: "video/mp4" }));      // typed here, whatever the server called it
      if (dead) { URL.revokeObjectURL(url); return; }
      clips.current[E2_SILO + n] = url; redraw((x) => x + 1);
    };
    (async () => {
      await get("cmd-work"); await get("dep-work");
      const f = (await calm()) && await import(new URL(`${E2_SILO}lips.mjs?v=${encodeURIComponent(BUILD_STAMP)}`, document.baseURI).href).then((m) => m.open(E2_SILO, ["cmd", "dep"], small)).catch(() => null);
      if (f && dead) f.shut(); else if (f) { face.current = f; window.__emberLips = { hear: (b) => f.hear(b, id()), say: (b, clock) => f.say(b, clock, id()) }; redraw((x) => x + 1); }
      for (const n of ["cmd", "dep"]) if (!f || !f.has(n)) { await get(`${n}-look`); await get(`${n}-talk`); }
    })();
    const seen = () => redraw((x) => x + 1);
    document.addEventListener("visibilitychange", seen);
    return () => { dead = true; document.removeEventListener("visibilitychange", seen); Object.values(clips.current).forEach((u) => URL.revokeObjectURL(u)); clips.current = {}; if (face.current) { face.current.shut(); face.current = window.__emberLips = null; } };
  }, []);
  // the place is told who has the floor, and whether a window has come forward (its light falls on the console)
  useEffect(() => { tell("crew", who); tell("forward", lead && grow ? 1 : 0); });
  /* The disk. A lookup always gets one, at once; any other turn only when it has thought for most of a second;
     never a second one within a few seconds. When the answer is whole the drive lets the disk out again. */
  const thinking = phase === "thinking";
  useEffect(() => {
    if (!thinking) return undefined;
    const asked = [...host.chatMsgs].reverse().find((m) => m.role === "user"), kind = e2SiloErrand((v.conversation && v.draft) || (asked && asked.content) || v.draft || "");
    const id = setTimeout(() => { if (Date.now() - last.current > 4000) { last.current = Date.now(); tell("disk", kind); } }, kind === "misc" && !window.__EMBER_STAGE_TEST ? 700 : 0);
    return () => clearTimeout(id);
  }, [thinking]);
  useEffect(() => { if (!active || phase === "open") tell("done", 1); }, [phase]);
  // The stage reads the page again when this place has moved something; while a window grows it reads every frame, so the steel goes with the picture.
  useEffect(() => {
    let raf = 0; const t0 = performance.now(), slow = still || window.__EMBER_STAGE_TEST;
    const step = () => { if (window.__emberStage) window.__emberStage.relayout(); if (!slow && performance.now() - t0 < 720) raf = requestAnimationFrame(step); };
    step(); return () => cancelAnimationFrame(raf);
  }, [lead, grow, shape, Boolean(drawer), css]);
  // A tap on a man: the next words are his. If nobody is talking, or he is the one talking, it does what the scope does.
  const call = (id) => { const same = lead === id; e2CrewCall(id); if (!active || same) v.mouth(); };
  const z = host.now.toISOString(), show = still || host.room || document.hidden ? {} : clips.current;
  // what is being said goes on the tube, inside the scope's own box (the browser check has no voice: it may put words there itself)
  const said = phase === "speaking" && !tall && (v.phrase || (window.__EMBER_STAGE_TEST && window.__emberSaid)), box = document.querySelector(".e2-ember-box");
  // under: the drawer (on the right) or the big window covers this monitor, so it steps out of sight and its film stops
  const cam = (id, side, under) => {
    const man = E2_CREW[id], f = `${E2_SILO}${id === "deputy" ? "dep" : "cmd"}-`, it = loop(id), on = lead === id && !under && (grow || "lit"), clip = !under && show[f + it], own = f.slice(-4, -1), real = !under && it !== "work" && show === clips.current && face.current && face.current.has(own);
    return <button key={side} type="button" className={`silo-cam ${side}`} data-fwd={on} data-under={under ? "" : undefined} data-stage-part={small ? "monitor-s" : "monitor"} data-stage-id={`cam-${side}`} style={window.__EMBER_STAGE_TEST ? { transition: "none" } : undefined} aria-label={`Talk to ${man.title.toLowerCase()}`} aria-pressed={on !== false} onClick={() => call(id)}>
      <span className="silo-tube" style={{ backgroundImage: `url(${f}${real ? "face" : it}.jpg),url(${f}work.jpg)` }}>{real ? <E2SiloFace face={face.current} id={own} /> : clip && <E2SiloFilm key={it} src={clip} />}</span>
      <span className="silo-tag" aria-hidden="true">{active && <b>{side === "r" ? "Cam 2" : "Cam 1"}</b>}{man.label}{active ? <time>{z.slice(11, 13)}{z.slice(14, 16)}Z</time> : <em>Tap to talk</em>}</span>
    </button>;
  };
  return <>
    <link rel="stylesheet" href={`${E2_SILO}place.css?v=${encodeURIComponent(BUILD_STAMP)}`} onLoad={() => setCss(1)} />
    {!css && <i className="silo-wait" />}
    {css === 1 && <>
      {said && box && ReactDOM.createPortal(<p className="silo-phrase" aria-hidden="true">{said}</p>, box)}
      {small ? cam(lead || crew.who, "one") : <>{cam(drawer && lead === "deputy" ? "deputy" : "commander", "l", tall && shape === "square")}{cam("deputy", "r", Boolean(drawer))}</>}
      <div className="silo-board" data-stage-part={small ? "board-s" : "board"} data-stage-id="defcon" role="img" aria-label="Defense condition 3"><b>Defcon</b><small>Days since last end of the world: 0</small>{[5, 4, 3, 2, 1].map((n) => <i key={n} data-on={n === 3 ? "" : undefined}>{n}</i>)}</div>
      <i className="silo-bay" data-stage-box="bay" aria-hidden="true"><i data-stage-part={small ? "bay-s" : "bay"} data-stage-id="bay" /></i>
    </>}
  </>;
}
E2_PLACE_PARTS.silo = E2SiloParts;
