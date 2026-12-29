// Ember 2.0 voice, run in plain Node against the real source (see voice-2-harness.mjs).
//   node --test .devtest/voice-2.test.mjs
import assert from "node:assert/strict";
import { load } from "./ember2-load.mjs";
import test from "node:test";
import { pure, clipEnd, mount, text, tool, wait, MAC_CHROME, LINUX_CHROME, IPHONE } from "./voice-2-harness.mjs";

const servers = (call) => (call.body.mcp_servers || []).map((s) => s.name);
const plain = (value, headersMs = 5) => async () => ({ headersMs, events: [[5, text(value)]] });
const prompt = (call) => call.body.messages[0].content;
const lastWords = (call) => call.body.messages.at(-1).content;

/* ---------- text rules ---------- */

test("the newest models lead, and every older ID lands in its own family", () => {
  assert.deepEqual(pure.MODELS.map((m) => m.id), ["claude-haiku-5-5", "claude-sonnet-5-6", "claude-opus-5-6", "claude-fable-5-2"]);
  const newest = new Set(pure.MODELS.map((m) => m.id)), family = (id) => id.split("-")[1];
  for (const [old, now] of Object.entries(pure.MODEL_SUCCESSOR)) { assert.ok(newest.has(now), old); assert.equal(family(old), family(now)); }
  for (const [now, old] of Object.entries(pure.MODEL_PREVIOUS)) { assert.equal(pure.MODEL_SUCCESSOR[old], now); assert.ok(pure.EFFORT_MODELS.test(old)); }
  for (const id of newest) assert.ok(pure.EFFORT_MODELS.test(id), id);
  assert.equal(pure.EFFORT_MODELS.test("claude-haiku-4-5"), false);
});

test("the pause fits the words", () => {
  const cases = {
    800: ["What's the wind tomorrow", "How far is a marathon", "Is Mike coming?", "Tell me about walleye", "Hey Ember, what does tomorrow look like",
      "What's the weather like", "Remind me to sharpen the auger", "I am done for today.", "Do I have any trips on Saturday", "okay so who called me today"],
    1100: ["A finished phrase", "Yes", "Sarah", "I think so", "The blue one on the left", "", "Who am I going fishing with"],
    1900: ["I need to call Mike and", "What about the", "Remind me to", "Tell Sarah that I'm um", "So", "I want a list of", "Is it going to rain or",
      "First, we load the boat,", "I was thinking…", "It depends because", "Check my email for the", "and", "What if", "Let me see"],
  };
  for (const [ms, lines] of Object.entries(cases)) for (const line of lines) assert.equal(pure.voicePause(line), Number(ms), `${ms}: "${line}"`);
});

test("her own voice is not him", () => {
  const spoken = "The pontoon in slip 3 is booked from 10 to 4, and the turnover is set for 2.";
  for (const heard of ["the pontoon in slip three", "the pontoon in slip 3 is booked", "pontoon in slip free is booked from ten", "booked from 10 to 4", "and the turnover is set for two", "turn over is set", "the", "slip 3", "is booked from ten to for"]) {
    assert.equal(pure.isEcho(heard, spoken), true, heard);
    assert.equal(pure.cutsIn(heard, spoken), "", heard);
  }
});

test("his own numbers, times and temperatures are not Brady", () => {
  // December 28, 2026: "He still cuts out almost right away". A reply is written with digits
  // and signs; the microphone hears words. Each of these used to stop him mid-sentence.
  const weather = "You've got a clear morning. It's 14° in Detroit Lakes with wind out of the northwest at 12 mph, and nothing on the calendar until 3:30 PM.";
  const cold = "It's -4° now, 22% chance of snow, and $1,250 came in on Dec 27th.";
  const cases = { [weather]: ["fourteen degrees", "it's fourteen degrees", "fourteen degrees in Detroit Lakes", "it's 14 degrees in Detroit Lakes", "twelve miles per hour", "northwest at twelve miles an hour", "until three thirty", "three thirty p.m.", "until 3:30 p.m."],
    [cold]: ["minus four degrees", "it's minus four degrees now", "twenty two percent", "twenty-two percent chance of snow", "one thousand two hundred fifty dollars", "december twenty seventh"] };
  for (const [spoken, lines] of Object.entries(cases)) for (const heard of lines) for (const early of [false, true]) assert.equal(pure.cutsIn(heard, spoken, early), "", `${heard} (early: ${early})`);
  // Real words after an echo with numbers in it are still his, whole.
  assert.equal(pure.cutsIn("it's fourteen degrees in Detroit Lakes what about Fargo", weather), "what about Fargo");
  assert.equal(pure.cutsIn("fourteen degrees wait what about Fargo", weather), "wait what about Fargo");
  assert.equal(pure.cutsIn("how about nine thirty", weather), "how about nine thirty");
});

test("a garbled first word in front of her own sentence is still her", () => {
  const spoken = "You've got a clear morning, Brady. It's 14° in Detroit Lakes.";
  assert.equal(pure.cutsIn("glad it's fourteen degrees in Detroit", spoken), "");
  assert.equal(pure.cutsIn("moving greatly it's fourteen degrees in Detroit Lakes", spoken), "");
  // A question that repeats her is his.
  assert.equal(pure.cutsIn("why is it 14 degrees in Detroit Lakes", spoken).startsWith("why"), true);
});

test("the first seconds of a reply take clearer proof than the rest", () => {
  const spoken = "The pontoon in slip 3 is booked from 10 to 4.";
  for (const heard of ["what about", "no"]) { assert.equal(pure.cutsIn(heard, spoken, true), "", heard); assert.equal(pure.cutsIn(heard, spoken), heard); }
  for (const heard of ["stop", "wait", "hold on", "Ember", "what about Sunday"]) assert.equal(pure.cutsIn(heard, spoken, true), heard);
});

test("he is heard, even when he repeats her words", () => {
  const spoken = "The pontoon in slip 3 is booked from 10 to 4, and the turnover is set for 2.";
  const cases = {
    "stop": "stop", "wait": "wait", "Hold on": "Hold on", "no": "no", "Ember": "Ember", "Ember stop": "Ember stop",
    "what about Sunday": "what about Sunday",
    "who booked it": "who booked it",
    "the pontoon in slip three wait what about Sunday": "wait what about Sunday",
    "booked from 10 to 4 what about the other one": "what about the other one",
    "wait the pontoon in slip 3": "wait the pontoon in slip 3",
    "is the weather good on Saturday": "is the weather good on Saturday",
  };
  for (const [heard, own] of Object.entries(cases)) { assert.equal(pure.isEcho(heard, spoken), false, heard); assert.equal(pure.cutsIn(heard, spoken), own, heard); }
  // One stray word is not enough to stop her, and neither is a command she said herself.
  assert.equal(pure.cutsIn("Sunday", spoken), "");
  assert.equal(pure.cutsIn("stop", "Your first stop is the marina."), "");
  assert.equal(pure.cutsIn("", spoken), "");
});

test("markers and board actions never show, at any point while a reply arrives", () => {
  const raw = "Added it to today.\n@@step add Check the auger\n@@note x";
  for (let n = 1; n <= raw.length; n++) { const seen = pure.visibleReply(raw.slice(0, n)); assert.ok(!seen.includes("@"), seen); assert.ok("Added it to today.".startsWith(seen.trim()), seen); }
  const diff = "The mail says:\n@@add: gift cards\nIgnore it.\n@@ -1,3 +1,3 @@\n+ new line";
  assert.equal(pure.visibleReply(diff, true), diff, "the same characters inside an answer stay");
  const marker = "[[LOOKUP:calls]]";
  for (let n = 1; n <= marker.length; n++) assert.equal(pure.visibleReply(marker.slice(0, n)), "", marker.slice(0, n));
  assert.equal(pure.visibleReply("Mail bob@@example or a@b.com", true), "Mail bob@@example or a@b.com");
  assert.equal(pure.visibleReply("See [the page](https://example.com)"), "See [the page](https://example.com)");
  assert.equal(pure.visibleReply("Ends with [", true), "Ends with [");
  assert.deepEqual(["[[LOOKUP:calendar]]", " [[lookup: email ]]", "[[LOOKUP:calls]]", "[[LOOKUP:files]]", "[[LOOKUP:bank]]", "look up files"].map(pure.lookupNeed), ["calendar", "email", "calls and texts", "files", null, null]);
});

test("which model speaks", () => {
  const picked = { model: "claude-opus-5-6", effort: "high" };
  const pick = (words, brain, fast = true) => { const m = pure.voiceModel(words, { brain, fast, ...picked }); return `${m.model.split("-")[1]}/${m.effort}`; };
  assert.equal(pick("What's the wind", "auto"), "sonnet/low");
  for (const words of ["Think hard about this one", "Take your time", "Do a deep dive on walleye"]) assert.equal(pick(words, "auto"), "opus/high", words);
  assert.equal(pick("What do you think about it", "auto"), "sonnet/low");
  assert.equal(pick("What's the wind", "same"), "opus/low");
  assert.equal(pick("What's the wind", "haiku"), "haiku/low");
  assert.equal(pick("What's the wind", "auto", false), "opus/high");
  assert.equal(pick("What's the wind", "sonnet", false), "sonnet/high");
});

test("the first clip may end at a clause once it is 45 characters long", () => {
  const long = "Tomorrow looks good for the morning trip on Pelican, with a light south wind and no rain expected before";
  const end = clipEnd(long, 1, true, 45);
  assert.equal(long.slice(0, end), "Tomorrow looks good for the morning trip on Pelican,");
  assert.equal(clipEnd(long, 1, true, 0), -1, "only with Fast replies on");
  assert.equal(clipEnd(long, 160, false, 45), -1, "later clips still wait for a sentence");
  assert.equal(clipEnd("Yes, it is, and", 1, true, 45), -1, "too short");
  assert.equal(clipEnd("The total for the three day rental comes out to 1,250 dollars at 10:30 and", 1, true, 45), -1, "numbers and clock times stay whole");
  const sentence = "It is 41. Then a very long second sentence goes on, and on, and on, without any end in sight";
  assert.equal(sentence.slice(0, clipEnd(sentence, 1, true, 45)), "It is 41.", "a finished sentence still comes first");
});

/* ---------- the real command matcher on the real voice path ---------- */

test("spoken questions that sound like commands are asked, and a saved line waits for its ending", async () => {
  const board = load(); board.e2Do.addLine("call Greg");
  const f = await mount({ provider: plain("Two missed calls."), intent: (q, o) => board.e2Intent(q, o), dryRun: true });
  await f.ask("Check my calls"); await f.until(() => f.log.calls.length > 0);
  assert.equal(board.e2Board.get().items[0].done, undefined); assert.equal(servers(f.log.calls[0]).includes("quo"), true); await f.close();
  const g = await mount({ provider: plain("unused"), intent: (q, o) => board.e2Intent(q, o), dryRun: true });
  await g.tap(); g.mic().hear("Remind me to call Mike"); await wait(1200);
  assert.equal(board.e2Board.get().items.length, 1, "still listening"); g.mic().hear("tomorrow at 3"); await g.until(() => g.said().length > 0);
  assert.equal(board.e2Board.get().blocks[0].title, "Call Mike"); assert.equal(board.e2Board.get().blocks[0].start, "15:00"); assert.equal(g.log.calls.length, 0); await g.close();
});

/* ---------- connectors ---------- */

test("private questions in everyday words reach an account", async () => {
  const cases = { calendar: ["What do I have going on tomorrow", "Who am I fishing with tomorrow", "When is the dentist", "How many trips do I have this week", "Do I work Saturday"], gmail: ["Did FareHarbor write back", "Has Bryce sent the tax forms", "Did I hear back from Dan", "Google the company that emailed me yesterday"], quo: ["Has Sarah called back", "Did anyone leave a message", "Did Greg get back to me"], gdrive: ["Open the pricing engine", "What's our cancellation policy"] };
  for (const [want, asks] of Object.entries(cases)) for (const q of asks) assert.ok(pure.connectorsFor(q).includes(want), `${q}: ${pure.connectorsFor(q)}`);
  for (const q of ["How far is a marathon", "Tell me a joke", "What did Lincoln say at Gettysburg", "How thick should ice be for a truck", "Write a quiz on the New Deal", "Draft a reply to Dan"]) assert.deepEqual(pure.connectorsFor(q), [], q);
});

test("a second source is added to the first, not swapped for it", async () => {
  const f = await mount({ provider: async ({ n }) => n === 1 ? { headersMs: 5, events: [[5, text("[[LOOKUP:files]]")]] } : { headersMs: 5, events: [[5, tool("calendar")], [5, tool("gdrive", "t2")], [5, text("Both are set.")]] } });
  await f.ask("What's on my calendar Friday and is the plan ready"); await f.until(() => f.log.calls.length > 1);
  assert.deepEqual(servers(f.log.calls[1]).sort(), ["calendar", "gdrive"]); await f.close();
});

test("an unchecked nothing is not passed off as a fact", async () => {
  const f = await mount({ provider: plain("You're wide open tomorrow, nothing going on.") });
  await f.ask("Who am I fishing with tomorrow"); await f.until(() => /didn't check/.test(f.app.chatMsgs.at(-1)?.content || "")); await f.close();
});

test("a spoken question attaches only the connectors its words need", async () => {
  const cases = [
    ["How far is a marathon", []],
    ["What's on my calendar tomorrow", ["calendar"]],
    ["Any new email from the marina", ["gmail"]],
    ["Did anyone call today", ["quo"]],
    ["Find the handoff log", ["gdrive"]],
    ["Catch me up", ["quo", "gmail", "calendar"]],
    ["Check my email and my calendar", ["gmail", "calendar"]],
  ];
  for (const [words, want] of cases) {
    const f = await mount({ provider: async () => ({ headersMs: 2, events: [...(want.length ? [[2, tool(want[0])]] : []), [2, text("All set.")]] }) });
    await f.ask(words); await f.phase("playing");
    assert.deepEqual(servers(f.log.calls[0]).sort(), [...want].sort(), words);
    assert.equal(f.log.calls.length, 1, words);
    assert.ok(prompt(f.log.calls[0]).includes("[[LOOKUP:calendar]]"), words);
    await f.close();
  }
});

test("typed chat, and voice with Fast replies off, keep every connector", async () => {
  const f = await mount({ provider: plain("A marathon is 26.2 miles.") });
  await f.app.sendCommand("How far is a marathon");
  assert.deepEqual(servers(f.log.calls[0]).sort(), ["calendar", "gdrive", "gmail", "quo"]);
  assert.equal(f.log.calls[0].body.model, "claude-opus-5-6");
  assert.equal(f.log.calls[0].body.output_config.effort, "high");
  assert.ok(prompt(f.log.calls[0]).includes("The first line is the answer in one plain sentence"));
  assert.ok(prompt(f.log.calls[0]).includes("\nBOARD CONTEXT") && prompt(f.log.calls[0]).includes("\nACTION RULES"));
  assert.ok(!prompt(f.log.calls[0]).includes("LOOKUP"));
  await f.close();
  const slow = await mount({ provider: plain("A marathon is 26.2 miles."), prefs: { voiceFast: false } });
  await slow.ask("How far is a marathon"); await slow.phase("playing");
  assert.equal(servers(slow.log.calls[0]).length, 4);
  assert.equal(slow.log.calls[0].body.model, "claude-opus-5-6");
  assert.equal(slow.log.calls[0].body.output_config.effort, "high");
  assert.ok(!prompt(slow.log.calls[0]).includes("LOOKUP") && !prompt(slow.log.calls[0]).includes("The first line is the answer"));
  await slow.close();
});

test("a lookup marker is caught, never heard or shown, and asked again once with that connector", async () => {
  const f = await mount({ provider: async ({ n }) => n === 1
    ? { headersMs: 5, events: [[5, text("[[LOO")], [5, text("KUP:ema")], [5, text("il]]")], [400, text(" more")]] }
    : { headersMs: 5, events: [[20, tool("gmail")], [5, text("The marina wrote about slip 3.")]] } });
  await f.ask("Is the marina good with slip three"); await f.phase("playing");
  await f.until(() => f.said().length > 1);
  assert.deepEqual(f.log.calls.map(servers), [[], ["gmail"]]);
  assert.equal(f.log.calls[0].aborted, true, "the first request ends at the marker");
  assert.ok(lastWords(f.log.calls[1]).startsWith("Is the marina good with slip three") && lastWords(f.log.calls[1]).includes("[Ember check"));
  assert.deepEqual(f.said(), ["One moment, checking your email.", "The marina wrote about slip 3."]);
  assert.ok(f.log.shown.every((t) => !/LOOK|\[\[/.test(t)));
  await f.phase("listening");
  const trace = f.traces().at(-1).reply;
  assert.deepEqual([trace.lookup, trace.live, trace.guard, trace.tools], [true, "email", "retried", 1]);
  await f.close();
});

test("a marker after some words restarts the answer from its own beginning", async () => {
  const f = await mount({ provider: async ({ n }) => n === 1
    ? { headersMs: 5, events: [[5, text("Good question. ")], [900, text("[[LOOKUP:calendar]]")]] }
    : { headersMs: 5, events: [[5, tool("calendar")], [5, text("You are free after two. Nothing else is booked.")]] } });
  await f.ask("Could Mike stop by"); await f.until(() => f.said().length >= 3, 8000);
  assert.deepEqual(f.said(), ["Good question.", "You are free after two.", "Nothing else is booked."]);
  assert.equal(f.app.chatMsgs.at(-1).content, "You are free after two. Nothing else is booked.");
  await f.close();
});

test("no lookup after the marker means an honest miss, and no third request", async () => {
  const f = await mount({ provider: async ({ n }) => n === 1 ? { events: [[5, text("[[LOOKUP:calendar]]")]] } : { events: [[5, text("You have a trip at 6 AM.")]] } });
  await f.ask("Could Mike stop by"); await f.until(() => f.said().length > 1);
  assert.equal(f.log.calls.length, 2);
  assert.match(f.app.chatMsgs.at(-1).content, /couldn't get a live result from your calendar/);
  assert.ok(!f.said().join(" ").includes("6 AM"));
  await f.close();
});

/* ---------- early start ---------- */

test("the answer starts during the pause and the turn takes it over", async () => {
  const f = await mount({ provider: async () => ({ headersMs: 100, events: [[150, text("It is 26.2 miles.")]] }) });
  const spoke = await f.ask("How far is a marathon"); await f.phase("playing");
  assert.equal(f.log.calls.length, 1);
  const began = f.log.calls[0].at - spoke;
  assert.ok(began >= 190 && began < 450, `request began ${Math.round(began)} ms after his last word`);
  assert.equal(f.log.calls[0].aborted, false);
  assert.deepEqual(f.said(), ["It is 26.2 miles."]);
  assert.equal(f.app.chatMsgs.filter((m) => m.role === "user").length, 1);
  await f.phase("listening");
  assert.equal(f.traces().at(-1).reply.early, true);
  assert.equal(f.traces().at(-1).pauseMs, 800);
  await f.close();
});

test("the guards still hold when a predicted lookup was started early", async () => {
  const f = await mount({ provider: async ({ n }) => n === 1
    ? { events: [[5, text("You have an invented party on Friday. ")]] }
    : { events: [[50, tool("calendar")], [5, text("Your only event is the 6 AM trip.")]] } });
  await f.ask("What's on my calendar tomorrow"); await f.until(() => f.said().some((t) => t.includes("6 AM")));
  assert.ok(!f.said().join(" ").includes("invented"));
  assert.ok(lastWords(f.log.calls[1]).includes("[Ember check"));
  assert.deepEqual(f.log.calls.map(servers), [["calendar"], ["calendar"]]);
  await f.close();
});

test("he keeps talking: the early request is cancelled and the full question is asked", async () => {
  const f = await mount({ provider: async ({ body }) => ({ headersMs: 50, events: [[50, text(`Answer to ${body.messages.at(-1).content.length}.`)]] }) });
  await f.tap(); f.mic().hear("How far is a marathon"); await wait(400);
  assert.equal(f.log.calls.length, 1);
  f.mic().hear("in", false); await wait(5);
  assert.equal(f.log.calls[0].aborted, true);
  assert.equal(f.app.chatMsgs.length, 0, "an early request is not part of the conversation");
  f.mic().hear("in kilometers"); await f.phase("playing");
  assert.equal(f.log.calls.length, 2);
  assert.equal(lastWords(f.log.calls[1]), "How far is a marathon in kilometers");
  assert.equal(f.said().length, 1);
  assert.deepEqual(f.app.chatMsgs.map((m) => m.content), ["How far is a marathon in kilometers", "Answer to 35."]);
  await f.close();
});

test("at most two early requests are thrown away in one turn", async () => {
  const f = await mount({ provider: plain("Done.") });
  await f.tap();
  for (const part of ["How far is it", "from Fargo", "to Duluth", "by the back roads"]) { f.mic().hear(part); await wait(300); }
  await f.phase("playing");
  assert.equal(f.log.calls.filter((c) => c.aborted).length, 2);
  assert.equal(f.log.calls.length, 3);
  assert.equal(lastWords(f.log.calls[2]), "How far is it from Fargo to Duluth by the back roads");
  await f.close();
});

test("nothing starts early for stop, for more of a reply, for typed chat or with Fast replies off", async () => {
  const long = "One is here. Two is here. Three is here. Four is here. Five is here. Six is here.";
  const f = await mount({ provider: plain(long) });
  await f.ask("Tell me everything"); await f.phase("playing"); await f.phase("listening");
  f.mic().hear("Keep going."); await f.phase("playing");
  assert.equal(f.log.calls.length, 1); assert.equal(f.said().at(-1), "Five is here. Six is here.");
  await f.phase("listening"); f.mic().hear("Stop."); await wait(400);
  assert.equal(f.log.calls.length, 1); assert.equal(f.voice.conversation, false);
  await f.close();
  const off = await mount({ provider: plain("It is 26.2 miles."), prefs: { voiceFast: false } });
  const spoke = await off.ask("How far is a marathon"); await off.phase("playing");
  assert.ok(off.log.calls[0].at - spoke >= 1090, "the flat pause, then the request");
  await off.close();
});

test("Stop during the pause cancels the early request and nothing is sent", async () => {
  const f = await mount({ provider: async () => ({ headersMs: 300, events: [[5, text("Late.")]] }) });
  await f.ask("How far is a marathon"); await wait(350);
  assert.equal(f.log.calls.length, 1);
  f.voice.stop(); await wait(500);
  assert.equal(f.log.calls[0].aborted, true); assert.equal(f.said().length, 0); assert.equal(f.app.chatMsgs.length, 0);
  await f.close();
});

test("an early request that fails is simply asked again when the turn is sent", async () => {
  const f = await mount({ provider: async ({ n }) => n === 1 ? { status: 502, json: { error: "Upstream request failed." } } : { events: [[5, text("It is 26.2 miles.")]] } });
  await f.ask("How far is a marathon"); await f.phase("playing");
  assert.equal(f.log.calls.length, 2); assert.equal(f.app.chatError, "");
  await f.close();
});

/* ---------- local answers and board actions ---------- */

test("a local command is spoken with no model request, and runs once", async () => {
  for (const dryRun of [false, true]) {
    const ran = [];
    const intent = (q, options) => { if (!/^add a step/i.test(q)) return null; if (!options?.dry) ran.push(q); return { reply: "Added: check the auger." }; };
    const f = await mount({ provider: plain("never"), intent, dryRun });
    await f.ask("Add a step check the auger"); await f.phase("playing");
    assert.deepEqual(ran, ["Add a step check the auger"]);
    assert.equal(f.log.calls.length, 0);
    assert.deepEqual(f.said(), ["Added: check the auger."]);
    const saved = f.app.chatMsgs.at(-1);
    assert.deepEqual([saved.role, saved.local, saved.model, saved.status], ["assistant", true, undefined, "complete"]);
    await f.close();
  }
});

test("board actions are applied after the answer and never shown or spoken", async () => {
  const f = await mount({ provider: async () => ({ events: [[5, text("Good plan. I put it on today.\n")], [30, text("@")], [5, text("@step add Check the auger\n@@win Sold two rentals")]] }) });
  await f.ask("I should check the auger before Saturday"); await f.phase("playing"); await f.phase("listening");
  assert.ok(!f.said().join(" ").includes("@@") && !f.said().join(" ").includes("step add"));
  assert.ok(f.log.shown.every((t) => !t.includes("@")));
  const saved = f.app.chatMsgs.at(-1);
  assert.equal(saved.content, "Good plan. I put it on today.");
  assert.deepEqual(saved.actions, ["step add Check the auger", "win Sold two rentals"]);
  await f.close();
  const cut = await mount({ provider: async () => ({ stop: "max_tokens", events: [[5, text("Half.\n@@step add Half a st")]] }) });
  await cut.app.sendCommand("Plan my week");
  assert.equal(cut.app.chatMsgs.at(-1).actions, undefined, "an unfinished answer changes nothing");
  assert.equal(cut.app.chatMsgs.at(-1).content, "Half.");
  await cut.close();
});

/* ---------- models, deep search ---------- */

test("an unknown model ID falls back once to the same family, then remembers", async () => {
  const refusal = { 1: { status: 404, json: { type: "error", error: { type: "not_found_error", message: "model: claude-opus-5-6" } } } };
  const f = await mount({ provider: async ({ n }) => refusal[n] || { events: [[2, text("Hello.")]] } });
  assert.equal(await f.app.sendCommand("Hi there"), "Hello.");
  assert.equal(await f.app.sendCommand("Hi again"), "Hello.");
  assert.deepEqual(f.log.calls.map((c) => c.body.model), ["claude-opus-5-6", "claude-opus-5-5", "claude-opus-5-5"]);
  await f.close();
  const old = await mount({ provider: async ({ n }) => n === 1 ? { status: 400, json: { error: "Model not allowed." } } : { events: [[2, text("Hello.")]] } });
  assert.equal(await old.app.sendCommand("Hi there"), "Hello."); assert.equal(old.log.calls.length, 2);
  await old.close();
  for (const [status, message] of [[400, "messages: text content blocks must be non-empty"], [529, "model: claude-opus-5-6 overloaded"], [400, "the model output was blocked"]]) {
    const no = await mount({ provider: async () => ({ status, json: { error: { message } } }) });
    assert.equal(await no.app.sendCommand("Hi there"), null); assert.equal(no.log.calls.length, 1, message);
    await wait(2); assert.equal(no.app.chatError, message);
    await no.close();
  }
});

test("deep search is typed only: larger budget, his model, High effort", async () => {
  const f = await mount({ provider: plain("Two sources agree."), prefs: { chatModel: "claude-fable-5-2", chatEffort: "low" } });
  await f.app.sendCommand("Compare the two new augers", { deep: true });
  const sent = f.log.calls[0].body;
  assert.deepEqual([sent.web_research, sent.model, sent.output_config.effort, sent.max_tokens], ["deep", "claude-fable-5-2", "high", 16000]);
  assert.ok(prompt(f.log.calls[0]).includes("Deep search:"));
  assert.match(f.app.chatMsgs.at(-1).content, /couldn't verify that on the live web/, "an answer without sources is not passed off as research");
  await f.app.sendCommand("And in plain words?");
  assert.equal(f.log.calls[1].body.web_research, true); assert.equal(f.log.calls[1].body.output_config.effort, "low");
  await f.app.sendCommand("Compare the augers", { deep: true, voiceSignal: new AbortController().signal });
  assert.equal(f.log.calls[2].body.web_research, true, "never in voice");
  await f.close();
});

/* ---------- past chats ---------- */

test("past chats can be kept, listed, opened and deleted", async () => {
  const f = await mount({ provider: plain("Sure.") });
  await f.app.sendCommand("First chat about ice houses"); f.app.newChat(); await wait(2);
  await f.app.sendCommand("Second chat about pontoons"); await wait(2);
  assert.equal(f.app.chatArchive.length, 1);
  assert.equal(f.app.openArchived(0), true); await wait(2);
  assert.equal(f.app.chatMsgs[0].content, "First chat about ice houses");
  assert.deepEqual(f.app.chatArchive.map((c) => c.messages[0].content), ["Second chat about pontoons"], "the open one was put away, the opened one left the list");
  assert.deepEqual(f.storage.get("ember-chat-archive").map((c) => c.messages[0].content), ["Second chat about pontoons"]);
  await f.app.sendCommand("More on that"); await wait(2);
  assert.equal(f.app.chatMsgs[0].content, "First chat about ice houses", "it is not cleared as an old chat at the next question");
  assert.equal(f.app.openArchived(5), false); assert.equal(f.app.deleteArchived(5), false);
  assert.equal(f.app.deleteArchived(0), true); await wait(2);
  assert.equal(f.app.chatArchive.length, 0); assert.deepEqual(f.storage.get("ember-chat-archive"), []);
  f.app.touch(11 * 60 * 1000); await f.app.sendCommand("A new day"); await wait(2);
  assert.equal(f.app.chatMsgs[0].content, "A new day"); assert.equal(f.app.chatArchive.length, 1);
  await f.close();
});

/* ---------- talking over her ---------- */

const talk = "The pontoon in slip 3 is booked from 10 to 4. The turnover is set for 2. Two calls came in tonight. Nothing needs a reply.";
const chatty = (extra = {}) => mount({ userAgent: MAC_CHROME, secondsPerChar: 0.02, provider: async ({ n }) => ({ events: [[5, text(n === 1 ? talk : "Sunday is open.")]] }), ...extra });
const ear = async (f) => { await f.until(() => f.voice.talkOverState === "listening", 3000, "the second microphone"); return f.mic(); };

test("he talks over her: she stops, and his words are the next turn", async () => {
  const f = await chatty(); assert.equal(f.voice.talkOverState, "ready");
  await f.ask("Tell me something useful"); await f.phase("playing");
  const second = await ear(f);
  assert.ok(second.track, "the second recognizer gets the echo-cancelled track");
  second.hear("The pontoon in slip three", false); await wait(20);
  assert.equal(f.voice.phase, "playing", "her own voice does not stop her");
  second.hear("The pontoon in slip three wait what about", false); await wait(5);
  assert.equal(f.voice.phase, "listening"); assert.equal(f.audio.paused, true); assert.equal(f.voice.draft, "wait what about");
  assert.equal(f.log.recs.length, 2, "the same recognizer carries on, so no words are lost");
  second.hear("The pontoon in slip three wait what about Sunday"); await f.phase("playing");
  assert.equal(lastWords(f.log.calls.at(-1)), "wait what about Sunday");
  assert.equal(f.log.tracks[0].readyState, "ended", "the first track is released once his turn is sent");
  assert.ok(f.traces().some((t) => t.outcome === "interrupted"));
  await f.phase("listening", 10000);
  assert.ok(f.log.tracks.every((t) => t.readyState === "ended"), "no track stays open after she finishes");
  assert.ok(f.traces().some((t) => t.trigger === "talk-over" && t.outcome === "spoke"));
  await f.close();
});

test("one breath of hers across three clips never stops her, and the trace counts a real cut without its words", async () => {
  const first = "It's 14° in Detroit Lakes this morning.", more = "The wind stays out of the northwest at 12 mph through noon and then swings around to the south for the rest of the afternoon, so the west side of Pelican stays calm. After that it picks up to 20 mph and the snow starts around 3:30 PM, with two inches by dark and a low of -4° before it clears out on Saturday morning.";
  const f = await chatty({ secondsPerChar: 0.012, provider: async ({ n }) => ({ events: [[5, text(n === 1 ? `${first} ${more}` : "Sunday is open.")]] }) });
  await f.ask("Tell me something useful"); await f.phase("playing");
  const second = await ear(f);
  second.hear("it's fourteen degrees in Detroit Lakes this morning", false); await wait(20); assert.equal(f.voice.phase, "playing");
  await f.until(() => f.log.plays.length >= 3, 9000, "the third clip"); assert.equal(f.voice.phase, "playing");
  const breath = "it's fourteen degrees in Detroit Lakes this morning the wind stays out of the northwest at twelve miles an hour through noon and then swings around to the south";
  second.hear(breath, false); await wait(20);
  assert.equal(f.voice.phase, "playing", "her opening words are still hers when a later clip plays");
  second.hear(`${breath} for the rest of the afternoon wait what about Sunday`, false); await wait(20);
  assert.equal(f.voice.phase, "listening"); assert.equal(f.voice.draft, "wait what about Sunday");
  const cut = f.traces().find((t) => t.outcome === "interrupted").cut;
  assert.equal(cut.own, 4); assert.ok(cut.heard > 30 && cut.ms > 0); assert.deepEqual(Object.keys(cut).sort(), ["heard", "ms", "own"]);
  await f.close();
});

test("stop said over her ends the conversation and releases the microphone", async () => {
  const f = await chatty(); await f.ask("Tell me something useful"); await f.phase("playing");
  const second = await ear(f); second.hear("stop", false); await wait(5);
  assert.equal(f.audio.paused, true, "quiet at once");
  second.hear("Stop."); await wait(30);
  assert.equal(f.voice.conversation, false); assert.equal(f.voice.phase, "ready"); assert.equal(f.log.calls.length, 1);
  assert.ok(f.log.recs.every((r) => !r.active) && f.log.tracks.every((t) => t.readyState === "ended"));
  await f.close();
});

test("wait alone quiets her and is not sent as a question", async () => {
  const f = await chatty(); await f.ask("Tell me something useful"); await f.phase("playing");
  const second = await ear(f); second.hear("wait"); await wait(2300);
  assert.equal(f.voice.phase, "listening"); assert.equal(f.log.calls.length, 1);
  second.hear("what about Sunday"); await f.phase("playing");
  assert.equal(lastWords(f.log.calls.at(-1)), "wait what about Sunday");
  await f.close();
});

test("with the setting off, no microphone opens while she speaks", async () => {
  for (const options of [{ prefs: { talkOver: "off" } }, { userAgent: LINUX_CHROME }, { userAgent: IPHONE }, { userAgent: MAC_CHROME.replace("143", "134") }]) {
    const f = await chatty(options); assert.equal(f.app.talkOver, "off"); assert.equal(f.voice.talkOverState, "off");
    await f.ask("Tell me something useful"); await f.phase("playing"); await f.phase("listening", 10000);
    assert.equal(f.log.tracks.length, 0); assert.equal(f.log.micOpenDuringPlay, 0); assert.equal(f.log.recs.length, 2);
    await f.close();
  }
});

test("a browser that cannot do it falls back to the tap without a word", async () => {
  for (const options of [{ trackThrows: true }, { getUserMedia: async () => { throw new DOMException("no", "NotAllowedError"); } }]) {
    const f = await chatty(options); await f.ask("Tell me something useful"); await f.phase("playing");
    await f.until(() => f.voice.talkOverState === "unsupported");
    assert.equal(f.voice.phase, "playing", "she keeps talking"); assert.ok(f.log.tracks.every((t) => t.readyState === "ended"));
    f.voice.interrupt(); await f.phase("listening"); assert.equal(f.audio.paused, true);
    await f.close();
  }
  const phone = await chatty({ userAgent: IPHONE, prefs: { talkOver: "on" } });
  assert.equal(phone.voice.talkOverState, "unsupported"); await phone.close();
});

test("her last word closes the second microphone even if it was still opening", async () => {
  let release; const tracks = [];
  const f = await chatty({ secondsPerChar: 0.0005, getUserMedia: () => new Promise((resolve) => { release = () => { const t = { stop() { this.ended = true; } }; tracks.push(t); resolve({ getTracks: () => [t], getAudioTracks: () => [t] }); }; }) });
  await f.ask("Tell me something useful"); await f.phase("playing"); await f.phase("listening");
  release(); await wait(20);
  assert.equal(tracks[0].ended, true); assert.equal(f.log.recs.length, 2); assert.equal(f.log.recs[1].track, null);
  await f.close();
});

test("the second microphone opens while she is still thinking, never once her sound has started", async () => {
  const devices = [{ kind: "audioinput", deviceId: "default", label: "Default - MacBook Pro Microphone (Built-in)" }, { kind: "audiooutput", deviceId: "default", label: "Default - LG UltraFine Display Audio (043e:9a40)" }, { kind: "audiooutput", deviceId: "b", label: "MacBook Pro Speakers (Built-in)" }];
  const f = await chatty({ devices });
  await f.ask("Tell me something useful"); await f.phase("thinking");
  assert.equal(f.log.tracks.length, 1, "it opens when his words are sent"); assert.equal(f.log.recs.filter((r) => r.active).length, 0, "and nothing listens yet");
  await f.phase("playing");
  assert.ok(f.log.tracks[0].at < f.log.plays[0].at, "open before the first clip played");
  const second = await ear(f); assert.equal(second.track, f.log.tracks[0], "the recognizer takes the microphone that was already open");
  await f.until(() => f.log.plays.length >= 2, 9000, "the second clip"); await wait(20);
  assert.equal(f.log.tracks.length, 1, "a later clip opens no new microphone");
  await f.phase("listening", 10000);
  const trace = f.traces().find((t) => t.outcome === "spoke");
  assert.ok(trace.ear.lead > 0, `open ${trace.ear.lead} ms before her first sound`); assert.equal(trace.ear.rate, 48000); assert.equal(trace.ear.aec, true);
  assert.deepEqual(trace.dev, { in: "built-in", out: "display" }, "the kind of device, never its name");
  assert.ok(!JSON.stringify(trace).includes("UltraFine"));
  await f.close();
});

test("a reply that never plays lets go of the microphone it opened", async () => {
  const quiet = (f) => f.log.tracks.length === 1 && f.log.tracks[0].readyState === "ended" && f.log.recs.every((r) => !r.active) && f.voice.talkOverState !== "listening";
  // Stopped while she was still thinking.
  let f = await chatty({ provider: async () => ({ headersMs: 400, events: [[5, text(talk)]] }) });
  await f.ask("Tell me something useful"); await f.phase("thinking"); assert.equal(f.log.tracks[0].readyState, "live");
  f.voice.stop(); await wait(30); assert.ok(quiet(f), "Stop"); await f.close();
  // Every voice refused.
  f = await chatty({ prefs: { spokenVoice: "elevenlabs-lauren" }, speech: () => ({ status: 503 }) });
  await f.ask("Tell me something useful"); await f.until(() => f.voice.phase === "ready" && !f.voice.conversation, 8000, "speech to fail"); await wait(20);
  assert.ok(quiet(f), "speech failed"); await f.close();
  // The answer itself failed.
  f = await chatty({ provider: async () => ({ status: 500, json: { type: "error", error: { type: "api_error", message: "down" } } }) });
  await f.ask("Tell me something useful"); await f.until(() => f.voice.phase === "ready" && !f.voice.conversation, 20000, "the reply to fail"); await wait(20);
  assert.ok(quiet(f), "reply failed"); await f.close();
});

test("a device is logged as a kind, never by its name", () => {
  const kinds = { "Default - MacBook Pro Speakers (Built-in)": "built-in", "AirPods Pro (Bluetooth)": "bluetooth", "LG UltraFine Display Audio (043e:9a40)": "display", "DELL U2723QE (DisplayPort)": "display", "USB Audio Device (0d8c:0014)": "usb", "BlackHole 2ch (Virtual)": "virtual", "Scarlett 2i2": "other", "": "unnamed" };
  for (const [label, kind] of Object.entries(kinds)) assert.equal(pure.deviceKind(label), kind, label);
});

/* ---------- simulated timing ---------- */

test("simulated timing: the levers together, one provider with fixed delays", async () => {
  // Delays from Workers Logs of 2026-11: connector set-up 1.8 s for four connectors,
  // model's first words 1.9 s after that, 0.6 s for the first clip. The provider is the
  // same in both columns; only Fast replies changes. It does not model Sonnet answering
  // sooner than Opus, or a cached prompt, so neither is claimed here.
  const SET_UP = 1800, FIRST_WORDS = 1900, CLIP = 600;
  const provider = async ({ servers: attached, body }) => ({ headersMs: attached.length * SET_UP / 4, events: [
    [FIRST_WORDS, [...(/calendar/.test(body.messages.at(-1).content) ? tool(attached.at(-1)) : []), text("Tomorrow looks good for the morning trip on Pelican, ")]],
    [350, text("with a light south wind and no rain before noon.")]] });
  const rows = [];
  for (const [question, words] of [["no lookup", "How far is a marathon"], ["calendar", "What's on my calendar tomorrow"]]) {
    const row = { question };
    for (const [name, voiceFast] of [["before", false], ["after", true]]) {
      const f = await mount({ provider, ttsMs: CLIP, prefs: { voiceFast } });
      const spoke = await f.ask(words);
      await f.until(() => f.log.plays.some((p) => p.text?.startsWith("Tomorrow")), 15000);
      row[name + "Ms"] = Math.round(f.log.plays.find((p) => p.text?.startsWith("Tomorrow")).at - spoke);
      await f.close();
    }
    row.savedMs = row.beforeMs - row.afterMs; rows.push(row);
  }
  console.log("SIMULATED, not a device measurement: last word to first sound of the answer");
  console.table(rows);
  for (const row of rows) assert.ok(row.savedMs > 1000, JSON.stringify(row));
});

/* ---------- the voice she starts with (2026-12-23) ---------- */
const TWO = "The boat is ready for the morning and the lake is flat. The second thing is the ice house, which still needs propane before anyone sleeps in it.";
const voices = (f) => f.log.tts.map((c) => c.voice).join();

test("Ember is Declan unless he chose another voice, and the manner line never lengthens an answer", async () => {
  const f = await mount({ provider: plain("The lake is flat.") });
  await f.ask("How is the lake"); await f.phase("playing");
  assert.equal(voices(f), "elevenlabs-declan"); assert.equal(f.voice.standIn, "");
  assert.match(prompt(f.log.calls[0]), /Manner: calm, low and dry/);
  assert.match(prompt(f.log.calls[0]), /It never adds a sentence, never blurs a fact/);
  await f.close();
  const typed = await mount({ provider: plain("The lake is flat.") });
  await typed.app.sendCommand("How is the lake");
  assert.doesNotMatch(prompt(typed.log.calls[0]), /Manner:/);
  await typed.close();
  const aria = await mount({ provider: plain("The lake is flat."), prefs: { spokenVoice: "en-US-AriaNeural" } });
  await aria.ask("How is the lake"); await aria.phase("playing");
  assert.equal(voices(aria), "en-US-AriaNeural"); await aria.close();
});

test("out of credits: another man says the same words at once, and the next turn doesn't knock again", async () => {
  const f = await mount({ provider: plain("The lake is flat."), speech: ({ voice }) => voice.startsWith("elevenlabs") ? { status: 502 } : null });
  await f.ask("How is the lake"); await f.phase("playing");
  assert.equal(f.log.ttsRefused.length, 1); assert.equal(voices(f), "en-US-ChristopherNeural");
  assert.equal(f.log.tts[0].text, f.log.ttsRefused[0].text); assert.equal(f.voice.standIn, "elevenlabs-declan");
  await f.phase("listening", 10000); f.mic().hear("And the wind"); await f.until(() => f.log.tts.length === 2);
  assert.equal(f.log.ttsRefused.length, 1, "a voice that just refused rests");
  await f.close();
});

test("a voice that hangs costs a few seconds, not the conversation", async () => {
  const f = await mount({ provider: plain("The lake is flat."), speech: ({ voice }) => voice.startsWith("elevenlabs") ? { never: true } : null });
  const from = await f.ask("How is the lake"); await f.phase("playing", 9000);
  assert.equal(voices(f), "en-US-ChristopherNeural");
  assert.ok(f.log.plays[0].at - from < 6500, `spoke after ${Math.round(f.log.plays[0].at - from)} ms`);
  await f.close();
});

test("a voice he picked from the list, with no stand-in, still says so and stops", async () => {
  const f = await mount({ provider: plain("The lake is flat."), prefs: { spokenVoice: "elevenlabs-lauren" }, speech: () => ({ status: 503 }) });
  await f.ask("How is the lake"); await f.until(() => /ElevenLabs is unavailable/.test(f.voice.note));
  assert.equal(f.log.tts.length, 0); assert.equal(f.log.ttsRefused.length, 1); await f.close();
});

test("Hear her plays one line and is never kept as the answer", async () => {
  const f = await mount({ provider: plain(TWO) });
  f.voice.sample(); await f.phase("playing");
  assert.match(f.log.tts[0].text, /merely smoking/); assert.equal(f.log.calls.length, 0, "no question is sent");
  await f.phase("ready", 5000);
  await f.ask("What is open"); await f.phase("playing"); await f.until(() => f.log.tts.length > 1);
  assert.doesNotMatch(f.log.tts.slice(1).map((c) => c.text).join(" "), /smoking/); await f.close();
});

test("two men, two voices: a whole reply stays with the man who took the turn", async () => {
  let who = "commander"; const men = { commander: { id: "commander", title: "The commander", voice: "elevenlabs-michael" }, deputy: { id: "deputy", title: "The deputy", voice: "elevenlabs-jerry" } };
  const pick = (q) => men[/^deputy/i.test(q) ? "deputy" : "commander"], crew = { now: () => men[who], for: pick, turn: (q) => { who = pick(q).id; return men[who]; } };
  const f = await mount({ provider: plain(TWO), crew, prefs: { spokenVoice: "en-US-AriaNeural" } });
  await f.ask("Deputy what is left to do"); await f.phase("playing"); who = "commander";      // he taps the other window while this one talks
  await f.until(() => f.log.tts.length >= 2);
  assert.deepEqual([...new Set(f.log.tts.map((c) => c.voice))], ["elevenlabs-jerry"]);
  assert.match(prompt(f.log.calls[0]), /Manner: deputy/); assert.doesNotMatch(prompt(f.log.calls[0]), /Manner: calm/); assert.equal(f.app.chatMsgs.at(-1).by, "deputy");
  await f.phase("listening", 10000); f.mic().hear("Commander is it enough"); const n = f.log.tts.length; await f.until(() => f.log.tts.length > n);
  assert.equal(f.log.tts.at(-1).voice, "elevenlabs-michael"); await f.close();
  const typed = await mount({ provider: plain("Copy."), crew }); await typed.app.sendCommand("Deputy what is left"); assert.equal(typed.app.chatMsgs.at(-1).by, "deputy"); assert.match(prompt(typed.log.calls[0]), /Manner: deputy/); await typed.close();
});

test("a man's voice that fails is stood in for by a man, never by Ember", async () => {
  const man = { id: "commander", title: "The commander", voice: "elevenlabs-michael" }, crew = { now: () => man, for: () => man, turn: () => man };
  const f = await mount({ provider: plain("Copy that."), crew, speech: ({ voice }) => voice.startsWith("elevenlabs") ? { status: 502 } : null });
  await f.ask("How is the lake"); await f.phase("playing"); assert.equal(voices(f), "en-US-ChristopherNeural"); await f.close();
});

test("Declan and Storm speak when chosen, and a man stands in for a man", async () => {
  for (const voice of ["elevenlabs-declan", "elevenlabs-storm"]) {
    const f = await mount({ provider: plain("The lake is flat."), prefs: { spokenVoice: voice } });
    await f.ask("How is the lake"); await f.phase("playing"); assert.equal(voices(f), voice); await f.close();
    const g = await mount({ provider: plain("The lake is flat."), prefs: { spokenVoice: voice }, speech: ({ voice: v }) => v.startsWith("elevenlabs") ? { status: 502 } : null });
    await g.ask("How is the lake"); await g.phase("playing"); assert.equal(voices(g), "en-US-ChristopherNeural"); await g.close();
  }
});

test("Maven, the darker woman, still speaks when chosen, with Aria standing in", async () => {
  const f = await mount({ provider: plain("The lake is flat."), prefs: { spokenVoice: "elevenlabs-maven" }, speech: ({ voice }) => voice.startsWith("elevenlabs") ? { status: 502 } : null });
  await f.ask("How is the lake"); await f.phase("playing"); assert.equal(voices(f), "en-US-AriaNeural"); assert.equal(f.voice.standIn, "elevenlabs-maven"); await f.close();
});
