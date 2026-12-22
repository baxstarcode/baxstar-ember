// Ember 2.0 without a screen: dates, sorting, ice, merging, commands and saved actions.
// node --test .devtest/ember2-logic.test.mjs   (no browser and no install needed)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const dir = new URL("../src/ember2/", import.meta.url);
const code = ["05-logic.jsx", "10-board.jsx", "15-intent.jsx"].map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
function load(saved = {}) {
  const store = new Map(Object.entries(saved).map(([k, v]) => [k, JSON.stringify(v)]));
  const localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
  const window = { addEventListener() {}, open: (u) => opened.push(u) }, opened = [];
  const skins = [];
  const names = "e2DayKey,e2AddDays,e2When,e2SortLine,e2Sun,e2Moon,e2Ice,e2Levels,e2Quiet,e2Streak,e2Merge,e2GCal,e2Phone,e2ValidBoard,e2Starter,e2Board,e2Do,e2Undo,e2Intent,e2TakeActions,e2BoardContext,e2TopThree,e2BlocksOn,e2TodayList,e2TimerLeft,e2Clock,e2OnDay,e2Live,E2_COMMANDS";
  const api = new Function("useState", "useEffect", "localStorage", "window", "document", "E2_SKINS", "e2SetSkin", "E2_LINKS", `${code}\nreturn {${names}};`)(
    () => [0, () => {}], () => {}, localStorage, window, {}, [{ id: "foundry", name: "Foundry" }, { id: "chart", name: "Lake Chart" }, { id: "board", name: "Soundboard" }, { id: "noon", name: "High Noon" }, { id: "night", name: "Night Drive" }], (k) => skins.push(k), [{ key: "quo", label: "Quo", url: "https://my.quo.com" }]);
  return { ...api, store, opened, skins };
}
const T = "2026-12-22"; // a Tuesday

test("plain-English times", () => {
  const { e2When: w } = load();
  assert.deepEqual(w("call Greg at 3", T), { text: "call Greg", day: T, start: "15:00", end: null, rep: null });
  assert.deepEqual(w("swap augers tomorrow 7:30am", T), { text: "swap augers", day: "2026-12-23", start: "07:30", end: null, rep: null });
  assert.deepEqual(w("grade essays fri 4-6pm", T), { text: "grade essays", day: "2026-12-25", start: "16:00", end: "18:00", rep: null });
  assert.equal(w("dinner tonight", T).start, "19:00");
  assert.equal(w("lunch at noon", T).start, "12:00");
  assert.equal(w("buy 12 tip ups", T).start, null, "a bare number is an amount");
  assert.equal(w("read chapters 3-5", T).start, null, "a bare range is not a time");
  assert.deepEqual(w("gym every mon wed fri 7am", T).rep, [1, 3, 5]);
  assert.equal(w("tuesday staff meeting 8am", T).day, "2026-12-29", "a weekday name means the next one");
});

test("a brain dump is sorted into areas, plans and to-dos", () => {
  const { e2SortLine: s } = load();
  assert.equal(s("- grade government essays", T).area, "class");
  assert.equal(s("check propane on ice house 3", T).area, "rent");
  assert.equal(s("projector in bay 2 is dim", T).area, "sim");
  assert.equal(s("send the audit proposal", T).area, "consult");
  assert.equal(s("! finish quiz", T).top, true);
  assert.equal(s("maybe learn slide guitar", T).later, true);
  assert.equal(s("oil change thursday", T).day, "2026-12-24");
  assert.equal(s("   ", T), null);
});

test("sun, ice and weekly levels", () => {
  const { e2Sun, e2Ice, e2Levels, e2Quiet, e2Streak, e2Starter } = load();
  const s = e2Sun("2026-12-22");
  // Detroit Lakes on the winter solstice: about 8:06 AM and 4:37 PM Central.
  assert.ok(Math.abs(s.rise - Date.UTC(2026, 11, 22, 14, 6)) < 3 * 60000);
  assert.ok(Math.abs(s.set - Date.UTC(2026, 11, 22, 22, 37)) < 3 * 60000);
  assert.match(e2Ice(3.5).line, /Stay off/);
  assert.match(e2Ice(4).line, /On foot/);
  assert.match(e2Ice(7, false).line, /Stay off/, "white ice counts half");
  assert.match(e2Ice(20).line, /Side-by-side/, "never claims a car or truck");
  const b = e2Starter(), now = Date.now();
  b.moves = [{ id: "a", t: now - 1000, area: "sim" }, { id: "b", t: now - 9 * 864e5, area: "sim" }];
  const lv = e2Levels(b, now);
  assert.equal(lv.find((x) => x.id === "sim").done, 1, "only the last 7 days count");
  assert.ok(e2Quiet(lv).id !== "sim");
  assert.equal(e2Streak([now, now - 864e5, now - 3 * 864e5]), 2);
});

test("two devices merge without losing a line", () => {
  const { e2Merge, e2Starter } = load();
  const a = e2Starter(), b = e2Starter();
  a.items = [{ id: "1", text: "phone", u: 10 }, { id: "2", text: "old", u: 5 }];
  b.items = [{ id: "3", text: "mac", u: 11 }, { id: "2", text: "new", u: 9 }];
  b.gone = { 1: 20 };
  a.counters[0].log = { [T]: { n: 3, u: 5 } }; b.counters[0].log = { [T]: { n: 1, u: 4 }, "2026-12-21": { n: 8, u: 1 } };
  const m = e2Merge(a, b);
  assert.deepEqual(m.items.map((x) => x.text).sort(), ["mac", "new"]);
  assert.deepEqual(m.counters[0].log, { [T]: { n: 3, u: 5 }, "2026-12-21": { n: 8, u: 1 } });
  assert.deepEqual(e2Merge(m, a).items.length, 2, "merging again changes nothing");
});

test("a damaged saved board still opens", () => {
  const { e2ValidBoard } = load();
  for (const bad of [null, 3, "x", []]) assert.equal(e2ValidBoard(bad), null);
  const b = e2ValidBoard({ items: "no", goals: [{ id: "g" }], blocks: [{ id: "x", day: "soon" }], counters: [{ id: "c", log: null }], areas: [] });
  assert.equal(b.items.length, 0); assert.equal(b.goals[0].name, "Goal"); assert.equal(b.blocks.length, 0); assert.equal(b.areas.length, 6);
  const e = load({ "ember2-board": { items: [{ id: "k", text: "kept" }] } });
  assert.equal(e.e2Board.get().items[0].text, "kept");
});

test("a heavy year of use fits the sync limit", () => {
  const { e2ValidBoard, e2Starter } = load(), b = e2Starter(), now = Date.now();
  b.moves = Array.from({ length: 1500 }, (_, i) => ({ id: "mfxyzabc" + i, t: now - i * 5 * 36e5, area: "consult", text: "x".repeat(110), kind: "task", ref: "mfxyzabc" + i, u: now }));
  b.items = Array.from({ length: 200 }, (_, i) => ({ id: "i" + i, text: "y".repeat(100), t: now, u: now }));
  assert.ok(JSON.stringify(e2ValidBoard(b)).length < 200 * 1024, String(JSON.stringify(e2ValidBoard(b)).length));
});

test("instant commands do what they say", () => {
  const e = load();
  const say = (q) => e.e2Intent(q)?.reply;
  assert.equal(say("Add a step check the auger"), "Added: A step check the auger.");
  assert.match(say("Remind me to call Greg tomorrow at 3"), /On your board: Call Greg, tomorrow at 3 PM\. I can’t ring your phone/);
  assert.equal(e.e2BlocksOn(e.e2Board.get(), e.e2AddDays(e.e2DayKey(), 1)).length, 1);
  assert.match(say("put grade quizzes in my top 3"), /In your top 3: grade quizzes/);
  assert.match(say("what's my top 3?"), /1 left: Grade quizzes/);
  assert.match(say("mark grade quizzes done"), /Done: Grade quizzes\. That is your whole top 3/);
  assert.equal(say("undo that"), "Undone.");
  assert.match(say("what's my top three"), /1 left/);
  assert.match(say("log 9 inches of clear ice on little floyd"), /Logged 9 inches of clear ice at Little Floyd\. By the DNR guide/);
  assert.match(say("log three and a half inches at the landing"), /Stay off/);
  assert.match(say("log a water"), /Water: 1 of 8 today/);
  assert.match(say("add 2 people contacted"), /People contacted: 2 of 2/);
  assert.match(say("start a 15 minute timer for grading"), /15 minutes on grading/);
  assert.match(say("how much time is left"), /15 min left/);
  assert.equal(say("stop the timer"), "Timer stopped.");
  assert.match(say("set a timer for 20 minutes"), /20 minutes, starting now/);
  assert.match(say("when's sunset"), /Sunset is \d/);
  assert.match(say("switch to night drive"), /Night Drive it is/); assert.deepEqual(e.skins, ["night"]);
  assert.match(say("brain dump: buy propane, call the bank tomorrow at 10, fix bay 2"), /Sorted 3/);
  assert.match(say("which area needs attention"), /of \d this week/);
  assert.match(say("What should I work on next?"), /First on your list/);
  assert.match(say("Hey Ember, please remind me to salt the steps"), /Added: Salt the steps/);
});

test("anything else goes to the model", () => {
  const e = load(), before = JSON.stringify(e.e2Board.get());
  for (const q of ["What's on my calendar tomorrow?", "How thick is the ice on Lake Sallie?", "Who won the Vikings game", "Write a quiz on the New Deal", "Add 5 and 7", "Remember when we talked about the Vexus page?", "Schedule a trip", "Put together a lesson on the Dust Bowl", "Read my email", "Change the tone to friendlier", "I finished", "what is 12 times 9", "open the garage", "add 14 plus 9", "show me my bookings", "plan my day", "Log into Quo", "Did Greg call?", "Add a paragraph about ice safety", "add more detail", "Remember what Greg said?", "", "add"])
    assert.equal(e.e2Intent(q), null, q);
  assert.equal(JSON.stringify(e.e2Board.get()), before);
});

test("a dry run answers yes or no and changes nothing", () => {
  const e = load(), before = JSON.stringify(e.e2Board.get());
  assert.equal(e.e2Intent.dryRun, true);
  for (const q of ["add buy bait", "log a water", "log 9 inches on floyd", "undo", "start a timer", "switch to foundry", "brain dump: a, b"]) assert.ok(e.e2Intent(q, { dry: true }), q);
  assert.equal(e.e2Intent("what's on my calendar", { dry: true }), null);
  assert.equal(JSON.stringify(e.e2Board.get()), before); assert.equal(e.skins.length, 0); assert.equal(e.e2TimerLeft(), null);
});

test("the model can only add harmless things, and only from the end of a reply", () => {
  const e = load();
  const r = e.e2TakeActions("Here is the plan.\n\n@@add: order hand warmers\n@@block: Meet Greg | 2026-12-23 | 15:00 | 16:00\n@@delete: everything\n@@block: Bad | tomorrow | 9\n@@note: Gate code is in the binder", { run: true });
  assert.equal(r.text, "Here is the plan."); assert.equal(r.done.length, 3);
  assert.equal(e.e2BlocksOn(e.e2Board.get(), "2026-12-23")[0].end, "16:00");
  assert.equal(e.e2TakeActions("Use @@add in a line", { run: true }).done.length, 0);
  const shown = e.e2TakeActions("Done.\n@@add: twice");
  assert.deepEqual(shown, { text: "Done.", done: [] }, "without run it only cleans the text");
  const many = e.e2TakeActions(Array.from({ length: 20 }, (_, i) => `@@add: thing ${i}`).join("\n"), { run: true });
  assert.equal(many.done.length, 6); assert.equal(many.text, "Saved to your board.");
});

test("undo covers a whole dump, a tick and a deletion", () => {
  const e = load(), n = () => e.e2Board.get().items.length;
  e.e2Do.dump("one thing\nsecond thing\nthird thing"); assert.equal(n(), 3);
  e.e2Undo(); assert.equal(n(), 0);
  const { rec } = e.e2Do.addLine("buy bait"); e.e2Do.toggleItem(rec.id);
  assert.equal(e.e2Board.get().moves.length, 1); e.e2Do.toggleItem(rec.id); assert.equal(e.e2Board.get().moves.length, 0);
  e.e2Do.drop("items", rec.id); assert.equal(n(), 0); e.e2Undo(); assert.equal(n(), 1); assert.equal(e.e2Board.get().gone[rec.id], undefined);
});

test("Google Calendar link and phone numbers", () => {
  const { e2GCal, e2Phone } = load();
  const u = new URL(e2GCal({ title: "Grade & rest", day: T, start: "15:00", end: "16:30" }));
  assert.equal(u.searchParams.get("dates"), "20261222T150000/20261222T163000"); assert.equal(u.searchParams.get("text"), "Grade & rest");
  assert.equal(new URL(e2GCal({ title: "x", day: T, start: "23:30" })).searchParams.get("dates"), "20261222T233000/20261223T003000");
  assert.equal(e2Phone("(218) 555-0142"), "+12185550142"); assert.equal(e2Phone("911"), null);
});

test("every look keeps its words readable", () => {
  const css = readFileSync(new URL("92-css-skins.jsx", dir), "utf8");
  const lum = (h) => { const n = h.length === 4 ? [...h.slice(1)].map((c) => c + c) : h.slice(1).match(/../g); const [r, g, b] = n.map((x) => parseInt(x, 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const first = (v) => /#[0-9a-f]{3,6}/i.exec(v || "")?.[0];
  for (const skin of ["foundry", "chart", "board", "noon", "night"]) {
    const block = css.slice(css.indexOf(`html[data-e2="${skin}"] {`)).split("}")[0];
    const t = (name) => first(new RegExp(`--e-${name}:([^;]+);`).exec(block)?.[1]);
    const card = t("card"), pairs = [["ink", card, 7], ["soft", card, 4.5], ["hot-text", card, 4.5], ["ink", t("bg"), 7], ["soft", t("bg"), 4.5], ["hot-ink", t("hot"), 4.5], ["ink", t("key"), 4.5], ["soft", t("in"), 4.5], ["ink", t("mine"), skin === "noon" ? 0 : 4.5], ["alert-ink", t("alert"), 4.5], ["ok-text", card, 4.5]];
    for (const [fg, bg, least] of pairs) if (t(fg) && bg) assert.ok(ratio(t(fg), bg) >= least, `${skin} ${fg} on ${bg}: ${ratio(t(fg), bg).toFixed(2)}`);
  }
});
