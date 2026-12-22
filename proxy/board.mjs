// BOARD SYNC (Ember 2.0). One small JSON document per signed-in person: the steps,
// wins, rhythms and notes Ember 2.0 keeps on the device, so a phone and a Mac can
// show the same board. This module stores and returns it whole. It never reads what
// is inside, never logs it, and never sends it to a model or a connector.
//
// POST /api/board
//   {op:"get"}              -> 200 {rev, board, at}       (rev 0, board null when empty)
//   {op:"put", rev, board}  -> 200 {rev, at}              rev = the revision being replaced
//                           -> 409 {rev, board, at}       someone else saved first; merge, then put again
// Without a signed-in person: 401 {error:"not_signed_in"}.
// Without the EMBER_BOARD KV binding: 503 {error:"not_configured"} and the page keeps
// working from its own device storage.
//
// Who is asking comes from Cloudflare Access, which sets the email header on requests
// it has let through. The address itself is never stored: the KV key is its SHA-256.
// Workers KV has no compare-and-set and can take up to a minute to show a write in
// another location, so two devices saving in the same moment can still both be
// accepted. For one person moving between devices the revision check is enough; the
// page keeps its own copy and merges on 409.
export const BOARD_MAX_BYTES = 256 * 1024;
export const BOARD_BODY_BYTES = BOARD_MAX_BYTES + 1024;

const bytes = (text) => new TextEncoder().encode(text).byteLength;
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

// Access sets both headers. The token's own email is read only when the plain header is
// missing; it is not verified here, because Access already did that before letting it in.
function signedInAs(request) {
  const plain = (request.headers.get("cf-access-authenticated-user-email") || "").trim().toLowerCase();
  if (plain) return plain;
  try {
    const part = (request.headers.get("cf-access-jwt-assertion") || "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const email = JSON.parse(atob(part)).email;
    return typeof email === "string" ? email.trim().toLowerCase() : "";
  } catch { return ""; }
}

export async function boardKey(request) {
  const email = signedInAs(request);
  if (!email) return null;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(email));
  return "board:" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function stored(raw) {
  try {
    const value = JSON.parse(raw);
    if (isRecord(value) && Number.isSafeInteger(value.rev) && value.rev > 0 && isRecord(value.board)) {
      return { rev: value.rev, board: value.board, at: typeof value.at === "string" ? value.at : null };
    }
  } catch { /* nothing saved yet, or not ours */ }
  return { rev: 0, board: null, at: null };
}

export async function handleBoard(request, body, env, cors, now = Date.now()) {
  const reply = (value, status = 200) => new Response(JSON.stringify(value), {
    status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
  const kv = env.EMBER_BOARD;
  if (!kv || typeof kv.get !== "function" || typeof kv.put !== "function") return reply({ error: "not_configured" }, 503);
  if (body.op !== "get" && body.op !== "put") return reply({ error: "op must be get or put." }, 400);
  if (body.op === "put") {
    if (!Number.isSafeInteger(body.rev) || body.rev < 0) return reply({ error: "rev must be a whole number." }, 400);
    if (!isRecord(body.board)) return reply({ error: "board must be an object." }, 400);
    if (bytes(JSON.stringify(body.board)) > BOARD_MAX_BYTES) return reply({ error: "Board is too large." }, 413);
  }
  try {
    const key = await boardKey(request);
    // Nobody signed in means nobody's board. This only happens if Access stops covering Ember.
    if (!key) return reply({ error: "not_signed_in" }, 401);
    const current = stored(await kv.get(key));
    if (body.op === "get") return reply(current);
    if (body.rev !== current.rev) return reply(current, 409);
    const next = { rev: current.rev + 1, at: new Date(now).toISOString() };
    await kv.put(key, JSON.stringify({ ...next, board: body.board }));
    return reply(next);
  } catch {
    return reply({ error: "Board storage is unavailable." }, 502);
  }
}
