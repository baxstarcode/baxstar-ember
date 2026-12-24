// The contacts owner in workerd itself, with its real SQLite storage and two caller Workers:
// one yes sent six times at once, then again after a full restart, is one contact.
// Google is a stand-in; nothing here is real.   node --test proxy/contacts-runtime.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Miniflare, Log, LogLevel } from "miniflare";
import { ORIGIN, OWNER, google } from "../.devtest/contacts-harness.mjs";

// workerd does not follow imports outside the entry's folder on its own, so each module is named.
const file = (name) => fileURLToPath(new URL(name, import.meta.url));
const bindings = { TOKEN_COORDINATOR_REQUIRED: "true", ALLOWED_ORIGINS: ORIGIN, ANTHROPIC_API_KEY: "fixture-key", OAUTH_STATE_SECRET: "fixture-state", OAUTH_REDIRECT_URI: "https://worker.example/oauth/callback", GOOGLE_CLIENT_ID: "fixture-client", GOOGLE_CLIENT_SECRET: "fixture-secret" };
const start = (persist, g) => new Miniflare({ log: new Log(LogLevel.ERROR), durableObjectsPersist: persist, workers: [
  { name: "entry", modules: true, compatibilityDate: "2026-07-30", serviceBindings: { A: "edge-a", B: "edge-b" }, script: "export default { fetch: (r, env) => (r.headers.get('X-Edge') === 'b' ? env.B : env.A).fetch(r) };" },
  ...["owner", "edge-a", "edge-b"].map((name) => ({ name, modules: true, scriptPath: file("./cloudflare-worker.js"), compatibilityDate: "2026-07-30", bindings,
    outboundService: async (r) => g.fetch(r.url, { method: r.method, headers: r.headers, body: r.method === "GET" ? undefined : await r.text() }),
    durableObjects: { EMBER_TOKEN_COORDINATOR: { className: "EmberTokenCoordinator", scriptName: "owner", useSQLite: true } } })),
] });

test("workerd: six copies of one yes and a restart make one contact", { timeout: 60_000 }, async () => {
  const persist = await mkdtemp(join(tmpdir(), "ember-contacts-")), g = google(); let mf = start(persist, g);
  const post = async (path, body, edge = "a") => (await mf.dispatchFetch(ORIGIN + path, { method: "POST", headers: { Origin: ORIGIN, "Content-Type": "application/json", "cf-access-authenticated-user-email": OWNER, "X-Edge": edge }, body: JSON.stringify(body) })).json();
  try {
    const { url } = await post("/api/connectors/reconnect", { provider: "contacts" });
    const go = await mf.dispatchFetch(url, { redirect: "manual" }), state = new URL(go.headers.get("Location")).searchParams.get("state");
    const done = await mf.dispatchFetch(`${bindings.OAUTH_REDIRECT_URI}?code=fixture-code&state=${encodeURIComponent(state)}`, { headers: { Cookie: go.headers.get("Set-Cookie").split(";")[0] } });
    assert.match(await done.text(), /Google Contacts connected/);
    const { ticket } = await post("/api/contacts", { op: "check", contact: { name: "Pat Example", phone: "218-555-0142", email: "" } });
    assert.ok(ticket);
    const all = await Promise.all([0, 1, 2, 3, 4, 5].map((i) => post("/api/contacts", { op: "save", ticket, confirm: true }, i % 2 ? "b" : "a")));
    assert.deepEqual(all.map((x) => x.status), Array(6).fill("saved")); assert.equal(g.creates, 1);
    await mf.dispose(); mf = start(persist, g);
    assert.equal((await post("/api/contacts", { op: "save", ticket, confirm: true })).status, "saved"); assert.equal(g.creates, 1); assert.equal(g.people.length, 1);
  } finally { await mf.dispose(); await rm(persist, { recursive: true, force: true }); }
});
