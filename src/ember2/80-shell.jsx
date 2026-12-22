/* ============================================================
   EMBER 2.0 — SHELL
   Frame around the four rooms: header, voice dock, bottom bar, sheets.
   ============================================================ */

const E2_ROOMS = [["today", "Today"], ["week", "Week"], ["goals", "Goals"], ["ask", "Ask"]];
function E2Bench({ host, onClose, onLook, onSet }) {
  const go = (fn) => () => { onClose(); fn(); };
  const rooms = [["Console", "Calls, inbox and schedule on the brass console", () => host.setView("ops")], ["Caption Studio", "Captions, filters, snippets, HTML viewer", () => { host.setStudioTool("captions"); host.setView("studio"); }], ["Projects", "Progress bars and links for each build", () => host.setView("projects")], ["Mission Control", "Boards and saved tasks", () => host.setView("mission")], ["Knowledge Graph", "How your sites, tools and files connect", () => host.setGraphOpen(true)], ["Signal Log", "What deserves your attention, ranked", () => host.setSignalOpen(true)]];
  return <E2Sheet title="Workshop" onClose={onClose}>
    <ul className="e2-rooms">{rooms.map(([name, line, run]) => <li key={name}><button type="button" onClick={go(run)}><b>{name}</b><small>{line}</small></button></li>)}</ul>
    <div className="e2-acts"><E2Btn icon="look" onClick={onLook}>Change the look</E2Btn><E2Btn icon="gear" onClick={onSet}>Settings</E2Btn></div>
    <p className="e2-fine">Everything from Ember 1.0 is here. Ember 2.0, build {BUILD_STAMP}.</p>
  </E2Sheet>;
}
function E2Shell({ host }) {
  const s = useE2(e2Settings), skin = useE2Skin(s, host.now), feeds = useE2Feeds(host), [sheet, setSheet] = useState(null), [low, setLow] = useState(false), now = host.now, v = host.voice;
  e2Live.host = host;
  useE2Sync();
  useEffect(() => { const f = () => setLow(scrollY > 260); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, [host.view]);
  const close = () => setSheet(null), problem = host.syncProblems.length || Object.values(host.connStatus || {}).includes("offline");
  const talking = v.open || v.conversation;
  return <div className="e2" data-skin={skin.id} data-light={Boolean(skin.light)} data-room={host.view} data-talking={talking} data-phase={e2Phase(v)} data-low={low}>
    <a className="e2-skip" href="#e2-main">Skip to the page</a>
    <div className="e2-backdrop" aria-hidden="true"><i /><i /><i /></div>
    <header className="e2-top">
      <button type="button" className="e2-mark" onClick={() => host.setView("today")} aria-label="Ember, go to Today"><span>Ember</span></button>
      <nav className="e2-tabs" aria-label="Rooms">{E2_ROOMS.map(([id, label]) => <button key={id} type="button" aria-current={host.view === id ? "page" : undefined} onClick={() => host.setView(id)}>{label}</button>)}</nav>
      <div className="e2-tools">
        <button type="button" className="e2-live" data-state={host.syncing ? "busy" : problem ? "issue" : host.freshFeeds.length ? "live" : "none"} onClick={host.syncLive} disabled={host.syncing} title={host.syncProblems.map((p) => p.text).join(". ") || "Sync calls, email and calendar"}><i />{host.syncing ? "Syncing" : host.freshFeeds.length === 3 ? "Live" : host.freshFeeds.length ? `${host.freshFeeds.length} of 3 live` : "Sync"}</button>
        <E2Btn quiet icon="look" size={22} label="Change the look" onClick={() => setSheet("look")} />
        <E2Btn quiet icon="gear" size={22} label="Settings" onClick={() => setSheet("settings")} />
        <E2Btn quiet icon="bench" size={22} label="Workshop: every other room" onClick={() => setSheet("bench")} />
      </div>
    </header>
    <E2TimerBar host={host} />
    <main id="e2-main" className="e2-main" tabIndex={-1}><E2Guard key={host.view} what="This room">
      {host.view === "today" && <><h1 className="e2-sr">Today</h1><E2Today host={host} skin={skin} now={now} feeds={feeds} onTool={(id) => { if (id === "studio") { host.setStudioTool("captions"); host.setView("studio"); } else setSheet(id); }} /></>}
      {host.view === "week" && <><h1 className="e2-sr">Week</h1><E2Week host={host} now={now} feeds={feeds} /></>}
      {host.view === "goals" && <><h1 className="e2-sr">Goals</h1><E2Goals host={host} /></>}
      {host.view === "ask" && <><h1 className="e2-sr">Ask</h1><E2Ask host={host} /></>}
    </E2Guard></main>
    <div className="e2-dock">
      <div className="e2-voice" data-on={talking}>{(host.view !== "today" || low) && <E2Captions host={host} />}<div ref={host.voiceSlot} /></div>
      <nav className="e2-bar" aria-label="Rooms and voice">
        {E2_ROOMS.slice(0, 2).map(([id, label]) => <button key={id} type="button" aria-current={host.view === id ? "page" : undefined} onClick={() => host.setView(id)}><E2Icon n={id} size={22} /><span>{label}</span></button>)}
        <E2Orb host={host} skin={skin.id} small />
        {E2_ROOMS.slice(2).map(([id, label]) => <button key={id} type="button" aria-current={host.view === id ? "page" : undefined} onClick={() => host.setView(id)}><E2Icon n={id} size={22} /><span>{label}</span></button>)}
      </nav>
    </div>
    <E2ToastBar />
    {sheet === "look" && <E2Sheet title="Choose a look" onClose={close} wide><E2SkinPicker /></E2Sheet>}
    {sheet === "settings" && <E2Settings host={host} onClose={close} />}
    {sheet === "bench" && <E2Bench host={host} onClose={close} onLook={() => setSheet("look")} onSet={() => setSheet("settings")} />}
    <E2Guard key={sheet || "none"} what="This tool"><E2Tool id={sheet} host={host} onClose={close} /></E2Guard>
  </div>;
}
