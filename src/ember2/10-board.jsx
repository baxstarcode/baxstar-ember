/* ============================================================
   EMBER 2.0 — BOARD
   Brady's own lists, goals, plans and counts. Saved in this browser
   (localStorage "ember2-board"). With Sync on, one copy also sits in
   his private Cloudflare storage behind the Ember sign-in, so the
   phone and the Mac show the same board.
   ============================================================ */

const E2_BOARD_KEY = "ember2-board", E2_SETTINGS_KEY = "ember2-settings", E2_SYNC_KEY = "ember2-sync", E2_TIMER_KEY = "ember2-timer";
const E2_BOARD_ENDPOINT = "/api/board";

/* Starter content. Everything here is an example: goals carry sample:true and the
   screen says so until he edits or keeps one. No personal facts belong in this file;
   the repository is public. */
function e2Starter() {
  const want = { class: 3, guide: 2, rent: 3, sim: 2, consult: 4, home: 3 };
  return {
    v: 1, gone: {}, lines: {}, items: [], blocks: [], ice: [], moves: [], notes: [],
    areas: E2_AREAS.map((a, i) => ({ id: a.id, name: a.name, want: want[a.id], order: i, u: 1 })),
    goals: [
      { id: "sample-consult", name: "Build steady consulting work", why: "One small move a day beats one big push a month.", area: "consult", next: "Message one person who already knows your work", steps: [], sample: true, u: 1 },
      { id: "sample-one", name: "Finish one project before starting the next", why: "Pick the one that is closest to done.", area: "home", next: "Write down the one project for this week", steps: [], sample: true, u: 1 },
    ],
    counters: [
      { id: "water", name: "Water", unit: "glasses", target: 8, step: 1, log: {}, order: 0, u: 1 },
      { id: "reach", name: "People contacted", unit: "today", target: 2, step: 1, log: {}, order: 1, u: 1 },
      { id: "move", name: "Movement", unit: "min", target: 30, step: 10, log: {}, order: 2, u: 1 },
    ],
  };
}
function e2ValidBoard(b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  const s = e2Starter(), out = { ...s, ...b, v: 1 };
  for (const k of E2_LISTS) out[k] = Array.isArray(b[k]) ? b[k].filter((r) => r && typeof r === "object" && typeof r.id === "string") : s[k];
  for (const k of ["gone", "lines"]) out[k] = b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) ? b[k] : {};
  if (!out.areas.length) out.areas = s.areas;
  out.areas = out.areas.map((a) => ({ ...a, name: String(a.name || a.id), want: e2Clamp(a.want, 0, 14) }));
  out.goals = out.goals.map((g) => ({ ...g, name: String(g.name || "Goal"), next: String(g.next || ""), steps: Array.isArray(g.steps) ? g.steps : [] }));
  out.counters = out.counters.map((c) => ({ ...c, name: String(c.name || "Count"), log: c.log && typeof c.log === "object" ? c.log : {}, target: e2Clamp(c.target, 0, 9999), step: e2Clamp(c.step, 1, 999) }));
  out.items = out.items.map((x) => ({ ...x, text: String(x.text || "") })).filter((x) => x.text);
  out.blocks = out.blocks.map((x) => ({ ...x, title: String(x.title || "") })).filter((x) => x.title && /^\d{4}-\d\d-\d\d$/.test(x.day));
  // Old moves keep only their day and area (the year lights need no more), and old
  // delete marks go, so a full year still fits the sync limit.
  const old = Date.now() - 45 * 86400000;
  out.moves = out.moves.filter((m) => Number.isFinite(m.t)).map((m) => (m.t < old && m.text ? { id: m.id, t: m.t, area: m.area, u: m.u } : m));
  for (const x of out.items) if (x.done && x.done < old) out.gone[x.id] = Date.now();
  out.items = out.items.filter((x) => !(x.done && x.done < old));
  out.gone = Object.fromEntries(Object.entries(out.gone).filter(([, t]) => t > Date.now() - 120 * 86400000));
  return out;
}

/* ---------- a tiny store React can watch ---------- */
const e2Read = (key, fallback) => { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; } };
const e2Write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
function e2Store(key, initial, clean = (x) => x) {
  let value = clean(e2Read(key, null)) || initial(), saved = true;
  const subs = new Set(), tell = () => subs.forEach((f) => f());
  // Another tab changed it: show that copy (boards merge, so neither tab loses a line).
  try { window.addEventListener("storage", (e) => { if (e.key !== key || !e.newValue) return; try { const v = clean(JSON.parse(e.newValue)); if (v) { value = key === E2_BOARD_KEY ? e2Merge(v, value) : v; tell(); } } catch {} }); } catch {}
  return {
    get: () => value, saved: () => saved, sub: (f) => { subs.add(f); return () => subs.delete(f); },
    set(next) { value = typeof next === "function" ? next(value) : next; saved = e2Write(key, value); tell(); return value; },
  };
}
const e2Board = e2Store(E2_BOARD_KEY, e2Starter, (b) => b && e2ValidBoard(b));
const e2Settings = e2Store(E2_SETTINGS_KEY, () => ({}), (s) => (s && typeof s === "object" ? s : null));
const e2TimerStore = e2Store(E2_TIMER_KEY, () => ({}), (t) => (t && typeof t === "object" ? t : null));
function useE2(store) {
  const [, bump] = useState(0);
  useEffect(() => store.sub(() => bump((n) => n + 1)), [store]);
  return store.get();
}

/* ---------- changes, each one undoable ---------- */
const e2Past = [];
const e2Toast = { text: "", undo: false, at: 0, subs: new Set() };
function e2Say(text, undo = true) { e2Toast.text = text; e2Toast.undo = undo; e2Toast.at = Date.now(); e2Toast.subs.forEach((f) => f()); }
function e2Change(fn, say) {
  const before = e2Board.get();
  const next = fn(before);
  if (next === before) return;
  e2Past.push(before); if (e2Past.length > 25) e2Past.shift();
  e2Board.set(next);
  e2SyncSoon();
  if (say) e2Say(e2Board.saved() ? say : "This browser would not save that. Storage may be full.", e2Board.saved());
}
function e2Undo() {
  const prev = e2Past.pop();
  if (!prev) return false;
  // Newer stamps make the undo win over the copy already sent to the other device.
  const u = Date.now(), now = e2Board.get(), gone = { ...prev.gone };
  const stamped = { ...prev };
  for (const k of E2_LISTS) {
    const cur = new Map(now[k].map((r) => [r.id, r]));
    stamped[k] = prev[k].map((r) => (cur.get(r.id) === r ? r : { ...r, u }));
    const had = new Set(prev[k].map((r) => r.id));
    for (const r of now[k]) if (!had.has(r.id)) gone[r.id] = u;
  }
  for (const k of E2_LISTS) for (const r of stamped[k]) delete gone[r.id];
  stamped.gone = gone;
  stamped.lines = Object.fromEntries(Object.entries({ ...Object.fromEntries(Object.keys(now.lines).map((d) => [d, { text: "", u }])), ...prev.lines }).map(([d, v]) => [d, now.lines[d] === v ? v : { ...v, u }]));
  e2Board.set(stamped); e2SyncSoon();
  e2Say("Undone.", false);
  return true;
}
const e2Stamp = (r) => ({ ...r, u: Date.now() });
const e2Put = (b, list, rec) => ({ ...b, [list]: b[list].some((r) => r.id === rec.id) ? b[list].map((r) => (r.id === rec.id ? e2Stamp({ ...r, ...rec }) : r)) : [...b[list], e2Stamp(rec)] });
const e2Drop = (b, list, id) => ({ ...b, [list]: b[list].filter((r) => r.id !== id), gone: { ...b.gone, [id]: Date.now() } });
const e2Move = (b, area, text, kind, ref) => ({ ...b, moves: [...b.moves, e2Stamp({ id: e2Uid(), t: Date.now(), area: area || "home", text: e2Clip(text, 120), kind, ref })].slice(-1500) });

const e2Do = {
  addLine(line, { say = true } = {}) {
    const s = e2SortLine(line);
    if (!s) return null;
    if (s.kind === "block") {
      const rec = { id: e2Uid(), title: s.title, day: s.day, start: s.start, end: s.end, area: s.area, ...(s.rep ? { rep: s.rep } : {}) };
      e2Change((b) => e2Put(b, "blocks", rec), say && `Planned: ${s.title}, ${e2DayLabel(s.day)}${s.start ? " at " + e2Clock(s.start) : ""}.`);
      return { list: "blocks", rec };
    }
    const rec = { id: e2Uid(), text: s.text, area: s.area, day: s.later ? null : s.day, top: false, t: Date.now() };
    e2Change((b) => {
      const open = b.items.filter((x) => x.top && !x.done);
      return e2Put(b, "items", { ...rec, top: Boolean(s.top && open.length < 3) });
    }, say && `Added: ${s.text}.`);
    return { list: "items", rec };
  },
  dump(text) {
    const lines = String(text).split(/\n+/).map((x) => x.trim()).filter(Boolean).slice(0, 40);
    const before = e2Board.get(), made = lines.map((l) => e2Do.addLine(l, { say: false })).filter(Boolean);
    if (!made.length) return [];
    // One dump is one undo.
    e2Past.splice(Math.max(0, e2Past.length - made.length)); e2Past.push(before);
    e2Say(`Sorted ${made.length} ${made.length === 1 ? "thought" : "thoughts"}.`);
    return made;
  },
  setArea(list, id, area) { e2Change((b) => e2Put(b, list, { id, area })); },
  toggleItem(id) {
    const x = e2Board.get().items.find((i) => i.id === id);
    if (!x) return;
    if (x.done) e2Change((b) => ({ ...e2Put(b, "items", { id, done: null }), ...e2Unmove(b, id) }));
    else e2Change((b) => e2Move(e2Put(b, "items", { id, done: Date.now() }), x.area, x.text, "task", id), `Done: ${x.text}`);
  },
  editItem(id, text) { const t = e2Clip(text, 240); if (t) e2Change((b) => e2Put(b, "items", { id, text: t })); },
  top(id) {
    const b0 = e2Board.get(), x = b0.items.find((i) => i.id === id);
    if (!x) return false;
    if (!x.top && e2TopThree(b0).length >= 3) { e2Say("Top 3 is full. Finish or swap one first.", false); return false; }
    e2Change((b) => e2Put(b, "items", { id, top: !x.top, day: x.top ? x.day : e2DayKey() }));
    return true;
  },
  later(id) { e2Change((b) => e2Put(b, "items", { id, top: false, day: e2AddDays(e2DayKey(), 1) }), "Moved to tomorrow."); },
  someday(id) { e2Change((b) => e2Put(b, "items", { id, top: false, day: null }), "Moved to someday."); },
  today(id) { e2Change((b) => e2Put(b, "items", { id, day: e2DayKey() }), "On today’s list."); },
  drop(list, id, say = "Removed.") { e2Change((b) => e2Drop(b, list, id), say); },
  block(rec, say) { e2Change((b) => e2Put(b, "blocks", { id: rec.id || e2Uid(), ...rec }), say); },
  blockDone(id, day) {
    const x = e2Board.get().blocks.find((i) => i.id === id);
    if (!x) return;
    const was = (x.doneOn || []).includes(day), ref = `${id}:${day}`;
    e2Change((b) => {
      const n = e2Put(b, "blocks", { id, doneOn: was ? x.doneOn.filter((d) => d !== day) : [...(x.doneOn || []).slice(-90), day] });
      return was ? { ...n, ...e2Unmove(b, ref) } : e2Move(n, x.area, x.title, "plan", ref);
    }, was ? null : `Done: ${x.title}`);
  },
  step(goalId) {
    const g = e2Board.get().goals.find((x) => x.id === goalId);
    if (!g?.next) return null;
    const text = g.next, n = g.steps.length + 1;
    e2Change((b) => e2Move(e2Put(b, "goals", { id: g.id, next: "", sample: false, steps: [...g.steps, { t: Date.now(), text }].slice(-400) }), g.area, text, "step", g.id),
      E2_MARKS.includes(n) ? `${n} ${n === 1 ? "step" : "steps"} on “${g.name}”. That’s a mark.` : `Step ${n} on “${g.name}”.`);
    return n;
  },
  goal(rec, say) { e2Change((b) => e2Put(b, "goals", { ...(rec.id ? {} : { id: e2Uid(), steps: [], area: "home", next: "" }), ...rec, sample: false }), say); },
  count(id, by) {
    const day = e2DayKey();
    e2Change((b) => {
      const c = b.counters.find((x) => x.id === id);
      if (!c) return b;
      const n = Math.max(0, (c.log[day]?.n || 0) + by);
      return { ...b, counters: b.counters.map((x) => (x.id === id ? { ...x, u: Date.now(), log: { ...x.log, [day]: { n, u: Date.now() } } } : x)) };
    });
  },
  line(text, day = e2DayKey()) { e2Change((b) => ({ ...b, lines: { ...b.lines, [day]: { text: e2Clip(text, 280), u: Date.now() } } })); },
  want(id, want) { e2Change((b) => e2Put(b, "areas", { id, want: e2Clamp(Math.round(want), 0, 7) })); },
  ice(lake, inches, clear) { e2Change((b) => e2Put(b, "ice", { id: e2Uid(), lake: e2Clip(lake, 60), inches: e2Clamp(inches, 0, 60), clear, t: Date.now() }), "Reading saved."); },
  note(text) { const t = e2Clip(text, 2000); if (t) e2Change((b) => e2Put(b, "notes", { id: e2Uid(), text: t, t: Date.now() }), "Note saved."); },
};
// Un-ticking takes its move back out of the week's count.
function e2Unmove(b, ref) {
  const m = [...b.moves].reverse().find((x) => x.ref === ref);
  return m ? { moves: b.moves.filter((x) => x !== m), gone: { ...b.gone, [m.id]: Date.now() } } : {};
}

/* ---------- what today looks like ---------- */
const e2TopThree = (b, today = e2DayKey()) => b.items.filter((x) => x.top && (!x.done || e2DayKey(x.done) === today)).slice(0, 3);
const e2TodayList = (b, today = e2DayKey()) => b.items.filter((x) => !x.top && x.day && x.day <= today && (!x.done || e2DayKey(x.done) === today));
const e2Someday = (b) => b.items.filter((x) => !x.top && !x.done && (!x.day || x.day > e2DayKey()));
const e2DoneToday = (b, today = e2DayKey()) => b.moves.filter((m) => e2DayKey(m.t) === today).length;
const e2BlocksOn = (b, key) => b.blocks.filter((x) => e2OnDay(x, key)).sort((x, y) => (e2ToMin(x.start) ?? -1) - (e2ToMin(y.start) ?? -1));
const e2OpenGoals = (b) => b.goals.filter((g) => !g.archived);
// The goal to show first: the quietest area's goal, else the one left longest.
function e2PickGoal(b) {
  const quiet = e2Quiet(e2Levels(b)), last = (g) => g.steps.at(-1)?.t || 0;
  return [...e2OpenGoals(b)].sort((x, y) => (y.area === quiet?.id) - (x.area === quiet?.id) || Boolean(y.next) - Boolean(x.next) || last(x) - last(y))[0] || null;
}

/* ---------- focus timer (this device only) ---------- */
function e2StartTimer(minutes, label = "", area = null) {
  const mins = e2Clamp(minutes, 1, 180);
  e2TimerStore.set({ end: Date.now() + mins * 60000, mins, label: e2Clip(label, 80), area });
}
function e2StopTimer(log = true) {
  const t = e2TimerStore.get();
  if (!t.mins) return 0;
  const spent = Math.round((t.left != null ? t.mins * 60000 - t.left : Math.min(t.mins * 60000, t.mins * 60000 - (t.end - Date.now()))) / 60000);
  e2TimerStore.set({});
  if (log && spent >= 10) e2Change((b) => e2Move(b, t.area || e2AreaOf(t.label), `${spent} min${t.label ? ": " + t.label : " of focus"}`, "focus"), `${spent} minutes logged${t.label ? " on " + t.label : ""}.`);
  return spent;
}
const e2TimerLeft = (t = e2TimerStore.get()) => (!t.mins ? null : t.left != null ? t.left : t.end - Date.now());

/* ---------- sync between his devices (off until he turns it on) ---------- */
const e2Sync = { state: "off", at: 0, note: "", rev: 0, busy: false, timer: 0, subs: new Set() };
function e2SyncPatch(p) { Object.assign(e2Sync, p); e2Sync.subs.forEach((f) => f()); }
const e2SyncOn = () => e2Settings.get().sync === true;
function e2SyncSoon() { if (!e2SyncOn()) return; clearTimeout(e2Sync.timer); e2Sync.timer = setTimeout(e2SyncNow, 4000); }
async function e2SyncCall(body) {
  const res = await fetch(E2_BOARD_ENDPOINT, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}
async function e2SyncNow() {
  if (!e2SyncOn() || e2Sync.busy) return;
  e2SyncPatch({ busy: true, state: "working" });
  try {
    const got = await e2SyncCall({ op: "get" });
    if (got.status === 503 && got.data?.error === "not_configured") { e2SyncPatch({ state: "unavailable", note: "Sync storage isn’t set up yet. Your board is safe on this device." }); return; }
    if (got.status !== 200) throw new Error("get " + got.status);
    let rev = got.data.rev, theirs = got.data.board && e2ValidBoard(got.data.board);
    for (let tries = 0; tries < 3; tries++) {
      const mine = e2Board.get(), merged = theirs ? e2Merge(mine, theirs) : mine;
      if (theirs && JSON.stringify(merged) !== JSON.stringify(mine)) e2Board.set(merged);
      if (theirs && JSON.stringify(merged) === JSON.stringify(theirs)) break;
      const put = await e2SyncCall({ op: "put", rev, board: merged });
      if (put.status === 200) { rev = put.data.rev; break; }
      if (put.status !== 409) throw new Error("put " + put.status);
      rev = put.data.rev; theirs = put.data.board && e2ValidBoard(put.data.board);
    }
    e2SyncPatch({ state: "on", at: Date.now(), note: "", rev });
  } catch {
    e2SyncPatch({ state: "waiting", note: "Could not reach sync just now. Changes are saved here and will go up later." });
  } finally { e2SyncPatch({ busy: false }); }
}
function useE2Sync() {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump((n) => n + 1); e2Sync.subs.add(f); return () => { e2Sync.subs.delete(f); }; }, []);
  useEffect(() => {
    if (e2SyncOn()) e2SyncNow();
    const back = () => { if (document.visibilityState === "visible" && e2SyncOn() && Date.now() - e2Sync.at > 20000) e2SyncNow(); };
    document.addEventListener("visibilitychange", back); window.addEventListener("online", back);
    return () => { document.removeEventListener("visibilitychange", back); window.removeEventListener("online", back); };
  }, []);
  return e2Sync;
}
