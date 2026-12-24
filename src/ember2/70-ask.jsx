/* ============================================================
   EMBER 2.0 — ASK
   The same conversation as the console and the voice, set for reading.
   ============================================================ */

function E2Message({ m, host, last, next }) {
  if (m.role === "user") return <div className="e2-asked" data-message-id={m.id} data-role="user" data-status={m.status}><p>{m.content}</p>{m.id === host.lastChatUserId && !host.thinking && !next?.contact && <E2Btn small quiet onClick={() => host.sendCommand(undefined, { retryId: m.id })}>Try again</E2Btn>}</div>;
  const state = { streaming: "Writing…", stopped: "Stopped, not saved", truncated: "Cut off at the length limit", error: "Did not finish" }[m.status];
  return <article className="e2-answer" data-message-id={m.id} data-role="assistant" data-status={m.status} data-local={Boolean(m.local)} data-last={last}>
    {m.content ? <ChatText text={m.content} /> : <p className="e2-wait" role="status"><i /><i /><i /><span className="e2-sr">Ember is thinking</span></p>}
    {m.actions?.length > 0 && <ul className="e2-did">{m.actions.map((a) => <li key={a}><E2Icon n="check" size={16} />{a}</li>)}</ul>}
    {m.sources?.length > 0 && <div className="e2-sources"><h3>{m.sourceLabel || "Sources"}</h3><ol>{m.sources.map(({ url, title }) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{title}<small>{new URL(url).hostname.replace(/^www\./, "")}</small></a></li>)}</ol></div>}
    <footer>{m.by && E2_CREW[m.by] && <span className="e2-by">{E2_CREW[m.by].label}</span>}{state && <span>{state}</span>}{m.status === "complete" && <><E2Btn small quiet icon={host.copiedChatId === m.id ? "check" : "copy"} onClick={() => host.copyChat(m)}>{host.copiedChatId === m.id ? "Copied" : "Copy"}</E2Btn>
      {!m.local && <E2Btn small quiet icon="plus" onClick={() => e2Do.note(m.content)}>Keep as a note</E2Btn>}</>}
      {m.model && <span className="e2-by">{modelName(m.model)}</span>}{m.local && <span className="e2-by">{m.contact ? "Google Contacts" : "Answered on this device"}</span>}</footer>
  </article>;
}
const e2AgoText = (t) => { if (!t) return ""; const d = e2DayDiff(e2DayKey(t), e2DayKey()); return d === 0 ? `today, ${e2Clock(e2MinutesNow(t))}` : d === 1 ? "yesterday" : e2DayLabel(e2DayKey(t)); };
function E2Past({ host, onClose }) {
  const [find, setFind] = useState(""), list = host.archive.filter((a) => a.title.toLowerCase().includes(find.trim().toLowerCase()));
  return <E2Sheet title="Past chats" onClose={onClose}>
    {host.archive.length > 5 && <input className="e2-in" type="search" value={find} aria-label="Find a chat" placeholder="Find a chat" onChange={(e) => setFind(e.target.value)} />}
    <ul className="e2-list">{list.map((a) => <li key={`${a.endedAt}-${a.index}`} className="e2-item"><button type="button" className="e2-edit" onClick={() => { host.openArchived(a.index); host.setView("ask"); onClose(); }}>{a.title}<small>{[e2AgoText(a.endedAt), `${a.count} messages`].filter(Boolean).join(", ")}</small></button><E2Btn small quiet icon="trash" label={`Delete chat: ${a.title}`} onClick={() => host.deleteArchived(a.index)} /></li>)}</ul>
    {!list.length && <p className="e2-empty">{host.archive.length ? "No chat matches that." : "Finished chats land here. The newest 20 are kept on this device."}</p>}
  </E2Sheet>;
}
const E2_TRY = ["What’s on my calendar tomorrow?", "Which emails need an answer from me?", "What should I work on next?"];
const E2_ASKS = [["miss", "What did I miss"], ["triage", "Triage inbox"], ["brief", "Brief tomorrow"]];
const E2_EFFORT_SAY = { low: "Low, quickest", medium: "Medium", high: "High", xtra: "Extra high, slowest" };

/* ---------- the text window ----------
   The one open box on the page. Her answers and the conversation sit above it in the same glass;
   model, effort, deep search and past chats are small controls on its frame. */
function E2Window({ host, shape, tall, setTall, open }) {
  const s = useE2(e2Settings), crew = Boolean(e2PlaceNow().crew), [deep, setDeep] = useState(false), box = useRef(null), thread = useRef(null), pinned = useRef(true);
  const size = e2Clamp(s.textSize ?? 1, 0, 3), msgs = host.chatMsgs, tail = msgs.at(-1), v = host.voice, small = shape === "tall" || shape === "low";
  const m = e2MinutesNow(+host.now), hello = m < 300 ? "Still up." : m < 720 ? "Good morning." : m < 1020 ? "Good afternoon." : "Good evening.";
  // A typed question lands with its answer's first line in view, and a long answer stays there to be read from the top.
  // In a voice turn the newest words stay in view. Either way, once he has scrolled somewhere himself it is left alone.
  const aim = useRef(0);
  const seen = () => { const t = thread.current; if (t) pinned.current = Math.abs(t.scrollTop - aim.current) < 60 || t.scrollHeight - t.scrollTop - t.clientHeight < 60; };
  useEffect(() => {
    const t = thread.current; if (!t || !pinned.current) return;
    const end = t.scrollHeight - t.clientHeight, asked = [...t.querySelectorAll(".e2-asked")].at(-1);
    aim.current = !msgs.length && !v.open ? 0 : v.open || host.chatError || !asked ? end : Math.min(end, asked.getBoundingClientRect().top - t.getBoundingClientRect().top + t.scrollTop - 8);
    t.scrollTop = aim.current;
  }, [msgs.length, tail?.content, v.phraseKey, v.draft, v.open, host.chatError, tall, shape]);
  const send = () => { const q = host.command.trim(); if (!q || host.thinking || !host.chatReady) return; pinned.current = true; host.sendCommand(undefined, deep ? { deep: true } : undefined); setDeep(false); };
  // "/" or simply typing puts the cursor in the box.
  useEffect(() => {
    const key = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || !box.current) return;
      if (e.target?.closest?.('input, textarea, select, [contenteditable], [role="dialog"]')) return;
      if (e.key === "/") { e.preventDefault(); box.current.focus(); }
      else if (e.key.length === 1 && e.key !== " ") box.current.focus();
    };
    window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
  }, []);
  const rows = Math.min(shape === "tall" ? 4 : 6, Math.max(1, host.command.split("\n").length, Math.ceil(host.command.length / (small ? 34 : 78))));
  // The one voice panel lives here, except while a workshop room is open: then it goes along, so a conversation never stops for a change of room.
  const slot = useRef(null);
  React.useLayoutEffect(() => { if (!host.room) host.voiceSlot(slot.current); }, [host.room]);
  return <section className="e2-win" data-stage-part={small ? "window-s" : "window"} data-stage-id="window" data-stage-box="window" data-size={size} aria-label="Talk with Ember">
    <div className="e2-rail top">
      <button type="button" className="e2-pin" data-stage-part="chip" data-stage-id="chip-past" onClick={() => open("past")}>Past chats</button>
      {msgs.length > 0 && <button type="button" className="e2-pin" data-stage-part="chip" data-stage-id="chip-new" disabled={host.thinking} onClick={host.newChat}>New chat</button>}
      <span className="e2-rail-gap" />
      <span className="e2-sizes" role="group" aria-label="Reading size">
        <button type="button" className="e2-pin sq" data-stage-part="chip" data-stage-id="chip-small" aria-label="Smaller text" disabled={size <= 0} onClick={() => e2Settings.set((x) => ({ ...x, textSize: size - 1 }))}>A</button>
        <button type="button" className="e2-pin sq big" data-stage-part="chip" data-stage-id="chip-big" aria-label="Larger text" disabled={size >= 3} onClick={() => e2Settings.set((x) => ({ ...x, textSize: size + 1 }))}>A</button>
      </span>
      {tall && !small && <button type="button" className="e2-pin" data-stage-part="chip" data-stage-id="chip-talk" aria-pressed={Boolean(v.conversation)} onClick={v.mouth}>{v.conversation ? "Stop talking" : "Talk"}</button>}
      <button type="button" className="e2-pin" data-stage-part="chip" data-stage-id="chip-tall" aria-pressed={tall} onClick={() => setTall(!tall)}>{tall ? "Smaller window" : "Bigger window"}</button>
    </div>
    <div className="e2-thread" ref={thread} onScroll={seen} role="region" aria-label="Conversation" aria-busy={host.thinking} tabIndex={0}>
      {!msgs.length && <div className="e2-try"><p><b className="e2-hello">{hello}</b><span className="e2-below"> {crew ? "Type below, or tap the green scope and talk." : "Type below, or tap Ember and talk."}</span></p>
        <div className="e2-chips">{E2_ASKS.map(([id, label]) => <button key={id} type="button" className="e2-chip" disabled={host.thinking || !host.chatReady} onClick={() => host.runPrompt(id)}>{label}</button>)}
          {!small && <button type="button" className="e2-chip" disabled={!host.chatReady} onClick={() => host.sendCommand(E2_TRY[2])}>{E2_TRY[2]}</button>}</div></div>}
      {msgs.map((x, i) => <E2Message key={x.id} m={x} host={host} last={i === msgs.length - 1} next={msgs[i + 1]} />)}
      {host.chatConnectors && <p className="e2-fine" role="status">{host.chatConnectors}</p>}
      {host.chatError && <p className="e2-alert" role="alert">{host.chatError}</p>}
      {host.chatFeedback && <p className="e2-fine" role="status">{host.chatFeedback}</p>}
      <E2Captions host={host} />
    </div>
    <span className="e2-sr" role="status">{host.thinking ? "Ember is replying." : tail?.status === "complete" && tail.role === "assistant" ? "Reply complete." : ""}</span>
    <E2TimerBar host={host} />
    <div className="e2-voice-slot" ref={slot} />
    <form className="e2-compose" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <textarea id="e2-box" ref={box} className="e2-box" rows={rows} value={host.command} aria-label="Ask Ember" placeholder={deep ? `What should ${crew ? "they" : "Ember"} dig into?` : `Ask ${crew ? "the crew" : "Ember"} anything${small ? "" : ". Enter sends."}`} enterKeyHint="send"
        onFocus={() => { if (host.voice.conversation) host.voice.stop("Switched to typed chat."); }} onChange={(e) => host.setCommand(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) { e.preventDefault(); if (!e.repeat) send(); } if (e.key === "Escape" && host.thinking) { e.preventDefault(); host.stopChat(); } }} />
      {host.thinking ? <button type="button" className="e2-send" data-stage-part="go" data-stage-id="send" onClick={host.stopChat}>Stop</button>
        : <button type="submit" className="e2-send" data-stage-part="go" data-stage-id="send" disabled={!host.chatReady || !host.command.trim()} onClick={(e) => { e.preventDefault(); send(); }}>Send</button>}
    </form>
    <div className="e2-rail bottom">
      <label className="e2-pin pick" data-stage-part="chip" data-stage-id="chip-model"><span>Model</span><select value={host.chatModel} disabled={host.thinking} aria-label="Model" onChange={(e) => host.setChatModel(e.target.value)}>{host.models.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
      <label className="e2-pin pick" data-stage-part="chip" data-stage-id="chip-effort"><span>Effort</span><select value={host.chatEffort} disabled={host.thinking} aria-label="Effort" onChange={(e) => host.setChatEffort(e.target.value)}>{Object.entries(EFFORT).map(([k, x]) => <option key={k} value={k}>{E2_EFFORT_SAY[k] || x.label}</option>)}</select></label>
      <button type="button" className="e2-pin" data-stage-part="chip" data-stage-id="chip-deep" aria-pressed={deep} title="Reads up to 5 pages and takes longer" onClick={() => { setDeep(!deep); box.current?.focus(); }}>Deep search</button>
      <span className="e2-rail-gap" />
      <span className="e2-hint">{deep ? "Deep search reads up to 5 pages and takes longer." : "Reads your accounts. Adds a contact only when you say yes."}</span>
    </div>
  </section>;
}
