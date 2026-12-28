/* ============================================================
   EMBER — PLACES AND THE STAGE
   One page, eleven places. A place is a scene the stage engine draws
   (assets/ember/stage/places/<id>/) plus a block of tokens and layout
   in its own 93-place-<id>.jsx. Only places marked built show in the picker.
   The five Dec 22 looks are gone from here; a saved old look id falls
   back to the flagship (the first place in the list). Ember 1.0 itself is kept whole at /classic/.
   How to add a place: docs/EMBER-STAGE.md.
   ============================================================ */

const E2_PLACES = [
  { id: "engine", built: true, name: "The Engine Room", line: "Her first portrait come alive: the brass skull with red lens eyes center stage, the furnace in her chest, and a bay of riveted brass where every gauge, gear and valve works.", bar: "#0a0705", fonts: "", hinge: "right" },
  { id: "throne", built: true, name: "The Furnace Throne", line: "A brass skull the size of a building with a furnace in her chest, enthroned in a foundry hall. Center stage, the text window under her.", bar: "#0a0705", fonts: "", hinge: "right" },
  { id: "icehouse", built: true, name: "The Ice House", line: "A fish house at night. She is the stove, the window shows the northern lights, and you write in the logbook by lantern.", bar: "#080d12", fonts: "family=Special+Elite&family=Zilla+Slab:wght@400;500;600;700", hinge: "left" },
  { id: "valves", built: true, name: "The Valve Room", line: "A recording room inside a giant tube amplifier. Meters with needles, tape reels turning, and your mix as six real faders on the desk.", bar: "#070605", fonts: "family=Oswald:wght@500;600;700&family=Permanent+Marker", hinge: "right" },
  { id: "train", built: true, name: "The Night Train", line: "The cab of a locomotive at speed, at night. Her face is the firebox door, the gauges and the governor work, and the dark country streams past the windows.", bar: "#070605", fonts: "family=Barlow:wght@400;500;600;700&family=Oswald:wght@500;600", hinge: "right" },
  { id: "clock", built: true, name: "The Clock Tower", line: "Behind the great glass dial, inside the movement. Every wheel is in mesh and turning, the pendulum swings, and the dial tells the real time, read from behind.", bar: "#080604", fonts: "family=Marcellus+SC&family=Playfair+Display:wght@700&family=Source+Serif+4:wght@400;600;700", hinge: "right" },
  { id: "maps", built: true, name: "The Map Room", line: "A chart room at night. She is the sun of a brass orrery that really turns, a machine in the cabinet draws the tide, and you write on the chart.", bar: "#070504", fonts: "family=IM+Fell+English+SC&family=Spectral:wght@400;500;600;700", hinge: "right" },
  { id: "deep", built: true, name: "The Deep", line: "The bridge of a brass submarine on the bottom of a northern lake. She is the helm, walleye and pike swim past the one great porthole, and you write on the plotting glass.", bar: "#030706", fonts: "family=Allerta+Stencil&family=Barlow:wght@400;500;600;700", hinge: "right" },
  { id: "cipher", built: true, name: "The Cipher Desk", line: "A brass cipher machine in a code room at night. She is its crown, the paper in it is yours to type on, and every key you press moves it.", bar: "#08090a", fonts: "family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=Oswald:wght@400;500;600", hinge: "right" },
  { id: "footlights", built: true, name: "The Footlights", line: "An old theatre seen from the wings. She stands in the limelight with the house beyond; beside you the fly wall works: sheaves, a counterweight, the winch.", bar: "#070504", fonts: "family=Alfa+Slab+One&family=Zilla+Slab:wght@600;700", hinge: "top" },
  { id: "silo", built: true, crew: true, name: "The Silo", line: "Launch control, sixty feet down, some time in the Cold War. Two tired officers on camera, green screens, red keys, and a hand that slides a floppy disk in when they go to work.", bar: "#040705", fonts: "family=Barlow:wght@400;500;600;700&family=Barlow+Condensed:wght@500;600;700&family=Overpass+Mono:wght@400;500;600;700", hinge: "right" },
];
/* A place may bring pieces of its own onto the page: its own file (93-place-<id>.jsx) puts a component here under
   its id. The shell draws it inside the glass, behind the shared furniture, and hands it what it knows
   ({ host, shape, small, phase, drawer, tall, open, flip }). Its pieces follow the same rules as any furniture. */
const E2_PLACE_PARTS = {};
const E2_STAGE_BASE = `${(typeof window !== "undefined" && window.EMBER_ASSET_ROOT) || "assets/ember"}/stage/`;
// His pick if that place exists, otherwise the flagship. Old look ids (foundry, chart, board, noon, night) land here too.
const e2Place = (id) => E2_PLACES.find((p) => p.id === id && p.built) || E2_PLACES[0];
function e2SetPlace(id) { e2Live.looksAt = Date.now(); e2Settings.set((s) => ({ ...s, skin: e2Place(id).id, autoSkin: false })); }
function useE2Place(settings) {
  const place = e2Place((typeof window !== "undefined" && window.__EMBER_PLACE) || settings.skin);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.e2 = place.id;
    let meta = document.querySelector('meta[name="theme-color"]'); const was = meta?.content;
    if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
    meta.content = place.bar;
    if (place.fonts && !document.querySelector(`link[data-e2-font="${place.id}"]`)) {
      const link = document.createElement("link");
      Object.assign(link, { rel: "stylesheet", href: `https://fonts.googleapis.com/css2?${place.fonts}&display=swap` });
      link.dataset.e2Font = place.id; document.head.appendChild(link);
    }
    return () => { delete root.dataset.e2; if (was) meta.content = was; };
  }, [place.id]);
  return place;
}

/* ---------- what she is doing ----------
   Nothing here measures sound. The stage is told the state and, while she speaks, the words of the phrase. */
const e2Phase = (v) => v.phase === "playing" ? "speaking" : v.phase === "starting" ? "open" : v.phase === "listening" ? "listening" : v.busy ? "thinking" : v.conversation ? "open" : "idle";
const E2_ORB_SAY = { speaking: "Interrupt Ember", listening: "Stop listening", thinking: "Stop Ember", open: "Stop the conversation", idle: "Talk to Ember", error: "Talk to Ember" };
const E2_STATE_SAY = { speaking: "Speaking. Tap to cut in", listening: "Listening", thinking: "Thinking", open: "Opening mic…", idle: "Tap to talk", error: "That did not work. Tap to try again" };
// In a place with a crew he is talking to two men on a wire, not to her.
const E2_CREW_ORB_SAY = { speaking: "Interrupt the crew", listening: "Stop listening", thinking: "Stop the crew", open: "Stop the conversation", idle: "Talk to the crew", error: "Talk to the crew" };
const E2_CREW_STATE_SAY = { speaking: "Transmitting. Tap to cut in", listening: "Receiving", thinking: "Decoding", open: "Opening mic…", idle: "Tap to talk", error: "No copy. Tap to try again" };
const e2OrbSay = (place, phase) => (place.crew ? E2_CREW_ORB_SAY : E2_ORB_SAY)[phase], e2StateSay = (place, phase) => (place.crew ? E2_CREW_STATE_SAY : E2_STATE_SAY)[phase];
function e2PhaseNow(host) {
  const v = host.voice, p = e2Phase(v);
  if (p !== "idle") return p;
  if (host.thinking) return "thinking";
  return host.chatError || /could not|couldn.t|failed|blocked|denied|not allowed|no microphone/i.test(v.open ? v.note || "" : "") ? "error" : "idle";
}

/* ---------- the window's shape ---------- */
const e2ShapeOf = (w, h) => h < 520 && w > h ? "low" : w / h < 0.8 ? "tall" : w / h < 1.25 || w < 1100 ? "square" : "wide";
const e2ShapeMem = { w: 0, full: 0, kb: false };
function useE2Shape() {
  const read = () => {
    const vv = window.visualViewport, z = vv?.scale || 1, w = Math.round(vv ? vv.width * z : innerWidth), h = Math.round(vv ? vv.height * z : innerHeight), m = e2ShapeMem;      // pinching in is not a smaller window
    if (m.w !== w) { m.w = w; m.full = h; m.kb = false; } else m.full = Math.max(m.full, h);
    // The on-screen keyboard is up: only where there is one, and only while something is being typed in. A shorter window on a computer is just a shorter window.
    // It is still on its way down for a moment after the typing stops, so once up it counts until the height is back.
    const kb = h < m.full - 140 && window.matchMedia("(pointer: coarse)").matches && (m.kb || /^(?:TEXTAREA|INPUT)$/.test(document.activeElement?.tagName || ""));
    m.kb = kb; if (!kb && h < m.full - 140) m.full = h;
    return { shape: e2ShapeOf(w, kb ? m.full : h), kb, w, h, top: vv ? Math.round(vv.offsetTop) : 0 };
  };
  const [s, set] = useState(read);
  useEffect(() => {
    const f = () => set((was) => { const now = read(); return was.shape === now.shape && was.kb === now.kb && was.w === now.w && was.h === now.h && was.top === now.top ? was : now; });
    window.addEventListener("resize", f); window.visualViewport?.addEventListener("resize", f); window.visualViewport?.addEventListener("scroll", f);
    return () => { window.removeEventListener("resize", f); window.visualViewport?.removeEventListener("resize", f); window.visualViewport?.removeEventListener("scroll", f); };
  }, []);
  return s;
}

/* ---------- the stage engine: loaded after the page is usable, only for the chosen place ---------- */
let e2StageLoad = null, e2StageTry = 0;
function e2StageApi() {
  if (window.EmberStage) return Promise.resolve(window.EmberStage);
  if (!e2StageLoad) e2StageLoad = new Promise((done) => {
    const s = document.createElement("script"), end = () => { if (!window.EmberStage) e2StageLoad = null; done(window.EmberStage || null); };      // a failed load is not kept: the next try asks again
    s.type = "module"; s.src = `${E2_STAGE_BASE}boot.mjs?v=${encodeURIComponent(BUILD_STAMP)}${e2StageTry ? `&r=${e2StageTry}` : ""}`; e2StageTry++;
    window.addEventListener("ember-stage", end, { once: true }); s.onerror = end; setTimeout(end, 20000);
    document.head.appendChild(s);
  });
  return e2StageLoad;
}
/* state: "still" (the first picture, before the engine draws), "live", or "none" (no WebGL: the still stays).
   tries: a load that failed on weak signal is tried again, on a fresh canvas, when the signal is back or a little later. */
function useE2Stage(refs, place, phase, host) {
  const [state, setState] = useState("still"), [tries, setTries] = useState(0), stage = useRef(null), want = useRef(phase); want.current = phase;
  useEffect(() => {
    let dead = false, mine = null, later = 0;
    const again = () => { if (!dead && !window.__EMBER_STAGE_TEST) setTries((n) => n + 1); };
    const failed = () => { setState("none"); if (tries < 6) { later = setTimeout(again, [3000, 8000, 20000, 60000, 60000, 60000][tries]); window.addEventListener("online", again, { once: true }); } };
    const go = async () => {
      const api = await e2StageApi();
      if (dead) return;
      if (!api) { failed(); return; }
      if (!api.supported()) { setState("none"); return; }
      try {
        mine = await api.mount(refs.root.current, { canvas: refs.canvas.current, glass: refs.glass.current, place: place.id, base: E2_STAGE_BASE, test: window.__EMBER_STAGE_TEST || null, attempt: tries, cancelled: () => dead,
          onLive: () => { if (!dead) setState("live"); }, onError: () => { if (!dead) setState("none"); } });
      } catch (e) { if (dead) return; if (window.__EMBER_STAGE_TEST) { setState("none"); window.__emberStageError = String(e && e.message || e); } else failed(); return; }
      if (dead) { mine.destroy(); return; }
      stage.current = mine; window.__emberStage = mine; mine.setPhase(want.current);
    };
    const idle = window.requestIdleCallback ? requestIdleCallback(go, { timeout: 900 }) : setTimeout(go, 80);
    return () => { dead = true; clearTimeout(later); window.removeEventListener("online", again); if (window.requestIdleCallback) cancelIdleCallback(idle); else clearTimeout(idle); if (mine) mine.destroy(); stage.current = null; if (window.__emberStage === mine) window.__emberStage = null; setState("still"); };
  }, [place.id, tries]);
  useEffect(() => { stage.current?.setPhase(phase); }, [phase, state]);
  useEffect(() => { if (!host.room || window.__EMBER_STAGE_TEST) return undefined; stage.current?.pause(); return () => stage.current?.play(); }, [host.room, state]);      // a room covers her: the whole machine is its own then
  React.useLayoutEffect(() => { stage.current?.relayout(); });
  // what is happening, never a sound level: the phrase she is on, words heard, text arriving, a message sent
  const v = host.voice, tail = host.chatMsgs[host.chatMsgs.length - 1];
  useEffect(() => { if (v.phrase) stage.current?.signal("phrase", v.phrase); }, [v.phraseKey, v.phrase]);
  useEffect(() => { if (v.draft) stage.current?.signal("heard", 1); }, [v.draft]);
  useEffect(() => { if (tail?.role === "assistant" && tail.status === "streaming") stage.current?.signal("delta", 1); }, [tail?.content?.length]);
  useEffect(() => { if (tail?.role === "user") stage.current?.signal("sent", 1); }, [host.chatMsgs.length]);
  return [state, tries];
}

/* ---------- picker: real pictures of the places that exist ---------- */
// brief: pictures and names only, for Settings, where Brady looked for it (2026-12-23).
function E2PlacePicker({ brief }) {
  const s = useE2(e2Settings), on = e2Place(s.skin);
  return <div className={brief ? "e2-skins brief" : "e2-skins"}>
    <div className="e2-skin-grid" role="radiogroup" aria-label="Place">
      {E2_PLACES.filter((p) => p.built).map((p) => <button key={p.id} type="button" role="radio" aria-checked={on.id === p.id} className="e2-skin" data-pick={p.id} onClick={() => e2SetPlace(p.id)}>
        <img className="e2-mini" src={`${E2_STAGE_BASE}places/${p.id}/thumb.jpg`} alt="" width="480" height="300" loading="lazy" /><b>{p.name}</b>{!brief && <small>{p.line}</small>}</button>)}
      <a className="e2-skin" href="/classic/" data-pick="classic">
        <svg viewBox="0 0 160 100" className="e2-mini" aria-hidden="true"><rect width="160" height="100" fill="#070604" /><rect x="4" y="4" width="152" height="12" rx="2" fill="#17100b" stroke="#63431f" /><rect x="4" y="20" width="38" height="56" rx="2" fill="#0d0c0a" stroke="#5f4428" /><rect x="118" y="20" width="38" height="56" rx="2" fill="#0d0c0a" stroke="#5f4428" /><circle cx="80" cy="40" r="17" fill="#ff4d32" opacity=".85" /><circle cx="80" cy="40" r="17" fill="none" stroke="#b08d57" strokeWidth="5" /><rect x="48" y="64" width="64" height="12" rx="2" fill="#120c0c" stroke="#63431f" />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={6 + i * 25} y="82" width="22" height="14" rx="2" fill="#2a1b0e" stroke="#7c5b32" />)}</svg>
        <b>Original Ember 1.0</b>{!brief && <small>The app exactly as it was before. It opens in this window and keeps your chats. Come back through your Ember bookmark or icon.</small>}</a>
    </div>
    {!brief && <p className="e2-fine">Say “change your look” any time, or “show me another one”.</p>}
  </div>;
}
