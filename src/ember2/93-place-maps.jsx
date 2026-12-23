/* ============ place 6: The Map Room ============
   A chart room at night. Ember is the sun of the orrery in front of the arched window; the readings are plates of
   blue enamel on two rails along the top, one each side of the orrery's ring; the barometer and the chronometer
   hang under their outer ends. The chart on the table (paper, dark ink) is the text window, and the keys are the
   drawers of the two plan chests beside it. The sums for her picture (--hero-k of her box's height, a fifth of her
   own height below it) repeat heroRect() in assets/ember/stage/places/maps/scene.mjs. */
E2_CSS_PLACES.push(`
html[data-e2="maps"] { --e-body:"Spectral",Georgia,"Times New Roman",serif; --e-disp:"IM Fell English SC",Georgia,serif; --e-num:"Spectral",Georgia,serif; --e-hw:400; --e-hs:20px;
  --e-bg:#070504; --e-ink:#f6ecd6; --e-soft:#dccba6; --e-head:#ecca8a; --e-line:#5a4526; --e-rule:#3a2c18; --e-hot:#ffb14a; --e-hot-ink:#1d0f02; --e-hot-text:#ffc272; --e-focus:#ffd89a;
  --e-card:#141009; --e-card-solid:#141009; --e-sheet:#141009; --e-edge:1px solid #80653a; --e-lift:none; --e-r:6px; --e-br:5px; --e-ir:5px; --e-cr:5px; --e-pad:14px;
  --e-key:#2a1d11; --e-key-edge:1px solid #7c5f36; --e-in:#0a0705; --e-in-edge:1px solid #6a5230; --e-ph:#c3b08a; --e-off:#33271a; --e-ok:#e0b04a; --e-ok-ink:#201300; --e-ok-text:#efc873; --e-warn:#ffb14a; --e-bad:#ff5a3c; --e-slot:#050302;
  --e-cap:linear-gradient(180deg,#f1d08b,#94692c 48%,#5e3f17 52%,#c99a4e); --e-cap-line:#2b1a08; --e-mine:#27324f; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#f1e2bd; --e-toast-ink:#221405; --a-none:#8d7a61;
  --still:url(assets/ember/stage/places/maps/still.webp); --hero-aspect:.7997; --hero-k:.93;
  --stage-window-frame:22px; --stage-window-s-frame:12px; --stage-reading-frame:12px; --stage-reading-s-frame:7px; --stage-drawer-frame:16px; --stage-drawer-s-frame:10px;
  --s-plate:linear-gradient(180deg,rgba(12,15,28,.96),rgba(6,8,16,.97)); --s-brass:#8a6c3a; --s-brass-hi:#d8b672; --s-brass-lo:#33230f; --s-odo:#ffe2a8;
  --s-wheel:linear-gradient(180deg,#02030a,#0d1326 44%,#182242 50%,#0a0f1f 56%,#02030a); --s-wheel-edge:#6a5632; }
.e2-stage[data-place="maps"] .e2-orb.e2-ember { --oh:min(calc(100cqh * var(--hero-k)),calc(100cqw * 1.45)); bottom:calc(var(--oh) * -.2); border-radius:44% 44% 30% 30% / 34% 34% 22% 22%; }
.e2-stage[data-place="maps"] :is(.e2-console,.e2-post,.e2-bezel,.e2-dial b) { display:none; }
.e2-stage[data-place="maps"] .e2-read-top, .e2-stage[data-place="maps"] .e2-ember-say { letter-spacing:.09em; font-weight:400; text-transform:none; font-size:14px; }
.e2-stage[data-place="maps"] .e2-read-top { font-size:15px; }
.e2-stage[data-place="maps"] .e2-read-top { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.e2-stage[data-place="maps"] .e2-ember-say { text-shadow:0 0 10px rgba(255,190,90,.45); }
.e2-stage[data-place="maps"] .e2-odo span { text-shadow:0 0 12px rgba(255,190,90,.45); } .e2-stage[data-place="maps"] .e2-odo i { padding-top:5px; padding-bottom:4px; }
.e2-stage[data-place="maps"] .e2-read.r-now strong { color:var(--e-ink); }
.e2-stage[data-place="maps"] .e2-drawer-body { scrollbar-color:#7a6238 transparent; } .e2-stage[data-place="maps"] .e2-drawer-head h2 { font-weight:400; letter-spacing:.05em; }
/* the chart: paper, so everything written on it is dark */
.e2-stage[data-place="maps"] .e2-win { --e-ink:#1d150d; --e-soft:#3a2c20; --e-head:#7a2c12; --e-line:#b49f78; --e-rule:#cdbb95; --e-hot:#b8430f; --e-hot-ink:#fff6e8; --e-hot-text:#8f3209; --e-focus:#7a2c12; --e-key:#e2d3ac; --e-key-edge:1px solid #8a744e; --e-in:#f6ecd2; --e-in-edge:1px solid #8a744e; --e-ph:#57473a;
  --e-mine:#e0d0a6; --e-mine-ink:#1d150d; --e-ok-text:#1f5c4c; --e-card:#efe3c4; --e-card-solid:#efe3c4; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; color:var(--e-ink); }
.e2-stage[data-place="maps"] .e2-win .e2-thread { scrollbar-color:#8a744e transparent; } .e2-stage[data-place="maps"] .e2-win .e2-try .e2-hello { letter-spacing:.02em; font-weight:400; font-size:24px; }
.e2-stage[data-place="maps"] .e2-thread .e2-chip { background:rgba(70,48,22,.09); border:1.5px solid #6b563a; box-shadow:none; color:var(--e-ink); border-radius:4px; }
.e2-stage[data-place="maps"] .e2-box { background:rgba(255,251,238,.60); border:1.5px solid #6b563a; color:#1d150d; box-shadow:inset 0 2px 6px rgba(70,48,22,.28); }
.e2-stage[data-place="maps"] .e2-box:focus { border-color:#7a2c12; box-shadow:inset 0 2px 6px rgba(70,48,22,.28),0 0 0 2px rgba(184,67,15,.55); }
.e2-stage[data-place="maps"] .e2-pin { color:#f6ecd6; font-family:var(--e-body); } .e2-stage[data-place="maps"] .e2-pin.pick span { color:#d6c6a2; } .e2-stage[data-place="maps"] .e2-pin[aria-pressed="true"] { color:var(--s-odo); text-shadow:0 0 10px rgba(255,190,90,.6); }
.e2-stage[data-place="maps"] .e2-hint { color:#f1e6cc; background:rgba(10,8,5,.9); } .e2-stage[data-place="maps"] .e2-voice-slot .foreground-voice { background:rgba(70,48,22,.10); border-color:#8a744e; }
.e2-stage[data-place="maps"] .e2-send { font-weight:400; letter-spacing:.1em; font-size:17px; }
.e2-stage[data-place="maps"] select option { background:#1a130b; color:#f6ecd6; }
.e2-stage[data-place="maps"]:not([data-live]) .e2-win { background:#e6d8b6; }
.e2-stage[data-place="maps"]:not([data-live]) .e2-key { background:radial-gradient(circle at 15px 50%,#96672a 0 2.4px,#2a1c0c 3px 4.8px,transparent 5.4px),linear-gradient(180deg,#4a3020,#21140c); }      /* its lamp, so the word sits where it will when the engine draws */
/* When the engine starts, its picture comes in over most of a second. The flat paper stays under the words until it is all there, so dark ink is never read against the dark of the changeover. */
.e2-stage[data-place="maps"][data-live] .e2-win:not([data-under]) { transition:opacity .26s .12s,background-color .3s linear .75s; }
.e2-stage[data-place="maps"]:not([data-live]) .e2-ember-say { background:#0c0f1c; }

/* a computer: rails along the top on each side of the ring, the chart in the middle of the foot, a plan chest each side of it */
.e2-stage[data-place="maps"][data-shape="wide"] { --m:16px; --hang:clamp(98px,11.5cqh,112px); --win-w:min(940px,58cqw); --rest:clamp(224px,29cqh,320px);
  --rail:calc(50cqw - var(--m) + 20px - (100cqh - 28px - var(--rest)) * .47);      /* the inner plates hang a little in front of the ring */ --rw:calc((var(--rail) - 10px) / 2); --in:calc(100cqw - var(--m) * 2); }
.e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"])[data-drawer="open"] { --win-h:var(--rest); --hold:var(--rest); }
.e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"])[data-drawer="open"][data-talking="true"] { --win-h:max(var(--rest),350px); --hold:max(var(--rest),350px); }
.e2-stage[data-place="maps"][data-shape="wide"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--hang) - 12px); }
.e2-stage[data-place="maps"][data-shape="wide"] .e2-key { padding-left:36px; font-family:var(--e-body); font-size:16px; }
.e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-col { top:var(--m); flex-direction:row; gap:10px; height:var(--hang); }
.e2-stage[data-place="maps"][data-shape="wide"] .e2-col.l { width:var(--rail); } .e2-stage[data-place="maps"][data-shape="wide"] .e2-col.r { width:var(--rw); }
.e2-stage[data-place="maps"][data-shape="wide"] .e2-read.r-step { position:absolute; top:0; height:100%; width:var(--rw); left:calc(var(--in) - var(--rw) * 2 - 10px); }
.e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-read { flex:1 1 0; min-height:0; padding:calc(var(--rf) + 4px) calc(var(--rf) + 7px); gap:1px; }
.e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-read strong { font-size:clamp(17px,1.15cqw,20px); -webkit-line-clamp:1; } .e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-read small { font-size:clamp(14px,.95cqw,16px); -webkit-line-clamp:1; }
.e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo { font-size:22px; vertical-align:-6px; }
@container (max-height:800px) { .e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo { font-size:17px; vertical-align:-4px; } .e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo i { padding-top:3px; padding-bottom:2px; } }
@container (max-width:1560px) { .e2-stage[data-place="maps"][data-shape="wide"] .e2-hint { display:none; } }
.e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-dial { position:absolute; top:calc(var(--hang) + 12px); --dial:clamp(96px,14cqh,150px); }
.e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-dial.d-clock { right:0; }
/* Before the engine draws, the two dials keep their places unseen (the shared sheet takes them away), so the engine's first measure already holds them and its first frame is whole. */
.e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]):not([data-live]) .e2-dial { display:grid; visibility:hidden; }
.e2-stage[data-place="maps"][data-shape="wide"] .e2-dial.d-fire { left:calc(var(--rw) - var(--in)); }
.e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-drawer { top:calc(var(--m) + var(--hang) + 12px); }

/* a squarer window: one rail across the top, the chart the full width, the keys one row under it */
.e2-stage[data-place="maps"][data-shape="square"] { --hang:clamp(94px,10.5cqh,108px); --dw:min(34cqw,360px); --hero-k:1.12; --in:calc(100cqw - var(--m) * 2); }
.e2-stage[data-place="maps"][data-shape="square"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--dock) - var(--hang) - 12px); }
.e2-stage[data-place="maps"][data-shape="square"] .e2-col.l { width:calc(var(--in) * .75 - 5px); } .e2-stage[data-place="maps"][data-shape="square"] .e2-col.r { width:calc(var(--in) * .25 - 5px); }
.e2-stage[data-place="maps"][data-shape="square"] .e2-ember-box { top:calc(var(--m) + var(--hang) + 4px); }
.e2-stage[data-place="maps"][data-shape="square"] .e2-dial.d-fire { left:calc(var(--in) * -.75 - 5px); }
.e2-stage[data-place="maps"][data-shape="square"][data-drawer="open"] .e2-ember-box { width:calc(100% - 150px); }
/* the drawer is narrow here: six faders side by side need every pixel for their names */
.e2-stage[data-place="maps"][data-shape="square"] .e2-drawer .e2-mixer { margin:0 -9px; gap:2px; } .e2-stage[data-place="maps"][data-shape="square"] .e2-drawer .e2-tape { font-size:12.5px; letter-spacing:-.01em; }
.e2-stage[data-place="maps"] .e2-key { font-family:var(--e-body); }

.e2-stage[data-place="maps"][data-shape="tall"] { --hero-k:1.25; } .e2-stage[data-place="maps"][data-shape="low"] { --hero-k:1.2; }
/* the still scene on a phone: the arched window where the engine would draw it (the sums of lay() in the scene) */
.e2-stage[data-place="maps"][data-shape="tall"] .e2-still { background-size:auto 229.3cqw; background-position:-133.43cqw calc(19cqh - 91.97cqw); }
.e2-stage[data-place="maps"][data-shape="low"] .e2-still { background-size:auto 142.86cqh; background-position:calc(17.5cqw - 114.29cqh) -9.58cqh; }
/* a phone held upright: the first plate is the widest, since its last line carries a time and how long until it ("in 1h 35m · 12:15 PM") */
.e2-stage[data-place="maps"][data-shape="tall"] .e2-read.r-next { flex:1.32 1 0; } .e2-stage[data-place="maps"][data-shape="tall"] .e2-read:not(.r-next) { flex:1 1 0; }
.e2-stage[data-place="maps"]:is([data-shape="tall"],[data-shape="low"]) .e2-read-top { font-size:13px; letter-spacing:.07em; }

/* His boards, hung on the panels between each lamp and her ring. --u is one pixel of the room's picture on the screen (the sums of lay() in the scene). */
.e2-stage[data-place="maps"][data-shape="wide"] { --u:calc(max(100cqw / 2720,100cqh / 1530) * 1.015); --wall-x:max(calc(50cqw - var(--u) * 1008 + 2px),calc(var(--m) + clamp(96px,14cqh,150px) + 8px)); --wall-r:max(calc(50cqw - var(--u) * 944),calc(var(--m) + clamp(96px,14cqh,150px) + 8px)); --wall-w:clamp(160px,calc(var(--u) * 250),220px); }
.e2-walls { display:contents; } .e2-wallside { position:absolute; top:calc(var(--m) + var(--hang) + 12px); width:var(--wall-w); height:calc(100cqh - var(--hold) - var(--hang) - var(--m) * 2 - 40px); display:flex; flex-direction:column; gap:12px; pointer-events:none; } .e2-wallside.l { left:var(--wall-x); } .e2-wallside.r { right:var(--wall-r); }
.e2-hung { flex:none; display:block; padding:0; border:0; background:none; text-align:left; color:var(--e-ink); pointer-events:auto; cursor:pointer; } .e2-hung .e2-frame { --fw:var(--wall-w); }
/* the lamp hangs between the first piece and the second: it lights one from below and the next from above */
.e2-wallside { --cast:5px; } .e2-wallside.r { --lamp:100%; --cast:-5px; } .e2-hung { --lampy:92%; } .e2-hung ~ .e2-hung { --lampy:-6%; } .e2-hung ~ .e2-hung ~ .e2-hung { --lampy:-90%; }
.e2-wallside .e2-frame { box-shadow:0 1px 1px rgba(0,0,0,.9),var(--cast) 4px 5px rgba(0,0,0,.62),calc(var(--cast) * 2.2) 11px 20px rgba(0,0,0,.6); }
.e2-wallside .e2-frame-light { mix-blend-mode:multiply; background:radial-gradient(135% 185% at var(--lamp,0%) var(--lampy,60%),#fff0da 0,#dcbf98 42%,#a98a64 100%); } .e2-wallside .e2-frame.brass .e2-frame-light { background:radial-gradient(135% 185% at var(--lamp,0%) var(--lampy,60%),#fff6e6 0,#ebd6b2 42%,#cdb288 100%); }
.e2-hung:hover .e2-frame { filter:brightness(1.07); }
.e2-hung.small { position:absolute; display:flex; flex-direction:column; padding:9px 12px!important; } .e2-hung.small small { font-size:13px; line-height:1.25; color:var(--e-soft); } .e2-hung.small b { font:400 15px/1.15 var(--e-disp); color:var(--e-head); }
.e2-stage[data-shape="square"] .e2-hung.small { right:var(--m); top:calc(var(--m) + var(--hang) + clamp(96px,14cqh,150px) + 22px); } .e2-stage[data-shape="tall"] .e2-hung.small { left:10px; top:10px; min-height:44px; z-index:3; }
.e2-stage[data-place="maps"]:not([data-live]) .e2-hung.small { background:linear-gradient(180deg,#0d1a3c,#0a1430); border-radius:4px; box-shadow:inset 0 0 0 1px #1c1206,inset 0 0 0 7px #a47c3c,inset 0 0 0 9px #3a2812,0 8px 20px rgba(0,0,0,.7); }
@container (max-height:800px) { .e2-wallside { gap:8px; } .e2-hung .e2-frame { gap:0; } }
`);
E2_PLACE_PARTS.maps = E2Hung;      // what only this place has: his boards on the wall
