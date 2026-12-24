// A stand-in Google that really keeps what it is given, and Ember's own server in front of it:
// Pages gateway, Worker and the durable owner, all the real code. Nothing here is a real person.
import assert from "node:assert/strict";
import worker, { EmberTokenCoordinator } from "../proxy/cloudflare-worker.js";
import { onRequest } from "../functions/api/[[path]].js";
import { CONTACTS_SCOPE } from "../proxy/contacts.mjs";

export const ORIGIN = "https://ember.baxstarfishing.com", OWNER = "owner@example.com";
export const PAT = { name: "Pat Example", phone: "218-555-0142", email: "Pat@Example.com" };
export const person = (name, phone, email) => ({ names: [{ displayName: name }], ...(phone ? { phoneNumbers: [{ value: phone }] } : {}), ...(email ? { emailAddresses: [{ value: email }] } : {}) });

export function google(people = []) {
  const g = { people: people.map((p, i) => ({ resourceName: `people/c${i + 1}`, ...p })), creates: 0, lists: 0, tokens: [], calls: [], onCreate: null, onList: null, onGet: null, lag: false, valid: "fixture-contacts-access" };
  g.fetch = async (url, init = {}) => {
    url = new URL(url); g.calls.push(`${init.method || "GET"} ${url.pathname}`);
    if (url.hostname === "oauth2.googleapis.com") {
      const form = new URLSearchParams(init.body); g.tokens.push(form.get("refresh_token") || form.get("code"));
      return Response.json(form.get("grant_type") === "authorization_code"
        ? { access_token: g.valid, refresh_token: "fixture-contacts-refresh", expires_in: 3600, scope: g.scope ?? CONTACTS_SCOPE }
        : { access_token: (g.valid = `fixture-renewed-${g.tokens.length}`), expires_in: 3600 });
    }
    assert.equal(url.hostname, "people.googleapis.com");
    if (new Headers(init.headers).get("authorization") !== `Bearer ${g.valid}`) return Response.json({ error: { code: 401 } }, { status: 401 });
    if (url.pathname === "/v1/people:createContact") {
      g.creates++;
      const save = () => { const body = JSON.parse(init.body), n = body.names[0]; const made = { resourceName: `people/c9${g.people.length}`, ...body, names: [{ ...n, displayName: [n.givenName, n.familyName].filter(Boolean).join(" ") }] }; g.people.unshift(made); return made; };
      if (g.onCreate) return g.onCreate(save, init);
      return Response.json(save());
    }
    if (url.pathname === "/v1/people/me/connections") {
      g.lists++;
      if (g.onList) { const r = g.onList(url); if (r) return r; }
      const size = Number(url.searchParams.get("pageSize")), from = Number(url.searchParams.get("pageToken") || 0), all = g.lag ? g.people.filter((p) => !p.clientData) : g.people;
      return Response.json({ connections: all.slice(from, from + size), ...(from + size < all.length ? { nextPageToken: String(from + size) } : {}) });
    }
    if (g.onGet) { const r = g.onGet(); if (r) return r; }
    const hit = g.people.find((p) => `/v1/${p.resourceName}` === url.pathname);
    return hit ? Response.json(hit) : Response.json({ error: { code: 404 } }, { status: 404 });
  };
  return g;
}

export function ember(g, { connected = true } = {}) {
  const stores = new Map(), objects = new Map(), logs = []; let clock = 1_800_000_000_000, failPut = 0;
  const env = { ALLOWED_ORIGINS: ORIGIN, OAUTH_STATE_SECRET: "fixture-state-secret", OAUTH_REDIRECT_URI: "https://worker.example/oauth/callback", GOOGLE_CLIENT_ID: "fixture-client", GOOGLE_CLIENT_SECRET: "fixture-client-secret", TOKEN_COORDINATOR_REQUIRED: "true", ANTHROPIC_API_KEY: "fixture-key" };
  env.EMBER_TOKEN_COORDINATOR = { idFromName: (key) => key, get: (key) => {
    if (!objects.has(key)) {
      const kv = stores.get(key) || new Map(); stores.set(key, kv);
      let tail = Promise.resolve();
      objects.set(key, new EmberTokenCoordinator({ id: key, storage: {
        get: async (k) => structuredClone(kv.get(k)),
        put: async (k, v) => { if (failPut && typeof k === "string" && k === "contacts" && !--failPut) throw new Error("fixture write failed"); for (const [a, b] of typeof k === "string" ? [[k, v]] : Object.entries(k)) kv.set(a, structuredClone(b)); },
        setAlarm: async () => {},
      }, blockConcurrencyWhile: (fn) => { const next = tail.then(fn); tail = next.catch(() => {}); return next; } }, env, { fetch: g.fetch, now: () => clock, log: (l) => logs.push(l), wait: async () => {} }));
    }
    const o = objects.get(key); return { fetch: (u, i) => o.fetch(u instanceof Request ? u : new Request(u, i)) };
  } };
  const deps = { fetch: g.fetch, now: () => clock };
  const gate = (request) => onRequest({ request, env: { EMBER_API: { fetch: (r) => worker.fetch(r, env, {}, deps) } } });
  const post = async (path, body, { as = OWNER, origin = ORIGIN } = {}) => {
    const request = new Request(ORIGIN + path, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json", ...(as ? { "cf-access-authenticated-user-email": as } : {}) }, body: JSON.stringify(body) });
    const res = await gate(request);
    return { http: res.status, ...(await res.json()) };
  };
  const contacts = (body, opts) => post("/api/contacts", body, opts);
  const connect = async (opts) => {
    const { url } = await post("/api/connectors/reconnect", { provider: "contacts" }, opts);
    const start = await worker.fetch(new Request(url), env, {}, deps), to = new URL(start.headers.get("Location"));
    const cookie = start.headers.get("Set-Cookie").split(";")[0];
    const done = await worker.fetch(new Request(`${env.OAUTH_REDIRECT_URI}?code=fixture-code&state=${to.searchParams.get("state")}`, { headers: { Cookie: cookie } }), env, {}, deps);
    return { asked: to, status: done.status, page: await done.text() };
  };
  const e = { gate, open: (request) => worker.fetch(request, env, {}, deps), env, stores, logs, post, contacts, connect, deps, restart: () => objects.clear(), advance: (ms) => { clock += ms; }, failPutAt: (n) => { failPut = n; },
    check: (contact, opts) => contacts({ op: "check", contact }, opts), save: (ticket, more, opts) => contacts({ op: "save", ticket, confirm: true, ...more }, opts) };
  return connected ? connect().then(() => e) : e;
}
