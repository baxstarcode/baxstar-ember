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
    v: 1, gone: {}, lines: {}, items: [], blocks: [], ice: [], moves: [], notes: [], wall: [],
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
  out.goals = out.goals.map((g) => ({ ...g, name: String(g.name || "Goal"), next: String(g.next || ""), why: String(g.why || ""), steps: (Array.isArray(g.steps) ? g.steps : []).filter((x) => Number.isFinite(x?.t)).map((x) => (typeof x.text === "string" ? x : { ...x, text: "" })) }));
  out.counters = out.counters.map((c) => ({ ...c, name: String(c.name || "Count"), log: Object.fromEntries(Object.entries(c.log && typeof c.log === "object" ? c.log : {}).filter(([, v]) => Number.isFinite(v?.n))), target: e2Clamp(c.target, 0, 9999), step: e2Clamp(c.step, 1, 999) }));
  out.items = out.items.map((x) => ({ ...x, text: String(x.text || "") })).filter((x) => x.text);
  const list = (v) => (Array.isArray(v) ? v : undefined), clock = (v) => (/^\d\d:\d\d$/.test(v || "") ? v : null), dayish = (v) => /^\d{4}-\d\d-\d\d$/.test(v || "");
  out.items = out.items.map((x) => (x.day == null || dayish(x.day) ? x : { ...x, day: null }));
  out.blocks = out.blocks.map((x) => ({ ...x, title: String(x.title || ""), start: clock(x.start), end: clock(x.end), rep: list(x.rep)?.length ? x.rep : undefined, doneOn: list(x.doneOn), skip: list(x.skip) })).filter((x) => x.title && dayish(x.day));
  out.ice = out.ice.filter((x) => Number.isFinite(x.inches) && Number.isFinite(x.t)).map((x) => ({ ...x, lake: String(x.lake || "Unnamed spot") }));
  out.notes = out.notes.map((x) => ({ ...x, text: String(x.text || ""), t: Number.isFinite(x.t) ? x.t : 0 })).filter((x) => x.text);
  out.wall = out.wall.map((x) => ({ ...x, ...Object.fromEntries(["title", "line", "from", "when", "note"].map((k) => [k, String(x[k] || "").slice(0, 200)])), pic: e2PicOk(x.pic) ? x.pic : "", fill: Boolean(e2PicOk(x.pic) && x.fill), look: ["paper", "brass"].includes(x.look) ? x.look : "" })).filter((x) => x.title);
  out.lines = Object.fromEntries(Object.entries(out.lines).filter(([, v]) => typeof v?.text === "string"));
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
  e2Past.push({ before, after: next }); if (e2Past.length > 25) e2Past.shift();
  e2Board.set(next);
  e2SyncSoon();
  if (!e2Board.saved()) e2Say("This browser would not save that. Storage may be full or blocked.", false);
  else if (say) e2Say(say);
}
/* Takes back one change and nothing else. Lines that came from the other device or
   another tab since then stay as they are. Fresh stamps make the undo win there too. */
function e2Undo() {
  const past = e2Past.pop();
  if (!past) return false;
  const { before, after } = past, u = Date.now(), now = e2Board.get(), next = { ...now, gone: { ...now.gone }, lines: { ...now.lines } };
  for (const k of E2_LISTS) {
    const was = new Map(before[k].map((r) => [r.id, r])), then = new Map(after[k].map((r) => [r.id, r])), rows = [];
    for (const r of now[k]) {
      const w = was.get(r.id), t = then.get(r.id);
      if (t && !w) { next.gone[r.id] = u; continue; }           // this change added it
      if (!t || t === w) { rows.push(r); continue; }            // this change never touched it
      const back = { ...r, u };
      for (const f of new Set([...Object.keys(w), ...Object.keys(t)])) if (f !== "u" && w[f] !== t[f]) back[f] = w[f];
      if (k === "counters") { back.log = { ...r.log }; for (const d of Object.keys(t.log)) if (t.log[d] !== w.log[d]) back.log[d] = { n: Math.max(0, (r.log[d]?.n || 0) - (t.log[d].n - (w.log[d]?.n || 0))), u }; }
      if (k === "goals") {
        const added = t.steps.filter((x) => !w.steps.includes(x)).map((x) => x.t);
        for (const x of added) next.gone[`${r.id}:${x}`] = u;
        back.steps = r.steps.filter((x) => !added.includes(x.t));
      }
      rows.push(back);
    }
    const here = new Set(now[k].map((r) => r.id));
    before[k].forEach((r, i) => { if (!then.has(r.id) && !here.has(r.id)) { rows.splice(Math.min(i, rows.length), 0, { ...r, u }); delete next.gone[r.id]; } });
    next[k] = rows;
  }
  for (const d of new Set([...Object.keys(before.lines), ...Object.keys(after.lines)])) if (before.lines[d] !== after.lines[d]) next.lines[d] = { text: before.lines[d]?.text || "", u };
  e2Board.set(next); e2SyncSoon();
  e2Say("Undone.", false);
  return true;
}
const e2Stamp = (r) => ({ ...r, u: Date.now() });
const e2Put = (b, list, rec) => ({ ...b, [list]: b[list].some((r) => r.id === rec.id) ? b[list].map((r) => (r.id === rec.id ? e2Stamp({ ...r, ...rec }) : r)) : [...b[list], e2Stamp(rec)] });
const e2Drop = (b, list, id) => ({ ...b, [list]: b[list].filter((r) => r.id !== id), gone: { ...b.gone, [id]: Date.now() } });
const e2Move = (b, area, text, kind, ref) => ({ ...b, moves: [...b.moves, e2Stamp({ id: e2Uid(), t: Date.now(), area: area || null, text: e2Clip(text, 120), kind, ref })].slice(-1500) });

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
    const before = e2Board.get(), kept = e2Past.slice(), made = lines.map((l) => e2Do.addLine(l, { say: false })).filter(Boolean);
    // One dump is one undo. If the browser won't save it, it is taken back whole, so his words stay in the box.
    e2Past.splice(0, e2Past.length, ...kept);
    if (made.length && !e2Board.saved()) { e2Board.set(before); return []; }
    if (!made.length) return [];
    e2Past.push({ before, after: e2Board.get() });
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
    if (!x.top && e2TopThree(b0).filter((i) => !i.done).length >= 3) { e2Say("Top 3 is full. Finish or swap one first.", false); return false; }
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
  hang(piece) { const x = Object.fromEntries(["title", "line", "from", "when", "note"].map((k) => [k, e2Clip(piece[k], k === "note" ? 200 : 90)])); Object.assign(x, { pic: e2PicOk(piece.pic) ? piece.pic : "", fill: Boolean(e2PicOk(piece.pic) && piece.fill), look: piece.look || "" }); if (x.title) e2Change((b) => e2Put(b, "wall", { id: piece.id || e2Uid(), ...x }), piece.id ? "Changed on your wall." : "It’s on your wall."); return Boolean(x.title); },
  note(text) { const t = e2Clip(text, 2000); if (t) e2Change((b) => e2Put(b, "notes", { id: e2Uid(), text: t, t: Date.now() }), "Note saved."); },
};
// Un-ticking takes its move back out of the week's count.
function e2Unmove(b, ref) {
  const m = [...b.moves].reverse().find((x) => x.ref === ref);
  return m ? { moves: b.moves.filter((x) => x !== m), gone: { ...b.gone, [m.id]: Date.now() } } : {};
}

/* ---------- what today looks like ---------- */
// Three at most: the open ones first, then what he finished today. Two devices can bring
// more than three together; the rest show under "Also today", so none is ever out of sight.
const e2TopThree = (b, today = e2DayKey()) => {
  const all = b.items.filter((x) => x.top && (!x.done || e2DayKey(x.done) === today)), open = all.filter((x) => !x.done).slice(0, 3), done = all.filter((x) => x.done);
  const show = new Set([...open, ...done.slice(Math.max(0, done.length - (3 - open.length)))]);
  return all.filter((x) => show.has(x));
};
const e2TodayList = (b, today = e2DayKey()) => {
  const top = e2TopThree(b, today);
  return b.items.filter((x) => !top.includes(x) && (x.top || (x.day && x.day <= today)) && (!x.done || e2DayKey(x.done) === today));
};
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
const e2Sync = { state: "off", at: 0, note: "", rev: 0, busy: false, dirty: false, timer: 0, subs: new Set() };
function e2SyncPatch(p) { Object.assign(e2Sync, p); e2Sync.subs.forEach((f) => f()); }
const e2SyncOn = () => e2Settings.get().sync === true;
function e2SyncSoon(ms = 4000) { if (!e2SyncOn()) return; e2Sync.dirty = true; clearTimeout(e2Sync.timer); e2Sync.timer = setTimeout(e2SyncNow, ms); }
async function e2SyncCall(body) {
  const res = await fetch(E2_BOARD_ENDPOINT, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(12000) });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}
const E2_SYNC_STOPS = {
  401: "Matching needs your Ember sign-in. Open Ember again and sign in. Your board is safe on this device.",
  413: "This board is too big to match. Remove some old notes, and it will match again. Everything is safe on this device.",
  503: "Sync storage isn’t set up yet. Your board is safe on this device.",
};
async function e2SyncNow() {
  if (!e2SyncOn() || e2Sync.busy) return;   // a change made meanwhile left dirty set, so the end of this run starts the next
  clearTimeout(e2Sync.timer);
  e2SyncPatch({ busy: true, dirty: false, state: "working" });
  let again = 0;
  try {
    let got = await e2SyncCall({ op: "get" });
    const stop = (r) => { if (!E2_SYNC_STOPS[r.status]) return false; e2SyncPatch({ state: "unavailable", note: E2_SYNC_STOPS[r.status] }); return true; };
    if (stop(got)) return;
    if (got.status !== 200) throw new Error("get " + got.status);
    let rev = got.data.rev, theirs = got.data.board && e2ValidBoard(got.data.board), done = false;
    for (let tries = 0; tries < 4 && !done; tries++) {
      const mine = e2Board.get(), merged = theirs ? e2Merge(mine, theirs) : mine;
      if (theirs && JSON.stringify(merged) !== JSON.stringify(mine)) e2Board.set(merged);
      if (theirs && JSON.stringify(merged) === JSON.stringify(theirs)) { done = true; break; }
      const put = await e2SyncCall({ op: "put", rev, board: merged });
      if (stop(put)) return;
      if (put.status === 200) { rev = put.data.rev; done = true; break; }
      if (put.status !== 409) throw new Error("put " + put.status);
      rev = put.data.rev; theirs = put.data.board && e2ValidBoard(put.data.board);
    }
    if (!done) throw new Error("both devices were saving");
    e2SyncPatch({ state: "on", at: Date.now(), note: "", rev });
    if (e2Sync.dirty) again = 1500;
  } catch {
    e2SyncPatch({ state: "waiting", note: "Could not reach sync just now. Changes are saved here and will go up when it answers." });
    again = 60000;
  } finally {
    e2SyncPatch({ busy: false });
    if (again) e2SyncSoon(again);
  }
}
function useE2Sync() {
  const [, bump] = useState(0);
  useEffect(() => { const f = () => bump((n) => n + 1); e2Sync.subs.add(f); return () => { e2Sync.subs.delete(f); }; }, []);
  useEffect(() => {
    if (e2SyncOn()) e2SyncNow();
    const back = () => { if (document.visibilityState === "visible" && e2SyncOn() && (e2Sync.dirty || Date.now() - e2Sync.at > 20000)) e2SyncNow(); };
    const net = () => { if (e2SyncOn()) e2SyncNow(); };
    document.addEventListener("visibilitychange", back); window.addEventListener("online", net);
    return () => { document.removeEventListener("visibilitychange", back); window.removeEventListener("online", net); };
  }, []);
  return e2Sync;
}
