/* ============================================================
   EMBER — PLACE 3: THE VALVE ROOM
   A recording room inside a giant tube amplifier. Ember stands on the
   left behind the mixing desk, in front of the wall of valves. The rest
   is one rack: four meters across the top (the readings, each with a
   needle), the tape transport, the conversation behind smoked glass and
   a row of ten keys. The six faders of "your mix" are on the desk itself
   and can be dragged: the same areas and the same e2Do.want() the mix
   drawer uses.
   This file is the place's stylesheet and the pieces only it has.
   The scene is assets/ember/stage/places/valves/scene.mjs.
   ============================================================ */

E2_CSS_PLACES.push(`
html[data-e2="valves"] { --e-body:"Inter",system-ui,sans-serif; --e-disp:"Oswald","Arial Narrow",system-ui,sans-serif; --e-num:"Oswald","Arial Narrow",system-ui,sans-serif; --e-hw:600; --e-hs:19px;
  --e-bg:#070605; --e-ink:#f4ead6; --e-soft:#cfc1a2; --e-head:#f1c582; --e-line:#4d4337; --e-rule:#2e2820; --e-hot:#ff6a2b; --e-hot-ink:#1d0a02; --e-hot-text:#ff9c66; --e-focus:#ffd089;
  --e-card:#15110d; --e-card-solid:#15110d; --e-sheet:#15110d; --e-edge:1px solid #6b5a43; --e-lift:none; --e-r:6px; --e-br:5px; --e-ir:5px; --e-cr:5px; --e-pad:14px;
  --e-key:#241c15; --e-key-edge:1px solid #6b5a43; --e-in:#080605; --e-in-edge:1px solid #5a4b38; --e-ph:#b5a685; --e-off:#2c241b; --e-ok:#e6a53c; --e-ok-ink:#201300; --e-ok-text:#efbf63; --e-warn:#ff8a3d; --e-bad:#ff4d32; --e-slot:#040302;
  --e-cap:linear-gradient(180deg,#6a6055,#2b2520 44%,#f0e4c8 45%,#f0e4c8 55%,#2b2520 56%,#463d34); --e-cap-line:transparent; --e-mine:#3a2516; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#f1dfb9; --e-toast-ink:#221405; --a-none:#8d7d66;
  --still:url(assets/ember/stage/places/valves/still.webp); --hero-aspect:.75; --hero-k:1.12; --hero-kw:1.24; --hero-cx:.47;
  --stage-window-frame:22px; --stage-window-s-frame:12px; --stage-reading-frame:13px; --stage-reading-s-frame:7px; --stage-drawer-frame:16px; --stage-drawer-s-frame:10px;
  --s-plate:linear-gradient(180deg,rgba(24,20,16,.96),rgba(10,8,6,.97)); --s-brass:#3b3631; --s-brass-hi:#8a8172; --s-brass-lo:#12100e; --s-odo:#f6e9cf;
  --s-wheel:linear-gradient(180deg,#040302,#1d1712 44%,#2c231a 50%,#17120d 56%,#040302); --s-wheel-edge:#5a4b38; }
/* her picture inside her box, the same sum as heroRect() in the scene: --hero-k of the box's height unless that is wider than --hero-kw of the box, her foot --hero-k below the box's top, centred at --hero-cx */
.e2-stage[data-place="valves"] .e2-orb.e2-ember { --oh:min(calc(100cqh * var(--hero-k)),calc(100cqw * var(--hero-kw) / var(--hero-aspect))); top:calc(100cqh - var(--oh) / var(--hero-k)); bottom:auto; left:calc(100cqw * var(--hero-cx) - var(--oh) * var(--hero-aspect) / 2); border-radius:42% 42% 30% 30% / 34% 34% 22% 22%; }
.e2-stage[data-place="valves"] :is(.e2-console,.e2-dial,.e2-bezel) { display:none; }
/* the sign under her: a box of red glass */
.e2-stage[data-place="valves"] .e2-ember-say { font:600 13px/1.2 var(--e-disp); letter-spacing:.2em; color:#ffeedd; text-shadow:0 1px 2px rgba(0,0,0,.7); padding:8px 20px; bottom:10px; }
.e2-stage[data-place="valves"]:not([data-live]) .e2-ember-say { background:#2a0906; box-shadow:0 2px 6px rgba(0,0,0,.6),inset 0 0 0 1px #0c0a08,inset 0 0 0 3px #3b3631; }
/* the meters are lit cards with dark print: they must not be read while the picture is still fading in, so here it does not fade */
.e2-stage[data-place="valves"] .e2-canvas { transition:none; }
/* the meters: the needle swings in the upper part of the window, the words are printed on the card below it */
.e2-stage[data-place="valves"] .e2-read { --e-ink:#170f08; --e-soft:#3b2d18; --e-head:#651c0c; color:var(--e-ink); --vu:calc((var(--read-h,92px) - var(--rf) * 2) * .2); padding-top:calc(var(--rf) + var(--vu) + 3px); }
.e2-stage[data-place="valves"] .e2-read-top { font-weight:600; letter-spacing:.14em; } .e2-stage[data-place="valves"][data-shape="wide"] .e2-read-top { font-size:clamp(12px,.78cqw,15px); } .e2-stage[data-place="valves"] .e2-read.r-now strong { color:var(--e-ink); }
.e2-stage[data-place="valves"] .e2-odo span { text-shadow:none; } .e2-stage[data-place="valves"] .e2-odo i[data-c="p"] span { color:#170f08; }
.e2-stage[data-place="valves"]:is([data-shape="wide"],[data-shape="square"]) .e2-col { top:var(--m); flex-direction:row; gap:10px; height:var(--hang); }
.e2-stage[data-place="valves"]:is([data-shape="wide"],[data-shape="square"]) .e2-read { flex:1; min-height:0; --vu:calc((var(--hang) - var(--rf) * 2) * .36); padding:calc(var(--rf) + var(--vu) + 4px) calc(var(--rf) + clamp(6px,.6cqw,12px)) calc(var(--rf) + 6px); gap:0; align-content:space-evenly; }
.e2-stage[data-place="valves"]:is([data-shape="wide"],[data-shape="square"]) .e2-read strong { font-size:clamp(15px,1.2cqw,22px); line-height:1.2; -webkit-line-clamp:1; } .e2-stage[data-place="valves"]:is([data-shape="wide"],[data-shape="square"]) .e2-read small { font-size:clamp(14px,.95cqw,16px); line-height:1.25; -webkit-line-clamp:1; }
.e2-stage[data-place="valves"]:is([data-shape="wide"],[data-shape="square"]) .e2-read.r-now strong { font-size:16px; white-space:nowrap; } .e2-stage[data-place="valves"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo { font-size:22px; vertical-align:-5px; margin-right:7px; } .e2-stage[data-place="valves"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo i { padding:3px 3px 2px; }
@container (max-height:800px) { .e2-stage[data-place="valves"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo { font-size:19px; vertical-align:-4px; } }
/* the conversation unit and its small parts */
.e2-stage[data-place="valves"] .e2-win .e2-thread { scrollbar-color:#6b5a43 transparent; } .e2-stage[data-place="valves"] .e2-win .e2-try .e2-hello { letter-spacing:.05em; font-weight:600; text-transform:uppercase; }
.e2-stage[data-place="valves"] .e2-box { background:rgba(4,3,2,.82); border:1px solid #6b5a43; } .e2-stage[data-place="valves"] .e2-box:focus { border-color:#ffb46b; }
.e2-stage[data-place="valves"] .e2-thread .e2-chip { background:linear-gradient(180deg,#2d241b,#1a140f); border:1px solid #6b5a43; box-shadow:inset 0 1px 0 rgba(255,232,190,.14),0 2px 5px rgba(0,0,0,.6); border-radius:5px; }
.e2-stage[data-place="valves"] .e2-pin { font-family:var(--e-body); } .e2-stage[data-place="valves"] .e2-send { letter-spacing:.16em; font-weight:600; font-size:16px; }
.e2-stage[data-place="valves"] .e2-key { font:500 clamp(16px,1cqw,19px)/1.1 var(--e-disp); letter-spacing:.07em; text-transform:uppercase; } .e2-stage[data-place="valves"] .e2-drawer-body { scrollbar-color:#6b5a43 transparent; }
.e2-stage[data-place="valves"] .e2-drawer-head h2 { text-transform:uppercase; letter-spacing:.1em; font-weight:600; }

/* a computer: she and the desk on the left, the rack on the right */
.e2-stage[data-place="valves"][data-shape="wide"] { --lw:39cqw; --rw:calc(100cqw - var(--lw) - var(--m)); --win-w:var(--rw); --dw:var(--rw); --hang:clamp(132px,16.5cqh,168px); --key-h:46px; --fb:clamp(170px,24cqh,240px); --rest:clamp(228px,30cqh,320px); --chat:clamp(300px,40cqh,440px); }
.e2-stage[data-place="valves"]:is([data-shape="wide"],[data-shape="square"])[data-drawer="open"] { --win-h:var(--rest); --hold:var(--rest); }
.e2-stage[data-place="valves"]:is([data-shape="wide"],[data-shape="square"])[data-drawer="open"][data-talking="true"] { --win-h:max(var(--rest),350px); --hold:max(var(--rest),350px); }
.e2-stage[data-place="valves"][data-shape="wide"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--key-h) - var(--hang) - 20px); }
.e2-stage[data-place="valves"][data-shape="wide"] .e2-ember-box { left:0; width:calc(var(--lw) - 14px); top:0; bottom:calc(var(--m) + var(--fb) + 6px); }
.e2-stage[data-place="valves"][data-shape="wide"] .e2-col.l { left:var(--lw); width:calc(var(--rw) * .75 - 3px); } .e2-stage[data-place="valves"][data-shape="wide"] .e2-col.r { right:auto; left:calc(var(--lw) + var(--rw) * .75 + 7px); width:calc(var(--rw) * .25 - 7px); }
.e2-stage[data-place="valves"][data-shape="wide"] .e2-win { left:var(--lw); bottom:calc(var(--m) + var(--key-h) + 10px); }
.e2-stage[data-place="valves"][data-shape="wide"] .e2-chest { height:var(--key-h); width:calc(var(--rw) / 2 - 4px); display:flex; }
.e2-stage[data-place="valves"][data-shape="wide"] .e2-chest.a { left:var(--lw); } .e2-stage[data-place="valves"][data-shape="wide"] .e2-chest.b { right:auto; left:calc(var(--lw) + var(--rw) / 2 + 4px); }
.e2-stage[data-place="valves"][data-shape="wide"] .e2-key { flex:1 1 auto; padding:0 4px 0 28px; } .e2-stage[data-place="valves"][data-shape="wide"] .e2-key .full { display:none; } .e2-stage[data-place="valves"][data-shape="wide"] .e2-key .short { display:inline; }
@container (max-width:1400px) { .e2-stage[data-place="valves"][data-shape="wide"] .e2-chest { gap:6px; } .e2-stage[data-place="valves"][data-shape="wide"] .e2-key { font-size:15px; letter-spacing:.04em; padding-left:26px; } }
.e2-stage[data-place="valves"][data-shape="wide"] .e2-drawer { left:var(--lw); right:auto; top:calc(var(--m) + var(--hang) + 10px); bottom:calc(var(--m) + var(--key-h) + 10px + var(--hold) + 10px); }
.e2-stage[data-place="valves"][data-shape="wide"] .e2-post { top:-40px; bottom:-40px; width:11px; } .e2-stage[data-place="valves"][data-shape="wide"] .e2-post.l { left:calc(var(--lw) - 15px); } .e2-stage[data-place="valves"][data-shape="wide"] .e2-post.r { right:1px; }
.e2-stage[data-place="valves"][data-shape="wide"] .e2-toast { left:calc(var(--lw) + var(--rw) / 2); bottom:calc(var(--m) + var(--key-h) + var(--win-h) + 24px); }
.e2-stage[data-place="valves"][data-shape="wide"] .e2-hint { display:none; }
/* squarer: the meters run across the top; she stands on the left of the middle, the transport and the desk beside her */
.e2-stage[data-place="valves"][data-shape="square"] { --lw:40cqw; --hang:clamp(132px,15cqh,156px); --fb:clamp(160px,20cqh,210px); --zt:calc(var(--m) + var(--hang) + 10px); --zb:calc(var(--m) + var(--dock) + var(--hold) + 12px); --chat:clamp(300px,40cqh,440px); --hero-kw:1.3; --hero-cx:.5; }
.e2-stage[data-place="valves"][data-shape="square"]:is([data-chat="true"],[data-talking="true"]) { --fb:clamp(150px,17cqh,180px); }
.e2-stage[data-place="valves"][data-shape="square"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--dock) - var(--hang) - 10px); }
.e2-stage[data-place="valves"][data-shape="square"] .e2-col.l { width:calc((100% - var(--m) * 2) * .75 - 3px); } .e2-stage[data-place="valves"][data-shape="square"] .e2-col.r { width:calc((100% - var(--m) * 2) * .25 - 7px); }
.e2-stage[data-place="valves"][data-shape="square"] .e2-ember-box { left:0; width:var(--lw); top:calc(var(--zt) - 4px); bottom:calc(var(--zb) - 6px); }
.e2-stage[data-place="valves"][data-shape="square"] .e2-drawer { left:calc(var(--lw) + 4px); right:var(--m); width:auto; top:var(--zt); bottom:var(--zb); }
.e2-stage[data-place="valves"][data-shape="square"] .e2-post { display:none; } .e2-stage[data-place="valves"][data-shape="square"] .e2-read strong { font-size:17px; }
/* phones: her head fills the top (upright) or the left (on its side) */
.e2-stage[data-place="valves"][data-shape="tall"] { --hero-k:1.27; --hero-kw:3; --hero-cx:.5; --read-h:108px; } .e2-stage[data-place="valves"][data-shape="low"] { --hero-k:1.2; --hero-kw:1.5; --hero-cx:.5; --read-h:66px; }
.e2-stage[data-place="valves"]:is([data-shape="tall"],[data-shape="low"]) .e2-key { font-size:15px; letter-spacing:.03em; }
.e2-stage[data-place="valves"]:is([data-shape="tall"],[data-shape="low"]) .e2-ember-say { font-size:12px; letter-spacing:.14em; padding:5px 12px; bottom:2px; }
.e2-stage[data-place="valves"][data-shape="tall"]:is([data-tall="true"],[data-kb="true"]) .e2-ember-say { display:none; }      /* her head is small then, and the sign would cover her mouth */

/* the tape transport's place, and the mixing desk */
.vr-band { position:absolute; display:none; pointer-events:none; }
.vr-desk { position:absolute; z-index:2; display:none; grid-template-columns:repeat(6,minmax(0,1fr)); padding:9px; --tw:clamp(44px,3.3cqw,64px); }
.e2-stage[data-shape="square"] .vr-desk { --tw:44px; }
.e2-stage[data-shape="wide"] .vr-band { display:block; left:var(--lw); width:var(--rw); top:calc(var(--m) + var(--hang) + 10px); bottom:calc(var(--m) + var(--key-h) + 10px + var(--win-h) + 10px); }
.e2-stage[data-shape="wide"] .vr-desk { display:grid; left:var(--m); width:calc(var(--lw) - var(--m) - 24px); bottom:var(--m); height:var(--fb); }
.e2-stage[data-shape="square"] .vr-band { display:block; left:calc(var(--lw) + 4px); right:var(--m); top:var(--zt); bottom:calc(var(--zb) + var(--fb) + 8px); }
.e2-stage[data-shape="square"] .vr-desk { display:grid; left:calc(var(--lw) + 4px); right:var(--m); bottom:var(--zb); height:var(--fb); }
.vr-strip { display:grid; grid-template-rows:30px minmax(0,1fr) 37px; justify-items:center; min-width:0; }
.vr-want { font:600 clamp(21px,1.6cqw,28px)/30px var(--e-num); font-variant-numeric:tabular-nums; color:#ffc988; text-shadow:0 0 10px rgba(255,140,50,.4); } .vr-strip[data-quiet="true"] .vr-want { color:#ff9a70; }
.vr-track { position:relative; width:var(--tw); cursor:pointer; touch-action:none; border-radius:4px; outline-offset:3px; } .vr-track:focus-visible { outline:2px solid var(--e-focus); }
.vr-cap { position:absolute; left:-3px; width:calc(var(--tw) + 6px); height:calc(var(--tw) * .636); bottom:calc(var(--at) * (100% - var(--tw) * .636)); cursor:grab; touch-action:none; } .vr-cap:active { cursor:grabbing; } .vr-cap::before { content:""; position:absolute; inset:-8px -10px; }
.vr-name { align-self:end; max-width:100%; height:24px; margin-bottom:5px; overflow:hidden; white-space:nowrap; font:400 clamp(12.5px,1cqw,16px)/25px "Permanent Marker","Segoe Print","Bradley Hand",cursive; color:#1d1a16; }
.e2-stage[data-shape="square"] .vr-name { font-size:14px; }

/* still: the same furniture, painted plainly, until the engine draws it (and where it cannot) */
.e2-stage[data-place="valves"]:not([data-live]) .e2-read { background:linear-gradient(180deg,#f1e3bd,#e3d0a0); border-radius:7px; box-shadow:inset 0 0 0 2px #0c0a08,inset 0 0 0 calc(var(--rf) - 3px) #34302b,inset 0 0 0 calc(var(--rf) - 1px) #8a8172,inset 0 0 0 var(--rf) #12100e,0 10px 28px rgba(0,0,0,.6); }
.e2-stage[data-place="valves"]:not([data-live]) :is(.e2-key,.e2-pin) { background:linear-gradient(180deg,#30261d,#17120d); border-radius:6px; box-shadow:inset 0 0 0 1px #0c0a08,inset 0 0 0 3px #6e5a3c,inset 0 0 0 4px #241b10,0 3px 8px rgba(0,0,0,.6); }
.e2-stage[data-place="valves"]:not([data-live]) .e2-pin { background:#191613; border-radius:4px; box-shadow:inset 0 0 0 1px #0c0a08,inset 0 0 0 2px #cfc6b2,0 2px 5px rgba(0,0,0,.6); }
.e2-stage[data-place="valves"]:not([data-live]) .e2-send { background:linear-gradient(180deg,#8a1a10,#560d08); box-shadow:inset 0 0 0 1px #0c0a08,inset 0 0 0 4px #6e5a3c,inset 0 0 0 5px #241b10,0 3px 9px rgba(0,0,0,.6); }
.e2-stage[data-place="valves"]:not([data-live]) .e2-post { background:linear-gradient(90deg,#1c1916,#4a443c 45%,#16130f); }
.e2-stage:not([data-live]) .vr-desk { background:linear-gradient(180deg,#26221e,#15120f); border-radius:7px; box-shadow:inset 0 0 0 2px #0c0a08,inset 0 0 0 7px #3b3631,inset 0 0 0 8px #12100e,0 8px 22px rgba(0,0,0,.6); }
.e2-stage:not([data-live]) .vr-track { background:linear-gradient(90deg,transparent calc(50% - 3px),#000 calc(50% - 3px),#000 calc(50% + 3px),transparent calc(50% + 3px)); }
.e2-stage:not([data-live]) .vr-cap { background:var(--e-cap); border-radius:4px; box-shadow:0 3px 6px rgba(0,0,0,.7),inset 0 0 0 1px #0c0a08; }
.e2-stage:not([data-live]) .vr-name { width:100%; text-align:center; background:#dad0b5; }
.e2-stage[data-place="valves"][data-phase="error"] .e2-read :is(small,small span,.e2-read-top) { color:#140b05; }
`);

/* One fader of the desk. The stage draws the slot and the cap where these two elements are; the page moves the cap.
   Dragging is continuous and the cap settles into the nearest whole number when it is let go. */
function E2VrFader({ l, quiet }) {
  const track = useRef(null), raf = useRef(0), grab = useRef(0), [drag, setDrag] = useState(null), max = 7;
  const shown = drag ?? l.want;
  const at = (y) => { const r = track.current.getBoundingClientRect(), cap = track.current.firstElementChild.offsetHeight; return e2Clamp(1 - (y - r.top - cap / 2) / Math.max(1, r.height - cap), 0, 1) * max; };
  const set = (n) => { n = e2Clamp(Math.round(n), 0, max); if (n !== l.want) e2Do.want(l.id, n); };
  React.useLayoutEffect(() => { window.__emberStage?.relayout(); }, [shown]);      // the stage follows the cap
  useEffect(() => () => cancelAnimationFrame(raf.current), []);
  const drop = () => {
    if (drag == null) return;
    const from = drag, to = Math.round(drag), t0 = performance.now();
    const step = (now) => { const k = Math.min(1, (now - t0) / 130); if (k < 1) { setDrag(from + (to - from) * (1 - (1 - k) ** 3)); raf.current = requestAnimationFrame(step); } else { setDrag(null); set(to); } };
    cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(step);
  };
  const keys = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 2, PageDown: -2, Home: -max, End: max };
  return <div className="vr-strip" data-area={l.id} data-quiet={quiet}>
    <output className="vr-want" title={`${l.done} done in the last 7 days`}>{Math.round(shown)}</output>
    <div className="vr-track" ref={track} data-stage-part="slot" data-stage-id={`vr-slot-${l.id}`} data-stage-value={Math.min(l.done, max) / max}
      role="slider" tabIndex={0} aria-orientation="vertical" aria-label={`${l.name}: things a week`} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(shown)} aria-valuetext={`${Math.round(shown)} a week, ${l.done} done`}
      style={{ "--at": shown / max }}
      onClick={(e) => { if (!e.target.closest(".vr-cap")) set(at(e.clientY)); }}
      onKeyDown={(e) => { if (keys[e.key]) { e.preventDefault(); set(l.want + keys[e.key]); } }}>
      <i className="vr-cap" data-stage-part="cap" data-stage-id={`vr-cap-${l.id}`} data-stage-lamp={drag == null ? 0 : 1}
        onPointerDown={(e) => { e.preventDefault(); cancelAnimationFrame(raf.current); e.currentTarget.setPointerCapture(e.pointerId); const r = e.currentTarget.getBoundingClientRect(); grab.current = e.clientY - (r.top + r.height / 2); setDrag(shown); track.current.focus({ preventScroll: true }); }}
        onPointerMove={(e) => { if (drag != null && e.currentTarget.hasPointerCapture(e.pointerId)) setDrag(at(e.clientY - grab.current)); }}
        onPointerUp={drop} onPointerCancel={drop} />
    </div>
    <span className="vr-name" aria-hidden="true">{l.name}</span>
  </div>;
}
/* What only this place has on the page: the box the transport is drawn in, and the desk with the six faders of
   "your mix". In a squarer window a drawer or the big window covers the desk, so it steps out of sight for them. */
function E2ValvesParts({ shape, small, drawer, tall }) {
  const b = useE2(e2Board), levels = e2Levels(b), quiet = e2Quiet(levels), under = shape === "square" && Boolean(drawer || tall);
  return <>
    <i className="vr-band" data-stage-box="band" aria-hidden="true" />
    {!small && <div className="vr-desk" data-stage-part="desk" data-stage-id="vr-desk" data-under={under ? "" : undefined} role="group" aria-label="Your mix: how many things a week you want in each part of your work, and how many you finished">
      {levels.slice(0, 6).map((l) => <E2VrFader key={l.id} l={l} quiet={quiet?.id === l.id} />)}
    </div>}
  </>;
}
E2_PLACE_PARTS.valves = E2ValvesParts;
