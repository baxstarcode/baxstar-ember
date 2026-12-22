// Board sync route: revision check, owner key, limits and the not-configured answer.
// Driven through the real Worker entry with a fake KV. Run: npm run test:board
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker from "./cloudflare-worker.js";
import { BOARD_MAX_BYTES } from "./board.mjs";

const ORIGIN = "https://ember.baxstarfishing.com";
const EMAIL = "Person@Example.com";

function fakeKv(overrides = {}) {
  const store = new Map();
  return { store, get: async (key) => store.get(key) ?? null, put: async (key, value) => { store.set(key, value); }, ...overrides };
}
const env = (kv) => ({ ALLOWED_ORIGINS: ORIGIN, ...(kv ? { EMBER_BOARD: kv } : {}) });
const noFetch = async () => { throw new Error("the board must never call a provider"); };
async function call(body, { kv, email = EMAIL, jwt, method = "POST", origin = ORIGIN, host = ORIGIN } = {}) {
  const headers = { Origin: origin, "Content-Type": "application/json" };
  if (email) headers["cf-access-authenticated-user-email"] = email;
  if (jwt) headers["cf-access-jwt-assertion"] = jwt;
  const res = await worker.fetch(new Request(`${host}/api/board`, { method, headers, ...(method === "POST" ? { body: typeof body === "string" ? body : JSON.stringify(body) } : {}) }), env(kv), {}, { fetch: noFetch });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = null; }
  return { status: res.status, data, headers: res.headers };
}

test("without the KV binding the page is told plainly", async () => {
  for (const op of ["get", "put"]) {
    const res = await call({ op, rev: 0, board: {} });
    assert.equal(res.status, 503);
    assert.deepEqual(res.data, { error: "not_configured" });
  }
});

test("an empty board reads as revision 0", async () => {
  const res = await call({ op: "get" }, { kv: fakeKv() });
  assert.equal(res.status, 200);
  assert.deepEqual(res.data, { rev: 0, board: null, at: null });
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("access-control-allow-origin"), ORIGIN);
});

test("put then get round-trips and moves the revision", async () => {
  const kv = fakeKv();
  const first = await call({ op: "put", rev: 0, board: { steps: [{ id: "a", text: "Check the auger" }] } }, { kv });
  assert.equal(first.status, 200);
  assert.equal(first.data.rev, 1);
  assert.match(first.data.at, /^\d{4}-\d\d-\d\dT/);
  assert.equal("board" in first.data, false);
  const read = await call({ op: "get" }, { kv });
  assert.deepEqual(read.data, { rev: 1, at: first.data.at, board: { steps: [{ id: "a", text: "Check the auger" }] } });
  const second = await call({ op: "put", rev: 1, board: { steps: [] } }, { kv });
  assert.equal(second.data.rev, 2);
});

test("a stale revision is refused and returns what is stored", async () => {
  const kv = fakeKv();
  await call({ op: "put", rev: 0, board: { from: "phone" } }, { kv });
  const stale = await call({ op: "put", rev: 0, board: { from: "mac" } }, { kv });
  assert.equal(stale.status, 409);
  assert.equal(stale.data.rev, 1);
  assert.deepEqual(stale.data.board, { from: "phone" });
  assert.deepEqual((await call({ op: "get" }, { kv })).data.board, { from: "phone" });
});

test("each signed-in person has a separate board, keyed by a hash of the address", async () => {
  const kv = fakeKv();
  await call({ op: "put", rev: 0, board: { who: "signed in" } }, { kv, email: EMAIL });
  await call({ op: "put", rev: 0, board: { who: "someone else" } }, { kv, email: "other@example.com" });
  const hash = createHash("sha256").update(EMAIL.toLowerCase()).digest("hex");
  assert.equal(kv.store.size, 2); assert.ok(kv.store.has("board:" + hash));
  assert.equal([...kv.store.entries()].flat().some((v) => v.toLowerCase().includes("example.com")), false);
  assert.deepEqual((await call({ op: "get" }, { kv, email: EMAIL.toLowerCase() })).data.board, { who: "signed in" });
});

test("nobody signed in means nobody's board", async () => {
  const kv = fakeKv();
  for (const op of [{ op: "get" }, { op: "put", rev: 0, board: { a: 1 } }]) assert.equal((await call(op, { kv, email: null })).status, 401);
  assert.equal(kv.store.size, 0);
  const jwt = ["x", Buffer.from(JSON.stringify({ email: EMAIL })).toString("base64url"), "y"].join(".");
  assert.equal((await call({ op: "put", rev: 0, board: { from: "token" } }, { kv, email: null, jwt })).status, 200);
  assert.deepEqual((await call({ op: "get" }, { kv })).data.board, { from: "token" }, "either Access header names the same person");
  assert.equal((await call({ op: "get" }, { kv, email: null, jwt: "junk" })).status, 401);
});

test("malformed requests are refused before storage is touched", async () => {
  let touched = 0;
  const kv = fakeKv({ get: async () => { touched++; return null; }, put: async () => { touched++; } });
  const bad = [{}, { op: "delete" }, { op: "put", board: {} }, { op: "put", rev: -1, board: {} }, { op: "put", rev: 1.5, board: {} },
    { op: "put", rev: "0", board: {} }, { op: "put", rev: 0 }, { op: "put", rev: 0, board: [] }, { op: "put", rev: 0, board: null }, { op: "put", rev: 0, board: "x" }];
  for (const body of bad) assert.equal((await call(body, { kv })).status, 400, JSON.stringify(body));
  assert.equal((await call("{nope", { kv })).status, 400);
  assert.equal(touched, 0);
});

test("256 KB is the limit, measured in bytes", async () => {
  const kv = fakeKv();
  const shell = JSON.stringify({ t: "" }).length;
  assert.equal((await call({ op: "put", rev: 0, board: { t: "x".repeat(BOARD_MAX_BYTES - shell) } }, { kv })).status, 200);
  assert.equal((await call({ op: "put", rev: 1, board: { t: "x".repeat(BOARD_MAX_BYTES - shell + 1) } }, { kv })).status, 413);
  assert.equal((await call({ op: "put", rev: 1, board: { t: "é".repeat(BOARD_MAX_BYTES / 2) } }, { kv })).status, 413);
});

test("unreadable stored data is treated as empty, not as a crash", async () => {
  for (const raw of ["{broken", "[]", '{"rev":0,"board":{}}', '{"rev":2,"board":[]}']) {
    const kv = fakeKv(); kv.store.set("board:" + createHash("sha256").update(EMAIL.toLowerCase()).digest("hex"), raw);
    assert.deepEqual((await call({ op: "get" }, { kv })).data, { rev: 0, board: null, at: null });
  }
});

test("a storage failure is an honest 502 with no detail", async () => {
  const kv = fakeKv({ get: async () => { throw new Error("internal detail"); } });
  const res = await call({ op: "get" }, { kv });
  assert.equal(res.status, 502);
  assert.equal(JSON.stringify(res.data).includes("internal detail"), false);
});

test("the route keeps the Worker's own gates", async () => {
  const kv = fakeKv();
  assert.equal((await call({ op: "get" }, { kv, origin: "https://evil.example" })).status, 403);
  assert.equal((await call({ op: "get" }, { kv, host: "https://ember-claude-proxy.example.workers.dev" })).status, 404);
  assert.equal((await call(null, { kv, method: "GET" })).status, 405);
});
