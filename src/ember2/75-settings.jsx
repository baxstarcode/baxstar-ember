/* ============================================================
   EMBER 2.0 — SETTINGS
   ============================================================ */

const E2_BRAIN_SAY = { auto: "Automatic: quick Sonnet, or your typed model when you say “think hard”", same: "Same as typed answers", haiku: "Haiku, the fastest", sonnet: "Sonnet", opus: "Opus", fable: "Fable, the deepest" };
function E2Pick({ label, value, onChange, children, note, disabled }) {
  return <label className="e2-field"><span>{label}</span><select className="e2-in" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>{children}</select>{note && <small>{note}</small>}</label>;
}
function E2Switch({ on, onChange, children, note, disabled }) {
  return <><label className="e2-switch"><input type="checkbox" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /><span>{children}</span></label>{note && <p className="e2-fine">{note}</p>}</>;
}
function E2SyncPanel() {
  const s = useE2(e2Settings), y = useE2Sync(), [note, setNote] = useState(""), file = useRef(null);
  const say = !s.sync ? "Off. This board lives only in this browser, on this device. Another phone or computer has its own." : y.state === "on" ? `On. Last matched ${e2AgoText(y.at)}. A copy sits in your own Cloudflare storage behind your Ember sign-in.` : y.state === "working" ? "Matching boards…" : y.note || "Waiting to match.";
  const save = () => { const url = URL.createObjectURL(new Blob([JSON.stringify(e2Board.get(), null, 2)], { type: "application/json" })), a = document.createElement("a"); a.href = url; a.download = `ember-board-${e2DayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000); };
  const load = async (f) => { if (!f) return; try { const got = e2ValidBoard(JSON.parse(await f.text())); if (!got) throw 0; e2Change((b) => e2Restore(b, got), "Board file added to this one."); setNote(""); } catch { setNote("That file isn’t an Ember board."); } };
  return <>
    <E2Switch on={Boolean(s.sync)} onChange={(on) => { e2Settings.set((x) => ({ ...x, sync: on })); if (on) e2SyncNow(); else e2SyncPatch({ state: "off", note: "" }); }}>Match my phone and computer</E2Switch>
    <p className="e2-fine" role="status">{say}</p>
    <div className="e2-acts"><E2Btn small onClick={save}>Save a copy</E2Btn><E2Btn small onClick={() => file.current?.click()}>Add from a copy</E2Btn><input ref={file} type="file" accept="application/json,.json" hidden aria-label="Ember board file" onChange={(e) => { load(e.target.files?.[0]); e.target.value = ""; }} /></div>
    {note && <p className="e2-fine" role="alert">{note}</p>}
    <p className="e2-fine">Lists, goals, plans, counts and notes are saved here. So is your last sync of calls, email and calendar, for up to 16 hours, so this screen isn’t empty while it reloads.</p>
  </>;
}
function E2Settings({ host, onClose }) {
  const s = useE2(e2Settings), b = useE2(e2Board), v = host.voice, set = (p) => e2Settings.set((x) => ({ ...x, ...p })), busy = v.busy || v.conversation || host.thinking;
  return <E2Sheet title="Settings" onClose={onClose} wide>
    <section><h3>Ember’s look</h3><E2PlacePicker brief /></section>
    <section><h3>Voice</h3>
      <div className="e2-row2">
        <E2Pick label="Who answers out loud" value={host.voiceBrain} onChange={host.setVoiceBrain}>{host.voiceBrains.map((k) => <option key={k} value={k}>{E2_BRAIN_SAY[k] || k}</option>)}</E2Pick>
        <div className="e2-voice-pick"><E2Pick label="Ember’s voice" value={host.spokenVoice} disabled={busy} onChange={host.setSpokenVoice}>{EMBER_VOICES.map(([k, name]) => <option key={k} value={k}>{VOICE_SAYS[k] ? `${name}, ${VOICE_SAYS[k]}` : name}</option>)}<option value={EMBER_VOICE}>Aria, her voice before</option></E2Pick>
          <button type="button" className="e2-btn" disabled={busy || !v.production} onClick={() => v.phase === "playing" ? v.stop("Stopped.") : v.sample()}>{v.phase === "playing" ? "Stop" : v.phase === "preparing" ? "One moment" : "Hear it"}</button></div>
      </div>
      {e2PlaceNow().crew && <div className="e2-acts"><p className="e2-fine">In The Silo two men answer instead of Ember.</p>{Object.values(E2_CREW).map((man) => <button key={man.id} type="button" className="e2-btn" disabled={busy || !v.production} onClick={() => v.sample(man.voice)}>Hear {man.title.toLowerCase()}</button>)}</div>}
      {v.standIn && <p className="e2-fine" role="status">{ELEVENLABS_VOICES.get(v.standIn)} didn’t answer, so another voice is standing in. It is tried again within 10 minutes.</p>}
      <E2Switch on={host.voiceFast} disabled={busy} onChange={host.setVoiceFast} note="On: Ember starts thinking while you finish, and only opens the accounts your question needs.">Fast replies</E2Switch>
      <E2Switch on={host.talkOver === "on"} onChange={(on) => host.setTalkOver(on ? "on" : "off")} note={v.talkOverState === "unsupported" ? "This browser can’t listen while Ember talks. Tap the orb to interrupt." : "Start talking and Ember stops. Works in Chrome on a computer."}>Talk over Ember</E2Switch>
    </section>
    <section><h3>Typed answers</h3><div className="e2-row2">
      <E2Pick label="Model" value={host.chatModel} disabled={host.thinking} onChange={host.setChatModel}>{host.models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</E2Pick>
      <E2Pick label="Effort" value={host.chatEffort} disabled={host.thinking} onChange={host.setChatEffort}>{Object.entries(EFFORT).map(([k, e]) => <option key={k} value={k}>{{ low: "Low, quickest", medium: "Medium", high: "High", xtra: "Extra high, slowest" }[k] || e.label}</option>)}</E2Pick></div></section>
    <section><h3>Opening</h3>
      <E2Pick label="Ember opens on" value={s.start || "today"} onChange={(start) => set({ start })}><option value="today">Today</option><option value="ops">The console</option></E2Pick></section>
    <section><h3>Parts of your work</h3><p className="e2-fine">These are the channels on your mix. Rename them to fit.</p><div className="e2-checks">{b.areas.map((a) => <label key={a.id} className="e2-field"><span className="e2-sr">Name</span><input className="e2-in" defaultValue={a.name} aria-label={`Name for ${a.name}`} onBlur={(e) => { const name = e2Clip(e.target.value, 24); if (name && name !== a.name) e2Change((x) => e2Put(x, "areas", { id: a.id, name })); }} /></label>)}</div></section>
    <section><h3>Google Contacts</h3><E2ContactLinkPanel /></section>
    <section><h3>Where your board is kept</h3><E2SyncPanel /></section>
    <section><h3>Going back</h3><p className="e2-fine">The original Ember is one tap away and unchanged.</p><a className="e2-btn" href="/classic/">Open Ember 1.0</a></section>
  </E2Sheet>;
}
