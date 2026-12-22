/* ============================================================
   EMBER 2.0 — KIT
   The jobs he does most, one tap from the first screen. Everything here
   writes a draft or saves to his own board. Nothing sends.
   ============================================================ */

/* Two soft tones when the focus timer ends. A page may only make sound after a tap, so
   the sound is armed by the tap that starts the timer, and stays off during voice. */
const e2Chime = {
  ctx: null,
  arm(host) { if (host?.voice?.conversation || this.ctx) return; try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume?.(); } catch { this.ctx = null; } },
  drop() { try { this.ctx?.close(); } catch {} this.ctx = null; },
  ring(host) {
    try { navigator.vibrate?.([180, 90, 180]); } catch {}
    const ctx = this.ctx; if (!ctx) return;
    if (!host?.voice?.conversation) try { [660, 880].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.35; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1); }); } catch {}
    setTimeout(() => this.drop(), 2200);
  },
};
function E2TimerBar({ host }) {
  const t = useE2(e2TimerStore), [, tick] = useState(0), rang = useRef(0);
  const left = e2TimerLeft(t), over = left != null && left <= 0;
  useEffect(() => { if (!t.mins || t.left != null) return; const id = setInterval(() => tick((n) => n + 1), 500); return () => clearInterval(id); }, [t.end, t.left, t.mins]);
  useEffect(() => { if (over && rang.current !== t.end) { rang.current = t.end; if (Date.now() - t.end < 60000) e2Chime.ring(host); } }, [over, t.end]);
  if (left == null) return null;
  const s = Math.max(0, Math.ceil(left / 1000)), text = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  return <div className="e2-timer" data-over={over} role="timer" aria-label={over ? "Time is up" : `${Math.ceil(s / 60)} minutes left`}>
    <i style={{ width: `${e2Clamp(1 - left / (t.mins * 60000), 0, 1) * 100}%` }} /><b>{over ? "Time" : text}</b><span>{t.label || "Focus"}</span>
    {!over && <E2Btn small quiet onClick={() => e2TimerStore.set((x) => x.left != null ? { ...x, end: Date.now() + x.left, left: null } : { ...x, left: x.end - Date.now() })}>{t.left != null ? "Resume" : "Pause"}</E2Btn>}
    {over && <E2Btn small quiet onClick={() => { const { label, area } = t; e2StopTimer(); e2StartTimer(10, label, area); e2Chime.arm(host); }}>10 more</E2Btn>}
    <E2Btn small go={over} onClick={() => { e2StopTimer(); e2Chime.drop(); }}>{over ? "Done" : "Stop"}</E2Btn>
  </div>;
}

function E2TimerTool({ host, onClose }) {
  const b = useE2(e2Board), [label, setLabel] = useState(""), go = (mins, text = label, area = e2AreaOf(text)) => { e2StartTimer(mins, text, area); e2Chime.arm(host); onClose(); };
  const picks = e2TopThree(b).filter((x) => !x.done);
  return <E2Sheet title="Focus timer" onClose={onClose}>
    <label className="e2-field"><span>On what</span><input className="e2-in" value={label} placeholder="Grading, one stack" onChange={(e) => setLabel(e.target.value)} /></label>
    {picks.length > 0 && <div className="e2-chips">{picks.map((x) => <button key={x.id} type="button" className="e2-chip" aria-pressed={label === x.text} onClick={() => setLabel(x.text)}>{x.text}</button>)}</div>}
    <div className="e2-big-picks">{[10, 25, 45, 60].map((m) => <button key={m} type="button" onClick={() => go(m)}><b>{m}</b>min</button>)}</div>
    <p className="e2-fine">Ten minutes or more counts toward your mix. The sound plays only while Ember is open on screen.</p>
  </E2Sheet>;
}

function E2ReplyTool({ host, onClose }) {
  const [msg, setMsg] = useState(""), [kind, setKind] = useState("text"), [go, setGo] = useState(0);
  return <E2Sheet title="Reply helper" onClose={onClose}>
    <label className="e2-field"><span>Paste what they wrote</span><textarea className="e2-in" rows={4} value={msg} onChange={(e) => { setMsg(e.target.value); setGo(0); }} /></label>
    <div className="e2-acts"><div className="e2-seg" role="group" aria-label="Kind of reply">{[["text", "Text"], ["email", "Email"]].map(([k, l]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setGo(0); }}>{l}</button>)}</div><E2Btn go disabled={!msg.trim()} onClick={() => setGo((n) => n + 1)}>Draft a reply</E2Btn></div>
    {go > 0 && <E2Reply key={kind + go} host={host} kind={kind} about={msg} />}
    <details><summary>Ready-made answers</summary><ul className="e2-snips">{SNIPPETS.map((s) => <li key={s.title}><strong>{s.title}</strong><p>{s.text}</p><E2Copy text={s.text} /></li>)}</ul></details>
  </E2Sheet>;
}

const E2_CLASS = [
  ["bell", "Bell ringer", "one bell ringer a class can finish in 5 minutes with no setup: the prompt students see, then a short note on what to listen for"],
  ["talk", "Discussion", "6 Socratic discussion questions that build from recall to judgment, with one follow-up to push thinking under each"],
  ["quiz", "Quick quiz", "a 6-question quiz: 4 multiple choice with 4 options each, 2 short answer, then an answer key at the end under the heading Answer key"],
  ["exit", "Exit ticket", "one exit ticket with 2 questions that shows who got it, and what a strong answer includes"],
  ["source", "Source study", "a primary source activity: name one real, well known public-domain source on the topic and say where to find it, give 4 questions about it, and do not quote more than one sentence"],
  ["sub", "Sub plan", "a one-page substitute plan for a 50-minute period that needs no computer and no background knowledge: goal, minute-by-minute plan, what to collect"],
];
function E2ClassTool({ host, onClose }) {
  const [f, setF] = useState({ kind: "bell", topic: "", course: "American History", easy: false }), job = useE2Job(), put = (p) => setF((v) => ({ ...v, ...p }));
  const kind = E2_CLASS.find((k) => k[0] === f.kind);
  const run = () => job.run(host, `Write ${kind[2]}. Course: ${f.course}, high school (grades 9 to 12). Topic: ${e2Clip(f.topic, 200)}.${f.easy ? " Write it at about a 5th to 6th grade reading level, with shorter sentences and key words defined, and keep the thinking at high school level." : ""}\nOn contested political questions, give the strongest fair case for more than one side. Use only facts you are sure of. Use short markdown headings and lists. Start with the material itself, no preamble.`, { maxTokens: 5000, model: "claude-sonnet-5-6", effort: "medium" });
  return <E2Sheet title="Class kit" onClose={onClose} wide>
    <div className="e2-chips" role="group" aria-label="What to make">{E2_CLASS.map(([id, label]) => <button key={id} type="button" className="e2-chip" aria-pressed={f.kind === id} onClick={() => put({ kind: id })}>{label}</button>)}</div>
    <div className="e2-row2"><label className="e2-field"><span>Course</span><select className="e2-in" value={f.course} onChange={(e) => put({ course: e.target.value })}>{["American History", "World History", "World Geography", "Government", "Economics"].map((c) => <option key={c}>{c}</option>)}</select></label>
      <label className="e2-field"><span>Topic</span><input className="e2-in" value={f.topic} placeholder="The Dust Bowl" onChange={(e) => put({ topic: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" && f.topic.trim()) { e.preventDefault(); run(); } }} /></label></div>
    <label className="e2-switch"><input type="checkbox" checked={f.easy} onChange={(e) => put({ easy: e.target.checked })} /><span>Easier reading level</span></label>
    <div className="e2-acts"><E2Btn go disabled={job.busy || !f.topic.trim()} onClick={run}>{job.busy ? "Writing…" : job.text ? "Make another" : `Make the ${kind[1].toLowerCase()}`}</E2Btn>{job.busy && <E2Btn quiet onClick={job.stop}>Stop</E2Btn>}{job.text && !job.busy && <E2Copy text={job.text} />}</div>
    {job.error && <p className="e2-fine" role="alert">{job.error}</p>}
    {job.text && <div className="e2-answer"><ChatText text={job.text} /><p className="e2-fine">Written by AI. Check names, dates and the answer key before class.</p></div>}
  </E2Sheet>;
}

function E2IceTool({ onClose }) {
  const b = useE2(e2Board), last = [...b.ice].sort((x, y) => y.t - x.t), [f, setF] = useState({ lake: last[0]?.lake || "", inches: "", clear: null });
  const n = parseFloat(f.inches), r = Number.isFinite(n) && n > 0 ? e2Ice(n, f.clear) : null;
  return <E2Sheet title="Ice check" onClose={onClose}>
    <div className="e2-row2"><label className="e2-field"><span>Lake and spot</span><input className="e2-in" value={f.lake} placeholder="Public access, north side" onChange={(e) => setF({ ...f, lake: e.target.value })} /></label>
      <label className="e2-field"><span>Inches measured</span><input className="e2-in" type="number" inputMode="decimal" min="0" max="60" step="0.5" value={f.inches} onChange={(e) => setF({ ...f, inches: e.target.value })} /></label></div>
    <div className="e2-seg" role="group" aria-label="Kind of ice">{[[true, "New, clear ice"], [false, "White or snow ice"]].map(([k, l]) => <button key={l} type="button" aria-pressed={f.clear === k} onClick={() => setF({ ...f, clear: k })}>{l}</button>)}</div>
    {r && <p className={`e2-ice-say ${r.ok.length ? "" : "no"}`} role="status"><strong>{r.line}</strong>{f.clear === false && ` White ice counts as about half: ${Math.round(r.worth * 10) / 10} inches.`}</p>}
    <ul className="e2-ice-steps">{E2_ICE_STEPS.map((s) => <li key={s.label} className={r && !r.unknown && r.worth >= s.min ? "ok" : ""}><b>{s.range || s.min} in</b>{s.label}</li>)}</ul>
    <div className="e2-acts"><E2Btn go disabled={!r || f.clear == null} onClick={() => { e2Do.ice(f.lake || "Unnamed spot", n, f.clear); setF({ ...f, inches: "" }); }}>Save the reading</E2Btn><a className="e2-btn" href={E2_ICE_URL} target="_blank" rel="noopener noreferrer">DNR ice guide</a></div>
    <p className="e2-fine">Minimums are the Minnesota DNR’s for new, clear ice. One hole says nothing about the next one: check every 150 feet. Cars, trucks and wheelhouses go by weight, so use the DNR chart for those.</p>
    {last.length > 0 && <ul className="e2-list">{last.slice(0, 8).map((x) => <li key={x.id} className="e2-item"><div className="e2-item-text"><strong>{x.inches} in{x.clear == null ? "" : x.clear ? " clear" : " white"}</strong> {x.lake} <small>{e2DayLabel(e2DayKey(x.t))}</small></div><E2Btn small quiet icon="trash" label={`Remove the ${x.lake} reading`} onClick={() => e2Do.drop("ice", x.id)} /></li>)}</ul>}
  </E2Sheet>;
}

function E2Notes({ onClose }) {
  const b = useE2(e2Board), [text, setText] = useState(""), list = [...b.notes].sort((x, y) => y.t - x.t);
  return <E2Sheet title="Notes" onClose={onClose}>
    <textarea className="e2-in" rows={3} value={text} aria-label="New note" placeholder="Gate codes, ideas, what the client said" onChange={(e) => setText(e.target.value)} />
    <div className="e2-acts"><E2Btn go disabled={!text.trim()} onClick={() => { e2Do.note(text); setText(""); }}>Save note</E2Btn></div>
    <ul className="e2-list">{list.map((x) => <li key={x.id} className="e2-item"><div className="e2-item-text">{x.text} <small>{e2DayLabel(e2DayKey(x.t))}</small></div><E2Btn small quiet icon="trash" label="Remove note" onClick={() => e2Do.drop("notes", x.id)} /></li>)}</ul>
    {!list.length && <p className="e2-empty">Say “note to self” to Ember and it lands here.</p>}
  </E2Sheet>;
}

const E2_TOOLS = [["reply", "Reply helper", "pen"], ["class", "Class kit", "class"], ["ice", "Ice check", "ice"], ["timer", "Focus timer", "timer"], ["notes", "Notes", "copy"], ["studio", "Caption Studio", "photo"]];
function E2KitBlock({ onTool }) {
  return <E2Block name="kit" title="Kit">
    <div className="e2-kit">{E2_TOOLS.map(([id, label, icon]) => <button key={id} type="button" className="e2-tile" onClick={() => onTool(id)}><E2Icon n={icon} size={24} /><span>{label}</span></button>)}</div>
    <div className="e2-kit links">{E2_LINKS.map((l) => <a key={l.key} className="e2-tile" href={l.url} target="_blank" rel="noopener noreferrer"><E2Icon n={l.icon} size={20} /><span>{l.label}</span></a>)}</div>
  </E2Block>;
}
function E2Tool({ id, host, onClose }) {
  if (id === "reply") return <E2ReplyTool host={host} onClose={onClose} />;
  if (id === "class") return <E2ClassTool host={host} onClose={onClose} />;
  if (id === "ice") return <E2IceTool onClose={onClose} />;
  if (id === "timer") return <E2TimerTool host={host} onClose={onClose} />;
  if (id === "notes") return <E2Notes onClose={onClose} />;
  return null;
}
