/* ============================================================
   EMBER 2.0 — LOGIC
   Plain functions with no screen and no storage: dates, plain-English
   times, sorting a brain dump, sun and moon, merging two boards.
   .devtest/ember2-logic.test.mjs runs this file by itself in Node.
   ============================================================ */

const E2_TZ = "America/Chicago";
// Sun times are worked out for the same fixed place as the weather report.
const E2_PLACE = { name: "Detroit Lakes", lat: 46.8172, lon: -95.8453 };

const e2Uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const e2Clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(+n) ? +n : lo));
const e2Clip = (s, n = 200) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/* ---------- days and clocks ---------- */
const e2DayKey = (t = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: E2_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(t);
// Noon UTC keeps day arithmetic clear of daylight saving changes.
const e2AddDays = (key, n) => new Date(Date.parse(key + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
const e2DayDiff = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 86400000);
const e2Weekday = (key) => new Date(key + "T12:00:00Z").getUTCDay();
const e2DayLabel = (key, today = e2DayKey()) => {
  const d = e2DayDiff(today, key);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (d === -1) return "Yesterday";
  return new Date(key + "T12:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" });
};
const e2MinutesNow = (t = Date.now()) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: E2_TZ, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(t).map((x) => [x.type, x.value]));
  return +p.hour * 60 + +p.minute;
};
const e2ToMin = (hhmm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || ""); return m ? +m[1] * 60 + +m[2] : null; };
const e2FromMin = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const e2Clock = (hhmm) => {
  const min = typeof hhmm === "number" ? hhmm : e2ToMin(hhmm);
  if (min == null) return "";
  const h = Math.floor(min / 60) % 24, m = min % 60;
  return `${h % 12 || 12}${m ? ":" + String(m).padStart(2, "0") : ""} ${h < 12 ? "AM" : "PM"}`;
};
const e2Span = (min) => {
  const n = Math.max(0, Math.round(min));
  if (n < 60) return `${n} min`;
  const h = Math.floor(n / 60), m = n % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
};

/* ---------- plain-English day and time ---------- */
const E2_DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
const E2_MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const E2_DAYNAME = "sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:s|nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?";
const E2_PART = "(?:\\s+(morning|afternoon|evening|night)\\b)?";
const E2_DAY_RE = new RegExp(`\\b(?:(?:on |by |this |next )?(today|tonight|tomorrow|tmrw|${E2_DAYNAME})|this(?= (?:morning|afternoon|evening)\\b))\\b${E2_PART}`, "i");
const E2_DATE_RE = /\b(?:on |by )?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.? (\d{1,2})(?:st|nd|rd|th)?\b(?!:)(?:,? (20\d\d)\b)?/i;
const E2_NTH_RE = /\b(?:on|by|due|before) the (\d{1,2})(?:st|nd|rd|th)\b/i;
const E2_SLASH_RE = /\b(?:on|by) (\d{1,2})\/(\d{1,2})(?:\/(20\d\d|\d\d))?\b/i;
const E2_IN_RE = /\bin (\d{1,3}|an?|two|three|four|five|six|ten) (min(?:ute)?s?|hours?|hrs?|days?|weeks?)\b/i;
const E2_TIME = "(\\d{1,2})(?::(\\d{2}))?(\\s*[ap]\\.?m\\b\\.?|[ap])?";
const E2_RANGE_RE = new RegExp("\\b(?:at |from )?" + E2_TIME + "\\s*(?:-|–|to|until|till)\\s*" + E2_TIME + "(?![\\w:/])", "i");
const E2_AT_RE = new RegExp("(?:^|[^\\w.:/$#-])(at |by )?" + E2_TIME + "(?![\\w:%°\"”/]|\\.\\d|\\s*(?:inch(?:es)?|feet|foot|ft|people|guests?|guys|kids|students|dollars|bucks|pounds|lbs|mph|degrees|percent|hours?|hrs?|min(?:ute)?s?|days?|weeks?)\\b)", "gi");
// Repeats the board cannot keep: it knows days of the week and nothing else.
const E2_ODD_REPEAT = /\bevery (?:other|month|year|quarter|season|\d+|second|third|first|last|two|three|few)\b|\b(?:monthly|yearly|annually|biweekly|quarterly)\b/i;
const e2Hour = (h, m, ap, part) => {
  let hour = +h; const min = +(m || 0); ap = (ap || "").trim();
  if (hour > 23 || min > 59 || (ap && (hour > 12 || !hour))) return null;
  if (/^p/i.test(ap)) hour = hour % 12 + 12;
  else if (/^a/i.test(ap)) hour = hour % 12;
  else if (/afternoon|evening|night/i.test(part || "")) { if (hour >= 1 && hour <= 11) hour += 12; }
  // "at 3" means the afternoon, "at 8" the morning: a working day runs 7 to 7.
  else if (hour >= 1 && hour <= 6 && !/morning/i.test(part || "")) hour += 12;
  return hour * 60 + min;
};
const E2_EVERY_RE = new RegExp(`\\bevery (day|weekday|(?:(?:${E2_DAYNAME.replaceAll("day)", "days?)")})\\b[\\s,&]*(?:and )?)+)(?:\\s*(morning|afternoon|evening|night)\\b)?`, "i");
const e2RealDay = (y, m, d) => { const t = Date.UTC(y, m, d, 12), x = new Date(t); return x.getUTCMonth() === m && x.getUTCDate() === d ? x.toISOString().slice(0, 10) : null; };
function e2When(input, today = e2DayKey(), nowMin = e2MinutesNow()) {
  let text = " " + String(input || "") + " ", day = null, start = null, end = null, rep = null, part = "";
  const cut = (m) => { text = text.replace(m, " "); };
  const ev = E2_ODD_REPEAT.test(text) ? null : E2_EVERY_RE.exec(text);
  if (ev) {
    rep = /^day/i.test(ev[1]) ? [0, 1, 2, 3, 4, 5, 6] : /^weekday/i.test(ev[1]) ? [1, 2, 3, 4, 5]
      : [...new Set(ev[1].toLowerCase().match(/sun|mon|tue|wed|thu|fri|sat/g).map((w) => E2_DAYS.findIndex((n) => n.startsWith(w))))];
    day = today; while (!rep.includes(e2Weekday(day))) day = e2AddDays(day, 1);
    part = ev[2] || ""; cut(ev[0]);
  }
  // A date: "January 15th", "on the 15th", "on 1/15". The next one to come, unless he gives the year.
  if (!rep) {
    const y = +today.slice(0, 4), m = +today.slice(5, 7) - 1, coming = (f) => { for (let i = 0; i < 3; i++) { const d = f(i); if (d && d >= today) return d; } return null; };
    const named = E2_DATE_RE.exec(text), nth = named ? null : E2_NTH_RE.exec(text), slash = named || nth ? null : E2_SLASH_RE.exec(text);
    if (named) { const mo = E2_MONTHS.indexOf(named[1].slice(0, 3).toLowerCase()); day = named[3] ? e2RealDay(+named[3], mo, +named[2]) : coming((i) => e2RealDay(y + i, mo, +named[2])); if (day) cut(named[0]); }
    else if (nth) { day = coming((i) => e2RealDay(y + Math.floor((m + i) / 12), (m + i) % 12, +nth[1])); if (day) cut(nth[0]); }
    else if (slash) { const yy = slash[3] && (+slash[3] < 100 ? 2000 + +slash[3] : +slash[3]); day = +slash[1] < 1 || +slash[1] > 12 ? null : yy ? e2RealDay(yy, slash[1] - 1, +slash[2]) : coming((i) => e2RealDay(y + i, slash[1] - 1, +slash[2])); if (day) cut(slash[0]); }
  }
  const soon = rep || day ? null : E2_IN_RE.exec(text);
  if (soon) {
    const n = /^an?$/i.test(soon[1]) ? 1 : +soon[1] || { two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10 }[soon[1].toLowerCase()];
    if (/^[dw]/i.test(soon[2])) day = e2AddDays(today, n * (/^w/i.test(soon[2]) ? 7 : 1));
    else { const at = nowMin + n * (/^h/i.test(soon[2]) ? 60 : 1); day = e2AddDays(today, Math.floor(at / 1440)); start = e2FromMin(at % 1440); }
    cut(soon[0]);
  }
  let d = rep || day ? null : E2_DAY_RE.exec(text);
  // "Sun screen" and "sat radio" are not days; "sat 3pm" and "on sun" are.
  if (d && /^(?:sun|sat|mon|wed)$/i.test(d[0].trim()) && !/^\s*(?:$|at\b|from\b|by\b|noon\b|\d)/i.test(text.slice(d.index + d[0].length))) d = null;
  let tonight = false;
  if (d) {
    const word = (d[1] || "today").toLowerCase(); part = d[2] || "";
    if (word === "today" || word === "tonight") { day = today; if (word === "tonight") { part = "night"; tonight = true; } }
    else if (word === "tomorrow" || word === "tmrw") day = e2AddDays(today, 1);
    else {
      const target = E2_DAYS.findIndex((n) => n.startsWith(word.slice(0, 3)));
      let ahead = (target - e2Weekday(today) + 7) % 7;
      if (!ahead) ahead = 7;
      if (/^\s*next /i.test(d[0]) && ahead < 7 && target > e2Weekday(today)) ahead += 7;
      day = e2AddDays(today, ahead);
    }
    cut(d[0]);
  }
  if (!part) part = (/\b(?:in the |at )?(morning|afternoon|evening|night)\b/i.exec(text) || [])[1] || "";
  const r = start ? null : E2_RANGE_RE.exec(text);
  if (r && (r[3] || r[6] || r[2] || r[5] || /\b(?:at|from)\s*\d/i.test(r[0]))) {
    const a = e2Hour(r[1], r[2], r[3] || (r[6] && +r[1] <= +r[4] && +r[4] !== 12 ? r[6] : r[3]), part); let b = e2Hour(r[4], r[5], r[6], part);
    if (a != null && b != null) {
      if (b <= a) b = b + 720 < 1440 && b + 720 > a ? b + 720 : null;
      start = e2FromMin(a); end = b == null ? null : e2FromMin(b);
      cut(r[0]);
    }
  }
  if (!start) {
    // The first number that is a time. A bare number is an amount: it needs "at", a colon or am/pm.
    for (const t of text.matchAll(E2_AT_RE)) {
      if (!t[1] && !t[3] && !t[4]) continue;
      const min = e2Hour(t[2], t[3], t[4], part);
      if (min != null) { start = e2FromMin(min); cut(/^\w/.test(t[0]) ? t[0] : t[0].slice(1)); break; }
    }
  }
  if (!start && /\bnoon\b|\b(?:at|by) midnight\b/i.test(text)) { const late = !/\bnoon\b/i.test(text); start = late ? "23:59" : "12:00"; text = text.replace(/\b(?:at |by )?(?:noon|midnight)\b/i, " "); }
  if (start) text = text.replace(/\b(?:in the (?:morning|afternoon|evening)|at night)\b/i, " ");
  else if (d && part && !rep) text = text.trimEnd() + (tonight ? " tonight " : /night/i.test(part) ? " at night " : ` in the ${part.toLowerCase()} `);
  text = text.replace(/\s+([,.;])/g, "$1").replace(/\s+/g, " ").replace(/^[\s,;:-]+|[\s,;:-]+$/g, "").replace(/\s+(?:at|on|by|from)$/i, "").trim();
  return { text, day: day || (start ? today : null), start, end, rep };
}

const e2OnDay = (b, key) => b.rep ? key >= b.day && b.rep.includes(e2Weekday(key)) && !b.skip?.includes(key) : b.day === key;

/* ---------- areas ---------- */
const E2_AREAS = [
  { id: "class", name: "Class", words: /\b(class(?:room)?|lesson|grad(?:e|es|ing)|quiz|test|student|parent|period|history|geography|government|econ(?:omics)?|unit|gimkit|syllabus|essay|bell ?ringer|field trip)(?:e?s)?\b/i },
  { id: "guide", name: "Guiding", words: /\b(guid(?:e|ed|ing)|trip|charter|boat|rod|reel|bait|tackle|bass|walleye|muskie|fish(?:ing)?|dock|launch|sponsor|vexus|mercury|lure|captain)(?:e?s)?\b/i },
  { id: "rent", name: "Rentals", words: /\b(ice|auger|house|castle|heater|propane|pontoon|rental|slip|cruise|trailer|generator|sled|turnover|damage)(?:e?s)?\b/i },
  { id: "sim", name: "Golf sim", words: /\b(golf|sim(?:ulator)?|bay|projector|screen|member(?:ship)?|gspro|door|league|tee|club)(?:e?s)?\b/i },
  { id: "consult", name: "AI work", words: /\b(consult(?:ing)?|client|proposal|audit|ai|agent|prompt|workflow|outreach|pitch|invoice|demo|automation|repo|app|site|website|deploy)(?:e?s)?\b/i },
  { id: "home", name: "Home", words: /\b(home|house ?work|wife|mom|dad|dog|gym|workout|walk|run|lift|doctor|dentist|groceries|laundry|guitar|read|sleep|bills?|birthday|flowers|family|oil change|truck)(?:e?s)?\b/i },
];
const e2AreaOf = (text) => {
  // "Ice house" is a rental and "house" alone is home, so the longer match wins.
  let best = null, score = 0;
  for (const a of E2_AREAS) {
    const hits = String(text).match(new RegExp(a.words.source, "gi"));
    const s = hits ? hits.join("").length + hits.length : 0;
    if (s > score) { best = a.id; score = s; }
  }
  return best;
};

/* One line of a brain dump becomes a plan with a time, a to-do for a day, or a to-do. */
function e2SortLine(line, today = e2DayKey()) {
  const raw = e2Clip(String(line).replace(/^\s*(?:[-*•]\s*|\d+[.)]\s+)/, ""), 240);
  if (!raw) return null;
  const top = /^(?:!|top:|must:|first:)\s*/i.test(raw);
  // "Every month" is more than this board can repeat, so it is kept once, in his words, and says so.
  if (E2_ODD_REPEAT.test(raw)) return { kind: "item", text: e2Cap(raw.replace(/^(?:!|top:|must:|first:)\s*/i, "")), area: e2AreaOf(raw), day: today, top, once: true };
  const w = e2When(raw.replace(/^(?:!|top:|must:|first:)\s*/i, ""), today);
  const text = e2Cap(w.text || raw);
  const area = e2AreaOf(raw);
  if (w.start || w.rep) return { kind: "block", title: text, day: w.day, start: w.start, end: w.end, area, ...(w.rep ? { rep: w.rep } : {}) };
  if (w.day && w.day !== today) return { kind: "item", text, area, day: w.day, top: false };
  return { kind: "item", text, area, day: today, top, later: /\b(someday|eventually|one day|maybe)\b/i.test(raw) };
}
const e2Cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/* ---------- sun and moon (NOAA's short solar formula, within about a minute) ---------- */
function e2Sun(dayKey, place = E2_PLACE) {
  const rad = Math.PI / 180, t0 = Date.parse(dayKey + "T12:00:00Z");
  const jc = (t0 / 86400000 + 2440587.5 - 2451545) / 36525;
  const L = (280.46646 + jc * (36000.76983 + jc * 0.0003032)) % 360, M = 357.52911 + jc * (35999.05029 - 0.0001537 * jc);
  const e = 0.016708634 - jc * (0.000042037 + 0.0000001267 * jc);
  const C = Math.sin(M * rad) * (1.914602 - jc * (0.004817 + 0.000014 * jc)) + Math.sin(2 * M * rad) * (0.019993 - 0.000101 * jc) + Math.sin(3 * M * rad) * 0.000289;
  const om = 125.04 - 1934.136 * jc, lam = L + C - 0.00569 - 0.00478 * Math.sin(om * rad);
  const eps = 23 + (26 + (21.448 - jc * (46.815 + jc * (0.00059 - jc * 0.001813))) / 60) / 60 + 0.00256 * Math.cos(om * rad);
  const dec = Math.asin(Math.sin(eps * rad) * Math.sin(lam * rad)) / rad;
  const y = Math.tan(eps / 2 * rad) ** 2;
  const eq = 4 / rad * (y * Math.sin(2 * L * rad) - 2 * e * Math.sin(M * rad) + 4 * e * y * Math.sin(M * rad) * Math.cos(2 * L * rad) - 0.5 * y * y * Math.sin(4 * L * rad) - 1.25 * e * e * Math.sin(2 * M * rad));
  const cos = Math.cos(90.833 * rad) / (Math.cos(place.lat * rad) * Math.cos(dec * rad)) - Math.tan(place.lat * rad) * Math.tan(dec * rad);
  if (cos > 1 || cos < -1) return null;
  const ha = Math.acos(cos) / rad, midnight = Date.parse(dayKey + "T00:00:00Z");
  return { rise: midnight + (720 - 4 * (place.lon + ha) - eq) * 60000, set: midnight + (720 - 4 * (place.lon - ha) - eq) * 60000 };
}
function e2Moon(t = Date.now()) {
  const age = ((t - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % 29.530588853, a = age < 0 ? age + 29.530588853 : age;
  const names = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
  return { age: a, lit: Math.round((1 - Math.cos(2 * Math.PI * a / 29.530588853)) / 2 * 100), name: names[Math.floor(a / 29.530588853 * 8 + 0.5) % 8] };
}

/* ---------- ice ----------
   Minnesota DNR "Traveling on ice": 4 inches on foot, 5 to 7 snowmobile or small ATV,
   7 to 8 side-by-side, all for new, clear ice; white ice needs double. Cars, trucks and
   wheelhouses have ranges by weight on the DNR's own chart, so Ember links to it. */
const E2_ICE_STEPS = [
  { min: 4, label: "On foot" },
  { min: 7, label: "Snowmobile or small ATV", range: "5 to 7" },
  { min: 8, label: "Side-by-side", range: "7 to 8" },
];
const E2_ICE_URL = "https://www.dnr.state.mn.us/safety/ice/travel.html";
function e2Ice(inches, clear = true) {
  // clear is true, false (white ice, worth half) or null when nobody said which.
  if (clear == null) return { worth: inches / 2, ok: [], unknown: true, line: inches < 4 ? "Below the DNR minimum for walking. Stay off." : "Clear or white? White ice counts for half, so Ember won't call it until you say." };
  const worth = clear ? inches : inches / 2;
  const ok = E2_ICE_STEPS.filter((s) => worth >= s.min);
  return { worth, ok, line: ok.length ? `${ok[ok.length - 1].label}: at the DNR minimum or better.` : "Below the DNR minimum for walking. Stay off." };
}

/* ---------- one week of work per area ---------- */
function e2Levels(board, now = Date.now()) {
  const since = now - 7 * 86400000;
  return board.areas.map((a) => {
    const done = board.moves.filter((m) => m.area === a.id && m.t >= since && m.t <= now + 60000).length;
    return { ...a, done, gap: Math.max(0, a.want - done), ratio: a.want ? done / a.want : 1 };
  });
}
// The channel furthest under its own fader. Nothing is "quiet" if every fader is met.
function e2Quiet(levels) {
  const under = levels.filter((l) => l.want > 0 && l.done < l.want);
  return under.sort((a, b) => a.ratio - b.ratio || b.gap - a.gap)[0] || null;
}

/* Days in a row with at least one move, counting today only once it has one. */
function e2Streak(times, today = e2DayKey()) {
  const days = new Set(times.map((t) => e2DayKey(t)));
  let n = 0, key = days.has(today) ? today : e2AddDays(today, -1);
  while (days.has(key)) { n++; key = e2AddDays(key, -1); }
  return n;
}
const E2_MARKS = [1, 3, 7, 14, 30, 50, 75, 100, 150, 200, 300, 365];
const e2NextMark = (n) => E2_MARKS.find((m) => m > n) || n + 100;

/* ---------- merging the phone's board with the Mac's ----------
   Every record carries u, the time it last changed. The newer copy of a record wins,
   and a delete (kept in `gone`) beats any older copy. */
const E2_LISTS = ["areas", "items", "goals", "blocks", "counters", "ice", "moves", "notes", "wall"];

/* ---------- the wall: what he has earned, hung where he can see it ----------
   A piece is { title, line, from, when, note } and may carry { pic, fill, look }: a logo or a photo, whether it
   fills the frame, and what it hangs as. Pieces that share a title and a giver hang as one board with a row each,
   the way a trophy board does. The pieces themselves live only in his board, never in this file: the repository is public. */
function e2WallBoards(pieces) {
  const by = new Map();
  for (const x of pieces) { const k = `${x.title}|${x.from || ""}`.toLowerCase(); if (!by.has(k)) by.set(k, { id: x.id, title: x.title, from: x.from || "", pieces: [] }); by.get(k).pieces.push(x); }
  return [...by.values()].map((g) => ({ ...g, kind: e2WallKind(g.pieces[0]) }));
}
// What it hangs as: "paper", a sheet behind glass, or "brass", an engraved plate. He can say; otherwise the words do.
function e2WallKind(x) {
  if (x.look === "paper" || x.look === "brass") return x.look;
  const all = `${x.title} ${x.line} ${x.from}`;
  return !/angler|champion|award|medal|trophy|tournament|record|club|league|hall of fame/i.test(all) && /degree|bachelor|master|doctor|diploma|certif|licen[sc]e|graduat|associate/i.test(all) ? "paper" : "brass";
}
// A picture on a piece: small enough that a full wall still fits what his devices can match (256 KB for the whole board).
const E2_PIC_MAX = 44000, E2_PICS_MAX = 176000, e2PicOk = (v) => typeof v === "string" && v.length <= E2_PIC_MAX && /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
// Boards with rows are tall and hang on the left; single pieces hang on the right. With only one kind, they are shared out.
function e2WallSides(boards) {
  const rows = boards.filter((g) => g.pieces.length > 1), ones = boards.filter((g) => g.pieces.length < 2);
  if (rows.length && ones.length) return [rows, ones];
  const all = rows.length ? rows : ones, half = Math.floor(all.length / 2);
  return [all.slice(0, half), all.slice(half)];
}
function e2Merge(a, b) {
  if (!b) return a; if (!a) return b;
  const gone = { ...a.gone };
  for (const [id, t] of Object.entries(b.gone || {})) gone[id] = Math.max(gone[id] || 0, t);
  const out = { ...a, v: 1, gone };
  for (const key of E2_LISTS) {
    const map = new Map();
    for (const r of [...(a[key] || []), ...(b[key] || [])]) {
      if (!r?.id || (gone[r.id] || 0) >= (r.u || 0)) continue;
      const seen = map.get(r.id);
      const next = !seen || (r.u || 0) > (seen.u || 0) ? r : seen;
      map.set(r.id, key === "counters" && seen ? { ...next, log: e2MergeLog(seen.log, r.log) } : key === "goals" && seen ? { ...next, steps: e2MergeSteps(next.id, seen.steps, r.steps, gone) } : next);
    }
    out[key] = [...map.values()];
  }
  out.moves = out.moves.sort((x, y) => x.t - y.t).slice(-1500);
  out.lines = e2MergeLog(a.lines, b.lines);
  return out;
}
/* A saved copy added back: what is here and newer stays, and anything removed since then
   returns. A plain merge would treat the removals as the last word. */
function e2Restore(b, copy, now = Date.now()) {
  const gone = { ...b.gone }, back = { ...copy, gone: {} };
  for (const key of E2_LISTS) {
    const here = new Set(b[key].map((r) => r.id));
    back[key] = copy[key].map((r) => { if (here.has(r.id)) return r; delete gone[r.id]; return { ...r, u: now }; });
  }
  for (const g of copy.goals) for (const s of g.steps) delete gone[`${g.id}:${s.t}`];
  return e2Merge({ ...b, gone }, back);
}
// Steps are history, so both devices' steps are kept. An undone step is marked in `gone`.
function e2MergeSteps(goal, a = [], b = [], gone = {}) {
  const at = new Map(); for (const s of [...(a || []), ...(b || [])]) if (s && !gone[`${goal}:${s.t}`]) at.set(s.t, s);
  return [...at.values()].sort((x, y) => x.t - y.t).slice(-400);
}
function e2MergeLog(a = {}, b = {}) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b || {})) if (!out[k] || (v?.u || 0) > (out[k].u || 0)) out[k] = v;
  return out;
}

/* ---------- finding what he means by a few words ---------- */
const e2Words = (s) => String(s).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 && !/^(the|and|for|with|that|this|from|step|task|done|list)$/.test(w));
function e2Find(list, query, text = (x) => x.text, least = 0.5) {
  const q = e2Words(query);
  if (!q.length) return null;
  let best = null, score = 0;
  for (const x of list) {
    const words = new Set(e2Words(text(x))), s = q.filter((w) => words.has(w) || [...words].some((v) => v.startsWith(w) || w.startsWith(v))).length / q.length;
    if (s > score) { best = x; score = s; }
  }
  return score >= least ? best : null;
}

/* ---------- links that open a filled-in form; nothing is sent ---------- */
const e2GCal = ({ title, day, start, end, details }) => {
  const p = new URLSearchParams({ action: "TEMPLATE", text: title || "", ctz: E2_TZ });
  const flat = (k) => k.replaceAll("-", "");
  if (start) {
    let from = e2ToMin(start), to = end ? e2ToMin(end) : from + 60;
    if (to <= from) to += 1440;
    const endDay = to >= 1440 ? e2AddDays(day, 1) : day;
    p.set("dates", `${flat(day)}T${start.replace(":", "")}00/${flat(endDay)}T${e2FromMin(to % 1440).replace(":", "")}00`);
  } else p.set("dates", `${flat(day)}/${flat(e2AddDays(day, 1))}`);
  if (details) p.set("details", details);
  return "https://calendar.google.com/calendar/render?" + p;
};
// "[(218) 555-0142](tel:+12185550142)", as a model reading the phone account writes a number: only what is to be read
const e2Unlink = (s) => String(s).replace(/\[([^\[\]]+)\]\((?:tel:|mailto:|https?:)[^()\s]*\)/g, "$1");
const e2Phone = (s) => { const d = String(s || "").replace(/\D/g, ""); return d.length === 10 ? "+1" + d : d.length === 11 && d[0] === "1" ? "+" + d : null; };

/* ---------- needs you: people first ----------
   Calls and emails come in one list. A person who wrote or called goes first. Store ads,
   receipts and anything sent from an address nobody reads go behind a quiet "N others",
   and never get a "Draft a reply" button. Pure: no clock, no storage. */
const E2_NOREPLY = /(?:^|[^a-z])(?:no|do)[-_. ]?(?:not[-_. ]?)?reply|mailer-daemon|postmaster|^bounces?(?:$|[+.\-])|^notif(?:y|ications?)$|^alerts?$|^auto(?:mated|confirm)?$/i;
const E2_BULK_LOCAL = /^(?:news(?:letter)?s?|marketing|promos?|promotions?|deals?|offers?|sales?|rewards?|updates?|digest|store|shop|team|hello|hi|info|e?mail|orders?|receipts?|billing|accounts?|service|members?|club|community|events?|welcome|announce(?:ments?)?)$/i;
const E2_BULK_NAME = /\b(?:newsletter|rewards?|deals?|outfitters?|superstore|marketing|promotions?|weekly ad|daily digest)\b|\.com\b/i;
const E2_PROMO = /\d{1,2}\s?% off|\bsave (?:up to )?\$?\d|\bcoupon|\bpromo code|free shipping|limited[- ]time|last chance|ends (?:tonight|today|soon)|clearance|black friday|cyber monday|new arrivals|back in stock|shop now|unsubscribe|\bnewsletter\b|weekly (?:ad|digest)|order confirm|has shipped|out for delivery|your (?:receipt|statement) (?:is|from)|verify your email|password reset|security alert/i;
// Services that sign with nothing but their own name. Banks, payments and booking services are left out on purpose: what they write can need him.
const E2_SERVICE_NAME = /^(?:the )?(?:grok|xai|chatgpt|openai|anthropic|perplexity|gemini|copilot|midjourney|elevenlabs|github|gitlab|cloudflare|vercel|zapier|canva|notion|slack|dropbox|linkedin|facebook|instagram|tiktok|youtube|pinterest|reddit|nextdoor|google(?: \w+)?|apple(?: \w+)?|amazon(?:\.com)?|microsoft(?: \w+)?|netflix|spotify|hulu|doordash|uber|lyft|walmart|costco|ebay|etsy|temu|usps|ups|fedex)(?: (?:team|support|updates?|news))?$/i;
const E2_PERSONAL_MAIL = /@(?:gmail|googlemail|yahoo|outlook|hotmail|icloud|me|mac|aol|live|msn|proton|protonmail|pm|fastmail|comcast|charter|att|verizon)\.[a-z.]+$/i;
function e2NeedKind(type, x) {
  const from = String(x?.from || ""), addr = (from.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/) || [""])[0].toLowerCase();
  const local = addr.split("@")[0], name = from.replace(/<[^>]*>/g, " ").replace(addr, " ").replace(/["']/g, "").trim();
  if (type === "call") return /\bspam\b|\bscam\b|telemarket|robo ?call|potential fraud/i.test(`${from} ${x?.note || ""}`) ? "robot" : "person";
  if (E2_NOREPLY.test(local) || E2_NOREPLY.test(name)) return "robot";
  const personal = E2_PERSONAL_MAIL.test(addr);
  if (!personal && (E2_SERVICE_NAME.test(name) || E2_BULK_LOCAL.test(local) || E2_BULK_NAME.test(name) || E2_PROMO.test(String(x?.subject || "")))) return "ad";
  return "person";
}
/* list: [{ type: "call" | "email", x }] -> { people, others }, each row with kind and reply (may a reply be drafted). */
function e2NeedsSplit(list) {
  const people = [], others = [];
  for (const n of Array.isArray(list) ? list : []) {
    if (!n || !n.x) continue;
    const kind = e2NeedKind(n.type, n.x), row = { ...n, kind, reply: kind === "person" };
    (kind === "person" ? people : others).push(row);
  }
  return { people, others };
}
