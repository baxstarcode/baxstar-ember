/* ============================================================
   EMBER — PLACE 8: THE CIPHER DESK
   A brass cipher and typing machine in a code room. Ember is the crown of the machine; the text window is the
   paper in it; the platen, the type bars and ten round keys run under the paper. On a computer the readings
   are lacquer plates on the cabinets beside her; in a squarer window they are plates on the machine's own
   body, two a side. Everything written on the paper is ink: her words in black, his in the red of the ribbon.
   The sums for her picture repeat heroRect() in the scene (places/cipher/scene.mjs).
   ============================================================ */

E2_CSS_PLACES.push(`
html[data-e2="cipher"] { --e-body:"Courier Prime","Courier New",Courier,monospace; --e-disp:"Oswald","Arial Narrow","Helvetica Neue",sans-serif; --e-num:"Oswald","Arial Narrow","Helvetica Neue",sans-serif; --e-hw:600; --e-hs:19px;
  --e-bg:#08090a; --e-ink:#f3ecdc; --e-soft:#d2c8b3; --e-head:#e0c588; --e-line:#4c4636; --e-rule:#2c2a24; --e-hot:#ffb347; --e-hot-ink:#1a1002; --e-hot-text:#ffc673; --e-focus:#ffd089;
  --e-card:#101113; --e-card-solid:#101113; --e-sheet:#101113; --e-edge:1px solid #6f6248; --e-lift:none; --e-r:6px; --e-br:5px; --e-ir:5px; --e-cr:4px; --e-pad:14px;
  --e-key:#1d1e21; --e-key-edge:1px solid #6f6248; --e-in:#08090a; --e-in-edge:1px solid #5d5340; --e-ph:#b3a88f; --e-off:#26262a; --e-ok:#e0a63a; --e-ok-ink:#201300; --e-ok-text:#efbf63; --e-warn:#ff9a3d; --e-bad:#ff5a48; --e-slot:#040505;
  --e-cap:linear-gradient(180deg,#e4cf9c,#8e7442 48%,#5a4720 52%,#bfa468); --e-cap-line:#231a08; --e-mine:#2a1411; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#f1e6cb; --e-toast-ink:#1c160c; --a-none:#8c8473;
  --still:url(assets/ember/stage/places/cipher/still.webp); --hero-aspect:1.7778;
  --stage-window-frame:0px; --stage-window-s-frame:0px; --stage-reading-frame:7px; --stage-reading-s-frame:5px; --stage-drawer-frame:12px; --stage-drawer-s-frame:8px;
  --s-plate:linear-gradient(180deg,rgba(17,18,20,.97),rgba(8,9,10,.98)); --s-brass:#8a744a; --s-brass-hi:#c9b47f; --s-brass-lo:#2b2212; --s-odo:#ffdca6;
  --s-wheel:linear-gradient(180deg,#020203,#17181a 44%,#26272a 50%,#131416 56%,#020203); --s-wheel-edge:#5d5340; --c-his:#651408; }

/* the paper has no frame, only a margin */
.e2-stage[data-place="cipher"] { --wf:16px; } .e2-stage[data-place="cipher"]:is([data-shape="tall"],[data-shape="low"]) { --wf:12px; }
/* her picture: as tall as her box allows over the paper's top edge; the button is the skull alone */
.e2-stage[data-place="cipher"] :is(.e2-console,.e2-post,.e2-bezel,.e2-hint) { display:none; }
.e2-stage[data-place="cipher"] .e2-orb.e2-ember { --ch:calc(100cqh / .85); height:calc(var(--ch) * .76); width:calc(var(--ch) * .48); left:calc(50% - var(--ch) * .24); top:calc(100cqh - var(--ch) * .855); bottom:auto; border-radius:42% 42% 34% 34% / 30% 30% 26% 26%; }
.e2-stage[data-place="cipher"][data-shape="wide"] .e2-orb.e2-ember { --ch:min(calc(100cqh / .85),calc((100cqw + 76px) / 1.6356)); }
.e2-stage[data-place="cipher"] .e2-hero-still { inset:auto; left:calc(var(--ch) * -.6489); top:calc(var(--ch) * -.03); width:calc(var(--ch) * 1.7778); height:var(--ch); max-width:none; object-fit:fill; }
/* what she is doing is printed at the head of the sheet, between the tabs */
.e2-stage[data-place="cipher"] .e2-ember-say { bottom:-32px; height:30px; padding:0 8px; display:flex; align-items:center; font:600 12px/1.15 var(--e-disp); letter-spacing:.16em; color:var(--c-his); text-shadow:none; }
.e2-stage[data-place="cipher"][data-phase="error"] .e2-ember-say { color:#7a0f08; }

/* plates: engraved labels, figures on wheels */
.e2-stage[data-place="cipher"] .e2-read-top { font:500 12px/1.2 var(--e-disp); letter-spacing:.18em; color:var(--e-head); }
.e2-stage[data-place="cipher"] .e2-read strong { font:500 19px/1.2 var(--e-disp); letter-spacing:.015em; }
.e2-stage[data-place="cipher"] .e2-read small { font:400 14px/1.25 var(--e-body); color:var(--e-soft); }
.e2-stage[data-place="cipher"] .e2-read.r-now strong { font-size:16px; color:var(--e-soft); letter-spacing:.06em; }
.e2-stage[data-place="cipher"] .e2-odo { font-weight:600; } .e2-stage[data-place="cipher"] .e2-odo span { text-shadow:0 0 10px rgba(255,170,70,.35); }
.e2-stage[data-place="cipher"] .e2-dial b { font:600 12px/1 var(--e-disp); letter-spacing:.22em; color:#33230f; }
.e2-stage[data-place="cipher"] .e2-key { font:500 14px/1 var(--e-disp); letter-spacing:.03em; color:var(--e-ink); }
.e2-stage[data-place="cipher"] .e2-key[aria-expanded="true"] { color:var(--s-odo); }
.e2-stage[data-place="cipher"] .e2-drawer-head h2 { letter-spacing:.09em; text-transform:uppercase; font-weight:500; } .e2-stage[data-place="cipher"] .e2-drawer-body { scrollbar-color:#6f6248 transparent; }

/* the paper: everything on it is typed. Her words in black, his in the red half of the ribbon */
.e2-stage[data-place="cipher"] .e2-win { --e-ink:#17130e; --e-soft:#473c30; --e-head:#7a1a10; --e-line:#b3a078; --e-rule:#cbb98f; --e-hot:#a5340f; --e-hot-ink:#fff6e8; --e-hot-text:#8a2a0a; --e-focus:#7a1a10; --e-key:#e2d3ac; --e-key-edge:1px solid #8a744e; --e-in:#f6ecd2; --e-in-edge:1px solid #8a744e; --e-ph:#5a4c3e;
  --e-mine:transparent; --e-mine-ink:var(--c-his); --e-ok-text:#245a2c; --e-card:#efe3c4; --e-card-solid:#efe3c4; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; color:var(--e-ink); }
.e2-stage[data-place="cipher"] .e2-win .e2-thread { scrollbar-color:#8a744e transparent; padding:6px 14px 2px; --e-read:18px; }
.e2-stage[data-place="cipher"] .e2-win[data-size="0"] .e2-thread { --e-read:16px; } .e2-stage[data-place="cipher"] .e2-win[data-size="2"] .e2-thread { --e-read:21px; } .e2-stage[data-place="cipher"] .e2-win[data-size="3"] .e2-thread { --e-read:25px; }
.e2-stage[data-place="cipher"] .e2-win .e2-try .e2-hello { font:700 21px/1.2 var(--e-body); letter-spacing:.02em; text-transform:uppercase; color:var(--e-head); }
.e2-stage[data-place="cipher"] .e2-win .e2-try p { color:var(--e-soft); }
.e2-stage[data-place="cipher"] .e2-thread .e2-chip { background:rgba(70,48,22,.07); border:1.5px solid #5d4a33; box-shadow:none; color:var(--e-ink); border-radius:3px; font-family:var(--e-body); }
.e2-stage[data-place="cipher"] .e2-asked { align-self:stretch; max-width:none; text-align:left; }
.e2-stage[data-place="cipher"] .e2-asked p { display:block; padding:1px 0 1px 14px; border-left:3px solid var(--c-his); border-radius:0; color:var(--c-his); font-weight:700; line-height:1.45; }
.e2-stage[data-place="cipher"] .e2-answer { line-height:1.5; } .e2-stage[data-place="cipher"] .e2-win .e2-wait i { background:var(--c-his); }
.e2-stage[data-place="cipher"] .e2-box { background:rgba(255,252,240,.5); border:0; border-bottom:2px solid #3a2f24; border-radius:2px 2px 0 0; color:var(--c-his); font:700 18px/1.4 var(--e-body); padding:13px 14px 11px; box-shadow:inset 0 0 0 1px rgba(90,70,40,.35); caret-color:var(--c-his); }
.e2-stage[data-place="cipher"] .e2-box::placeholder { font-weight:400; }
.e2-stage[data-place="cipher"] .e2-box:focus { border-color:var(--c-his); box-shadow:inset 0 0 0 1px rgba(110,26,16,.55),0 0 0 2px rgba(165,52,15,.4); }
.e2-stage[data-place="cipher"] .e2-send { font:600 15px/1 var(--e-disp); letter-spacing:.16em; }
.e2-stage[data-place="cipher"] .e2-pin { color:#f3ecdc; font:500 13px/1 var(--e-disp); letter-spacing:.05em; } .e2-stage[data-place="cipher"] .e2-pin.pick span { color:#c9bfaa; font-weight:400; }      /* the tabs on the sheet are black keys with ivory letters */
.e2-stage[data-place="cipher"] .e2-pin[aria-pressed="true"] { color:var(--s-odo); text-shadow:0 0 10px rgba(255,170,70,.55); }
.e2-stage[data-place="cipher"] .e2-voice-slot .foreground-voice { background:rgba(70,48,22,.10); border-color:#8a744e; }

/* still: the same furniture, painted plainly */
.e2-stage[data-place="cipher"]:not([data-live]) .e2-win { background:#eadfc0; border-radius:3px; box-shadow:0 10px 30px rgba(0,0,0,.62); }
.e2-stage[data-place="cipher"]:not([data-live]) :is(.e2-key,.e2-send) { border-radius:999px; }
.e2-stage[data-place="cipher"]:not([data-live]) :is(.e2-key,.e2-pin) { background:linear-gradient(180deg,#232427,#0c0d0e); box-shadow:inset 0 0 0 1px #000,inset 0 0 0 3px #7d786c,inset 0 0 0 4px #1b1b1c,0 3px 8px rgba(0,0,0,.6); }
.e2-stage[data-place="cipher"]:not([data-live]) .e2-ember-say { bottom:6px; height:26px; padding:0 12px; max-width:92%; white-space:nowrap; color:var(--s-odo); border-radius:4px; background:linear-gradient(180deg,#232427,#0c0d0e); box-shadow:inset 0 0 0 1px #000,inset 0 0 0 3px #7d786c,inset 0 0 0 4px #1b1b1c,0 3px 8px rgba(0,0,0,.6); }      /* the plain sheet is painted over that margin, so the line moves up onto a plate */
.e2-stage[data-place="cipher"]:not([data-live]) .e2-key { box-shadow:inset 0 0 0 1px #000,inset 0 0 0 5px var(--s-brass),inset 0 0 0 6px var(--s-brass-lo),0 4px 9px rgba(0,0,0,.65); }

/* ---- a computer: the paper under her, the platen and the keys under the paper ---- */
.e2-stage[data-place="cipher"]:is([data-shape="wide"],[data-shape="square"]) { --m:14px; --key-h:64px; --car:clamp(46px,6.2cqh,62px); --below:calc(var(--m) + var(--key-h) + 6px + var(--car)); --ks:calc((var(--row-w) - var(--key-h) * 10) / 9); }
.e2-stage[data-place="cipher"][data-shape="wide"] { --win-w:min(1000px,56cqw); --col:calc((100% - var(--win-w)) / 2 - var(--m) * 2 - 28px); --row-w:calc(var(--win-w) + 76px); }
.e2-stage[data-place="cipher"][data-shape="square"] { --win-w:calc(100% - var(--m) * 2 - 108px); --row-w:calc(100% - var(--m) * 2 - 8px); --ph:clamp(56px,6.9cqh,68px); --pw:clamp(184px,21.6cqw,236px); --pb:calc(var(--below) + var(--hold) + 10px); }
.e2-stage[data-place="cipher"]:is([data-shape="wide"],[data-shape="square"])[data-tall="true"] { --win-h:calc(100% - var(--m) - var(--below) - 4px); }
.e2-stage[data-place="cipher"]:is([data-shape="wide"],[data-shape="square"]) .e2-win { left:calc(50% - var(--win-w) / 2); width:var(--win-w); bottom:var(--below); }
.e2-stage[data-place="cipher"]:is([data-shape="wide"],[data-shape="square"]) .e2-ember-box { top:8px; bottom:calc(var(--below) + var(--hold) + 4px); }
.e2-stage[data-place="cipher"][data-shape="square"] .e2-ember-box { left:0; width:100%; }
.e2-stage[data-place="cipher"]:is([data-shape="wide"],[data-shape="square"]) .e2-chest { bottom:var(--m); height:var(--key-h); width:calc(var(--key-h) * 5 + var(--ks) * 4); display:flex; justify-content:space-between; gap:0; }
.e2-stage[data-place="cipher"]:is([data-shape="wide"],[data-shape="square"]) .e2-chest.a { left:calc(50% - var(--row-w) / 2); } .e2-stage[data-place="cipher"]:is([data-shape="wide"],[data-shape="square"]) .e2-chest.b { right:auto; left:calc(50% + var(--ks) / 2); }
.e2-stage[data-place="cipher"] .e2-key { flex:none; width:64px; padding:10px 0 0; justify-content:center; } .e2-stage[data-place="cipher"] .e2-key .full { display:none; } .e2-stage[data-place="cipher"] .e2-key .short { display:inline; }
.e2-stage[data-place="cipher"]:is([data-shape="wide"],[data-shape="square"]) .e2-drawer { bottom:calc(var(--below) + var(--hold) + 14px); }
.e2-stage[data-place="cipher"]:is([data-shape="wide"],[data-shape="square"]) .e2-toast { bottom:calc(var(--below) + var(--win-h) + 14px); }
/* wide: three plates on the left cabinet; the time and two gauges on the right one. The lower drums stay in sight */
.e2-stage[data-place="cipher"][data-shape="wide"] .e2-col { top:calc(var(--m) + 4px); gap:10px; }
.e2-stage[data-place="cipher"][data-shape="wide"] .e2-read { min-height:clamp(84px,10.6cqh,112px); padding:calc(var(--rf) + 6px) calc(var(--rf) + 11px); gap:2px; }
.e2-stage[data-place="cipher"][data-shape="wide"] .e2-read strong { font-size:clamp(18px,1.3cqw,24px); -webkit-line-clamp:1; } .e2-stage[data-place="cipher"][data-shape="wide"] .e2-read small { font-size:clamp(14px,.95cqw,16px); -webkit-line-clamp:1; }
.e2-stage[data-place="cipher"][data-shape="wide"] .e2-read.r-now strong { font-size:clamp(15px,1cqw,18px); white-space:nowrap; } .e2-stage[data-place="cipher"][data-shape="wide"] .e2-odo { font-size:clamp(26px,1.9cqw,34px); }
.e2-stage[data-place="cipher"][data-shape="wide"] .e2-col.r { display:grid; grid-template-columns:1fr 1fr; } .e2-stage[data-place="cipher"][data-shape="wide"] .e2-col.r .e2-read { grid-column:1 / -1; }
.e2-stage[data-place="cipher"][data-shape="wide"] .e2-dial { --dial:min(calc(var(--col) / 2 - 8px),14cqh); justify-self:center; }
/* squarer: four plates on the body of the machine, under the rotor wheels, two a side. With a drawer open the three
   readings stand together on the left and she moves over, between them and the drawer */
.e2-stage[data-place="cipher"][data-shape="square"] .e2-col { display:contents; } .e2-stage[data-place="cipher"][data-shape="square"] .e2-dial { display:none; }
.e2-stage[data-place="cipher"][data-shape="square"] .e2-read { position:absolute; width:var(--pw); height:var(--ph); min-height:0; padding:calc(var(--rf) + 2px) calc(var(--rf) + 9px); gap:1px; align-content:center; }
.e2-stage[data-place="cipher"][data-shape="square"] .e2-read small { display:none; } .e2-stage[data-place="cipher"][data-shape="square"] .e2-when { display:inline; }
.e2-stage[data-place="cipher"][data-shape="square"] .e2-read strong { font-size:18px; -webkit-line-clamp:1; } .e2-stage[data-place="cipher"][data-shape="square"] .e2-read.r-now strong { font-size:15px; white-space:nowrap; }
.e2-stage[data-place="cipher"][data-shape="square"] .e2-odo { font-size:22px; vertical-align:-5px; margin-right:8px; } .e2-stage[data-place="cipher"][data-shape="square"] .e2-odo i { padding:3px 3px 2px; }
.e2-stage[data-place="cipher"][data-shape="square"] .r-next { left:var(--m); bottom:calc(var(--pb) + var(--ph) + 6px); } .e2-stage[data-place="cipher"][data-shape="square"] .r-needs { left:var(--m); bottom:var(--pb); }
.e2-stage[data-place="cipher"][data-shape="square"] .r-step { right:var(--m); bottom:calc(var(--pb) + var(--ph) + 6px); } .e2-stage[data-place="cipher"][data-shape="square"] .r-now { right:var(--m); bottom:var(--pb); }
.e2-stage[data-place="cipher"][data-shape="square"][data-drawer="open"] .r-next { bottom:calc(var(--pb) + var(--ph) * 2 + 12px); } .e2-stage[data-place="cipher"][data-shape="square"][data-drawer="open"] .r-needs { bottom:calc(var(--pb) + var(--ph) + 6px); }
.e2-stage[data-place="cipher"][data-shape="square"][data-drawer="open"] .r-step { right:auto; left:var(--m); bottom:var(--pb); }
.e2-stage[data-place="cipher"][data-shape="square"][data-drawer="open"] .e2-ember-box { left:calc(var(--m) + var(--pw) + 8px); width:calc(100% - var(--m) * 2 - var(--pw) - var(--dw) - 16px); }
/* the big window: the sheet runs up the screen and the four plates stand in a row over its head */
.e2-stage[data-place="cipher"][data-shape="square"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--below) - var(--ph) - 4px); --pw:calc((100% - var(--m) * 2 - 18px) / 4); }
.e2-stage[data-place="cipher"][data-shape="square"][data-tall="true"] .e2-read { top:var(--m); bottom:auto; right:auto; }
.e2-stage[data-place="cipher"][data-shape="square"][data-tall="true"] .r-next { left:var(--m); } .e2-stage[data-place="cipher"][data-shape="square"][data-tall="true"] .r-needs { left:calc(var(--m) + var(--pw) + 6px); }
.e2-stage[data-place="cipher"][data-shape="square"][data-tall="true"] .r-step { left:calc(var(--m) + var(--pw) * 2 + 12px); } .e2-stage[data-place="cipher"][data-shape="square"][data-tall="true"] .r-now { left:calc(var(--m) + var(--pw) * 3 + 18px); }

/* ---- a phone: the skull fills her box and the reels run off both sides; a slim platen between the paper and five keys ---- */
.e2-stage[data-place="cipher"][data-shape="tall"] { --ember-h:40%; } .e2-stage[data-place="cipher"][data-shape="tall"]:is([data-chat="true"],[data-talking="true"]) { --ember-h:30%; }
.e2-stage[data-place="cipher"][data-shape="tall"][data-tall="true"] { --ember-h:17%; } .e2-stage[data-place="cipher"][data-kb="true"] { --ember-h:22%; }
.e2-stage[data-place="cipher"][data-shape="tall"][data-drawer="open"]:not([data-kb="true"]) { --ember-h:33%; }
/* under the lamp board the machine's brass rail shows, and what she is doing is a small plate on it; the readings and the sheet start below it */
.e2-stage[data-place="cipher"][data-shape="tall"] .e2-col.l { top:calc(var(--top) + var(--ember-h) + 28px); }
.e2-stage[data-place="cipher"][data-shape="tall"]:not([data-kb="true"]) :is(.e2-win,.e2-drawer) { top:calc(var(--top) + var(--ember-h) + var(--read-h) + 36px); }
.e2-stage[data-place="cipher"][data-shape="tall"]:not([data-kb="true"]) .e2-win { bottom:calc(var(--m) + var(--key-h) + 26px + var(--bot)); }
.e2-stage[data-place="cipher"]:is([data-shape="tall"],[data-shape="low"]) .e2-key { justify-self:center; padding:9px 0 0; }
.e2-stage[data-place="cipher"]:is([data-shape="tall"],[data-shape="low"]) .e2-read strong { font-size:15px; } .e2-stage[data-place="cipher"]:is([data-shape="tall"],[data-shape="low"]) .e2-read small { font-size:12px; }
.e2-stage[data-place="cipher"]:is([data-shape="tall"],[data-shape="low"]) .e2-read-top { letter-spacing:.1em; }
.e2-stage[data-place="cipher"]:is([data-shape="tall"],[data-shape="low"]) .e2-box { font-size:17px; padding:11px 10px 9px; }
.e2-stage[data-place="cipher"][data-shape="tall"] .e2-ember-say { bottom:-25px; height:21px; padding:0 10px; letter-spacing:.1em; max-width:96%; white-space:nowrap; color:var(--s-odo); }
.e2-stage[data-place="cipher"][data-shape="tall"][data-phase="error"] .e2-ember-say { color:#ffb09a; }
.e2-stage[data-place="cipher"]:is([data-shape="low"],[data-kb="true"]) .e2-ember-say { display:none; }
.e2-stage[data-place="cipher"][data-shape="tall"] .e2-answer :is(td,th) { padding-left:8px; padding-right:6px; font-size:.88em; }
/* in a drawer the long lines are set in the narrow face, so a card of the place picker stays short */
.e2-stage[data-place="cipher"] .e2-skin small { font:400 14px/1.3 var(--e-disp); letter-spacing:.01em; } .e2-stage[data-place="cipher"] .e2-tape { font-family:var(--e-disp); font-weight:500; letter-spacing:.02em; }
.e2-stage[data-place="cipher"]:is([data-shape="tall"],[data-shape="low"]) .e2-skin small { display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:4; overflow:hidden; }
`);

/* His keys move the machine. Each character typed in the box is told to the stage, which swings a type bar,
   steps a rotor wheel and lights a lamp; Enter brings the carriage back. Nothing here waits on the stage. */
if (typeof document !== "undefined") document.addEventListener("input", (e) => {
  const el = e.target;
  if (!el || el.id !== "e2-box" || document.documentElement.dataset.e2 !== "cipher") return;
  const d = e.data, ch = e.inputType === "insertLineBreak" ? "\n" : typeof d === "string" && d ? d.slice(-1) : e.inputType && e.inputType.startsWith("delete") ? "\b" : " ";
  const text = el.value || "";
  window.__emberStage?.signal("key", { ch, len: text.length - text.lastIndexOf("\n") - 1 });
}, true);
