/* ============================================================
   EMBER — THE CREW
   In The Silo two men answer in place of Ember (Brady, 2026-12-23:
   "these two men obviously have to have two different voices … kind of
   gruff"). They are the same assistant: same tools, same rules, same
   model. Only the voice, the manner and the face change, and only while
   a place with `crew: true` is on.
   Who takes a turn is settled once, from his own words, before the first
   sound, so a reply never changes voices halfway.
   ============================================================ */

const E2_CREW = {
  commander: { id: "commander", title: "The commander", label: "Commander", voice: "elevenlabs-michael", hello: "Commander here. Go ahead.",
    manner: "You answer as the commander of a two-man launch crew, deep in a Cold War missile silo on a long quiet shift. Gruff, unhurried, dead calm and dry; short flat sentences, like a man who has read the checklist ten thousand times." },
  deputy: { id: "deputy", title: "The deputy", label: "Deputy", voice: "elevenlabs-jerry", hello: "Deputy. What do you need?",
    manner: "You answer as the deputy of a two-man launch crew, deep in a Cold War missile silo. You run the communications console, so messages, calendars, calls and anything looked up come in over your wire. Gruff, a little rough and short on sleep, quick, loyal and wry." },
};
const E2_CREW_RULES = " It is only a manner of speaking: you are still Brady’s assistant, with the same tools and the same limits. One dry turn of phrase inside the answer is welcome when the news is ordinary. It never adds a sentence, never blurs or dresses up a fact, and is left out when the subject is safety, health, money trouble, an upset customer or anyone having a hard time. Never speak of a real launch, attack or order, and never swear.";
const E2_CREW_STAY_MS = 3 * 60 * 1000;      // the man he called by name keeps the floor this long

const e2CrewStore = (() => { let v = { who: "commander", named: 0 }; const subs = new Set(); return { get: () => v, sub: (f) => { subs.add(f); return () => subs.delete(f); }, set: (n) => { v = n; subs.forEach((f) => f()); } }; })();
const e2PlaceNow = () => e2Place((typeof window !== "undefined" && window.__EMBER_PLACE) || e2Settings.get().skin);
// "Deputy, what came in?", "hey commander", "what do you think, deputy?"
function e2CrewCalled(words) {
  const m = /^(?:(?:hey|ok|okay|hi|yo|alright|and|so)[, ]+)?(?:the )?(commander|deputy)\b(?!'s|’s)|[, ]+(commander|deputy)[.?! ]*$/i.exec(String(words || "").trim());
  return m ? (m[1] || m[2]).toLowerCase() : null;
}
/* Who would take these words. Changes nothing, so it can be asked while he is still speaking. Null outside a place with a crew. */
function e2CrewFor(words) {
  if (!e2PlaceNow().crew) return null;
  const q = String(words || "").trim(), now = e2CrewStore.get(), called = e2CrewCalled(q);
  if (!q) return E2_CREW[now.who];
  if (called) return E2_CREW[called];
  if (now.named && Date.now() - now.named < E2_CREW_STAY_MS) return E2_CREW[now.who];
  return E2_CREW[liveDataNeed(q) || WEB_REQUEST.test(q) || WEATHER_Q.test(q) ? "deputy" : "commander"];
}
const e2CrewNow = () => e2CrewFor("");
/* The same, for a turn that is really being taken. */
function e2CrewTurn(words) {
  const man = e2CrewFor(words); if (!man || !String(words || "").trim()) return man;
  const was = e2CrewStore.get(), named = e2CrewCalled(words) || (was.named && Date.now() - was.named < E2_CREW_STAY_MS) ? Date.now() : 0;
  e2CrewStore.set({ who: man.id, named }); return man;
}
// A tap on a man's window: the next words are for him.
const e2CrewCall = (id) => { if (E2_CREW[id]) e2CrewStore.set({ who: id, named: Date.now() }); };
const e2CrewManner = (words) => { const man = e2CrewFor(words); return man ? `\nManner: ${man.manner}${E2_CREW_RULES}` : ""; };
