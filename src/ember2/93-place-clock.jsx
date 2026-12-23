/* ============================================================
   EMBER — PLACE 5: THE CLOCK TOWER
   Behind the great dial, inside the movement. Ember stands at the hub with a train of wheels on each side of
   her. The furniture is japanned iron and dark glass: nothing here glows but the dial and her.
   The scene (assets/ember/stage/places/clock/scene.mjs) repeats two sums of this sheet: where her picture
   sits in her box (--hero-fit), and nothing else. Frame widths repeat its skins.
   ============================================================ */
E2_CSS_PLACES.push(`
html[data-e2="clock"] { --e-body:"Source Serif 4",Georgia,"Times New Roman",serif; --e-disp:"Marcellus SC","Cinzel",Georgia,serif; --e-num:"Playfair Display","Cinzel",Georgia,serif; --e-hw:400; --e-hs:19px;
  --e-bg:#080604; --e-ink:#f5ecd9; --e-soft:#d6c9ae; --e-head:#ecd29d; --e-line:#4f4334; --e-rule:#352c22; --e-hot:#ffab52; --e-hot-ink:#1d0f02; --e-hot-text:#ffc078; --e-focus:#ffe0a8;
  --e-card:#14100c; --e-card-solid:#14100c; --e-sheet:#14100c; --e-edge:1px solid #6b5a41; --e-lift:none; --e-r:7px; --e-br:5px; --e-ir:5px; --e-cr:5px; --e-pad:14px;
  --e-key:#241c14; --e-key-edge:1px solid #6b5a41; --e-in:#090705; --e-in-edge:1px solid #5d4e39; --e-ph:#b9aa8c; --e-off:#2c241a; --e-ok:#e0b04a; --e-ok-ink:#201300; --e-ok-text:#efc873; --e-warn:#ff9a4d; --e-bad:#ff5a3a; --e-slot:#050403;
  --e-cap:linear-gradient(180deg,#e9d6a4,#8d7340 48%,#57431f 52%,#bfa163); --e-cap-line:#2b1a08; --e-mine:#3a2a18; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#efe0bc; --e-toast-ink:#1f1608; --a-none:#8d806a;
  --still:url(assets/ember/stage/places/clock/still.webp); --hero-aspect:.7997; --hero-fit:.97;
  --stage-window-frame:22px; --stage-window-s-frame:12px; --stage-reading-frame:15px; --stage-reading-s-frame:8px; --stage-drawer-frame:16px; --stage-drawer-s-frame:10px;
  --s-plate:linear-gradient(180deg,rgba(22,17,12,.95),rgba(9,7,5,.97)); --s-brass:#5d4f38; --s-brass-hi:#9c8a63; --s-brass-lo:#1e170e; --s-odo:#ffe6b4;
  --s-wheel:linear-gradient(180deg,#030201,#1c1610 44%,#2e251a 50%,#15100b 56%,#030201); --s-wheel-edge:#5d4e39; }
.e2-stage[data-place="clock"] :is(.e2-read-top,.e2-ember-say,.e2-drawer-head h2,.e2-send,.e2-win .e2-try .e2-hello) { font-weight:400; }
.e2-stage[data-place="clock"] .e2-ember-say { font-size:13px; letter-spacing:.16em; color:var(--s-odo); text-shadow:0 0 10px rgba(255,196,120,.4); }
.e2-stage[data-place="clock"] .e2-odo { font-variant-numeric:lining-nums tabular-nums; font-feature-settings:"lnum" 1,"tnum" 1; } .e2-stage[data-place="clock"] .e2-odo span { text-shadow:0 0 12px rgba(255,200,120,.38); }
.e2-stage[data-place="clock"] .e2-read.r-now strong { color:var(--e-ink); }
.e2-stage[data-place="clock"] .d-fire { display:none; }
/* the engine's picture stands in at once when it is ready: while it faded in, the page's own plates were already gone and the words stood on the bare still */
.e2-stage[data-place="clock"] .e2-canvas { transition:none; }
/* the setting dial keeps its place before the stage is live, unseen: so the stage has measured it by its first frame, which is the only one it draws for someone who asked for less motion */
.e2-stage[data-place="clock"][data-shape="wide"]:not([data-live]) .e2-dial.d-clock { display:grid; visibility:hidden; }
.e2-stage[data-place="clock"] .e2-key { font-family:var(--e-body); }
.e2-stage[data-place="clock"] .e2-pin { font-family:var(--e-body); } .e2-stage[data-place="clock"] .e2-pin.sq { font-family:var(--e-disp); }
.e2-stage[data-place="clock"] .e2-thread .e2-chip { background:linear-gradient(180deg,#2c241a,#17120c); border:1px solid #6b5a41; box-shadow:inset 0 1px 0 rgba(255,232,180,.14),0 2px 5px rgba(0,0,0,.6); }
.e2-stage[data-place="clock"] .e2-box { border-color:#6b5a41; } .e2-stage[data-place="clock"] .e2-box:focus { border-color:#ffd08a; box-shadow:inset 0 2px 12px #000,0 0 0 2px rgba(255,190,110,.55),0 0 26px rgba(255,170,80,.25); }
.e2-stage[data-place="clock"] :is(.e2-win .e2-thread,.e2-drawer-body) { scrollbar-color:#6b5a41 transparent; }
.e2-stage[data-place="clock"]:is([data-shape="tall"],[data-shape="low"]) .e2-ember-say { font-size:12px; letter-spacing:.12em; }

/* a computer: narrow side columns, so the two trains of wheels show between them and her; the text window takes what is left */
.e2-stage[data-place="clock"][data-shape="wide"] { --m:16px; --col:clamp(214px,17cqw,330px); --win-w:min(1130px,calc(100% - var(--col) * 2 - var(--m) * 4)); }
.e2-stage[data-place="clock"][data-shape="wide"] .e2-col.l { display:grid; grid-auto-rows:1fr; }
.e2-stage[data-place="clock"][data-shape="wide"] .e2-read.r-now strong { white-space:nowrap; }
.e2-stage[data-place="clock"][data-shape="wide"] .e2-dial { --dial:clamp(120px,19cqh,200px); margin-top:6px; }
.e2-stage[data-place="clock"][data-shape="wide"] .e2-post { width:22px; } .e2-stage[data-place="clock"][data-shape="wide"] .e2-post.l { left:calc(var(--m) + var(--col) / 2 - 11px); }
/* the right post ends behind the setting dial: under the dial the pendulum swings, and nothing stands in front of its bob */
.e2-stage[data-place="clock"][data-shape="wide"] .e2-post.r { right:calc(var(--m) + var(--col) / 2 - 11px); bottom:auto; height:calc(40px + var(--m) + 8px + clamp(100px,15cqh,136px) + clamp(10px,1.8cqh,16px) + 6px + clamp(120px,19cqh,200px) / 2); }
.e2-stage[data-place="clock"][data-shape="wide"] .e2-read-top { font-size:clamp(12px,.82cqw,15px); } .e2-stage[data-place="clock"][data-shape="wide"] .e2-read strong { font-size:clamp(18px,1.25cqw,24px); }
.e2-stage[data-place="clock"][data-shape="wide"] .e2-read small { font-size:clamp(14px,.95cqw,17px); } .e2-stage[data-place="clock"][data-shape="wide"] .e2-read.r-now strong { font-size:clamp(15px,1cqw,19px); }
.e2-stage[data-place="clock"][data-shape="wide"] .e2-odo { font-size:clamp(28px,2cqw,36px); } .e2-stage[data-place="clock"][data-shape="wide"] .e2-key { font-size:clamp(15px,1cqw,18px); padding-right:17px; }
.e2-stage[data-place="clock"][data-shape="wide"] .e2-read.r-now .e2-odo { font-size:max(18px,min(calc((var(--col) - 130px) / 3.34),clamp(28px,2cqw,36px))); }
.e2-stage[data-place="clock"][data-shape="wide"] .e2-key-v { display:block; } .e2-stage[data-place="clock"][data-shape="wide"] .e2-key .e2-odo { font-size:19px; }
@container (max-width:1500px) { .e2-stage[data-place="clock"][data-shape="wide"] .e2-hint { display:none; } }

/* squarer: the four readings hang in a row across the top, and the trains stand on both sides of her. For the drawer she steps aside */
.e2-stage[data-place="clock"][data-shape="square"] { --hang:clamp(96px,11cqh,112px); }
.e2-stage[data-place="clock"][data-shape="square"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--dock) - var(--hang) - 12px); }
.e2-stage[data-place="clock"][data-shape="square"] .e2-col { top:var(--m); flex-direction:row; gap:10px; height:var(--hang); }
.e2-stage[data-place="clock"][data-shape="square"] .e2-col.l { width:calc((100% - var(--m) * 2) * .75 - 2.5px); } .e2-stage[data-place="clock"][data-shape="square"] .e2-col.r { width:calc((100% - var(--m) * 2) * .25 - 7.5px); }
.e2-stage[data-place="clock"][data-shape="square"] .e2-read { flex:1; min-height:0; padding:calc(var(--rf) + 4px) calc(var(--rf) + 8px); gap:1px; }
.e2-stage[data-place="clock"][data-shape="square"] .e2-read strong { font-size:clamp(16px,1.75cqw,19px); -webkit-line-clamp:1; } .e2-stage[data-place="clock"][data-shape="square"] .e2-read small { font-size:14px; -webkit-line-clamp:1; }
.e2-stage[data-place="clock"][data-shape="square"] .e2-read.r-now strong { white-space:nowrap; font-size:14px; }
.e2-stage[data-place="clock"][data-shape="square"] .e2-odo { font-size:22px; vertical-align:-5px; margin-right:7px; } .e2-stage[data-place="clock"][data-shape="square"] .e2-odo i { padding:4px 2px 3px; }
.e2-stage[data-place="clock"][data-shape="square"] :is(.e2-dial,.e2-post) { display:none; }
.e2-stage[data-place="clock"][data-shape="square"] .e2-ember-box { top:calc(var(--m) + var(--hang) + 4px); }
.e2-stage[data-place="clock"][data-shape="square"][data-drawer="open"] .e2-ember-box { left:var(--m); width:calc(100% - var(--m) * 2 - var(--dw) - 10px); }
.e2-stage[data-place="clock"][data-shape="square"] .e2-drawer { top:calc(var(--m) + var(--hang) + 12px); }

/* a phone upright: more of her, and the iron yoke out of sight. A serif is wider than the page's own type, so the five keys take a size less */
.e2-stage[data-place="clock"][data-shape="tall"] { --hero-fit:.90; }
.e2-stage[data-place="clock"]:is([data-shape="tall"],[data-shape="low"]) .e2-key { font-size:13px; letter-spacing:0; }
`);
