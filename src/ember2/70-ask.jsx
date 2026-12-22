/* ============================================================
   EMBER 2.0 — ASK
   The same conversation as the console and the voice, set for reading.
   ============================================================ */

function E2Message({ m, host, last }) {
  if (m.role === "user") return <div className="e2-asked" data-message-id={m.id} data-role="user" data-status={m.status}><p>{m.content}</p>{m.id === host.lastChatUserId && !host.thinking && <E2Btn small quiet onClick={() => host.sendCommand(undefined, { retryId: m.id })}>Try again</E2Btn>}</div>;
  const state = { streaming: "Writing…", stopped: "Stopped, not saved", truncated: "Cut off at the length limit", error: "Did not finish" }[m.status];
  return <article className="e2-answer" data-message-id={m.id} data-role="assistant" data-status={m.status} data-local={Boolean(m.local)} data-last={last}>
    {m.content ? <ChatText text={m.content} /> : <p className="e2-wait" role="status"><i /><i /><i /><span className="e2-sr">Ember is thinking</span></p>}
    {m.actions?.length > 0 && <ul className="e2-did">{m.actions.map((a) => <li key={a}><E2Icon n="check" size={16} />{a}</li>)}</ul>}
    {m.sources?.length > 0 && <div className="e2-sources"><h3>{m.sourceLabel || "Sources"}</h3><ol>{m.sources.map(({ url, title }) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{title}<small>{new URL(url).hostname.replace(/^www\./, "")}</small></a></li>)}</ol></div>}
    <footer>{state && <span>{state}</span>}{m.status === "complete" && <><E2Btn small quiet icon={host.copiedChatId === m.id ? "check" : "copy"} onClick={() => host.copyChat(m)}>{host.copiedChatId === m.id ? "Copied" : "Copy"}</E2Btn>
      {!m.local && <E2Btn small quiet icon="plus" onClick={() => e2Do.note(m.content)}>Keep as a note</E2Btn>}</>}
      {m.model && <span className="e2-by">{modelName(m.model)}</span>}{m.local && <span className="e2-by">Answered on this device</span>}</footer>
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
const E2_TRY = ["What’s on my calendar tomorrow?", "Which emails need an answer from me?", "What should I work on next?", "Write a bell ringer on the Bill of Rights", "Compare three 10 inch electric ice augers"];
function E2Ask({ host }) {
  const s = useE2(e2Settings), [past, setPast] = useState(false), [deep, setDeep] = useState(false), box = useRef(null), end = useRef(null), pinned = useRef(true);
  const size = e2Clamp(s.textSize ?? 1, 0, 3), msgs = host.chatMsgs, tail = msgs.at(-1);
  useEffect(() => {
    const seen = () => { pinned.current = document.documentElement.scrollHeight - scrollY - innerHeight < 160; };
    window.addEventListener("scroll", seen, { passive: true }); return () => window.removeEventListener("scroll", seen);
  }, []);
  // A new question goes to the top of the reading area; the reply then grows under it.
  useEffect(() => { if (msgs.length) end.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);
  useEffect(() => { if (pinned.current && host.thinking) end.current?.scrollIntoView({ block: "end" }); }, [tail?.content]);
  const send = () => { const q = host.command.trim(); if (!q || host.thinking || !host.chatReady) return; pinned.current = true; host.sendCommand(undefined, deep ? { deep: true } : undefined); setDeep(false); };
  return <div className="e2-askroom" data-size={size}>
    <div className="e2-ask-bar"><h2 className="e2-sr">Ask Ember</h2><E2Btn small quiet icon="more" onClick={() => setPast(true)}>Past chats</E2Btn>{msgs.length > 0 && <E2Btn small quiet icon="plus" disabled={host.thinking} onClick={host.newChat}>New chat</E2Btn>}
      <span className="e2-size" role="group" aria-label="Reading size"><E2Btn small quiet label="Smaller text" disabled={size <= 0} onClick={() => e2Settings.set((x) => ({ ...x, textSize: size - 1 }))}>A</E2Btn><E2Btn small quiet label="Larger text" className="bigger" disabled={size >= 3} onClick={() => e2Settings.set((x) => ({ ...x, textSize: size + 1 }))}>A</E2Btn></span></div>
    <div className="e2-thread" role="region" aria-label="Conversation" aria-busy={host.thinking}>
      {!msgs.length && <div className="e2-try"><p>Ask out loud or type. Ember can read your calendar, email, calls and Drive, and search the web.</p>{E2_TRY.map((q) => <button key={q} type="button" className="e2-chip" disabled={!host.chatReady} onClick={() => host.sendCommand(q)}>{q}</button>)}</div>}
      {msgs.map((m, i) => <E2Message key={m.id} m={m} host={host} last={i === msgs.length - 1} />)}
      {host.chatConnectors && <p className="e2-fine" role="status">{host.chatConnectors}</p>}
      {host.chatError && <p className="e2-alert" role="alert">{host.chatError}</p>}
      {host.chatFeedback && <p className="e2-fine" role="status">{host.chatFeedback}</p>}
      <span ref={end} className="e2-end" />
    </div>
    <span className="e2-sr" role="status">{host.thinking ? "Ember is replying." : tail?.status === "complete" && tail.role === "assistant" ? "Reply complete." : ""}</span>
    <form className="e2-composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
      <textarea ref={box} className="e2-in" rows={Math.min(6, Math.max(1, host.command.split("\n").length, Math.ceil(host.command.length / 60)))} value={host.command} aria-label="Ask Ember" placeholder={deep ? "What should Ember dig into?" : "Ask Ember anything"} enterKeyHint="send"
        onFocus={() => { if (host.voice.conversation) host.voice.stop("Switched to typed chat."); }} onChange={(e) => host.setCommand(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) { e.preventDefault(); if (!e.repeat) send(); } if (e.key === "Escape" && host.thinking) { e.preventDefault(); host.stopChat(); } }} />
      <button type="button" className="e2-chip e2-deep" aria-pressed={deep} onClick={() => { setDeep(!deep); box.current?.focus(); }}><E2Icon n="search" size={16} />Deep search</button>
      {host.thinking ? <E2Btn go icon="stop" onClick={host.stopChat}>Stop</E2Btn> : <E2Btn go type="submit" disabled={!host.chatReady || !host.command.trim()} onClick={(e) => { e.preventDefault(); send(); }}>Ask</E2Btn>}
    </form>
    <p className="e2-fine e2-under">{deep ? "Deep search reads up to 5 pages and takes longer. It uses your picked model at High." : "Ember can read your accounts but never sends or changes anything in them."}</p>
    {past && <E2Past host={host} onClose={() => setPast(false)} />}
  </div>;
}
