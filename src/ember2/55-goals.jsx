/* ============================================================
   EMBER 2.0 — GOALS
   A big thing, kept moving by one step small enough to do today.
   ============================================================ */

function E2Goal({ g, host }) {
  const [plan, setPlan] = useState(null), job = useE2Job(), today = e2DayKey();
  const n = g.steps.length, mark = e2NextMark(n), before = [...E2_MARKS].reverse().find((m) => m <= n) || 0;
  const days = new Set(g.steps.map((s) => e2DayKey(s.t))), streak = e2Streak(g.steps.map((s) => s.t));
  const breakDown = async () => {
    const text = await job.run(host, `Break this goal into the next 5 small steps for one person: "${g.name}".${g.why ? ` Why it matters: "${g.why}".` : ""}${n ? ` Already done, newest last: ${g.steps.slice(-6).map((s) => `"${s.text}"`).join(", ")}.` : ""}${g.next ? ` They have written this as next: "${g.next}".` : ""}\nReply with 5 lines only, one step per line, in order. Each starts with a verb, is at most 12 words and takes under 15 minutes. No numbering, no preamble.`, { maxTokens: 2000 });
    if (text) { setPlan(text.split("\n").map((l) => e2Clip(l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, ""), 160)).filter(Boolean).slice(0, 6)); job.clear(); }
  };
  return <E2Block name="goal" as="article" className={g.sample ? "sample" : ""}>
    {g.sample && <p className="e2-sample">Example goal. Tap any line to make it yours, or remove it.</p>}
    <header className="e2-goal-top"><h2><E2Edit value={g.name} label="goal" onSave={(name) => name && e2Do.goal({ id: g.id, name })} /></h2><E2Edit className="e2-why" value={g.why} label="why it matters" placeholder="Why does it matter to you?" onSave={(why) => e2Do.goal({ id: g.id, why })} /></header>
    <E2StepBox goal={g} host={host} />
    <div className="e2-progress"><div className="e2-gauge" role="img" aria-label={`${n} steps done, next mark at ${mark}`}><i style={{ width: `${(n - before) / (mark - before) * 100}%` }} /></div><p><strong>{n}</strong> {n === 1 ? "step" : "steps"} done. Next mark: {mark}.{streak > 1 ? ` ${streak} days in a row.` : ""}</p>
      <div className="e2-28" role="img" aria-label={`${[...days].filter((d) => e2DayDiff(d, today) < 28).length} of the last 28 days had a step`}>{Array.from({ length: 28 }, (_, i) => e2AddDays(today, i - 27)).map((d) => <i key={d} className={days.has(d) ? "lit" : ""} />)}</div></div>
    {plan && <div className="e2-plan-pick"><p className="e2-fine">Pick the one to do next. The rest go to Later and someday.</p><ul>{plan.map((p) => <li key={p}><button type="button" className="e2-chip" onClick={() => {
      e2Change((b) => ({ ...e2Put(b, "goals", { id: g.id, next: p, sample: false }), items: [...b.items, ...plan.filter((x) => x !== p).map((x) => e2Stamp({ id: e2Uid(), text: x, area: g.area, day: null, top: false, t: Date.now() }))] }), "Next step set. The others are under Later and someday."); setPlan(null);
    }}>{p}</button></li>)}</ul></div>}
    {job.error && <p className="e2-fine" role="alert">{job.error}</p>}
    <div className="e2-acts"><E2Btn small icon="spark" disabled={job.busy} onClick={breakDown}>{job.busy ? "Breaking it down…" : "Break it down"}</E2Btn><E2AreaPick value={g.area} onChange={(area) => e2Do.goal({ id: g.id, area: area || "home" })} />
      {g.sample ? <E2Btn small onClick={() => e2Do.goal({ id: g.id }, "It’s yours now.")}>Keep it</E2Btn> : <E2Btn small quiet onClick={() => e2Change((b) => e2Put(b, "goals", { id: g.id, archived: Date.now() }), "Put away.")}>Put away</E2Btn>}
      <E2Btn small quiet icon="trash" label={`Remove ${g.name}`} onClick={() => e2Do.drop("goals", g.id)} /></div>
    {n > 0 && <details className="e2-done-steps"><summary>Steps done</summary><ol>{[...g.steps].reverse().slice(0, 30).map((s) => <li key={s.t}><time>{e2DayLabel(e2DayKey(s.t))}</time>{s.text}</li>)}</ol></details>}
  </E2Block>;
}

/* A light for each day this year with something finished. */
function E2Year() {
  const b = useE2(e2Board), today = e2DayKey(), year = today.slice(0, 4), days = {};
  for (const m of b.moves) { const d = e2DayKey(m.t); days[d] = (days[d] || 0) + 1; }
  const all = Array.from({ length: e2DayDiff(`${year}-01-01`, `${year}-12-31`) + 1 }, (_, i) => e2AddDays(`${year}-01-01`, i)), lit = all.filter((d) => days[d]).length;
  return <E2Block name="year" title={year} note={`${lit} ${lit === 1 ? "day" : "days"} lit`}>
    <div className="e2-year" role="img" aria-label={`${lit} days this year have something finished`}>{all.map((d) => <i key={d} data-n={Math.min(3, days[d] || 0)} className={d === today ? "today" : d > today ? "ahead" : ""} />)}</div>
    <p className="e2-fine">One light for every day you finish something in Ember. It started counting when you opened Ember 2.0.</p>
  </E2Block>;
}

function E2Goals({ host }) {
  const b = useE2(e2Board), goals = e2OpenGoals(b), away = b.goals.filter((g) => g.archived), [name, setName] = useState("");
  const add = () => { const t = e2Clip(name, 120); if (!t) return; e2Do.goal({ name: e2Cap(t), area: e2AreaOf(t) || "home" }, "Goal added. Now the smallest first step."); setName(""); };
  return <div className="e2-goalroom">
    <E2Block name="goal-add" title="What are you building?" note={goals.length > 3 ? "Three at a time goes better" : ""}>
      <form className="e2-add tall" onSubmit={(e) => { e.preventDefault(); add(); }}><input className="e2-in" value={name} onChange={(e) => setName(e.target.value)} aria-label="New goal" placeholder="Something you want to be true by summer" enterKeyHint="done" /><E2Btn go disabled={!name.trim()} type="submit" onClick={(e) => { e.preventDefault(); add(); }}>Add</E2Btn></form>
    </E2Block>
    <div className="e2-goals">{[...goals].sort((x, y) => Boolean(x.sample) - Boolean(y.sample) || (y.steps.at(-1)?.t || 0) - (x.steps.at(-1)?.t || 0)).map((g) => <E2Goal key={g.id} g={g} host={host} />)}</div>
    <E2Year />
    {away.length > 0 && <E2Block name="away" title="Put away"><ul className="e2-list">{away.map((g) => <li key={g.id} className="e2-item"><div className="e2-item-text">{g.name} <small>{g.steps.length} steps</small></div><E2Btn small onClick={() => e2Change((x) => e2Put(x, "goals", { id: g.id, archived: null }), "Back on the list.")}>Bring back</E2Btn></li>)}</ul></E2Block>}
  </div>;
}
