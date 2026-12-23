/* ============================================================
   EMBER 2.0 — PARTS
   Small pieces every room uses. Colour and shape come from the skin.
   ============================================================ */

// Outside pages the Today rail and "open Quo" can reach.
const E2_LINKS = [
  { key: "fareharbor", label: "FareHarbor", url: "https://fareharbor.com/dashboard/", icon: "ticket" },
  { key: "quo", label: "Quo", url: "https://app.quo.com", icon: "phone" },
  { key: "gmail", label: "Gmail", url: "https://mail.google.com/", icon: "mail" },
  { key: "calendar", label: "Calendar", url: "https://calendar.google.com/", icon: "week" },
  { key: "drive", label: "Google Drive", url: "https://drive.google.com/", icon: "folder" },
  { key: "classroom", label: "Live class", url: "https://learn.lakesgolfsim.com", icon: "class" },
  { key: "pontoon", label: "Pontoon check-in", url: "https://baxstarcode.github.io/baxstar-pontoon/", icon: "boat" },
  { key: "wix", label: "Wix", url: "https://manage.wix.com/", icon: "look" },
  { key: "github", label: "GitHub", url: "https://github.com/baxstarcode", icon: "bench" },
];

const E2_PATHS = {
  today: "M4 11.5 12 4l8 7.5M6.5 10v9h11v-9M10 19v-5h4v5",
  week: "M4 6.5h16v13H4zM4 10.5h16M8.5 4v4M15.5 4v4",
  goals: "M5 20V4M5 5h12l-2.5 4L17 13H5",
  ask: "M4 5h16v11H11l-4.5 4V16H4z",
  bench: "M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5L16 12l-4-4z",
  mic: "M12 4a2.6 2.6 0 0 1 2.6 2.6v5a2.6 2.6 0 0 1-5.2 0v-5A2.6 2.6 0 0 1 12 4zM6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3",
  stop: "M7.5 7.5h9v9h-9z",
  look: "M12 4a8 8 0 1 0 0 16c1.6 0 2-1 1.4-2.1-.7-1.3.1-2.4 1.6-2.4H17a3 3 0 0 0 3-3C20 7.6 16.4 4 12 4zM8 11h.01M10.5 7.8h.01M15 8.3h.01",
  gear: "M5 7h8M17 7h2M5 12h2M11 12h8M5 17h6M15 17h4M15 5v4M9 10v4M13 15v4",
  plus: "M12 5v14M5 12h14", minus: "M5 12h14", x: "M6.5 6.5l11 11M17.5 6.5l-11 11", check: "M5 12.5l4.5 4.5L19 7.5",
  sync: "M19 8a7.5 7.5 0 0 0-13.5 1M5 5v4.5h4.5M5 16a7.5 7.5 0 0 0 13.5-1M19 19v-4.5h-4.5",
  phone: "M6 4h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16 16 0 0 1 4 6.2 2 2 0 0 1 6 4z",
  mail: "M4 6h16v12H4zM4.5 6.5 12 12.5l7.5-6", folder: "M4 6.5h6l2 2.5h8v9.5H4z",
  ticket: "M4 7h16v3.5a1.5 1.5 0 0 0 0 3V17H4v-3.5a1.5 1.5 0 0 0 0-3zM14 7v10",
  class: "M3.5 9 12 5l8.5 4L12 13zM7 11v4.5c2.5 2 7.5 2 10 0V11M20.5 9v5", boat: "M3 14h18l-2.5 5h-13zM12 14V4l6 7h-6",
  timer: "M12 7a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM12 10v3.5l2.2 1.5M10 4h4", ice: "M12 4v16M5 8l14 8M19 8 5 16M9.5 5.5 12 8l2.5-2.5M9.5 18.5 12 16l2.5 2.5",
  pen: "M5 19l1-4L16 5l3 3L9 18z", more: "M6 12h.01M12 12h.01M18 12h.01", copy: "M9 9h10v10H9zM5 15V5h10", out: "M9 6H5v13h13v-4M13 5h6v6M19 5l-8.5 8.5",
  down: "M6 9.5l6 6 6-6", back: "M14.5 6l-6 6 6 6", trash: "M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13", spark: "M12 4l1.8 5.2L19 11l-5.2 1.8L12 18l-1.8-5.2L5 11l5.2-1.8z",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4", photo: "M4 7.5h4L9.5 5h5L16 7.5h4V19H4zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6z", search: "M10.5 5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11zM15 15l4.5 4.5",
};
function E2Icon({ n, size = 20 }) {
  return <svg className="e2-i" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={n === "more" ? 3.2 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={E2_PATHS[n] || E2_PATHS.more} /></svg>;
}
function E2Btn({ go, quiet, small, icon, label, size, children, className = "", ...rest }) {
  return <button type="button" className={`e2-btn ${go ? "go" : ""} ${quiet ? "quiet" : ""} ${small ? "small" : ""} ${children ? "" : "only"} ${className}`} aria-label={label} title={label} {...rest}>{icon && <E2Icon n={icon} size={size || (small ? 16 : 18)} />}{children && <span>{children}</span>}</button>;
}
const e2AreaIndex = (id) => Math.max(0, E2_AREAS.findIndex((a) => a.id === id));
const e2AreaName = (id, b = e2Board.get()) => b.areas.find((a) => a.id === id)?.name || "Unsorted";
function E2Dot({ area }) { return <i className="e2-dot" data-area={area || "none"} aria-hidden="true" />; }
function E2AreaPick({ value, onChange, label = "Area" }) {
  const b = useE2(e2Board);
  return <label className="e2-pick" data-area={value || "none"}><E2Dot area={value} /><span className="e2-sr">{label}</span>
    <select value={value || ""} onChange={(e) => onChange(e.target.value || null)}><option value="">Unsorted</option>{b.areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>;
}

/* If one block meets something it cannot draw, that block says so and the rest stays up. */
class E2Guard extends React.Component {
  constructor(p) { super(p); this.state = { bad: false }; }
  static getDerivedStateFromError() { return { bad: true }; }
  componentDidCatch(e) { console.warn("Ember block stopped:", e?.message); }
  render() {
    if (!this.state.bad) return this.props.children;
    return <section className="e2-block" role="alert"><p>{this.props.what || "This part"} could not be drawn. Your saved work is untouched.</p><div className="e2-acts"><E2Btn small onClick={() => this.setState({ bad: false })}>Try again</E2Btn></div></section>;
  }
}

/* A block of the page. `name` places it on the skin's grid. */
function E2Block({ name, title, note, action, children, className = "", as: Tag = "section" }) {
  const id = `e2-${name}`;
  return <Tag className={`e2-block ${className}`} data-block={name} aria-labelledby={title ? id : undefined}>
    {title && <header className="e2-head"><h2 id={id}>{title}</h2>{note && <span className="e2-note">{note}</span>}{action}</header>}
    {children}
  </Tag>;
}

/* Text that turns into a box when tapped. */
function E2Edit({ value, onSave, label, placeholder = "", multi = false, className = "" }) {
  const [text, setText] = useState(null), done = useRef(false);
  const save = () => { if (done.current) return; done.current = true; const t = e2Clip(text, 400); if (t !== value) onSave(t); setText(null); };
  if (text == null) return <button type="button" className={`e2-edit ${value ? "" : "empty"} ${className}`} aria-label={`Edit ${label}`} onClick={() => { done.current = false; setText(value || ""); }}>{value || placeholder}</button>;
  const Box = multi ? "textarea" : "input";
  return <Box className={`e2-in ${className}`} autoFocus aria-label={label} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} onBlur={save}
    onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } if (e.key === "Escape") { e.stopPropagation(); done.current = true; setText(null); } }} />;
}

/* A check that can be missed by a cold thumb: 44px target, undo on the toast. */
function E2Check({ on, onChange, label }) {
  return <button type="button" role="checkbox" aria-checked={on} aria-label={label} className="e2-check" onClick={onChange}><span><E2Icon n="check" size={16} /></span></button>;
}

/* A fader: drag the cap, tap the track, or use the arrow keys. */
function E2Fader({ value, max = 7, label, onChange, valueText }) {
  const track = useRef(null), [drag, setDrag] = useState(null);
  const shown = drag ?? value;
  const at = (e) => { const r = track.current.getBoundingClientRect(); return Math.round(e2Clamp(1 - (e.clientY - r.top) / r.height, 0, 1) * max); };
  const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 2, PageDown: -2 };
  return <div className="e2-fader" ref={track} role="slider" tabIndex={0} aria-orientation="vertical" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={shown} aria-valuetext={valueText?.(shown)}
    style={{ "--at": shown / max }}
    onClick={(e) => { if (!e.target.closest(".e2-cap")) onChange(at(e)); }}
    onKeyDown={(e) => { if (step[e.key]) { e.preventDefault(); onChange(e2Clamp(value + step[e.key], 0, max)); } }}>
    <i className="e2-slot" />
    <i className="e2-cap" onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDrag(value); }}
      onPointerMove={(e) => { if (drag != null) setDrag(at(e)); }}
      onPointerUp={() => { if (drag != null && drag !== value) onChange(drag); setDrag(null); }} onPointerCancel={() => setDrag(null)} />
  </div>;
}
function E2Meter({ value, want, max = 8 }) {
  return <div className="e2-meter" aria-hidden="true">{Array.from({ length: max }, (_, i) => <i key={i} className={`${i < value ? "lit" : ""} ${i + 1 === want ? "want" : ""} ${i >= 6 ? "hot" : i >= 4 ? "warm" : ""}`} />)}</div>;
}
function E2Ring({ part, children, size = 72 }) {
  const r = 20, c = 2 * Math.PI * r, p = e2Clamp(part, 0, 1);
  return <span className="e2-ring" style={{ width: size, height: size }}><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r={r} className="bed" /><circle cx="24" cy="24" r={r} className="arc" strokeDasharray={`${c * p} ${c}`} transform="rotate(-90 24 24)" /></svg><b>{children}</b></span>;
}

/* A panel over the page. Escape, the backdrop and ✕ close it; focus goes in and comes back. */
/* A sheet is a dialog over the page, except inside a drawer of the stage, where it is simply the drawer's content. */
const E2Inline = React.createContext(false);
function E2Sheet(props) {
  if (!React.useContext(E2Inline)) return <E2SheetModal {...props} />;
  return <E2Inline.Provider value={false}><div className="e2-inline" role="group" aria-label={props.title}>{props.children}</div></E2Inline.Provider>;
}
function E2SheetModal({ title, onClose, children, wide = false }) {
  const box = useRef(null), close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const back = document.activeElement;
    box.current?.focus();
    const key = (e) => {
      if (e.key === "Escape" && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); close.current(); }
      if (e.key !== "Tab") return;
      const all = [...box.current.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex="0"]')].filter((x) => x.offsetParent !== null);
      if (!all.length) return;
      if (e.shiftKey && (document.activeElement === all[0] || document.activeElement === box.current)) { e.preventDefault(); all.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === all.at(-1)) { e.preventDefault(); all[0].focus(); }
    };
    const node = box.current; node.addEventListener("keydown", key);
    document.documentElement.classList.add("e2-locked");
    return () => { node.removeEventListener("keydown", key); document.documentElement.classList.remove("e2-locked"); if (back?.isConnected) back.focus?.(); };
  }, []);
  return <div className="e2-veil" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
    <div className={`e2-sheet ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={box}>
      <header className="e2-head"><h2>{title}</h2><E2Btn quiet icon="x" label="Close" onClick={onClose} /></header>
      <div className="e2-sheet-body">{children}</div>
    </div>
  </div>;
}

function E2ToastBar() {
  const [, bump] = useState(0), t = e2Toast;
  useEffect(() => { const f = () => bump((n) => n + 1); t.subs.add(f); return () => { t.subs.delete(f); }; }, []);
  useEffect(() => { if (!t.text) return; const id = setTimeout(() => { t.text = ""; bump((n) => n + 1); }, 6000); return () => clearTimeout(id); }, [t.at]);
  return <div className="e2-toast" role="status" aria-live="polite" data-on={Boolean(t.text)}>{t.text && <><span>{t.text}</span>{t.undo && <button type="button" onClick={e2Undo}>Undo</button>}</>}</div>;
}

/* Copy that says whether it worked. */
function E2Copy({ text, children = "Copy", ...rest }) {
  const [said, setSaid] = useState("");
  return <E2Btn small icon="copy" {...rest} onClick={async () => { try { await navigator.clipboard.writeText(text); setSaid("Copied"); } catch { setSaid("Select and copy by hand"); } setTimeout(() => setSaid(""), 1800); }}>{said || children}</E2Btn>;
}

/* A small job for the model, with no connectors and nothing sent anywhere. */
function useE2Job() {
  const [job, setJob] = useState({ busy: false, text: "", error: "" }), ctl = useRef(null);
  useEffect(() => () => ctl.current?.abort(), []);
  const run = async (host, prompt, { model = "claude-sonnet-5-6", effort = "low", maxTokens = 3000, onText } = {}) => {
    ctl.current?.abort(); const c = ctl.current = new AbortController();
    setJob({ busy: true, text: "", error: "" });
    try {
      const resp = await host.callClaude([{ role: "user", content: prompt }], { useTools: false, model, effort, maxTokens, signal: c.signal, onDelta: (t) => { if (ctl.current === c) setJob({ busy: true, text: t, error: "" }); } });
      const text = extractText(resp);
      if (ctl.current !== c) return null;
      if (!text) throw new Error("No reply came back. Try again.");
      setJob({ busy: false, text, error: "" }); onText?.(text);
      return text;
    } catch (e) {
      if (ctl.current === c) setJob({ busy: false, text: "", error: c.signal.aborted ? "" : e?.message || "That did not finish. Try again." });
      return null;
    }
  };
  return { ...job, run, stop: () => { ctl.current?.abort(); setJob((j) => ({ ...j, busy: false })); }, set: (text) => setJob({ busy: false, text, error: "" }), clear: () => setJob({ busy: false, text: "", error: "" }) };
}
