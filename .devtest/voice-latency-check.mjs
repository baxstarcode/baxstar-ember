// Voice turn latency: end of speech → first audible reply, on the real rendered
// app. The model stream and Jenny's TTS are deterministic SIMULATIONS with fixed,
// stated timings, so two builds can be compared fairly. They are not live numbers:
// real Opus thinking time, Edge TTS synthesis time and device audio start are
// measured only on Brady's phone/Mac.
//   node .devtest/voice-latency-check.mjs            (this checkout)
//   EMBER_ROOT=/path/to/other/build node .devtest/voice-latency-check.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from './console-browser.mjs';

const root = path.resolve(process.env.EMBER_ROOT || new URL("..", import.meta.url).pathname);
const MODEL = { firstTokenMs: 2500, charsPerSecond: 280 };   // assumed reply stream
// A calendar question gets a real lookup before the answer (the live-data guard
// holds Jenny until the connector result): the tool result lands at toolResultMs.
const TOOL = { resultMs: 1800 };
const TTS = { baseMs: 350, msPerChar: 2.5 };                  // assumed synthesis time
const SPEECH_CHARS_PER_SECOND = 15;                           // clip duration
const REPLY = "Your next trip is tomorrow at 6 AM on Detroit Lake with a party of four. " +
  "The pontoon in slip 3 is booked from 10 to 4, and the turnover is set for 2. " +
  "Two voicemails came in tonight: one asks about a 3-day pontoon rental for the 18th, and one is a missed call with no message. " +
  "Your inbox has a FareHarbor booking confirmation and a parent asking to switch Tech Camp sessions. " +
  "Nothing needs a reply before your first trip.";

const PREINSTALLED = "/opt/pw-browsers/chromium";
const executablePath = process.env.CHROME_PATH || (fs.existsSync(PREINSTALLED) ? PREINSTALLED : undefined);
const browser = await chromium.launch(executablePath ? { executablePath } : {});
const CLAIM = "Sarah wanted to move Saturday's charter to 9. She said so in her voicemail. She would like a call back today. She also asked about the pontoon. She sounded happy.";
async function measure(run, scenario = "latency", voice) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  await page.addInitScript(({ MODEL, TTS, REPLY, SPEECH_CHARS_PER_SECOND, TOOL, SCENARIO, CLAIM }) => {
    localStorage.getItem("ember2-voice") ?? localStorage.setItem("ember2-voice", JSON.stringify({ dark: 1, spokenVoice: "en-US-AriaNeural" }));
    window.recs = []; window.marks = {};
    class Rec {
      start() { this.active = true; recs.push(this); setTimeout(() => this.onstart?.(), 0); }
      stop() { this.active = false; setTimeout(() => this.onend?.(), 0); }
      abort() { this.stop(); }
    }
    window.SpeechRecognition = Rec; window.webkitSpeechRecognition = undefined;
    window.say = (text) => { const v = [{ transcript: text }]; v.isFinal = true; marks.speechEnd = performance.now(); recs.at(-1).onresult?.({ results: [v], resultIndex: 0 }); };
    Object.defineProperty(navigator, "wakeLock", { value: { request: async () => Object.assign(new EventTarget(), { release: async () => {} }) } });
    function wav(seconds) {
      const rate = 8000, n = Math.max(1, Math.round(seconds * rate)), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const w = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
      w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
      for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.sin(i / rate * 440 * 2 * Math.PI) * 500), true);
      return new Blob([buf], { type: "audio/wav" });
    }
    const realFetch = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const url = new URL(typeof input === "string" ? input : input.url, location.href);
      if (url.pathname === "/api/connectors/status") return Response.json({ connectors: {} });
      if (url.pathname === "/api/tts") {
        const { text, voice } = JSON.parse(init.body);
        marks.ttsCalls = (marks.ttsCalls || 0) + 1;
        (marks.ttsTexts ||= []).push(text);
        (marks.ttsVoices ||= []).push(voice);
        if (init.signal?.aborted) throw new DOMException("aborted", "AbortError");
        marks.firstTtsRequest ??= performance.now();
        await new Promise((r) => setTimeout(r, TTS.baseMs + TTS.msPerChar * text.length));
        if (SCENARIO === "clipfail" && marks.ttsTexts.indexOf(text) === 2) {
          marks.speechFailure = performance.now();
          return Response.json({ error: "Fixture speech failure" }, { status: 502 });
        }
        marks.firstTtsReply ??= performance.now();
        const headers = { "Content-Type": "audio/wav" };
        if (voice === "elevenlabs") headers["X-Ember-TTS-Provider"] = "elevenlabs";
        return new Response(wav(text.length / SPEECH_CHARS_PER_SECOND), { headers });
      }
      if (url.pathname === "/api/messages") {
        const body = JSON.parse(init.body);
        marks.sent = performance.now();
        if (!body.stream) return Response.json({ content: [{ type: "text", text: REPLY }], stop_reason: "end_turn" });
        const enc = new TextEncoder(), sse = (o) => enc.encode(`event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`);
        const stream = new ReadableStream({
          async start(ctl) {
            const wait = (ms) => new Promise((r) => setTimeout(r, ms));
            ctl.enqueue(sse({ type: "message_start", message: { model: body.model } }));
            if (["intro", "tinytools", "symbol"].includes(SCENARIO)) {
              let index = 0;
              const text = value => { ctl.enqueue(sse({type:"content_block_start",index,content_block:{type:"text",text:""}})); ctl.enqueue(sse({type:"content_block_delta",index,delta:{type:"text_delta",text:value}})); ctl.enqueue(sse({type:"content_block_stop",index:index++})); };
              const tool = id => { ctl.enqueue(sse({type:"content_block_start",index,content_block:{type:"mcp_tool_use",id,name:"read_file_content",server_name:"gdrive",input:{}}})); ctl.enqueue(sse({type:"content_block_stop",index:index++})); ctl.enqueue(sse({type:"content_block_start",index,content_block:{type:"mcp_tool_result",tool_use_id:id,is_error:false,content:[]}})); ctl.enqueue(sse({type:"content_block_stop",index:index++})); };
              if (SCENARIO === "intro") {
                text("Sure. Let me check your files."); await wait(900); tool("drive1");
                text("You have three proposals in Drive. The newest is the Sallie dock plan. It was edited Tuesday. Mike left two comments. Sarah has not opened it.");
              } else if (SCENARIO === "tinytools") {
                tool("drive1"); text("Yes. No. "); await wait(900); tool("drive2");
                text("Maybe. Certainly. A fifth sentence must stay on screen.");
              } else { text("🔥\n"); await wait(600); text("Take a short walk to clear your head. Drink some water. Rest your eyes. Then come back. A fifth sentence stays on screen."); }
              ctl.enqueue(sse({type:"message_delta",delta:{stop_reason:"end_turn"}})); ctl.enqueue(sse({type:"message_stop"})); ctl.close(); return;
            }
            if (SCENARIO === "short" || SCENARIO === "abbrev") {
              await wait(MODEL.firstTokenMs);
              marks.firstToken = performance.now();
              ctl.enqueue(sse({ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }));
              ctl.enqueue(sse({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: SCENARIO === "short" ? "Yes. " : "Dr. " } }));
              if (SCENARIO === "abbrev") {
                await wait(300);
                ctl.enqueue(sse({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Smith agrees. " } }));
              }
              await wait(1800);
              ctl.enqueue(sse({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "A short walk is a good way to take a break and clear your head." } }));
              marks.lastToken = performance.now();
              ctl.enqueue(sse({ type: "content_block_stop", index: 0 }));
              ctl.enqueue(sse({ type: "message_delta", delta: { stop_reason: "end_turn" } }));
              ctl.enqueue(sse({ type: "message_stop" })); ctl.close(); return;
            }
            if (SCENARIO === "caveat") {
              // No lookup at all: an unverified claim, streamed as plain text.
              ctl.enqueue(sse({ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }));
              for (let i = 0; i < CLAIM.length; i += 14) { ctl.enqueue(sse({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: CLAIM.slice(i, i + 14) } })); await wait(10); }
              ctl.enqueue(sse({ type: "content_block_stop", index: 0 }));
              ctl.enqueue(sse({ type: "message_delta", delta: { stop_reason: "end_turn" } }));
              ctl.enqueue(sse({ type: "message_stop" }));
              ctl.close();
              return;
            }
            let block = 0;
            if (SCENARIO === "narration") {
              // The model narrates before its lookup; that line must never be read out.
              ctl.enqueue(sse({ type: "content_block_start", index: block, content_block: { type: "text", text: "" } }));
              ctl.enqueue(sse({ type: "content_block_delta", index: block, delta: { type: "text_delta", text: "Let me check your calendar for tomorrow." } }));
              ctl.enqueue(sse({ type: "content_block_stop", index: block++ }));
            }
            await wait(TOOL.resultMs);
            ctl.enqueue(sse({ type: "content_block_start", index: block, content_block: { type: "mcp_tool_use", id: "t1", name: "list_events", server_name: "calendar", input: {} } }));
            ctl.enqueue(sse({ type: "content_block_stop", index: block++ }));
            ctl.enqueue(sse({ type: "content_block_start", index: block, content_block: { type: "mcp_tool_result", tool_use_id: "t1", is_error: false, content: [] } }));
            ctl.enqueue(sse({ type: "content_block_stop", index: block++ }));
            marks.toolResult = performance.now();
            if (SCENARIO === "twotools") {
              // Two lookups in one turn: the cap must count across both answers.
              const A = "You have three events today. A 6 AM charter. A noon lunch. A 3 PM call. A 5 PM dinner. Let me also check your email.";
              const B = "You have two new emails. Mike asked about Sunday. Sarah wants a refund. Tom sent photos.";
              ctl.enqueue(sse({ type: "content_block_start", index: block, content_block: { type: "text", text: "" } }));
              for (let i = 0; i < A.length; i += 14) { ctl.enqueue(sse({ type: "content_block_delta", index: block, delta: { type: "text_delta", text: A.slice(i, i + 14) } })); await wait(10); }
              ctl.enqueue(sse({ type: "content_block_stop", index: block++ }));
              ctl.enqueue(sse({ type: "content_block_start", index: block, content_block: { type: "mcp_tool_use", id: "t2", name: "search_threads", server_name: "gmail", input: {} } }));
              ctl.enqueue(sse({ type: "content_block_stop", index: block++ }));
              ctl.enqueue(sse({ type: "content_block_start", index: block, content_block: { type: "mcp_tool_result", tool_use_id: "t2", is_error: false, content: [] } }));
              ctl.enqueue(sse({ type: "content_block_stop", index: block++ }));
              ctl.enqueue(sse({ type: "content_block_start", index: block, content_block: { type: "text", text: "" } }));
              for (let i = 0; i < B.length; i += 14) { ctl.enqueue(sse({ type: "content_block_delta", index: block, delta: { type: "text_delta", text: B.slice(i, i + 14) } })); await wait(10); }
              ctl.enqueue(sse({ type: "content_block_stop", index: block++ }));
              ctl.enqueue(sse({ type: "message_delta", delta: { stop_reason: "end_turn" } }));
              ctl.enqueue(sse({ type: "message_stop" }));
              ctl.close();
              return;
            }
            await wait(MODEL.firstTokenMs - TOOL.resultMs);
            marks.firstToken = performance.now();
            ctl.enqueue(sse({ type: "content_block_start", index: block, content_block: { type: "text", text: "" } }));
            for (let i = 0; i < REPLY.length; i += 14) {
              ctl.enqueue(sse({ type: "content_block_delta", index: block, delta: { type: "text_delta", text: REPLY.slice(i, i + 14) } }));
              await wait(14 / MODEL.charsPerSecond * 1000);
            }
            marks.lastToken = performance.now();
            ctl.enqueue(sse({ type: "message_delta", delta: { stop_reason: "end_turn" } }));
            ctl.enqueue(sse({ type: "message_stop" }));
            ctl.close();
          },
        });
        return new Response(stream, { headers: { "Content-Type": "text/event-stream" } });
      }
      return realFetch(input, init);
    };
    document.addEventListener("playing", () => { marks.firstAudio ??= performance.now(); (marks.playTimes ||= []).push(performance.now()); marks.plays = (marks.plays || 0) + 1; }, true);
  }, { MODEL, TTS, REPLY, SPEECH_CHARS_PER_SECOND, TOOL, SCENARIO: scenario, CLAIM });
  const origin = "https://ember.baxstarfishing.com";
  await page.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== origin) return route.abort();
    const file = path.resolve(root, u.pathname === "/" ? "index.html" : u.pathname.slice(1));
    if (!file.startsWith(root + path.sep)) return route.abort();
    try { await route.fulfill({ path: file }); } catch { await route.abort(); }
  });
  await page.goto(origin);
  if (voice) await page.getByRole("combobox", { name: "Spoken voice", exact: true }).selectOption(voice);
  await page.getByRole("button", { name: "Talk to Ember", exact: true }).click();
  await page.locator('[data-voice-phase="listening"]').waitFor();
  await page.evaluate((q) => say(q), ["intro", "tinytools", "symbol"].includes(scenario) ? "Tell me something useful." : ["short", "abbrev"].includes(scenario) ? "Would a short walk be a good break?" : scenario === "caveat" ? "What did Sarah want?" : "What does tomorrow look like?");
  await page.waitForFunction(() => window.marks.firstAudio, null, { timeout: 30000 });
  if (scenario === "latency") {
    // The answer's first clip follows the hold line; play the hold line out.
    await page.waitForFunction(() => window.marks.ttsTexts?.length >= 2, null, { timeout: 30000 });
    for (let i = 0; i < 40 && (await page.evaluate(() => (window.marks.plays || 0) < 2)); i++) {
      await page.locator('audio[aria-label="Ember reply"]').evaluate((a) => { if (a.duration && !a.paused) a.currentTime = a.duration - 0.05; });
      await page.waitForTimeout(100);
    }
  }
  await page.waitForTimeout(200);
  if (scenario === "short" || scenario === "abbrev") {
    await page.waitForFunction(() => window.marks.lastToken);
    const m = await page.evaluate(() => window.marks);
    await context.close();
    return { firstClip: m.ttsTexts[0], firstRequestMs: Math.round(m.firstTtsRequest - m.speechEnd), firstAudioMs: Math.round(m.firstAudio - m.speechEnd), fullTextMs: Math.round(m.lastToken - m.speechEnd), startedBeforeFullText: m.firstAudio < m.lastToken };
  }
  if (scenario === "clipfail") {
    await page.waitForFunction(() => window.marks.speechFailure);
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => ({ phase: document.querySelector('[data-voice-phase]')?.dataset.voicePhase, paused: document.querySelector('audio[aria-label="Ember reply"]').paused, source: document.querySelector('audio[aria-label="Ember reply"]').getAttribute('src'), active: recs.some(r => r.active), recs: recs.length, note: document.querySelector('.voice-status')?.textContent, replyPreserved: document.querySelector('.home-thread')?.textContent.includes('Nothing needs a reply before your first trip.') }));
    await context.close(); return m;
  }
  if (["sequence", "narration", "caveat", "twotools", "intro", "tinytools", "symbol"].includes(scenario)) {
    // Play every clip to its end; the turn must finish and the mic re-arm once.
    for (let i = 0; i < 20 && !(await page.locator('[data-voice-phase="listening"]').count()); i++) {
      await page.locator('audio[aria-label="Ember reply"]').evaluate((a) => { if (a.duration) a.currentTime = a.duration - 0.05; });
      await page.waitForTimeout(400);
    }
    const m = await page.evaluate(() => ({ ...window.marks, recs: recs.length, phase: document.querySelector("[data-voice-phase]")?.dataset.voicePhase, thread: document.querySelector(".home-thread")?.innerText || "" }));
    await context.close();
    return m;
  }
  if (scenario === "stop") {
    await page.getByRole("region", { name: "Ember voice controls" }).getByRole("button", { name: "Stop voice" }).click();
    await page.waitForTimeout(3000);
    const m = await page.evaluate(() => ({ ...window.marks, recs: recs.length, active: recs.some((r) => r.active), paused: document.querySelector('audio[aria-label="Ember reply"]').paused }));
    await context.close();
    return m;
  }
  const m = await page.evaluate(() => window.marks);
  await context.close();
  const at = (k) => (m[k] === undefined ? null : Math.round(m[k] - m.speechEnd));
  const answerAudio = m.ttsTexts?.[0]?.startsWith("One moment") ? m.playTimes?.[1] : m.playTimes?.[0];
  return { run, sent: at("sent"), toolResult: at("toolResult"), firstToken: at("firstToken"), lastToken: at("lastToken"), firstTtsRequest: at("firstTtsRequest"), firstTtsReply: at("firstTtsReply"), firstAudio: at("firstAudio"), answerAudio: answerAudio === undefined ? null : Math.round(answerAudio - m.speechEnd), ttsCalls: m.ttsCalls };
}

async function reviewScenario(scenario, voice) {
  const m = await measure(0, scenario, voice), said = m.ttsTexts.join(" ").replace(/\s+/g," ").trim();
  if (voice) {
    assert.ok(m.ttsVoices.length > 1 && m.ttsVoices.every(requested => requested === voice), "every streamed clip uses the selected voice");
    console.log(`PASS all ${m.ttsVoices.length} streamed clips used ${voice}`);
  }
  console.log(`REVIEW ${scenario}: ${said}`);
  if (scenario === "intro") {
    assert.ok(!said.includes("Let me check your files"), "two-sentence pre-tool narration is skipped");
    assert.equal(said.replace(/^Sure\.\s*/, ""), "You have three proposals in Drive. The newest is the Sallie dock plan. It was edited Tuesday. Mike left two comments.", "all four answer sentences survive a short acknowledgement");
  } else if (scenario === "tinytools") assert.equal(said.replace(/^One moment, checking your files\.\s*/, ""), "Yes. No. Maybe. Certainly.", "a second lookup never resets the cap even after tiny answer sentences");
  else {
    assert.ok(m.ttsTexts.every(t => /[\p{L}\p{N}]/u.test(t)), "decorative-only clips never go to TTS");
    assert.equal(said, "Take a short walk to clear your head. Drink some water. Rest your eyes. Then come back.", "decorations leave all four answer sentences available");
  }
  assert.equal(m.phase, "listening", "review scenario returns to one listening turn");
  assert.equal(m.recs, 2, "review scenario rearms once");
}
try {
  if (process.env.EMBER_REVIEW_SCENARIO) {
    await reviewScenario(process.env.EMBER_REVIEW_SCENARIO, process.env.EMBER_SPOKEN_VOICE);
  } else
  if (process.env.EMBER_SHORT_REPLY_ONLY) {
    console.log(JSON.stringify(await measure(0, "short")));
  } else if (process.env.EMBER_CLIP_FAILURE_ONLY) {
    const failed = await measure(0, "clipfail"); console.log(JSON.stringify(failed));
    assert.ok(failed.paused && failed.source === null && !failed.active && failed.recs === 1, "speech failure silences every clip and leaves the microphone off");
    assert.ok(failed.replyPreserved, "the completed text reply survives the speech failure");
  } else {
  for (const scenario of ["intro", "tinytools", "symbol"]) await reviewScenario(scenario);
  const short = await measure(0, "short"), abbrev = await measure(0, "abbrev");
  assert.equal(short.firstClip, "Yes.", "a complete short first sentence is not held for the next sentence");
  assert.ok(short.startedBeforeFullText, "the short answer starts before the rest is generated");
  assert.equal(abbrev.firstClip, "Dr. Smith agrees.", "an abbreviation is not spoken alone as a sentence");
  const failed = await measure(0, "clipfail");
  assert.ok(failed.paused && failed.source === null && !failed.active && failed.recs === 1, "speech failure silences every clip and leaves the microphone off");
  assert.ok(failed.replyPreserved, "the completed text reply survives the speech failure");
  console.log(`PASS stalled short-opening fixture (1800 ms pause after Yes.): ${short.firstAudioMs}ms to first sound, before full text at ${short.fullTextMs}ms; not a general speedup measurement. Abbreviation kept intact; failed clip silences playback.`);
  const runs = [];
  for (let i = 1; i <= 3; i++) runs.push(await measure(i));
  console.log(`build: ${root}`);
  console.log(`simulated: first token ${MODEL.firstTokenMs}ms, ${MODEL.charsPerSecond} chars/s, TTS ${TTS.baseMs}ms + ${TTS.msPerChar}ms/char, reply ${REPLY.length} chars`);
  console.table(runs);
  const median = (k) => runs.map((r) => r[k]).sort((a, b) => a - b)[1];
  console.log(`median end-of-speech → first answer audio (after the calendar lookup): ${median("answerAudio")}ms`);
  console.log(`median end-of-speech → first audio: ${median("firstAudio")}ms (send ${median("sent")}ms, first token ${median("firstToken")}ms, first TTS request ${median("firstTtsRequest")}ms, first TTS reply ${median("firstTtsReply")}ms)`);
  if (process.env.EMBER_STREAM_CHECKS) {
    await reviewScenario("intro", "elevenlabs");
    const seq = await measure(0, "sequence");
    const said = seq.ttsTexts.join(" ").replace(/\s+/g, " ").trim();
    // The lookup took over 0.9 s, so Jenny first says she is checking; nothing of
    // the answer is spoken before the calendar result arrives.
    // Spoken turn cap (2026-11-14): the 5-sentence reply is spoken only up to its
    // fourth sentence; the rest stays on screen.
    const firstFour = REPLY.match(/[^.!?]+[.!?]/g).slice(0, 4).join("").trim();
    assert.equal(said, ("One moment, checking your calendar. " + firstFour).replace(/\s+/g, " ").trim(), "the hold line, then the first 4 sentences once, in order");
    assert.ok(seq.ttsTexts.every((t) => t.length <= 420), "no clip over the 420-character turn cap");
    assert.ok(seq.thread.includes("Nothing needs a reply before your first trip."), "the full reply stays in the conversation");
    assert.ok(seq.ttsTexts.length >= 2 && seq.plays >= seq.ttsTexts.length, `all ${seq.ttsTexts.length} clips played`);
    assert.equal(seq.phase, "listening", "the conversation hands the turn back after the last clip");
    assert.equal(seq.recs, 2, "the mic re-arms exactly once");
    console.log(`PASS streamed reply: ${seq.ttsTexts.length} clips (${seq.ttsTexts.map((t) => t.length).join("/")} chars) played in order, capped at 4 sentences; mic re-armed once`);
    const narrated = await measure(0, "narration");
    const narratedSaid = narrated.ttsTexts.join(" ");
    assert.ok(!narratedSaid.includes("Let me check your calendar"), "narration written before a lookup is never read out");
    assert.ok(narratedSaid.includes("Your next trip is tomorrow at 6 AM"), "the answer after the lookup is spoken");
    assert.equal(narrated.phase, "listening", "the turn still hands back after narration was skipped");
    console.log(`PASS narration before a lookup skipped: ${narrated.ttsTexts.length} clips, answer spoken from its first sentence`);
    const warned = await measure(0, "caveat");
    const warnedSaid = warned.ttsTexts.join(" ").replace(/\s+/g, " ");
    assert.ok(warnedSaid.endsWith("I didn't check your live calendar, email or calls for that, so don't rely on it. Ask me to look it up."), "a streamed unverified claim ends with the spoken warning");
    assert.ok(!warnedSaid.includes("She sounded happy."), "the claim itself is capped at 4 sentences");
    assert.equal(warned.phase, "listening", "the turn hands back after the warning");
    console.log(`PASS streamed unverified claim: capped, warning spoken last (${warned.ttsTexts.length} clips)`);
    const two = await measure(0, "twotools");
    const twoSaid = two.ttsTexts.filter((t) => !t.startsWith("One moment")).join(" ").replace(/\s+/g, " ");
    assert.equal(twoSaid, "You have three events today. A 6 AM charter. A noon lunch. A 3 PM call.", "two lookups in one turn: one 4-sentence cap across the turn");
    assert.equal(two.phase, "listening", "the two-lookup turn hands back");
    console.log(`PASS two lookups in one turn: one cap across both answers (${two.ttsTexts.length} clips)`);
    const stopped = await measure(0, "stop");
    assert.ok(stopped.paused && !stopped.active && stopped.recs === 1, "Stop mid-reply silences Jenny and never re-arms the mic");
    assert.ok((stopped.plays || 0) === 1, "no later clip starts after Stop");
    console.log(`PASS Stop during the first clip: playback stopped, ${stopped.plays} clip played, mic stayed off`);
  }
  if (process.env.EMBER_LATENCY_BUDGET_MS) assert.ok(median("firstAudio") <= Number(process.env.EMBER_LATENCY_BUDGET_MS), "first audio over budget");
  }
} finally {
  await browser.close();
}
