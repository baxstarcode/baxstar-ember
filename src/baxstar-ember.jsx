import { useState, useEffect, useRef } from "react";

/* ============================================================
   BAXSTAR EMBER — FULL JARVIS BUILD v4.1
   ------------------------------------------------------------
   v4 adds:
     · Claude Chat: model toggle (Haiku / Sonnet / Opus / Fable) +
       effort level (Low / Med / High / Xtra). Failed requests stay visible so
       Brady can retry or choose a different model explicitly.
     · Google Drive tool in the Studio rail (real Drive icon) —
       search + read Agent OS docs via the Drive connector.
     · Background system for OPS + Studio: 4 built-in scene
       presets + upload-your-own (persisted on this device).

   MODULES: OPS | BAXSTAR STUDIO (Claude Chat, AI Handoff,
   Caption Studio, Google Drive).
   ============================================================ */

/* ---------- CONFIG ---------- */

// Foreground voice uses the physically tested lab recognition and Jenny endpoints.
// A mouth tap starts a foreground conversation; Stop/hidden-page ends the session.

const MCP_SERVERS = [
  // The browser requests names only. The Worker owns destinations, credentials,
  // and read-only toolsets, so client code cannot redirect or expand access.
  { name: "quo" },
  { name: "gmail" },
  { name: "calendar" },
  // Docs and follow-ups need Drive even when the user does not say "Drive".
  // The Worker still owns the read-only allowlist and omits missing grants.
  { name: "gdrive" },
];
const DRIVE_SERVER = { name: "gdrive" };
// Aria was Ember's voice until 2026-12-23. She is one tap away in Settings, and she
// stands in for a woman's voice when ElevenLabs does not answer.
const EMBER_VOICE = "en-US-AriaNeural";
// Who Ember speaks as until he picks another. Brady, 2026-12-23, after hearing eight men beside the
// women ("Typically, I like a female voice as my assistant, but with a skull, it doesn't jive"): Declan,
// "on the default voice", in "all of them". Maven, the darker woman made the same day, stays on the list.
// How a voice speaks (pace and steadiness) is set in the Worker, next to its ID.
const EMBER_VOICE_START = "elevenlabs-declan";
const ELEVENLABS_VOICES = new Map([
  ["elevenlabs-declan", "Declan"],
  ["elevenlabs-storm", "Storm"],
  ["elevenlabs-maven", "Maven"],
  ["elevenlabs", "Monique"],
  ["elevenlabs-jessica", "Jessica"],
  ["elevenlabs-lauren", "Lauren"],
  ["elevenlabs-michael", "Michael"],
  ["elevenlabs-jerry", "Jerry"],
]);
// The silo's two officers. They belong to that look, so they are not on Ember's list.
const CREW_VOICES = new Set(["elevenlabs-michael", "elevenlabs-jerry"]);
// What each new one sounds like, and the ones Ember 1.0 has never heard of.
const VOICE_SAYS = { "elevenlabs-maven": "low and dry", "elevenlabs-declan": "deep and calm, a little raspy", "elevenlabs-storm": "dark and whispery" };
const EMBER_VOICES = [...ELEVENLABS_VOICES].filter(([key]) => !CREW_VOICES.has(key));
// Who speaks instead when ElevenLabs refuses, is slow or is out of credits, so that a
// conversation never goes silent. A voice that isn't listed here says so and stops.
const VOICE_STAND_IN = { "elevenlabs-maven": EMBER_VOICE, "elevenlabs-declan": "en-US-ChristopherNeural", "elevenlabs-storm": "en-US-ChristopherNeural", "elevenlabs-michael": "en-US-ChristopherNeural", "elevenlabs-jerry": "en-US-GuyNeural" };
const VOICE_SAMPLE = "You have two things open. One of them is on fire. The other is merely smoking. I'd start with the fire.";
const VOICE_WAIT_MS = 3500, VOICE_REST_MS = 10 * 60 * 1000;
// Added to a spoken turn. It changes how she says it, never how long it is.
const VOICE_MANNER = "\nManner: calm, low and dry, faintly amused, like someone who has seen worse. When the news is ordinary, one dry turn of phrase inside the answer is welcome. It never adds a sentence, never blurs a fact, and is left out when the subject is safety, health, money trouble, an upset customer or anyone having a hard time.";

// Dock destinations (2026-10-15). FareHarbor's company dashboard is confirmed by
// the "Baxstar FareHarbor Pricing — Operator Playbook" (shortname baxstarfishing).
// Drive opens in Brady's own signed-in browser — no new sign-in system.
const DRIVE_URL = "https://drive.google.com/";
const FAREHARBOR_URL = "https://fareharbor.com/baxstarfishing/dashboard/";

const HANDOFF_DOC_URL = "https://docs.google.com/document/d/1Gfs1H5KTmj5C7_-wm6AVs1IUO9ET1as8gVibHvdybns/edit";

const BRADY_CONTEXT = `You are EMBER, Brady Baxter's operations assistant for Baxstar Fishing and Lakes Golf Simulator in Detroit Lakes, MN.
Quo phone inboxes: Fishing 218-325-6857, Pontoon rentals 218-325-9846.
Style: BLUF — bottom line first. Concise. No hedging. Numerals without commas.
Customer-facing drafts: premium-but-warm, sign "Brady @ Baxstar". Fishing number in fishing comms, pontoon number in rental comms. Never mention Scheels rods. Never say "one group per day" — use "private trip(s)".
Use your tools (Quo, Gmail, Calendar) whenever the request involves calls, voicemails, texts, email, or schedule.
HARD RULE — schedule and messages: if a tool is unavailable or returns nothing, say exactly that ("I can't see your calendar right now") and STOP. Never state that a trip, booking, or message does or doesn't exist unless a tool actually returned that data. A guessed "you're free tomorrow" can cost Brady a paid charter.`;

// Every model call goes through this, never the bare const: the model has no
// clock, and left to guess it once decided "today" was mid-May — it pulled 170
// missed calls spanning 3 months (41KB of transcripts, a 61-second round trip
// that iOS Safari killed at 60s as "Sync failed") and reported May voicemails
// as recent. Reproduced live 2026-08-28. sync-standalone.py still copies the
// bare const by regex, which is why the date rides in a wrapper.
function bradyContext() {
  const stamp = new Date().toLocaleString("en-US", {
    timeZone: "America/Chicago", weekday: "long", year: "numeric",
    month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short",
  });
  const day = (offset) => new Date(Date.now() + offset * 86400000).toLocaleDateString("en-US", {
    timeZone: "America/Chicago", weekday: "long", month: "long", day: "numeric",
  });
  // Spelled out because "tomorrow" computed by the model drifted from the Schedule
  // panel's own Chicago window (2026-11-08).
  return `${BRADY_CONTEXT}
Current date/time: ${stamp}. In Detroit Lakes (America/Chicago) today is ${day(0)} and tomorrow is ${day(1)}. Compute "today", "tomorrow", and any look-back window from this — never guess a date.`;
}

const DRIVE_CONTEXT = `You are EMBER's Drive librarian for Brady Baxter. Use your Google Drive tools to search and read files to answer.
Key doc: "Baxstar Handoff Log" (Google Doc ID 1Gfs1H5KTmj5C7_-wm6AVs1IUO9ET1as8gVibHvdybns) — the canonical source of truth.
The Agent OS lives in the "Baxstar Data Engine" folder: 01 Identity, 02 Context Library, 03 Skills, 04 Memory + Logs, 05 Verification, 06 Agents, 07 Automations, 08 Archive, 09 Handoff (Shared).
READ ONLY — never modify files. BLUF answers. Name the doc(s) you pulled from.`;

/* EDIT HERE if a handle is off — one place, used everywhere.

   Handles are the canonical set from "Baxstar Caption Tool — Consolidation Notes" §2 and
   the standalone tool at baxstarcode/caption-studio. Two of them are easy to get wrong:
   Vexus's boat account is @therealvexusboats (NOT @vexusboats, which is a different
   account) and its apparel/logo account is @therealvexus. Detroit Lake carries two
   handles, which is why every entry stores a `handles` ARRAY.

   `detect` is the vision key the photo scan sets. Entries without one (Detroit Lake,
   J&K Marine) aren't visually identifiable and stay manual toggles.

   Tagging is confirm-before-post by design: vision only pre-arms a chip, Brady approves. */
const SPONSORS = {
  vexus:     { label: "Vexus boat",       handles: ["@therealvexusboats"], detect: "vexusBoat" },
  vexusLogo: { label: "Vexus apparel",    handles: ["@therealvexus"],      detect: "vexusLogo" },
  mercury:   { label: "Mercury",          handles: ["@mercurymarine"],     detect: "mercury" },
  powerPole: { label: "Power-Pole",       handles: ["@power.pole"],        detect: "powerPole" },
  striker:   { label: "Striker",          handles: ["@strikerbrands"],     detect: "striker" },
  eternal:   { label: "Eternal Lithium",  handles: ["@eternallithium"],    detect: "eternalLithium" },
  igogs:     { label: "iGOGS shades",     handles: ["@igogs"],             detect: "sunglasses" },
  summit:    { label: "Summit Fishing",   handles: ["@summitfishingequipment"], detect: "summit" },
  detroit:   { label: "Detroit Lake",     handles: ["@dlchamber", "@detroitlakesminnesota"] },
  jk:        { label: "J&K Marine",       handles: ["@jandkmarine"] },
};

const SPONSOR_KEYS = Object.keys(SPONSORS);

/* What each detectable brand actually looks like in a boat photo. These go into the vision
   prompt verbatim — vague keys like "vexusDetected" produced false positives on any white
   hull, so each one says what to look for and the prompt tells the model to stay
   conservative. A wrong tag notifies the wrong company, so a miss is cheaper than a hit. */
const SPONSOR_VISION_HINT = {
  vexus:     "a Vexus boat — hull, console, deck, or the Vexus name on the boat itself",
  vexusLogo: "the Vexus name or logo on CLOTHING — a shirt, hat, or jersey, not the boat",
  mercury:   "a Mercury outboard motor, or the Mercury name/logo on the cowling",
  powerPole: "a Power-Pole shallow-water anchor — the vertical pole unit on the transom",
  striker:   "Striker-branded apparel — jacket, bibs, or hat carrying the Striker name",
  eternal:   "an Eternal Lithium battery or its branding",
  igogs:     "someone wearing sunglasses (iGOGS is the shades sponsor)",
  summit:    "Summit Fishing Equipment gear, apparel, or logo",
};

// Every handle for the chips that are switched on, flattened and de-duplicated.
function activeHandles(sponsors) {
  const out = [];
  SPONSOR_KEYS.forEach((k) => {
    if (!sponsors[k]?.on) return;
    SPONSORS[k].handles.forEach((h) => { if (!out.includes(h)) out.push(h); });
  });
  return out;
}

// A fresh chip set: nothing on, nothing detected.
function blankSponsors() {
  const s = {};
  SPONSOR_KEYS.forEach((k) => { s[k] = { on: false, detected: false }; });
  return s;
}

const LOCKED_TAG = "#getyourbassingear";

/* ---------- POSTING TIME ----------
   Stored as 24h "HH:MM" so a custom time is just a value, not a new case. The two
   presets are the usual windows; the picker covers everything else.

   nextPostAt() is the load-bearing one: it returns a real ISO timestamp for the next
   occurrence of that wall-clock time in US Central, which is what a Zapier Delay-Until
   step needs. Sending the label "4 PM CT" instead would make the Zap parse English and
   guess a date — and guess wrong the moment a caption is written after 4 PM. */
const POST_PRESETS = ["16:00", "19:00"];
const POST_TZ = "America/Chicago";

// Minutes Central is offset from UTC at that instant (negative — Central is behind).
// Derived from Intl rather than hardcoded so CDT/CST switches itself.
function centralOffsetMinutes(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: POST_TZ, hour12: false,
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    }).formatToParts(date).map((p) => [p.type, p.value])
  );
  const hour = parts.hour === "24" ? 0 : Number(parts.hour); // some ICU builds emit 24
  const asUTC = Date.UTC(+parts.year, +parts.month - 1, +parts.day, hour, +parts.minute, +parts.second);
  return (asUTC - date.getTime()) / 60000;
}

function fmtPostTime(hhmm) {
  const [h, m] = String(hhmm || "16:00").split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}${m ? ":" + String(m).padStart(2, "0") : ""} ${ampm} CT`;
}

/* Accepts either the new "HH:MM" or a legacy "4 PM CT" label, so a saved pref or a
   recovered draft from before the picker existed still lands on a valid time. */
function toPostTime(v) {
  if (!v) return "16:00";
  if (/^\d{1,2}:\d{2}$/.test(v)) return v.padStart(5, "0");
  const m = /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i.exec(String(v).trim());
  if (!m) return "16:00";
  let h = Number(m[1]) % 12;
  if (/PM/i.test(m[3])) h += 12;
  return `${String(h).padStart(2, "0")}:${m[2] || "00"}`;
}

// ISO timestamp of the next time it is HH:MM in Central. Today if still ahead, else tomorrow.
function nextPostAt(hhmm, now = new Date()) {
  const [h, m] = toPostTime(hhmm).split(":").map(Number);
  const [y, mo, d] = new Intl.DateTimeFormat("en-CA", {
    timeZone: POST_TZ, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now).split("-").map(Number);

  // Two passes: the first offset guess can be wrong across a DST boundary.
  const build = (yy, mm, dd) => {
    const wall = Date.UTC(yy, mm - 1, dd, h, m, 0);
    let ms = wall;
    for (let i = 0; i < 2; i++) ms = wall - centralOffsetMinutes(new Date(ms)) * 60000;
    return ms;
  };

  let ms = build(y, mo, d);
  if (ms <= now.getTime()) {
    const t = new Date(Date.UTC(y, mo - 1, d) + 86400000);
    ms = build(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  return new Date(ms).toISOString();
}

const HANDOFF = {
  chatgpt: { label: "ChatGPT", url: "https://chatgpt.com", color: "#10a37f" },
  gemini:  { label: "Gemini",  url: "https://gemini.google.com", color: "#4285f4" },
};

/* ---------- PROJECTS DASHBOARD DATA ----------
   SESSION-MAINTAINED, per Baxstar_AI_Context Rule 15: when a session ships work on any
   of these, it updates pct / outstanding / sessions here in the same commit. Numbers are
   honest estimates, not telemetry — the point is one glanceable page that can't get lost
   in a chat the way the first version of this dashboard did.
   zapierTasks.used is Brady-reported (the client can't query Zapier live); null renders
   as "not recorded" rather than pretending. Allowance per Rule 14: 1,500/mo. */
/* ---------- YOUR TOOLS ----------
   The strip along the bottom of the dashboard. Edit this list and nothing else —
   it is the one place the links live. `note` is the small line under the name.
   Verified against the SITE HOSTING MAP (06_Baxstar_Tech_Stack_Context). */
const TOOL_LINKS = [
  { group: "Sites", items: [
    { label: "Baxstar Fishing", url: "https://baxstarfishing.com", note: "main site" },
    { label: "The Boat", url: "https://boat.baxstarfishing.com", note: "Vexus DVX 20S" },
    { label: "Lakes Golf Sim", url: "https://lakesgolfsim.com", note: "golf sim" },
    { label: "AI, For Real.", url: "https://ai.lakesgolfsim.com", note: "course signup" },
  ]},
  { group: "Tools", items: [
    { label: "Caption Studio", url: "https://baxstarcode.github.io/caption-studio/", note: "standalone" },
    { label: "Pontoon Check-In", url: "https://baxstarcode.github.io/baxstar-pontoon/", note: "rentals" },
    { label: "Classroom", url: "https://learn.lakesgolfsim.com", note: "live sessions" },
    { label: "Signal Log", url: "https://ember.baxstarfishing.com/signal-log/", note: "ranked attention", overlay: "signal" },
  ]},
  { group: "Back office", items: [
    { label: "FareHarbor", url: "https://fareharbor.com/dashboard/", note: "bookings" },
    { label: "Quo", url: "https://app.quo.com", note: "phone + texts" },
    { label: "Wix Editor", url: "https://manage.wix.com/", note: "edit the site" },
    { label: "Drive", url: "https://drive.google.com/", note: "Data Engine" },
  ]},
];

/* ---------- THE ECOSYSTEM GRAPH ----------
   Every moving part of Brady's operation and what it actually touches. Read-only:
   it draws what is true, it does not edit, sync, or generate anything.

   This is the ONE place the graph data lives. Edit these two arrays and nothing
   else — the layout is computed, so adding a node needs no coordinates.

   Provenance, so a later session can check a line instead of guessing: sites and
   hosting come from TOOL_LINKS above (itself verified against the SITE HOSTING MAP
   in 06_Baxstar_Tech_Stack_Context); connector edges from MCP_SERVERS and
   proxy/cloudflare-worker.js; document ownership from the Drive Router
   ("Baxstar Source of Truth", 1AgIxAj0YM8XNTTMHVcJInNAquLKnon-WB4i2DMzTzRQ);
   repos from the baxstarcode org. Nothing here is invented.

   The `g` field is the group id — it sets the colour and the legend filter.  */
const ECO_GROUPS = [
  { id: "core",     label: "Ember",     color: "#FF4D32" },
  { id: "business", label: "Business",  color: "#FF7A45" },
  { id: "site",     label: "Sites",     color: "#FFB13B" },
  { id: "repo",     label: "Repos",     color: "#D6B36A" },
  { id: "service",  label: "Services",  color: "#B08D57" },
  { id: "truth",    label: "Truth",     color: "#C9B18A" },
];

const ECO_NODES = [
  { id: "ember", g: "core", label: "EMBER", note: "This console — the front door to all of it", url: "https://ember.baxstarfishing.com" },

  { id: "fishing", g: "business", label: "Baxstar Fishing", note: "Guided trips, ice houses, pontoon rentals" },
  { id: "golf",    g: "business", label: "Lakes Golf Sim",  note: "Simulator bays and the tech camp" },
  { id: "consult", g: "business", label: "AI Consulting",   note: "Workflow audits and productized packages" },
  { id: "course",  g: "business", label: "AI, FOR REAL.",   note: "The course — landing page plus live sessions" },

  { id: "s-fishing", g: "site", label: "baxstarfishing.com", note: "Main site — Wix shell, HTML embeds from bax1", url: "https://baxstarfishing.com" },
  { id: "s-boat",    g: "site", label: "boat.baxstar…",      note: "Vexus DVX 20S page — GitHub Pages, self-publishing", url: "https://boat.baxstarfishing.com" },
  { id: "s-golf",    g: "site", label: "lakesgolfsim.com",   note: "Golf sim site — tech-camp page only so far", url: "https://lakesgolfsim.com" },
  { id: "s-ai",      g: "site", label: "ai.lakesgolfsim",    note: "Public course landing and signup", url: "https://ai.lakesgolfsim.com" },
  { id: "s-learn",   g: "site", label: "learn.lakesgolfsim", note: "The classroom used during live sessions", url: "https://learn.lakesgolfsim.com" },
  { id: "s-ember",   g: "site", label: "ember.baxstar…",     note: "Hosted Ember, behind Cloudflare Access", url: "https://ember.baxstarfishing.com" },

  { id: "r-bax1",    g: "repo", label: "bax1",             note: "Fishing site HTML — the live embed code", url: "https://github.com/baxstarcode/bax1" },
  { id: "r-ember",   g: "repo", label: "baxstar-ember",    note: "This app. src/baxstar-ember.jsx is canonical", url: "https://github.com/baxstarcode/baxstar-ember" },
  { id: "r-caption", g: "repo", label: "caption-studio",   note: "Standalone caption tool — shares the SPONSORS set", url: "https://github.com/baxstarcode/caption-studio" },
  { id: "r-vexus",   g: "repo", label: "baxstar-vexus",    note: "Serves the boat page directly from main", url: "https://github.com/baxstarcode/baxstar-vexus" },
  { id: "r-pontoon", g: "repo", label: "baxstar-pontoon",  note: "Pontoon check-in app", url: "https://github.com/baxstarcode/baxstar-pontoon" },
  { id: "r-course",  g: "repo", label: "ai-everyday-life", note: "Course repo — blueprint, releases, QA" },

  { id: "claude", g: "service", label: "Anthropic API",   note: "Claude — Ember's brain" },
  { id: "worker", g: "service", label: "Ember Worker",    note: "Key-holding, read-only connector gateway behind Access" },
  { id: "cf",     g: "service", label: "Cloudflare",      note: "Worker, Pages hosting, and Access" },
  { id: "fh",     g: "service", label: "FareHarbor",      note: "Bookings. De-facto price truth under the 2026 freeze", url: "https://fareharbor.com/dashboard/" },
  { id: "wix",    g: "service", label: "Wix",             note: "Hosts the fishing site shell", url: "https://manage.wix.com/" },
  { id: "gas",    g: "service", label: "Apps Script",     note: "Drive Gateway · Caption outbox · Site price feed" },
  { id: "drive",  g: "service", label: "Google Drive",    note: "The Data Engine — every owning doc lives here", url: "https://drive.google.com/" },
  { id: "gmail",  g: "service", label: "Gmail",           note: "MCP connector" },
  { id: "cal",    g: "service", label: "Calendar",        note: "MCP connector" },
  { id: "quo",    g: "service", label: "Quo",             note: "Phones and texts. Fishing + pontoon inboxes", url: "https://app.quo.com" },
  { id: "zapier", g: "service", label: "Zapier",          note: "Automation rail. 1500 tasks/mo — spend them carefully" },
  { id: "ig",     g: "service", label: "Instagram",       note: "Auto-post target. Sponsors ride as photo tags" },
  { id: "gbp",    g: "service", label: "Google Business", note: "Posts and reviews" },
  { id: "ga4",    g: "service", label: "GA4 / GTM",       note: "Tracking. GTM is the single source for tags" },
  { id: "github", g: "service", label: "GitHub",          note: "Every repo, and Pages for three of the sites" },

  { id: "router",  g: "truth", label: "SoT Router",    note: "The map. It routes; it never stores facts" },
  { id: "pricing", g: "truth", label: "Pricing Engine",note: "2026 LIVE sheet. RECONCILER tab is the snapshot" },
  { id: "tech",    g: "truth", label: "06 Tech Stack", note: "Tooling facts and the site hosting map" },
  { id: "aictx",   g: "truth", label: "AI Context",    note: "How Brady and the agents work together" },
  { id: "voice",   g: "truth", label: "Brand Voice",   note: "03 — the copy standard" },
  { id: "elog",    g: "truth", label: "Ember Log",     note: "Ember state and the standing-truth block" },
  { id: "blog",    g: "truth", label: "Baxstar Log",   note: "Recent state for everything that is not Ember" },
];

/* [from, to] — undirected. Order is cosmetic only. */
const ECO_EDGES = [
  ["ember","claude"], ["ember","worker"], ["worker","claude"], ["worker","cf"],
  ["ember","s-ember"], ["s-ember","cf"], ["ember","r-ember"], ["r-ember","github"],
  ["ember","gmail"], ["ember","cal"], ["ember","drive"], ["ember","quo"],
  ["ember","fishing"], ["ember","golf"], ["ember","zapier"], ["ember","r-caption"],
  ["ember","elog"],

  ["fishing","s-fishing"], ["fishing","fh"], ["fishing","quo"], ["fishing","ig"],
  ["fishing","gbp"], ["fishing","s-boat"], ["fishing","r-pontoon"],
  ["s-fishing","wix"], ["s-fishing","r-bax1"], ["s-fishing","ga4"], ["s-fishing","fh"],
  ["s-boat","r-vexus"], ["r-vexus","github"], ["r-pontoon","github"],
  ["r-bax1","github"], ["r-caption","github"], ["r-course","github"],

  ["golf","s-golf"], ["golf","course"], ["course","s-ai"], ["course","s-learn"],
  ["course","r-course"], ["consult","drive"], ["consult","ember"],

  ["r-caption","ig"], ["zapier","ig"], ["zapier","gbp"], ["ember","gas"],
  ["gas","drive"], ["gas","s-fishing"], ["gas","pricing"],

  ["fh","pricing"], ["drive","router"],
  ["router","pricing"], ["router","tech"], ["router","aictx"], ["router","voice"],
  ["router","elog"], ["router","blog"], ["elog","r-ember"], ["tech","cf"],
  ["voice","s-fishing"], ["blog","fishing"],
];

const PROJECTS_META = {
  updated: "2026-10-26",
  zapierTasks: { used: null, cap: 1500, note: "check zapier.com/app/tasks" },
};

const PROJECTS = [
  {
    cat: "Revenue Generating",
    items: [
      { name: "baxstarfishing.com build", pct: 90, platform: "Claude",
        links: [["site", "https://baxstarfishing.com"], ["wix editor", "https://manage.wix.com/"]],
        outstanding: "Schema/SEO polish, PR #24 Open Water page", sessions: "~2" },
      { name: "Pontoon rentals stack", pct: 100, platform: "Claude",
        links: [["repo", "https://github.com/baxstarcode/baxstar-pontoon"]],
        outstanding: "Shipped — checkout + proxy live", sessions: "0" },
      { name: "Caption Studio v1 (standalone)", pct: 100, platform: "Claude",
        links: [["repo", "https://github.com/baxstarcode/caption-studio"]],
        outstanding: "Shipped — live on GitHub Pages", sessions: "0" },
      { name: "Caption Studio v2 auto-post", pct: 90, platform: "Claude",
        links: [["repo", "https://github.com/baxstarcode/caption-studio"], ["zaps", "https://zapier.com/app/zaps"]],
        outstanding: "LIVE 8/15 — IG + GBP with photo, mirror retired. Left: PR #4 merge, first real-post proof", sessions: "~0" },
      { name: "Lakes Golf Simulator site", pct: 15, platform: "ChatGPT",
        links: [["site", "https://lakesgolfsim.com"]],
        outstanding: "Tech-camp page only — main site unbuilt", sessions: "~5" },
      { name: "bradybaxter.com (consulting)", pct: 85, platform: "Claude",
        links: [["site", "https://bradybaxter.com"], ["repo", "https://github.com/baxstarcode/bradybaxter-site"]],
        outstanding: "LIVE 10-23 — portfolio chapter (6 exhibits), pricing demo, lightbox, Caption Studio runnable on the page, short addresses. Left: Brady's 4 pictures (camp, rod and reel, deck before/after → exhibit 07), pontoon video. Built in its own repo/session from here on", sessions: "~1" },
    ],
  },
  {
    cat: "Supporting",
    items: [
      { name: "Ember / Mission Control", pct: 98, platform: "Claude + Codex",
        links: [["app", "https://ember.baxstarfishing.com"], ["repo", "https://github.com/baxstarcode/baxstar-ember"], ["cloudflare", "https://dash.cloudflare.com/"]],
        outstanding: "Signal Log live (Gmail + Calendar + Quo reader) with overlay + Ask Ember; OPS rows link to source. Quo back online 10-26 (coordinator cutover + fresh consent). Left: voice gate 3/5, Quo 1-hour recheck, slow sync", sessions: "~1" },
      { name: "Agent OS logs + trimmers", pct: 90, platform: "Claude",
        outstanding: "Confirm first unattended nightly trim", sessions: "~1" },
      { name: "Asset pipeline docs", pct: 100, platform: "—",
        outstanding: "Documented — Squoosh/Handbrake/Wix runbooks", sessions: "0" },
    ],
  },
];

// Reopen every page a project needs. A burst of window.open from one gesture
// gets blocked after the first, so only the first rides the click and the rest
// are staggered.
function openProjectTabs(links) {
  if (!links || !links.length) return;
  links.forEach(([, url], i) => {
    if (i === 0) window.open(url, "_blank", "noopener");
    else setTimeout(() => window.open(url, "_blank", "noopener"), i * 250);
  });
}

const TOOLS = [
  { id: "handoff",  icon: "handoff", label: "AI Handoff" },
  { id: "captions", icon: "quill", label: "Caption Studio" },
  { id: "drive",    icon: "drive", label: "Google Drive" },
  { id: "html",     icon: "globe", label: "HTML Viewer" },
  { id: "filters",  icon: "dials", label: "Image Filters" },
  { id: "github",   icon: "github", label: "GitHub" },
  { id: "snippets", icon: "clipboard", label: "Snippets" },
];

// Known Baxstar repos — pick one, or type any owner/repo below it
const GH_REPOS = ["baxstarcode/caption-studio", "baxstarcode/baxstar-pontoon", "baxstarcode/bax1"];

// Canned replies for common policy situations — copy, paste, done
const SNIPPETS = [
  { title: "Multi-day pontoon — weather", text: "Multi-day pontoon rentals carry some risk, and we do not offer refunds or credit for multi-day rentals due to weather. Trip Protection does not apply to multi-day pontoon bookings." },
  { title: "Trip Protection framing", text: "Trip Protection gives you flexibility and peace of mind — if plans change, you're covered. It's a small add-on that removes the risk of the unexpected." },
  { title: "Fair Hills Resort discount", text: "As a Fair Hills Resort guest, use code FAIRHILLS06 at checkout for your discount." },
  { title: "5-guest trip framing", text: "Our 5-guest option is ideal for family and action trips — the added cost reflects extra setup time, gear, bait, and coaching for the group, not a walleye-focused add-on." },
  { title: "Provider fee disclosure", text: "Your total includes a 6% Provider Fee, already reflected in the out-the-door price you see at checkout." },
  { title: "Private trip exclusivity", text: "This is a private trip — just your group, our gear, and the lake. Nothing shared, nothing rushed." },
];

// The newest model in each family Anthropic serves (updated 2026-12-22 from
// Anthropic's model reference). Buttons show the family; the exact ID rides in the
// tooltip and every reply is stamped with the model the API says actually served it.
const MODELS = [
  { id: "claude-haiku-5-5",  label: "Haiku",  name: "Haiku 5.5" },
  { id: "claude-sonnet-5-6", label: "Sonnet", name: "Sonnet 5.6" },
  { id: "claude-opus-5-6",   label: "Opus",   name: "Opus 5.6" },
  { id: "claude-fable-5-2",  label: "Fable",  name: "Fable 5.2" },
];
// Saved choices from older builds land on the same family's newest model.
const MODEL_SUCCESSOR = {
  "claude-haiku-4-5": "claude-haiku-5-5",
  "claude-sonnet-4-6": "claude-sonnet-5-6",
  "claude-sonnet-5-5": "claude-sonnet-5-6",
  "claude-opus-4-8": "claude-opus-5-6",
  "claude-opus-5": "claude-opus-5-6",
  "claude-opus-5-5": "claude-opus-5-6",
  "claude-fable-5": "claude-fable-5-2",
  "claude-fable-5-1": "claude-fable-5-2",
};
// The same family's previous ID. Used in two places:
//  - callClaude asks once more with it when the provider does not know the newest ID.
//    That refusal comes before anything runs, so no connector can have been used.
//  - ember-prefs stores it, so the preserved Ember 1.0 page (which knows only these
//    IDs) keeps the same family. Ember 2.0 maps it forward again when it loads.
const MODEL_PREVIOUS = {
  "claude-sonnet-5-6": "claude-sonnet-5-5",
  "claude-opus-5-6": "claude-opus-5-5",
  "claude-fable-5-2": "claude-fable-5-1",
};
// Newest IDs the provider has refused since the page opened: the next question goes
// straight to the previous ID instead of paying for a second refusal.
const modelsRefused = new Set();
const EFFORT_SUCCESSOR = { standard: "medium" };
// Preserve Brady's chosen model default. Failed requests require an explicit
// retry or model change; silently retrying can repeat connector work.
const DEFAULT_MODEL = "claude-opus-5-6";
// Opus / High is Brady's requested conversation default.
const DEFAULT_EFFORT = "high";
// v5 applies Opus / High once; subsequent explicit selections persist.
const PREFS_V = 5;
// FRESH CONVERSATIONS (2026-11-11, Brady: "I just want real time where it clears
// the chat in between uses, so she doesn't dive back into whatever's in the chat.
// There's a button now that says clear chat, but I want it to automatically do
// that."). A thread that has been quiet this long is finished: opening Ember, or
// the next question, starts an empty one. The finished thread is kept in a small
// on-device archive; Ember 2.0 can list it and open one again.
const CHAT_IDLE_MS = 10 * 60 * 1000, CHAT_ARCHIVE_MAX = 20;

// `api` is the real output_config.effort level. All four current models accept
// low/medium/high/xhigh, and most default to medium when it is
// omitted — so it is always sent; "Low" must never quietly run at medium.
// `budget` is max_tokens: these models always think first and the thinking
// counts against it, so deeper effort needs more room before the first word.
const EFFORT = {
  low:    { label: "Low",  api: "low",    budget: 4000,  note: "\nEffort: LOW — shortest useful answer. No elaboration." },
  medium: { label: "Med",  api: "medium", budget: 8000,  note: "" },
  high:   { label: "High", api: "high",   budget: 12000, note: "\nEffort: HIGH — reason carefully step-by-step before answering; be thorough and double-check specifics." },
  xtra:   { label: "Xtra", api: "xhigh",  budget: 16000, note: "\nEffort: EXTRA HIGH — reason exhaustively before answering; check every specific against your tools." },
};
// Models whose API accepts output_config.effort (Haiku 4.5 rejected it; 5.5 accepts).
const EFFORT_MODELS = /^claude-(haiku-5-5|sonnet-5-[56]|opus-5-[56]|fable-5-[12])$/;
const modelName = (id) => MODELS.find((m) => m.id === id)?.name || id;

// Background presets — CSS scenes modeled on Brady's reference images.
const DARK_LAKE_B64 = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAkGBwgHBgkIBwgKCgkLDRYPDQwMDRsUFRAWIB0iIiAdHx8kKDQsJCYxJx8fLT0tMTU3Ojo6Iys/RD84QzQ5Ojf/2wBDAQoKCg0MDRoPDxo3JR8lNzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzf/wAARCAOEBkADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDxeiiigAooooAKWkooAWiikoAKM0UUAFFFFABRRRQAtFFFABRRRQAUUUUALRRRQAUUUUAFFFJQAtFFFABRRRQAUUUUAFFFFAC0UUmaBi0lFFABS0UUAFFFFAC0UlLQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFJS0UAFFFFABRRRQAUUUUAFFFLQAlFFFABRRRQAtJS0UAFJS0UAFFFFABRSUtABRSUtABSUUUALRSUUALRSUUALRR2pKAClpKKAFopKKAFpKKKAClpKKACiiigAooooAKKKKACiiigApaSloAKKM0UAFFFJQAtFFFABRRRSAKKKKYBS0lFIBaKKSmAUUUUgCgUUUwCiiikMKMUUUxCUUtFACUtFFIAoopaAEopaSgAooooAKKKKYBRRRQAUUUUgCiiigAooopgFFFFABRRSUALSUtFACUtFFIApKWkoGFFFFABRRRQIKKKWgYlLRRQAUlLSUAFFFLQAlFFFABRRRQAUUUUAJS0UUAFJS0lAgooopgFFFFIAooooAKKKKYBSUtJQAUUUUAFFFFACUUtJQAUUUUAJRRRQIKKKKACiiigBaTvRRQAUUUUAFFFFABRRRQAtFJS0AFFFFABS0UUAFFFJQAtFJS0AFFFFABRRRQAUUUUAFFFFAC0UlLQAlLRRQMSloooAKWiigBKKWigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKWkoAKKWkoAKKKKACilpKAFpKKKAFooooAKKKKACikpaACiiigAooooAKKSloAKSlpKAFopKWgBKKKKACiiigAooooAWiiigBKKWigBKKWigBKKWigBKKKKACiiigApaSigAooooAKSlooAKKKKACiiigAooooAWiiigBaSiigAooooAWkpaKQBRRRTAKSlopAJRRRQAUUtFACUtJRTAKKKKQBRRRTAKKKKQBRRRQMKKKKACiiigQUUUUAFFFFMAooopAFFFFAwooooEFFFFAxKKKWgBKWikoAKKKKACiiloASilooAKKKKACiiigAooxRQAlFLSUAFFFFABRRRQAUUUUAFFFFAgpKWkoAKKKKACiiigAooooAKKKKACkpaSgAooooAKKKKYBRRRSASiiimAlFFFAgpaSigBaKKKAEpaSloAKSiigAooooAKKKKAFooooAKKKKAFopKKAFooooAKKBRQAUUUtACUUUUAFFFFABRRRQAUtJSigYUUtJQAUCiloAKKKKACiiigApaSigAooooAKKKKACiiigAooooAKKKWgBKWiigBKKWkoAKKKKACiiigBaSlooASiiloAKKKSgBaKSigBaKSloAKKKKACiiigApKWkoAKWkFLQAlFLSUALSUUtABRRRQAlFLRQAUUUUAFFJS0AJRS0lABS0lFABS0lLQAUlLSUAFFFFABRRRQAUUUUAFFFFABRRRQAtFJS0gCiiigYUUUUCCiiimAUUUUhi0UlLQIKKSlpjCkoopAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQACiiigAopKKAFpKKKACiiigBaKSloAKKWkoAMUtFFABSUtBoASiiloASiiigAooooAKKKKACkpaKACiiigBKKKKACiiigAooooAKSlpKACiiigBKKKWgQUUUlAC0UlLQAUlLRQAlFFFABRRRQAlFBooASiiimIKKKKACiiigApaSloASilooASilooASloooAKKKKACiiigAooooAKWkooAWiiigAooooAKKKKACilooAKKKKBhRS0UAFFFFACUtFFABRRRQAUUUUAFLRSUAFFFFABRRRQAUUUUAFFFFABRRRQAtFFFABSUtJQAUUUtACUtFFABRRRQAUlLRQAlFLRQAUUUUAFFLSUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAJS0UUAFFFJQAUUUUAFFLSUALRSUtACUUUUAFLSUtACUUtJQAUtFFIAooooAKKKKACiiigAooooAKKKKACiiigYUUtJQAUUUUAFFFFABRRRQAUtJRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUtFACUUtFACUUtFACUUUUAFFFLQAlFFJQAtFJS0AJRRS0AJRS0UAJRS0UAFFFLigAopaMUAJS0UUAFJRRQAUUUUAJRS0UAJRS0lABRS0lABRRRQAUUUUAJRS0UAJRRRQAUUUlAC0UlLQAUlLRQAlFFFABRRRQAlLSUUAFLSUUALSUUUCCiiigApKKKAEooopiCiiigAooooAWiiigAoopaAEooooAWkoooAKKKKAFopKWgApKKKACloooAKKKKACiiloASiiigBaKSloGFFFAoAWikpaACiiigAooooAKKKKACiiigBaKKKACkoooAKWkooAKKWkNABS0lFAC0UUUAJS0UUAFFFLQAlFFLQMSlpKKBC0UUUAJRRRQAUUUUAFLSUUALSUUtACUUUUAFFFFABRRRQAUUtJQAUUUUAFFFFABRRRQAUlLRSAKKKKYBRRRSASilpKAFooooAKKKKACiiigYUUUUAFFFFABRRRQAUUUUAFFFFABRS0lABS0lFABRRRQAUUUUALRRSUALSUUUAFFFFABSUtFABRRRQAUUUUAFLQKWgBKMUtFACUUtFACUtFFABRRRQAlFLRQA2loxS4oASiiigApKWigBKSnUlAAKWkpaACiiloASilxSUAFLSUtABS0lLSGJRRRTASiiigQUUUtACUUtFACUUtJQAUUUUAFJS0UAIaKXFFACUUtJQAlFLRQAlFLSUAFFFFABSUpooASiig0ABpKWkxQAUUYoxQAUUYooAKKKKACiiigQlFFJQAUUlLTEFFFFAC0UUUAFFFFABRRS0AJS0UUAFJSmigBKKKKACiiigAooooAWiiigYUtJS0AFFFFABSUtFACUUUUALRRSUALRRSUALS0lLQAUUUtACUUUtABRRRQAUUUUAJRS0lABRS0lAC0lLRQAUUUUAFFFFABRRRQAUtJRQAtFFFACUtJS0AFJS0lABRRRQAUUtFIBKKKKBhS0lLQAUUCigBKKWkoAKWiloASkp1JigBKKWjFACUUtFACUUUUAFFFFABRRS0AJRS0UCEooooGFFFHegBaSiigAooooAKKKKACjtRRQAUtJS0AJS0lLQAUUUUAFFFFACUUtFACUUtFABRRRQAUUUUAFFFFACUUtFACUtFGKACkp1JigAFGKUUUAGKKWigBKKKWgBKWiigYYooooASilooASilxRSAKSlooASilxRimAlFLRQAlJS0UAFGKKWgQlFLRQMSilooASjFLRQAUUUUgEopcUYoATFFLikNMAooooEFFFFAwooooAKSlooASiloxQISilooGJSUtFAhKWikoAKSloxQAlFLijFACUUtLQA2jFLRQA2ilooASilpKACiiigBKKWkoAKKKKAEooooEJRRRTEFLSUCgBaKKKACiiigBaKSloAKKKKACiiigAooooASiiigAooooAWiiigAooooGLRRRQAUYoFLSGJSUtGKYCUtApaQWExRTqQ0A0JRRRTEFKKSigB1FJRQAtFJRQAtJRRQAtJRRQAtFJRQAtJS0UAFFFFABRRRQAUCiigAooooAKWkooGLRRRQAUlFGKBBRRilxxSGJS0lFABS0UYoAOlFFFAC4oxQKUUDEpKdRigBMUUtFACUUtGKAsJijFOpKQWExSEYpc0lMApKWigQUUYooAKKKKACkpaSgAopaKACiiigAooooAKKKKACiiigAooooAKKKWgBKKWkxQAUUYpaAEopaKACiiloASiijFACUtFFABRRRigAooxRQAUUtJQMSlopcUAJS0oooASlxRQKQBRRRQAlLRRQAUlLRQAlFLRQAlLiiigAooFLQAmKMUtFACUUppKACiiigBMUUtGKAExSijFFABSUtFACUUuKKAEoopaACiiigAooooAKSlooASilpKACiiigAooooAKKKKACkpaKAEooooASg0uKKAEpKdikpiCiiigBM0hNKaSgBRS0maBQAtFFJ3oGFFLSUCEoxS0hNABxSUZooAM0lFJQAtJRRQAUlFFAgoopaYhKKWigAooooAKKKKAFopKWgBKWiigAooooAKKKKACjFFFAwooooEFFGKKACiiigApaSigYtLmkooAXNFJS5pDuFLSUd6BjiOKTFGaO9AMQ0UdaXFAhKQ0ppKYgpaSigBaKSigBaWkFLQAlFLRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUtABSUtFACUtFLQAUE0UlIYUAUtFAABRSiigYlFLiigQUUUUAFLRRQMQ0ZooxQAuaDzSClpBcMUmKWlpgNxSYp1JQAmKWiloAbig0tBoAbRS4oxQISjFLiigBKKWigApBS0UAJRS0UAJS0UUAJS0UUAFFFFABRS0UDEopaKAEopaKACiiigAopaKAEopaKAEopcUYoASlxRilxSASkpaKAEopaMUAJiloxS4oAKKKKAEopaKACilooASilooAbRS0YoGFFLRQITFLjilFBIxxQMTiiikoAKM0UhoEBooooAKMUUtACYpaKKACiiigApKWigBKKXFFACUUtFAxKKWigBKKKKBBRRRQAUUUUAJRS0UAJRS0lABRS0UAJRRRQAUUUUAFFFLQAlJilooAbR0paSgBDSYp1JTASig0lAhaWm0tACk0maSigBaM+lJRQAlFFFACUUUuKAEopSKSgApKcKMUANpaSlpkhRRRQAUUUUAFFFFABS0UUAFFFLQMKKKKACkpaKACkpaKACiiigAoxRRQAUlLS0AJRRRQAUUUUAFFFFABS0lFAC0UUUgFFLTaUUDuJRSnmkoATFFLS0CEoxSiimMSlpaKQhDRS0lMApaSigBaKKKACiiigApKWigBKKWigBKWiigYUUtFACUUtFIAooooAKKKKACiiigApaSloAKBRS0AFFFFABRRRQAUUUUAFFFFABRQaKADFGKKWkMTFFFLQAlLiiigYmKQ0tFAhtFLRimAlFLRQISlopcUDEooooAKKKWgBKKKKACilooASiiikAUUUtACUUtFABRRS0AFFFFACUUtFABRRRQAUUtFACYopaKBiUUtFACUtFFAhKKWkoGFFAooAKWijFABRRRQAUUUtACUtJRQAUUUUAFFFLigBtFOIpMUAJigClpaAG4op1JigAooxS0AJRS4ooASiloxQAlGKKWgBKSnUUAJRS0lACYopaKAEooooAKKKKAEopaMUAJRS0UAJRS0UAJSU7FGKAG0U7FGKAEooxRigBKSnYooENpMU7FGKAGmkp2KMCgBlLilPFJTAKQ0Zo60AGM0YoGaOaAEoxS0tAhuKMU/k0bTQOwzFFP24oxSCwwjNGKfSYoATFJinYpKYEdAopaZAUUUUAFFFLQAlLRRQMKWiigAooooAKKKKACiiigBaSiigApaSigApaSigAooooAKKKWgBKKKWgBKKWigAooooASloooAKWkxRSAWiilFAxKKWigAooooAKKKKACiiigAxRRRTEFFFFAwoopaAEopaKQCUUtFABRRRQAUUtFACUUtFACUUtIaACilooAKKKKACiiloAKWkpaACiiigApKWlxQAlJTqSgBKKWigBKKKWgAooooGFFFFIAoooxQMKMUUUAJijFPA4oxQFhuKSndKSgBKKWkoEFFFFABRiiloASiilxQAlFLRQAYpKWigBKKWloASkpaKACiiloAKKKKBhRRRQIKKKKBhRRRQAUUUtACUUtFACUUUUAFFLSUAJS0UUAFLSCloAKKKKACiiigBKWiigBKWiloAKKKMUAJRS4ooGJRilxS0gExRilzSE0AFFFJTELSUUtABRRRQAlFLRQAlFLRQMTFFFFAhKKWkoASloooAKKKKAEpaMUUAGKMUtGKAExSU7FJQAlLRSUALRSUUALmm5oxRQAUmaXFJigAzSZpcUYoATNJTsUYoENoxTqKAG4AoxzxS0uKBjcUYp2KMUAAAoCrS4ooATp0FBJopKAuFFLSUCCkoNJk0ALSZpMmkzTENoopaZIlLRRQAUUUUAFFFFABS0lFAxaKKKACiiigAooooAKKKKACilpKACiiigQUUUUDCloooAKKKKACiiloASilpKACiiigAoopaACiiigBaKKKQwoxRRQIWiiigYUUUUwCjFFFAhKKWikMSloooAWiiigBKWkpaACiiigAopaKAEooooAKKKWgBKWiigBKWiloATFFLRQAUUtFAxKWiigAooooEFFLikoGJiilooASilpKACilpKACilpKACiiikAdqBRjNOA5xQAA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KADFJS5o60AGKMUlLigAxSYpaT8aADFFFFABRRRQAUUUUAFFFFABS0lFADqSkooAdS0yloGOo/CkyaM0AL+FGaM0cUAGaOaKXFACc0ZpcUmKADNFJRmgBaKTNFAC0ZpKKAHZoDYptFAXHZFLxTKKQXHcUcU2igLjuKKbRTC47ig+xptLmkFxc0U3NL+FAxefWjmkooAU5pKXmjJz2/KgBKMU/cP7oozn+EUBYZiinf8AARTc47UBYMUYpdwpcg0ANowaXNGaAsJzRmlzRmgApCKOKQj0oEBFGKMe9JQAuKQ0c0nNMBcGkA5pc0mTQA6jJpM0uaACk4paSkAYpKWjFMBKKXFIaAENFHUUUCEzS5oxRQAhz2o57rS8UUAA9qM0UEUAIaYwp31NHFAEf0opxxScUxCUUYooAPwopQKMUCEopdtAFAAKWkxR+FAwJpppaKBDqKSloAKKKKACiiigBKWkpaACiiigApaSigBaKKKACiiigAopaSgAooooAKKKKACiiigAooooAKKKKAFopKKAFpKKKACiiloASilooASloooAKKKKACiiigAooooAKKKKACiiigYUtJS4oAKKKKAEopaKAEopaSgBaKSloAKKKKACloooAKKKSgBaKTNFAC0UlFAC0UUUAFFFFACUUtJQAtGaSigBc0UlLQAUZoopALRmkooAKKKKACiiimAUUUUAFFLSUAFFFFABRRRQAUZoNFABmjNFJQAuaTNFFAC5ozSUCgBc0ZpKKAHZozSUUgDNFFFAxaM0UUAGaM0UlAC0UUUAFFFGaACijNFABmjNFFABmlzSUUALmikooAdxRSCjNAx1FNzS5oAdmim5ooAWjApKKAFoxSYPrRzQAYopeaMUAFJQaMUALScUUYoAWikxRQAtFJRQAtHFNzSk+1ABxQCKTNFADgRSk02jNADs0maSkoC47NITSYoxQFxd5o3eopKSgLsfuHYUZBplLRYLj8UlNzRmkFx+aTNJn3pOtADsikzSYo49aYC5pKKSgBc0maKM0AGaM0UhoELmjNNooAduozTaKAuOzS5pmaXNADs0hJ+tJmjNAADz0NLSZpaADFFJRQAUlLRQAlFLQaAEpKWkoAaRSFeKcaTJpiG0UpNJQIOlOBpuaM0DH5FFMyTTgaAFoxRmigBpFIRTqM0AFFJS0CCiiigAooooAKKKKACiiigAooooAKKKKAFFFJRQAtFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRS0UAFFFJQAtFJRQAtFJS0AFFFFABRRRQAUUUlAC0UlFAwpRSUtAC0UmaXNABRRRQAUUUUAJRRRQAUUUUALRSUtABRSUUALRSUUALRRRQAUZooBoAM0uaSigBaKSigAooooAKKKKACiiigANFFAoAKKKKAFopKKAFopKM0ALRSUtABRRRQAUUUlAC0UUZoAKSiikAUUuaM0wCkpc0ZoASlxRmkzQAtFJmlzSAKKSimAtFJS0AFFFFAC0lFFABS0lLSAKKSigYtFJS5oAKKTNLQAUUYpKAFopMUUALmiijFABRRRQAtFJQKAFpabRQA7NGabS8UDFzRmkyKKAFzRSUlADqKTNGaAFzRmkooAWikooAXNFFJQAUUUZoAXNGaSigBaCKM0uaAG4opd3tR1oASjFLijFAhMUUtFACUlLikIoAKSlpKAFyaM0lFAC5opKWgAoox70UDCiiigQlGKdSZ9qAExRilzRQAlJS0lABRRSUALRmkooELmjNJRQAuaM0lFAC0UlJzTAUmikooAU00mlzSUAIcUlOxSYoEJgetGKXFGB6UDExS4560tFABQaOKOKADNGaQikIoAWloFFAgooooAKKKKACiiigAooooAKKKKACiiigAooooAKKM0UALRSUUALRRRQAUUtFAxKKKKBBRRRQAUUtJQMWiikoAKKKKBBRRRQAUUUUALRSUUALRRRQAUlLRQAUUUUAFJS0UAJS0lFAC0tNpaBi0lGaKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAXNGabRQA6ikooAWikooAKKKWgAooooAKSlpMUALRSUtABRSUUALRSUUALmjNJRQAtFJRQAtFFFACUtJRQAtFJRQAtFJRQAtFJS0AJRS0UAFFFFABRRRQAUUUUAFFFFABRRRQAUtJRQAtFJRQAtGKSlFIApaTNGaBi0YpKKAFopMmjNAC5ozSUZoAXNFJkUUALSUtFACUtFJQAUUUUALSUtFABRRmigAooooAXNGabRmgB2aSkooAdRSZpKAHcUZFNpKAH5FFNooAdRk0lGaADNGfSjPtRmgAyaKN1GaACikzRmgAoopKAHCim0UALRSUUALS8U2loADRRSUALmlzSUlAC0UmaM0ALmkzRmjigAoopKAFxRSfhS5oEJS0ZFGaAEozS0mKYBmijFGKAEopaSgBKKGFJkjrQAuaSkzRmgQ6ikzRmgBaKTNKKBhRRRQAlIaU0hoAdRRRQIKKKKACiiigAooooAKKSigBaKKKACiiigAooooAKSiigApaKSgBaWkooAWikooAWiiigAooooAM0UUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUALRSUUALSUUUAFFFFABRRSUALRRRQAUUUUALRSUtABRRRQMKKKKACiiigAooooEFFFJQMWikpaACiiigQlFLRQAUlLSUDFopKWgQUUUUAFFFFAwpaSigBaSiigQUUUlAxaKKKACiiigAooooAWikpaACiikoAWiiigApKKKACiiigBaKKSgAooooAWkoooAWikooAWiiigAoopKAFopKWgAooooAKKKKACilooASilxSUAFFLSUAFFFFIApaSigBaX8abRQMdmkzSUUBcdxRxSUUALRSUUALSUUUwCiiigQUUlFIBaKSlpgFFFFABRSUUALS4ptLSGGKKKKACiiigAoopKBBRRRQAUUUUALRSUZoAWkoooAWkoooAM0UUYpgFJS4oxSASilopgJRRRQAUUUUAFLmkooAWkoooAWkoNJQAtFJS0ABpKWigBKTFLRQA0ikpxpDQISjFKKKADFLikooGLRSUtACUUGigQtFFFABSUtJQAtFJS0AFJS0lABRRRQAUUtFACUtFFABSUtJQAUUtFACUUtFABRRRQAUUUUAFLSUUALRSUUALRRRQAlFFFABS0lLQAUtJRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAlLRRQAUUUUAFFFFABRRRQAtFJS0AFFFFAwooooEFFFFABSUtFACUUUUDFooooAKKKKACkpaKAEopaSgAopaKBCUUtJQAUUtFABRRRQAlFFFABS0lLQMKKKKACjFFFABS0maM0ALRSUtABSUUtACUUtFACUUtFACUUUUAFFJRQAtFFFABRRS0AJS0UlABRRRQAUUUUAFFFFAC0UlFAC0tJRQAtJRRQAtJRRQAUUUUAFFFFABS0lLQAUlLRQACikopALRSUUDFzRmkooAWikpaAEoxS0lABRRS0CEpaSlpgJRRRQAlLRRQAUZoooAM0uabRQFxaWm5ooAWiiikAUUUUAIaKWkoAKWkozTAWkpc0UAFFJRQAtGaSloAKSlpKACiiigAopKWgApKWkoAWikooAWkooJoAKKKSgBaTNFFABmikooAM0Z9qKKBC0UUUDEoxS0hoAKKKKBBSUUUALRRRQAUUtJQAUUUUAFFFFABRRRQAUtJRQAtHaiigAooooAKKKKACiiigAoopKAFooooAKKKKACiiigAooooAKKKKAClpKKACgUUUALRSUUALRSUUALRSUtABRSUtABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAtJRRQAtFJRQMWikooELSUUUAFLSUUAFLRSUAFLSUtAwopKWgQUlFFAxaKKKACikooAWlpKKACikpaACiiigApKWkoAKWiigBKWiigBKKWkoAKWkooAWiiigAooooAKWkooAKMUUUAJRS0UAFFFFABS0lFABRS0lABRRRQAUUtJQAUUUUAFFFFAC0UmaKAFooooAKKKSgBaKSigBaKKKACiiigAooooAKKKSgBaKKKACiikoAWgUlFAC0UlLQAtJRRQAtJRRSAKKSimAtFJRQAtFJS0ABpKKKACkpaKAEpaSjvQAtLTaKAFooooAKKDRQAUUUUAFFFFABRSUUALmkoooAKKKSgBaWkooAU0lFFABRRxSUALRQKKACiikoAWkoooASig0UCEooNFAC0UlFAC0tJRQAppKKKBiUlLRQIWiiimAUUUUgCiiigAooooAKWkooAKKKKAClpKKAFooooAKKSigBaSlpKAFpKKWgAooooAKKKKACiiigAooooAKKKBQAUUUUAFFFFAAaKKKACiiigAooooAKWkooAWiiigAoopKAFopKKAFooooASilooAKKKSgBaKSloAKKKSgBaKSloAKKKKAEpaKKACiiigAooooAKKKKACiiigApaSigBaKKSgAooooAKKKKACiiigAooooAKKKKAClpKWgYUUUlABRS0lABRS0lABS0lFAC0lFBoAKKSloELRSUUDFopKKBC0UUUDCiiigQUUUUDCikooAWiiigAoopKAFopKWgAooooAKWkooAKKKKACiiigAooooAKKKKAFopBRQAUUUUALSUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUlLQAUUUUAFFFFABS5ptFADqSkpaACkpaKAEopaKACiiigBKWkxRQAUUUUALRSZooAWikzRmgAoooNABSGlooASiiigAooooEFFJS0AFFFFAwooooAKSjNFABikpaKBCUUUtACUtFFACUUUUAFLSUUALRSUUALRRRTAKKKKQBRRRQAUUUUAFFFFAC0UlFAC0UlLQAUlLRQAlLRRQAUUUlABS0UUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUALRRRQAUUGkoAWkoooAWkoooAKBRRQAtBopKAClpKWgAooooAKKKKADvRRRQAUUUUAFLSUUALRSUUAFFFFABS0UlABRRRQAUUUUAFAoooAKKKKACiiigAooooAKWkooAWkooNABRRRQAlFLRQAUUUUAFFFFAC0lFFABS0lFAC0lFFABRRRQAUUUUAFFFFABRRRQAUUUUDFopKKBC0UlFAxaKKSgBaKSloAKKSloAKKKKACiiigAooooAKKKKACiiigAooooAKKKSgBaKSloASloooAKSiigBaKSigAooooEFFFFAwooooAKWkozQAtJRRQAUUUUAFFFFAgpKWkoGFFFFAhaKSigYtFJS0AFFFFABSUtFACUUtJQISilooAKSiigAooooAKKKKACkpaSgAopaKAEpaKKAEopaKAEooNJQA6iikoAWkoopgLRRRSAKKKKACiiigAooooAKKKKAFopKKACiiigBaSiigAooooAWikooAWikooAKBRRQAtFJRQAtFJRQAtFJS0AFFJRQAtFFJQAtFFJQAtJRRQAtFJRQAtFJRQAtFJS0AFFJRQAtFJRQAtLSUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFGaKKACiiigBaKSigBaKSloAKKKKACikpaAEpaSloAKKKKACiiigAoopKAFopKWgAooooAKKKKACiikoAWikooAWikooAWikpaACikpaACiiigAopKKAFoozRQAUUUlAC0UlFAC0UUUAFFFFABRRRQAUUUUAFFFLQAlFFFABRRRQAUUlLQAUUUUDCiiigQUUUUAFFFFABRRSUALRRRQAUUUlADqSkpaBi0lJmloAKKSloEFLSUUDCiiigQtJRRQMKKKKBBRRRQAUlLRQAlLRSUALRSUUALRSUUDFopKKAFpKKKBBRS0lABRRRQAUUUlAC0UmaWgAoozRQAUUUUAFFFJQAUUUUAFFFJQAtFFFABSUtJQAUtJS0AFFFJQAtFJRQAGkpaKAFpKKKACiiigBaKKKYBRRRSAKKKKACiiigAooooAKKKKYBSUUUgA0tFFABRRRQAUUUUAFFFFABQKKKACkoooAWgUUUAFLRRQAlAoooAKKKKACiiigAooooAKDRRQAUUUUALSUUUABooooAKKKKACloooATvS0UUAHaiiigBKWiigAooooASloooAKKKKACkoooAKWiigAooooAKKKKAFpKKKACiiigAoFFFACmjtRRQAUUUUAJRRRQAUUUUAFLRRQAUlFFABRRRQAUUUUAJS0UUAAooooAKO9FFAC0UUUAJSUUUALRRRQAUUUUAJSiiigBaTvRRQAtFFFABRRRQAUUUUAAooooAWkoooADRRRQAlFFFABRRRQAtFFFABRRRQAUUUUAJRRRQAtFFFAwooooEJQKKKBhSCiigQtFFFABS0UUAFFFFAwpKKKAFooooEFJRRQAUtFFABRRRQAlFFFABRRRQAUUUUAFFFFAC0neiigANFFFACUd6KKACiiigApaKKACg0UUAJRRRQAUUUUAJ3paKKACkoooAWkoooAKKKKAA0UUUAJQKKKAFooopgf/Z";

const BGS = [
  { id: "embersky", label: "Ember Sunset",
    css: "radial-gradient(ellipse 60% 22% at 62% 78%, rgba(255,120,50,.35), transparent 70%), linear-gradient(180deg,#070404 0%,#0d0605 48%,#25100a 66%,#57200f 78%,#7a2f12 84%,#1a0c08 92%,#070404 100%)" },
  { id: "topo", label: "Night Topo",
    css: "repeating-radial-gradient(circle at 28% 42%, rgba(255,90,50,.06) 0 1px, transparent 1px 42px), repeating-radial-gradient(circle at 72% 30%, rgba(255,140,60,.05) 0 1px, transparent 1px 56px), radial-gradient(ellipse 70% 45% at 50% 30%, rgba(120,40,20,.25), transparent 70%), #060303" },
  { id: "glacier", label: "Brass Lantern",
    css: "radial-gradient(ellipse 70% 40% at 50% 70%, rgba(201,168,106,.18), transparent 70%), linear-gradient(180deg,#0b0806 0%,#1a1108 55%,#140d06 78%,#0a0604 100%)" },
  { id: "aurora", label: "Foundry Smoke",
    css: "radial-gradient(1.5px 1.5px at 20% 25%, rgba(255,196,128,.45), transparent 2px), radial-gradient(1.5px 1.5px at 65% 15%, rgba(255,178,102,.38), transparent 2px), radial-gradient(2px 2px at 85% 35%, rgba(255,208,148,.4), transparent 2.5px), radial-gradient(ellipse 60% 35% at 50% 60%, rgba(176,113,79,.24), transparent 70%), linear-gradient(180deg,#0c0806 0%,#1b120b 55%,#0d0806 100%)" },
];

/* ---------- DEMO DATA (shown until SYNC) ---------- */

const DEMO = {
  voicemails: [
    { from: "(701) 555-0142", line: "Pontoon", time: "8:41 PM", note: "", vm: "Looking at a 3-day pontoon rental for the weekend of the 18th — what's still open?" },
    { from: "(218) 555-0977", line: "Fishing", time: "6:12 PM", note: "Missed — no voicemail left.", vm: "" },
  ],
  emails: [
    { from: "FareHarbor", time: "9:03 PM", subject: "New booking — Open Water Guided · Jul 14 · party of 4" },
    { from: "Fair Hills Resort", time: "4:30 PM", subject: "Newsletter feature confirmed — FAIRHILLS06 in August issue" },
    { from: "Tech Camp parent", time: "2:14 PM", subject: "Can we switch from AM to PM session on Aug 3?" },
  ],
  events: [
    { time: "6:00 AM", title: "Guided Trip · Detroit Lake", detail: "4 GUESTS" },
    { time: "2:00 PM", title: "Pontoon turnover", detail: "SLIP 3" },
  ],
};

/* ---------- CLAUDE API HELPERS ---------- */

/* Where Ember sends its Claude traffic. Production sets the same-origin Pages route in
   build.mjs. Local preview also remains same-origin and fails honestly without a gateway;
   the browser never receives an Anthropic or Worker destination. */
const BUILD_STAMP = "__EMBER_BUILD__".startsWith("__") ? "dev" : "__EMBER_BUILD__";

const API_ENDPOINT =
  (typeof window !== "undefined" && window.EMBER_API_PROXY) || "/api/messages";
// The Worker's data-free credential check: it refreshes each connector's token but
// never calls a tool or reads a record. Same-origin sibling of /api/messages.
const STATUS_ENDPOINT = /\/messages$/.test(API_ENDPOINT)
  ? API_ENDPOINT.replace(/\/messages$/, "/connectors/status")
  : "/api/connectors/status";

// Each OPS feed and the one connector that fills it. Sync is per feed: a dead Quo
// used to throw away perfectly good Gmail and Calendar results (reproduced live
// 2026-10-15 — status showed gmail/calendar/gdrive connected, quo offline, and every
// panel stayed on the demo preview).
const OPS_FEEDS = [
  { server: "quo",      key: "voicemails", label: "Quo",      what: "calls and voicemail" },
  { server: "gmail",    key: "emails",     label: "Gmail",    what: "email" },
  { server: "calendar", key: "events",     label: "Calendar", what: "schedule" },
];
// LIVE WEATHER (2026-11-14). Brady asked for Ember to "check the weather on a daily
// basis" and chose the National Weather Service ("NWS"): free, no key, the official
// forecast and alerts. The Worker's /api/weather returns one small report for Detroit
// Lakes; it rides in the chat context, so a weather question is answered from real
// data with no connector round trip, and "Brief my day" opens with a weather line.
// No report means Ember says she can't see the forecast. She never guesses.
const WEATHER_ENDPOINT = STATUS_ENDPOINT.replace(/\/connectors\/status$/, "/weather");
const WEATHER_FRESH_MS = 10 * 60 * 1000, WEATHER_USABLE_MS = 90 * 60 * 1000, WEATHER_WAIT_MS = 6000;
const WEATHER_Q = /\b(weather|forecasts?|temperatures?|temps?|degrees|wind(?:y|s)?|gusts?|rain(?:ing|y|s)?|snow(?:ing|y|s)?|sleet|hail|storms?|thunder(?:storms?)?|lightning|sunny|cloud(?:y|s)|fog(?:gy)?|humid(?:ity)?|freez(?:e|ing)|frost|wind ?chill|heat index|advisor(?:y|ies)|radar)\b|\b(?:how|what)(?:'s| is| does) it (?:look(?:ing)? )?(?:like )?outside\b/i;
const BRIEF_Q = /\bbrief (?:me|my)\b/i;
const weatherStore = { report: null, at: 0, pending: null };
function validWeather(d) {
  return d && typeof d === "object" && typeof d.place === "string" && typeof d.fetchedAt === "string" &&
    Array.isArray(d.periods) && d.periods.length > 0 && d.periods.every((p) => p && typeof p.name === "string" && Number.isFinite(p.temp)) &&
    Array.isArray(d.hours) && Array.isArray(d.alerts);
}
const weatherAge = () => weatherStore.report ? Date.now() - weatherStore.at : Infinity;
function loadWeather() {
  if (weatherStore.pending) return weatherStore.pending;
  weatherStore.pending = (async () => {
    try {
      const res = await fetch(WEATHER_ENDPOINT, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: "{}", signal: AbortSignal.timeout(WEATHER_WAIT_MS) });
      const data = res.ok ? await res.json() : null;
      if (validWeather(data)) { weatherStore.report = data; weatherStore.at = Date.now(); }
    } catch {}
    weatherStore.pending = null;
    return weatherStore.report;
  })();
  return weatherStore.pending;
}
const chicagoClock = (iso, withDay) => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? new Date(t).toLocaleString("en-US", { timeZone: "America/Chicago", ...(withDay ? { weekday: "short" } : {}), hour: "numeric", minute: "2-digit" }) : "";
};
// Spoken turns only (Brady's complaint was about the voice). Earlier wording ("ONE
// sentence, the headline only") made stand-in models answer a wind or pontoon question
// with the day's generic 7-10 mph headline while the hourly rows showed 13-14 mph now,
// and answer "the next few days" with today only; this asks for the question's answer.
const WEATHER_VOICE_RULE = "\nWeather by voice: answer the question asked in one or two short sentences, leading with any active alert. A general question gets the headline: sky, high or low, wind, rain chance. For wind, boating or fishing, use the hourly rows to give the wind now and when it changes, as one or two times, never a list. \"The next few days\" gets one short clause per day, at most 3 days. Read hours out only when Brady asks for the hourly forecast, and then at most 3.";
function weatherContext(voice = false) {
  const r = weatherStore.report;
  if (!r || weatherAge() > WEATHER_USABLE_MS) {
    return "\nLIVE WEATHER: unavailable right now (the National Weather Service lookup did not answer). If asked about weather, wind or outdoor conditions, say you can't see the forecast right now. Never guess weather.";
  }
  const text = (v, max) => String(v ?? "").replace(/\s+/g, " ").slice(0, max);
  const pct = (v) => Number.isFinite(v) ? `, precip ${v}%` : "";
  const periods = r.periods.slice(0, 6).map((p) =>
    `${text(p.name, 24)} (${p.day === false ? "low" : "high"} ${p.temp}°${p.unit === "C" ? "C" : "F"}${p.wind ? `, wind ${text(p.wind, 30)}` : ""}${pct(p.pop)}): ${text(p.detail || p.short, 260)}`);
  const hours = r.hours.slice(0, 12).map((h) => {
    const at = Date.parse(h.at);
    const label = Number.isFinite(at) ? new Date(at).toLocaleString("en-US", { timeZone: "America/Chicago", hour: "numeric" }) : "";
    return label && Number.isFinite(h.temp) ? `${label} ${h.temp}°${h.wind ? ` ${text(h.wind, 20)}` : ""}${Number.isFinite(h.pop) ? ` ${h.pop}%` : ""}` : null;
  }).filter(Boolean);
  const alerts = r.alertsChecked === false ? "not checked (the alert lookup failed); do not say there are none."
    : !r.alerts.length ? "none active."
    : r.alerts.slice(0, 5).map((a) => `${text(a.event, 60)}${a.severity ? ` (${text(a.severity, 12)})` : ""}${a.ends ? ` until ${chicagoClock(a.ends, true)}` : ""}${a.headline ? `: ${text(a.headline, 220)}` : ""}`).join(" | ");
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(r.fetchedAt)) / 60000));
  return `\nLIVE WEATHER: ${text(r.source || "National Weather Service", 40)} forecast for ${text(r.place, 40)}, fetched ${chicagoClock(r.fetchedAt)} Central${r.updatedAt ? ` (forecast issued ${chicagoClock(r.updatedAt, true)})` : ""}.${r.stale || mins > 30 ? ` This copy is about ${mins} minutes old; say so if asked.` : ""}
${periods.join("\n")}${hours.length ? `\nHourly (time, temp, wind, precip chance): ${hours.join("; ")}` : ""}
Weather alerts: ${alerts}
Weather rules: answer weather, wind and outdoor-conditions questions only from this block. It covers through ${text(r.periods[Math.min(5, r.periods.length - 1)].name, 24)}; for anything later or not listed here, say this forecast doesn't cover it. Never invent conditions. Bring weather up only when asked, in a daily brief, or when an active alert matters to what Brady asked.${voice ? WEATHER_VOICE_RULE : ""}`;
}
// Signed-in Ember starts a fresh sign-in here; the Worker saves the new grant itself.
const RECONNECT_ENDPOINT = STATUS_ENDPOINT.replace(/\/status$/, "/reconnect");
const STATUS_CONNECTORS = ["quo", "gmail", "calendar", "gdrive"];
const CONNECTOR_ISSUE_TEXT = {
  setup_required: "setup incomplete",
  reconnect_required: "needs a new sign-in",
  temporarily_unavailable: "temporarily unavailable — try Sync again",
};
// Why the token owner stopped, in Brady's words. Fixed codes from the Worker only.
const CONNECTOR_FAILURE_TEXT = {
  provider_rejected: "the provider refused the saved sign-in",
  rate_limited: "the provider asked Ember to wait",
  no_reply: "the provider did not answer a renewal",
  provider_error: "the provider returned an error during a renewal",
  bad_reply: "the provider sent an unreadable renewal",
  interrupted: "a renewal was interrupted",
};
const RECONNECTABLE = new Set(["reconnect_required", "setup_required"]);
const PROVIDER_OF = { quo: "quo", gmail: "google", calendar: "google", gdrive: "google" };
// Returning to the tab re-syncs once the panels are older than this.
const OPS_STALE_MS = 15 * 60 * 1000;

// "connected" proves only that a token could be minted, not a full MCP handshake —
// so it decides which connectors are worth asking for, and the tool results still
// decide which panels may change. Unreachable route → null, and sync asks for all.
async function fetchConnectorStatus() {
  try {
    const res = await fetch(STATUS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ connectors: STATUS_CONNECTORS }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const c = data?.connectors;
    if (!c || typeof c !== "object") return null;
    const connectors = Object.fromEntries(STATUS_CONNECTORS.map((n) =>
      [n, c[n] === "connected" ? "connected" : c[n] === "offline" ? "offline" : "unknown"]));
    // Ignore unknown fields/reasons: raw provider errors never become UI copy.
    const issues = Object.fromEntries(STATUS_CONNECTORS.filter((n) => connectors[n] === "offline" &&
      Object.hasOwn(CONNECTOR_ISSUE_TEXT, data.issues?.[n])).map((n) => [n, data.issues[n]]));
    const failures = Object.fromEntries(STATUS_CONNECTORS.filter((n) => connectors[n] === "offline" &&
      Object.hasOwn(CONNECTOR_FAILURE_TEXT, data.health?.[n]?.failure)).map((n) => [n, data.health[n].failure]));
    return { connectors, issues, failures };
  } catch (e) {
    return null;
  }
}

// Chat's connector warning names what was actually missing. The old blanket line
// ("Live business data was not checked") appeared above a triage reply that listed
// real Gmail on 2026-10-15: only Quo was down, Gmail and Calendar were read.
function degradedChatNote(status) {
  const off = status ? OPS_FEEDS.filter((f) => status[f.server] === "offline") : [];
  if (off.length && off.length < OPS_FEEDS.length) {
    return `${listNames(off.map((f) => f.label))} ${off.length === 1 ? "is" : "are"} offline — ${listNames(off.map((f) => f.what))} not checked in this reply.`;
  }
  return "Connectors unavailable — this reply uses conversation context only. Live business data was not checked.";
}

// Midnight in America/Chicago, `days` after today's Chicago date, as an ISO
// instant. 06:00Z is midnight CST; the Chicago hour shown at that instant (0 in
// winter, 1 in summer) is exactly how far past midnight it is.
// YYYY-MM-DD of an instant in Detroit Lakes.
function chicagoDayKey(time) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(time);
}

// A model returned "no subject returned" as a subject on 2026-11-08. A placeholder
// is not a subject: show the honest fallback instead.
function cleanSubject(value) {
  const text = typeof value === "string" ? value.trim() : "";
  return /^[([]?\s*(no|missing|empty)\s+subject(\s+(line|returned|available|provided))?\s*[)\].]?$/i.test(text) ? "" : text;
}

// The Schedule panel spans today AND tomorrow, so every row names its day and the
// upcoming events come first: at night, today's finished events used to fill the
// four visible rows and hide tomorrow (2026-11-08).
function orderEvents(events, now = new Date()) {
  const today = chicagoDayKey(now);
  const tomorrow = chicagoDayKey(new Date(now.getTime() + 86400000));
  const rows = events.map((e, i) => {
    const start = Date.parse(e?.start);
    if (!Number.isFinite(start)) return { e, i, start: null };
    const key = chicagoDayKey(start);
    const day = key === today ? "Today" : key === tomorrow ? "Tomorrow"
      : new Date(start).toLocaleDateString("en-US", { timeZone: "America/Chicago", weekday: "short" });
    return { e: { ...e, day }, i, start };
  });
  const rank = (r) => (r.start === null ? 1 : r.start < now.getTime() - 3600000 ? 2 : 0);
  return rows.sort((a, b) => rank(a) - rank(b) || (a.start ?? 0) - (b.start ?? 0) || a.i - b.i).map((r) => r.e);
}

function normalizeFeed(key, list, now) {
  if (key === "emails") return list.map((m) => ({ ...m, subject: cleanSubject(m?.subject) }));
  if (key === "events") return orderEvents(list, now);
  return list;
}

function chicagoMidnightISO(now, days) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now).map((p) => [p.type, p.value]));
  const guess = Date.UTC(+parts.year, +parts.month - 1, +parts.day + days, 6);
  const hour = +new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", hourCycle: "h23" }).format(guess);
  return new Date(guess - hour * 3600 * 1000).toISOString();
}

function listNames(names) {
  return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function responseError(data, fallback) {
  return typeof data?.error === "string" ? data.error : data?.error?.message || data?.message || fallback;
}

// Web results are distinct from private connector evidence. Never persist raw
// pages, queries, cited excerpts or encrypted provider fields in chat history.
function webSource(item) {
  if (typeof item?.url !== "string" || item.url.length > 4096) return null;
  try {
    const url = new URL(item.url);
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password) return null;
    const title = typeof item.title === "string" ? item.title.trim().slice(0, 160) : "";
    return { url: url.href, title: title || url.hostname };
  } catch { return null; }
}

function webEvidence() {
  const cited = new Map(), pages = [], hits = new Map();
  let attempted = false, failed = false;
  function citation(c) {
    const source = c?.type === "web_search_result_location" ? webSource(c)
      : Number.isInteger(c?.document_index) ? pages[c.document_index] : null;
    if (source) cited.set(source.url, source);
  }
  function block(b) {
    if (b?.type === "server_tool_use" && ["web_search","web_fetch"].includes(b.name)) attempted = true;
    if (b?.type === "web_search_tool_result") {
      attempted = true;
      if (!Array.isArray(b.content)) failed = true;
      else for (const hit of b.content) {
        const source = hit?.type === "web_search_result" && webSource(hit);
        if (source) hits.set(source.url, source);
      }
    }
    if (b?.type === "web_fetch_tool_result") {
      attempted = true;
      const result = b.content;
      if (result?.type === "web_fetch_result" && result.content?.type === "document") {
        pages.push(webSource({ url: result.url, title: result.content.title }));
      } else failed = true;
    }
    if (b?.type === "text" && Array.isArray(b.citations)) b.citations.forEach(citation);
  }
  function summary() {
    // Preserve the distinction between cited and merely retrieved pages.
    const opened = new Map(pages.filter(Boolean).map(p => [p.url, p]));
    const sources = cited.size ? cited : opened.size ? opened : hits;
    return { attempted, failed, sources: [...sources.values()].slice(0, 32),
      label: cited.size ? "Sources" : opened.size ? "Pages opened" : "Search results" };
  }
  return { block, citation, summary, get attempted() { return attempted; } };
}

// True only for "this model ID does not exist": the provider names the ID it refused,
// and an older copy of Ember's own Worker answers "Model not allowed."
function modelUnknown(data, id) {
  const text = [data?.error?.message, data?.error, data?.message].find((v) => typeof v === "string") || "";
  return /^model not allowed\.?$/i.test(text.trim()) || (/\bmodel\b/i.test(text) && text.includes(id));
}

async function callClaude(messages, { research = false, useTools = true, model = DEFAULT_MODEL, servers, maxTokens, effort, onDelta, onMeta, onTool, signal } = {}) {
  // Thinking-capable models (Opus 5) bill their reasoning AND tool round-trips
  // against max_tokens. 1000 ran out before the first word of a tool-using
  // answer was written — reproduced live 2026-08-26: stop_reason max_tokens,
  // four successful tool calls, zero text.
  // 8000 by default (was 3000): the current models always think first, and
  // Caption Studio and the Drive librarian pass no budget of their own.
  const body = { model: modelsRefused.has(model) ? MODEL_PREVIOUS[model] : model, max_tokens: maxTokens || 8000, messages };
  // "deep" asks the Worker for its larger search budget; anything else is the everyday one.
  if (research) body.web_research = research === "deep" ? "deep" : true;
  const attached = servers || MCP_SERVERS;
  if (useTools && attached.length) body.mcp_servers = attached;
  // Real speed dial: pass the picked effort to models that accept it. Calls that
  // pick none get an explicit medium, so the level never depends on a model default.
  if (EFFORT_MODELS.test(model)) body.output_config = { effort: effort || "medium" };
  // Streaming is requested, never assumed: if the server answers with plain
  // JSON anyway (test stubs, older proxy), the JSON path below still works.
  if (onDelta) body.stream = true;
  const post = async () => {
    try {
      return await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal,
      });
    } catch (e) {
      if (signal?.aborted || e.name === "AbortError") throw e;
      // Network-level failure: CORS rejection hosted, or the proxy is down.
      throw new Error("Can't reach Ember's same-origin gateway. Check the hosted deployment and try again.");
    }
  };
  let res = await post(), refusal;
  // The one automatic model change: the ID itself was refused, so nothing ran.
  if ((res.status === 400 || res.status === 404) && MODEL_PREVIOUS[body.model]) {
    try { refusal = await res.json(); } catch {}
    if (modelUnknown(refusal, body.model)) {
      modelsRefused.add(body.model);
      body.model = MODEL_PREVIOUS[body.model]; refusal = undefined;
      res = await post();
    }
  }
  const degraded = res.headers.get("x-ember-connectors") === "degraded";
  const web = webEvidence();
  const webUnavailable = research && res.headers.get("x-ember-web") !== "enabled";
  onMeta?.({ degraded, webUnavailable });
  if (!res.ok) {
    let detail = refusal;
    if (!detail) try { detail = await res.json(); } catch {}
    throw new Error(responseError(detail, `Ember request failed (HTTP ${res.status}). Try again when the service is available.`));
  }
  const ctype = (res.headers.get("content-type") || "").toLowerCase();
  if (!ctype.includes("text/event-stream")) {
    let data;
    try { data = await res.json(); }
    catch (e) {
      if (signal?.aborted || e.name === "AbortError") throw e;
      throw new Error("Ember received an unreadable reply. Please retry.");
    }
    if (data?.error || data?.type === "error") throw new Error(responseError(data, "The model could not finish this reply."));
    if (!data || typeof data !== "object") throw new Error("Ember received an invalid reply.");
    if (Array.isArray(data.content)) data.content.forEach(web.block);
    return { ...data, _web: web.summary(), _connectorsDegraded: degraded };
  }
  if (!res.body) throw new Error("The reply stream was empty. Please retry.");
  // SSE frames can cross byte/chunk boundaries and contain multiple data lines.
  // Only a message_stop marks success; an EOF or error is never a finished answer.
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let text = "";
  let sawText = false, afterTool = false;
  let eventName = "", dataLines = [], stopped = false, stopReason = null, servedModel = null;
  // Connector calls and results stream as their own blocks. They are kept (minus
  // their payloads) so a caller can tell a real lookup from an answer from memory.
  const toolBlocks = [];
  const dispatch = () => {
    const data = dataLines.join("\n");
    const name = eventName;
    eventName = ""; dataLines = [];
    if (!data.trim() && name !== "error") return;
    let ev = {};
    try { if (data.trim()) ev = JSON.parse(data); }
    catch { throw new Error("Ember received a malformed reply stream. Please retry."); }
    if (name === "error" || ev.type === "error" || ev.error) {
      throw new Error(responseError(ev, "The model reported a streaming error. Please retry."));
    }
    if (ev.type === "content_block_start") {
      const block = ev.content_block;
      web.block(block);
      if (block?.type?.endsWith("_tool_result")) afterTool = true;
      if (block?.type === "server_tool_use" && ["web_search","web_fetch"].includes(block.name)) {
        onTool?.({ type: block.type, name: block.name });
      }
    }
    if (ev.type === "content_block_delta" && ev.delta?.type === "citations_delta") web.citation(ev.delta.citation);
    if (ev.type === "content_block_start" && /^mcp_tool_(use|result)$/.test(ev.content_block?.type || "")) {
      const b = ev.content_block;
      const block = b.type === "mcp_tool_use"
        ? { type: b.type, id: b.id, name: b.name, server_name: b.server_name }
        : { type: b.type, tool_use_id: b.tool_use_id, is_error: b.is_error === true };
      toolBlocks.push(block); onTool?.(block);
    }
    if (ev.type === "content_block_start" && ev.content_block?.type === "text") {
      if (sawText && text && (!web.attempted || afterTool) && !text.endsWith("\n")) text += "\n";
      afterTool = false;
      sawText = true;
      text += ev.content_block.text || "";
      if (text) onDelta?.(text);
    } else if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") {
      if (typeof ev.delta.text !== "string") throw new Error("Ember received an invalid text fragment.");
      text += ev.delta.text;
      onDelta?.(text);
    }
    if (ev.type === "message_start" && typeof ev.message?.model === "string") servedModel = ev.message.model;
    if (ev.delta?.stop_reason) stopReason = ev.delta.stop_reason;
    if (ev.message?.stop_reason) stopReason = ev.message.stop_reason;
    if (ev.type === "message_stop") stopped = true;
  };
  const line = (value) => {
    const s = value.endsWith("\r") ? value.slice(0, -1) : value;
    if (!s) { dispatch(); return; }
    if (s.startsWith(":")) return;
    const colon = s.indexOf(":");
    const field = colon < 0 ? s : s.slice(0, colon);
    let valueText = colon < 0 ? "" : s.slice(colon + 1);
    if (valueText.startsWith(" ")) valueText = valueText.slice(1);
    if (field === "event") eventName = valueText;
    if (field === "data") dataLines.push(valueText);
  };
  const abort = () => { void reader.cancel().catch(() => {}); };
  signal?.addEventListener("abort", abort, { once: true });
  try {
    while (!stopped) {
      if (signal?.aborted) throw new DOMException("Reply stopped.", "AbortError");
      let chunk;
      try { chunk = await reader.read(); }
      catch (e) {
        if (signal?.aborted || e?.name === "AbortError") throw e;
        throw new Error("The reply connection was interrupted. The partial reply is shown; retry when ready.");
      }
      const { done, value } = chunk;
      if (signal?.aborted) throw new DOMException("Reply stopped.", "AbortError");
      buf += done ? dec.decode() : dec.decode(value, { stream: true });
      let end;
      while (!stopped && (end = buf.indexOf("\n")) >= 0) {
        line(buf.slice(0, end)); buf = buf.slice(end + 1);
      }
      if (done) {
        if (!stopped && buf) line(buf);
        if (!stopped && (dataLines.length || eventName)) dispatch();
        break;
      }
    }
    if (!stopped) throw new Error("The connection ended before the reply finished. The partial reply is shown; retry when ready.");
    return { content: [...toolBlocks, { type: "text", text }], stop_reason: stopReason, model: servedModel, _streamed: true, _web: web.summary(), _connectorsDegraded: degraded };
  } finally {
    signal?.removeEventListener("abort", abort);
    void reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

const chatId = () => globalThis.crypto?.randomUUID?.() || `chat-${Date.now()}-${Math.random().toString(36).slice(2)}`;
function validChatMessages(raw) {
  if (!Array.isArray(raw)) return [];
  const ids = new Set();
  return raw.filter((m) => m && ["user", "assistant"].includes(m.role) &&
    typeof m.content === "string" && m.content.trim() && !m.streaming && !m.error &&
    (!m.status || m.status === "complete")).slice(-24).map((m) => {
      const id = typeof m.id === "string" && m.id && !ids.has(m.id) ? m.id : chatId();
      ids.add(id);
      const model = m.role === "assistant" && typeof m.model === "string" && /^claude-[a-z0-9-]+$/.test(m.model) ? m.model : undefined;
      const saved = { id, role: m.role, content: m.content, status: "complete" };
      if (model) saved.model = model;
      if (m.role === "assistant" && Array.isArray(m.sources) && m.sources.length) {
        saved.sources = m.sources.slice(0, 32).map(webSource).filter(Boolean);
        saved.sourceLabel = ["Sources", "Pages opened", "Search results"].includes(m.sourceLabel) ? m.sourceLabel : "Sources";
      }
      if (m.role === "assistant") {
        if (m.by === "commander" || m.by === "deputy") saved.by = m.by;      // which of the two men said it
        // Answered on the device, with no model; and what the answer changed on the board.
        if (m.local === true) saved.local = true;
        const actions = Array.isArray(m.actions) ? m.actions.filter((a) => typeof a === "string" && a.trim()).slice(0, 6).map((a) => a.trim().slice(0, 160)) : [];
        if (actions.length) saved.actions = actions;
      }
      return saved;
    });
}
// LIVE-DATA GUARD (2026-11-11). On 11-11 a spoken reply listed calendar events and
// birthdays, and a later reply admitted "the events and birthdays I listed were not
// from a real lookup". Workers Logs: that morning's spoken turns finished in 2.5-5 s,
// while every tool-using call that morning took 15-20 s; connectors were attached
// to every turn, so the model simply answered without calling them. The prompt's
// HARD RULE was not enough, so the rule is now enforced in code: a question about
// schedule, email, calls/texts or files must produce a real connector result in
// this turn, or Ember asks once more with an explicit instruction, and failing
// that says it could not check. Spoken turns hold Jenny until a result arrives.
const LIVE_DATA = [
  ["calendar", /\b(calendar|meetings?|appointments?|birthdays?|bookings?|reservations?|charters?|agenda)\b|\b(?:my|next|any|upcoming|today'?s|tomorrow'?s|this week'?s) (?:events?|trips?|plans?|schedule)\b|\b(?:am i|are we) (?:free|open|busy|booked)\b|\bwhat(?:'s| is) (?:on|happening|going on)\b|\b(?:today|tomorrow|tonight|this (?:morning|afternoon|evening|week|weekend)|next week)\b[^.?!]{0,30}\b(?:look|got|have|has|doing|going|happening|hold)\b|\b(?:what|how) (?:does|do|will|is|'s) (?:today|tomorrow|tonight|my (?:day|week|morning|afternoon|evening))\b|\b(?:do|did) i have (?:any(?:thing)?|something)\b|\bmy (?:day|week|weekend|morning|afternoon|evening) (?:look|going|hold)/i],
  ["email", /\b(e-?mails?|inbox|gmail)\b|\b(?:my|new|any|unread|recent|latest|last) mail\b/i],
  ["calls and texts", /\b(voicemails?|missed calls?|texted|quo)\b|\b(?:my|new|any|unread|recent|latest|last) (?:calls?|texts?|messages?|sms)\b|\b(?:who|anyone|anybody|someone|somebody) (?:called|call|texted|text|messaged)\b|\bdid (?:\w+ )?(?:call|text)\b/i],
  ["files", /\b(?:google\s+)?(?:drive|docs?|documents?|files?|spreadsheets?)\b|\bgoogle sheets\b|docs\.google\.com\/|\bhandoff log\b/i],
  ["messages", /\bwhat(?: did|'d) i miss\b|\bbrief (?:me|my)\b|\bcatch me up\b|\banything (?:new|urgent|important)\b/i],
];
// Drafting and how-to questions are not fact claims about Brady's data.
const LIVE_EXEMPT = /\b(draft|write|compose|rewrite|reword|polish|proofread|translate)\b|^\s*(how (?:do|can|would|should) (?:i|you)|what is an? |explain|define)\b/i;
// "How does tomorrow look for wind?" is a forecast question. The day words that make
// the loose calendar patterns fire are set aside for it; a real calendar word
// ("my trips", "am I free", "bookings") still asks for the calendar.
const DAY_WORDS = /\b(?:today|tomorrow|tonight|this (?:morning|afternoon|evening|week|weekend)|next week)\b/gi;
const FILE_FOLLOWUP = /\b(?:it|that|those|them|this one|the first|the second|same one|same connection|zapier)\b|^\s*(?:summari[sz]e|read|open|continue|go on)[.?!\s]*$/i;
function liveDataNeed(text, context = []) {
  if (LIVE_EXEMPT.test(text)) return null;
  if (WEATHER_Q.test(text)) text = text.replace(DAY_WORDS, " ");
  for (const [label, re] of LIVE_DATA) if (re.test(text)) return label;
  // Resolve "read it"/"try through Zapier" from recent user requests, never from
  // an assistant's unverified claim that it found or read a document.
  if (FILE_FOLLOWUP.test(text)) {
    for (const message of context.filter(m => m.role === "user").slice(-4).reverse()) {
      if (LIVE_DATA.find(([label]) => label === "files")[1].test(message.content)) return "files";
      if (!FILE_FOLLOWUP.test(message.content)) break;
    }
  }
  return null;
}
// CONNECTORS A SPOKEN QUESTION NEEDS (Ember 2.0). Workers Logs: the provider took
// 2.3 to 2.9 s to start answering with 3 or 4 connectors attached and 0.5 to 1.1 s
// with none, because it signs in to every attached connector first. With Fast replies
// on, a spoken turn attaches only what its words ask for, and none for "how far is a
// marathon". When the words did not show that a lookup is needed, the model says so
// with a marker ([[LOOKUP:calendar]]) that is never shown or spoken, and the question
// is asked once more with that connector. Typed chat keeps every connector.
const NEED_SERVERS = { calendar: ["calendar"], email: ["gmail"], "calls and texts": ["quo"], files: ["gdrive"], messages: ["quo", "gmail", "calendar"] };
function serversForNeeds(needs) {
  const names = new Set(needs.flatMap((need) => NEED_SERVERS[need] || []));
  return MCP_SERVERS.filter((server) => names.has(server.name));
}
// Every kind of private data the words ask for ("my email and my calendar"), not only
// the first one, which is what the live-data guard checks.
function liveDataNeeds(text, context = []) {
  const first = liveDataNeed(text, context);
  if (!first) return [];
  const plain = WEATHER_Q.test(text) ? text.replace(DAY_WORDS, " ") : text;
  return [...new Set([first, ...LIVE_DATA.filter(([, re]) => re.test(plain)).map(([label]) => label)])];
}
// Looser signs that the answer is in an account: "who am I fishing with tomorrow", "has
// Dan written back". These only attach a connector, so the model can look without asking
// first; unlike a need above, they never hold the answer or refuse one.
const LIKELY_DATA = [
  [["calendar"], /\b(?:do|am|are|have|did|will|can|could|should|when|where|what|who|how)\b[^.?!]{0,30}\b(?:i|we|i'm|we're)\b[^.?!]{0,45}\b(?:today|tonight|tomorrow|yesterday|this (?:morning|afternoon|evening|week|weekend|month)|next (?:week|weekend|month)|(?:sun|mon|tues|wednes|thurs|fri|satur)day)\b/i],
  [["calendar"], /\bwhen(?:'s| is| are| do| does) (?:my|our|the)\b|\bhow many (?:\w+ ){0,2}(?:trips?|rentals?|bookings?|guests?|clients?|classes|jobs?|houses?|turnovers?)\b/i],
  [["email", "calls and texts"], /\b(?:did|has|have|hear|heard|get|got|any(?:one|body|thing)?|is|was)\b[^.?!]{0,45}\b(?:back|repl(?:y|ied)|respond(?:ed)?|answer(?:ed)?|sent|send|confirm(?:ed)?|written|write|wrote|reach(?:ed)? out|message|messaged)\b/i],
  [["email"], /\be-?mail(?:ed|ing)\b/i],
  [["calls and texts"], /\b(?:called|calling)\b|\b(?:leave|left) (?:me )?(?:a |any )?(?:message|voicemail)/i],
  [["files"], /\b(?:our|my) (?:[\w-]+ ){0,2}(?:polic(?:y|ies)|pric(?:e|es|ing)|rates?|contract|waiver|runbook|proposal|agreement|insurance|checklist|spec|registry)\b|\bpricing engine\b|\bsource of truth\b/i],
];
const ASKS_FOR_WORDS = /^\s*(?:(?:please|can you|could you|help me)\s+)*(?:draft|write|compose|rewrite|reword|polish|proofread|translate|explain|define|how (?:do|can|would|should) (?:i|you)|what is an?)\b/i;
const likelyNeeds = (text) => ASKS_FOR_WORDS.test(text) || WEATHER_Q.test(text) ? [] : [...new Set(LIKELY_DATA.flatMap(([needs, re]) => (re.test(text) ? needs : [])))];
// "Nothing tomorrow" and "not yet" are facts about his accounts too.
const LIVE_NOTHING = /\b(?:wide open|you(?:'re| are) (?:free|clear|off|open)|nothing (?:on|going|scheduled|booked|planned|yet|new)|not yet|no one has|nobody has|no word|(?:has|have)n[’']t (?:replied|answered|written|called|sent|confirmed))\b/i;
/* VOICE 2.0 TEXT RULES — START (unit tested from source by .devtest/voice-2.test.mjs) */
const LOOKUP_NEED = { calendar: "calendar", email: "email", calls: "calls and texts", texts: "calls and texts", files: "files" };
const lookupNeed = (text) => LOOKUP_NEED[/\[\[\s*LOOKUP\s*:\s*(calendar|email|calls|texts|files)\b/i.exec(text)?.[1]?.toLowerCase()] || null;
// What a reader or listener may have of a reply. The board actions at its very end
// ("@@add: …") and a lookup marker are cut. The same characters higher up, in quoted
// mail or a code diff, are part of the answer. While the reply is still arriving, the
// first characters of either one are held back too.
function visibleReply(raw, final = false) {
  let text = String(raw);
  const lines = text.split("\n");
  let keep = lines.length;
  while (keep > 0 && (!lines[keep - 1].trim() || /^[ \t]*@@[a-z]+\b/i.test(lines[keep - 1]) || (!final && keep === lines.length && /^[ \t]*@(?:@\w*)?$/.test(lines[keep - 1])))) keep--;
  const action = lines.slice(keep).some((line) => line.trim());
  if (action) text = lines.slice(0, keep).join("\n");
  const marker = text.search(/\[\[\s*LOOKUP\b/i);
  if (marker >= 0) text = text.slice(0, marker);
  if (final || action || marker >= 0) return text;
  return text.replace(/\[(?:\[\s*(?:L(?:O(?:O(?:K(?:U)?)?)?)?)?)?$/i, "");
}
// Which model answers out loud. "auto" is Sonnet at Low, the quick one, unless he asks
// for more thought; then it is the model and effort picked for typed chat. "same" is his
// picked model at Low; a family name is that family's newest model at Low. With Fast
// replies off nothing is hurried: his picked model at his picked effort.
const VOICE_BRAINS = ["auto", "same", "haiku", "sonnet", "opus", "fable"];
const THINK_MORE = /\b(?:think (?:it over|hard|harder|carefully|deeply)|take your time|deep dive|dig (?:deep|deeper))\b/i;
function voiceModel(text, { brain, fast, model, effort }) {
  const family = MODELS.find((m) => m.label.toLowerCase() === brain);
  if (!fast) return { model: family?.id || model, effort };
  if (family) return { model: family.id, effort: "low" };
  if (brain === "same") return { model, effort: "low" };
  if (THINK_MORE.test(text)) return { model, effort };
  return { model: MODELS.find((m) => m.label === "Sonnet").id, effort: "low" };
}
// HOW LONG A PAUSE MEANS HE IS DONE. A flat 1.1 s was too long after "what's the wind
// tomorrow" and too short after "I need to call Mike and". Words that cannot end a
// sentence wait longer, a finished question or request goes sooner. Recognizers often
// leave punctuation out, so the words decide first.
const PAUSE_DONE_MS = 800, PAUSE_MS = 1100, PAUSE_SAVE_MS = 1500, PAUSE_MORE_MS = 1900;
const OPEN_END = /(?:^|\s)(?:and|but|because|cause|or|so|if|when|while|until|unless|although|though|than|then|plus|also|the|a|an|my|your|our|his|her|their|its|this next|i|i'm|im|we|they|um|umm|uh|uhh|er|erm|hmm|like|well|you know|i mean|kind of|sort of|let me see|let's see)$/;
const LEAN_END = /(?:^|\s)(?:to|with|for|of|at|from|in|on|into|about|by|as|between|around|near)$/;
const QUESTION_START = /^(?:what|whats|what's|when|whens|when's|where|wheres|where's|who|whos|who's|whose|why|how|hows|how's|which|is|are|am|was|were|do|does|did|can|could|will|would|should|have|has|had|any|anything|anyone)\b/;
const REQUEST_START = /^(?:tell|show|check|read|find|look|search|give|get|remind|add|play|open|close|call|text|draft|write|send|start|set|make|mark|log|note|save|put|list|explain|summari[sz]e|compare|plan|brief|catch|help|pick|book|move|cancel|turn)\b/;
function voicePause(text) {
  const raw = String(text || "").trim().toLowerCase().replace(/[’]/g, "'");
  if (!raw) return PAUSE_MS;
  if (/(?:[,:;…]|\.\.\.|\s?[-–—])$/.test(raw)) return PAUSE_MORE_MS;
  const words = raw.replace(/[.!?"')\]]+$/, "").trim();
  const start = words.replace(/^(?:(?:hey|hi|ok|okay|ember|please|alright|all right|and|so|well|um|uh|now)[,\s]+)+/, "");
  const asks = QUESTION_START.test(start), count = start.split(/\s+/).filter(Boolean).length;
  if (OPEN_END.test(words)) {
    // "What's the weather like" and "I think so" are finished.
    if (!(asks && /\slike$/.test(words)) && !/\b(?:think|hope|guess|say|said|told you) so$/.test(words)) return PAUSE_MORE_MS;
  }
  // "Who am I fishing with" may be finished; "I need to talk to" is not.
  if (LEAN_END.test(words)) return asks && count >= 4 ? PAUSE_MS : PAUSE_MORE_MS;
  if (raw.endsWith("?")) return PAUSE_DONE_MS;
  if (count >= 3 && (asks || REQUEST_START.test(start) || /[.!]$/.test(raw))) return PAUSE_DONE_MS;
  return PAUSE_MS;
}
// TALKING OVER HER. The second microphone hears him and, through the speakers, some of
// her. Browser echo cancellation removes most of that; these rules catch the rest by
// comparing what was heard with what she is saying right now.
const CUT_IN = /^(?:(?:hey|ok|okay|no)\s)?(?:stop|wait|hold on|hang on|ember|no)$/;
// Said alone, these ask her to be quiet; they are not a question to answer.
const HOLD_ONLY = /^(?:(?:hey|ok|okay|ember|wait|hold on|hang on|one (?:sec|second|moment|minute))[\s,.!]*)+$/i;
const NUMBER_WORDS = { zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12" };
const plainWord = (word) => { const w = word.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""); return NUMBER_WORDS[w] || w; };
function sameWord(a, b) {
  if (a === b) return true;
  const shorter = Math.min(a.length, b.length), allowed = shorter >= 7 ? 2 : shorter >= 4 ? 1 : 0;
  if (!allowed || Math.abs(a.length - b.length) > allowed) return false;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length] <= allowed;
}
// ONE SPELLING FOR BOTH SIDES (2026-12-28). A reply is written "14°, 12 mph, 3:30 PM"; the
// microphone hears "fourteen degrees, twelve miles an hour, three thirty". Compared as
// written, his own forecast looked like a stranger talking, and he stopped himself. Both
// sides are now turned into the same short words first. `end` is how many of the original
// words are used up by then, so what is left over can still be taken from the original.
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const TEENS = { ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const ORDINALS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, twentieth: 20, thirtieth: 30 };
const SHORT_FORMS = { oclock: "", mph: "miles per hour", ft: "feet", lb: "pounds", lbs: "pounds", hr: "hour", hrs: "hours", min: "minutes", mins: "minutes", vs: "versus", nw: "northwest", ne: "northeast", sw: "southwest", se: "southeast",
  mon: "monday", tue: "tuesday", tues: "tuesday", wed: "wednesday", thu: "thursday", thurs: "thursday", fri: "friday", jan: "january", feb: "february", mar: "march", apr: "april", aug: "august", sept: "september", oct: "october", nov: "november", dec: "december" };
function sayWords(text) {
  const out = [];
  String(text || "").trim().split(/\s+/).forEach((raw, i) => {
    const plain = raw.toLowerCase().replace(/^[^\p{L}\p{N}]*[-−](?=\d)/u, "minus ")
      .replace(/(\d),(?=\d{3})/g, "$1").replace(/(\d{1,2}):00/g, "$1").replace(/(\d):(?=\d\d)/g, "$1")
      .replace(/\$(\d[\d.]*)/g, "$1 dollars").replace(/(\d)\.(?=\d)/g, "$1 point ")
      .replace(/(^|\D)(\d{1,3})\s?[-–—]\s?(?=\d{1,3}(?![\d-]))/g, "$1$2 to ")
      .replace(/°\s?[fc]?\b|°/g, " degrees ").replace(/%/g, " percent ").replace(/&/g, " and ").replace(/(\d)(st|nd|rd|th)\b/g, "$1")
      .replace(/(\d)(?=[a-z])/g, "$1 ").replace(/([ap])\.m\b\.?/g, "$1m").replace(/([a-z])[-–—/](?=[a-z])/g, "$1 ");
    for (const piece of plain.split(/\s+/)) {
      const word = piece.replace(/[^\p{L}\p{N}]/gu, "");
      if (word) for (const w of (Object.hasOwn(SHORT_FORMS, word) ? SHORT_FORMS[word] : word).split(" ")) if (w) out.push({ w, end: i + 1 });
    }
  });
  // "Twenty two", "one hundred and five" and "three thirty" are one number each.
  const at = (n) => out[n]?.w ?? "", pick = (map, w) => Object.hasOwn(map, w) ? Number(map[w]) : null;
  const small = (w) => pick(NUMBER_WORDS, w) ?? pick(TEENS, w), digit = (w) => { const v = small(w); return v > 0 && v < 10 ? v : 0; };
  // The number under a hundred that starts at word n, and how many words it takes.
  const under100 = (n) => {
    const tens = pick(TENS, at(n));
    if (tens === null) return [small(at(n)), 1];
    const unit = digit(at(n + 1)) || (pick(ORDINALS, at(n + 1)) < 10 && pick(ORDINALS, at(n + 1))) || 0;
    return [tens + unit, unit ? 2 : 1];
  };
  const under1000 = (n) => {
    let [value, used] = /^an?$/.test(at(n)) && at(n + 1) === "hundred" ? [1, 1] : under100(n);
    if (!value || at(n + used) !== "hundred") return [value, used];
    value *= 100; used++;
    const and = at(n + used) === "and" ? 1 : 0, [rest, more] = under100(n + used + and);
    return rest ? [value + rest, used + and + more] : [value, used];
  };
  const joined = [];
  for (let i = 0; i < out.length; i++) {
    let [value, used] = under1000(i);
    if (value && at(i + used) === "thousand") {
      const [rest, more] = under1000(i + used + 1);
      value = value * 1000 + (rest || 0); used += 1 + (rest ? more : 0);
    } else if (value > 0 && value <= 12 && used === 1) {
      // A time of day, as it is said: "three thirty", "ten fifteen", "six forty five".
      const [minutes, more] = under100(i + 1);
      if (minutes >= 10) { value = value * 100 + minutes; used += more; }
    }
    if (value === null && at(i) !== "second") value = pick(ORDINALS, at(i));
    joined.push(value === null ? out[i] : { w: String(value), end: out[i + used - 1].end });
    if (value !== null) i += used - 1;
  }
  return joined;
}
// How a sentence of his is likely to open. A garbled first word is forgiven as an echo,
// but never one of these.
const HIS_START = /^(?:what|whats|who|whos|when|whens|where|wheres|why|how|hows|which|is|are|am|do|does|did|can|could|will|would|should|have|has|no|nope|but|actually|so|and|yeah|yes|yep|hey|ok|okay|tell|show|stop|wait|ember|hold|hang|never|i|im|we|lets|please|thanks|thank)$/;
// The part of `heard` that is his: everything after the longest opening stretch that
// matches what she is saying. Letters are compared without spaces, because recognizers
// split and join words ("turnover", "turn over"), and the stretch must sit in one place
// in her sentence: "the", "on" and "about" turn up somewhere in any long reply.
function ownWords(heard, spoken) {
  const said = sayWords(spoken).map((t) => t.w), letters = said.join("");
  const raw = String(heard || "").trim().split(/\s+/), tokens = sayWords(heard), plain = tokens.map((t) => t.w);
  if (!plain.length) return "";
  // "Wait", when she did not say it, is where his words begin, even if he goes on to
  // repeat hers ("wait, the pontoon in slip 3?").
  const command = plain.findIndex((w, i) => (/^(?:stop|wait|ember)$/.test(w) || (/^(?:hold|hang)$/.test(w) && plain[i + 1] === "on")) && !said.includes(w));
  const limit = command < 0 ? plain.length : command;
  let echo = 0;
  // One or two words: whole words, side by side. In front of a longer sentence they are
  // chance, not an echo.
  if (limit >= 1 && limit <= 2 && said.some((w) => sameWord(w, plain[0]))) echo = 1;
  if (limit >= 2 && limit <= 4 && said.some((w, i) => sameWord(w, plain[0]) && sameWord(said[i + 1] || "", plain[1]))) echo = 2;
  // Longer: the fewest letter changes that turn the opening words into some stretch of
  // hers, kept per word. Two words in a row that do not fit mean he has started.
  const stretch = (from) => {
    let row = new Array(letters.length + 1).fill(0), cost = 0, count = 0, misfits = 0, matched = 0;
    for (let n = 1; from + n <= limit && misfits < 2; n++) {
      const word = plain[from + n - 1];
      for (const letter of word) {
        const next = [++count];
        for (let j = 1; j <= letters.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (letter === letters[j - 1] ? 0 : 1));
        row = next;
      }
      const total = Math.min(...row), fits = total - cost <= word.length * 0.4;
      cost = total; misfits = fits ? 0 : misfits + 1;
      if (n >= 3 && fits && total <= count * 0.3) matched = n;
    }
    return matched;
  };
  echo = Math.max(echo, stretch(0));
  // The browser needs a moment to learn her sound, so the first word or two can come
  // through garbled. With a longer stretch of hers right behind them they are hers too.
  for (let skip = 1; !echo && skip <= 2 && !HIS_START.test(plain[skip - 1]); skip++) {
    const matched = stretch(skip);
    if (matched >= skip + 2) echo = skip + matched;
  }
  return raw.slice(echo ? tokens[echo - 1].end : 0).join(" ").trim();
}
const cutInWord = (text) => CUT_IN.test(text.split(/\s+/).map(plainWord).join(" ").trim());
// True when nothing in `heard` is clearly his. One leftover word after a stretch of her
// own is a misheard echo, unless it is a word like "stop".
function isEcho(heard, spoken) {
  const own = ownWords(heard, spoken);
  if (!plainWord(own)) return true;
  const count = own.split(/\s+/).length, all = String(heard).trim().split(/\s+/).length;
  return count === 1 && all > 1 && !cutInWord(own);
}
// Enough of his own words to stop her: two, or one of the short commands. In the first
// seconds of a reply (`early`) echo cancellation is still settling, so it takes three, or a
// command; a lone "no" is too easily a scrap of her own voice to count that soon.
// What kind of microphone or speaker is in use, for the voice trace. Only this one word
// is ever logged, never the device's name.
function deviceKind(label) {
  const s = String(label || "").toLowerCase();
  if (!s) return "unnamed";
  if (/bluetooth|airpods|beats|headset|buds/.test(s)) return "bluetooth";
  if (/built-in|macbook|imac|internal/.test(s)) return "built-in";
  if (/displayport|hdmi|display|monitor|thunderbolt/.test(s)) return "display";
  if (/virtual|blackhole|loopback|soundflower|aggregate|multi-output|zoom|teams/.test(s)) return "virtual";
  if (/usb|\([0-9a-f]{4}:[0-9a-f]{4}\)/.test(s)) return "usb";
  return "other";
}
const EAR_SETTLE_MS = 3000;
function cutsIn(heard, spoken, early = false) {
  if (isEcho(heard, spoken)) return "";
  const own = ownWords(heard, spoken);
  if (cutInWord(own) && !(early && plainWord(own) === "no")) return own;
  return own.split(/\s+/).length >= (early ? 3 : 2) ? own : "";
}
/* VOICE 2.0 TEXT RULES — END */
// A model request that may start before anyone is listening to it. Everything it
// reports is kept in order; attach() replays that to the real handlers at once and
// then passes the rest through live. Used for a question he has probably finished.
function bufferedCall(messages, options) {
  const controller = new AbortController(), kept = [];
  let sink = null;
  const pass = (name) => (value) => { if (sink) sink[name]?.(value); else kept.push([name, value]); };
  const call = { controller, failed: false, at: Date.now(), attach(handlers) {
    sink = handlers;
    for (const [name, value] of kept.splice(0)) handlers[name]?.(value);
    return call.promise;
  } };
  call.promise = callClaude(messages, { ...options, signal: controller.signal, onDelta: pass("onDelta"), onMeta: pass("onMeta"), onTool: pass("onTool") });
  call.promise.catch(() => { call.failed = true; });
  return call;
}
// A reply that talks about Brady's live data without any tool result is flagged,
// unless it is the honest "I couldn't check" answer.
const LIVE_CLAIM = /\b(your (?:calendar|schedule|inbox|email|voicemail|calls?|texts?|messages)|meetings?|appointments?|birthdays?|missed call|voicemail|unread)\b/i;
const HONEST_MISS = /\b(can(?:no|')t|couldn'?t|could not|unable to|not able to|didn'?t|did not)\b[^.]{0,40}\b(see|check|reach|access|look|read|get|pull)\b|\b(unavailable|offline)\b/i;
// What a made-up lookup sounds like: times, weekdays, "you have…", named items.
const LIVE_FACT = new RegExp(LIVE_CLAIM.source + "|\\b\\d{1,2}(?::\\d{2})?\\s?(?:am|pm|a\\.m\\.|p\\.m\\.)\\b|\\b(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\\b|\\byou(?: have|'ve got| got)\\b|\\b(?:charter|trip|event|booking|e-?mail|text|call)s?\\b", "i");
// Tools are available independently of these patterns. Hold speech for explicit
// research until we know the provider returned evidence, even on an HTTP 200.
const WEB_REQUEST = /\b(?:search|check|browse|scan|use|look on) (?:the )?(?:public |live )?(?:web|internet)\b|\b(?:search|check|look it up|look that up|research) online\b|\b(?:web search|latest news|current news|latest headlines)\b|^\s*(?:please )?(?:research|google) (?!docs?\b|drive\b|sheets\b)|https?:\/\/(?!(?:drive|docs|mail|calendar)\.google\.com[\/\s])/i;
const WEB_CAPABILITY = /^(?:hey |hi )?(?:ember[, ]+)?(?:can|could|do|are) you (?:able to )?(?:still )?(?:access|search|browse|use|have access to) (?:the )?(?:live )?(?:web|internet)(?: now| here| yet| in (?:voice|chat))?[?.!\s]*$/i;
const WEB_CLAIM = /\bI(?:'ve| have)? (?:just )?(?:searched|checked|browsed) (?:the )?(?:live )?(?:web|internet|online)\b/i;
const LIVE_SERVER_LABEL = { calendar: "calendar", gmail: "email", quo: "calls and texts", gdrive: "files" };
const driveToolIds = (resp) => new Set((resp?.content || []).filter(b => b.type === "mcp_tool_use" && b.server_name === "gdrive").map(b => b.id));
const toolResults = (resp, need) => {
  const ids = need === "files" ? driveToolIds(resp) : null;
  return (resp?.content || []).filter(b => b?.type === "mcp_tool_result" && b.is_error === false && (!ids || ids.has(b.tool_use_id))).length;
};
// Appended by code to an unverified reply. The voice cap never cuts it: it is always
// spoken after whatever part of the answer was kept.
const LIVE_CAVEAT = "I didn't check your live calendar, email or calls for that, so don't rely on it. Ask me to look it up.";
const liveMissLine = (need) => `I couldn't get a live result from your ${need} just now, so I won't guess. Ask me again in a moment.`;
const LIVE_RETRY_NOTE = (need) => `\n\n[Ember check: this question needs Brady's live ${need}. Call the matching read-only tool in THIS turn before answering. Facts in earlier replies are not tool results. If the tool fails, say you couldn't check.]`;

function chatContext(messages) {
  const tail = messages.slice(-8);
  while (tail[0]?.role === "assistant") tail.shift();
  return tail.map(({ role, content }) => ({ role, content }));
}

// A deliberately small text renderer: React escapes every leaf. No raw HTML,
// remote images, executable URLs, or generated markup enters the DOM.
function ChatText({ text }) {
  const lines = String(text).split(/\r?\n/), blocks = [];
  const inline = (s) => s.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]\n]+\]\([^\s)]+\))/g).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);
    if (link) {
      try {
        const url = new URL(link[2]);
        if (["https:", "http:"].includes(url.protocol)) return <a key={i} href={url.href} target="_blank" rel="noopener noreferrer">{link[1]}</a>;
      } catch { /* Invalid or executable links remain escaped text. */ }
    }
    return part;
  });
  const listItem = (s) => s.match(/^\s*(?:([-*+])|\d+[.)])\s+(.+)$/);
  const heading = (s) => s.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*$/);
  const cells = (s) => s.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const table = (i) => /\|/.test(lines[i]) && /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1] || "") && cells(lines[i]).length === cells(lines[i + 1]).length;
  for (let i = 0; i < lines.length;) {
    if (!lines[i].trim()) { i++; continue; }
    if (/^\s*```/.test(lines[i])) {
      const label = lines[i++].replace(/^\s*```/, "").trim();
      const code = [];
      while (i < lines.length && !/^\s*```/.test(lines[i])) code.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push(<div className="chat-code" key={i}>{label && <span>{label}</span>}<pre><code>{code.join("\n")}</code></pre></div>);
      continue;
    }
    const head = heading(lines[i]);
    if (head) { blocks.push(<h3 key={i}>{inline(head[2])}</h3>); i++; continue; }
    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(lines[i])) { blocks.push(<hr key={i} />); i++; continue; }
    if (table(i)) {
      const top = cells(lines[i]), at = i, rows = []; i += 2;
      while (i < lines.length && /\|/.test(lines[i])) rows.push(cells(lines[i++]));
      blocks.push(<div className="chat-table" key={at} tabIndex={0} role="region" aria-label="Table"><table><thead><tr>{top.map((c, n) => <th key={n} scope="col">{inline(c)}</th>)}</tr></thead>
        <tbody>{rows.map((r, n) => <tr key={n}>{top.map((c, k) => <td key={k} data-label={c}>{inline(r[k] || "")}</td>)}</tr>)}</tbody></table></div>);
      continue;
    }
    const item = listItem(lines[i]);
    if (item) {
      const ordered = !item[1], items = [];
      while (i < lines.length) {
        const next = listItem(lines[i]);
        if (!next || (!next[1]) !== ordered) break;
        items.push(<li key={i}>{inline(next[2])}</li>); i++;
      }
      blocks.push(ordered ? <ol key={i}>{items}</ol> : <ul key={i}>{items}</ul>);
      continue;
    }
    const paragraph = [lines[i++]];
    while (i < lines.length && lines[i].trim() && !/^\s*```/.test(lines[i]) && !listItem(lines[i]) && !heading(lines[i]) && !table(i)) paragraph.push(lines[i++]);
    blocks.push(<p key={i}>{inline(paragraph.join("\n"))}</p>);
  }
  return <div className="chat-text">{blocks}</div>;
}

function extractText(data) {
  return (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join(data._web?.attempted ? "" : "\n")
    .trim();
}

function succeededConnectors(data) {
  const blocks = Array.isArray(data?.content) ? data.content : [];
  const calls = new Map();
  for (const block of blocks) {
    if (block?.type === "mcp_tool_use" && typeof block.id === "string" &&
        typeof block.server_name === "string") {
      calls.set(block.id, block.server_name);
    }
  }
  const succeeded = new Set();
  for (const block of blocks) {
    if (block?.type !== "mcp_tool_result" || block.is_error !== false) continue;
    const server = calls.get(block.tool_use_id);
    if (server) succeeded.add(server);
  }
  return succeeded;
}

function extractJSON(text) {
  const clean = text.replace(/```json|```/g, "");
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no JSON");
  return JSON.parse(clean.slice(start, end + 1));
}

/* HEIC/HEIF → JPEG before anything else touches the file. iPhones hand out HEIC by
   default and <img> can't decode it outside Safari, so a raw HEIC would fail the canvas
   step below. When the heic2any decoder is present (bundled into the generated shells),
   convert; when it isn't (offline, or the Claude artifact sandbox where external scripts
   are blocked) fall through — Safari decodes HEIC natively, and everything else lands in
   the caller's catch with a friendly message. */
async function maybeConvertHeic(file) {
  const name = file.name || "";
  const isHeic = /image\/(heic|heif)/i.test(file.type) || (/\.(heic|heif)$/i.test(name) && !/^image\/(jpe?g|png|webp)/i.test(file.type));
  if (!isHeic) return file;
  if (typeof window !== "undefined" && typeof window.heic2any === "function") {
    try {
      const out = await window.heic2any({ blob: file, toType: "image/jpeg", quality: 0.9 });
      const blob = Array.isArray(out) ? out[0] : out;
      const jpgName = name.replace(/\.(heic|heif)$/i, "") + ".jpg" || "photo.jpg";
      return new File([blob], jpgName, { type: "image/jpeg" });
    } catch (e) {
      /* decoder failed — let the native path try, then the caller's catch */
    }
  }
  return file;
}

// One carousel is at most six slides — Instagram's own limit, and the standalone tool's.
const MAX_PHOTOS = 6;

/* Two renders per photo, deliberately different sizes.

   VISION (<=1280, q0.85) is what the model reads. Every extra pixel is billed on each of
   the two calls per photo (scan + caption) and buys no accuracy at this task, so it stays
   small.

   PUBLISH (<=1440, q0.92) is what actually leaves for the Drive outbox and eventually
   Instagram. 1440px wide is Instagram's ingest ceiling — it downscales anything larger
   anyway — and doing it here in the browser is also what keeps a six-photo carousel under
   the outbox gateway's payload limit and converts iPhone HEIC to JPEG on the way through. */
async function drawToJpeg(img, MAX, quality) {
  const scale = Math.min(1, MAX / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.getContext("2d").drawImage(img, 0, 0, w, h);
  return c.toDataURL("image/jpeg", quality);
}

/* Single-render resize — used by the background-image picker, which wants one big frame
   and has nothing to do with the caption pipeline's vision/publish split. */
async function fileToResizedB64(file, MAX = 1440, quality = 0.85) {
  file = await maybeConvertHeic(file);
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const dataUrl = await drawToJpeg(img, MAX, quality);
    return { b64: dataUrl.split(",")[1], preview: dataUrl };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function renderPhoto(file) {
  file = await maybeConvertHeic(file);
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const visionUrl = await drawToJpeg(img, 1280, 0.85);
    const publishUrl = await drawToJpeg(img, 1440, 0.92);
    return {
      b64: visionUrl.split(",")[1],        // what the model reads
      publishB64: publishUrl.split(",")[1], // what gets posted
      preview: visionUrl,
      // Natural dimensions, kept for the feed-aspect guard. Only the ratio is read.
      w: img.width,
      h: img.height,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* Story/vertical render: 1080x1920. The photo sits contained in the frame over a
   blurred, zoomed copy of itself — the standard story treatment, and it means a
   landscape fish photo still fills the screen instead of floating on black. */
async function renderStoryFromB64(b64) {
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = "data:image/jpeg;base64," + b64;
  });
  const W = 1080, H = 1920;
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  const ctx = c.getContext("2d");
  const cover = Math.max(W / img.width, H / img.height);
  ctx.filter = "blur(36px)";
  ctx.drawImage(img, (W - img.width * cover) / 2, (H - img.height * cover) / 2, img.width * cover, img.height * cover);
  ctx.filter = "none";
  ctx.fillStyle = "rgba(0,0,0,.22)"; // settle the blur so the photo pops
  ctx.fillRect(0, 0, W, H);
  const fit = Math.min(W / img.width, H / img.height, 1.6);
  const fw = img.width * fit, fh = img.height * fit;
  ctx.drawImage(img, (W - fw) / 2, (H - fh) / 2, fw, fh);
  return c.toDataURL("image/jpeg", 0.92).split(",")[1];
}

/* Instagram's feed ceiling for portrait photos is 4:5. Anything taller — including a
   plain uncropped 3:4 phone vertical — gets machine-cropped or rejected by Meta at
   publish time, hours later, with nobody watching the Zap. So the app flags it while
   Brady is still looking at the screen. 1.26 instead of 1.25 exact so a true 4:5 crop
   that picked up a rounding pixel isn't nagged. Stories are exempt: 9:16 is their
   native shape. */
const FEED_MAX_HW = 1.26;
const tallForFeed = (p) => !!p && p.w > 0 && p.h / p.w > FEED_MAX_HW;

/* Center-crop a photo's PUBLISH render to 4:5 for the feed. The pre-crop render is
   kept on the photo as storyB64 so a story still gets the full tall frame — the crop
   changes only what feed surfaces see. The vision render is left alone; the model
   captions the composition either way. Center crop on purpose: the fish is framed
   mid-shot or Brady recrops in Snapseed, whose eye outranks any slider here. */
async function cropPublishTo45(p) {
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = "data:image/jpeg;base64," + (p.publishB64 || p.b64);
  });
  const w = img.width;
  const targetH = Math.round(w * 1.25);
  const sy = Math.max(0, Math.round((img.height - targetH) / 2));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = targetH;
  c.getContext("2d").drawImage(img, 0, sy, w, targetH, 0, 0, w, targetH);
  const dataUrl = c.toDataURL("image/jpeg", 0.92);
  return {
    ...p,
    storyB64: p.storyB64 || p.publishB64 || p.b64,
    publishB64: dataUrl.split(",")[1],
    preview: dataUrl,
    w,
    h: targetH,
    cropped45: true,
  };
}

/* Where a post can go. Feed surfaces consume the caption; story surfaces consume
   the 9:16 renders and no caption body. Video-only surfaces stay visible but
   disabled until the video pipeline exists — an honest grey beats a dead toggle. */
const SURFACES = [
  { id: "ig_feed",  label: "IG FEED",  needsVideo: false },
  { id: "fb_page",  label: "FB PAGE",  needsVideo: false },
  { id: "ig_story", label: "IG STORY", needsVideo: false },
  { id: "fb_story", label: "FB STORY", needsVideo: false },
  { id: "ig_reel",  label: "REEL",     needsVideo: true },
  { id: "tiktok",   label: "TIKTOK",   needsVideo: true },
];

function sanitizeCaption(t) {
  return t
    .replace(/```/g, "")
    .replace(new RegExp(LOCKED_TAG, "gi"), "")
    .replace(/scheels(\s+rods?)?/gi, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* Brady's rule, verbatim: "5 max total, counting #getyourbassingear." The locked tag is
   appended at copy/publish time and always occupies one of the five, so the caption body
   gets a budget of four.

   The prompt already asks the model for at most three, but a prompt is a request, not a
   guarantee — this is the enforcement. Extras are trimmed from the END (keeping the ones
   written first, which are the species tags that matter) and the count is REPORTED rather
   than silently dropped, so nothing disappears without Brady seeing it. @mentions are not
   hashtags and never count toward the five. Mirrors capHashtags() in the standalone tool. */
const MAX_HASHTAGS = 5;

function capCaptionTags(text) {
  const budget = MAX_HASHTAGS - 1; // the locked tag holds one slot
  let seen = 0;
  let dropped = 0;
  const out = text.replace(/#[\w]+/g, (tag) => {
    seen += 1;
    if (seen <= budget) return tag;
    dropped += 1;
    return "";
  });
  return {
    text: dropped ? out.replace(/[ \t]{2,}/g, " ").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim() : text,
    total: Math.min(seen, budget) + 1, // +1 for the locked tag
    dropped,
  };
}

/* The finished post text. `withHandles: false` is the auto-post form — sponsor handles
   ride as on-photo Instagram tags there, so repeating them in the caption would tag
   everyone twice. Copy-to-clipboard uses the handles-inline form. */
function assembleCaption(caption, sponsors, { withHandles = true } = {}) {
  const capped = capCaptionTags(sanitizeCaption(caption));
  const lines = [capped.text, "", LOCKED_TAG];
  if (withHandles) {
    const handles = activeHandles(sponsors);
    if (handles.length) lines.push(handles.join(" "));
  }
  return { text: lines.join("\n").trim(), total: capped.total, dropped: capped.dropped };
}

/* ---------- LOCAL PERSISTENCE ----------
   window.storage is the Claude-artifact key/value store and is the app's primary
   persistence. It's absent everywhere else (local preview, the hosted deploy), where its
   calls silently no-op. These helpers add a plain-localStorage layer for state that must
   actually survive a reload OUTSIDE the artifact — the caption draft that has to outlive a
   dropped lake connection and Mission Control's numbers. Every call is
   wrapped so a disabled/full/again-absent store can never throw into a render. */
function lsGet(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch (e) { return fallback; }
}
function lsSet(key, val) {
  try { window.localStorage.setItem(key, JSON.stringify(val)); return true; }
  catch (e) { return false; }
}
function lsDel(key) {
  try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
}

// Pre-gateway builds stored a write-capable endpoint in the browser. Delete that legacy
// value during hydration; the client must never choose or transmit an outbox destination.
const LEGACY_OUTBOX_URL_KEY = "ember-outbox-url";
const OUTBOX_ENDPOINT = "/api/outbox";
const CAPTION_DRAFT_KEY = "ember-caption-draft";

/* ---------- GOOGLE DRIVE ICON ---------- */

/* Engraved-line icon set — one style across every tool: thin brass linework,
   stroke-only, currentColor so each icon takes its housing's metal tint. */
const ICON_GLYPHS = {
  chat: (
    <path d="M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-7l-4.5 4v-4A3 3 0 0 1 4 13z" />
  ),
  handoff: (
    <>
      <path d="M16 3.5h4.5V8" />
      <path d="M3.5 20 20.5 3.5" />
      <path d="M20.5 16v4.5H16" />
      <path d="m14.5 14.5 6 6" />
      <path d="m3.5 3.5 6 6" />
    </>
  ),
  quill: (
    <>
      <path d="M20.2 3.8c-4.6-.9-8.9.7-11.6 4.1-1.9 2.4-2.9 5.6-3.1 9.3 3.7-.2 6.9-1.2 9.3-3.1 3.4-2.7 5-7 4.1-11.6z" />
      <path d="M3.5 20.5 14 10" />
    </>
  ),
  drive: (
    <>
      <path d="M12 4 3 19.5h18z" />
      <path d="M7.6 11.75h8.8" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17" />
      <path d="M12 3.5c2.9 3.4 2.9 13.6 0 17-2.9-3.4-2.9-13.6 0-17z" />
    </>
  ),
  dials: (
    <>
      <path d="M6 4v3.5M6 11.5V20" />
      <circle cx="6" cy="9.5" r="2" />
      <path d="M12 4v8.5M12 16.5V20" />
      <circle cx="12" cy="14.5" r="2" />
      <path d="M18 4v1.5M18 9.5V20" />
      <circle cx="18" cy="7.5" r="2" />
    </>
  ),
  github: (
    <>
      <path d="M6 9v6" />
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="6.5" r="2.5" />
      <path d="M18 9a9 9 0 0 1-9 9" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5.5" y="4.5" width="13" height="16" rx="2" />
      <path d="M9 4.5V3h6v1.5" />
      <path d="M9 10h6M9 13.5h6M9 17h3.5" />
    </>
  ),
  spark: (
    <path d="M13 3 5.5 13.5h4.5L11 21l7.5-10.5H14z" />
  ),
  palette: (
    <>
      <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 1.5-2-.6-1.3.2-2.5 1.7-2.5h2c1.9 0 3.3-1.4 3.3-3.5 0-5-3.8-9-8.5-9z" />
      <circle cx="8" cy="9" r="1" />
      <circle cx="12" cy="7" r="1" />
      <circle cx="16" cy="9.5" r="1" />
      <circle cx="7.5" cy="13.5" r="1" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
      <circle cx="9" cy="9.5" r="1.5" />
      <path d="m3.5 16.5 5-4.5 4 3.5 3.5-3 4.5 4" />
    </>
  ),
  folder: (
    <path d="M3.5 6.5a2 2 0 0 1 2-2h4l2.5 2.5h6.5a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
  ),
  file: (
    <>
      <path d="M6 4.5a2 2 0 0 1 2-2h5.5L18 7v12.5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" />
      <path d="M13.5 2.5V7H18" />
      <path d="M9 12h6M9 15.5h6" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
      <path d="M12 18v3.5M8.5 21.5h7" />
    </>
  ),
  speaker: (
    <>
      <path d="M4 9.5h3.5L13 5v14l-5.5-4.5H4z" />
      <path d="M16.5 9a4.5 4.5 0 0 1 0 6" />
      <path d="M19 6.5a8 8 0 0 1 0 11" />
    </>
  ),
  lock: (
    <>
      <rect x="5.5" y="10.5" width="13" height="10" rx="2" />
      <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" />
      <path d="M12 14.5v2.5" />
    </>
  ),
  hook: (
    <>
      <path d="M12 3v9.5a4.5 4.5 0 0 0 9 0v-1.5l-2.5 2" />
      <circle cx="12" cy="4" r="1.4" />
    </>
  ),
};

function EmberIcon({ name, size = 18, strokeWidth = 1.5, style }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      style={style} aria-hidden="true">
      {ICON_GLYPHS[name] || null}
    </svg>
  );
}

/* ============================================================
   STEAMPUNK ASSET PACK (assets/ember) — see CLAUDE-HANDOFF.md
   ============================================================ */

const ASSETS = (typeof window !== "undefined" && window.EMBER_ASSET_ROOT) || "assets/ember";

// Bronze brand marks for the three branded Studio tools — inlined so the
// stroke/fill color can switch with tool state (imgs can't inherit CSS vars).
function BrandMark({ tool, active, size = 22 }) {
  const c = active ? "#D6B36A" : "#B08D57";
  const fx = {
    transition: "filter 140ms cubic-bezier(.2,.8,.2,1)",
    filter: active ? "brightness(1) drop-shadow(0 0 7px rgba(255,120,60,.55))" : "brightness(.78)",
  };
  if (tool === "chat") return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={fx} aria-hidden="true">
      <g stroke={c} strokeWidth="5" strokeLinecap="round">
        <path d="M32 6v52M6 32h52M13.6 13.6l36.8 36.8M50.4 13.6 13.6 50.4" />
        <path d="m21 8 22 48M56 21 8 43M43 8 21 56M56 43 8 21" strokeWidth="3" />
      </g>
      <circle cx="32" cy="32" r="6" fill={c} />
    </svg>
  );
  if (tool === "drive") return (
    <svg width={size + 3} height={size} viewBox="0 0 72 64" fill="none" style={fx} aria-hidden="true">
      <path d="M27 5h18l24 42-9 15H12L3 47 27 5Z" stroke={c} strokeWidth="7" strokeLinejoin="round" />
      <path d="M27 5 12 32m48 0H12m33-27-15 27 15 30" stroke={c} strokeWidth="5" strokeLinejoin="round" />
    </svg>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" style={fx} aria-hidden="true">
      <path d="M32 4C16.5 4 4 16.9 4 32.8c0 12.7 8 23.5 19.1 27.3 1.4.3 1.9-.6 1.9-1.4v-5.5c-7.8 1.7-9.4-3.4-9.4-3.4-1.3-3.3-3.1-4.2-3.1-4.2-2.5-1.8.2-1.7.2-1.7 2.8.2 4.3 3 4.3 3 2.5 4.4 6.6 3.1 8.2 2.4.3-1.9 1-3.1 1.8-3.8-6.2-.7-12.8-3.2-12.8-14.2 0-3.1 1.1-5.7 2.9-7.7-.3-.7-1.3-3.6.3-7.6 0 0 2.4-.8 7.7 2.9a26.2 26.2 0 0 1 14 0c5.4-3.7 7.7-2.9 7.7-2.9 1.5 4 .6 6.9.3 7.6a11.2 11.2 0 0 1 2.9 7.7c0 11-6.6 13.4-12.9 14.1 1 1 1.9 2.8 1.9 5.6v8.2c0 .8.5 1.7 1.9 1.4A28.8 28.8 0 0 0 60 32.8C60 16.9 47.5 4 32 4Z" fill={c} />
    </svg>
  );
}

// Brass push-plates either side of the reactor (Brady, 2026-10-15): they replaced
// the Draft Reply / Task Draft levers, whose jobs live on every call and email row.
// Each runs an existing ACTIONS prompt into the chat thread — no second copy of it.
function PromptPlate({ side, lines, running, disabled, onPress }) {
  // Light follows the pointer; the brass control and its hit target stay put.
  // Touch and reduced-motion users get the same finish without pointer tracking.
  const resetLight = (event) => {
    event.currentTarget.style.removeProperty("--plate-x");
    event.currentTarget.style.removeProperty("--plate-y");
  };
  const trackLight = (event) => {
    if (disabled || event.pointerType === "touch" ||
        !window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const percent = (value) => `${Math.min(100, Math.max(0, value)).toFixed(1)}%`;
    event.currentTarget.style.setProperty("--plate-x", percent((event.clientX - rect.left) / rect.width * 100));
    event.currentTarget.style.setProperty("--plate-y", percent((event.clientY - rect.top) / rect.height * 100));
  };
  return (
    <button type="button" className={`prompt-plate ${side} ${running ? "running" : ""}`}
      disabled={disabled} onClick={onPress} aria-label={lines.join(" ")}
      onPointerMove={trackLight} onPointerLeave={resetLight} onPointerCancel={resetLight} onFocus={resetLight}>
      <span className="plate-index" aria-hidden="true">{side === "left" ? "01" : "02"}</span>
      <span className="plate-lamp" aria-hidden="true" />
      <span className="plate-label">{lines.map((l) => <span key={l}>{l}</span>)}</span>
    </button>
  );
}

/* ============================================================
   MAIN COMPONENT
   ============================================================ */

// Alternative finish from Brady's supplied Argon HTML. The original dock's
// artwork, crop geometry, destinations and idle animation rules stay intact.
const ALTERNATIVE_CSS = `
  .ember-alt {
    --ink:#fff8ef; --ink-dim:#d2c4b0; --ink-faint:#b4a28b;
    --ember-text:#fff8ef; --ember-text-soft:#eee2ce;
    --ember-text-muted:#d2c4b0; --ember-text-dim:#b4a28b;
    --line:rgba(200,146,70,.42); --line-hot:rgba(229,179,104,.8);
    --button-rim:#a5793d; --button-edge:#e5b368;
    --button-face:linear-gradient(180deg,#302821 0%,#1b1510 55%,#100c09 100%);
    --button-raised:0 3px 0 #080503,0 6px 12px #0009,inset 0 1px 0 #f9d9a833;
    --button-sunk:0 0 0 #080503,0 1px 3px #000b,inset 0 3px 7px #000b,inset 0 -1px 0 #e5b36838;
  }
  .ember-alt :is(.chip,.seg,.toggle-chip,.hbtn,.tool-link,.proj-chip,.fa-control) {
    position:relative; top:0; border:1px solid var(--button-rim); color:var(--ink);
    background:var(--button-face); box-shadow:var(--button-raised); text-shadow:0 1px 2px #000b;
    transition:top 90ms ease,box-shadow 90ms ease,border-color 160ms,color 160ms,background 160ms;
  }
  .ember-alt :is(.chip.solid,.seg.on,.toggle-chip.on,.fa-control.on),
  .ember-alt .chat-run,.ember-alt .header-control.sync-control {
    background:linear-gradient(180deg,#cf4814 0%,#ab3409 55%,#802304 100%)!important;
    border:1px solid #ff9b62; border-bottom-color:#6c2409; color:#fff;
    box-shadow:0 3px 0 #471800,0 6px 13px #000b,0 0 14px #dc4f1238,inset 0 1px 0 #ffe2c45c;
    text-shadow:0 1px 2px #0009;
  }
  .ember-alt :is(.tool-link,.tool-tile) { border-color:#b18449; }
  .ember-alt .tool-link { border-radius:6px; isolation:isolate; }
  .ember-alt .tool-link::after { content:""; position:absolute; inset:3px; border:1px solid #e5b36824; border-radius:3px; pointer-events:none; }
  .ember-alt .tools-groups { padding-block:2px 5px; }
  .ember-alt .tool-name { color:#fff8ef; }
  .ember-alt .tool-tile { box-shadow:var(--button-raised); background:var(--button-face); background-clip:padding-box; }
  .ember-alt .tool-tile.on { transform:none; filter:none; color:#fff; box-shadow:var(--button-sunk),0 0 12px #e9722433; }
  .ember-alt .tool-tile::after { border-color:#e5b36870; }
  .ember-alt .header-control { border-color:var(--button-rim)!important; background:var(--button-face)!important; }
  .ember-alt :is(.header-control,.chat-run,.prompt-plate,.tool-tile,.big,.tab,.kg-close) { position:relative; top:0; transition:top 90ms,box-shadow 90ms,border-color 160ms; }
  .ember-alt .prompt-plate { border-color:#af8142; }
  .ember-alt .plate-label { color:#fff0d6; }
  .ember-alt .plate-index { color:#e7c792; }
  .ember-alt .seg { transform:none; }
  .ember-alt .cmd-input { border-color:#a5793d99; box-shadow:inset 0 2px 6px #0009; }
  .ember-alt .cmd-input::placeholder { color:#b8ab9a; opacity:1; }
  .ember-alt .voice-lab-link { display:inline-flex; align-items:center; gap:5px; color:#ffd198; text-decoration:underline; text-underline-offset:3px; white-space:nowrap; }
  .ember-alt :is(button,a,input,textarea,select):focus-visible { outline:2px solid #ffce85; outline-offset:3px; }
  .ember-alt :is(.chip,.seg,.toggle-chip,.hbtn,.tool-link,.proj-chip,.header-control,.chat-run,.prompt-plate,.tool-tile,.big,.tab,.kg-close,.fa-control):active:not(:disabled) {
    top:3px; transform:none; filter:none; animation:none; box-shadow:var(--button-sunk); border-color:var(--button-edge);
  }
  /* Shadows/top provide travel without rasterizing the small text on iOS. */
  .ember-alt .dock-control:active:not(:disabled) { transform:none; box-shadow:inset 0 4px 12px #000e,inset 0 -1px 0 #e5b36866; }
  .ember-alt .dock-control:active:not(:disabled) .dock-art { top:2px; }
  .ember-alt button:disabled { top:0; }
  @media (hover:hover) and (pointer:fine) {
    .ember-alt :is(.chip,.seg,.toggle-chip,.hbtn,.tool-link,.proj-chip,.fa-control):hover:not(:disabled) {
      transform:none; filter:none; animation:none; border-color:var(--button-edge); color:#fff;
      box-shadow:0 3px 0 #080503,0 8px 16px #000b,0 0 12px #c8924638,inset 0 1px 0 #fff3;
    }
    .ember-alt :is(.chip,.seg,.toggle-chip,.hbtn,.tool-link,.proj-chip,.fa-control):active:not(:disabled) { box-shadow:var(--button-sunk); }
  }
  @media (prefers-reduced-motion:reduce) {
    .ember-alt :is(.chip,.seg,.toggle-chip,.hbtn,.tool-link,.proj-chip,.header-control,.chat-run,.prompt-plate,.tool-tile,.big,.tab,.kg-close,.fa-control):active:not(:disabled) { top:0; }
    .ember-alt .dock-control:active:not(:disabled) .dock-art { top:0; }
  }
`;

/* ---------- FOREGROUND VOICE — lab-derived explicit turns, Jenny, normal chat ---------- */
function emberPhrases(text) {
  const pieces = [];
  let phrase = "";
  for (const word of String(text).trim().split(/\s+/)) {
    if (phrase && (phrase.length + word.length > 23 || phrase.split(" ").length >= 4)) { pieces.push(phrase); phrase = ""; }
    // Very long tokens must not push outside the mouth.
    if (word.length > 23) { if (phrase) pieces.push(phrase); phrase = ""; pieces.push(...word.match(/.{1,23}/gu)); }
    else phrase = phrase ? `${phrase} ${word}` : word;
  }
  if (phrase) pieces.push(phrase);
  return pieces;
}
// SECOND-TURN MIC CHECK (2026-11-11). Brady, iPhone: "she can listen to me for just
// one round, and then the light on Safari at least goes off, and the mic quits
// listening"; in Chrome the mic indicator stayed on "but she did not respond anymore".
// Both screens read LISTENING… and Workers Logs show no second request: the browser
// reported the automatic restart as started while the phone fed it no sound. An
// automatic (re-armed) turn now has to prove itself: audio start within 2.5 s where
// the browser reported audio start before (one quiet retry), and some words within
// 10 s. Otherwise the conversation pauses with a "tap the mouth" note. A tap-started
// turn is unchanged.
//
// DEAF SECOND TURN ON iOS (2026-11-11, this pass). Brady's 11-11 recording: after
// Jenny's first answer the panel said "Your turn. I'm listening.", the mic light
// stayed off, and 10 s later "Paused: no words heard". WebKit source explains why
// the 2.5 s check above never fired on iPhone: `start` is sent before capture
// begins, `audiostart` fires as soon as the capture start call does not fail at
// once (RealtimeMediaSource::start → sourceStarted), and Cocoa never sends
// `soundstart`. So on iPhone only recognized words prove the mic is live.
// This is a reported, unfixed iOS 26/27 WebKit failure (bugs.webkit.org 321436,
// InRadar): after an <audio> element plays, the next recognition session starts
// but hears nothing and fires no result, error or end. A Safari engineer tied it
// to the audio session being deactivated while recognition runs (bug 317741);
// the reported working workaround is to play the reply through Web Audio. So on
// WebKit engines (every iPhone browser, Mac Safari) Jenny now plays through one
// AudioContext opened by the tap and kept running for the conversation, which
// keeps the page's audio session alive and leaves no paused player holding
// "Now Playing". An automatic turn that hears no words gets one fresh restart
// after a 3 s gap, then pauses. Every turn reports its event timeline to
// Workers Logs (/api/voice/trace, no words or audio) so the device answers.
const SHORT_NOTE = "Short version spoken. The full reply is in the conversation below. Tap to interrupt.";
// Only a complete, finalized command ends voice; "stop for gas" is a question.
const VOICE_STOP = /^(?:ember[,\s]+)?stop(?:\s+(?:listening|voice))?[.!?]*$/i;
const REARM_HANDOFF_MS = 450, REARM_HANDOFF_WEBKIT_MS = 800, REARM_RETRY_MS = 1500, REARM_DEAF_RETRY_MS = 3000;
const REARM_AUDIO_MS = 2500, REARM_WORDS_MS = 10000;
function voiceUaFamily() {
  const ua = navigator.userAgent || "";
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return /CriOS/.test(ua) ? "ios-chrome" : /FxiOS/.test(ua) ? "ios-firefox" : /EdgiOS/.test(ua) ? "ios-edge" : "ios-safari";
  if (/Edg\//.test(ua)) return "edge";
  if (/Chrome\/|Chromium\//.test(ua)) return /Macintosh/.test(ua) ? "mac-chrome" : "chrome";
  if (/Safari\//.test(ua) && /Macintosh/.test(ua)) return "mac-safari";
  return "other";
}
// Every iOS browser is WebKit; so is Mac Safari. Chrome on the Mac keeps the player.
const voiceWebKit = () => /^(ios-|mac-safari)/.test(voiceUaFamily());
// Handing a recognizer one echo-cancelled microphone track works in desktop Chrome and
// Edge. The browser gives no way to ask, so the version decides: 135 leaves a margin
// over the first release that had it. iPhone browsers and Safari are WebKit, where an
// open microphone during playback breaks both; phones on Android do not take a track.
function talkOverCapable() {
  const ua = navigator.userAgent || "";
  const version = Number(/(?:Chrome|Chromium)\/(\d+)/.exec(ua)?.[1] || 0);
  return !voiceWebKit() && !/Android|Mobile/.test(ua) && version >= 135 && !!navigator.mediaDevices?.getUserMedia;
}
const talkOverDefault = () => voiceUaFamily() === "mac-chrome" && talkOverCapable();
// The face on screen: the console's skull or the Ember 2.0 orb.
const VOICE_FACE = ".reactor-stage, .scope-bezel, .e2-orb";
function showVoiceFace() {
  const face = document.querySelector(VOICE_FACE);
  if (!face) return;
  // The orb is often one part of a longer page; if all of it is in view, leave the page alone.
  if (face.matches(".e2-orb")) {
    const box = face.getBoundingClientRect();
    if (box.top >= 0 && box.bottom <= innerHeight) return;
  }
  face.scrollIntoView({ block: "center", behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? "instant" : "smooth" });
}
function useEmberVoice({ onSend, onSpeculate, saves, onDraft, blocked, enabled, spokenVoice, fast = true, talkOver = false }) {
  const [state, setState] = useState({ ear: "ready", open: false, conversation: false, phase: "idle", note: "Tap the mouth to talk.", draft: "", answer: "", phrase: "", phraseKey: 0, wake: "off", audioReady: false, partial: false, standIn: "" });
  const audioRef = useRef(null), options = useRef(null);
  options.current = { onSend, onSpeculate, saves, onDraft, blocked, enabled, spokenVoice, fast, talkOver };
  // Whose voice this is: in a look with a crew, the man who has this turn; everywhere else, his pick for Ember.
  const voiceNow = () => { const man = c.sample ? null : e2CrewNow(); return c.sample || (man ? c.turnVoice || man.voice : options.current.spokenVoice); };
  const voiceName = () => (c.sample ? null : e2CrewNow()?.title) || ELEVENLABS_VOICES.get(voiceNow()) || "Aria";
  // One clip of speech. A voice with a stand-in gets a short time to answer; after that
  // the stand-in says these words, and the next ones too until the voice has rested.
  async function requestSpeech(text, signal) {
    const ask = (voice, stop) => fetch("/api/tts", { method: "POST", credentials: "same-origin", redirect: "error", signal: stop, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, voice }) });
    const wanted = voiceNow(), standIn = VOICE_STAND_IN[wanted];
    if (!standIn) return ask(wanted, signal);
    if (!(Date.now() < (c.voiceRest[wanted] || 0))) {
      const slow = new AbortController(), stop = () => slow.abort(), timer = setTimeout(stop, VOICE_WAIT_MS);
      signal.addEventListener("abort", stop, { once: true });
      try {
        const response = await ask(wanted, slow.signal);
        // Signed out is the same for every voice, and has its own message.
        if ([401, 403].includes(response.status) || (response.ok && response.headers.get("X-Ember-TTS-Provider") === "elevenlabs")) {
          if (state.standIn && response.ok) patch({ standIn: "" });
          return response;
        }
        response.body?.cancel().catch(() => {});
      } catch (error) { if (signal.aborted) throw error; }
      finally { clearTimeout(timer); signal.removeEventListener("abort", stop); }
      c.voiceRest[wanted] = Date.now() + VOICE_REST_MS;
      patch({ standIn: wanted });
    }
    return Object.assign(await ask(standIn, signal), { standIn: true });
  }
  function verifySpeechResponse(response) {
    const status = response.status;
    if (response.ok) {
      if (response.standIn) return;
      if (ELEVENLABS_VOICES.has(voiceNow()) && response.headers.get("X-Ember-TTS-Provider") !== "elevenlabs") {
        throw new Error("ElevenLabs is unavailable. Choose Aria to read your reply.");
      }
      return;
    }
    if (status === 401 || status === 403) throw new Error("Sign in to Ember again to play the reply.");
    if (status === 503 && ELEVENLABS_VOICES.has(voiceNow())) throw new Error("ElevenLabs is unavailable. Choose Aria to read your reply.");
    throw new Error(`${voiceName()}’s speech service returned HTTP ${status}. Your reply is saved; retry speech when ready.`);
  }
  const control = useRef({ live: true, conversation: false, partial: false, epoch: 0, audioEpoch: 0, rec: null, mic: "off", phase: "idle", draft: "", answer: "", interrupted: false, request: null, timers: {}, url: "", blob: null, active: false, wake: null, wakeEpoch: 0, phrases: [], phraseIndex: -1, phraseKey: 0, stream: null, voiceRest: {}, ctx: null, web: null, out: null, trace: null, turns: 0, replyEndedAt: 0, spec: "", specDropped: 0, ear: null, micStream: null, saying: [], soundAt: 0, soundEpoch: -1 });
  const c = control.current;
  const canRecord = location.hostname === "ember.baxstarfishing.com" && !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder && (window.AudioContext || window.webkitAudioContext));
  const capable = window.isSecureContext && !!(window.SpeechRecognition || window.webkitSpeechRecognition || canRecord);
  const production = location.hostname === "ember.baxstarfishing.com";
  const webkit = voiceWebKit();
  function patch(values) { if (values.phase) c.phase = values.phase; if (c.live) setState(s => ({ ...s, ...values })); }
  function timer(name, fn, delay) { clearTimeout(c.timers[name]); c.timers[name] = setTimeout(fn, delay); }
  function clearTimers() { Object.values(c.timers).forEach(clearTimeout); c.timers = {}; }
  function session(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch {} }
  // VOICE TRACE — one record per listen→reply turn: event times in ms from the
  // start call, the trigger (tap / auto / retry), how Jenny played, and the time
  // from the last recognized words to Jenny's first sound. No words, no audio.
  function traceBegin(trigger) {
    if (c.trace) traceEnd("replaced");
    const now = performance.now();
    c.trace = { t0: now, trigger, n: ++c.turns, marks: {}, sinceReplyEndMs: c.replyEndedAt ? Math.round(now - c.replyEndedAt) : null };
  }
  function mark(name, always = false) { const t = c.trace; if (t && (always || t.marks[name] === undefined)) t.marks[name] = Math.round(performance.now() - t.t0); }
  function traceEnd(outcome) {
    const t = c.trace; if (!t) return; c.trace = null;
    const m = t.marks, words = m["last-result"];
    const body = { v: 1, ua: voiceUaFamily(), engine: webkit ? "webkit" : "other", n: t.n, trigger: t.trigger, outcome, out: t.out || null,
      sinceReplyEndMs: t.sinceReplyEndMs, session: t.session || null, error: t.error || null, reply: t.reply || null, pauseMs: t.pauseMs ?? null, cut: t.cut || null, ear: t.ear || null, dev: c.devices || null, marks: m,
      lastWordsToSoundMs: Number.isFinite(words) && Number.isFinite(m["first-sound"]) ? m["first-sound"] - words : null };
    try { (window.emberVoiceTraces ||= []).push(body); if (window.emberVoiceTraces.length > 20) window.emberVoiceTraces.shift(); } catch {}
    if (!production) return;
    try {
      const data = JSON.stringify(body);
      if (!navigator.sendBeacon?.("/api/voice/trace", new Blob([data], { type: "application/json" })))
        fetch("/api/voice/trace", { method: "POST", credentials: "same-origin", keepalive: true, headers: { "Content-Type": "application/json" }, body: data }).catch(() => {});
    } catch {}
  }
  // One AudioContext per open voice panel, created and resumed inside a tap, then
  // left running so the page never "finishes playing" between turns.
  function ensureContext() {
    // Without navigator.audioSession the page cannot ask for "playback", and Web
    // Audio alone is ambient sound that the iPhone's silent switch mutes. Such a
    // browser keeps Jenny on the page player rather than risk a silent reply.
    if (!webkit || !navigator.audioSession) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      if (!c.ctx || c.ctx.state === "closed") c.ctx = new AC();
      if (c.ctx.state !== "running") c.ctx.resume().catch(() => {});
      return c.ctx;
    } catch { c.ctx = null; return null; }
  }
  function closeContext() { stopWeb(); const ctx = c.ctx; c.ctx = null; try { ctx?.close()?.catch?.(() => {}); } catch {} }
  const webReady = () => webkit && !!navigator.audioSession && c.ctx?.state === "running";
  function stopWeb() {
    const w = c.web; c.web = null; clearInterval(c.webTick);
    if (w) { w.src.onended = null; try { w.src.stop(); } catch {} }
  }
  // Resolves true when Jenny's clip is playing through Web Audio, false to fall back.
  async function playWeb(blob, epoch) {
    const ctx = c.ctx, audioEpoch = c.audioEpoch;
    try {
      const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
      if (!c.live || c.epoch !== epoch || c.audioEpoch !== audioEpoch || c.rec || document.hidden || c.ctx !== ctx || ctx.state !== "running") return true;
      stopWeb();
      const src = ctx.createBufferSource();
      src.buffer = buffer; src.connect(ctx.destination);
      const web = { src, at: ctx.currentTime, duration: buffer.duration };
      c.web = web; c.out = "web"; if (c.trace) c.trace.out ||= "web";
      src.onended = () => { if (c.web !== web) return; c.web = null; clearInterval(c.webTick); ended(); };
      session("playback");
      src.start();
      clearInterval(c.webTick);
      c.webTick = setInterval(() => { if (c.web === web) phraseAt(ctx.currentTime - web.at, web.duration); }, 120);
      playing();
      return true;
    } catch { return false; }
  }
  function releaseMediaSession() { try { if (navigator.mediaSession) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = "none"; } } catch {} }
  function releaseWake() {
    c.active = false; c.wakeEpoch++;
    const lock = c.wake; c.wake = null;
    try { lock?.release()?.catch?.(() => {}); } catch {}
    patch({ wake: "off" });
  }
  async function keepAwake() {
    c.active = true;
    if (c.wake || c.wakePending === c.wakeEpoch) return;
    if (!navigator.wakeLock?.request) { patch({ wake: "unavailable" }); return; }
    const epoch = ++c.wakeEpoch; c.wakePending = epoch; patch({ wake: "requesting" });
    try {
      const lock = await navigator.wakeLock.request("screen");
      if (!c.live || !c.active || document.hidden || epoch !== c.wakeEpoch) { await lock.release(); return; }
      c.wake = lock; patch({ wake: "held" });
      lock.addEventListener("release", () => { if (c.wake === lock) { c.wake = null; patch({ wake: "released" }); } }, { once: true });
    } catch { if (c.live && epoch === c.wakeEpoch) patch({ wake: "unavailable" }); }
    finally { if (c.wakePending === epoch) c.wakePending = null; }
  }
  function clearAudio() {
    // Invalidate pending decode/play work without discarding the chat's text result.
    c.audioEpoch++;
    const audio = audioRef.current;
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); }
    if (c.url) URL.revokeObjectURL(c.url);
    stopWeb(); releaseMediaSession();
    c.url = ""; c.out = null; c.phraseIndex = -1; session("auto");
    patch({ audioReady: false, phrase: "" });
  }
  // EARLY START. 0.2 s into his pause the question goes to the model in the background;
  // sending the same words adopts that request (sendCommand). More words, Stop or an
  // unsent turn cancel it. Two cancelled starts per turn at most.
  const SPEC_DELAY_MS = 200, SPEC_MAX_DROPPED = 2;
  function speculate() {
    const words = c.draft.trim();
    if (!words || c.partial || c.mic !== "listening" || !production || !options.current.fast || c.specDropped >= SPEC_MAX_DROPPED || VOICE_STOP.test(words) || MORE_Q.test(words)) return;
    if (options.current.onSpeculate?.(words)) c.spec = words;
  }
  function dropSpeculation() {
    clearTimeout(c.timers.spec);
    if (!c.spec) return;
    c.spec = ""; c.specDropped++; options.current.onSpeculate?.(null);
  }
  function releaseMicStream() { const stream = c.micStream; c.micStream = null; stopTracks(stream); }
  function stopTracks(stream) { try { stream?.getTracks().forEach((track) => track.stop()); } catch {} }
  function detach(rec) { rec.onstart = rec.onresult = rec.onerror = rec.onend = rec.onspeechstart = rec.onsoundstart = rec.onaudiostart = null; }
  function pauseConversation() { c.conversation = false; patch({ conversation: false }); }
  function released(rec) {
    if (c.rec !== rec) return;
    detach(rec); c.rec = null; c.mic = "off"; clearTimers(); releaseMicStream();
    mark("end");
    // "Wait" or "Ember" alone cut her off; they are not a question to send.
    if (c.cutIn && HOLD_ONLY.test(c.draft.trim())) { c.draft = ""; c.interrupted = false; }
    if (c.retryMic) {
      const delay = c.retryDelay || REARM_RETRY_MS, note = c.retryNote || "Reopening the microphone…";
      c.retryMic = false; c.retryDelay = 0; c.retryNote = ""; c.releaseNote = ""; c.conversation = true;
      patch({ conversation: true, phase: "ready", note });
      timer("next", () => { if (c.live && c.conversation && !document.hidden) start(true); }, delay);
      return;
    }
    const note = c.releaseNote || (c.draft.trim() ? "Microphone stopped." : "Microphone stopped. Tap the mouth to try again.");
    c.releaseNote = ""; patch({ phase: "ready", note });
    if (c.conversation && c.draft.trim() && !c.partial && !document.hidden) { send(); }
    else {
      dropSpeculation();
      const words = c.draft.trim();
      traceEnd(words ? "unfinished" : "no-words");
      if (c.conversation) { pauseConversation(); releaseWake(); if (!words) patch({ note: "I didn’t catch any words. Tap the mouth to resume." }); }
      // Unsent words go to the Ask Ember box (RUN sends them as text); the voice
      // panel has no review step of its own any more.
      if (words) { c.draft = ""; c.interrupted = false; c.partial = false; patch({ open: false, draft: "", partial: false, note: `${note} Your words are in the Ask Ember box.` }); options.current.onDraft?.(words); }
    }
  }
  // A re-armed mic that heard nothing: retry once, then say so and wait for a tap
  // instead of showing LISTENING over a dead microphone.
  function deadMic(rec, retry, note, outcome, { delay = 0, retryNote = "", trigger = "retry" } = {}) {
    if (c.rec !== rec || !["starting", "listening"].includes(c.mic)) return;
    c.retryMic = retry; c.releaseNote = retry ? "" : note;
    c.retryDelay = delay; c.retryNote = retryNote; c.nextTrigger = retry ? trigger : null;
    traceEnd(outcome);
    clearTimers(); abortMic();
    if (!retry) releaseWake();
  }
  function abortMic() {
    pauseConversation();
    const rec = c.rec;
    dropSpeculation();
    if (!rec || ["releasing", "unconfirmed"].includes(c.mic)) return;
    c.mic = "releasing"; releaseMicStream(); detach(rec); rec.onend = () => released(rec);
    patch({ phase: "releasing" });
    timer("release", () => { if (c.rec === rec) { c.mic = "unconfirmed"; patch({ phase: "unconfirmed", note: "Mic release was not confirmed. Check the device indicator before continuing." }); } }, 3000);
    try { rec.abort(); } catch {}
  }
  function stop(note = "Stopped. Your words and replies are still here.") {
    traceEnd("stopped");
    closeEar();
    // A late recognition end must not revive a retry after Stop/close/hidden-page.
    c.retryMic = false; c.retryDelay = 0; c.retryNote = ""; c.nextTrigger = null;
    pauseConversation(); c.epoch++; c.releaseNote = note; c.request?.abort(); c.request = null; clearTimers(); endStream();
    if (c.rec && c.draft.trim()) c.interrupted = true;
    // Preserve the mic-release gate even when Stop is pressed more than once.
    if (c.rec && ["releasing", "unconfirmed"].includes(c.mic)) {
      if (c.mic === "releasing") timer("release", () => { if (c.rec) { c.mic = "unconfirmed"; patch({ phase: "unconfirmed", note: "Check the device mic indicator before continuing." }); } }, 3000);
    } else abortMic();
    clearAudio(); releaseWake(); patch({ phase: c.rec ? c.mic : "ready", note });
  }
  function finish() {
    const rec = c.rec;
    if (!rec || !["starting", "listening"].includes(c.mic)) return;
    mark("finish"); clearTimers(); c.mic = "stopping"; patch({ phase: "stopping", note: "Finishing your words…" });
    timer("finish", () => { if (c.rec === rec) abortMic(); }, rec.backup ? 18000 : 3000);
    try { rec.stop(); } catch { abortMic(); }
  }
  // Browser speech can fail even with a working microphone. Keep the user's
  // active Talk session, record a single utterance and use Ember's existing
  // authenticated transcription route. Stop/hidden cancels capture and fetch.
  function backupMic() {
    let stream, ctx, recorder, poll, deadline, ended = false, finishing = false;
    let voiced = 0, last = 0;
    const controller = new AbortController(), chunks = [];
    const closeInput = () => {
      clearInterval(poll);
      stopTracks(stream);
      ctx?.close().catch(() => {});
      ctx = null;
    };
    const end = () => {
      if (ended) return;
      ended = true;
      clearTimeout(deadline);
      controller.abort();
      if (recorder?.state === "recording") recorder.stop();
      closeInput();
      queueMicrotask(() => rec.onend?.());
    };
    function fail(error) {
      if (ended) return;
      rec.onerror?.({ error });
      end();
    }
    async function transcribe() {
      if (ended || !finishing) return end();
      const blob = new Blob(chunks, { type: recorder.mimeType });
      if (!blob.size || blob.size > 2 * 1024 * 1024) return fail("recording");
      deadline = setTimeout(() => fail("transcription"), 16000);
      try {
        const bytes = new Uint8Array(await blob.arrayBuffer());
        let binary = "";
        for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        if (ended) return;
        const response = await fetch("/api/voice/transcribe", {
          method: "POST", redirect: "error", credentials: "same-origin", signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mime: blob.type, audio: btoa(binary) })
        });
        if (!response.ok) return fail(response.status === 422 ? "no-speech" : "transcription");
        const text = (await response.json()).text?.trim();
        if (ended) return;
        if (!text) return fail("no-speech");
        const result = [{ transcript: text }];
        result.isFinal = true;
        rec.onresult?.({ resultIndex: 0, results: [result] });
        end();
      } catch { fail("transcription"); }
    }
    const rec = {
      backup: true, abort: end,
      stop() {
        if (ended || finishing) return;
        if (!recorder || voiced < 3) return end();
        finishing = true;
        patch({ phase: "stopping", note: "Transcribing…" });
        recorder.stop();
        closeInput();
      },
      async start() {
        try {
          ctx = new (window.AudioContext || window.webkitAudioContext)();
          ctx.resume().catch(() => {});
          stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
          if (ended) return stopTracks(stream);
          if (ctx.state !== "running") return fail("recording");
          const meter = ctx.createAnalyser();
          meter.fftSize = 2048;
          const samples = new Float32Array(meter.fftSize);
          const source = ctx.createMediaStreamSource(stream);
          source.connect(meter);
          recorder = new MediaRecorder(stream, { audioBitsPerSecond: 64000 });
          recorder.ondataavailable = e => { if (!ended && e.data.size) chunks.push(e.data); };
          recorder.onstop = transcribe;
          recorder.onerror = () => fail("recording");
          recorder.start();
          rec.onstart?.(); rec.onaudiostart?.();
          patch({ note: "Listening. Ember will transcribe your voice." });
          poll = setInterval(() => {
            meter.getFloatTimeDomainData(samples);
            let sum = 0;
            for (const sample of samples) sum += sample * sample;
            if (Math.sqrt(sum / samples.length) > 0.012) {
              last = performance.now();
              voiced++;
            } else if (voiced >= 3 && performance.now() - last > 1050) finish();
          }, 50);
        } catch (e) { fail(e.name === "NotAllowedError" ? "not-allowed" : "recording"); }
      }
    };
    return rec;
  }
  // `adopted` is the second microphone, already hearing him, after he talked over her.
  function start(continuing = false, adopted = null) {
    if (continuing === true && !c.conversation) return;
    if (c.rec || !options.current.enabled || document.hidden || (!adopted && (c.request || options.current.blocked))) return;
    patch({ open: true });
    if (!capable) { patch({ note: "Voice recognition is unavailable in this browser. Use the text box, or try Safari on iPhone or Chrome on Mac." }); return; }
    const rearm = continuing === true;
    // A tap starts a new conversation: an old reply's leftover is not "the rest" any more.
    if (!rearm) c.rest = "";
    const trigger = rearm ? c.nextTrigger || "auto" : "tap";
    c.nextTrigger = null;
    if (!rearm) { c.backup = false; c.retried = false; c.deafRetried = false; }
    stop(); c.conversation = true; c.partial = false; patch({ conversation: true }); c.releaseNote = ""; c.blob = null; c.answer = "";
    c.spec = ""; c.specDropped = 0; c.cutIn = Boolean(adopted);
    // Inside the tap: open (or wake) Jenny's Web Audio player before any await.
    if (!rearm) ensureContext();
    traceBegin(trigger); mark("start-called");
    const prefix = c.interrupted ? c.draft.trim() : "";
    c.draft = prefix; patch({ draft: prefix, answer: "", partial: false });
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let rec;
    try { rec = adopted ? adopted.rec : canRecord && (c.backup || !Recognition) ? backupMic() : new Recognition(); } catch { pauseConversation(); patch({ note: "The browser could not start speech recognition. Try again when ready." }); return; }
    if (rec.backup) c.backup = true;
    c.rec = rec; c.mic = "starting"; keepAwake(); session("auto");
    c.micStream = adopted ? adopted.stream : null;
    rec.lang = "en-US"; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
    let audioSeen = Boolean(adopted), wordsSeen = false;
    rec.onaudiostart = () => { if (c.rec !== rec) return; mark("audiostart"); audioSeen = true; c.audioEvidence = true; if (rearm) c.retried = false; };
    rec.onstart = () => {
      if (c.rec !== rec || c.mic !== "starting") return;
      mark("onstart");
      if (c.trace) c.trace.session = navigator.audioSession ? `${navigator.audioSession.type}/${navigator.audioSession.state}` : null;
      clearTimers(); c.mic = "listening"; patch({ phase: "listening", note: rearm ? "Your turn. Say “stop” to finish." : "Listening. Pause for an answer; say “stop” to finish." });
      timer("turn", finish, 30000);
      if (rearm && !rec.backup) {
        // Chrome sends audiostart when capture really begins, so a browser that sent
        // it before is held to it. WebKit sends it whether or not sound will ever
        // arrive (see DEAF SECOND TURN above), so on WebKit only words count.
        if (c.audioEvidence && !webkit) timer("live", () => { if (!audioSeen) { const retry = !c.retried; c.retried = true; deadMic(rec, retry, `Your phone didn’t reopen the microphone after ${voiceName()} spoke. Tap the mouth to answer.`, retry ? "no-audio-retry" : "no-audio"); } }, REARM_AUDIO_MS);
        timer("words", () => {
          if (wordsSeen || c.mic !== "listening") return;
          // One fresh recognizer after a 3 s gap (reports put the iOS recovery
          // window at seconds), then pause rather than listen into a dead mic.
          const retry = !c.deafRetried; c.deafRetried = true;
          deadMic(rec, retry, "Paused: no words heard. Tap the mouth to answer.", retry ? "no-words-retry" : "no-words",
            { delay: REARM_DEAF_RETRY_MS, retryNote: "I didn’t hear anything. Listening again…", trigger: "deaf-retry" });
        }, REARM_WORDS_MS);
      }
    };
    rec.onsoundstart = () => { if (c.rec === rec) { mark("soundstart"); clearTimeout(c.timers.grace); clearTimeout(c.timers.spec); } };
    rec.onspeechstart = () => { if (c.rec === rec) { mark("speechstart"); clearTimeout(c.timers.grace); clearTimeout(c.timers.spec); } };
    rec.onresult = event => {
      if (c.rec !== rec || !["starting", "listening", "stopping"].includes(c.mic)) return;
      clearTimeout(c.timers.grace); clearTimeout(c.timers.spec); wordsSeen = true; c.deafRetried = false;
      mark("first-result"); mark("last-result", true);
      // After he talked over her, the results from before that moment are her voice, and
      // the first one after it opened with `skip` words of her sentence.
      const results = Array.from(event.results).slice(adopted?.from || 0);
      const said = results.map(r => r[0]?.transcript || "").join(" ").trim();
      const words = adopted?.skip ? said.split(/\s+/).slice(adopted.skip).join(" ") : said;
      if (results.some(r => r.isFinal)) mark("first-final");
      const changed = results.slice(Number.isInteger(event.resultIndex) ? Math.max(0, event.resultIndex - (adopted?.from || 0)) : 0);
      const complete = results.length > 0 && results.every(r => r.isFinal) && changed.some(r => r.isFinal);
      const wholeStop = complete && VOICE_STOP.test(words);
      const lastStop = complete && VOICE_STOP.test(changed.at(-1)?.[0]?.transcript?.trim() || "");
      if (wholeStop || lastStop) {
        // Do not send the command or let recognition's end event auto-send/rearm.
        // Retain any preceding dictation for manual review, as the Stop button does.
        const prior = wholeStop ? "" : results.slice(0, -1).map(r => r[0]?.transcript || "").join(" ").trim();
        c.draft = [prefix, prior].filter(Boolean).join(" ").slice(0, 2000);
        c.partial = false; c.interrupted = Boolean(c.draft); c.rest = ""; c.retryMic = false; c.nextTrigger = null;
        patch({ draft: c.draft, partial: false });
        stop("Voice stopped. Tap the mouth to talk again.");
        return;
      }
      c.draft = [prefix, words].filter(Boolean).join(" ").slice(0, 2000);
      c.partial = results.some(r => !r.isFinal);
      patch({ draft: c.draft, partial: c.partial });
      if (c.spec && c.spec !== c.draft.trim()) dropSpeculation();
      if (c.mic === "listening" && words && !results.some(r => !r.isFinal) && changed.some(r => r.isFinal) && !(adopted && HOLD_ONLY.test(words))) {
        // Words that would be saved as they are ("remind me to call Mike…") get longer, in
        // case "…tomorrow at 3" is still coming.
        const pause = Math.max(options.current.fast ? voicePause(c.draft) : PAUSE_MS, options.current.saves?.(c.draft.trim()) ? PAUSE_SAVE_MS : 0);
        if (c.trace) c.trace.pauseMs = pause;
        timer("grace", finish, pause);
        if (options.current.fast && !c.spec) timer("spec", speculate, SPEC_DELAY_MS);
      }
    };
    function useBackup(reason) {
      if (!canRecord || rec.backup || c.backup || !c.conversation || document.hidden ||
          wordsSeen || c.draft.trim() || !["starting", "listening"].includes(c.mic) ||
          !["audio-capture", "network", "aborted", "no-speech", "empty-end"].includes(reason)) return false;
      c.backup = true; c.retryMic = true; c.nextTrigger = "retry"; c.retryDelay = 180;
      c.retryNote = "Opening Ember’s microphone…";
      traceEnd("no-words-retry");
      return true;
    }
    rec.onerror = event => {
      if (c.rec !== rec) return;
      if (c.trace) c.trace.error = String(event.error || "unknown").slice(0, 24);
      mark("error");
      if (useBackup(event.error)) { clearTimers(); abortMic(); return; }
      c.interrupted = Boolean(c.draft); clearTimers(); abortMic(); releaseWake();
      const notes = { "recording": "Could not open the microphone. Check your audio input and try again.", "transcription": "Ember could not transcribe that. Please try again.", "not-allowed": "Microphone permission was denied. Allow it in browser and device settings, then retry.", "audio-capture": "The microphone is unavailable. Finish any other recording or call, then retry.", "no-speech": "No speech was detected. Tap the mouth to retry.", "network": "Speech recognition lost its connection. Your received words are still here.", "service-not-allowed": "The browser’s speech service is unavailable. Check Safari/Siri settings or use typed chat." };
      c.releaseNote = notes[event.error] || "Speech recognition was interrupted. Your received words are still here.";
      patch({ note: c.releaseNote });
    };
    rec.onend = () => {
      if (c.rec !== rec) return;
      useBackup("empty-end");
      released(rec);
    };
    if (adopted) {
      // It is running already, so there is no start to wait for: go straight to his words.
      rec.onstart(); patch({ note: "Go ahead. I’m listening." });
      rec.onresult(adopted.event);
      return;
    }
    patch({ phase: "starting", note: "Allow the microphone if prompted. Waiting for the browser…" });
    timer("start", () => { if (c.rec === rec) { abortMic(); releaseWake(); patch({ note: "Microphone start timed out. Check permissions before retrying." }); } }, 15000);
    try { rec.start(); } catch (error) {
      if (!["NotAllowedError", "SecurityError"].includes(error.name) && useBackup("audio-capture")) { released(rec); return; }
      pauseConversation(); released(rec); releaseWake(); patch({ note: "The microphone could not start. Try again when ready." });
    }
  }
  // INTERRUPT (2026-11-11, Brady: "I tried to respond to her in the middle of her
  // talking, and she cannot hear me, and she just keeps kind of rambling on").
  // The mic is off while Jenny plays, on purpose: through a car's speakers it
  // would hear her and answer itself, and on iOS 27 an open mic degrades playback
  // (WebKit 326286). So one tap on her cuts her off and listens at once.
  function interrupt() {
    if (c.phase !== "playing") return;
    traceEnd("interrupted");
    stop("Go ahead. I’m listening.");
    c.conversation = true; c.nextTrigger = "interrupt"; patch({ conversation: true });
    let tries = 0;
    const go = () => {
      if (!c.live || !c.conversation || c.rec || document.hidden) return;
      // The cancelled reply takes a moment to release the chat.
      if ((c.request || options.current.blocked) && ++tries < 15) { timer("next", go, 100); return; }
      start(true);
      if (!c.rec) { pauseConversation(); patch({ note: "Tap the mouth to talk." }); }
    };
    go();
  }
  // TALK OVER HER (Ember 2.0). While she speaks in a conversation, a second recognizer
  // listens on one echo-cancelled microphone track. Two words that are his, or a short
  // command such as "wait", stop her at once, and that same recognizer simply becomes
  // his next turn, so nothing he says is lost to a restart. Only where the browser can
  // do it and the setting is on; any failure leaves the tap, exactly as before.
  function closeEar() {
    const ear = c.ear; c.ear = null;
    if (!ear) return;
    clearTimeout(ear.again);
    if (ear.rec) { detach(ear.rec); try { ear.rec.abort(); } catch {} }
    stopTracks(ear.stream);
    if (c.earState === "listening") setEar("ready");
  }
  function setEar(value) { c.earState = value; patch({ ear: value }); }
  // BEFORE HIS FIRST SOUND, NEVER DURING (2026-12-28, Brady: "Ember still cuts out"; the
  // sound dropped while the screen went on as if he were talking, on monitor or USB
  // speakers). This microphone used to open a fraction of a second into each reply. Opening
  // an echo-cancelled microphone makes Chrome rebuild the sound output it is playing
  // through, and speakers that take a moment to lock on again play that as silence. So it
  // opens when his words are sent, while Ember is still thinking, and only the recognizer
  // starts when the sound does. Nothing is listened to until then.
  function primeEar() {
    if (c.backup || c.ear || c.earState === "unsupported" || !options.current.talkOver || !c.conversation || c.rec || document.hidden) return;
    if (!talkOverCapable()) { setEar("unsupported"); return; }
    const ear = c.ear = { stream: null, rec: null, restarts: 0, again: 0, openedAt: 0, started: false, ready: null };
    ear.ready = (async () => navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }))().then((stream) => {
      // The reply may have ended, failed or been stopped while the microphone was opening.
      if (c.ear !== ear) { stopTracks(stream); return false; }
      ear.stream = stream; ear.openedAt = performance.now(); return true;
    }, () => { if (c.ear === ear) { closeEar(); setEar("unsupported"); } return false; });
  }
  // The kind of microphone and speaker in use, one word each, for the trace.
  async function noteDevices() {
    try {
      const list = await navigator.mediaDevices?.enumerateDevices?.();
      if (!Array.isArray(list)) return;
      const kind = (wanted) => { const all = list.filter((d) => d.kind === wanted), d = all.find((x) => x.deviceId === "default") || all[0]; return d ? deviceKind(d.label) : null; };
      c.devices = { in: kind("audioinput"), out: kind("audiooutput") };
    } catch {}
  }
  async function openEar() {
    if (c.backup || c.earState === "unsupported" || !options.current.talkOver || !c.conversation || c.rec || c.phase !== "playing" || document.hidden) return;
    // A reply that did not come through send(): Play pressed by hand, or the setting turned on mid-reply.
    if (!c.ear) primeEar();
    const ear = c.ear;
    if (!ear || ear.started) return;
    ear.started = true;
    const failed = () => { if (c.ear !== ear) return; closeEar(); setEar("unsupported"); };
    if (!(await ear.ready) || c.ear !== ear) return;
    // She may have finished, or he may have tapped, while the microphone was opening.
    if (c.phase !== "playing") { closeEar(); return; }
    const track = ear.stream.getAudioTracks()[0];
    if (!track) { failed(); return; }
    // How long the microphone had been open when his first sound came (negative: it opened
    // after), and what the browser gave it. Numbers only.
    if (c.trace && !c.trace.ear) {
      let got = {}; try { got = track.getSettings?.() || {}; } catch {}
      c.trace.ear = { lead: Math.round((c.soundAt || performance.now()) - ear.openedAt), rate: Number.isFinite(got.sampleRate) ? got.sampleRate : null, aec: typeof got.echoCancellation === "boolean" ? got.echoCancellation : null };
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const listen = () => {
      if (c.ear !== ear || c.phase !== "playing") return;
      let rec;
      try { rec = new Recognition(); } catch { failed(); return; }
      ear.rec = rec;
      rec.lang = "en-US"; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
      rec.onstart = () => { if (c.ear === ear) setEar("listening"); };
      rec.onresult = (event) => {
        if (c.ear !== ear || ear.rec !== rec || c.phase !== "playing") return;
        const from = Number.isInteger(event.resultIndex) ? event.resultIndex : 0;
        const heard = Array.from(event.results).slice(from).map((r) => r[0]?.transcript || "").join(" ").trim();
        const early = !c.soundAt || performance.now() - c.soundAt < EAR_SETTLE_MS;
        const own = heard && cutsIn(heard, c.saying.join(" "), early);
        // Counts only, never words: enough to tell a real interruption from an echo later.
        if (own && c.trace) c.trace.cut = { ms: c.soundAt ? Math.round(performance.now() - c.soundAt) : null, heard: heard.split(/\s+/).length, own: own.split(/\s+/).length };
        if (own) takeOver({ rec, stream: ear.stream, from, skip: heard.split(/\s+/).length - own.split(/\s+/).length, event });
      };
      // Silence is normal here. Anything else means this browser cannot do it.
      rec.onerror = (event) => { if (!["no-speech", "aborted"].includes(event.error)) failed(); };
      rec.onend = () => {
        if (c.ear !== ear || ear.rec !== rec) return;
        detach(rec); ear.rec = null; setEar("ready");
        if (++ear.restarts <= 5) ear.again = setTimeout(listen, 250); else closeEar();
      };
      try { rec.start(track); } catch { failed(); }
    };
    listen();
  }
  function takeOver(adopted) {
    traceEnd("interrupted");
    c.ear = null; setEar("ready");
    // Silence first; the recognizer and its track now belong to his turn.
    stop("Go ahead. I’m listening.");
    c.conversation = true; c.nextTrigger = "talk-over"; c.interrupted = false; c.draft = "";
    start(true, adopted);
    if (c.rec !== adopted.rec) { detach(adopted.rec); try { adopted.rec.abort(); } catch {} stopTracks(adopted.stream); }
  }
  function phraseAt(time, duration) {
    if (!c.phrases.length || c.phase !== "playing") return;
    const index = Number.isFinite(duration) && duration > 0 ? Math.min(c.phrases.length - 1, Math.floor(time / duration * c.phrases.length)) : 0;
    if (index !== c.phraseIndex) { c.phraseIndex = index; patch({ phrase: c.phrases[index], phraseKey: ++c.phraseKey }); }
  }
  async function playElement(epoch, pauseOnFail = false) {
    const audioEpoch = c.audioEpoch;
    let timeout;
    try {
      const deadline = new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error("playback-timeout")), 5000); c.timers.play = timeout; });
      await Promise.race([audioRef.current.play(), deadline]);
    } catch {
      if (c.live && c.epoch === epoch && c.audioEpoch === audioEpoch) {
        closeEar(); session("auto"); releaseWake(); if (pauseOnFail) pauseConversation();
        patch({ phase: "ready", note: `Audio is ready. Tap Play on the player below to hear ${voiceName()}.` });
      }
    } finally { clearTimeout(timeout); if (c.timers.play === timeout) delete c.timers.play; }
  }
  async function playReply(epoch) {
    if (!c.live || c.epoch !== epoch || c.rec || document.hidden) return;
    const audio = audioRef.current;
    clearAudio();
    const audioEpoch = c.audioEpoch;
    if (webReady() && await playWeb(c.blob, epoch)) return;
    if (!c.live || c.epoch !== epoch || c.audioEpoch !== audioEpoch || c.rec || document.hidden) return;
    c.url = URL.createObjectURL(c.blob); c.out = "element"; if (c.trace) c.trace.out ||= "element"; audio.src = c.url; audio.load();
    patch({ audioReady: true, phase: "ready", note: `${voiceName()} is ready. Tap Play if playback does not start.` });
    session("playback");
    await playElement(epoch);
  }
  // SENTENCE STREAMING (2026-11-08). A spoken turn used to wait for the whole
  // reply and then for one MP3 of all of it. Now the first sentence goes to Jenny
  // while the rest is still being written; later sentences are grouped into larger
  // clips, fetched in parallel and played in order on the same player. Same 1000
  // character spoken cap, same voice, same Stop/interrupt rules.
  const FIRST_CLIP_MIN = 1, CLIP_MIN = 160, SPOKEN_MAX = 1000;
  // SPOKEN TURN CAP (2026-11-14). Brady: "DO NOT have her dumbass voice talk forever
  // to tell me 12 hours worth of information". The 1-3 sentence rule was only a
  // prompt instruction, so nothing stopped a long answer from being read out. A
  // conversation turn now stops speaking at the first of:
  //   - 4 sentences (a line break or ";" counts; a heading line ending in ":" does not),
  //   - the 4th time of day ("3 PM", "noon"): an hour-by-hour list stops at 3 hours,
  //     cut at the comma or semicolon before it, even when written as one sentence,
  //   - the last sentence end inside 420 written characters (units such as "mph"
  //     and "°" are longer spoken, so this is roughly 25 to 35 seconds).
  // "3 p.m.", "Dr.", "Mike T.", "Aug.", "U.S." and list markers like "2." are not
  // sentence ends; "the high is 41." is. The live-data guard's warning is never cut
  // (it is spoken after the kept part), narration before a lookup is skipped, and
  // "keep going" reads the next part. The full reply always stays on screen; an
  // explicit Read reply keeps the older 1000-character limit.
  const TURN_SENTENCES = 4, TURN_TIMES = 3, TURN_SPOKEN_MAX = 420;
  const ABBREV = /^(?:[ap]\.m\.|u\.s\.|e\.g\.|i\.e\.|(?:mr|mrs|ms|dr|st|vs|approx|jr|sr|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec|mon|tue|tues|wed|thu|thur|thurs|fri|sat|sun)\.)$/i;
  const TIME_OF_DAY = /\b\d{1,2}(?::\d{2})?\s?[ap]\.?m\b\.?|\bnoon\b|\bmidnight\b/gi;
  // Where a sentence-count or length limit stops the text, or null while streaming
  // text has not reached it. A sentence end at the very end of still-streaming text
  // is not trusted yet.
  function sentenceStop(text, final) {
    const re = /[.!?…]["”’)\]]*(?=\s|$)|;(?=\s)|\n+/g;
    let count = 0, inside = -1, prev = -1, m;
    while ((m = re.exec(text))) {
      const at = m.index + m[0].length;
      if (at > TURN_SPOKEN_MAX) break;
      if (at >= text.length && !final) break;
      const before = text.slice(0, m.index);
      if (m[0][0] === ".") {
        const tok = text.slice(0, m.index + 1).match(/\S+$/)?.[0] || "";
        const pre = text.slice(0, m.index + 1 - tok.length);
        // A one-letter initial ("Mike T."), a known abbreviation, or a list number
        // at the start of a line or right after a sentence end ("Saturday. 2. Sarah").
        if (/^[A-Z]\.$/.test(tok) || ABBREV.test(tok) ||
            (/^\d\.$/.test(tok) && (!pre.trim() || /[.!?…]\s*$|\n\s*$/.test(pre)))) continue;
      }
      // A line break straight after a sentence end is the same boundary, not another,
      // and a heading line ("Top three voicemails:") is not a sentence.
      const joined = prev >= 0 && !/[\p{L}\p{N}]/u.test(text.slice(prev, m.index));
      if (m[0][0] === "\n" && /:\s*$/.test(before)) continue;
      prev = at;
      if (joined || !/[\p{L}\p{N}]/u.test(before)) { if (inside >= 0) inside = at; continue; }
      count++; inside = at;
      if (count >= TURN_SENTENCES) return { end: at, cut: false };
    }
    if (text.length > TURN_SPOKEN_MAX) {
      if (inside > 0) return { end: inside, cut: false };
      const space = text.lastIndexOf(" ", TURN_SPOKEN_MAX);
      return { end: space > 0 ? space : TURN_SPOKEN_MAX, cut: true };
    }
    return final ? { end: text.length, cut: false } : null;
  }
  // Stop before the 4th time of day, at the last comma, semicolon, colon, dash, "and",
  // sentence end or line break after the 3rd. A range ("6 AM to noon", "1-5 PM",
  // "from 2 PM until 4 PM") counts as one time.
  const TIME_RANGE = new RegExp("^\\s*(?:to|until|till|through|thru|[-–—])\\s*(?:" + TIME_OF_DAY.source + ")", "i");
  function timeStop(text) {
    const re = new RegExp(TIME_OF_DAY.source, "gi");
    let m, n = 0, third = 0;
    while ((m = re.exec(text))) {
      const range = TIME_RANGE.exec(text.slice(re.lastIndex));
      if (range) re.lastIndex += range[0].length;
      if (++n <= TURN_TIMES) { third = re.lastIndex; continue; }
      const head = text.slice(0, m.index), bre = /([,;:])\s|([.!?…]["”’)\]]*)\s|\n|\s(?:[-–—]|and)\s/g;
      let b, end = -1, sentence = false;
      while ((b = bre.exec(head))) {
        if (b.index < third) continue;
        end = b[1] || b[2] ? b.index + (b[2] ? b[2].length : 0) : b[0][0] === "\n" ? b.index : b.index;
        sentence = Boolean(b[2]) || b[0][0] === "\n";
      }
      if (end < third) { end = head.trimEnd().length; sentence = false; }
      return { end, cut: !sentence };
    }
    return null;
  }
  function spokenStop(text, final) {
    const a = sentenceStop(text, final), b = timeStop(text);
    if (!b) return a;
    // Streaming: the time limit is already known even when the sentence limit is not.
    return !a || b.end < a.end ? b : a;
  }
  function spokenPart(text) {
    const stop = spokenStop(text, true);
    const head = text.slice(0, stop.end).trim();
    const capped = stop.end < text.trimEnd().length;
    return { text: stop.cut && capped ? head.replace(/[,;:]$/, "") + "…" : head, capped, rest: capped ? text.slice(stop.end).replace(/^[\s,;:]+/, "").trim() : "" };
  }
  // Brady's way to hear what the cap left out, without a new model request.
  const MORE_Q = /^(?:(?:ok(?:ay)?|yes|yeah|sure)[,\s]+)?(?:keep going|go on|go ahead|continue|(?:tell me |read me |read |give me )?the rest(?: of it)?|what else|(?:tell me )?more)[.!?\s]*$/i;
  function endStream() { const s = c.stream; c.stream = null; s?.controller.abort(); }
  // The first clip may end at a comma, colon, semicolon or dash once it is long enough to
  // sound like a phrase, so a long opening sentence does not hold back the first sound.
  const CLAUSE_MIN = 45;
  function clipEnd(text, min, first, clause = 0) {
    const re = /[.!?…]["”’)\]]*(?=\s)|\n+/g;
    let end = -1, m;
    while ((m = re.exec(text))) {
      const at = m.index + m[0].length;
      // A short complete answer can speak now; an abbreviation is not an answer.
      // Match the spoken-cap rules so "Dr. Smith" and "3 p.m." stay together.
      if (m[0][0] === ".") {
        const tok = text.slice(0, m.index + 1).match(/\S+$/)?.[0] || "";
        const pre = text.slice(0, m.index + 1 - tok.length);
        if (/^[A-Z]\.$/.test(tok) || ABBREV.test(tok) ||
            (/^\d\.$/.test(tok) && (!pre.trim() || /[.!?…]\s*$|\n\s*$/.test(pre)))) continue;
      }
      if (at >= min) { end = at; if (first) break; }
    }
    if (first && clause && end < 0) {
      // A space must follow, so "10:30", "1,000", "10–4" and "6-foot" stay whole.
      const pause = /[,;:](?=\s)|\s[–—-](?=\s)|—(?=\S)/g;
      while ((m = pause.exec(text))) if (m.index + m[0].length >= clause) return m.index + m[0].length;
    }
    return end;
  }
  function feedSpeech(epoch, text, final = false, base = 0, tail = "") {
    const s = c.stream;
    if (!s || s.epoch !== epoch || !c.live) return;
    if (!final) { s.streamed = true; mark("first-text"); }
    // Text before a lookup result is narration: skipped while nothing after the current
    // start point has been spoken. Once the answer has started, a later lookup in the
    // same turn moves nothing, so the cap counts across the whole turn.
    if (base > (s.base || 0) && base <= text.length &&
        (s.said <= (s.base || 0) || (s.lookups === 1 && s.spoken < 24))) {
      // A short acknowledgement before the first lookup is not an answer. Only
      // the first lookup gets this allowance: a later lookup cannot reset the cap.
      s.base = base; s.said = base; s.spoken = 0; s.capped = false; s.lead = s.clips.length;
    }
    const from = s.base || 0;
    // Only the text up to the turn cap is ever spoken; once the cap point is known,
    // that prefix is complete even if the model is still writing.
    const found = spokenStop(text.slice(from), final);
    const stop = found && { end: from + found.end, cut: found.cut };
    const view = stop ? text.slice(0, stop.end) : text, viewFinal = final || Boolean(stop);
    while (!s.capped && s.spoken < SPOKEN_MAX) {
      const rest = view.slice(s.said);
      if (!rest.trim()) { s.said = view.length; break; }
      const first = s.clips.length === (s.lead || 0);
      let end = clipEnd(rest, first ? FIRST_CLIP_MIN : CLIP_MIN, first, options.current.fast ? CLAUSE_MIN : 0);
      if (end < 0 && viewFinal) end = rest.length;
      if (end < 0) break;
      let piece = rest.slice(0, end).trim();
      s.said += end;
      if (stop?.cut && s.said >= view.length && piece && stop.end < text.trimEnd().length) piece = piece.replace(/[,;:]$/, "") + "…";
      const room = SPOKEN_MAX - s.spoken;
      if (piece.length > room) { piece = piece.slice(0, room - 1).replace(/\s+\S*$/, "") + "…"; s.capped = true; }
      if (/[\p{L}\p{N}]/u.test(piece)) { s.spoken += piece.length; queueClip(s, piece); }
    }
    if (stop && s.said >= view.length) s.capped = true;
    if (final) {
      s.done = true;
      if (stop && stop.end < text.trimEnd().length) {
        c.rest = text.slice(stop.end).replace(/^[\s,;:]+/, "").trim(); c.spokenShort = true;
        if (c.phase === "playing") patch({ note: SHORT_NOTE });
      }
      // The live-data guard's warning is always spoken, after whatever the cap kept.
      if (tail && !s.tail) { s.tail = true; queueClip(s, tail); }
      if (s.clips.length && s.waiting && s.playing >= 0 && s.playing + 1 >= s.clips.length) { s.waiting = false; finishTurn(); }
    }
  }
  function queueClip(s, text) {
    const clip = { text, blob: null };
    const index = s.clips.push(clip) - 1;
    c.spokeEpoch = s.epoch;
    if (!index) mark("first-clip-request");
    const controller = new AbortController();
    s.controller.signal.addEventListener("abort", () => controller.abort(), { once: true });
    const timeout = setTimeout(() => controller.abort(), 15000);
    requestSpeech(text, controller.signal)
      .then(async (response) => {
        verifySpeechResponse(response);
        if (!(response.headers.get("content-type") || "").startsWith("audio/")) throw new Error("No playable audio was returned. Your reply is saved.");
        const blob = await response.blob();
        if (blob.size < 200 || blob.size > 2 * 1024 * 1024) throw new Error("The speech audio was empty or invalid. Your reply is saved.");
        if (c.stream !== s) return;
        clip.blob = blob;
        if (!index) mark("first-clip-ready");
        if (s.waiting && index === s.playing + 1) { s.waiting = false; playClip(s, index); }
      })
      .catch((error) => {
        if (c.stream !== s || !c.live) return;
        traceEnd("speech-failed");
        closeEar(); endStream(); pauseConversation(); clearAudio(); releaseWake();
        patch({ phase: "ready", note: error.name === "AbortError" ? "Speech timed out. Your reply is saved; retry speech when ready." : error.message });
      })
      .finally(() => clearTimeout(timeout));
  }
  function playClip(s, index) {
    if (!c.live || c.stream !== s || s.epoch !== c.epoch || c.rec || document.hidden) return;
    const clip = s.clips[index];
    s.playing = index;
    // The recognizer runs a little behind, so the clip before this one still counts.
    // The whole reply so far: what the microphone hears as one breath can run across three clips.
    c.saying = [...c.saying, clip.text].slice(-8);
    c.phrases = emberPhrases(clip.text); c.phraseIndex = -1;
    if (webReady()) {
      const epoch = c.epoch, audioEpoch = c.audioEpoch; keepAwake();
      playWeb(clip.blob, epoch).then(ok => { if (!ok && c.stream === s && s.playing === index && c.epoch === epoch && c.audioEpoch === audioEpoch) playClipElement(s, index); });
      return;
    }
    playClipElement(s, index);
  }
  function playClipElement(s, index) {
    if (!c.live || c.stream !== s || s.epoch !== c.epoch || c.rec || document.hidden) return;
    const audio = audioRef.current, clip = s.clips[index];
    if (c.url) URL.revokeObjectURL(c.url);
    c.url = URL.createObjectURL(clip.blob); c.out = "element"; if (c.trace) c.trace.out ||= "element";
    audio.src = c.url; audio.load();
    session("playback"); keepAwake();
    if (index === 0) patch({ audioReady: true });
    playElement(c.epoch, true);
  }
  async function speak(turn = false, source) {
    // The Read reply button passes its click event as `turn`; only true caps the turn.
    const full = typeof source === "string" ? source : c.answer;
    if (source !== VOICE_SAMPLE) c.sample = "";
    if (!full || c.rec || c.request || !production || document.hidden) return;
    const epoch = ++c.epoch; keepAwake(); ensureContext();
    let part = null;
    if (turn === true) {
      const caveat = full.endsWith(LIVE_CAVEAT) ? LIVE_CAVEAT : "";
      const body = caveat ? full.slice(0, -caveat.length).trimEnd() : full;
      const kept = spokenPart(body);
      c.rest = kept.rest;
      part = { text: caveat ? `${kept.text} ${caveat}` : kept.text, capped: kept.capped };
    }
    const long = full.length > 1000;
    const spoken = part ? part.text : long ? full.slice(0, 997).replace(/\s+\S*$/, "") + "…" : full;
    if (!/[\p{L}\p{N}]/u.test(spoken)) {
      endStream(); pauseConversation(); clearAudio(); releaseWake();
      patch({ phase: "ready", note: "The reply is on screen; there are no words to read aloud." }); return;
    }
    c.spokenShort = part ? part.capped : false;
    // Only audio of the whole reply may be reused by Read reply.
    const whole = full === c.answer && !part?.capped;
    c.phrases = emberPhrases(spoken); c.saying = [spoken];
    if (c.blob && c.blobVoice === voiceNow() && !part && whole) { await playReply(epoch); return; }
    const controller = new AbortController(); c.request = controller;
    patch({ phase: "preparing", note: `Preparing ${voiceName()}’s voice…` });
    mark("first-clip-request");
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await requestSpeech(spoken, controller.signal);
      verifySpeechResponse(response);
      if (!(response.headers.get("content-type") || "").startsWith("audio/")) throw new Error("No playable audio was returned. Your reply is saved.");
      const blob = await response.blob();
      if (blob.size < 200 || blob.size > 2 * 1024 * 1024) throw new Error("The speech audio was empty or invalid. Your reply is saved.");
      if (!c.live || epoch !== c.epoch) return;
      c.blob = blob; c.blobVoice = voiceNow(); c.request = null; mark("first-clip-ready");
      await playReply(epoch);
      if (!whole && c.blob === blob) c.blob = null;
    } catch (error) { if (c.live && epoch === c.epoch) { traceEnd("speech-failed"); closeEar(); pauseConversation(); releaseWake(); patch({ phase: "ready", note: error.name === "AbortError" ? "Speech timed out. Your reply is saved; retry speech when ready." : error.message }); } }
    finally { clearTimeout(timeout); if (c.request === controller) c.request = null; }
  }
  async function send() {
    if (c.rec || c.request || options.current.blocked || !c.draft.trim() || !production || document.hidden) { dropSpeculation(); return; }
    // The request for these words, if one is running, is sendCommand's from here on.
    c.spec = ""; c.saying = [];
    // "Keep going" after a shortened spoken reply: the next part, with no new request.
    if (c.rest && MORE_Q.test(c.draft.trim())) {
      const rest = c.rest; c.rest = ""; mark("send"); endStream(); clearAudio(); primeEar();
      await speak(true, rest);
      return;
    }
    const epoch = ++c.epoch, controller = new AbortController(); c.request = controller;
    c.sample = ""; c.turnVoice = e2CrewTurn(c.draft)?.voice || "";      // settled here, once, for the whole reply
    c.answer = ""; c.blob = null; c.rest = ""; c.interrupted = false; c.spokenShort = false; clearAudio(); keepAwake(); endStream(); ensureContext();
    c.stream = { epoch, said: 0, spoken: 0, clips: [], playing: -1, waiting: true, done: false, capped: false, controller: new AbortController() };
    patch({ phase: "thinking", answer: "", note: "Ember is thinking. Your words are in the conversation below." });
    mark("send");
    // His turn is over and no sound is playing: the moment to open the talk-over microphone.
    primeEar(); noteDevices();
    let heard = { text: "", base: 0 };
    const timeout = setTimeout(() => controller.abort(), 60000);
    try {
      const result = await options.current.onSend(c.draft.trim(), {
        voiceSignal: controller.signal,
        onVoiceText: (text, base = 0) => { heard = { text, base }; feedSpeech(epoch, text, false, base); },
        // A live-data question holds Jenny until a real tool result arrives; this
        // short line keeps the wait from sounding like silence.
        onVoiceHold: (line) => { const s = c.stream; if (s?.epoch === epoch && !s.clips.length) { s.lead = 1; queueClip(s, line); } },
        onVoiceMeta: ({ headers, restart, ...meta }) => {
          if (headers) { mark("reply-headers"); return; }
          // The question is being asked again with a connector: nothing of the first try
          // counts as spoken, and the next text starts at its own beginning.
          if (restart && c.stream?.epoch === epoch) { Object.assign(c.stream, { said: 0, base: 0, spoken: 0, capped: false, lookups: 0, streamed: false, lead: c.stream.clips.length }); heard = { text: "", base: 0 }; } if (c.trace) c.trace.reply = { ...(c.trace.reply || {}), ...meta }; if (meta.tool) { mark("tool-result"); if (c.stream?.epoch === epoch) c.stream.lookups = (c.stream.lookups || 0) + 1; }
        },
      });
      if (!c.live || epoch !== c.epoch) return;
      c.request = null;
      if (!result) { traceEnd("reply-failed"); closeEar(); endStream(); pauseConversation(); clearAudio(); releaseWake(); patch({ phase: "ready", note: "The reply did not finish. Check the chat below before retrying." }); return; }
      mark("reply-complete");
      c.answer = result; patch({ answer: result });
      // Streamed sentences are already playing or queued; a reply that arrived in one
      // piece (no stream) is spoken the old way. A failed clip has already said why.
      // The guard's warning rides as a tail the cap never cuts. A streamed reply finishes
      // on the text that was streamed, so its offsets still line up.
      const caveat = result.endsWith(LIVE_CAVEAT) ? LIVE_CAVEAT : "";
      const body = caveat ? result.slice(0, -caveat.length).trimEnd() : result;
      if (c.stream?.epoch === epoch && (c.stream.streamed || c.stream.clips.length)) {
        feedSpeech(epoch, c.stream.streamed ? heard.text : body, true, c.stream.streamed ? heard.base : 0, caveat);
      }
      if (c.spokeEpoch !== epoch) { c.stream = null; await speak(true); }
    } catch { if (c.live && epoch === c.epoch) { traceEnd("reply-failed"); closeEar(); endStream(); pauseConversation(); clearAudio(); releaseWake(); patch({ phase: "ready", note: "The conversation could not finish. Your words remain available." }); } }
    finally { clearTimeout(timeout); if (c.request === controller) c.request = null; }
  }
  function playing() {
    if (c.rec || document.hidden || !options.current.enabled || (!c.url && !c.web)) { audioRef.current?.pause(); stopWeb(); return; }
    mark("first-sound");
    if (c.soundEpoch !== c.epoch) { c.soundEpoch = c.epoch; c.soundAt = performance.now(); }
    // Sending from the phone's controls can leave the mouth above the viewport.
    // Bring the speaking face back once; later scrolling stays under user control.
    if (c.phase !== "playing") showVoiceFace();
    session("playback"); keepAwake(); patch({ phase: "playing", note: c.spokenShort ? SHORT_NOTE : c.answer.length > 1000 ? "Speaking the first part only. The full reply is in the conversation below." : `${voiceName()} is speaking. Tap to interrupt.` });
    if (c.web) phraseAt(0, c.web.duration); else phraseAt(audioRef.current.currentTime, audioRef.current.duration);
    openEar();
  }
  function ended() {
    const s = c.stream;
    if (s && s.epoch === c.epoch && s.playing >= 0) {
      const next = s.playing + 1;
      if (next < s.clips.length) { if (s.clips[next].blob) playClip(s, next); else s.waiting = true; return; }
      if (!s.done) { s.waiting = true; return; }
    }
    finishTurn();
  }
  function finishTurn() {
    c.stream = null; closeEar();
    session("auto");
    mark("reply-ended"); c.replyEndedAt = performance.now();
    const played = Boolean(c.out);
    traceEnd(played ? "spoke" : "not-spoken");
    if (!played || !c.conversation || document.hidden || !options.current.enabled) { releaseWake(); patch({ phase: "ready", phrase: "" }); return; }
    const epoch = c.epoch;
    // Release Jenny's clip, player and Now Playing entry before the mic restart.
    // The Web Audio context itself stays running: that is the point (see above).
    clearAudio();
    patch({ phase: "ready", phrase: "", note: "Your turn…" });
    c.nextTrigger = "auto";
    timer("next", () => { if (c.live && c.conversation && c.epoch === epoch && !document.hidden) start(true); }, webkit || navigator.audioSession ? REARM_HANDOFF_WEBKIT_MS : REARM_HANDOFF_MS);
  }
  useEffect(() => {
    c.live = true;
    const hidden = () => { if (document.hidden) { stop("Paused when Ember left the screen. Review your words before continuing."); closeContext(); } };
    const exit = () => { stop("Voice stopped. Your completed conversation is saved."); closeContext(); };
    const audioInterrupted = () => { if (navigator.audioSession?.state === "interrupted") stop("Audio was interrupted. Finish the call or alert, then tap the mouth."); };
    document.addEventListener("visibilitychange", hidden); window.addEventListener("pagehide", exit); navigator.audioSession?.addEventListener?.("statechange", audioInterrupted);
    const keys = event => {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || document.hidden || !options.current.enabled) return;
      if (event.target?.closest?.('input, textarea, select, [contenteditable], [role="dialog"]')) return;
      if (event.code === "Space" && c.phase === "playing" && c.conversation && !event.target?.closest?.('button, a, [role="button"]')) { event.preventDefault(); interrupt(); }
      else if (event.key === "Escape" && (c.conversation || c.rec || c.request || c.phase === "playing")) { event.preventDefault(); c.rest = ""; stop("Voice stopped. Tap the mouth to talk again."); }
    };
    window.addEventListener("keydown", keys);
    return () => { c.live = false; stop(); closeContext(); if (c.rec) { const rec = c.rec; detach(rec); try { rec.abort(); } catch {} c.rec = null; } releaseMicStream(); clearTimers(); document.removeEventListener("visibilitychange", hidden); window.removeEventListener("pagehide", exit); navigator.audioSession?.removeEventListener?.("statechange", audioInterrupted); window.removeEventListener("keydown", keys); };
  }, []);
  // Switching the setting applies at once, and turning it on again retries a refusal.
  useEffect(() => { if (!talkOver) closeEar(); else if (c.earState === "unsupported") setEar("ready"); }, [talkOver]);
  useEffect(() => { if (!enabled) { stop(); closeContext(); patch({ open: false }); } }, [enabled]);
  return { ...state, audioRef, capable, production, busy: ["starting", "listening", "stopping", "releasing", "unconfirmed", "thinking", "preparing"].includes(state.phase), start, finish, send, speak,
    // One line in the chosen voice, so he can judge it by ear. A voice that was resting is asked again.
    sample: (key) => { c.voiceRest = {}; c.sample = typeof key === "string" ? key : options.current.spokenVoice; speak(false, VOICE_SAMPLE); }, stop: (note) => { c.rest = ""; stop(note); }, playing, ended, phraseAt,
    interrupt,
    // "off" (setting off), "ready", "listening" (her voice playing, his microphone open),
    // or "unsupported" (this browser cannot do it; tap to interrupt still works).
    talkOverState: !talkOver ? "off" : !capable || !talkOverCapable() ? "unsupported" : state.ear,
    // While Jenny talks, a tap on her interrupts and listens; otherwise the mouth starts or stops the conversation.
    mouth: () => c.phase === "playing" ? interrupt() : c.conversation || c.rec || c.request ? (c.rest = "", stop("Conversation stopped. Tap the mouth to start again.")) : start(),
    close: () => { c.rest = ""; stop(); closeContext(); patch({ open: false }); document.querySelector(VOICE_FACE)?.focus(); },
    confirmReleased: () => { if (c.mic === "unconfirmed" && c.rec) released(c.rec); },
    paused: () => { if (audioRef.current?.ended && c.stream?.epoch === c.epoch) return; if (c.phase === "playing") { closeEar(); session("auto"); releaseWake(); patch({ phase: "ready", phrase: "", note: "Playback paused. Press Play to continue." }); } },
    audioError: () => { closeEar(); pauseConversation(); session("auto"); releaseWake(); patch({ phase: "ready", phrase: "", note: "Audio could not play. Your reply is saved; try Read reply." }); }
  };
}
function ForegroundVoice({ voice, chatBusy, newRoom = false }) {
  // VOICE PANEL (2026-11-11, Brady: the review box and test buttons looked like
  // a reliability test, not Ember). Conversation is the only mode: tap the mouth,
  // talk, Jenny answers, Ember listens again. The panel keeps her status and the
  // few controls a driver needs; unsent words go to the Ask Ember box.
  return <section className="foreground-voice" aria-label="Ember voice controls" hidden={!voice.open} onKeyDown={e => { if (e.key === "Escape") { e.preventDefault(); voice.close(); } }}>
    <div className="voice-topline"><span role="status" className="voice-status" data-phase={voice.phase}>{newRoom ? voice.note.replace("the mouth", "the orb") : voice.note}</span><button className="chip ghost" onClick={voice.close} aria-label="Close voice">✕</button></div>
    <div className="voice-actions">
      {["starting", "listening"].includes(voice.phase) ? <button className="chip solid" onClick={voice.finish}>Answer now</button> : !voice.conversation && <button className="chip solid" onClick={voice.start} disabled={!voice.capable || voice.busy || chatBusy}>Talk</button>}
      {voice.phase === "playing" && voice.conversation && <button className="chip solid" onClick={voice.interrupt} aria-keyshortcuts="Space" title="Interrupt and listen (Space)">Interrupt</button>}
      <button className="chip ghost" onClick={() => voice.stop()} aria-keyshortcuts="Escape" title="Stop voice (Escape)">Stop voice</button>
      {voice.answer && !voice.conversation && <button className="chip ghost" disabled={voice.busy} onClick={voice.speak}>{voice.answer.length > 1000 ? "Read first part" : "Read reply"}</button>}
      {voice.phase === "unconfirmed" && <button className="chip ghost" onClick={voice.confirmReleased}>I checked: mic indicator is off</button>}
    </div>
    {voice.conversation && !voice.answer && voice.draft && <p className="voice-live-words" aria-label="Heard words">{voice.draft}</p>}
    <audio ref={voice.audioRef} controls playsInline preload="none" hidden={!voice.audioReady} aria-label="Ember reply" onPlaying={voice.playing} onPause={voice.paused} onEnded={voice.ended} onError={voice.audioError} onTimeUpdate={e => voice.phraseAt(e.currentTarget.currentTime, e.currentTarget.duration)}/>
    <span className="sr-only" data-wake={voice.wake}>{({ held: "Screen awake", requesting: "Requesting screen awake", unavailable: "Screen-awake unavailable", released: "Screen-awake released", off: "Screen awake off" })[voice.wake]}</span>
    {!voice.production && <small>Preview: microphone checks only. Replies work on ember.baxstarfishing.com.</small>}
  </section>;
}

export default function BaxstarEmber() {
  const [view, setView] = useState(e2StartView);
  const roomed = useRef(e2IsNew(view)).current;   // opened on the one page: the workshop rooms open inside it
  const [missionVisited, setMissionVisited] = useState(false);
  useEffect(() => { if (view === "mission") setMissionVisited(true); }, [view]);
  const [studioTool, setStudioTool] = useState("captions");
  useEffect(() => {
    // On phones the document scrolls. Carrying OPS' inbox position into Studio
    // can hide its upload field above the screen. Only navigation resets it.
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.querySelector(".e2-room")?.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [view, studioTool]);
  // Bumped on every Caption Studio press; DockMech keys the lever rotor off it,
  // so each click restarts the throw animation from the top with no timers.
  const [leverPull, setLeverPull] = useState(0);

  // steampunk context actions — selected Calls/Inbox item feeds the two levers
  const [selectedComm, setSelectedComm] = useState(null); // { type:"vm"|"email", i }
  const [leverBusy, setLeverBusy] = useState(null);       // "draft" | "task" | null
  const [promptRunning, setPromptRunning] = useState(null);  // which push-plate is running
  const [graphOpen, setGraphOpen] = useState(false);
  const closeGraph = useRef(() => setGraphOpen(false)).current;
  // Signal Log rides in an overlay off the tools rail (Brady, 2026-10-22: the page is
  // acceptable "especially if the buttons connect to relevant pages/apps"). The framed
  // page hands a card to the composer by same-origin message; nothing else crosses.
  const [signalOpen, setSignalOpen] = useState(false);
  const closeSignal = useRef(() => setSignalOpen(false)).current;
  useEffect(() => {
    const onMessage = (e) => {
      if (e.origin !== window.location.origin || !e.data || typeof e.data !== "object") return;
      if (e.data.type === "ember-signal-ask" && typeof e.data.text === "string") {
        setSignalOpen(false); setView(roomed ? "ask" : "ops");
        setCommand(e.data.text.slice(0, 2000));
        setTimeout(() => cmdInputRef.current?.focus(), 50);
      } else if (e.data.type === "ember-signal-close") setSignalOpen(false);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  const [leverPending, setLeverPending] = useState(null); // pending-review pulse
  const [draftEdit, setDraftEdit] = useState(null);       // editable lever draft text
  const [draftCopied, setDraftCopied] = useState(false);
  const [taskProposal, setTaskProposal] = useState(null); // { title, source, due, details }
  const [taskFeedback, setTaskFeedback] = useState("");
  const [taskError, setTaskError] = useState("");
  const [taskSaving, setTaskSaving] = useState(false);
  const taskSavingRef = useRef(false);

  // ---- OPS state ----
  const [data, setData] = useState(DEMO);
  // Per feed, because connectors fail independently. `live` = at least one real feed.
  const [feedLive, setFeedLive] = useState({ voicemails: false, emails: false, events: false });
  const live = feedLive.voicemails || feedLive.emails || feedLive.events;
  const [connStatus, setConnStatus] = useState(null);
  const connStatusRef = useRef(null);
  const [connIssues, setConnIssues] = useState({});
  const [reconnecting, setReconnecting] = useState(false);
  const reconnectedRef = useRef(false);
  const [syncProblems, setSyncProblems] = useState([]);
  const freshFeeds = OPS_FEEDS.filter((f) => feedLive[f.key] && connStatus?.[f.server] !== "offline" && !syncProblems.some((p) => p.key === f.key));
  const quoDown = connStatus?.quo === "offline";
  const gmailDown = connStatus?.gmail === "offline";
  const calendarDown = connStatus?.calendar === "offline";
  const feedState = !live ? "DEMO" : freshFeeds.length === OPS_FEEDS.length ? "LIVE" : freshFeeds.length ? "PARTIAL" : "STALE";
  const lastSyncRef = useRef(0);
  const [syncing, setSyncing] = useState(false);
  const [command, setCommand] = useState("");
  const [focused, setFocused] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState("");
  const historyRef = useRef([]);

  // core visualizer
  const [coreMode, setCoreMode] = useState("enigma"); // "enigma" | "scope"
  const levelRef = useRef(0);           // 0..1 smoothed level
  const gasRef = useRef(null);
  const ventRef = useRef(null);
  const scopeRef = useRef(null);
  const prevLvlRef = useRef(0);
  const lastVentRef = useRef(0);
  // The instrument reads these every animation frame, where state would be stale.
  const thinkingRef = useRef(false);
  const syncingRef = useRef(false);
  useEffect(() => { thinkingRef.current = thinking; }, [thinking]);
  useEffect(() => { syncingRef.current = syncing; }, [syncing]);

  // ---- CAPTION STUDIO state ----
  // Up to MAX_PHOTOS slides; one caption covers the set. photos[0] drives the preview.
  const [photos, setPhotos] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [fishId, setFishId] = useState(null);
  const [sponsors, setSponsors] = useState(blankSponsors);
  /* Seasonal default, set 2026-08 per Brady: Pelican Lake for the rest of the year.
     It's the lake the trips are actually on right now, and it feeds the Instagram
     geotag, so a stale default mislabels the location on every post. Revisit at the
     turn of the year. Note: a device that already has a saved pref keeps that value —
     this is the default for a fresh start, not an override. */
  const [lake, setLake] = useState("Pelican Lake");
  const [postTime, setPostTime] = useState("16:00"); // 24h "HH:MM"
  // Destinations. IG feed on by default — that is the pipeline that exists today.
  const [surfaces, setSurfaces] = useState({ ig_feed: true });
  const [genBusy, setGenBusy] = useState(false);
  const [caption, setCaption] = useState("");
  const [capErr, setCapErr] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef(null);
  // Feed-aspect gate: armed by the first Publish press that finds a too-tall slide,
  // so the second press means "send as-is". Any change to the set or the
  // destinations re-arms the warning — a new tall photo gets its own first press.
  const tallOkRef = useRef(false);
  useEffect(() => { tallOkRef.current = false; }, [photos, surfaces]);

  // ---- CAPTION: PUBLISH → DRIVE OUTBOX ----
  // The browser sends only to Ember's same-origin server gateway. The server owns the
  // private destination and confirms the Drive handoff before this UI reports success.
  const [publishing, setPublishing] = useState(false);
  const [publishMsg, setPublishMsg] = useState("");
  const [captionRestored, setCaptionRestored] = useState(false);
  // Stripped mobile shell: dock + non-caption tools hidden. Set by ?lean=1 / #lean.
  const [leanCaption, setLeanCaption] = useState(false);

  // ---- CLAUDE CHAT state (the thread lives on the OPS home page) ----
  const [chatMsgs, setChatMsgs] = useState([]);
  const [chatModel, setChatModel] = useState(DEFAULT_MODEL);
  const [chatEffort, setChatEffort] = useState(DEFAULT_EFFORT);
  // FAST REPLIES FOR SPOKEN TURNS (2026-11-10). Brady: "When I try to use Ember, it
  // just is very slow ... I can't have a back-and-forth conversation with her ...
  // make changes to improve her." Workers Logs of his real 11-09 iPhone conversation
  // show 8.3-13.6 s from sending his words to Jenny's first sentence, nearly all of
  // it the model thinking at High effort (TTS took under 1 s). Spoken turns therefore
  // run at Low effort on whichever model he picked; typed chat keeps his Model/Effort
  // choice (Opus 5.5 / High by default). The voice panel's "Fast replies" switch
  // turns this off, and the choice persists.
  // Ember 2.0: "Fast replies" also covers the other levers in docs/VOICE-2.md: only the
  // connectors a question needs, starting the answer during his pause, a pause that fits
  // the words, and speaking from the first clause. voiceBrain picks the speaking model.
  const [spokenVoice, setSpokenVoice] = useState(EMBER_VOICE_START);
  const [voiceFast, setVoiceFast] = useState(true);
  const [voiceBrain, setVoiceBrain] = useState("auto");
  // Talking over her needs a second microphone while she speaks. It starts on only where
  // Chrome's echo cancellation can take her voice out of it; elsewhere it is his choice.
  const [talkOver, setTalkOver] = useState(() => talkOverDefault() ? "on" : "off");
  const [chatReady, setChatReady] = useState(false);
  const voice = useEmberVoice({ spokenVoice, onSend: sendCommand, onSpeculate: speculateTurn, saves: (words) => Boolean(e2Intent(words, { dry: true })?.open), onDraft: (words) => setCommand((typed) => typed.trim() ? `${typed.trim()} ${words}` : words), blocked: thinking || !chatReady, enabled: view === "ops" || e2IsNew(view), fast: voiceFast, talkOver: talkOver === "on" });
  const [chatError, setChatError] = useState("");
  const [chatConnectors, setChatConnectors] = useState("");
  const [chatFeedback, setChatFeedback] = useState("");
  const [copiedChatId, setCopiedChatId] = useState(null);
  const chatMsgsRef = useRef([]);
  const activeChatRef = useRef(null);
  const chatWriteRef = useRef(Promise.resolve());
  const chatSavedRef = useRef(null);
  function updateChat(update) {
    const next = update(chatMsgsRef.current);
    chatMsgsRef.current = next;
    historyRef.current = validChatMessages(next);
    setChatMsgs(next);
  }
  const chatAtRef = useRef(0), chatArchiveRef = useRef([]);
  const [chatArchive, setChatArchive] = useState([]);
  function touchChat() { chatAtRef.current = Date.now(); persist("ember-chat-at", { t: chatAtRef.current }); }
  function setArchive(next) {
    chatArchiveRef.current = next.slice(-CHAT_ARCHIVE_MAX);
    setChatArchive(chatArchiveRef.current);
  }
  // Puts the thread on screen away with the other past chats. An empty one is not kept.
  function archiveChat() {
    const old = validChatMessages(chatMsgsRef.current);
    if (!old.length) return false;
    setArchive([...chatArchiveRef.current, { endedAt: chatAtRef.current || null, messages: old }]);
    persist("ember-chat-archive", chatArchiveRef.current);
    return true;
  }
  // True when a quiet thread was put away and an empty one started.
  function freshChatIfIdle() {
    if (activeChatRef.current || !chatMsgsRef.current.length || Date.now() - chatAtRef.current <= CHAT_IDLE_MS) return false;
    archiveChat();
    updateChat(() => []); saveChat([]);
    setChatError(""); setChatConnectors(""); setCopiedChatId(null);
    setChatFeedback("New conversation. The last one ended more than 10 minutes ago.");
    return true;
  }
  useEffect(() => () => { activeChatRef.current?.controller.abort(); activeChatRef.current = null; specRef.current?.controller.abort(); specRef.current = null; }, []);

  /* Today's revenue is MANUAL — Brady sets it, nothing invents it. The panel
     used to show a hardcoded demo number ("+$1,240 · 2 FareHarbor bookings")
     that read as real; Brady called it out 2026-08-15. Stored with its date so
     yesterday's number can't masquerade as today's. Real automatic revenue
     waits for a booking-system connection that doesn't exist yet. */
  const [revToday, setRevToday] = useState(null); // { n: 450, d: "2026-08-15" }
  const localDay = () => new Date().toLocaleDateString("en-CA");
  const revSet = !!(revToday && revToday.d === localDay() && Number.isFinite(revToday.n) && revToday.n >= 0 && revToday.n <= 999999.99);
  // In-page editor, not window.prompt: iOS suppresses native dialogs in
  // standalone (home-screen) mode, so the Set button silently did nothing on
  // Brady's phone — reported 2026-08-28 as "the revenue section doesn't work".
  const [revEdit, setRevEdit] = useState(null); // draft string while editing, else null
  const [revError, setRevError] = useState("");
  function editRevenue() { setRevError(""); setRevEdit(revSet ? String(revToday.n) : ""); }
  function commitRevenue(raw) {
    const text = String(raw).trim();
    // Parse the complete amount, never strip punctuation into a different number.
    // Existing storage stays in dollars; integer cents avoid rounding user input.
    const match = text.match(/^\$?(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/);
    const cents = match ? Number(match[1].replace(/,/g, "")) * 100 + Number((match[2] || "").padEnd(2, "0")) : NaN;
    if (text && (!Number.isSafeInteger(cents) || cents < 0 || cents > 99999999)) {
      setRevError("Enter $0 to $999,999.99, with up to two decimal places.");
      return;
    }
    setRevError("");
    setRevEdit(null);
    setRevToday(text ? { n: cents / 100, d: localDay() } : null);
  }
  // Odometer face: at least 5 digits so the tiles keep their instrument look.
  const odoFmt = (n) => "$" + n.toLocaleString("en-US", { minimumIntegerDigits: 5, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

  const chatEndRef = useRef(null);
  const chatThreadRef = useRef(null);
  const chatPinnedRef = useRef(true);
  const cmdInputRef = useRef(null);
  // greeting-count buttons jump to these two panel columns
  const callsColRef = useRef(null);
  const inboxColRef = useRef(null);
  useEffect(() => {
    const thread = chatThreadRef.current;
    if (thread && chatPinnedRef.current) thread.scrollTop = thread.scrollHeight;
  }, [chatMsgs, thinking]);

  // ---- GOOGLE DRIVE state ----
  const [driveMsgs, setDriveMsgs] = useState([]);
  const [driveInput, setDriveInput] = useState("");
  const [driveBusy, setDriveBusy] = useState(false);
  const driveEndRef = useRef(null);
  useEffect(() => { driveEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [driveMsgs, driveBusy]);

  // ---- HANDOFF state ----
  const [handoffText, setHandoffText] = useState("");
  const [handoffCopied, setHandoffCopied] = useState("");
  const [handErr, setHandErr] = useState("");

  // ---- HTML VIEWER state ----
  const [htmlSrc, setHtmlSrc] = useState("");
  const [htmlRendered, setHtmlRendered] = useState("");

  // ---- GITHUB state (token is session-only — never persisted) ----
  const [ghToken, setGhToken] = useState("");
  const [ghRepo, setGhRepo] = useState("");
  const [ghPath, setGhPath] = useState("");
  const [ghItems, setGhItems] = useState(null);
  const [ghFile, setGhFile] = useState(null); // { name, content, htmlUrl }
  const [ghBusy, setGhBusy] = useState(false);
  const [ghErr, setGhErr] = useState("");

  // ---- SNIPPETS state ----
  const [copiedSnippet, setCopiedSnippet] = useState(-1);

  // ---- BACKGROUND state ----
  const [bg, setBg] = useState({ choice: "darklake", customB64: null });
  const [bgMenu, setBgMenu] = useState(false);
  const bgFileRef = useRef(null);
  const hydrated = useRef(false);
  useEffect(() => {
    (async () => {
      const load = async (key) => {
        try {
          if (window.storage?.get) {
            const r = await window.storage.get(key, false);
            return r?.value ? JSON.parse(r.value) : null;
          }
          const v = localStorage.getItem(key);
          return v ? JSON.parse(v) : null;
        } catch (e) { return null; }
      };
      const [b, prefs, chat, drive, chatAt, chatArchive] = await Promise.all([
        load("ember-bg"), load("ember-prefs"), load("ember-chat"), load("ember-drive"), load("ember-chat-at"), load("ember-chat-archive"),
      ]);
      if (b?.choice) setBg(b);
      // Ember 1.0 rewrites ember-prefs without the choices it doesn't know, so the newer
      // voice choices are also kept here on their own.
      const own = await load("ember2-voice") || {};
      // Until this device has loaded the newer voices once, a saved Aria is only the old
      // default. From then on Aria is a choice, and stays.
      const chosen = own.dark ? own.spokenVoice : prefs?.spokenVoice === EMBER_VOICE ? "" : prefs?.spokenVoice;
      if (chosen === EMBER_VOICE || EMBER_VOICES.some(([key]) => key === chosen)) setSpokenVoice(chosen);
      if (prefs) {
        if (prefs.surfaces && typeof prefs.surfaces === "object") setSurfaces((s0) => ({ ...s0, ...prefs.surfaces }));
        if (prefs.v >= PREFS_V) {
          const model = MODEL_SUCCESSOR[prefs.chatModel] || prefs.chatModel;
          if (MODELS.some((m) => m.id === model)) setChatModel(model);
        }
        if (prefs.v >= PREFS_V) {
          const effort = EFFORT_SUCCESSOR[prefs.chatEffort] || prefs.chatEffort;
          if (Object.hasOwn(EFFORT, effort)) setChatEffort(effort);
        }
        if (typeof prefs.voiceFast === "boolean") setVoiceFast(prefs.voiceFast);
        const brain = prefs.voiceBrain || own.voiceBrain, over = prefs.talkOver || own.talkOver;
        if (VOICE_BRAINS.includes(brain)) setVoiceBrain(brain);
        if (["on", "off"].includes(over)) setTalkOver(over);
        if (prefs.revToday && typeof prefs.revToday.n === "number" && typeof prefs.revToday.d === "string") setRevToday(prefs.revToday);
        if (prefs.lake) setLake(prefs.lake);
        if (prefs.postWindow) setPostTime(toPostTime(prefs.postWindow));
        if (prefs.coreMode) setCoreMode(prefs.coreMode);
        if (prefs.studioTool) setStudioTool(prefs.studioTool === "chat" ? "captions" : prefs.studioTool);
      }
      chatAtRef.current = Number(chatAt?.t) || 0;
      if (Array.isArray(chatArchive)) setArchive(chatArchive.filter((item) => validChatMessages(item?.messages).length));
      updateChat(() => validChatMessages(chat));
      // A thread left over from an earlier use does not come back.
      freshChatIfIdle();
      if (Array.isArray(drive)) setDriveMsgs(drive);
      hydrated.current = true;
      setChatReady(true);
    })();
  }, []);

  /* ---- MOBILE DEEP-LINK + LEGACY OUTBOX CLEANUP + CAPTION DRAFT RECOVERY ----
     Runs once, synchronously off localStorage, so a phone that opens
     ember?tool=captions (or #caption) lands straight in the caption tool and — if the
     lake connection dropped mid-caption last time — offers the unsent draft back. */
  useEffect(() => {
    // Deep-link: ?tool=captions / ?view=caption / #caption / #/caption ; ?lean=1 for the
    // stripped mobile shell (dock + non-caption tools hidden).
    try {
      const qs = new URLSearchParams(window.location.search || "");
      const hash = (window.location.hash || "").toLowerCase();
      const wantsCaption =
        /caption/i.test(qs.get("tool") || "") ||
        /caption/i.test(qs.get("view") || "") ||
        /(^|[#/])caption/.test(hash);
      if (wantsCaption) { setView("studio"); setStudioTool("captions"); }
      if (qs.get("lean") === "1" || /lean/.test(hash)) { setLeanCaption(true); setView("studio"); setStudioTool("captions"); }
      // ?ask=<text> lands in the composer, unsent — the standalone Signal Log's Ask Ember.
      // The parameter is dropped from the address so a reload does not re-prefill.
      const ask = qs.get("ask");
      if (ask && ask.trim()) {
        setCommand(ask.slice(0, 2000));
        qs.delete("ask");
        const query = qs.toString();
        window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash || ""}`);
        setTimeout(() => cmdInputRef.current?.focus(), 0);
      }
    } catch (e) { /* no location — artifact/SSR */ }

    // Old builds stored a write-capable destination in localStorage. The server gateway
    // now owns routing, so erase the legacy browser value instead of reading or sending it.
    lsDel(LEGACY_OUTBOX_URL_KEY);

    // Caption draft recovery — the survives-a-dropped-connection piece.
    const draft = lsGet(CAPTION_DRAFT_KEY, null);
    // `photo` (singular) is the pre-carousel draft shape — still restored so a draft written
    // by an older build isn't stranded.
    const draftShots = draft?.photos || (draft?.photo ? [draft.photo] : []);
    if (draft && (draft.caption || draftShots.length)) {
      if (draftShots.length) setPhotos(draftShots);
      if (draft.caption) setCaption(draft.caption);
      if (draft.fishId) setFishId(draft.fishId);
      // Merge onto a blank set — a draft saved before a sponsor was added carries only the
      // old keys, and reading .on off a missing key would throw during render.
      if (draft.sponsors) setSponsors({ ...blankSponsors(), ...draft.sponsors });
      if (draft.lake) setLake(draft.lake);
      if (draft.postWindow) setPostTime(toPostTime(draft.postWindow));
      setCaptionRestored(true);
    }
  }, []);

  /* Autosave the in-progress caption to localStorage so a dropped lake connection or an
     accidental reload never loses it.

     Images are saved on a best-effort ladder, because a six-slide carousel carries two
     renders each and will not fit a ~5MB localStorage quota: try the full set, then the
     vision renders alone (roughly half the bytes), then text and metadata only. The
     caption itself — the part that took a model call to produce — survives every rung. */
  useEffect(() => {
    if (!hydrated.current) return;
    if (!caption && !photos.length) { lsDel(CAPTION_DRAFT_KEY); return; }
    const base = { caption, fishId, sponsors, lake, postWindow: postTime, ts: clock };
    const lean = photos.map(({ b64, preview }) => ({ b64, preview }));
    if (lsSet(CAPTION_DRAFT_KEY, { ...base, photos })) return;
    if (lsSet(CAPTION_DRAFT_KEY, { ...base, photos: lean })) return;
    lsSet(CAPTION_DRAFT_KEY, base);
  }, [caption, photos, fishId, sponsors, lake, postTime]);

  // fire-and-forget persist that never throws, even if storage is absent
  // window.storage is the artifact-era API. The hosted site never had it, so
  // every preference silently reset on each visit. localStorage is the fallback.
  const persist = (key, val) => {
    try {
      const json = JSON.stringify(val);
      if (window.storage?.set) {
        const p = window.storage.set(key, json, false);
        if (p && p.catch) p.catch(() => {});
      } else {
        localStorage.setItem(key, json);
      }
    } catch (e) { /* persistence optional */ }
  };
  function saveChat(messages) {
    const json = JSON.stringify(validChatMessages(messages));
    if (json === chatSavedRef.current) return;
    chatSavedRef.current = json;
    const failed = () => {
      chatSavedRef.current = null;
      setChatFeedback("Conversation could not be saved on this device. Keep a copy before reloading.");
    };
    if (window.storage?.set) {
      // Serial writes prevent a slow earlier save from resurrecting a cleared thread.
      chatWriteRef.current = chatWriteRef.current.then(() => window.storage.set("ember-chat", json, false)).catch(failed);
    } else {
      try { localStorage.setItem("ember-chat", json); } catch { failed(); }
    }
  }
  useEffect(() => { if (chatReady) saveChat(chatMsgs); }, [chatMsgs, chatReady]);
  useEffect(() => { if (hydrated.current) persist("ember-drive", driveMsgs.slice(-24)); }, [driveMsgs]);
  useEffect(() => {
    if (hydrated.current) persist("ember2-voice", { voiceBrain, talkOver, spokenVoice, dark: 1 });
    if (hydrated.current) persist("ember-prefs", { v: PREFS_V, surfaces, chatModel: MODEL_PREVIOUS[chatModel] || chatModel, chatEffort, voiceFast, voiceBrain, talkOver, spokenVoice: VOICE_SAYS[spokenVoice] ? EMBER_VOICE : spokenVoice, lake, postWindow: postTime, studioTool, coreMode, revToday });
  }, [surfaces, chatModel, chatEffort, voiceFast, voiceBrain, talkOver, spokenVoice, lake, postTime, studioTool, coreMode, revToday]);
  async function saveBg(next) {
    setBg(next);
    setBgMenu(false);
    try {
      const payload = JSON.stringify(next);
      if (payload.length < 4800000) await window.storage.set("ember-bg", payload, false);
    } catch (e) { /* persistence optional */ }
  }
  async function handleBgUpload(file) {
    if (!file || !file.type.startsWith("image/")) return;
    try {
      const p = await fileToResizedB64(file, 1920, 0.8);
      saveBg({ choice: "custom", customB64: p.b64 });
    } catch (e) {
      setError("Couldn't read that background image.");
    }
  }
  const activeBgCss = bg.choice !== "default" && bg.choice !== "custom" && bg.choice !== "darklake" ? BGS.find((b) => b.id === bg.choice)?.css : null;
  const activeBgImg =
    bg.choice === "custom" && bg.customB64 ? `url(data:image/jpeg;base64,${bg.customB64})` :
    bg.choice === "darklake" ? `url(data:image/jpeg;base64,${DARK_LAKE_B64})` : null;
  const bgActive = !!(activeBgCss || activeBgImg);

  // clock
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  const clock = now
    .toLocaleString("en-US", { weekday: "short", month: "short", day: "2-digit", hour: "numeric", minute: "2-digit" })
    .toUpperCase()
    .replace(",", " ·");
  const hour = now.getHours();
  const dayPart = hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening";

  // one RAF loop drives both cores through refs — zero React re-renders per frame
  useEffect(() => {
    let raf;
    const loop = (t) => {
      // The instrument used to run on microphone level. With voice retired it
      // runs on WORK: a slow idle breath at rest, a live swell while she is
      // thinking or syncing. The core still means something at a glance.
      const busy = thinkingRef.current || syncingRef.current;
      const wave = null;
      const target = busy
        ? 0.30 + 0.20 * Math.abs(Math.sin(t / 130)) + 0.10 * Math.abs(Math.sin(t / 47))
        : 0.05 + 0.03 * Math.sin(t / 900);
      levelRef.current += (target - levelRef.current) * 0.2;
      const lvl = levelRef.current;

      // ENIGMA gas — swells with sound, colors oscillate as decibels climb
      if (gasRef.current) {
        const hue = Math.sin(t / 200) * lvl * 60;
        gasRef.current.style.transform = `scale(${1 + lvl * 0.28})`;
        gasRef.current.style.filter = `hue-rotate(${hue}deg) brightness(${1 + lvl * 0.55}) saturate(${1 + lvl * 0.5})`;
      }

      // Pressure-release glow — a brass ring vents outward as she spins up
      if (ventRef.current) {
        if (target > 0.45 && prevLvlRef.current < 0.28 && t - lastVentRef.current > 420) {
          lastVentRef.current = t;
          const el = document.createElement("span");
          el.className = "vent-ring";
          ventRef.current.appendChild(el);
          setTimeout(() => el.remove(), 950);
        }
        prevLvlRef.current = target;
      }

      // SCOPE — solid amber line at rest, real waveform when sound flows
      const cv = scopeRef.current;
      if (cv) {
        const g = cv.getContext("2d");
        const W = cv.width, H = cv.height, mid = H / 2;
        g.clearRect(0, 0, W, H);
        g.strokeStyle = "rgba(255,158,61,.14)";
        g.lineWidth = 1;
        for (let x = 0; x <= W; x += W / 10) { g.beginPath(); g.moveTo(x, mid - 6); g.lineTo(x, mid + 6); g.stroke(); }
        g.strokeStyle = "#ff9e3d";
        g.lineWidth = 2;
        g.shadowColor = "rgba(255,158,61,.9)";
        g.shadowBlur = 8 + lvl * 14;
        g.beginPath();
        if (wave && wave.length) {
          for (let x = 0; x < W; x++) {
            const v = (wave[Math.floor((x / W) * wave.length)] - 128) / 128;
            const y = mid + v * (H * 0.42);
            if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
          }
        } else if (lvl > 0.02) {
          for (let x = 0; x < W; x++) {
            const y = mid + Math.sin(x / 9 + t / 90) * lvl * (H * 0.4) * Math.sin(x / 60 + t / 300);
            if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
          }
        } else {
          g.moveTo(0, mid); g.lineTo(W, mid);
        }
        g.stroke();
        g.shadowBlur = 0;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  /* ---------- OPS: COMMAND PIPELINE ---------- */

  // Everything that decides one request, in one place, so a request started during his
  // pause is the same request the turn itself would have sent.
  function planTurn(q, { spoken = false, deep = false, before = [], lookup = null } = {}) {
    const context = chatContext(validChatMessages(before));
    const ownPart = (part) => part ? "\n" + part : "";
    const brain = spoken ? voiceModel(q, { brain: voiceBrain, fast: voiceFast, model: chatModel, effort: chatEffort })
      : { model: chatModel, effort: deep && chatEffort !== "xtra" ? "high" : chatEffort };
    const webQuestion = !deep && WEB_CAPABILITY.test(q.trim());
    const wantsWeb = deep || (!webQuestion && WEB_REQUEST.test(q) && !/\b(?:don['’]t|do not|without|no) (?:use |using )?(?:a |the )?(?:web|internet|search|brows)/i.test(q));
    const need = lookup || (deep ? null : liveDataNeed(q, context));
    // Only a spoken turn with Fast replies on is trimmed. A lookup asked for by marker
    // gets exactly that connector.
    const trimmed = spoken && voiceFast;
    const likely = trimmed ? likelyNeeds(q) : [];
    // A second look keeps the first one's connectors, so "my calendar, and has Dan
    // confirmed" can still answer both halves.
    const servers = !trimmed ? MCP_SERVERS : serversForNeeds([...liveDataNeeds(q, context), ...likely, ...(lookup ? [lookup] : [])]);
    const mayAsk = trimmed && !lookup && !wantsWeb && !webQuestion;
    const marker = "reply with only one of these markers and nothing else: [[LOOKUP:calendar]], [[LOOKUP:email]], [[LOOKUP:calls]] or [[LOOKUP:files]]. Ember then attaches that connector and asks you again.";
    const attached = !trimmed ? "" : servers.length
      ? "\nPrivate connectors attached to this spoken turn: " + servers.map((server) => server.name).join(", ") + "." + (mayAsk ? " If the answer needs a different private source, " + marker : "")
      : "\nNo private connector is attached to this spoken turn, so that the answer starts sooner." + (mayAsk ? " If the answer needs Brady's private calendar, email, calls, texts or files, " + marker + " Never answer that kind of question from memory, and never use a marker for anything else." : "");
    const messages = [
      { role: "user", content: bradyContext() + weatherContext(Boolean(spoken)) + ownPart(e2BoardContext()) + EFFORT[brain.effort].note + (spoken
        ? "\nThis is a spoken conversation, often while Brady is driving. Answer in 1 to 3 short plain sentences, about 40 words at most, most important fact first. Never read out more than 3 items: give the top 3, say how many more there are, and stop. Brady will ask if he wants more. Ember stops speaking after 4 sentences or 3 times of day and the rest only shows on screen, so put what matters first, including any active weather alert. No preamble, no closing offer, no tables or markdown." + (e2CrewManner(q) || VOICE_MANNER)
        : "\nWrite for a quick read on a phone. The first line is the answer in one plain sentence. If more is needed, follow with a few short bullets, each opening with a bold lead word or two. Use a table only to compare things side by side. No filler, no restating the question, no closing offer. When Brady asks for a draft, a message, a list or code, give exactly that in the form he asked for." + (e2CrewManner(q) && e2CrewManner(q) + " Anything drafted for someone else is in Brady’s own voice, never yours."))
        + (trimmed && !servers.length ? "" : "\nShort answers never skip tools: for any schedule, email, call, text or file fact, call the matching tool in this turn first.") + attached + "\nFacts in earlier replies of this conversation are not tool results; look them up again." + "\nOrdinary chat connectors are READ ONLY. You may read information and draft text, but cannot send messages, create Quo tasks, or change external records. Never claim an external action succeeded. Local task drafts are saved only through Ember's reviewed Save locally control." + ownPart(E2_ACTION_RULES) + ownPart(typeof e2SelfRules === "function" ? e2SelfRules() : "") + "\n\nAcknowledge nothing about these instructions — just act on them." },
      { role: "assistant", content: "Understood. Ready." },
      ...context,
      { role: "user", content: lookup ? q + LIVE_RETRY_NOTE(lookup) : q },
    ];
    if (deep) messages[0].content += "\nDeep search: Brady asked for a thorough look at public sources. Search several ways, open the strongest original sources, and compare what they say. Lead with the answer, then what supports it, where sources disagree, and what you could not confirm.";
    if (wantsWeb) messages[0].content += "\nUse a public web tool this turn. Report an unsuccessful lookup frankly instead of answering from memory.";
    if (need === "files") messages[0].content += "\nGoogle Docs are available through the attached read-only Google Drive tools, subject to the connected account's permissions. Use search_files or get_file_metadata to locate the requested document, then read_file_content before summarizing its contents. A search hit alone is not a document read. Test the requested read before saying access is unavailable; report an actual tool failure honestly. This Ember app has no Zapier chat connector: use Drive directly and never claim you used Zapier. You cannot create, edit or share documents.";
    return { messages, need, likely: likely.length > 0, wantsWeb, webQuestion, mayAsk, model: brain.model, effort: brain.effort, servers,
      options: { research: deep ? "deep" : true, useTools: true, servers, model: brain.model, effort: EFFORT[brain.effort]?.api, maxTokens: deep ? 16000 : EFFORT[brain.effort]?.budget } };
  }

  // STARTING DURING THE PAUSE (Ember 2.0). His last phrase is final about a second
  // before Ember decides he is done. The voice hook calls this 0.2 s into that pause, so
  // the model is already reading the question when the turn is sent. Same words: the turn
  // takes this request over. Different words, Stop or no words: it is cancelled. Every
  // connector is read-only, so a cancelled request can have changed nothing.
  // Returns true when a request for these words is running.
  const specRef = useRef(null);
  const threadKey = (messages) => messages[messages.length - 1]?.id || "";
  // Local commands never go to the model. e2Intent may act (add a step, start a timer),
  // so it is asked ahead of time only if it says it supports a dry run; until then a
  // plain list of command words decides, and errs toward not starting early.
  const e2WouldAnswer = (q) => e2Intent.dryRun === true ? Boolean(e2Intent(q, { dry: true }))
    : /^(?:(?:hey|ok|okay|ember|please)[,\s]+)*(?:add|remind|note|remember|log|mark|done|finish(?:ed)?|check off|cross off|complete|start|begin|stop|pause|resume|reset|set|open|show me|go to|switch|clear|undo|skip|save|capture|what(?:'s| is) (?:next|left|my next))\b/i.test(q);
  function speculateTurn(words) {
    const q = String(words || "").trim(), running = specRef.current;
    if (running && running.q === q && !running.failed) return true;
    specRef.current = null; running?.controller.abort();
    if (!q || !voiceFast || !chatReady || activeChatRef.current || e2WouldAnswer(q)) return false;
    if ((WEATHER_Q.test(q) || BRIEF_Q.test(q)) && weatherAge() > WEATHER_FRESH_MS) { loadWeather(); return false; }
    // A quiet thread is put away when the question is sent, so it is not context here either.
    const idle = Date.now() - chatAtRef.current > CHAT_IDLE_MS;
    const before = idle ? [] : chatMsgsRef.current;
    const plan = planTurn(q, { spoken: true, before });
    specRef.current = Object.assign(bufferedCall(plan.messages, plan.options), { q, plan, thread: threadKey(before) });
    return true;
  }
  // The running request for exactly this turn, or null after cancelling one that is not.
  function takeSpeculation(q, plan, before) {
    const spec = specRef.current; specRef.current = null;
    if (!spec) return null;
    const same = !spec.failed && spec.q === q && spec.thread === threadKey(before) && spec.plan.model === plan.model && spec.plan.effort === plan.effort &&
      spec.plan.servers.map((server) => server.name).join() === plan.servers.map((server) => server.name).join();
    if (!same) { spec.controller.abort(); return null; }
    return spec;
  }

  async function sendCommand(text, { retryId, deep = false, canned = false, voiceSignal, onVoiceText, onVoiceHold, onVoiceMeta } = {}) {
    if (!voiceSignal && voice.conversation) voice.stop("Switched to text chat.");
    // Ref guard is synchronous: two clicks in one render cannot launch two requests.
    if (activeChatRef.current || !chatReady || voiceSignal?.aborted) return null;
    // A question after a quiet spell starts a new conversation, not the old one.
    if (!retryId) freshChatIfIdle();
    touchChat();
    const current = chatMsgsRef.current;
    const lastUser = [...current].reverse().find((m) => m.role === "user");
    const retryIndex = retryId ? current.findIndex((m) => m.id === retryId && m.role === "user") : -1;
    if (retryId && (retryIndex < 0 || lastUser?.id !== retryId)) return null;
    const q = (retryId ? current[retryIndex].content : (text ?? command)).trim();
    if (!q) return null;
    const before = retryId ? current.slice(0, retryIndex) : current;
    const userMsg = retryId ? current[retryIndex] : { id: chatId(), role: "user", content: q, status: "complete" };
    const assistantId = chatId(), by = e2CrewTurn(q)?.id;
    // Small jobs Ember can do on the device ("add a step", "what's next") are answered
    // there: no request, no wait. Voice speaks the same line.
    // canned: a prompt Ember wrote, which can quote an email. It is never his yes.
    const local = retryId ? e2ContactHush() : e2Intent(q, { his: !canned });
    // Adding a contact asks Google, so it is a short turn of its own (17-contacts.jsx). No model is involved.
    if (local?.later) {
      takeSpeculation("", null, before);
      const request = { controller: new AbortController(), assistantId, contact: true, sure: Boolean(local.sure) };
      activeChatRef.current = request;
      const cancelVoice = () => { if (activeChatRef.current === request) stopChat(); };
      voiceSignal?.addEventListener("abort", cancelVoice, { once: true });
      chatPinnedRef.current = true;
      updateChat(() => [...before, userMsg, { id: assistantId, role: "assistant", content: "", status: "streaming", local: true, contact: true, ...(by && { by }) }]);
      setThinking(true); setChatError(""); setChatConnectors(""); setChatFeedback(""); setCopiedChatId(null); setCommand("");
      const holdTimer = voiceSignal ? setTimeout(() => { if (activeChatRef.current === request && !voiceSignal.aborted) onVoiceHold?.(local.hold); }, 900) : null;
      let reply;
      try { reply = String(await local.later()); } catch { reply = "That did not finish. Check the contact card."; }
      clearTimeout(holdTimer); voiceSignal?.removeEventListener("abort", cancelVoice);
      // Stopped, or the chat was cleared. A save that was already on its way still says how it ended.
      if (activeChatRef.current !== request) { if (request.sure) e2Say(reply, false); return null; }
      activeChatRef.current = null;
      updateChat((items) => items.map((m) => m.id === assistantId ? { ...m, content: reply, status: "complete" } : m));
      setThinking(false); setChatFeedback(""); touchChat();
      return reply;
    }
    if (local?.reply) {
      takeSpeculation("", null, before);
      const reply = String(local.reply);
      chatPinnedRef.current = true;
      updateChat(() => [...before, userMsg, { id: assistantId, role: "assistant", content: reply, status: "complete", model: undefined, local: true, ...(by && { by }) }]);
      setChatError(""); setChatConnectors(""); setChatFeedback(""); setCopiedChatId(null); setCommand("");
      return reply;
    }
    // Deep search is a typed, on-screen job; a spoken turn stays short.
    deep = !voiceSignal && Boolean(deep || (retryId && current[retryIndex].deep));
    if (deep) userMsg.deep = true;
    const request = { controller: new AbortController(), assistantId };
    activeChatRef.current = request;
    const cancelVoice = () => { if (activeChatRef.current === request) stopChat(); };
    voiceSignal?.addEventListener("abort", cancelVoice, { once: true });
    const isCurrent = () => activeChatRef.current === request;
    const patchAssistant = (patch) => {
      if (isCurrent()) updateChat((items) => items.map((m) => m.id === assistantId ? { ...m, ...patch } : m));
    };
    chatPinnedRef.current = true;
    updateChat(() => [...before, userMsg, { id: assistantId, role: "assistant", content: "", status: "streaming", ...(by && { by }) }]);
    setThinking(true);
    setChatError("");
    setChatConnectors("");
    setChatFeedback("");
    setCopiedChatId(null);
    if (!retryId) setCommand("");
    try {
      // A weather or daily-brief question waits (briefly) for a fresh forecast; any
      // other turn uses the copy on hand and refreshes it in the background.
      if (weatherAge() > WEATHER_FRESH_MS) {
        if (WEATHER_Q.test(q) || BRIEF_Q.test(q)) {
          const wxHold = voiceSignal ? setTimeout(() => { if (isCurrent()) onVoiceHold?.("One moment, checking the forecast."); }, 900) : null;
          await loadWeather();
          clearTimeout(wxHold);
          if (!isCurrent()) return null;
        } else loadWeather();
      }
      // No automatic model retry on errors: connector calls may already have run
      // upstream. The exceptions are the live-data guard below, which re-asks only
      // when no connector result came back at all (connectors are read-only), and
      // callClaude's one step back when the provider does not know a model ID.
      let plan = planTurn(q, { spoken: Boolean(voiceSignal), deep, before });
      const { wantsWeb, webQuestion } = plan;
      let need = plan.need;
      const early = voiceSignal ? takeSpeculation(q, plan, before) : null;
      if (early) { plan = early.plan; onVoiceMeta?.({ early: true }); }
      // answerFrom: where the text after the latest lookup result starts. Narration written
      // before a lookup ("Let me check your calendar.") is not read out or counted.
      let webUnavailable = false, webStarted = false;
      let held = Boolean(voiceSignal && (need || wantsWeb || webQuestion)), latest = "", answerFrom = 0, degraded = false, resp, guard = need ? "ok" : null;
      // Only when the lookup is slow: a quick result goes straight to the answer. A request
      // that started during the pause has used part of that patience already.
      const holdTimer = held ? setTimeout(() => { if (held && isCurrent()) onVoiceHold?.(need ? `One moment, checking your ${need}.` : "One moment, checking that."); }, Math.max(0, 900 - (early ? Date.now() - early.at : 0))) : null;
      onVoiceMeta?.({ live: need });
      const toolServers = new Map();
      // Set when a trimmed spoken turn answers with a lookup marker instead of words.
      let lookup = null;
      const ask = async (msgs, started) => {
        const controller = started?.controller || new AbortController();
        const cancel = () => controller.abort();
        request.controller.signal.addEventListener("abort", cancel, { once: true });
        if (request.controller.signal.aborted) cancel();
        const handlers = {
        onDelta: (raw) => {
          if (lookup) return;
          // The marker is the whole answer, so the rest of this request is not needed.
          if (plan.mayAsk && (lookup = lookupNeed(raw))) { controller.abort(); return; }
          const content = visibleReply(raw);
          latest = content; patchAssistant({ content }); if (content && isCurrent() && !held) onVoiceText?.(content, answerFrom);
        },
        onMeta: ({ degraded: d, webUnavailable: unavailable }) => {
          webUnavailable = unavailable;
          onVoiceMeta?.({ headers: true });
          degraded ||= d;
          if (isCurrent() && d) setChatConnectors(degradedChatNote(connStatusRef.current));
        },
        // Jenny speaks a live-data answer only once a real connector result is in.
        onTool: (block) => {
          if (!isCurrent()) return;
          if (block.type === "server_tool_use") {
            if (!webStarted) answerFrom = latest.length;
            webStarted = true;
            held = true;
            if (voiceSignal && !need && !wantsWeb && !latest.trim()) onVoiceHold?.("One moment, checking the web.");
            return;
          }
          // A lookup the question patterns did not predict: say so instead of going quiet.
          if (block.type === "mcp_tool_use") { toolServers.set(block.id, block.server_name); if (voiceSignal && !need && !latest.trim()) onVoiceHold?.(`One moment, checking your ${LIVE_SERVER_LABEL[block.server_name] || "records"}.`); return; }
          if (block.type !== "mcp_tool_result" || block.is_error || webStarted || wantsWeb || webQuestion) return;
          if (need === "files" && toolServers.get(block.tool_use_id) !== "gdrive") return;
          onVoiceMeta?.({ tool: true });
          answerFrom = latest.length;
          held = false;
          // Publish the lookup boundary immediately, even for an unpredicted tool.
          if (latest) onVoiceText?.(latest, answerFrom);
        },
        };
        try {
          const reply = await (started ? started.attach(handlers) : callClaude(msgs, { ...plan.options, ...handlers, signal: controller.signal }));
          if (plan.mayAsk) lookup ||= lookupNeed(extractText(reply));
          return reply;
        } catch (e) {
          if (lookup && !request.controller.signal.aborted) return null;
          throw e;
        } finally { request.controller.signal.removeEventListener("abort", cancel); }
      };
      resp = await ask(plan.messages, early);
      if (!isCurrent()) return null;
      if (lookup) {
        // The words did not show that this needed private data, and the model said so.
        // One more request, with that connector and nothing else.
        clearTimeout(holdTimer);
        need = lookup; guard = "retried"; held = true; latest = ""; answerFrom = 0; toolServers.clear();
        patchAssistant({ content: "" });
        onVoiceMeta?.({ restart: true, live: need, lookup: true });
        onVoiceHold?.(`One moment, checking your ${need}.`);
        plan = planTurn(q, { spoken: true, before, lookup: need });
        resp = await ask(plan.messages);
        if (!isCurrent()) return null;
      } else if (need && !toolResults(resp, need) && !resp._web.attempted && !["refusal","max_tokens","pause_turn"].includes(resp.stop_reason) &&
          (need === "files" ? driveToolIds(resp).size === 0 : !HONEST_MISS.test(extractText(resp))) && !degraded && !resp._connectorsDegraded) {
        guard = "retried"; latest = ""; answerFrom = 0; patchAssistant({ content: "" });
        toolServers.clear();
        const again = plan.messages.slice(0, -1).concat({ role: "user", content: q + LIVE_RETRY_NOTE(need) });
        resp = await ask(again);
        if (!isCurrent()) return null;
      }
      clearTimeout(holdTimer); held = false;
      // `written` is the answer without board actions; the actions run only once the whole
      // answer has arrived and passed the checks below.
      const raw = extractText(resp), written = visibleReply(raw, true).trim();
      let answer = written;
      const { sources, label, attempted, failed } = resp._web;
      if (sources.length) patchAssistant({ sources, sourceLabel: label });
      if (resp.stop_reason === "pause_turn") {
        patchAssistant({ content: answer, status: "error", model: resp.model });
        setChatError("Research paused before the answer was complete. Retry with a narrower question.");
        return null;
      }
      if (need && !toolResults(resp, need) && resp.stop_reason !== "refusal" && resp.stop_reason !== "max_tokens" && (need === "files" || (!HONEST_MISS.test(answer) && LIVE_FACT.test(answer)))) {
        // Still no lookup and the reply states facts: say so instead.
        guard = "refused"; answer = liveMissLine(need);
        resp = { ...resp, content: [{ type: "text", text: answer }] };
      } else if (!need && !deep && !toolResults(resp) && (LIVE_CLAIM.test(answer) || (plan.likely && LIVE_NOTHING.test(answer))) && !HONEST_MISS.test(answer)) {
        guard = "caveat"; answer += "\n\n" + LIVE_CAVEAT;
        resp = { ...resp, content: [{ type: "text", text: answer }] };
      }
      if (!["refusal", "max_tokens"].includes(resp.stop_reason) && guard !== "refused") {
        if (webQuestion && !attempted) {
          answer = webUnavailable ? "Web research is unavailable for this turn." :
            "I can request live web searches and read public pages in typed or voice chat. I’ll show sources here when a lookup succeeds.";
        } else if (!sources.length && (attempted || wantsWeb || WEB_CLAIM.test(answer))) {
          answer = webUnavailable ? "Web research is unavailable for this turn." :
            "I couldn't verify that on the live web this turn. I won't guess.";
        } else if (failed && sources.length) {
          answer = "Some web lookups failed. " + answer;
        }
      }
      onVoiceMeta?.({ guard, tools: toolResults(resp, need) });
      const served = typeof resp.model === "string" ? resp.model : undefined;
      // A refusal is shown as one. Nothing is retried on another model behind
      // Brady's back — he picks the next model and presses Retry himself.
      if (resp.stop_reason === "refusal") {
        patchAssistant({ content: answer, status: "error", model: served });
        setChatError(`${modelName(served || plan.model)} declined this request. Nothing was sent to another model; pick one and press Retry.`);
        return null;
      }
      if (resp.stop_reason === "max_tokens") {
        patchAssistant({ content: answer, status: "truncated", model: served });
        setChatError("Reply reached its output limit and is incomplete. Retry with a narrower question or request a shorter answer.");
        return null;
      }
      // Board actions. An answer that a check above replaced takes its actions with it.
      let done = [];
      if (raw.trim() && (!written || answer.includes(written))) {
        // Only if his own words asked for something to be kept, and once: "Try again" on an
        // answer that already saved does not save twice.
        const savedBefore = retryId && current.slice(retryIndex + 1).some((m) => m.actions?.length);
        const took = e2TakeActions(raw, { run: !savedBefore && e2AskedToSave(q), app: !savedBefore && e2AskedOfApp(q) }) || {};
        done = Array.isArray(took.done) ? took.done : [];
        const kept = typeof took.text === "string" ? took.text.trim() : written;
        answer = written ? answer.replace(written, () => kept) : kept || answer;
        if (!answer.trim() && done.length) answer = "Done. " + done.join(" ");
      }
      if (!answer.trim()) throw new Error("Ember returned no readable text. Retry the request when ready.");
      // A pre-tool acknowledgement may already have reached the voice queue.
      // Finish that same stream with verified text, skipping the lead-in and
      // keeping one speech budget across all subsequent lookups.
      if (webStarted && voiceSignal) {
        const keepBoundary = answer === latest.trim() && answerFrom < latest.trimEnd().length;
        if (keepBoundary) onVoiceMeta?.({ tool: true });
        onVoiceText?.(keepBoundary ? latest : answer, keepBoundary ? answerFrom : 0);
      }
      patchAssistant({ content: answer, status: "complete", model: served, ...(done.length ? { actions: done } : {}) });
      return answer;
    } catch (e) {
      if (!isCurrent()) return null;
      if (request.controller.signal.aborted || e?.name === "AbortError") {
        patchAssistant({ status: "stopped" });
        setChatFeedback("Reply stopped. Partial text is not saved as conversation context.");
      } else {
        patchAssistant({ status: "error" });
        setChatError(e?.message || "Chat connection failed. Retry when ready.");
      }
      return null;
    } finally {
      voiceSignal?.removeEventListener("abort", cancelVoice);
      touchChat();
      if (isCurrent()) { activeChatRef.current = null; setThinking(false); }
    }
  }

  function stopChat() {
    const request = activeChatRef.current;
    if (!request) return;
    // A contact he said yes to is already with Google. Stopping can't call it back, so say what happens instead.
    if (request.sure) { setChatFeedback("That already went to Google. One moment while it answers."); return; }
    if (request.contact) e2ContactHalt();
    activeChatRef.current = null;
    request.controller.abort();
    updateChat((items) => items.map((m) => m.id === request.assistantId ? { ...m, status: "stopped" } : m));
    setThinking(false);
    setChatFeedback("Reply stopped. Partial text is not saved as conversation context.");
  }

  /* PAST CHATS (Ember 2.0). The quiet-thread archive, now with a way to look at it. The
     list a screen gets is newest first; `index` is what these functions take. */
  function newChat() {
    if (voice.conversation) voice.stop("New chat.");
    stopChat();
    const kept = archiveChat();
    clearChat();
    if (kept) setChatFeedback("New chat. The last one is under past chats.");
  }
  function openArchived(index) {
    const item = chatArchiveRef.current[index], messages = validChatMessages(item?.messages);
    if (!messages.length) return false;
    if (voice.conversation) voice.stop("Opened a past chat.");
    stopChat();
    setArchive(chatArchiveRef.current.filter((other) => other !== item));
    // Keeps the thread on screen first, then shows the old one with a fresh clock, so
    // the ten-minute rule does not put it straight back.
    if (!archiveChat()) persist("ember-chat-archive", chatArchiveRef.current);
    clearChat();
    touchChat();
    updateChat(() => messages);
    return true;
  }
  function deleteArchived(index) {
    const item = chatArchiveRef.current[index];
    if (!item) return false;
    setArchive(chatArchiveRef.current.filter((other) => other !== item));
    persist("ember-chat-archive", chatArchiveRef.current);
    return true;
  }

  function clearChat() {
    const request = activeChatRef.current;
    e2ContactHalt();
    activeChatRef.current = null;
    request?.controller.abort();
    updateChat(() => []);
    setThinking(false);
    setCommand("");
    setChatError("");
    setChatConnectors("");
    setChatFeedback("");
    setCopiedChatId(null);
    chatPinnedRef.current = true;
    saveChat([]);
  }

  async function copyChat(message) {
    try {
      const references = message.sources?.length
        ? "\n\n" + message.sourceLabel + "\n" + message.sources.map(s => s.title + " — " + s.url).join("\n") : "";
      await navigator.clipboard.writeText(message.content + references);
      if (!chatMsgsRef.current.some((m) => m.id === message.id)) return;
      setCopiedChatId(message.id);
      setChatFeedback("Reply copied.");
    } catch {
      if (chatMsgsRef.current.some((m) => m.id === message.id)) setChatFeedback("Could not copy to the clipboard. Select the reply text to copy it.");
    }
  }

  /* ---------- OPS: SYNC LIVE DATA ---------- */

  async function syncLive() {
    if (syncing) return;
    setSyncing(true);
    setError("");
    // Stamped at the attempt, so a fully offline round still retries on return.
    lastSyncRef.current = Date.now();
    loadWeather();
    let landed = [];
    let problems = [];
    try {
      const check = await fetchConnectorStatus();
      const status = check?.connectors || null;
      connStatusRef.current = status;
      setConnStatus(status);
      setConnIssues(check ? Object.fromEntries(Object.entries(check.issues).map(([n, issue]) =>
        [n, { issue, failure: check.failures[n] }])) : {});
      // Ask only for connectors that can authorize. An unreachable status route
      // asks for all three and lets the tool results decide.
      const wanted = OPS_FEEDS.filter((f) => !status || status[f.server] !== "offline");
      const offline = OPS_FEEDS.filter((f) => !wanted.includes(f));
      problems = offline.map((f) => ({ key: f.key, text: `${f.label} ${CONNECTOR_ISSUE_TEXT[check?.issues[f.server]] || "offline"}${check?.failures[f.server] ? ` — ${CONNECTOR_FAILURE_TEXT[check.failures[f.server]]}` : ""}` }));
      if (!wanted.length) {
        setSyncProblems(problems);
        throw new Error(`${listNames(offline.map((f) => f.label))} are offline; no feeds were replaced.`);
      }

      // Computed here and passed verbatim: when the model picked its own dates
      // it guessed the wrong month and dragged in a quarter of call history.
      // "Today" is Detroit Lakes' today (America/Chicago), whatever clock the
      // browser happens to be on.
      const now = new Date();
      const since48 = new Date(now.getTime() - 48 * 3600 * 1000).toISOString();
      const dayStart = chicagoMidnightISO(now, 0);
      const dayEnd = chicagoMidnightISO(now, 2);
      const localStart = `${chicagoDayKey(now)}T00:00:00`;
      const localEnd = `${chicagoDayKey(new Date(dayEnd))}T00:00:00`;
      const steps = {
        voicemails: `Missed calls and voicemails from BOTH Quo inboxes (Fishing 218-325-6857, Pontoon 218-325-9846) — pass createdAfter=${since48} to the tool exactly. Include voicemail transcripts when present.`,
        emails: "Up to 5 unread Gmail messages from the last 24 hours. Read each message with a view that includes its headers (not an IDs-only or metadata-only view) and copy its Subject header verbatim into \"subject\". If a message truly has no subject, leave \"subject\" empty — never write a placeholder such as \"no subject returned\".",
        events: `Calendar events between ${dayStart} and ${dayEnd} (today and tomorrow in America/Chicago) — pass these exact instants to the tool; if it takes local times instead, pass ${localStart} to ${localEnd} with timeZone America/Chicago. Give each event's time in America/Chicago (e.g. "2:00 PM") and its start exactly as the tool returned it.`,
      };
      const shapes = {
        voicemails: '"voicemails":[{"from":"","line":"Fishing or Pontoon","time":"","note":"","vm":"transcript or empty"}]',
        emails: '"emails":[{"from":"","time":"","subject":"","id":"the Gmail message id exactly as the tool returned it"}]',
        events: '"events":[{"time":"","start":"the event start as ISO 8601 with offset","title":"","detail":"","link":"the event htmlLink exactly as the tool returned it"}]',
      };
      const prompt = `${bradyContext()}

Fetch, using your tools:
${wanted.map((f, i) => `${i + 1}. ${steps[f.key]}`).join("\n")}

Use the ISO timestamps above verbatim — never compute or guess your own dates.

Then respond with ONLY valid JSON — no markdown, no commentary:
{${wanted.map((f) => shapes[f.key]).join(",")}}`;
      // Three connector fetches + thinking + a full JSON payload: the default
      // budget starved this exact call into "Sync failed" every time on Opus 5
      // (reproduced live, then proven fixed at 4000 — 2026-08-26).
      // Haiku, deliberately: pulling three feeds into JSON is mechanical work,
      // and the fast model turns a 30-40s Opus sync into ~10s. Haiku 5.5 thinks
      // by default (medium) — Low keeps that thinking from eating the 4000 budget.
      const resp = await callClaude([{ role: "user", content: prompt }], {
        useTools: true, maxTokens: 4000, model: "claude-haiku-5-5", effort: "low",
        servers: wanted.map((f) => ({ name: f.server })),
      });
      // A panel changes only when ITS connector returned a successful tool result
      // and the reply carries ITS array. The Worker can fall back to connector-free
      // chat; that must never make invented or empty JSON look like live data.
      const ok = succeededConnectors(resp);
      let parsed = null;
      try { parsed = extractJSON(extractText(resp)); } catch (e) { parsed = null; }
      landed = wanted.filter((f) => ok.has(f.server) && parsed && Array.isArray(parsed[f.key]));
      const unverified = wanted.filter((f) => !landed.includes(f));
      for (const f of unverified) problems.push({ key: f.key, text: `${f.label} unverified` });
      setSyncProblems(problems);
      if (landed.length) {
        setData((d) => ({ ...d, ...Object.fromEntries(landed.map((f) => [f.key, normalizeFeed(f.key, parsed[f.key], now)])) }));
        setFeedLive((prev) => ({ ...prev, ...Object.fromEntries(landed.map((f) => [f.key, true])) }));
        setSelectedComm(null);
      }
      if (unverified.length) {
        const names = listNames(unverified.map((f) => f.label));
        throw new Error(landed.length
          ? `Live sync did not verify successful results from ${names}; those panels were not replaced.`
          : `Live sync did not verify successful results from ${names}; no feeds were replaced.`);
      }
    } catch (e) {
      // React state updates above have not changed this render's feedLive value.
      // Describe the actual result of this attempt plus any older retained feeds.
      const kept = OPS_FEEDS.filter((f) => feedLive[f.key] && !landed.includes(f));
      const demo = OPS_FEEDS.filter((f) => !feedLive[f.key] && !landed.includes(f));
      setSyncProblems(OPS_FEEDS.filter((f) => !landed.includes(f)).map((f) =>
        problems.find((p) => p.key === f.key) || { key: f.key, text: `${f.label} unverified` }));
      const truth = !landed.length && !kept.length
        ? "Showing the demo preview; no live data was loaded."
        : [
            landed.length ? `Updated ${listNames(landed.map((f) => f.what))}.` : "",
            kept.length ? `Keeping the last synced ${listNames(kept.map((f) => f.what))}.` : "",
            demo.length ? `Demo preview remains for ${listNames(demo.map((f) => f.what))}.` : "",
          ].filter(Boolean).join(" ");
      setError(`${e?.message || "Sync failed."} ${truth}`);
    } finally {
      setSyncing(false);
    }
  }
  const syncLiveRef = useRef(syncLive);
  syncLiveRef.current = syncLive;

  // One tap from the offline panel: the Worker hands back a signed, 10-minute
  // sign-in link, the provider's page opens in a new tab, and the grant is saved
  // server-side when Brady approves. Coming back to this tab re-syncs.
  async function reconnectConnector(server) {
    const provider = PROVIDER_OF[server];
    if (!provider || reconnecting) return;
    // Opened inside the click so a popup blocker allows it; pointed at the link below.
    const tab = typeof window !== "undefined" ? window.open("", "_blank") : null;
    if (tab) tab.opener = null;
    setReconnecting(true);
    try {
      const res = await fetch(RECONNECT_ENDPOINT, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider }),
      });
      const data = res.ok ? await res.json() : null;
      const url = typeof data?.url === "string" ? new URL(data.url) : null;
      if (!url || url.protocol !== "https:" || url.pathname !== "/oauth/start") throw new Error("no sign-in link");
      reconnectedRef.current = true;
      if (tab) tab.location.href = url.href;
      else window.location.assign(url.href);
    } catch {
      if (tab) tab.close();
      setError(`Could not start the ${provider === "quo" ? "Quo" : "Google"} sign-in. Try again in a minute.`);
    } finally {
      setReconnecting(false);
    }
  }

  // Coming back to Ember after a while refreshes the panels by itself — Brady
  // should never have to press SYNC to see current data. Same automation rule
  // as the arrival sync below.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      // Back from a reconnect tab: check the new sign-in straight away.
      if (reconnectedRef.current) { reconnectedRef.current = false; syncLiveRef.current(); return; }
      if (typeof navigator !== "undefined" && navigator.webdriver && !window.__EMBER_AUTOSYNC_TEST) return;
      if (lastSyncRef.current && Date.now() - lastSyncRef.current > OPS_STALE_MS) syncLiveRef.current();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  // OPS fills itself on arrival — Brady shouldn't need to know a SYNC button
  // exists for the panels to stop being demo furniture. One shot per page
  // load; the button stays as the manual refresh. Skipped under automation
  // (navigator.webdriver) so test harnesses don't fire live network calls;
  // a harness testing THIS behavior sets window.__EMBER_AUTOSYNC_TEST.
  const autoSyncedRef = useRef(false);
  useEffect(() => {
    if (autoSyncedRef.current) return;
    if (typeof navigator !== "undefined" && navigator.webdriver && !window.__EMBER_AUTOSYNC_TEST) return;
    autoSyncedRef.current = true;
    const t = setTimeout(() => { try { syncLive(); } catch (e) {} }, 1500);
    return () => clearTimeout(t);
  }, []);

  /* ---------- STUDIO: CAPTION PIPELINE ---------- */

  /* Take one or many files. `replace` starts a fresh post; otherwise the files are
     appended to the existing carousel up to MAX_PHOTOS. Anything past the cap is reported
     rather than dropped in silence. */
  async function handleFiles(fileList, { replace = false } = {}) {
    const incoming = Array.from(fileList || []).filter((file) => {
      // iOS sometimes hands over a HEIC with an empty MIME type, so fall back to the
      // extension when there's no usable type string.
      return file.type ? /^image\//i.test(file.type) : /\.(heic|heif|jpe?g|png|webp)$/i.test(file.name || "");
    });
    if (!incoming.length) return;

    const room = replace ? MAX_PHOTOS : MAX_PHOTOS - photos.length;
    if (room <= 0) { setCapErr(`That's the ${MAX_PHOTOS}-photo limit for one carousel.`); return; }
    const take = incoming.slice(0, room);
    const overflow = incoming.length - take.length;

    setCapErr(overflow ? `Added ${take.length} — ${overflow} over the ${MAX_PHOTOS}-photo carousel limit.` : "");
    setCaption("");
    setFishId(null);
    try {
      const rendered = [];
      for (const file of take) rendered.push(await renderPhoto(file));
      const next = replace ? rendered : [...photos, ...rendered];
      setPhotos(next);
      analyzePhoto(next);
    } catch (e) {
      const wasHeic = take.some((f) => /image\/(heic|heif)/i.test(f.type) || /\.(heic|heif)$/i.test(f.name || ""));
      setCapErr(wasHeic
        ? "Couldn't decode that HEIC on this device — in iPhone Settings ▸ Camera ▸ Formats pick \"Most Compatible\", or share it as a JPG."
        : "Couldn't read that image — try a JPG or PNG.");
    }
  }

  function removePhoto(i) {
    setPhotos((list) => {
      const next = list.filter((_, idx) => idx !== i);
      if (!next.length) { setFishId(null); setCaption(""); }
      return next;
    });
  }

  /* One tap on a TALL flag crops that slide's feed render to 4:5. The tall original
     survives on the photo as storyB64, so stories keep the full frame. */
  async function fitPhoto45(i) {
    const p = photos[i];
    if (!p) return;
    try {
      const fixed = await cropPublishTo45(p);
      setPhotos((list) => list.map((q, idx) => (idx === i ? fixed : q)));
    } catch (e) {
      setCapErr("Couldn't crop that photo — remove it and re-add it.");
    }
  }

  /* Scan the whole set in ONE vision call — the carousel gets a single caption, so the
     model needs to see every slide before it names a species or a sponsor. Sponsors that
     aren't visually identifiable (Detroit Lake, J&K Marine) keep whatever Brady set. */
  async function analyzePhoto(shots) {
    const set = (shots || []).filter(Boolean);
    if (!set.length) return;
    setAnalyzing(true);
    setSponsors((s) => {
      const next = blankSponsors();
      SPONSOR_KEYS.forEach((k) => { if (!SPONSORS[k].detect) next[k] = s[k]; });
      return next;
    });
    try {
      const detectLines = SPONSOR_KEYS
        .filter((k) => SPONSORS[k].detect)
        .map((k) => `- ${SPONSORS[k].detect}: ${SPONSOR_VISION_HINT[k]}`)
        .join("\n");
      const detectFields = SPONSOR_KEYS
        .filter((k) => SPONSORS[k].detect)
        .map((k) => `"${SPONSORS[k].detect}":true or false`)
        .join(",");
      const resp = await callClaude(
        [{
          role: "user",
          content: [
            ...set.map((p) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: p.b64 } })),
            { type: "text", text: `Analyze ${set.length === 1 ? "this fishing photo" : `these ${set.length} fishing photos — they are one carousel post, so answer for the set as a whole`}. Respond with ONLY valid JSON, no markdown:
{"species":"specific common name, e.g. Smallmouth Bass — or 'No fish detected'","confidence":"high|medium|low",${detectFields},"notes":"one short line about the shot"}

Brand detection — be CONSERVATIVE. Only true if you can actually see it; a wrong tag notifies the wrong company:
${detectLines}` },
          ],
        }],
        { useTools: false }
      );
      const parsed = extractJSON(extractText(resp));
      setFishId({ species: parsed.species || "Unknown", confidence: parsed.confidence || "low", notes: parsed.notes || "" });
      setSponsors((s) => {
        const next = { ...s };
        SPONSOR_KEYS.forEach((k) => {
          const key = SPONSORS[k].detect;
          if (!key) return;
          const hit = !!parsed[key];
          next[k] = { on: hit, detected: hit };
        });
        return next;
      });
    } catch (e) {
      setFishId({ species: "Unknown", confidence: "low", notes: "" });
      setCapErr("Vision scan failed — you can still generate a caption.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function generateCaption() {
    if (!photos.length || genBusy) return;
    setGenBusy(true);
    setCapErr("");
    setCopied(false);
    try {
      const handles = activeHandles(sponsors);
      const prompt = `You write Instagram/Facebook captions for Baxstar Fishing — premium guided fishing out of Detroit Lakes, MN. Voice: premium-but-warm, confident, first-person from the guide. Specific beats generic.

Photo context:
- ${photos.length === 1 ? "A single photo." : `${photos.length} photos — ONE carousel post. Write a single caption that covers the set, not slide-by-slide.`}
- Species: ${fishId?.species || "Unknown"} (${fishId?.confidence || "low"} confidence — trust what you see in the photo)
- Lake: ${lake || "Pelican Lake"}
- Posting window: ${fmtPostTime(postTime)}
- Sponsor handles to tag naturally inline: ${handles.length ? handles.join(", ") : "none"}

HARD RULES:
- NEVER mention Scheels or Scheels rods in any form.
- Never say "one group per day" or "one trip per day". If referencing exclusivity, say "private trip(s)".
- Do NOT include the hashtag ${LOCKED_TAG} — it is appended automatically.
- At most 3 other hashtags, at the very end. The post is hard-capped at ${MAX_HASHTAGS} total and extras are trimmed, so make the ones you pick count. 1-3 tasteful emojis max.
- 60-120 words with line breaks for rhythm.

Look at the ${photos.length === 1 ? "photo" : "photos"} and write the caption. Output caption text only — no preamble.`;
      const resp = await callClaude(
        [{
          role: "user",
          content: [
            ...photos.map((p) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: p.b64 } })),
            { type: "text", text: prompt },
          ],
        }],
        { useTools: false }
      );
      const raw = extractText(resp);
      if (!raw) throw new Error("empty");
      setCaption(sanitizeCaption(raw));
    } catch (e) {
      setCapErr("Caption generation failed — try again.");
    } finally {
      setGenBusy(false);
    }
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(assembleCaption(caption, sponsors).text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch (e) {
      setCapErr("Clipboard blocked — select and copy manually.");
    }
  }

  // Live hashtag budget for the caption panel — recomputed as Brady edits the textarea.
  const capState = capCaptionTags(sanitizeCaption(caption || ""));

  function toggleSponsor(key) {
    setSponsors((s) => ({ ...s, [key]: { ...s[key], on: !s[key].on } }));
  }

  function discardDraft() {
    lsDel(CAPTION_DRAFT_KEY);
    setCaptionRestored(false);
    setPhotos([]); setCaption(""); setFishId(null);
    setSponsors(blankSponsors());
  }

  /* Publish the finished JPEG + caption through Ember's same-origin gateway to Brady's
     private Drive outbox. This does NOT post to Instagram/Facebook; it drops a reviewed,
     ready-to-post package into Drive. Only a readable `{ ok: true }` server response is a
     success — an opaque or interrupted request must never be presented as sent. */
  async function publishToOutbox() {
    if (!photos.length || !caption || publishing) return;
    const picked = SURFACES.filter((sf) => surfaces[sf.id] && !sf.needsVideo).map((sf) => sf.id);
    if (!picked.length) { setPublishMsg("Pick at least one destination — tap IG FEED, a story, or FB PAGE."); return; }
    // Feed-aspect gate. A slide taller than 4:5 headed for a feed surface will be
    // machine-cropped or rejected by Meta at post time — hours from now, silently.
    // First press warns and names the slides; a second press is Brady's explicit
    // "send as-is" and goes through. Stories never trip this — 9:16 is their shape.
    const feedPicked = picked.includes("ig_feed") || picked.includes("fb_page");
    const tallSlides = photos.map((p, i) => (tallForFeed(p) ? i + 1 : 0)).filter(Boolean);
    if (feedPicked && tallSlides.length && !tallOkRef.current) {
      tallOkRef.current = true;
      setPublishMsg(
        (tallSlides.length === 1 ? `Slide ${tallSlides[0]} is` : `Slides ${tallSlides.join(", ")} are`) +
        " taller than Instagram's 4:5 feed limit — Meta will crop or reject at post time. Tap FIT 4:5 on the flagged photo, or hit Publish again to send as-is."
      );
      return;
    }
    setPublishing(true);
    setPublishMsg("");
    // Stories consume a 9:16 render; build them only when a story surface is on,
    // and only now — at upload time it would slow every photo for a format that
    // is usually off.
    let storyImages = [];
    if (picked.includes("ig_story") || picked.includes("fb_story")) {
      try {
        // storyB64 is the pre-crop original when a slide was fitted to 4:5 for the
        // feed — a story should show the full tall frame Brady shot, not the crop.
        storyImages = await Promise.all(photos.map((p) => renderStoryFromB64(p.storyB64 || p.publishB64 || p.b64)));
      } catch (e) {
        setPublishing(false);
        setPublishMsg("Story render failed — post without the story surfaces or re-add the photo.");
        return;
      }
    }

    /* Two forms of the caption travel together, because they are consumed differently:

       `caption` omits the @handles. Sponsor handles ride as ON-PHOTO Instagram tags (Meta
       user_tags, which is the version that actually notifies the account), so repeating
       them in the caption body would tag everyone twice.

       `captionWithHandles` is the copy-paste form, kept for a manual post or for a
       destination like Google Business Profile that has no photo-tag concept. */
    const forPost = assembleCaption(caption, sponsors, { withHandles: false });
    const forHumans = assembleCaption(caption, sponsors, { withHandles: true });

    const publishImages = photos.map((p) => `data:image/jpeg;base64,${p.publishB64 || p.b64}`);
    const payload = {
      source: "ember-caption-studio",
      caption: forPost.text,
      captionWithHandles: forHumans.text,
      lockedTag: LOCKED_TAG,
      hashtagCount: forPost.total,
      // Full-quality publish renders, first slide first. The gateway derives any legacy
      // compatibility field only after validating this canonical array.
      images: publishImages,
      mimeType: "image/jpeg",
      species: fishId?.species || "",
      // The lake NAME as a plain string, never a location ID. A publish attempt on
      // 2026-07-07 failed outright because Zapier auto-guessed a location ID and Meta
      // rejected it — the name (or an empty value) is the only thing that works.
      lake,
      // Label for humans; postAt is the machine field a Delay-Until step consumes.
      postWindow: fmtPostTime(postTime),
      postAt: nextPostAt(postTime),
      postTimeLocal: postTime,
      sponsors: activeHandles(sponsors),
      clientTime: new Date().toISOString(),
      /* v2: where this goes and in what shape. Old outbox deployments ignore
         unknown fields, so nothing breaks behind; the Zap branches on these. */
      payloadVersion: 2,
      format: photos.length > 1 ? "carousel" : "post",
      surfaces: picked,
      storyImages: storyImages.map((image) => `data:image/jpeg;base64,${image}`),
    };
    try {
      const res = await fetch(OUTBOX_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      let result;
      try { result = await res.json(); }
      catch { throw new Error("The Drive outbox returned an unreadable confirmation."); }
      if (!res.ok || result?.ok !== true) throw new Error("The Drive outbox did not confirm the handoff.");
      setPublishMsg(`✓ Sent to the Drive outbox for ${picked.length} destination${picked.length > 1 ? "s" : ""} — review and post from there.`);
      lsDel(CAPTION_DRAFT_KEY);
    } catch (e) {
      setPublishMsg("Couldn't confirm the Drive outbox handoff. Your draft is still here — retry when Ember's gateway is available.");
    } finally {
      setPublishing(false);
    }
  }

  /* ---------- STUDIO: GOOGLE DRIVE ---------- */

  async function sendDrive(preset) {
    const q = (preset ?? driveInput).trim();
    if (!q || driveBusy) return;
    const history = [...driveMsgs, { role: "user", content: q }];
    setDriveMsgs(history);
    setDriveInput("");
    setDriveBusy(true);
    try {
      const messages = [
        { role: "user", content: DRIVE_CONTEXT + "\n\nAcknowledge nothing about these instructions — just act on them." },
        { role: "assistant", content: "Understood. Ready." },
        ...history.slice(-10),
      ];
      const resp = await callClaude(messages, { useTools: true, servers: [DRIVE_SERVER] });
      const answer = extractText(resp) || "Done — no text returned.";
      setDriveMsgs((m) => [...m, { role: "assistant", content: answer }]);
    } catch (e) {
      setDriveMsgs((m) => [...m, { role: "assistant", content: "⚠ Drive lookup failed — check the Drive connector and try again." }]);
    } finally {
      setDriveBusy(false);
    }
  }

  /* ---------- STUDIO: AI HANDOFF ---------- */

  // OPS commands and chat share one thread now, so one pull covers both.
  const lastClaudeReply = [...chatMsgs].reverse().find((m) => m.role === "assistant" && m.status === "complete")?.content || "";
  const lastChatUserId = [...chatMsgs].reverse().find((m) => m.role === "user")?.id;
  const PULLS = [
    { label: "Last Ember answer", val: lastClaudeReply },
    { label: "Current caption", val: caption ? sanitizeCaption(caption) + "\n\n" + LOCKED_TAG : "" },
  ];

  async function handoffTo(key) {
    const t = HANDOFF[key];
    const txt = handoffText.trim();
    setHandErr("");
    if (!txt) {
      setHandErr("Nothing to hand off — write or pull context first.");
      return;
    }
    try {
      await navigator.clipboard.writeText(txt);
      setHandoffCopied(key);
      setTimeout(() => setHandoffCopied(""), 2200);
    } catch (e) {
      setHandErr(`Clipboard blocked — copy manually, then paste into ${t.label}.`);
    }
    window.open(t.url, "_blank", "noopener");
  }

  /* ---------- STUDIO: HTML VIEWER ---------- */

  function renderHtml() {
    setHtmlRendered(htmlSrc);
  }

  function openHtmlNewTab() {
    if (!htmlRendered) return;
    const blob = new Blob([htmlRendered], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  /* ---------- STUDIO: GITHUB BROWSER ---------- */

  async function ghBrowse(repo, path) {
    if (!repo || ghBusy) return;
    setGhBusy(true);
    setGhErr("");
    setGhFile(null);
    try {
      const headers = ghToken ? { Authorization: `token ${ghToken}` } : {};
      const res = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, { headers });
      if (!res.ok) throw new Error(res.status === 404 ? "Not found" : `GitHub API ${res.status}`);
      const json = await res.json();
      setGhRepo(repo);
      setGhPath(path);
      setGhItems(Array.isArray(json) ? json : null);
      if (!Array.isArray(json)) {
        // it's a single file — decode and show
        const content = json.encoding === "base64" ? atob(json.content.replace(/\n/g, "")) : json.content;
        setGhFile({ name: json.name, content, htmlUrl: json.html_url });
      }
    } catch (e) {
      setGhErr(e.message === "Not found" ? "Not found — check the path." : "GitHub request failed — check the repo, path, and token (private repos need one).");
    } finally {
      setGhBusy(false);
    }
  }

  function ghOpenItem(item) {
    if (item.type === "dir") {
      ghBrowse(ghRepo, item.path);
    } else {
      ghBrowse(ghRepo, item.path);
    }
  }

  function ghGoUp() {
    if (!ghPath) return;
    const parts = ghPath.split("/");
    parts.pop();
    ghBrowse(ghRepo, parts.join("/"));
  }

  /* ---------- STUDIO: SNIPPETS ---------- */

  async function copySnippet(i, text) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSnippet(i);
      setTimeout(() => setCopiedSnippet(-1), 1500);
    } catch (e) { /* clipboard blocked — silent, chip just won't confirm */ }
  }

  /* ---------- CONTEXT LEVERS: Draft Reply + Local Task Draft ---------- */


  // Draft reply from a call or email row: the answer opens in the editable draft
  // box (formerly the lever's job) and never sends.
  async function draftReply(item, type, index) {
    if (!item || leverBusy || thinking) return;
    setSelectedComm({ type, i: index });
    setLeverPending(null); setDraftEdit(null); setTaskProposal(null);
    setLeverBusy("draft");
    try {
      const prompt = type === "vm"
        ? `Draft a reply text to ${item.from} on the ${item.line || "Fishing"} Quo line responding to: "${item.vm || "their missed call — apologize we missed them and ask how we can help"}". Premium-but-warm, BLUF, sign Brady @ Baxstar. Show me the draft — don't send yet.`
        : `Draft a reply to the email from ${item.from}: "${item.subject}". Match Baxstar voice. Show me the draft — don't send yet.`;
      const answer = await sendCommand(prompt, { canned: true });
      if (answer) { setDraftEdit(answer); setLeverPending("draft"); }
    } finally {
      setLeverBusy(null);
    }
  }

  function openTaskDraft(item, type, index) {
    if (!item) return;
    setSelectedComm({ type, i: index });
    setDraftEdit(null);
    setTaskFeedback("");
    setTaskError("");
    setTaskProposal({
      id: chatId(),
      title: `${type === "vm" ? "Call back" : "Follow up with"} ${item.from}`,
      due: "",
      details: type === "vm" ? item.vm || item.note || "" : item.subject || "",
      source: (!feedLive[type === "vm" ? "voicemails" : "emails"] ? "Demo preview — " : "") + (type === "vm" ? `call/voicemail from ${item.from}${item.line ? " (" + item.line + " line)" : ""}` : `email from ${item.from}: "${item.subject}"`),
    });
    setLeverPending("task");
  }


  async function confirmTaskProposal() {
    if (!taskProposal?.title.trim() || taskSavingRef.current) return;
    taskSavingRef.current = true; setTaskSaving(true);
    try {
      await mcSaveTaskDraft(taskProposal);
      setTaskProposal(null); setLeverPending(null); setTaskError("");
      setTaskFeedback("Saved locally in Mission Control → Baxstar Ember; not sent to Quo.");
    } catch (e) {
      setTaskError(e.message || "Could not save the task on this device. Your draft is still here.");
    } finally {
      taskSavingRef.current = false; setTaskSaving(false);
    }
  }

  /* ---------- OPS TRUTH LINE ----------
     One short line, per feed: what is live, what is stale, what is still demo. */
  const opsNote = (() => {
    if (!live && !syncProblems.length) return "Demo preview · Sync to load current calls, email, and schedule.";
    const why = (f) => syncProblems.find((p) => p.key === f.key);
    const fresh = OPS_FEEDS.filter((f) => feedLive[f.key] && !why(f));
    const rest = OPS_FEEDS.filter((f) => !fresh.includes(f)).map((f) => {
      const w = why(f);
      return `${f.what[0].toUpperCase()}${f.what.slice(1)}: ${feedLive[f.key] ? "last sync kept" : connStatus?.[f.server] === "offline" ? "not loaded" : "demo preview"}${w ? ` (${w.text})` : ""}`;
    });
    if (!rest.length) return "";
    return [fresh.length ? `Live: ${fresh.map((f) => f.what).join(", ")}` : null, ...rest].filter(Boolean).join(" · ");
  })();

  /* ---------- QUICK ACTIONS ---------- */

  const ACTIONS = [
    { id: "miss", label: "What'd I miss", primary: true, prompt: "What did I miss? Check missed calls and voicemails on both Quo inboxes (last 24h), unread Gmail (last 24h), and today's + tomorrow's calendar. BLUF summary, then anything needing a reply." },
    { id: "triage", label: "Triage inbox", dot: "var(--ember-orange)", prompt: "Triage my unread Gmail from the last 24h: bucket into NEEDS REPLY / FYI / IGNORE, one line each. Suggest a one-sentence reply for each NEEDS REPLY." },
    { id: "brief", label: "Brief my day", dot: "var(--brass)", prompt: "Brief me on tomorrow: open with one weather line for tomorrow from the live weather block (high and low, wind, precipitation chance, any active alert), then calendar events in order with times, plus any open loops from today's calls or emails I should handle before the first event." },
    // Handoff draft was dropped from the dock 2026-08-01 to make room for Projects —
    // Rule 15 makes log writes Claude's job automatically, and the AI Handoff studio
    // tool still covers manual pulls.
  ];

  // The reactor's push-plates and the Inbox's Triage link run these exact prompts.
  // Triage also hands over the inbox Brady is looking at — but only when that
  // panel is live; the demo preview must never be passed off as his email.
  function runPrompt(id) {
    const action = ACTIONS.find((a) => a.id === id);
    if (!action || thinking) return;
    let prompt = action.prompt;
    if (id === "triage" && feedLive.emails && data.emails.length) {
      prompt += `\n\nThe Inbox panel currently shows (from the last live sync):\n${data.emails
        .map((m) => `- ${m.from}${m.time ? ` (${m.time})` : ""}: ${m.subject}`).join("\n")}\nCheck Gmail for anything newer.`;
    }
    // From an Ember 2.0 room the answer opens in Ask; from the console, on the console.
    setView(e2IsNew(view) ? "ask" : "ops");
    setPromptRunning(id);
    Promise.resolve(sendCommand(prompt, { canned: true })).finally(() => setPromptRunning(null));
  }

  /* ---------- EMBER 2.0 HOST ----------
     What the rooms in src/ember2/ may read and call. Nothing here is new behavior:
     it is this component's own state and functions, by name. */
  // The voice panel holds the <audio>, so it is rendered once and its element is moved
  // into the room on screen. Changing rooms mid-sentence must not cut her off.
  const voiceHome = useRef(null);
  if (!voiceHome.current) { voiceHome.current = document.createElement("div"); voiceHome.current.style.display = "contents"; }
  const voiceSlot = useRef((node) => { if (node) node.appendChild(voiceHome.current); }).current;
  const pastChats = chatArchive.map((item, index) => {
    const asked = item.messages.find((m) => m?.role === "user" && typeof m.content === "string")?.content.replace(/\s+/g, " ").trim() || "Chat";
    return { index, title: asked.length > 60 ? asked.slice(0, 57).replace(/\s+\S*$/, "") + "…" : asked, endedAt: item.endedAt || null, count: item.messages.length };
  }).reverse();
  // Brady, 2026-12-23: "I clicked on Caption Studio and I went back to 1.0 version of Ember." The rooms kept from
  // Ember 1.0 (Caption Studio, Projects, Mission Control, the console) now open in a window inside the new page.
  const room = roomed && !e2IsNew(view) && !leanCaption ? view : null;
  const e2Host = {
    view, setView, now, room,
    // live feeds
    data, feedLive, connStatus, connIssues, freshFeeds, feedState, syncing, syncLive, syncProblems, error, reconnectConnector, reconnecting,
    // chat
    chatMsgs, chatReady, thinking, sendCommand, stopChat, clearChat, newChat, copyChat, copiedChatId, chatError, chatConnectors, chatFeedback, command, setCommand, lastChatUserId, callClaude,
    archive: pastChats, openArchived, deleteArchived,
    // voice
    voice, voiceSlot, models: MODELS, voiceBrains: VOICE_BRAINS, chatModel, setChatModel, chatEffort, setChatEffort, voiceFast, setVoiceFast, voiceBrain, setVoiceBrain, talkOver, setTalkOver, spokenVoice, setSpokenVoice,
    // console tools
    promptRunning, runPrompt, draftReply, setGraphOpen, setSignalOpen, setStudioTool,
  };

  /* ============================================================
     RENDER
     ============================================================ */

  return (
    <div className={`ember-root ember-alt w-full ${e2IsNew(view) || room ? "e2-on" : ""}`} style={{ background: "var(--bg)", color: "var(--ink)" }}>
      {ReactDOM.createPortal(<ForegroundVoice voice={voice} chatBusy={thinking || !chatReady} newRoom={e2IsNew(view) || Boolean(room && room !== "ops")} />, voiceHome.current)}

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800&family=Inter:wght@400;500;600;700&display=swap');
        :root {
          --bg:#070604; --panel:#0D0C0A; --panel-2:#12100D;
          --line:rgba(176,141,87,.22); --line-hot:rgba(176,141,87,.5);
          --ember-red:#FF4D32; --ember-orange:#FF7A45; --ember-dark:#8a1f14;
          --ember-amber:#FFB13B;
          --brass:#B08D57; --copper:#A65A32; --gunmetal:#565660; --candle:#F3E9D8;
          --ink:#F3E9D8; --ink-dim:#B8A78F; --ink-faint:#8B7A66;

          /* asset-pack design tokens (design-tokens.css) */
          --ember-bg:#070604; --ember-bg-raised:#0A0907;
          --ember-panel:#0D0C0A; --ember-panel-alt:#12100D; --ember-panel-hover:#17130F;
          --ember-panel-line:#3D2A1C;
          --ember-brass:#B08D57; --ember-brass-bright:#D6B36A; --ember-brass-dark:#5F4428;
          --ember-antique:#7C5B32; --ember-bone:#C9B18A;
          --ember-active:#FF4D32; --ember-active-bright:#FF7A45;
          --ember-warning:#FFB13B; --ember-cyan:#19D7E6; --ember-danger:#D93C2B;
          --ember-text:#F3E9D8; --ember-text-soft:#D8C9B5; --ember-text-muted:#B8A78F; --ember-text-dim:#8B7A66;
          --ember-font-display:"Cinzel", Georgia, serif;
          --ember-font-ui:"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
          --ember-shadow-panel:0 10px 30px rgb(0 0 0 / 48%);
          --ember-shadow-active:0 0 18px rgb(255 77 50 / 42%);
          --ember-shadow-cyan:0 0 22px rgb(25 215 230 / 20%);
          --ember-ease-mechanical:cubic-bezier(.2,.8,.2,1);
          --ember-ease-sweep:cubic-bezier(.22,1,.36,1);
        }
        html, body, #root { margin:0; width:100%; height:100%; background:var(--bg); }
        html { scroll-padding-bottom:calc(126px + env(safe-area-inset-bottom)); }
        * { box-sizing:border-box; }
        body, button, input, textarea { font-family:var(--ember-font-ui); }
        .font-mono-x { font-family:"SF Mono",ui-monospace,Menlo,monospace; }
        .font-display { font-family:"Cinzel","Georgia",serif; }

        .ember-root { position:relative; min-height:100vh; overflow-x:clip; }
        .ember-root::before {
          content:""; position:fixed; inset:0; z-index:20; pointer-events:none;
          border:7px solid #171008;
          box-shadow:inset 0 0 0 2px #73502b,inset 0 0 0 5px #0a0704,inset 0 0 34px rgba(0,0,0,.9);
        }
        .ember-root::after {
          content:""; position:fixed; left:6px; right:6px; top:6px; height:13px; z-index:19; pointer-events:none;
          background:
            radial-gradient(circle at 7% 50%,#d09952 0 2px,#2a1b0e 3px 6px,transparent 6.5px),
            radial-gradient(circle at 93% 50%,#d09952 0 2px,#2a1b0e 3px 6px,transparent 6.5px),
            linear-gradient(180deg,#3b2816,#120c07 45%,#8c6030 52%,#1b120a 60%,#080503);
          border-bottom:1px solid rgba(214,179,106,.35);
          box-shadow:0 5px 15px rgba(0,0,0,.62);
        }
        .ember-shell {
          width:100%; min-height:100vh; max-width:none;
          padding:16px clamp(68px,5.4vw,96px) calc(126px + env(safe-area-inset-bottom));
          gap:12px; overflow:visible;
        }
        .ember-header {
          flex:0 0 auto; min-height:58px; padding:9px 16px;
          border:1px solid rgba(214,179,106,.38); border-radius:14px;
          background:linear-gradient(180deg,rgba(18,14,10,.96),rgba(7,6,4,.94));
          box-shadow:inset 0 0 0 2px rgba(36,23,13,.95), inset 0 -10px 24px rgba(0,0,0,.34),
            0 8px 24px rgba(0,0,0,.45), 0 0 18px rgba(255,105,38,.06);
        }
        .brand-title { font-size:clamp(23px,1.8vw,31px); text-shadow:0 2px 2px #000; }
        .header-control {
          min-height:30px; border:1px solid #63431f!important; border-radius:7px!important;
          padding:5px 11px!important; background:linear-gradient(180deg,#17100b,#080604)!important;
          box-shadow:inset 0 1px 0 rgba(255,212,143,.12),inset 0 -5px 10px rgba(0,0,0,.42),0 4px 12px rgba(0,0,0,.45);
        }
        .header-control:hover { filter:brightness(1.18); border-color:#b57c35!important; }
        .header-control.sync-control {
          background:linear-gradient(180deg,#ff7349,#b82e1d)!important;
          border-color:#ff8b5d!important; box-shadow:inset 0 1px 0 rgba(255,231,206,.42),0 0 16px rgba(255,77,50,.35);
        }
        .mic-rail {
          flex:0 0 auto; min-height:38px; border-radius:11px!important;
          box-shadow:inset 0 0 0 1px rgba(92,54,25,.42), 0 6px 18px rgba(0,0,0,.32);
        }

        .atmo { position:fixed; inset:0; z-index:0; pointer-events:none; opacity:.5;
          background:
            radial-gradient(ellipse 70% 50% at 50% 100%, rgba(255,77,61,.10), transparent 60%),
            radial-gradient(ellipse 40% 30% at 85% 10%, rgba(255,158,61,.06), transparent 60%); }
        .trace { position:fixed; height:1px; z-index:0; pointer-events:none; opacity:.35;
          background:linear-gradient(90deg, transparent, var(--ember-red), var(--ember-orange), transparent);
          animation:tracepulse 6s ease-in-out infinite; }
        @keyframes tracepulse { 50% { opacity:.7; } }
        .node { position:fixed; width:5px; height:5px; border-radius:50%; z-index:0;
          background:var(--ember-orange); box-shadow:0 0 10px var(--ember-orange); }

        .main-grid {
          display:grid; grid-template-columns:minmax(0,1fr) minmax(420px,1.9fr) minmax(0,1fr);
          gap:12px; align-items:stretch; min-height:640px; flex:none;
        }
        .cap-grid { display:grid; grid-template-columns:1fr 1fr; gap:10px; align-items:stretch; min-height:0; }
        .ops-side { min-height:0; gap:10px!important; }
        .ops-core, .ops-side { min-width:0; }
        .ops-data-note { margin:0 4px; color:var(--ink-dim); font-size:12px; line-height:1.5; }
        .feed-empty { padding:22px 0; color:var(--ink-dim); font-size:13px; line-height:1.6; }
        .feed-offline { padding:10px 0 12px; color:var(--ink-dim); font-size:12.5px; line-height:1.55; }
        .feed-offline p { margin:0 0 6px; }
        .feed-offline strong { color:#ff8074; }
        .feed-sample { margin:0 0 4px; font-family:var(--font-mono, ui-monospace, monospace); font-size:9.5px; letter-spacing:.14em; text-transform:uppercase; color:var(--ember-orange); }

        @media (max-width:1020px){
          .ember-root { height:auto; min-height:100vh; overflow:auto; }
          .ember-shell { width:100%; height:auto; min-height:100vh; padding:14px 14px calc(110px + env(safe-area-inset-bottom)); overflow:visible; }
          .main-grid, .cap-grid { grid-template-columns:minmax(0,1fr); }
          .ops-core { order:-1; }
          /* the QUO/GMAIL/CALENDAR dots are demo-state, not tappable — dead weight on a phone */
          .conn-dots { display:none; }
          /* Header on a phone: ONE row, period — Brady's 8/23 note. Everything
             that can't earn its width goes: the OPS tag (the dock already shows
             the active view), the DEMO·clock strip, and the toggle's long
             wording (.tgl-long). Brand stays nowrap so the two words never
             stack. What remains packs horizontally on a single band. */
          .ember-header { row-gap:0; min-height:0; padding:5px 9px; flex-wrap:nowrap; }
          .ember-header h1.brand-title { font-size:14px !important; letter-spacing:.09em !important; }
          .ember-header > div:first-child { gap:6px !important; flex:0 1 auto; min-width:0; }
          /* the B monogram square goes — the brand text already says it, and its
             28px is exactly the slack that kept EMBER from colliding with BG */
          .ember-header > div:first-child > div:first-child { display:none; }
          .ember-header > div:first-child > span { display:none; }
          .ember-header > div:last-child { column-gap:5px !important; row-gap:2px !important; font-size:9px !important; flex-wrap:nowrap !important; }
          .hdr-clock { display:none; }
          .tgl-long { display:none; }
          .ember-header .header-control { padding:2px 6px !important; font-size:9px !important; min-height:24px; }
          .ember-header .tgl-track { width:22px; height:11px; }
          /* greeting: one compact line over the skull crown, not a two-row block.
             !important throughout — the base .greet-row rule sits LATER in this
             sheet, so without it these lose the cascade and the row wraps. */
          .greet-row { padding:2px 8px !important; column-gap:8px !important; row-gap:2px !important; }
          .greet-hi { font-size:13px !important; }
          .greet-row .chip { padding:3px 9px !important; font-size:10px !important; white-space:nowrap; }
          .greet-long { display:none; }
          .greet-short { display:inline !important; }
          .home-thread { max-height:min(46vh,420px); }
          .rail-list { flex-direction:row; flex-wrap:wrap; }
        }

        /* machined 9-slice plate frame from the asset pack — brass etch + rivet
           corners live in the SVG; center stays CSS so bg-on translucency works */
        .panel { position:relative; border:14px solid transparent; border-radius:18px;
          border-image:url("${ASSETS}/svg/frames/panel-frame.svg") 28 fill stretch;
          background:linear-gradient(180deg, var(--ember-panel-alt), var(--ember-panel));
          background-clip:padding-box;
          box-shadow:var(--ember-shadow-panel), inset 0 0 0 1px rgba(214,179,106,.2),
            inset 0 14px 30px rgba(255,177,59,.025), 0 0 0 1px rgba(27,17,10,.9);
          transition:filter .25s, box-shadow .25s; }
        .panel::after {
          content:""; position:absolute; inset:-8px; border-radius:15px; pointer-events:none;
          background:
            radial-gradient(circle at 5px 5px,#c2924e 0 1px,#3a2718 2px 4px,transparent 4.5px),
            radial-gradient(circle at calc(100% - 5px) 5px,#c2924e 0 1px,#3a2718 2px 4px,transparent 4.5px),
            radial-gradient(circle at 5px calc(100% - 5px),#c2924e 0 1px,#3a2718 2px 4px,transparent 4.5px),
            radial-gradient(circle at calc(100% - 5px) calc(100% - 5px),#c2924e 0 1px,#3a2718 2px 4px,transparent 4.5px);
        }
        .panel:hover { filter:brightness(1.05);
          box-shadow:var(--ember-shadow-panel), 0 0 24px rgba(255,120,60,.09); }
        .bg-on .panel { background:linear-gradient(180deg, rgba(18,16,13,.84), rgba(13,12,10,.86)); background-clip:padding-box; backdrop-filter:blur(6px); }
        /* category light — sits on the plate's top rail inside the frame */
        .notch { position:absolute; top:-8px; left:14px; width:38px; height:2px; border-radius:2px; opacity:.9; }
        .notch.hot  { background:linear-gradient(90deg,var(--ember-red),var(--ember-dark));  box-shadow:0 0 12px var(--ember-red); }
        .notch.warm { background:linear-gradient(90deg,var(--ember-orange),#ffcf5d);         box-shadow:0 0 12px var(--ember-orange); }
        .notch.cool { background:linear-gradient(90deg,var(--brass),#e8d3a0);            box-shadow:0 0 12px rgba(201,168,106,.55); }

        /* Opacity ONLY. The old translateY+blur entrance promoted every .reveal row
           to a rasterized GPU layer on iOS Safari; with any page zoom the layer
           re-rendered at the wrong scale and small text (Model/Effort segs, thread
           bubbles) stayed permanently fuzzy — KNOWN-ISSUES §12, same disease as the
           codexDrum. No transform, no filter, on anything carrying small text. */
        @keyframes riseIn { from{opacity:0;} to{opacity:1;} }
        .reveal { opacity:0; animation:riseIn .7s cubic-bezier(.25,.46,.45,.94) forwards; }

        @keyframes badgePulse { 0%,100%{box-shadow:0 0 0 rgba(255,191,94,0);} 50%{box-shadow:0 0 16px rgba(255,191,94,.45);} }
        .badge-pulse { animation:badgePulse 2.6s ease-in-out infinite; }

        .gas-wrap { position:relative; width:190px; height:190px; will-change:transform,filter; }
        .gas { position:absolute; border-radius:50%; mix-blend-mode:screen; }
        .g1 { inset:8%;  filter:blur(24px); background:radial-gradient(circle at 40% 35%, rgba(255,158,61,.95), rgba(255,77,61,.5) 55%, transparent 75%); animation:gasA 11s ease-in-out infinite; }
        .g2 { inset:0;   filter:blur(34px); background:radial-gradient(circle at 65% 60%, rgba(255,77,61,.8), rgba(122,28,16,.45) 60%, transparent 78%); animation:gasB 14s ease-in-out infinite; }
        .g3 { inset:18%; filter:blur(18px); background:radial-gradient(circle at 30% 70%, rgba(255,181,115,.85), transparent 70%); animation:gasC 9s ease-in-out infinite; }
        .g4 { inset:-6%; filter:blur(44px); background:radial-gradient(circle at 55% 30%, rgba(255,120,60,.35), transparent 70%); animation:gasB 18s ease-in-out infinite reverse; }
        @keyframes gasA { 0%,100%{transform:translate(0,0) scale(1);} 33%{transform:translate(9px,-7px) scale(1.08);} 66%{transform:translate(-7px,6px) scale(.95);} }
        @keyframes gasB { 0%,100%{transform:translate(0,0) rotate(0deg) scale(1);} 50%{transform:translate(-10px,8px) rotate(18deg) scale(1.1);} }
        @keyframes gasC { 0%,100%{transform:translate(0,0) scale(1);} 50%{transform:translate(8px,10px) scale(1.14);} }

        .vent-ring { position:absolute; left:50%; top:50%; width:52px; height:52px;
          margin:-26px 0 0 -26px; border-radius:50%; pointer-events:none;
          border:1.5px solid rgba(255,191,94,.75);
          box-shadow:0 0 14px rgba(255,158,61,.4), inset 0 0 10px rgba(255,158,61,.25);
          animation:ventRelease .9s cubic-bezier(.22,.61,.36,1) forwards; }
        @keyframes ventRelease {
          0%   { transform:scale(.55); opacity:0; }
          14%  { transform:scale(.75); opacity:.9; }
          100% { transform:scale(2.1); opacity:0; } }
        .scope-bezel { position:relative; border-radius:14px; padding:14px 16px; cursor:pointer;
          background:linear-gradient(180deg,#1c1210,#0d0807);
          border:1px solid rgba(255,120,60,.3);
          box-shadow: inset 0 2px 6px rgba(0,0,0,.7), inset 0 -1px 0 rgba(255,255,255,.04), 0 8px 26px rgba(0,0,0,.5); }
        .scope-screw { position:absolute; width:7px; height:7px; border-radius:50%;
          background:radial-gradient(circle at 35% 30%, #6b5a4a, #241a12); box-shadow:inset 0 1px 1px rgba(255,255,255,.25); }
        @keyframes breathe { 0%,100%{transform:scale(1);opacity:.55;} 50%{transform:scale(1.14);opacity:.85;} }
        .core-glow { animation:breathe 3.2s ease-in-out infinite; }
        .core-wrap:hover .core-glow { animation-duration:1.8s; opacity:1; }
        .is-thinking .core-glow { animation-duration:1.1s; opacity:1; }

        @keyframes blink { 0%,49%{opacity:1;} 50%,100%{opacity:0;} }
        .cursor-block { display:inline-block; width:7px; height:14px; margin-left:6px; vertical-align:-2px;
          background:var(--ember-orange); animation:blink 1.1s step-start infinite; }
        /* projects dashboard — horizontal brass-and-ember bars */
        .proj-meta { display:flex; flex-wrap:wrap; justify-content:space-between; gap:6px 14px;
          margin-bottom:14px; padding:8px 12px; border:1px solid var(--line); border-radius:10px;
          background:#100c09; font-size:10px; letter-spacing:.12em; color:var(--ink-dim); }
        .proj-cat { font-size:11px; font-weight:700; letter-spacing:.24em; text-transform:uppercase;
          color:var(--brass); border-bottom:1px solid var(--line); padding-bottom:5px; margin-bottom:4px; }
        .proj-row { padding:9px 0; border-bottom:1px solid rgba(255,90,60,.09); }
        .proj-name-link { background:none; border:0; padding:0; text-align:left; cursor:pointer;
          color:var(--ember-amber); text-decoration:underline; text-underline-offset:2.5px;
          text-decoration-color:rgba(255,158,61,.45); }
        .proj-name-link:hover { color:var(--candle); text-decoration-color:var(--candle); }
        .proj-name-arrow { font-size:10px; opacity:.7; }
        .proj-chip { display:inline-block; padding:1.5px 7px; border-radius:999px; font-size:9.5px;
          letter-spacing:.06em; text-transform:uppercase; color:var(--brass);
          border:1px solid var(--ember-brass-dark); background:transparent; text-decoration:none; }
        .proj-chip:hover { color:var(--candle); border-color:var(--brass); }
        .proj-row:last-child { border-bottom:none; }
        .proj-bar { position:relative; height:12px; margin-top:6px; border-radius:7px; overflow:hidden;
          background:linear-gradient(180deg,#0a0806,#14100c);
          border:1px solid var(--line); box-shadow:inset 0 2px 4px rgba(0,0,0,.7); }
        .proj-fill { position:absolute; left:0; top:0; bottom:0; border-radius:6px;
          background:linear-gradient(90deg,var(--ember-red),var(--ember-orange));
          box-shadow:0 0 12px rgba(255,98,36,.45), inset 0 1px 0 rgba(255,220,170,.35);
          transition:width .7s var(--ember-ease-sweep); }
        .proj-fill[data-pct="100"] { background:linear-gradient(90deg,var(--brass),#e8d3a0);
          box-shadow:0 0 10px rgba(214,179,106,.4), inset 0 1px 0 rgba(255,240,210,.4); }

        /* greeting sits over the skull crown — a translucent seat keeps it readable
           against the art instead of fighting it */
        .greet-row { padding:4px 12px; border-radius:12px; background:rgba(7,6,4,.55);
          backdrop-filter:blur(2px); text-shadow:0 1px 2px rgba(0,0,0,.8); }
        /* "vm" is the phone abbreviation; desktop spells voicemails out */
        .greet-short { display:none; }

        /* the home chat thread — scrolls inside the chamber, newest pinned by autoscroll */
        .home-thread { display:flex; flex-direction:column; gap:12px; overflow-y:auto;
          width:100%; min-height:240px; height:clamp(240px,32vh,360px); max-height:none;
          flex:none; padding:4px; scrollbar-gutter:stable; overscroll-behavior:contain; }
        .home-thread > div { flex-shrink:0; }
        .home-thread > div:last-child { scroll-margin-bottom:76px; }
        .chat-bubble { max-width:94%; font-size:15px; line-height:1.65; overflow-wrap:anywhere; }
        .chat-composer { display:flex; align-items:center; gap:8px; width:100%; }
        .chat-composer .cmd-input { flex:1; min-width:0; min-height:76px; max-height:240px; resize:vertical; font-size:16px; line-height:1.5; padding:12px 14px; }
        .chat-run { flex:none; min-width:58px; min-height:52px; border-radius:10px;
          padding:10px; font-size:12px; font-weight:800; color:#fff; }
        .chat-run:disabled { cursor:not-allowed; opacity:.4; }
        .chat-message-actions button { min-width:44px; min-height:44px; }
        /* Touch only: on a mouse pointer these 44px minimums wrapped Model onto two
           tall rows and pushed Model/Effort below the fold. Phones keep the target
           (they also get .seg.sm min-height:44px in the max-width:760px block). */
        @media (pointer:coarse) { .chat-controls button { min-width:44px; min-height:44px; } }
        .chat-message-actions { display:flex; align-items:center; gap:8px; margin-top:8px; }
        .chat-message-status { font-size:12px; color:var(--ink-dim); }
        .chat-text { white-space:normal; }
        .chat-served { color:var(--ink-faint); letter-spacing:.06em; text-transform:none; }
        .chat-text p { white-space:pre-wrap; margin:0 0 10px; }
        .chat-text > :last-child { margin-bottom:0; }
        .chat-text ul, .chat-text ol { padding-left:24px; margin:8px 0; }
        .chat-text ul { list-style:disc; }
        .chat-text ol { list-style:decimal; }
        .chat-text li { margin:3px 0; }
        .chat-sources { margin-top:8px; padding-top:6px; border-top:1px solid var(--line); font-size:13px; }
        .chat-sources a { display:block; padding:4px 0; overflow-wrap:anywhere; }
        .chat-text a { color:var(--ember-brass-bright); text-decoration:underline; text-underline-offset:3px; }
        .chat-text code { font-family:monospace; font-size:.9em; background:rgba(255,255,255,.06); border-radius:4px; padding:2px 4px; }
        .chat-code { min-width:0; max-width:100%; margin:10px 0; }
        .chat-code > span { display:block; color:var(--ink-dim); font-size:11px; }
        .chat-code pre { white-space:pre; overflow-x:auto; max-width:100%; padding:12px; border:1px solid var(--line); border-radius:8px; }
        .chat-code code { padding:0; background:none; }
        .chat-error, .chat-connectors, .chat-feedback, .chat-hint { width:100%; font-size:12px; line-height:1.5; }
        .chat-error { color:#ffb4aa; }
        .chat-connectors { color:var(--ember-brass-bright); }
        .chat-feedback, .chat-hint { color:var(--ink-dim); }
        .task-proposal button, .task-proposal input, .task-proposal textarea, .task-feedback button, .task-draft-button { min-height:44px; }
        .task-proposal button { min-width:44px; }
        @media (max-width:979px){ .home-thread { height:clamp(260px,45vh,420px); } }
        .cmd-input { border:1px solid var(--line); transition:border-color .25s, box-shadow .25s; caret-color:var(--ember-orange); }
        .cmd-input:focus { outline:none; border-color:var(--ember-orange);
          box-shadow:0 0 0 1px rgba(255,158,61,.35), 0 0 28px rgba(255,120,60,.22), 0 8px 30px rgba(0,0,0,.5); }

        .chip { font-size:10.5px; font-weight:700; padding:5px 12px; border-radius:8px; cursor:pointer;
          transition:all .16s; border:1px solid transparent; }
        .chip.solid { color:#fff; box-shadow:0 2px 14px rgba(255,77,61,.35);
          background:linear-gradient(110deg,var(--ember-red) 0%, #ff6a4d 38%, var(--ember-orange) 50%, #ff6a4d 62%, var(--ember-red) 100%);
          background-size:220% 100%; background-position:0% 0; }
        .chip.solid:hover { box-shadow:0 4px 22px rgba(255,77,61,.6); transform:translateY(-1px); animation:chipShine 1.1s linear infinite; }
        @keyframes chipShine { to { background-position:-220% 0; } }
        .chip.ghost { border-color:var(--line); color:var(--ink-dim); background:transparent; }
        .chip.ghost:hover { border-color:var(--line-hot); color:var(--ink); }
        .voice-picker-row { flex-wrap:wrap; width:100%; }
        .voice-pick { background:#120c0c; color:var(--ember-amber); border:1px solid var(--ember-brass-dark);
          border-radius:8px; font-size:10px; padding:6px 8px; flex:0 1 270px; min-width:190px; max-width:270px; }
        .voice-pick:focus { outline:none; border-color:var(--brass); }
        .surface-chip:disabled { opacity:.35; cursor:default; text-decoration:line-through; }
        .chip:disabled { opacity:.35; cursor:default; }

        .big { display:flex; align-items:center; gap:10px; font-size:12px; font-weight:700; letter-spacing:.06em;
          border:11px solid transparent;
          border-image:url("${ASSETS}/svg/frames/quick-action-frame.svg") 16 / 11px stretch;
          padding:6px 16px; cursor:pointer; transition:all 140ms var(--ember-ease-mechanical);
          background:var(--panel-2); background-clip:padding-box; color:var(--ink-dim); }
        .big:hover { transform:translateY(-2px); color:var(--ink); filter:brightness(1.1) drop-shadow(0 6px 18px rgba(255,77,50,.2)); }
        .big.primary { background:linear-gradient(90deg,var(--ember-red),#ff6a4d); background-clip:padding-box; color:#fff;
          filter:drop-shadow(0 0 14px rgba(255,77,50,.4)); }
        .big.primary:hover { filter:brightness(1.08) drop-shadow(0 0 20px rgba(255,77,50,.6)); }
        .big:disabled { opacity:.5; cursor:wait; transform:none; }

        .tabwrap { display:flex; align-items:center; gap:6px; }
        .tab { font-family:var(--ember-font-display); font-size:14px; font-weight:700; letter-spacing:.14em;
          border:11px solid transparent;
          border-image:url("${ASSETS}/svg/frames/quick-action-frame.svg") 16 / 11px stretch;
          padding:4px 14px; background:rgba(10,9,7,.72); background-clip:padding-box;
          color:var(--ink-dim); cursor:pointer; transition:all 140ms var(--ember-ease-mechanical);
          text-shadow:0 1px 0 rgba(0,0,0,.7); }
        .tab:hover { color:var(--ink); filter:brightness(1.12); }
        .tab.active { background:linear-gradient(180deg,#ff7a55,var(--ember-red)); background-clip:padding-box; color:#fff;
          filter:drop-shadow(0 0 12px rgba(255,77,50,.5));
          text-shadow:0 1px 2px rgba(100,15,8,.7); }

        .studio-stack { display:flex; flex-direction:column; gap:10px; min-height:0; overflow:hidden; }
        .studio-tools-panel { flex:0 0 auto; padding:8px 12px!important; }
        /* one row, scrolls sideways — the 2x4 grid buried the actual tool below a
           full screen of tiles on a phone */
        .tool-grid { display:flex; gap:8px; overflow-x:auto; padding-bottom:2px;
          scrollbar-width:thin; -webkit-overflow-scrolling:touch; }
        .tool-grid .tool-tile { flex:0 0 auto; width:96px; min-height:56px; }
        .tool-tile { position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px;
          min-height:64px; border:8px solid transparent;
          border-image:url("${ASSETS}/svg/frames/tool-module-frame.svg") 18 / 8px stretch;
          padding:6px 2px; font-size:10.5px; font-weight:700; letter-spacing:.03em;
          color:var(--ink-dim); text-align:center; cursor:pointer;
          background:
            radial-gradient(circle at 50% 16%,rgba(214,179,106,.08),transparent 34%),
            linear-gradient(180deg,#18120d,#080705 72%); background-clip:padding-box;
          box-shadow:inset 0 1px 0 rgba(255,214,150,.08), inset 0 -12px 20px rgba(0,0,0,.45);
          transition:all 140ms var(--ember-ease-mechanical); }
        .tool-tile::after { content:""; position:absolute; inset:4px; border:1px solid rgba(176,141,87,.18); pointer-events:none; }
        .tool-tile:hover { color:var(--ink); filter:brightness(1.12); }
        .tool-tile.on { color:var(--ink); transform:translateY(-2px);
          background:linear-gradient(180deg,#1A120D,#0D0906); background-clip:padding-box;
          filter:brightness(1.15) drop-shadow(0 0 14px rgba(255,77,50,.4)); }
        .tool-tile .tic { font-size:19px; line-height:1; display:flex; justify-content:center; }
        .tool-tile.on .tic { filter:drop-shadow(0 0 6px rgba(255,120,60,.85)); }

        .code-view { font-family:"SF Mono",ui-monospace,Menlo,monospace; font-size:11.5px; line-height:1.6;
          white-space:pre; overflow:auto; background:#0c0808; border:1px solid var(--line); border-radius:12px;
          padding:14px; color:var(--ink-dim); max-height:360px; }
        .fs-item { display:flex; align-items:center; gap:8px; padding:8px 10px; border-radius:8px; cursor:pointer;
          font-size:12px; transition:background .14s; }
        .fs-item:hover { background:rgba(255,90,60,.07); }

        .hbtn { flex:1; display:flex; align-items:center; justify-content:center; gap:10px;
          font-size:12px; font-weight:800; letter-spacing:.08em; padding:15px 20px; border-radius:14px;
          cursor:pointer; transition:all .18s; background:var(--panel-2); }
        .hbtn:hover { transform:translateY(-2px); filter:brightness(1.2); }

        .upzone { border:1.5px dashed var(--line-hot); border-radius:14px; padding:18px 16px; text-align:center;
          cursor:pointer; transition:all .2s; background:rgba(255,77,61,.03); }
        .upzone:hover { border-color:var(--ember-orange); background:rgba(255,120,60,.07); box-shadow:0 0 26px rgba(255,77,61,.15) inset; }

        .toggle-chip { display:inline-flex; align-items:center; gap:7px; border:1px solid var(--line); color:var(--ink-dim);
          border-radius:9999px; padding:7px 15px; font-size:11px; font-weight:700; cursor:pointer; transition:all .16s; background:transparent; }
        .toggle-chip:hover { border-color:var(--line-hot); color:var(--ink); }
        .toggle-chip.on { background:linear-gradient(90deg,var(--ember-red),#ff6a4d); color:#fff; border-color:transparent; box-shadow:0 2px 14px rgba(255,77,61,.35); }
        .vision-tag { font-size:8px; letter-spacing:.15em; padding:1.5px 6px; border-radius:4px;
          background:rgba(255,191,94,.15); color:var(--ember-amber); border:1px solid rgba(255,191,94,.45); }
        .toggle-chip.on .vision-tag { background:rgba(0,0,0,.25); color:#ffe1b0; border-color:rgba(255,225,176,.5); }

        .seg { font-size:11px; font-weight:700; padding:8px 18px; border-radius:10px; border:1px solid var(--line);
          color:var(--ink-dim); cursor:pointer; transition:all .16s; background:transparent; }
        .seg.on { background:linear-gradient(90deg,var(--ember-red),#ff6a4d); color:#fff; border-color:transparent; box-shadow:0 2px 14px rgba(255,77,61,.35); }
        .seg.sm { font-size:10px; padding:5px 12px; border-radius:8px; }

        .lockrow { display:flex; align-items:center; gap:9px; margin-top:10px; padding:10px 15px; border-radius:10px;
          border:1px dashed rgba(255,191,94,.45); background:rgba(255,191,94,.06); color:var(--ember-amber);
          font-weight:700; font-size:12.5px; }
        .locktag { margin-left:auto; font-size:8px; letter-spacing:.2em; padding:2px 7px; border-radius:4px;
          border:1px solid rgba(255,191,94,.45); }

        .fieldlabel { font-size:9.5px; font-weight:800; letter-spacing:.22em; color:var(--ink-faint); text-transform:uppercase; }

        @keyframes spin1 { to{transform:rotate(360deg);} }
        .spinner { width:12px; height:12px; border-radius:50%; border:2px solid rgba(255,255,255,.25);
          border-top-color:#fff; animation:spin1 .8s linear infinite; }
        .spinner.dark { border-color:rgba(255,120,60,.3); border-top-color:var(--ember-orange); }

        .spark { position:fixed; bottom:-12px; width:3px; height:3px; border-radius:50%;
          background:radial-gradient(circle, #ffcf8a 0%, #ff9e3d 45%, #ff4d3d 100%);
          box-shadow:0 0 6px rgba(255,158,61,.8); opacity:0; pointer-events:none;
          animation:sparkRise linear infinite; }
        @keyframes sparkRise {
          0%   { transform:translate(0,0) scale(1); opacity:0; }
          6%   { opacity:.9; }
          55%  { opacity:.45; }
          100% { transform:translate(var(--dx,18px),-108vh) scale(.35); opacity:0; }
        }

        /* ---------- steampunk pack: iron floor, tanks, skull, levers, shells ---------- */

        .iron-bg { position:fixed; inset:0; z-index:0; pointer-events:none; opacity:.55;
          background-image:url("${ASSETS}/textures/iron-tile.svg"); background-repeat:repeat; background-size:128px 128px; }

        .tank-wrap { position:fixed; top:50%; transform:translateY(-46%); z-index:11; pointer-events:none;
          display:none; height:clamp(330px,48vh,560px); filter:drop-shadow(0 14px 20px rgba(0,0,0,.75)); }
        .tank-wrap.left { left:0; }
        .tank-wrap.right { right:0; transform:translateY(-46%) scaleX(-1); }
        /* The tank artwork is painted cyan, which is the single loudest violation of
           BUILD-PROMPT §3 ("no blues, no purples for primary UI — warmth only"): lit from
           both edges it was the most saturated thing on screen. sepia strips the cyan
           outright, then saturate/hue-rotate bring it back up as banked-coal amber, so
           the glass still reads as lit fluid rather than going grey. Filtering rather
           than repainting keeps this one line to revert if the asset is ever redrawn. */
        .tank-wrap img {
          height:100%; width:auto; opacity:.96;
          filter:sepia(1) saturate(2.5) hue-rotate(-14deg) brightness(1.04) contrast(1.04);
        }
        .tank-energy { content:""; position:absolute; left:22%; right:22%; top:14%; bottom:12%;
          background:radial-gradient(ellipse at 50% 62%, rgba(255,150,58,.38), transparent 68%);
          mix-blend-mode:screen; animation:tankEnergy 4200ms ease-in-out infinite alternate; }
        .tank-wrap::after {
          content:""; position:absolute; left:29%; right:29%; top:19%; bottom:18%; border-radius:40%;
          opacity:.62; mix-blend-mode:screen;
          background-image:
            radial-gradient(circle at 22% 95%,rgba(255,231,186,.9) 0 2px,transparent 3px),
            radial-gradient(circle at 69% 82%,rgba(255,181,96,.8) 0 1.5px,transparent 2.5px),
            radial-gradient(circle at 46% 68%,rgba(255,238,205,.65) 0 1px,transparent 2px),
            radial-gradient(circle at 78% 52%,rgba(255,181,96,.7) 0 2px,transparent 3px);
          background-size:39px 74px,47px 92px,31px 63px,53px 106px;
          animation:tankBubbles 5.6s linear infinite;
        }
        @keyframes tankEnergy {
          from { transform:translateY(18%); opacity:.16; }
          to   { transform:translateY(-18%); opacity:.32; } }
        @keyframes tankBubbles {
          from { background-position:0 80px,8px 96px,3px 68px,12px 112px; }
          to { background-position:0 -80px,8px -96px,3px -68px,12px -112px; }
        }
        @media (min-width:1180px){ .tank-wrap { display:block; } }

        /* The brass skull arch was removed 2026-09-22 (Brady: "get rid of that and
           move the circular full version up and bigger"). The reactor is the crown now. */
        .core-host { overflow:hidden; }
        /* Lift the chamber's contents above the background gradients. z-index needs a
           position, but this must not clobber children that place themselves: give
           any such child .core-abs. (The :not() also keeps this rule's specificity
           where it has always been, above single-class rules like .notch.) */
        .core-host > :not(.core-abs) { position:relative; z-index:1; }

        .orb-shell { position:absolute; inset:0; height:100%; width:100%; pointer-events:none; opacity:.94; }

        .core-chamber {
          overflow:hidden; min-height:640px; gap:8px!important; padding:8px 16px 12px!important;
          justify-content:flex-start;
          background:
            radial-gradient(circle at 50% 48%,rgba(255,92,24,.08),transparent 42%),
            linear-gradient(180deg,#0b0a08,#070706)!important;
        }
        .core-chamber h2 { font-size:clamp(22px,1.55vw,28px); line-height:1.05; }
        .core-chamber .reveal.text-center .mt-3\\.5 { margin-top:8px!important; }
        .core-chamber .max-w-sm { max-width:100%; }
        .core-chamber .greet-row { margin-top:2px; max-width:100%; }
        .core-chamber .core-wrap { flex:none; }
        .core-chamber.has-thread .greet-row { margin-top:2px; }
        .reactor-stage {
          position:relative; width:250px; height:250px;
          margin:0 auto; cursor:pointer; isolation:isolate;
          filter:drop-shadow(0 16px 24px rgba(0,0,0,.72));
        }
        .reactor-bezel { position:absolute; inset:0; width:100%; height:100%; object-fit:contain; z-index:1; pointer-events:none; }
        .reactor-core-orb {
          position:absolute; left:31%; top:31%; width:38%; height:38%; z-index:2;
          display:flex; align-items:center; justify-content:center; border-radius:50%;
          box-shadow:0 0 26px rgba(255,77,25,.3);
        }
        .reactor-core-orb .gas-wrap { width:100%; height:100%; }
        .reactor-stage::before,.reactor-stage::after {
          content:""; position:absolute; border-radius:50%; pointer-events:none; z-index:3;
          background:repeating-conic-gradient(
            from 0deg,
            rgba(255,177,78,.84) 0deg 1.5deg,
            rgba(79,43,20,.22) 1.5deg 5.5deg
          );
          -webkit-mask:radial-gradient(circle,transparent 0 70%,#000 71% 79%,transparent 80%);
          mask:radial-gradient(circle,transparent 0 70%,#000 71% 79%,transparent 80%);
          filter:drop-shadow(0 0 5px rgba(255,104,37,.35));
        }
        .reactor-stage::before { inset:8%; animation:reactorSpin 18s linear infinite; opacity:.68; }
        .reactor-stage::after {
          inset:21%; animation:reactorSpin 11s linear infinite reverse; opacity:.52;
          background:repeating-conic-gradient(
            from 2deg,
            rgba(255,112,46,.9) 0deg 2deg,
            rgba(69,35,16,.16) 2deg 8deg
          );
          -webkit-mask:radial-gradient(circle,transparent 0 64%,#000 65% 76%,transparent 77%);
          mask:radial-gradient(circle,transparent 0 64%,#000 65% 76%,transparent 77%);
        }
        .is-thinking .reactor-stage::before { animation-duration:3.2s; opacity:1; }
        .is-thinking .reactor-stage::after { animation-duration:2.1s; opacity:.9; }
        @keyframes reactorSpin { to { transform:rotate(360deg); } }

        .odometer { display:flex; align-items:center; gap:clamp(1px,.3vw,4px); margin:2px 0 8px; }
        .odo-cell {
          min-width:0; flex:0 1 29px; padding:6px 2px; border:1px solid #76502a; border-radius:4px;
          color:#ffb15f; text-align:center; font-family:"SF Mono",ui-monospace,monospace;
          font-size:20px; line-height:1; text-shadow:0 0 8px rgba(255,92,25,.72);
          background:linear-gradient(180deg,#16100b 0 47%,#060504 49% 53%,#160f0a 55% 100%);
          box-shadow:inset 0 2px 5px #000,0 0 0 2px #21150c,0 5px 10px rgba(0,0,0,.5);
        }
        .odo-cell.punct { flex:0 0 14px; padding-inline:1px; border-color:transparent; background:none; box-shadow:none; }

        /* ---------- COMMAND DOCK — pinned brass bar ----------
           Rebuilt 2026-08-01 per Brady: the photoreal command-console asset is retired
           as the dock. Stretched to arbitrary bar sizes by object-fit:fill it read flat
           and distorted, and its painted nameplates forced absolutely-positioned labels
           that drifted off-center on phones. The bar is now built in CSS — iron plate,
           brass hairline, riveted top edge — so nothing is a stretched raster, labels
           center natively, and the bar stays pinned to the bottom of the screen. */
        .console-dock {
          position:fixed; left:0; right:0; bottom:0; z-index:30;
          padding:9px 10px calc(9px + env(safe-area-inset-bottom));
          background:linear-gradient(180deg,#191008 0%,#0e0a06 34%,#0a0705 100%);
          border-top:1px solid rgba(214,179,106,.5);
          box-shadow:0 -1px 0 #000, 0 -10px 26px rgba(0,0,0,.66);
        }
        /* rivet strip along the brass hairline */
        .console-dock::before {
          content:""; position:absolute; left:0; right:0; top:2px; height:5px; pointer-events:none;
          background:radial-gradient(circle at 8px 50%, #c2924e 0 1.2px, rgba(58,39,24,.9) 1.8px 2.6px, transparent 3px);
          background-size:64px 5px; background-repeat:repeat-x; opacity:.8;
        }
        .console-dock-grid {
          display:grid; grid-template-columns:repeat(6,minmax(0,1fr)); gap:6px;
          max-width:1180px; margin:0 auto;
        }
        /* ---------- MISSION CONTROL (iron/bronze) ---------- */
        .mc-grid { display:grid; grid-template-columns:1.15fr .85fr; gap:12px; min-height:0; min-width:0; width:100%; }
        @media (max-width:1020px){ .mc-grid { grid-template-columns:1fr; } }
        .mc-stack, .mc-grid .panel { min-width:0; width:100%; max-width:100%; }
        .mc-stack { display:flex; flex-direction:column; gap:12px; min-height:0; }
        .mc-save-note { grid-column:1/-1; padding:10px 12px; border:1px solid var(--ember-panel-line); border-radius:9px; background:var(--ember-panel); color:var(--ink-dim); font-size:12px; }
        .mc-save-note.problem { border-color:var(--brass); color:var(--candle); }
        .mc-save-note button { min-height:44px; }
        .mc-input { border:1px solid var(--line); background:#0f0d0b; color:var(--candle);
          min-width:0; max-width:100%; border-radius:7px; padding:5px 8px; font-size:12px; caret-color:var(--brass); }
        .mc-input:focus { outline:none; border-color:var(--brass); box-shadow:0 0 0 3px rgba(176,141,87,.14); }
        .mc-num { width:74px; text-align:right; font-variant-numeric:tabular-nums; }
        .mc-metric { display:flex; flex-direction:column; gap:2px; padding:8px 10px; border-radius:9px;
          border:1px solid var(--ember-panel-line); background:linear-gradient(180deg,#131110,#0c0b0a); }
        .mc-metric .k { font-size:8.5px; letter-spacing:.2em; text-transform:uppercase; color:var(--ink-faint); }
        .mc-metric .v { font-size:19px; font-weight:800; color:var(--candle); font-variant-numeric:tabular-nums; letter-spacing:.02em; }
        .mc-metric .v.warn { color:var(--ember-red); }
        .mc-metric .v.ok { color:#54e08a; }
        /* Zapier task meter bar */
        .mc-meter { height:12px; border-radius:7px; overflow:hidden; border:1px solid var(--ember-brass-dark);
          background:repeating-linear-gradient(45deg,#0e0d0b,#0e0d0b 6px,#121110 6px,#121110 12px); position:relative; }
        .mc-meter-fill { height:100%; transition:width .4s var(--ember-ease-sweep);
          background:linear-gradient(90deg,var(--brass),var(--ember-amber)); }
        .mc-meter-fill.warn { background:linear-gradient(90deg,var(--copper),var(--ember-red)); }
        .mc-meter-mark { position:absolute; top:-3px; bottom:-3px; width:2px; background:var(--candle); opacity:.55; }
        /* project fuse row */
        .mc-fuse-wrap { position:relative; height:14px; border-radius:8px;
          background:linear-gradient(180deg,#0c0b0a,#100e0c); border:1px solid var(--ember-panel-line); overflow:hidden; }
        .mc-fuse-burnt { position:absolute; left:0; top:0; bottom:0;
          background:repeating-linear-gradient(90deg,#241a12,#241a12 3px,#1c140d 3px,#1c140d 6px); opacity:.9; }
        .mc-fuse-live { position:absolute; top:0; bottom:0;
          background:linear-gradient(90deg,rgba(176,141,87,.25),var(--brass) 60%,var(--ember-amber)); }
        .mc-fuse-spark { position:absolute; top:50%; width:9px; height:9px; margin-top:-4.5px; margin-left:-4.5px;
          border-radius:50%; background:radial-gradient(circle,#fff,var(--ember-orange) 45%,transparent 70%);
          box-shadow:0 0 9px 2px rgba(255,120,60,.75); animation:mcSpark 1.5s ease-in-out infinite; }
        @keyframes mcSpark { 0%,100%{ transform:scale(1); opacity:.9; } 50%{ transform:scale(1.35); opacity:1; } }
        .mc-row { min-width:0; max-width:100%; border:1px solid var(--ember-panel-line); border-radius:11px; padding:10px 12px;
          background:linear-gradient(180deg,var(--ember-panel-alt),var(--ember-panel)); }
        .mc-row.blocked { border-color:rgba(217,60,43,.5); }
        .mc-row.frozen { opacity:.72; }
        .mc-row.kill { border-color:var(--ember-red); box-shadow:0 0 0 1px rgba(255,77,50,.25), 0 0 18px rgba(255,50,30,.12); }
        .mc-status { font-size:8.5px; font-weight:800; letter-spacing:.16em; text-transform:uppercase;
          padding:2px 8px; border-radius:20px; border:1px solid; cursor:pointer; background:transparent; }
        .mc-st-active { color:#54e08a; border-color:rgba(84,224,138,.5); }
        .mc-st-blocked { color:var(--ember-red); border-color:rgba(217,60,43,.55); }
        .mc-st-parked { color:var(--ember-amber); border-color:rgba(255,177,59,.5); }
        .mc-st-frozen { color:var(--gunmetal); border-color:rgba(120,120,132,.6); }
        .mc-tag-rev { color:#54e08a; border-color:rgba(84,224,138,.5); }
        .mc-tag-norev { color:var(--ink-faint); border-color:var(--line); }
        .mc-chip { font-size:8.5px; font-weight:700; letter-spacing:.12em; text-transform:uppercase;
          padding:2px 8px; border-radius:20px; border:1px solid var(--line); color:var(--ink-dim); }
        .mc-check { display:flex; align-items:center; gap:8px; padding:3px 0; font-size:12px; color:var(--ink-dim); }
        .mc-check input { accent-color:var(--brass); width:14px; height:14px; }
        .mc-check.done span { text-decoration:line-through; opacity:.55; }
        .mc-mini { font-size:9px; letter-spacing:.05em; color:var(--brass); background:transparent; border:1px solid var(--ember-brass-dark);
          border-radius:6px; padding:3px 8px; cursor:pointer; }
        .mc-mini:hover { color:var(--candle); border-color:var(--brass); }
        .mc-resume { color:var(--ember-amber); border-color:rgba(255,158,61,.5); background:rgba(255,158,61,.10); white-space:nowrap; }
        .mc-resume:hover:not(:disabled) { background:rgba(255,158,61,.20); border-color:rgba(255,158,61,.85); }
        .mc-resume:disabled { opacity:.35; cursor:default; }
        .mc-linkchip { display:inline-flex; align-items:center; gap:4px; max-width:100%; padding:2px 5px; border-radius:6px;
          border:1px solid var(--ember-panel-line); background:#0e0c0b; font-size:10px; }
        .mc-linkchip a { max-width:100%; overflow:hidden; text-overflow:ellipsis; color:var(--ember-amber); text-decoration:underline; text-underline-offset:2px; white-space:nowrap; }
        .mc-linkchip a:hover { color:var(--candle); }
        .mc-linkin { width:74px; font-size:9px; padding:1px 4px; }
        .mc-linkurl { width:150px; }
        .mc-x { color:var(--ink-faint); background:transparent; border:none; cursor:pointer; font-size:14px; line-height:1; padding:0 4px; }
        .mc-x:hover { color:var(--ember-red); }
        .mc-toggle-target { display:inline-flex; align-items:center; justify-content:center; flex:none; cursor:pointer; }
        .caption-schedule { display:flex; flex-wrap:wrap; gap:16px; }
        .caption-lake { flex:1 1 180px; min-width:0; }
        .caption-posting { flex:1 1 260px; min-width:0; }
        .caption-post-times { display:flex; flex-wrap:wrap; gap:8px; }
        .caption-post-times .seg { white-space:nowrap; }

        @media (max-width:760px), (pointer:coarse) {
          .mc-grid, .mc-stack, .mc-grid .panel, .mc-row { min-width:0; width:100%; max-width:100%; }
          .mc-grid .grid-cols-4 { grid-template-columns:repeat(2,minmax(0,1fr)); }
          .mc-project-head, .mc-project-meta, .mc-next-row, .mc-links { min-width:0; width:100%; }
          .mc-project-head { align-items:stretch; flex-wrap:wrap; }
          .mc-project-head > .mc-input { flex:1 1 100%; width:100%; }
          .mc-project-head .mc-status { flex:1 1 auto; }
          .mc-project-meta .mc-mini { margin-left:0; }
          .mc-next-row { align-items:stretch; flex-wrap:wrap; }
          .mc-next-row > .fieldlabel { flex:0 0 100%; }
          .mc-next-row > .mc-input { flex:1 1 100%; width:100%; }
          .mc-links { align-items:stretch; }
          .mc-linkchip { flex:1 1 100%; flex-wrap:wrap; width:100%; }
          .mc-linkchip > a, .mc-linkchip > span { flex:1 1 100%; }
          .mc-linkin { flex:1 1 90px; width:auto; }
          .mc-linkurl { flex-basis:150px; width:auto; }
          .mc-input, .mc-status, .mc-mini { min-height:44px; }
          .mc-input { font-size:16px; }
          .mc-num { min-width:64px; }
          .mc-check > .mc-toggle-target { width:44px; height:44px; }
          .mc-linkchip > a { display:flex; align-items:center; min-height:44px; }
          .mc-x { display:inline-flex; align-items:center; justify-content:center; min-width:44px; min-height:44px; }
          .caption-schedule { flex-direction:column; }
          .caption-lake, .caption-posting { flex:initial; width:100%; }
          .caption-schedule input { font-size:16px; min-height:44px; max-width:100%; }
          .caption-post-times .seg { min-height:44px; }
        }

        .dock-control {
          display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px;
          min-width:0; min-height:54px; padding:6px 2px; cursor:pointer;
          border:1px solid rgba(176,141,87,.35); border-radius:10px;
          background:linear-gradient(180deg,#221609 0%,#140e08 46%,#0d0906 100%);
          box-shadow:inset 0 1px 0 rgba(255,214,150,.14), inset 0 -2px 5px rgba(0,0,0,.65), 0 2px 6px rgba(0,0,0,.5);
          color:var(--ember-text-soft);
          transition:filter 150ms var(--ember-ease-mechanical),transform 150ms var(--ember-ease-mechanical),border-color 150ms;
        }
        .dock-control:hover { filter:brightness(1.16); border-color:rgba(214,179,106,.6); transform:translateY(-1px); }
        .dock-control:active { transform:translateY(1px); box-shadow:inset 0 2px 6px rgba(0,0,0,.75); }
        .dock-control:disabled { cursor:wait; opacity:.6; transform:none; }
        .dock-control.active {
          color:#fff1dc; border-color:rgba(255,122,69,.75);
          background:linear-gradient(180deg,#2d1509 0%,#1b0e07 50%,#120a05 100%);
          box-shadow:inset 0 1px 0 rgba(255,177,120,.25), inset 0 -2px 6px rgba(0,0,0,.6), 0 0 16px rgba(255,77,50,.34);
        }
        /* Brass instrument tiles — back per Brady 2026-08-15, done right this time.
           Each button shows ITS OWN slice of command-console@2x.webp at a LOCKED
           aspect ratio (no object-fit:fill anywhere), cropped to the mechanism
           area ABOVE the painted nameplates — so the HTML label underneath never
           fights painted text and centers natively at every width. The 2026-08-01
           failures were stretch distortion and label drift; both are structurally
           impossible in this form. Panels occupy x=100..1500 of the 1600px strip. */
        .dock-art { position:relative; width:min(64px,86%); aspect-ratio:233/200; overflow:hidden;
          border-radius:7px; background:#0d0906;
          box-shadow:inset 0 0 0 1px rgba(214,179,106,.28), inset 0 -6px 10px rgba(0,0,0,.45); }
        .dock-art img { position:absolute; top:0; width:685.7%; max-width:none; height:auto;
          left:calc(var(--panel-x) * -1); pointer-events:none; }
        .dock-control.active .dock-art { box-shadow:inset 0 0 0 1px rgba(255,122,69,.55), 0 0 12px rgba(255,77,50,.35); }
        .dock-control.active .dock-art img { filter:brightness(1.2) saturate(1.08); }
        .dock-label {
          display:block; width:100%; text-align:center;
          font-family:var(--ember-font-display);
          font-size:clamp(8px,1.9vw,10.5px); font-weight:700; letter-spacing:.06em; text-transform:uppercase;
          line-height:1.15; text-shadow:0 1px 1px #000; overflow:hidden;
        }
        .dock-control.active .dock-label { text-shadow:0 1px 1px #000, 0 0 8px rgba(255,145,73,.5); }
        /* active lamp — a lit rivet centered under the label */
        .dock-lamp { width:5px; height:5px; border-radius:50%; margin-top:1px; flex:0 0 auto;
          background:#3a2718; box-shadow:inset 0 1px 1px rgba(0,0,0,.8); }
        .dock-control.active .dock-lamp { background:var(--ember-active); box-shadow:0 0 8px var(--ember-active); }

        /* ---------- DOCK MECHANISM MOTION ----------
           Restored 2026-09-21. The 2026-08-01 rebuild swapped the whole bar for a
           CSS one and the cinematic motion layer went with it; the 2026-08-15 tiles
           brought the painted mechanisms back but not their movement. Three of them
           move again here — the linkage lever, the wheel, the reactor core — under
           one rule that is not stylistic:

               NOTHING DRAWS A SECOND OUTLINE OF ANYTHING.

           The first attempt at dock motion had to be benched because synthesised
           line-art mechanisms sat on top of the photoreal ones and double-drew them.
           So none of the moving parts here is drawn. Each is a MASKED COPY OF THE
           SAME PAINTED PIXELS, transformed in place: the mask element never moves,
           the copy inside it does, and inside the mask that copy is opaque — so it
           covers the still artwork rather than adding to it. There is no frame in
           which two versions of a mechanism are on screen at once.

           Geometry is expressed as a percentage of .dock-art, whose box IS the
           233.333 x 200 source-pixel crop and which scales that crop uniformly.
           Every region therefore stays locked to its own brass at any tile width,
           on any screen, with nothing measured in JS. */
        .dock-mech { position:absolute; inset:0; pointer-events:none; }
        .dock-mech-rotor { position:absolute; inset:0; }

        /* LEVER — Caption Studio, the strip's second panel: the connecting rod that
           runs from the crank boss down to the suspended brass vessel. Pressing the
           button throws it and lets it settle.
           The pivot is the boss centre, panel-local (122.75, 134) — located by ring
           symmetry and confirmed against the rod's fitted centreline to within half
           a source pixel. An off-centre pivot is what makes a swing look like a
           slide, so it is measured, not estimated.
           The mask is the rod's SWEPT ENVELOPE across the whole throw, feathered, so
           its edge always falls on bare backplate — the rod is never sliced by the mask,
           and the still rod is never left showing beside the moving one.

           WHAT SETS THE TRAVEL is the hanger assembly above the vessel, and it is not
           what it looks like. The hanger is INSIDE the mask, so it rises with the
           vessel rather than standing still; push too far and its brass climbs past the
           mask's top edge and is simply erased, shearing the assembly in half. The
           envelope's top is therefore raised to y=114 across x=174..207 — the dark gap
           that runs between the hanger's upper eye and the vessel below it (measured:
           that band peaks at luminance 40-97, while y<=113 and y>=126 are brass at
           121-202). The shear line now falls in bare plate, and the eye above it stays
           put, which is what a bolted hanger should do.
           Travel stops at 8deg — the mask's true ceiling, where the dimmest hanger
           pixel still sits at 57% opacity and none is erased. Erasure starts near
           10deg and is total by 12deg, so there is no more angle to take. The throw
           is short by nature, so it is made FAST instead: 420ms with an overshoot,
           because at this size the eye catches a snap it would miss in a drift. The gears, the small gear and the bottom rail are nowhere near at
           any of these angles. The boss itself is deliberately left out of the moving
           layer, because its upper-left overlaps the big gear's teeth and any mask
           holding it would drag a tooth with it. */
        .dock-mech-lever {
          -webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 233.3333 200'%3E%3Cfilter id='s'%3E%3CfeGaussianBlur stdDeviation='2.4'/%3E%3C/filter%3E%3Cpolygon points='129.5,146.4 133.5,124.8 172.0,121.9 174.0,114.0 207.0,114.0 213.8,152.5 213.5,154.1 213.1,155.6 212.7,157.2 212.3,158.8 211.9,160.3 211.4,161.9 210.9,163.4 210.4,165.0 209.8,166.5 209.2,168.0 208.6,169.5 208.0,171.0 178.0,171.0' fill='white' filter='url(%23s)'/%3E%3C/svg%3E"); mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 233.3333 200'%3E%3Cfilter id='s'%3E%3CfeGaussianBlur stdDeviation='2.4'/%3E%3C/filter%3E%3Cpolygon points='129.5,146.4 133.5,124.8 172.0,121.9 174.0,114.0 207.0,114.0 213.8,152.5 213.5,154.1 213.1,155.6 212.7,157.2 212.3,158.8 211.9,160.3 211.4,161.9 210.9,163.4 210.4,165.0 209.8,166.5 209.2,168.0 208.6,169.5 208.0,171.0 178.0,171.0' fill='white' filter='url(%23s)'/%3E%3C/svg%3E");
          -webkit-mask-size:100% 100%; mask-size:100% 100%;
          -webkit-mask-repeat:no-repeat; mask-repeat:no-repeat;
        }
        .dock-mech-lever .dock-mech-rotor {
          transform-origin:52.607% 67%;
          /* Idle: one throw every 9s, unprompted — motion-spec's "intermittent
             mechanical cycles". The button's own click also changes the view, so an
             on-press-only throw is a throw nobody is looking at. */
          animation:dockLeverIdle 9s cubic-bezier(.16,1.1,.3,1) infinite;
          will-change:transform;
        }
        .dock-mech-lever .dock-mech-rotor.run {
          animation:dockLeverPull 420ms cubic-bezier(.16,1.1,.3,1);
        }
        @keyframes dockLeverIdle {
          0%, 100% { transform:rotate(0deg); }
          2.2%     { transform:rotate(-8deg); }
          3.6%     { transform:rotate(-8deg); }
          5.2%     { transform:rotate(0deg); }
        }
        @keyframes dockLeverPull {
          0%   { transform:rotate(0deg); }
          18%  { transform:rotate(-8deg); }
          30%  { transform:rotate(-8deg); }
          100% { transform:rotate(0deg); }
        }

        /* GEAR — the same Caption Studio tile: the sixteen-tooth brass gear. It turns,
           slowly and forever, and it is the real gear in the artwork rather than
           something wheel-shaped standing in for one.
           Centre panel-local (85.47, 88), clip r=45. The radius is the whole trick,
           and the usable window is TWO pixels wide, not eight. Measured brightness on
           the boundary ring itself (1440 angular samples): r=43 is 12.5% bright brass
           and r=44 is 3.3% — those are the gear's own tooth tips, so clipping there
           shaves the mechanism. r=46 is 2.6% (max 177) and r=47 is 5.8% (max 172) —
           that is the lever's polished ball joint, whose inner edge sits at r=46, and
           a clip through it makes one bright blob orbit the gear once per turn.
           r=45 is the only ring that is inside neither: 0.0% above luminance 110,
           max 83. For scale, the r=56 radius that visibly swallows the panel's frame
           bar and sweeps it round as a diagonal measures 5.4% — indistinguishable
           from r=47.
           A circular mask is what keeps the rotation seamless: the boundary is
           rotation-invariant, so no angle of the turn can reveal an edge, and
           centring it on the measured hub is what stops it wobbling.
           SPEED, corrected 2026-09-22 after Brady looked at it: motion-spec's
           14s idle was written for a large studio gear, and at this tile the disc is
           24 CSS px across — one revolution every 14s is about five pixels of rim
           travel per second, which reads as a still image. 4.5s is the slowest rate
           that still reads as machinery running rather than a photograph. */
        .dock-mech-gear {
          -webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 233.3333 200'%3E%3Cfilter id='g'%3E%3CfeGaussianBlur stdDeviation='1.5'/%3E%3C/filter%3E%3Ccircle cx='85.47' cy='88.0' r='45' fill='white' filter='url(%23g)'/%3E%3C/svg%3E"); mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 233.3333 200'%3E%3Cfilter id='g'%3E%3CfeGaussianBlur stdDeviation='1.5'/%3E%3C/filter%3E%3Ccircle cx='85.47' cy='88.0' r='45' fill='white' filter='url(%23g)'/%3E%3C/svg%3E");
          -webkit-mask-size:100% 100%; mask-size:100% 100%;
          -webkit-mask-repeat:no-repeat; mask-repeat:no-repeat;
        }
        .dock-mech-gear .dock-mech-rotor {
          transform-origin:36.63% 44.0%;
          animation:dockGearSpin 4.5s linear infinite;
          will-change:transform;
        }
        @keyframes dockGearSpin { to { transform:rotate(360deg); } }

        /* REACTOR — the third quick action, the strip's third panel: the glowing
           porthole. An idle amber breath over the painted core, centred on the
           glow's own luminance-weighted centroid, panel-local (121.24, 122.72), and
           stopping at r=52 where the glow has fallen back to plate level — eight
           pixels short of the bezel's inner edge, so it can never bloom onto brass.
           mix-blend-mode:screen means this layer can only ADD light. It cannot
           occlude the artwork, cannot darken it, and cannot put an edge anywhere —
           which is the whole reason a glow is safe where a drawn ring would not be.
           Every gradient stop is SAMPLED from the asset's own core — #fefde9, #f98719,
           #fa7716, #e64a06, #a72902, a candle-white centre falling through ember
           orange into oxblood. No new hue is introduced, so warmth-only
           (BUILD-PROMPT S3) holds by construction, not by inspection.
           4200ms matches the ambient cadence motion-spec.json already uses for
           tank-energy, so the dock breathes at the same rate as the rest of the room. */
        .dock-reactor {
          position:absolute; pointer-events:none; mix-blend-mode:screen;
          left:29.6743%; top:35.36%; width:44.5714%; height:52.0%;
          border-radius:50%;
          background:radial-gradient(circle at 50% 50%,
            rgba(255,214,150,.44) 0 6%,
            rgba(255,140,40,.42) 18%,
            rgba(242,98,22,.30) 36%,
            rgba(204,58,8,.17) 56%,
            rgba(150,36,2,.06) 76%,
            transparent 92%);
          opacity:.70;
          animation:dockReactorPulse 4200ms ease-in-out infinite alternate;
          will-change:opacity, transform;
        }
        @keyframes dockReactorPulse {
          from { opacity:.16; transform:scale(.92); }
          to   { opacity:1;   transform:scale(1.08); }
        }

        /* Reduced motion: the movement stops, the light stays. The global rule near
           the end of this sheet already kills every animation, which parks each rotor
           at 0deg and the reactor at its resting opacity — so the resting frame is
           deliberately the LIT one, not a hidden one. These two lines restate that
           locally so a future edit to the base opacity cannot silently leave
           reduced-motion users with a dark core. */
        @media (prefers-reduced-motion:reduce) {
          .dock-mech .dock-mech-rotor { transform:none !important; }
          .dock-reactor { opacity:.70 !important; transform:none !important; }
        }

        /* WHEEL — FareHarbor (2026-10-15), the old Brief My Day tile's ship's wheel.
           Same masked-copy technique as the gear: the painted wheel itself turns.
           Brady's spec: spin fast, slow down, come home, rest five seconds, repeat.
           Three whole turns (1080deg) with a long ease-out land EXACTLY on the start
           pose, so nothing ever snaps back; then it holds still for 5s of the 8.6s.
           Geometry measured on the asset, not estimated: centre panel-local
           (104.19, 108.37) by a least-squares fit to the rim's outer edge (168 edge
           points), rim outer radius 68.1. This wheel is not as clean a case as the
           gear: its rim touches fixed brackets, handle stubs and a ring of bolt
           heads, so NO circle is bare plate all the way round. Boundary-ring scan,
           1440 samples per ring: r=70 3.75% bright, r=70.5 2.29%, r=72 1.88%,
           r=74 0.69%, r=74.5 0.49%, r=77 1.32%.
           The clip is r=70.5, NOT the lowest-scoring r=74.5, and that is the lesson
           this wheel adds to CLAUDE.md's: a quiet boundary is still not enough. At
           r=74.5 the disc carries a ring of plate whose shadow is lit from the upper
           left; turned, that shading made the disc's edge visible mid-spin as a
           dark crescent. At r=70.5 the disc holds only the wheel — rim, spokes, hub
           — and almost no plate, so nothing in it betrays the turn. Its bright
           boundary samples are the four places the rim meets its mounts, which then
           read as what they are: a wheel turning between fixed brackets.
           Verified on frames: outside the mask plus its feather (r=72.9) two
           mid-spin frames differ in 0 of 80517 pixels; the 3.6s and 6.0s rest frames
           are identical to frame 0 in every pixel. */
        .dock-mech-wheel {
          -webkit-mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 233.3333 200'%3E%3Cfilter id='w'%3E%3CfeGaussianBlur stdDeviation='0.8'/%3E%3C/filter%3E%3Ccircle cx='104.19' cy='108.37' r='70.5' fill='%23fff' filter='url(%23w)'/%3E%3C/svg%3E");
          mask-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 233.3333 200'%3E%3Cfilter id='w'%3E%3CfeGaussianBlur stdDeviation='0.8'/%3E%3C/filter%3E%3Ccircle cx='104.19' cy='108.37' r='70.5' fill='%23fff' filter='url(%23w)'/%3E%3C/svg%3E");
          -webkit-mask-size:100% 100%; mask-size:100% 100%;
          -webkit-mask-repeat:no-repeat; mask-repeat:no-repeat;
        }
        .dock-mech-wheel .dock-mech-rotor {
          transform-origin:44.653% 54.185%;
          animation:dockWheelCycle 8.6s infinite;
          will-change:transform;
        }
        @keyframes dockWheelCycle {
          0%      { transform:rotate(0deg); animation-timing-function:cubic-bezier(.08,.62,.2,1); }
          41.86%  { transform:rotate(1080deg); }
          100%    { transform:rotate(1080deg); }
        }

        /* FURNACE — Knowledge Graph (2026-10-15), the old What'd I Miss reactor tile.
           Same screen-blended light as the reactor breath (it can only ADD light,
           never outline anything), slowed into a heat swell with a second, smaller
           flicker riding on it. The flicker changes about twice a second and only by
           a few percent — fire, not a strobe; well clear of the 3-flashes-a-second
           photosensitivity line. Reduced motion leaves it steadily lit. */
        .dock-furnace { animation:dockFurnaceSwell 5600ms ease-in-out infinite alternate; }
        .dock-furnace::after { content:""; position:absolute; inset:-6%; border-radius:50%;
          background:radial-gradient(circle at 50% 56%, rgba(255,170,90,.38), rgba(230,74,6,.18) 45%, transparent 70%);
          animation:dockFurnaceFlicker 3700ms linear infinite; }
        @keyframes dockFurnaceSwell {
          from { opacity:.28; transform:scale(.94); }
          to   { opacity:1;   transform:scale(1.06); }
        }
        @keyframes dockFurnaceFlicker {
          0% { opacity:.55; } 14% { opacity:.8; } 23% { opacity:.62; } 37% { opacity:.9; } 49% { opacity:.66; }
          63% { opacity:.84; } 76% { opacity:.58; } 88% { opacity:.78; } 100% { opacity:.55; }
        }

        /* GOOGLE DRIVE plate — see DrivePlate. Opaque, round, set into the gauge's own
           bezel; a slow sheen crosses it (screen blend: light only). */
        .dock-drive { position:absolute; left:26.396%; top:29.74%; width:43.286%; height:50.5%;
          border-radius:50%; overflow:hidden; pointer-events:none;
          box-shadow:inset 0 1px 2px rgba(0,0,0,.7); }
        .dock-drive svg { display:block; width:100%; height:100%; }
        .dock-drive-sheen { position:absolute; inset:0; mix-blend-mode:screen;
          background:linear-gradient(115deg, transparent 35%, rgba(255,214,150,.30) 50%, transparent 65%);
          background-size:300% 100%; animation:dockDriveSheen 7s ease-in-out infinite; }
        @keyframes dockDriveSheen { 0%, 55% { background-position:120% 0; } 100% { background-position:-120% 0; } }

        a.dock-control { text-decoration:none; }
        /* Phones: the longer 2026-10-15 names (KNOWLEDGE GRAPH, FAREHARBOR) must fit a
           ~58px tile without clipping a letter. */
        @media (max-width:440px){ .dock-label { font-size:7.6px; letter-spacing:.01em; } }
        @media (max-width:380px){ .dock-label { font-size:7.2px; letter-spacing:0; margin:0 -2px; width:calc(100% + 4px); } }

        /* Inbox heading link — runs the existing triage prompt into chat. */
        .panel-link { background:none; border:none; padding:0; cursor:pointer;
          font-family:var(--ember-font-display); font-size:10.5px; font-weight:700; letter-spacing:.08em;
          color:var(--ember-brass-bright); text-decoration:underline; text-decoration-color:rgba(214,179,106,.4);
          text-underline-offset:3px; white-space:nowrap; }
        .panel-link:hover:not(:disabled) { color:#ffd08a; text-decoration-color:currentColor; }
        .panel-link:disabled { opacity:.5; cursor:default; }
        @media (pointer:coarse) { .panel-link { min-height:44px; padding:0 4px; } }

        /* KNOWLEDGE GRAPH overlay. */
        .kg-overlay { position:fixed; inset:0; z-index:80; background:rgba(0,0,0,.5);
          display:flex; align-items:center; justify-content:center; padding:clamp(10px,3vw,40px); }
        .kg-sheet { position:relative; display:flex; flex-direction:column; width:min(1500px,100%); height:min(940px,100%);
          border:2px solid #6b4a26; border-radius:16px; overflow:hidden;
          background:linear-gradient(180deg,#120d08,#070605);
          box-shadow:inset 0 0 0 1px rgba(214,179,106,.25), 0 24px 60px rgba(0,0,0,.75), 0 0 30px rgba(255,105,38,.12); }
        .kg-head { display:flex; align-items:center; gap:14px; padding:10px 12px 10px 18px; flex:none;
          border-bottom:1px solid var(--ember-panel-line); }
        .kg-title { font-size:13px; font-weight:700; letter-spacing:.2em; text-transform:uppercase; color:var(--ember-text-soft); }
        .kg-close { margin-left:auto; width:44px; height:44px; flex:none; border-radius:10px; cursor:pointer;
          border:1px solid #8a6230; color:#ffe1b0; font-size:18px; line-height:1;
          background:linear-gradient(180deg,#3a2716,#140d07); box-shadow:inset 0 1px 0 rgba(255,214,150,.25); }
        .kg-close:hover { filter:brightness(1.2); border-color:var(--ember-brass-bright); }
        .kg-body { position:relative; flex:1; min-height:0; }
        .kg-works { height:100%; overflow:auto; padding:10px; }
        /* SIGNAL LOG overlay: the same sheet, holding the same-origin page in a frame. */
        .sl-frame { display:block; width:100%; height:100%; border:0; background:#0b0806; }
        .sl-full { margin-left:auto; display:inline-flex; align-items:center; min-height:36px; text-decoration:none; white-space:nowrap; }
        .sl-overlay .kg-close { margin-left:0; }
        button.tool-link { font-family:inherit; text-align:left; cursor:pointer; appearance:none; -webkit-appearance:none; color:inherit; }
        .kg-works .eco-rail { margin:0; }
        .kg-works .reveal { opacity:1; animation:none; }
        @media (max-width:760px) {
          .kg-overlay { padding:6px; }
          .kg-head { gap:8px; padding:6px 6px 6px 12px; flex-wrap:wrap; }
          .kg-title { font-size:11px; letter-spacing:.12em; }
        }

        .ember-row { padding-top:8px!important; padding-bottom:8px!important; }
        .ember-row .row-title { font-size:13.5px; line-height:1.25; overflow-wrap:anywhere; }
        .ember-row .row-note { margin-top:3px; font-size:11.5px; line-height:1.4; color:var(--ink-dim); overflow-wrap:anywhere; }
        .row-open { display:inline-flex; align-items:center; min-height:24px; padding:3px 8px; border-radius:8px; border:1px solid var(--line);
          font-size:10.5px; font-weight:700; color:var(--brass); text-decoration:none; white-space:nowrap; }
        .row-open:hover { border-color:var(--line-hot); color:var(--ink); }
        @media (pointer:coarse) { .row-open { min-height:44px; padding:0 12px; } }
        .panel h3 { font-size:12px!important; color:var(--ember-text-soft)!important; }

        /* pipe-junction ornaments — outer frame corners only, never behind text */
        .pipe-junction { position:absolute; top:-8px; width:46px; height:46px; opacity:.55; pointer-events:none; z-index:0; display:none; }
        .pipe-junction.pj-l { left:-12px; }
        .pipe-junction.pj-r { right:-12px; transform:scaleX(-1); }
        @media (min-width:980px){ .pipe-junction { display:block; } }

        /* PUSH-PLATES — WHAT'D I MISS / BRIEF MY DAY either side of the reactor
           (Brady, 2026-10-15; they replaced the Draft Reply / Task Draft levers).
           Machined brass, engraved caps, an ember lamp that glows while its prompt
           runs. They sit in the reactor's row, so they can never cover it. */
        .core-row { display:flex; align-items:center; justify-content:center; gap:clamp(10px,2.2vw,34px); width:100%; }
        .prompt-plate {
          flex:none; position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:7px;
          width:clamp(74px,6.4vw,98px); min-height:clamp(78px,7vw,98px); padding:10px 6px 9px;
          border:2px solid #6b4a26; border-radius:3px 12px 3px 12px; cursor:pointer; isolation:isolate;
          background:
            radial-gradient(circle at 9px 9px,#c2924e 0 1.4px,#3a2718 2.2px 3.6px,transparent 4px),
            radial-gradient(circle at calc(100% - 9px) 9px,#c2924e 0 1.4px,#3a2718 2.2px 3.6px,transparent 4px),
            radial-gradient(circle at 9px calc(100% - 9px),#c2924e 0 1.4px,#3a2718 2.2px 3.6px,transparent 4px),
            radial-gradient(circle at calc(100% - 9px) calc(100% - 9px),#c2924e 0 1.4px,#3a2718 2.2px 3.6px,transparent 4px),
            linear-gradient(180deg,#3a2716 0%,#1c130b 46%,#0d0905 100%);
          box-shadow:inset 0 1px 0 rgba(255,214,150,.28), inset 0 0 0 1px rgba(214,179,106,.22),
            inset 0 -10px 16px rgba(0,0,0,.5), 0 8px 18px rgba(0,0,0,.6), 0 0 14px rgba(255,105,38,.08);
          transition:transform 140ms var(--ember-ease-mechanical), filter 180ms, box-shadow 180ms;
        }
        /* An etched serial and a moving reflection make these feel like bespoke
           instruments. Only light moves; no copied mechanism or shifting target. */
        .prompt-plate::before {
          content:""; position:absolute; inset:0; border-radius:inherit; pointer-events:none; z-index:-1;
          background:radial-gradient(ellipse at var(--plate-x,50%) var(--plate-y,24%),
            rgba(255,200,112,.52), rgba(196,108,37,.12) 48%, transparent 76%);
          mix-blend-mode:screen; opacity:.22; transition:opacity 220ms var(--ember-ease-mechanical);
        }
        .prompt-plate::after {
          content:""; position:absolute; left:22%; right:22%; bottom:5px; height:1px; pointer-events:none;
          background:#ffbd6b; box-shadow:0 0 7px rgba(255,122,69,.7);
          opacity:.35; transform:scaleX(.28);
          transition:transform 260ms var(--ember-ease-mechanical), opacity 180ms;
        }
        .plate-index { position:absolute; top:5px; left:0; right:0; font-family:ui-monospace,monospace;
          font-size:7px; line-height:1; letter-spacing:.16em; color:#c6a271; pointer-events:none; }
        .prompt-plate:focus-visible::before, .prompt-plate.running::before { opacity:.85; }
        .prompt-plate:focus-visible::after, .prompt-plate.running::after { opacity:1; transform:scaleX(1); }
        @media (hover:hover) and (pointer:fine) {
          .prompt-plate:hover:not(:disabled)::before { opacity:1; }
          .prompt-plate:hover:not(:disabled)::after { opacity:1; transform:scaleX(1); }
        }
        .prompt-plate:hover:not(:disabled) { filter:brightness(1.16); box-shadow:inset 0 1px 0 rgba(255,214,150,.32),
            inset 0 0 0 1px rgba(214,179,106,.4), inset 0 -10px 16px rgba(0,0,0,.5), 0 8px 18px rgba(0,0,0,.6), 0 0 18px rgba(255,105,38,.22); }
        .prompt-plate:active:not(:disabled) { transform:translateY(2px); box-shadow:inset 0 3px 8px rgba(0,0,0,.7), inset 0 0 0 1px rgba(214,179,106,.3); }
        .prompt-plate:focus-visible { outline:2px solid var(--ember-brass-bright); outline-offset:3px; }
        .prompt-plate:disabled { cursor:default; opacity:.62; }
        .prompt-plate.running { opacity:1; }
        .plate-lamp { width:9px; height:9px; border-radius:50%;
          background:radial-gradient(circle at 35% 35%,#ffb27a,#c3381c 60%,#5a1408);
          box-shadow:0 0 6px rgba(255,77,50,.55), inset 0 -1px 2px rgba(0,0,0,.5); }
        .prompt-plate.running .plate-lamp { animation:plateLamp 900ms ease-in-out infinite; }
        @keyframes plateLamp { 0%,100% { box-shadow:0 0 5px rgba(255,77,50,.5); filter:brightness(.9); } 50% { box-shadow:0 0 14px rgba(255,122,69,.95); filter:brightness(1.35); } }
        .plate-label { display:flex; flex-direction:column; align-items:center; gap:1px;
          font-family:var(--ember-font-display); font-weight:700; font-size:clamp(10px,.8vw,12px); line-height:1.15;
          letter-spacing:.1em; color:#f0d9a8; text-shadow:0 1px 0 #000, 0 0 8px rgba(255,150,70,.18); }
        @media (prefers-reduced-motion:reduce) {
          .prompt-plate.running .plate-lamp { animation:none; }
          .prompt-plate { --plate-x:50%!important; --plate-y:24%!important; }
          .prompt-plate:active:not(:disabled) { transform:none; }
        }

        .row-sel { cursor:pointer; transition:background 140ms, box-shadow 140ms, padding 140ms; }
        .row-sel:hover { background:rgba(214,179,106,.05); }
        .row-on { background:rgba(214,179,106,.08); box-shadow:inset 2px 0 0 var(--ember-brass-bright); padding-left:9px; }

        .codex { position:relative; display:inline-flex; flex-wrap:wrap; justify-content:center; max-width:100%; border:9px solid transparent;
          border-image:url("${ASSETS}/svg/controls/codex-lock-shell.svg") 20 / 9px stretch;
          background:#0A0907; background-clip:padding-box; display:inline-flex; align-items:center; gap:4px; padding:2px 6px; }
        /* No transform animation on the segs. The old codexDrum translateY promoted
           every button to a rasterized GPU layer on iOS Safari; with any page zoom the
           layer re-rendered at the wrong scale and the labels stayed blurry after each
           pick. The .seg background/shadow transition carries the click feel instead. */

        .tgl { display:inline-flex; align-items:center; gap:7px; font-weight:700; letter-spacing:inherit;
          color:var(--ink-faint); background:transparent; border:none; padding:2px 0; cursor:pointer; font-size:inherit; }
        .tgl.on { color:var(--ember-orange); }
        .tgl-track { flex:none; display:block; overflow:visible; }
        .tgl-knob-o { fill:#6A4727; transition:fill 220ms var(--ember-ease-mechanical), stroke 220ms var(--ember-ease-mechanical); }
        .tgl-knob-i { fill:#8B7A66; transition:fill 220ms var(--ember-ease-mechanical); }
        .tgl-knob-g { transition:transform 220ms var(--ember-ease-mechanical); }
        .tgl.on .tgl-knob-g { transform:translateX(52px); }
        .tgl.on .tgl-knob-o { fill:#B0451F; stroke:#FFB067; }
        .tgl.on .tgl-knob-i { fill:#FFD9A0; }

        /* ---------- YOUR TOOLS RAIL ----------
           Engraved brass plates screwed to the foot of the dashboard. Same
           warmth law as the rest of the instrument: no blues, no purples. */
        /* ---------- THE WORKS — ecosystem graph ----------
           Same warmth law as the rest of the instrument: no blues, no purples.
           On a phone the SVG keeps its min-width and the rail scrolls sideways —
           shrinking 39 labels to fit a 360px screen makes them unreadable, which
           is worse than panning. */
        .eco-rail { width:100%; padding:10px 16px; margin-top:4px; flex:none; }
        .eco-head { display:flex; align-items:center; gap:7px; min-height:44px; cursor:pointer; list-style:none; }
        .eco-head::-webkit-details-marker { display:none; }
        .eco-head::after { content:"Open map +"; font-size:11px; color:var(--brass); margin-left:10px; }
        .eco-rail[open] .eco-head { padding-bottom:9px; margin-bottom:11px; border-bottom:1px solid var(--ember-panel-line); }
        .eco-rail[open] .eco-head::after { content:"Close map −"; }
        .eco-count { margin-left:auto; font-size:8.5px; letter-spacing:.2em; color:var(--ink-faint); }
        .eco-legend { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:10px; }
        .eco-key { display:inline-flex; align-items:center; gap:6px; padding:4px 9px; border-radius:999px;
          border:1px solid var(--ember-panel-line); background:rgba(18,16,13,.6); cursor:pointer;
          font-size:9.5px; font-weight:700; letter-spacing:.14em; text-transform:uppercase;
          color:var(--ink-dim); transition:border-color 160ms var(--ember-ease-mechanical), color 160ms; }
        .eco-key:hover { border-color:var(--line-hot); color:var(--ink); }
        .eco-key.on { border-color:var(--ember-brass-bright); color:var(--ink); background:rgba(214,179,106,.1); }
        .eco-key.reset { color:var(--ink-faint); }
        .eco-dot { width:8px; height:8px; border-radius:50%; }
        .eco-scroll { overflow-x:auto; overflow-y:hidden; -webkit-overflow-scrolling:touch;
          border:1px solid var(--ember-panel-line); border-radius:12px; background:rgba(10,9,7,.5); }
        .eco-svg { display:block; width:100%; min-width:1040px; height:auto; }
        .eco-node { cursor:pointer; }
        .eco-node:focus { outline:none; }
        .eco-node:focus-visible circle { stroke:var(--ember-brass-bright); }
        .eco-label { font-family:var(--ember-font-ui); font-size:10px; font-weight:600;
          letter-spacing:.02em; pointer-events:none; }
        .eco-label.core { font-size:12px; font-weight:800; letter-spacing:.12em; }
        .eco-detail { display:flex; align-items:baseline; flex-wrap:wrap; gap:9px; min-height:34px;
          padding:9px 2px 0; }
        .eco-detail-name { font-size:12.5px; font-weight:800; letter-spacing:.03em; }
        .eco-detail-note { font-size:11.5px; line-height:1.5; color:var(--ink-dim); }
        .eco-detail-meta { font-size:8.5px; letter-spacing:.2em; color:var(--ink-faint); }
        .eco-detail-open { font-size:10px; font-weight:700; letter-spacing:.1em; text-transform:uppercase;
          color:var(--ember-brass-bright); text-decoration:none; }
        .eco-detail-open:hover { text-decoration:underline; }
        @media (max-width:760px) {
          .eco-rail { padding:12px 13px 14px; }
          .eco-detail { min-height:46px; }
        }
        @media (prefers-reduced-motion:reduce) { .eco-node { transition:none; } }

        .tools-rail { width:100%; padding:7px 12px 10px; flex:none; }
        .tools-head { display:flex; align-items:center; gap:7px; padding-bottom:9px; margin-bottom:11px;
          border-bottom:1px solid var(--ember-panel-line); }
        .tools-groups { display:grid; grid-template-columns:repeat(12,minmax(0,1fr)); gap:7px; }
        .tools-group, .tools-links { display:contents; }
        .tools-group .fieldlabel, .tool-note { display:none; }
        .tool-link { display:flex; flex-direction:column; gap:1px; min-width:0;
          min-height:44px; justify-content:center; padding:8px; border-radius:9px; text-decoration:none;
          border:1px solid var(--ember-panel-line);
          background:linear-gradient(180deg,rgba(214,179,106,.07),rgba(10,9,7,.55));
          box-shadow:inset 0 1px 0 rgba(255,201,122,.10);
          transition:border-color .16s, background .16s, box-shadow .16s; }
        .tool-link:hover { border-color:var(--ember-brass-bright);
          background:linear-gradient(180deg,rgba(255,158,61,.15),rgba(10,9,7,.5));
          box-shadow:inset 0 1px 0 rgba(255,201,122,.2), 0 3px 16px rgba(255,120,60,.16); }
        .tool-name { font-size:11.5px; font-weight:700; letter-spacing:.02em; color:var(--ink); overflow-wrap:anywhere; }
        .tool-note { font-size:9px; letter-spacing:.14em; text-transform:uppercase; color:var(--ink-faint); }
        @media (max-width:1179px){
          .tools-groups { display:flex; overflow-x:auto; padding-bottom:5px; scrollbar-width:thin; }
          .tool-link { flex:0 0 128px; }
          .tools-head::after { content:"scroll for more →"; margin-left:auto; font-size:10px; color:var(--ink-dim); }
        }
        @media (max-width:760px){
          .tools-rail { padding:7px 10px 10px; }
          .core-chamber { padding-left:10px!important; padding-right:10px!important; }
          .core-chamber .greet-row { gap:6px!important; padding:3px 4px!important; }
          .core-chamber .greet-row .chip { min-height:44px; padding:8px 9px!important; }
          .ember-header .header-control, .seg.sm, button.chip, .eco-key { min-height:44px; }
          .chat-bubble { max-width:100%; }
          .eco-count { letter-spacing:.04em; }
        }

        .sync-gear { display:inline-block; }
        .sync-gear.spin { animation:gearSpin 900ms linear infinite; }
        .sync-gear.spin.rev { animation-direction:reverse; }
        @keyframes gearSpin { to { transform:rotate(360deg); } }

        .gauge-wrap { position:relative; width:40px; height:40px; flex:none; }
        .gauge-wrap img { position:absolute; inset:0; width:100%; height:100%; }
        .gauge-needle { transition:transform 600ms var(--ember-ease-sweep); transform-origin:50% 68%; }

        .chip.qframe { border:8px solid transparent; border-radius:0;
          border-image:url("${ASSETS}/svg/frames/quick-action-frame.svg") 16 / 8px stretch;
          background:rgba(10,9,7,.72); background-clip:padding-box; }

        @media (prefers-reduced-motion:reduce){ *, *::before, *::after {animation:none!important; transition:none!important;} .reveal{opacity:1;} }
        @media (max-height:820px) and (min-width:1021px) {
          .ember-shell { padding-top:18px; gap:10px; }
          .ember-header { min-height:48px; padding-block:6px; }
          .mic-rail { min-height:32px; padding-block:5px!important; }
          .core-chamber { padding-block:8px!important; }
          .tool-tile { min-height:50px; }
        }

        /* Stable skull: history scrolls in its own six-line window. Size depends
           on the viewport/container only, never on message count or voice state. */
        .ops-error { margin:0 4px; color:#ff8074; font-size:12px; font-weight:600; }
        .core-wrap { width:100%; container-type:inline-size; flex:none; }
        .core-row { display:grid; grid-template-columns:1fr 1fr; gap:8px; justify-items:center; }
        .core-row .reactor-stage, .core-row .scope-bezel { grid-column:1 / -1; grid-row:1; }
        .reactor-stage { width:min(360px,calc(100cqw - 12px)); height:auto; aspect-ratio:1; margin:0 auto; container-type:inline-size; }
        .reactor-stage:focus-visible { outline:2px solid var(--ember-brass-bright); outline-offset:4px; border-radius:50%; }
        .core-row .prompt-plate { grid-row:2; width:auto; min-height:44px; padding:8px 13px; flex-direction:row; gap:8px; justify-self:end; }
        .core-row .prompt-plate:last-child { justify-self:start; }
        .core-row .plate-index { display:none; }
        .core-row .plate-label { flex-direction:row; gap:4px; }
        @container (min-width:540px) {
          .core-row { grid-template-columns:78px minmax(0,1fr) 78px; }
          .core-row .reactor-stage, .core-row .scope-bezel { grid-column:2; }
          .core-row .reactor-stage { width:min(360px,100%); }
          .core-row .prompt-plate { grid-row:1; grid-column:1; justify-self:center; flex-direction:column; width:78px; padding:10px 5px; }
          .core-row .prompt-plate:last-child { grid-column:3; justify-self:center; }
          .core-row .plate-label { flex-direction:column; }
        }
        .core-row .scope-bezel { width:min(300px,100%); }
        .core-row .scope-bezel canvas { width:100%; height:auto; }
        .home-thread { height:148px; min-height:148px; max-height:148px; flex:none; gap:6px; padding:8px;
          border:1px solid #71543280; border-radius:12px; background:#080706bd; box-shadow:inset 0 2px 12px #0008; }
        .chat-bubble { font-size:13px; line-height:1.55; padding:7px 10px; }
        .chat-text p { margin-bottom:6px; }
        .chat-message-actions { margin-top:3px; }
        .chat-composer .cmd-input { min-height:56px; padding:8px 10px; }
        .chat-controls { gap:6px!important; }
        .chat-controls .seg.sm { padding:5px 7px; }
        .core-chamber { min-height:0; }
        .core-chamber .core-wrap > .mt-2 { margin-top:6px; }
        .foreground-voice { width:100%; padding:10px; border:1px solid #9e753e80; border-radius:12px;
          background:linear-gradient(160deg,#27190fdd,#0b0907); }
        .foreground-voice[hidden] { display:none; }
        .voice-topline { display:flex; align-items:center; gap:8px; justify-content:space-between; }
        .voice-status { font-size:12px; line-height:1.5; color:#f5dec0; }
        .voice-status[data-phase="listening"] { color:#ffbc81; }
        .voice-actions { display:flex; flex-wrap:wrap; gap:6px; margin:8px 0; }
        .foreground-voice button { min-height:44px; min-width:44px; }
        .voice-live-words { font-size:12px; line-height:1.4; max-height:34px; overflow:auto; margin:4px 0; color:var(--ink-dim); }
        .voice-review[hidden] { display:none; }
        .voice-review { display:flex; gap:8px; align-items:stretch; }
        .voice-review textarea { width:100%; min-width:0; min-height:60px; resize:vertical; padding:8px; border-radius:8px;
          border:1px solid #8e6c3e; background:#090706; color:#fff0d9; font-size:16px; line-height:1.4; }
        .foreground-voice audio { display:block; width:100%; height:38px; margin:8px 0; color-scheme:dark; }
        .foreground-voice audio[hidden] { display:none; }
        .foreground-voice small, .voice-footnote { font-size:11px; color:#c9b597; line-height:1.5; }
        .voice-footnote { display:flex; gap:10px; flex-wrap:wrap; justify-content:space-between; margin-top:7px; }
        .voice-footnote [data-wake="held"] { color:#eacb8c; }
        .mouth-brand { position:absolute; z-index:5; inset:34% 20% 30%; display:grid; place-items:center;
          perspective:450px; pointer-events:none; text-align:center; }
        .brand-phrase { position:relative; display:block; max-width:100%; padding:8px 2px; color:#fff4dc;
          font-family:Cinzel,Georgia,serif; font-size:clamp(14px,6cqw,22px); font-weight:800; line-height:1.25;
          overflow-wrap:anywhere; text-wrap:balance; animation:brand-press 2800ms ease-out both;
          text-shadow:0 1px 2px #170800,0 0 5px #ffb36d,0 0 16px #e84215,0 0 28px #a72908;
          filter:drop-shadow(0 3px 3px #000); }
        .brand-phrase::before { content:""; position:absolute; inset:-14px -10px; z-index:-1;
          border-radius:50%; background:radial-gradient(ellipse,#130a04eb 10%,#160902b8 45%,transparent 73%); }
        .brand-sparks { position:absolute; inset:-8px; pointer-events:none; opacity:0;
          background:radial-gradient(circle at 10% 65%,#ffe9a4 0 1px,transparent 2px),radial-gradient(circle at 82% 22%,#ffad60 0 1.5px,transparent 3px),radial-gradient(circle at 65% 72%,#ffce84 0 1px,transparent 2px),radial-gradient(circle at 25% 15%,#ff763a 0 1px,transparent 2px);
          animation:brand-embers 1400ms 180ms ease-out both; }
        .is-speaking .reactor-core-orb { animation:ember-speaking 1700ms ease-in-out infinite; }
        @keyframes brand-press {
          0% { opacity:0; transform:translateZ(90px) scale(1.12); filter:blur(3px); }
          13% { opacity:1; transform:translateZ(0) scale(.98); color:#fffbed; filter:blur(0); text-shadow:0 0 5px #fff1bd,0 0 15px #ff9b32,0 0 28px #ff4c15; }
          24%,79% { opacity:1; transform:scale(1); color:#fff4dc; }
          100% { opacity:0; transform:scale(1); }
        }
        @keyframes brand-embers { 10% { opacity:.9; transform:translateY(0) scale(.9); } 100% { opacity:0; transform:translateY(-20px) scale(1.2); } }
        @keyframes ember-speaking { 50% { box-shadow:0 0 34px #ff642788,0 0 60px #ff641c22; } }
        @media(max-width:760px) {
          .core-row .prompt-plate { padding:7px 10px; }
          .core-row .plate-label { font-size:10px; }
          .chat-controls .seg.sm { min-height:44px; }
          .chat-controls .fieldlabel { font-size:9px; }
          .home-thread { height:148px; min-height:148px; max-height:148px; }
          .chat-hint { font-size:11px; }
        }
        @media(prefers-reduced-motion:reduce) {
          .brand-phrase { animation:none; transform:none; filter:none; text-shadow:0 1px 2px #000,0 0 5px #d66e32; }
          .brand-sparks { display:none; }
          .is-speaking .reactor-core-orb { animation:none; }
        }

        .conversation-workspace { display:contents; }
        /* Desktop cockpit, recovered from 5d911ba: the viewport is the frame.
           Side-by-side chat preserves the skull instead of shrinking on replies. */
        @media (min-width:1021px) {
          .ember-root:has(.ops-fit) .tank-wrap { width:26px; }
          .ops-fit .ember-row:not(.row-on) .feed-excerpt { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; padding-top:2px; padding-bottom:2px; }
          .ember-shell.ops-fit { height:100dvh; min-height:0; overflow:hidden; padding:10px 28px 112px; gap:7px; }
          .ops-fit .main-grid { flex:1 1 0; min-height:0; grid-template-columns:minmax(180px,.8fr) minmax(490px,2.4fr) minmax(180px,.8fr); gap:8px; grid-template-rows:minmax(0,1fr); }
          .ops-fit .ops-side, .ops-fit .ops-core { min-height:0; }
          .ops-fit .ops-side { gap:7px!important; }
          .ops-fit .ops-side > .panel { padding:8px!important; }
          .ops-fit .ops-side > .panel:last-child { flex:0 1 32%; min-height:90px; }
          .ops-fit .ops-side .ember-row { padding:5px 0!important; }
          .ops-fit .ops-side .row-title { font-size:12px; }
          .ops-fit .ops-side .chip, .ops-fit .ops-side .row-open { padding:4px 7px!important; min-height:28px; font-size:10px; white-space:nowrap; }
          .ops-fit .ops-side .ember-row > .mt-2 { flex-wrap:wrap; gap:4px; margin-top:4px; }
          .ops-fit .ops-side .ember-row > .mt-1, .ops-fit .ops-side .ember-row > .mt-1\.5 { font-size:11px; line-height:1.35; }
          /* Ember center stage (Brady, 2026-10-31): the skull owns the whole upper
             chamber, as big as its height allows, over a full-width conversation.
             Plates, mode and Model/Effort sit in the flanks beside her circle, so no
             row of controls costs her height. The conversation row is fixed, so a
             reply never shrinks her: 130px+ (four to six lines) from 800px tall, a
             compact 84px on shorter screens where every pixel goes to her. */
          .ops-fit .core-chamber { --flank:132px; --thread-h:clamp(84px,calc(100dvh - 668px),132px); --composer-h:40px; display:grid; grid-template-columns:minmax(0,1fr);
            grid-template-rows:minmax(0,1fr) auto; padding:6px 10px!important; align-items:stretch; gap:6px!important; }
          .ops-fit .core-chamber > .notch { position:absolute; top:-8px; left:calc(50% - 19px); }
          .ops-fit .greet-row { display:none; }
          .ops-fit .core-wrap { grid-column:1; grid-row:1; position:relative; display:block; container-type:size; min-height:0; }
          .ops-fit .core-row { display:grid; height:100%; grid-template-columns:minmax(var(--flank),1fr) auto minmax(var(--flank),1fr); gap:6px; align-items:center; justify-items:center; }
          .ops-fit .core-row .reactor-stage, .ops-fit .core-row .scope-bezel { grid-column:2; grid-row:1; }
          .ops-fit .reactor-stage { width:min(900px,100cqh,calc(100cqw - 2 * var(--flank) - 12px)); }
          .ops-fit .scope-bezel { width:min(420px,calc(100cqw - 2 * var(--flank) - 12px)); margin:0; }
          .ops-fit .core-row .prompt-plate { grid-row:1; grid-column:1; justify-self:center; align-self:start; margin-top:32px; min-height:32px; padding:5px 6px; width:auto; flex-direction:row; }
          .ops-fit .core-row .prompt-plate:last-child { grid-column:3; }
          .ops-fit .plate-label { font-size:9px; flex-direction:row; gap:3px; white-space:nowrap; letter-spacing:0; }
          /* A tall chamber gets the full machined plates back beside her. */
          @container (min-height:360px) {
            .ops-fit .core-row .prompt-plate { align-self:center; margin-top:0; flex-direction:column; width:86px; min-height:74px; padding:10px 5px; }
            .ops-fit .plate-label { flex-direction:column; font-size:10.5px; letter-spacing:.1em; }
          }
          /* Mode row splits across the top corners: ENIGMA/SCOPE left, status + lab right. */
          .ops-fit .core-wrap > .mt-2 { position:absolute; top:0; left:0; right:0; z-index:2; margin:0; flex-wrap:nowrap; justify-content:flex-start; gap:4px; pointer-events:none; }
          .ops-fit .core-wrap > .mt-2 > * { pointer-events:auto; }
          .ops-fit .core-wrap > .mt-2 > span:first-child { order:3; margin-left:auto; }
          .ops-fit .core-wrap > .mt-2 > .voice-lab-link { order:4; }
          .ops-fit .core-wrap .seg { padding:5px 7px; white-space:nowrap; font-size:9px; }
          .ops-fit .conversation-workspace { display:flex; flex-direction:column; justify-content:flex-end; grid-column:1; grid-row:2; min-width:0; min-height:0;
            height:calc(var(--thread-h) + 6px + var(--composer-h)); gap:6px; overflow-y:auto; padding:0 2px; }
          .ops-fit .home-thread { flex:1 1 auto; height:auto; min-height:56px; max-height:none; padding:5px 8px; gap:4px; }
          /* Before the first message the same frame holds the reserved row. */
          .ops-fit .conversation-workspace:not(:has(.home-thread))::before { content:""; flex:1 1 auto; min-height:0;
            border:1px solid #71543250; border-radius:12px; background:#080706a8; box-shadow:inset 0 2px 12px #0008; }
          .ops-fit .chat-bubble { padding:5px 9px; font-size:12px; line-height:1.4; }
          .ops-fit .chat-message-actions .chip { min-height:26px; padding:3px 7px; }
          .ops-fit .chat-composer { flex:none; }
          .ops-fit .chat-composer .cmd-input { height:var(--composer-h); min-height:var(--composer-h); max-height:64px; padding:6px 8px; font-size:12px; line-height:1.4; }
          .ops-fit .chat-run { min-height:var(--composer-h); padding-block:6px; }
          .ops-fit .chat-hint { display:none; }
          /* Model bottom-left, Clear thread over Effort bottom-right, over the skull row. */
          .ops-fit .chat-controls { grid-column:1; grid-row:1; align-self:end; position:relative; z-index:2; display:grid; width:100%; max-width:none;
            grid-template-columns:var(--flank) minmax(0,1fr) var(--flank); align-items:end; gap:4px 0!important; pointer-events:none; }
          .ops-fit .chat-controls > * { pointer-events:auto; }
          .ops-fit .chat-controls > div:first-child { grid-column:1; grid-row:1 / span 2; justify-self:start; }
          .ops-fit .chat-controls > div:nth-child(2) { grid-column:3; grid-row:2; justify-self:end; }
          .ops-fit .chat-controls > div { gap:4px; }
          .ops-fit .chat-controls .fieldlabel { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0,0,0,0); }
          .ops-fit .chat-controls .codex { display:grid; grid-template-columns:1fr 1fr; padding:2px; gap:2px; }
          .ops-fit .chat-controls .seg { padding:4px 6px; font-size:10px; min-height:28px; white-space:nowrap; }
          .ops-fit .chat-controls > .chip { grid-column:3; grid-row:1; justify-self:end; padding:4px 8px; min-height:28px; white-space:nowrap; }
          /* Voice runs as one wide strip in the composer's place. */
          .ops-fit .foreground-voice { display:flex; flex-wrap:wrap; align-items:center; gap:4px 8px; padding:5px 8px; flex:none; }
          .ops-fit .foreground-voice[hidden] { display:none; }
          .ops-fit .voice-topline { display:contents; }
          .ops-fit .voice-status { flex:1 1 160px; min-width:0; font-size:11px; line-height:1.3; }
          .ops-fit .voice-footnote { order:1; flex:none; margin:0; font-size:9px; gap:3px; }
          .ops-fit .voice-actions { order:2; gap:4px; margin:0; }
          .ops-fit .voice-topline > .chip { order:3; }
          .ops-fit :is(.voice-review,.voice-live-words,.foreground-voice small,.foreground-voice audio) { order:4; flex:1 1 100%; }
          .ops-fit .foreground-voice button { min-height:30px; padding:4px 7px; font-size:10px; white-space:nowrap; }
          .ops-fit .voice-review textarea { min-height:44px; height:44px; font-size:12px; }
          .ops-fit .foreground-voice audio { height:32px; margin:0; }
          .ops-fit .conversation-workspace:has(.foreground-voice:not([hidden])) > .chat-composer { display:none; }
          .ops-fit .ember-header { min-height:44px; padding:5px 12px; }
          .ops-fit .greet-row .chip { min-height:28px; padding:4px 8px!important; }
          .ops-fit .voice-footnote span:last-child { display:none; }
          .ops-fit .tools-rail { flex:none; }
          .ops-fit .ops-data-note, .ops-fit .ops-error { max-height:32px; overflow:auto; font-size:11px; }
        }
        /* The 32px cockpit plates are for a mouse. A touch pointer at desktop width
           (tablet landscape) gets the 44px floor back, as chat-controls did in #46.
           They sit in the flanks, so the skull gives up nothing for it. */
        @media (min-width:1021px) and (pointer:coarse) {
          .ops-fit .core-row .prompt-plate { min-height:44px; }
        }

        /* YOUR TOOLS: one slim row with its label inline. */
        .tools-rail.panel { display:flex; align-items:center; gap:12px; border-width:9px; border-radius:12px; padding:3px 8px; }
        .tools-rail .tools-head { flex:none; border:none; padding:0; margin:0; }
        .tools-rail .tools-groups { flex:1; min-width:0; }
        .tools-rail .tools-groups { display:flex; gap:7px; overflow-x:auto; scrollbar-width:thin; }
        .tool-link { flex:1 0 auto; min-height:32px; padding:5px 10px; }
        .tool-name { white-space:nowrap; overflow-wrap:normal; }
        @media (pointer:coarse){ .tool-link { min-height:44px; } }
        @media (max-width:1179px){ .tools-rail .tools-head::after { content:none; } }
        /* Warm focus everywhere: the browser's default blue ring broke the warmth
           law on the YOUR TOOLS links (Brady's screenshot, 2026-10-15). */
        a:focus-visible, button:focus-visible, [role="button"]:focus-visible, summary:focus-visible {
          outline:2px solid var(--ember-brass-bright); outline-offset:2px; }
        a:focus:not(:focus-visible), button:focus:not(:focus-visible) { outline:none; }
        /* Chat replies: 1pt smaller than the 15px they were (Brady, 2026-10-15). */
        .chat-bubble { font-size:calc(15px - 1pt); }
        /* The composer grows up to 192px (was 240px, -20%), then scrolls inside. */
        .chat-composer .cmd-input { max-height:192px; }
      `}</style>
      <style>{ALTERNATIVE_CSS}</style>
      <style>{FOUNDRY_CSS}</style>
      <style>{E2_CSS}</style>

      {(e2IsNew(view) || room) && <E2Shell host={e2Host} />}
      {/* The original rooms. Once Mission Control has been opened they stay mounted (hidden)
          behind the new ones, so words typed there are never lost by a change of room. */}
      {(!e2IsNew(view) || missionVisited) && <div className={room ? "e2-room" : undefined} data-room={room || undefined} role={room ? "dialog" : undefined} aria-modal={room ? "true" : undefined} aria-label={room ? E2_ROOMS[room] : undefined} style={{ display: e2IsNew(view) ? "none" : room ? undefined : "contents" }}>
      {room && <E2RoomHead host={e2Host} />}
      {/* background layer (behind everything) */}
      {bgActive && (
        <div className="fixed inset-0" style={{
          zIndex: 0,
          background: activeBgCss || undefined,
          backgroundImage: activeBgImg || undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }} />
      )}
      {bgActive && (
        <div className="fixed inset-0" style={{ zIndex: 0, background: "linear-gradient(180deg, rgba(8,6,6,.78), rgba(8,6,6,.5) 45%, rgba(8,6,6,.86))" }} />
      )}

      {/* iron floor texture — beneath the panel layer */}
      {!bgActive && <div className="iron-bg" aria-hidden="true" />}

      {/* mirrored glass tanks at the far edges (>=1180px only) — filtered to amber, see .tank-wrap img */}
      <div className="tank-wrap left" aria-hidden="true">
        <img src={`${ASSETS}/raster/glass-tank@2x.png`} alt="" />
        <span className="tank-energy" />
      </div>
      <div className="tank-wrap right" aria-hidden="true">
        <img src={`${ASSETS}/raster/glass-tank@2x.png`} alt="" />
        <span className="tank-energy" />
      </div>

      {/* atmosphere */}
      <div className="atmo" />
      <div className="trace" style={{ top: "18%", left: 0, right: "40%" }} />
      <div className="node" style={{ top: "calc(18% - 2px)", right: "40%" }} />
      <div className="trace" style={{ top: "82%", left: "30%", right: 0, animationDelay: "1.5s" }} />
      <div className="node" style={{ top: "calc(82% - 2px)", left: "30%" }} />

      {/* rising embers */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: 1 }} aria-hidden="true">
        {Array.from({ length: 12 }).map((_, i) => (
          <span key={i} className="spark" style={{
            left: `${4 + i * 8.1}%`,
            animationDuration: `${7.5 + (i % 5) * 2.2}s`,
            animationDelay: `${-i * 1.6}s`,
            "--dx": `${(i % 2 ? -1 : 1) * (14 + i * 5)}px`,
          }} />
        ))}
      </div>

      <div className={`ember-shell relative z-10 mx-auto flex flex-col ${bgActive ? "bg-on" : ""} ${view === "ops" ? "ops-fit" : ""}`}>

        <img src={`${ASSETS}/svg/ornaments/pipe-junction.svg`} alt="" aria-hidden="true" className="pipe-junction pj-l" />
        <img src={`${ASSETS}/svg/ornaments/pipe-junction.svg`} alt="" aria-hidden="true" className="pipe-junction pj-r" />

        {/* ================= HEADER ================= */}
        <header className="ember-header reveal relative flex items-center justify-between" style={{ animationDelay: "0.05s" }}>
          <div className="flex items-center gap-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg text-base font-extrabold text-white"
              style={{ background: "linear-gradient(135deg,var(--ember-red),var(--ember-dark))", boxShadow: "0 0 24px rgba(255,77,61,.5)" }}>
              B
            </div>
            <h1 className="brand-title font-display font-extrabold leading-none tracking-[0.13em] whitespace-nowrap">
              BAXSTAR{" "}
              <span style={{ background: "linear-gradient(90deg,var(--ember-red),var(--ember-orange))", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", filter: "drop-shadow(0 0 12px rgba(255,90,50,.35))" }}>
                EMBER
              </span>
            </h1>
            <span className="font-mono-x text-[9px] tracking-[0.25em]" style={{ color: "var(--ink-faint)" }}>
              {view === "ops" ? "OPS" : view === "projects" ? "PROJECTS" : view === "mission" ? "MISSION CONTROL" : "BAXSTAR STUDIO"}
            </span>
          </div>

          <div className="font-mono-x flex flex-wrap items-center justify-end gap-x-5 gap-y-2 text-[10px] tracking-wider" style={{ color: "var(--ink-dim)" }}>
            {OPS_FEEDS.map((f) => {
              // Offline wins over stale-but-real data: the light reports the connector now.
              const state = connStatus?.[f.server] === "offline" ? "offline" : !feedLive[f.key] ? "demo" : freshFeeds.includes(f) ? "live" : "stale";
              const dot = state === "live" ? "#54e08a" : state === "offline" ? "#ff4d3d" : "var(--ember-orange)";
              return (
                <span key={f.server} className="conn-dots flex items-center gap-1.5" data-connector={f.server} data-state={state}
                  title={state === "live" ? `${f.label}: live` : state === "offline" ? `${f.label}: ${CONNECTOR_ISSUE_TEXT[connIssues[f.server]?.issue] || "offline"} — ${feedLive[f.key] ? "showing the last sync" : "no live data loaded"}` : state === "stale" ? `${f.label}: refresh unverified — showing the last sync` : `${f.label}: sample data until SYNC`}>
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: dot, boxShadow: `0 0 8px ${dot}` }} />
                  {f.label.toUpperCase()}
                </span>
              );
            })}
            <span className="hdr-clock" style={{ color: "var(--ink-faint)" }}>{feedState} · {clock}</span>

            <button onClick={() => setView("today")} title="Back to Today in Ember 2.0"
              className="header-control rounded-md border px-2 py-1 transition-colors"
              style={{ borderColor: "var(--line)", color: "var(--ember-orange)" }}>TODAY</button>

            <button onClick={() => setBgMenu(!bgMenu)} title="Background"
              className="header-control rounded-md border px-2 py-1 transition-colors"
              style={{ borderColor: "var(--line)", color: bg.choice !== "default" ? "var(--ember-orange)" : "var(--ink-faint)" }}>
              <img src={`${ASSETS}/svg/ornaments/corner-gear.svg`} alt="" width="14" height="14"
                style={{ display: "inline-block", verticalAlign: "-3px", marginRight: "4px" }} />BG
            </button>
            <button onClick={syncLive} disabled={syncing}
              className="header-control sync-control flex items-center gap-2 rounded-md px-3 py-1 font-bold text-white transition-all"
              style={{ background: "linear-gradient(90deg,var(--ember-red),#ff6a4d)", boxShadow: "0 2px 14px rgba(255,77,61,.35)", opacity: syncing ? 0.6 : 1 }}>
              <img src={`${ASSETS}/svg/ornaments/corner-gear.svg`} alt="" width="13" height="13"
                className={`sync-gear ${syncing ? "spin" : ""}`} />
              {syncing && (
                <img src={`${ASSETS}/svg/ornaments/corner-gear.svg`} alt="" width="10" height="10"
                  className="sync-gear spin rev" style={{ marginLeft: "-6px", marginTop: "8px" }} />
              )}
              {syncing ? "SYNCING" : "SYNC"}
            </button>
          </div>

          {/* BG picker dropdown */}
          {bgMenu && <div className="fixed inset-0 z-20" onClick={() => setBgMenu(false)} />}
          {bgMenu && (
            <div className="panel absolute right-0 top-11 z-30 flex w-64 flex-col gap-1.5 p-3">
              <div className="fieldlabel mb-1">Background</div>
              <button className="chip ghost flex items-center justify-between"
                onClick={() => saveBg({ ...bg, choice: "default" })}>
                Ember (default) {bg.choice === "default" && <span style={{ color: "var(--ember-orange)" }}>✓</span>}
              </button>
              <button className="chip ghost flex items-center justify-between"
                onClick={() => saveBg({ ...bg, choice: "darklake" })}>
                Dark Lake (photo) {bg.choice === "darklake" && <span style={{ color: "var(--ember-orange)" }}>✓</span>}
              </button>
              {BGS.map((b) => (
                <button key={b.id} className="chip ghost flex items-center justify-between"
                  onClick={() => saveBg({ ...bg, choice: b.id })}>
                  {b.label} {bg.choice === b.id && <span style={{ color: "var(--ember-orange)" }}>✓</span>}
                </button>
              ))}
              {bg.customB64 && (
                <button className="chip ghost flex items-center justify-between"
                  onClick={() => saveBg({ ...bg, choice: "custom" })}>
                  Your image {bg.choice === "custom" && <span style={{ color: "var(--ember-orange)" }}>✓</span>}
                </button>
              )}
              <button className="chip solid mt-1" onClick={() => bgFileRef.current?.click()}>
                Upload your own…
              </button>
              <input ref={bgFileRef} type="file" accept="image/*" className="hidden"
                onChange={(e) => handleBgUpload(e.target.files?.[0])} />
              <div className="mt-1 text-[9.5px] leading-relaxed" style={{ color: "var(--ink-faint)" }}>
                Drop in your generated scenes — saved to this device.
              </div>
            </div>
          )}
        </header>

        {/* One slim line, not a boxed banner: the failure stays visible and complete
            (hover or long-press shows all of it), it just stops costing 40px. */}
        {error && <p className="ops-error" role="alert" title={error}>{error}</p>}


        {/* ================= OPS VIEW ================= */}
        {view === "ops" && opsNote && (
          <p className="ops-data-note" role="status">{opsNote}</p>
        )}
        {view === "ops" && (
        <div className="main-grid flex-1">

          {/* LEFT */}
          <div ref={callsColRef} className="ops-side flex min-h-0 flex-col gap-4">
            <Panel notch="warm" title="Calls & Voicemail" count={quoDown ? "OFFLINE" : !feedLive.voicemails ? "SAMPLE" : `${data.voicemails.length > 4 ? "4 / " : ""}${data.voicemails.length} ITEMS`} countColor="var(--ember-orange)" delay="0.15s" grow>
              {quoDown && (
                <OfflineFeed label="Quo" what="calls and voicemail" status={connIssues.quo} busy={reconnecting}
                  kept={feedLive.voicemails} onReconnect={() => reconnectConnector("quo")} />
              )}
              {!quoDown && !feedLive.voicemails && <SampleNote what="calls" />}
              {!quoDown && feedLive.voicemails && data.voicemails.length === 0 && <p className="feed-empty">No missed calls or voicemails returned for the last 48 hours.</p>}
              {/* Sample calls never sit beside a dead connector: they read as real customers. */}
              {(!quoDown || feedLive.voicemails) && data.voicemails.slice(0, 4).map((v, i) => (
                <Row key={i} who={`${!feedLive.voicemails ? "SAMPLE · " : ""}${v.from}${v.line ? " · " + v.line : ""}`} when={v.time}
                  selected={selectedComm?.type === "vm" && selectedComm.i === i}
                  onClick={() => setSelectedComm(selectedComm?.type === "vm" && selectedComm.i === i ? null : { type: "vm", i })}>
                  {v.vm ? (
                    <div title={v.vm} className="feed-excerpt mt-1.5 rounded-r-lg px-3 py-2 text-[11.5px] italic leading-relaxed"
                      style={{ background: "rgba(255,158,61,.06)", borderLeft: "2px solid var(--ember-orange)", color: "var(--ink-dim)" }}>
                      "{v.vm}"
                    </div>
                  ) : (
                    <div className="mt-1 text-xs" style={{ color: "var(--ink-dim)" }}>{v.note || "No voicemail."}</div>
                  )}
                  <div className="mt-2 flex gap-2">
                    <button className="chip solid" disabled={thinking || !!leverBusy} onClick={(e) => { e.stopPropagation(); draftReply(v, "vm", i); }}>
                      Draft reply
                    </button>
                    <button className="chip ghost task-draft-button" disabled={taskSaving} onClick={(e) => { e.stopPropagation(); openTaskDraft(v, "vm", i); }}>
                      Task draft
                    </button>
                  </div>
                </Row>
              ))}
            </Panel>

            {/* Revenue is set by Brady, never invented — a hardcoded demo number
                used to live here and read as real, which is worse than nothing. */}
            <Panel notch="hot" title="Today's Revenue" count={revSet ? `+$${revToday.n.toLocaleString()}` : "—"} countColor="#ffb87a" codexCount delay="0.25s">
              <Odometer value={revSet ? odoFmt(revToday.n) : "$--,---"} />
              <Row who={revSet ? "Set by you today" : "Not logged yet"}>
                <div className="mt-1 text-xs" style={{ color: "var(--ink-dim)" }}>
                  {revEdit === null ? (
                    <button className="chip ghost" onClick={editRevenue}>{revSet ? "Update" : "Set today's number"}</button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        autoFocus
                        inputMode="decimal"
                        placeholder="dollars"
                        value={revEdit}
                        onChange={(e) => { setRevEdit(e.target.value); setRevError(""); }}
                        onKeyDown={(e) => { if (e.key === "Enter") commitRevenue(revEdit); if (e.key === "Escape") setRevEdit(null); }}
                        className="cmd-input w-24 rounded-lg px-2 py-1 text-[12px]"
                        style={{ background: "#120c0c", color: "var(--ink)" }}
                        aria-label="Today's revenue in dollars"
                        aria-invalid={!!revError}
                        aria-describedby={revError ? "revenue-error" : "revenue-hint"}
                      />
                      <button className="chip solid" onClick={() => commitRevenue(revEdit)}>Save</button>
                      <button className="chip ghost" onClick={() => setRevEdit(null)}>Cancel</button>
                    </div>
                  )}
                  {revEdit !== null && <div id="revenue-hint" className="mt-1 text-[10px]" style={{ color: "var(--ink-faint)" }}>Dollars and cents, e.g. 450.50 — save empty to clear.</div>}
                  {revEdit !== null && revError && <div id="revenue-error" role="alert" className="mt-1 text-xs" style={{ color: "#ffb4aa" }}>{revError}</div>}
                </div>
              </Row>
            </Panel>
          </div>

          {/* CENTER: CORE — first thing on a phone (.ops-core orders it to the top).
              One compact greeting line; the counts are BUTTONS that jump to their
              panels, because a number you can't act on is dead weight up here. */}
          <div className="ops-core flex min-h-0 flex-col">
            <div className={`core-chamber panel core-host relative flex flex-1 flex-col items-center justify-center ${chatMsgs.length ? "has-thread" : ""} ${thinking || syncing ? "is-thinking" : ""}`}>
              {/* The skeleton. Its CSS survived the v2 merge but this element didn't —
                  the class had nothing to draw until 2026-08-01. */}
              <span className="notch hot" />


              <div className="greet-row reveal flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center" style={{ animationDelay: "0.1s" }}>
                <span className="greet-hi text-[15px] font-bold tracking-tight">
                  {dayPart},{" "}
                  <span style={{ background: "linear-gradient(90deg,var(--ember-red),var(--ember-orange),var(--ember-dark))", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
                    Brady.
                  </span>
                </span>
                <button className="chip ghost" onClick={() => callsColRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                  {data.voicemails.length} <span className="greet-long">voicemails</span><span className="greet-short">vm</span> ↓
                </button>
                <button className="chip ghost" onClick={() => inboxColRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}>
                  {data.emails.length} unread ↓
                </button>
              </div>

              <div className="reveal core-wrap flex flex-col items-center" style={{ animationDelay: "0.35s" }}>
                <div className="core-row">
                <PromptPlate side="left" lines={["WHAT'D", "I MISS"]} running={thinking && promptRunning === "miss"}
                  disabled={thinking} onPress={() => runPrompt("miss")} />
                {coreMode === "enigma" ? (
                  <div className={`reactor-stage ${voice.phase === "playing" ? "is-speaking" : ""}`} data-voice-phase={voice.phase} onClick={voice.mouth} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); voice.mouth(); } }} tabIndex={0} role="button" aria-label="Talk to Ember" aria-expanded={voice.open}>
                    <img src={`${ASSETS}/raster/reactor-bezel@2x.webp`} alt="" aria-hidden="true" className="reactor-bezel" />
                    <div className="mouth-brand" aria-hidden="true">{voice.phrase && <span className="brand-phrase" key={voice.phraseKey}><span>{voice.phrase}</span><i className="brand-sparks"/></span>}</div>
                    <div className="reactor-core-orb">
                      <img src={`${ASSETS}/svg/controls/mic-orb-shell.svg`} alt="" aria-hidden="true" className="orb-shell" />
                      <div ref={gasRef} className="gas-wrap">
                        <div className="gas g1" /><div className="gas g2" /><div className="gas g3" /><div className="gas g4" />
                      </div>
                      <div ref={ventRef} className="pointer-events-none absolute z-10" style={{ inset: "-26px" }} />
                    </div>
                  </div>
                ) : (
                  <div className="scope-bezel mx-auto my-6" onClick={voice.mouth} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); voice.mouth(); } }} tabIndex={0} role="button" aria-label="Talk to Ember" aria-expanded={voice.open}>
                    <span className="scope-screw" style={{ top: "5px", left: "6px" }} />
                    <span className="scope-screw" style={{ top: "5px", right: "6px" }} />
                    <span className="scope-screw" style={{ bottom: "5px", left: "6px" }} />
                    <span className="scope-screw" style={{ bottom: "5px", right: "6px" }} />
                    <canvas ref={scopeRef} width="300" height="110" style={{ display: "block" }} />
                  </div>
                )}
                <PromptPlate side="right" lines={["BRIEF", "MY DAY"]} running={thinking && promptRunning === "brief"}
                  disabled={thinking} onPress={() => runPrompt("brief")} />
                </div>

                {/* Status + the core's face selector. The old row carried five voice
                    controls; what is left is what a dashboard actually needs: is she
                    working, and which instrument do you want to look at. */}
                <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                  <span className="font-mono-x text-[9.5px] tracking-[0.25em]"
                    style={{ color: thinking || syncing ? "var(--ember-orange)" : "var(--ink-faint)" }}>
                    {voice.phase === "playing" ? "SPEAKING…" : voice.phase === "listening" ? "LISTENING…" : thinking ? "THINKING…" : syncing ? "SYNCING…" : live ? feedState : "READY"}
                  </span>
                  <button className={`seg sm ${coreMode === "enigma" ? "on" : ""}`} onClick={() => setCoreMode("enigma")}>ENIGMA</button>
                  <button className={`seg sm ${coreMode === "scope" ? "on" : ""}`} onClick={() => setCoreMode("scope")}>SCOPE</button>
                  <button className={`seg sm voice-fast-toggle ${voiceFast ? "on" : ""}`} aria-label={`Fast replies: ${voiceFast ? "on" : "off"}`} aria-pressed={voiceFast}
                    disabled={thinking || voice.busy || !chatReady} onClick={() => setVoiceFast(v => !v)}
                    title={voiceFast ? "Fast spoken replies: Low effort on your selected model. Typed chat keeps its selected effort." : "Spoken replies use your selected effort. Turn on for Low effort and faster replies."}>FAST {voiceFast ? "ON" : "OFF"}</button>
                  <select className="seg sm" aria-label="Spoken voice" title="Choose the service that reads Ember’s replies aloud"
                    value={spokenVoice} onChange={e => setSpokenVoice(e.target.value)}
                    disabled={!chatReady || thinking || voice.busy || voice.conversation || voice.phase === "playing"}>
                    <option value={EMBER_VOICE}>Aria</option>
                    {EMBER_VOICES.map(([key, name]) => <option key={key} value={key}>{name} (ElevenLabs)</option>)}
                  </select>
                  <a className="seg sm voice-lab-link" href="/work/desktop-voice-probe/" target="_blank" rel="noopener noreferrer">VOICE LAB <svg aria-hidden="true" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 10 10 2M3 2h7v7" /></svg></a>
                </div>
              </div>

              <div className="conversation-workspace">
              {/* THE THREAD — home is the real Claude chat (Brady, 2026-08-01). Full
                  scrolling history, not a single-answer box; OPS commands, dock
                  actions and typed questions all land here. */}
              {chatMsgs.length > 0 && (
                <div ref={chatThreadRef} className="home-thread reveal w-full" role="region" aria-label="Conversation" aria-busy={thinking}
                  onScroll={(e) => { const el = e.currentTarget; chatPinnedRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 48; }}
                  style={{ animationDelay: "0.45s" }}>
                  {chatMsgs.slice(-4).map((m) => (
                    m.role === "user" ? (
                      <div key={m.id} data-message-id={m.id} data-role="user" data-status={m.status} className="chat-bubble self-end whitespace-pre-wrap rounded-2xl rounded-br-sm border px-4 py-2.5"
                        style={{ background: "rgba(255,77,61,.13)", borderColor: "var(--line-hot)", color: "var(--ink)" }}>
                        {m.content}
                        {m.id === lastChatUserId && !thinking && <div className="chat-message-actions"><button className="chip ghost" onClick={() => sendCommand(undefined, { retryId: m.id })}>Retry</button></div>}
                      </div>
                    ) : (
                      <div key={m.id} data-message-id={m.id} data-role="assistant" data-status={m.status} className="chat-bubble self-start rounded-2xl rounded-bl-sm border px-4 py-2.5"
                        style={{ background: "#140d0d", borderColor: "var(--line)", color: "var(--ink)" }}>
                        <span className="font-mono-x mb-1 block text-[8.5px] tracking-[0.25em]" style={{ color: "var(--ember-orange)" }}>EMBER{m.model && <span className="chat-served" title="Model the API reports served this reply"> · {m.model}</span>}</span>
                        {m.content ? <ChatText text={m.content} /> : m.status === "streaming" ? <span>Thinking…</span> : <span>No reply text received.</span>}
                        {!!m.sources?.length && <div className="chat-text chat-sources">
                          <strong>{m.sourceLabel}</strong>
                          {m.sources.map(({ url, title }) => <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                            {title}{title !== new URL(url).hostname && ` · ${new URL(url).hostname}`}
                          </a>)}
                        </div>}
                        <div className="chat-message-actions">
                          {m.status === "complete" ? <button className="chip ghost" aria-label="Copy reply" onClick={() => copyChat(m)}>{copiedChatId === m.id ? "Copied" : "Copy"}</button> :
                            <span className="chat-message-status">{({ streaming: "Replying…", stopped: "Stopped · not saved", truncated: "Incomplete · output limit", error: "Incomplete · not saved" })[m.status]}</span>}
                        </div>
                      </div>
                    )
                  ))}
                  <div ref={chatEndRef} />
                </div>
              )}

              <div ref={voiceSlot} style={{ display: "contents" }} />

              {chatConnectors && <div className="chat-connectors" role="status">{chatConnectors}</div>}
              {chatError && <div className="chat-error" role="alert">{chatError}</div>}
              {chatFeedback && <div className="chat-feedback" role="status">{chatFeedback}</div>}
              <span className="sr-only" role="status">{thinking ? "Ember is replying. Stop is available." : chatMsgs.at(-1)?.status === "complete" && chatMsgs.at(-1)?.role === "assistant" ? "Reply complete." : ""}</span>

              <div className="chat-composer reveal" style={{ animationDelay: "0.55s" }}>
                <textarea
                  ref={cmdInputRef}
                  rows={2} value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  onFocus={() => { if (voice.conversation) voice.stop("Switched to typed chat."); setFocused(true); }} onBlur={() => setFocused(false)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) { e.preventDefault(); if (!e.repeat) sendCommand(); }
                    if (e.key === "Escape" && activeChatRef.current) { e.preventDefault(); stopChat(); }
                  }}
                  aria-label="Ask Ember"
                  aria-describedby="chat-input-hint"
                  placeholder="Ask Ember anything…"
                  className="cmd-input w-full rounded-xl px-5 py-3.5 text-sm"
                  style={{ background: "#120c0c", color: "var(--ink)" }}
                />
                <button onClick={() => thinking ? stopChat() : sendCommand()}
                  disabled={!thinking && (!chatReady || !command.trim())}
                  className="chat-run transition-opacity"
                  style={{ background: "linear-gradient(90deg,var(--ember-red),#ff6a4d)" }}>
                  {thinking ? "Stop" : "RUN"}
                </button>
              </div>
              <div id="chat-input-hint" className="chat-hint" title="Last 24 saved messages; up to 8 included as context. Connectors are read-only; external actions are not enabled.">Enter to send · Shift+Enter for a new line · connectors are read-only; nothing is sent for you.</div>

              {/* editable lever draft — never sends automatically */}
              {draftEdit !== null && (
                <div className="w-full max-w-sm rounded-xl border px-4 py-3"
                  style={{ borderColor: "rgba(214,179,106,.5)", background: "rgba(214,179,106,.05)" }}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="font-mono-x text-[9px] tracking-[0.25em]" style={{ color: "var(--ember-brass-bright)" }}>DRAFT — EDIT FREELY, NOTHING SENDS</span>
                    <button onClick={() => { setDraftEdit(null); setLeverPending(null); }} className="text-xs" style={{ color: "var(--ink-faint)" }}>✕</button>
                  </div>
                  <textarea value={draftEdit}
                    onChange={(e) => { setDraftEdit(e.target.value); setLeverPending(null); }}
                    className="cmd-input w-full rounded-xl p-3 text-[12.5px] leading-relaxed"
                    style={{ background: "#120c0c", color: "var(--ink)", minHeight: "130px", resize: "vertical" }} />
                  <div className="mt-2 flex gap-2">
                    <button className="chip solid" onClick={() => {
                      navigator.clipboard.writeText(draftEdit).catch(() => {});
                      setDraftCopied(true); setTimeout(() => setDraftCopied(false), 1600);
                      setLeverPending(null);
                    }}>{draftCopied ? "COPIED ✓" : "Copy draft"}</button>
                    <button className="chip ghost" onClick={() => { setDraftEdit(null); setLeverPending(null); }}>Discard</button>
                  </div>
                </div>
              )}

              {taskFeedback && <div className="task-feedback w-full text-xs" role="status" style={{ color: "var(--ember-brass-bright)" }}>{taskFeedback} <button className="chip ghost" onClick={() => setView("mission")}>View in Mission Control</button></div>}
              {taskError && <div className="task-error w-full text-xs" role="alert" style={{ color: "#ffb4aa" }}>{taskError}</div>}
              {/* Local reviewable task draft. General chat has no write-capable tools. */}
              {taskProposal && (
                <fieldset disabled={taskSaving} className="task-proposal w-full max-w-sm rounded-xl border px-4 py-3"
                  style={{ borderColor: "rgba(255,177,59,.5)", background: "rgba(255,177,59,.05)" }}>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono-x text-[9px] tracking-[0.25em]" style={{ color: "var(--ember-warning)" }}>TASK DRAFT — LOCAL ONLY</span>
                    <button aria-label="Close task draft" onClick={() => { setTaskProposal(null); setLeverPending(null); setTaskError(""); }} className="text-xs" style={{ color: "var(--ink-faint)" }}>✕</button>
                  </div>
                  <div className="fieldlabel">Title</div>
                  <input aria-label="Task title" value={taskProposal.title}
                    onChange={(e) => { setTaskProposal({ ...taskProposal, title: e.target.value }); setLeverPending(null); }}
                    className="cmd-input mt-1 w-full rounded-lg px-3 py-2 text-sm" style={{ background: "#120c0c", color: "var(--ink)" }} />
                  <div className="fieldlabel mt-2">Due</div>
                  <input aria-label="Task due" placeholder="Optional — choose a due date" value={taskProposal.due}
                    onChange={(e) => { setTaskProposal({ ...taskProposal, due: e.target.value }); setLeverPending(null); }}
                    className="cmd-input mt-1 w-full rounded-lg px-3 py-2 text-sm" style={{ background: "#120c0c", color: "var(--ink)" }} />
                  <div className="fieldlabel mt-2">Details</div>
                  <textarea aria-label="Task details" value={taskProposal.details}
                    onChange={(e) => { setTaskProposal({ ...taskProposal, details: e.target.value }); setLeverPending(null); }}
                    className="cmd-input mt-1 w-full rounded-lg px-3 py-2 text-[12.5px]"
                    style={{ background: "#120c0c", color: "var(--ink)", minHeight: "60px", resize: "vertical" }} />
                  <div className="mt-1 text-[10px]" style={{ color: "var(--ink-faint)" }}>Source: {taskProposal.source}</div>
                  <div className="mt-2 flex gap-2">
                    <button className="chip solid" disabled={!taskProposal.title.trim()} onClick={confirmTaskProposal}>Save locally</button>
                    <button className="chip ghost" onClick={() => { setTaskProposal(null); setLeverPending(null); setTaskError(""); }}>Discard</button>
                  </div>
                </fieldset>
              )}

              </div>
              {/* Model + Effort live on the home page now — the codex wraps instead of
                  running off the right edge of a phone. */}
              <div className="chat-controls reveal flex w-full max-w-2xl flex-wrap items-center justify-center gap-x-4 gap-y-2" style={{ animationDelay: "0.6s" }}>
                <div className="flex max-w-full items-center gap-2">
                  <span className="fieldlabel">Model</span>
                  <div className="codex">
                    {MODELS.map((m) => (
                      <button key={m.id} disabled={thinking} aria-pressed={chatModel === m.id} title={`${m.name} · ${m.id}`} className={`seg sm ${chatModel === m.id ? "on" : ""}`} onClick={() => setChatModel(m.id)}>
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex max-w-full items-center gap-2">
                  <span className="fieldlabel">Effort</span>
                  <div className="codex">
                    {Object.entries(EFFORT).map(([k, e]) => (
                      <button key={k} disabled={thinking} aria-pressed={chatEffort === k} className={`seg sm ${chatEffort === k ? "on" : ""}`} onClick={() => setChatEffort(k)}>
                        {e.label}
                      </button>
                    ))}
                  </div>
                </div>
                {chatMsgs.length > 0 && (
                  <button className="chip ghost" onClick={clearChat}>Clear thread</button>
                )}
              </div>

            </div>
          </div>

          {/* RIGHT */}
          <div ref={inboxColRef} className="ops-side flex min-h-0 flex-col gap-4">
            <Panel notch="hot" title="Inbox" count={gmailDown && !feedLive.emails ? "OFFLINE" : !feedLive.emails ? "SAMPLE" : `${data.emails.length > 4 ? "4 / " : ""}${data.emails.length} UNREAD`} countColor="#ff8074" delay="0.2s" grow
              action={<button type="button" className="panel-link" disabled={thinking} onClick={() => runPrompt("triage")}>Triage Inbox ›</button>}>
              {gmailDown && (
                <OfflineFeed label="Gmail" what="email" status={connIssues.gmail} busy={reconnecting}
                  kept={feedLive.emails} onReconnect={() => reconnectConnector("gmail")} />
              )}
              {!gmailDown && !feedLive.emails && <SampleNote what="email" />}
              {!gmailDown && feedLive.emails && data.emails.length === 0 && <p className="feed-empty">No unread email returned for the last 24 hours.</p>}
              {(!gmailDown || feedLive.emails) && data.emails.slice(0, 4).map((m, i) => (
                <Row key={i} who={`${!feedLive.emails ? "SAMPLE · " : ""}${m.from}`} when={m.time}
                  selected={selectedComm?.type === "email" && selectedComm.i === i}
                  onClick={() => setSelectedComm(selectedComm?.type === "email" && selectedComm.i === i ? null : { type: "email", i })}>
                  <div title={m.subject || "No subject line"} className="feed-excerpt mt-1 text-xs leading-relaxed" style={{ color: "var(--ink-dim)" }}>{m.subject || "(no subject line)"}</div>
                  <div className="mt-2 flex gap-2">
                    <button className="chip solid" disabled={thinking || !!leverBusy} onClick={(e) => { e.stopPropagation(); draftReply(m, "email", i); }}>
                      Draft reply
                    </button>
                    <button className="chip ghost task-draft-button" disabled={taskSaving} onClick={(e) => { e.stopPropagation(); openTaskDraft(m, "email", i); }}>
                      Task draft
                    </button>
                    <SourceLink href={gmailLink(m.id)} label="Open in Gmail" />
                  </div>
                </Row>
              ))}
            </Panel>

            <Panel notch="cool" title="Schedule" count={calendarDown && !feedLive.events ? "OFFLINE" : !feedLive.events ? "SAMPLE" : `${data.events.length > 4 ? "4 / " : ""}${data.events.length} EVENTS`} countColor="var(--brass)" gauge={data.events.length / 6} delay="0.3s">
              {calendarDown && (
                <OfflineFeed label="Calendar" what="schedule" status={connIssues.calendar} busy={reconnecting}
                  kept={feedLive.events} onReconnect={() => reconnectConnector("calendar")} />
              )}
              {!calendarDown && !feedLive.events && <SampleNote what="events" />}
              {!calendarDown && feedLive.events && data.events.length === 0 && <p className="feed-empty">No calendar events returned for today or tomorrow.</p>}
              {(!calendarDown || feedLive.events) && data.events.slice(0, 4).map((e, i) => (
                <Row key={i} who={`${!feedLive.events ? "SAMPLE · " : ""}${e.day ? `${e.day} ` : ""}${e.time} — ${e.title}`} when={e.detail}>
                  {calendarLink(e.link) && <div className="mt-1.5"><SourceLink href={calendarLink(e.link)} label="Open in Calendar" /></div>}
                </Row>
              ))}
            </Panel>
          </div>
        </div>
        )}

        {/* Optional reference map. The operating dashboard keeps priority. */}
        {/* YOUR TOOLS sits at the FOOT of the dashboard — Brady's original spec, and
            it gives the workspace back the ~140px at the top of the page that the
            reactor, composer and Model/Effort controls need to fit one screen. */}
        {view === "ops" && (
          <div className="tools-rail panel reveal" style={{ animationDelay: "0.7s" }}>
            <div className="tools-head">
              <img src={`${ASSETS}/svg/ornaments/corner-gear.svg`} alt="" width="12" height="12" aria-hidden="true" />
              <span className="font-mono-x text-[9px] tracking-[0.28em]" style={{ color: "var(--brass)" }}>YOUR TOOLS</span>
            </div>
            <div className="tools-groups">
              {TOOL_LINKS.map((g) => (
                <div key={g.group} className="tools-group">
                  <div className="fieldlabel">{g.group}</div>
                  <div className="tools-links">
                    {g.items.map((t) => t.overlay === "signal" ? (
                      <button key={t.url} type="button" className="tool-link" title={`${g.group} · ${t.note} · opens here`}
                        onClick={() => setSignalOpen(true)} aria-haspopup="dialog">
                        <span className="tool-name">{t.label}</span>
                        <span className="tool-note">{t.note}</span>
                      </button>
                    ) : (
                      <a key={t.url} href={t.url} target="_blank" rel="noopener noreferrer" className="tool-link" title={`${g.group} · ${t.note}`}>
                        <span className="tool-name">{t.label}</span>
                        <span className="tool-note">{t.note}</span>
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= BAXSTAR STUDIO VIEW ================= */}
        {view === "studio" && (
        <div className="studio-stack flex-1">

          {/* TOOLS — one horizontal strip, tap a tile, its panel opens below.
              Hidden in the lean mobile caption shell (?lean=1), which pins to captions. */}
          {!leanCaption && (
          <div className="studio-tools-panel panel reveal px-5 py-4" style={{ animationDelay: "0.08s" }}>
            <span className="notch hot" />
            <div className="tool-grid">
              {TOOLS.map((t) => (
                <button key={t.id} className={`tool-tile ${studioTool === t.id ? "on" : ""}`} onClick={() => setStudioTool(t.id)}>
                  <span className="tic">
                    {t.id === "drive" || t.id === "github"
                      ? <BrandMark tool={t.id} active={studioTool === t.id} />
                      : <EmberIcon name={t.icon} />}
                  </span>
                  {t.label}
                </button>
              ))}
            </div>
          </div>
          )}

          {/* TOOL BAY */}
          <div className="flex min-h-0 flex-1 flex-col">

            {/* --- CAPTION STUDIO --- */}
            {studioTool === "captions" && (
            <div className="cap-grid flex-1">
              <Panel notch="warm" title="Photo & Detection"
                count={analyzing ? "SCANNING" : fishId ? `${(fishId.confidence || "").toUpperCase()} ID` : "AWAITING PHOTO"}
                countColor={analyzing ? "var(--ember-orange)" : fishId ? "#54e08a" : "var(--ink-faint)"} delay="0.1s" grow>

                <input ref={fileRef} type="file" accept="image/*,.heic,.heif" multiple className="hidden"
                  onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />

                {captionRestored && (
                  <div className="mb-3 flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-[11px]"
                    style={{ borderColor: "rgba(255,191,94,.45)", background: "rgba(255,191,94,.07)", color: "var(--ember-amber)" }}>
                    <span><EmberIcon name="spark" size={11} style={{ verticalAlign: "-1px", marginRight: "6px" }} />Recovered your last unfinished caption.</span>
                    <button className="chip ghost" onClick={discardDraft}>Start fresh</button>
                  </div>
                )}

                {!photos.length ? (
                  <div className="upzone mt-1" onClick={() => fileRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}>
                    <div style={{ color: "var(--ember-amber)", opacity: .7 }}><EmberIcon name="hook" size={34} strokeWidth={1.25} /></div>
                    <div className="mt-2 text-[13px] font-bold">Drop fish photos, or click to upload</div>
                    <div className="mt-1 text-[11px]" style={{ color: "var(--ink-faint)" }}>
                      Up to {MAX_PHOTOS} for one carousel · vision auto-scans for species and sponsor gear
                    </div>
                  </div>
                ) : (
                  <div className="mt-1"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); handleFiles(e.dataTransfer.files); }}>
                    <div className="relative">
                      <img src={photos[0].preview} alt="Catch"
                        className="w-full rounded-xl border object-cover" style={{ borderColor: "var(--line)", maxHeight: "230px" }} />
                      {analyzing && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl"
                          style={{ background: "rgba(8,6,6,.65)" }}>
                          <span className="spinner dark" />
                          <span className="font-mono-x text-[9px] tracking-[0.3em]" style={{ color: "var(--ember-orange)" }}>SCANNING…</span>
                        </div>
                      )}
                      <button className="chip ghost absolute right-2 top-2" style={{ background: "rgba(8,6,6,.7)" }}
                        disabled={photos.length >= MAX_PHOTOS}
                        onClick={() => fileRef.current?.click()}>
                        {photos.length < MAX_PHOTOS ? "Add photo" : "Carousel full"}
                      </button>
                      {/* Feed-aspect flag on the cover photo. Only speaks when a feed
                          surface is on — a story-only post is allowed to be tall. */}
                      {(surfaces.ig_feed || surfaces.fb_page) && tallForFeed(photos[0]) && (
                        <button className="chip absolute bottom-2 left-2 text-[10px] font-bold"
                          style={{ background: "rgba(8,6,6,.8)", border: "1px solid var(--ember-amber)", color: "var(--ember-amber)" }}
                          onClick={() => fitPhoto45(0)}>
                          TALLER THAN 4:5 FEED — FIT 4:5
                        </button>
                      )}
                      {photos[0]?.cropped45 && (
                        <span className="font-mono-x absolute bottom-2 left-2 rounded px-1.5 py-0.5 text-[9px] tracking-[0.15em]"
                          style={{ background: "rgba(8,6,6,.75)", color: "#54e08a" }}>
                          FEED 4:5 ✓ STORY KEEPS FULL FRAME
                        </span>
                      )}
                    </div>

                    {/* Slide strip — order is the carousel order, slide 1 is the cover.
                        Instagram crops every slide to the FIRST slide's aspect ratio. */}
                    {photos.length > 1 && (
                      <>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {photos.map((p, i) => (
                            <div key={i} className="relative">
                              <img src={p.preview} alt={`Slide ${i + 1}`}
                                className="rounded-lg border object-cover"
                                style={{
                                  borderColor: (surfaces.ig_feed || surfaces.fb_page) && tallForFeed(p)
                                    ? "var(--ember-amber)"
                                    : i === 0 ? "var(--brass)" : "var(--line)",
                                  width: "56px", height: "56px",
                                }} />
                              <span className="font-mono-x absolute left-1 top-1 rounded px-1 text-[8px]"
                                style={{ background: "rgba(8,6,6,.75)", color: i === 0 ? "var(--brass)" : "var(--ink-dim)" }}>
                                {i + 1}
                              </span>
                              <button aria-label={`Remove slide ${i + 1}`}
                                className="absolute -right-1.5 -top-1.5 rounded-full px-1 text-[10px] font-bold"
                                style={{ background: "#2a1414", border: "1px solid var(--line)", color: "#ff8074", lineHeight: "14px" }}
                                onClick={() => removePhoto(i)}>×</button>
                              {(surfaces.ig_feed || surfaces.fb_page) && tallForFeed(p) && (
                                <button aria-label={`Fit slide ${i + 1} to 4:5`}
                                  className="font-mono-x absolute bottom-0 left-0 right-0 rounded-b-lg px-0 py-0.5 text-[7px] font-bold tracking-[0.1em]"
                                  style={{ background: "rgba(8,6,6,.85)", color: "var(--ember-amber)", border: "none" }}
                                  onClick={() => fitPhoto45(i)}>
                                  FIT 4:5
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="mt-1.5 text-[10px]" style={{ color: "var(--ink-faint)" }}>
                          {photos.length}/{MAX_PHOTOS} slides · Instagram crops every slide to slide 1's shape
                        </div>
                      </>
                    )}
                  </div>
                )}

                {fishId && !analyzing && (
                  <div className="mt-4">
                    <div className="fieldlabel">Species</div>
                    <div className="mt-1 flex items-baseline gap-3">
                      <span className="text-xl font-extrabold"
                        style={{ background: "linear-gradient(90deg,var(--ember-red),var(--ember-orange))", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
                        {fishId.species}
                      </span>
                      <span className="font-mono-x rounded-full border px-2 py-0.5 text-[9px] tracking-widest"
                        style={{ borderColor: "var(--line)", color: "var(--ink-dim)" }}>
                        {(fishId.confidence || "").toUpperCase()}
                      </span>
                    </div>
                    {fishId.notes && <div className="mt-1 text-[11px]" style={{ color: "var(--ink-dim)" }}>{fishId.notes}</div>}
                  </div>
                )}

                <div className="mt-4">
                  <div className="fieldlabel">Sponsor Tags</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SPONSOR_KEYS.map((k) => (
                      <button key={k} className={`toggle-chip ${sponsors[k].on ? "on" : ""}`} onClick={() => toggleSponsor(k)}
                        title={SPONSORS[k].handles.join(" ")}>
                        {SPONSORS[k].label}
                        {sponsors[k].detected && <span className="vision-tag">VISION</span>}
                      </button>
                    ))}
                  </div>
                  <div className="mt-1.5 text-[10px]" style={{ color: "var(--ink-faint)" }}>
                    Vision pre-arms what it can see — you confirm before anything is tagged.
                  </div>
                </div>

                <div className="mt-4 caption-schedule">
                  <div className="caption-lake">
                    <label className="fieldlabel" htmlFor="caption-lake">Lake</label>
                    <input id="caption-lake" value={lake} onChange={(e) => setLake(e.target.value)}
                      className="cmd-input mt-2 w-full rounded-lg px-3 py-2 text-sm"
                      style={{ background: "#120c0c", color: "var(--ink)" }} />
                  </div>
                  <div className="caption-posting">
                    <div className="fieldlabel">Posting Window</div>
                    <div className="mt-2 caption-post-times">
                      {POST_PRESETS.map((t) => (
                        <button key={t} className={`seg ${postTime === t ? "on" : ""}`} onClick={() => setPostTime(t)}>
                          {fmtPostTime(t)}
                        </button>
                      ))}
                      <input type="time" value={postTime} aria-label="Custom posting time"
                        onChange={(e) => setPostTime(e.target.value || "16:00")}
                        className="cmd-input rounded-lg px-2 py-1.5 text-[12px]"
                        style={{ background: "#120c0c", color: "var(--ink)", colorScheme: "dark" }} />
                    </div>
                  </div>
                </div>

                {/* Destinations. One tap adds a surface; the payload carries the set and
                    the Zap fans out. Video surfaces are visible but disabled until the
                    video pipeline exists — an honest grey beats a dead toggle. */}
                <div className="mt-4">
                  <div className="fieldlabel">Where It Goes</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SURFACES.map((sf) => (
                      <button key={sf.id} disabled={sf.needsVideo}
                        aria-pressed={!!surfaces[sf.id]}
                        title={sf.needsVideo ? "Needs video — coming in the video phase" : ""}
                        className={`seg surface-chip ${surfaces[sf.id] && !sf.needsVideo ? "on" : ""}`}
                        onClick={() => setSurfaces((cur) => ({ ...cur, [sf.id]: !cur[sf.id] }))}>
                        {sf.label}{sf.needsVideo ? " ·🎬" : ""}
                      </button>
                    ))}
                  </div>
                  {(surfaces.ig_story || surfaces.fb_story) && (
                    <div className="mt-1.5 text-[10px]" style={{ color: "var(--ink-faint)" }}>
                      Stories go out as 9:16 renders of your photos — no caption text on a story.
                    </div>
                  )}
                </div>

                <div className="mt-4 rounded-lg border p-3"
                  style={{ borderColor: "rgba(255,177,59,.35)", background: "rgba(255,177,59,.04)" }}>
                  <div className="flex items-center gap-2">
                    <EmberIcon name="drive" size={14} />
                    <span className="fieldlabel" style={{ color: "var(--ember-amber)" }}>Protected Drive outbox</span>
                  </div>
                  <div className="mt-1 text-[10px] leading-relaxed" style={{ color: "var(--ink-faint)" }}>
                    Ember's server gateway protects the private destination. Publishing sends this reviewed package to Drive; it does <b>not</b> post to social by itself. If the gateway is unavailable, the draft stays here.
                  </div>
                </div>

                <button className="big primary mt-5 w-full justify-center" disabled={!photos.length || analyzing || genBusy} onClick={generateCaption}>
                  {genBusy ? <span className="spinner" /> : <EmberIcon name="spark" size={14} />}
                  {genBusy ? "GENERATING…" : "Generate Caption"}
                </button>
                {capErr && <div className="mt-2 text-xs font-semibold" style={{ color: "#ff8074" }}>{capErr}</div>}
              </Panel>

              <Panel notch="hot" title="Caption" count={caption ? "READY" : "—"}
                countColor={caption ? "#54e08a" : "var(--ink-faint)"} delay="0.2s" grow>

                {!caption ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
                    <div className="opacity-40"><EmberIcon name="quill" size={30} strokeWidth={1.25} /></div>
                    <div className="text-[12px]" style={{ color: "var(--ink-faint)" }}>
                      Upload a photo and hit Generate.<br />Caption lands here, fully editable.
                    </div>
                  </div>
                ) : (
                  <>
                    <textarea value={caption} onChange={(e) => setCaption(e.target.value)}
                      className="cmd-input w-full rounded-xl p-4 text-[13px] leading-relaxed"
                      style={{ background: "#120c0c", color: "var(--ink)", minHeight: "230px", resize: "vertical" }} />

                    <div className="lockrow">
                      <span style={{ display: "inline-flex" }}><EmberIcon name="lock" size={12} /></span> {LOCKED_TAG}
                      <span className="locktag font-mono-x">LOCKED · AUTO-APPENDED</span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="font-mono-x rounded-full border px-2.5 py-1 text-[9px] tracking-widest"
                        style={{ borderColor: "var(--line)", color: "var(--brass)" }}>
                        POSTS {fmtPostTime(postTime).toUpperCase()}
                      </span>
                      {fishId && (
                        <span className="font-mono-x rounded-full border px-2.5 py-1 text-[9px] tracking-widest"
                          style={{ borderColor: "var(--line)", color: "var(--ember-orange)" }}>
                          {fishId.species.toUpperCase()}
                        </span>
                      )}
                      {photos.length > 1 && (
                        <span className="font-mono-x rounded-full border px-2.5 py-1 text-[9px] tracking-widest"
                          style={{ borderColor: "var(--line)", color: "var(--brass)" }}>
                          CAROUSEL · {photos.length}
                        </span>
                      )}
                      {activeHandles(sponsors).map((h) => (
                        <span key={h} className="font-mono-x rounded-full border px-2.5 py-1 text-[9px] tracking-widest"
                          style={{ borderColor: "var(--line)", color: "var(--ink-dim)" }}>
                          {h}
                        </span>
                      ))}
                      {/* Hashtag budget. Brady's rule is 5 total and the locked tag holds one
                          slot, so anything past four in the body is trimmed on the way out —
                          reported here rather than dropped silently. */}
                      <span className="font-mono-x rounded-full border px-2.5 py-1 text-[9px] tracking-widest"
                        style={{
                          borderColor: capState.dropped ? "rgba(255,128,116,.5)" : "var(--line)",
                          color: capState.dropped ? "#ff8074" : "var(--ink-dim)",
                        }}>
                        {capState.total}/{MAX_HASHTAGS} TAGS{capState.dropped ? ` · ${capState.dropped} TRIMMED` : ""}
                      </span>
                    </div>

                    <div className="mt-4 flex gap-3">
                      <button className="big primary flex-1 justify-center" onClick={copyCaption}>
                        {copied ? "COPIED ✓" : "Copy Caption"}
                      </button>
                      <button className="big" disabled={genBusy} onClick={generateCaption}>
                        {genBusy ? <span className="spinner" /> : "Regenerate"}
                      </button>
                    </div>

                    {/* Publish → private Drive outbox (review-then-post; never auto-posts to social) */}
                    <button className="big mt-3 w-full justify-center" disabled={publishing || !photos.length} onClick={publishToOutbox}
                      style={{ borderColor: "var(--brass)", color: "var(--candle)" }}>
                      {publishing ? <span className="spinner" /> : <EmberIcon name="drive" size={14} />}
                      {publishing ? "SENDING…" : "Publish to Drive Outbox"}
                    </button>

                    {publishMsg && (
                      <div className="mt-2 text-[11px] font-semibold"
                        style={{ color: /couldn|error|reach|add your/i.test(publishMsg) ? "#ff8074" : "#54e08a" }}>
                        {publishMsg}
                      </div>
                    )}
                  </>
                )}
              </Panel>
            </div>
            )}

            {/* --- GOOGLE DRIVE --- */}
            {studioTool === "drive" && (
            <Panel notch="cool" title="Google Drive" count={driveBusy ? "SEARCHING" : "AGENT OS"}
              countColor={driveBusy ? "var(--ember-orange)" : "var(--brass)"} delay="0.1s" grow scroll={false}>

              <div className="mb-3 flex flex-wrap items-center gap-2">
                <button className="chip solid" onClick={() => window.open(HANDOFF_DOC_URL, "_blank", "noopener")}>
                  Open Handoff Log ↗
                </button>
                <button className="chip ghost" disabled={driveBusy}
                  onClick={() => sendDrive("Summarize the 3 newest entries in the Baxstar Handoff Log. BLUF, one short block per entry.")}>
                  Summarize latest Handoff entries
                </button>
                <button className="chip ghost" disabled={driveBusy}
                  onClick={() => sendDrive("List the docs in the Agent OS 02 Context Library and one line on what each covers.")}>
                  Scan Context Library
                </button>
                {driveMsgs.length > 0 && (
                  <button className="chip ghost ml-auto" onClick={() => setDriveMsgs([])}>Clear</button>
                )}
              </div>

              <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1" style={{ minHeight: "280px" }}>
                {driveMsgs.length === 0 && !driveBusy && (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
                    <div className="opacity-60"><EmberIcon name="drive" size={32} strokeWidth={1.25} /></div>
                    <div className="mt-2 text-[12px]" style={{ color: "var(--ink-faint)" }}>
                      Search and read your Agent OS docs.<br />Read-only — writes stay in your normal Claude workflow.
                    </div>
                  </div>
                )}
                {driveMsgs.map((m, i) => (
                  m.role === "user" ? (
                    <div key={i} className="max-w-[85%] self-end whitespace-pre-wrap rounded-2xl rounded-br-sm border px-4 py-2.5 text-[12.5px] leading-relaxed"
                      style={{ background: "rgba(93,216,255,.09)", borderColor: "rgba(93,216,255,.35)", color: "var(--ink)" }}>
                      {m.content}
                    </div>
                  ) : (
                    <div key={i} className="max-w-[85%] self-start whitespace-pre-wrap rounded-2xl rounded-bl-sm border px-4 py-2.5 text-[12.5px] leading-relaxed"
                      style={{ background: "#140d0d", borderColor: "var(--line)", color: "var(--ink)" }}>
                      <span className="font-mono-x mb-1 block text-[8.5px] tracking-[0.25em]" style={{ color: "var(--brass)" }}>DRIVE</span>
                      {m.content}
                    </div>
                  )
                ))}
                {driveBusy && (
                  <div className="flex items-center gap-2 self-start rounded-2xl rounded-bl-sm border px-4 py-3"
                    style={{ background: "#140d0d", borderColor: "var(--line)" }}>
                    <span className="spinner dark" />
                    <span className="font-mono-x text-[9px] tracking-[0.25em]" style={{ color: "var(--candle)" }}>SEARCHING DRIVE…</span>
                  </div>
                )}
                <div ref={driveEndRef} />
              </div>

              <div className="relative mt-3">
                <input
                  type="text" value={driveInput}
                  onChange={(e) => setDriveInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendDrive()}
                  placeholder='Ask Drive — "what does Policy_Cancellation_Master say about Tier A?"'
                  className="cmd-input w-full rounded-xl px-5 py-3.5 pr-16 text-sm"
                  style={{ background: "#120c0c", color: "var(--ink)" }}
                />
                <button onClick={() => sendDrive()} disabled={driveBusy}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-2.5 py-1 text-[10px] font-bold text-white transition-opacity"
                  style={{ background: "linear-gradient(90deg,var(--ember-red),#ff6a4d)", opacity: driveInput && !driveBusy ? 1 : 0.35 }}>
                  ASK
                </button>
              </div>
            </Panel>
            )}

            {/* --- AI HANDOFF --- */}
            {studioTool === "handoff" && (
            <Panel notch="cool" title="AI Handoff" count="HUB PATTERN" countColor="var(--brass)" delay="0.1s" grow scroll={false}>
              <div className="text-[12px] leading-relaxed" style={{ color: "var(--ink-dim)" }}>
                Package context → copy → open the other AI. Paste and go. No keys, no signups — uses your existing accounts.
              </div>

              <div className="mt-4">
                <div className="fieldlabel">Pull From</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {PULLS.map((p) => (
                    <button key={p.label} className="chip ghost" disabled={!p.val}
                      onClick={() => { setHandoffText(p.val); setHandErr(""); }}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex min-h-0 flex-1 flex-col">
                <div className="fieldlabel">Context Package</div>
                <textarea value={handoffText} onChange={(e) => setHandoffText(e.target.value)}
                  placeholder="Write or pull the context you want to hand off…"
                  className="cmd-input mt-2 w-full flex-1 rounded-xl p-4 text-[13px] leading-relaxed"
                  style={{ background: "#120c0c", color: "var(--ink)", minHeight: "220px", resize: "vertical" }} />
              </div>

              <div className="mt-4 flex gap-3">
                {Object.entries(HANDOFF).map(([key, t]) => (
                  <button key={key} className="hbtn"
                    style={{
                      border: `1px solid ${t.color}55`,
                      color: t.color,
                      boxShadow: handoffCopied === key ? `0 0 30px ${t.color}66` : `0 4px 22px ${t.color}26, inset 0 1px 0 rgba(255,255,255,.05)`,
                      background: handoffCopied === key ? `${t.color}22` : "var(--panel-2)",
                    }}
                    onClick={() => handoffTo(key)}>
                    <span className="h-2 w-2 rounded-full" style={{ background: t.color, boxShadow: `0 0 10px ${t.color}` }} />
                    {handoffCopied === key ? "COPIED ✓ — OPENING…" : `Send to ${t.label}`}
                  </button>
                ))}
              </div>
              {handErr && <div className="mt-2 text-xs font-semibold" style={{ color: "#ff8074" }}>{handErr}</div>}
            </Panel>
            )}

            {/* --- HTML VIEWER --- */}
            {studioTool === "html" && (
            <div className="cap-grid flex-1">
              <Panel notch="warm" title="Source" count="PASTE HTML" countColor="var(--ember-orange)" delay="0.1s" grow scroll={false}>
                <div className="text-[11.5px] leading-relaxed" style={{ color: "var(--ink-dim)" }}>
                  Paste raw HTML — Wix Custom Embed code, email markup, a snippet you're testing — and render it sandboxed, right here.
                </div>
                <textarea value={htmlSrc} onChange={(e) => setHtmlSrc(e.target.value)}
                  placeholder="<div>Paste HTML here…</div>"
                  className="cmd-input mt-3 w-full flex-1 rounded-xl p-4 text-[12.5px] leading-relaxed"
                  style={{ background: "#120c0c", color: "var(--ink)", minHeight: "260px", resize: "vertical", fontFamily: "var(--font-mono-x, monospace)" }} />
                <div className="mt-3 flex gap-3">
                  <button className="big primary flex-1 justify-center" disabled={!htmlSrc.trim()} onClick={renderHtml}>Render</button>
                  <button className="big" onClick={() => { setHtmlSrc(""); setHtmlRendered(""); }}>Clear</button>
                </div>
              </Panel>

              <Panel notch="hot" title="Preview" count={htmlRendered ? "LIVE" : "—"}
                countColor={htmlRendered ? "#54e08a" : "var(--ink-faint)"} delay="0.2s" grow scroll={false}>
                {!htmlRendered ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
                    <div className="opacity-40"><EmberIcon name="globe" size={30} strokeWidth={1.25} /></div>
                    <div className="text-[12px]" style={{ color: "var(--ink-faint)" }}>Rendered output shows here, sandboxed.</div>
                  </div>
                ) : (
                  <>
                    <iframe title="html-preview" srcDoc={htmlRendered} sandbox="allow-scripts allow-popups allow-forms"
                      className="w-full flex-1 rounded-xl border" style={{ borderColor: "var(--line)", background: "#fff", minHeight: "300px" }} />
                    <button className="big primary mt-3 justify-center" onClick={openHtmlNewTab}>Open in New Tab ↗</button>
                  </>
                )}
              </Panel>
            </div>
            )}

            {/* --- IMAGE FILTERS (placeholder) --- */}
            {studioTool === "filters" && (
            <Panel notch="cool" title="Baxstar Image Filters" count="PLANNED" countColor="var(--ember-amber)" delay="0.1s" grow scroll={false}>
              <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
                <div className="opacity-50"><EmberIcon name="dials" size={36} strokeWidth={1.25} /></div>
                <div className="text-[15px] font-bold">Coming soon</div>
                <div className="max-w-sm text-[12.5px] leading-relaxed" style={{ color: "var(--ink-dim)" }}>
                  A one-tap color grade for Baxstar photos before they hit Caption Studio — consistent warmth, contrast,
                  and a signature look across every post. Placeholder for now; slot in the real pipeline whenever you're ready to spec it.
                </div>
              </div>
            </Panel>
            )}

            {/* --- GITHUB --- */}
            {studioTool === "github" && (
            <div className="cap-grid flex-1">
              <Panel notch="warm" title="Repo Browser" count={ghRepo ? ghRepo.split("/")[1] : "PICK A REPO"}
                countColor={ghRepo ? "#54e08a" : "var(--ink-faint)"} delay="0.1s" grow scroll={false}>

                <div className="fieldlabel">Personal Access Token (optional)</div>
                <input type="password" value={ghToken} onChange={(e) => setGhToken(e.target.value)}
                  placeholder="Only needed for private repos — never saved, re-enter each session"
                  className="cmd-input mt-2 w-full rounded-lg px-3 py-2 text-sm" style={{ background: "#120c0c", color: "var(--ink)" }} />

                <div className="mt-3 fieldlabel">Repository</div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {GH_REPOS.map((r) => (
                    <button key={r} className={`toggle-chip ${ghRepo === r ? "on" : ""}`} onClick={() => ghBrowse(r, "")}>
                      {r.split("/")[1]}
                    </button>
                  ))}
                </div>
                <input value={ghRepo} onChange={(e) => setGhRepo(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && ghBrowse(ghRepo, "")}
                  placeholder="or type owner/repo…"
                  className="cmd-input mt-2 w-full rounded-lg px-3 py-2 text-sm" style={{ background: "#120c0c", color: "var(--ink)" }} />

                {ghRepo && (
                  <div className="mt-3 flex items-center gap-2 font-mono-x text-[10.5px]" style={{ color: "var(--ink-faint)" }}>
                    <button className="chip ghost" disabled={!ghPath || ghBusy} onClick={ghGoUp}>↑ Up</button>
                    <span>/{ghPath}</span>
                  </div>
                )}

                {ghBusy && <div className="mt-3 flex items-center gap-2"><span className="spinner dark" /><span className="font-mono-x text-[10px]" style={{ color: "var(--ember-orange)" }}>LOADING…</span></div>}
                {ghErr && <div className="mt-2 text-xs font-semibold" style={{ color: "#ff8074" }}>{ghErr}</div>}

                {ghItems && !ghBusy && (
                  <div className="mt-3 flex flex-1 flex-col overflow-y-auto">
                    {ghItems
                      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1))
                      .map((item) => (
                        <div key={item.path} className="fs-item" onClick={() => ghOpenItem(item)}>
                          <span style={{ display: "inline-flex", opacity: .8 }}><EmberIcon name={item.type === "dir" ? "folder" : "file"} size={14} /></span>
                          <span style={{ color: "var(--ink)" }}>{item.name}</span>
                        </div>
                      ))}
                  </div>
                )}
              </Panel>

              <Panel notch="hot" title="File" count={ghFile ? ghFile.name : "—"}
                countColor={ghFile ? "#54e08a" : "var(--ink-faint)"} delay="0.2s" grow scroll={false}>
                {!ghFile ? (
                  <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
                    <div className="opacity-50"><EmberIcon name="github" size={30} strokeWidth={1.25} /></div>
                    <div className="mt-2 text-[12px]" style={{ color: "var(--ink-faint)" }}>Pick a repo, browse to a file, read it here.</div>
                  </div>
                ) : (
                  <>
                    <div className="code-view flex-1">{ghFile.content}</div>
                    <div className="mt-3 flex gap-3">
                      <button className="big primary flex-1 justify-center" onClick={() => navigator.clipboard.writeText(ghFile.content).catch(() => {})}>Copy Contents</button>
                      {ghFile.htmlUrl && <button className="big" onClick={() => window.open(ghFile.htmlUrl, "_blank", "noopener")}>Open on GitHub ↗</button>}
                    </div>
                  </>
                )}
              </Panel>
            </div>
            )}

            {/* --- SNIPPETS --- */}
            {studioTool === "snippets" && (
            <Panel notch="cool" title="Snippets" count={`${SNIPPETS.length} SAVED`} countColor="var(--brass)" delay="0.1s" grow>
              {SNIPPETS.map((s, i) => (
                <Row key={i} who={s.title}>
                  <div className="mt-1 text-[12px] leading-relaxed" style={{ color: "var(--ink-dim)" }}>{s.text}</div>
                  <div className="mt-2">
                    <button className="chip solid" onClick={() => copySnippet(i, s.text)}>
                      {copiedSnippet === i ? "COPIED ✓" : "Copy"}
                    </button>
                  </div>
                </Row>
              ))}
            </Panel>
            )}

          </div>
        </div>
        )}

        {/* ================= PROJECTS VIEW ================= */}
        {/* The dashboard Brady asked for in the pinned DASHBOARD REQUIREMENTS: every open
            project as a horizontal bar under its category, with outstanding work and an
            honest session estimate. Data is the session-maintained PROJECTS constant. */}
        {/* ================= PROJECT BOARDS ================= */}
        {/* One dock tile (Projects — the dock stays at its lawful six), two boards
            behind it: the glanceable session-maintained bars, and Mission Control,
            Brady's editable command board ported from the Codex line's fork. */}
        {(view === "projects" || view === "mission") && (
          <div className="flex justify-center gap-2">
            <button className={`seg sm ${view === "projects" ? "on" : ""}`} onClick={() => setView("projects")}>QUICK BARS</button>
            <button className={`seg sm ${view === "mission" ? "on" : ""}`} onClick={() => setView("mission")}>MISSION CONTROL</button>
          </div>
        )}
        {/* Keep unsaved edits alive while using the other tools. */}
        {(view === "mission" || missionVisited) && <MissionControl active={view === "mission"} onActivate={() => setView("mission")} />}

        {view === "projects" && (
        <div className="flex min-h-0 flex-1 flex-col">
          <Panel notch="hot" title="Project Status" count={`UPDATED ${PROJECTS_META.updated}`} countColor="var(--brass)" delay="0.1s" grow>
            <div className="proj-meta font-mono-x">
              <span>ZAPIER TASKS&nbsp;
                <b style={{ color: PROJECTS_META.zapierTasks.used == null ? "var(--ink-faint)" : "var(--ember-amber)" }}>
                  {PROJECTS_META.zapierTasks.used == null ? "not recorded" : PROJECTS_META.zapierTasks.used}
                </b>
                &nbsp;/ {PROJECTS_META.zapierTasks.cap} mo
              </span>
              <span style={{ color: "var(--ink-faint)" }}>{PROJECTS_META.zapierTasks.note}</span>
            </div>

            {PROJECTS.map((group) => (
              <div key={group.cat} className="mb-4">
                <div className="proj-cat font-display">{group.cat}</div>
                {group.items.map((pr) => (
                  <div key={pr.name} className="proj-row">
                    <div className="flex items-baseline justify-between gap-3">
                      {pr.links && pr.links.length ? (
                        <button className="proj-name-link text-[13px] font-semibold" onClick={() => openProjectTabs(pr.links)}
                          title={`Open ${pr.links.map(([l]) => l).join(" + ")}`}>
                          {pr.name}
                          <span className="proj-name-arrow"> ↗</span>
                        </button>
                      ) : (
                        <span className="text-[13px] font-semibold">{pr.name}</span>
                      )}
                      <span className="font-mono-x shrink-0 text-[10px]" style={{ color: "var(--ember-amber)" }}>
                        {pr.pct}%
                        {pr.platform !== "—" && <span style={{ color: "var(--ink-faint)" }}> · {pr.platform.toUpperCase()}</span>}
                      </span>
                    </div>
                    <div className="proj-bar" role="img" aria-label={`${pr.name}: ${pr.pct} percent complete`}>
                      <span className="proj-fill" style={{ width: `${pr.pct}%` }} data-pct={pr.pct} />
                    </div>
                    <div className="mt-1 flex items-baseline justify-between gap-3 text-[11px]" style={{ color: "var(--ink-dim)" }}>
                      <span>{pr.outstanding}</span>
                      {pr.sessions !== "0" && (
                        <span className="font-mono-x shrink-0 text-[9.5px]" style={{ color: "var(--ink-faint)" }}>EST {pr.sessions} SESSIONS</span>
                      )}
                    </div>
                    {pr.links && pr.links.length > 1 && (
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {pr.links.map(([label, url]) => (
                          <a key={url} className="proj-chip" href={url} target="_blank" rel="noopener noreferrer">{label}</a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))}
            <div className="text-[10px]" style={{ color: "var(--ink-faint)" }}>
              Session-maintained — Claude updates this with each shipped piece of work. Edit PROJECTS in src to correct anything.
            </div>
          </Panel>
        </div>
        )}

        {/* ================= DOCK ================= */}
        {/* Pinned to the bottom of the screen at all times (position:fixed) — the shell
            carries matching bottom padding so content never hides behind it.
            Hidden in the lean mobile caption shell (?lean=1) — that route is single-purpose. */}
        {!leanCaption && (
        <div className="console-dock reveal" style={{ animationDelay: "0.65s" }}>
          <div className="console-dock-grid">
            <button className={`dock-control ${view === "ops" ? "active" : ""}`} onClick={() => setView("ops")}>
              <span className="dock-art" style={{ "--panel-x": "42.857%" }}><img src={`${ASSETS}/raster/command-console@2x.webp`} alt="" aria-hidden="true" /></span>
              <span className="dock-label">OPS</span>
              <span className="dock-lamp" />
            </button>
            <button className={`dock-control ${view === "studio" ? "active" : ""}`}
              onClick={() => { setView("studio"); setStudioTool("captions"); setLeverPull((n) => n + 1); }}>
              <span className="dock-art" style={{ "--panel-x": "142.857%" }}><img src={`${ASSETS}/raster/command-console@2x.webp`} alt="" aria-hidden="true" /><DockMech kind="gear" /><DockMech kind="lever" pull={leverPull} /></span>
              <span className="dock-label">Caption Studio</span>
              <span className="dock-lamp" />
            </button>
            {/* Dock reorganised 2026-10-15 (Brady): the three quick-action tiles became
                destinations. Their prompts moved, not vanished — WHAT'D I MISS and BRIEF
                MY DAY are the reactor's push-plates, Triage is a link on the Inbox. */}
            <button className={`dock-control ${graphOpen ? "active" : ""}`} onClick={() => setGraphOpen(true)}
              aria-haspopup="dialog" aria-label="Knowledge Graph">
              <span className="dock-art" style={{ "--panel-x": "242.857%" }}><img src={`${ASSETS}/raster/command-console@2x.webp`} alt="" aria-hidden="true" /><DockMech kind="furnace" /></span>
              <span className="dock-label">Knowl{"\u00AD"}edge Graph</span>
              <span className="dock-lamp" />
            </button>
            <a className="dock-control" href={DRIVE_URL} target="_blank" rel="noopener noreferrer" title="Open Google Drive in a new tab">
              <span className="dock-art" style={{ "--panel-x": "342.857%" }}><img src={`${ASSETS}/raster/command-console@2x.webp`} alt="" aria-hidden="true" /><DockMech kind="drive" /></span>
              <span className="dock-label">Google Drive</span>
              <span className="dock-lamp" />
            </a>
            <a className="dock-control" href={FAREHARBOR_URL} target="_blank" rel="noopener noreferrer" title="Open the FareHarbor dashboard in a new tab">
              <span className="dock-art" style={{ "--panel-x": "442.857%" }}><img src={`${ASSETS}/raster/command-console@2x.webp`} alt="" aria-hidden="true" /><DockMech kind="wheel" /></span>
              <span className="dock-label">Fare<wbr />Harbor</span>
              <span className="dock-lamp" />
            </a>
            <button className={`dock-control ${view === "projects" ? "active" : ""}`} onClick={() => setView("projects")}>
              <span className="dock-art" style={{ "--panel-x": "542.857%" }}><img src={`${ASSETS}/raster/command-console@2x.webp`} alt="" aria-hidden="true" /></span>
              <span className="dock-label">Projects</span>
              <span className="dock-lamp" />
            </button>
          </div>
        </div>
        )}
      </div>
      </div>}
      <GraphOverlay open={graphOpen} onClose={closeGraph} />
      <SignalOverlay open={signalOpen} onClose={closeSignal} />
    </div>
  );
}

/* ============================================================
   SMALL PIECES
   ============================================================ */

/* One painted mechanism, put back in motion.
   Every kind here is a masked copy of the tile's OWN pixels — never new geometry
   drawn over them. `pull` is a counter: keying the rotor off it restarts the throw
   on each press without timers, and the falsy first value keeps it still on load. */
function DockMech({ kind, pull }) {
  if (kind === "reactor") return <span className="dock-reactor" aria-hidden="true" />;
  if (kind === "furnace") return <span className="dock-reactor dock-furnace" aria-hidden="true" />;
  if (kind === "drive") return <DrivePlate />;
  return (
    <span className={`dock-mech dock-mech-${kind}`} aria-hidden="true">
      <span key={pull} className={`dock-mech-rotor ${pull ? "run" : ""}`}>
        <img src={`${ASSETS}/raster/command-console@2x.webp`} alt="" aria-hidden="true" />
      </span>
    </span>
  );
}

/* GOOGLE DRIVE — the Triage tile's painted gauge keeps its brass bezel; an opaque
   engraved plate replaces the dial face (it covers the face and its needle whole,
   so nothing painted is ever doubled). The Drive mark is drawn by its shape alone,
   in three warm metals — brass, copper, bronze — because Google's green/yellow/blue
   would break the warmth law (BUILD-PROMPT S3). Geometry, measured on the asset:
   gauge centre panel-local (112.09, 109.98) by fitting the face's edge; the plate's
   edge is r=50.5, inside the dark band at r=47-50 (0% of 1440 samples above
   luminance 110) and just short of the bright brass line at r=52, which frames it. */
function DrivePlate() {
  return (
    <span className="dock-drive" aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <defs>
          <radialGradient id="drvFace" cx="40%" cy="34%" r="70%">
            <stop offset="0" stopColor="#4a3520" /><stop offset=".55" stopColor="#2a1c10" /><stop offset="1" stopColor="#120c06" />
          </radialGradient>
          <linearGradient id="drvBrass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3cf7f" /><stop offset=".5" stopColor="#c89a45" /><stop offset="1" stopColor="#7a5622" /></linearGradient>
          <linearGradient id="drvCopper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0a06a" /><stop offset=".5" stopColor="#c0612c" /><stop offset="1" stopColor="#6e2e10" /></linearGradient>
          <linearGradient id="drvBronze" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e8c48c" /><stop offset=".5" stopColor="#b07a3a" /><stop offset="1" stopColor="#6a4720" /></linearGradient>
        </defs>
        <circle cx="50" cy="50" r="50" fill="url(#drvFace)" />
        {[44, 37, 30].map((r) => <circle key={r} cx="50" cy="50" r={r} fill="none" stroke="rgba(214,179,106,.10)" strokeWidth=".8" />)}
        <g stroke="rgba(0,0,0,.6)" strokeWidth="1.4" strokeLinejoin="round" transform="translate(50 50) scale(1.2) translate(-50 -51)">
          <polygon points="38,24 52,24 34,56 20,56" fill="url(#drvBronze)" transform="translate(4 6)" />
          <polygon points="48,24 62,24 86,66 72,66" fill="url(#drvBrass)" transform="translate(-6 4)" />
          <polygon points="27,58 74,58 68,70 21,70" fill="url(#drvCopper)" transform="translate(2 2)" />
        </g>
      </svg>
      <span className="dock-drive-sheen" />
    </span>
  );
}

/* KNOWLEDGE GRAPH overlay. The alternative uses Brady's supplied Argon
   Universal Responsive Modal v2 presentation for the local Foundry atlas.
   The Works remains a separate tab; the original graph is archived in the docs.
   Escape, close, or the backdrop closes it; focus returns to the existing dock. */
// The 20 subjects and 34 relationships come from Brady's pasted Argon reference.
// This is an illustrative source map, not live telemetry or a second source of
// business facts. Keep the original Foundry and repository ecosystem accessible.
// Neutral descriptions replace the prototype's unverified LIVE/AUTOMATED claims.
const FOUNDRY_NODES = [
  {
    "id": "ROUTER",
    "code": "ROUTER",
    "name": "Source of Truth",
    "domain": "GOVERNANCE",
    "orbit": 0,
    "radius": 56,
    "desc": "Routes a question to its owning source. This map illustrates those relationships; the source documents remain authoritative.",
    "url": "https://docs.google.com/document/d/1AgIxAj0YM8XNTTMHVcJInNAquLKnon-WB4i2DMzTzRQ/edit",
    "angle": 0
  },
  {
    "id": "VOICE",
    "code": "VOICE",
    "name": "Brand Voice",
    "domain": "GOVERNANCE",
    "orbit": 210,
    "radius": 38,
    "desc": "The brand voice and copy standards used when drafting customer-facing material.",
    "angle": -90
  },
  {
    "id": "BUILD",
    "code": "BUILD",
    "name": "Build Standards",
    "domain": "SYSTEMS",
    "orbit": 210,
    "radius": 38,
    "desc": "The shared web-build standards for interfaces, accessibility, reliability, and verification.",
    "url": "https://docs.google.com/document/d/1VfETYcTNktp-6cZLVAHbAUDBmR1NqlwMGCgl2Xo5DY0/edit",
    "angle": -38
  },
  {
    "id": "SITE",
    "code": "SITE",
    "name": "Site / HTML Authority",
    "domain": "CHANNELS",
    "orbit": 210,
    "radius": 38,
    "desc": "The ownership and publishing context for websites and HTML surfaces.",
    "angle": 14
  },
  {
    "id": "AI_OPS",
    "code": "AI OPS",
    "name": "AI Context",
    "domain": "SYSTEMS",
    "orbit": 210,
    "radius": 38,
    "desc": "Shared working context for Brady and the AI tools helping with his projects.",
    "angle": 66
  },
  {
    "id": "OPS",
    "code": "OPS",
    "name": "Operations Context",
    "domain": "BUSINESS",
    "orbit": 210,
    "radius": 38,
    "desc": "The operating context for day-to-day business work.",
    "angle": 118
  },
  {
    "id": "POLICY",
    "code": "POLICY",
    "name": "Policy System",
    "domain": "GOVERNANCE",
    "orbit": 210,
    "radius": 38,
    "desc": "The owning documents for business policies and customer terms.",
    "angle": 170
  },
  {
    "id": "TECH",
    "code": "TECH",
    "name": "Tech Stack Context",
    "domain": "SYSTEMS",
    "orbit": 210,
    "radius": 38,
    "desc": "The technology context and hosting map for sites, services, and integrations.",
    "angle": 222
  },
  {
    "id": "CONSULT",
    "code": "CONSULT",
    "name": "AI Consulting Framework",
    "domain": "VENTURES",
    "orbit": 380,
    "radius": 36,
    "desc": "Frameworks and reference material for AI consulting work.",
    "angle": -115
  },
  {
    "id": "COURSE",
    "code": "COURSE",
    "name": "AI for Everyday Life",
    "domain": "VENTURES",
    "orbit": 380,
    "radius": 36,
    "desc": "Course plans and teaching material for practical AI use.",
    "angle": -65
  },
  {
    "id": "RELAY",
    "code": "RELAY",
    "name": "Agent Relay",
    "domain": "SYSTEMS",
    "orbit": 380,
    "radius": 36,
    "desc": "Cross-agent coordination and handoff context. Messages do not replace the owning sources.",
    "url": "https://docs.google.com/document/d/11WhUOKDqBiERVsf8LbOHJm5k9Fn01IZfOvixhsqo7sc/edit",
    "angle": -28
  },
  {
    "id": "LOGS",
    "code": "LOGS",
    "name": "Handoff Logs",
    "domain": "GOVERNANCE",
    "orbit": 380,
    "radius": 36,
    "desc": "Project handoff records and recorded checkpoints.",
    "url": "https://docs.google.com/document/d/1WVjv426vSaxp6BbQPRXOfifD2UQUJcweT3RB6xp5znE/edit",
    "angle": 5
  },
  {
    "id": "EMBER",
    "code": "EMBER",
    "name": "Ember Mission Control",
    "domain": "SYSTEMS",
    "orbit": 380,
    "radius": 36,
    "desc": "This command center: chat, communications, schedule, projects, and reviewed drafts. Connection status is shown in OPS.",
    "url": "https://ember.baxstarfishing.com",
    "angle": 38
  },
  {
    "id": "COMMS",
    "code": "COMMS",
    "name": "Communication Engine",
    "domain": "CHANNELS",
    "orbit": 380,
    "radius": 36,
    "desc": "Communication context, channel guidance, and reply drafting.",
    "angle": 70
  },
  {
    "id": "ENGINE",
    "code": "ENGINE",
    "name": "Data Engine Handoff",
    "domain": "SYSTEMS",
    "orbit": 380,
    "radius": 36,
    "desc": "The context and handoffs for the business data system.",
    "angle": 102
  },
  {
    "id": "SPEC",
    "code": "SPEC",
    "name": "Booking Behavior Spec",
    "domain": "BUSINESS",
    "orbit": 380,
    "radius": 36,
    "desc": "A reference to the separate booking project\u2019s behavior specification.",
    "angle": 134
  },
  {
    "id": "BOOK",
    "code": "BOOK",
    "name": "Booking App Decisions",
    "domain": "BUSINESS",
    "orbit": 380,
    "radius": 36,
    "desc": "The decision record for the separate booking project.",
    "angle": 165
  },
  {
    "id": "ICE",
    "code": "ICE",
    "name": "Ice Fleet Context",
    "domain": "BUSINESS",
    "orbit": 380,
    "radius": 36,
    "desc": "Operating context for the winter ice-house fleet.",
    "angle": 196
  },
  {
    "id": "PRICE",
    "code": "PRICE",
    "name": "Pricing Engine",
    "domain": "BUSINESS",
    "orbit": 380,
    "radius": 36,
    "desc": "The source documents for current rates and pricing decisions.",
    "angle": 226
  },
  {
    "id": "DIGI",
    "code": "DIGI",
    "name": "Digitized.me System",
    "domain": "VENTURES",
    "orbit": 380,
    "radius": 36,
    "desc": "The Digitized.me concept included in the supplied reference map.",
    "angle": -146
  }
];
const FOUNDRY_LINKS = [
  {
    "source": "ROUTER",
    "target": "VOICE",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "BUILD",
    "type": "FLOW"
  },
  {
    "source": "ROUTER",
    "target": "SITE",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "AI_OPS",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "OPS",
    "type": "FLOW"
  },
  {
    "source": "ROUTER",
    "target": "POLICY",
    "type": "FLOW"
  },
  {
    "source": "ROUTER",
    "target": "TECH",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "CONSULT",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "COURSE",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "RELAY",
    "type": "FLOW"
  },
  {
    "source": "ROUTER",
    "target": "LOGS",
    "type": "RECORDS"
  },
  {
    "source": "ROUTER",
    "target": "EMBER",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "COMMS",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "ENGINE",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "SPEC",
    "type": "FLOW"
  },
  {
    "source": "ROUTER",
    "target": "BOOK",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "ICE",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "PRICE",
    "type": "ROUTES"
  },
  {
    "source": "ROUTER",
    "target": "DIGI",
    "type": "ROUTES"
  },
  {
    "source": "TECH",
    "target": "PRICE",
    "type": "ROUTES"
  },
  {
    "source": "TECH",
    "target": "DIGI",
    "type": "FLOW"
  },
  {
    "source": "VOICE",
    "target": "CONSULT",
    "type": "ROUTES"
  },
  {
    "source": "VOICE",
    "target": "COURSE",
    "type": "ROUTES"
  },
  {
    "source": "BUILD",
    "target": "RELAY",
    "type": "FLOW"
  },
  {
    "source": "BUILD",
    "target": "SITE",
    "type": "ROUTES"
  },
  {
    "source": "SITE",
    "target": "EMBER",
    "type": "ROUTES"
  },
  {
    "source": "AI_OPS",
    "target": "EMBER",
    "type": "FLOW"
  },
  {
    "source": "AI_OPS",
    "target": "COMMS",
    "type": "ROUTES"
  },
  {
    "source": "AI_OPS",
    "target": "RELAY",
    "type": "FLOW"
  },
  {
    "source": "OPS",
    "target": "ENGINE",
    "type": "FLOW"
  },
  {
    "source": "OPS",
    "target": "SPEC",
    "type": "ROUTES"
  },
  {
    "source": "OPS",
    "target": "ICE",
    "type": "ROUTES"
  },
  {
    "source": "POLICY",
    "target": "BOOK",
    "type": "ROUTES"
  },
  {
    "source": "POLICY",
    "target": "PRICE",
    "type": "FLOW"
  }
];

const FOUNDRY_CSS = `
  .ember-alt .kg-sheet { width:min(1920px,100%); height:93vh; height:93dvh; border:1.5px solid #9e7339; border-radius:10px; background:radial-gradient(circle at 40% 52%,#d381511c,#120d09f5 58%,#090604),#0b0805; box-shadow:0 30px 90px #000f,0 0 50px #d9a75a1f,inset 0 0 0 3px #0c0906,inset 0 0 0 4px #d9a75a38; }
  .kg-rivet { position:absolute; width:7px; height:7px; border-radius:50%; background:radial-gradient(circle at 35% 35%,#ffd89b,#785121); box-shadow:0 1px 3px #000e; z-index:3; pointer-events:none; }
  .kg-rivet.tl { top:7px; left:7px; } .kg-rivet.tr { top:7px; right:7px; } .kg-rivet.bl { bottom:7px; left:7px; } .kg-rivet.br { bottom:7px; right:7px; }
  .ember-alt .kg-head { gap:12px; padding:8px 18px; min-height:64px; flex-wrap:nowrap; background:linear-gradient(180deg,#20170ffa,#100b08fa); border-bottom:1px solid #d9a75a57; box-shadow:0 6px 24px #0009; }
  .ember-alt .kg-tabs { flex:none; flex-wrap:nowrap; padding:3px; border:1px solid #9e7339; border-image:none; border-radius:7px; background:#0a0705; box-shadow:inset 0 2px 6px #000e,0 1px 0 #ffd7961f; }
  .ember-alt .kg-tabs .seg { padding:6px 10px; font-size:11px; white-space:nowrap; border:0; border-radius:5px; background:transparent; box-shadow:none; color:#c6b29a; }
  .ember-alt .kg-head .seg.on { background:linear-gradient(180deg,#ff8b73,#e0533c)!important; box-shadow:0 0 12px #fe7d6766,inset 0 1px 1px #fff6; color:#fff; }
  .ember-alt .kg-title { display:flex; flex-direction:column; gap:3px; min-width:0; font:700 clamp(13px,1.3vw,19px)/1.15 var(--ember-font-display); letter-spacing:.07em; color:#f5eadc; white-space:nowrap; }
  .kg-title small { font:9px/1.1 ui-monospace,monospace; letter-spacing:.16em; color:#d9a75a; }
  .kg-title em { font-style:normal; color:#fe7d67; }
  .fa-counts { margin-left:auto; display:flex; align-items:center; gap:14px; padding:6px 10px; border:1px solid #d9a75a29; border-radius:6px; background:#0a0705cc; white-space:nowrap; font:9px ui-monospace,monospace; letter-spacing:.05em; color:#c6b29a; }
  .fa-counts b { font-size:13px; color:#fe7d67; margin-right:4px; }
  .ember-alt .kg-close { margin-left:0; border-radius:6px; }
  .ember-alt .kg-title + .kg-close { margin-left:auto; }
  .fa-control { position:relative; top:0; display:inline-flex; align-items:center; justify-content:center; gap:7px; border:1px solid #9e7339; border-radius:6px; padding:7px 11px; min-height:34px; font-size:11px; font-weight:600; cursor:pointer; white-space:nowrap; }
  .ember-alt :is(.fa-atlas,.kg-head) .fa-control { background:linear-gradient(180deg,#261b12,#140e09); color:#f5eadc; box-shadow:inset 0 1px 0 #ffd7962e,0 2px 5px #0009; }
  .ember-alt :is(.fa-atlas,.kg-head) .fa-control.on { background:linear-gradient(180deg,#ff8b73,#e0533c)!important; border-color:#ffa796; color:#fff; box-shadow:0 0 12px #fe7d6766,inset 0 1px 0 #fff6; }
  .ember-alt :is(.fa-atlas,.kg-head) .fa-control:active:not(:disabled) { box-shadow:inset 0 3px 7px #000b,0 1px 2px #000; }
  .fa-control:disabled { opacity:.45; cursor:default; }
  .fa-motion { flex:none; }
  .fa-led { width:7px; height:7px; border-radius:50%; background:#73614c; }
  .fa-motion[aria-pressed="true"] .fa-led { background:#4ade80; box-shadow:0 0 8px #4ade80; }
  .fa-atlas { height:100%; min-height:0; position:relative; color:#f5eadc; }
  .fa-workspace { display:flex; position:relative; width:100%; height:100%; min-height:0; overflow:hidden; }
  .fa-stage { position:relative; flex:1; min-width:0; height:100%; overflow:hidden; background:radial-gradient(circle at 44% 52%,#fe7d6724, #d381510f 28%,transparent 62%),linear-gradient(#d9a75a06 1px,transparent 1px),linear-gradient(90deg,#d9a75a06 1px,transparent 1px); background-size:100% 100%,48px 48px,48px 48px; }
  .fa-svg { display:block; width:100%; height:100%; padding:65px 5px 64px; touch-action:none; cursor:grab; user-select:none; }
  .fa-svg:active { cursor:grabbing; }
  .fa-filters { position:absolute; top:14px; left:18px; right:379px; z-index:2; display:flex; align-items:center; gap:8px; padding:5px 8px; max-width:100%; border:1px solid #d9a75a57; border-radius:8px; background:#0e0a07e0; box-shadow:0 10px 28px #000b,inset 0 1px 0 #ffd7961f; backdrop-filter:blur(10px); }
  .fa-search { position:relative; flex:0 1 170px; min-width:120px; }
  .fa-search svg { position:absolute; left:8px; top:50%; margin-top:-7px; width:13px; height:13px; color:#d9a75a; pointer-events:none; }
  .fa-search input { width:100%; min-height:34px; padding:5px 8px 5px 26px; background:#0a0705; border:1px solid #d9a75a57; border-radius:6px; color:#f5eadc; font-size:11.5px; box-shadow:inset 0 2px 5px #000d; }
  .fa-search input::placeholder { color:#b09b82; }
  .fa-filter-group { display:flex; flex:1; min-width:0; overflow-x:auto; gap:2px; padding:3px; border:1px solid #9e7339; border-radius:6px; background:#0a0705; scrollbar-width:thin; }
  .ember-alt .fa-filter-group .fa-control { flex:none; font-size:9px; letter-spacing:.03em; text-transform:uppercase; padding:5px 8px; min-height:28px; border:0; background:transparent; box-shadow:none; color:#d4bfa4; }
  .fa-source-picker { display:none; }
  .fa-ring { transform-origin:0 0; animation:faSpin 140s linear infinite; }
  .fa-ring.reverse { animation-direction:reverse; animation-duration:95s; }
  .fa-ring.medium { animation-duration:48s; }
  @keyframes faSpin { to { transform:rotate(360deg); } }
  .fa-pipe-case { fill:none; stroke:#9e733938; stroke-width:4.5; stroke-linecap:round; }
  .fa-pipe { fill:none; stroke:url(#fa-conduit-grad); stroke-width:1.6; stroke-linecap:round; }
  .fa-conduit { transition:opacity .2s; }
  .fa-conduit.selected .fa-pipe-case { stroke:#fe7d6761; stroke-width:6; }
  .fa-conduit.selected .fa-pipe { stroke:#fe7d67; stroke-width:2.5; }
  .fa-flow .fa-pipe { stroke-dasharray:4 7; animation:faFlow 18s linear infinite; }
  @keyframes faFlow { to { stroke-dashoffset:-220; } }
  .fa-node { cursor:pointer; transition:opacity .2s; }
  .fa-node .fa-rim { fill:#110c08; stroke:#9e7339; stroke-width:1.6; }
  .fa-node .fa-face { fill:url(#fa-obsidian); stroke:#d9a75a47; stroke-width:1; }
  .fa-node:hover .fa-rim,.fa-node:focus-visible .fa-rim,.fa-node.selected .fa-rim { stroke:#fe7d67; stroke-width:2.5; }
  .fa-node:focus { outline:none; }
  .fa-code { font:700 10.5px var(--ember-font-display); fill:#f5eadc; text-anchor:middle; letter-spacing:.06em; pointer-events:none; }
  .fa-node-name { font:500 7.5px var(--ember-font-ui); fill:#c4af96; text-anchor:middle; pointer-events:none; }
  .fa-reticle { fill:none; stroke:#fe7d67; stroke-width:1.5; stroke-dasharray:10 6; opacity:.85; animation:faSpin 48s linear infinite; transform-origin:0 0; }
  .fa-controls { position:absolute; left:18px; bottom:18px; z-index:1; display:flex; align-items:center; gap:6px; padding:6px; border:1px solid #d9a75a57; border-radius:7px; background:#0f0a07e6; box-shadow:0 8px 24px #000b; }
  .fa-controls output { font:10px ui-monospace,monospace; color:#d2bca0; min-width:38px; text-align:center; }
  .fa-status { position:absolute; top:70px; left:18px; right:18px; pointer-events:none; font-size:10px; color:#c5ae91; }
  .fa-status.empty { padding:12px; background:#17100bf2; border:1px solid #d9a75a; border-radius:8px; color:#fff1de; font-size:13px; }
  .fa-legend { position:absolute; right:18px; bottom:22px; font:9px ui-monospace,monospace; color:#c5ae91; background:#0f0a07e6; border:1px solid #d9a75a57; padding:8px 12px; border-radius:7px; }
  .fa-legend b { font-weight:400; color:#fe7d67; }
  .fa-inspector { display:flex; flex-direction:column; flex:0 0 345px; min-width:0; min-height:0; margin:14px 16px 14px 0; overflow:hidden; border:1px solid #9e7339; border-radius:8px; background:linear-gradient(180deg,#1a120cf2,#0c0906fa); box-shadow:-12px 0 36px #000b,inset 0 0 0 2px #0b0805; z-index:3; }
  .fa-sheet-toggle { display:none; }
  .fa-inspector-content { display:flex; flex-direction:column; min-height:0; height:100%; }
  .fa-inspector-content[hidden] { display:none; }
  .fa-inspector-head { padding:16px 18px 12px; border-bottom:1px solid #d9a75a29; background:radial-gradient(circle at 85% 15%,#fe7d6724,transparent 60%); }
  .fa-eyebrow { font:10px/1.4 ui-monospace,monospace; letter-spacing:.12em; color:#fe7d67; text-transform:uppercase; }
  .fa-inspector h2 { font:700 19px/1.2 var(--ember-font-display); text-transform:uppercase; letter-spacing:.06em; margin:5px 0 8px; color:#f5eadc; }
  .fa-description { font-size:12px; line-height:1.5; color:#c7b299; margin-bottom:12px; }
  .fa-badges { display:flex; gap:6px; flex-wrap:wrap; }
  .fa-badges span { padding:4px 8px; border:1px solid #d9a75a57; border-radius:4px; background:#d9a75a1a; color:#d9a75a; font:9px ui-monospace,monospace; letter-spacing:.07em; }
  .fa-badges span:first-child { color:#fe7d67; background:#fe7d6726; border-color:#fe7d678c; }
  .fa-actions { display:flex; flex-wrap:wrap; gap:8px; padding:10px 18px; border-bottom:1px solid #d9a75a29; }
  .fa-actions a { flex:1; }
  .fa-relations-title { padding:10px 18px 4px; font:9px ui-monospace,monospace; letter-spacing:.1em; color:#b09b82; }
  .fa-relations { flex:1; min-height:0; overflow-y:auto; overscroll-behavior:contain; padding:4px 10px 12px; }
  .fa-relation { display:flex; justify-content:space-between; align-items:center; gap:8px; width:100%; min-height:40px; padding:8px 10px; margin-bottom:2px; border:1px solid transparent; border-radius:5px; text-align:left; background:transparent; color:#f5eadc; cursor:pointer; font-size:12px; }
  .fa-relation:hover,.fa-relation:focus-visible { border-color:#9e7339; background:#d9a75a14; }
  .fa-relation > span { display:flex; align-items:center; gap:8px; font-weight:600; }
  .fa-pip { width:7px; height:7px; border-radius:50%; flex:none; }
  .fa-relation small { font:9px ui-monospace,monospace; color:#b09b82; }
  .fa-relation small.flow { color:#fe7d67; }
  .fa-note { flex:none; padding:8px 18px; border-top:1px solid #d9a75a29; color:#baa488; font-size:10px; line-height:1.4; }
  .fa-still .fa-ring,.fa-still .fa-reticle,.fa-still .fa-flow .fa-pipe { animation-play-state:paused; }
  @media (max-width:1240px) { .fa-counts { display:none; } .fa-motion { margin-left:auto; } .fa-legend { display:none; } }
  @media (max-width:1024px) {
    .ember-alt .kg-sheet { width:100%; height:100%; }
    .ember-alt .kg-head { display:grid; grid-template-columns:minmax(0,1fr) 44px; gap:7px 10px; padding:8px 12px; }
    .ember-alt .kg-tabs { grid-column:1; grid-row:1; width:fit-content; max-width:100%; }
    .ember-alt .kg-tabs .seg { min-height:44px; padding:6px 10px; }
    .ember-alt .kg-title { grid-column:1; grid-row:2; max-width:calc(100% - 85px); font-size:clamp(11px,2.8vw,16px); white-space:normal; }
    .kg-title small { display:none; }
    .ember-alt .kg-close { grid-column:2; grid-row:1; justify-self:end; }
    .fa-motion { grid-column:1 / -1; grid-row:2; justify-self:end; margin-left:0; min-height:44px; font-size:10px; }
    .fa-filters { left:12px; right:12px; top:10px; flex-wrap:wrap; gap:6px; }
    .fa-search { flex:0 0 135px; min-width:0; }
    .fa-search input { min-height:44px; font-size:12px; }
    .fa-filter-group { border:0; padding:0; }
    .ember-alt .fa-filter-group .fa-control { min-height:44px; padding-inline:10px; }
    .fa-source-picker { display:block; width:100%; }
    .fa-source-picker select { width:100%; padding:8px 10px; min-height:44px; background:#0a0705; color:#f5eadc; border:1px solid #d9a75a57; border-radius:6px; font-size:12px; }
    .fa-svg { padding:126px 4px 154px; }
    .fa-status { top:117px; left:14px; font-size:9px; }
    .fa-controls { bottom:82px; left:12px; }
    .fa-control,.fa-relation { min-height:44px; }
    .fa-inspector { position:absolute; left:0; right:0; bottom:0; width:100%; height:68px; max-height:calc(100% - 12px); flex:none; margin:0; border-radius:14px 14px 0 0; transition:height 220ms ease; }
    .fa-inspector.expanded { height:min(62vh,650px); height:min(62dvh,650px); }
    .fa-sheet-toggle { display:flex; align-items:center; justify-content:space-between; gap:12px; flex:none; width:100%; min-height:66px; padding:16px; border:0; background:radial-gradient(circle at 85% 15%,#fe7d6724,transparent 60%); color:#f5eadc; text-align:left; cursor:pointer; font:700 14px var(--ember-font-display); }
    .fa-sheet-toggle::before { content:""; position:absolute; width:42px; height:4px; top:7px; left:calc(50% - 21px); border-radius:2px; background:#9e7339; }
    .fa-sheet-toggle small { color:#fe7d67; font:10px var(--ember-font-ui); white-space:nowrap; }
    .fa-inspector-content { flex:1; min-height:0; overflow-y:auto; }
    .fa-relations { flex:none; overflow:visible; }
  }
  @media (max-width:360px) { .ember-alt .kg-tabs .seg { font-size:10px; padding:6px 7px; } .ember-alt .kg-title { font-size:11px; } .fa-motion { padding:6px 7px; font-size:9px; } .fa-search { flex-basis:118px; } }
  @media (max-height:600px) and (max-width:1024px) {
    .ember-alt .kg-overlay { padding:6px; }
    .fa-source-picker { display:none; }
    .fa-svg { padding-top:66px; padding-bottom:64px; }
    .fa-status { top:68px; }
    .fa-controls { bottom:66px; }
    .fa-inspector { height:56px; }
    .fa-sheet-toggle { min-height:54px; padding-block:12px; }
  }
  @media (min-width:600px) and (max-height:600px) and (max-width:1024px) {
    .ember-alt .kg-head { display:flex; }
    .ember-alt .kg-title { flex:1; max-width:none; font-size:12px; }
    .fa-motion { margin-left:auto; }
  }
  @media (prefers-reduced-motion:reduce) { .fa-atlas * { animation:none!important; transition:none!important; } }
`;

const FOUNDRY_DOMAINS = ["GOVERNANCE", "BUSINESS", "SYSTEMS", "CHANNELS", "VENTURES"];
// The small domain indicators follow Brady's explicitly supplied Argon v2 colors.
const FOUNDRY_COLORS = { GOVERNANCE:"#fe7d67", SYSTEMS:"#f59e0b", BUSINESS:"#eab308", CHANNELS:"#38bdf8", VENTURES:"#a855f7" };
const FOUNDRY_POINTS = Object.fromEntries(FOUNDRY_NODES.map((n) => {
  const angle = n.angle * Math.PI / 180;
  return [n.id, { ...n, x:n.orbit * Math.cos(angle), y:n.orbit * Math.sin(angle) }];
}));
const FOUNDRY_PATHS = FOUNDRY_LINKS.map((edge) => {
  const a = FOUNDRY_POINTS[edge.source], b = FOUNDRY_POINTS[edge.target];
  const x = a.id === "ROUTER" ? (a.x + b.x) * .52 - (b.y - a.y) * .12 : (a.x + b.x) * .42;
  const y = a.id === "ROUTER" ? (a.y + b.y) * .52 + (b.x - a.x) * .12 : (a.y + b.y) * .42;
  return { ...edge, a, b, x, y, d:`M${a.x} ${a.y} Q${x} ${y} ${b.x} ${b.y}` };
});
const foundryParticlePoint = (p, t) => ({ x:(1-t)**2*p.a.x+2*(1-t)*t*p.x+t*t*p.b.x, y:(1-t)**2*p.a.y+2*(1-t)*t*p.y+t*t*p.b.y });
const foundryCamera = (c) => {
  const scale = Math.max(.5, Math.min(2.6, c.scale));
  return { x:Math.max(-650*scale,Math.min(650*scale,c.x)), y:Math.max(-650*scale,Math.min(650*scale,c.y)), scale };
};

function FoundryAtlas({ motion, reduced }) {
  const [selected, setSelected] = useState("ROUTER");
  const [domain, setDomain] = useState("ALL");
  const [query, setQuery] = useState("");
  const [camera, setCamera] = useState({ x:0, y:0, scale:1 });
  const [expanded, setExpanded] = useState(false);
  const [compact, setCompact] = useState(() => window.matchMedia("(max-width:1024px)").matches);
  const [visible, setVisible] = useState(() => !document.hidden);
  const cameraRef = useRef(camera), pointers = useRef(new Map()), gesture = useRef(null), draggedRef = useRef(false);
  const svgRef = useRef(null), particlesRef = useRef(null), particleClock = useRef(0);
  const setView = (next) => { cameraRef.current = foundryCamera(typeof next === "function" ? next(cameraRef.current) : next); setCamera(cameraRef.current); };
  const inspect = (id) => { setSelected(id); setExpanded(true); };
  useEffect(() => {
    const media = window.matchMedia("(max-width:1024px)");
    const resize = () => { setCompact(media.matches); pointers.current.clear(); gesture.current = null; };
    const visibility = () => { setVisible(!document.hidden); if (document.hidden) { pointers.current.clear(); gesture.current = null; } };
    media.addEventListener("change", resize); document.addEventListener("visibilitychange", visibility);
    return () => { media.removeEventListener("change", resize); document.removeEventListener("visibilitychange", visibility); pointers.current.clear(); };
  }, []);
  const animate = motion && !reduced && visible;
  useEffect(() => {
    if (!animate) return undefined;
    let frame, previous = null;
    const dots = Array.from(particlesRef.current?.children || []);
    const tick = (time) => {
      if (previous !== null) particleClock.current += Math.min(64, time - previous) / 1000;
      previous = time;
      dots.forEach((dot, index) => {
        const p = foundryParticlePoint(FOUNDRY_PATHS[index], (index * .13 + particleClock.current * (.08 + index % 5 * .014)) % 1);
        dot.setAttribute("cx", p.x); dot.setAttribute("cy", p.y);
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [animate]);
  const point = (clientX, clientY) => {
    const matrix = svgRef.current?.getScreenCTM();
    return matrix ? new DOMPoint(clientX, clientY).matrixTransform(matrix.inverse()) : null;
  };
  const zoomTo = (scale, anchor = { x:0, y:0 }) => {
    const c = cameraRef.current, bounded = Math.max(.5, Math.min(2.6, scale)), ratio = bounded / c.scale;
    setView({ scale:bounded, x:anchor.x - (anchor.x - c.x) * ratio, y:anchor.y - (anchor.y - c.y) * ratio });
  };
  useEffect(() => {
    const svg = svgRef.current;
    const wheel = (event) => {
      if (!event.deltaY) return;
      event.preventDefault();
      const anchor = point(event.clientX, event.clientY);
      if (anchor) zoomTo(cameraRef.current.scale * (event.deltaY < 0 ? 1.12 : 1 / 1.12), anchor);
    };
    svg.addEventListener("wheel", wheel, { passive:false });
    return () => svg.removeEventListener("wheel", wheel);
  }, []);
  const beginGesture = () => { gesture.current = { points:[...pointers.current.values()], camera:{ ...cameraRef.current } }; };
  const startPan = (event) => {
    if (event.button !== 0 || pointers.current.size >= 2) return;
    const p = point(event.clientX, event.clientY);
    if (!p) return;
    if (!pointers.current.size) draggedRef.current = false;
    pointers.current.set(event.pointerId, p); beginGesture();
    if (pointers.current.size === 2) draggedRef.current = true;
    (event.target.closest(".fa-node") || event.currentTarget).setPointerCapture(event.pointerId);
  };
  const movePan = (event) => {
    const start = gesture.current;
    if (!start || !pointers.current.has(event.pointerId)) return;
    const p = point(event.clientX, event.clientY); if (!p) return;
    pointers.current.set(event.pointerId, p);
    const now = [...pointers.current.values()];
    if (now.length > 1 || Math.hypot(p.x-start.points[0].x,p.y-start.points[0].y) > 8) draggedRef.current = true;
    if (now.length === 1 && start.points.length === 1) setView({ ...start.camera, x:start.camera.x + p.x - start.points[0].x, y:start.camera.y + p.y - start.points[0].y });
    if (now.length === 2 && start.points.length === 2) {
      const distance = (pts) => Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const center = (pts) => ({ x:(pts[0].x + pts[1].x)/2, y:(pts[0].y + pts[1].y)/2 });
      const oldDistance = distance(start.points); if (oldDistance < 1) return;
      const scale = Math.max(.5, Math.min(2.6, start.camera.scale * distance(now) / oldDistance));
      const from = center(start.points), to = center(now), ratio = scale / start.camera.scale;
      setView({ scale, x:to.x - (from.x - start.camera.x)*ratio, y:to.y - (from.y - start.camera.y)*ratio });
    }
  };
  const endPan = (event) => { if (pointers.current.delete(event.pointerId)) beginGesture(); };
  const reset = () => { setView({ x:0,y:0,scale:1 }); setQuery(""); setDomain("ALL"); setSelected("ROUTER"); setExpanded(false); };
  const selectRelated = (id) => { inspect(id); setQuery(""); setDomain("ALL"); };
  const active = FOUNDRY_POINTS[selected];
  const connected = FOUNDRY_PATHS.filter((p) => p.source === selected || p.target === selected);
  const neighbors = new Set([selected,...connected.map((p) => p.source === selected ? p.target : p.source)]);
  const needle = query.trim().toLowerCase();
  const matches = new Set(FOUNDRY_NODES.filter((n) => (domain === "ALL" || n.domain === domain) && `${n.name} ${n.code} ${n.domain}`.toLowerCase().includes(needle)).map((n) => n.id));
  const filtered = domain !== "ALL" || Boolean(needle);
  const edgeShown = (p) => (p.source === selected || p.target === selected) && (!filtered || matches.has(p.source) || matches.has(p.target));
  return (
    <section className={`fa-atlas ${animate ? "" : "fa-still"}`} aria-label="Knowledge Foundry atlas">
      <div className="fa-workspace">
        <div className="fa-filters">
          <label className="fa-search"><span className="sr-only">Find a source or system</span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && matches.size) inspect([...matches][0]); }} placeholder="Find source or system…" /></label>
          <div className="fa-filter-group" role="group" aria-label="Filter atlas by domain">{["ALL",...FOUNDRY_DOMAINS].map((d) => <button key={d} className={`fa-control ${domain === d ? "on" : ""}`} aria-pressed={domain === d} onClick={() => setDomain(d)}>{d === "ALL" ? "All" : d.toLowerCase()}</button>)}</div>
          <label className="fa-source-picker"><span className="sr-only">Choose a source</span><select value={matches.has(selected) ? selected : ""} onChange={(e) => { if (e.target.value) inspect(e.target.value); }}><option value="" disabled>{matches.size ? "Choose a source…" : "No matching sources"}</option>{FOUNDRY_NODES.filter((n) => matches.has(n.id)).map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select></label>
        </div>
        <div className="fa-stage">
          <svg ref={svgRef} className="fa-svg" viewBox="-560 -450 1120 900" role="group" tabIndex={0} aria-label="Orbital source map. Drag or use arrow keys to pan. Pinch, scroll, or use the zoom controls to resize."
            onPointerDown={startPan} onPointerMove={movePan} onPointerUp={endPan} onPointerCancel={endPan} onLostPointerCapture={endPan}
            onClickCapture={(e) => { if (draggedRef.current) { e.preventDefault(); e.stopPropagation(); draggedRef.current = false; } }}
            onKeyDown={(e) => {
              if (e.target !== e.currentTarget || e.ctrlKey || e.metaKey || e.altKey) return;
              const delta = { ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40] }[e.key];
              if (delta) { e.preventDefault(); setView((c) => ({ ...c,x:c.x+delta[0],y:c.y+delta[1] })); }
              if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomTo(Math.round((cameraRef.current.scale+.2)*10)/10); }
              if (e.key === "-") { e.preventDefault(); zoomTo(Math.round((cameraRef.current.scale-.2)*10)/10); }
              if (e.key === "Home") { e.preventDefault(); reset(); }
            }}>
            <defs>
              <radialGradient id="fa-molten"><stop stopColor="#fff3e0"/><stop offset=".28" stopColor="#fe7d67"/><stop offset=".65" stopColor="#b84a27"/><stop offset="1" stopColor="#1c0d06"/></radialGradient>
              <radialGradient id="fa-obsidian" cx="35%" cy="30%" r="70%"><stop stopColor="#291c12"/><stop offset=".65" stopColor="#120c08"/><stop offset="1" stopColor="#080503"/></radialGradient>
              <linearGradient id="fa-conduit-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop stopColor="#fe7d67" stopOpacity=".95"/><stop offset=".55" stopColor="#d9a75a" stopOpacity=".75"/><stop offset="1" stopColor="#9e7339" stopOpacity=".45"/></linearGradient>
            </defs>
            <g className="fa-viewport" transform={`translate(${camera.x} ${camera.y}) scale(${camera.scale})`}>
              <g className="fa-rings" aria-hidden="true">
                <g className="fa-ring fa-gear"><circle r="380" fill="none" stroke="#d9a75a29" strokeWidth="1.5"/><circle r="392" fill="none" stroke="#d9a75a1c" strokeDasharray="3 9"/></g>
                <g className="fa-ring reverse"><circle r="295" fill="none" stroke="#fe7d671f" strokeDasharray="18 12 4 12"/><circle r="302" fill="none" stroke="#d9a75a2e" strokeWidth="4" strokeDasharray="2 16"/></g>
                <g className="fa-ring medium"><circle r="210" fill="none" stroke="#d9a75a42" strokeWidth="1.5"/><circle r="220" fill="none" stroke="#d9a75a26" strokeWidth="3" strokeDasharray="2 10"/></g>
                <g className="fa-ring reverse"><circle r="112" fill="none" stroke="#fe7d6752" strokeWidth="1.5" strokeDasharray="8 6"/></g>
              </g>
              <g aria-hidden="true">{FOUNDRY_PATHS.map((p) => <g key={`${p.source}-${p.target}`} className={`fa-conduit ${edgeShown(p) && selected !== "ROUTER" ? "selected" : ""} ${p.type !== "ROUTES" ? "fa-flow" : ""}`} opacity={edgeShown(p) ? 1 : .1}><path className="fa-pipe-case" d={p.d}/><path className="fa-pipe" d={p.d}/></g>)}</g>
              <g ref={particlesRef} className="fa-particles" aria-hidden="true">{FOUNDRY_PATHS.map((p,i) => { const initial = foundryParticlePoint(p,(i*.13)%1); return <circle key={`${p.source}-${p.target}`} className="fa-particle" cx={initial.x} cy={initial.y} r={p.type === "ROUTES" ? 2.4 : 3.2} fill={p.type === "ROUTES" ? "#d9a75a" : "#fe7d67"} opacity={edgeShown(p) ? 1 : .1}/>; })}</g>
              <g aria-hidden="true" transform={`translate(${active.x} ${active.y})`}><circle r={active.radius+10} className="fa-reticle"/></g>
              {FOUNDRY_NODES.map(({ id }) => {
                const n = FOUNDRY_POINTS[id], match = matches.has(id), picked = selected === id, router = id === "ROUTER";
                const words = n.name.split(" "), middle = Math.ceil(words.length/2), split = n.name.length > 14 && words.length > 1;
                const lines = split ? [words.slice(0,middle).join(" "),words.slice(middle).join(" ")] : [n.name];
                return <g key={id} data-node-id={id} className={`fa-node ${picked ? "selected" : ""}`} transform={`translate(${n.x} ${n.y})`} opacity={match && (selected === "ROUTER" || neighbors.has(id) || filtered) ? 1 : .18}
                  role="button" tabIndex={match ? 0 : -1} aria-hidden={!match} aria-label={n.name} aria-pressed={picked}
                  onClick={() => { if (match) inspect(id); }} onKeyDown={(e) => { if (match && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); e.stopPropagation(); inspect(id); } }}>
                  <title>{n.name} — {n.domain.toLowerCase()}</title>
                  <circle r={compact ? 62 : n.radius+5} fill="transparent"/>
                  <circle className="fa-rim" r={n.radius}/>
                  {router ? <><circle r={n.radius-6} fill="url(#fa-molten)" opacity=".92"/><circle r={n.radius-14} fill="#140c07" stroke="#d9a75a" strokeWidth="1.2"/><circle cy="-16" r="3.2" fill="#fe7d67"/><text y="1" className="fa-code" style={{fontSize:13}}>ROUTER</text><text y="16" className="fa-node-name" style={{fontSize:8.5}}>Source of Truth</text></> : <><circle className="fa-face" r={n.radius-4}/><circle cy={-n.radius+9} r="2.5" fill={FOUNDRY_COLORS[n.domain]}/><text y={split ? -4 : 0} className="fa-code" style={{fontSize:n.orbit===210?10.5:9.5}}>{n.code}</text>{lines.map((line,i) => <text key={i} y={split ? 8+i*9 : 12} className="fa-node-name">{line}</text>)}</>}
                </g>;
              })}
            </g>
          </svg>
          <p className={`fa-status ${matches.size ? "" : "empty"}`} role="status">{matches.size ? filtered ? `${matches.size} matching sources · select a node or press Enter in search` : "Drag to explore · select a source" : "No matching sources. Clear the search or choose another domain."}</p>
          <div className="fa-controls" role="group" aria-label="Map controls"><button className="fa-control" aria-label="Zoom out" disabled={camera.scale <= .5} onClick={() => zoomTo(Math.round((camera.scale-.2)*10)/10)}>−</button><output aria-label="Map zoom">{Math.round(camera.scale*100)}%</output><button className="fa-control" aria-label="Zoom in" disabled={camera.scale >= 2.6} onClick={() => zoomTo(Math.round((camera.scale+.2)*10)/10)}>+</button><button className="fa-control" onClick={reset}>Reset map</button></div>
          <div className="fa-legend"><b>──</b> authority &nbsp; <b>┄</b> flow / record</div>
        </div>
        <aside className={`fa-inspector ${expanded ? "expanded" : ""}`} aria-label="Selected source">
          <button className="fa-sheet-toggle" aria-expanded={expanded} aria-controls="fa-source-details" aria-label={expanded ? "Hide source details" : "Show source details"} onClick={() => setExpanded((v) => !v)}><span>{active.name}</span><small>{expanded ? "Close details ↓" : "View details ↑"}</small></button>
          <div className="fa-inspector-content" id="fa-source-details" hidden={compact&&!expanded}>
            <div className="fa-inspector-head"><div className="fa-eyebrow">{active.domain} · {active.code}</div><h2>{active.name}</h2><p className="fa-description">{active.desc}</p><div className="fa-badges"><span>REFERENCE MAP</span><span>{connected.length} LINKS</span></div></div>
            <div className="fa-actions">{active.url && <a className="fa-control on" href={active.url} target="_blank" rel="noopener noreferrer">Open source <svg aria-hidden="true" width="10" height="10" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 10 10 2M3 2h7v7"/></svg></a>}<button className="fa-control" onClick={reset}>Focus Router</button></div>
            <div className="fa-relations-title">CONNECTED SYSTEMS · {connected.length} LINKS</div>
            <div className="fa-relations">{connected.map((p) => { const other = FOUNDRY_POINTS[p.source === selected ? p.target : p.source]; return <button className="fa-relation" key={other.id} onClick={() => selectRelated(other.id)}><span><i className="fa-pip" style={{background:FOUNDRY_COLORS[other.domain]}}/>{other.name}</span><small className={p.type === "ROUTES" ? "" : "flow"}>{p.type === "ROUTES" ? "AUTHORITY" : p.type}</small></button>; })}</div>
            <p className="fa-note">Illustrated relationships. Motion is not live activity; source documents remain authoritative.</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

function GraphOverlay({ open, onClose }) {
  const [tab, setTab] = useState("foundry");
  const [motion, setMotion] = useState(true);
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion:reduce)").matches);
  const closeRef = useRef(null);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion:reduce)");
    const change = () => setReduced(media.matches);
    media.addEventListener("change", change);
    return () => media.removeEventListener("change", change);
  }, []);
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    // Everything behind the dialog goes inert: Tab cannot wander onto the dashboard
    // and screen readers stay in the dialog.
    const shell = [...document.querySelectorAll(".ember-shell, .e2")];
    const covered = shell.filter((el) => !el.hasAttribute("inert"));   // a room may already have done it
    covered.forEach((el) => el.setAttribute("inert", ""));
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      covered.forEach((el) => el.removeAttribute("inert"));
      previous?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="kg-overlay" role="dialog" aria-modal="true" aria-label="Knowledge Graph"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="kg-sheet">
        {["tl","tr","bl","br"].map((corner) => <span key={corner} className={`kg-rivet ${corner}`} aria-hidden="true"/>)}
        <div className="kg-head">
          <div className="codex kg-tabs" role="tablist" aria-label="Graph">
            <button role="tab" aria-selected={tab === "foundry"} className={`seg sm ${tab === "foundry" ? "on" : ""}`} onClick={() => setTab("foundry")}>Foundry</button>
            <button role="tab" aria-selected={tab === "works"} className={`seg sm ${tab === "works" ? "on" : ""}`} onClick={() => setTab("works")}>The Works</button>
          </div>
          <span className="kg-title font-display"><small>BAXSTAR EMBER · SOURCE ATLAS</small><span>Knowledge <em>{tab === "foundry" ? "Foundry" : "Graph"}</em></span></span>
          {tab === "foundry" && <><div className="fa-counts"><span><b>{FOUNDRY_NODES.length}</b> NODES</span><span><b>{FOUNDRY_LINKS.length}</b> CONDUITS</span><span><b>{FOUNDRY_DOMAINS.length}</b> DOMAINS</span></div><button className="fa-control fa-motion" aria-pressed={motion&&!reduced} disabled={reduced} onClick={() => setMotion((v) => !v)}><span className="fa-led" aria-hidden="true"/>{reduced ? "Motion reduced" : motion ? "Pause motion" : "Resume motion"}</button></>}
          <button ref={closeRef} type="button" className="kg-close" onClick={onClose} aria-label="Close Knowledge Graph">✕</button>
        </div>
        <div className="kg-body">
          {tab === "foundry" ? <FoundryAtlas motion={motion} reduced={reduced} />
            : <div className="kg-works"><EcoGraph defaultOpen /></div>}
        </div>
      </div>
    </div>
  );
}

function SignalOverlay({ open, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const shell = [...document.querySelectorAll(".ember-shell, .e2")];
    const covered = shell.filter((el) => !el.hasAttribute("inert"));   // a room may already have done it
    covered.forEach((el) => el.setAttribute("inert", ""));
    closeRef.current?.focus();
    // Escape inside the frame is relayed by the page itself (ember-signal-close).
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      covered.forEach((el) => el.removeAttribute("inert"));
      previous?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="kg-overlay sl-overlay" role="dialog" aria-modal="true" aria-label="Signal Log"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="kg-sheet">
        {["tl","tr","bl","br"].map((corner) => <span key={corner} className={`kg-rivet ${corner}`} aria-hidden="true"/>)}
        <div className="kg-head">
          <span className="kg-title font-display"><small>BAXSTAR EMBER · RANKED ATTENTION</small><span>Signal <em>Log</em></span></span>
          <a className="fa-control sl-full" href="signal-log/" target="_blank" rel="noopener noreferrer">Open full page ↗</a>
          <button ref={closeRef} type="button" className="kg-close" onClick={onClose} aria-label="Close Signal Log">✕</button>
        </div>
        <div className="kg-body">
          <iframe className="sl-frame" src="signal-log/index.html" title="Signal Log" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   THE ECOSYSTEM GRAPH — read-only picture of what touches what.

   No graph library. A dependency for one panel is not worth it, and the
   generated index.html must stay self-contained with no CDN (see build.mjs).
   So the layout is ~40 lines of force relaxation below.

   DETERMINISTIC ON PURPOSE. The seed positions come from a golden-angle
   spiral, not Math.random, so the graph draws identically on every render
   and every reload. A graph that rearranges itself each visit is a graph
   Brady has to re-read each visit.
   ============================================================ */

function ecoLayout(nodes, edges, W, H) {
  const N = nodes.length;
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  const GOLDEN = 2.399963229728653;
  const P = nodes.map((n, i) => {
    const a = i * GOLDEN;
    const r = 40 + 210 * Math.sqrt((i + 0.5) / N);
    return { x: W / 2 + r * Math.cos(a), y: H / 2 + r * Math.sin(a), vx: 0, vy: 0 };
  });
  const links = edges
    .map(([a, b]) => [idx.get(a), idx.get(b)])
    .filter(([a, b]) => a !== undefined && b !== undefined);

  /* Repulsion is deliberately ANISOTROPIC. What collides on screen is not the
     circles — those sit ~46px apart — it is the LABELS, which are wide and
     short. Pushing equally in every direction produced a readable ring of dots
     with "baxstar-pontoon" printed straight through "Lakes Golf Sim". Shoving
     harder along x buys the horizontal room a text label actually needs. */
  const XBIAS = 2.35;
  const STEPS = 460;
  for (let it = 0; it < STEPS; it++) {
    const cool = 1 - it / STEPS;
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        let dx = P[i].x - P[j].x, dy = P[i].y - P[j].y;
        let d2 = dx * dx + dy * dy || 0.01;
        if (d2 > 160000) continue;             // ignore far pairs — cheap and harmless
        const d = Math.sqrt(d2), f = 7400 / d2;
        dx /= d; dy /= d;
        P[i].vx += dx * f * XBIAS; P[i].vy += dy * f;
        P[j].vx -= dx * f * XBIAS; P[j].vy -= dy * f;
      }
    }
    for (const [a, b] of links) {
      let dx = P[b].x - P[a].x, dy = P[b].y - P[a].y;
      const d = Math.hypot(dx, dy) || 0.01;
      const f = (d - 125) * 0.045;
      dx /= d; dy /= d;
      P[a].vx += dx * f; P[a].vy += dy * f;
      P[b].vx -= dx * f; P[b].vy -= dy * f;
    }
    for (let i = 0; i < N; i++) {
      P[i].vx += (W / 2 - P[i].x) * 0.0016;
      P[i].vy += (H / 2 - P[i].y) * 0.0022;
      P[i].x += P[i].vx * 0.52 * cool;
      P[i].y += P[i].vy * 0.52 * cool;
      P[i].vx *= 0.8; P[i].vy *= 0.8;
    }
  }

  /* LABEL DE-OVERLAP. The force pass positions circles; what a reader actually
     collides with is the text under them. Estimate each label's box from its
     character count and push overlapping pairs apart along their cheapest axis,
     with a weak spring back to the force solution so the shape of the graph
     survives. Deterministic, like everything above it. */
  const LW = (n) => n.label.length * 6.8 + 14;   // ~10px Inter, measured generously
  const LH = 19;
  const home = P.map((p) => ({ x: p.x, y: p.y }));
  for (let pass = 0; pass < 240; pass++) {
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const need = (LW(nodes[i]) + LW(nodes[j])) / 2 + 6;
        const dx = P[j].x - P[i].x, dy = P[j].y - P[i].y;
        const ox = need - Math.abs(dx), oy = LH - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;        // boxes already clear
        if (ox / need < oy / LH) {               // cheaper to separate sideways
          const push = (ox / 2) * (dx < 0 ? -1 : 1) * 0.6;
          P[i].x -= push; P[j].x += push;
        } else {
          const push = (oy / 2) * (dy < 0 ? -1 : 1) * 0.6;
          P[i].y -= push; P[j].y += push;
        }
      }
    }
    for (let i = 0; i < N; i++) {                // weak pull home keeps the shape
      P[i].x += (home[i].x - P[i].x) * 0.015;
      P[i].y += (home[i].y - P[i].y) * 0.015;
    }
  }

  // Fit whatever shape it settled into back inside the viewBox.
  const pad = 58;
  const xs = P.map((p) => p.x), ys = P.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const s = Math.min((W - 2 * pad) / (maxX - minX || 1), (H - 2 * pad) / (maxY - minY || 1));
  const ox = pad + ((W - 2 * pad) - (maxX - minX) * s) / 2;
  const oy = pad + ((H - 2 * pad) - (maxY - minY) * s) / 2;
  return nodes.map((n, i) => ({
    ...n,
    x: ox + (P[i].x - minX) * s,
    y: oy + (P[i].y - minY) * s,
  }));
}

/* Solved once when the module loads, not per render. The inputs are module
   constants, so there is nothing to recompute — and doing it here keeps the
   component down to plain useState, which matters: build.mjs and
   sync-standalone.py both match the React import line as an exact string and
   abort if a new hook has to be added to it. */
const ECO_W = 1460, ECO_H = 760;
const ECO_PLACED = ecoLayout(ECO_NODES, ECO_EDGES, ECO_W, ECO_H);
const ECO_BY_ID = new Map(ECO_PLACED.map((n) => [n.id, n]));
const ECO_COLOR = new Map(ECO_GROUPS.map((g) => [g.id, g.color]));
/* Who each node touches — powers the highlight and the detail line. */
const ECO_NEAR = (() => {
  const m = new Map(ECO_NODES.map((n) => [n.id, new Set()]));
  for (const [a, b] of ECO_EDGES) {
    if (m.has(a) && m.has(b)) { m.get(a).add(b); m.get(b).add(a); }
  }
  return m;
})();

function EcoGraph({ defaultOpen = false } = {}) {
  /* Hover and pin are SEPARATE. Collapsing them into one "selected" id looks
     tempting and is wrong: on a desktop the pointer is already inside the node
     when the click lands, so a single toggling id gets set by mouseenter and
     immediately cleared by the click — clicking would do nothing at all.
     Hover peeks, click pins, and a pin survives the pointer leaving. */
  const [hover, setHover] = useState(null);
  const [pin, setPin] = useState(null);
  const [only, setOnly] = useState(null);    // group id isolated via the legend

  const sel = pin || hover;
  const colorOf = (g) => ECO_COLOR.get(g) || "var(--brass)";
  const active = sel ? ECO_BY_ID.get(sel) : null;
  const near = sel ? ECO_NEAR.get(sel) : null;
  const dimmed = (n) => (only && n.g !== only) || (sel && n.id !== sel && !near.has(n.id));

  return (
    <details className="eco-rail panel reveal" style={{ animationDelay: "0.62s" }} open={defaultOpen || undefined}>
      <summary className="eco-head">
        <img src={`${ASSETS}/svg/ornaments/pipe-junction.svg`} alt="" width="12" height="12" aria-hidden="true" />
        <span className="font-mono-x text-[9px] tracking-[0.28em]" style={{ color: "var(--brass)" }}>THE WORKS</span>
        <span className="eco-count font-mono-x">{ECO_NODES.length} PARTS · {ECO_EDGES.length} LINKS</span>
      </summary>

      <div className="eco-legend">
        {ECO_GROUPS.map((g) => (
          <button
            key={g.id}
            className={`eco-key ${only === g.id ? "on" : ""}`}
            onClick={() => { setOnly(only === g.id ? null : g.id); setPin(null); setHover(null); }}
          >
            <span className="eco-dot" style={{ background: g.color }} />
            {g.label}
          </button>
        ))}
        {(only || sel) && (
          <button className="eco-key reset" onClick={() => { setOnly(null); setPin(null); setHover(null); }}>Reset</button>
        )}
      </div>

      <div className="eco-scroll">
        <svg className="eco-svg" viewBox={`0 0 ${ECO_W} ${ECO_H}`} role="img"
          aria-label="Map of Brady's sites, repos, services and sources of truth, and how they connect">
          <g>
            {ECO_EDGES.map(([a, b], i) => {
              const na = ECO_BY_ID.get(a), nb = ECO_BY_ID.get(b);
              if (!na || !nb) return null;
              const lit = sel && (a === sel || b === sel);
              const off = (only && na.g !== only && nb.g !== only) || (sel && !lit);
              return (
                <line key={i} x1={na.x} y1={na.y} x2={nb.x} y2={nb.y}
                  // Visible at rest (Brady, 2026-10-15): dark brass at 34% was invisible
                  // on near-black until a hover lit it, so the map read as loose dots.
                  stroke={lit ? colorOf(active.g) : "var(--ember-brass)"}
                  strokeWidth={lit ? 1.9 : 1.25}
                  opacity={off ? 0.1 : lit ? 0.95 : 0.6} />
              );
            })}
          </g>
          <g>
            {ECO_PLACED.map((n) => {
              const core = n.id === "ember";
              const r = core ? 17 : n.g === "business" ? 11 : 8;
              const off = dimmed(n);
              const c = colorOf(n.g);
              return (
                <g key={n.id} className="eco-node" opacity={off ? 0.2 : 1}
                  onMouseEnter={() => setHover(n.id)}
                  onMouseLeave={() => setHover((h) => (h === n.id ? null : h))}
                  onClick={() => setPin((q) => (q === n.id ? null : n.id))}
                  role="button" tabIndex={0}
                  onFocus={() => setHover(n.id)}
                  onBlur={() => setHover((h) => (h === n.id ? null : h))}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPin((q) => (q === n.id ? null : n.id)); } }}>
                  {/* Named with SVG's own <title> rather than aria-label. The
                      dashboard smoke test reads any aria-label containing
                      "Voice" as a surviving voice control, and one of these
                      nodes is the Brand Voice doc — and <title> is the correct
                      SVG naming idiom regardless. */}
                  <title>{`${n.label} — ${n.note}`}</title>
                  {/* Invisible, finger-sized hit target. The painted circle is
                      about 11px across on a phone — too small to tap, and small
                      enough that the centre of this group's bounding box (which
                      includes the label beneath) lands OUTSIDE it, so a tap or a
                      synthetic click missed the node entirely. Verified on a
                      390px viewport before this was added. */}
                  <circle cx={n.x} cy={n.y} r={Math.max(r + 16, 26)} fill="transparent" />
                  {(core || n.id === sel) && (
                    <circle cx={n.x} cy={n.y} r={r + 9} fill={c} opacity={0.14} />
                  )}
                  <circle cx={n.x} cy={n.y} r={r} fill="#100D0A" stroke={c}
                    strokeWidth={n.id === sel ? 3 : core ? 2.5 : 1.6} />
                  {core && <circle cx={n.x} cy={n.y} r={r - 6} fill={c} opacity={0.85} />}
                  <text x={n.x} y={n.y + r + 13} textAnchor="middle"
                    className={core ? "eco-label core" : "eco-label"}
                    fill={n.id === sel ? "var(--ink)" : core ? c : "var(--ink-dim)"}>
                    {n.label}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="eco-detail">
        {active ? (
          <>
            <span className="eco-detail-name" style={{ color: colorOf(active.g) }}>{active.label}</span>
            <span className="eco-detail-note">{active.note}</span>
            <span className="eco-detail-meta font-mono-x">
              {near.size} {near.size === 1 ? "LINK" : "LINKS"}
            </span>
            {pin === active.id && (
              <button className="eco-detail-open" onClick={() => setPin(null)}>pinned — tap to release</button>
            )}
            {active.url && (
              <a href={active.url} target="_blank" rel="noopener noreferrer" className="eco-detail-open">open ↗</a>
            )}
          </>
        ) : (
          <span className="eco-detail-note">
            Hover or tap any part to trace what it touches. Tap a colour to isolate that layer.
          </span>
        )}
      </div>
    </details>
  );
}

function Panel({ notch, title, count, countColor, children, delay, grow, scroll = true, codexCount, gauge, action }) {
  return (
    <div className={`panel reveal flex flex-col px-5 py-4 ${grow ? "flex-1" : ""}`} style={{ animationDelay: delay, minHeight: 0 }}>
      <span className={`notch ${notch}`} />
      <div className="mb-2.5 flex items-center justify-between">
        <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
          <h3 className="font-display text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: "var(--ink-dim)" }}>{title}</h3>
          {action}
        </span>
        <span className="flex items-center gap-2">
          {gauge != null && (
            <span className="gauge-wrap" aria-hidden="true">
              <img src={`${ASSETS}/svg/controls/gauge-face.svg`} alt="" />
              <img src={`${ASSETS}/svg/controls/gauge-needle.svg`} alt="" className="gauge-needle"
                style={{ transform: `rotate(${(-52 + Math.max(0, Math.min(1, gauge)) * 104).toFixed(1)}deg)` }} />
            </span>
          )}
          {codexCount ? (
            <span className="codex font-mono-x text-[10px] font-semibold" style={{ color: countColor }}>{count}</span>
          ) : (
            <span className="font-mono-x rounded-full border px-2.5 py-0.5 text-[10px] font-semibold"
              style={{ color: countColor, borderColor: "var(--line)", background: "rgba(255,90,60,.06)" }}>
              {count}
            </span>
          )}
        </span>
      </div>
      <div className={`flex min-h-0 flex-1 flex-col ${scroll ? "overflow-y-auto" : ""}`}>{children}</div>
    </div>
  );
}

/* The right-hand mono tag was sized for "SLIP 3" and "4 GUESTS". Live calendar
   details are sentences ("Verify https://… loads over…"), and a non-shrinking tag
   squeezed the title to one word per line (Brady, 2026-10-23). Short details stay
   as the tag; anything longer wraps on its own line under the title. */
const ROW_TAG_MAX = 22;
/* Source links on the OPS rows (2026-10-23). The model hands back a Gmail message id
   and a Calendar htmlLink; the page builds the Gmail URL itself from an id that looks
   like one, and accepts a Calendar link only on Google's own calendar hosts. Anything
   else renders no link at all — a hostile value can never become a clickable href. */
function gmailLink(id) {
  return typeof id === "string" && /^[A-Za-z0-9_-]{6,64}$/.test(id) ? `https://mail.google.com/mail/u/0/#all/${id}` : null;
}
function calendarLink(link) {
  try {
    const u = new URL(String(link || ""));
    if (u.protocol !== "https:") return null;
    if (u.hostname === "calendar.google.com" || (u.hostname === "www.google.com" && u.pathname.startsWith("/calendar/"))) return u.href;
  } catch (e) { /* not a URL */ }
  return null;
}
// A dead connector says so in its own panel, with the one action that fixes it.
function OfflineFeed({ label, what, status, kept, busy, onReconnect }) {
  const issue = status?.issue;
  return (
    <div className="feed-offline" role="status" data-feed-offline={label.toLowerCase()}>
      <p><strong>{label} is offline</strong>{issue ? ` — ${CONNECTOR_ISSUE_TEXT[issue]}` : ""}.
        {status?.failure ? ` Last attempt: ${CONNECTOR_FAILURE_TEXT[status.failure]}.` : ""}</p>
      <p>{kept ? `Showing the last ${what} Ember synced, not a fresh read.` : `No ${what} were loaded. Nothing here is current customer activity.`}</p>
      {RECONNECTABLE.has(issue) && (
        <button type="button" className="chip solid" disabled={busy} onClick={onReconnect}>
          {busy ? "Opening sign-in…" : `Reconnect ${label === "Quo" ? "Quo" : "Google"}`}
        </button>
      )}
    </div>
  );
}

function SampleNote({ what }) {
  return <p className="feed-sample" data-feed-sample={what}>Sample {what}, not real customers. Live {what} load on SYNC.</p>;
}

function SourceLink({ href, label }) {
  if (!href) return null;
  return <a className="row-open" href={href} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>{label} ↗</a>;
}

function Row({ who, when, children, onClick, selected }) {
  const tag = typeof when === "string" && when.length <= ROW_TAG_MAX;
  return (
    <div className={`ember-row border-b py-2.5 last:border-none ${onClick ? "row-sel" : ""} ${selected ? "row-on" : ""}`}
      style={{ borderColor: "rgba(255,90,60,.09)" }} onClick={onClick} tabIndex={onClick ? 0 : undefined} onKeyDown={e => { if (onClick && e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onClick(); } }}>
      <div className="flex items-baseline justify-between gap-3">
        <span className="row-title min-w-0 text-[13px] font-semibold">{who}</span>
        {when && tag && <span className="font-mono-x shrink-0 text-[9.5px]" style={{ color: "var(--ink-faint)" }}>{when}</span>}
      </div>
      {when && !tag && <p className="row-note">{when}</p>}
      {children}
    </div>
  );
}

function Odometer({ value }) {
  return (
    <div className="odometer" aria-label={`Today's revenue ${value}`}>
      {String(value).split("").map((char, i) => (
        <span key={`${char}-${i}`} className={`odo-cell ${char === "," || char === "." ? "punct" : ""}`}>{char}</span>
      ))}
    </div>
  );
}

function Badge({ label }) {
  return (
    <span className="badge-pulse inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-semibold"
      style={{ background: "rgba(255,191,94,0.08)", border: "1px solid rgba(255,191,94,0.35)", color: "var(--ember-amber)" }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: "var(--ember-amber)", boxShadow: "0 0 8px var(--ember-amber)" }} />
      {label}
    </span>
  );
}

/* ================= MISSION CONTROL (ported from mission-control-draft) =================
   The terminal/Codex line built this view on a fork; the voice commits riding with it
   were superseded by the ear machine, but the view itself is the product Brady uses.
   Ported onto main so both AI lines finally build one codebase. */
const MC_KEY = "ember-mc";
const MC_CHANGED = "ember:mc-updated";
const MC_STATUSES = ["active", "blocked", "parked", "frozen"];
const mcUid = () => Math.random().toString(36).slice(2, 9);
const mcToday = () => { try { return new Date().toISOString().slice(0, 10); } catch (e) { return ""; } };
const mcNum = (x) => { const n = Number(x); return isFinite(n) ? n : 0; };

function mcDefaults() {
  const d = mcToday();
  const dom = (() => { try { return new Date().getDate(); } catch (e) { return 15; } })();
  return {
    zap: { used: null, allowance: PROJECTS_META.zapierTasks.cap, dayOfCycle: dom, daysInCycle: 30 },
    projects: [
      { id: mcUid(), name: "Baxstar Ember", pct: 97, status: "active", revenue: false, sessions: 1, hours: 2, next: "Verify desktop dashboard and chat reliability; voice probe pending Mac verification", updated: d,
        links: [
          { id: mcUid(), label: "app", url: "https://ember.baxstarfishing.com" },
          { id: mcUid(), label: "repo", url: "https://github.com/baxstarcode/baxstar-ember" },
          { id: mcUid(), label: "cloudflare", url: "https://dash.cloudflare.com/?to=/:account/workers-and-pages" },
        ],
        tasks: [{ id: mcUid(), text: "Caption HEIC + Drive outbox", done: true }, { id: mcUid(), text: "Mission Control view", done: false }] },
      { id: mcUid(), name: "Pontoon check-in", pct: 85, status: "active", revenue: true, sessions: 1, hours: 2, next: "Close multi-tab queue TOCTOU", updated: d,
        links: [], tasks: [{ id: mcUid(), text: "Sync-truth v8 live", done: true }] },
      { id: mcUid(), name: "Caption Studio (Ember)", pct: 70, status: "active", revenue: true, sessions: 2, hours: 4, next: "Verify protected Drive outbox gateway", updated: d,
        links: [{ id: mcUid(), label: "studio", url: "https://ember.baxstarfishing.com" }], tasks: [] },
      { id: mcUid(), name: "Open-water page", pct: 90, status: "blocked", revenue: true, sessions: 1, hours: 1, next: "Brady re-paste + publish in Wix", updated: d,
        links: [{ id: mcUid(), label: "wix editor", url: "https://manage.wix.com/" }], tasks: [] },
    ],
    decisions: [
      { id: mcUid(), text: "Turn the Caption → IG Zap ON (throwaway test first)", done: false },
      { id: mcUid(), text: "Verify the protected Drive-outbox gateway", done: false },
      { id: mcUid(), text: "Verify dashboard data and connector status", done: false },
    ],
  };
}

// Validate fields that the board renders, preserving unknown metadata. Missing
// optional lists in older records are supported; malformed lists are never reset.
function mcNormalize(record) {
  const object = (v) => v && typeof v === "object" && !Array.isArray(v);
  const fail = () => { throw new Error("Saved Mission Control data is unreadable. Nothing was overwritten; your task draft is still here."); };
  const textFields = (v, fields) => fields.forEach((k) => { if (v[k] != null && typeof v[k] !== "string") fail(); });
  const numbers = (v, fields) => fields.forEach((k) => {
    if (v[k] != null && !(typeof v[k] === "number" || typeof v[k] === "string")) fail();
    if (v[k] != null && !Number.isFinite(Number(v[k]))) fail();
  });
  const list = (items, normalize) => {
    if (items == null) return [];
    if (!Array.isArray(items)) fail();
    const ids = new Set();
    return items.map((v) => {
      if (!object(v) || !(typeof v.id === "string" && v.id || typeof v.id === "number" && Number.isFinite(v.id)) || ids.has(String(v.id))) fail();
      ids.add(String(v.id));
      return normalize(v);
    });
  };
  const task = (v) => {
    textFields(v, ["text", "due", "details", "source"]);
    if (v.done != null && typeof v.done !== "boolean") fail();
    return { ...v, text: v.text ?? "", done: v.done ?? false };
  };
  if (!object(record) || !Array.isArray(record.projects)) fail();
  if (record.zap != null && !object(record.zap)) fail();
  const zap = record.zap ?? mcDefaults().zap;
  numbers(zap, ["used", "allowance", "dayOfCycle", "daysInCycle"]);
  const projects = list(record.projects, (p) => {
    textFields(p, ["name", "next", "status"]);
    numbers(p, ["pct", "sessions", "hours"]);
    return { ...p, name: p.name ?? "", next: p.next ?? "", tasks: list(p.tasks, task), links: list(p.links, (l) => {
      textFields(l, ["label", "url"]);
      return { ...l, label: l.label ?? "", url: l.url ?? "" };
    }) };
  });
  return { ...record, zap, projects, decisions: list(record.decisions, task) };
}

// IndexedDB owns the canonical board after the first successful edit. Comparing
// a revision and writing its replacement in ONE readwrite transaction is atomic
// across tabs; a Web Lock around localStorage is not (its cached reads can lag).
// The original localStorage key stays untouched as a recovery copy. Old builds
// can still write that copy, but can never replace the canonical board.
function missionTransaction(mode, transform) {
  return new Promise((resolve, reject) => {
    let db, tx, result, failure, finished = false;
    const finish = (error) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      db?.close();
      error ? reject(error) : resolve(result);
    };
    const timer = setTimeout(() => {
      failure = new Error("Browser storage did not respond. Keep this tab open and retry saving.");
      if (tx) { try { tx.abort(); } catch { /* Already complete. */ } }
      finish(failure);
    }, 10000);
    try {
      const open = indexedDB.open("ember-local", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("boards");
      open.onerror = () => finish(open.error || new Error("Browser storage is unavailable."));
      open.onblocked = () => finish(new Error("Another Ember tab is blocking storage. Close older tabs and retry."));
      open.onsuccess = () => {
        db = open.result;
        if (finished) { db.close(); return; }
        try {
          tx = db.transaction("boards", mode);
          tx.oncomplete = () => finish(); // A successful put alone is NOT a commit.
          tx.onabort = () => finish(failure || tx.error || new Error("The board save was interrupted."));
          const store = tx.objectStore("boards");
          const get = store.get(MC_KEY);
          get.onsuccess = () => {
            try {
              const head = get.result;
              if (head !== undefined && (!head || head.format !== 1 || !Number.isSafeInteger(head.revision) || head.revision < 1 ||
                  typeof head.raw !== "string" || !(head.legacyRaw === null || typeof head.legacyRaw === "string"))) {
                throw Object.assign(new Error("Saved Mission Control data is unreadable. Nothing was overwritten; your task draft is still here."), { code: "read" });
              }
              let legacyCurrent, legacyReadable = true;
              try { legacyCurrent = window.localStorage.getItem(MC_KEY); }
              catch (error) { if (!head) throw error; legacyReadable = false; }
              const snapshot = head ? { ...head, legacyCurrent, legacyReadable,
                legacyChanged: legacyReadable && head.legacyRaw !== legacyCurrent } :
                { revision: 0, raw: legacyCurrent, legacyRaw: legacyCurrent, legacyCurrent, legacyReadable, legacyChanged: false };
              const change = transform?.(snapshot);
              result = snapshot;
              if (change) {
                if (mode !== "readwrite" || typeof change.raw !== "string" || snapshot.revision >= Number.MAX_SAFE_INTEGER) throw new Error("Invalid board save.");
                const next = { format: 1, revision: snapshot.revision + 1, raw: change.raw,
                  legacyRaw: Object.hasOwn(change, "legacyRaw") ? change.legacyRaw : snapshot.legacyRaw };
                store.put(next, MC_KEY);
                result = { ...snapshot, ...next, legacyChanged: legacyReadable && next.legacyRaw !== legacyCurrent };
              }
            } catch (error) { failure = error; tx.abort(); }
          };
        } catch (error) { finish(error); }
      };
    } catch (error) { finish(error); }
  });
}
const readMissionSnapshot = () => missionTransaction("readonly");
const updateMissionSnapshot = (transform) => missionTransaction("readwrite", transform);
const mcSameVersion = (a, b) => a.revision === b.revision && a.raw === b.raw;
const mcConflict = () => Object.assign(new Error("Saved data changed in another tab or tool. Your draft is still here."), { code: "conflict" });
async function mcRead() {
  const snapshot = await readMissionSnapshot();
  return { ...snapshot, record: snapshot.raw === null ? mcDefaults() : mcNormalize(JSON.parse(snapshot.raw)) };
}
function mcNotify() {
  window.dispatchEvent(new CustomEvent(MC_CHANGED));
  try {
    const channel = new BroadcastChannel(MC_KEY);
    channel.postMessage("changed"); channel.close();
  } catch { /* Focus/pageshow still refresh; transactions protect every write. */ }
}

// Keep ordering with older clients where possible. IndexedDB, not this lock,
// enforces the revision check even when Web Locks are unavailable.
const mcWriteLock = (write) => navigator.locks?.request ? navigator.locks.request(MC_KEY, write) : Promise.resolve().then(write);

async function mcSaveTaskDraft(draft) {
  await mcWriteLock(() => updateMissionSnapshot((snapshot) => {
    let record;
    try { record = snapshot.raw === null ? mcDefaults() : mcNormalize(JSON.parse(snapshot.raw)); }
    catch { throw Object.assign(new Error("Cannot read saved Mission Control data. Nothing was overwritten; your task draft is still here."), { code: "read" }); }
    const projects = [...record.projects];
    let index = projects.findIndex((p) => typeof p?.name === "string" && p.name.trim().toLowerCase() === "baxstar ember");
    if (index < 0) {
      index = projects.length;
      projects.push({ ...mcDefaults().projects[0], tasks: [] });
    }
    const project = projects[index];
    const tasks = project.tasks;
    // A draft carries one ID through review and save, making double clicks harmless.
    if (tasks.some((task) => task.id === draft.id)) return;
    projects[index] = {
      ...project, updated: mcToday(),
      tasks: [...tasks, { id: draft.id, text: draft.title.trim(), done: false, due: draft.due.trim(), details: draft.details.trim(), source: draft.source, localOnly: true }],
    };
    const next = { ...record, projects };
    return { raw: JSON.stringify(next) };
  })).catch((error) => { throw error.code === "read" ? error : new Error("Could not save locally. Check this browser's storage; your task draft is still here."); });
  mcNotify();
}

function MissionControl({ active, onActivate }) {
  const [state, setState] = useState({ raw: null, revision: 0, record: null, dirty: false, loading: true, problem: "" });
  const stateRef = useRef(state);
  const savingRef = useRef(false);
  const mountedRef = useRef(true);
  const readSequence = useRef(0);
  const [confirmLoad, setConfirmLoad] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [openRows, setOpenRows] = useState({});
  const update = (next) => { stateRef.current = next; if (mountedRef.current) setState(next); };
  const loadSaved = async () => {
    const before = stateRef.current, sequence = ++readSequence.current;
    try {
      const next = await mcRead();
      // Reading storage must never replace typing that happened while it waited.
      if (sequence !== readSequence.current || stateRef.current !== before || !mountedRef.current) return;
      update({ ...next, dirty: false, loading: false, problem: "" });
      setConfirmLoad(false); setDownloadError("");
    } catch { if (sequence === readSequence.current && stateRef.current === before) update({ ...before, loading: false, problem: "read" }); }
  };
  const refresh = async () => {
    if (savingRef.current || document.visibilityState === "hidden") return;
    const before = stateRef.current, sequence = ++readSequence.current;
    try {
      const next = await mcRead();
      if (sequence !== readSequence.current || stateRef.current !== before || !mountedRef.current) return;
      if (!before.dirty) update({ ...next, dirty: false, loading: false, problem: "" });
      else if (!mcSameVersion(next, before)) update({ ...before, legacyChanged: next.legacyChanged, problem: "conflict" });
    } catch { if (sequence === readSequence.current && stateRef.current === before) update({ ...before, loading: false, problem: "read" }); }
  };
  const save = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      while (stateRef.current.dirty && stateRef.current.record && stateRef.current.problem !== "conflict") {
        let written;
        const next = await mcWriteLock(() => updateMissionSnapshot((snapshot) => {
          const current = stateRef.current;
          if (!current.dirty || current.problem === "conflict") return null;
          if (!mcSameVersion(snapshot, current)) throw mcConflict();
          written = current;
          return { raw: JSON.stringify(current.record) };
        }));
        if (!written) break;
        const latest = stateRef.current;
        // Only the captured draft committed. Carry later typing forward and save
        // it against the new revision; never mark that newer work saved early.
        update({ ...latest, ...next, record: latest.record, dirty: latest.record !== written.record, problem: "" });
        mcNotify();
      }
    } catch (error) { update({ ...stateRef.current, problem: error.code === "conflict" ? "conflict" : "save" }); }
    finally { savingRef.current = false; }
  };
  const change = (key, fn) => {
    const current = stateRef.current;
    if (!current.record) return;
    update({ ...current, record: { ...current.record, [key]: fn(current.record[key]) }, dirty: true });
    void save();
  };
  const setZap = (fn) => change("zap", fn);
  const setProjects = (fn) => change("projects", fn);
  const setDecisions = (fn) => change("decisions", fn);
  const download = async (older = false) => {
    try {
      const current = stateRef.current;
      const content = older ? window.localStorage.getItem(MC_KEY) : current.dirty ? JSON.stringify(current.record, null, 2) : (await readMissionSnapshot()).raw;
      if (content === null) throw new Error("No saved data");
      const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url; link.download = `ember-mission-${mcToday()}.json`;
      document.body.appendChild(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDownloadError("");
    } catch { setDownloadError("Could not download a copy. Keep this tab open and try again."); }
  };
  const keepCurrent = async () => {
    const before = stateRef.current;
    if (before.dirty || savingRef.current) return;
    try {
      const next = await mcWriteLock(() => updateMissionSnapshot((snapshot) => {
        if (!mcSameVersion(snapshot, before)) throw mcConflict();
        if (!snapshot.legacyReadable || snapshot.raw === null) throw new Error("Cannot read the older copy.");
        return { raw: snapshot.raw, legacyRaw: snapshot.legacyCurrent };
      }));
      const latest = stateRef.current;
      if (mcSameVersion(latest, before)) update({ ...latest, ...next, record: latest.record });
      mcNotify();
    } catch { update({ ...stateRef.current, problem: "read" }); }
  };
  useEffect(() => {
    mountedRef.current = true;
    void loadSaved();
    const onStorage = (event) => {
      if (event.type === "storage" && (event.key !== MC_KEY && event.key !== null || event.storageArea && event.storageArea !== window.localStorage)) return;
      void refresh();
    };
    const warnUnsaved = (event) => {
      if (!stateRef.current.dirty) return;
      event.preventDefault(); event.returnValue = "";
    };
    let channel;
    try { channel = new BroadcastChannel(MC_KEY); channel.onmessage = refresh; } catch { /* Optional wake-up only. */ }
    window.addEventListener(MC_CHANGED, refresh);
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("beforeunload", warnUnsaved);
    return () => {
      mountedRef.current = false; channel?.close();
      window.removeEventListener(MC_CHANGED, refresh); window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", refresh); window.removeEventListener("pageshow", refresh);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("beforeunload", warnUnsaved);
    };
  }, []);

  const notice = <div className={`mc-save-note ${state.problem ? "problem" : ""}`}>
    <p role={state.problem ? "alert" : "status"}>
      {state.loading ? "Reading saved board…" : state.problem === "read" ? `Cannot read saved Mission Control data. Nothing was overwritten.${state.dirty ? " Your unsaved edits are still in this tab." : " Try reading again or download the saved data for recovery."}` :
       state.problem === "conflict" ? "Saved data changed in another tab or tool. Your unsaved edits are still here; neither version was overwritten." :
       state.problem === "save" ? "Could not save on this device. Your edits are only in this tab. Keep it open, retry saving, or download a copy." :
       state.dirty ? "Saving on this device…" : state.raw === null ? "Starter board · edits save on this device." : "Saved on this device."}
    </p>
    {state.problem && <div className="mt-2 flex flex-wrap gap-2">
      {state.dirty && state.problem !== "conflict" && <button className="chip solid" onClick={save}>Retry save</button>}
      {!state.dirty && <button className="chip solid" onClick={loadSaved}>Try reading again</button>}
      <button className="chip ghost" onClick={() => download()}>{state.dirty ? "Download my edits" : "Download saved data"}</button>
      {state.problem === "read" && !state.record && <button className="chip ghost" onClick={() => download(true)}>Download previous board copy</button>}
      {state.dirty && <button className="chip ghost" onClick={() => setConfirmLoad(true)}>Load saved version</button>}
    </div>}
    {state.legacyChanged && <div className="mt-2" role="status">
      <p>An older Ember tab changed the previous board copy. Your current board is safe. Close older tabs, then download their copy if you need those edits.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="chip ghost" onClick={() => download(true)}>Download older-tab data</button>
        <button className="chip ghost" onClick={() => download()}>{state.dirty ? "Download current edits" : "Download current board"}</button>
        {!state.dirty && <button className="chip solid" onClick={keepCurrent}>Keep current board</button>}
      </div>
    </div>}
    {confirmLoad && state.dirty && <div className="mt-2">
      <p>Loading the saved version will discard your unsaved edits in this tab. Download them first if you want to keep a copy.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <button className="chip solid" onClick={loadSaved}>Discard my edits and load</button>
        <button className="chip ghost" onClick={() => setConfirmLoad(false)}>Keep editing</button>
      </div>
    </div>}
    {downloadError && <p role="alert" className="mt-2">{downloadError}</p>}
  </div>;
  if (!state.record) return <div className="mc-grid flex-1" style={{ display: active ? undefined : "none" }}>{notice}</div>;
  const { zap, projects, decisions } = state.record;

  // --- Zapier meter math ---
  const used = mcNum(zap.used), allowance = mcNum(zap.allowance);
  const hasUsage = zap.used != null && String(zap.used).trim() !== "" && Number.isFinite(Number(zap.used));
  const dayOfCycle = mcNum(zap.dayOfCycle), daysInCycle = mcNum(zap.daysInCycle);
  const pctUsed = allowance > 0 ? (used / allowance) * 100 : 0;
  const callsLeft = Math.max(0, Math.floor((allowance - used) / 2));
  const dailyBurn = dayOfCycle > 0 ? used / dayOfCycle : 0;
  const projection = Math.round(dailyBurn * daysInCycle);
  const pacingOver = allowance > 0 && projection > allowance;
  const projMark = allowance > 0 ? Math.max(0, Math.min(100, (projection / allowance) * 100)) : 0;

  // --- rollups ---
  const totalHours = projects.reduce((s, p) => s + mcNum(p.hours), 0);
  const totalSessions = projects.reduce((s, p) => s + mcNum(p.sessions), 0);
  const avgPct = projects.length ? Math.round(projects.reduce((s, p) => s + mcNum(p.pct), 0) / projects.length) : 0;
  const revHours = projects.filter((p) => p.revenue).reduce((s, p) => s + mcNum(p.hours), 0);
  const revEffortPct = totalHours > 0 ? Math.round((revHours / totalHours) * 100) : 0;

  // --- mutators ---
  const setZapField = (k, v) => setZap((z) => ({ ...z, [k]: v }));
  const updProject = (id, patch) => setProjects((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch, updated: mcToday() } : p)));
  const cycleStatus = (id) => setProjects((ps) => ps.map((p) => (p.id === id ? { ...p, status: MC_STATUSES[(MC_STATUSES.indexOf(p.status) + 1) % MC_STATUSES.length], updated: mcToday() } : p)));
  // Older saved data predates links, so always read through a default.
  const linksOf = (p) => (Array.isArray(p.links) ? p.links : []);
  const addLink = (pid) =>
    setProjects((ps) => ps.map((p) => (p.id === pid ? { ...p, links: [...linksOf(p), { id: mcUid(), label: "", url: "" }] } : p)));
  const updLink = (pid, lid, patch) =>
    setProjects((ps) => ps.map((p) => (p.id === pid ? { ...p, links: linksOf(p).map((l) => (l.id === lid ? { ...l, ...patch } : l)) } : p)));
  const delLink = (pid, lid) =>
    setProjects((ps) => ps.map((p) => (p.id === pid ? { ...p, links: linksOf(p).filter((l) => l.id !== lid) } : p)));

  // Reopen every tab a project needs. The first window.open rides the click's
  // user gesture; the rest are staggered because browsers block a burst of them
  // from a single gesture and would silently drop all but the first.
  const resumeProject = (p) => {
    const urls = linksOf(p).map((l) => (l.url || "").trim()).filter(Boolean);
    if (!urls.length) return;
    urls.forEach((u, i) => {
      const href = /^https?:\/\//i.test(u) ? u : "https://" + u;
      if (i === 0) window.open(href, "_blank", "noopener");
      else setTimeout(() => window.open(href, "_blank", "noopener"), i * 250);
    });
  };

  const addProject = () => setProjects((ps) => [...ps, { id: mcUid(), name: "New project", pct: 0, status: "active", revenue: false, sessions: 1, hours: 1, next: "", updated: mcToday(), links: [], tasks: [] }]);
  const delProject = (id) => setProjects((ps) => ps.filter((p) => p.id !== id));
  const addTask = (pid) => setProjects((ps) => ps.map((p) => (p.id === pid ? { ...p, tasks: [...p.tasks, { id: mcUid(), text: "New task", done: false }] } : p)));
  const updTask = (pid, tid, patch) => setProjects((ps) => ps.map((p) => (p.id === pid ? { ...p, tasks: p.tasks.map((t) => (t.id === tid ? { ...t, ...patch } : t)) } : p)));
  const delTask = (pid, tid) => setProjects((ps) => ps.map((p) => (p.id === pid ? { ...p, tasks: p.tasks.filter((t) => t.id !== tid) } : p)));
  const addDecision = () => setDecisions((d) => [...d, { id: mcUid(), text: "New decision", done: false }]);
  const updDecision = (id, patch) => setDecisions((d) => d.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const delDecision = (id) => setDecisions((d) => d.filter((x) => x.id !== id));

  const statusClass = (s) => ({ active: "mc-st-active", blocked: "mc-st-blocked", parked: "mc-st-parked", frozen: "mc-st-frozen" }[s] || "mc-st-active");

  return (<>
    {!active && state.dirty && <div className="mc-save-note problem" role="status">Mission Control has unsaved edits in this tab. <button className="chip ghost" onClick={onActivate}>Review unsaved edits</button></div>}
    <div className="mc-grid flex-1" style={{ minHeight: 0, display: active ? undefined : "none" }}>
      {notice}
      {/* LEFT — meter + projects */}
      <div className="mc-stack" style={{ minHeight: 0 }}>
        <Panel notch="cool" title="Zapier Task Meter" count={!hasUsage ? "NOT RECORDED" : pacingOver ? "PACING OVER" : "ON PACE"}
          countColor={!hasUsage ? "var(--brass)" : pacingOver ? "var(--ember-red)" : "#54e08a"} delay="0.05s" scroll={false}>
          <div className="grid grid-cols-4 gap-2">
            {[["used", "Used"], ["allowance", "Allowance"], ["dayOfCycle", "Day of cycle"], ["daysInCycle", "Days in cycle"]].map(([k, label]) => (
              <label key={k} className="flex flex-col gap-1">
                <span className="fieldlabel">{label}</span>
                <input type="number" className="mc-input mc-num" style={{ width: "100%", textAlign: "left" }}
                  value={zap[k] ?? ""} placeholder={k === "used" ? "Not recorded" : undefined} onChange={(e) => setZapField(k, e.target.value)} />
              </label>
            ))}
          </div>
          <div className="mc-meter mt-3">
            <div className={`mc-meter-fill ${pacingOver ? "warn" : ""}`} style={{ width: `${Math.max(0, Math.min(100, pctUsed))}%` }} />
            {hasUsage && <div className="mc-meter-mark" title="projected cycle end" style={{ left: `${projMark}%` }} />}
          </div>
          <div className="grid grid-cols-4 gap-2 mt-3">
            <div className="mc-metric"><span className="k">% Used</span><span className={`v ${pctUsed >= 100 ? "warn" : ""}`}>{hasUsage ? `${Math.round(pctUsed)}%` : "—"}</span></div>
            <div className="mc-metric"><span className="k">Calls left ÷2</span><span className="v">{hasUsage ? callsLeft : "—"}</span></div>
            <div className="mc-metric"><span className="k">Daily burn</span><span className="v">{hasUsage ? dailyBurn.toFixed(1) : "—"}</span></div>
            <div className="mc-metric"><span className="k">Proj. end</span><span className={`v ${hasUsage ? pacingOver ? "warn" : "ok" : ""}`}>{hasUsage ? projection : "—"}</span></div>
          </div>
          <p className="mt-2 text-[11px]" style={{ color: "var(--ink-dim)" }}>Entered on this device · check Zapier for current usage.</p>
        </Panel>

        <Panel notch="hot" title="Projects" count={`${projects.length} TRACKED`} countColor="var(--brass)" delay="0.12s" grow>
          <div className="flex flex-col gap-2.5">
            {projects.map((p) => {
              const pct = Math.max(0, Math.min(100, mcNum(p.pct)));
              return (
                <div key={p.id} className={`mc-row ${p.status}`}>
                  <div className="mc-project-head flex items-center gap-2">
                    <input aria-label="Project name" className="mc-input flex-1" value={p.name} onChange={(e) => updProject(p.id, { name: e.target.value })} />
                    {/* The name stays editable, so the link lives beside it -- one tap
                        reopens every page this project needs to pick back up. */}
                    <button className="mc-status mc-resume" onClick={() => resumeProject(p)}
                      disabled={!linksOf(p).some((l) => (l.url || "").trim())}
                      title={linksOf(p).filter((l) => l.url).map((l) => l.label || l.url).join(" · ") || "add pages below"}>
                      ↗ resume{linksOf(p).filter((l) => (l.url || "").trim()).length > 1 ? ` (${linksOf(p).filter((l) => (l.url || "").trim()).length})` : ""}
                    </button>
                    <button className={`mc-status ${statusClass(p.status)}`} onClick={() => cycleStatus(p.id)} title="cycle status">{p.status}</button>
                    <button className={`mc-status ${p.revenue ? "mc-tag-rev" : "mc-tag-norev"}`} onClick={() => updProject(p.id, { revenue: !p.revenue })} title="revenue impact">
                      {p.revenue ? "$ revenue" : "no revenue"}
                    </button>
                    <button className="mc-x" onClick={() => delProject(p.id)} title="remove">×</button>
                  </div>
                  <div className="mc-fuse-wrap mt-2">
                    <div className="mc-fuse-burnt" style={{ width: `${pct}%` }} />
                    <div className="mc-fuse-live" style={{ left: `${pct}%`, width: `${100 - pct}%` }} />
                    {pct > 0 && pct < 100 && <div className="mc-fuse-spark" style={{ left: `${pct}%` }} />}
                  </div>
                  <div className="mc-project-meta mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px]" style={{ color: "var(--ink-faint)" }}>
                    <label className="flex items-center gap-1">%<input type="number" className="mc-input mc-num" style={{ width: 54 }} value={p.pct} onChange={(e) => updProject(p.id, { pct: e.target.value })} /></label>
                    <label className="flex items-center gap-1">sessions<input type="number" className="mc-input mc-num" style={{ width: 48 }} value={p.sessions} onChange={(e) => updProject(p.id, { sessions: e.target.value })} /></label>
                    <label className="flex items-center gap-1">hours<input type="number" className="mc-input mc-num" style={{ width: 48 }} value={p.hours} onChange={(e) => updProject(p.id, { hours: e.target.value })} /></label>
                    <button className="mc-mini ml-auto" onClick={() => setOpenRows((o) => ({ ...o, [p.id]: !o[p.id] }))}>
                      {openRows[p.id] ? "hide tasks" : `tasks (${p.tasks.length})`}
                    </button>
                  </div>
                  <div className="mc-next-row mt-2 flex items-center gap-1.5">
                    <span className="fieldlabel" style={{ whiteSpace: "nowrap" }}>Next</span>
                    <input className="mc-input flex-1" placeholder="next action" value={p.next} onChange={(e) => updProject(p.id, { next: e.target.value })} />
                  </div>
                  {/* Individual pages: click a chip for just that one, or edit them. */}
                  <div className="mc-links mt-2 flex flex-wrap items-center gap-1.5">
                    {linksOf(p).map((l) => (
                      <span key={l.id} className="mc-linkchip">
                        {(l.url || "").trim() ? (
                          <a href={/^https?:\/\//i.test(l.url.trim()) ? l.url.trim() : "https://" + l.url.trim()}
                            target="_blank" rel="noopener noreferrer" title={l.url}>
                            {l.label || l.url}
                          </a>
                        ) : (
                          <span style={{ color: "var(--ink-faint)" }}>{l.label || "untitled"}</span>
                        )}
                        <input className="mc-input mc-linkin" placeholder="label" value={l.label}
                          onChange={(e) => updLink(p.id, l.id, { label: e.target.value })} />
                        <input className="mc-input mc-linkin mc-linkurl" placeholder="paste the tab URL" value={l.url}
                          onChange={(e) => updLink(p.id, l.id, { url: e.target.value })} />
                        <button className="mc-x" onClick={() => delLink(p.id, l.id)} title="remove page">×</button>
                      </span>
                    ))}
                    <button className="mc-mini" onClick={() => addLink(p.id)}>+ page</button>
                  </div>
                  {openRows[p.id] && (
                    <div className="mt-2 rounded-lg p-2" style={{ background: "#0e0c0b", border: "1px solid var(--ember-panel-line)" }}>
                      {p.tasks.map((t) => (
                        <div key={t.id} data-task-id={t.id}>
                          <div className={`mc-check ${t.done ? "done" : ""}`}>
                            <label className="mc-toggle-target"><input type="checkbox" aria-label={`Complete ${t.text}`} checked={t.done} onChange={(e) => updTask(p.id, t.id, { done: e.target.checked })} /></label>
                            <input aria-label="Task name" className="mc-input flex-1" style={{ background: "transparent", border: "none" }} value={t.text} onChange={(e) => updTask(p.id, t.id, { text: e.target.value })} />
                            <button className="mc-x" aria-label={`Remove ${t.text}`} onClick={() => delTask(p.id, t.id)}>×</button>
                          </div>
                          {(t.localOnly || t.due || t.details || t.source) && <div className="mb-2 pl-6 text-[11px] whitespace-pre-wrap" style={{ color: "var(--ink-dim)" }}>
                            {t.localOnly && <div>Local task · not sent to Quo</div>}
                            {t.due && <div>Due: {t.due}</div>}
                            {t.details && <div>{t.details}</div>}
                            {t.source && <div>Source: {t.source}</div>}
                          </div>}
                        </div>
                      ))}
                      <button className="mc-mini mt-1" onClick={() => addTask(p.id)}>+ task</button>
                    </div>
                  )}
                </div>
              );
            })}
            <button className="mc-mini" style={{ alignSelf: "flex-start" }} onClick={addProject}>+ project</button>
          </div>
        </Panel>
      </div>

      {/* RIGHT — rollups + decisions */}
      <div className="mc-stack" style={{ minHeight: 0 }}>
        <Panel notch="warm" title="Rollups" count="LOCAL ESTIMATES" countColor="var(--ember-orange)" delay="0.08s" scroll={false}>
          <div className="grid grid-cols-2 gap-2">
            <div className="mc-metric"><span className="k">Total hours left</span><span className="v">{totalHours}</span></div>
            <div className="mc-metric"><span className="k">Total sessions</span><span className="v">{totalSessions}</span></div>
            <div className="mc-metric"><span className="k">Avg complete</span><span className="v">{avgPct}%</span></div>
            <div className="mc-metric"><span className="k">Effort on revenue</span><span className={`v ${revEffortPct < 50 ? "warn" : "ok"}`}>{revEffortPct}%</span></div>
          </div>
          <div className="mt-2 text-[10px] leading-relaxed" style={{ color: "var(--ink-faint)" }}>
            {revEffortPct < 50
              ? "Under half of remaining effort is on revenue projects — worth a rebalance."
              : "Most remaining effort is pointed at revenue. Good."}
          </div>
        </Panel>

        <Panel notch="cool" title="Decision Queue" count={`${decisions.filter((d) => !d.done).length} OPEN`} countColor="var(--brass)" delay="0.16s" grow>
          <div className="flex flex-col gap-1">
            {decisions.map((d) => (
              <div key={d.id} className={`mc-check ${d.done ? "done" : ""}`}>
                <label className="mc-toggle-target"><input type="checkbox" aria-label={`Complete ${d.text}`} checked={d.done} onChange={(e) => updDecision(d.id, { done: e.target.checked })} /></label>
                <input className="mc-input flex-1" style={{ background: "transparent", border: "none" }} value={d.text} onChange={(e) => updDecision(d.id, { text: e.target.value })} />
                <button className="mc-x" onClick={() => delDecision(d.id)}>×</button>
              </div>
            ))}
            <button className="mc-mini mt-1" style={{ alignSelf: "flex-start" }} onClick={addDecision}>+ decision</button>
          </div>
        </Panel>
      </div>
    </div></>
  );
}
