/* ============ place 7: The Deep ============
   The bridge of a submarine on the bottom of a northern lake. Ember is the helm in front of the one great porthole;
   the readings hang as rails along the top so the bulkheads and their handwheels stay in view; the plotting glass
   (dark glass, pale writing) is the text window, with one row of keys under it. The drawer is a hatch on the right.
   The sums for her picture (--hero-k of her box's height, 7% of her own height below it) repeat heroRect() and
   restBox() in assets/ember/stage/places/deep/scene.mjs. */
E2_CSS_PLACES.push(`
html[data-e2="deep"] { --e-body:"Barlow",system-ui,sans-serif; --e-disp:"Allerta Stencil","Arial Narrow",sans-serif; --e-num:"Allerta Stencil","Courier New",monospace; --e-hw:400; --e-hs:19px;
  --e-bg:#030706; --e-ink:#e8f5ee; --e-soft:#b4cfc2; --e-head:#efc878; --e-line:#33503f; --e-rule:#1f332a; --e-hot:#ff9a3c; --e-hot-ink:#1c0d02; --e-hot-text:#ffb872; --e-focus:#ffd089;
  --e-card:#0a1512; --e-card-solid:#0a1512; --e-sheet:#0a1512; --e-edge:1px solid #55705f; --e-lift:none; --e-r:7px; --e-br:5px; --e-ir:5px; --e-cr:5px; --e-pad:14px;
  --e-key:#13221c; --e-key-edge:1px solid #4d6a5b; --e-in:#040a08; --e-in-edge:1px solid #48655a; --e-ph:#a3bdb0; --e-off:#1c2c26; --e-ok:#5fd6a0; --e-ok-ink:#03150d; --e-ok-text:#8fe6bd; --e-warn:#ffb04d; --e-bad:#ff5a3c; --e-slot:#020504;
  --e-cap:linear-gradient(180deg,#d9cfa4,#8c7a48 48%,#55481f 52%,#b8a468); --e-cap-line:#17130a; --e-mine:#17352b; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#dcf1e4; --e-toast-ink:#06140e; --a-none:#74907f;
  --still:url(assets/ember/stage/places/deep/still.webp); --hero-aspect:.7997; --hero-k:.855;
  --stage-window-frame:22px; --stage-window-s-frame:12px; --stage-reading-frame:13px; --stage-reading-s-frame:7px; --stage-drawer-frame:17px; --stage-drawer-s-frame:10px;
  --s-plate:linear-gradient(180deg,rgba(9,19,16,.95),rgba(4,9,8,.97)); --s-brass:#6f6a36; --s-brass-hi:#b5ae66; --s-brass-lo:#232110; --s-odo:#c9ffe0;
  --s-wheel:linear-gradient(180deg,#010403,#0c1a15 44%,#183028 50%,#0a1511 56%,#010403); --s-wheel-edge:#3c5a4c; }
.e2-stage[data-place="deep"] .e2-orb.e2-ember { --oh:min(calc(100cqh * var(--hero-k)),calc(100cqw * 1.3)); bottom:calc(var(--oh) * -.07); border-radius:42% 42% 10% 10% / 36% 36% 8% 8%; }
.e2-stage[data-place="deep"] :is(.e2-console,.e2-post,.e2-bezel,.e2-dial b) { display:none; }
.e2-stage[data-place="deep"] .e2-read-top, .e2-stage[data-place="deep"] .e2-ember-say { letter-spacing:.07em; font-weight:400; }
.e2-stage[data-place="deep"] .e2-read-top { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.e2-stage[data-place="deep"] .e2-ember-say { text-shadow:0 0 10px rgba(90,240,170,.45); font-size:13px; }
.e2-stage[data-place="deep"] .e2-odo span { text-shadow:0 0 12px rgba(90,240,170,.5); } .e2-stage[data-place="deep"] .e2-odo i { padding-top:6px; padding-bottom:3px; }
.e2-stage[data-place="deep"] .e2-read.r-now strong { color:var(--e-ink); }
.e2-stage[data-place="deep"] :is(.e2-drawer-body,.e2-win .e2-thread) { scrollbar-color:#4d6a5b transparent; }
.e2-stage[data-place="deep"] .e2-win .e2-try .e2-hello { letter-spacing:.03em; font-weight:400; }
.e2-stage[data-place="deep"] .e2-thread .e2-chip { background:linear-gradient(180deg,#1b2f27,#0d1814); border:1px solid #6f7f55; box-shadow:inset 0 1px 0 rgba(200,255,220,.14),0 2px 5px rgba(0,0,0,.6); }
.e2-stage[data-place="deep"] .e2-box { background:rgba(2,8,6,.8); border:1px solid #6f7f55; box-shadow:inset 0 2px 12px #000,0 1px 0 rgba(200,255,220,.1); }
.e2-stage[data-place="deep"] .e2-box:focus { border-color:#a9f5cf; box-shadow:inset 0 2px 12px #000,0 0 0 2px rgba(110,235,170,.55),0 0 26px rgba(70,220,150,.3); }
.e2-stage[data-place="deep"] .e2-pin[aria-pressed="true"] { text-shadow:0 0 10px rgba(90,240,170,.6); }
.e2-stage[data-place="deep"] .e2-hint { background:rgba(3,8,7,.92); }
.e2-stage[data-place="deep"] .e2-send { font-weight:400; letter-spacing:.08em; font-size:16px; }
.e2-stage[data-place="deep"] .e2-drawer-head h2 { font-weight:400; }
.e2-stage[data-place="deep"] select option { background:#0c1814; color:#e8f5ee; }
.e2-stage[data-place="deep"]:not([data-live]) :is(.e2-key,.e2-pin) { background:linear-gradient(180deg,#1b2d26,#0a1411); }
.e2-stage[data-place="deep"]:not([data-live]) .e2-key { background:radial-gradient(circle at 15px 50%,#8a5a1c 0 2.4px,#241a0b 3px 4.8px,transparent 5.4px),linear-gradient(180deg,#1b2d26,#0a1411); }      /* its lamp, so the word sits where it will when the engine draws */
.e2-stage[data-place="deep"]:not([data-live]) .e2-ember-say { background:#0a1512; }

/* a computer: rails along the top on each side of the porthole, the plotting glass in the middle of the foot, ten keys in a row under it */
.e2-stage[data-place="deep"][data-shape="wide"] { --m:16px; --key-h:44px; --hang:clamp(92px,11.5cqh,112px); --hero-k:.855; --win-w:min(980px,60cqw); --rest:clamp(224px,28cqh,310px);
  --rail:calc(50cqw - var(--m) - 8px - (100cqh - 82px - var(--rest)) * .453); --rw:calc((var(--rail) - 10px) / 2); --in:calc(100cqw - var(--m) * 2); }
.e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"])[data-drawer="open"] { --win-h:var(--rest); --hold:var(--rest); }
.e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"])[data-drawer="open"][data-talking="true"] { --win-h:max(var(--rest),350px); --hold:max(var(--rest),350px); }
.e2-stage[data-place="deep"][data-shape="wide"][data-tall="true"] { --win-h:calc(100% - var(--m) * 2 - var(--key-h) - var(--hang) - 22px); }
.e2-stage[data-place="deep"][data-shape="wide"] .e2-ember-box { bottom:calc(var(--m) + var(--key-h) + 14px + var(--hold)); }
.e2-stage[data-place="deep"][data-shape="wide"] .e2-win { bottom:calc(var(--m) + var(--key-h) + 10px); }
.e2-stage[data-place="deep"][data-shape="wide"] .e2-chest { height:var(--key-h); width:calc(50% - var(--m) - 4px); display:flex; }
.e2-stage[data-place="deep"][data-shape="wide"] .e2-key { flex:1 1 0; padding:0 6px 0 30px; font-size:15px; }
.e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]) .e2-col { top:var(--m); flex-direction:row; gap:10px; height:var(--hang); }
.e2-stage[data-place="deep"][data-shape="wide"] .e2-col.l { width:var(--rail); } .e2-stage[data-place="deep"][data-shape="wide"] .e2-col.r { width:var(--rw); }
.e2-stage[data-place="deep"][data-shape="wide"] .e2-read.r-step { position:absolute; top:0; height:100%; width:var(--rw); left:calc(var(--in) - var(--rw) * 2 - 10px); }
.e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]) .e2-read { flex:1 1 0; min-height:0; padding:calc(var(--rf) + 4px) calc(var(--rf) + 8px); gap:1px; }
.e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]) .e2-read strong { font-size:clamp(17px,1.15cqw,20px); -webkit-line-clamp:1; } .e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]) .e2-read small { font-size:clamp(14px,.95cqw,16px); -webkit-line-clamp:1; }
.e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo { font-size:22px; vertical-align:-6px; }
@container (max-height:800px) { .e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo { font-size:19px; vertical-align:-5px; } .e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo i { padding-top:5px; padding-bottom:2px; } }
@container (max-width:1560px) { .e2-stage[data-place="deep"][data-shape="wide"] .e2-hint { display:none; } }
/* the depth gauge and the chronometer are bolted to the bulkheads under the outer ends of the rails */
.e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]) .e2-dial { position:absolute; top:calc(var(--hang) + 12px); --dial:clamp(96px,14cqh,150px); }
.e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]) .e2-dial.d-clock { right:0; }
/* Before the engine draws, the two dials keep their places unseen (the shared sheet takes them away), so the engine's first measure already holds them and its first frame is whole. */
.e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]):not([data-live]) .e2-dial { display:grid; visibility:hidden; }
.e2-stage[data-place="deep"][data-shape="wide"] .e2-dial.d-fire { left:calc(var(--rw) - var(--in)); }
.e2-stage[data-place="deep"]:is([data-shape="wide"],[data-shape="square"]) .e2-drawer { top:calc(var(--m) + var(--hang) + 12px); }
.e2-stage[data-place="deep"][data-shape="wide"] .e2-drawer { bottom:calc(var(--m) + var(--key-h) + 22px + var(--hold)); }
.e2-stage[data-place="deep"][data-shape="wide"] .e2-toast { bottom:calc(var(--m) + var(--key-h) + var(--win-h) + 24px); }

/* a squarer window: one rail across the top, the plotting glass between the sound room and the pump */
.e2-stage[data-place="deep"][data-shape="square"] { --hang:clamp(94px,10.5cqh,108px); --dw:min(34cqw,360px); --hero-k:.907; --win-w:64cqw; --in:calc(100cqw - var(--m) * 2); }
.e2-stage[data-place="deep"][data-shape="square"][data-tall="true"] { --win-w:calc(100% - var(--m) * 2); --win-h:calc(100% - var(--m) * 2 - var(--dock) - var(--hang) - 12px); }
.e2-stage[data-place="deep"][data-shape="square"] .e2-col.l { width:calc(var(--in) * .75 - 5px); } .e2-stage[data-place="deep"][data-shape="square"] .e2-col.r { width:calc(var(--in) * .25 - 5px); }
.e2-stage[data-place="deep"][data-shape="square"] .e2-ember-box { top:calc(var(--m) + var(--hang) + 4px); }
.e2-stage[data-place="deep"][data-shape="square"] .e2-dial.d-fire { left:calc(var(--in) * -.75 - 5px); }

.e2-stage[data-place="deep"][data-shape="square"][data-drawer="open"] .e2-ember-box { width:calc(100% - 130px); }      /* she leans aside for the hatch */
/* the drawer is narrow here: six faders side by side need every pixel for their names */
.e2-stage[data-place="deep"][data-shape="square"] .e2-drawer .e2-mixer { margin:0 -9px; gap:2px; } .e2-stage[data-place="deep"][data-shape="square"] .e2-drawer .e2-tape { font-size:12.5px; letter-spacing:-.01em; }
.e2-stage[data-place="deep"][data-shape="tall"] { --hero-k:1; } .e2-stage[data-place="deep"][data-shape="low"] { --hero-k:.95; }
/* the still scene on a phone: the porthole where the engine would draw it */
.e2-stage[data-place="deep"][data-shape="tall"] .e2-still { background-size:auto 60.4%; background-position:50% -8.2%; } .e2-stage[data-place="deep"][data-shape="low"] .e2-still { background-size:auto 139%; background-position:-34cqw 0; }
/* what runs on below the edge of the writing fades out there, so a line is never cut in half by the box under it */
.e2-stage[data-place="deep"] .e2-win .e2-thread { padding-bottom:14px; -webkit-mask-image:linear-gradient(#000 calc(100% - 14px),transparent); mask-image:linear-gradient(#000 calc(100% - 14px),transparent); }
/* a phone held upright: the first plate is the widest, since its last line carries a time and how long until it ("in 1h 35m · 12:15 PM") */
.e2-stage[data-place="deep"][data-shape="tall"] .e2-read.r-next { flex:1.32 1 0; } .e2-stage[data-place="deep"][data-shape="tall"] .e2-read:not(.r-next) { flex:1 1 0; }
/* a drawer's own writing fades at its foot too */
.e2-stage[data-place="deep"] .e2-drawer-body { -webkit-mask-image:linear-gradient(#000 calc(100% - 16px),transparent); mask-image:linear-gradient(#000 calc(100% - 16px),transparent); }
`);
