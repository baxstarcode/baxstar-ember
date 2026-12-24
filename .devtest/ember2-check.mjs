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
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright";
import { createChatTestServer } from "./chat-test-server.mjs";

const SHOTS = process.env.EMBER_SHOTS || "", ROOT = new URL("../", import.meta.url);
const stageSrc = readFileSync(new URL("src/ember2/30-stage.jsx", ROOT), "utf8");
const BUILT = [...stageSrc.matchAll(/\{ id: "(\w+)", built: true/g)].map((m) => m[1]);
// In a place with a crew two men answer in her place, and the page words it their way (E2_CREW_STATE_SAY and E2_CREW_ORB_SAY in 30-stage.jsx).
const CREW = [...stageSrc.matchAll(/\{ id: "(\w+)", built: true, crew: true/g)].map((m) => m[1]);
const says = (place) => (CREW.includes(place) ? { thinking: /Decoding/i, failed: /No copy/i, talk: "Talk to the crew" } : { thinking: /Thinking/i, failed: /did not work/i, talk: "Talk to Ember" });
const SCENES = Object.fromEntries(await Promise.all(BUILT.map(async (p) => [p, (await import(new URL(`assets/ember/stage/places/${p}/scene.mjs`, ROOT).href)).default])));
const PLACES = BUILT.filter((p) => !process.env.EMBER_PLACES || process.env.EMBER_PLACES.split(",").includes(p));
const onlySizes = new URL(".devtest/only-sizes.txt", ROOT), SIZE_NAMES = (process.env.EMBER_SIZES || (existsSync(onlySizes) ? readFileSync(onlySizes, "utf8").replace(/\s+/g, "") : "")).split(",").filter(Boolean);
const SIZES = [["987x963", 987, 963], ["1440x900", 1440, 900], ["1728x990", 1728, 990], ["1722x963", 1722, 963], ["1920x1080", 1920, 1080], ["1280x720", 1280, 720], ["1512x796", 1512, 796], ["390x844", 390, 844, 1], ["430x932", 430, 932, 1], ["844x390", 844, 390, 1]]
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
// long names and titles, as a real calendar has them
// the wall: every word on it is made up
BOARDS.wall = () => ({ ...BOARDS.likely(), wall: [
  { id: "w1", title: "Boat captain", line: "Inland Waters and Harbor Piloting", from: "Example Institute of Navigation", when: "May 2012", note: "", u: 1 },
  { id: "w2", title: "Diploma in Radio", line: "Broadcast Voice and Sound", from: "Northern Example College Riverside", when: "", note: "", u: 1 },
  { id: "w3", title: "Certificate", line: "Wilderness First Aid", from: "Northern Example College Riverside", when: "", note: "", u: 1 },
  ...[["Smallmouth, 21 in", "June 2018"], ["Northern Pike, 44 in", "October 2018"], ["Largemouth, 22 in", "June 2019"], ["Channel Catfish, 36 in", "July 2019"], ["Black Crappie, 15 in", "May 2020"]].map(([line, d], i) => ({ id: `f${i}`, title: "Example Big Fish Club", from: "Fishing League of Example County", line, when: `Caught ${d}`, note: "Example Lake. Caught and released.", u: 1 })),
] });
BOARDS.wall4 = () => { const b = BOARDS.wall(); b.wall = [...b.wall.slice(1, 3), { ...b.wall[0] }, { id: "w4", title: "Example Master Angler", line: "3 times", from: "Example Fishing Hall of Fame", when: "", note: "Example Lake. Caught and released.", u: 1 }]; return b; };
BOARDS.long = () => ({ ...BOARDS.likely(), goals: [{ id: "g1", name: "Three steady consulting clients by the end of summer", why: "", area: "consult", next: "Message one person who already knows your work and ask how it goes", steps: [], u: 1 }] });
const events = [{ time: "8:00 AM", start: "2026-12-22T08:00:00-06:00", title: "Staff meeting", detail: "Library", link: "https://calendar.google.com/calendar/event?eid=a" }, { time: "1:00 PM", start: "2026-12-22T13:00:00-06:00", title: "Ice house turnover", detail: "House 3", link: "https://calendar.google.com/calendar/event?eid=b" }, { time: "3:30 PM", start: "2026-12-22T15:30:00-06:00", title: "Client call", detail: "", link: "https://calendar.google.com/calendar/event?eid=c" }];
const FEEDS = {
  likely: { voicemails: [], events, emails: [{ from: "Northwoods Outfitters <deals@northwoods.example>", time: "7:05 AM", subject: "40% off augers this weekend only", id: "18f0a1b2c3d4e5f7" }, { from: "Dana Whitfield <dana.whitfield@mail.example>", time: "9:31 AM", subject: "Can we move Thursday to 4?", id: "18f0a1b2c3d4e5f6" }, { from: "no-reply@parcels.example", time: "6:40 AM", subject: "Your order has shipped", id: "18f0a1b2c3d4e5f8" }] },
  full: { events, voicemails: [{ from: "(218) 555-0142", line: "Pontoon", time: "9:52 AM", note: "", vm: "Hi, we have an ice house Saturday for four people. Could we get in an hour early to set up? Thanks." }, { from: "(701) 555-0177", line: "Fishing", time: "8:20 AM", note: "Missed, no voicemail left.", vm: "" }],
    emails: [{ from: "Sam Rivera <sam@riverabuilders.example>", time: "9:31 AM", subject: "Can we move the Thursday call to Friday?", id: "18f0a1b2c3d4e5f6" }, { from: "Sample Supply Co <orders@samplesupply.example>", time: "7:05 AM", subject: "Your auger blades shipped", id: "18f0a1b2c3d4e5f7" }] },
};
FEEDS.long = { voicemails: [], events: [{ time: "1:00 PM", start: "2026-12-22T13:00:00-06:00", title: "Truck appointment at the tire shop, bring over the spare keys and lunch", detail: "", link: "https://calendar.google.com/calendar/event?eid=b" }], emails: [{ from: "Maximiliana Featherstonehaugh <maxi@mail.example>", time: "9:31 AM", subject: "Can we move Thursday to 4?", id: "18f0a1b2c3d4e5f6" }] };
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
  // A place may keep its own stylesheet beside its scene (The Silo does) and ask for it when it comes on: nothing is judged before it is in.
  await page.waitForFunction(() => [...document.querySelectorAll('.e2-stage link[rel="stylesheet"]')].every((l) => l.sheet) && !document.querySelector(".silo-wait"), null, { timeout: 15000 }).catch(() => {});
  return { page, context, errors, asked, hold, sz };
}
// Every picture on the page is waited for. One that loads lazily and lies out of view (the lower places in the picker, once there are
// three or more, on a phone) would never come and the wait would never end: so it is asked for first, and no picture is waited on for ever.
const fonts = (page) => page.evaluate(() => document.fonts.ready.then(() => Promise.all([...document.images].map((i) => { if (i.loading === "lazy") i.loading = "eager"; return Promise.race([Promise.resolve(i.decode?.()).catch(() => {}), new Promise((r) => setTimeout(r, 10000))]); }))));
// the engine is frozen in these pages: it moves and draws only when asked, so a picture is of a finished frame
const live = async (page) => { await page.waitForFunction(() => window.__emberStage || window.__emberStageError || document.querySelector('.e2-stage[data-stage="none"]'), null, { timeout: 60000 }); return page.evaluate(() => (window.__emberStage ? "live" : window.__emberStageError || "none")); };
const paint = (page, settle = 1.5) => page.evaluate((s) => (window.__emberStage ? window.__emberStage.renderOnce({ settle: s }) : null), settle);
const calm = (page) => page.waitForTimeout(220);
// Fades run on the page's own frames, and a busy runner draws few: wait for them to end, up to 4 seconds, before judging what is left.
const faded = (page) => page.waitForFunction(() => !document.getAnimations().some((a) => a.transitionProperty && a.playState === "running"), null, { timeout: 12000 }).catch(() => {});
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

const ONLY = process.env.EMBER_PARTS && new RegExp(process.env.EMBER_PARTS);      // a quick look at one part while it is being built
const part = async (name, run) => { if (ONLY && !ONLY.test(name)) return; try { await run(); } catch (error) { check(`${name} ran to the end`, false, error.message.split("\n").slice(0, 6).join(" / ")); } };

try {
  for (const place of PLACES) {
    /* ---------- the resting page at every size, with the board he most likely has ---------- */
    for (const sz of SIZES) await part(`${place} at ${sz.name}`, async () => {
      const t0 = Date.now(), { page, context, errors } = await open(sz, { place, board: "likely" }); page.setDefaultTimeout(15000);
      const state = await live(page), ready = Date.now() - t0;
      check(`${place} ${sz.name}: the stage draws`, state === "live", state);
      await page.locator(".r-needs").filter({ hasText: "Dana" }).waitFor();
      await paint(page, 2); await calm(page);
      // how long this machine's software renderer needs for this place: a slow place makes every picture and the whole run slow
      const took = []; for (let i = 0; i < 2; i++) { const t = Date.now(); await paint(page, 0); took.push(Date.now() - t); }
      note(`${place} ${sz.name} speed here`, `the stage was ready ${ready} ms after the page was asked for, a frame took ${took.join(" and ")} ms, ${Math.round((Date.now() - began) / 1000)} s into the run`);
      const stats = await page.evaluate(() => window.__emberStage?.stats());
      check(`${place} ${sz.name}: no shader or draw errors`, Boolean(stats) && stats.errors.length === 0, JSON.stringify(stats?.errors));
      const r = await resting(page);
      check(`${place} ${sz.name}: the page does not scroll`, r.scrollY <= 0 && r.scrollX <= 0, `${r.scrollX}x${r.scrollY}`);
      const fc = await face(page, place);
      check(`${place} ${sz.name}: the text box, send, the three readings and the frame controls are all on screen`, !r.missing.length && !r.cut.length && !r.covered.length, JSON.stringify({ missing: r.missing, cut: r.cut, covered: r.covered }));
      check(`${place} ${sz.name}: Ember's face is whole on the screen, under nothing, and a tap on it reaches her`, fc.inView && !fc.covered && fc.hit, JSON.stringify(fc));
      check(`${place} ${sz.name}: the keys are on screen`, r.keys === (sz.phone ? 5 : 10) && !r.keysCut.length, `${r.keys} ${r.keysCut}`);
      check(`${place} ${sz.name}: exactly one open text box`, r.open.length === 1 && r.open[0] === "e2-box", r.open.join(", "));
      const told = (await page.locator(".e2-key-v").evaluateAll((els) => els.filter((el) => el.offsetWidth > 0).map((el) => el.innerText.replace(/\s+/g, ""))));
      if (["engine", "throne"].includes(place) && (await page.locator(".e2-stage").getAttribute("data-shape")) === "wide") check(`${place} ${sz.name}: keys with something behind them show a figure, and none shows a zero`, told.length >= 2 && told.every((t) => /[1-9]/.test(t)), told.join(" "));
      check(`${place} ${sz.name}: the box is wide and its text is 16px or more`, r.boxFont >= 16 && r.boxWidth >= (sz.phone ? Math.min(sz.width, 520) * 0.5 : 420), `${r.boxFont}px ${r.boxWidth}w`);
      check(`${place} ${sz.name}: nothing pokes out of the window`, !r.outside.length, r.outside.join(", "));
      check(`${place} ${sz.name}: the window, keys and readings do not sit on each other`, !r.overlap.length, r.overlap.join(", "));
      check(`${place} ${sz.name}: no words under 12px`, !r.tiny.length, r.tiny.join(", "));
      if (sz.phone) check(`${place} ${sz.name}: every target is at least 40px`, !r.small.length, r.small.join(", "));
      note(`${place} ${sz.name} Ember`, `her picture ${fc.hero.join("x")} px, her face ${fc.size.join("x")} px (${fc.share}% of the height); draws ${stats?.draws}, canvas ${stats?.size?.join("x")}, 16-bit ${stats?.float}, tier ${stats?.tier}`);
      const low = (await contrast(page, sz, WORDS)).filter((w) => w.ratio < 4.5);
      check(`${place} ${sz.name}: words are 4.5:1 or better against what is behind them`, !low.length, low.slice(0, 5).map((w) => `${w.sel} "${w.text}" ${w.ratio.toFixed(2)}`).join(" | "));
      if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); writeFileSync(`${SHOTS}/layout-${place}-${sz.name}.json`, JSON.stringify(await page.evaluate(() => window.__emberStage?.layout()))); }
      await shot(page, `${place}-${sz.name}-1-rest`, 2);
      check(`${place} ${sz.name}: no page errors`, errors.length === 0, errors.join(" | "));

      if (MAIN.includes(sz.name)) {
        const eb = await page.locator(".e2-ember-box").boundingBox(), k = sz.phone ? 2 : 1, area = [eb.x, eb.y, eb.width, eb.height];
        // her states. Voice needs a microphone, so here the state is set by hand; "thinking" and "error" are also reached for real further down.
        for (const [phase, words] of [["idle"], ["listening"], ["thinking"], ["speaking", "Your next thing is the ice house turnover at one, in two hours and twenty minutes."], ["error"]]) {
          await force(page, phase, words); await paint(page, 2.4); await load(await page.screenshot({ type: "png", timeout: 45000 })); await keep(phase);
          if (phase !== "idle") await shot(page, `${place}-${sz.name}-2-${phase}`, 0);
        }
        const names = ["idle", "listening", "thinking", "speaking", "error"], gaps = [];
        for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) gaps.push([`${names[i]}/${names[j]}`, await differ(names[i], names[j], area, k)]);
        check(`${place} ${sz.name}: each state of hers looks different from every other`, gaps.every(([, d]) => d > 2.2), gaps.map(([n, d]) => `${n} ${d.toFixed(1)}`).join(", "));
        note(`${place} ${sz.name} state differences (mean of 255)`, gaps.map(([n, d]) => `${n} ${d.toFixed(1)}`).join(", "));
        await force(page, null);
        // three dimensions: the view turns with the pointer, and near things move more than far ones
        if (!sz.phone) {
          for (const [side, x] of [["left", 0.05], ["right", 0.95]]) { await page.mouse.move(sz.width * x, sz.height * 0.4); await paint(page, 2.6); await load(await page.screenshot({ type: "png", timeout: 45000 })); await keep(`look-${side}`); await shot(page, `${place}-${sz.name}-2-look-${side}`, 0); }
          const turn = await differ("look-left", "look-right", area, k);
          check(`${place} ${sz.name}: the view turns when the pointer crosses the screen`, turn > 3, turn.toFixed(1));
          note(`${place} ${sz.name} pointer left against right, mean difference over her box (of 255)`, turn.toFixed(1));
          await page.mouse.move(sz.width * 0.5, sz.height * 0.45); await paint(page, 2);
        }
        // a conversation in the window
        await page.locator("#e2-box").fill("Is 8 inches enough for a side-by-side?"); await page.keyboard.press("Enter");
        await page.locator(".e2-answer table").waitFor(); await calm(page);
        check(`${place} ${sz.name}: a typed answer lands with its first line in view`, await page.evaluate(() => { const t = document.querySelector(".e2-thread").getBoundingClientRect(), p = document.querySelector(".e2-answer p").getBoundingClientRect(); return p.top >= t.top - 2 && p.top < t.bottom - 16; }));
        const lowChat = (await contrast(page, sz, [".e2-answer p", ".e2-answer li", ".e2-asked p", ".e2-answer td", ".e2-answer h3"])).filter((w) => w.ratio < 4.5);
        check(`${place} ${sz.name}: the answer is readable where it lands`, !lowChat.length, lowChat.slice(0, 4).map((w) => `${w.sel} "${w.text}" ${w.ratio.toFixed(2)}`).join(" | "));
        const chat = await resting(page), fa = await face(page, place);
        check(`${place} ${sz.name}: with an answer showing, Ember's face, the readings and the box are still on screen and nothing scrolls the page`, fa.inView && !fa.covered && !chat.cut.length && !chat.missing.length && chat.scrollY <= 0, JSON.stringify({ cut: chat.cut, missing: chat.missing, face: fa.rect }));
        await shot(page, `${place}-${sz.name}-3-answer`);
        // the big window: nothing shows through it, the readings stay, and there is still a way to talk
        await page.getByRole("button", { name: "Bigger window" }).click(); await calm(page); await calm(page);
        const through = (await faded(page), await bleed(page)), gone = await lost(page);
        check(`${place} ${sz.name}: nothing of the page shows through the big window`, !through.length, through.join(" | "));
        const talkWay = sz.phone ? (await face(page, place)).hit : await page.getByRole("button", { name: "Talk", exact: true }).count() === 1;      // on a phone she stays in view above the big window
        check(`${place} ${sz.name}: with the big window open the three readings and a way to talk are still there`, !gone.length && talkWay && await page.locator("#e2-box").isVisible(), `${gone.join(", ")} talk ${talkWay}`);
        await shot(page, `${place}-${sz.name}-3-answer-big`);
        await page.getByRole("button", { name: "Smaller window" }).click(); await page.getByRole("button", { name: "New chat" }).click(); await calm(page);
        // every drawer
        for (const [id, label] of sz.phone ? [["day", "Day"], ["needs", "Needs"], ["todo", "To-do"], ["goals", "Goals"], ["more", "More"]] : [["day", "The day"], ["needs", "Needs you"], ["todo", "To-do"], ["goals", "Goals"], ["week", "Week"], ["mix", "Your mix"], ["counts", "Counts"], ["outside", "Outside"], ["kit", "Kit"], ["more", "More"]]) {
          await page.locator(`.e2-key.k-${id}`).click(); await page.locator(`.e2-drawer[data-stage-open="1"][data-tool="${id}"]`).waitFor(); await calm(page);
          const ok = await page.locator('.e2-drawer[data-stage-open="1"]').evaluate((el) => { const r = el.getBoundingClientRect(); return getComputedStyle(el).visibility !== "hidden" && r.left >= -3 && r.right <= innerWidth + 3 && r.top >= -3 && r.height > 200 && document.documentElement.scrollHeight <= innerHeight; });
          check(`${place} ${sz.name}: the ${label} key opens its drawer on the page`, ok);
          await calm(page);
          const seep = (await faded(page), await bleed(page)), fd = await face(page, place), hid = await lost(page);
          check(`${place} ${sz.name}: nothing of the page shows through the ${label} drawer`, !seep.length, seep.join(" | "));
          check(`${place} ${sz.name}: with ${label} open, Ember's face and the three readings are still in view`, fd.inView && !fd.covered && fd.hit && !hid.length, JSON.stringify({ face: fd.rect, covered: fd.covered, hit: fd.hit, hid }));
          if (!sz.phone) check(`${place} ${sz.name}: with ${label} open, the text box is still there to type in`, await page.locator("#e2-box").isVisible());
          if (["day", "needs", "mix", "week", "more", "goals"].includes(id)) {
            const lowD = (await contrast(page, sz, [".e2-drawer-head h2", ".e2-drawer-body h2", ".e2-drawer-body p", ".e2-drawer-body strong", ".e2-drawer-body small", ".e2-drawer-body .e2-btn", ".e2-drawer-body li", ".e2-drawer-body label"])).filter((w) => w.ratio < 4.5);
            check(`${place} ${sz.name}: words in the ${label} drawer are readable`, !lowD.length, lowD.slice(0, 4).map((w) => `${w.sel} "${w.text}" ${w.ratio.toFixed(2)}`).join(" | "));
            await shot(page, `${place}-${sz.name}-4-${id}`);
          }
          await page.keyboard.press("Escape"); await page.locator('.e2-drawer[data-stage-open="1"]').waitFor({ state: "detached" }).catch(() => {}); await calm(page);
          check(`${place} ${sz.name}: Escape closes ${label}`, await page.locator('.e2-drawer[data-stage-open="1"]').count() === 0);
        }
        await page.locator(".e2-key.k-more").click(); await page.getByRole("button", { name: "Change the look" }).click(); await page.locator('.e2-drawer[data-tool="looks"][data-stage-open="1"]').waitFor(); await fonts(page); await calm(page);
        check(`${place} ${sz.name}: the picker shows a real picture of each place that exists, and the original Ember`, await page.locator(".e2-skin img").evaluateAll((list, n) => list.length === n && list.every((i) => i.complete && i.naturalWidth > 100), BUILT.length) && await page.getByRole("link", { name: /Original Ember 1.0/ }).getAttribute("href") === "/classic/");
        check(`${place} ${sz.name}: places that are not built stay out of the picker`, await page.locator(".e2-skin[data-pick]").count() === BUILT.length + 1);
        await shot(page, `${place}-${sz.name}-4-places`);
        await page.keyboard.press("Escape");
      }
      await context.close();
    });

    /* ---------- using it, on a computer, with a full board ---------- */
    await part(`${place}: using it`, async () => {
      const sz = size("1440x900"), { page, context, errors, asked, hold } = await open(sz, { place, board: "full" }); page.setDefaultTimeout(15000);
      await live(page); await page.locator(".r-needs").filter({ hasText: "Sam" }).waitFor(); await paint(page, 1);
      check(`${place}: the next thing and the time to it are read out`, /Write the bell ringer/.test(await page.locator(".r-next").innerText()) && /12:15 PM, in 1 hr 35 min|in 1 h/.test(await page.locator(".r-next").innerText()), await page.locator(".r-next").innerText());
      check(`${place}: needs you counts people, not machines`, /^\s*NEEDS YOU\s*3/i.test((await page.locator(".r-needs").innerText()).replace(/\n/g, " ")) && /1 other set aside/.test(await page.locator(".r-needs").innerText()), await page.locator(".r-needs").innerText());
      check(`${place}: the one small step is read out`, /Text one past client a thank you|Tune the guitar/.test(await page.locator(".r-step").innerText()), await page.locator(".r-step").innerText());
      // typing
      await page.mouse.click(700, 300 > sz.height ? 10 : 8); await page.keyboard.press("Escape");
      await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press("/");
      check(`${place}: "/" puts the cursor in the box`, await page.evaluate(() => document.activeElement?.id === "e2-box") && await page.locator("#e2-box").inputValue() === "");
      await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.type("Is 8 inches");
      check(`${place}: just typing lands in the box`, await page.locator("#e2-box").inputValue() === "Is 8 inches", await page.locator("#e2-box").inputValue());
      const h0 = (await page.locator("#e2-box").boundingBox()).height;
      await page.keyboard.press("Shift+Enter"); await page.keyboard.type("enough for a side-by-side?"); await page.keyboard.press("Shift+Enter"); await page.keyboard.type("Asking for Saturday.");
      const grown = (await page.locator("#e2-box").boundingBox()).height;
      check(`${place}: Shift+Enter breaks the line and the box grows`, (await page.locator("#e2-box").inputValue()).split("\n").length === 3 && grown > h0 + 20 && asked.filter((b) => /side-by-side/.test(JSON.stringify(b.messages))).length === 0, `${h0} -> ${grown}`);
      let release; hold.wait = new Promise((r) => { release = r; });
      await page.keyboard.press("Enter");
      await page.locator('.e2-stage[data-phase="thinking"]').waitFor();
      check(`${place}: Enter sends, and she is thinking while the answer is on its way`, await page.locator(".e2-asked").count() === 1 && await page.locator("#e2-box").inputValue() === "");
      check(`${place}: the plate under her says so`, says(place).thinking.test(await page.locator(".e2-ember-say").innerText()), await page.locator(".e2-ember-say").innerText());
      release(); hold.wait = null; await page.locator(".e2-answer table").waitFor();
      check(`${place}: her answer appears in the same window, above the box`, await page.evaluate(() => { const t = document.querySelector(".e2-win .e2-thread"), a = t.querySelector(".e2-answer"), tr = t.getBoundingClientRect(), b = document.querySelector("#e2-box").getBoundingClientRect(), w = document.querySelector(".e2-win").getBoundingClientRect(); return Boolean(a) && tr.top >= w.top && tr.bottom <= b.top + 2 && tr.left >= w.left && tr.right <= w.right && tr.height > 100; }));
      check(`${place}: an answer has its lead line, bullets, heading and table`, await page.locator(".e2-answer h3").count() === 1 && await page.locator(".e2-answer li").count() === 5);
      check(`${place}: answer text is 16px or more`, await page.locator(".e2-answer p").first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize)) >= 16);
      await page.getByRole("button", { name: "Larger text" }).click();
      check(`${place}: the reading size changes from the frame`, await page.locator(".e2-answer p").first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize)) >= 20);
      await page.locator("#e2-box").fill("add salt the steps to my list"); await page.keyboard.press("Enter"); await page.getByText("Answered on this device").waitFor();
      check(`${place}: a command is answered without the model`, /Added: Salt the steps/.test(await page.locator(".e2-thread").innerText()));
      // model, effort, deep search, past chats: on the window's frame
      const frame = await page.evaluate(() => { const w = document.querySelector(".e2-win").getBoundingClientRect(), f = parseFloat(getComputedStyle(document.querySelector(".e2-win")).paddingTop); return ["chip-model", "chip-effort", "chip-deep", "chip-past"].map((id) => { const r = document.querySelector(`[data-stage-id="${id}"]`).getBoundingClientRect(), mid = r.top + r.height / 2; return (mid > w.top - 4 && mid < w.top + f + 4) || (mid < w.bottom + 4 && mid > w.bottom - f - 4); }); });
      check(`${place}: model, effort, deep search and past chats sit on the window's frame`, frame.every(Boolean), frame.join(","));
      const models = await page.locator('select[aria-label="Model"] option').evaluateAll((o) => o.map((x) => x.value));
      await page.locator('select[aria-label="Model"]').selectOption(models.at(-1)); await page.locator('select[aria-label="Effort"]').selectOption("low");
      await page.getByRole("button", { name: "Deep search" }).click();
      check(`${place}: deep search is a switch on the frame`, await page.getByRole("button", { name: "Deep search" }).getAttribute("aria-pressed") === "true" && /dig into/.test(await page.locator("#e2-box").getAttribute("placeholder")));
      await page.getByRole("button", { name: "Deep search" }).click(); await page.locator("#e2-box").fill("Compare three ice augers"); await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.querySelectorAll(".e2-answer table").length === 2);
      const sent = asked.filter((b) => /Compare three ice augers/.test(JSON.stringify(b.messages))).at(-1);
      check(`${place}: the picked model is the one asked`, sent?.model === models.at(-1), `${sent?.model} vs ${models.at(-1)}`);
      await page.getByRole("button", { name: "New chat" }).click(); await page.getByRole("button", { name: "Past chats" }).click(); await page.locator('.e2-drawer[data-tool="past"][data-stage-open="1"]').waitFor(); await calm(page);
      await page.locator(".e2-drawer").getByRole("button", { name: /Is 8 inches/ }).first().click();
      check(`${place}: a past chat opens again in the window`, await page.locator(".e2-answer table").count() >= 1);
      await page.getByRole("button", { name: "New chat" }).click();
      // an answer that fails
      hold.fail = true; await page.locator("#e2-box").fill("What is on tomorrow?"); await page.keyboard.press("Enter");
      await page.locator('.e2-stage[data-phase="error"]').waitFor({ timeout: 30000 });
      check(`${place}: when an answer fails she shows it and the page says why`, await page.locator(".e2-win .e2-alert").count() === 1 && says(place).failed.test(await page.locator(".e2-ember-say").innerText()), await page.locator(".e2-ember-say").innerText());
      await shot(page, `${place}-1440x900-5-real-error`);
      hold.fail = false; await page.getByRole("button", { name: "New chat" }).click();
      // tools, each without leaving the page
      await page.locator(".e2-key.k-needs").click(); await page.locator('.e2-drawer[data-tool="needs"][data-stage-open="1"]').waitFor(); await calm(page);
      check(`${place}: people come first in Needs you`, await page.locator(".e2-drawer .e2-needs:not(.quiet) .e2-need").count() === 3 && /1 other: ads and automatic mail/.test(await page.locator(".e2-others").innerText()));
      await page.locator(".e2-others").click();
      check(`${place}: a machine never gets "Draft a reply"`, await page.locator(".e2-needs.quiet .e2-need").count() === 1 && await page.locator(".e2-needs.quiet").getByRole("button", { name: "Draft a reply" }).count() === 0);
      await page.locator(".e2-needs:not(.quiet) .e2-need").nth(2).getByRole("button", { name: "Draft a reply" }).click();
      await page.waitForFunction(() => /Thursday at 4 works/.test(document.querySelector(".e2-reply textarea")?.value || ""));
      check(`${place}: a reply is drafted in place and nothing is sent`, !asked.some((b) => b.mcp_servers?.length && /reply email/.test(JSON.stringify(b.messages))));
      await shot(page, `${place}-1440x900-5-reply`);
      await page.locator(".e2-key.k-todo").click(); await page.locator('.e2-drawer[data-tool="todo"][data-stage-open="1"]').waitFor(); await calm(page);
      const dump = page.getByLabel("Everything on your mind, one thing per line");
      await dump.fill("call the bank tomorrow at 10\nbuy hand warmers\nmaybe repaint the sign");
      check(`${place}: clear your head lives in the to-do drawer and previews how it will sort`, /Tomorrow 10 AM/.test(await page.locator(".e2-sorted").innerText()));
      await page.getByRole("button", { name: "Sort all 3" }).click();
      check(`${place}: sorting empties it and says what it did`, await dump.inputValue() === "" && /Sorted 3/.test(await page.locator(".e2-toast").innerText()));
      await page.getByRole("checkbox", { name: "Done: Send the audit proposal" }).click(); await page.locator(".e2-toast button").click();
      check(`${place}: a to-do can be ticked and undone`, await page.getByRole("checkbox", { name: "Done: Send the audit proposal" }).count() === 1);
      await page.locator(".e2-key.k-goals").click(); await page.locator('.e2-drawer[data-tool="goals"][data-stage-open="1"]').waitFor(); await calm(page);
      await page.locator('[data-block="step"]').getByRole("button", { name: "Did it" }).click();
      check(`${place}: a small step counts toward the goal`, await page.evaluate(() => JSON.parse(localStorage.getItem("ember2-board")).goals.reduce((n, g) => n + g.steps.length, 0)) === 11);
      await page.locator(".e2-key.k-mix").click(); await page.locator('.e2-drawer[data-tool="mix"][data-stage-open="1"]').waitFor(); await calm(page);
      check(`${place}: your mix has a real fader for each part of the work`, await page.locator('.e2-drawer [role="slider"], .e2-drawer input[type="range"]').count() >= 6);
      await page.locator(".e2-key.k-kit").click(); await page.locator('.e2-drawer[data-tool="kit"][data-stage-open="1"]').waitFor(); await calm(page);
      for (const [tool, id] of [["Reply helper", "reply"], ["Class kit", "class"], ["Ice check", "ice"], ["Notes", "notes"], ["Focus timer", "timer"]]) {
        await page.locator(".e2-drawer").getByRole("button", { name: tool }).click(); await page.locator(`.e2-drawer[data-tool="${id}"][data-stage-open="1"]`).waitFor(); await calm(page);
        check(`${place}: ${tool} opens on the page`, await page.locator(`.e2-drawer[data-tool="${id}"] .e2-drawer-body`).evaluate((el) => el.innerText.trim().length > 20) && await page.getByRole("dialog").count() === 0);
        if (id !== "timer") { await page.locator(".e2-key.k-kit").click(); await page.locator('.e2-drawer[data-tool="kit"][data-stage-open="1"]').waitFor(); await calm(page); }
      }
      await page.locator(".e2-drawer").getByRole("button", { name: /^25/ }).click();
      check(`${place}: the focus timer shows on the page`, /24:5|25:00/.test(await page.locator(".e2-timer").innerText()));
      check(`${place}: Caption Studio and the links are in the kit`, await (async () => { await page.locator(".e2-key.k-kit").click(); await page.locator('.e2-drawer[data-tool="kit"][data-stage-open="1"]').waitFor(); return await page.locator(".e2-drawer").getByRole("button", { name: "Caption Studio" }).count() === 1 && await page.locator(".e2-drawer .e2-kit.links a").count() >= 4; })());
      await page.locator(".e2-key.k-week").click(); await page.locator('.e2-drawer[data-tool="week"][data-stage-open="1"]').waitFor(); await calm(page);
      await page.getByLabel("Type a plan").fill("lunch with Sam Thursday noon"); await page.getByRole("button", { name: "Add", exact: true }).click();
      check(`${place}: a typed plan lands on its day in the week`, /Lunch with Sam/.test(await page.locator(".e2-day").nth(2).innerText()));
      await page.getByRole("button", { name: "Lunch with Sam" }).click();
      check(`${place}: a plan opens to edit`, await page.getByRole("dialog").count() === 1);
      await shot(page, `${place}-1440x900-5-plan-sheet`);
      await page.keyboard.press("Escape"); check(`${place}: Escape closes the sheet first, the drawer stays`, await page.getByRole("dialog").count() === 0 && await page.locator('.e2-drawer[data-tool="week"][data-stage-open="1"]').count() === 1);
      await page.locator(".e2-key.k-outside").click(); await page.locator('.e2-drawer[data-tool="outside"][data-stage-open="1"]').waitFor(); await calm(page);
      check(`${place}: weather and ice are there`, /14|9/.test(await page.locator('.e2-drawer[data-tool="outside"]').innerText()) && /ice/i.test(await page.locator('.e2-drawer[data-tool="outside"]').innerText()));
      await page.locator(".e2-key.k-more").click(); await page.locator('.e2-drawer[data-tool="more"][data-stage-open="1"]').waitFor(); await calm(page);
      await page.locator(".e2-drawer").getByRole("button", { name: "Settings" }).click(); await page.locator('.e2-drawer[data-tool="settings"][data-stage-open="1"]').waitFor(); await calm(page);
      check(`${place}: settings open on the page`, /Fast replies/.test(await page.locator(".e2-drawer").innerText()) && await page.getByRole("dialog").count() === 0);
      check(`${place}: every look is in Settings with its picture, the one in use marked`, await page.evaluate((n) => { const d = document.querySelector('.e2-drawer[data-tool="settings"]'), all = [...d.querySelectorAll(".e2-skin[data-pick]")], b = d.querySelector(".e2-drawer-body").getBoundingClientRect(); return all.length === n && all.every((x) => x.querySelector("img,svg")) && all.filter((x) => x.getAttribute("aria-checked") === "true").length === 1 && all[0].getBoundingClientRect().bottom < b.bottom; }, BUILT.length + 1));
      check(`${place}: no name in it is cut`, await page.evaluate(() => [...document.querySelectorAll('.e2-drawer[data-tool="settings"] .e2-skin b')].every((x) => x.scrollWidth <= x.clientWidth + 1)));
      await shot(page, `${place}-1440x900-5-settings`);
      // asking for it in plain words, typed: the same path a spoken turn takes
      await page.keyboard.press("Escape"); await calm(page);
      await page.locator("#e2-box").fill("can you change your skin?"); await page.keyboard.press("Enter"); await page.locator('.e2-drawer[data-tool="looks"][data-stage-open="1"]').waitFor();
      check(`${place}: “can you change your skin?” shows the looks`, await page.locator('.e2-drawer[data-tool="looks"] .e2-skin[data-pick]').count() === BUILT.length + 1);
      const chosen = () => page.evaluate(() => JSON.parse(localStorage.getItem("ember2-settings") || "{}").skin || "engine"), was = await chosen();
      await page.locator("#e2-box").fill("show me another one"); await page.keyboard.press("Enter"); await calm(page); const then = await chosen();
      check(`${place}: “show me another one” goes to another look`, then !== was && BUILT.includes(then), `${was} to ${then}`);
      await page.locator(`.e2-drawer[data-tool="looks"] [data-pick="${was}"]`).click(); await page.keyboard.press("Escape"); await calm(page);
      await page.getByRole("button", { name: "New chat" }).click(); await calm(page);
      // the voice player: one, and it sits in the window
      check(`${place}: the voice panel exists once, with the one player`, await page.locator(".foreground-voice").count() === 1 && await page.locator("audio").count() === 1 && await page.locator(".e2-win .foreground-voice").count() === 1);
      await page.keyboard.press("Escape"); await calm(page);
      await page.locator(".e2-orb.e2-ember").click(); await page.waitForSelector('.e2-stage[data-talking="true"]');
      check(`${place}: a tap on Ember does not move the page`, await page.evaluate(() => { const el = document.querySelector(".e2-stage"); return el.scrollLeft === 0 && el.scrollTop === 0 && scrollX === 0 && scrollY === 0; }));
      check(`${place}: tapping Ember starts a conversation`, await page.locator(".foreground-voice:not([hidden])").count() === 1 && await page.locator(".e2-orb.e2-ember").getAttribute("aria-label") !== says(place).talk);
      check(`${place}: in a voice turn the window's own parts stay inside it`, await page.evaluate(() => { const w = document.querySelector(".e2-win").getBoundingClientRect(); return [".e2-compose", ".e2-rail.bottom", ".e2-voice-slot", ".e2-timer"].every((sel) => { const el = document.querySelector(sel); if (!el || !el.offsetHeight) return true; const r = el.getBoundingClientRect(); return r.top >= w.top - 6 && r.bottom <= w.bottom + 6; }); }));
      check(`${place}: the voice controls stay inside the window`, await page.locator(".foreground-voice").evaluate((el) => { const r = el.getBoundingClientRect(), w = document.querySelector(".e2-win").getBoundingClientRect(); return r.top >= w.top && r.bottom <= w.bottom && r.height > 20; }));
      await shot(page, `${place}-1440x900-5-voice`);
      await page.locator(".e2-orb.e2-ember").click(); await page.waitForSelector('.e2-stage[data-talking="true"]', { state: "detached" }).catch(() => {});
      // the rooms kept from Ember 1.0 open inside the page, and every way back leads to it
      const more = async () => { await page.locator(".e2-key.k-more").click(); await page.locator('.e2-drawer[data-tool="more"][data-stage-open="1"]').waitFor(); await calm(page); };
      const inside = () => page.evaluate(() => { const r = document.querySelector(".e2-room"), s = document.querySelector(".e2-stage"); return Boolean(r && s && s.hasAttribute("inert")) && ["ember-header", "console-dock", "tank-wrap", "iron-bg"].every((c) => [...document.getElementsByClassName(c)].every((el) => !el.getClientRects().length)); });
      const outside = async () => { await page.waitForSelector(".e2-room", { state: "detached" }); return await page.locator(".e2-stage:not([inert]) #e2-box").count() === 1; };
      await more(); await page.locator(".e2-drawer").getByRole("button", { name: /^Caption Studio/ }).click(); await page.waitForSelector(".e2-room .upzone"); await fonts(page);
      check(`${place}: Caption Studio opens inside the page, without the old frame`, await inside() && await page.locator(".e2-room .upzone").isVisible());
      check(`${place}: its way back is in sight and has the focus`, await page.evaluate(() => document.activeElement?.textContent === "Back to Ember"));
      await shot(page, `${place}-1440x900-5-captions`);
      check(`${place}: the voice panel comes along`, await page.locator(".e2-room-head .foreground-voice").count() === 1 && await page.locator("audio").count() === 1);
      await page.getByRole("button", { name: "Back to Ember" }).click(); check(`${place}: Back to Ember leads back to the one page`, await outside() && await page.locator(".e2-win .foreground-voice").count() === 1);
      await more(); await page.locator(".e2-drawer").getByRole("button", { name: /^Projects/ }).click(); await page.waitForSelector(".e2-room .proj-row"); const oneRoom = await inside();
      await page.locator(".e2-room-head").getByRole("button", { name: "Mission Control" }).click(); await page.waitForSelector('.e2-room[data-room="mission"]');
      check(`${place}: Projects and Mission Control open inside the page too`, oneRoom && await inside());
      await page.goBack(); check(`${place}: the browser's own Back closes the room and stays in Ember`, await outside());
      await more(); await page.getByRole("button", { name: /^The old console/ }).click(); await page.waitForSelector(".e2-room .main-grid");
      check(`${place}: the console is still whole, inside the page`, await inside() && await page.locator(".reactor-stage, .scope-bezel").count() > 0 && await page.locator(".e2-room .main-grid .foreground-voice").count() === 1);
      await shot(page, `${place}-1440x900-5-console`);
      await page.keyboard.press("Escape"); check(`${place}: Escape leads back too, with the voice panel in its place`, await outside() && await page.locator(".e2-win .foreground-voice").count() === 1);
      await page.reload(); await page.waitForSelector(".e2-stage");
      check(`${place}: the board survives a reload`, await page.evaluate(() => /Buy hand warmers/.test(localStorage.getItem("ember2-board"))));
      check(`${place}: no page errors while using it`, errors.length === 0, errors.join(" | "));
      await context.close();
    });

    /* ---------- The Silo: two men on two monitors, the words on the tube, and the disk ----------
       The officers' windows are buttons with names. The one who has the floor comes forward: on a computer his window
       grows, over the machine and never over the tube, the readings, the text window, the keys, the board or a drawer;
       where it may not grow it lights up. A tap on a man gives him the floor and starts a conversation. A turn that
       goes to work puts a disk in the drive (the hand at three moments, then the lamp), and lets it out when the
       answer is whole. Films are loaded whole, play only where they are seen, and are left out where nothing may move. */
    if (place === "silo") await part(`${place}: the crew and the disk`, async () => {
      const drive = (page) => page.evaluate(() => { const d = window.__emberStage.core.scene.drive(); return { phase: d.phase, t: Math.round(d.t * 1000) / 1000, label: d.label, led: Math.round(d.led * 100) / 100 }; });
      const sig = (page, kind, value) => page.evaluate(([k, v]) => window.__emberStage.signal(k, v), [kind, value]);
      const pic = async (page, name) => { if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/${name}.jpg`, type: "jpeg", quality: 84, timeout: 45000 }); } };
      const say = (page, words) => page.evaluate((w) => { window.__emberSaid = w; }, words);
      // where the monitors are, what they lie over, and whether a tap reaches them
      const geo = (page) => page.evaluate(() => {
        const box = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, seen = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
        const hit = (a, b) => a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1;
        const cams = seen(".silo-cam").map((el) => { const r = el.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { side: el.className.replace("silo-cam ", ""), name: `${el.tagName} ${el.getAttribute("aria-label")}`, fwd: el.dataset.fwd, r: box(el), w: Math.round(r.width), films: el.querySelectorAll("video").length, top: Boolean(at && el.contains(at)) }; });
        const words = seen('.e2-read, .e2-win, .e2-key, .silo-board, .e2-drawer[data-stage-open="1"]').map((el) => [el.className.split(" ").slice(0, 2).join("."), box(el)]);
        const over = cams.flatMap((c) => [...words.filter(([, r]) => hit(c.r, r)).map(([n]) => `${c.side} over ${n}`), ...cams.filter((o) => o !== c && hit(c.r, o.r)).map((o) => `${c.side} over ${o.side}`)]);
        return { cams, over: [...new Set(over)], out: cams.filter((c) => c.r[0] < -1 || c.r[1] < -1 || c.r[2] > innerWidth + 1 || c.r[3] > innerHeight + 1).map((c) => c.side), hidden: [...document.querySelectorAll(".silo-cam")].filter((el) => getComputedStyle(el).visibility === "hidden").map((el) => ({ side: el.className.replace("silo-cam ", ""), films: el.querySelectorAll("video").length })) };
      });
      // the window of the man with the floor: forward, clear of every word and of the tube, and (where it grows) about twice its size
      const forward = async (page, sz, label, man, grown, atRest) => {
        const g = await geo(page), fc = await face(page, place), f = g.cams.find((c) => c.fwd !== "false");
        const tube = f ? f.r[0] < fc.rect[2] - 1 && fc.rect[0] < f.r[2] - 1 && f.r[1] < fc.rect[3] - 1 && fc.rect[1] < f.r[3] - 1 : false;
        check(`${place} ${sz.name}: ${label}, the ${man}'s window is the one that comes forward`, Boolean(f) && f.name === `BUTTON Talk to the ${man}` && f.fwd === (grown ? "true" : sz.phone ? "true" : "lit"), JSON.stringify(g.cams));
        check(`${place} ${sz.name}: ${label}, his window lies over no words, no key and not over the tube, and is whole on the screen`, Boolean(f) && !g.over.length && !g.out.length && !tube && fc.hit, JSON.stringify({ over: g.over, out: g.out, tube, hit: fc.hit, cams: g.cams.map((c) => c.r), face: fc.rect }));
        if (grown) check(`${place} ${sz.name}: ${label}, it has grown to about twice its size or more`, Boolean(f) && f.w >= atRest * 1.8, `${f?.w} against ${atRest}`);
        return g;
      };
      for (const name of ["1722x963", "1728x990", "1440x900", "987x963", "390x844"]) {
        const sz = size(name); if (sz.name !== name) continue;      // a run that names its sizes leaves the others out
        const { page, context, errors, hold } = await open(sz, { place, board: "full" }); page.setDefaultTimeout(20000);
        await live(page); await page.locator(".r-needs").filter({ hasText: "Sam" }).waitFor(); await fonts(page); await paint(page, 2); await calm(page);
        const wide = (await page.locator(".e2-stage").getAttribute("data-shape")) === "wide", brief = name === "1728x990";      // 1728 by 990 is 1722 by 963 again, a little taller: one picture of it is enough
        let g = await geo(page); const atRest = g.cams[0]?.w || 0;
        check(`${place} ${name}: each man's window is a button with his name, in sight and within reach`, (sz.phone ? g.cams.length === 1 && g.cams[0].name === "BUTTON Talk to the commander" : g.cams.map((c) => c.name).join("|") === "BUTTON Talk to the commander|BUTTON Talk to the deputy") && g.cams.every((c) => c.top && c.fwd === "false") && !g.over.length && !g.out.length, JSON.stringify(g));
        const lowS = (await contrast(page, sz, [".silo-tag", ".silo-tag b", ".silo-tag time", ".silo-tag em", ".silo-board b", ".silo-board small", ".silo-board i:not([data-on])"])).filter((w) => w.ratio < 4.5);
        check(`${place} ${name}: the camera tags and the status board are 4.5:1 or better (its lit window blinks between dark on yellow and yellow on dark, 13:1 both ways)`, !lowS.length, lowS.slice(0, 5).map((w) => `${w.sel} "${w.text}" ${w.ratio.toFixed(2)}`).join(" | "));
        check(`${place} ${name}: the status board says what it shows, and its 3 is the lit one`, await page.getByRole("img", { name: "Defense condition 3" }).count() === 1 && await page.locator(".silo-board i[data-on]").innerText() === "3");
        if (!brief) {
          // he speaks: the commander has the floor until someone else is called
          await force(page, "listening"); await forward(page, sz, "while he speaks", "commander", !sz.phone, atRest);
          await paint(page, 1.5); await pic(page, `${place}-${name}-6-listening`);
          // the turn goes to work: a disk, by hand
          await force(page, "thinking"); await page.waitForTimeout(150);
          const first = await drive(page);
          check(`${place} ${name}: a turn that goes to work puts a disk in the drive`, first.phase === "in" || first.phase === "loaded", JSON.stringify(first));
          await sig(page, "clear", 1); await sig(page, "disk", "weather");
          const seen = [];
          // the frozen stage moves only when asked: it is stepped on until the hand is where each picture wants it
          for (const [i, at] of [[1, 0.36], [2, 0.92], [3, 1.33]]) { for (let n = 0; n < 60 && (await drive(page)).t < at; n++) await paint(page, 0.03); await pic(page, `${place}-${name}-6-hand-${i}`); seen.push(await drive(page)); }
          check(`${place} ${name}: the hand brings the disk, pushes it home and thumbs the bar, and the lamp comes on`, seen.every((d) => d.phase === "in" && d.label === "weather") && seen[0].t > 0.15 && seen[0].t < 0.6 && seen[1].t > 0.72 && seen[1].t < 1.12 && seen[2].t > 1.28 && seen[2].t < 1.42 && seen[2].led > 0.5, JSON.stringify(seen));
          await paint(page, 1.5); await pic(page, `${place}-${name}-6-thinking`);
          const working = await drive(page);
          check(`${place} ${name}: the hand is gone and the drive works for as long as the thinking lasts`, working.phase === "loaded", JSON.stringify(working));
          await force(page, "idle"); await paint(page, 1.2);
          const out = await drive(page);
          check(`${place} ${name}: when the answer is whole the drive lets the disk out`, out.phase === "out", JSON.stringify(out));
          await pic(page, `${place}-${name}-6-disk-out`);
        }
        // the commander answers: the words he is on show on the tube
        await say(page, "Nothing on the wire."); await force(page, "speaking", "Nothing on the wire.");
        g = await forward(page, sz, "while the commander answers", "commander", !sz.phone, atRest);
        if (!sz.phone) {
          const tubeWords = await page.locator(".silo-phrase").innerText().catch(() => "");
          const lowP = (await contrast(page, sz, [".silo-phrase", ".e2-ember-say"])).filter((w) => w.ratio < 4.5);
          check(`${place} ${name}: what he is saying shows on the tube, readable, with the state under it`, tubeWords === "Nothing on the wire." && /Transmitting/i.test(await page.locator(".e2-ember-say").innerText()) && !lowP.length, `${tubeWords} | ${lowP.map((w) => `${w.sel} ${w.ratio.toFixed(2)}`).join(", ")}`);
        }
        await paint(page, 1.5); await pic(page, `${place}-${name}-6-commander`);
        await force(page, null); await say(page, "");
        if (!brief) {
          // the deputy is called by name, by typing: the turn is his and so is the answer
          let release; hold.wait = new Promise((r) => { release = r; });
          await page.locator("#e2-box").fill("Deputy, is 8 inches enough for a side-by-side?"); await page.keyboard.press("Enter");
          await page.locator('.e2-stage[data-phase="thinking"]').waitFor();
          await forward(page, sz, "called by name, while the deputy works", "deputy", !sz.phone, atRest);
          release(); hold.wait = null; await page.locator(".e2-answer table").waitFor(); await calm(page);
          check(`${place} ${name}: the answer carries the name of the man who gave it`, /Deputy/i.test(await page.locator(".e2-answer .e2-by").first().innerText()), await page.locator(".e2-answer footer").first().innerText());
          await say(page, "Seven to eight inches."); await force(page, "speaking", "Seven to eight inches.");
          await forward(page, sz, "with his answer in the window", "deputy", !sz.phone, atRest);
          await paint(page, 1.5); await pic(page, `${place}-${name}-6-deputy`);
          await force(page, null); await say(page, ""); await calm(page);
          await page.getByRole("button", { name: "New chat" }).click(); await calm(page);
          // a drawer open: on a computer it covers the right-hand monitor, so the man with the floor is shown on the left one, inside the space that is left
          await page.locator(".e2-key.k-needs").click(); await page.locator('.e2-drawer[data-stage-open="1"][data-tool="needs"]').waitFor(); await calm(page);
          await say(page, "Three people are waiting."); await force(page, "speaking", "Three people are waiting."); await faded(page);
          g = await forward(page, sz, "with a drawer open", "deputy", wide, atRest);
          const seep = await bleed(page);
          check(`${place} ${name}: with a drawer open nothing shows through it, and the monitor under it is out of sight with no film in it`, !seep.length && (sz.phone || (g.hidden.length === 1 && g.hidden[0].side === "r" && g.hidden[0].films === 0)), `${seep.join(" | ")} ${JSON.stringify(g.hidden)}`);
          await paint(page, 1.5); await pic(page, `${place}-${name}-6-drawer`);
          await force(page, null); await say(page, ""); await page.keyboard.press("Escape"); await page.locator('.e2-drawer[data-stage-open="1"]').waitFor({ state: "detached" }).catch(() => {}); await calm(page);
          // a tap on a man gives him the floor and starts a conversation (a phone shows one window: the man who had the floor last)
          const called = sz.phone ? "deputy" : "commander";
          await page.locator(".silo-cam").first().click(); await page.waitForSelector('.e2-stage[data-talking="true"]'); await calm(page); await calm(page);
          // a phone takes the small films and mouths, a computer the full ones
          if (sz.phone && await page.waitForFunction(() => window.__emberLips, null, { timeout: 20000 }).then(() => true, () => false)) { const got = await page.evaluate(() => performance.getEntriesByType("resource").map((e) => e.name.split("/").pop().split("?")[0]).filter((f) => /-(face|lips)/.test(f))); check(`${place} ${name}: a phone takes the officers' small films and mouths`, got.length >= 6 && got.every((f) => /-s\.\w+$/.test(f)), got.join(" ")); }
          check(`${place} ${name}: a tap on a man's window starts a conversation`, await page.locator(".foreground-voice:not([hidden])").count() === 1 && await page.locator(".e2-orb.e2-ember").getAttribute("aria-label") !== says(place).talk);
          await forward(page, sz, "after a tap on him", called, !sz.phone, atRest);
          await paint(page, 1.5); await pic(page, `${place}-${name}-6-voice`);
          await page.locator(".e2-orb.e2-ember").click(); await page.waitForSelector('.e2-stage[data-talking="true"]', { state: "detached" }).catch(() => {}); await calm(page);
        }
        if (name === "1440x900") {
          // the films: fetched whole and kept, playing where they are seen, never where a drawer or a room covers them
          await page.waitForFunction(() => [...document.querySelectorAll(".silo-cam")].every((c) => c.querySelector("video")), null, { timeout: 30000 }).catch(() => {});
          await page.waitForTimeout(800);
          const films = await page.evaluate(() => [...document.querySelectorAll(".silo-tube video")].map((v) => ({ blob: /^blob:/.test(v.src), muted: v.muted, loop: v.loop, inline: v.playsInline, paused: v.paused, ready: v.readyState, error: v.error?.code || 0, at: Math.round(v.currentTime * 100) / 100, shown: getComputedStyle(v).display !== "none", glass: Boolean(v.nextElementSibling?.matches("canvas")) })));
          check(`${place}: both men are on film, from clips fetched whole and kept, silent, looping and in the page`, films.length === 2 && films.every((f) => f.blob && f.muted && f.loop && f.inline), JSON.stringify(films));
          // a video laid over the stage took his Mac from 120 frames a second to 20: a small canvas shows it instead
          check(`${place}: no video lies over the stage, its picture is on a canvas`, films.length === 2 && films.every((f) => !f.shown && f.glass), JSON.stringify(films));
          // The clips are H.264, which every browser he uses plays; the browser of this check may be built without it. Then the stills stand in, as on a phone that refuses to play.
          note(`${place} films in this browser`, films.every((f) => f.ready >= 2 && !f.paused) ? "both are playing" : `not playing here (${JSON.stringify(films)}); the stills are what the pictures show`);
          /* Their lips. Four seconds of each man saying a line that no picture of him was taken from, played by the clock (this
             browser makes no sound): on his own monitor his mouth has to go through many pictures, and be at rest after.
             The deputy is called by name first, so that the floor is his. */
          check(`${place}: the page has the officers' lips`, await page.waitForFunction(() => window.__emberLips, null, { timeout: 30000 }).then(() => true, () => false));
          for (const [man, side] of [["commander", "l"], ["deputy", "r"]]) {
            const line = readFileSync(new URL(`fixtures/${man}-4s.wav`, import.meta.url)).toString("base64"), cam = page.locator(`.silo-cam.${side}`);
            if (man === "deputy") { await page.locator("#e2-box").fill("Deputy, is 8 inches enough for a side-by-side?"); await page.keyboard.press("Enter"); await page.locator(".e2-answer table").waitFor(); await calm(page); }
            await force(page, "speaking"); await cam.locator("canvas[data-lips]").waitFor({ timeout: 8000 }).catch(() => {});
            const spoken = await page.evaluate(async ([b64, at_]) => {
              const el = document.querySelector(`.silo-cam.${at_} canvas[data-lips]`); if (!el || !window.__emberLips) return null;
              const blob = new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: "audio/wav" }), rest = el.dataset.lips, seen = [], t0 = performance.now(), at = () => (performance.now() - t0) / 1000;
              const area = () => { const c = document.createElement("canvas"); c.width = c.height = 16; const x = c.getContext("2d", { willReadFrequently: true }), w = el.width, h = el.height; x.drawImage(el, w * 0.36, h * 0.6, w * 0.28, h * 0.25, 0, 0, 16, 16); return x.getImageData(0, 0, 16, 16).data; };
              const before = area(); let moved = 0; window.__emberLips.say(blob, () => (at() < 4 ? at() : null));
              while (at() < 4) { await new Promise((r) => setTimeout(r, 40)); seen.push(el.dataset.lips); const a = area(); moved = Math.max(moved, a.reduce((n, v, i) => n + Math.abs(v - before[i]), 0) / a.length); }
              await new Promise((r) => setTimeout(r, 400)); return { rest, after: el.dataset.lips, first: seen.findIndex((v) => v !== rest) * 40, pictures: new Set(seen).size, looks: seen.length, moved: Math.round(moved * 10) / 10, size: [el.width, el.height], films: document.querySelectorAll(`.silo-cam.${at_} video`).length };
            }, [line, side]);
            check(`${place}: the ${man}'s mouth follows his words, and is at rest when he has said them`, Boolean(spoken) && spoken.pictures >= 8 && spoken.moved > 1.5 && spoken.after === spoken.rest && spoken.films === 0, JSON.stringify(spoken)); note(`${place} ${man}'s lips in this browser`, JSON.stringify(spoken));
            if (SHOTS) for (const at of [0.35, 0.78, 1.5]) {      // three moments of the same line, close up
              await page.evaluate(([b64, t]) => window.__emberLips.say(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: "audio/wav" }), () => t), [line, at]);
              await page.waitForTimeout(900); await cam.screenshot({ path: `${SHOTS}/${place}-lips-${man}-${at}.png`, timeout: 45000 });
            }
            await force(page, null);
          }
          await page.getByRole("button", { name: "New chat" }).click(); await calm(page);
          await page.locator(".e2-key.k-more").click(); await page.locator('.e2-drawer[data-tool="more"][data-stage-open="1"]').waitFor(); await calm(page);
          check(`${place}: a monitor under a drawer plays no film`, await page.locator(".silo-cam.r video").count() === 0 && await page.locator(".silo-cam.l video").count() === 1);
          await page.locator(".e2-drawer").getByRole("button", { name: /^Caption Studio/ }).click(); await page.waitForSelector(".e2-room .upzone");
          check(`${place}: no film plays while a room covers the page`, await page.locator(".silo-tube video").count() === 0);
          await page.getByRole("button", { name: "Back to Ember" }).click(); await page.waitForSelector(".e2-room", { state: "detached" });
        }
        check(`${place} ${name}: no page errors with the crew at work`, errors.length === 0, errors.join(" | "));
        await context.close();
      }
      // where nothing may move: no hand, no growing window (it lights up), stills in place of the films
      if (size("1440x900").name === "1440x900") {
        const sz = size("1440x900"), { page, context, errors } = await open(sz, { place, board: "full", reduce: true }); page.setDefaultTimeout(20000);
        await live(page); await page.locator(".r-needs").filter({ hasText: "Sam" }).waitFor(); await fonts(page); await paint(page, 1);
        await force(page, "listening"); const g = await forward(page, sz, "where nothing may move", "commander", false, 0);
        check(`${place}: where nothing may move his window stays its size`, g.cams.length === 2 && g.cams[0].w === g.cams[1].w, JSON.stringify(g.cams.map((c) => c.w)));
        await sig(page, "clear", 1); await force(page, "thinking"); await page.waitForTimeout(150); await paint(page, 0.1);
        const d = await drive(page);
        check(`${place}: where nothing may move the disk is simply in, with no hand`, d.phase === "loaded", JSON.stringify(d));
        await page.waitForTimeout(1500);
        check(`${place}: where nothing may move there are stills in place of the films`, await page.locator(".silo-tube video").count() === 0 && await page.locator(".silo-tube").first().evaluate((el) => /cmd-\w+\.jpg/.test(el.style.backgroundImage)));
        await paint(page, 1); await pic(page, `${place}-1440x900-6-reduced`);
        check(`${place}: no page errors where nothing may move`, errors.length === 0, errors.join(" | "));
        await context.close();
      }
    });

    /* ---------- pacing, on the real clock ---------- */
    await part(`${place}: pacing`, async () => {
      const sz = size("1440x900"), { page, context } = await open(sz, { place, board: "likely", clock: false, freeze: false }); page.setDefaultTimeout(30000);
      await live(page); await page.locator(".r-needs").filter({ hasText: "Dana" }).waitFor(); await page.waitForTimeout(3000);
      const run = (ms) => page.evaluate(async (ms) => {
        const st = window.__emberStage, long = [], po = new PerformanceObserver((l) => { for (const e of l.getEntries()) long.push(Math.round(e.duration)); }); po.observe({ type: "longtask" });
        st.stats(true); const f0 = st.stats().frames, t0 = performance.now(); await new Promise((r) => setTimeout(r, ms));
        const s = st.stats(); po.disconnect(); return { fps: (s.frames - f0) / ((performance.now() - t0) / 1000), ms: s.ms, peak: s.peak, long: long.sort((a, b) => b - a).slice(0, 5), longCount: long.length };
      }, ms);
      const rest = await run(3000);
      await page.locator(".e2-orb.e2-ember").click(); await page.waitForSelector('.e2-stage[data-talking="true"]'); await page.waitForTimeout(1200);
      const talk = await run(4000);
      check(`${place}: in a voice turn the stage draws at most 30 frames a second`, talk.fps <= 30.5, `${talk.fps.toFixed(1)}`);
      check(`${place}: in a voice turn the page's own work for one frame stays under 50 ms`, talk.peak < 50, `peak ${talk.peak} ms, mean ${talk.ms} ms`);
      check(`${place}: in a voice turn no main-thread task runs over 50 ms`, talk.longCount === 0, `${talk.longCount} long tasks, longest ${talk.long.join(", ")} ms`);
      note(`${place} pacing on the software renderer`, `at rest ${rest.fps.toFixed(1)} frames a second, ${rest.ms} ms of page work a frame (peak ${rest.peak}), long tasks ${rest.longCount ? rest.long.join(", ") + " ms" : "none"}; in a voice turn ${talk.fps.toFixed(1)} frames a second, ${talk.ms} ms a frame (peak ${talk.peak}), long tasks ${talk.longCount ? talk.long.join(", ") + " ms" : "none"}`);
      await context.close();
    });
    /* ---------- a small picture of the place for the picker ---------- */
    if (SHOTS) await part(`${place}: picker picture`, async () => {
      const { page, context } = await open({ name: "thumb", width: 1440, height: 900, phone: false, dsf: 1 / 3 }, { place, board: "likely" }); page.setDefaultTimeout(30000);
      await live(page); await page.locator(".r-needs").filter({ hasText: "Dana" }).waitFor(); await shot(page, `thumb-${place}`, 2); await context.close();
    });

    /* ---------- long titles: whole lines on the plates, at rest and with a conversation ---------- */
    await part(`${place}: long titles`, async () => {
      for (const name of ["1440x900", "1512x796", "1280x720", "987x963", "390x844"]) {
        const sz = size(name), { page, context } = await open(sz, { place, board: "long" }); page.setDefaultTimeout(20000);
        await live(page); await page.locator(".r-next").filter({ hasText: "Truck" }).waitFor(); await fonts(page); await calm(page);
        const halves = () => page.evaluate(() => [...document.querySelectorAll(".e2-read strong, .e2-read small")].filter((s) => s.offsetHeight).flatMap((s) => { const k = getComputedStyle(s), lh = parseFloat(k.lineHeight), wheels = s.querySelector(".e2-odo")?.offsetHeight || 0, lines = s.clientHeight / lh, need = Math.min(s.scrollHeight, Math.max(lh, wheels)); return s.clientHeight < need - 2 || (!wheels && Math.abs(lines - Math.round(lines)) > 0.2) ? [`${s.closest(".e2-read").className} "${s.textContent.slice(0, 24)}" ${s.clientHeight} of ${s.scrollHeight}, line ${lh.toFixed(1)}`] : []; }));
        let bad = await halves(); check(`${place} ${name}: long titles are cut at a whole line`, !bad.length, bad.join(" | ")); await shot(page, `${place}-${name}-8-long`);
        const titles = await page.evaluate(() => [".r-next strong", ".r-step strong"].map((q) => parseFloat(getComputedStyle(document.querySelector(q)).fontSize)));
        check(`${place} ${name}: the Next title is smaller than the others`, titles[0] <= titles[1] - 1 && titles[0] >= 12.5, titles.join(" and ") + "px");
        const cutChips = await page.evaluate(() => { const t = document.querySelector(".e2-thread").getBoundingClientRect(); return [...document.querySelectorAll(".e2-try :is(.e2-chip,.e2-hello)")].filter((c) => c.offsetHeight).filter((c) => { const r = c.getBoundingClientRect(); return r.bottom > t.bottom + 1 || r.right > t.right + 1; }).map((c) => c.textContent); });
        check(`${place} ${name}: no suggestion is cut by the talk window`, !cutChips.length, cutChips.join(" | "));
        await page.locator("#e2-box").fill("Is 8 inches enough for a side-by-side?"); await page.keyboard.press("Enter"); await page.locator(".e2-answer table").waitFor(); await calm(page); await calm(page);
        bad = await halves(); check(`${place} ${name}: and with an answer showing too`, !bad.length, bad.join(" | ")); await shot(page, `${place}-${name}-8-long-answer`);
        await context.close();
      }
    });

    /* ---------- the wall: his boards hang where there is wall, whole and readable, and open the drawer ---------- */
    if (/E2_PLACE_PARTS\.maps = E2Hung/.test(readFileSync(new URL("../src/ember2/93-place-maps.jsx", import.meta.url), "utf8")) && place === "maps") await part(`${place}: the wall`, async () => {
      const WALL = [".e2-hung b", ".e2-hung strong", ".e2-hung small:not(.e2-sr)", ".e2-hung .e2-frame-rows i"];
      for (const sz of [{ name: "1722x963", width: 1722, height: 963, phone: false, dsf: 1 }, ...["1512x796", "1280x720", "1440x900", "1920x1080", "987x963", "390x844"].map(size)]) {
        const { page, context, errors } = await open(sz, { place, board: "wall" }); page.setDefaultTimeout(20000); await live(page); await fonts(page); await calm(page); await calm(page); await paint(page, 2);
        const r = await page.evaluate(() => {
          const seen = (sel) => [...document.querySelectorAll(sel)].filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden"), box = (el) => el.getBoundingClientRect(), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
          const boards = seen(".e2-hung"), rest = seen(".e2-read, .e2-dial, .e2-win, .e2-key, .e2-ember-say, .e2-pin");
          return { n: boards.length, text: boards.map((b) => b.innerText).join(" / "), out: boards.filter((b) => { const q = box(b); return q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight; }).length, over: boards.flatMap((b) => [...rest, ...boards].filter((x) => x !== b && hit(box(b), box(x))).map((x) => x.className)), cut: boards.flatMap((b) => [...b.querySelectorAll("b,strong,small:not(.e2-sr),.e2-frame-rows i")].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== "inline").map((x) => x.textContent)), spill: boards.filter((b) => { const f = b.querySelector(".e2-frame") || b; return f.scrollHeight > f.clientHeight + 1 || f.scrollWidth > f.clientWidth + 1; }).length, sizes: boards.map((b) => `${Math.round(box(b).width)}x${Math.round(box(b).height)}`) };
        });
        const wide = sz.width > 1100;
        check(`${place} ${sz.name}: the wall hangs whole and touches nothing else`, r.n === (wide ? 4 : 1) && !r.out && !r.over.length && !r.cut.length && !r.spill, JSON.stringify(r));
        if (wide) check(`${place} ${sz.name}: every piece is on it`, ["Boat captain", "Diploma in Radio", "Wilderness First Aid", "Smallmouth, 21 in", "Black Crappie, 15 in"].every((t) => r.text.includes(t)), r.text);
        const low = (await contrast(page, sz, WALL)).filter((w) => w.ratio < 4.5); check(`${place} ${sz.name}: its words are readable on the picture`, !low.length, low.slice(0, 5).map((w) => `${w.sel} "${w.text}" ${w.ratio.toFixed(2)}`).join(" | "));
        await shot(page, `${place}-${sz.name}-9-wall`);
        if (sz.name === "1722x963") {      // hung on the wall: when the view turns they go as far as the painted wall does, a quarter of the way the page's glass goes
          const at = async (x) => { await page.mouse.move(sz.width * x, sz.height * 0.45); await paint(page, 2.6); return page.evaluate(() => [".e2-wallside.l .e2-frame", ".r-next"].map((q) => document.querySelector(q).getBoundingClientRect().left)); };
          const l = await at(0.03), r2 = await at(0.97), frame = r2[0] - l[0], glass = r2[1] - l[1]; await page.mouse.move(sz.width * 0.5, sz.height * 0.45); await paint(page, 2);
          check(`${place}: the frames move with the wall, not with the page`, Math.abs(glass) > 8 && Math.abs(frame) > 1 && Math.sign(frame) === Math.sign(glass) && Math.abs(frame) < Math.abs(glass) * 0.75, `frames ${frame.toFixed(1)} px, page ${glass.toFixed(1)} px`);
        }
        if (sz.name === "1512x796") { await page.locator("#e2-box").fill("Is 8 inches enough for a side-by-side?"); await page.keyboard.press("Enter"); await page.locator(".e2-answer table").waitFor(); await calm(page); await calm(page); await shot(page, `${place}-${sz.name}-9-wall-talk`); check(`${place} ${sz.name}: with an answer showing, no board is cut and both sides keep one`, await page.evaluate(() => [...document.querySelectorAll(".e2-wallside")].every((c) => c.children.length) && [...document.querySelectorAll(".e2-hung .e2-frame")].every((b) => b.scrollHeight <= b.clientHeight + 1 && b.getBoundingClientRect().bottom < document.querySelector(".e2-win").getBoundingClientRect().top + 4))); await page.getByRole("button", { name: "New chat" }).click(); await calm(page); }
        await page.locator(".e2-hung").first().click(); await page.locator('.e2-drawer[data-tool="wall"][data-stage-open="1"]').waitFor(); await calm(page); await calm(page);
        check(`${place} ${sz.name}: a tap opens the wall with every piece large`, await page.locator(".e2-wall-board li").count() === 8 && /Caught and released/.test(await page.locator(".e2-drawer").innerText())); await shot(page, `${place}-${sz.name}-9-wall-open`);
        if (sz.name === "1722x963") {
          await page.getByRole("button", { name: "Add a piece" }).click(); await page.getByLabel("What it is").fill("Example Medal"); await page.getByLabel("Who gave it").fill("Example Society"); await page.getByRole("button", { name: "Hang it" }).click(); await calm(page);
          check(`${place}: a new piece is kept`, await page.evaluate(() => JSON.parse(localStorage.getItem("ember2-board")).wall.some((x) => x.title === "Example Medal")));
          // a logo and a photo, picked the way he would: the logo keeps its clear ground and sits over the words, the photo takes the frame
          const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120"><circle cx="60" cy="60" r="46" fill="#1f6b4f"/><path d="M36 60h48M60 36v48" stroke="#fff" stroke-width="9"/><text x="122" y="56" font-family="Georgia" font-size="34" font-weight="700" fill="#1f6b4f">Example</text><text x="122" y="92" font-family="Georgia" font-size="28" fill="#1f6b4f">College</text></svg>`;
          await page.getByRole("button", { name: "Change Broadcast Voice and Sound" }).click(); await page.locator('.e2-wall-form input[type="file"]').setInputFiles({ name: "logo.svg", mimeType: "image/svg+xml", buffer: Buffer.from(logo) }); await page.locator(".e2-wall-form .e2-frame img").waitFor(); await calm(page); await shot(page, `${place}-${sz.name}-9-wall-form`); await page.getByRole("button", { name: "Save" }).click(); await calm(page);
          const photo = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 1300; c.height = 1000; const g = c.getContext("2d"); g.fillStyle = "#e9dfc6"; g.fillRect(0, 0, 1300, 1000); g.fillStyle = "#3a2a18"; g.font = "80px Georgia"; g.textAlign = "center"; g.fillText("A photo of the real thing", 650, 460); return c.toDataURL("image/jpeg", 0.8).split(",")[1]; });
          await page.getByRole("button", { name: "Change Wilderness First Aid" }).click(); await page.locator('.e2-wall-form input[type="file"]').setInputFiles({ name: "photo.jpg", mimeType: "image/jpeg", buffer: Buffer.from(photo, "base64") }); await page.locator(".e2-wall-form .e2-frame.photo img").waitFor(); await page.getByRole("button", { name: "Save" }).click(); await calm(page);
          await page.getByRole("button", { name: "Change Inland Waters and Harbor Piloting" }).click(); await page.locator('.e2-wall-form input[type="file"]').setInputFiles({ name: "notes.png", mimeType: "image/png", buffer: Buffer.from("not a picture") }); await page.getByText("not a picture I can open").waitFor(); await page.getByRole("button", { name: "Never mind" }).click(); await calm(page);
          const pics = await page.evaluate(() => JSON.parse(localStorage.getItem("ember2-board")).wall.filter((x) => x.pic).map((x) => [x.id, x.pic.slice(0, 15), x.fill, x.pic.length])); check(`${place}: a logo and a photo go into their frames, small enough to keep`, pics.length === 2 && /webp|png/.test(pics[0][1]) && !pics[0][2] && /jpeg/.test(pics[1][1]) && pics[1][2] && pics.every((x) => x[3] <= 44000), JSON.stringify(pics));
          await page.getByRole("button", { name: "Take down Example Medal" }).click(); await calm(page); check(`${place}: and can be taken down`, await page.evaluate(() => JSON.parse(localStorage.getItem("ember2-board")).wall.length === 8));
          await page.keyboard.press("Escape"); await calm(page); await faded(page); await paint(page, 1); const lowP = (await contrast(page, sz, WALL)).filter((w) => w.ratio < 4.5); check(`${place}: with pictures in them the frames are whole and readable`, !lowP.length && await page.evaluate(() => [...document.querySelectorAll(".e2-hung .e2-frame")].every((f) => f.scrollHeight <= f.clientHeight + 1) && document.querySelectorAll(".e2-hung .e2-frame > img").length === 2), lowP.slice(0, 5).map((w) => `${w.sel} "${w.text}" ${w.ratio.toFixed(2)}`).join(" | ")); await shot(page, `${place}-${sz.name}-9-wall-pictures`);
        }
        check(`${place} ${sz.name}: no page errors at the wall`, !errors.length, errors.join(" | ")); await context.close();
        if (wide) {
          const f = await open(sz, { place, board: "wall4" }); f.page.setDefaultTimeout(20000); await live(f.page); await fonts(f.page); await calm(f.page); await calm(f.page); await faded(f.page); await paint(f.page, 2); await shot(f.page, `${place}-${sz.name}-9-wall-four`);
          const four = await f.page.evaluate(() => ({ sides: [...document.querySelectorAll(".e2-wallside")].map((c) => c.children.length), whole: [...document.querySelectorAll(".e2-hung .e2-frame")].every((x) => x.scrollHeight <= x.clientHeight + 1 && x.scrollWidth <= x.clientWidth + 1), kinds: [...document.querySelectorAll(".e2-hung .e2-frame")].map((x) => (x.classList.contains("brass") ? "brass" : "paper")) }));
          const front = await f.page.evaluate(() => { const lost = []; for (const el of document.querySelectorAll(".e2-hung :is(b,strong,small:not(.e2-sr),i:not(.e2-frame-light))")) { const g = document.createRange(); g.selectNodeContents(el); for (const q of g.getClientRects()) for (const x of [q.left + 1, (q.left + q.right) / 2, q.right - 1]) if (!document.elementFromPoint(x, (q.top + q.bottom) / 2)?.closest(".e2-hung")) lost.push(el.textContent); } return { lost, clips: [...document.querySelectorAll(".e2-wallside")].map((c) => getComputedStyle(c).clipPath) }; });
          check(`${place} ${sz.name}: nothing in the room covers a word on the wall`, !front.lost.length, JSON.stringify(front)); if (sz.name === "1722x963") check(`${place}: the cabinet and the globe stand in front of the frames`, /M.*M/.test(front.clips[0]) && /a/i.test((front.clips[1].match(/"(.*)"/) || [])[1] || ""), JSON.stringify(front.clips));
          const low4 = (await contrast(f.page, sz, WALL)).filter((w) => w.ratio < 4.5);
          check(`${place} ${sz.name}: four pieces hang two a side, whole and readable`, four.sides.join() === "2,2" && four.whole && four.kinds.join() === "paper,paper,brass,brass" && !low4.length, JSON.stringify({ ...four, low: low4.slice(0, 5).map((w) => `${w.sel} "${w.text}" ${w.ratio.toFixed(2)}`) })); await f.context.close();
        }
      }
    });

    /* ---------- other boards, and the page without the engine ---------- */
    await part(`${place}: empty, full and still`, async () => {
      for (const name of ["1440x900", "390x844"]) {
        const sz = size(name);
        let s = await open(sz, { place, board: "none", api: false }); await live(s.page); await paint(s.page, 2);
        const text = await s.page.locator(".e2-glass").innerText(), r = await resting(s.page);
        check(`${place} ${name}: with nothing loaded the page says so and shows no zeros`, /Not checked yet|Not yet/.test(text) && !/\b0\s*\/\s*\d|\b0 of \d/.test(text), text.replace(/\s+/g, " ").slice(0, 160));
        check(`${place} ${name}: nothing from a sample feed is shown`, !/Fair Hills|3-day pontoon|SAMPLE/i.test(text));
        const fe = await face(s.page, place);
        check(`${place} ${name}: the empty page still has everything on screen`, !r.missing.length && !r.cut.length && r.scrollY <= 0 && fe.inView && !fe.covered, JSON.stringify({ cut: r.cut, face: fe.rect }));
        await shot(s.page, `${place}-${name}-6-empty`); check(`${place} ${name}: no errors with every service down`, s.errors.length === 0, s.errors.join(" | ")); await s.context.close();
        if (name === "390x844") {      // a room from Ember 1.0 on a phone: inside the page, nothing wider than the screen
          s = await open(sz, { place, board: "likely", api: false }); await live(s.page); await s.page.locator(".e2-key.k-more").click(); await s.page.locator('.e2-drawer[data-tool="more"][data-stage-open="1"]').waitFor(); await calm(s.page);
          await s.page.locator(".e2-drawer").getByRole("button", { name: /^Caption Studio/ }).click(); await s.page.waitForSelector(".e2-room .upzone"); await fonts(s.page);
          const wide = await s.page.evaluate(() => { const r = document.querySelector(".e2-room"), b = document.querySelector(".e2-room-head .e2-btn.go").getBoundingClientRect(); return { over: r.scrollWidth - r.clientWidth, back: b.top >= 0 && b.left >= 0 && b.right <= innerWidth && b.height >= 40, dock: document.querySelector(".console-dock")?.getClientRects().length || 0 }; });
          check(`${place} ${name}: Caption Studio fits the phone, with the way back in sight`, wide.over <= 1 && wide.back && !wide.dock, JSON.stringify(wide)); await shot(s.page, `${place}-${name}-5-captions`);
          await s.page.getByRole("button", { name: "Back to Ember" }).click(); await s.page.waitForSelector(".e2-room", { state: "detached" }); await s.context.close();
        }
        s = await open(sz, { place, board: "full" }); await live(s.page); await s.page.locator(".r-needs").filter({ hasText: "Sam" }).waitFor(); await shot(s.page, `${place}-${name}-6-full`); await s.context.close();
        s = await open(sz, { place, board: "likely", gl: false }); const none = await live(s.page); await s.page.locator(".r-needs").filter({ hasText: "Dana" }).waitFor(); await fonts(s.page);
        await s.page.waitForTimeout(800);      // the counter wheels have rolled to a stop
        const still = await resting(s.page), fs = await face(s.page, place);
        check(`${place} ${name}: without WebGL the page is a still scene that works`, none === "none" && !still.missing.length && !still.cut.length && fs.inView && fs.hit && await s.page.locator(".e2-hero-still").evaluate((i) => i.complete && i.naturalWidth > 100), JSON.stringify({ none, cut: still.cut, missing: still.missing }));
        // the still picture of her stands where the scene will draw her: laid over her box, not pushed aside by the button's own flow
        check(`${place} ${name}: and the still of her is where she will be`, await s.page.locator(".e2-hero-still").evaluate((i) => { const b = i.parentElement.getBoundingClientRect(), r = i.getBoundingClientRect(), cs = getComputedStyle(i), x = parseFloat(cs.left) || 0; return cs.position === "absolute" && Math.abs(r.left - b.left - x) < 3; }));
        const lowS = (await contrast(s.page, sz, WORDS)).filter((w) => w.ratio < 4.5);
        check(`${place} ${name}: and its words are readable`, !lowS.length, lowS.slice(0, 5).map((w) => `${w.sel} "${w.text}" ${w.ratio.toFixed(2)}`).join(" | "));
        if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await s.page.screenshot({ path: `${SHOTS}/${place}-${name}-7-still.jpg`, type: "jpeg", quality: 84, timeout: 45000 }); }
        await s.page.locator("#e2-box").fill("add check the heater"); await s.page.keyboard.press("Enter"); await s.page.getByText("Answered on this device").waitFor();
        await s.page.locator(".e2-key.k-day").click(); await s.page.locator('.e2-drawer[data-tool="day"]').waitFor();
        check(`${place} ${name}: without WebGL the drawers still open`, await s.page.locator('.e2-drawer[data-tool="day"]').evaluate((el) => getComputedStyle(el).display !== "none" && el.getBoundingClientRect().height > 200));
        await calm(s.page); await calm(s.page); const seepS = (await faded(s.page), await bleed(s.page));
        check(`${place} ${name}: and nothing shows through them`, !seepS.length, seepS.join(" | "));
        if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await s.page.screenshot({ path: `${SHOTS}/${place}-${name}-7-no-webgl.jpg`, type: "jpeg", quality: 84, timeout: 45000 }); }
        await s.context.close();
        s = await open(sz, { place, board: "likely", reduce: true }); await live(s.page); await s.page.locator(".r-needs").filter({ hasText: "Dana" }).waitFor();
        check(`${place} ${name}: with reduced motion the scene still draws`, await s.page.evaluate(() => Boolean(window.__emberStage)) ); await shot(s.page, `${place}-${name}-7-reduced-motion`); await s.context.close();
      }
    });
  }

  /* ---------- places, old looks, sizes on disk ---------- */
  await part("places", async () => {
    const sz = size("1440x900");
    let s = await open(sz, { settings: { skin: "chart" } }); await s.page.waitForSelector(".e2-stage");
    check("a saved old look falls back to the flagship", await s.page.locator(`.e2-stage[data-place="${BUILT[0]}"]`).count() === 1 && await s.page.evaluate(() => document.documentElement.dataset.e2) === BUILT[0] && BUILT[0] === "engine", BUILT[0]);
    await s.context.close();
    if (BUILT.length > 1) {
      s = await open(sz, { settings: { skin: BUILT[0] } }); await live(s.page);
      await s.page.locator("#e2-box").fill(`switch to ${BUILT[1] === "icehouse" ? "the ice house" : BUILT[1]}`); await s.page.keyboard.press("Enter");
      await s.page.locator(`.e2-stage[data-place="${BUILT[1]}"]`).waitFor(); const st = await live(s.page);
      check("a place can be changed by asking, and the new one draws", st === "live" && await s.page.evaluate((p) => window.__emberStage?.place === p, BUILT[1]), st);
      await s.page.reload(); await s.page.waitForSelector(".e2-stage");
      check("the place survives a reload", await s.page.locator(`.e2-stage[data-place="${BUILT[1]}"]`).count() === 1);
      check("no errors changing places", s.errors.length === 0, s.errors.join(" | "));
      await s.context.close();
    }
    const page = statSync(new URL("index.html", ROOT)).size;
    // The first budget (150 KB over the page of Dec 22) was for the ten looks alone and they used 121 KB of it. Since
    // then the page also holds the wall, the rooms and the new voices, so the ceiling is on the whole page: what a
    // phone downloads (compressed) and what it has to read. The Dec 22 page was 293 KB and 1009 KB.
    const sent = gzipSync(readFileSync(new URL("index.html", ROOT)), { level: 9 }).length;
    check("the page is 340 KB at most to download, and 1190 KB to read", sent <= 340000 && page <= 1190000, `${sent} and ${page}`);
    note("index.html bytes", page);
    for (const place of BUILT) {
      const dir = new URL(`assets/ember/stage/places/${place}/`, ROOT), scene = (await import(new URL("scene.mjs", dir).href)).default, code = ["boot.mjs", "engine.mjs", "core.mjs", "shaders.mjs"].reduce((n, f) => n + statSync(new URL(`assets/ember/stage/${f}`, ROOT)).size, 0) + statSync(new URL("scene.mjs", dir)).size;
      const first = ["still.webp", "still-hero.webp"].reduce((n, f) => n + statSync(new URL(f, dir)).size, 0);
      const sum = (tier) => Object.values(scene.textures).reduce((n, t) => n + statSync(new URL(tier === "phone" && t.phone ? t.phone : t.src, dir)).size, 0);
      /* A place's own stylesheet, its film loops and the stills that stand behind them (The Silo) are loaded by the page, not
         as textures: they count as well. So do the officers' lips: the module, its data, and for each man his film, his
         still and his mouths, in the size this device takes (-s is the small one). A man who has those does not load his
         look and talk loops, which only stand in for them. */
      const lips = existsSync(new URL("lips.json", dir)) ? Object.keys(JSON.parse(readFileSync(new URL("lips.json", dir), "utf8"))) : [], spare = new RegExp(`^(${lips.join("|") || "-"})-(look|talk)\\.mp4$`), face = /^\w+-(face|lips)(-s)?\.\w+$/;
      const own = (tier) => readdirSync(dir).filter((f) => (face.test(f) ? /-s\.\w+$/.test(f) === (tier === "phone") : /\.(mp4|css)$|^lips\./.test(f) || (/\.jpg$/.test(f) && f !== "thumb.jpg")) && !spare.test(f)).reduce((n, f) => n + statSync(new URL(f, dir)).size, 0);
      check(`${place}: a computer loads at most 3.5 MB for this place`, code + first + own("desk") + sum("desk") <= 3.5e6, `${code + first + own("desk") + sum("desk")}`);
      check(`${place}: a phone loads at most 1.8 MB for this place`, code + first + own("phone") + sum("phone") <= 1.8e6, `${code + first + own("phone") + sum("phone")}`);
      note(`${place} bytes`, { code, firstPaint: first, ownFiles: own("desk"), ownFilesPhone: own("phone"), computer: sum("desk"), phone: sum("phone") });
    }
  });
} finally {
  await browser.close(); await app.close();
}
console.log(`\n${count - failures.length} of ${count} passed.`);
if (failures.length) { console.log("Failed:\n- " + failures.join("\n- ")); process.exitCode = 1; }
