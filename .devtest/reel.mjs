// Ember's one page in a real browser: every place, every window size, the real clicks.
//   node .devtest/ember2-check.mjs                    checks
//   EMBER_SHOTS=dir node .devtest/ember2-check.mjs    checks, then a picture of every screen and the measured layouts
//   EMBER_PLACES=throne EMBER_SIZES=1440x900 ...      a part of it (a branch can also name sizes in .devtest/only-sizes.txt while it is being built)
//   EMBER_CHECK_MINUTES=37                             the checks stop themselves after this long, so a slow run still keeps its pictures
// WebGL runs on the software renderer here, at about one frame a second. So this file cannot say how fast a
// real graphics card draws the stage. What it does measure in a voice turn, on the real clock: the page's own
// work for a frame, and that no main-thread task runs long. The 30-a-second rule itself is a unit test
// (.devtest/ember2-logic.test.mjs), because it is arithmetic.
// All people, numbers, messages and events here are made up.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createChatTestServer } from "./chat-test-server.mjs";

const SHOTS = process.env.EMBER_SHOTS || "", ROOT = new URL("../", import.meta.url);
const stageSrc = readFileSync(new URL("src/ember2/30-stage.jsx", ROOT), "utf8");
const BUILT = [...stageSrc.matchAll(/\{ id: "(\w+)", built: true/g)].map((m) => m[1]);
const SCENES = Object.fromEntries(await Promise.all(BUILT.map(async (p) => [p, (await import(new URL(`assets/ember/stage/places/${p}/scene.mjs`, ROOT).href)).default])));
const PLACES = BUILT.filter((p) => !process.env.EMBER_PLACES || process.env.EMBER_PLACES.split(",").includes(p));
const onlySizes = new URL(".devtest/only-sizes.txt", ROOT), SIZE_NAMES = (process.env.EMBER_SIZES || (existsSync(onlySizes) ? readFileSync(onlySizes, "utf8").replace(/\s+/g, "") : "")).split(",").filter(Boolean);
const SIZES = [["987x963", 987, 963], ["1440x900", 1440, 900], ["1728x990", 1728, 990], ["1920x1080", 1920, 1080], ["1280x720", 1280, 720], ["390x844", 390, 844, 1], ["430x932", 430, 932, 1], ["844x390", 844, 390, 1]]
  .map(([name, width, height, phone]) => ({ name, width, height, phone: Boolean(phone) })).filter((s) => !SIZE_NAMES.length || SIZE_NAMES.includes(s.name));
const MAIN = ["1440x900", "987x963", "390x844"];          // the sizes that get every state and every drawer pictured
const size = (name) => SIZES.find((s) => s.name === name) || SIZES[0];
const NOW = new Date("2026-12-22T16:40:00Z"); // 10:40 AM Central
const app = await createChatTestServer(), failures = []; let count = 0;
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--enable-webgl"] });
// A run that the job's own time limit cuts off keeps nothing, not even its log. So the checks stop themselves first and say where they were.
const LIMIT = Number(process.env.EMBER_CHECK_MINUTES || 37), began = Date.now();
setTimeout(() => { console.log(`FAIL the checks finish inside ${LIMIT} minutes :: stopped after ${count} checks; what was pictured so far is kept`); process.exit(1); }, LIMIT * 60000).unref();
const check = (label, ok, extra = "") => { count++; if (!ok) failures.push(label); console.log(`${ok ? "PASS" : "FAIL"} ${label}${extra !== "" && !ok ? ` :: ${extra}` : ""}`); };
const note = (label, value) => console.log(`NOTE ${label}: ${typeof value === "string" ? value : JSON.stringify(value)}`);

const day = (n) => new Date(Date.parse("2026-12-22T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), T = NOW.getTime(), H = 3600e3, D = 24 * H;
const areas = [["class", "Class", 5], ["guide", "Guiding", 2], ["rent", "Rentals", 4], ["sim", "Golf sim", 3], ["consult", "AI work", 5], ["home", "Home", 3]].map(([id, name, want], order) => ({ id, name, want, order, u: 1 }));
const BOARDS = {
  // what the owner most likely has on a normal day: a couple of to-dos and little else
  likely: () => ({ v: 1, gone: {}, lines: {}, items: [{ id: "a", text: "Grade the Unit 4 quizzes", area: "class", day: day(0), top: true, t: T, u: 1 }, { id: "b", text: "Order tip-ups", area: "guide", day: day(0), t: T, u: 1 }], blocks: [], goals: [], counters: [], areas, moves: [], ice: [], notes: [] }),
  full: () => ({
    v: 1, gone: {}, lines: { [day(-1)]: { text: "Two houses ready before lunch.", u: 1 }, [day(-2)]: { text: "Said no to one thing. Felt good.", u: 1 } },
    items: [{ id: "a", text: "Grade the Unit 4 quizzes", area: "class", day: day(0), top: true, t: T, u: 1 }, { id: "b", text: "Send the audit proposal", area: "consult", day: day(0), top: true, t: T, u: 1 }, { id: "c", text: "Charge the auger batteries", area: "rent", day: day(0), top: true, done: T - H, t: T, u: 1 },
      { id: "d", text: "Order tip-ups", area: "guide", day: day(0), t: T, u: 1 }, { id: "e", text: "Check the bay 2 projector", area: "sim", day: day(-1), t: T, u: 1 }, { id: "f", text: "Learn one slide lick", area: "home", day: null, t: T, u: 1 }],
    blocks: [{ id: "p1", title: "Gym", day: day(-1), start: "06:00", end: "06:45", area: "home", rep: [1, 2, 4], doneOn: [day(0)], u: 1 }, { id: "p2", title: "Write the bell ringer", day: day(0), start: "12:15", end: "12:45", area: "class", u: 1 }, { id: "p3", title: "Swap augers", day: day(2), start: "07:00", end: "09:00", area: "rent", u: 1 }],
    goals: [{ id: "g1", name: "Three steady consulting clients", why: "Work that uses what I am best at.", area: "consult", next: "Text one past client a thank you", steps: Array.from({ length: 9 }, (_, i) => ({ t: T - i * 1.4 * D, text: `Step ${9 - i}` })).reverse(), u: 1 },
      { id: "g2", name: "Play a full set again", why: "", area: "home", next: "Tune the guitar and leave it out", steps: [{ t: T - 3 * D, text: "New strings" }], u: 1 }],
    counters: [{ id: "water", name: "Water", unit: "glasses", target: 8, step: 1, log: { [day(0)]: { n: 3, u: 1 } }, order: 0, u: 1 }, { id: "reach", name: "People contacted", unit: "today", target: 2, step: 1, log: { [day(0)]: { n: 2, u: 1 } }, order: 1, u: 1 }, { id: "move", name: "Movement", unit: "min", target: 30, step: 10, log: { [day(0)]: { n: 20, u: 1 } }, order: 2, u: 1 }],
    areas, moves: Object.entries({ class: 4, guide: 1, rent: 5, sim: 2, consult: 1, home: 3 }).flatMap(([area, n]) => Array.from({ length: n }, (_, i) => ({ id: area + i, t: T - i * D * 0.9 - H, area, text: "done", u: 1 }))),
    ice: [{ id: "i", lake: "North landing", inches: 7.5, clear: true, t: T - D, u: 1 }], notes: [{ id: "n", text: "Heater two needs a new hose", t: T - D, u: 1 }],
  }),
};
const events = [{ time: "8:00 AM", start: "2026-12-22T08:00:00-06:00", title: "Staff meeting", detail: "Library", link: "https://calendar.google.com/calendar/event?eid=a" }, { time: "1:00 PM", start: "2026-12-22T13:00:00-06:00", title: "Ice house turnover", detail: "House 3", link: "https://calendar.google.com/calendar/event?eid=b" }, { time: "3:30 PM", start: "2026-12-22T15:30:00-06:00", title: "Client call", detail: "", link: "https://calendar.google.com/calendar/event?eid=c" }];
const FEEDS = {
  likely: { voicemails: [], events, emails: [{ from: "Northwoods Outfitters <deals@northwoods.example>", time: "7:05 AM", subject: "40% off augers this weekend only", id: "18f0a1b2c3d4e5f7" }, { from: "Dana Whitfield <dana.whitfield@mail.example>", time: "9:31 AM", subject: "Can we move Thursday to 4?", id: "18f0a1b2c3d4e5f6" }, { from: "no-reply@parcels.example", time: "6:40 AM", subject: "Your order has shipped", id: "18f0a1b2c3d4e5f8" }] },
  full: { events, voicemails: [{ from: "(218) 555-0142", line: "Pontoon", time: "9:52 AM", note: "", vm: "Hi, we have an ice house Saturday for four people. Could we get in an hour early to set up? Thanks." }, { from: "(701) 555-0177", line: "Fishing", time: "8:20 AM", note: "Missed, no voicemail left.", vm: "" }],
    emails: [{ from: "Sam Rivera <sam@riverabuilders.example>", time: "9:31 AM", subject: "Can we move the Thursday call to Friday?", id: "18f0a1b2c3d4e5f6" }, { from: "Sample Supply Co <orders@samplesupply.example>", time: "7:05 AM", subject: "Your auger blades shipped", id: "18f0a1b2c3d4e5f7" }] },
};
const weather = { place: "Detroit Lakes, MN", source: "National Weather Service", fetchedAt: NOW.toISOString(), updatedAt: NOW.toISOString(), alertsChecked: true, alerts: [], periods: [{ name: "Today", day: true, temp: 14, unit: "F", wind: "NW 10 to 15 mph", pop: 10, short: "Mostly sunny", detail: "Mostly sunny, with a high near 14. Northwest wind 10 to 15 mph." }], hours: [{ at: NOW.toISOString(), temp: 9, wind: "NW 12 mph", pop: 5, short: "Sunny" }] };
const ANSWER = "Yes, **8 inches of new, clear ice** is enough for a side-by-side by the Minnesota DNR guide.\n\n- **On foot:** 4 inches\n- **Snowmobile or small ATV:** 5 to 7 inches\n- **Side-by-side:** 7 to 8 inches\n\n## Before you drive out\n1. Drill a hole every 150 feet.\n2. Count white ice as half.\n\n| Load | Clear ice | White ice |\n| --- | --- | --- |\n| Walking | 4 in | 8 in |\n| Side-by-side | 7 to 8 in | 14 to 16 in |";

async function open(sz, { place = PLACES[0], board = "likely", api = true, settings = {}, gl = true, reduce = false, freeze = true, clock = true } = {}) {
  const context = await browser.newContext({ viewport: { width: sz.width, height: sz.height }, ...(sz.phone ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : sz.dsf ? { deviceScaleFactor: sz.dsf } : {}), serviceWorkers: "block", timezoneId: "America/Chicago", locale: "en-US", reducedMotion: reduce ? "reduce" : "no-preference" });
  const page = await context.newPage(), errors = [], asked = [], hold = { wait: null, fail: false };
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/fonts\.g|Failed to load resource|GroupMarkerNotSet|GPU stall/.test(m.text())) errors.push(m.text()); });
  // A fixed time for every page but the pacing one. The fake clock also fakes animation frames, so nothing about speed is measured under it.
  if (clock) await page.clock.install({ time: NOW });
  await page.addInitScript(({ b, s, api, place, gl, test }) => {
    if (api) window.__EMBER_AUTOSYNC_TEST = true;
    window.__EMBER_STAGE_TEST = test; window.__EMBER_PLACE = place;
    if (!gl) { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return /webgl/.test(kind) ? null : real.call(this, kind, ...rest); }; }
    if (!sessionStorage.seeded) { sessionStorage.seeded = 1; if (b) localStorage.setItem("ember2-board", JSON.stringify(b)); localStorage.setItem("ember2-settings", JSON.stringify(s)); }
  }, { b: BOARDS[board] ? BOARDS[board]() : null, s: settings, api, place: settings.skin ? null : place, gl, test: { freeze, scale: sz.phone ? 2 : 1 } });
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url()).pathname, json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (!api) return json({ error: "off" }, 503);
    if (url.endsWith("/weather")) return json(weather);
    if (url.endsWith("/status")) return json({ connectors: { quo: "connected", gmail: "connected", calendar: "connected", gdrive: "connected" } });
    if (url.endsWith("/board")) return json({ error: "not_configured" }, 503);
    if (url.endsWith("/messages")) {
      const body = route.request().postDataJSON(), q = JSON.stringify(body.messages.at(-1).content); asked.push(body);
      const feeds = FEEDS[board] || FEEDS.likely;
      const say = (text, servers = []) => json({ id: "m", model: body.model, stop_reason: "end_turn", content: [...servers.flatMap((s) => [{ type: "mcp_tool_use", id: s, name: "read", server_name: s, input: {} }, { type: "mcp_tool_result", tool_use_id: s, is_error: false, content: [] }]), { type: "text", text }] });
      if (/ONLY valid JSON/.test(q)) return say(JSON.stringify(feeds), ["quo", "gmail", "calendar"]);
      if (/ONLY JSON/.test(q)) return say(JSON.stringify({ events: feeds.events.map((e) => ({ ...e, end: e.start.replace(/T(\d\d)/, (_, h) => `T${String(+h + 1).padStart(2, "0")}`) })) }), ["calendar"]);
      if (/reply text message|reply email/.test(q)) return say("Hi Dana,\nThursday at 4 works. See you then.");
      if (/smaller first piece/.test(q)) return say("Find one past client’s number");
      if (hold.fail) return json({ error: { type: "overloaded_error", message: "Overloaded" } }, 529);
      if (hold.wait) await hold.wait;
      return say(ANSWER);
    }
    return json({});
  });
  await page.goto(app.url);
  await page.waitForSelector(".e2-stage");
  return { page, context, errors, asked, hold, sz };
}
// Every picture on the page is waited for. One that loads lazily and lies out of view (the lower places in the picker, once there are
// three or more, on a phone) would never come and the wait would never end: so it is asked for first, and no picture is waited on for ever.
const fonts = (page) => page.evaluate(() => document.fonts.ready.then(() => Promise.all([...document.images].map((i) => { if (i.loading === "lazy") i.loading = "eager"; return Promise.race([Promise.resolve(i.decode?.()).catch(() => {}), new Promise((r) => setTimeout(r, 10000))]); }))));
// the engine is frozen in these pages: it moves and draws only when asked, so a picture is of a finished frame
const live = async (page) => { await page.waitForFunction(() => window.__emberStage || window.__emberStageError || document.querySelector('.e2-stage[data-stage="none"]'), null, { timeout: 60000 }); return page.evaluate(() => (window.__emberStage ? "live" : window.__emberStageError || "none")); };
const paint = (page, settle = 1.5) => page.evaluate((s) => (window.__emberStage ? window.__emberStage.renderOnce({ settle: s }) : null), settle);
const calm = (page) => page.waitForTimeout(220);
const shot = async (page, name, settle = 1.5) => { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); await fonts(page); await calm(page); await paint(page, settle); await page.screenshot({ path: `${SHOTS}/${name}.jpg`, type: "jpeg", quality: 84, timeout: 45000 }); };
const force = async (page, phase, phrase) => { await page.evaluate(([p, words]) => { window.__emberPhase?.(p); if (words) window.__emberStage?.signal("phrase", words); }, [phase, phrase || ""]); await calm(page); };

/* Her face: where the scene draws it, worked out from the page's own box for her. It must be whole on the screen,
   under nothing, and a tap on it must reach her. */
const face = async (page, place) => {
  const { box, shape, w, h, covers } = await page.evaluate(() => {
    const root = document.querySelector(".e2-stage"), el = root.querySelector(".e2-ember-box"); let x = 0, y = 0, n = el;
    while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    const covers = [...root.querySelectorAll('.e2-drawer[data-stage-open="1"]'), ...(root.dataset.tall === "true" ? [root.querySelector(".e2-win")] : [])].map((c) => { const r = c.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; });
    return { box: { x, y, w: el.offsetWidth, h: el.offsetHeight }, shape: root.dataset.shape, w: innerWidth, h: innerHeight, covers };
  });
  const sc = SCENES[place], r = sc.heroRect(box, shape, { w, h }), f = sc.face, q = [r[0] + f[0] * r[2], r[1] + f[1] * r[3], r[0] + (f[0] + f[2]) * r[2], r[1] + (f[1] + f[3]) * r[3]];
  const hit = await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x, y)?.closest(".e2-orb.e2-ember")), [(q[0] + q[2]) / 2, (q[1] + q[3]) / 2]);
  return { rect: q.map(Math.round), size: [Math.round(q[2] - q[0]), Math.round(q[3] - q[1])], hero: [Math.round(r[2]), Math.round(r[3])], share: Math.round((q[3] - q[1]) / h * 100),
    inView: q[0] >= -2 && q[1] >= -2 && q[2] <= w + 2 && q[3] <= h + 2, covered: covers.some((c) => q[0] < c[2] - 2 && q[2] > c[0] + 2 && q[1] < c[3] - 2 && q[3] > c[1] + 2), hit };
};
/* Words of the page that lie under the open drawer or the big window and can still be seen. There must be none,
   because the stage draws that glass below the page's words. */
const bleed = (page) => page.evaluate(() => {
  const root = document.querySelector(".e2-stage"), covers = [...root.querySelectorAll('.e2-drawer[data-stage-open="1"]'), ...(root.dataset.tall === "true" ? [root.querySelector(".e2-win")] : [])], out = [];
  for (const c of covers) {
    const o = c.getBoundingClientRect(), walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const el = n.parentElement; if (!n.textContent.trim() || c.contains(el) || el.closest(".e2-sr,.e2-skip,.e2-toast,.e2-veil,script,style,option")) continue;
      const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect();
      if (r.width < 2 || r.height < 2 || !(r.left < o.right - 3 && r.right > o.left + 3 && r.top < o.bottom - 3 && r.bottom > o.top + 3)) continue;
      let seen = getComputedStyle(el).visibility !== "hidden";
      for (let k = el; seen && k && k !== root; k = k.parentElement) { const cs = getComputedStyle(k); if (cs.display === "none" || parseFloat(cs.opacity) < 0.05) seen = false; }
      for (let k = el.parentElement; seen && k && k !== root; k = k.parentElement) { if (getComputedStyle(k).overflowY !== "visible") { const b = k.getBoundingClientRect(); if (r.bottom <= b.top + 1 || r.top >= b.bottom - 1 || r.right <= b.left + 1 || r.left >= b.right - 1) seen = false; } }
      if (seen) out.push(`${el.className || el.tagName} "${n.textContent.trim().slice(0, 22)}"`);
    }
  }
  return [...new Set(out)].slice(0, 6);
});
/* The three readings that are not whole on the screen and in sight. */
const lost = (page) => page.evaluate(() => [".r-next", ".r-needs", ".r-step"].filter((sel) => { const el = document.querySelector(sel), r = el.getBoundingClientRect(), cs = getComputedStyle(el); return cs.visibility === "hidden" || cs.display === "none" || r.width < 40 || r.top < -2 || r.left < -2 || r.bottom > innerHeight + 2 || r.right > innerWidth + 2; }));

/* ----- measuring the picture: a second page decodes screenshots so nothing has to be installed ----- */
const probe = await (await browser.newContext()).newPage();
const load = (buf) => probe.evaluate(async (b64) => { const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode(); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0); window.pic = g.getImageData(0, 0, c.width, c.height); window.old = window.old || {}; return [c.width, c.height]; }, buf.toString("base64"));
const lum = (rects, k) => probe.evaluate(([rects, k]) => rects.map(([x, y, w, h]) => {
  const p = window.pic, L = [], lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  for (let j = Math.max(0, Math.floor(y * k)); j < Math.min(p.height, Math.ceil((y + h) * k)); j++) for (let i = Math.max(0, Math.floor(x * k)); i < Math.min(p.width, Math.ceil((x + w) * k)); i++) { const o = (j * p.width + i) * 4; L.push(0.2126 * lin(p.data[o]) + 0.7152 * lin(p.data[o + 1]) + 0.0722 * lin(p.data[o + 2])); }
  L.sort((a, b) => a - b); const at = (q) => L[Math.min(L.length - 1, Math.floor(q * L.length))] ?? 0;
  return { lo: at(0.1), mid: at(0.5), hi: at(0.9), n: L.length };      // a tenth may be a spark crossing or the rim of the piece; the rest is what the word is read against
}), [rects, k]);
const keep = (name) => probe.evaluate((n) => { window.old[n] = window.pic; }, name);
const differ = (a, b, [x, y, w, h], k) => probe.evaluate(([a, b, x, y, w, h, k]) => { const A = window.old[a], B = window.old[b]; let sum = 0, n = 0; h += Math.min(0, y); w += Math.min(0, x); x = Math.max(0, x); y = Math.max(0, y); for (let j = Math.floor(y * k); j < Math.min(A.height, (y + h) * k); j += 2) for (let i = Math.floor(x * k); i < Math.min(A.width, (x + w) * k); i += 2) { const o = (j * A.width + i) * 4; sum += Math.abs(A.data[o] - B.data[o]) + Math.abs(A.data[o + 1] - B.data[o + 1]) + Math.abs(A.data[o + 2] - B.data[o + 2]); n += 3; } return sum / Math.max(1, n); }, [a, b, x, y, w, h, k]);
/* Contrast of real words against what is really behind them: the words are hidden for one screenshot, and each
   word's colour is compared with the brightest (or darkest) tenth of the pixels under its letters. */
async function contrast(page, sz, selectors) {
  const once = await measure(page, sz, selectors); if (!once.some((w) => w.ratio < 4.5)) return once;
  // On a starved machine a picture can be taken a moment before the words are hidden. A real fault shows twice, so a low one is measured again.
  await page.waitForTimeout(600); const twice = await measure(page, sz, selectors);
  return twice.map((w, i) => (once[i] && once[i].sel === w.sel && once[i].text === w.text && once[i].ratio > w.ratio ? once[i] : w));
}
async function measure(page, sz, selectors) {
  const words = await page.evaluate((sels) => {
    const out = [], rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
    for (const sel of sels) for (const el of document.querySelectorAll(sel)) {
      const node = [...el.childNodes].find((n) => n.nodeType === 3 && n.textContent.trim()) || (el.matches("textarea,select,input") ? el : null); if (!node) continue;
      let r = node.nodeType === 3 ? (() => { const g = document.createRange(); g.selectNodeContents(node); return g.getBoundingClientRect(); })() : (() => { const b = el.getBoundingClientRect(), fs = parseFloat(getComputedStyle(el).fontSize), pl = parseFloat(getComputedStyle(el).paddingLeft), pt = el.matches("textarea") ? parseFloat(getComputedStyle(el).paddingTop) : (b.height - fs * 1.2) / 2; return new DOMRect(b.left + pl, b.top + pt, Math.min(b.width - pl * 2, fs * 9), fs * 1.2); })();
      const cs = getComputedStyle(el); if (r.width < 4 || r.height < 4 || cs.visibility === "hidden" || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
      // what can be seen of it: a word that runs on under an ellipsis, or out of a scroller, is measured only where it shows
      let [x0, y0, x1, y1] = [r.left, r.top, r.right, r.bottom];
      for (let n = el; n && n !== document.documentElement; n = n.parentElement) { const o = getComputedStyle(n); if (o.overflowX !== "visible" || o.overflowY !== "visible") { const b = n.getBoundingClientRect(); x0 = Math.max(x0, b.left); y0 = Math.max(y0, b.top); x1 = Math.min(x1, b.right); y1 = Math.min(y1, b.bottom); } }
      if (x1 - x0 < 4 || y1 - y0 < r.height * 0.7) continue;
      // the letters themselves: a line is taller than its letters
      const trim = (y1 - y0) * 0.12; r = new DOMRect(x0, y0 + trim, x1 - x0, y1 - y0 - trim * 2);
      let alpha = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) alpha *= parseFloat(getComputedStyle(n).opacity);
      const col = el.matches("textarea") && !el.value ? rgb(getComputedStyle(el, "::placeholder").color) : rgb(cs.color);
      out.push({ sel, text: (el.matches("select") ? el.selectedOptions[0]?.textContent : el.value || el.textContent || "").trim().slice(0, 26), rect: [r.left, r.top, r.width, r.height], color: col, alpha: alpha * (col[3] ?? 1), size: parseFloat(cs.fontSize) });
    }
    return out;
  }, selectors);
  // The picture under the words must be a finished frame at every size. When the stage has just gone live its canvas is still
  // fading in over the still (0.6 s), and a measurement taken in that fade reads the still through the glass: so the fade is
  // switched off here, a frame is drawn, and the picture is taken only once the canvas is fully there.
  const style = await page.addStyleTag({ content: "*,*::placeholder,*::before,*::after{color:transparent!important;text-shadow:none!important;caret-color:transparent!important;-webkit-text-fill-color:transparent!important}.e2-canvas,.e2-still,.e2-hero-still{transition:none!important}" });
  await paint(page, 0);
  await page.waitForFunction(() => { const st = document.querySelector(".e2-stage"); if (!st || st.dataset.live == null) return true; const c = st.querySelector(".e2-canvas"), k = st.querySelector(".e2-still"); return c && getComputedStyle(c).opacity === "1" && (!k || getComputedStyle(k).opacity === "0"); }, null, { timeout: 5000 }).catch(() => {});
  await paint(page, 0); await load(await page.screenshot({ type: "png", timeout: 45000 })); await style.evaluate((n) => n.remove());
  const k = sz.phone ? 2 : 1, under = await lum(words.map((w) => w.rect), k), lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  return words.map((w, i) => {
    const u = under[i], mid = Math.sqrt(u.mid) * 255, mix = (c) => c * w.alpha + mid * (1 - w.alpha), L = 0.2126 * lin(mix(w.color[0])) + 0.7152 * lin(mix(w.color[1])) + 0.0722 * lin(mix(w.color[2]));
    return { ...w, ratio: L > u.mid ? (L + 0.05) / (u.hi + 0.05) : (u.lo + 0.05) / (L + 0.05) };
  });
}
const WORDS = [".e2-read-top", ".e2-when", ".e2-read strong", ".e2-read small", ".e2-read small span", ".e2-odo span", ".e2-key span", ".e2-pin", ".e2-pin.pick select", ".e2-box", ".e2-send", ".e2-win .e2-try p", ".e2-win .e2-chip", ".e2-ember-say", ".e2-hint", ".e2-answer p", ".e2-answer li", ".e2-asked p", ".e2-drawer-head h2", ".e2-drawer-body h2", ".e2-drawer-body p", ".e2-drawer-body strong", ".e2-drawer-body small", ".e2-drawer-body .e2-btn"];

/* What must be on the screen, whole, at rest. */
const resting = (page) => page.evaluate(() => {
  const w = innerWidth, h = innerHeight, see = (sel) => [...document.querySelectorAll(sel)].filter((el) => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 2 && r.height > 2 && cs.visibility !== "hidden" && cs.display !== "none"; });
  const inside = (el) => { const r = el.getBoundingClientRect(); return r.left >= -1.5 && r.top >= -1.5 && r.right <= w + 1.5 && r.bottom <= h + 1.5; };
  const onTop = (el) => { const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return Boolean(hit && (el.contains(hit) || hit.contains(el))); };
  const must = { ember: ".e2-orb.e2-ember", box: "#e2-box", send: ".e2-send", next: ".r-next", needs: ".r-needs", step: ".r-step", window: ".e2-win", model: '.e2-pin.pick select[aria-label="Model"]', effort: '.e2-pin.pick select[aria-label="Effort"]', deep: '[data-stage-id="chip-deep"]', past: '[data-stage-id="chip-past"]' };
  const out = { scrollY: document.documentElement.scrollHeight - h, scrollX: document.documentElement.scrollWidth - w, missing: [], cut: [], covered: [], open: [], tiny: [], small: [], outside: [], overlap: [] };
  for (const [name, sel] of Object.entries(must)) { const el = see(sel)[0]; if (!el) { out.missing.push(name); continue; } if (name === "ember") continue; if (!inside(el)) out.cut.push(name); else if (!onTop(el)) out.covered.push(name); }
  out.keys = see(".e2-key").length; out.keysCut = see(".e2-key").filter((el) => !inside(el) || !onTop(el)).map((el) => el.className);
  out.open = see("textarea, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=hidden]), [contenteditable=true]").map((el) => el.id || el.getAttribute("aria-label") || el.className);
  for (const el of see(".e2-stage *")) {
    if (el.closest("svg,.e2-sr,.e2-skip,.e2-toast,.foreground-voice[hidden],.e2-console,.e2-post,.e2-still,canvas,[aria-hidden=true]:not(.e2-ember-say)")) continue;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (r.right > w + 1.5 || r.left < -1.5 || r.bottom > h + 1.5 || r.top < -1.5) { if (!el.closest(".e2-thread,.e2-drawer-body,.e2-orb") && !el.matches(".e2-glass,.e2-ember-box,.e2-bezel")) out.outside.push(el.className || el.tagName); }
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(cs.fontSize) < 11.9) out.tiny.push(`${el.className || el.tagName} ${cs.fontSize}`);
    if (matchMedia("(pointer:coarse)").matches && el.matches("button,a,select") && Math.min(r.height, r.width) < 40 && !el.closest(".chat-text,.e2-sources")) out.small.push(`${el.className || el.tagName} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  const parts = [[".e2-win", "window"], [".e2-chest.a", "keys A"], [".e2-chest.b", "keys B"], [".e2-col.l", "readings L"], [".e2-col.r", "readings R"]].map(([sel, name]) => [see(sel)[0]?.getBoundingClientRect(), name]).filter(([r]) => r);
  for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const [a, an] = parts[i], [b, bn] = parts[j]; if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) out.overlap.push(`${an} over ${bn}`); }
  const box = see("#e2-box")[0];
  out.boxFont = box ? parseFloat(getComputedStyle(box).fontSize) : 0; out.boxWidth = box ? Math.round(box.getBoundingClientRect().width) : 0;
  for (const k of ["tiny", "small", "outside"]) out[k] = [...new Set(out[k])].slice(0, 6);
  return out;
});

const part = async (name, run) => { try { await run(); } catch (error) { check(`${name} ran to the end`, false, error.message.split("\n").slice(0, 6).join(" / ")); } };

mkdirSync(SHOTS, { recursive: true });
for (const place of PLACES) {
  const sz = { name: "reel", width: 1440, height: 900, phone: false }, { page, context } = await open(sz, { place, board: "likely" }); page.setDefaultTimeout(60000);
  console.log(place, await live(page)); await page.locator(".r-needs").filter({ hasText: "Dana" }).waitFor(); await fonts(page);
  await page.evaluate(() => { window.__emberStage.core.blinking = () => false; }); await paint(page, 4);
  const FPS = 24, script = [["idle", 2.4], ["thinking", 2], ["speaking", 2.6]], total = script.reduce((n, [, s]) => n + s, 0); let n = 0, t0 = Date.now();
  for (const [phase, sec] of script) {
    await page.evaluate((p) => window.__emberPhase?.(p), phase); await page.waitForTimeout(60);
    if (phase === "speaking") await page.evaluate(() => window.__emberStage.signal("phrase", "Your next thing is the ice house turnover at one. One person is waiting on you, and it is a short answer."));
    for (let i = 0; i < Math.round(sec * FPS); i++) {
      const at = n / FPS / total, x = 1440 * (0.5 - 0.42 * Math.cos(at * Math.PI * 1.6)), y = 380 + 160 * Math.sin(at * Math.PI * 2);
      if (n % 2 === 0) await page.mouse.move(x, y);
      if (phase === "thinking" && i % 5 === 0) await page.evaluate(() => window.__emberStage.signal("delta", 12));
      await page.evaluate(() => window.__emberStage.renderOnce({ settle: 0.01, step: 0.025 }));
      await page.screenshot({ path: `${SHOTS}/f-${String(++n).padStart(4, "0")}.jpg`, type: "jpeg", quality: 93, timeout: 45000 });
    }
  }
  console.log(place, n, "frames", Math.round((Date.now() - t0) / 1000), "s"); await context.close();
}
await browser.close(); process.exit(0);
