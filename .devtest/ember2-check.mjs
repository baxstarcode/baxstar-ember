// Ember 2.0 in a real browser: the four rooms, every skin, phone and desktop.
//   node .devtest/ember2-check.mjs                 checks
//   EMBER_SHOTS=dir node .devtest/ember2-check.mjs checks, then a picture of every screen
// All people, numbers, messages and events here are made up.
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";
import { createChatTestServer } from "./chat-test-server.mjs";

const SHOTS = process.env.EMBER_SHOTS || "", ONLY = process.env.EMBER_SKINS?.split(",");
const SKINS = ["foundry", "chart", "board", "noon", "night"].filter((s) => !ONLY || ONLY.includes(s));
const NOW = new Date("2026-12-22T16:40:00Z"); // 10:40 AM in Detroit Lakes
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, DESK = { viewport: { width: 1440, height: 900 } };
const app = await createChatTestServer(), browser = await chromium.launch(), failures = []; let count = 0;
const check = (label, ok, extra = "") => { count++; if (!ok) failures.push(label); console.log(`${ok ? "PASS" : "FAIL"} ${label}${extra !== "" && !ok ? ` :: ${extra}` : ""}`); };

const day = (n) => new Date(Date.parse("2026-12-22T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), T = NOW.getTime(), H = 3600e3, D = 24 * H;
const board = () => ({
  v: 1, gone: {}, lines: { [day(-1)]: { text: "Two houses ready before lunch.", u: 1 }, [day(-2)]: { text: "Said no to one thing. Felt good.", u: 1 } },
  items: [
    { id: "a", text: "Grade the Unit 4 quizzes", area: "class", day: day(0), top: true, t: T, u: 1 }, { id: "b", text: "Send the audit proposal", area: "consult", day: day(0), top: true, t: T, u: 1 }, { id: "c", text: "Charge the auger batteries", area: "rent", day: day(0), top: true, done: T - H, t: T, u: 1 },
    { id: "d", text: "Order tip-ups", area: "guide", day: day(0), t: T, u: 1 }, { id: "e", text: "Check the bay 2 projector", area: "sim", day: day(-1), t: T, u: 1 }, { id: "f", text: "Learn one slide lick", area: "home", day: null, t: T, u: 1 },
  ],
  blocks: [{ id: "p1", title: "Gym", day: day(-1), start: "06:00", end: "06:45", area: "home", rep: [1, 2, 4], doneOn: [day(0)], u: 1 }, { id: "p2", title: "Write the bell ringer", day: day(0), start: "12:15", end: "12:45", area: "class", u: 1 }, { id: "p3", title: "Swap augers", day: day(2), start: "07:00", end: "09:00", area: "rent", u: 1 }],
  goals: [{ id: "g1", name: "Three steady consulting clients", why: "Work that uses what I am best at.", area: "consult", next: "Text one past client a thank you", steps: Array.from({ length: 9 }, (_, i) => ({ t: T - i * 1.4 * D, text: `Step ${9 - i}` })).reverse(), u: 1 },
    { id: "g2", name: "Play a full set again", why: "", area: "home", next: "Tune the guitar and leave it out", steps: [{ t: T - 3 * D, text: "New strings" }], u: 1 }],
  counters: [{ id: "water", name: "Water", unit: "glasses", target: 8, step: 1, log: { [day(0)]: { n: 3, u: 1 } }, order: 0, u: 1 }, { id: "reach", name: "People contacted", unit: "today", target: 2, step: 1, log: { [day(0)]: { n: 2, u: 1 } }, order: 1, u: 1 }, { id: "move", name: "Movement", unit: "min", target: 30, step: 10, log: { [day(0)]: { n: 20, u: 1 } }, order: 2, u: 1 }],
  areas: [["class", "Class", 5], ["guide", "Guiding", 2], ["rent", "Rentals", 4], ["sim", "Golf sim", 3], ["consult", "AI work", 5], ["home", "Home", 3]].map(([id, name, want], order) => ({ id, name, want, order, u: 1 })),
  moves: Object.entries({ class: 4, guide: 1, rent: 5, sim: 2, consult: 1, home: 3 }).flatMap(([area, n]) => Array.from({ length: n }, (_, i) => ({ id: area + i, t: T - i * D * 0.9 - H, area, text: "done", u: 1 }))),
  ice: [{ id: "i", lake: "North landing", inches: 7.5, clear: true, t: T - D, u: 1 }], notes: [{ id: "n", text: "Heater two needs a new hose", t: T - D, u: 1 }],
});
const feeds = {
  voicemails: [{ from: "(218) 555-0142", line: "Pontoon", time: "9:52 AM", note: "", vm: "Hi, we have an ice house Saturday for four people. Could we get in an hour early to set up? Thanks." }, { from: "(701) 555-0177", line: "Fishing", time: "8:20 AM", note: "Missed, no voicemail left.", vm: "" }],
  emails: [{ from: "Sam Rivera", time: "9:31 AM", subject: "Can we move the Thursday call to Friday?", id: "18f0a1b2c3d4e5f6" }, { from: "Sample Supply Co", time: "7:05 AM", subject: "Your auger blades shipped", id: "18f0a1b2c3d4e5f7" }],
  events: [{ time: "8:00 AM", start: "2026-12-22T08:00:00-06:00", title: "Staff meeting", detail: "Library", link: "https://calendar.google.com/calendar/event?eid=a" }, { time: "1:00 PM", start: "2026-12-22T13:00:00-06:00", title: "Ice house turnover", detail: "House 3", link: "https://calendar.google.com/calendar/event?eid=b" }, { time: "3:30 PM", start: "2026-12-22T15:30:00-06:00", title: "Client call", detail: "", link: "https://calendar.google.com/calendar/event?eid=c" }, { time: "7:30 AM", start: "2026-12-23T07:30:00-06:00", title: "Bay check", detail: "", link: "https://calendar.google.com/calendar/event?eid=d" }],
};
const weather = { place: "Detroit Lakes, MN", source: "National Weather Service", fetchedAt: NOW.toISOString(), updatedAt: NOW.toISOString(), alertsChecked: true, alerts: [], periods: [{ name: "Today", day: true, temp: 14, unit: "F", wind: "NW 10 to 15 mph", pop: 10, short: "Mostly sunny", detail: "Mostly sunny, with a high near 14. Northwest wind 10 to 15 mph." }], hours: [{ at: NOW.toISOString(), temp: 9, wind: "NW 13 mph", pop: 5, short: "Mostly sunny" }] };
const ANSWER = "Yes, **8 inches of new, clear ice** is enough for a side-by-side by the Minnesota DNR guide.\n\n- **On foot:** 4 inches\n- **Snowmobile or small ATV:** 5 to 7 inches\n- **Side-by-side:** 7 to 8 inches\n\n## Before you drive out\n1. Drill a hole every 150 feet.\n2. Count white ice as half.\n\n| Load | Clear ice | White ice |\n| --- | --- | --- |\n| Walking | 4 in | 8 in |\n| Side-by-side | 7 to 8 in | 14 to 16 in |\n\n[DNR ice guide](https://www.dnr.state.mn.us/safety/ice/travel.html)";

async function open(options, { skin, seed = true, api = true, settings = {}, hash = "" } = {}) {
  const context = await browser.newContext({ ...options, serviceWorkers: "block", timezoneId: "America/Chicago", locale: "en-US" }), page = await context.newPage(), errors = [], asked = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/fonts\.g|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.clock.install({ time: NOW });
  await page.addInitScript(({ b, s, api }) => {
    if (api) window.__EMBER_AUTOSYNC_TEST = true;
    if (!sessionStorage.seeded) { sessionStorage.seeded = 1; if (b) localStorage.setItem("ember2-board", JSON.stringify(b)); localStorage.setItem("ember2-settings", JSON.stringify(s)); }
  }, { b: seed ? board() : null, s: { ...(skin ? { skin } : {}), ...settings }, api });
  await page.route("**/api/**", async (route) => {
    const url = new URL(route.request().url()).pathname, json = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (!api) return json({ error: "off" }, 503);
    if (url.endsWith("/weather")) return json(weather);
    if (url.endsWith("/status")) return json({ connectors: { quo: "connected", gmail: "connected", calendar: "connected", gdrive: "connected" } });
    if (url.endsWith("/board")) return json({ error: "not_configured" }, 503);
    if (url.endsWith("/messages")) {
      const body = route.request().postDataJSON(), q = JSON.stringify(body.messages.at(-1).content); asked.push(body);
      const say = (text, servers = []) => json({ id: "m", model: body.model, stop_reason: "end_turn", content: [...servers.flatMap((s) => [{ type: "mcp_tool_use", id: s, name: "read", server_name: s, input: {} }, { type: "mcp_tool_result", tool_use_id: s, is_error: false, content: [] }]), { type: "text", text }] });
      if (/ONLY valid JSON/.test(q)) return say(JSON.stringify(feeds), ["quo", "gmail", "calendar"]);
      if (/ONLY JSON/.test(q)) return say(JSON.stringify({ events: feeds.events.map((e) => ({ ...e, end: e.start.replace(/T(\d\d)/, (_, h) => `T${String(+h + 1).padStart(2, "0")}`) })) }), ["calendar"]);
      if (/reply text message|reply email/.test(q)) return say("Hi! An hour early works if the house is turned over by then. I will text you Saturday morning to confirm.");
      if (/smaller first piece/.test(q)) return say("Find one past client’s number");
      if (/next 5 small steps/.test(q)) return say("List three past clients\nText one of them\nWrite one result in two lines\nAsk for one introduction\nBook one call");
      return say(ANSWER);
    }
    return json({});
  });
  await page.goto(app.url + hash);
  return { page, context, errors, asked };
}
const settle = (page) => page.evaluate(() => document.fonts.ready.then(() => Promise.all([...document.images].map((i) => i.decode?.().catch(() => {}))))).then(() => page.waitForTimeout(350));
const fits = (page) => page.evaluate(() => {
  const w = innerWidth, wide = document.documentElement.scrollWidth - w, out = [], tiny = [], small = [];
  for (const el of document.querySelectorAll(".e2 *")) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el); if (!r.width || !r.height || cs.visibility === "hidden" || el.closest("svg,.e2-sr,.e2-backdrop,.foreground-voice[hidden],.e2-asks,.chat-table,.e2-skip,.e2-toast")) continue;
    if (r.right > w + 1.5 || r.left < -1.5) out.push(el.className || el.tagName);
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(cs.fontSize) < 11.4) tiny.push(`${el.className || el.tagName} ${cs.fontSize}`);
    if (el.matches("button,a,select,input:not([type=checkbox]):not([type=file])") && Math.min(r.height, 99) < 28 && !el.matches(".e2-link,.chat-text a,.e2-sources a,.e2-pick select")) small.push(`${el.className || el.tagName} ${Math.round(r.height)}`);
  }
  return { wide, out: [...new Set(out)].slice(0, 6), tiny: [...new Set(tiny)].slice(0, 6), small: [...new Set(small)].slice(0, 6) };
});
const shot = async (page, name, fullPage = false) => { if (!SHOTS) return; mkdirSync(SHOTS, { recursive: true }); await settle(page); await page.screenshot({ path: `${SHOTS}/${name}.jpg`, type: "jpeg", quality: 74, fullPage }); };
const nav = (page, name) => page.locator(".e2-bar button:visible, .e2-tabs button:visible").filter({ hasText: new RegExp(`^${name}$`) }).first().click();

// Each part runs in its own page and reports for itself, so one failure never hides the rest.
const part = async (name, run) => { try { await run(); } catch (error) { check(`${name} ran to the end`, false, error.message.split("\n").slice(0, 7).join(" / ")); if (SHOTS && last.page) await shot(last.page, `stuck-${name.replace(/\W+/g, "-")}`).catch(() => {}); } };
const last = {};
try {
  /* ---------- using it ---------- */
  await part("using it", async () => {
    const { page, context, errors, asked } = await open(PHONE, { skin: "foundry" }); last.page = page; page.setDefaultTimeout(12000);
    await page.getByText("Could we get in an hour early").waitFor();
    check("calls and email load by themselves", await page.locator(".e2-need").count() === 4);
    check("the day mixes his plans with Google Calendar in order", (await page.locator(".e2-course").first().innerText()).replace(/\s+/g, " ").search(/Gym.*Staff meeting.*Write the bell ringer.*Ice house turnover.*Client call/) >= 0);
    check("the top line is the next thing", /Write the bell ringer/.test(await page.locator(".e2-now").innerText()));
    const box = page.getByLabel("Everything on your mind, one thing per line");
    await box.fill("call the bank tomorrow at 10\nbuy hand warmers\nmaybe repaint the sign");
    check("the brain dump previews how it will sort", /Tomorrow 10 AM/.test(await page.locator(".e2-sorted").innerText()));
    await page.getByRole("button", { name: "Sort all 3" }).click();
    check("sorting empties the box and says what it did", await box.inputValue() === "" && /Sorted 3/.test(await page.locator(".e2-toast").innerText()));
    await page.reload(); await page.waitForSelector(".e2-hero");
    check("the board survives a reload", /Buy hand warmers/.test(await page.locator('[data-block="list"]').innerText()));
    check("the last sync shows while the new one loads", await page.locator(".e2-need").count() > 0);
    await page.getByRole("checkbox", { name: "Done: Send the audit proposal" }).click();
    check("ticking a to-do lights its channel", /2/.test(await page.locator('.e2-strip[data-area="consult"] output').innerText()));
    await page.locator(".e2-toast button").click();
    check("undo brings it back", await page.getByRole("checkbox", { name: "Done: Send the audit proposal" }).count() === 1);
    await page.locator('[data-block="step"]').getByRole("button", { name: "Smaller" }).click();
    await page.getByText("Find one past client’s number").first().waitFor();
    await page.locator('[data-block="step"]').getByRole("button", { name: "Did it" }).click();
    check("a small step counts toward the goal", await page.evaluate(() => JSON.parse(localStorage.getItem("ember2-board")).goals.reduce((n, g) => n + g.steps.length, 0)) === 11);
    const need = page.locator(".e2-need").first(); await need.getByRole("button", { name: "Draft a reply" }).click();
    await page.waitForFunction(() => /An hour early works/.test(document.querySelector(".e2-reply textarea")?.value || ""));
    check("a reply is drafted in place and nothing is sent", !asked.some((b) => b.mcp_servers?.length && /reply text message/.test(JSON.stringify(b.messages))));
    await need.getByRole("button", { name: "Clear" }).click();
    check("clearing a call takes it off Today", await page.locator(".e2-need").count() === 3);
    await page.locator('[data-block="kit"]').getByRole("button", { name: "Focus timer" }).click();
    await page.getByRole("dialog").getByRole("button", { name: /^25/ }).click();
    check("the focus timer shows on every room", /24:5|25:00/.test(await page.locator(".e2-timer").innerText()));
    await nav(page, "Week"); check("the timer follows him", await page.locator(".e2-timer").count() === 1);
    await page.getByLabel("Type a plan").fill("lunch with Sam Thursday noon"); await page.getByRole("button", { name: "Add", exact: true }).click();
    check("a typed plan lands on its day", /Lunch with Sam/.test(await page.locator(".e2-day").nth(2).innerText()));
    await page.getByRole("button", { name: /Load Google Calendar/ }).click(); await page.getByText("Google Calendar as of").waitFor();
    check("the week loads from Google Calendar", /Bay check/.test(await page.locator(".e2-day").nth(1).innerText()));
    await page.getByRole("button", { name: "Lunch with Sam" }).click();
    const google = await page.getByRole("dialog").getByRole("link", { name: "Add to Google" }).getAttribute("href");
    check("Add to Google opens a filled-in event", /dates=20261224T120000%2F20261224T130000/.test(google), google);
    await page.keyboard.press("Escape"); check("Escape closes a sheet", await page.getByRole("dialog").count() === 0);
    await nav(page, "Goals"); await page.getByLabel("New goal").fill("Run a spring ice-out event"); await page.getByRole("button", { name: "Add", exact: true }).click();
    check("a goal can be added", await page.locator('[data-block="goal"]').count() === 3);
    await page.locator('[data-block="goal"]').first().getByRole("button", { name: "Break it down" }).click(); await page.getByRole("button", { name: "Text one of them" }).click();
    check("break it down sets the next step and keeps the rest", await page.evaluate(() => JSON.parse(localStorage.getItem("ember2-board")).items.some((x) => x.text === "Book one call" && x.day === null)));
    await nav(page, "Ask"); await page.getByLabel("Ask Ember", { exact: true }).fill("Is 8 inches enough for a side-by-side?"); await page.locator(".e2-composer").getByRole("button", { name: "Ask", exact: true }).click();
    await page.locator(".e2-answer table").waitFor();
    check("an answer has its lead line, bullets, heading and table", await page.locator(".e2-answer h3").count() === 1 && await page.locator(".e2-answer li").count() === 5);
    await page.getByLabel("Ask Ember", { exact: true }).fill("add salt the steps to my list"); await page.keyboard.press("Enter"); await page.getByText("Answered on this device").waitFor();
    check("a command is answered without the model", /Added: Salt the steps/.test(await page.locator(".e2-thread").innerText()));
    await page.getByRole("button", { name: "New chat" }).click(); await page.getByRole("button", { name: "Past chats" }).click();
    await page.getByRole("dialog").getByRole("button", { name: /Is 8 inches enough/ }).first().click();
    check("a past chat opens again", await page.locator(".e2-answer table").count() === 1);
    await page.getByRole("button", { name: "Change the look" }).click(); await page.getByRole("radio", { name: /Lake Chart/ }).click();
    check("a look applies at once", await page.locator('.e2[data-skin="chart"]').count() === 1);
    check("the original Ember is in the picker", await page.getByRole("link", { name: /Original Ember 1.0/ }).getAttribute("href") === "/classic/");
    await page.keyboard.press("Escape"); await page.reload(); await page.waitForSelector(".e2");
    check("the look survives a reload", await page.locator('.e2[data-skin="chart"]').count() === 1);
    await page.getByRole("button", { name: /Workshop/ }).click(); await page.getByRole("button", { name: /^Console/ }).click(); await page.waitForSelector(".main-grid");
    check("the console is still whole", await page.locator(".reactor-stage, .scope-bezel").count() > 0 && await page.locator(".console-dock").count() === 1);
    await page.getByRole("button", { name: "TODAY", exact: true }).click(); check("and leads back to Today", await page.locator(".e2-hero").count() === 1);
    check("no page errors while using it", errors.length === 0, errors.join(" | "));
    await context.close();
  });
  await Promise.all([
  /* ---------- what he sees the first time ---------- */
  part("first open", async () => {
    const { page, context, errors } = await open(PHONE, { seed: false, api: false });
    await page.waitForSelector(".e2-hero");
    check("Ember opens on Today in the Foundry look", await page.locator('.e2[data-skin="foundry"][data-room="today"]').count() === 1);
    const text = await page.locator(".e2-main").innerText();
    check("starter goals say they are examples", /example/i.test(text));
    check("nothing from the console's sample feed is shown", !/Fair Hills|3-day pontoon|SAMPLE/i.test(text));
    check("unloaded feeds say so", /not loaded/i.test(text), text.slice(0, 200));
    check("no errors with every service down", errors.length === 0, errors.join(" | "));
    await context.close();
  }),
  /* ---------- voice from any room ---------- */
  part("voice", async () => {
    const { page, context, errors } = await open(PHONE, { skin: "night" });
    await page.addInitScript(() => { window.webkitSpeechRecognition = window.SpeechRecognition = class { start() { setTimeout(() => this.onstart?.(), 5); } stop() { setTimeout(() => this.onend?.(), 5); } abort() { this.stop(); } }; });
    await page.reload(); await page.waitForSelector(".e2-hero");
    check("the voice panel exists once", await page.locator(".foreground-voice").count() === 1 && await page.locator("audio").count() === 1);
    await page.evaluate(() => { document.querySelector("audio").dataset.same = "yes"; });
    await page.locator(".e2-hero .e2-orb").click(); await page.waitForSelector('.e2[data-talking="true"]');
    check("the orb starts a conversation", await page.locator(".foreground-voice:not([hidden])").count() === 1);
    await nav(page, "Goals"); check("the same player moves with him between rooms", await page.locator('audio[data-same="yes"]').count() === 1 && await page.locator(".foreground-voice:not([hidden])").count() === 1);
    check("voice controls stay on screen", await page.locator(".foreground-voice").evaluate((el) => { const r = el.getBoundingClientRect(); return r.top > 0 && r.bottom <= innerHeight; }));
    await shot(page, "night-phone-voice");
    check("no page errors in voice", errors.length === 0, errors.join(" | "));
    await context.close();
  })]);
  /* ---------- every look, both sizes ---------- */
  for (const [size, options] of [["phone", PHONE], ["desktop", DESK]]) await Promise.all(SKINS.map((skin) => part(`${skin} ${size}`, async () => {
    const { page, context, errors } = await open(options, { skin }); page.setDefaultTimeout(9000);
    await page.getByText("Could we get in an hour early").first().waitFor(); await settle(page);
    const seen = async (room) => { const f = await fits(page); check(`${skin} ${size} ${room}: nothing runs off the side`, f.wide <= 1 && !f.out.length, JSON.stringify([f.wide, f.out])); check(`${skin} ${size} ${room}: text and targets are big enough`, !f.tiny.length && !f.small.length, JSON.stringify([f.tiny, f.small])); };
    await seen("today"); await shot(page, `${skin}-${size}-today`); await shot(page, `${skin}-${size}-today-full`, true);
    for (const room of ["Week", "Goals", "Ask"]) {
      await nav(page, room);
      if (room === "Ask") { await page.getByLabel("Ask Ember", { exact: true }).fill("Is 8 inches enough for a side-by-side?"); await page.keyboard.press("Enter"); await page.locator(".e2-answer table").waitFor(); }
      await seen(room.toLowerCase()); await shot(page, `${skin}-${size}-${room.toLowerCase()}`);
    }
    await page.getByRole("button", { name: "Change the look" }).click(); await seen("picker"); if (skin === SKINS[0] || size === "phone") await shot(page, `${skin}-${size}-picker`); await page.keyboard.press("Escape");
    if (skin === "foundry" || skin === "chart") { await page.getByRole("button", { name: "Settings", exact: true }).click(); await seen("settings"); await shot(page, `${skin}-${size}-settings`); await page.keyboard.press("Escape"); await nav(page, "Today"); for (const t of ["Reply helper", "Class kit", "Ice check", "Focus timer"]) { await page.locator('[data-block="kit"]').getByRole("button", { name: t }).click(); await seen(t); if (size === "phone") await shot(page, `${skin}-${size}-${t.toLowerCase().replace(" ", "-")}`); await page.keyboard.press("Escape"); } }
    check(`${skin} ${size}: no page errors`, errors.length === 0, errors.join(" | "));
    await context.close();
  })));
} catch (error) { check("the run finished", false, error.message.split("\n").slice(0, 6).join(" / ")); }
finally { await browser.close(); await app.close(); }
console.log(`\n${count - failures.length}/${count} checks passed`);
if (failures.length) { console.log("FAILED:\n- " + failures.join("\n- ")); process.exitCode = 1; }
