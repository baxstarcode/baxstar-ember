/* The part of Ember's voice that made her answer sooner, on its own.
 *
 * No React, no provider, no microphone code: an app hands in four functions and calls
 * three methods. `voicePause`, the pause lengths and `clipEnd` are the same rules as in
 * src/baxstar-ember.jsx; .devtest/voice-kit.test.mjs fails if the two ever differ.
 * How and why, and what undoes it: docs/VOICE-ENGINE.md.
 */

export const SPEC_DELAY_MS = 200;      // into the pause, the question goes to the model
export const SPEC_MAX_DROPPED = 2;     // guesses thrown away per turn, at most
export const FIRST_CLIP_MIN = 1, CLIP_MIN = 160, CLAUSE_MIN = 45;

/* ---------- 1. how long a pause means he is done ---------- */
export const PAUSE_DONE_MS = 800, PAUSE_MS = 1100, PAUSE_SAVE_MS = 1500, PAUSE_MORE_MS = 1900;
const OPEN_END = /(?:^|\s)(?:and|but|because|cause|or|so|if|when|while|until|unless|although|though|than|then|plus|also|the|a|an|my|your|our|his|her|their|its|this next|i|i'm|im|we|they|um|umm|uh|uhh|er|erm|hmm|like|well|you know|i mean|kind of|sort of|let me see|let's see)$/;
const LEAN_END = /(?:^|\s)(?:to|with|for|of|at|from|in|on|into|about|by|as|between|around|near)$/;
const QUESTION_START = /^(?:what|whats|what's|when|whens|when's|where|wheres|where's|who|whos|who's|whose|why|how|hows|how's|which|is|are|am|was|were|do|does|did|can|could|will|would|should|have|has|had|any|anything|anyone)\b/;
const REQUEST_START = /^(?:tell|show|check|read|find|look|search|give|get|remind|add|play|open|close|call|text|draft|write|send|start|set|make|mark|log|note|save|put|list|explain|summari[sz]e|compare|plan|brief|catch|help|pick|book|move|cancel|turn)\b/;
// Words a caller greets with. Skipper and Caddy add their own names here.
export function voicePause(text, names = ["ember"]) {
  const raw = String(text || "").trim().toLowerCase().replace(/[’]/g, "'");
  if (!raw) return PAUSE_MS;
  if (/(?:[,:;…]|\.\.\.|\s?[-–—])$/.test(raw)) return PAUSE_MORE_MS;
  const words = raw.replace(/[.!?"')\]]+$/, "").trim();
  const start = words.replace(new RegExp(`^(?:(?:hey|hi|ok|okay|${names.join("|")}|please|alright|all right|and|so|well|um|uh|now)[,\\s]+)+`), "");
  const asks = QUESTION_START.test(start), count = start.split(/\s+/).filter(Boolean).length;
  if (OPEN_END.test(words)) {
    if (!(asks && /\slike$/.test(words)) && !/\b(?:think|hope|guess|say|said|told you) so$/.test(words)) return PAUSE_MORE_MS;
  }
  if (LEAN_END.test(words)) return asks && count >= 4 ? PAUSE_MS : PAUSE_MORE_MS;
  if (raw.endsWith("?")) return PAUSE_DONE_MS;
  if (count >= 3 && (asks || REQUEST_START.test(start) || /[.!]$/.test(raw))) return PAUSE_DONE_MS;
  return PAUSE_MS;
}

/* ---------- 2. where a piece of the reply may be cut and spoken ---------- */
const ABBREV = /^(?:[ap]\.m\.|u\.s\.|e\.g\.|i\.e\.|(?:mr|mrs|ms|dr|st|vs|approx|jr|sr|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)\.)$/i;
export function clipEnd(text, min, first, clause = 0) {
  const re = /[.!?…]["”’)\]]*(?=\s)|\n+/g;
  let end = -1, m;
  while ((m = re.exec(text))) {
    const at = m.index + m[0].length;
    if (m[0][0] === ".") {
      const tok = text.slice(0, m.index + 1).match(/\S+$/)?.[0] || "";
      const pre = text.slice(0, m.index + 1 - tok.length);
      if (/^[A-Z]\.$/.test(tok) || ABBREV.test(tok) ||
          (/^\d\.$/.test(tok) && (!pre.trim() || /[.!?…]\s*$|\n\s*$/.test(pre)))) continue;
    }
    if (at >= min) { end = at; if (first) break; }
  }
  if (first && clause && end < 0) {
    const pause = /[,;:](?=\s)|\s[–—-](?=\s)|—(?=\S)/g;
    while ((m = pause.exec(text))) if (m.index + m[0].length >= clause) return m.index + m[0].length;
  }
  return end;
}

/* ---------- 3. a request that may start before anyone is listening to it ---------- */
// `ask(words, { signal, onText })` sends the question and calls onText with the whole reply
// so far each time more arrives. It resolves with the full text.
export function earlyRequest(ask, words) {
  const controller = new AbortController();
  let sink = null, latest = null;
  const call = { words, controller, failed: false, at: Date.now(), attach(onText) {
    sink = onText;
    if (latest !== null) onText(latest);
    return call.promise;
  } };
  call.promise = Promise.resolve().then(() => ask(words, { signal: controller.signal, onText: (text) => { latest = text; sink?.(text); } }));
  call.promise.catch(() => { call.failed = true; });
  return call;
}

/* ---------- 4. one spoken turn ---------- */
/* createTurn({ ask, clip, play, ... })
 *   ask(words, { signal, onText })  the model, streaming
 *   clip(text, { signal })          text to a playable sound; called for each piece at once
 *   play(sound, { signal })         resolves when that sound has finished
 *   mayStartEarly(words)            false for anything that acts (a booking, a save, "stop")
 *   names, onEvent(name, detail)    optional
 * The recognizer calls:
 *   heard(words, isFinal)   the turn so far. Use interim results and continuous mode, so the
 *                           browser's own slow end-of-speech is never what you wait for.
 *   speaking()              sound or speech began again: he is not done
 *   stop()                  cancels everything
 */
export function createTurn({ ask, clip, play, mayStartEarly = () => true, names, maxChars = 420, onEvent = () => {}, schedule = setTimeout, unschedule = clearTimeout }) {
  let words = "", early = null, dropped = 0, sent = false, timers = {}, over = new AbortController();
  const clear = () => { for (const id of Object.values(timers)) unschedule(id); timers = {}; };
  const drop = () => { if (early) { early.controller.abort(); early = null; dropped++; onEvent("dropped"); } };
  function startEarly() {
    if (early || sent || dropped >= SPEC_MAX_DROPPED || !words || !mayStartEarly(words)) return;
    early = earlyRequest(ask, words); onEvent("early", words);
  }
  async function send() {
    if (sent || !words) return;
    sent = true; clear(); onEvent("sent", words);
    // The same words adopt the request that is already running; anything else starts over.
    const call = early && !early.failed && early.words === words ? early : (drop(), earlyRequest(ask, words));
    early = null;
    over.signal.addEventListener("abort", () => call.controller.abort(), { once: true });
    const queue = []; let said = 0, spoken = 0, done = false, wake = null;
    const ring = () => { wake?.(); wake = null; };
    const feed = (text, final) => {
      while (spoken < maxChars) {
        const rest = text.slice(said);
        if (!rest.trim()) break;
        const first = queue.length === 0;
        let end = clipEnd(rest, first ? FIRST_CLIP_MIN : CLIP_MIN, first, CLAUSE_MIN);
        if (end < 0 && final) end = rest.length;
        if (end < 0) break;
        const piece = rest.slice(0, end).trim(); said += end;
        if (!piece) continue;
        spoken += piece.length; onEvent("clip", piece);
        const sound = clip(piece, { signal: over.signal }); sound.catch?.(() => {});
        queue.push(sound);
      }
      ring();
    };
    const reading = call.attach((text) => feed(text, false)).then((text) => { feed(text, true); done = true; ring(); return text; });
    reading.catch(() => { done = true; ring(); });
    for (let i = 0; ; i++) {
      while (i >= queue.length && !done) await new Promise((r) => { wake = r; });
      if (i >= queue.length || over.signal.aborted) break;
      const sound = await queue[i];
      if (over.signal.aborted) break;
      onEvent(i ? "next-sound" : "first-sound");
      await play(sound, { signal: over.signal });
    }
    return reading;
  }
  let finish, fail;
  const reply = new Promise((resolve, reject) => { finish = resolve; fail = reject; });
  reply.catch(() => {});
  return {
    reply,
    heard(text, isFinal) {
      if (sent || over.signal.aborted) return;
      clear(); words = String(text || "").trim();
      if (early && early.words !== words) drop();
      if (!isFinal || !words) return;
      timers.send = schedule(() => send().then(finish, fail), voicePause(words, names));
      timers.early = schedule(startEarly, SPEC_DELAY_MS);
    },
    speaking() { if (!sent) clear(); },
    stop() { clear(); drop(); over.abort(); finish(null); onEvent("stopped"); },
  };
}
