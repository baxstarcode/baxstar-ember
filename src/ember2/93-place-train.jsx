/* ============================================================
   EMBER — PLACE 4: THE NIGHT TRAIN
   The cab of a locomotive at speed, at night. Her face is the firebox door in the middle of the backhead. A
   wall with two windows stands at each end of the screen, so on a computer the four readings hang in a row
   under the roof instead of down the sides, and both walls stay in sight. The furniture is black iron and
   slate; the order board (the text window) is framed in dull brass.
   The scene (assets/ember/stage/places/train/scene.mjs) repeats one sum of this sheet: where her picture
   sits in her box (--hero-fit). Frame widths repeat its skins.
   ============================================================ */
E2_CSS_PLACES.push(`
html[data-e2="train"] { --e-body:"Barlow","Inter",system-ui,sans-serif; --e-disp:"Oswald","Barlow Condensed","Arial Narrow",sans-serif; --e-num:"Oswald","Arial Narrow",sans-serif; --e-hw:500; --e-hs:20px;
  --e-bg:#070605; --e-ink:#f5eddb; --e-soft:#d6cab2; --e-head:#eccb8c; --e-line:#4d4437; --e-rule:#342d24; --e-hot:#ff8f3f; --e-hot-ink:#1d0d02; --e-hot-text:#ffb074; --e-focus:#ffd9a0;
  --e-card:#13100d; --e-card-solid:#13100d; --e-sheet:#13100d; --e-edge:1px solid #675840; --e-lift:none; --e-r:7px; --e-br:5px; --e-ir:5px; --e-cr:5px; --e-pad:14px;
  --e-key:#231c15; --e-key-edge:1px solid #675840; --e-in:#090706; --e-in-edge:1px solid #5a4c38; --e-ph:#b8aa8e; --e-off:#2b241b; --e-ok:#e0a94a; --e-ok-ink:#201300; --e-ok-text:#f0c574; --e-warn:#ff9a4d; --e-bad:#ff5a3a; --e-slot:#050403;
  --e-cap:linear-gradient(180deg,#e6d2a0,#8b713f 48%,#55421f 52%,#bc9e61); --e-cap-line:#2b1a08; --e-mine:#392a19; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#eedfbc; --e-toast-ink:#1f1608; --a-none:#8c7f6a;
  --still:url(assets/ember/stage/places/train/still.webp); --hero-aspect:.7997; --hero-fit:.965;
  --stage-window-frame:20px; --stage-window-s-frame:12px; --stage-reading-frame:14px; --stage-reading-s-frame:8px; --stage-drawer-frame:16px; --stage-drawer-s-frame:10px;
  --s-plate:linear-gradient(180deg,rgba(21,17,13,.95),rgba(9,7,5,.97)); --s-brass:#5b4d37; --s-brass-hi:#998761; --s-brass-lo:#1d160e; --s-odo:#ffdfa6;
  --s-wheel:linear-gradient(180deg,#030201,#1b1611 44%,#2c241a 50%,#14100b 56%,#030201); --s-wheel-edge:#5a4c38; }
.e2-stage[data-place="train"] :is(.e2-read-top,.e2-ember-say,.e2-drawer-head h2,.e2-send,.e2-win .e2-try .e2-hello) { font-weight:500; }
.e2-stage[data-place="train"] .e2-read-top { letter-spacing:.14em; } .e2-stage[data-place="train"] .e2-drawer-head h2 { letter-spacing:.1em; text-transform:uppercase; }
.e2-stage[data-place="train"] .e2-win .e2-try .e2-hello { text-transform:uppercase; letter-spacing:.08em; }
.e2-stage[data-place="train"] .e2-ember-say { font-size:13px; letter-spacing:.16em; color:var(--s-odo); text-shadow:0 0 10px rgba(255,170,90,.4); }
.e2-stage[data-place="train"] .e2-odo { font-weight:500; font-variant-numeric:lining-nums tabular-nums; font-feature-settings:"lnum" 1,"tnum" 1; } .e2-stage[data-place="train"] .e2-odo span { text-shadow:0 0 12px rgba(255,180,100,.38); }
.e2-stage[data-place="train"] .e2-read.r-now strong { color:var(--e-ink); }
.e2-stage[data-place="train"] :is(.e2-dial,.e2-post) { display:none; }
/* the engine's picture stands in at once when it is ready: while it faded in, the page's own plates were already gone and the words stood on the bare still */
.e2-stage[data-place="train"] .e2-canvas { transition:none; }
.e2-stage[data-place="train"] .e2-key { font-family:var(--e-body); letter-spacing:.02em; }
.e2-stage[data-place="train"] .e2-pin { font-family:var(--e-body); } .e2-stage[data-place="train"] .e2-pin.sq { font-family:var(--e-disp); }
.e2-stage[data-place="train"] .e2-thread .e2-chip { background:linear-gradient(180deg,#2b231a,#16110c); border:1px solid #675840; box-shadow:inset 0 1px 0 rgba(255,228,176,.14),0 2px 5px rgba(0,0,0,.6); }
.e2-stage[data-place="train"] .e2-box { border-color:#675840; } .e2-stage[data-place="train"] .e2-box:focus { border-color:#ffc88a; box-shadow:inset 0 2px 12px #000,0 0 0 2px rgba(255,170,90,.55),0 0 26px rgba(255,140,60,.25); }
.e2-stage[data-place="train"] :is(.e2-win .e2-thread,.e2-drawer-body) { scrollbar-color:#675840 transparent; }
.e2-stage[data-place="train"]:is([data-shape="tall"],[data-shape="low"]) .e2-ember-say { font-size:12px; letter-spacing:.12em; }

/* a computer, wide or squarer: the four readings in one row under the roof; her door, the backhead and both walls under them */
.e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) { --hang:clamp(96px,11cqh,118px); }
.e2-stage[data-place="train"][data-shape="wide"] { --m:16px; --rest:clamp(228px,27cqh,300px); --col:clamp(214px,17cqw,330px); --win-w:min(1130px,calc(100% - var(--col) * 2 - var(--m) * 4)); }
.e2-stage[data-place="train"][data-shape="wide"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--hang) - 12px); }
.e2-stage[data-place="train"][data-shape="square"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--dock) - var(--hang) - 12px); }
.e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-col { top:var(--m); flex-direction:row; gap:10px; height:var(--hang); }
.e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-col.l { width:calc((100% - var(--m) * 2) * .75 - 2.5px); } .e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-col.r { width:calc((100% - var(--m) * 2) * .25 - 7.5px); }
.e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-read { flex:1; min-height:0; padding:calc(var(--rf) + 3px) calc(var(--rf) + 9px); gap:1px; }
.e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-read strong { font-size:clamp(16px,1.3cqw,22px); -webkit-line-clamp:1; } .e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-read small { font-size:clamp(14px,.95cqw,16px); -webkit-line-clamp:1; }
.e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-read.r-now strong { white-space:nowrap; font-size:14px; }
.e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo { font-size:clamp(22px,1.7cqw,30px); vertical-align:-5px; margin-right:7px; } .e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo i { padding:4px 2px 3px; }
.e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-ember-box { top:calc(var(--m) + var(--hang) + 4px); }
.e2-stage[data-place="train"]:is([data-shape="wide"],[data-shape="square"]) .e2-drawer { top:calc(var(--m) + var(--hang) + 12px); }
.e2-stage[data-place="train"][data-shape="square"][data-drawer="open"] .e2-ember-box { left:var(--m); width:calc(100% - var(--m) * 2 - var(--dw) - 10px); }
.e2-stage[data-place="train"][data-shape="wide"] .e2-key { font-size:clamp(15px,1cqw,18px); padding-right:17px; } .e2-stage[data-place="train"][data-shape="wide"] .e2-key-v { display:block; } .e2-stage[data-place="train"][data-shape="wide"] .e2-key .e2-odo { font-size:19px; vertical-align:0; margin:0; }
@container (max-width:1500px) { .e2-stage[data-place="train"][data-shape="wide"] .e2-hint { display:none; } }

/* a phone upright: her door fills the top, with a pane of each wall beside it */
.e2-stage[data-place="train"][data-shape="tall"] { --hero-fit:.94; }
`);
