/* ============================================================
   EMBER — THE STAGE: tokens and layout for each place
   Loaded after 90-css.jsx. The page is one fixed screen: nothing here
   scrolls the document. Elements with data-stage-part get their frame
   and glass from the stage engine; until it draws (and where there is
   no WebGL) the rules marked "still" paint a plain version of the same
   furniture, so the page is usable from the first paint.

   Rules a place must keep:
   1. Never position a stage part, or anything it sits in, with a CSS
      transform. The engine reads offsets, not transformed boxes.
   2. Frame widths here (--stage-*-frame) repeat the skins in the
      place's scene.mjs, so nothing moves when the engine takes over.
   3. The three readings (.e2-col.l) are never under the drawer on a
      computer, and Ember's face is never under it at any size. What a
      drawer or the big window does cover is put out of sight by the
      shell ([data-under]), because the glass is drawn below the words.
   ============================================================ */

const E2_CSS_STAGE = `
html[data-e2="throne"] { --e-body:"Inter",system-ui,sans-serif; --e-disp:"Cinzel",Georgia,serif; --e-num:"Cinzel",Georgia,serif; --e-hw:700; --e-hs:18px;
  --e-bg:#0a0705; --e-ink:#f6ead7; --e-soft:#d6c3a3; --e-head:#efd096; --e-line:#5a4022; --e-rule:#3a2a1a; --e-hot:#ff7a3d; --e-hot-ink:#1d0a02; --e-hot-text:#ffa36c; --e-focus:#ffd089;
  --e-card:#17100a; --e-card-solid:#17100a; --e-sheet:#17100a; --e-edge:1px solid #80602f; --e-lift:none; --e-r:8px; --e-br:6px; --e-ir:6px; --e-cr:6px; --e-pad:14px;
  --e-key:#2a1d13; --e-key-edge:1px solid #7c5b32; --e-in:#0a0604; --e-in-edge:1px solid #6a4d29; --e-ph:#bba682; --e-off:#33261a; --e-ok:#e0a63a; --e-ok-ink:#201300; --e-ok-text:#efbf63; --e-warn:#ff8a3d; --e-bad:#ff4d32; --e-slot:#050302;
  --e-cap:linear-gradient(180deg,#f1d08b,#94692c 48%,#5e3f17 52%,#c99a4e); --e-cap-line:#2b1a08; --e-mine:#4a2414; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#f1d9ac; --e-toast-ink:#221405; --a-none:#8d7a61;
  --still:url(assets/ember/stage/places/throne/still.webp); --hero-aspect:.7997; --hero-fit:.945;
  --stage-window-frame:26px; --stage-window-s-frame:13px; --stage-reading-frame:18px; --stage-reading-s-frame:8px; --stage-drawer-frame:18px; --stage-drawer-s-frame:11px;
  --s-plate:linear-gradient(180deg,rgba(28,18,11,.95),rgba(11,7,4,.97)); --s-brass:#9a7438; --s-brass-hi:#e2bd76; --s-brass-lo:#3a2611; --s-odo:#ffd9a0; }

.e2.e2-stage { position:fixed; inset:0; min-height:0; padding:0; overflow:hidden; overflow:clip; background:#000; container-type:size; touch-action:manipulation; user-select:none; -webkit-user-select:none;
  --m:14px; --rest:clamp(228px,32cqh,340px); --chat:clamp(310px,46cqh,500px); --win-h:var(--rest); --hold:var(--rest); --win-w:min(940px,62cqw); --col:calc((100% - var(--win-w)) / 2 - var(--m) * 2); --dw:clamp(372px,31cqw,480px);
  --wf:var(--stage-window-frame,26px); --rf:var(--stage-reading-frame,18px); --df:var(--stage-drawer-frame,18px); }
.e2-stage[data-chat="true"] { --win-h:var(--chat); --hold:var(--chat); }
.e2-stage[data-talking="true"] { --win-h:max(var(--chat),370px); --hold:max(var(--chat),370px); }      /* a voice turn: room for her words and the voice controls */
.e2-stage[data-tall="true"] { --win-h:calc(100% - var(--m) * 2); --hold:var(--chat); }
.e2-stage :is(.e2-thread,.e2-drawer-body,input,textarea,.e2-read strong) { user-select:text; -webkit-user-select:text; }
.e2-still { position:absolute; inset:0; background:#070504 var(--still) 50% 42%/cover no-repeat; transition:opacity .7s; }
.e2-canvas { position:absolute; inset:0; width:100%; height:100%; display:block; opacity:0; transition:opacity .6s; }
.e2-stage[data-live] .e2-canvas { opacity:1; } .e2-stage[data-live] :is(.e2-still,.e2-hero-still) { opacity:0; }
.e2-glass { position:absolute; inset:0; padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left); }
.e2-bezel { position:absolute; inset:0; pointer-events:none; } .e2-stage:not([data-live]) .e2-bezel { box-shadow:inset 0 0 0 1px #2b1b0d,inset 0 0 0 7px var(--s-brass),inset 0 0 0 9px var(--s-brass-lo); }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-bezel, .e2-stage[data-place="icehouse"] .e2-bezel { display:none; }
.e2-stage[data-place="throne"]:is([data-shape="wide"],[data-shape="square"]) { --m:20px; }
/* what a drawer or the big window covers goes out of sight, and comes back when it is uncovered */
.e2-stage :is(.e2-read,.e2-dial,.e2-ember-say,.e2-win,.e2-key,.e2-hung) { transition:opacity .26s .12s; }
.e2-stage [data-under] { visibility:hidden; opacity:0; transition:opacity .12s,visibility 0s .12s; }
.e2-stage .short, .e2-when { display:none; } .e2-when { font-style:normal; }

/* Ember: the whole of her is the talk control. She is as tall as her box allows, or as wide, whichever is less */
.e2-ember-box { position:absolute; left:calc(50% - var(--win-w) / 2); width:var(--win-w); top:8px; bottom:calc(var(--m) + var(--hold) + 4px); pointer-events:none; container-type:size; }
.e2-stage .e2-orb.e2-ember { position:absolute; --oh:min(calc(100cqh / var(--hero-fit,.945)),calc(100cqw / var(--hero-aspect,.8))); height:var(--oh); width:calc(var(--oh) * var(--hero-aspect,.8)); aspect-ratio:auto; left:calc(50% - var(--oh) * var(--hero-aspect,.8) / 2); bottom:calc(var(--oh) * (var(--hero-fit,.945) - 1)); margin:0; border-radius:46% 46% 16% 16% / 30% 30% 10% 10%; pointer-events:auto; cursor:pointer; display:block; }
.e2-stage .e2-hero-still { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; transition:opacity .7s,filter .5s; pointer-events:none; }
.e2-ember-say { position:absolute; left:0; right:0; bottom:9px; margin:0 auto; width:max-content; max-width:92%; padding:7px 18px; font:700 12px/1.2 var(--e-disp); letter-spacing:.18em; text-transform:uppercase; color:var(--s-odo); text-shadow:0 0 10px rgba(255,140,50,.55); white-space:nowrap; pointer-events:none; }
.e2-stage[data-phase="error"] .e2-ember-say { color:#ffb09a; }
.e2-stage .e2-orb.e2-ember:focus-visible { outline:none; } .e2-stage .e2-orb.e2-ember:focus-visible + .e2-ember-say { outline:2px solid var(--e-focus); outline-offset:4px; }

/* readings: what matters now on one side, the instruments on the other */
.e2-col { position:absolute; top:calc(var(--m) + 8px); width:var(--col); display:flex; flex-direction:column; gap:clamp(10px,1.8cqh,16px); }
.e2-col.l { left:var(--m); } .e2-col.r { right:var(--m); }
.e2-stage .e2-read { display:grid; gap:3px; align-content:space-between; text-align:left; min-height:clamp(100px,15cqh,136px); padding:calc(var(--rf) + clamp(5px,1cqh,9px)) calc(var(--rf) + 11px) calc(var(--rf) + clamp(6px,1.1cqh,10px)); color:var(--e-ink); min-width:0; }
.e2-read-top { font:700 12px/1.2 var(--e-disp); letter-spacing:.16em; text-transform:uppercase; color:var(--e-head); }
.e2-read strong { font:600 18px/1.24 var(--e-body); overflow:hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow-wrap:anywhere; }
.e2-read small { font-size:14px; line-height:1.3; color:var(--e-soft); overflow:hidden; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; }
/* figures on counter wheels */
.e2-odo { display:inline-flex; gap:2px; margin-right:10px; vertical-align:-7px; font:700 30px/1 var(--e-num); font-variant-numeric:tabular-nums; color:var(--s-odo); }
.e2-odo i { font-style:normal; display:block; overflow:hidden; min-width:.76em; padding:5px 3px 4px; text-align:center; border-radius:3px; background:var(--s-wheel,linear-gradient(180deg,#040302,#231710 44%,#3b2918 50%,#1b120b 56%,#040302)); box-shadow:inset 0 0 0 1px var(--s-wheel-edge,#6a4d29),inset 0 3px 4px rgba(0,0,0,.9),0 1px 0 rgba(255,220,160,.16); }
.e2-odo i[data-c="p"] { min-width:0; padding-left:1px; padding-right:1px; background:none; box-shadow:none; }
.e2-odo span { display:block; text-shadow:0 0 12px rgba(255,140,50,.5); animation:e2-roll .55s cubic-bezier(.3,1.25,.5,1) both; }
@keyframes e2-roll { from { transform:translateY(-70%); opacity:.2; } to { transform:none; opacity:1; } }
@media (prefers-reduced-motion:reduce) { .e2-odo span { animation:none; } }
.e2-read.r-now strong { font-size:15px; color:var(--e-soft); } .e2-read.r-now[data-state="busy"] .e2-odo { animation:e2-blink 1s ease-in-out infinite; }
.e2-stage .e2-read:disabled { opacity:1; }
/* Brady, 2026-12-23, on the Next plate: "Just make that text smaller." The same in every place, whatever size a place gives its other titles. */
.e2-stage.e2-stage.e2-stage .e2-col .e2-read.r-next strong { font-size:14px; } .e2-stage.e2-stage.e2-stage[data-shape="wide"] .e2-col .e2-read.r-next strong { font-size:clamp(13.5px,.9cqw,18px); } .e2-stage.e2-stage.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-col .e2-read.r-next strong { font-size:13px; }
.e2-dial { flex:none; align-self:center; width:var(--dial); height:var(--dial); --dial:clamp(96px,15cqh,170px); display:grid; place-items:end center; padding-bottom:calc(var(--dial) * .2); pointer-events:none; }
.e2-dial b { font:700 12px/1 var(--e-disp); letter-spacing:.2em; text-transform:uppercase; color:#3a2410; }
@container (max-height:800px) { .e2-stage:is([data-shape="wide"],[data-shape="square"]) .e2-read small { -webkit-line-clamp:1; } }
/* a plate too short for its two lines (the shell measures it): one whole line, closer set, on smaller wheels */
.e2-stage[data-shape] .e2-col .e2-read[data-brief] strong { -webkit-line-clamp:1; } .e2-stage[data-shape] .e2-col .e2-read[data-brief] small { -webkit-line-clamp:1; }
.e2-stage:is([data-shape="wide"],[data-shape="square"]):not([data-place="valves"]) .e2-col .e2-read[data-brief] { padding-top:calc(var(--rf) + 3px); padding-bottom:calc(var(--rf) + 4px); gap:1px; }
.e2-stage:is([data-shape="wide"],[data-shape="square"]) .e2-col .e2-read[data-brief] .e2-odo { font-size:22px; vertical-align:-5px; } .e2-stage:is([data-shape="wide"],[data-shape="square"]) .e2-col .e2-read[data-brief] .e2-odo i { padding:3px 2px 2px; }
/* the flagship on a computer: the three readings are one height, type and wheels grow with the screen, and the time's wheels are sized to fit their column with AM beside them */
.e2-stage[data-place="throne"]:is([data-shape="wide"],[data-shape="square"]) .e2-col.l { display:grid; grid-auto-rows:1fr; }
.e2-stage[data-place="throne"]:is([data-shape="wide"],[data-shape="square"]) .e2-read.r-now strong { white-space:nowrap; }
.e2-stage[data-place="throne"][data-shape="wide"] .e2-read-top { font-size:clamp(12px,.82cqw,15px); } .e2-stage[data-place="throne"][data-shape="wide"] .e2-read strong { font-size:clamp(18px,1.25cqw,24px); }
.e2-stage[data-place="throne"][data-shape="wide"] .e2-read small { font-size:clamp(14px,.95cqw,17px); } .e2-stage[data-place="throne"][data-shape="wide"] .e2-read.r-now strong { font-size:clamp(15px,1cqw,19px); }
.e2-stage[data-place="throne"][data-shape="wide"] .e2-odo { font-size:clamp(30px,2cqw,38px); } .e2-stage[data-place="throne"][data-shape="wide"] .e2-key { font-size:clamp(15px,1cqw,18px); }
.e2-stage[data-place="throne"][data-shape="wide"] .e2-read.r-now .e2-odo { font-size:max(18px,min(calc(((100cqw - min(940px,62cqw)) / 2 - 146px) / 3.6),clamp(30px,2cqw,38px))); }
.e2-stage[data-place="throne"][data-shape="square"] .e2-read.r-now .e2-odo { font-size:max(18px,min(calc((clamp(178px,22cqw,240px) - 104px) / 3.5),30px)); }

/* the text window */
.e2-win { position:absolute; left:calc(50% - var(--win-w) / 2); width:var(--win-w); bottom:var(--m); height:var(--win-h); display:flex; flex-direction:column; gap:8px; padding:var(--wf); min-height:0; }
.e2-rail { position:relative; z-index:1; flex:none; display:flex; align-items:center; gap:8px; height:30px; }
.e2-rail.top { margin:calc(var(--wf) * -1 - 2px) 14px 0; } .e2-rail.bottom { margin:0 14px calc(var(--wf) * -1 - 2px); }
.e2-rail-gap { flex:1; min-width:0; }
.e2-stage .e2-pin { flex:none; height:30px; padding:0 12px; display:inline-flex; align-items:center; gap:6px; font:600 13px/1 var(--e-body); letter-spacing:.01em; color:var(--e-ink); white-space:nowrap; cursor:pointer; }
.e2-pin.sq { width:32px; padding:0; justify-content:center; font-family:var(--e-disp); } .e2-pin.sq.big { font-size:17px; } .e2-sizes { display:inline-flex; gap:6px; }
.e2-pin[aria-pressed="true"] { color:var(--s-odo); text-shadow:0 0 10px rgba(255,150,60,.7); }
.e2-pin.pick { padding-right:0; } .e2-pin.pick span { color:var(--e-soft); font-weight:500; } .e2-pin.pick select { appearance:none; -webkit-appearance:none; background:none; border:0; align-self:stretch; padding:0 12px 0 2px; margin:0; max-width:170px; font:inherit; line-height:1.5; color:inherit; cursor:pointer; text-overflow:ellipsis; }
.e2-stage select option { background:#1a120b; color:#f6ead7; }
.e2-hint { font-size:13px; line-height:20px; color:var(--e-ink); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; padding:3px 10px; border-radius:4px; background:rgba(8,5,3,.92); }
.e2-win .e2-thread { flex:1; min-height:0; overflow-y:auto; overscroll-behavior:contain; display:flex; flex-direction:column; gap:14px; padding:4px 12px 2px; scrollbar-width:thin; scrollbar-color:#7a5a30 transparent; --e-read:18px; outline-offset:-2px; }
.e2-win[data-size="0"] .e2-thread { --e-read:16px; } .e2-win[data-size="2"] .e2-thread { --e-read:21px; } .e2-win[data-size="3"] .e2-thread { --e-read:25px; }
.e2-win .e2-try { gap:10px; align-content:start; } .e2-win .e2-try p { font-size:17px; line-height:1.4; margin:0; max-width:none; color:var(--e-soft); }
.e2-win .e2-try .e2-hello { font:700 21px/1.15 var(--e-disp); letter-spacing:.04em; color:var(--e-head); margin-right:8px; }
.e2-stage .e2-thread .e2-chip { background:linear-gradient(180deg,#3b2a1b,#21160d); border:1px solid #8a6535; box-shadow:inset 0 1px 0 rgba(255,222,160,.22),0 2px 5px rgba(0,0,0,.6); border-radius:6px; }
.e2-win .e2-chips { margin:2px 0 0; } .e2-win .e2-asked p { font-size:var(--e-read); } .e2-win .e2-caption { margin-top:auto; padding:6px 0 0; }
.e2-voice-pick { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:10px; align-items:end; } .e2-voice-pick .e2-btn { min-width:104px; }
/* A short window (a 13-inch laptop with the browser's bars showing): the greeting and three suggestions share one line instead of being cut in half. */
@container (max-height:890px) { .e2-stage:is([data-place="engine"],[data-place="footlights"],[data-place="silo"]):is([data-shape="wide"],[data-shape="square"]) .e2-try { display:flex; flex-wrap:nowrap; align-items:center; gap:14px; overflow:hidden; } .e2-stage:is([data-place="engine"],[data-place="footlights"],[data-place="silo"]):is([data-shape="wide"],[data-shape="square"]) .e2-try :is(.e2-below,.e2-chip:nth-child(4)) { display:none; } .e2-stage:is([data-place="engine"],[data-place="footlights"],[data-place="silo"]):is([data-shape="wide"],[data-shape="square"]) .e2-try .e2-chips { flex-wrap:nowrap; margin:0; } .e2-stage:is([data-place="engine"],[data-place="footlights"],[data-place="silo"]):is([data-shape="wide"],[data-shape="square"]) .e2-try .e2-hello { white-space:nowrap; margin:0; font-size:19px; } .e2-stage:is([data-place="engine"],[data-place="footlights"],[data-place="silo"]):is([data-shape="wide"],[data-shape="square"]) .e2-try .e2-chip { white-space:nowrap; } }
@container (max-height:760px) { .e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-try { display:flex; flex-wrap:nowrap; align-items:center; gap:14px; overflow:hidden; } .e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-try :is(.e2-below,.e2-chip:nth-child(4)) { display:none; } .e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-try .e2-chips { flex-wrap:nowrap; margin:0; } .e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-try .e2-hello { white-space:nowrap; margin:0; font-size:19px; } .e2-stage[data-place="maps"]:is([data-shape="wide"],[data-shape="square"]) .e2-try .e2-chip { white-space:nowrap; } }
@container (max-height:760px) { .e2-stage[data-place="cipher"]:is([data-shape="wide"],[data-shape="square"]) .e2-try .e2-chip:nth-child(4) { display:none; } }      /* no room for a second row of suggestions */
.e2-voice-slot:empty { display:none; } .e2-stage .e2-voice-slot .foreground-voice { margin:0; padding:6px 10px; background:rgba(8,5,3,.6); border:1px solid var(--e-line); border-radius:8px; box-shadow:none; }
.e2-stage .e2-timer { position:relative; top:auto; z-index:auto; flex:none; border:1px solid var(--e-line); border-radius:8px; overflow:hidden; }
.e2-compose { flex:none; display:flex; align-items:flex-end; gap:10px; }
.e2-stage .e2-box { flex:1; min-width:0; min-height:54px; max-height:42cqh; padding:14px 16px; font:400 17px/1.45 var(--e-body); color:var(--e-ink); background:rgba(5,3,2,.78); border:1px solid #8a6535; border-radius:8px; resize:none; box-shadow:inset 0 2px 12px #000,0 1px 0 rgba(255,220,160,.14); }
.e2-box::placeholder { color:var(--e-ph); opacity:1; } .e2-stage .e2-box:focus { outline:none; border-color:#ffb46b; box-shadow:inset 0 2px 12px #000,0 0 0 2px rgba(255,150,70,.6),0 0 28px rgba(255,120,40,.34); }
.e2-stage .e2-send { flex:none; min-width:96px; height:54px; padding:0 18px; font:700 15px/1 var(--e-disp); letter-spacing:.12em; text-transform:uppercase; color:#fff1dd; text-shadow:0 1px 2px rgba(0,0,0,.8); text-align:center; }
.e2-stage .e2-send:disabled { opacity:1; color:#e2c3a6; }

/* the dock: ten keys, two chests */
.e2-chest { position:absolute; bottom:var(--m); width:var(--col); height:var(--rest); display:grid; grid-template-rows:repeat(5,minmax(0,1fr)); gap:8px; }
.e2-chest.a { left:var(--m); } .e2-chest.b { right:var(--m); }
.e2-stage .e2-key { display:flex; align-items:center; min-width:0; padding:0 12px 0 34px; font:600 15px/1.1 var(--e-body); letter-spacing:.03em; color:var(--e-ink); white-space:nowrap; overflow:hidden; }
.e2-key[aria-expanded="true"] { color:var(--s-odo); }
/* what a key can tell before it is opened: a figure on small wheels at its far end, where the key is long enough for one */
.e2-key-v { display:none; margin-left:auto; padding-left:10px; white-space:nowrap; } .e2-key-v u { text-decoration:none; font:700 20px/1 var(--e-body); color:var(--s-odo); margin-left:3px; vertical-align:5px; } .e2-key .e2-odo { margin:0; font-size:19px; vertical-align:0; } .e2-key .e2-odo i { padding:4px 3px 3px; }
.e2-stage[data-place="throne"][data-shape="wide"] .e2-key-v { display:block; } .e2-stage[data-place="throne"][data-shape="wide"] .e2-key { padding-right:17px; }
@container (max-width:1500px) { .e2-stage[data-place="throne"][data-shape="wide"] .e2-hint { display:none; } }      /* no room for the whole sentence: none of it */
.e2-console { position:absolute; left:-40px; right:-40px; bottom:-40px; height:calc(var(--m) + var(--rest) + 62px); pointer-events:none; }
.e2-post { position:absolute; top:-40px; bottom:calc(var(--m) + var(--rest) + 14px); width:14px; pointer-events:none; } .e2-post.l { left:calc(var(--m) + 24px); } .e2-post.r { right:calc(var(--m) + 24px); }

/* the drawer: every tool opens here and nothing leaves the page. On a computer it covers the instruments, never the readings */
.e2-drawer { position:absolute; right:var(--m); top:var(--m); bottom:calc(var(--m) + var(--hold) + 14px); width:var(--dw); display:flex; flex-direction:column; padding:var(--df); outline:none; min-height:0; }
.e2-stage:not([data-live]) .e2-drawer[data-stage-open="0"] { display:none; }
.e2-drawer-head { flex:none; display:flex; align-items:center; gap:10px; min-height:46px; padding:2px 2px 6px 14px; border-bottom:1px solid var(--e-line); }
.e2-drawer-head h2 { flex:1; font:700 19px/1.2 var(--e-disp); letter-spacing:.07em; color:var(--e-head); }
.e2-drawer-body { flex:1; min-height:0; overflow-y:auto; overscroll-behavior:contain; padding:14px 14px 18px; display:grid; gap:20px; align-content:start; scrollbar-width:thin; scrollbar-color:#7a5a30 transparent; }
.e2-drawer .e2-block { background:none; border:0; box-shadow:none; padding:0; border-radius:0; } .e2-drawer .e2-goalroom, .e2-drawer .e2-inline, .e2-drawer .e2-more { display:grid; gap:18px; min-width:0; }
.e2-drawer[data-tool="day"] [data-block="plan"] > .e2-head h2, .e2-drawer[data-tool="needs"] [data-block="needs"] > .e2-head h2, .e2-drawer[data-tool="mix"] [data-block="mix"] > .e2-head h2, .e2-drawer[data-tool="counts"] [data-block="counts"] > .e2-head h2, .e2-drawer[data-tool="outside"] [data-block="out"] > .e2-head h2, .e2-drawer[data-tool="kit"] [data-block="kit"] > .e2-head h2 { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); }
.e2-drawer :is(.e2-row2,.e2-goals,.e2-seven) { grid-template-columns:minmax(0,1fr); } .e2-drawer .e2-skin-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
.e2-drawer .e2-row3 { grid-template-columns:repeat(2,minmax(0,1fr)); align-items:end; } .e2-drawer .e2-row3 > :first-child { grid-column:1/-1; }
.e2-drawer:not([data-broad]) .e2-block[data-block="week-add"] > :is(.e2-add,.e2-acts) { grid-column:1/-1; grid-row:auto; } .e2-drawer:not([data-broad]) .e2-block[data-block="week-add"] > .e2-acts { margin-top:10px; }
.e2-drawer .e2-inline > section { padding:2px 0 16px; border-bottom:1px solid var(--e-line); } .e2-drawer .e2-inline > section:last-child { border:0; } .e2-drawer h3 { font:var(--e-hw) 17px/1.3 var(--e-disp); color:var(--e-head); margin:6px 0 4px; }
/* a broad drawer (one that is wider than it is tall) lays its tools out side by side */
.e2-drawer[data-broad] .e2-drawer-body { grid-template-columns:repeat(2,minmax(0,1fr)); column-gap:30px; } .e2-drawer[data-broad] .e2-drawer-body > :only-child { grid-column:1/-1; }
.e2-drawer[data-broad] .e2-seven { grid-template-columns:repeat(4,minmax(0,1fr)); } .e2-drawer[data-broad] .e2-skin-grid { grid-template-columns:repeat(4,minmax(0,1fr)); } .e2-drawer[data-broad] :is(.e2-row2,.e2-goals,.e2-inline,.e2-rooms) { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); column-gap:30px; }
.e2-drawer[data-broad] .e2-inline > section { border:0; }
.e2-strip output[data-none="true"] { color:var(--e-soft); }
.e2-others { color:var(--e-soft); } .e2-needs.quiet { opacity:.86; }
.e2-stage .e2-skins.brief .e2-skin-grid { grid-template-columns:repeat(3,minmax(0,1fr)); gap:8px; } .e2-stage .e2-drawer[data-broad] .e2-skins.brief .e2-skin-grid { grid-template-columns:repeat(4,minmax(0,1fr)); } .e2-stage .e2-skins.brief .e2-skin { padding:5px; } .e2-stage .e2-skins.brief .e2-skin b { font-size:13px; line-height:1.25; }
.e2-stage .e2-mini { aspect-ratio:8/5; object-fit:cover; background:#120c07; height:auto; }
.e2-stage .e2-toast { position:absolute; bottom:calc(var(--m) + var(--win-h) + 14px); z-index:20; }
.e2-stage .e2-veil { position:absolute; inset:0; padding:8px; } .e2-stage .e2-sheet { max-height:100%; box-shadow:inset 0 0 0 2px #2b1b0d,inset 0 0 0 5px var(--s-brass),inset 0 0 0 6px var(--s-brass-lo),0 18px 50px rgba(0,0,0,.7); border:0; padding:6px; }

/* still: the same furniture, painted plainly, until the engine draws it (and where it cannot) */
.e2-stage:not([data-live]) :is(.e2-win,.e2-drawer) { background:var(--s-plate); border-radius:13px; box-shadow:inset 0 0 0 2px #2b1b0d,inset 0 0 0 calc(var(--wf) - 5px) var(--s-brass),inset 0 0 0 calc(var(--wf) - 3px) var(--s-brass-hi),inset 0 0 0 var(--wf) var(--s-brass-lo),0 12px 34px rgba(0,0,0,.62); }
.e2-stage:not([data-live]) .e2-drawer { box-shadow:inset 0 0 0 2px #2b1b0d,inset 0 0 0 calc(var(--df) - 5px) var(--s-brass),inset 0 0 0 calc(var(--df) - 3px) var(--s-brass-hi),inset 0 0 0 var(--df) var(--s-brass-lo),0 16px 44px rgba(0,0,0,.7); }
.e2-stage:not([data-live]) .e2-read { background:var(--s-plate); border-radius:11px; box-shadow:inset 0 0 0 2px #2b1b0d,inset 0 0 0 calc(var(--rf) - 4px) var(--s-brass),inset 0 0 0 calc(var(--rf) - 2px) var(--s-brass-hi),inset 0 0 0 var(--rf) var(--s-brass-lo),0 10px 28px rgba(0,0,0,.6); }
.e2-stage:not([data-live]) :is(.e2-key,.e2-pin) { background:linear-gradient(180deg,#3a2a1b,#1a110a); border-radius:7px; box-shadow:inset 0 0 0 1px #2b1b0d,inset 0 0 0 3px var(--s-brass),inset 0 0 0 4px var(--s-brass-lo),0 3px 8px rgba(0,0,0,.6); }
.e2-stage:not([data-live]) .e2-send { background:linear-gradient(180deg,#8f3515,#5c1a08); border-radius:8px; box-shadow:inset 0 0 0 1px #2b1b0d,inset 0 0 0 4px #b5713c,inset 0 0 0 5px #3a1a0a,0 3px 9px rgba(0,0,0,.6); }
.e2-stage:not([data-live]) .e2-ember-say { background:#120c07; border-radius:5px; box-shadow:0 2px 6px rgba(0,0,0,.6),inset 0 0 0 1px #2b1b0d,inset 0 0 0 3px var(--s-brass); }
.e2-stage:not([data-live]) .e2-dial { display:none; }
.e2-stage:not([data-live]) .e2-console { background:linear-gradient(180deg,#2a1e15,#0c0806 30%); box-shadow:inset 0 2px 0 #6a5236,0 -10px 30px rgba(0,0,0,.5); }
.e2-stage:not([data-live]) .e2-post { background:linear-gradient(90deg,#3a2a1b,#8a6a3c 40%,#2a1d12); }
.e2-stage:not([data-live]) .e2-key[aria-expanded="true"] { box-shadow:inset 0 0 0 1px #2b1b0d,inset 0 0 0 3px #ffb46b,0 0 14px rgba(255,130,50,.5); }
.e2-stage:not([data-live])[data-phase="listening"] .e2-hero-still { filter:brightness(.8) saturate(.8); } .e2-stage:not([data-live])[data-phase="thinking"] .e2-hero-still { filter:brightness(1.08) saturate(1.2); }
.e2-stage:not([data-live])[data-phase="speaking"] .e2-hero-still { filter:brightness(1.28) saturate(1.3); } .e2-stage:not([data-live])[data-phase="error"] .e2-hero-still { filter:brightness(.5) saturate(.3); }

/* ---- a squarer window: the text window runs the full width and the keys are one row under it ---- */
.e2-stage[data-shape="square"] { --win-w:calc(100% - var(--m) * 2); --rest:clamp(214px,28.5cqh,300px); --chat:clamp(300px,44cqh,480px); --key-h:46px; --dock:calc(var(--key-h) + 10px); --col:clamp(178px,22cqw,240px); --dw:clamp(330px,40cqw,440px); }
.e2-stage[data-shape="square"] .e2-win { bottom:calc(var(--m) + var(--dock)); }
.e2-stage[data-shape="square"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--dock)); }
.e2-stage[data-shape="square"] .e2-ember-box { left:0; width:100%; bottom:calc(var(--m) + var(--dock) + var(--hold) + 4px); }
.e2-stage[data-shape="square"] .e2-chest { height:var(--key-h); width:calc(50% - var(--m) - 4px); display:flex; }      /* a row of keys: each as wide as its word needs, the rest shared out */
.e2-stage[data-shape="square"] .e2-key { flex:1 1 auto; padding:0 4px 0 27px; font-size:14px; } .e2-stage[data-shape="square"] .e2-key .full { display:none; } .e2-stage[data-shape="square"] .e2-key .short { display:inline; }
.e2-stage[data-shape="square"] .e2-console { height:calc(var(--m) + var(--dock) + var(--rest) + 62px); }
.e2-stage[data-shape="square"] .e2-post { bottom:calc(var(--m) + var(--dock) + var(--rest) + 14px); }
.e2-stage[data-shape="square"] .e2-drawer { bottom:calc(var(--m) + var(--dock) + var(--hold) + 14px); }
.e2-stage[data-shape="square"] .e2-toast { bottom:calc(var(--m) + var(--dock) + var(--win-h) + 14px); }
.e2-stage[data-shape="square"] .e2-hint { display:none; }
/* the flagship in a squarer window: the big window leaves the readings alone, and she steps aside for the drawer */
.e2-stage[data-place="throne"][data-shape="square"][data-tall="true"] .e2-win { left:calc(var(--m) + var(--col) + 10px); width:calc(100% - var(--m) * 2 - var(--col) - 10px); }
.e2-stage[data-place="throne"][data-shape="square"][data-drawer="open"] .e2-ember-box { left:calc(var(--m) + var(--col) + 12px); width:calc(100% - var(--m) * 2 - var(--col) - var(--dw) - 24px); }

/* ---- small screens: thinner frames, bigger targets, the three readings in a row, the drawer in the window's place ---- */
.e2-stage:is([data-shape="tall"],[data-shape="low"]) { --m:8px; --key-h:50px; --read-h:92px; --wf:var(--stage-window-s-frame,13px); --rf:var(--stage-reading-s-frame,8px); --df:var(--stage-drawer-s-frame,11px); }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) :is(.e2-col.r,.e2-post) { display:none; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-col.l { flex-direction:row; gap:6px; height:var(--read-h); width:calc(100% - var(--m) * 2); }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-read { flex:1; min-height:0; padding:calc(var(--rf) + 5px) calc(var(--rf) + 6px) calc(var(--rf) + 4px); gap:1px; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-read strong { font-size:14px; line-height:1.2; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-read small { font-size:12px; line-height:1.3; -webkit-line-clamp:1; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-read .full { display:none; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-read .short { display:inline; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-read-top { font-size:12px; letter-spacing:.08em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-odo { font-size:18px; margin-right:6px; vertical-align:-5px; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-odo i { padding:3px 2px 2px; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) :is(.e2-win,.e2-drawer) { width:auto; height:auto; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-win { gap:6px; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-rail { height:44px; gap:6px; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-rail.top { margin:calc(var(--wf) * -1 - 4px) 4px -6px; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-rail.bottom { margin:-6px 4px calc(var(--wf) * -1 - 4px); }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-pin { height:44px; padding:0 10px; font-size:14px; flex:0 1 auto; min-width:0; overflow:hidden; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-pin.sq { width:44px; flex:none; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-pin.pick span, .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-hint { display:none; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-pin.pick select { max-width:104px; padding:0 8px 0 0; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-win .e2-thread { padding:2px 6px; gap:10px; --e-read:17px; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-thread .e2-chip { min-height:44px; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-win .e2-try p { font-size:16px; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-win .e2-try .e2-hello { font-size:19px; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-box { font-size:17px; padding:12px 12px; min-height:50px; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-send { min-width:76px; height:50px; padding:0 10px; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-chest { height:var(--key-h); grid-template-rows:none; gap:6px; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-chest.a { display:flex; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-chest.b { grid-template-columns:minmax(0,1fr); }      /* four keys, each as wide as its word needs and the rest shared out, so no word reaches the far edge of its plate */
.e2-stage:is([data-shape="tall"],[data-shape="low"]) :is(.k-week,.k-mix,.k-counts,.k-outside,.k-kit) { display:none; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-key { flex:1 1 auto; padding:0 8px 0 24px; font-size:clamp(12.5px,3.5cqw,14px); letter-spacing:0; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-key .full { display:none; } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-key .short { display:inline; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-drawer .e2-skin-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } .e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-drawer-body { padding:10px 8px 14px; }
.e2-stage:is([data-shape="tall"],[data-shape="low"]) .e2-ember-say { font-size:12px; padding:5px 12px; bottom:4px; letter-spacing:.12em; }

/* ---- a phone held upright: Ember on top, the readings in a row, the window, then five keys ---- */
.e2-stage[data-shape="tall"] { --ember-h:38%; --top:env(safe-area-inset-top,0px); --bot:env(safe-area-inset-bottom,0px); }
.e2-stage[data-shape="tall"]:is([data-chat="true"],[data-talking="true"]) { --ember-h:30%; } .e2-stage[data-shape="tall"][data-tall="true"] { --ember-h:17%; }
.e2-stage[data-shape="tall"] .e2-ember-box { left:0; width:100%; top:var(--top); bottom:auto; height:var(--ember-h); }
.e2-stage[data-shape="tall"] .e2-col.l { top:calc(var(--top) + var(--ember-h) + 6px); }
.e2-stage[data-shape="tall"] :is(.e2-win,.e2-drawer) { left:var(--m); right:var(--m); top:calc(var(--top) + var(--ember-h) + var(--read-h) + 14px); bottom:calc(var(--m) + var(--key-h) + 10px + var(--bot)); }
.e2-stage[data-shape="tall"] .e2-chest { bottom:calc(var(--m) + var(--bot)); } .e2-stage[data-shape="tall"] .e2-chest.a { width:calc((100% - var(--m) * 2 - 24px) * 4 / 5 + 18px); } .e2-stage[data-shape="tall"] .e2-chest.b { width:calc((100% - var(--m) * 2 - 24px) / 5); }
.e2-stage[data-shape="tall"] .e2-console { height:calc(var(--m) + var(--key-h) + 56px + var(--bot)); }
.e2-stage[data-shape="tall"] .e2-toast { bottom:calc(var(--m) + var(--key-h) + 20px + var(--bot)); }
.e2-stage[data-shape="tall"] .e2-rail.top .e2-sizes { display:none; }
.e2-stage[data-kb="true"] { --ember-h:22%; } .e2-stage[data-kb="true"] :is(.e2-col,.e2-chest,.e2-console) { display:none; }
.e2-stage[data-shape="tall"][data-kb="true"] :is(.e2-win,.e2-drawer) { top:calc(var(--top) + var(--ember-h) + 6px); bottom:var(--m); }

/* ---- a phone on its side: Ember on the left, everything else on the right ---- */
.e2-stage[data-shape="low"] { --m:6px; --key-h:44px; --read-h:60px; --left:35%; }
.e2-stage[data-shape="low"] .e2-ember-box { left:0; width:var(--left); top:0; bottom:0; }
.e2-stage[data-shape="low"] .e2-col.l { top:var(--m); left:calc(var(--left) + 4px); width:calc(100% - var(--left) - 4px - var(--m)); }
.e2-stage[data-shape="low"] .e2-read small { display:none; } .e2-stage[data-shape="low"] .e2-when { display:inline; } .e2-stage[data-shape="low"] .e2-read strong { -webkit-line-clamp:1; }
.e2-stage[data-shape="low"] .e2-odo { font-size:16px; vertical-align:-3px; } .e2-stage[data-place="icehouse"][data-shape="low"] .e2-odo i { padding-top:4px; padding-bottom:0; }
.e2-stage[data-shape="low"] :is(.e2-win,.e2-drawer) { left:calc(var(--left) + 4px); right:var(--m); top:calc(var(--m) + var(--read-h) + 8px); bottom:calc(var(--m) + var(--key-h) + 8px); }
.e2-stage[data-shape="low"]:is([data-tall="true"],[data-talking="true"]) .e2-win { top:var(--m); } .e2-stage[data-shape="low"]:is([data-tall="true"],[data-talking="true"]) .e2-col { display:none; }
.e2-stage[data-shape="low"] .e2-chest.a { left:calc(var(--left) + 4px); width:calc((100% - var(--left) - 4px - var(--m) - 24px) * 4 / 5 + 18px); } .e2-stage[data-shape="low"] .e2-chest.b { width:calc((100% - var(--left) - 4px - var(--m) - 24px) / 5); }
.e2-stage[data-shape="low"] .e2-console { left:calc(var(--left) - 6px); height:calc(var(--m) + var(--key-h) + 52px); }
.e2-stage[data-shape="low"] .e2-win .e2-try p:not(.e2-hello) { display:none; }
.e2-stage[data-shape="low"] .e2-toast { bottom:calc(var(--m) + var(--key-h) + 14px); }

/* ============ place 2: the ice house ============
   Ember is the stove on the right; the logbook (paper, dark ink) lies bottom left under the window with the
   northern lights; the readings hang from the rafters; the keys are one row under the logbook. The drawer is a
   shutter that swings shut over the window, between the readings and the logbook, and the logbook makes room. */
html[data-e2="icehouse"] { --e-body:"Zilla Slab",Georgia,"Times New Roman",serif; --e-disp:"Special Elite","Courier New",monospace; --e-num:"Special Elite","Courier New",monospace; --e-hw:400; --e-hs:19px;
  --e-bg:#070c10; --e-ink:#eef3f1; --e-soft:#cfdada; --e-head:#a5e6d6; --e-line:#34474d; --e-rule:#22323a; --e-hot:#ff8a3d; --e-hot-ink:#1d0a02; --e-hot-text:#ffa565; --e-focus:#9fe8d8;
  --e-card:#0d151a; --e-card-solid:#0d151a; --e-sheet:#0d151a; --e-edge:1px solid #4a6068; --e-lift:none; --e-r:6px; --e-br:5px; --e-ir:5px; --e-cr:5px; --e-pad:14px;
  --e-key:#18242b; --e-key-edge:1px solid #4a6068; --e-in:#060b0f; --e-in-edge:1px solid #44595f; --e-ph:#a9babb; --e-off:#1c2a30; --e-ok:#5fd6bd; --e-ok-ink:#04201a; --e-ok-text:#9fe0d2; --e-warn:#ff8a3d; --e-bad:#ff5a48; --e-slot:#03070a;
  --e-cap:linear-gradient(180deg,#d6dede,#7c8a8c 48%,#4a5658 52%,#aab6b8); --e-cap-line:#10181b; --e-mine:#173039; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#e8f1ee; --e-toast-ink:#0b1417; --a-none:#7c8c8e;
  --still:url(assets/ember/stage/places/icehouse/still.webp); --hero-aspect:.6667; --hero-k:1.08; --hero-up:.055; --hero-cx:.55;
  --stage-window-frame:20px; --stage-window-s-frame:11px; --stage-reading-frame:12px; --stage-reading-s-frame:7px; --stage-drawer-frame:16px; --stage-drawer-s-frame:10px;
  --s-plate:linear-gradient(180deg,rgba(13,22,27,.95),rgba(7,12,16,.97)); --s-brass:#5c4630; --s-brass-hi:#8a6c4a; --s-brass-lo:#1c140c; --s-odo:#b9f3e4;
  --s-wheel:linear-gradient(180deg,#020507,#0f1b21 44%,#1b2c34 50%,#0c161b 56%,#020507); --s-wheel-edge:#3e545c; }
/* her picture inside her box, the same sum as heroRect() in the scene: --hero-k of the box's height, --hero-up of her own height above its top, centred at --hero-cx */
.e2-stage[data-place="icehouse"] .e2-orb.e2-ember { --oh:calc(100cqh * var(--hero-k)); top:calc(var(--oh) * var(--hero-up) * -1); bottom:auto; left:calc(100cqw * var(--hero-cx) - var(--oh) * var(--hero-aspect) / 2); border-radius:30%; }
.e2-stage[data-place="icehouse"] :is(.e2-console,.e2-post,.e2-dial) { display:none; }
.e2-stage[data-place="icehouse"] .e2-read-top, .e2-stage[data-place="icehouse"] .e2-ember-say { letter-spacing:.1em; font-weight:400; }
.e2-stage[data-place="icehouse"] .e2-ember-say { color:var(--s-odo); text-shadow:0 0 10px rgba(80,230,200,.45); font-size:13px; }
.e2-stage[data-place="icehouse"] .e2-odo span { text-shadow:0 0 12px rgba(80,230,200,.45); } .e2-stage[data-place="icehouse"] .e2-odo i { padding-top:7px; padding-bottom:2px; }
.e2-stage[data-place="icehouse"] .e2-read.r-now strong { color:var(--e-ink); }
.e2-stage[data-place="icehouse"] .e2-drawer-body { scrollbar-color:#4a6068 transparent; }
/* the logbook: everything written on it is ink */
.e2-stage[data-place="icehouse"] .e2-win { --e-ink:#1d150d; --e-soft:#45362a; --e-head:#7a2c12; --e-line:#b49f78; --e-rule:#cdbb95; --e-hot:#b8430f; --e-hot-ink:#fff6e8; --e-hot-text:#8f3209; --e-focus:#7a2c12; --e-key:#e2d3ac; --e-key-edge:1px solid #8a744e; --e-in:#f6ecd2; --e-in-edge:1px solid #8a744e; --e-ph:#57473a;
  --e-mine:#e0d0a6; --e-mine-ink:#1d150d; --e-ok-text:#1f5c4c; --e-card:#efe3c4; --e-card-solid:#efe3c4; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; color:var(--e-ink); }
.e2-stage[data-place="icehouse"] .e2-win .e2-thread { scrollbar-color:#8a744e transparent; } .e2-stage[data-place="icehouse"] .e2-win .e2-try .e2-hello { letter-spacing:0; font-weight:400; }
.e2-stage[data-place="icehouse"] .e2-thread .e2-chip { background:rgba(70,48,22,.09); border:1.5px solid #6b563a; box-shadow:none; color:var(--e-ink); border-radius:4px; }
.e2-stage[data-place="icehouse"] .e2-box { background:rgba(255,251,238,.62); border:1.5px solid #6b563a; color:#1d150d; box-shadow:inset 0 2px 6px rgba(70,48,22,.28); }
.e2-stage[data-place="icehouse"] .e2-box:focus { border-color:#7a2c12; box-shadow:inset 0 2px 6px rgba(70,48,22,.28),0 0 0 2px rgba(184,67,15,.55); }
.e2-stage[data-place="icehouse"] .e2-pin { color:#eef3f1; font-family:var(--e-body); } .e2-stage[data-place="icehouse"] .e2-pin.pick span { color:#c3d0d0; } .e2-stage[data-place="icehouse"] .e2-pin[aria-pressed="true"] { color:var(--s-odo); text-shadow:0 0 10px rgba(80,230,200,.6); }
.e2-stage[data-place="icehouse"] .e2-hint { color:#dfe9e7; background:rgba(6,10,13,.9); } .e2-stage[data-place="icehouse"] .e2-voice-slot .foreground-voice { background:rgba(70,48,22,.10); border-color:#8a744e; }
.e2-stage[data-place="icehouse"] .e2-key { font-family:var(--e-body); }
.e2-stage[data-place="icehouse"]:not([data-live]) .e2-win { background:#e6d8b6; }

/* a computer: stove right, everything else in the left three fifths */
.e2-stage[data-place="icehouse"][data-shape="wide"] { --win-w:calc(61cqw - var(--m)); --rest:clamp(228px,31cqh,330px); --chat:clamp(310px,46cqh,500px); --key-h:44px; --hang:clamp(92px,11.5cqh,112px); --dw:var(--win-w); }
.e2-stage[data-place="icehouse"]:is([data-shape="wide"],[data-shape="square"])[data-drawer="open"] { --win-h:var(--rest); --hold:var(--rest); }
.e2-stage[data-place="icehouse"]:is([data-shape="wide"],[data-shape="square"])[data-drawer="open"][data-talking="true"] { --win-h:max(var(--rest),350px); --hold:max(var(--rest),350px); }
.e2-stage[data-place="icehouse"][data-shape="wide"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--key-h) - var(--hang) - 22px); }
.e2-stage[data-place="icehouse"][data-shape="wide"] .e2-ember-box { left:62%; width:38%; top:0; bottom:0; }
.e2-stage[data-place="icehouse"][data-shape="wide"] .e2-win { left:var(--m); bottom:calc(var(--m) + var(--key-h) + 10px); }
.e2-stage[data-place="icehouse"][data-shape="wide"] .e2-chest { height:var(--key-h); width:calc(var(--win-w) / 2 - 4px); display:flex; }
.e2-stage[data-place="icehouse"][data-shape="wide"] .e2-chest.b { right:auto; left:calc(var(--m) + var(--win-w) / 2 + 4px); }
.e2-stage[data-place="icehouse"][data-shape="wide"] .e2-key { flex:1 1 auto; padding:0 4px 0 26px; font-size:15px; }
@container (max-width:1650px) { .e2-stage[data-place="icehouse"][data-shape="wide"] .e2-key .full { display:none; } .e2-stage[data-place="icehouse"][data-shape="wide"] .e2-key .short { display:inline; } }
@container (max-width:1400px) { .e2-stage[data-place="icehouse"][data-shape="wide"] .e2-chest { gap:6px; } .e2-stage[data-place="icehouse"][data-shape="wide"] .e2-key { font-size:14px; padding-left:24px; } }
.e2-stage[data-place="icehouse"]:is([data-shape="wide"],[data-shape="square"]) .e2-col { top:var(--m); flex-direction:row; gap:12px; height:var(--hang); }
.e2-stage[data-place="icehouse"][data-shape="wide"] .e2-col.l { width:calc(var(--win-w) * .75 - 3px); } .e2-stage[data-place="icehouse"][data-shape="wide"] .e2-col.r { right:auto; left:calc(var(--m) + var(--win-w) * .75 + 9px); width:calc(var(--win-w) * .25 - 9px); }
.e2-stage[data-place="icehouse"]:is([data-shape="wide"],[data-shape="square"]) .e2-read { flex:1; min-height:0; padding:calc(var(--rf) + 4px) calc(var(--rf) + 8px); gap:1px; } .e2-stage[data-place="icehouse"]:is([data-shape="wide"],[data-shape="square"]) .e2-read strong { font-size:clamp(17px,1.15cqw,20px); -webkit-line-clamp:1; } .e2-stage[data-place="icehouse"]:is([data-shape="wide"],[data-shape="square"]) .e2-read small { font-size:clamp(14px,.95cqw,16px); -webkit-line-clamp:1; }
.e2-stage[data-place="icehouse"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo { font-size:23px; vertical-align:-6px; }
@container (max-height:800px) { .e2-stage[data-place="icehouse"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo { font-size:19px; vertical-align:-5px; } .e2-stage[data-place="icehouse"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo i { padding-top:5px; padding-bottom:1px; } }
.e2-stage[data-place="icehouse"]:is([data-shape="wide"],[data-shape="square"]) .e2-drawer { left:var(--m); right:auto; top:calc(var(--m) + var(--hang) + 12px); }
.e2-stage[data-place="icehouse"][data-shape="wide"] .e2-drawer { bottom:calc(var(--m) + var(--key-h) + 10px + var(--hold) + 12px); }
.e2-stage[data-place="icehouse"][data-shape="wide"] .e2-toast { left:calc(var(--m) + var(--win-w) / 2); bottom:calc(var(--m) + var(--key-h) + var(--win-h) + 24px); }
.e2-stage[data-place="icehouse"][data-shape="wide"] .e2-hint { display:none; }
/* squarer: the readings hang across the top, the stove stands right of centre and moves over for the shutter */
.e2-stage[data-place="icehouse"][data-shape="square"] { --hang:clamp(94px,10.5cqh,108px); --hero-k:1.1494; --hero-up:.10; --hero-cx:.62; }
.e2-stage[data-place="icehouse"][data-shape="square"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--dock) - var(--hang) - 12px); }
.e2-stage[data-place="icehouse"][data-shape="square"] .e2-col.l { width:calc((100% - var(--m) * 2) * .75 - 3px); } .e2-stage[data-place="icehouse"][data-shape="square"] .e2-col.r { width:calc((100% - var(--m) * 2) * .25 - 9px); }
.e2-stage[data-place="icehouse"][data-shape="square"] .e2-ember-box { top:0; }
.e2-stage[data-place="icehouse"][data-shape="square"][data-drawer="open"] .e2-ember-box { left:8%; }
.e2-stage[data-place="icehouse"][data-shape="square"] .e2-drawer { bottom:calc(var(--m) + var(--dock) + var(--hold) + 12px); }
/* a phone upright: the stove's body fills the top. On its side: the whole stove on the left */
.e2-stage[data-place="icehouse"][data-shape="tall"] { --hero-k:2.5; --hero-up:.305; --hero-cx:.5; }
`;

// Every later place keeps its own stylesheet in its own file, 93-place-<id>.jsx, which adds itself here.
// They all come after the shared rules above. 99-css.jsx joins everything into E2_CSS.
const E2_CSS_PLACES = [];
