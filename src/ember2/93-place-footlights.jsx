/* ============================================================
   EMBER — PLACE 9: THE FOOTLIGHTS
   An old theatre seen from the wings. Ember stands centre stage in
   the limelight, the footlights and the dark house beyond her. On a
   computer the fly wall stands beside the stage, close to the eye:
   sheaves, a counterweight, the winch, the thunder run. Under her,
   the prompt corner: four cue boards (the readings), the slate you
   write on, and the keys on an oak sill along the foot of the page.
   This file is the place's stylesheet and the pieces only it has.
   The scene is assets/ember/stage/places/footlights/scene.mjs.
   ============================================================ */
E2_CSS_PLACES.push(`
html[data-e2="footlights"] { --e-body:"Inter",system-ui,sans-serif; --e-disp:"Zilla Slab","Rockwell",Georgia,serif; --e-num:"Alfa Slab One","Zilla Slab",Georgia,serif; --e-hw:700; --e-hs:19px;
  --e-bg:#070504; --e-ink:#f4eddf; --e-soft:#d2c8b4; --e-head:#efc27a; --e-line:#4d3f2e; --e-rule:#2e261c; --e-hot:#ff6a2b; --e-hot-ink:#1d0a02; --e-hot-text:#ff9c66; --e-focus:#ffd089;
  --e-card:#15120f; --e-card-solid:#15120f; --e-sheet:#15120f; --e-edge:1px solid #6b5a43; --e-lift:none; --e-r:6px; --e-br:5px; --e-ir:5px; --e-cr:5px; --e-pad:14px;
  --e-key:#241c15; --e-key-edge:1px solid #6b5a43; --e-in:#080605; --e-in-edge:1px solid #5a4b38; --e-ph:#b9ac93; --e-off:#2c241b; --e-ok:#e6a53c; --e-ok-ink:#201300; --e-ok-text:#efbf63; --e-warn:#ff8a3d; --e-bad:#ff4d32; --e-slot:#040302;
  --e-cap:linear-gradient(180deg,#f1d08b,#94692c 48%,#5e3f17 52%,#c99a4e); --e-cap-line:#2b1a08; --e-mine:#3a2516; --e-alert:#7c1f10; --e-alert-ink:#ffe9dc; --e-toast:#f1dfb9; --e-toast-ink:#221405; --a-none:#8d7d66;
  --still:url(assets/ember/stage/places/footlights/still.webp); --hero-aspect:.75; --hero-k:1.32; --hero-kw:1.7; --hero-cx:.5;
  --stage-window-frame:20px; --stage-window-s-frame:11px; --stage-reading-frame:11px; --stage-reading-s-frame:6px; --stage-drawer-frame:16px; --stage-drawer-s-frame:10px;
  --s-plate:linear-gradient(180deg,rgba(30,32,34,.97),rgba(20,22,24,.98)); --s-brass:#5a3d22; --s-brass-hi:#8a6640; --s-brass-lo:#1c120a; --s-odo:#ffe2b0;
  --s-wheel:linear-gradient(180deg,#040302,#1d1712 44%,#2c231a 50%,#17120d 56%,#040302); --s-wheel-edge:#5a4b38; }
/* her picture inside her box, the same sum as heroRect() in the scene: --hero-k of the box's height unless that is wider than --hero-kw of the box, her foot --hero-k below the box's top, centred at --hero-cx */
.e2-stage[data-place="footlights"] .e2-orb.e2-ember { --oh:min(calc(100cqh * var(--hero-k)),calc(100cqw * var(--hero-kw) / var(--hero-aspect))); top:calc(100cqh - var(--oh) / var(--hero-k)); bottom:auto; left:calc(100cqw * var(--hero-cx) - var(--oh) * var(--hero-aspect) / 2); border-radius:44% 44% 40% 40% / 30% 30% 34% 34%; }
.e2-stage[data-place="footlights"] :is(.e2-console,.e2-dial,.e2-bezel,.e2-post) { display:none; }
/* the sign: a small lit box on the top rail of the cue boards, under her chin */
.e2-stage[data-place="footlights"] .e2-ember-say { font:700 13.5px/1.2 var(--e-disp); letter-spacing:.14em; color:#fff0dc; text-shadow:0 1px 2px rgba(0,0,0,.8); padding:7px 18px; bottom:-17px; z-index:3; }
.e2-stage[data-place="footlights"]:not([data-live]) .e2-ember-say { background:#2a0906; box-shadow:0 2px 6px rgba(0,0,0,.6),inset 0 0 0 1px #0c0a08,inset 0 0 0 3px #7a5a2c; }
/* the cue boards: slate in oak, chalk-white words, a lamp in the corner */
.e2-stage[data-place="footlights"] .e2-read { text-shadow:0 1px 1px rgba(0,0,0,.5); }
.e2-stage[data-place="footlights"] .e2-read-top { font-size:13px; letter-spacing:.11em; padding-right:22px; }
.e2-stage[data-place="footlights"] .e2-read.r-now strong { color:var(--e-ink); }
.e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"]) .e2-col { top:auto; flex-direction:row; gap:8px; height:var(--card); bottom:calc(var(--foot) + var(--win-h) + 8px); }
.e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"]) .e2-col.l { left:var(--m); width:calc(var(--win-w) * .75 - 2px); } .e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"]) .e2-col.r { right:auto; left:calc(var(--m) + var(--win-w) * .75 + 6px); width:calc(var(--win-w) * .25 - 6px); }
.e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"]) .e2-read { flex:1; min-height:0; padding:calc(var(--rf) + 5px) calc(var(--rf) + clamp(6px,.6cqw,11px)) calc(var(--rf) + 6px); gap:0; align-content:space-evenly; }
.e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"]) .e2-read strong { font-size:clamp(15px,1.15cqw,20px); line-height:1.2; -webkit-line-clamp:1; } .e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"]) .e2-read small { font-size:clamp(14px,.92cqw,16px); line-height:1.25; -webkit-line-clamp:1; }
.e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"]) .e2-read.r-now strong { font-size:15px; white-space:nowrap; } .e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo { font-size:20px; vertical-align:-4px; margin-right:6px; } .e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"]) .e2-odo i { padding:3px 3px 2px; }
.e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"])[data-tall="true"] .e2-col { bottom:auto; top:var(--m); }      /* the big window takes the stage; the boards go up out of its way */
/* the slate and its small parts */
.e2-stage[data-place="footlights"] .e2-win .e2-thread { scrollbar-color:#6b5a43 transparent; } .e2-stage[data-place="footlights"] .e2-win .e2-try .e2-hello { letter-spacing:.06em; text-transform:uppercase; }
.e2-stage[data-place="footlights"] .e2-box { background:rgba(4,4,5,.55); border:1px solid #6b5a43; } .e2-stage[data-place="footlights"] .e2-box:focus { border-color:#ffb46b; }
.e2-stage[data-place="footlights"] .e2-thread .e2-chip { background:linear-gradient(180deg,#2d241b,#1a140f); border:1px solid #6b5a43; box-shadow:inset 0 1px 0 rgba(255,232,190,.14),0 2px 5px rgba(0,0,0,.6); border-radius:5px; }
.e2-stage[data-place="footlights"] .e2-pin { font-family:var(--e-body); } .e2-stage[data-place="footlights"] .e2-send { letter-spacing:.14em; font-size:16px; }
.e2-stage[data-place="footlights"] .e2-key { font:700 clamp(15px,1cqw,18px)/1.1 var(--e-disp); letter-spacing:.07em; text-transform:uppercase; } .e2-stage[data-place="footlights"] .e2-drawer-body { scrollbar-color:#6b5a43 transparent; }
.e2-stage[data-place="footlights"] .e2-drawer-head h2 { text-transform:uppercase; letter-spacing:.08em; }
/* the figures are a poster face that comes in one weight */
html[data-e2="footlights"] :is(.e2-clock,.e2-facts dd,.e2-strip output,.e2-ring b,.e2-timer b,.e2-big-picks b,.e2-odo,.e2-nowmark,.e2-plan time) { font-weight:400; }

/* a computer: the stage on the left with the prompt corner under her, the fly wall on the right, the keys on a sill along the foot */
.e2-stage[data-place="footlights"][data-shape="wide"] { --key-h:46px; --foot:calc(var(--m) + var(--key-h) + 14px); --wall-h:calc(100cqh - var(--foot) + 4px); --wall-w:calc(var(--wall-h) * .68); --sw:calc(100cqw - var(--wall-w));
  --card:clamp(96px,12.4cqh,126px); --rest:clamp(204px,25cqh,262px); --chat:clamp(264px,35cqh,390px); --win-w:calc(var(--sw) - var(--m) - 8px); --up:calc(var(--foot) + var(--win-h) + 8px + var(--card) + 8px);
  --bw:var(--win-w); --bh:calc(100cqh - var(--m) - var(--up) - 6px); --hw:min(calc(var(--bh) * .99),calc(var(--bw) * 1.7)); --dw:calc(100cqw - var(--m) * 2 - var(--bw) / 2 - var(--hw) * .36 - 12px); }
.e2-stage[data-place="footlights"][data-shape="wide"][data-talking="true"] { --win-h:max(var(--chat),350px); --hold:max(var(--chat),350px); }
.e2-stage[data-place="footlights"][data-shape="wide"][data-tall="true"] { --win-h:calc(100cqh - var(--foot) - var(--m) - var(--card) - 8px); --up:100cqh; }
.e2-stage[data-place="footlights"][data-shape="wide"] .e2-ember-box { left:var(--m); width:var(--win-w); top:var(--m); bottom:calc(var(--up) + 6px); }
.e2-stage[data-place="footlights"][data-shape="wide"] .e2-win { left:var(--m); bottom:var(--foot); }
.e2-stage[data-place="footlights"][data-shape="wide"] .e2-chest { bottom:var(--m); height:var(--key-h); display:flex; gap:8px; width:calc(50% - var(--m) - 14px); }
.e2-stage[data-place="footlights"][data-shape="wide"] .e2-chest.a { left:calc(var(--m) + 10px); } .e2-stage[data-place="footlights"][data-shape="wide"] .e2-chest.b { right:calc(var(--m) + 10px); }
.e2-stage[data-place="footlights"][data-shape="wide"] .e2-key { flex:1 1 auto; padding:0 6px 0 30px; }
@container (max-width:1500px) { .e2-stage[data-place="footlights"][data-shape="wide"] .e2-key .full { display:none; } .e2-stage[data-place="footlights"][data-shape="wide"] .e2-key .short { display:inline; } }
.e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"]) .e2-drawer { right:var(--m); left:auto; width:var(--dw); top:var(--m); bottom:calc(var(--up) + 6px); }      /* the call board comes down beside her, over the fly wall; her face and the boards stay clear */
.e2-stage[data-place="footlights"][data-shape="wide"] .e2-toast { left:calc(var(--m) + var(--win-w) / 2); bottom:calc(var(--foot) + var(--win-h) + 14px); }
.e2-stage[data-place="footlights"][data-shape="wide"] .e2-hint { display:none; }
/* squarer: she and the fly wall share the top, then the boards, the slate and the keys, each the full width */
.e2-stage[data-place="footlights"][data-shape="square"] { --foot:calc(var(--m) + var(--dock)); --card:clamp(96px,11.6cqh,120px); --rest:clamp(190px,24cqh,250px); --chat:clamp(280px,40cqh,430px); --up:calc(var(--foot) + var(--win-h) + 8px + var(--card) + 8px);
  --wall-h:calc(100cqh - var(--up) + 2px); --wall-w:min(calc(var(--wall-h) * .68),44cqw); --sw:calc(100cqw - var(--wall-w)); --hero-kw:1.1;
  --bw:calc(var(--sw) - var(--m) - 6px); --bh:calc(100cqh - var(--m) - var(--up) - 6px); --hw:min(calc(var(--bh) * .99),calc(var(--bw) * 1.1)); --dw:calc(100cqw - var(--m) * 2 - var(--bw) / 2 - var(--hw) * .30 - 10px); }
.e2-stage[data-place="footlights"][data-shape="square"][data-tall="true"] { --win-h:calc(100cqh - var(--foot) - var(--m) - var(--card) - 8px); --up:100cqh; }
.e2-stage[data-place="footlights"][data-shape="square"] .e2-ember-box { left:var(--m); width:var(--bw); top:var(--m); bottom:calc(var(--up) + 6px); }
.e2-stage[data-place="footlights"][data-shape="square"] .e2-read strong { font-size:16px; }
/* phones: the house behind her, three sheaves turning over her head */
.e2-stage[data-place="footlights"][data-shape="tall"] { --hero-k:1.36; --hero-kw:.683; } .e2-stage[data-place="footlights"][data-shape="low"] { --hero-k:1.3; --hero-kw:1.7; }
.e2-stage[data-place="footlights"]:is([data-shape="tall"],[data-shape="low"]) .e2-key { font-size:13px; letter-spacing:0; padding:0 2px 0 25px; }
.e2-stage[data-place="footlights"]:is([data-shape="tall"],[data-shape="low"]) .e2-ember-say { font-size:12.5px; letter-spacing:.1em; padding:5px 12px; bottom:-10px; }
.e2-stage[data-place="footlights"][data-shape="low"] .e2-ember-say { bottom:5px; }
.e2-stage[data-place="footlights"]:is([data-shape="tall"],[data-shape="low"]) .e2-read-top { padding-right:12px; text-transform:none; font-size:13px; letter-spacing:.01em; }
.e2-stage[data-place="footlights"][data-shape="tall"]:is([data-tall="true"],[data-kb="true"]) .e2-ember-say { display:none; }
.e2-stage[data-place="footlights"]:is([data-shape="wide"],[data-shape="square"])[data-tall="true"] .e2-ember-say { display:none; }

/* the spaces the scene draws in: the view of the house, the fly wall, the prompt desk under her, and the sill the keys stand on */
.fl-house, .fl-wall, .fl-desk, .fl-sill { position:absolute; display:block; pointer-events:none; } .fl-sill { display:none; }
.e2-stage:is([data-shape="wide"],[data-shape="square"]) .fl-house { left:0; top:0; width:var(--sw); bottom:var(--up); }
.e2-stage:is([data-shape="wide"],[data-shape="square"]) .fl-wall { right:0; top:0; width:var(--wall-w); height:var(--wall-h); }
.e2-stage:is([data-shape="wide"],[data-shape="square"]) .fl-sill { display:block; left:5px; right:5px; bottom:5px; height:calc(var(--key-h) + 18px); }
.e2-stage:is([data-shape="wide"],[data-shape="square"]) .fl-desk { left:0; top:calc(100cqh - var(--up) - 1px); bottom:calc(var(--key-h) + 22px); }
.e2-stage[data-shape="wide"] .fl-desk { width:calc(var(--win-w) + var(--m) + 10px); } .e2-stage[data-shape="square"] .fl-desk { right:0; }
.e2-stage:is([data-shape="wide"],[data-shape="square"])[data-tall="true"] .fl-house, .e2-stage[data-shape="square"][data-tall="true"] .fl-wall { display:none; }
.e2-stage[data-shape="tall"] .fl-house { left:0; right:0; top:0; height:calc(var(--top) + var(--ember-h)); } .e2-stage[data-shape="tall"] .fl-wall { left:0; right:0; top:var(--top); height:20cqw; }
.e2-stage[data-shape="tall"] .fl-desk { left:0; right:0; top:calc(var(--top) + var(--ember-h)); bottom:0; }
.e2-stage[data-shape="low"] .fl-house { left:0; width:var(--left); top:0; bottom:0; } .e2-stage[data-shape="low"] .fl-wall { left:0; width:var(--left); top:0; height:calc(var(--left) * .364); }
.e2-stage[data-shape="low"] .fl-desk { left:var(--left); right:0; top:0; bottom:0; }

/* still: the same furniture, painted plainly, until the engine draws it (and where it cannot) */
.e2-stage[data-place="footlights"]:not([data-live]) .e2-read { background:linear-gradient(180deg,#22262a,#181b1e); border-radius:4px; box-shadow:inset 0 0 0 2px #1c120a,inset 0 0 0 calc(var(--rf) - 2px) #5a3d22,inset 0 0 0 var(--rf) #2a1a0c,0 10px 28px rgba(0,0,0,.6); }
.e2-stage[data-place="footlights"]:not([data-live]) :is(.e2-key,.e2-pin) { background:linear-gradient(180deg,#201a15,#0f0c0a); border-radius:5px; box-shadow:inset 0 0 0 1px #0c0a08,inset 0 0 0 3px #7a6238,inset 0 0 0 4px #241b10,0 3px 8px rgba(0,0,0,.6); }
.e2-stage[data-place="footlights"]:not([data-live]) .e2-pin { background:#1b1e21; border-radius:3px; box-shadow:inset 0 0 0 1px #0c0a08,inset 0 0 0 2px #7a6238,0 2px 5px rgba(0,0,0,.6); }
.e2-stage[data-place="footlights"]:not([data-live]) .e2-send { background:linear-gradient(180deg,#8a1a14,#560d0a); box-shadow:inset 0 0 0 1px #0c0a08,inset 0 0 0 4px #7a6238,inset 0 0 0 5px #241b10,0 3px 9px rgba(0,0,0,.6); }
.e2-stage:not([data-live]) .fl-sill { background:linear-gradient(180deg,#4a321c,#2a1b0e); border-radius:3px; box-shadow:0 -6px 16px rgba(0,0,0,.6); }
.e2-stage:not([data-live]) .fl-desk { background:linear-gradient(180deg,#6a4a2a,#241710 7px,#1c120b); }
`);

/* What only this place has on the page: the spaces its scene draws in. They are for the eye only. */
function E2FootlightsParts() {
  return <>
    <i className="fl-house" data-stage-box="house" aria-hidden="true" />
    <i className="fl-desk" data-stage-box="desk" aria-hidden="true" />
    <i className="fl-wall" data-stage-box="wall" aria-hidden="true" />
    <i className="fl-sill" data-stage-box="sill" aria-hidden="true" />
  </>;
}
E2_PLACE_PARTS.footlights = E2FootlightsParts;
