// Runs Ember's real voice hook and real chat pipeline in plain Node: the code is cut
// from src/baxstar-ember.jsx by its own section markers, never copied, and driven with
// a small stand-in for React, a fake recognizer, a fake microphone, fake audio and a
// fake provider with fixed delays. It needs no install and no browser, so the logic can
// be checked anywhere. What it cannot show: a real browser, a real microphone, real
// echo cancellation or a real provider's speed.
import fs from "node:fs";

const file = new URL("../src/baxstar-ember.jsx", import.meta.url);
export const source = fs.readFileSync(file, "utf8");
export function slice(from, to) {
  const a = source.indexOf(from), b = source.indexOf(to, a + from.length);
  if (a < 0 || b < 0) throw new Error(`section not found in source: ${a < 0 ? from : to}`);
  return source.slice(a, b);
}
const TOP = [
  slice("const MCP_SERVERS = [", "function bradyContext() {"),
  slice("const MODELS = [", "// Background presets"),
  slice("const WEATHER_FRESH_MS", "const weatherStore"),
  slice("function responseError(", "// A deliberately small text renderer"),
  slice("function extractText(data) {", "\n}\n") + "\n}\n",
  slice("function emberPhrases(text) {", "function ForegroundVoice("),
].join("\n");
const COMPONENT = [
  slice("  // ---- CLAUDE CHAT state", "  /* Today's revenue is MANUAL"),
  slice("  // Everything that decides one request", "  async function copyChat("),
].join("\n");

export const pure = new Function(slice("const MODELS = [", "// Background presets")
  + slice("/* VOICE 2.0 TEXT RULES — START", "/* VOICE 2.0 TEXT RULES — END */")
  + "; return { MODELS, MODEL_SUCCESSOR, MODEL_PREVIOUS, EFFORT_MODELS, voicePause, isEcho, ownWords, cutsIn, deviceKind, visibleReply, lookupNeed, voiceModel, HOLD_ONLY, VOICE_BRAINS };")();
// The first-clip rule lives inside the hook beside the spoken cap it must agree with.
export const { clipEnd } = new Function(slice("  const TURN_SENTENCES", "  function feedSpeech(") + "; return { clipEnd };")();

// The connectors a spoken question would attach.
pure.connectorsFor = new Function(slice("const MCP_SERVERS = [", "/* VOICE 2.0 TEXT RULES — START") + "; return (q) => serversForNeeds([...liveDataNeeds(q), ...likelyNeeds(q)]).map((s) => s.name);")();

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const MAC_CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
export const LINUX_CHROME = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
export const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";

// provider({ body, n, signal }) returns { headersMs, events: [[delayMs, event], ...] } or
// { status, json }. Events are Anthropic stream events; text(...) and tool(...) build them.
export const text = (value) => ({ type: "content_block_delta", index: 0, delta: { type: "text_delta", text: value } });
export const tool = (server, id = "t1") => [
  { type: "content_block_start", index: 1, content_block: { type: "mcp_tool_use", id, name: "lookup", server_name: server } },
  { type: "content_block_start", index: 2, content_block: { type: "mcp_tool_result", tool_use_id: id, is_error: false, content: [] } },
];

export async function mount({ userAgent = LINUX_CHROME, provider, ttsMs = 5, speech, secondsPerChar = 0.002, prefs = {}, getUserMedia, devices, intent, dryRun = false, trackThrows = false, crew } = {}) {
  const log = { shown: [], calls: [], tts: [], ttsRefused: [], traces: [], recs: [], tracks: [], plays: [], micOpenDuringPlay: 0, playEnds: 0 };
  class Recognition {
    start(track) {
      if (track && trackThrows) throw new DOMException("not supported", "InvalidStateError");
      this.track = track || null; this.active = true; this.results = []; log.recs.push(this);
      setTimeout(() => this.active && this.onstart?.(), 0);
    }
    stop() { this.active = false; setTimeout(() => this.onend?.(), 0); }
    abort() { this.stop(); }
    // One recognizer event: `value` replaces the unfinished result or adds a new one.
    hear(value, final = true) {
      const last = this.results.at(-1), entry = Object.assign([{ transcript: value }], { isFinal: final });
      if (last && !last.isFinal) this.results[this.results.length - 1] = entry; else this.results.push(entry);
      this.onresult?.({ results: this.results, resultIndex: this.results.length - 1 });
    }
  }
  const media = getUserMedia || (async () => {
    const track = { kind: "audio", readyState: "live", at: performance.now(), stop() { this.readyState = "ended"; }, getSettings: () => ({ sampleRate: 48000, echoCancellation: true }) };
    log.tracks.push(track);
    return { getTracks: () => [track], getAudioTracks: () => [track] };
  });
  const target = () => { const t = new EventTarget(); return { addEventListener: t.addEventListener.bind(t), removeEventListener: t.removeEventListener.bind(t), dispatchEvent: t.dispatchEvent.bind(t) }; };
  const win = { ...target(), isSecureContext: true, SpeechRecognition: Recognition };
  const doc = { ...target(), hidden: false, querySelector: () => null };
  const nav = { userAgent, maxTouchPoints: 0, mediaDevices: { getUserMedia: media, ...(devices ? { enumerateDevices: async () => devices } : {}) }, sendBeacon: () => true };
  const fakeFetch = async (url, init = {}) => {
    const body = JSON.parse(init.body || "{}"), signal = init.signal;
    const stopped = () => new DOMException("aborted", "AbortError");
    const pause = (ms) => new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(stopped());
      const t = setTimeout(resolve, ms);
      signal?.addEventListener("abort", () => { clearTimeout(t); reject(stopped()); }, { once: true });
    });
    if (url === "/api/tts") {
      const answer = speech?.(body) || {};
      const clip = { text: body.text, voice: body.voice, at: performance.now() }; (answer.status || answer.never ? log.ttsRefused : log.tts).push(clip);
      if (answer.never) await pause(60000);
      await pause(typeof ttsMs === "function" ? ttsMs(body.text) : ttsMs);
      if (answer.status) return Response.json({ error: "no speech" }, { status: answer.status });
      return new Response(new Blob([new Uint8Array(400)]), { headers: { "content-type": "audio/mpeg", ...(body.voice.startsWith("elevenlabs") ? { "x-ember-tts-provider": "elevenlabs" } : {}) } });
    }
    if (url !== "/api/messages") return new Response(null, { status: 204 });
    const call = { body, at: performance.now(), aborted: false }; log.calls.push(call);
    signal?.addEventListener("abort", () => { call.aborted = true; }, { once: true });
    const plan = await provider({ body, n: log.calls.length, servers: (body.mcp_servers || []).map((s) => s.name) });
    await pause(plan.headersMs || 0);
    if (plan.json) return Response.json(plan.json, { status: plan.status || 200, headers: { "x-ember-web": "enabled" } });
    const enc = new TextEncoder(), frame = (e) => enc.encode(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
    return new Response(new ReadableStream({ async start(ctl) {
      try {
        ctl.enqueue(frame({ type: "message_start", message: { model: body.model } }));
        ctl.enqueue(frame({ type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }));
        for (const [ms, event] of plan.events) { await pause(ms); for (const e of [event].flat()) ctl.enqueue(frame(e)); }
        ctl.enqueue(frame({ type: "message_delta", delta: { stop_reason: plan.stop || "end_turn" } }));
        ctl.enqueue(frame({ type: "message_stop" })); ctl.close();
      } catch (e) { try { ctl.error(e); } catch {} }
    } }), { headers: { "content-type": "text/event-stream", "x-ember-web": "enabled" } });
  };
  // A stand-in for React's three hooks: values by call order, effects by dependency.
  let cells = [], at = 0, effects = [], app, queued = false, dead = false;
  const useState = (first) => {
    const i = at++; if (!(i in cells)) cells[i] = typeof first === "function" ? first() : first;
    return [cells[i], (next) => { const v = typeof next === "function" ? next(cells[i]) : next; if (!Object.is(v, cells[i])) { cells[i] = v; schedule(); } }];
  };
  const useRef = (first) => { const i = at++; return (cells[i] ??= { current: first }); };
  const useEffect = (run, deps) => {
    const i = at++, old = cells[i];
    if (!old || !deps || deps.some((d, k) => !Object.is(d, old.deps[k]))) { cells[i] = { deps, clean: old?.clean }; effects.push(() => { cells[i].clean?.(); cells[i].clean = run(); }); }
  };
  function render() { queued = false; if (dead) return; at = 0; effects = []; app = App(); log.shown.push(app.chatMsgs.at(-1)?.content || ""); for (const effect of effects) effect(); }
  function schedule() { if (!queued) { queued = true; queueMicrotask(render); } }
  const e2Intent = (q, options) => intent?.(q, options) || null;
  if (dryRun) e2Intent.dryRun = true;
  const storage = new Map();
  const names = {
    window: win, document: doc, navigator: nav, location: { hostname: "ember.baxstarfishing.com" }, fetch: fakeFetch, matchMedia: () => ({ matches: false }), innerHeight: 900,
    URL: Object.assign(function (...a) { return new URL(...a); }, { createObjectURL: () => "blob:clip", revokeObjectURL() {} }),
    useState, useRef, useEffect, e2Intent, e2ContactHush() {}, e2ContactHalt() {}, e2Say() {}, e2BoardContext: () => "BOARD CONTEXT", E2_ACTION_RULES: "ACTION RULES", e2IsNew: (v) => ["today", "week", "goals", "ask"].includes(v),
    e2AskedToSave: () => true, e2AskedOfApp: () => true,
    e2CrewNow: () => crew?.now() || null, e2CrewTurn: (q) => crew?.turn(q) || null, e2CrewManner: (q) => crew ? `\nManner: ${crew.for(q).id}` : "",
    e2TakeActions: (raw) => ({ text: raw.split("\n").filter((l) => !l.trim().startsWith("@@")).join("\n").trim(), done: raw.split("\n").filter((l) => l.trim().startsWith("@@")).map((l) => l.trim().slice(2).trim()) }),
    bradyContext: () => "CONTEXT", weatherContext: () => "", weatherAge: () => 0, loadWeather: async () => {}, API_ENDPOINT: "/api/messages",
    persist: (key, value) => storage.set(key, JSON.parse(JSON.stringify(value))), degradedChatNote: () => "degraded", PREFS: prefs,
  };
  const App = new Function(...Object.keys(names), `${TOP}
    return function App() {
      const [view, setView] = useState("today"), [thinking, setThinking] = useState(false), [command, setCommand] = useState("");
      const historyRef = useRef([]), connStatusRef = useRef(null), chatPinnedRef = useRef(true);
      function saveChat() {}
      ${COMPONENT}
      useEffect(() => {
        if (PREFS.voiceFast !== undefined) setVoiceFast(PREFS.voiceFast);
        if (PREFS.voiceBrain) setVoiceBrain(PREFS.voiceBrain);
        if (PREFS.talkOver) setTalkOver(PREFS.talkOver);
        if (PREFS.spokenVoice) setSpokenVoice(PREFS.spokenVoice);
        if (PREFS.chatModel) setChatModel(PREFS.chatModel);
        if (PREFS.chatEffort) setChatEffort(PREFS.chatEffort);
        setChatReady(true);
      }, []);
      return { voice, sendCommand, stopChat, newChat, openArchived, deleteArchived, chatArchive, chatMsgs, chatError, thinking, talkOver, setTalkOver, setView, chatReady, touch: (ms) => { chatAtRef.current = Date.now() - ms; } };
    };`)(...Object.values(names));
  render();
  const audio = { paused: true, src: "", currentTime: 0, duration: 1, load() {}, removeAttribute() { this.src = ""; },
    pause() { if (this.paused) return; this.paused = true; clearTimeout(this.t); clearInterval(this.tick); setTimeout(() => app.voice.paused(), 0); },
    async play() {
      this.paused = false; this.ended = false;
      const clip = log.tts[log.plays.length] || log.tts.at(-1), record = { text: clip?.text, at: performance.now() };
      log.plays.push(record);
      setTimeout(() => app.voice.playing(), 0);
      this.tick = setInterval(() => { if (log.recs.some((r) => r.active)) log.micOpenDuringPlay++; }, 5);
      this.t = setTimeout(() => { this.paused = true; this.ended = true; clearInterval(this.tick); log.playEnds++; app.voice.ended(); }, Math.max(30, (clip?.text.length || 10) * secondsPerChar * 1000));
    } };
  app.voice.audioRef.current = audio;
  await wait(1);
  const until = async (test, ms = 8000, what = "") => { const end = performance.now() + ms; while (!(await test())) { if (performance.now() > end) throw new Error("timed out waiting: " + (what || test)); await wait(2); } };
  const ui = {
    log, storage, audio, get app() { return app; }, get voice() { return app.voice; }, until,
    mic: () => log.recs.at(-1),
    phase: (name, ms) => until(() => app.voice.phase === name, ms, `phase ${name}, is ${app.voice.phase} (${app.voice.note})`),
    async tap() { app.voice.start(); await ui.phase("listening"); },
    async ask(words) { await ui.tap(); ui.mic().hear(words); return performance.now(); },
    said: () => log.tts.map((c) => c.text),
    traces: () => win.emberVoiceTraces || [],
    async close() { app.voice.close(); app.stopChat(); await wait(5); dead = true; },
  };
  return ui;
}
