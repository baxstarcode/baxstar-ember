/* ============================================================
   EMBER 2.0 — STYLE
   Tokens sit on <html data-e2="skin">. Structure first, then one section
   per skin. No text below 12px and no touch target below 44px on a phone.
   ============================================================ */

const E2_CSS_BASE = `
html[data-e2] { --e-r:12px; --e-gap:16px; --e-pad:16px; --e-lift:none; --e-disp:var(--e-body); --e-num:var(--e-disp); --e-hw:600; --e-hs:20px;
  --a-class:#5b8def; --a-guide:#2f9e6e; --a-rent:#28a4c9; --a-sim:#8fb339; --a-consult:#e08a2e; --a-home:#c2648f; --a-none:#8b8b8b; }
html[data-e2], html[data-e2] body { background:var(--e-bg)!important; color-scheme:var(--e-scheme,dark); }
html[data-e2] #root { background:transparent!important; }
html.e2-locked, html.e2-locked body { overflow:hidden; } html.e2-locked .e2-orb * { animation-play-state:paused!important; }
.ember-root.e2-on { background:transparent!important; overflow-x:clip; }
.ember-root.e2-on::before, .ember-root.e2-on::after { display:none; }
.e2 { position:relative; min-height:100vh; min-height:100dvh; color:var(--e-ink); font:400 16px/1.5 var(--e-body); padding-bottom:calc(104px + env(safe-area-inset-bottom)); -webkit-tap-highlight-color:transparent; text-rendering:optimizeLegibility; }
.e2 :where(button,input,textarea,select) { font:inherit; color:inherit; letter-spacing:inherit; }
.e2 :where(h1,h2,h3,p,ul,ol,dl,dd,figure) { margin:0; padding:0; }
.e2 :where(ul,ol) { list-style:none; }
.e2 :where(button) { background:none; border:0; padding:0; cursor:pointer; text-align:inherit; }
.e2 :where(button):disabled { cursor:default; opacity:.5; }
.e2 :where(button,a,input,select,textarea,summary,[tabindex]):focus-visible { outline:3px solid var(--e-focus,var(--e-hot)); outline-offset:2px; }
/* a piece of the wall: walnut, gilt, mat and paper behind glass, or a brass plate screwed to walnut. --fw is its width; the
   plates are stretched as nine pieces, so corners, screws and bevels keep their shape. .e2-frame-light is the lamp beside it. */
.e2-frame { --edge:calc(var(--fw) * .114); --ink:#1b130b; position:relative; isolation:isolate; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:2px; width:100%; min-height:calc(var(--fw) * .74); padding:calc(var(--edge) + 5px); text-align:center; color:var(--ink); border-radius:2px; box-shadow:0 1px 2px rgba(0,0,0,.8),0 9px 20px rgba(0,0,0,.62); }
.e2-frame::before { content:""; position:absolute; inset:0; z-index:-1; border:var(--edge) solid transparent; border-image:url(assets/ember/stage/places/maps/wall-frame.webp) 68 fill / var(--edge) stretch; }
.e2-frame.brass { --edge:calc(var(--fw) * .14); --ink:#120a02; padding:calc(var(--fw) * .112) calc(var(--fw) * .125); text-shadow:0 1px 0 rgba(255,246,214,.62); }
.e2-frame.brass::before { border-image:url(assets/ember/stage/places/maps/wall-plaque.webp) 84 fill / var(--edge) stretch; }
.e2-frame:not([data-fit="0"]) { min-height:0; } .e2-frame.photo { min-height:0; padding:calc(var(--fw) * .078); }
.e2-frame > b { font:400 17px/1.12 var(--e-disp); letter-spacing:.02em; text-wrap:balance; } .e2-frame > strong { font:600 14px/1.2 var(--e-body); text-wrap:balance; } .e2-frame > small:not(.e2-sr) { font:italic 400 13px/1.2 var(--e-body); text-wrap:balance; }
.e2-frame.brass > b { padding:0 6px; }
.e2-frame > img { display:block; max-width:86%; max-height:calc(var(--fw) * .23); margin-bottom:3px; object-fit:contain; } .e2-frame > img.ink { mix-blend-mode:multiply; } .e2-frame.photo > img { width:100%; max-width:none; max-height:none; margin:0; }
.e2-frame-rows { display:grid; align-self:stretch; margin-top:4px; text-align:left; } .e2-frame-rows > span { display:flex; flex-wrap:wrap; justify-content:space-between; gap:0 8px; padding:3px 0 2px; border-top:1px solid rgba(40,24,4,.42); box-shadow:0 -1px 0 rgba(255,244,205,.35); } .e2-frame-rows b { font:600 14px/1.2 var(--e-body); } .e2-frame-rows i { font:400 13px/1.2 var(--e-body); }
.e2-frame-light { position:absolute; inset:1px; pointer-events:none; border-radius:2px; background:linear-gradient(112deg,rgba(255,255,255,0) 36%,rgba(255,255,255,.13) 37%,rgba(255,255,255,.05) 52%,rgba(255,255,255,0) 53%); } .e2-frame.brass .e2-frame-light { background:none; }
.e2-frame.big { --fw:300px; max-width:400px; margin:0 auto; gap:4px; } .e2-frame.big > b { font-size:25px; } .e2-frame.big > strong { font-size:18px; } .e2-frame.big > small:not(.e2-sr) { font-size:16px; } .e2-frame.big .e2-frame-rows b { font-size:16px; } .e2-frame.big .e2-frame-rows i { font-size:15px; }
/* the wall's drawer: every piece large */
.e2-wall { display:grid; gap:18px; } .e2-wall-board { display:grid; gap:6px; }
.e2-wall-board ul { padding:0 4px; } .e2-wall-board li { display:flex; align-items:center; gap:10px; padding:6px 0; } .e2-wall-board li + li { border-top:1px solid var(--e-rule); } .e2-wall-board li > div { flex:1; min-width:0; display:grid; gap:1px; }
.e2-wall-board li strong { font-size:17px; line-height:1.3; font-weight:600; } .e2-wall-board li span { font-size:15px; } .e2-wall-board li small { font-size:14px; line-height:1.4; color:var(--e-soft); } .e2-wall-acts { display:flex; flex:none; }
.e2-wall-form { display:grid; gap:10px; }
/* a room from Ember 1.0, in a window over the one page. Its old frame (name, lights, dock, glass tanks) stays off: the page around it is the new one. */
.e2-room { position:fixed; inset:max(12px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom)); z-index:60; overflow:auto; overscroll-behavior:contain; border-radius:14px; background:#0b0806; border:1px solid var(--e-line); box-shadow:0 0 0 5px #17100a,0 0 0 6px var(--e-line),0 30px 90px 30px rgba(0,0,0,.85),0 0 0 100vmax rgba(0,0,0,.62); color:var(--ink); }
.e2-room > :is(.iron-bg,.tank-wrap,.atmo,.trace,.node,.fixed), .e2-room :is(.ember-header,.console-dock,.pipe-junction) { display:none!important; }
.e2-room .ember-shell { min-height:0; padding:14px clamp(12px,2vw,28px) 22px; }
.e2-room-head { position:sticky; top:0; z-index:20; display:flex; flex-wrap:wrap; align-items:center; gap:8px 14px; padding:10px 14px; background:#140d08; border-bottom:1px solid var(--e-line); color:var(--e-ink); font:400 16px/1.3 var(--e-body); }
.e2-room-head h2 { margin:0; font:var(--e-hw,600) 21px/1.2 var(--e-disp); color:var(--e-head,var(--e-ink)); } .e2-room-head nav { display:flex; flex-wrap:wrap; gap:6px; margin-left:auto; }
.e2-room-head nav .e2-btn[aria-current] { border-color:var(--e-hot); color:var(--e-hot-text,var(--e-hot)); } .e2-room-head .e2-btn:focus-visible { outline:3px solid var(--e-focus,var(--e-hot)); outline-offset:2px; }
.e2-room-voice { flex:1 1 100%; } .e2-room-voice:empty, .e2-room-voice:not(:has(.foreground-voice:not([hidden]))) { display:none; }
@media (min-width:1021px) { .e2-room .ember-shell.ops-fit { height:calc(100dvh - 104px); min-height:640px; padding:10px 28px 16px; } }
@media (max-width:700px) { .e2-room { inset:env(safe-area-inset-top) 0 0; border-radius:0; } .e2-room-head { padding:8px 10px; } .e2-room-head h2 { font-size:18px; } .e2-room-head nav { margin-left:0; flex:1 1 100%; flex-wrap:nowrap; overflow-x:auto; } }
.e2-sr { position:absolute!important; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
.e2-skip { position:fixed; left:12px; top:-80px; z-index:90; background:var(--e-hot); color:var(--e-hot-ink); padding:10px 16px; }
.e2-skip:focus { top:12px; }
.e2-i { display:block; flex:none; }
.e2-backdrop { position:fixed; inset:0; z-index:0; pointer-events:none; overflow:hidden; }
.e2-main { position:relative; max-width:1480px; margin:0 auto; padding:0 14px; outline:none; }

/* top bar */
.e2-top { position:sticky; top:0; z-index:30; display:flex; align-items:center; gap:10px; padding:calc(8px + env(safe-area-inset-top)) 14px 8px; background:var(--e-bar); border-bottom:1px solid var(--e-line); }
.e2-mark { min-height:44px; display:flex; align-items:center; }
.e2-mark span { font:var(--e-mark); letter-spacing:var(--e-mark-ls,0); color:var(--e-mark-c,var(--e-ink)); }
.e2-tabs { display:none; }
.e2-tools { margin-left:auto; display:flex; align-items:center; gap:2px; }
.e2-live { min-height:44px; padding:0 10px; display:flex; align-items:center; gap:7px; font-size:14px; color:var(--e-soft); }
.e2-live i { width:9px; height:9px; border-radius:50%; background:var(--e-soft); }
.e2-live[data-state="live"] i { background:var(--e-ok); } .e2-live[data-state="issue"] i { background:var(--e-warn); }
.e2-live[data-state="busy"] i { background:var(--e-hot); animation:e2-blink 1s ease-in-out infinite; }
@keyframes e2-blink { 50% { opacity:.25; } }

/* blocks */
.e2-today, .e2-weekroom, .e2-goalroom, .e2-askroom { display:flex; flex-direction:column; gap:var(--e-gap); padding:14px 0 20px; }
.e2-rowset { display:grid; gap:var(--e-gap); align-items:start; }
.e2-stack { display:flex; flex-direction:column; gap:var(--e-gap); min-width:0; }
.e2-block { position:relative; min-width:0; background:var(--e-card); border:var(--e-edge); border-radius:var(--e-r); padding:var(--e-pad); box-shadow:var(--e-lift); }
.e2-hero { background:none; border:0; box-shadow:none; padding:4px 0; }
.e2-head { display:flex; align-items:center; gap:10px; min-height:32px; margin-bottom:10px; }
.e2-head h2 { font:var(--e-hw) var(--e-hs)/1.15 var(--e-disp); color:var(--e-head,var(--e-ink)); text-wrap:balance; }
.e2-note { font-size:14px; color:var(--e-soft); margin-left:auto; text-align:right; }
.e2-head > .e2-btn:last-child, .e2-turn { margin-block:-6px; margin-right:-6px; } .e2-head h2 + .e2-btn, .e2-head h2 + .e2-turn { margin-left:auto; }
.e2-turn { display:flex; align-items:center; } .flip .e2-i { transform:scaleX(-1); }
.e2-fine { font-size:14px; line-height:1.45; color:var(--e-soft); margin-top:10px!important; }
.e2-empty { color:var(--e-soft); padding:4px 0 10px!important; }
.e2-link { text-decoration:underline; text-underline-offset:3px; color:inherit; min-height:24px; text-align:left; }

/* controls */
.e2-btn { display:inline-flex; align-items:center; justify-content:center; gap:7px; min-height:44px; padding:0 15px; border-radius:var(--e-br,10px); background:var(--e-key); border:var(--e-key-edge,1px solid var(--e-line)); color:var(--e-ink); font-weight:600; text-decoration:none; white-space:nowrap; transition:filter .15s,transform .1s; }
.e2-btn:hover:not(:disabled) { filter:brightness(1.12); } .e2-btn:active:not(:disabled) { transform:translateY(1px); }
.e2-btn.go { background:var(--e-hot); color:var(--e-hot-ink); border-color:transparent; }
.e2-btn.quiet { background:none; border-color:transparent; box-shadow:none; color:var(--e-soft); }
.e2-btn.small { min-height:36px; padding:0 11px; font-size:14px; } .e2-btn.only { width:44px; padding:0; } .e2-btn.small.only { width:36px; }
.e2-btn.turning .e2-i { animation:e2-turn 1.1s linear infinite; } @keyframes e2-turn { to { transform:rotate(360deg); } }
.e2-acts { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin-top:12px; }
.e2-chips { display:flex; flex-wrap:wrap; gap:8px; margin:4px 0 12px; }
.e2-chip { display:inline-flex; align-items:center; gap:6px; min-height:40px; padding:6px 14px; border-radius:var(--e-cr,20px); border:1px solid var(--e-line); background:var(--e-key); font-size:15px; line-height:1.25; color:var(--e-ink); text-align:left; }
.e2-chip[aria-pressed="true"] { background:var(--e-hot); color:var(--e-hot-ink); border-color:transparent; }
.e2-in { width:100%; min-height:46px; padding:10px 13px; border-radius:var(--e-ir,10px); border:var(--e-in-edge,1px solid var(--e-line)); background:var(--e-in); color:var(--e-ink); font-size:16px!important; line-height:1.45; }
.e2-in::placeholder { color:var(--e-ph,var(--e-soft)); opacity:1; } textarea.e2-in { display:block; resize:vertical; } select.e2-in { appearance:auto; }
.e2-add { display:flex; gap:8px; margin-top:10px; } .e2-add .e2-in { flex:1; min-width:0; } .e2-add.tall { margin-top:0; } .e2-add.tall .e2-in { min-height:52px; font-size:18px!important; } .e2-add.tall .e2-btn { min-height:52px; }
.e2-field { display:block; min-width:0; } .e2-field > span:not(.e2-sr) { display:block; font-size:14px; color:var(--e-soft); margin-bottom:4px; } .e2-field > small { display:block; font-size:14px; color:var(--e-soft); margin-top:4px; }
.e2-row2, .e2-row3 { display:grid; gap:12px; margin:12px 0; grid-template-columns:minmax(0,1fr); } .e2-row3 { grid-template-columns:repeat(2,minmax(0,1fr)); align-items:end; } .e2-row3 > :first-child { grid-column:1/-1; }
.e2-switch { display:flex; align-items:center; gap:12px; min-height:44px; cursor:pointer; } .e2-switch input { appearance:none; flex:none; width:46px; height:26px; border-radius:var(--e-swr,13px); background:var(--e-off); position:relative; margin:0; cursor:pointer; transition:background .15s; }
.e2-switch input::after { content:""; position:absolute; left:3px; top:3px; width:20px; height:20px; border-radius:var(--e-swr,50%); background:var(--e-knob,#fff); transition:transform .15s; } .e2-switch input:checked { background:var(--e-hot); } .e2-switch input:checked::after { transform:translateX(20px); }
.e2-switch + .e2-fine { margin-top:0!important; }
.e2-check { flex:none; width:44px; height:44px; display:grid; place-items:center; margin:-6px -4px -6px -10px; } .e2-check span { width:26px; height:26px; border-radius:var(--e-ck,50%); border:2px solid var(--e-ck-c,var(--e-soft)); display:grid; place-items:center; } .e2-check svg { opacity:0; }
.e2-check[aria-checked="true"] span { background:var(--e-ok); border-color:var(--e-ok); color:var(--e-ok-ink,#fff); } .e2-check[aria-checked="true"] svg { opacity:1; }
.e2-edit { display:block; width:100%; min-height:32px; padding:4px 0; border-radius:4px; overflow-wrap:anywhere; } .e2-edit.empty { color:var(--e-soft); } .e2-edit small { display:block; font-size:14px; color:var(--e-soft); }
.e2-pick { display:inline-flex; align-items:center; gap:7px; min-height:36px; padding:0 10px; border:1px solid var(--e-line); border-radius:var(--e-br,10px); background:var(--e-key); } .e2-pick select { background:transparent; border:0; font-size:16px; min-height:34px; max-width:150px; color:var(--e-ink); } .e2-pick option { color:#111; background:#fff; }
[data-area="class"] { --a:var(--a-class); } [data-area="guide"] { --a:var(--a-guide); } [data-area="rent"] { --a:var(--a-rent); } [data-area="sim"] { --a:var(--a-sim); } [data-area="consult"] { --a:var(--a-consult); } [data-area="home"] { --a:var(--a-home); } [data-area="none"] { --a:var(--a-none); }
.e2-dot { display:inline-block; flex:none; width:10px; height:10px; border-radius:var(--e-dr,50%); background:var(--a); }

/* hero */
.e2-hero { display:grid; justify-items:center; text-align:center; gap:6px; }
.e2-when { width:100%; display:flex; align-items:baseline; justify-content:space-between; gap:12px; } .e2-clock { font:700 34px/1 var(--e-num); font-variant-numeric:tabular-nums; } .e2-clock small { font-size:.42em; margin-left:.2em; color:var(--e-soft); } .e2-date { color:var(--e-soft); }
.e2-orb { position:relative; display:grid; place-items:center; width:min(46vw,190px); aspect-ratio:1; border-radius:50%; flex:none; } .e2-orb > svg, .e2-orb > img { position:relative; width:100%; height:100%; display:block; }
.e2-orb.small { width:64px; }
.e2-now { min-height:62px; max-width:34em; } .e2-now strong { display:block; font:var(--e-hw) 24px/1.2 var(--e-disp); text-wrap:balance; } .e2-now > span { color:var(--e-soft); }
.e2-asks { display:flex; gap:8px; max-width:100%; overflow-x:auto; padding:4px 2px 6px; scrollbar-width:none; } .e2-asks .e2-chip { flex:none; }
.e2-caption p { font-size:20px; line-height:1.35; font-weight:600; text-wrap:pretty; animation:e2-in .25s ease-out; } .e2-caption .soft { color:var(--e-soft); font-weight:400; } @keyframes e2-in { from { opacity:0; } }

/* lists */
.e2-sorted { display:grid; gap:2px; margin:10px 0 0!important; } .e2-sorted li { display:flex; align-items:baseline; gap:9px; padding:4px 0; } .e2-sorted li span { flex:1; min-width:0; overflow-wrap:anywhere; } .e2-sorted em { font-style:normal; font-size:14px; color:var(--e-soft); white-space:nowrap; }
.e2-item { display:flex; flex-wrap:wrap; align-items:center; gap:4px 8px; padding:5px 0; border-bottom:1px solid var(--e-rule,var(--e-line)); } .e2-item:last-child { border-bottom:0; } .e2-item-text { flex:1; min-width:0; overflow-wrap:anywhere; } .e2-item-text small { color:var(--e-soft); font-size:14px; } .e2-item[data-done="true"] .e2-edit { text-decoration:line-through; color:var(--e-soft); }
.e2-item-more { flex:1 0 100%; display:flex; flex-wrap:wrap; gap:6px; padding:4px 0 8px; }
.e2-three .e2-item { padding:9px 0; } .e2-three .e2-edit { font-size:18px; font-weight:600; line-height:1.3; }
.e2-fold { display:flex; align-items:center; gap:6px; min-height:44px; color:var(--e-soft); font-weight:600; } .e2-fold[aria-expanded="true"] .e2-i { transform:rotate(180deg); }
.e2-step-goal { display:flex; align-items:center; gap:8px; color:var(--e-soft); } .e2-step-goal em { font-size:13px; font-style:normal; border:1px solid var(--e-line); border-radius:6px; padding:1px 7px; }
.e2-step-next .e2-edit { font:var(--e-hw) 24px/1.22 var(--e-disp); padding:8px 0 4px; text-wrap:balance; } .e2-step-next .e2-edit.empty { font-weight:400; }

/* the day */
.e2-plan { display:grid; grid-template-columns:74px 14px minmax(0,1fr) auto; align-items:center; gap:0 10px; padding:7px 0; position:relative; } .e2-plan time { font:600 15px/1.2 var(--e-num); font-variant-numeric:tabular-nums; text-align:right; white-space:nowrap; } .e2-plan small { display:block; color:var(--e-soft); font-size:14px; line-height:1.35; overflow-wrap:anywhere; } .e2-plan-title, .e2-plan .e2-edit { font-weight:600; overflow-wrap:anywhere; } .e2-plan .e2-edit { min-height:28px; padding:2px 0; }
.e2-node { width:12px; height:12px; border-radius:50%; background:var(--a); justify-self:center; z-index:1; } .e2-plan::before { content:""; position:absolute; left:90px; top:0; bottom:0; width:2px; background:var(--e-line); } .e2-plan:first-child::before { top:50%; } .e2-plan:last-child::before { bottom:50%; } .e2-plan:only-child::before { display:none; } .e2-plan[data-past="true"] > :not(.e2-check) { opacity:.64; } .e2-plan[data-done="true"] .e2-edit { text-decoration:line-through; } .e2-plan .e2-check { margin:-6px -8px -6px 0; }
.e2-nowmark { display:flex; align-items:center; gap:8px; color:var(--e-hot-text,var(--e-hot)); font:700 14px/1 var(--e-num); padding:2px 0; } .e2-nowmark span { width:74px; text-align:right; white-space:nowrap; } .e2-nowmark::after { content:""; flex:1; height:2px; background:currentColor; }
.e2-facts { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px 16px; } .e2-facts dt { font-size:14px; color:var(--e-soft); } .e2-facts dd { font:700 30px/1.1 var(--e-num); font-variant-numeric:tabular-nums; } .e2-facts dd.words { font-size:20px; line-height:1.5; } .e2-facts dd { white-space:nowrap; } .e2-facts u { text-decoration:none; font-size:.5em; margin:0 .4em 0 .14em; } .e2-facts small { white-space:normal; display:block; font-size:14px; line-height:1.35; color:var(--e-soft); }
.e2-alert { background:var(--e-alert); color:var(--e-alert-ink); padding:9px 12px!important; border-radius:var(--e-ir,10px); margin-bottom:12px!important; }
.e2-need { display:flex; gap:12px; padding:12px 0; border-bottom:1px solid var(--e-rule,var(--e-line)); } .e2-need:last-child { border:0; } .e2-need > .e2-i { margin-top:3px; color:var(--e-hot-text,var(--e-hot)); } .e2-need-text { flex:1; min-width:0; } .e2-need-text > small { color:var(--e-soft); font-size:14px; margin-left:8px; } .e2-need-text > p { overflow-wrap:anywhere; display:-webkit-box; -webkit-line-clamp:4; -webkit-box-orient:vertical; overflow:hidden; } .e2-need .e2-acts { margin-top:8px; gap:6px; } .e2-need > .e2-btn { width:44px; min-height:44px; margin:-10px -10px 0 -8px; flex:none; }
.e2-reply { margin-top:12px; } .e2-off { display:flex; align-items:center; justify-content:space-between; gap:10px; color:var(--e-soft); padding:4px 0!important; }

/* mixer */
.e2-mixer { display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:4px; } .e2-strip { display:grid; grid-template-columns:1fr 1.5fr; grid-template-rows:auto auto auto; gap:6px 3px; justify-items:center; padding:8px 2px; border-radius:8px; } .e2-strip output { grid-column:1/-1; font:700 20px/1 var(--e-num); font-variant-numeric:tabular-nums; } .e2-strip output small { font-size:.7em; color:var(--e-soft); font-weight:500; } .e2-tape { grid-column:1/-1; font-size:12.5px; line-height:1.15; text-align:center; font-weight:600; min-height:2.3em; display:grid; place-items:center; }
.e2-meter { display:flex; flex-direction:column-reverse; justify-content:space-between; width:12px; height:var(--e-fh,150px); } .e2-meter i { flex:1; margin:1.5px 0; background:var(--e-off); border-radius:2px; position:relative; } .e2-meter .lit { background:var(--e-ok); } .e2-meter .lit.warm { background:var(--e-warn); } .e2-meter .lit.hot { background:var(--e-bad); }
.e2-fader { position:relative; width:34px; height:var(--e-fh,150px); cursor:pointer; } .e2-slot { position:absolute; left:50%; top:4px; bottom:4px; width:4px; margin-left:-2px; border-radius:2px; background:var(--e-slot); } .e2-cap { position:absolute; left:0; right:0; bottom:calc(var(--at) * (100% - 24px)); height:24px; touch-action:none; cursor:grab; border-radius:4px; background:var(--e-cap); box-shadow:var(--e-cap-lift,0 2px 5px rgba(0,0,0,.5)); } .e2-cap::before { content:""; position:absolute; inset:-10px -6px; } .e2-cap::after { content:""; position:absolute; left:3px; right:3px; top:11px; height:2px; background:var(--e-cap-line); }
.e2-mix-say { display:flex; flex-wrap:wrap; align-items:center; gap:6px 12px; margin-top:12px!important; }
.e2-counts { display:grid; grid-template-columns:repeat(auto-fit,minmax(96px,1fr)); gap:10px; } .e2-count { position:relative; text-align:center; } .e2-count > button:first-child { width:100%; display:grid; justify-items:center; gap:2px; padding:6px 0; text-align:center; line-height:1.25; } .e2-count > button:first-child span:not(.e2-ring) { font-weight:600; } .e2-count small { color:var(--e-soft); font-size:14px; } .e2-count > .e2-btn { position:absolute; right:-4px; top:-4px; }
.e2-ring { position:relative; display:grid; place-items:center; } .e2-ring svg { position:absolute; inset:0; } .e2-ring circle { fill:none; stroke-width:5; stroke:var(--e-off); } .e2-ring .arc { stroke:var(--e-hot); stroke-linecap:var(--e-capstyle,round); transition:stroke-dasharray .3s; } .e2-ring b { font:700 24px/1 var(--e-num); font-variant-numeric:tabular-nums; } .e2-count[data-met="true"] .arc { stroke:var(--e-ok); }
.e2-kit { display:grid; grid-template-columns:repeat(auto-fill,minmax(98px,1fr)); gap:8px; } .e2-kit.links { margin-top:14px; } .e2-tile { min-height:78px; display:grid; justify-items:center; align-content:center; gap:7px; padding:8px 4px; border-radius:var(--e-br,10px); border:1px solid var(--e-line); background:var(--e-key); color:var(--e-ink); text-align:center; text-decoration:none; font-weight:600; font-size:15px; line-height:1.2; } .links .e2-tile { min-height:62px; font-weight:500; font-size:14px; } .e2-tile .e2-i { color:var(--e-hot-text,var(--e-hot)); }
.e2-lines { margin-top:10px!important; } .e2-lines li { padding:4px 0; color:var(--e-soft); font-size:15px; } .e2-lines time { font-weight:600; margin-right:8px; color:var(--e-ink); }

/* week */
.e2-seven { display:grid; gap:var(--e-gap); grid-template-columns:minmax(0,1fr); } .e2-day .e2-plan { grid-template-columns:70px 14px minmax(0,1fr) auto; } .e2-day .e2-plan::before { left:86px; } .e2-day-todo li { display:flex; align-items:baseline; gap:8px; padding:3px 0; font-size:15px; } .e2-day-line { font-style:italic; margin-top:8px!important; } .e2-day .e2-empty { padding:0!important; }
.e2-days { display:flex; gap:4px; } .e2-days button { flex:1; max-width:44px; height:44px; text-align:center; border-radius:var(--e-br,10px); border:1px solid var(--e-line); background:var(--e-key); } .e2-days button[aria-pressed="true"] { background:var(--e-hot); color:var(--e-hot-ink); }

/* goals */
.e2-goals { display:grid; gap:var(--e-gap); grid-template-columns:minmax(0,1fr); align-items:start; } .e2-goal-top { margin-bottom:12px; } .e2-goal-top h2 { font:var(--e-hw) 26px/1.2 var(--e-disp); } .e2-goal-top .e2-why { color:var(--e-soft); } [data-block="goal"] .e2-step-goal { display:none; } [data-block="goal"] .e2-step { border-left:4px solid var(--a); padding-left:14px; } .e2-sample { font-size:14px; color:var(--e-soft); border:1px dashed var(--e-line); border-radius:var(--e-ir,10px); padding:7px 11px!important; margin-bottom:12px!important; }
.e2-progress { margin:18px 0 4px; } .e2-progress p { margin:6px 0; } .e2-gauge { height:12px; border-radius:var(--e-dr,6px); background:var(--e-off); overflow:hidden; } .e2-gauge i { display:block; height:100%; min-width:4px; background:var(--e-hot); } .e2-28 { display:grid; grid-template-columns:repeat(28,1fr); gap:3px; } .e2-28 i { aspect-ratio:1; border-radius:var(--e-dr,2px); background:var(--e-off); } .e2-28 .lit { background:var(--e-ok); }
.e2-plan-pick ul { display:grid; gap:7px; margin-top:8px; } .e2-done-steps { margin-top:12px; } .e2 summary { min-height:44px; display:flex; align-items:center; cursor:pointer; font-weight:600; color:var(--e-soft); list-style:none; } .e2 summary::-webkit-details-marker { display:none; } .e2 summary::before { content:""; width:8px; height:8px; margin:0 11px 0 3px; border:solid currentColor; border-width:0 2px 2px 0; transform:rotate(-45deg); } .e2 details[open] > summary::before { transform:rotate(45deg); } .e2-done-steps li { padding:4px 0; } .e2-done-steps time { color:var(--e-soft); font-size:14px; margin-right:10px; }
.e2-year { display:grid; grid-template-columns:repeat(auto-fill,minmax(11px,1fr)); gap:3px; } .e2-year i { aspect-ratio:1; border-radius:var(--e-dr,2px); background:var(--e-off); } .e2-year i[data-n="1"] { background:color-mix(in srgb,var(--e-hot) 55%,var(--e-off)); } .e2-year i[data-n="2"] { background:color-mix(in srgb,var(--e-hot) 80%,var(--e-off)); } .e2-year i[data-n="3"] { background:var(--e-hot); } .e2-year .today { outline:2px solid var(--e-ink); } .e2-year .ahead { opacity:.45; }

/* ask */
.e2-askroom { max-width:860px; margin:0 auto; --e-read:18px; padding-bottom:0; } .e2-askroom[data-size="0"] { --e-read:16px; } .e2-askroom[data-size="2"] { --e-read:21px; } .e2-askroom[data-size="3"] { --e-read:25px; }
.e2-ask-bar { display:flex; align-items:center; gap:4px; } .e2-size { margin-left:auto; display:flex; } .e2-size .e2-btn { font-size:15px; min-width:40px; } .e2-size .bigger { font-size:21px; }
.e2-thread { display:flex; flex-direction:column; gap:18px; min-height:38vh; min-height:38dvh; } .e2-end { display:block; height:1px; scroll-margin-bottom:calc(230px + env(safe-area-inset-bottom)); }
.e2-try { display:grid; justify-items:start; gap:9px; } .e2-try p { font-size:19px; margin-bottom:6px; max-width:34em; }
.e2-asked { align-self:flex-end; max-width:88%; text-align:right; } .e2-asked p { display:inline-block; text-align:left; background:var(--e-mine); color:var(--e-mine-ink,var(--e-ink)); padding:10px 15px; border-radius:var(--e-bub,16px 16px 4px 16px); white-space:pre-wrap; overflow-wrap:anywhere; }
.e2-answer { font-size:var(--e-read,17px); line-height:1.55; min-width:0; } .e2-answer footer { display:flex; flex-wrap:wrap; align-items:center; gap:2px 10px; margin-top:8px; font-size:14px; color:var(--e-soft); } .e2-answer footer .e2-btn { margin-left:-8px; } .e2-by { margin-left:auto; }
.e2 .chat-text { overflow-wrap:anywhere; } .e2 .chat-text p { margin:0 0 .75em; white-space:pre-wrap; } .e2 .chat-text > p:first-child { font-size:1.17em; line-height:1.4; font-weight:600; text-wrap:pretty; } .e2 .chat-text > p:only-child { font-weight:500; }
.e2 .chat-text h3 { font:var(--e-hw) 1.15em/1.25 var(--e-disp); margin:1.2em 0 .45em; } .e2 .chat-text hr { border:0; border-top:1px solid var(--e-line); margin:1.1em 0; } .e2 .chat-text ul, .e2 .chat-text ol { margin:.4em 0 .9em; padding-left:1.35em; } .e2 .chat-text ul { list-style:disc; } .e2 .chat-text ol { list-style:decimal; } .e2 .chat-text li { margin:.34em 0; padding-left:.15em; } .e2 .chat-text li::marker { color:var(--e-hot-text,var(--e-hot)); font-weight:700; }
.e2 .chat-text a, .e2-sources a { color:var(--e-hot-text,var(--e-hot)); text-decoration:underline; text-underline-offset:3px; } .e2 .chat-text code { font-family:ui-monospace,Menlo,monospace; font-size:.88em; background:var(--e-in); padding:1px 5px; border-radius:4px; } .e2 .chat-code { background:var(--e-in); border:1px solid var(--e-line); border-radius:var(--e-ir,10px); padding:12px; margin:0 0 1em; } .e2 .chat-code pre { margin:0; white-space:pre-wrap; } .e2 .chat-code code { background:none; padding:0; }
.e2 .chat-table { overflow-x:auto; margin:.6em 0 1em; border:1px solid var(--e-line); border-radius:var(--e-ir,10px); } .e2 .chat-table table { width:100%; border-collapse:collapse; font-size:.92em; } .e2 .chat-table th, .e2 .chat-table td { text-align:left; vertical-align:top; padding:9px 12px; border-bottom:1px solid var(--e-rule,var(--e-line)); min-width:7em; } .e2 .chat-table th { background:var(--e-key); font-weight:700; } .e2 .chat-table tr:last-child td { border-bottom:0; } .e2 .chat-table td:first-child { font-weight:600; }
.e2-did li { display:flex; gap:7px; align-items:center; color:var(--e-ok-text,var(--e-ok)); font-size:16px; font-weight:600; } .e2-sources { margin-top:12px; border-top:1px solid var(--e-line); padding-top:10px; font-size:15px; } .e2-sources h3 { font-size:14px; color:var(--e-soft); font-weight:600; } .e2-sources ol { list-style:decimal; padding-left:1.4em; } .e2-sources li { padding:3px 0; } .e2-sources small { color:var(--e-soft); margin-left:8px; font-size:14px; }
.e2-wait { display:flex; gap:7px; padding:8px 0!important; } .e2-wait i { width:11px; height:11px; border-radius:50%; background:var(--e-hot); animation:e2-blink 1.1s infinite; } .e2-wait i:nth-child(2) { animation-delay:.18s; } .e2-wait i:nth-child(3) { animation-delay:.36s; }
.e2-composer { position:sticky; bottom:calc(92px + env(safe-area-inset-bottom)); z-index:12; display:grid; grid-template-columns:1fr auto; gap:8px; padding:10px; background:var(--e-card-solid,var(--e-card)); border:var(--e-edge); border-radius:var(--e-r); box-shadow:0 6px 24px rgba(0,0,0,.22); } .e2-composer .e2-in { grid-column:1/-1; resize:none; font-size:17px!important; } .e2-deep { justify-self:start; } .e2-under { text-align:center; margin:0 0 6px!important; }

/* voice dock and bottom bar */
.e2-dock { position:fixed; left:0; right:0; bottom:0; z-index:32; pointer-events:none; } .e2-dock > * { pointer-events:auto; }
.e2-bar { display:grid; grid-template-columns:1fr 1fr 84px 1fr 1fr; align-items:end; justify-items:center; padding:6px 8px calc(6px + env(safe-area-inset-bottom)); background:var(--e-bar); border-top:1px solid var(--e-line); } .e2-bar > button:not(.e2-orb) { display:grid; justify-items:center; gap:2px; min-width:64px; min-height:50px; align-content:center; font-size:13px; font-weight:600; color:var(--e-soft); text-align:center; } .e2-bar > button[aria-current] { color:var(--e-nav-on,var(--e-hot-text,var(--e-hot))); } .e2-bar .e2-orb { width:70px; margin-top:-24px; }
.e2-orb-dot { width:66px; height:66px; border-radius:50%; display:grid; place-items:center; background:var(--e-hot); color:var(--e-hot-ink); box-shadow:0 0 0 5px var(--e-bar-solid,var(--e-bg)); }
.e2-orb.small[data-phase="listening"] .e2-orb-dot, .e2-orb.small[data-phase="speaking"] .e2-orb-dot { animation:e2-pulse 1.3s ease-in-out infinite; } @keyframes e2-pulse { 50% { box-shadow:0 0 0 5px var(--e-bar-solid,var(--e-bg)),0 0 0 11px color-mix(in srgb,var(--e-hot) 45%,transparent); } }
.e2-voice { display:none; max-width:680px; margin:0 auto 26px; } .e2-voice[data-on="true"] { display:block; padding:0 10px; } .e2-voice > .e2-caption { background:var(--e-card-solid,var(--e-card)); border:var(--e-edge); border-radius:var(--e-r) var(--e-r) 0 0; border-bottom:0; padding:12px 16px 4px; margin:0 6px; }
.e2 .foreground-voice { width:auto; margin:0 6px; padding:8px 12px; background:var(--e-card-solid,var(--e-card)); border:var(--e-edge); border-radius:var(--e-r); box-shadow:0 8px 28px rgba(0,0,0,.3); color:var(--e-ink); } .e2 .e2-caption + div .foreground-voice { border-top:0; border-radius:0 0 var(--e-r) var(--e-r); } .e2 .foreground-voice[hidden] { display:none; }
.e2 .voice-status { font-size:15px; color:var(--e-soft)!important; } .e2 .voice-actions { margin:4px 0 2px; } .e2 .foreground-voice .chip { min-height:44px; border-radius:var(--e-br,10px); border:1px solid var(--e-line); background:var(--e-key); color:var(--e-ink); font:600 15px/1 var(--e-body); letter-spacing:0; text-transform:none; padding:0 14px; box-shadow:none; } .e2 .foreground-voice .chip.solid { background:var(--e-hot)!important; color:var(--e-hot-ink)!important; border-color:transparent!important; box-shadow:none!important; text-shadow:none!important; } .e2 .voice-live-words { display:none; } .e2 .foreground-voice small { font-size:14px; color:var(--e-soft); } .e2 .foreground-voice audio { color-scheme:var(--e-scheme,dark); }
.e2-toast { position:fixed; left:50%; bottom:calc(112px + env(safe-area-inset-bottom)); z-index:70; transform:translate(-50%,24px); opacity:0; pointer-events:none; transition:.2s; display:flex; align-items:center; gap:14px; max-width:min(92vw,520px); background:var(--e-toast,var(--e-ink)); color:var(--e-toast-ink,var(--e-bg)); padding:6px 8px 6px 16px; border-radius:var(--e-br,10px); min-height:48px; box-shadow:0 8px 30px rgba(0,0,0,.35); } .e2-toast[data-on="true"] { transform:translate(-50%,0); opacity:1; pointer-events:auto; } .e2-toast button { min-height:40px; padding:0 12px; font-weight:700; text-decoration:underline; text-underline-offset:3px; }
.e2-timer { position:sticky; top:calc(60px + env(safe-area-inset-top)); z-index:28; display:flex; align-items:center; gap:10px; padding:6px 14px; background:var(--e-card-solid,var(--e-card)); border-bottom:1px solid var(--e-line); } .e2-timer > i { position:absolute; left:0; bottom:0; height:4px; background:var(--e-hot); } .e2-timer b { font:700 26px/1 var(--e-num); font-variant-numeric:tabular-nums; } .e2-timer > span { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .e2-timer[data-over="true"] { background:var(--e-hot); color:var(--e-hot-ink); } .e2-timer[data-over="true"] .e2-btn { background:var(--e-hot-ink); color:var(--e-hot); }

/* sheets */
.e2-veil { position:fixed; inset:0; z-index:60; background:rgba(0,0,0,.6); display:flex; align-items:flex-end; justify-content:center; } .e2-sheet { width:100%; max-width:640px; max-height:90vh; max-height:90dvh; display:flex; flex-direction:column; background:var(--e-sheet,var(--e-card-solid,var(--e-card))); color:var(--e-ink); border:var(--e-edge); border-radius:var(--e-r) var(--e-r) 0 0; outline:none; animation:e2-rise .2s ease-out; } .e2-sheet.wide { max-width:860px; } @keyframes e2-rise { from { transform:translateY(24px); opacity:0; } }
.e2-sheet > .e2-head { flex:none; padding:12px 10px 8px 18px; margin:0; border-bottom:1px solid var(--e-line); } .e2-sheet > .e2-head h2 { flex:1; } .e2-sheet > .e2-head > .e2-btn { margin:0; } .e2-sheet-body { overflow-y:auto; overscroll-behavior:contain; padding:14px 18px calc(24px + env(safe-area-inset-bottom)); } .e2-sheet-body > section { padding:6px 0 18px; border-bottom:1px solid var(--e-line); } .e2-sheet-body > section:last-child { border:0; } .e2-sheet-body h3 { font:var(--e-hw) 18px/1.3 var(--e-disp); margin:12px 0 4px; } .e2-checks { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:4px 14px; margin-top:8px; }
.e2-rooms li { border-bottom:1px solid var(--e-rule,var(--e-line)); } .e2-rooms button { width:100%; min-height:60px; padding:9px 0; } .e2-rooms b { display:block; font-size:18px; } .e2-rooms small { color:var(--e-soft); font-size:15px; }
.e2-seg { display:inline-flex; border:1px solid var(--e-line); border-radius:var(--e-br,10px); overflow:hidden; } .e2-seg button { min-height:44px; padding:0 16px; font-weight:600; background:var(--e-key); } .e2-seg button[aria-pressed="true"] { background:var(--e-hot); color:var(--e-hot-ink); }
.e2-big-picks { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin:14px 0; } .e2-big-picks button { min-height:92px; text-align:center; border:1px solid var(--e-line); border-radius:var(--e-br,10px); background:var(--e-key); color:var(--e-soft); } .e2-big-picks b { display:block; font:700 38px/1 var(--e-num); color:var(--e-ink); }
.e2-snips li { border-bottom:1px solid var(--e-line); padding:10px 0; } .e2-snips p { margin:4px 0 8px; } .e2-ice-say { margin:14px 0!important; padding:12px 14px!important; border-radius:var(--e-ir,10px); background:var(--e-in); border-left:6px solid var(--e-ok); } .e2-ice-say.no { border-color:var(--e-bad); } .e2-ice-steps { display:grid; gap:4px; margin:14px 0!important; } .e2-ice-steps li { display:flex; gap:12px; color:var(--e-soft); } .e2-ice-steps b { min-width:74px; color:var(--e-ink); } .e2-ice-steps .ok { color:var(--e-ok-text,var(--e-ok)); font-weight:600; }
.e2-skin-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; } .e2-skin { display:grid; gap:3px; align-content:start; padding:8px; border:2px solid var(--e-line); border-radius:var(--e-br,10px); color:var(--e-ink); text-decoration:none; } .e2-skin[aria-checked="true"] { border-color:var(--e-hot); box-shadow:0 0 0 2px var(--e-hot); } .e2-skin b { font-size:17px; margin-top:4px; } .e2-skin small { font-size:14px; line-height:1.35; color:var(--e-soft); } .e2-mini { width:100%; border-radius:6px; display:block; }

@media (min-width:720px) {
  .e2-main { padding:0 22px; } .e2-top { padding-left:22px; padding-right:22px; } .e2-veil { align-items:center; } .e2-sheet { border-radius:var(--e-r); max-height:86vh; } .e2-skin-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } .e2-row2 { grid-template-columns:repeat(2,minmax(0,1fr)); } .e2-row3 { grid-template-columns:2fr 1fr 1fr auto; } .e2-row3 > :first-child { grid-column:auto; }
  .e2-goals { grid-template-columns:repeat(auto-fit,minmax(380px,1fr)); } .e2-seven { grid-template-columns:repeat(2,minmax(0,1fr)); } .e2-strip { padding:10px 6px; gap:8px 4px; } .e2-tape { font-size:14px; } .e2-composer { grid-template-columns:1fr auto auto; align-items:end; } .e2-composer .e2-in { grid-column:auto; }
}
@media (min-width:1080px) {
  .e2 { padding-bottom:110px; } .e2-tabs { display:flex; gap:4px; margin-left:22px; } .e2-tabs button { min-height:44px; padding:0 16px; font-weight:600; color:var(--e-soft); border-bottom:3px solid transparent; } .e2-tabs button[aria-current] { color:var(--e-ink); border-color:var(--e-hot); }
  .e2-bar { width:max-content; margin:0 26px 18px auto; background:none; border:0!important; padding:0; display:block; } .e2-bar > button:not(.e2-orb) { display:none; } .e2-bar .e2-orb { margin:0; } .e2[data-room="today"][data-low="false"] .e2-bar { visibility:hidden; } .e2-voice { margin-bottom:12px; }
  .e2 { --e-pad:20px; --e-gap:20px; } .e2-seven { grid-template-columns:repeat(7,minmax(0,1fr)); gap:10px; } .e2-day { --e-pad:12px; } .e2-day .e2-head { flex-wrap:wrap; gap:0 8px; } .e2-day .e2-plan { grid-template-columns:minmax(0,1fr) auto; } .e2-day .e2-plan time { grid-column:1; text-align:left; color:var(--e-soft); } .e2-day .e2-node, .e2-day .e2-plan::before { display:none; } .e2-day .e2-plan > div { grid-column:1; } .e2-day .e2-plan > .e2-check, .e2-day .e2-plan > a { grid-column:2; grid-row:1/3; } .e2-day .e2-plan { border-left:4px solid var(--a); padding:4px 0 4px 9px; margin-bottom:8px; }
  .e2-orb:not(.small) { width:230px; } .e2-composer { bottom:16px; } .e2-toast { bottom:100px; } .e2-block[data-block="week-add"] { display:grid; grid-template-columns:minmax(0,1fr) auto; gap:0 12px; } .e2-block[data-block="week-add"] > * { grid-column:1/-1; } .e2-block[data-block="week-add"] > .e2-add { grid-column:1; } .e2-block[data-block="week-add"] > .e2-acts { grid-column:2; grid-row:2; margin:0; } .e2-block[data-block="week-add"] > .e2-acts .e2-btn { min-height:52px; }
}
@media (min-width:1400px) { .e2-day { --e-pad:14px; } }
@media (prefers-reduced-motion:reduce) { .e2 *, .e2 *::before, .e2 *::after { animation-duration:.01ms!important; animation-iteration-count:1!important; transition-duration:.01ms!important; } }
@media print { .e2-dock, .e2-top, .e2-toast { display:none; } }
`;
