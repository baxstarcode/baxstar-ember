// Ember 2.0 without a screen: dates, sorting, ice, merging, commands and saved actions.
// node --test .devtest/ember2-logic.test.mjs   (no browser and no install needed)
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dir, load } from "./ember2-load.mjs";
const T = "2026-12-22"; // a Tuesday

test("plain-English times", () => {
  const { e2When: w } = load();
  assert.deepEqual(w("call Greg at 3", T), { text: "call Greg", day: T, start: "15:00", end: null, rep: null });
  assert.deepEqual(w("swap augers tomorrow 7:30am", T), { text: "swap augers", day: "2026-12-23", start: "07:30", end: null, rep: null });
  assert.deepEqual(w("grade essays fri 4-6pm", T), { text: "grade essays", day: "2026-12-25", start: "16:00", end: "18:00", rep: null });
  assert.deepEqual(w("dinner tonight", T), { text: "dinner tonight", day: T, start: null, end: null, rep: null }, "no invented hour");
  assert.equal(w("lunch at noon", T).start, "12:00");
  assert.equal(w("buy 12 tip ups", T).start, null, "a bare number is an amount");
  assert.equal(w("read chapters 3-5", T).start, null, "a bare range is not a time");
  assert.deepEqual(w("gym every mon wed fri 7am", T).rep, [1, 3, 5]);
  assert.equal(w("tuesday staff meeting 8am", T).day, "2026-12-29", "a weekday name means the next one");
});

test("times and dates people really type", () => {
  const { e2SortLine: s } = load(), got = (q) => { const r = s(q, T); return [r.title || r.text, r.day, r.start || null, r.rep || null].map(String).join(" | "); };
  for (const [q, want] of [
    ["dinner tonight at 7", "Dinner | 2026-12-22 | 19:00 | null"], ["movie friday night at 8", "Movie | 2026-12-25 | 20:00 | null"],
    ["order 12 rods at 3pm", "Order 12 rods | 2026-12-22 | 15:00 | null"], ["grade Unit 4 quizzes at 2pm", "Grade Unit 4 quizzes | 2026-12-22 | 14:00 | null"],
    ["dentist January 15th at 3pm", "Dentist | 2027-01-15 | 15:00 | null"], ["slip deposit due the 15th", "Slip deposit | 2027-01-15 | null | null"],
    ["pay rent every month", "Pay rent every month | 2026-12-22 | null | null"], ["text every friend about the trip", "Text every friend about the trip | 2026-12-22 | null | null"],
    ["take 2 a day", "Take 2 a day | 2026-12-22 | null | null"], ["2.5 gallons of gas", "2.5 gallons of gas | 2026-12-22 | null | null"], ["1. first thing", "First thing | 2026-12-22 | null | null"],
    ["cut 1/4 inch plywood", "Cut 1/4 inch plywood | 2026-12-22 | null | null"], ["buy sun screen", "Buy sun screen | 2026-12-22 | null | null"], ["ice at 7 inches", "Ice at 7 inches | 2026-12-22 | null | null"],
    ["follow up in 3 days", "Follow up | 2026-12-25 | null | null"], ["bus at 7 in the morning", "Bus | 2026-12-22 | 07:00 | null"], ["order bait every monday", "Order bait | 2026-12-28 | null | 1"],
  ]) assert.equal(got(q), want, q);
  assert.equal(s("every other monday staff meeting", T).once, true, "a repeat the board can't keep says so");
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
  assert.equal(say("Add a step check the auger"), "Added: Check the auger.");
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
  assert.match(say("switch to the ice house"), /The Ice House it is/); assert.deepEqual(e.skins, ["icehouse"]);
  assert.match(say("go to the valve room"), /not built yet/); assert.deepEqual(e.skins, ["icehouse"], "a place that is not built is never switched to");
  assert.match(say("switch to the engine room"), /The Engine Room it is/); assert.match(say("go to steampunk"), /The Engine Room it is/); assert.match(say("take me to the throne room"), /The Furnace Throne it is/);
  assert.deepEqual(e.skins, ["icehouse", "engine", "engine", "throne"]); assert.equal(e.e2Intent("switch to the airship", { dry: true }), null, "the airship is held back: its name is not a place");
  assert.match(say("brain dump: buy propane, call the bank tomorrow at 10, fix bay 2"), /Sorted 3/);
  assert.match(say("which area needs attention"), /of \d this week/);
  assert.match(say("What should I work on next?"), /First on your list/);
  assert.match(say("Hey Ember, please remind me to salt the steps"), /Added: Salt the steps/);
});

test("he can change her look without knowing a name", () => {
  // Every way he might put it opens the pictures, typed or heard.
  for (const q of ["change your skin", "change the skin", "How do I change the skin?", "Do you know how to run yourself, like change your skin?", "can you change your skin", "can you change how you look? change your look", "what looks do you have", "what skins do you have?", "which looks are there",
    "show me the looks", "show me your looks", "pick a look", "I want to change your look", "where are the skins", "let me see the other looks", "Hey Ember, switch your theme", "what other looks have you got", "choose a different skin"]) {
    const e = load(), seen = []; e.e2Live.open = (id) => seen.push(id); e.e2Live.host = { setView: () => {} };
    if (/how you look\?/.test(q)) continue;
    assert.equal(e.e2Intent(q, { dry: true })?.dry ?? true, true, q); assert.deepEqual(seen, [], "asking first opens nothing: " + q);
    assert.match(e.e2Intent(q)?.reply || "", /Here are all 3/, q); assert.deepEqual(seen, ["looks"], q);
  }
  const e = load(); e.e2Live.open = () => {}; e.e2Live.host = { setView: () => {} };
  assert.equal(e.e2Intent("show me another one", { dry: true }), null, "out of nowhere, another one is not about looks");
  e.e2Intent("show me your looks");
  assert.match(e.e2Intent("show me another one").reply, /The Furnace Throne/); assert.deepEqual(e.skins, ["throne"]);
  assert.match(e.e2Intent("another one").reply, /^The /); assert.match(e.e2Intent("next look").reply, /^The /); assert.match(e.e2Intent("go back to the last one").reply, /^The /);
  // Not about her: the model answers.
  const f = load(); f.e2Live.open = () => { throw new Error("opened"); }; f.e2Live.host = { setView: () => {} };
  for (const q of ["change the look of my website", "what does the skin on a walleye look like", "how do I change the oil", "what looks good for dinner", "find me a theme for the class party", "look at my calendar", "show me my calendar", "what themes are in the Great Gatsby", "how do you skin a walleye", "pick a room for the meeting", "next"])
    assert.equal(f.e2Intent(q, { dry: true }), null, q);
});

test("the wall: boards, sides and plain words", () => {
  const e = load(); const seen = []; e.e2Live.open = (id) => seen.push(id); e.e2Live.host = { setView: () => {} };
  assert.match(e.e2Intent("show me my wall").reply, /bare/); assert.deepEqual(seen, ["wall"]);
  assert.equal(e.e2Intent("Put my boat license of Inland Waters on the wall from the Example Harbor School", { dry: true }).open, true, "he may still be adding to it"); assert.equal(e.e2Board.get().wall.length, 0);
  e.e2Intent("Put my boat license of Inland Waters on the wall from the Example Harbor School");
  const [x] = e.e2Board.get().wall; assert.deepEqual([x.title, x.line, x.from], ["Boat license", "Inland Waters", "Example Harbor School"]);
  for (const line of ["Bluegill, 11 in", "Crappie, 14 in"]) assert.ok(e.e2Do.hang({ title: "Pond Champion", from: "Example Pond Club", line, when: "Caught May 2020" }));
  assert.equal(e.e2Do.hang({ title: "  " }), false, "a piece needs a name");
  const boards = e.e2WallBoards(e.e2Board.get().wall); assert.deepEqual(boards.map((g) => [g.title, g.pieces.length, g.kind]), [["Boat license", 1, "paper"], ["Pond Champion", 2, "brass"]]);
  const [left, right] = e.e2WallSides(boards); assert.equal(left[0].title, "Pond Champion"); assert.equal(right[0].title, "Boat license");
  assert.equal(e.e2WallSides(boards.slice(0, 1))[1].length, 1, "one piece alone still hangs");
  // paper or brass: the words say, and he can say otherwise
  for (const [x, kind] of [[{ title: "Master’s Degree", line: "Example Studies" }, "paper"], [{ title: "Certification", line: "Example Leadership" }, "paper"], [{ title: "State Master Angler", line: "3 times" }, "brass"], [{ title: "Diploma", look: "brass" }, "brass"], [{ title: "Boat captain" }, "brass"]]) assert.equal(e.e2WallKind({ line: "", from: "", ...x }), kind, x.title);
  // only a small picture is kept, and never anything else under its name
  const pic = "data:image/webp;base64,AAAA"; assert.deepEqual(["javascript:alert(1)", "https://pictures.example/a.png", "data:image/svg+xml;base64,AAAA", `data:image/png;base64,${"A".repeat(44001)}`, pic].map((p) => e.e2ValidBoard({ wall: [{ id: "1", title: "T", pic: p, fill: true }] }).wall[0]).map((w) => [w.pic, w.fill]), [["", false], ["", false], ["", false], ["", false], [pic, true]]);
  // it survives a reload, damage, a merge with the other device, and an undo
  const kept = e.e2ValidBoard({ wall: [{ id: "1", title: "Good" }, { id: "2" }, null, { id: "3", title: 7, line: null }] }).wall; assert.deepEqual(kept.map((w) => [w.title, w.line]), [["Good", ""], ["7", ""]]);
  const other = load().e2Starter(); assert.equal(e.e2Merge(e.e2Board.get(), other).wall.length, 3); assert.deepEqual(e.e2ValidBoard({}).wall, []);
  e.e2Undo(); assert.equal(e.e2Board.get().wall.length, 2);
  for (const q of ["put a hole in the wall", "show my calendar"]) assert.equal(e.e2Intent(q, { dry: true })?.reply, undefined, q);
});

test("he can change her voice by its name, spoken or typed", () => {
  const e = load(), set = [], seen = []; e.e2Live.host = { setSpokenVoice: (k) => set.push(k), setView() {} }; e.e2Live.open = (w) => seen.push(w);
  for (const [q, key] of [["use Declan", "elevenlabs-declan"], ["Change your voice to Storm.", "elevenlabs-storm"], ["Ember, talk like Declan", "elevenlabs-declan"], ["switch to Maven's voice", "elevenlabs-maven"], ["Use Aria's voice please", "en-US-AriaNeural"]]) {
    assert.ok(e.e2Intent(q, { dry: true }), q); assert.equal(set.length, 0, "asking first changes nothing");
    assert.match(e.e2Intent(q).reply, /^This is /, q); assert.deepEqual(set.splice(0), [key], q);
  }
  for (const q of ["what voices do you have", "change your voice", "let me hear another voice"]) { assert.match(e.e2Intent(q)?.reply || "", /Declan, Storm, Maven and Aria/, q); assert.deepEqual(seen.splice(0), ["settings"]); }
  for (const q of ["use bait", "try harder", "switch to Dan", "give me ideas", "change the voice of my ad"]) assert.equal(e.e2Intent(q, { dry: true }), null, q);
  assert.match(e.e2Intent("switch to the ice house").reply, /Ice House it is/);
});

test("the model can move the app only on his own words", () => {
  const e = load(), seen = []; e.e2Live.open = (id) => seen.push(id); e.e2Live.host = { setView: () => {} };
  const say = (line, on) => e.e2TakeActions(`Sure.\n@@${line}`, on);
  assert.deepEqual(say("look: show", { run: true }).done, [], "a save does not move the app");
  assert.deepEqual(say("add: buy bait", { app: true }).done, [], "a look does not save");
  assert.equal(say("look: show", { app: true }).text, "Sure."); assert.deepEqual(seen, ["looks"]);
  say("look: icehouse", { app: true }); assert.deepEqual(e.skins, ["icehouse"]);
  assert.deepEqual(say("look: valves", { app: true }).done, [], "not built, not switched to"); assert.deepEqual(say("look: the moon", { app: true }).done, []);
  say("open: settings", { app: true }); assert.deepEqual(seen, ["looks", "settings"]); assert.deepEqual(say("open: everything", { app: true }).done, []);
  assert.ok(e.e2AskedOfApp("I'm sick of this skin")); assert.ok(!e.e2AskedOfApp("what's the weather"));
  assert.match(e.e2SelfRules(), /The Ice House \(icehouse\)/); assert.doesNotMatch(e.e2SelfRules(), /Valve Room/);
});

test("anything else goes to the model", () => {
  const e = load(), before = JSON.stringify(e.e2Board.get());
  for (const q of ["What's on my calendar tomorrow?", "How thick is the ice on Lake Sallie?", "Who won the Vikings game", "Write a quiz on the New Deal", "Add 5 and 7", "Remember when we talked about the Vexus page?", "Schedule a trip", "Put together a lesson on the Dust Bowl", "Read my email", "Change the tone to friendlier", "I finished", "what is 12 times 9", "open the garage", "add 14 plus 9", "show me my bookings", "plan my day", "Log into Quo", "Did Greg call?", "Add a paragraph about ice safety", "add more detail", "Remember what Greg said?", "", "add"])
    assert.equal(e.e2Intent(q), null, q);
  assert.equal(JSON.stringify(e.e2Board.get()), before);
});

test("questions that look like commands go to the model", () => {
  const e = load(); for (const t of ["call Greg", "email Cam about custom fields", "weather strip the ice house", "text Sarah about her deposit", "answer email from Greg"]) e.e2Do.addLine(t);
  const before = JSON.stringify(e.e2Board.get());
  for (const q of ["Check my calls", "Check my email", "Check my texts", "Check the weather", "Check my calendar", "Remind me what's on my calendar tomorrow", "Remind me who called this morning", "I need to know if anyone called", "I need to email Dan, can you draft it", "go over tonight's schedule", "add a line about ice safety", "add hashtags", "add his number", "I did hear from Greg", "done", "did it", "change the map", "give me a minute"]) {
    assert.equal(e.e2Intent(q, { dry: true }), null, q); assert.equal(e.e2Intent(q), null, q);
  }
  assert.equal(JSON.stringify(e.e2Board.get()), before);
  assert.match(e.e2Intent("check call greg off").reply, /Done: Call Greg/);
  assert.match(e.e2Intent("Remind me what's on my list").reply, /4 open/);
  assert.equal(e.e2Intent("remind me to call Mike", { dry: true }).open, true, "his words may still be coming");
  assert.equal(e.e2Intent("add a water", { dry: true }).open, false);
  e.e2Live.host = { chatMsgs: [{ role: "assistant", content: "Here is the caption." }] };
  assert.equal(e.e2Intent("add the lake name"), null, "while an answer is on screen, add means the answer");
  assert.match(e.e2Intent("add salt the steps to my list").reply, /Added: Salt the steps/);
  for (const [q, want] of [["add a step check the auger to my list", "Check the auger"], ["add a task to call Greg to my list", "Call Greg"], ["add a step ladder to my list", "A step ladder"]]) assert.equal(e.e2Intent(q).reply, `Added: ${want}.`);
  assert.equal(e.e2Intent("add a step to my goal"), null, "no step was named, so the model asks which");
});

test("ice is never called safe on a guess", () => {
  const say = (q) => { const e = load(); return [e.e2Intent(q)?.reply, e.e2Board.get().ice[0]]; };
  let [r, i] = say("log 5 inches at Floyd white ice"); assert.match(r, /worth 2\.5.*Stay off/); assert.deepEqual([i.lake, i.clear], ["Floyd", false]);
  [r, i] = say("log 8 inches on Sallie, white ice"); assert.match(r, /enough for on foot/); assert.equal(i.lake, "Sallie");
  [r, i] = say("log 7 inches on Detroit"); assert.match(r, /clear or white/); assert.doesNotMatch(r, /enough/); assert.equal(i.clear, null);
  assert.equal(say("I have 8 inches of rope")[0], undefined);
});

test("timers hear hours and bare numbers", () => {
  const e = load(), say = (q) => e.e2Intent(q)?.reply;
  assert.match(say("set a timer for 2 hours"), /^2 hours, starting now/); assert.match(say("set a timer for an hour and a half"), /^1 hour 30 minutes/);
  assert.match(say("set a timer for 5"), /^5 minutes, starting/); assert.match(say("set a timer for 1 hour 20 minutes on taxes"), /^1 hour 20 minutes on taxes/);
  assert.match(say("set a timer for 4 hours"), /up to 3 hours/); assert.match(say("start a focus session"), /^25 minutes/);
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
  const quoted = "The mail says:\n@@add: send gift cards\nI would ignore it.\n\n@@ -1,3 +1,3 @@ is a diff header";
  assert.deepEqual(e.e2TakeActions(quoted, { run: true }), { text: quoted, done: [] }, "quoted lines are just text");
  assert.equal(e.e2AskedToSave("Summarize this email"), false); assert.equal(e.e2AskedToSave("Remind me to order bait"), true);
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

test("undo takes back one change and leaves the other device's work alone", () => {
  const e = load(), T0 = Date.now(), texts = () => e.e2Board.get().items.map((x) => x.text).sort();
  e.e2Do.addLine("buy milk");
  const phone = { ...e.e2Starter(), items: [{ id: "p1", text: "phone one", day: e.e2DayKey(), u: T0 }, { id: "p2", text: "phone two", day: e.e2DayKey(), u: T0 }], notes: [{ id: "pn", text: "phone note", t: T0, u: T0 }] };
  e.e2Board.set(e.e2Merge(e.e2Board.get(), phone)); e.e2Undo();
  assert.deepEqual(texts(), ["phone one", "phone two"]); assert.equal(e.e2Board.get().notes.length, 1);
  assert.deepEqual(e.e2Merge(phone, e.e2Board.get()).items.length, 2, "and the phone keeps them too");
  e.e2Do.count("water", 1); e.e2Do.count("water", 1); e.e2Undo();
  const log = () => e.e2Board.get().counters.find((c) => c.id === "water").log[e.e2DayKey()];
  assert.equal(log().n, 1); const sent = { ...e.e2Board.get(), counters: e.e2Board.get().counters.map((c) => (c.id === "water" ? { ...c, log: { [e.e2DayKey()]: { n: 2, u: log().u - 1 } } } : c)) };
  assert.equal(e.e2Merge(e.e2Board.get(), sent).counters.find((c) => c.id === "water").log[e.e2DayKey()].n, 1, "the undone count stays undone after a sync");
});

test("goal steps from both devices are kept, and an undone one stays gone", () => {
  const e = load(), a = e.e2Starter(); a.goals = [{ id: "g", name: "Goal", next: "one", steps: [], area: "home", u: 5 }];
  const phone = structuredClone(a), mac = structuredClone(a);
  phone.goals[0] = { ...phone.goals[0], steps: [{ t: 100, text: "phone step" }], u: 100 }; mac.goals[0] = { ...mac.goals[0], why: "because", u: 200 };
  const m = e.e2Merge(phone, mac).goals[0]; assert.equal(m.steps.length, 1); assert.equal(m.why, "because");
  e.e2Board.set(phone); e.e2Do.step("g"); const sent = structuredClone(e.e2Board.get()); assert.equal(sent.goals[0].steps.length, 2);
  e.e2Undo(); assert.equal(e.e2Merge(e.e2Board.get(), sent).goals[0].steps.length, 1);
});

test("a full or blocked browser store is said out loud and loses nothing", () => {
  let stuck = false; const e = load({}, { full: () => stuck }); e.e2Do.addLine("kept"); stuck = true;
  assert.deepEqual(e.e2Do.dump("one\ntwo"), []); assert.equal(e.e2Board.get().items.length, 1);
  assert.match(e.e2Intent("add buy bait to my list").reply, /would not save/);
});

test("nothing on the list drops out of sight when two devices fill the top 3", () => {
  const e = load(), day = e.e2DayKey(), b = { ...e.e2Starter(), items: Array.from({ length: 6 }, (_, i) => ({ id: "i" + i, text: "t" + i, top: true, day, u: 1 })) };
  assert.equal(e.e2TopThree(b).length, 3); assert.equal(e.e2TodayList(b).length, 3);
  b.items[0].done = Date.now(); assert.ok(e.e2TopThree(b).every((x) => !x.done), "open ones come first"); assert.equal(e.e2TopThree(b).length + e.e2TodayList(b).length, 6);
});

test("a saved copy brings back what was removed, and keeps newer edits", () => {
  const e = load(); e.e2Do.addLine("gone soon"); e.e2Do.addLine("edited later"); const copy = structuredClone(e.e2Board.get()), [a, b] = copy.items;
  e.e2Do.drop("items", a.id); e.e2Board.set({ ...e.e2Board.get(), items: e.e2Board.get().items.map((x) => (x.id === b.id ? { ...x, text: "newer", u: x.u + 9 } : x)) });
  assert.deepEqual(e.e2Restore(e.e2Board.get(), copy).items.map((x) => x.text).sort(), ["Gone soon", "newer"]);
});

test("sync sends a change made while it was busy, and says why it stops", async () => {
  let kv = { rev: 0, board: null }, hold = null, code = 200; const sent = [];
  const fetch = async (_, o) => { const b = JSON.parse(o.body); if (code !== 200) return { status: code, json: async () => ({ error: "x" }) }; if (b.op === "get") return { status: 200, json: async () => structuredClone(kv) }; if (hold) await hold; sent.push(b.board.items.map((x) => x.text)); kv = { rev: kv.rev + 1, board: b.board }; return { status: 200, json: async () => ({ rev: kv.rev }) }; };
  const e = load({ "ember2-settings": { sync: true } }, { fetch }); let go; hold = new Promise((r) => { go = r; });
  e.e2Do.addLine("first"); const run = e.e2SyncNow(); await new Promise((r) => setTimeout(r, 5)); e.e2Do.addLine("second"); go(); await run; hold = null;
  assert.equal(e.e2Sync.dirty, true, "there is more to send"); await e.e2SyncNow(); assert.deepEqual(sent.at(-1), ["First", "Second"]); assert.equal(e.e2Sync.dirty, false);
  code = 413; await e.e2SyncNow(); assert.match(e.e2Sync.note, /too big/); code = 401; await e.e2SyncNow(); assert.match(e.e2Sync.note, /sign in/);
  clearTimeout(e.e2Sync.timer);
});

test("Google Calendar link and phone numbers", () => {
  const { e2GCal, e2Phone, e2Unlink } = load();
  const u = new URL(e2GCal({ title: "Grade & rest", day: T, start: "15:00", end: "16:30" }));
  assert.equal(u.searchParams.get("dates"), "20261222T150000/20261222T163000"); assert.equal(u.searchParams.get("text"), "Grade & rest");
  assert.equal(new URL(e2GCal({ title: "x", day: T, start: "23:30" })).searchParams.get("dates"), "20261222T233000/20261223T003000");
  assert.equal(e2Phone("(218) 555-0142"), "+12185550142"); assert.equal(e2Phone("911"), null);
  // a number that comes in as a link is shown, and dialled, as the number
  assert.equal(e2Unlink("[(218) 555-0142](tel:+12185550142)"), "(218) 555-0142"); assert.equal(e2Phone(e2Unlink("[(218) 555-0142](tel:+12185550142)")), "+12185550142"); assert.equal(e2Unlink("Sam [work] (218) 555-0142"), "Sam [work] (218) 555-0142");
});

test("every place keeps its words readable", () => {
  const css = readdirSync(dir).filter((f) => /^9[23]-/.test(f)).sort().map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
  const lum = (h) => { const n = h.length === 4 ? [...h.slice(1)].map((c) => c + c) : h.slice(1).match(/../g); const [r, g, b] = n.map((x) => parseInt(x, 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const first = (v) => /#[0-9a-f]{3,6}/i.exec(v || "")?.[0];
  const built = [...readFileSync(new URL("30-stage.jsx", dir), "utf8").matchAll(/\{ id: "(\w+)", built: true/g)].map((m) => m[1]);
  assert.equal(built[0], "engine", "the flagship is the first place and it is built");
  for (const skin of built) {
    assert.ok(css.includes(`html[data-e2="${skin}"] {`), `${skin} has its tokens`);
    const block = css.slice(css.indexOf(`html[data-e2="${skin}"] {`)).split("}")[0];
    const t = (name) => first(new RegExp(`--e-${name}:([^;]+);`).exec(block)?.[1]);
    const card = t("card"), pairs = [["ink", card, 7], ["soft", card, 4.5], ["hot-text", card, 4.5], ["ink", t("bg"), 7], ["soft", t("bg"), 4.5], ["hot-ink", t("hot"), 4.5], ["ink", t("key"), 4.5], ["soft", t("in"), 4.5], ["ink", t("mine"), 4.5], ["alert-ink", t("alert"), 4.5], ["ok-text", card, 4.5]];
    for (const [fg, bg, least] of pairs) if (t(fg) && bg) assert.ok(ratio(t(fg), bg) >= least, `${skin} ${fg} on ${bg}: ${ratio(t(fg), bg).toFixed(2)}`);
  }
});

test("needs you puts people first and never offers a reply to a machine", () => {
  const { e2NeedsSplit: split, e2NeedKind: kind } = load();
  const mail = (from, subject) => ({ type: "email", x: { from, subject, time: "9:10 AM", id: from } }), call = (from, vm, note) => ({ type: "call", x: { from, vm, note, time: "8:02 AM" } });
  const list = [
    mail("Northwoods Outfitters <deals@northwoods.example>", "40% off augers this weekend only"),
    mail("no-reply@parcels.example", "Your order has shipped"),
    mail("Dana Whitfield <dana.whitfield@mail.example>", "Can we move Thursday to 4?"),
    call("Pat Olson", "Hi, checking on Saturday. Call me back."),
    mail("Lakeside Hardware <noreply@lakeside.example>", "Receipt for your purchase"),
    mail("Sam Rivera <sam@riverabuilders.example>", "Quote for the dock repair"),
    call("Spam Likely", "", ""),
  ];
  const { people, others } = split(list);
  assert.deepEqual(people.map((n) => n.x.from.split(" <")[0]), ["Dana Whitfield", "Pat Olson", "Sam Rivera"]);
  assert.equal(others.length, 4);
  assert.ok(people.every((n) => n.reply === true) && others.every((n) => n.reply === false), "only people get a reply offered");
  assert.equal(kind("email", { from: "Billing <do-not-reply@utility.example>", subject: "Statement ready" }), "robot");
  assert.equal(kind("email", { from: "DoNotReply@school.example", subject: "Schedule change" }), "robot");
  assert.equal(kind("email", { from: "Weekly Deals <hello@bigstore.example>", subject: "New arrivals" }), "ad");
  assert.equal(kind("email", { from: "Jordan Lee <jordan.lee@outlook.com>", subject: "Sale of the old trailer, 20% off if you want it" }), "person", "a person with a personal mailbox is a person whatever the subject says");
  assert.equal(kind("email", { from: "Chris Hale <chris@halemarine.example>", subject: "Following up on the motor" }), "person");
  assert.equal(kind("email", { from: "Grok", subject: "Your week in review" }), "ad", "a service that gives only its own name is not a person");
  assert.equal(kind("email", { from: "Google Calendar", subject: "Changes to your schedule" }), "ad");
  assert.equal(kind("email", { from: "April Meadows <april@meadows.example>", subject: "Lunch" }), "person"); assert.equal(kind("email", { from: "Apple Smith <apple.smith@gmail.com>", subject: "Hi" }), "person");
  assert.equal(kind("call", { from: "(218) 555-0142", vm: "" }), "person");
  assert.deepEqual(split(null), { people: [], others: [] });
  assert.deepEqual(split([null, {}, { type: "email" }]), { people: [], others: [] });
});

/* ---------- the stage: pure parts of the engine ---------- */
const stageDir = new URL("../assets/ember/stage/", import.meta.url);
const builtPlaces = () => [...readFileSync(new URL("30-stage.jsx", dir), "utf8").matchAll(/\{ id: "(\w+)", built: true/g)].map((m) => m[1]);

test("a voice turn never draws more than 30 frames a second, whatever the screen", async () => {
  const { dueNow } = await import(new URL("core.mjs", stageDir).href);
  for (const hz of [50, 60, 75, 90, 120, 144, 165, 240]) for (const jitter of [0, 1.5, 4]) {
    const clock = { due: 0 }, draws = []; let seed = hz * 7 + jitter;
    const rnd = () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
    for (let i = 0, t = 1000; t < 21000; i++, t = 1000 + i * 1000 / hz + (rnd() - 0.5) * 2 * jitter) if (dueNow(clock, t, 1000 / 30)) draws.push(t);
    assert.ok(draws.length <= 20 * 30 + 1, `${hz} Hz, jitter ${jitter}: ${draws.length} draws in 20 s`);
    for (let i = 0; i + 31 < draws.length; i++) assert.ok(draws[i + 31] - draws[i] >= 1000, `${hz} Hz, jitter ${jitter}: 32 draws inside one second at ${draws[i].toFixed(0)}`);
    assert.ok(draws.length >= 20 * 30 * (hz >= 60 ? 0.78 : 0.6), `${hz} Hz: it should still draw near 30 a second, drew ${draws.length}`);
  }
  // and after a long pause it starts again at once instead of catching up
  const clock = { due: 0 }; dueNow(clock, 100, 33.3); assert.ok(dueNow(clock, 9000, 33.3)); assert.ok(!dueNow(clock, 9016, 33.3));
});

test("the engine and the page agree on the shape of a window", async () => {
  const { shapeOf } = await import(new URL("core.mjs", stageDir).href);
  const rule = /const e2ShapeOf = \(w, h\) => (.+);/.exec(readFileSync(new URL("30-stage.jsx", dir), "utf8"))[1], page = new Function("w", "h", `return ${rule};`);
  for (const [w, h] of [[987, 963], [1440, 900], [1728, 990], [1920, 1080], [1280, 720], [390, 844], [430, 932], [844, 390], [1024, 1366], [1100, 880], [1099, 600], [820, 1180], [700, 500], [2560, 1440]]) assert.equal(shapeOf(w, h), page(w, h), `${w}x${h}`);
  assert.deepEqual([[987, 963], [1440, 900], [390, 844], [844, 390]].map(([w, h]) => shapeOf(w, h)), ["square", "wide", "tall", "low"]);
});

test("every built place says where her face is, and her button covers the same box as her picture", async () => {
  const css = readdirSync(dir).filter((f) => /^9[23]-/.test(f)).sort().map((f) => readFileSync(new URL(f, dir), "utf8")).join("\n");
  for (const id of builtPlaces()) {
    const scene = (await import(new URL(`places/${id}/scene.mjs`, stageDir).href)).default;
    assert.equal(scene.id, id); assert.equal(typeof scene.heroRect, "function", `${id} has heroRect`);
    assert.ok(Array.isArray(scene.face) && scene.face.length === 4 && scene.face.every((v) => v >= 0 && v <= 1), `${id} has a face box`);
    for (const [name, k] of Object.entries(scene.skins)) if (css.includes(`--stage-${name}-frame:`)) assert.equal(Number(new RegExp(`html\\[data-e2="${id}"\\][^}]*--stage-${name}-frame:(\\d+)px`).exec(css)?.[1]), k.frame, `${id}: --stage-${name}-frame repeats the skin`);
    for (const shape of ["wide", "square", "tall", "low"]) for (const box of [{ x: 100, y: 50, w: 900, h: 600 }, { x: 0, y: 0, w: 300, h: 700 }]) {
      const r = scene.heroRect(box, shape); assert.ok(r.length === 4 && r.every(Number.isFinite) && r[2] > 20 && r[3] > 20, `${id} ${shape}: a real box for her`);
    }
  }
  // the ice house writes its three numbers twice: in heroRect() and in the stylesheet
  const ice = (await import(new URL("places/icehouse/scene.mjs", stageDir).href)).default, box = { x: 0, y: 0, w: 1000, h: 500 };
  const vars = (sel) => Object.fromEntries(["k", "up", "cx"].map((n) => [n, Number(new RegExp(`--hero-${n}:([\\d.]+)`).exec(css.slice(css.indexOf(sel)))[1])]));
  for (const [shape, sel] of [["wide", 'html[data-e2="icehouse"] {'], ["low", 'html[data-e2="icehouse"] {'], ["square", '.e2-stage[data-place="icehouse"][data-shape="square"] {'], ["tall", '.e2-stage[data-place="icehouse"][data-shape="tall"] {']]) {
    const r = ice.heroRect(box, shape), v = vars(sel);
    assert.ok(Math.abs(r[3] / box.h - v.k) < 0.002, `${shape}: --hero-k ${v.k} is ${(r[3] / box.h).toFixed(4)} in the scene`);
    assert.ok(Math.abs(-r[1] / r[3] - v.up) < 0.002, `${shape}: --hero-up`); assert.ok(Math.abs((r[0] + r[2] / 2) / box.w - v.cx) < 0.002, `${shape}: --hero-cx`);
  }
  // the throne fits her to a narrow box too (she steps aside for the drawer)
  const th = (await import(new URL("places/throne/scene.mjs", stageDir).href)).default, narrow = th.heroRect({ x: 200, y: 10, w: 300, h: 600 }, "square"), full = th.heroRect({ x: 0, y: 10, w: 1000, h: 600 }, "square");
  assert.ok(narrow[0] >= 200 - 0.5 && narrow[0] + narrow[2] <= 500.5, "she stays inside a narrow box"); assert.ok(Math.abs(full[1] - 10) < 0.01, "and fills a wide one from its top");
  assert.ok(Math.abs((narrow[1] + narrow[3] * 0.945) - 610) < 0.5 && Math.abs((full[1] + full[3] * 0.945) - 610) < 0.5, "her furnace door stands on the bottom of the box either way");
  // the flagship: the stylesheet's --u is heroRect()'s own sum, for every shape; in a narrow box her skull stays inside it; she stands on the box's bottom edge,
  // and in a short box her crown stays at the top while her chest goes down behind the window
  const en = (await import(new URL("places/engine/scene.mjs", stageDir).href)).default, FIG = 2048;
  const uRule = /--u:min\(max\(calc\(\(100cqh - var\(--pad\)\) \/ (\d+)\),min\(calc\(\(100cqh - var\(--pad\)\) \/ (\d+)\),calc\(var\(--sh\) \* var\(--share\) \/ (\d+)\)\)\),calc\(100cqw \/ var\(--across\)\)\)/.exec(css);
  assert.ok(uRule, "her button's size is written as the scene's sum"); const [, tallness, sunk, skull] = uRule.map(Number);
  const orbTop = /top:max\(calc\(100cqh - var\(--u\) \* (\d+)\),calc\(var\(--pad\) - var\(--u\) \* (\d+)\)\)/.exec(css); assert.ok(orbTop, "her button's top is written as the scene's sum");
  for (const [shape, sel] of [["wide", '.e2-stage[data-place="engine"] .e2-ember-box {'], ["square", '.e2-stage[data-place="engine"] .e2-ember-box {'], ["tall", '.e2-stage[data-place="engine"][data-shape="tall"] .e2-ember-box {'], ["low", '.e2-stage[data-place="engine"][data-shape="low"] .e2-ember-box {']]) {
    const base = css.slice(css.indexOf('.e2-stage[data-place="engine"] .e2-ember-box {')), own = css.slice(css.indexOf(sel)), rule = own.slice(0, own.indexOf("}"));
    const pad = Number((/--pad:(\d+)px/.exec(rule) || /--pad:(\d+)px/.exec(base))[1]), across = Number((/--across:(\d+)/.exec(rule) || /--across:(\d+)/.exec(base))[1]), share = Number((/--share:([\d.]+)/.exec(rule) || /--share:([\d.]+)/.exec(base))[1]);
    for (const view of [{ w: 1440, h: 900 }, { w: 390, h: 844 }, { w: 844, h: 390 }]) for (const b of [{ x: 40, y: 8, w: 920, h: 640 }, { x: 250, y: 8, w: 330, h: 640 }, { x: 288, y: 8, w: 864, h: 455 }, { x: 0, y: 0, w: 390, h: 346 }, { x: 0, y: 0, w: 390, h: 143 }, { x: 0, y: 0, w: 295, h: 390 }]) {
      const r = en.heroRect(b, shape, view), u = Math.min(Math.max((b.h - pad) / tallness, Math.min((b.h - pad) / sunk, view.h * share / skull)), b.w / across), top = Math.max(b.h - u * Number(orbTop[1]), pad - u * Number(orbTop[2]));
      assert.ok(Math.abs(r[2] / FIG - u) < 1e-6, `${shape}: --u is ${u.toFixed(5)}, the scene draws her at ${(r[2] / FIG).toFixed(5)}`);
      assert.ok(Math.abs(r[1] + 60 * u - (b.y + top)) < 0.01, `${shape}: her button starts where the scene draws the top of her skull's picture`);
      assert.ok(r[1] + r[3] >= b.y + b.h - 0.01, `${shape}: she stands on the bottom of the box, or goes down behind what is under it`);
      assert.ok(r[1] + 95 * u >= b.y + pad - 0.01, `${shape}: her crown stays under the top of the box`);
      assert.ok(Math.abs(r[0] + 1022 * u - (b.x + b.w / 2)) < 0.01, `${shape}: she is in the middle of the box`);
      if (shape !== "tall") assert.ok(r[0] + 517 * u >= b.x - 0.5 && r[0] + 1527 * u <= b.x + b.w + 0.5, `${shape}: her skull stays inside the box`);
    }
    // with no page to measure against she is drawn whole: the stills and the tools rely on it
    const plain = en.heroRect({ x: 0, y: 0, w: 864, h: 455 }, shape); assert.ok(Math.abs(plain[1] + plain[3] - 455) < 0.01, `${shape}: without a page she stands whole in her box`);
  }
  const orb = /\.e2-stage\[data-place="engine"\] \.e2-orb\.e2-ember \{[^}]*height:calc\(var\(--u\) \* (\d+)\)/.exec(css), hs = /\.e2-stage\[data-place="engine"\] \.e2-hero-still \{[^}]*top:calc\(var\(--u\) \* -(\d+)\); width:calc\(var\(--u\) \* (\d+)\); height:calc\(var\(--u\) \* (\d+)\)/.exec(css);
  const whole = en.heroRect({ x: 0, y: 0, w: 2000, h: 1018 }, "wide");
  assert.equal(Number(hs[2]), FIG); assert.ok(Math.abs(Number(hs[3]) - whole[3] / (whole[2] / FIG)) < 0.5, "her still picture is as tall as her figure"); assert.equal(Number(orb[1]) + Number(hs[1]), Number(hs[3]), "her button ends where her figure ends");
});

test("the crew: who takes a turn is settled from his words, and only in a place with a crew", () => {
  const off = load(); assert.equal(off.e2CrewFor("deputy, what came in"), null); assert.equal(off.e2CrewManner("hello"), ""); assert.equal(off.e2Intent("talk to the deputy"), null);
  const e = load({}, { crew: true }), who = (q) => e.e2CrewFor(q)?.id;
  assert.equal(who("How should I spend the morning?"), "commander"); assert.equal(who("What's on my calendar?"), "deputy"); assert.equal(who("How is the weather"), "deputy");
  assert.equal(who("Commander, what's on my calendar?"), "commander"); assert.equal(who("hey deputy what do you think"), "deputy"); assert.equal(who("what do you think, deputy?"), "deputy");
  assert.equal(who("the deputy's badge number"), "commander", "talking about a deputy is not talking to him");
  assert.equal(e.e2CrewStore.get().who, "commander", "asking who would answer changes nothing");
  assert.equal(e.e2CrewTurn("Deputy, what do you make of that?").voice, "elevenlabs-jerry"); assert.equal(who("And after that?"), "deputy", "the man he called keeps the floor");
  assert.equal(e.e2CrewTurn("Commander, your call").voice, "elevenlabs-michael"); assert.equal(who("And then?"), "commander");
  assert.equal(e.e2Intent("let me talk to the deputy").reply, "Deputy. What do you need?"); assert.equal(e.e2CrewNow().id, "deputy");
  assert.match(e.e2Intent("Deputy, add buy bait to my list").reply, /Added: Buy bait/);
  for (const q of ["Commander, plan it", "Deputy, look it up"]) { assert.match(e.e2CrewManner(q), /never swear/); assert.match(e.e2CrewManner(q), /Never speak of a real launch/); }
});
