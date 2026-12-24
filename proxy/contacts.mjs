// ADD ONE CONTACT. The only thing Ember can change outside itself, and the only route
// that can do it. Nothing here is a tool: no model, connector, page or message can reach
// it. Brady's own words open the card, and his own yes saves it.
//
// POST /api/contacts
//   {op:"status"}                        -> {state}   is Google Contacts connected
//   {op:"check", contact:{name,phone,email}}
//        -> {ticket, contact, matches, complete}      reads only; the ticket holds these exact fields
//   {op:"save", ticket, confirm:true, anyway?:true}
//        -> {status:"saved", contact, link}           created AND read back from Google
//           {status:"unread", link}                   Google took it, the read-back failed
//           {status:"unclear"}                        no answer from Google; looked, not found
//
// The save takes no contact fields, only the signed ticket, so what is written is what was
// shown. A ticket that found a likely double needs anyway:true as well.
//
// NO SECOND CONTACT ON A RETRY. Each ticket has one id. The durable owner of the Google
// grant writes "sending" under that id before it calls Google and never sends the same id
// twice: a repeat gets the finished result, or a search for the contact by the id it carries.
import { boardKey } from "./board.mjs";

export const CONTACTS_BODY_BYTES = 8 * 1024;
export const CONTACTS_SCOPE = "https://www.googleapis.com/auth/contacts";
const PEOPLE = "https://people.googleapis.com/v1/";
const TICKET_MS = 10 * 60 * 1000;
const LEDGER_MS = 7 * 24 * 60 * 60 * 1000, LEDGER_MAX = 200;
const JUST_SAVED_MS = 60 * 60 * 1000;
const PAGE = 1000, PAGES_MAX = 10;
const READ_MS = 8000, CREATE_MS = 12000;
const MARK = "ember-save";
const READ_FIELDS = "names,phoneNumbers,emailAddresses", MINE = "sources=READ_SOURCE_TYPE_CONTACT";
const isRecord = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/* ---------- the three fields ---------- */
const clean = (v) => String(v ?? "").normalize("NFC").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim();
export const digitsOf = (v) => String(v ?? "").replace(/\D/g, "");
// US numbers with and without the 1 are the same number.
const phoneKey = (v) => { const d = digitsOf(v); return d.length === 11 && d[0] === "1" ? d.slice(1) : d; };
const nameKey = (v) => clean(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[’'`.]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

// Returns {contact} or {problem, field}. The words are for the card.
export function readContact(raw) {
  if (!isRecord(raw) || Object.keys(raw).some((k) => !["name", "phone", "email"].includes(k)) ||
      Object.values(raw).some((v) => v !== undefined && v !== null && typeof v !== "string")) return { problem: "Send a name, a number and an email.", field: "name" };
  const name = clean(raw.name), phoneRaw = clean(raw.phone), email = clean(raw.email).toLowerCase();
  if (!name || !/\p{L}|\p{N}/u.test(name)) return { problem: "Who is it? A name is needed.", field: "name" };
  if (name.length > 120) return { problem: "That name is too long.", field: "name" };
  let phone = "";
  if (phoneRaw) {
    const d = digitsOf(phoneRaw), plus = phoneRaw.startsWith("+");
    if (!/^\+?[\d\s().-]+$/.test(phoneRaw)) return { problem: "That phone number has something in it that isn’t a digit.", field: "phone" };
    if (plus && !(d[0] === "1")) { if (d.length < 8 || d.length > 15) return { problem: "That phone number doesn’t look complete.", field: "phone" }; phone = "+" + d; }
    else {
      const us = phoneKey(d);
      if (us.length === 7) return { problem: "That number has no area code.", field: "phone" };
      if (us.length !== 10) return { problem: `That number has ${d.length} digits. A US number has 10.`, field: "phone" };
      phone = `(${us.slice(0, 3)}) ${us.slice(3, 6)}-${us.slice(6)}`;
    }
  }
  if (email && (email.length > 254 || !/^[^\s@<>()[\],;:"\\]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email))) return { problem: "That email doesn’t look right.", field: "email" };
  if (!phone && !email) return { problem: "Add a number or an email.", field: "phone" };
  return { contact: { name, phone, email } };
}
// Google keeps a first and a last name. "Van Der Berg" stays together.
function nameParts(name) {
  const w = name.split(" "); if (w.length === 1) return { givenName: name };
  let at = w.length - 1;
  if (/^(?:jr|sr|ii|iii|iv)\.?$/i.test(w[at]) && at > 1) at--;
  while (at > 1 && /^(?:van|von|de|del|della|der|den|di|da|la|le|st\.?|ter|ten)$/i.test(w[at - 1])) at--;
  return { givenName: w.slice(0, at).join(" "), familyName: w.slice(at).join(" ") };
}

/* ---------- is this person already there ---------- */
function near(a, b) { // one letter off: Olson, Olsen
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}
function sameName(a, b) {
  const x = nameKey(a), y = nameKey(b);
  if (!x || !y) return "";
  if (x === y || x.split(" ").sort().join(" ") === y.split(" ").sort().join(" ")) return "same name";
  const p = x.split(" "), q = y.split(" ");
  if (p.length < 2 || q.length < 2) return "";
  const [f, g, l, m] = [p[0], q[0], p.at(-1), q.at(-1)], short = Math.min(f.length, g.length);
  // Dan and Daniel Olson, Dan Olson and Dan Olsen, Dan and Dan J. Olson.
  if (l === m && (f === g || (short >= 3 && (f.startsWith(g) || g.startsWith(f))))) return "similar name";
  return (f === g && near(l, m)) || (l === m && near(f, g)) ? "similar name" : "";
}
const plain = (p) => ({
  name: clean(p.names?.[0]?.displayName || [p.names?.[0]?.givenName, p.names?.[0]?.familyName].filter(Boolean).join(" ")),
  phones: (p.phoneNumbers || []).flatMap((x) => [x?.value, x?.canonicalForm]).filter((v) => typeof v === "string" && v),
  emails: (p.emailAddresses || []).map((x) => x?.value).filter((v) => typeof v === "string" && v),
});
export function matchContact(want, people) {
  const phone = phoneKey(want.phone), email = want.email.toLowerCase(), found = [];
  for (const person of people) {
    if (!isRecord(person)) continue;
    const has = plain(person), why = [];
    // An old local number saved without its area code still counts.
    if (phone && has.phones.some((v) => { const k = phoneKey(v); return k === phone || (k.length === 7 && phone.length === 10 && phone.endsWith(k)); })) why.push("same number");
    if (email && has.emails.some((v) => v.trim().toLowerCase() === email)) why.push("same email");
    const name = sameName(want.name, has.name); if (name) why.push(name);
    if (why.length) found.push({ name: has.name.slice(0, 120) || "No name", phone: (has.phones[0] || "").slice(0, 40), email: (has.emails[0] || "").slice(0, 254), why, w: (why.includes("same number") ? 4 : 0) + (why.includes("same email") ? 4 : 0) + (name === "same name" ? 2 : name ? 1 : 0) });
  }
  return found.sort((a, b) => b.w - a.w).slice(0, 4).map(({ w, ...rest }) => rest);
}
function sameContact(want, person) {
  const has = plain(person), n = person.names?.[0] || {};
  const names = [has.name, [n.givenName, n.middleName, n.familyName].filter(Boolean).join(" "), n.unstructuredName].filter(Boolean).map(nameKey);
  return names.includes(nameKey(want.name)) && (!want.phone || has.phones.some((v) => phoneKey(v) === phoneKey(want.phone))) &&
    (!want.email || has.emails.some((v) => v.trim().toLowerCase() === want.email));
}

/* ---------- the desk: runs inside the durable owner of the contacts grant ---------- */
// `token(renew)` returns {token} or {reason}. One save at a time, as Google asks.
export class ContactDesk {
  constructor({ storage, token, fetchImpl, now, log, wait }) {
    Object.assign(this, { storage, token, fetchImpl, now, log, wait: wait || ((ms) => new Promise((r) => setTimeout(r, ms))) });
    this.tail = Promise.resolve();
  }
  record(outcome, extra = {}) { try { this.log(JSON.stringify({ ember: "contacts", outcome, ...extra })); } catch {} }
  async ledger() {
    const saved = await this.storage.get("contacts"), saves = isRecord(saved?.saves) ? saved.saves : {}, old = this.now() - LEDGER_MS;
    const kept = Object.entries(saves).filter(([, e]) => isRecord(e) && e.at > old).sort((a, b) => a[1].at - b[1].at).slice(-LEDGER_MAX);
    return { v: 1, by: typeof saved?.by === "string" ? saved.by : "", saves: Object.fromEntries(kept) };
  }
  // The person who connected this Google account. Nobody else signed in to Ember may use it.
  async mine(by) { return Boolean(by) && (await this.ledger()).by === by; }

  async mark(id, entry) {
    const book = await this.ledger();
    if (entry) book.saves[id] = entry; else delete book.saves[id];
    await this.storage.put("contacts", book);
  }

  // One call to Google. `sent:false` means Google certainly did not act on it.
  async google(path, { method = "GET", body, ms = READ_MS } = {}) {
    for (let again = false; ; again = true) {
      const auth = await this.token(again);
      if (!auth.token) return { ok: false, sent: false, reason: auth.reason };
      let res, data;
      try {
        res = await this.fetchImpl(PEOPLE + path, { method, redirect: "manual", signal: AbortSignal.timeout(ms),
          headers: { Authorization: `Bearer ${auth.token}`, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
        data = await res.json().catch(() => undefined);
      } catch { return { ok: false, sent: true, reason: "no_answer" }; }
      if (res.ok && isRecord(data)) return { ok: true, data };
      // 401 is refused before anything happens, so one try with a fresh token is safe.
      if (res.status === 401 && !again) continue;
      const why = JSON.stringify(data?.error?.details || "") + String(data?.error?.message || "");
      const refused = res.status >= 400 && res.status < 500 && res.status !== 408;
      return { ok: false, sent: !refused, status: res.status, reason: !refused ? "no_answer" : res.status === 401 ? "reconnect_required"
        : res.status === 403 ? (/SERVICE_DISABLED|has not been used|is disabled/i.test(why) ? "api_off" : /SCOPE|insufficient/i.test(why) ? "reconnect_required" : "refused")
        : res.status === 429 ? "busy" : res.status === 404 ? "not_found" : "refused" };
    }
  }

  async check(contact) {
    const people = []; let pageToken = "", complete = true;
    for (let page = 0; ; page++) {
      if (page === PAGES_MAX) { complete = false; break; }
      const q = new URLSearchParams({ personFields: READ_FIELDS, pageSize: String(PAGE), sources: "READ_SOURCE_TYPE_CONTACT", sortOrder: "LAST_MODIFIED_DESCENDING",
        fields: "nextPageToken,connections(names(displayName,givenName,familyName),phoneNumbers(value,canonicalForm),emailAddresses(value))", ...(pageToken ? { pageToken } : {}) });
      const got = await this.google(`people/me/connections?${q}`);
      if (!got.ok) { if (!page) return { error: got.reason }; complete = false; break; }
      if (Array.isArray(got.data.connections)) people.push(...got.data.connections);
      pageToken = typeof got.data.nextPageToken === "string" ? got.data.nextPageToken : "";
      if (!pageToken) break;
    }
    const matches = matchContact(contact, people);
    // Google's list can trail a save by a few minutes. This desk remembers its own.
    if (!matches.length) {
      const keys = await this.keys(contact), since = this.now() - JUST_SAVED_MS;
      const twin = Object.values((await this.ledger()).saves).find((e) => e.at > since && Array.isArray(e.keys) && e.keys.some((k) => keys.includes(k)));
      if (twin) matches.push({ name: contact.name, phone: "", email: "", why: [twin.phase === "saved" ? "saved from Ember in the last hour" : "Ember tried to save this in the last hour"] });
    }
    return { matches, complete, looked: people.length };
  }
  async keys({ phone, email }) {
    const hash = async (t) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))).slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
    return Promise.all([phone && "p" + phoneKey(phone), email && "e" + email].filter(Boolean).map(hash));
  }

  save(order) { const run = this.tail.then(() => this.saveOne(order)); this.tail = run.catch(() => {}); return run; }
  async saveOne({ id, contact, expired }) {
    const entry = (await this.ledger()).saves[id];
    if (entry?.phase === "saved") return this.readBack(entry.resource, contact);
    if (entry) return this.find(id, contact, entry);
    if (expired) return { error: "expired" };
    const base = { at: this.now(), keys: await this.keys(contact) };
    // Written down BEFORE Google is asked. If this write fails, nothing is sent.
    await this.mark(id, { ...base, phase: "sending" });
    const got = await this.google(`people:createContact?personFields=${READ_FIELDS}&${MINE}`, { method: "POST", ms: CREATE_MS, body: {
      names: [nameParts(contact.name)],
      ...(contact.phone ? { phoneNumbers: [{ value: contact.phone }] } : {}),
      ...(contact.email ? { emailAddresses: [{ value: contact.email }] } : {}),
      clientData: [{ key: MARK, value: id }],
    } });
    const resource = got.ok && /^people\/[A-Za-z0-9]{1,64}$/.test(got.data.resourceName || "") ? got.data.resourceName : "";
    if (resource) {
      // If only this note fails, the id stays "sending" and a repeat looks it up instead.
      try { await this.mark(id, { ...base, phase: "saved", resource }); } catch {}
      return this.readBack(resource, contact);
    }
    if (!got.ok && !got.sent) {
      // Google said no, so nothing exists and the same ticket may be tried again.
      await this.mark(id, null);
      this.record("refused", { reason: got.reason, status: got.status });
      return { error: got.reason };
    }
    await this.wait(1500);
    return this.find(id, contact, base);
  }
  // Sent, but no answer: look for the contact that carries this id. Never send it again.
  async find(id, contact, entry) {
    const q = new URLSearchParams({ personFields: "clientData,metadata", pageSize: "200", sources: "READ_SOURCE_TYPE_CONTACT", sortOrder: "LAST_MODIFIED_DESCENDING", fields: "connections(resourceName,clientData(key,value))" });
    const got = await this.google(`people/me/connections?${q}`);
    const hit = got.ok && (got.data.connections || []).find((p) => (p?.clientData || []).some((d) => d?.key === MARK && d.value === id));
    if (!hit || !/^people\/[A-Za-z0-9]{1,64}$/.test(hit.resourceName || "")) { this.record("unclear", { reason: got.reason }); return { status: "unclear" }; }
    try { await this.mark(id, { ...entry, phase: "saved", resource: hit.resourceName }); } catch {}
    return this.readBack(hit.resourceName, contact);
  }
  async readBack(resource, contact) {
    const link = `https://contacts.google.com/person/${resource.slice("people/".length)}`;
    let got;
    for (let i = 0; i < 2; i++) {
      if (i) await this.wait(800);
      got = await this.google(`${resource}?personFields=${READ_FIELDS}&${MINE}`);
      if (got.ok) break;
    }
    if (!got.ok) { this.record("unread", { reason: got.reason }); return { status: "unread", link }; }
    const has = plain(got.data), same = sameContact(contact, got.data);
    this.record(same ? "saved" : "saved-different");
    const phone = has.phones.find((v) => phoneKey(v) === phoneKey(contact.phone)) || has.phones[0] || "", email = has.emails[0] || "";
    return { status: same ? "saved" : "different", link, contact: { name: has.name, phone, email } };
  }
}

/* ---------- the route ---------- */
const CODES = new Set(["not_connected", "reconnect_required", "temporarily_unavailable", "api_off", "busy", "refused", "no_answer", "not_found", "wrong_person", "expired"]);
export const contactError = (reason) => (reason === "no_grant" ? "not_connected" : CODES.has(reason) ? reason : "temporarily_unavailable");

// `desk(path, body)` calls the durable owner; `seal`/`open` sign and check a ticket.
export async function handleContacts(request, body, { reply, desk, seal, open, now }) {
  const by = await boardKey(request);
  if (!by) return reply({ error: "not_signed_in" }, 401);
  if (!desk) return reply({ error: "not_configured" }, 503);
  const only = (...keys) => Object.keys(body).every((k) => keys.includes(k));
  if (body.op === "status" && only("op")) {
    const got = await desk("/contacts/status", { by });
    return reply({ state: got.error ? contactError(got.error) : "connected" });
  }
  if (body.op === "check" && only("op", "contact")) {
    const { contact, problem, field } = readContact(body.contact);
    if (problem) return reply({ error: "fix", problem, field }, 422);
    const got = await desk("/contacts/check", { by, contact });
    if (got.error || !Array.isArray(got.matches)) return reply({ error: contactError(got.error), contact }, 409);
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    const ticket = await seal({ k: "contact-save", id, u: by, c: contact, d: got.matches.length > 0, exp: now + TICKET_MS });
    return reply({ ticket, contact, matches: got.matches, complete: got.complete === true });
  }
  if (body.op === "save" && only("op", "ticket", "confirm", "anyway")) {
    if (body.confirm !== true) return reply({ error: "not_confirmed" }, 400);
    const t = await open(body.ticket);
    if (!t || t.k !== "contact-save" || t.u !== by || typeof t.id !== "string" || !Number.isFinite(t.exp)) return reply({ error: "bad_ticket" }, 400);
    if (t.d && body.anyway !== true) return reply({ error: "looks_like_a_double" }, 409);
    const got = await desk("/contacts/save", { by, id: t.id, contact: t.c, expired: t.exp <= now });
    return got.error ? reply({ error: contactError(got.error) }, 409) : reply(got);
  }
  return reply({ error: "op must be status, check or save." }, 400);
}
