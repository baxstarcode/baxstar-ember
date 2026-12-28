// Ember 2.0 voice on the real rendered app: connector trimming, the lookup marker, the
// early start, talking over her, local commands, and a before/after timing table.
// The recognizer, the microphone track, the model and the speech service are fixtures
// with fixed delays. The table compares two settings of one build under those delays;
// it is a simulation, never a measurement of Brady's phone, Mac or network.
//   node .devtest/voice-2-check.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "./console-browser.mjs";

const root = path.resolve(process.env.EMBER_ROOT || new URL("..", import.meta.url).pathname);
const PREINSTALLED = "/opt/pw-browsers/chromium";
const executablePath = process.env.CHROME_PATH || (fs.existsSync(PREINSTALLED) ? PREINSTALLED : undefined);
const MAC_CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
// Workers Logs, Nov 2026: 1.8 s to set up four connectors, 1.9 s to the model's first
// words after that, 0.6 s for the first clip. The 1.1 s pause is the app's own.
const LOG_DELAYS = { setUpMs: 1800, firstWordsMs: 1900, clipMs: 600 };
const QUICK = { setUpMs: 40, firstWordsMs: 40, clipMs: 20 };
let checks = 0;
const check = (label, value, detail = "") => { assert.ok(value, detail ? `${label} :: ${detail}` : label); checks++; console.log("PASS " + label); };
const browser = await chromium.launch(executablePath ? { executablePath } : {});

async function open({ delays = QUICK, prefs, userAgent, scenario = "plain", clipSeconds = 0.4 } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...(userAgent ? { userAgent } : {}) });
  const page = await context.newPage(), errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(({ delays, prefs, scenario, clipSeconds }) => {
    if (prefs) localStorage.setItem("ember-prefs", JSON.stringify({ v: 5, ...prefs }));
    localStorage.getItem("ember2-voice") ?? localStorage.setItem("ember2-voice", JSON.stringify({ dark: 1, spokenVoice: "en-US-AriaNeural" }));
    window.recs = []; window.calls = []; window.tts = []; window.plays = []; window.tracks = []; window.shown = [];
    class Rec {
      start(track) { this.track = track || null; this.active = true; this.results = []; recs.push(this); setTimeout(() => this.active && this.onstart?.(), 0); }
      stop() { this.active = false; setTimeout(() => this.onend?.(), 0); }
      abort() { this.stop(); }
      hear(text, final) {
        const entry = [{ transcript: text }]; entry.isFinal = final;
        const last = this.results[this.results.length - 1];
        if (last && !last.isFinal) this.results[this.results.length - 1] = entry; else this.results.push(entry);
        this.onresult?.({ results: this.results, resultIndex: this.results.length - 1 });
      }
    }
    window.SpeechRecognition = Rec; window.webkitSpeechRecognition = undefined;
    window.hear = (text, final = true) => { window.spokeAt = performance.now(); recs[recs.length - 1].hear(text, final); };
    Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: async (wanted) => {
      const track = { kind: "audio", readyState: "live", wanted, stop() { this.readyState = "ended"; } };
      tracks.push(track); return { getTracks: () => [track], getAudioTracks: () => [track] };
    } } });
    Object.defineProperty(navigator, "wakeLock", { value: { request: async () => Object.assign(new EventTarget(), { release: async () => {} }) } });
    function wav(seconds) {
      const rate = 8000, n = Math.round(seconds * rate), buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
      const w = (o, s) => [...s].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
      w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true);
      for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.sin(i / rate * 440 * 2 * Math.PI) * 500), true);
      return new Blob([buf], { type: "audio/wav" });
    }
    const real = window.fetch.bind(window);
    window.fetch = async (input, init = {}) => {
      const url = new URL(typeof input === "string" ? input : input.url, location.href), signal = init.signal;
      const wait = (ms) => new Promise((resolve, reject) => {
        const stop = () => reject(new DOMException("aborted", "AbortError"));
        if (signal?.aborted) return stop();
        const t = setTimeout(resolve, ms); signal?.addEventListener("abort", () => { clearTimeout(t); stop(); }, { once: true });
      });
      if (url.pathname === "/api/connectors/status") return Response.json({ connectors: {} });
      if (url.pathname === "/api/voice/trace") return new Response(null, { status: 204 });
      if (url.pathname === "/api/weather") return Response.json({ error: "off" }, { status: 503 });
      if (url.pathname === "/api/tts") {
        const { text } = JSON.parse(init.body); tts.push(text); await wait(delays.clipMs);
        return new Response(wav(clipSeconds), { headers: { "Content-Type": "audio/wav" } });
      }
      if (url.pathname !== "/api/messages") return real(input, init);
      const body = JSON.parse(init.body), q = body.messages[body.messages.length - 1].content;
      if (!body.stream || /ONLY valid JSON/.test(q)) return Response.json({ content: [{ type: "text", text: '{"voicemails":[],"emails":[],"events":[]}' }], stop_reason: "end_turn" });
      const names = (body.mcp_servers || []).map((s) => s.name), call = { q, names, model: body.model, effort: body.output_config?.effort, at: performance.now(), aborted: false };
      calls.push(call); signal?.addEventListener("abort", () => { call.aborted = true; }, { once: true });
      await wait(names.length * delays.setUpMs / 4);
      const enc = new TextEncoder(), sse = (o) => enc.encode(`event: ${o.type}\ndata: ${JSON.stringify(o)}\n\n`);
      const text = (t) => sse({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: t } });
      return new Response(new ReadableStream({ async start(ctl) {
        try {
          ctl.enqueue(sse({ type: "message_start", message: { model: body.model } }));
          await wait(delays.firstWordsMs);
          ctl.enqueue(sse({ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }));
          if (scenario === "marker" && !names.length) { ctl.enqueue(text("[[LOOKUP:")); await wait(30); ctl.enqueue(text("email]]")); await wait(3000); }
          for (const server of /calendar|email|marina|me up/i.test(q) ? names.slice(-1) : []) {
            ctl.enqueue(sse({ type: "content_block_start", index: 1, content_block: { type: "mcp_tool_use", id: "t1", name: "lookup", server_name: server, input: {} } }));
            ctl.enqueue(sse({ type: "content_block_start", index: 2, content_block: { type: "mcp_tool_result", tool_use_id: "t1", is_error: false, content: [] } }));
          }
          const parts = scenario === "talk" && calls.length === 1
            ? ["The pontoon in slip 3 is booked from 10 to 4. ", "The turnover is set for 2. ", "Nothing else needs a reply."]
            : ["Tomorrow looks good for the morning trip on Pelican, ", "with a light south wind and no rain before noon."];
          for (const part of parts) { ctl.enqueue(text(part)); await wait(parts.length === 2 && delays.firstWordsMs > 1000 ? 350 : 10); }
          ctl.enqueue(sse({ type: "message_delta", delta: { stop_reason: "end_turn" } })); ctl.enqueue(sse({ type: "message_stop" })); ctl.close();
        } catch (e) { try { ctl.error(e); } catch {} }
      } }), { headers: { "Content-Type": "text/event-stream", "x-ember-web": "enabled" } });
    };
    document.addEventListener("playing", () => plays.push({ text: tts[plays.length], at: performance.now() }), true);
    new MutationObserver(() => { const last = [...document.querySelectorAll('.home-thread [data-role="assistant"]')].pop(); if (last) shown.push(last.innerText); }).observe(document, { subtree: true, childList: true, characterData: true });
  }, { delays, prefs, scenario, clipSeconds });
  const origin = "https://ember.baxstarfishing.com";
  await page.route("**/*", async (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== origin) return route.abort();
    const file = path.resolve(root, u.pathname === "/" ? "index.html" : u.pathname.slice(1));
    if (!file.startsWith(root + path.sep)) return route.abort();
    try { await route.fulfill({ path: file }); } catch { await route.abort(); }
  });
  await page.goto(origin);
  const phase = (name, timeout = 20000) => page.locator(`[data-voice-phase="${name}"]`).waitFor({ timeout });
  const tap = async () => { await page.getByRole("button", { name: "Talk to Ember", exact: true }).click(); await phase("listening"); };
  const state = () => page.evaluate(() => ({ calls, tts, plays, spokeAt: window.spokeAt, recs: recs.map((r) => ({ active: r.active, track: Boolean(r.track) })), tracks: tracks.map((t) => ({ state: t.readyState, wanted: t.wanted })), shown, thread: document.querySelector(".home-thread")?.innerText || "" }));
  return { context, page, errors, phase, tap, state, hear: (text, final = true) => page.evaluate(([t, f]) => hear(t, f), [text, final]) };
}

try {
  for (const [words, want] of [["How far is a marathon", ""], ["What's on my calendar tomorrow", "calendar"], ["Any new email from the marina", "gmail"], ["Catch me up", "calendar,gmail,quo"]]) {
    const f = await open(); await f.tap(); await f.hear(words); await f.phase("playing");
    const s = await f.state();
    check(`"${words}" attaches ${want || "no connector"}`, s.calls.length === 1 && [...s.calls[0].names].sort().join() === want, JSON.stringify(s.calls));
    check(`"${words}" runs on Sonnet at Low`, s.calls[0].model === "claude-sonnet-5-6" && s.calls[0].effort === "low");
    check(`"${words}" adds no runtime errors`, f.errors.length === 0, f.errors.join()); await f.context.close();
  }
  {
    const f = await open(); await f.page.getByRole("textbox", { name: "Ask Ember" }).fill("How far is a marathon"); await f.page.getByRole("textbox", { name: "Ask Ember" }).press("Enter");
    await f.page.waitForFunction(() => calls.length === 1);
    check("typed chat keeps every connector and the picked model", await f.page.evaluate(() => calls[0].names.length === 4 && calls[0].model === "claude-opus-5-6" && calls[0].effort === "high")); await f.context.close();
  }
  {
    const f = await open({ scenario: "marker" }); await f.tap(); await f.hear("Is the marina good with slip three");
    await f.page.waitForFunction(() => tts.some((t) => t.startsWith("Tomorrow")), null, { timeout: 15000 });
    const s = await f.state();
    check("a lookup marker re-asks once with that connector", s.calls.length === 2 && s.calls[0].names.length === 0 && s.calls[1].names.join() === "gmail" && s.calls[0].aborted, JSON.stringify(s.calls));
    check("the checking line comes first", s.tts[0] === "One moment, checking your email.");
    check("the marker is never spoken or shown", !/LOOKUP|\[\[/.test(s.tts.join(" ") + s.shown.join(" ") + s.thread)); await f.context.close();
  }
  {
    const f = await open(); await f.tap(); await f.hear("How far is a marathon"); await f.phase("playing");
    const s = await f.state(), began = s.calls[0].at - s.spokeAt;
    check("the answer starts during the pause and the turn takes it over", s.calls.length === 1 && began >= 190 && began < 780 && !s.calls[0].aborted, `${Math.round(began)} ms, ${s.calls.length} calls`); await f.context.close();
  }
  {
    const f = await open(); await f.tap(); await f.hear("How far is a marathon"); await f.page.waitForFunction(() => calls.length === 1);
    await f.hear("in kilometers", false); await f.page.waitForTimeout(30);
    check("more words cancel the early request", (await f.state()).calls[0].aborted);
    await f.hear("in kilometers"); await f.phase("playing");
    const s = await f.state();
    check("the whole question is asked once and answered once", s.calls.length === 2 && s.calls[1].q === "How far is a marathon in kilometers" && !s.thread.includes("How far is a marathon\n"), JSON.stringify(s.calls)); await f.context.close();
  }
  {
    const f = await open({ userAgent: MAC_CHROME, clipSeconds: 1.5 });
    await f.tap(); await f.hear("Tell me something useful"); await f.phase("playing");
    await f.page.waitForFunction(() => recs.length === 2 && recs[1].active);
    await f.hear("Tomorrow looks good for the morning trip on Pelican");
    await f.phase("listening", 7000);
    let s = await f.state();
    check("natural finish retains the live track with no extra mic start", s.recs.length === 2 && s.recs[1].active && s.tracks[0].state === "live");
    await f.hear("What about Sunday");
    await f.phase("playing");
    s = await f.state();
    check("first follow-up keeps its first words and excludes playback", s.calls.length === 2 && s.calls[1].q === "What about Sunday" && s.tracks[0].state === "ended", JSON.stringify(s.calls));
    await f.context.close();
  }
  {
    const f = await open({ prefs: { talkOver: "off" } });
    await f.tap(); await f.hear("Tell me something useful"); await f.phase("playing"); await f.phase("listening");
    await f.page.evaluate(() => recs.at(-1).stop());
    await f.page.waitForFunction(() => recs.length === 3 && recs.at(-1).active);
    await f.phase("listening");
    await f.hear("What about Monday"); await f.phase("playing");
    check("an empty recognition end after playback recovers without a tap", (await f.state()).calls[1].q === "What about Monday");
    await f.context.close();
  }
  {
    const f=await open({prefs:{talkOver:"off"}});
    await f.page.setViewportSize({width:390,height:844});
    await f.tap();await f.hear("Tell me something useful");await f.phase("playing");await f.phase("listening");
    await f.page.evaluate(()=>recs.at(-1).onerror({error:"no-speech"}));
    await f.page.waitForFunction(()=>recs.length===3 && recs.at(-1).active);
    await f.phase("listening");await f.hear("Stop.");await f.page.waitForTimeout(1000);
    check("phone: recover no-speech and honor stop",await f.page.evaluate(()=>recs.length===3&&recs.every(r=>!r.active)));
    await f.context.close();
  }
  {
    const f = await open({ userAgent: MAC_CHROME, scenario: "talk", clipSeconds: 6 }); await f.tap(); await f.hear("Tell me something useful"); await f.phase("playing");
    await f.page.waitForFunction(() => recs.length === 2 && recs[1].active);
    let s = await f.state();
    check("Mac Chrome opens one echo-cancelled track while she speaks", s.recs[1].track && s.tracks.length === 1 && s.tracks[0].wanted.audio.echoCancellation === true);
    await f.hear("the pontoon in slip three is booked", false); await f.page.waitForTimeout(200);
    check("her own voice does not stop her", await f.page.locator('[data-voice-phase="playing"]').count() === 1);
    await f.hear("the pontoon in slip three is booked wait what about", false); await f.phase("listening", 3000);
    s = await f.state();
    check("his words stop her at once, on the same recognizer", s.recs.length === 2 && await f.page.locator('audio[aria-label="Ember reply"]').evaluate((a) => a.paused));
    await f.hear("the pontoon in slip three is booked wait what about Sunday"); await f.phase("playing");
    s = await f.state();
    check("those words start his next question", s.calls[s.calls.length - 1].q === "wait what about Sunday", JSON.stringify(s.calls));
    check("the first track is released", s.tracks[0].state === "ended");
    await f.page.waitForFunction(() => recs.length === 3 && recs[2].active);
    await f.hear("stop", false); await f.hear("Stop."); await f.page.waitForTimeout(300);
    s = await f.state();
    check("stop said over her ends it and releases every microphone", s.recs.every((r) => !r.active) && s.tracks.every((t) => t.state === "ended") && await f.page.locator('[data-voice-phase="playing"]').count() === 0);
    check("talking over her adds no runtime errors", f.errors.length === 0, f.errors.join()); await f.context.close();
  }
  {
    const f = await open({ userAgent: MAC_CHROME, prefs: { talkOver: "off" }, clipSeconds: 1.5 }); await f.tap(); await f.hear("Tell me something useful"); await f.phase("playing"); await f.page.waitForTimeout(600);
    const s = await f.state(); check("with the setting off no microphone opens while she speaks", s.recs.length === 1 && !s.recs[0].active && s.tracks.length === 0); await f.context.close();
  }
  {
    // The board module decides what counts as a command. Until it has any, there is
    // nothing to test here; the rule itself is covered by voice-2.test.mjs.
    const board = fs.readdirSync(path.join(root, "src/ember2")).map((name) => fs.readFileSync(path.join(root, "src/ember2", name), "utf8")).join("\n");
    if (/function e2Intent\(\)\s*\{\s*return null;?\s*\}/.test(board)) console.log("SKIP local command by voice: src/ember2 has no local commands yet");
    else {
      const phrase = process.env.EMBER_LOCAL_PHRASE || "Add a step check the auger";
      const f = await open(); await f.tap(); await f.hear(phrase); await f.phase("playing");
      const s = await f.state(); check(`"${phrase}" is answered out loud with no model request`, s.calls.length === 0 && s.tts.length >= 1, JSON.stringify(s.calls)); await f.context.close();
    }
  }
  const rows = [];
  for (const [question, words] of [["no lookup", "How far is a marathon"], ["calendar", "What's on my calendar tomorrow"]]) {
    const row = { question };
    for (const [name, voiceFast] of [["before", false], ["after", true]]) {
      const f = await open({ delays: LOG_DELAYS, prefs: { voiceFast }, clipSeconds: 1 }); await f.tap(); await f.hear(words);
      await f.page.waitForFunction(() => plays.some((p) => p.text?.startsWith("Tomorrow")), null, { timeout: 30000 });
      row[`${name}Ms`] = await f.page.evaluate(() => Math.round(plays.find((p) => p.text?.startsWith("Tomorrow")).at - spokeAt)); await f.context.close();
    }
    row.savedMs = row.beforeMs - row.afterMs; rows.push(row);
  }
  console.log(`SIMULATED (fixed delays from Workers Logs: ${JSON.stringify(LOG_DELAYS)}; before = Fast replies off, after = on). Last word to first sound of the answer:`);
  console.table(rows);
  check("simulated: the levers save at least a second in both cases", rows.every((r) => r.savedMs > 1000), JSON.stringify(rows));
  console.log(`Ember 2.0 voice: ${checks} checks passed.`);
} finally { await browser.close(); }
