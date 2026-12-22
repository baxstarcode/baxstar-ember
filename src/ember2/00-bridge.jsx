/* ============================================================
   EMBER 2.0 — BRIDGE
   The only names src/baxstar-ember.jsx may call from src/ember2/.
   Files here share the app's scope (no imports) and are joined in
   name order ahead of the canonical file by build.mjs and
   scripts/sync-standalone.py.
   ============================================================ */

const E2_VIEWS = ["today", "week", "goals", "ask"];
const e2IsNew = (view) => E2_VIEWS.includes(view);

// Which room opens first. The console suites and "Open Ember on: Console" use "ops".
function e2StartView() {
  try {
    const forced = window.__EMBER_START;
    if (forced === "ops" || e2IsNew(forced)) return forced;
    const saved = JSON.parse(localStorage.getItem("ember2-settings") || "null");
    if (saved?.start === "ops") return "ops";
  } catch { /* storage unavailable: open on Today */ }
  return "today";
}
