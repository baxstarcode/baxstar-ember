/* ============================================================
   EMBER — THE ONE PAGE
   Ember, the text window, three readings and a dock of keys, all in
   view at once in every place. Every tool swings out as a drawer and
   nothing leaves the page. The stage engine draws the place, the frames
   and the glass behind these elements; the words stay HTML.
   Elements the engine draws around carry data-stage-part / data-stage-box
   (see docs/EMBER-STAGE.md).
   ============================================================ */

// [id, label on the key, short label for a small key]
const E2_KEYS_A = [["day", "The day", "Day"], ["needs", "Needs you", "Needs"], ["todo", "To-do", "To-do"], ["goals", "Goals", "Goals"], ["week", "Week", "Week"]];
const E2_KEYS_B = [["mix", "Your mix", "Mix"], ["counts", "Counts", "Counts"], ["outside", "Outside", "Outside"], ["kit", "Kit", "Kit"], ["more", "More", "More"]];
// Every tool opens in the one drawer of the place. id: title.
const E2_DRAWERS = {
  day: "The day", needs: "Needs you", todo: "To-do", goals: "Goals", week: "Week", mix: "Your mix", counts: "Count it", outside: "Outside", kit: "Kit", more: "More",
  looks: "Choose a look", settings: "Settings", past: "Past chats", reply: "Reply helper", class: "Class kit", ice: "Ice check", timer: "Focus timer", notes: "Notes", wall: "Your wall", contact: "Add a contact",
};
const e2FirstName = (from) => String(from || "").replace(/<[^>]*>/g, "").replace(/["']/g, "").trim().split(/\s+/)[0] || "Someone";
// Who is waiting, in a few words. brief: for a small plate, one name and how many more.
function e2WhoNeeds(people, brief) {
  const named = people.filter((n) => /[a-z]/i.test(String(n.x.from || "").replace(/<[^>]*>/g, ""))).map((n) => e2FirstName(n.x.from)), rest = people.length - named.length;
  if (brief) return named.length ? `${named[0]}${people.length > 1 ? ` +${people.length - 1}` : ""}` : `${rest} ${rest === 1 ? "caller" : "callers"}`;
  const shown = named.slice(0, 2), more = named.length - shown.length;
  return [...shown, more > 0 ? `${more} more` : "", rest ? `${rest} ${rest === 1 ? "caller" : "callers"}` : ""].filter(Boolean).join(", ");
}

/* Figures on counter wheels: each character in its own cell, and a wheel rolls when its figure changes. */
function E2Odo({ text }) {
  return <b className="e2-odo">{String(text).split("").map((c, i) => <i key={i} data-c={/\d/.test(c) ? "d" : "p"}><span key={c}>{c}</span></i>)}</b>;
}
/* The rooms kept from Ember 1.0. Each opens in a window over the one page, with its name, the other rooms and the way back on top. */
const E2_ROOMS = { studio: "Caption Studio", projects: "Projects", mission: "Mission Control", ops: "The old console" };
function E2RoomHead({ host }) {
  const room = host.room, slot = useRef(null), first = useRef(null), leave = useRef(null);
  leave.current = () => host.setView("today");
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    // The browser's own Back closes the room too, instead of leaving Ember.
    let gone = false;
    window.history.pushState({ ...(window.history.state || {}), e2Room: true }, "");
    const back = () => { gone = true; leave.current(); };
    const key = (e) => { if (e.key === "Escape" && !e.defaultPrevented && !e.target?.closest?.("input,textarea,select,[contenteditable]") && !document.querySelector(".kg-overlay")) leave.current(); };
    window.addEventListener("popstate", back); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("popstate", back); window.removeEventListener("keydown", key); if (!gone && window.history.state?.e2Room) window.history.back(); };
  }, []);
  React.useLayoutEffect(() => { if (room !== "ops") host.voiceSlot(slot.current); }, [room]);      // the console has a place of its own for it
  const go = (id) => { if (id === "studio") host.setStudioTool("captions"); host.setView(id); };
  return <header className="e2-room-head">
    <button ref={first} type="button" className="e2-btn go" onClick={() => leave.current()}>Back to Ember</button>
    <h2>{E2_ROOMS[room]}</h2>
    <nav aria-label="Workshop">{Object.keys(E2_ROOMS).map((id) => <button key={id} type="button" className="e2-btn small" aria-current={id === room ? "page" : undefined} onClick={() => go(id)}>{E2_ROOMS[id]}</button>)}</nav>
    <div className="e2-room-voice" ref={slot} />
  </header>;
}
function E2More({ host, open, close, small }) {
  const go = (fn) => () => { close(); fn(); };
  const rooms = [["The old console", "Calls, inbox and schedule, as Ember 1.0 had them", () => host.setView("ops")], ["Caption Studio", "Captions, filters, snippets, HTML viewer", () => { host.setStudioTool("captions"); host.setView("studio"); }], ["Projects", "Progress bars and links for each build", () => host.setView("projects")], ["Mission Control", "Boards and saved tasks", () => host.setView("mission")], ["Knowledge Graph", "How your sites, tools and files connect", () => host.setGraphOpen(true)], ["Signal Log", "What deserves your attention, ranked", () => host.setSignalOpen(true)]];
  return <div className="e2-more">
    {small && <div className="e2-kit">{[...E2_KEYS_A.slice(4), ...E2_KEYS_B.slice(0, 4)].map(([id, label]) => <button key={id} type="button" className="e2-tile" onClick={() => open(id)}><span>{label}</span></button>)}</div>}
    <div className="e2-acts"><E2Btn icon="phone" onClick={() => open("contact")}>Add a contact</E2Btn><E2Btn icon="look" onClick={() => open("looks")}>Change the look</E2Btn><E2Btn icon="gear" onClick={() => open("settings")}>Settings</E2Btn><E2Btn icon="bench" onClick={() => open("wall")}>Your wall</E2Btn><E2Btn icon="sync" disabled={host.syncing} onClick={host.syncLive}>{host.syncing ? "Syncing" : "Sync now"}</E2Btn></div>
    <h3>Workshop</h3>
    <ul className="e2-rooms">{rooms.map(([name, line, run]) => <li key={name}><button type="button" onClick={go(run)}><b>{name}</b><small>{line}</small></button></li>)}</ul>
    <p className="e2-fine">Each opens in a window right here. Build {BUILD_STAMP}.</p>
  </div>;
}
function E2DrawerBody({ id, host, feeds, now, agenda, open, close, small }) {
  const tool = (t) => { if (t === "studio") { host.setStudioTool("captions"); host.setView("studio"); } else open(t); };
  if (id === "day") return <><E2Plan host={host} feeds={feeds} agenda={agenda} now={now} /><E2Line /></>;
  if (id === "needs") return <E2Needs host={host} feeds={feeds} />;
  if (id === "todo") return <><E2Top host={host} /><E2Rest host={host} /><E2Dump /></>;
  if (id === "goals") return <><E2StepBlock host={host} /><E2Goals host={host} /></>;
  if (id === "week") return <E2Week host={host} now={now} feeds={feeds} />;
  if (id === "mix") return <E2Mixer />;
  if (id === "counts") return <E2Counts />;
  if (id === "outside") return <E2Outside now={now} onIce={() => open("ice")} />;
  if (id === "kit") return <E2KitBlock onTool={tool} />;
  if (id === "more") return <E2More host={host} open={open} close={close} small={small} />;
  if (id === "looks") return <E2PlacePicker />;
  if (id === "wall") return <E2Wall />;
  if (id === "contact") return <E2ContactCard />;
  return <E2Inline.Provider value={true}>{id === "settings" ? <E2Settings host={host} onClose={close} /> : id === "past" ? <E2Past host={host} onClose={close} /> : <E2Tool id={id} host={host} onClose={close} />}</E2Inline.Provider>;
}

function E2Shell({ host }) {
  const s = useE2(e2Settings), b = useE2(e2Board), cleared = useE2(e2Cleared), place = useE2Place(s), feeds = useE2Feeds(host), sh = useE2Shape(), now = host.now, v = host.voice;
  const [drawer, setDrawer] = useState(null), [shown, setShown] = useState(null), [tall, setTallRaw] = useState(false);
  const root = useRef(null), canvas = useRef(null), glass = useRef(null), pane = useRef(null), back = useRef(null);
  e2Live.host = host;
  useE2Sync();
  // The browser check has no microphone, so it may hold her in a state to take its pictures. Nothing else sets this.
  const [held, setHeld] = useState(null);
  useEffect(() => { if (!window.__EMBER_STAGE_TEST) return undefined; window.__emberPhase = setHeld; return () => { delete window.__emberPhase; }; }, []);
  const phase = held || e2PhaseNow(host), [stage, tries] = useE2Stage({ root, canvas, glass }, place, phase, host);
  const small = sh.shape === "tall" || sh.shape === "low", talking = v.open || v.conversation;
  // "talking" lays the window out for a conversation and stays while the voice panel is open. "turn" is what the stage goes by: busy while she thinks or speaks, open while she listens.
  const turn = v.busy || v.phase === "playing" ? "busy" : v.conversation || ["starting", "listening"].includes(v.phase) ? "open" : undefined;
  const sk = (name) => (small ? `${name}-s` : name);     // small screens ask the place for its thinner furniture

  // One drawer at a time, and never together with the big window: each would cover the other.
  const open = (id) => { if (!E2_DRAWERS[id]) return; if (!drawer) back.current = document.activeElement; setShown(id); setDrawer(id); setTallRaw(false); };
  e2Live.open = open;
  const close = () => { setDrawer(null); const el = back.current; back.current = null; if (el?.isConnected) requestAnimationFrame(() => el.focus?.({ preventScroll: true })); };      // a frame later: what the drawer covered is back in sight by then
  const flip = (id) => (drawer === id ? close() : open(id));
  const setTall = (on) => { if (on) { setDrawer(null); back.current = null; } setTallRaw(Boolean(on)); };
  // The old rooms are drawers now: "open week" still works by voice or by typing.
  useEffect(() => {
    if (host.view === "week" || host.view === "goals") { open(host.view); host.setView("today"); }
    else if (host.view === "ask") { setDrawer(null); host.setView("today"); if (!v.conversation && !small) document.getElementById("e2-box")?.focus({ preventScroll: true }); }      // the box ends a conversation when it is entered, and brings up a phone's keyboard
  }, [host.view]);
  // A drawer that has swung shut lets go of its content a moment later.
  useEffect(() => {
    if (drawer) { pane.current?.focus({ preventScroll: true }); return undefined; }
    const id = setTimeout(() => setShown(null), 700); return () => clearTimeout(id);
  }, [drawer]);
  useEffect(() => {
    const key = (e) => { if (e.key === "Escape" && !e.defaultPrevented && drawer && !e.target?.closest?.('[role="dialog"]')) { e.preventDefault(); close(); } };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, [drawer]);
  const fitted = useRef("");
  /* The glass of the drawer and of the big window is drawn by the stage, under the page's words. So whatever
     one of them covers steps out of sight (the stage fades its frame too), and nothing shows through. */
  React.useLayoutEffect(() => {
    const el = root.current; if (!el) return;
    const at = (n) => { let x = 0, y = 0, k = n; while (k && k !== el) { x += k.offsetLeft; y += k.offsetTop; k = k.offsetParent; } return [x, y, x + n.offsetWidth, y + n.offsetHeight]; };
    const win = el.querySelector(".e2-win"), over = [drawer && pane.current, tall && win].filter(Boolean).map((n) => [n, at(n)]);
    for (const n of el.querySelectorAll(".e2-read, .e2-dial, .e2-ember-say, .e2-win, .e2-key, .e2-hung")) {
      const r = n.offsetWidth ? at(n) : null;
      n.toggleAttribute("data-under", Boolean(r) && over.some(([c, o]) => c !== n && !c.contains(n) && r[0] < o[2] - 4 && r[2] > o[0] + 4 && r[1] < o[3] - 4 && r[3] > o[1] + 4));
    }
    pane.current?.toggleAttribute("data-broad", pane.current.offsetWidth >= 680);
    // A reading says what its plate has room for: two lines of a title or one whole line, never half of one.
    const cut = (n, s) => { const k = getComputedStyle(s), room = parseFloat(k.webkitLineClamp) * parseFloat(k.lineHeight), odo = s.querySelector(".e2-odo"); return s.clientHeight < Math.min(s.scrollHeight, Math.max(room || Infinity, odo ? odo.offsetHeight : 0)) - 2; };
    const reads = [...el.querySelectorAll(".e2-read")], now = [el.offsetWidth, el.offsetHeight, document.fonts?.status, ...["place", "shape", "chat", "talking", "tall", "drawer", "kb", "live"].map((k) => el.dataset[k]), ...reads.map((n) => n.textContent)].join("|");
    if (fitted.current === now) return;
    fitted.current = now;
    for (const n of reads) { n.removeAttribute("data-brief"); const s = n.querySelector("strong"); if (s && n.offsetHeight && cut(n, s)) n.setAttribute("data-brief", ""); }
  });

  // what matters now
  const today = e2DayKey(+now), agenda = e2Agenda(b, feeds.events.list, today), mins = e2MinutesNow(+now);
  const line = e2NowLine(agenda, now, e2TopThree(b).find((x) => !x.done));
  const next = agenda.find((x) => x.start && !x.done && e2ToMin(x.start) > mins), until = next ? e2ToMin(next.start) - mins : null;
  const needs = e2NeedsSplit(e2NeedsList(feeds, cleared)), unknown = !feeds.calls.list.length && !feeds.emails.list.length && [feeds.calls, feeds.emails].every((f) => f.state === "none" || f.state === "off");
  const goal = e2PickGoal(b);
  const [clock, ap] = e2Clock(e2FromMin(mins)).split(" ");
  const live = host.syncing ? "Syncing" : host.freshFeeds.length === 3 ? "Live" : host.freshFeeds.length ? `${host.freshFeeds.length} of 3 live` : "Tap to sync";
  const aside = needs.others.length ? `${needs.others.length} ${needs.others.length === 1 ? "other" : "others"} set aside` : "people first";
  // What a key can tell before it is opened: a figure, and what it counts. Nothing where there is nothing to tell.
  const ahead = agenda.filter((x) => x.start && !x.done && e2ToMin(x.start) > mins).length, todo = e2TopThree(b).filter((x) => !x.done).length + e2TodayList(b).filter((x) => !x.done).length, goals = e2OpenGoals(b).length;
  const wx = weatherStore.report && weatherAge() < WEATHER_USABLE_MS ? weatherStore.report : null, temp = wx?.hours?.[0]?.temp ?? wx?.periods?.[0]?.temp;
  const tell = {
    day: ahead > 0 && [ahead, "still ahead today"], needs: needs.people.length > 0 && [needs.people.length, needs.people.length === 1 ? "person waiting" : "people waiting"],
    todo: todo > 0 && [todo, "open"], goals: goals > 0 && [goals, goals === 1 ? "goal" : "goals"], outside: Number.isFinite(temp) && [String(Math.round(temp)).replace("-", "−"), "degrees outside now", "°"],
  };
  const key = ([id, label, short]) => <button key={id} type="button" className={`e2-key k-${id}`} data-stage-part="key" data-stage-id={`key-${id}`} data-stage-lamp={drawer === id ? 1 : !tell[id] ? 0 : id === "needs" ? 0.5 : 0.2} aria-expanded={drawer === id} onClick={() => flip(id)}>
    <span className="full">{label}</span><span className="short">{short}</span>{tell[id] && <><span className="e2-key-v" aria-hidden="true"><E2Odo text={tell[id][0]} />{tell[id][2] && <u>{tell[id][2]}</u>}</span><span className="e2-sr">, {tell[id][0]} {tell[id][1]}</span></>}</button>;

  return <div ref={root} className="e2 e2-stage" data-place={place.id} data-shape={sh.shape} data-kb={sh.kb} data-phase={phase} data-voice-phase={v.phase} data-talking={talking} data-turn={turn} data-chat={host.chatMsgs.length > 0} data-tall={tall} data-drawer={drawer ? "open" : "none"} data-stage={stage} inert={host.room ? "" : undefined}
    style={sh.kb ? { height: sh.h, top: sh.top } : undefined} onScroll={(e) => { const el = e.currentTarget; if (el.scrollLeft || el.scrollTop) { el.scrollLeft = 0; el.scrollTop = 0; } }}>
    <a className="e2-skip" href="#e2-box">Skip to the text box</a>
    <h1 className="e2-sr">Ember</h1>
    <div className="e2-still" aria-hidden="true" />
    <canvas key={`${place.id}.${tries}`} ref={canvas} className="e2-canvas" aria-hidden="true" />
    <div ref={glass} className="e2-glass">
      <i className="e2-console" data-stage-part="console" data-stage-id="console" aria-hidden="true" />
      <i className="e2-post l" data-stage-part="strut" data-stage-id="post-l" aria-hidden="true" /><i className="e2-post r" data-stage-part="strut" data-stage-id="post-r" aria-hidden="true" />
      {E2_PLACE_PARTS[place.id] && React.createElement(E2_PLACE_PARTS[place.id], { host, shape: sh.shape, small, phase, drawer, tall, open, flip })}
      <div className="e2-ember-box" data-stage-box="ember">
        <button type="button" className="e2-orb e2-ember" data-phase={phase} data-voice-phase={v.phase} aria-label={e2OrbSay(place, phase)} aria-pressed={v.conversation} onClick={v.mouth}>
          <img className="e2-hero-still" src={`${E2_STAGE_BASE}places/${place.id}/still-hero.webp`} alt="" aria-hidden="true" /></button>
        <span className="e2-ember-say" data-stage-part="plate" data-stage-id="say" aria-hidden="true">{e2StateSay(place, phase)}</span>
      </div>
      {/* what matters now: the three readings stay together, and no drawer of a computer-sized page covers them */}
      <div className="e2-col l">
        <button type="button" className="e2-read r-next" data-stage-part={sk("reading")} data-stage-id="read-next" data-stage-value={until == null ? 0 : e2Clamp(1 - until / 120, 0.04, 1)} onClick={() => flip("day")}>
          <span className="e2-read-top">Next{line.when && <i className="e2-when"> · {line.when}</i>}</span><strong>{line.big}</strong><small><span className="full">{line.small}</span><span className="short">{line.tiny}</span></small></button>
        <button type="button" className="e2-read r-needs" data-stage-part={sk("reading")} data-stage-id="read-needs" data-stage-value={e2Clamp(needs.people.length / 6, 0, 1)} onClick={() => flip("needs")}>
          <span className="e2-read-top">Needs you</span>
          <strong><E2Odo text={unknown ? "–" : needs.people.length} /><span className="full">{unknown ? "Not checked yet" : needs.people.length ? e2WhoNeeds(needs.people) : "Nobody is waiting"}</span><span className="short">{unknown ? "Not yet" : needs.people.length ? e2WhoNeeds(needs.people, true) : "No one"}</span></strong>
          <small><span className="full">{unknown ? "Sync to look" : aside}</span><span className="short">{unknown ? "Sync to look" : needs.others.length ? `${needs.others.length} set aside` : "people first"}</span></small></button>
        <button type="button" className="e2-read r-step" data-stage-part={sk("reading")} data-stage-id="read-step" onClick={() => flip("goals")}>
          <span className="e2-read-top">{small ? "Small step" : "One small step"}</span><strong>{goal ? goal.next || "Pick the next step" : "Name one goal"}</strong><small><span className="full">{goal ? goal.name : "and keep it small"}</span><span className="short">{goal ? goal.name : "keep it small"}</span></small></button>
      </div>
      {/* the instruments: the time, her fire and a clock. A drawer may cover these */}
      <div className="e2-col r">
        <button type="button" className="e2-read r-now" data-stage-part={sk("reading")} data-stage-id="read-now" data-state={host.syncing ? "busy" : host.freshFeeds.length ? "live" : "none"} onClick={host.syncLive} disabled={host.syncing} title="Sync calls, email and calendar">
          <span className="e2-read-top">{now.toLocaleDateString("en-US", { timeZone: E2_TZ, weekday: "long" })}</span><strong><E2Odo text={clock.includes(":") ? clock : `${clock}:00`} />{ap}</strong>
          <small>{now.toLocaleDateString("en-US", { timeZone: E2_TZ, month: "long", day: "numeric" })} · {live}</small></button>
        <span className="e2-dial d-fire" data-stage-part="dial" data-stage-id="dial-fire" data-stage-feed="fire" aria-hidden="true"><b>Fire</b></span>
        <span className="e2-dial d-clock" data-stage-part="clock" data-stage-id="dial-clock" data-stage-value={mins} aria-hidden="true" />
      </div>
      <E2Window host={host} shape={sh.shape} tall={tall} setTall={setTall} open={open} />
      <nav className="e2-chest a" aria-label="Today's tools">{E2_KEYS_A.map(key)}</nav>
      <nav className="e2-chest b" aria-label="More tools">{E2_KEYS_B.map(key)}</nav>
      <aside ref={pane} className="e2-drawer" data-stage-part={sk("drawer")} data-stage-id="drawer" data-stage-hinge={small ? "fade" : place.hinge || "right"} data-stage-open={drawer ? "1" : "0"} data-tool={shown || "none"} aria-label={shown ? E2_DRAWERS[shown] : undefined} aria-hidden={!drawer} inert={drawer ? undefined : ""} tabIndex={-1}>
        {shown && <><header className="e2-drawer-head"><h2>{E2_DRAWERS[shown]}</h2><E2Btn quiet icon="x" label={`Close ${E2_DRAWERS[shown]}`} onClick={close} /></header>
          <div className="e2-drawer-body"><E2Guard key={shown} what="This tool"><E2DrawerBody id={shown} host={host} feeds={feeds} now={now} agenda={agenda} open={open} close={close} small={small} /></E2Guard></div></>}
      </aside>
    </div>
    <i className="e2-bezel" data-stage-part="bezel" data-stage-id="bezel" data-stage-fixed="" aria-hidden="true" />
    <E2ToastBar />
  </div>;
}
