/* ============================================================
   EMBER — THE WALL
   Brady, 2026-12-23, in the Map Room: "we could customize this with my
   achievements." Frames that say what was earned, not copies of the paper.
   What they say is his board data and is never written in this repository.
   The drawer works in every place; a place that has a wall hangs the boards.
   ============================================================ */

/* One piece of the wall, made like the real thing: a sheet behind glass in walnut and gilt, or an engraved brass plate on a
   walnut board. His own logo or photo goes on it; nothing here draws one.
   fit: 0 everything, 1 no dates and no giver, 2 and up no picture, and of many pieces only how many. */
function E2Framed({ g, fit = 0, big }) {
  const many = g.pieces.length > 1, one = g.pieces[0], pic = many || (fit > 1 && !one.fill) ? "" : one.pic || "", photo = Boolean(pic && one.fill);
  const words = [g.title, one.line, g.from].filter(Boolean).join(", ");
  return <span className={`e2-frame ${g.kind}${big ? " big" : ""}${photo ? " photo" : ""}${many ? " many" : ""}`} data-fit={fit}>
    {pic && <img className={/^data:image\/jpeg/.test(pic) && !photo ? "ink" : undefined} src={pic} alt={photo ? words : ""} />}
    {!photo && <><b>{g.title}</b>
      {!many && one.line && <strong>{one.line}</strong>}
      {g.from && (!pic && (fit < 1 || (many && fit < 2)) ? <small>{g.from}</small> : pic ? <small className="e2-sr">{g.from}</small> : null)}
      {many && (fit < 2 ? <span className="e2-frame-rows">{g.pieces.map((x) => <span key={x.id}><b>{x.line || x.title}</b>{fit < 1 && x.when && <i>{x.when}</i>}</span>)}</span> : <small>{g.pieces.length} of them</small>)}</>}
    <i className="e2-frame-light" aria-hidden="true" />
  </span>;
}
function E2WallBoard({ g, fit, open }) { return <button type="button" className="e2-hung" onClick={() => open("wall")} title="Open your wall"><E2Framed g={g} fit={fit} /></button>; }
/* The boards on both sides of a place's wall. Each side says only what it has room for, and past that takes down
   the last board first: never half a board.
   A side with no room for any stays in the layout, empty: hiding it would read as a new size and measure again for ever. */
function E2Hung({ shape, drawer, tall, open }) {
  const b = useE2(e2Board), root = useRef(null), [fit, setFit] = useState([0, 0]), [, look] = useState(0), seen = useRef("");
  const boards = e2WallBoards(b.wall), sides = e2WallSides(boards), wide = shape === "wide";
  useEffect(() => { let on = true; document.fonts?.ready.then(() => { if (on) look((n) => n + 1); }); return () => { on = false; }; }, []);      // measured again in its own lettering
  React.useLayoutEffect(() => {
    const cols = root.current ? [...root.current.children] : [], now = cols.map((c) => `${c.clientWidth}x${c.clientHeight}`).join() + JSON.stringify(b.wall) + document.fonts?.status;
    if (!wide || !cols.length) return;
    if (seen.current !== now) { seen.current = now; if (fit.some(Boolean)) { setFit([0, 0]); return; } }
    const next = cols.map((c, i) => (c.scrollHeight > c.clientHeight + 1 && fit[i] < 2 + sides[i].length ? fit[i] + 1 : fit[i]));
    if (next.some((n, i) => n !== fit[i])) setFit(next);
  });
  if (!boards.length) return null;
  if (!wide) return shape === "low" ? null : <button type="button" className="e2-hung small" data-stage-part="plate" data-stage-id="board-all" onClick={() => open("wall")}><b>Your wall</b><small>{b.wall.length} {b.wall.length === 1 ? "piece" : "pieces"}</small></button>;
  return <div ref={root} className="e2-walls">{sides.map((list, i) => <div key={i} className={i ? "e2-wallside r" : "e2-wallside l"} data-stage-wall="" data-stage-box={list.length ? `wall-${i ? "r" : "l"}` : undefined}>{list.slice(0, list.length - Math.max(0, fit[i] - 2)).map((g) => <E2WallBoard key={g.id} g={g} fit={fit[i]} open={open} />)}</div>)}</div>;
}

/* A picture he picks, made small enough to live with his lists: a logo keeps its clear ground, a photo turns to JPEG.
   It never leaves this browser unless he has turned matching on. */
async function e2WallPic(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();
    const vector = /svg/.test(file.type), w = img.naturalWidth || 600, h = img.naturalHeight || 300, box = document.createElement("canvas"), pen = box.getContext("2d", { willReadFrequently: true });
    const draw = (max) => { const k = vector ? max / Math.max(w, h) : Math.min(1, max / Math.max(w, h)); box.width = Math.max(1, Math.round(w * k)); box.height = Math.max(1, Math.round(h * k)); pen.clearRect(0, 0, box.width, box.height); pen.drawImage(img, 0, 0, box.width, box.height); };
    draw(64); const dots = pen.getImageData(0, 0, box.width, box.height).data; let clear = false; for (let i = 3; i < dots.length; i += 4) if (dots[i] < 250) { clear = true; break; }
    for (const max of [640, 520, 420, 340, 270, 210, 150]) {
      draw(max); const pic = clear ? box.toDataURL("image/webp", 0.9) : box.toDataURL("image/jpeg", max > 340 ? 0.74 : 0.84);
      if (e2PicOk(pic)) return { pic, fill: !clear && Math.min(w, h) >= 500 };      // a photo of the real thing takes the whole frame; a logo sits above the words
    }
  } catch { /* not a picture this browser can open */ } finally { URL.revokeObjectURL(url); }
  return null;
}

/* The drawer: every piece large, and the way to add, change or take one down. */
function E2Wall() {
  const b = useE2(e2Board), blank = { title: "", line: "", from: "", when: "", note: "", pic: "", fill: false, look: "" }, [form, setForm] = useState(null), [note, setNote] = useState(""), pick = useRef(null), boards = e2WallBoards(b.wall);
  const field = (k, label, hint) => <label className="e2-field"><span>{label}</span><input className="e2-in" value={form[k]} placeholder={hint} maxLength={k === "note" ? 200 : 90} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>;
  const save = () => { if (e2Do.hang(form)) { setForm(null); setNote(""); } };
  const take = async (e) => {
    const file = e.target.files?.[0]; e.target.value = ""; if (!file) return;
    const got = await e2WallPic(file), others = b.wall.reduce((n, x) => n + (x.id === form.id ? 0 : (x.pic || "").length), 0);
    if (!got) setNote("That file is not a picture I can open. A PNG, JPG, WebP or SVG works.");
    else if (others + got.pic.length > E2_PICS_MAX) setNote("The wall is out of room for pictures. Take one out first.");
    else { setNote(""); setForm((f) => (f ? { ...f, ...got } : f)); }
  };
  const kind = form && e2WallKind(form);
  return <div className="e2-wall">
    {!b.wall.length && !form && <p className="e2-empty">Nothing hangs here yet. Add a degree, a license or an award, and it goes up on the wall of The Map Room.</p>}
    {!form && boards.map((g) => <section key={g.id} className="e2-wall-board"><E2Framed g={g} big />
      <ul>{g.pieces.map((x) => <li key={x.id}><div>{g.pieces.length > 1 && <strong>{x.line || x.title}</strong>}{x.when && <span>{x.when}</span>}{x.note && <small>{x.note}</small>}</div>
        <span className="e2-wall-acts"><E2Btn small quiet icon="pen" label={`Change ${x.line || x.title}`} onClick={() => { setNote(""); setForm({ ...blank, ...x }); }} /><E2Btn small quiet icon="trash" label={`Take down ${x.line || x.title}`} onClick={() => e2Do.drop("wall", x.id, "Taken down.")} /></span></li>)}</ul></section>)}
    {form ? <form className="e2-wall-form" onSubmit={(e) => { e.preventDefault(); save(); }}>
      {form.title.trim() && <E2Framed g={{ title: form.title, from: form.from, kind, pieces: [{ ...form, id: "form" }] }} big />}
      <div className="e2-acts"><E2Btn icon="plus" onClick={() => pick.current?.click()}>{form.pic ? "Change the picture" : "Add a picture"}</E2Btn>{form.pic && <E2Btn quiet onClick={() => setForm({ ...form, pic: "", fill: false })}>Take it out</E2Btn>}
        <input ref={pick} type="file" accept="image/*" hidden aria-label="A logo or a photo" onChange={take} /></div>
      {note && <p className="e2-fine" role="alert">{note}</p>}
      <p className="e2-fine">The logo of who gave it, or a photo of the real thing. It stays with your lists.</p>
      {form.pic && <E2Switch on={Boolean(form.fill)} onChange={(on) => setForm({ ...form, fill: on })}>The picture fills the frame</E2Switch>}
      <E2Switch on={kind === "brass"} onChange={(on) => setForm({ ...form, look: on ? "brass" : "paper" })}>Brass plaque instead of a framed sheet</E2Switch>
      {field("title", "What it is", "Captain’s license")}{field("line", "For what", "Inland waters")}{field("from", "Who gave it", "Coast Guard")}{field("when", "When", "May 2022")}{field("note", "Anything more", "Only shown here, not on the wall")}
      <div className="e2-acts"><E2Btn go disabled={!form.title.trim()} onClick={save}>{form.id ? "Save" : "Hang it"}</E2Btn><E2Btn quiet onClick={() => { setForm(null); setNote(""); }}>Never mind</E2Btn></div></form>
      : <div className="e2-acts"><E2Btn go icon="plus" onClick={() => setForm(blank)}>Add a piece</E2Btn></div>}
    <p className="e2-fine">Kept with your lists, in this browser. Turn on “Match my phone and computer” in Settings to see it on both.</p>
  </div>;
}
