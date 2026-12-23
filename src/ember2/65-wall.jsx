/* ============================================================
   EMBER — THE WALL
   Brady, 2026-12-23, in the Map Room: "we could customize this with my
   achievements." Plaques that say what was earned, not copies of the paper.
   What they say is his board data and is never written in this repository.
   The drawer works in every place; a place that has a wall hangs the boards.
   ============================================================ */

const E2_WALL_ART = {
  fish: "M3 16c5-8 15-9 21-3l5-5v16l-5-5c-6 6-16 5-21-3zM9 14.5h.1M15 11c1.6 3 1.6 7 0 10",
  cap: "M2 13 16 7l14 6-14 6-14-6zM8 16v7c4 3 12 3 16 0v-7M30 13v9",
  star: "M16 4l3.6 7.6 8.4 1-6.2 5.7 1.7 8.2L16 22.4l-7.5 4.1 1.7-8.2L4 12.6l8.4-1z",
};
function E2WallArt({ kind }) { return <svg className="e2-wall-art" viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={E2_WALL_ART[kind]} /></svg>; }

/* One board on the wall. fit: 0 everything, 1 one line a piece, 2 and up the name of the board and how many. */
function E2WallBoard({ g, fit, open }) {
  const many = g.pieces.length > 1, one = g.pieces[0];
  return <button type="button" className="e2-hung" data-stage-part="board" data-stage-id={`board-${g.id}`} onClick={() => open("wall")} title="Open your wall">
    <span className="e2-hung-head"><E2WallArt kind={g.kind} /><b>{g.title}</b></span>
    {!many && one.line && <strong>{one.line}</strong>}
    {fit < 2 && g.from && <small>{g.from}</small>}
    {many && (fit < 2 ? <span className="e2-hung-rows">{g.pieces.map((x) => <span key={x.id}><b>{x.line || x.title}</b>{fit < 1 && x.when && <i>{x.when}</i>}</span>)}</span> : <small>{g.pieces.length} of them</small>)}
  </button>;
}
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
  return <div ref={root} className="e2-walls">{sides.map((list, i) => <div key={i} className={i ? "e2-wallside r" : "e2-wallside l"}>{list.slice(0, list.length - Math.max(0, fit[i] - 2)).map((g) => <E2WallBoard key={g.id} g={g} fit={fit[i]} open={open} />)}</div>)}</div>;
}

/* The drawer: every piece large, and the way to add, change or take one down. */
function E2Wall() {
  const b = useE2(e2Board), blank = { title: "", line: "", from: "", when: "", note: "" }, [form, setForm] = useState(null), boards = e2WallBoards(b.wall);
  const field = (k, label, hint) => <label className="e2-field"><span>{label}</span><input className="e2-in" value={form[k]} placeholder={hint} maxLength={k === "note" ? 200 : 90} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></label>;
  const save = () => { if (e2Do.hang(form)) setForm(null); };
  return <div className="e2-wall">
    {!b.wall.length && !form && <p className="e2-empty">Nothing hangs here yet. Add a degree, a license or an award, and it goes up on the wall of The Map Room.</p>}
    {boards.map((g) => <section key={g.id} className="e2-wall-board"><h3><E2WallArt kind={g.kind} />{g.title}</h3>{g.from && <p className="e2-wall-from">{g.from}</p>}
      <ul>{g.pieces.map((x) => <li key={x.id}><div>{x.line && <strong>{x.line}</strong>}{x.when && <span>{x.when}</span>}{x.note && <small>{x.note}</small>}</div>
        <span className="e2-wall-acts"><E2Btn small quiet icon="pen" label={`Change ${x.line || x.title}`} onClick={() => setForm({ ...blank, ...x })} /><E2Btn small quiet icon="trash" label={`Take down ${x.line || x.title}`} onClick={() => e2Do.drop("wall", x.id, "Taken down.")} /></span></li>)}</ul></section>)}
    {form ? <form className="e2-wall-form" onSubmit={(e) => { e.preventDefault(); save(); }}>
      {field("title", "What it is", "Captain’s license")}{field("line", "For what", "Inland waters")}{field("from", "Who gave it", "Coast Guard")}{field("when", "When", "May 2022")}{field("note", "Anything more", "Only shown here, not on the wall")}
      <div className="e2-acts"><E2Btn go disabled={!form.title.trim()} onClick={save}>{form.id ? "Save" : "Hang it"}</E2Btn><E2Btn quiet onClick={() => setForm(null)}>Never mind</E2Btn></div></form>
      : <div className="e2-acts"><E2Btn go icon="plus" onClick={() => setForm(blank)}>Add a piece</E2Btn></div>}
    <p className="e2-fine">Kept with your lists, in this browser. Turn on “Match my phone and computer” in Settings to see it on both.</p>
  </div>;
}
