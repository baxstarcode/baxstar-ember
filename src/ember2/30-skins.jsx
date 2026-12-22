/* ============================================================
   EMBER 2.0 — SKINS
   Five looks, each with its own type, shapes, orb and page layout.
   The rules live in 90-css.jsx under [data-skin]. Ember 1.0 itself is
   kept whole at /classic/.
   ============================================================ */

const E2_SKINS = [
  { id: "foundry", name: "Foundry", line: "Brass, iron and a live furnace. The Ember you know, rebuilt around the new rooms.", bar: "#0c0805", fonts: "" },
  { id: "chart", name: "Lake Chart", line: "Chart paper, water blue and magenta. Your day drawn as a course to steer.", bar: "#efe4c8", light: true, fonts: "family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400&family=Barlow:wght@400;500;600;700" },
  { id: "board", name: "Soundboard", line: "Graphite, tape labels and meters. Every part of your work gets a fader.", bar: "#191a1d", fonts: "family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&family=Permanent+Marker" },
  { id: "noon", name: "High Noon", line: "White, black and safety orange in very large type. Made for glare on the ice.", bar: "#ffffff", light: true, fonts: "family=Archivo:wdth,wght@75..125,400..900" },
  { id: "night", name: "Night Drive", line: "True black, amber and red, with numerals you can read from the driver’s seat.", bar: "#000000", fonts: "family=Saira+Extra+Condensed:wght@500;600;700;800&family=Saira:wght@400;500;600" },
];
/* Where each block sits on a wide screen. A row is a set of columns, a column is a stack.
   Phones always get one column in the order of E2_PHONE. */
const E2_PHONE = ["hero", "dump", "top", "step", "plan", "needs", "out", "counts", "mix", "kit", "list", "line"];
const E2_MIDDLE = [["1fr", [["hero"]]], ["1fr 1fr", [["dump", "top", "step", "list"], ["plan", "needs", "out", "line"]]], ["1fr", [["mix"]]], ["1fr 1.4fr", [["counts"], ["kit"]]]];
const E2_WIDE = {
  foundry: [["1fr 1.22fr 1fr", [["top", "step", "list", "line"], ["hero", "dump", "needs"], ["plan", "out", "counts"]]], ["1.35fr 1fr", [["mix"], ["kit"]]]],
  chart: [["1fr", [["hero"]]], ["1.35fr 1fr 1fr", [["plan", "needs"], ["step", "top", "list"], ["dump", "out", "counts", "line"]]], ["1fr 1.35fr", [["kit"], ["mix"]]]],
  board: [["340px 1fr", [["hero"], ["mix"]]], ["1fr 1fr 1fr", [["top", "step", "counts"], ["dump", "plan", "list"], ["needs", "out", "line"]]], ["1fr", [["kit"]]]],
  noon: [["1fr", [["hero"]]], ["1fr 1fr", [["top", "dump", "step", "counts", "list"], ["plan", "needs", "out", "line"]]], ["1.5fr 1fr", [["mix"], ["kit"]]]],
  night: [["1fr", [["hero"]]], ["1.2fr 1fr 1fr 1fr", [["plan"], ["top"], ["step"], ["out"]]], ["1.2fr 1fr 1fr", [["needs"], ["dump", "list", "line"], ["mix", "counts"]]], ["1fr", [["kit"]]]],
};
const e2Skin = (id) => E2_SKINS.find((s) => s.id === id) || E2_SKINS[0];
function e2SetSkin(id) { e2Settings.set((s) => ({ ...s, skin: e2Skin(id).id, autoSkin: false })); }

// The skin on screen now: his pick, or day/night by the real sunrise and sunset.
function e2SkinNow(settings, t = Date.now()) {
  if (!settings.autoSkin) return e2Skin(settings.skin);
  const sun = e2Sun(e2DayKey(t));
  return e2Skin(!sun || (t > sun.rise && t < sun.set) ? settings.daySkin || "noon" : settings.nightSkin || "night");
}
function useE2Skin(settings, now) {
  const skin = e2SkinNow(settings, +now);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.e2 = skin.id;
    let meta = document.querySelector('meta[name="theme-color"]'); const was = meta?.content;
    if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
    meta.content = skin.bar;
    if (skin.fonts && !document.querySelector(`link[data-e2-font="${skin.id}"]`)) {
      const link = document.createElement("link");
      Object.assign(link, { rel: "stylesheet", href: `https://fonts.googleapis.com/css2?${skin.fonts}&display=swap` });
      link.dataset.e2Font = skin.id; document.head.appendChild(link);
    }
    return () => { delete root.dataset.e2; if (was) meta.content = was; };
  }, [skin.id]);
  return skin;
}

/* ---------- the orb: Ember's face, one per skin ----------
   data-phase drives the motion. Nothing here measures sound: the VU needle and
   the furnace show what Ember is doing, not a level. */
const e2Phase = (v) => v.phase === "playing" ? "speaking" : ["starting", "listening"].includes(v.phase) ? "listening" : v.busy ? "thinking" : v.conversation ? "open" : "idle";
const E2_ORB_SAY = { speaking: "Interrupt Ember", listening: "Stop listening", thinking: "Stop Ember", open: "Stop the conversation", idle: "Talk to Ember" };
function E2OrbArt({ skin }) {
  if (skin === "chart") return <svg viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="96" className="o-land" /><circle cx="100" cy="100" r="88" className="o-water" /><circle cx="100" cy="100" r="78" className="o-line" />
    <g className="o-ticks">{Array.from({ length: 72 }, (_, i) => <path key={i} d={`M100 ${i % 9 ? 13 : 13}V${i % 9 ? (i % 3 ? 18 : 21) : 27}`} transform={`rotate(${i * 5} 100 100)`} />)}</g>
    <g className="o-rose"><path d="M100 34 108 92 100 100zM166 100 108 108 100 100zM100 166 92 108 100 100zM34 100 92 92 100 100z" className="o-dark" /><path d="M100 34 92 92 100 100zM166 100 108 92 100 100zM100 166 108 108 100 100zM34 100 92 108 100 100z" className="o-pale" /></g>
    <g className="o-needle"><path d="M100 44 105 100 95 100z" /><path d="M100 156 105 100 95 100z" className="o-tail" /></g><circle cx="100" cy="100" r="6" className="o-hub" />
  </svg>;
  if (skin === "board") return <svg viewBox="0 0 220 160" aria-hidden="true">
    <rect x="3" y="3" width="214" height="154" rx="10" className="o-case" /><rect x="14" y="14" width="192" height="104" rx="4" className="o-face" />
    <path d="M38 92A92 92 0 0 1 148 56" className="o-arc" /><path d="M148 56A92 92 0 0 1 184 90" className="o-red" />
    <g className="o-ticks">{[-52, -40, -28, -16, -4, 8, 20, 32, 44, 52].map((a, i) => <path key={a} d={`M110 ${i > 5 ? 30 : 33}V42`} className={i > 5 ? "hot" : ""} transform={`rotate(${a} 110 132)`} />)}</g>
    <text x="110" y="82" textAnchor="middle">VU</text><path d="M110 132V38" className="o-pin" /><rect x="14" y="104" width="192" height="14" className="o-lip" />
    <circle cx="34" cy="137" r="8" className="o-lamp" /><text x="50" y="142" className="o-word">TALK</text><g className="o-screws"><circle cx="190" cy="137" r="6" /><path d="M186 137h8" /></g>
  </svg>;
  if (skin === "noon") return <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" className="o-disc" /><circle cx="100" cy="100" r="82" className="o-sweep" pathLength="100" transform="rotate(-90 100 100)" /><g className="o-bars">{[-44, -22, 0, 22, 44].map((x, i) => <rect key={x} x={94 + x} y="62" width="12" height="76" rx="0" style={{ "--i": i }} />)}</g></svg>;
  if (skin === "night") return <svg viewBox="0 0 320 170" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="e2nd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffc53d" /><stop offset=".55" stopColor="#ff6a1f" /><stop offset="1" stopColor="#d4160b" /></linearGradient><clipPath id="e2nc"><rect width="320" height="112" /></clipPath></defs>
    <g clipPath="url(#e2nc)"><circle cx="160" cy="112" r="78" fill="url(#e2nd)" className="o-sun" /><g className="o-cut">{[52, 66, 79, 91, 102].map((y, i) => <rect key={y} x="70" y={y} width="180" height={2 + i * 1.2} />)}</g></g>
    <path d="M0 112H320" className="o-horizon" /><g className="o-road"><path d="M160 112 60 170M160 112 260 170" /><path d="M160 116V170" className="o-dash" /></g>
  </svg>;
  return <><i className="o-core" /><i className="o-heat" /><img src={`${ASSETS}/raster/reactor-bezel@2x.webp`} alt="" /></>;
}
function E2Orb({ host, skin, small = false, tab = true }) {
  const v = host.voice, phase = e2Phase(v);
  return <button type="button" className={`e2-orb ${small ? "small" : ""}`} data-phase={phase} data-voice-phase={v.phase} aria-label={E2_ORB_SAY[phase]} aria-pressed={v.conversation} tabIndex={tab ? 0 : -1} onClick={v.mouth}>
    {small && skin !== "foundry" ? <span className="e2-orb-dot"><E2Icon n={phase === "idle" ? "mic" : "stop"} size={26} /></span> : <E2OrbArt skin={skin} />}
  </button>;
}

/* ---------- picker ---------- */
function E2Mini({ id }) {
  const S = (p) => <svg viewBox="0 0 160 100" className="e2-mini" aria-hidden="true">{p.children}</svg>;
  if (id === "chart") return <S><rect width="160" height="100" fill="#efe2c0" /><path d="M0 34C30 20 50 44 80 34s50-20 80-6v72H0z" fill="#cfe4ee" /><path d="M0 50c30-12 54 10 84 0s46-16 76-4M0 64c34-10 60 8 90 0s44-12 70-4" fill="none" stroke="#7fb0c9" strokeWidth=".8" /><g stroke="#1c2b38" strokeWidth="3">{Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${i * 16} 1.5h8M${i * 16} 98.5h8`} />)}</g><text x="10" y="22" fontFamily="Georgia,serif" fontStyle="italic" fontSize="11" fill="#1c2b38">Today</text><path d="M20 82 52 66 88 74 134 48" fill="none" stroke="#a81c62" strokeWidth="1.6" strokeDasharray="5 3" />{[[20, 82], [52, 66], [88, 74], [134, 48]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill="#efe2c0" stroke="#a81c62" strokeWidth="1.6" />)}<circle cx="136" cy="22" r="12" fill="#fff8e6" stroke="#1c2b38" /><path d="M136 12l3 10-3 10-3-10z" fill="#a81c62" /></S>;
  if (id === "board") return <S><rect width="160" height="100" fill="#1b1c20" /><rect x="8" y="8" width="52" height="34" rx="3" fill="#efe3bd" /><path d="M16 34a28 28 0 0 1 36-2" fill="none" stroke="#2b2418" /><path d="M34 40 44 16" stroke="#2b2418" strokeWidth="1.5" /><g>{[0, 1, 2, 3, 4, 5].map((i) => <g key={i} transform={`translate(${70 + i * 15} 0)`}><rect x="4" y="12" width="2" height="62" fill="#050506" /><rect x="0" y={[30, 48, 22, 56, 38, 44][i]} width="10" height="7" rx="1" fill="#d9dade" /><rect x="-1" y="82" width="12" height="7" fill="#e9dfc2" /></g>)}</g><g>{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x="12" y={88 - i * 7} width="44" height="4" fill={i > 4 ? "#ff4a3a" : i > 3 ? "#ffc53d" : i > 2 ? "#31343a" : "#46d27a"} />)}</g></S>;
  if (id === "noon") return <S><rect width="160" height="100" fill="#fff" /><text x="8" y="34" fontFamily="Arial Black,Arial,sans-serif" fontWeight="900" fontSize="27" fill="#0a0a0a">10:40</text><circle cx="138" cy="22" r="14" fill="#0a0a0a" /><path d="M8 44h144" stroke="#0a0a0a" strokeWidth="4" /><rect x="8" y="53" width="12" height="12" fill="none" stroke="#0a0a0a" strokeWidth="3" /><rect x="28" y="55" width="92" height="8" fill="#0a0a0a" /><path d="M8 73h144" stroke="#0a0a0a" strokeWidth="1.5" /><rect x="8" y="80" width="12" height="12" fill="#ff5a00" /><rect x="28" y="82" width="66" height="8" fill="#0a0a0a" /></S>;
  if (id === "night") return <S><rect width="160" height="100" fill="#000" /><text x="8" y="50" fontFamily="Impact,'Arial Narrow',sans-serif" fontSize="50" fill="#ffb21f">10:40</text><path d="M122 46a20 20 0 0 1 32 0z" fill="#ff5a1f" /><path d="M116 46h44" stroke="#ffb21f" strokeWidth="1" /><rect x="8" y="60" width="46" height="32" fill="none" stroke="#5a2c0a" /><rect x="58" y="60" width="46" height="32" fill="none" stroke="#5a2c0a" /><rect x="108" y="60" width="46" height="32" fill="none" stroke="#5a2c0a" /><rect x="8" y="60" width="16" height="2" fill="#ff3b1f" /><rect x="58" y="60" width="30" height="2" fill="#ffb21f" /><rect x="108" y="60" width="8" height="2" fill="#ff3b1f" /></S>;
  if (id === "classic") return <S><rect width="160" height="100" fill="#070604" /><rect x="4" y="4" width="152" height="12" rx="2" fill="#17100b" stroke="#63431f" /><rect x="4" y="20" width="38" height="56" rx="2" fill="#0d0c0a" stroke="#5f4428" /><rect x="118" y="20" width="38" height="56" rx="2" fill="#0d0c0a" stroke="#5f4428" /><circle cx="80" cy="40" r="17" fill="#ff4d32" opacity=".85" /><circle cx="80" cy="40" r="17" fill="none" stroke="#b08d57" strokeWidth="5" /><rect x="48" y="64" width="64" height="12" rx="2" fill="#120c0c" stroke="#63431f" />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={6 + i * 25} y="82" width="22" height="14" rx="2" fill="#2a1b0e" stroke="#7c5b32" />)}</S>;
  return <S><rect width="160" height="100" fill="#0d0906" /><rect x="5" y="8" width="42" height="84" rx="3" fill="#1a120b" stroke="#8a6535" strokeWidth="1.5" /><rect x="113" y="8" width="42" height="84" rx="3" fill="#1a120b" stroke="#8a6535" strokeWidth="1.5" /><circle cx="80" cy="42" r="24" fill="#3a0f06" stroke="#b98b45" strokeWidth="6" /><circle cx="80" cy="42" r="13" fill="#ff6a2b" /><circle cx="80" cy="42" r="6" fill="#ffd27a" /><rect x="54" y="78" width="52" height="12" rx="2" fill="#b8482a" /><g fill="#d6b36a"><rect x="11" y="16" width="24" height="3" /><rect x="11" y="28" width="30" height="2" opacity=".5" /><rect x="11" y="36" width="26" height="2" opacity=".5" /><rect x="119" y="16" width="24" height="3" /><rect x="119" y="28" width="30" height="2" opacity=".5" /></g></S>;
}
function E2SkinPicker() {
  const s = useE2(e2Settings), on = e2SkinNow(s);
  return <div className="e2-skins">
    <div className="e2-skin-grid" role="radiogroup" aria-label="Look">
      {E2_SKINS.map((k) => <button key={k.id} type="button" role="radio" aria-checked={on.id === k.id} className="e2-skin" data-pick={k.id} onClick={() => e2SetSkin(k.id)}><E2Mini id={k.id} /><b>{k.name}</b><small>{k.line}</small></button>)}
      <a className="e2-skin" href="/classic/" data-pick="classic"><E2Mini id="classic" /><b>Original Ember 1.0</b><small>The app exactly as it was before this version. It opens in this window and keeps your chats. Come back through your Ember bookmark or icon.</small></a>
    </div>
    <label className="e2-switch"><input type="checkbox" checked={Boolean(s.autoSkin)} onChange={(e) => e2Settings.set((x) => ({ ...x, autoSkin: e.target.checked, daySkin: x.daySkin || "noon", nightSkin: x.nightSkin || "night" }))} /><span>Change with the daylight</span></label>
    {s.autoSkin && <div className="e2-row2">
      {[["daySkin", "Sunrise to sunset", "noon"], ["nightSkin", "After dark", "night"]].map(([k, label, d]) => <label key={k} className="e2-field"><span>{label}</span><select className="e2-in" value={s[k] || d} onChange={(e) => e2Settings.set((x) => ({ ...x, [k]: e.target.value }))}>{E2_SKINS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>)}
    </div>}
    <p className="e2-fine">Looks cover Today, Week, Goals and Ask. The workshop rooms (console, Caption Studio, Projects, Mission Control) keep their brass.</p>
  </div>;
}
