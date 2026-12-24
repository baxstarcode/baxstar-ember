/* ============================================================
   EMBER 2.0 — ADD A CONTACT
   The one thing Ember changes outside herself. It starts from Brady's own words or
   the card, never from a model's answer, an email or a page: nothing in E2_ACTIONS
   or e2TakeActions can reach this file. Each contact goes check, show and say, his
   yes, save, read back. The Worker holds the rules too (proxy/contacts.mjs).
   ============================================================ */

const E2_NOBODY = { name: "", phone: "", email: "", step: "edit", ticket: "", matches: [], complete: true, note: "", field: "", link: "", ask: "", askAt: 0 };
// In memory only: a half-made contact is not kept in the browser.
const e2Contact = (() => {
  let value = E2_NOBODY; const subs = new Set();
  return { get: () => value, sub: (f) => { subs.add(f); return () => subs.delete(f); }, set(p) { value = { ...value, ...p }; subs.forEach((f) => f()); return value; } };
})();
const E2_ASK_MS = 120000;      // a yes counts on the turn right after she asked, and not later than this
const e2ContactAsk = (ask) => e2Contact.set({ ask, askAt: Date.now() });
// Anything else he says ends the question. The card stays, and its button still works.
function e2ContactHush() { if (e2Contact.get().ask) e2Contact.set({ ask: "" }); }
const e2ContactSay = (c) => [c.name, c.phone, c.email].filter(Boolean).join(", ");

/* ---------- his words into a name, a number and an email ---------- */
const E2_DIGIT = { zero: 0, oh: 0, o: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
const E2_DIGIT_RUN = /\b(?:(?:zero|oh|o|one|two|three|four|five|six|seven|eight|nine|\d)[\s,-]+){6,}(?:zero|oh|o|one|two|three|four|five|six|seven|eight|nine|\d)\b/gi;
const E2_PHONE_IN = /\+?\(?\d[\d\s().-]*\d/g;
const E2_MAIL_DOMAIN = "([a-z0-9-]+(?:\\s+(?:dash|hyphen)\\s+[a-z0-9-]+)*(?:(?:\\s*\\.\\s*|\\s+dot\\s+)[a-z0-9-]+)*(?:\\s*\\.\\s*|\\s+dot\\s+)[a-z]{2,})\\b";
const E2_MAIL_JOIN = "(?:dot|point|underscore|dash|hyphen|plus)";
const E2_MAIL_NAMED = new RegExp(`\\be-?mail(?: address)?(?:'s| is|:)?\\s+((?:[a-z0-9._%+-]+\\s+){0,4}?[a-z0-9._%+-]+)\\s*(?:@|\\bat\\b)\\s*${E2_MAIL_DOMAIN}`, "i");
const E2_MAIL_IN = new RegExp(`([a-z0-9._%+-]+(?:\\s+${E2_MAIL_JOIN}\\s+[a-z0-9._%+-]+)*)\\s*(?:@|\\s+at\\s+)\\s*${E2_MAIL_DOMAIN}`, "i");
const e2Unspell = (s) => s.toLowerCase().replace(/\s+(?:dot|point)\s+/g, ".").replace(/\s+underscore\s+/g, "_").replace(/\s+(?:dash|hyphen)\s+/g, "-").replace(/\s+plus\s+/g, "+").replace(/\s+/g, "");
const E2_FILL = "(?:and|with|his|her|their|phone|cell|mobile|telephone|number|e-?mail|address|is|at|area code|it's|on|name|the (?=phone|cell|mobile|number|e-?mail|name|address))";
const E2_FILL_LEAD = new RegExp(`^(?:[\\s,.;:()\\-]+|${E2_FILL}(?![\\w'])|(?:named|called|for|as)\\b)+`, "i"), E2_FILL_TAIL = new RegExp(`(?:[\\s,.;:()\\-]+|(?<![\\w'])(?:${E2_FILL}|home|work|as|for|the)(?![\\w']))+$`, "i");
function e2ContactParts(words) {
  let text = ` ${words} `, email = "", phone = "";
  const mail = E2_MAIL_NAMED.exec(text) || E2_MAIL_IN.exec(text);
  if (mail) { email = `${e2Unspell(mail[1])}@${e2Unspell(mail[2])}`; text = text.replace(mail[0], " | "); }
  text = text.replace(E2_DIGIT_RUN, (run) => run.toLowerCase().split(/[\s,-]+/).map((w) => E2_DIGIT[w] ?? w).join(""));
  // The longest run of digits is the number; "3 rivers" is not one.
  const runs = (text.match(E2_PHONE_IN) || []).map((x) => x.trim()).filter((x) => x.replace(/\D/g, "").length >= 3).sort((a, b) => b.replace(/\D/g, "").length - a.replace(/\D/g, "").length);
  if (runs[0]) { phone = runs[0].replace(/[\s.]+$/, ""); text = text.replace(runs[0], " | "); }
  const cut = text.split("|"), name = cut.map((part, i) => { const p = part.replace(E2_FILL_LEAD, "").replace(/[\s,.;:]+$/, ""); return (i < cut.length - 1 ? p.replace(E2_FILL_TAIL, "") : p).trim(); }).find((p) => /[a-z]/i.test(p)) || "";
  return { name: name === name.toLowerCase() ? e2Title(name).replace(/'S\b/g, "'s") : name, phone, email };
}
// "The guy who emailed me", "him", "everyone": not a name. She does not lift people out of mail.
const E2_NOT_NAME = /^(?:(?:the|a|an|my|our) (?:new |last |next |first )?(?:guy|person|man|woman|lady|one|people|customer|client|caller|sender|number|email|parent|student)s?|that|this|these|those|it|him|her|them|me|you|us|everyone|everybody|someone|somebody|whoever|who|all)\b|\b(?:who|whose|e-?mailed|called|texted|messaged|wrote)\b/i;
const E2_CONTACTS = "(?:(?:my|the|our) )?(?:google )?(?:contacts?(?: list)?|address book|phone ?book)";
const E2_CONTACT_LEAD = /^(?:i (?:want|need|would like|'?d like) (?:you )?to |i'd like (?:you )?to |let's |go ahead and |i want |i need )(?=(?:add|create|make|save|enter|start|put|store|an?|new)\b)/i;
const E2_CONTACT_NEW = /^(?:(?:add|create|make|save|enter|start)(?: me)?(?: an?| another| the)?(?: new)?|(?:a )?new)(?: google)? contact(?: card)?(?:$|[:,]? +(.+)$)/i;
const E2_CONTACT_TO = new RegExp(`^(?:add|save|put|store) (.+?) (?:to|in|into) ${E2_CONTACTS}(?:$|[:,.]? +(.+)$)`, "i");
const E2_CONTACT_NUMBER = /^(?:add|save|store) (.+?)'s (?:new )?(?:(?:phone|cell|mobile) )?number[:,]?(?: is| as|,)? (.*\d.*)$/i;
const E2_CONTACT_AS = /^(?:add|save|store) (?:(?:this|the) )?(?:(?:phone )?number )?(\+?\(?\d[\d\s().-]{5,}\d) (?:as|for|under) (.+)$/i;
// "Add contact Greg about the boat" is a job, and "add a contact form to the site" is work on a page.
const E2_CONTACT_JOB = /\b(?:about|regarding|before|after|tomorrow|today|tonight|next week|this week|(?:on|by|at) (?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun|\d))/i;
const E2_CONTACT_THING = /^(?:to|from|form|page|section|info|information|details|button|us|link|sheet|list|card|numbers?|name|line)\b/i;
function e2ContactStart(said) {
  const text = said.replace(E2_CONTACT_LEAD, "");
  let m = E2_CONTACT_AS.exec(text);
  if (m) return e2ContactParts(`${m[2]} ${m[1]}`);
  if ((m = E2_CONTACT_NUMBER.exec(text))) { const got = e2ContactParts(`${m[1]} ${m[2]}`); if (got.phone && !E2_NOT_NAME.test(got.name)) return got; }
  if ((m = E2_CONTACT_TO.exec(text))) {
    const got = e2ContactParts(`${m[1]} ${m[2] || ""}`);
    return !got.name && !got.phone && !got.email || E2_NOT_NAME.test(got.name) || got.name.split(" ").length > 8 ? { vague: true } : got;
  }
  if (!(m = E2_CONTACT_NEW.exec(text))) return null;
  if (!m[1]) return { name: "", phone: "", email: "" };
  const got = e2ContactParts(m[1]);
  if (!got.phone && !got.email && (E2_CONTACT_JOB.test(m[1]) || E2_CONTACT_THING.test(m[1]))) return null;
  return E2_NOT_NAME.test(got.name) || got.name.split(" ").length > 8 ? { vague: true } : got;
}

/* ---------- his answer to her question ---------- */
const E2_IT = "(?:it|them|him|her|that|the contact|this contact|that contact)";
const E2_YES = new RegExp(`^(?:ok(?:ay)?[, ]+)?(?:(?:yes|yeah|yep|yup|sure)(?:[, ]+(?:please|ember|go ahead|do it|(?:save|add) ${E2_IT}(?: anyway)?|(?:add|make) a second one))*|(?:go ahead|do it)(?: and (?:save|add) ${E2_IT})?|(?:save|add) ${E2_IT}(?: anyway)?|(?:save|add) anyway)$`, "i");
// To "is that right?" these are a yes. To "should I add a second one?" they are not clear enough.
const E2_RIGHT = /^(?:(?:yes|yeah|yep|yup)[, ]+)?(?:correct|that'?s (?:right|correct|it)|(?:it |that )?looks (?:good|right|correct))$/i;
const E2_MAYBE = /^(?:ok(?:ay)?|right|al+ ?right|uh[- ]?huh|mm+[- ]?hm+|mhm+|fine|good|great|perfect|cool|got it|maybe|i think so|correct|that'?s (?:right|correct|it))$/i;
const E2_NO = /^(?:no|nope|nah|not yet|not now|wait|hold on)(?:[, ]+(?:thanks|thank you|wait|hold on|that'?s (?:wrong|not right)))*$|^that'?s (?:wrong|not right)$/i;
const E2_DROP = new RegExp(`^(?:no[, ]+)?(?:cancel(?: ${E2_IT})?|never ?mind|forget (?:it|that)|scratch that|stop|don'?t(?: (?:save|add)(?: ${E2_IT})?)?|(?:discard|delete|drop) ${E2_IT})$`, "i");
const E2_AGAIN = /^(?:(?:yes|yeah|yep)[, ]+)?(?:(?:look|check|try)(?: (?:it|that))? again|retry)$/i;
const E2_FIX = /^(?:(?:no|wait|actually|sorry)[, ]+)*(?:(?:change|make|set|correct|fix|update) )?(?:the |his |her |their |that )?(first name|last name|name|spelling|(?:phone|cell|mobile)(?: number| phone)?|number|e-?mail(?: address)?)(?:'s| is| to| should be|:)? +(.+)$/i;
const E2_BLANK = /^(?:no|remove|drop|take out|leave out|skip|delete)(?: the| his| her| their)? (number|phone(?: number)?|e-?mail(?: address)?)$/i;
// The next thing he says after "who is it?" may be about something else.
const E2_ELSEWHERE = /^(?:what|when|where|why|how|who|which|is|are|am|do|does|did|can|could|would|should|tell|show|open|start|stop|play|read|check|add|remind|remember|set|switch|turn|give|call|text|log|undo|go|change|make|put|find|search|send|draft|write|help|note|thanks?|hey|hi|hello|ok(?:ay)?|yes|yeah|yep|sure|i|i'm|i'll|we|let|never)(?:'s|'re)?(?: |$)/i;
function e2ContactFix(text, c) {
  let m = E2_BLANK.exec(text);
  if (m) return { [/mail/i.test(m[1]) ? "email" : "phone"]: "" };
  if ((m = E2_FIX.exec(text))) {
    const what = m[1].toLowerCase(), got = e2ContactParts(/mail/.test(what) ? `email ${m[2]}` : m[2]), words = c.name.split(" ");
    if (/mail/.test(what)) return { email: got.email || m[2].trim() };
    if (/name|spelling/.test(what)) { const to = m[2].trim().replace(/^(?:to|is) /i, ""), name = to === to.toLowerCase() ? e2Title(to) : to; return { name: what === "first name" ? [name, ...words.slice(1)].join(" ") : what === "last name" ? [words[0], name].filter(Boolean).join(" ") : name }; }
    return { phone: got.phone || m[2].trim() };
  }
  const bare = text.replace(/^(?:(?:no|wait|actually|sorry|it'?s|it is|that'?s|should be|make it)[, ]+)*/i, ""), got = e2ContactParts(bare), fix = {};
  if (got.phone) fix.phone = got.phone; if (got.email) fix.email = got.email;
  // A bare name is only an answer to "who is it?", or comes along with the number she asked for.
  if (got.name && !c.name && !E2_ELSEWHERE.test(bare) && !E2_NOT_NAME.test(got.name) && got.name.split(" ").length <= (Object.keys(fix).length ? 8 : 4) && !/\?$/.test(text)) fix.name = got.name;
  else if (got.name && got.name.toLowerCase() !== c.name.toLowerCase()) return null;
  return Object.keys(fix).length ? fix : null;
}

// Called by e2Intent before any other command. dry: would this be answered here? Nothing changes.
// Returns {reply}, or {later, hold} when Google has to be asked first.
function e2ContactIntent(text, dry) {
  const c = e2Contact.get(), start = c.step === "ready" && E2_BACK_TO.test(text) ? null : e2ContactStart(text), wait = { reply: "ok", open: true };      // open: he may still be saying the number
  if (start) return dry ? wait : e2ContactBegin(start);
  const double = c.matches.length > 0, asking = c.ask && Date.now() - c.askAt <= E2_ASK_MS;
  // His yes came too late, or he comes back to a card he left: ask again, save nothing yet.
  if (!asking) {
    const back = c.step === "ready" && (E2_BACK_TO.test(text) || (c.ask === "yes" && (E2_YES.test(text) || E2_RIGHT.test(text))));
    if (!back) return null; if (dry) return wait;
    e2ContactShow(); e2ContactAsk("yes"); return { reply: e2ContactOffer(c) };
  }
  if (E2_DROP.test(text)) { if (dry) return wait; e2ContactDrop(); return { reply: "Okay, nothing saved." }; }
  if (c.ask === "yes") {
    if (E2_YES.test(text) || (!double && E2_RIGHT.test(text))) return dry ? wait : { later: () => e2ContactSave(), hold: "Saving.", sure: true };
    if (E2_MAYBE.test(text) || E2_RIGHT.test(text)) { if (dry) return wait; e2ContactAsk("yes"); return { reply: double ? "I need a clear answer. Should I add a second one?" : "I need a clear answer. Does this go in your contacts?" }; }
  }
  if (c.ask === "again" && (E2_AGAIN.test(text) || E2_YES.test(text))) return dry ? wait : { later: () => e2ContactSave(), hold: "Looking again.", sure: true };
  if (E2_NO.test(text)) { if (dry) return wait; e2Contact.set({ step: "edit", ticket: "", matches: [], note: "" }); e2ContactAsk("fix"); return { reply: "Okay, not saved. Tell me what to change." }; }
  const fix = c.ask !== "again" && e2ContactFix(text, c);
  return !fix ? null : dry ? wait : e2ContactBegin({ name: c.name, phone: c.phone, email: c.email, ...fix });
}
const E2_BACK_TO = /^(?:save|add) (?:the|this|that) contact$/i;
function e2ContactOffer(c) {
  const twin = c.matches[0], part = c.complete ? "" : " I could only check some of your contacts for a double.";
  return twin ? `You may already have this person: ${twin.name}, ${e2List(twin.why)}. The new one is ${e2ContactSay(c)}. Should I add a second one?` : `New contact: ${e2ContactSay(c)}.${part} Is that right?`;
}
function e2ContactShow() { e2Live.host?.setView?.("today"); e2Live.open?.("contact"); }
function e2ContactBegin({ vague, name = "", phone = "", email = "" }) {
  e2ContactRun++;
  e2Contact.set({ ...E2_NOBODY, name, phone, email }); e2ContactShow();
  if (vague || !name) { e2ContactAsk("fill"); return { reply: vague ? "I need it from you: the name, and a number or an email. I don’t pull people out of your mail." : phone || email ? "Who is that for?" : "Who is it? Give me the name, and a number or an email." }; }
  if (!phone && !email) { e2ContactAsk("fill"); return { reply: `I have ${name}. What’s the number or email?` }; }
  return { later: () => e2ContactCheck(true), hold: "One moment, checking your contacts." };
}
function e2ContactDrop() { e2ContactRun++; e2Contact.set(E2_NOBODY); e2Live.close?.("contact"); }

/* ---------- Google, by way of the Worker ---------- */
let e2ContactRun = 0;      // an answer to an older card is not shown on a newer one
async function e2ContactCall(body) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 45000);
  try {
    const res = await fetch("/api/contacts", { method: "POST", credentials: "same-origin", redirect: "error", signal: stop.signal, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const got = await res.json();
    return got && typeof got === "object" ? { http: res.status, ...got } : { error: "no_answer" };
  } catch { return { error: "no_answer" }; }
  finally { clearTimeout(timer); }
}
const E2_CONTACT_TROUBLE = {
  not_connected: "Google Contacts isn’t connected yet. Press Connect on the card.", reconnect_required: "Google wants a new sign-in for Contacts. Press Connect on the card.",
  wrong_person: "Google Contacts was connected by someone else’s sign-in.", api_off: "Google has its contacts service, the People API, switched off for Ember.",
  busy: "Google is asking me to slow down. Try again in a minute.", refused: "Google refused it.", not_signed_in: "Sign in to Ember again first.",
  not_configured: "Contacts isn’t set up on Ember’s server.",
};
const e2ContactTrouble = (error) => E2_CONTACT_TROUBLE[error] || "I couldn’t reach Google Contacts.";
const E2_CONTACT_SIGN_IN = ["not_connected", "reconnect_required"];

// Reads only. asked: this came from something he said, so his next words may be the answer.
async function e2ContactCheck(asked) {
  const run = ++e2ContactRun, { name, phone, email } = e2Contact.get();
  e2Contact.set({ step: "checking", ticket: "", matches: [], note: "", field: "", link: "", ask: "" });
  const got = await e2ContactCall({ op: "check", contact: { name, phone, email } });
  if (run !== e2ContactRun) return "That card was changed, so I left it alone. Nothing saved.";
  if (got.error || !got.ticket || !got.contact) {
    const fix = got.error === "fix", note = fix ? got.problem : e2ContactTrouble(got.error);
    e2Contact.set({ step: E2_CONTACT_SIGN_IN.includes(got.error) ? "connect" : "edit", note, field: fix ? got.field : "" });
    if (asked) e2ContactAsk("fill");
    return fix ? note : `I have ${e2ContactSay(e2Contact.get())}. ${note} Nothing is saved.`;
  }
  const c = e2Contact.set({ step: "ready", ...got.contact, ticket: got.ticket, matches: Array.isArray(got.matches) ? got.matches : [], complete: got.complete === true });
  if (asked) e2ContactAsk("yes");
  return e2ContactOffer(c);
}
// Stopped while it was still looking: nothing he said before counts as a yes to it.
function e2ContactHalt() { if (e2Contact.get().step === "checking") { e2ContactRun++; e2Contact.set({ step: "edit" }); } e2ContactHush(); }
// Runs only from his yes (e2ContactIntent) or his tap on the card. Sends the ticket, never the fields.
async function e2ContactSave() {
  const c = e2Contact.get();
  if (!c.ticket || !["ready", "unsure"].includes(c.step)) return "There is no contact waiting to be saved.";
  const run = ++e2ContactRun, voiced = Boolean(c.ask);
  e2Contact.set({ step: "saving", ask: "", note: "" });
  const got = await e2ContactCall({ op: "save", ticket: c.ticket, confirm: true, ...(c.matches.length ? { anyway: true } : {}) });
  const mine = run === e2ContactRun, show = (p) => { if (mine) e2Contact.set(p); }, ask = (a) => { if (mine && voiced) e2ContactAsk(a); };
  const back = got.contact ? e2ContactSay(got.contact) : "";
  const end = (step, note) => { if (!mine) e2Say(note, false); show({ step, note, link: /^https:\/\/contacts\.google\.com\/person\/[A-Za-z0-9]+$/.test(got.link) ? got.link : "", ticket: step === "unsure" ? c.ticket : "" }); return note; };
  if (got.status === "saved") return end("done", `Saved. I read it back from Google: ${back}.`);
  if (got.status === "different") return end("done", `It saved, but Google reads it back as ${back}. Check it in Google Contacts.`);
  if (got.status === "unread") return end("done", "Google took it, but I couldn’t read it back. Look in Google Contacts before you count on it.");
  if (got.error === "expired") { if (!mine) return "That sat too long. Nothing saved."; const again = await e2ContactCheck(voiced); return `That sat too long, so I checked again. ${again}`; }
  const never = ["not_connected", "reconnect_required", "wrong_person", "api_off", "busy", "refused", "not_signed_in", "not_configured"].includes(got.error);
  if (never) {
    show({ step: E2_CONTACT_SIGN_IN.includes(got.error) ? "connect" : "ready", note: `Not saved. ${e2ContactTrouble(got.error)}`, ticket: E2_CONTACT_SIGN_IN.includes(got.error) ? "" : c.ticket });
    if (!E2_CONTACT_SIGN_IN.includes(got.error)) ask("yes");
    return `Not saved. ${e2ContactTrouble(got.error)}`;
  }
  if (["bad_ticket", "not_confirmed", "looks_like_a_double"].includes(got.error)) { show({ step: "edit", ticket: "" }); return end("edit", "Not saved. Check the card and press Save again."); }
  const note = end("unsure", "I got no clear answer, so I can’t say it saved. Press Look again; that can’t add a second one."); ask("again"); return note;
}
// The Save button. What he sees on the card is what he is saying yes to, so with nothing to
// warn about it checks and saves in one tap. A warning stops and waits for another tap.
async function e2ContactTap() {
  const c = e2Contact.get();
  if (["checking", "saving"].includes(c.step)) return;
  if (c.ticket) { await e2ContactSave(); return; }
  await e2ContactCheck(false);
  const now = e2Contact.get();
  if (now.step === "ready" && now.ticket && !now.matches.length && now.complete) await e2ContactSave();
}
function e2ContactType(field, value) { e2ContactRun++; e2Contact.set({ [field]: value, step: "edit", ticket: "", matches: [], note: "", field: "", link: "", ask: "" }); }

/* ---------- connecting it, once ---------- */
const e2ContactLink = (() => {      // "", "checking", "connected", or a trouble code
  let value = ""; const subs = new Set();
  return { get: () => value, sub: (f) => { subs.add(f); return () => subs.delete(f); }, set(v) { value = v; subs.forEach((f) => f()); } };
})();
async function e2ContactStatus() {
  e2ContactLink.set("checking");
  const got = await e2ContactCall({ op: "status" });
  e2ContactLink.set(got.state || got.error || "no_answer");
  return got.state;
}
let e2ContactAway = false;
async function e2ContactConnect() {
  // Opened inside the tap so a popup blocker allows it.
  const tab = window.open("", "_blank"); if (tab) tab.opener = null;
  try {
    const res = await fetch("/api/connectors/reconnect", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider: "contacts" }) });
    const url = res.ok ? new URL((await res.json()).url) : null;
    if (!url || url.protocol !== "https:" || url.pathname !== "/oauth/start") throw 0;
    e2ContactAway = true;
    if (tab) tab.location.href = url.href; else window.location.assign(url.href);
  } catch { tab?.close(); e2Say("Could not start the Google sign-in. Try again in a minute.", false); }
}
// Back from Google's page: see whether it worked, and pick the card up where it was.
async function e2ContactReturn() {
  if (!e2ContactAway) return;
  e2ContactAway = false;
  const state = await e2ContactStatus(), c = e2Contact.get();
  if (state === "connected" && c.step === "connect") { if (c.name && (c.phone || c.email)) await e2ContactCheck(false); else e2Contact.set({ step: "edit", note: "" }); }
}
