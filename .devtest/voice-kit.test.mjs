// The portable voice piece (voice-kit/turn-engine.mjs) must stay the same as Ember's own
// rules, and must really be faster than waiting for each step in turn.
import test from "node:test";
import assert from "node:assert/strict";
import * as kit from "../voice-kit/turn-engine.mjs";
import { pure, clipEnd, source, wait } from "./voice-2-harness.mjs";

const SAID = ["", "what's the wind tomorrow", "What time is my first trip?", "I need to call Mike and", "remind me to", "who am I fishing with", "I need to talk to", "so um", "what's the weather like", "I think so", "add a task call Greg", "hey ember, how far is a marathon", "Yes.", "the pontoon in slip three,", "book the bay for seven", "tell me about the", "is it cold", "okay", "Compare three augers.", "wait —"];
test("the pauses are Ember's", () => {
  for (const words of SAID) assert.equal(kit.voicePause(words), pure.voicePause(words), words);
  for (const name of ["PAUSE_DONE_MS", "PAUSE_MS", "PAUSE_SAVE_MS", "PAUSE_MORE_MS", "SPEC_DELAY_MS", "SPEC_MAX_DROPPED", "FIRST_CLIP_MIN", "CLIP_MIN", "CLAUSE_MIN"]) {
    const value = Number(new RegExp(`\\b${name} = (\\d+)`).exec(source)?.[1]);
    assert.equal(kit[name], value, name);
  }
});
test("another assistant's name is not part of the sentence", () => {
  assert.equal(kit.voicePause("hey caddy what time is it", ["caddy"]), kit.PAUSE_DONE_MS);
});
test("the first piece to speak is cut where Ember cuts it", () => {
  const texts = ["The wind is 9 mph from the west. It drops tonight.", "Dr. Smith is at 3 p.m. today", "You have three trips tomorrow, the first one at 6 with four guests, then two more after lunch", "1. Call Greg. 2. Pay", "At 10:30, 1,000 people", "Short", "A line\nand another"];
  for (const text of texts) for (const [min, first, clause] of [[1, true, 45], [160, false, 45], [1, true, 0]]) assert.equal(kit.clipEnd(text, min, first, clause), clipEnd(text, min, first, clause), text);
});

// One pretend provider for both ways: 1.9 s to the first words, 1 s to write the rest,
// 0.6 s to make a sound. Scaled down ten times.
const REPLY = "It is about 26 miles. People run it in around four hours, and the fastest take a little over two.";
const world = (log) => ({
  ask: async (words, { signal, onText }) => {
    log.push(["ask", words, Date.now()]);
    await wait(190); if (signal.aborted) throw new DOMException("aborted", "AbortError");
    onText("It is about 26 miles. People run"); await wait(100);
    if (signal.aborted) throw new DOMException("aborted", "AbortError");
    onText(REPLY); return REPLY;
  },
  clip: async (text) => { await wait(60); return text; },
  play: async (sound) => { log.push(["play", sound, Date.now()]); await wait(20); },
});
const scaled = (fn, ms) => setTimeout(fn, ms / 10);

test("an early start and the first sentence bring the sound forward", async () => {
  const log = [], t0 = Date.now();
  const turn = kit.createTurn({ ...world(log), schedule: scaled });
  turn.heard("how far is a marathon", true);
  assert.equal(await turn.reply, REPLY);
  const asks = log.filter(([k]) => k === "ask"), plays = log.filter(([k]) => k === "play");
  assert.equal(asks.length, 1, "the early request is the turn's request");
  assert.equal(plays.map(([, s]) => s).join(" "), REPLY);
  const quick = plays[0][2] - t0;
  // One step after another: full pause, whole reply, whole sound.
  const w = world([]), t1 = Date.now();
  await wait(110); await w.clip(await w.ask("x", { signal: new AbortController().signal, onText() {} }));
  const slow = Date.now() - t1;
  assert.ok(quick < slow - 100, `first sound ${quick} ms, one after another ${slow} ms`);
});
test("more words cancel the early request, and two guesses are the limit", async () => {
  const log = [], events = [];
  const turn = kit.createTurn({ ...world(log), schedule: scaled, onEvent: (name) => events.push(name) });
  for (const words of ["what's the wind", "what's the wind tomorrow", "what's the wind tomorrow at noon"]) { turn.heard(words, true); await wait(40); turn.speaking(); }
  turn.heard("what's the wind tomorrow at noon on Pelican", true);
  await turn.reply;
  assert.equal(events.filter((e) => e === "dropped").length, 2);
  assert.equal(log.filter(([k]) => k === "ask").at(-1)[1], "what's the wind tomorrow at noon on Pelican");
});
test("words that act never start early", async () => {
  const events = [];
  const turn = kit.createTurn({ ...world([]), schedule: scaled, mayStartEarly: (w) => !/^book\b/.test(w), onEvent: (name) => events.push(name) });
  turn.heard("book the bay for seven", true); await turn.reply;
  assert.ok(!events.includes("early"));
});
test("stop is silent at once", async () => {
  const log = [];
  const turn = kit.createTurn({ ...world(log), schedule: scaled });
  turn.heard("how far is a marathon", true); await wait(120); turn.stop();
  assert.equal(await turn.reply, null); await wait(300);
  assert.equal(log.filter(([k]) => k === "play").length, 0);
});
