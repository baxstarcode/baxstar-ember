// VOICE TRACE (2026-11-11). The dashboard posts one record per spoken turn so a
// real iPhone or Mac answers "did the mic come back, and how fast did Jenny
// start?" in Workers Logs without Brady running a test. Only allowlisted event
// names, small integers and short enum strings survive; anything else (words,
// audio, URLs, free text) is dropped before the single log line is written.
export const VOICE_TRACE_BYTES = 4096;
const MARKS = new Set([
  "start-called", "onstart", "audiostart", "soundstart", "speechstart", "first-result", "first-final",
  "last-result", "finish", "error", "end", "send", "reply-headers", "tool-result", "first-text", "first-clip-request",
  "first-clip-ready", "first-sound", "reply-complete", "reply-ended",
]);
const ENUMS = {
  ua: /^(ios-safari|ios-chrome|ios-firefox|ios-edge|mac-chrome|mac-safari|chrome|edge|other)$/,
  engine: /^(webkit|other)$/,
  trigger: /^(tap|auto|retry|deaf-retry|interrupt|talk-over)$/,
  outcome: /^(spoke|not-spoken|stopped|interrupted|replaced|unfinished|no-words|no-words-retry|no-audio|no-audio-retry|speech-failed|reply-failed)$/,
  out: /^(web|element)$/,
  session: /^(auto|playback|transient|transient-solo|ambient|play-and-record)\/(active|inactive|interrupted|undefined)$/,
  error: /^[a-z-]{1,24}$/,
};
const LIVE = /^(calendar|email|calls and texts|files|messages)$/;
const GUARD = /^(ok|retried|refused|caveat)$/;
const DEVICE = /^(built-in|bluetooth|display|usb|virtual|other|unnamed)$/;
const ms = (v) => Number.isInteger(v) && v >= 0 && v <= 600000 ? v : undefined;
const signedMs = (v) => Number.isInteger(v) && Math.abs(v) <= 600000 ? v : undefined;

export function sanitizeVoiceTrace(body) {
  if (!body || typeof body !== "object" || Array.isArray(body) || body.v !== 1) return null;
  const out = { v: 1 };
  for (const [key, re] of Object.entries(ENUMS)) {
    if (typeof body[key] === "string" && re.test(body[key])) out[key] = body[key];
  }
  if (!out.ua || !out.outcome) return null;
  if (Number.isInteger(body.n) && body.n > 0 && body.n < 10000) out.n = body.n;
  const since = ms(body.sinceReplyEndMs); if (since !== undefined) out.sinceReplyEndMs = since;
  const pause = ms(body.pauseMs); if (pause !== undefined) out.pauseMs = pause;
  const gap = signedMs(body.lastWordsToSoundMs); if (gap !== undefined) out.lastWordsToSoundMs = gap;
  // How a talk-over cut a reply short: ms into her sound, words heard, words taken as his. Counts only.
  const cut = body.cut;
  if (cut && typeof cut === "object" && !Array.isArray(cut)) {
    const kept = {};
    for (const key of ["ms", "heard", "own"]) if (ms(cut[key]) !== undefined) kept[key] = cut[key];
    if (Object.keys(kept).length) out.cut = kept;
  }
  // The talk-over microphone: ms it had been open at his first sound (negative: it opened
  // after), its sample rate and whether echo cancelling was really on. Numbers only.
  const ear = body.ear;
  if (ear && typeof ear === "object" && !Array.isArray(ear)) {
    const kept = {};
    if (signedMs(ear.lead) !== undefined) kept.lead = ear.lead;
    if (Number.isInteger(ear.rate) && ear.rate >= 8000 && ear.rate <= 192000) kept.rate = ear.rate;
    if (typeof ear.aec === "boolean") kept.aec = ear.aec;
    if (Object.keys(kept).length) out.ear = kept;
  }
  // The kind of microphone and speaker, one word each. Never a device name.
  const dev = body.dev;
  if (dev && typeof dev === "object" && !Array.isArray(dev)) {
    const kept = {};
    for (const key of ["in", "out"]) if (typeof dev[key] === "string" && DEVICE.test(dev[key])) kept[key] = dev[key];
    if (Object.keys(kept).length) out.dev = kept;
  }
  const marks = {};
  if (body.marks && typeof body.marks === "object" && !Array.isArray(body.marks)) {
    for (const [name, value] of Object.entries(body.marks)) if (MARKS.has(name) && ms(value) !== undefined) marks[name] = value;
  }
  out.marks = marks;
  const r = body.reply;
  if (r && typeof r === "object" && !Array.isArray(r)) {
    const reply = {};
    if (typeof r.live === "string" && LIVE.test(r.live)) reply.live = r.live;
    if (typeof r.guard === "string" && GUARD.test(r.guard)) reply.guard = r.guard;
    if (Number.isInteger(r.tools) && r.tools >= 0 && r.tools < 100) reply.tools = r.tools;
    if (r.tool === true) reply.tool = true;
    // Ember 2.0: the answer was started during his pause; the model asked for a connector.
    if (r.early === true) reply.early = true;
    if (r.lookup === true) reply.lookup = true;
    if (Object.keys(reply).length) out.reply = reply;
  }
  return out;
}

export function handleVoiceTrace(body, cors, log = console.log) {
  const record = sanitizeVoiceTrace(body);
  if (record) log(JSON.stringify({ event: "voice-trace", ...record }));
  return new Response(null, { status: record ? 204 : 400, headers: { ...cors, "Cache-Control": "no-store" } });
}
