/* ============ place 1: the engine room ============
   The owner's first test plate, as the page. Ember is center stage: the brass skull as big as the window allows,
   the furnace door in her chest standing on the console, the text window wide under her. The two side walls of
   the bay stand at an angle and carry the page's columns: what matters now on the left under a row of gauges,
   the time, her fire, the clock and a small engine on the right. The stage turns those columns to the walls'
   angle itself (scene.arrange), so nothing here uses a CSS transform. The ten keys are plates on the console,
   each with a glass tube and a lever that the stage draws.

   Numbers that repeat the scene (assets/ember/stage/places/engine/scene.mjs):
   --u    one px of her picture on the page, the sum in heroRect(): she is 1655 px from crown to the console,
          --across px must fit across, and --pad stays free above her crown. In a short box she keeps her size and
          her chest goes down behind the window: as far as under her collar (1375 px below her crown), and only
          until her skull (1240 px) has --share of the page's height. --sh is the page's height, handed down to her box.
   --wing-top where a side wall's column starts: under the wall's row of gauges. The scene draws that row to fit
          the column (the column's width over 600, at most 0.44 of the picture's size; its pipe ends 575 px down
          the picture), and starts the wall a little above the screen so its far corner still reaches the top.
   The columns never stand over the text window's width, so the window can grow for a conversation, and the big
   window can open, without covering a reading. */
E2_CSS_PLACES.push(`
html[data-e2="engine"] { --e-body:"Inter",system-ui,sans-serif; --e-disp:"Cinzel",Georgia,serif; --e-num:"Cinzel",Georgia,serif; --e-hw:700; --e-hs:18px;
  --e-bg:#0a0705; --e-ink:#f6ead7; --e-soft:#d6c3a3; --e-head:#ecd3a0; --e-line:#57452d; --e-rule:#382b1c; --e-hot:#ff7a3d; --e-hot-ink:#1d0a02; --e-hot-text:#ffa36c; --e-focus:#ffd089;
  --e-card:#17110b; --e-card-solid:#17110b; --e-sheet:#17110b; --e-edge:1px solid #7d6640; --e-lift:none; --e-r:8px; --e-br:6px; --e-ir:6px; --e-cr:6px; --e-pad:14px;
  --e-key:#2a1e14; --e-key-edge:1px solid #7a6138; --e-in:#0a0604; --e-in-edge:1px solid #68512f; --e-ph:#bba682; --e-off:#33271b; --e-ok:#e0a63a; --e-ok-ink:#201300; --e-ok-text:#efbf63; --e-warn:#ff8a3d; --e-bad:#ff4d32; --e-slot:#050302;
  --e-cap:linear-gradient(180deg,#e6d0a0,#8f7748 48%,#57452a 52%,#c2a771); --e-cap-line:#2b1d0b; --e-mine:#4a2414; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#f1d9ac; --e-toast-ink:#221405; --a-none:#8d7a61;
  --still:url(assets/ember/stage/places/engine/still.webp);
  --stage-window-frame:22px; --stage-window-s-frame:12px; --stage-reading-frame:14px; --stage-reading-s-frame:8px; --stage-drawer-frame:18px; --stage-drawer-s-frame:11px;
  --s-plate:linear-gradient(180deg,rgba(26,18,12,.95),rgba(10,7,4,.97)); --s-brass:#8f7a52; --s-brass-hi:#cfb98a; --s-brass-lo:#31271a; --s-odo:#ffd9a0; }

/* her button: the skull and the furnace under it, by the same sum as heroRect(). Her still picture is the whole of her figure, so it reaches past the button
   (placed from the button's own corner: left to itself, a button centres what is wider than it, and she stood a skull's breadth to the left) */
@property --sh { syntax:"<length>"; inherits:true; initial-value:0px; }
.e2-stage[data-place="engine"] .e2-ember-box { --sh:100cqh; --pad:18px; --across:1010; --share:.5; }
.e2-stage[data-place="engine"][data-shape="tall"] .e2-ember-box { --pad:8px; --across:1700; --share:.3; }
.e2-stage[data-place="engine"][data-shape="low"] .e2-ember-box { --pad:6px; }
.e2-stage[data-place="engine"] .e2-orb.e2-ember { --u:min(max(calc((100cqh - var(--pad)) / 1655),min(calc((100cqh - var(--pad)) / 1375),calc(var(--sh) * var(--share) / 1240))),calc(100cqw / var(--across)));
  width:calc(var(--u) * 1090); height:calc(var(--u) * 1690); left:calc(50% - var(--u) * 542); top:max(calc(100cqh - var(--u) * 1690),calc(var(--pad) - var(--u) * 35)); bottom:auto; border-radius:44% 44% 14% 14% / 34% 34% 9% 9%; }
.e2-stage[data-place="engine"] .e2-hero-still { position:absolute; inset:auto; left:calc(var(--u) * -480); top:calc(var(--u) * -60); width:calc(var(--u) * 2048); height:calc(var(--u) * 1750); max-width:none; }
.e2-stage[data-place="engine"] .e2-post { display:none; }
.e2-stage[data-place="engine"] .e2-ember-say { bottom:2px; }

/* ---- a computer, wide or squarer: the bay ---- */
.e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) { --floor:calc(var(--m) + var(--dock,0px) + var(--rest) + 6px); }
.e2-stage[data-place="engine"][data-shape="wide"] { --m:18px; --rest:clamp(206px,26cqh,300px); --chat:clamp(310px,46cqh,500px); --win-w:min(1000px,56cqw); --col:calc((100cqw - var(--win-w)) / 2 - var(--m) * 2);
  --wing-top:min(calc(min(var(--col) * .958,253px) - 4cqh + 6px),21cqh); }
.e2-stage[data-place="engine"][data-shape="square"] { --m:16px; --rest:clamp(214px,25cqh,290px); --chat:clamp(300px,38cqh,420px); --col:clamp(178px,21cqw,230px); --wing-top:min(calc(min(var(--col) * .958,253px) - 2.4cqh + 6px),18cqh); }
.e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-console { height:calc(var(--floor) + 40px); }
.e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-col { top:var(--wing-top); bottom:calc(var(--floor) + 16px + var(--rest) * .11); display:grid; }
.e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-col.l { grid-auto-rows:1fr; }
.e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-col.r { grid-template-columns:1fr 1fr; grid-template-rows:auto auto 1fr; justify-items:center; }
.e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-read { min-height:0; }
.e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-read.r-now { grid-column:1 / -1; justify-self:stretch; height:clamp(96px,13.5cqh,150px); }
.e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-read.r-now strong { white-space:nowrap; }
.e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-dial { --dial:min(calc(var(--col) / 2 - 8px),clamp(92px,15cqh,170px)); align-self:start; }
@container (max-height:800px) { .e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-read { padding-top:calc(var(--rf) + 3px); padding-bottom:calc(var(--rf) + 4px); gap:1px; } .e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-read strong { -webkit-line-clamp:1; } }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-read-top { font-size:clamp(12px,.82cqw,15px); } .e2-stage[data-place="engine"][data-shape="wide"] .e2-read strong { font-size:clamp(18px,1.25cqw,24px); }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-read small { font-size:clamp(14px,.95cqw,17px); } .e2-stage[data-place="engine"][data-shape="wide"] .e2-read.r-now strong { font-size:clamp(15px,1cqw,19px); }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-odo { font-size:clamp(30px,2cqw,38px); } .e2-stage[data-place="engine"][data-shape="wide"] .e2-read.r-now .e2-odo { font-size:max(18px,min(calc((var(--col) - 110px) / 3.6),clamp(30px,2cqw,38px))); }
.e2-stage[data-place="engine"][data-shape="square"] .e2-read.r-now .e2-odo { font-size:max(18px,min(calc((var(--col) - 96px) / 3.5),30px)); }
/* a short computer window (the scene draws the readings' frames thinner there too, skin reading-m): three lines must still fit */
@container (max-height:800px) { .e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-col { --rf:var(--stage-reading-m-frame,10px); }
  .e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-col .e2-read .e2-odo { font-size:22px; vertical-align:-5px; } .e2-stage[data-place="engine"]:is([data-shape="wide"],[data-shape="square"]) .e2-col .e2-read .e2-odo i { padding:3px 2px 2px; } }
/* The keys. In a computer's wide window they stand in the console, five each side of the text window: each a module with a glass
   tube on top and a lever under it, both drawn by the scene. --th is the tube's height by the scene's own sum (0.39 of the module's
   height, at most 1.75 of its width); its foot stands 0.27 of the way down the module, so its tip reaches over the console's edge.
   A key with something behind it shows its figure in the tube. Elsewhere a key is a small plate with a tube at its near end. */
.e2-stage[data-place="engine"][data-shape="wide"] { --kw:calc((var(--col) - 24px) / 5); --th:min(calc(var(--rest) * .39),calc(var(--kw) * 1.75)); }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-chest { grid-template-rows:none; grid-template-columns:repeat(5,minmax(0,1fr)); gap:6px; }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-key { position:relative; flex-direction:column; justify-content:flex-end; padding:0 0 9px; font-size:clamp(12px,.88cqw,15px); letter-spacing:0; overflow:visible; }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-key .full { display:none; } .e2-stage[data-place="engine"][data-shape="wide"] .e2-key .short { display:inline; }
@container (max-width:1520px) { .e2-stage[data-place="engine"][data-shape="wide"] .e2-key { font-size:12px; letter-spacing:-.025em; } }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-key-v { display:flex; align-items:center; justify-content:center; position:absolute; left:0; right:0; top:calc(var(--rest) * .27 - var(--th) * .835); height:calc(var(--th) * .5); margin:0; padding:0; }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-key .e2-odo { font-size:calc(var(--th) * .4); gap:0; }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-key .e2-odo:has(i:nth-child(2)) { font-size:calc(var(--th) * .27); }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-key .e2-odo:has(i:nth-child(3)) { font-size:max(12px,calc(var(--th) * .2)); }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-key .e2-odo i { min-width:0; padding:0; overflow:visible; border-radius:0; background:none; box-shadow:none; }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-key .e2-odo span { text-shadow:0 0 calc(var(--th) * .13) rgba(255,140,40,.95),0 0 3px rgba(255,190,110,.9); }
.e2-stage[data-place="engine"][data-shape="wide"] .e2-key-v u { font-size:max(12px,calc(var(--th) * .16)); margin-left:1px; vertical-align:0; align-self:flex-start; }
/* before the engine draws (and without it) each standing key shows its lamp as a small picture, dark behind a figure */
.e2-stage[data-place="engine"][data-shape="wide"]:not([data-live]) .e2-key::before { content:""; position:absolute; left:calc(50% - var(--th) * .281); top:calc(var(--rest) * .27 - var(--th)); width:calc(var(--th) * .562); height:var(--th); background:url(assets/ember/stage/places/engine/tube.webp) center / 100% 100% no-repeat; pointer-events:none; }
.e2-stage[data-place="engine"][data-shape="wide"]:not([data-live]) .e2-key:has(.e2-key-v)::before { filter:brightness(.34); }
.e2-stage[data-place="engine"][data-shape="square"] .e2-key { padding:0 5px 0 31px; }
@container (max-width:1560px) { .e2-stage[data-place="engine"][data-shape="wide"] .e2-hint { display:none; } }
/* squarer: the window is as wide as the page, so the columns end above it however tall it is; the big window leaves the readings alone, and she steps aside for the drawer */
.e2-stage[data-place="engine"][data-shape="square"] .e2-col { bottom:calc(var(--m) + var(--dock) + var(--hold) + 18px); }
.e2-stage[data-place="engine"][data-shape="square"]:is([data-chat="true"],[data-talking="true"],[data-tall="true"]) .e2-read { padding-top:calc(var(--rf) + 3px); padding-bottom:calc(var(--rf) + 4px); gap:1px; }
.e2-stage[data-place="engine"][data-shape="square"]:is([data-chat="true"],[data-talking="true"],[data-tall="true"]) .e2-read strong { -webkit-line-clamp:1; }
.e2-stage[data-place="engine"][data-shape="square"]:is([data-chat="true"],[data-talking="true"]):not([data-tall="true"]) .e2-col.l .e2-read strong { font-size:16px; }
.e2-stage[data-place="engine"][data-shape="square"]:is([data-chat="true"],[data-talking="true"]):not([data-tall="true"]) .e2-col.l .e2-odo { font-size:22px; vertical-align:-5px; } .e2-stage[data-place="engine"][data-shape="square"]:is([data-chat="true"],[data-talking="true"]):not([data-tall="true"]) .e2-col.l .e2-odo i { padding:3px 2px 2px; }
.e2-stage[data-place="engine"][data-shape="square"][data-tall="true"] .e2-col { bottom:calc(var(--floor) + 16px); }
.e2-stage[data-place="engine"][data-shape="square"][data-tall="true"] .e2-win { left:calc(var(--m) + var(--col) + 10px); width:calc(100% - var(--m) * 2 - var(--col) - 10px); }
.e2-stage[data-place="engine"][data-shape="square"][data-drawer="open"] .e2-ember-box { left:calc(var(--m) + var(--col) + 12px); width:calc(100% - var(--m) * 2 - var(--col) - var(--dw) - 24px); }

/* ---- a phone: she fills the top of the screen ---- */
.e2-stage[data-place="engine"][data-shape="tall"] { --ember-h:41%; }
.e2-stage[data-place="engine"][data-shape="tall"]:is([data-chat="true"],[data-talking="true"]) { --ember-h:31%; } .e2-stage[data-place="engine"][data-shape="tall"][data-tall="true"] { --ember-h:17%; }
.e2-stage[data-place="engine"][data-shape="tall"][data-kb="true"] { --ember-h:22%; }
.e2-stage[data-place="engine"]:is([data-shape="tall"],[data-shape="low"]) .e2-key { padding-left:23px; } .e2-stage[data-place="engine"][data-shape="low"] .e2-key { padding-left:31px; }
`);
