# Ember — Current State

**December 28, 2026, night · The talk-over microphone opens before he speaks, not during.** Goes live with the merge that
carries this note.

- **What Brady hears.** "Ember still cuts out": the sound drops partway through a reply while the screen goes on as if he
  were talking. He listens through monitor or USB speakers. The page logged that reply as played to the end, so the page
  cannot see the drop.
- **The suspect, not proven.** With Talk over Ember on, a second microphone opened a fraction of a second into every
  reply. Opening an echo-cancelled microphone can make Chrome rebuild the sound output it is playing through, and speakers
  that take a moment to lock on again would play that as silence. Nothing in the logs or in a public Chrome report
  confirms this for his setup; it was never tried with the setting off.
- **What changed.** That microphone now opens when his words are sent, while Ember is still thinking, so no microphone
  opens while a reply is audible. The recognizer still starts with the sound, and nothing is listened to before then. A
  reply that fails or is stopped lets the microphone go (`primeEar`, `openEar` in `src/baxstar-ember.jsx`).
- **How to tell next time.** Each spoken turn now logs `ear: {lead, rate, aec}` (ms the microphone had been open at his
  first sound, its sample rate, whether echo cancelling was on) and `dev: {in, out}` (the kind of microphone and speaker:
  built-in, bluetooth, display, usb, virtual, other). One fixed word each, never a device name. No `ear` means no
  talk-over microphone was open for that reply.
- **The morning's entry below was aimed at the wrong thing.** A week of traces shows that nearly every time a reply was
  cut by voice, several seconds of real speech followed. Those were Brady talking over him, not Ember hearing himself.
  The stricter matching stays; it is not what was cutting him out.

**PROVISIONAL** until Brady hears full replies on those speakers with Talk over Ember on. If the sound still drops with
`ear.lead` above zero, the cause is the microphone being open or something else, and the next step is to try with the
setting off.

**December 28, 2026 · Ember no longer stops himself.** Goes live with the merge that carries this note.

- **What was wrong.** With Talk over Ember on, the second microphone hears some of his own voice, and what does not match
  his script counts as Brady cutting in. Two things never matched: numbers (the script says "14°, 12 mph, 3:30 PM", the
  microphone hears words) and a long breath that began before the last two clips. Either one stopped him mid-sentence.
- **What changed** (the voice text rules in `src/baxstar-ember.jsx`). `sayWords` turns both sides into the same words
  first. He is compared with his whole reply. A garbled word or two in front of a longer stretch of his own is forgiven.
  In the first 3 seconds, while echo cancellation settles, it takes three words or a command (stop, wait, hold on, Ember).
- **How to tell next time.** A cut now logs three counts in the voice trace, `cut: {ms, heard, own}`, never words.

**PROVISIONAL** until Brady hears full replies on his Mac speakers. The tests feed the recognizer's words in by hand; a real
speaker and microphone were not part of them.

**December 24, 2026 · Ember can add a contact.** Goes live with the merge that carries this note.

- **What it does.** "Add a contact", typed or spoken, opens a card. Ember checks Google Contacts for a double, reads the
  name, number and email out, saves only after his yes, then reads the contact back from Google before she says it is
  saved. How it works and what stops a wrong write: [CONTACTS.md](CONTACTS.md).
- **Its own Google sign-in**, apart from Gmail, Calendar and Drive. Chat stays read only and never holds that token.
- **The page got lighter.** This put the page over its size ceiling, so the build now drops spacing from the compiled app
  (`minifyWhitespace` in `build.mjs`): 1056 KB to read and 325 KB to download, from 1187 and 335.
- **Scripts.** Running his Apps Scripts waits for him to pick the list. Nothing is built for it yet.

**PROVISIONAL** until he has connected Google Contacts and saved a real contact. Every check so far used a stand-in Google.

**December 23, 2026, evening · An eleventh look: The Silo.** Goes live with the merge that carries this note.

- **The Silo.** A Cold War launch room. Two officers on camera answer in place of Ember, each in his own voice
  (commander: Michael, deputy: Jerry B.; `E2_CREW` in `src/ember2/35-crew.jsx` is where to swap one), the round scope
  is the talk control, and a hand slides an 8-inch disk into the drive when a turn goes to work. Checked in all ten
  window sizes. The officers' films need H.264, which the check's browser cannot play, so the checks see their stills.
  Not seen yet on a real iPhone. See [EMBER-STAGE.md](EMBER-STAGE.md), place 11.
- **The page's weight.** The page was 19 KB under its ceiling, so this look keeps its stylesheet in its own file
  beside its scene (`place.css`), loaded when the look is on.

**December 23, 2026, afternoon · A new voice, looks in Settings, rooms inside the page.** Brady's fixes from
his first hour with the ten looks.

- **Ember speaks as Declan** (ElevenLabs, `elevenlabs-declan` in the Worker), a man, deep and calm, in every look. In
  the same list in Settings, Ember’s voice, with a Hear it button: Storm (dark, whispery), Maven (a lower, slower
  woman), the three from before, and Aria, her voice until now. "Use Storm" or "change your voice" works typed or
  spoken. When ElevenLabs can't answer (credits, an outage, 3.5 s without a clip) another voice says the same words,
  Christopher for a man and Aria for Maven, and the chosen one is tried again 10 minutes later. Someone who had
  picked a voice other than Aria keeps it.
- **The looks are in Settings** with their pictures, and still under More, Change the look. "Change your skin",
  "what looks do you have" and "show me another one" work typed or spoken, answered on the device.
- **Caption Studio, Projects, Mission Control and the old console open in a window inside the page**
  (`e2-room`), not in the Ember 1.0 frame. Back to Ember, Escape and the browser's Back all close it. The Ember 1.0
  frame is still what `window.__EMBER_START = "ops"` and `?lean=1` give.
- **A wall for what he has earned.** Under More, Your wall, in every look; in The Map Room the pieces hang on the
  panels beside her, made like the real thing: a sheet behind glass in walnut and gilt, or an engraved brass plate on
  walnut. He can put a logo over the words or let a photo of the real thing fill the frame; the browser makes it small
  (at most 44000 characters each, 176000 on the wall, so a matched board stays under its 256 KB). The words and the
  pictures are his board data. None of them, and no school's or club's logo, belongs in this repository, its tests or
  its pictures.
- **The Next title is smaller** in every look, and long titles end at a whole line on every plate.

**December 23, 2026 · Ember, one page, ten looks.** Built on `2a03ee3`. Deployment ids are in the
Ember Handoff Log. Brady turned down the December 22 looks and asked for a three-dimensional, film-like
steampunk page with deep detail, one page if possible, a text window to type in and ten interfaces.

- **One page.** Ember center stage, a wide text window under her, three readings of what matters now, and
  every tool in a drawer on the same page. No page scrolls. Typing anywhere starts a message.
- **Ten looks.** The Engine Room (opens first), The Furnace Throne, The Ice House, The Valve Room, The Night
  Train, The Clock Tower, The Map Room, The Deep, The Cipher Desk and The Footlights. Settings, or More, Change the look, or
  say its name. "Original Ember 1.0" is one more choice.
- **How it is drawn.** A small WebGL2 engine with no library, one scene file for each look. Pictures are cut into
  parts and depth, and the machinery is drawn and moves. See [EMBER-STAGE.md](EMBER-STAGE.md).
- **Voice.** How it got fast, and one file other apps can copy:
  [VOICE-ENGINE.md](VOICE-ENGINE.md).
- **Checks.** Every look at eight window sizes with real clicks, contrast measured on the picture, pacing in a
  voice turn. Those run on a software renderer.
- **Rollback.** Pages deployment `188e345c`, branch `snapshot/ember-2.0-first-looks`. Saved data is the same.

**PROVISIONAL.** Safari and iPhone. Frame rate on a phone's own graphics chip. Voice speed on a real iPhone.

**December 22, 2026 · Ember 2.0.** Built on `ea2f518` (Pages `9f393b3f`, Worker
`57f2eeed`). Deployment ids for this version are in the Ember Handoff Log. Brady
asked for more function and power, voice kept and made faster, easier results, useful
tools on load, small steps toward larger goals and a picker for several looks, with
the original preserved.

- **Rooms.** Today, Week, Goals and Ask replace the dashboard as the first screen. The
  old rooms (console, Caption Studio, Projects, Signal Log, Mission Control) are under
  Workshop, unchanged. Ember opens on Today unless Settings says otherwise.
- **Looks (replaced on December 23).** Foundry, Lake Chart, Soundboard, High Noon and Night Drive, each with its
  own layout, plus "Original Ember 1.0", which opens the untouched page at `/classic/`.
- **Voice.** Same voices, controls and recovery. She starts on the answer while the
  pause is still being confirmed, opens only the accounts a question needs, and speaks
  the first sentence as soon as it is written. In a simulation with fixed delays the
  first sound moved from 5.8 s to 2.7 s, or 3.2 s with a calendar lookup. The last real
  measurement is 6.3 s on Brady's iPhone on November 11, before this change.
- **Data.** Steps, plans, goals, counters and notes are saved on the device
  (`ember2-board`). Matching between devices is off until it is turned on in Settings;
  it uses the KV namespace `ember-board` through `/api/board`. A new board starts with
  two goals marked as samples and three counters at zero, all of which can be edited.
- **Rollback.** Branch `snapshot/ember-1.0-original` at `ea2f518`, Pages deployment
  `9f393b3f` and Worker version `57f2eeed`. Reverting the merge is safe: the old page
  ignores the new keys and nothing it saved was changed.

**PROVISIONAL.** Voice speed on a real iPhone. "Talk over her" on a Mac in Chrome. The
board matching between two signed-in devices. Live answers from the current model ids.
See [Ember 2.0](EMBER-2.md) and [Voice 2](VOICE-2.md) for the exact check for each.

**December 13, 2026 · Research and voice picker.** Based on verified GitHub
and production Pages `bbd457a` (PR #76), Worker version `554f9258`. Preserve
Aria plus Monique, Jessica and Lauren. Removed the extra sentence beside the
picker. Every regular typed and foreground voice turn requests native Claude
search and fetch through the existing Worker. It declares current capabilities,
keeps MCP reads separate from web evidence and reports degraded tools. Links
appear in conversation history and Copy, outside the spoken response.

See [research, cost and phased architecture](RESEARCH-AND-WORKSPACE.md) for
provider sources, boundaries, signed-in checks and rollback. Account-level
web availability, live connector combinations, physical Mac/iPhone and wireless
CarPlay remain provisional. No new auth route or write scope. The build registry
Sheet showed HANDOFF_READY with no owner. Registry API access was blocked.
Use GitHub and Cloudflare for current versions before resuming.

Local verification with system Chromium covered all release suites. The full
command stopped at the final Signal Log screenshot timeout. The unchanged
Signal Log suite then passed separately (33 core and 25 browser scenarios).
The foreground suite passed 186 checks including replay after an earlier
concurrent-run timeout. The simulated iPhone path passed 61 checks. After
refining voice handling for an unexpected web lookup, the app was rebuilt
and chat, dashboard and Docs/research checks also passed separately (29, 143
and 63). These are simulated providers and browser tests.

**Mac app installation — November 22, 2026:** Chrome installation now launches the
main Ember screen, with 192px/512px PNG app icons and a 180px Apple touch icon derived
from the existing artwork. Explicit manifest identity preserves previous caption
installations; Caption Studio remains a shortcut. The manifest uses credentials
for Cloudflare Access. Local Chromium reports no installability errors and verifies
cookie-gated manifest loading and fresh document delivery on reload. Actual Mac
installation, production Access session behavior and installed-window physical voice
remain unverified. See `docs/MAC-APP.md`; no browser-control tool is available in the
current Codex environment. No app-source, Worker, service-worker or voice changes.
Validation: the full `npm run test:release` completed with exit 0, and the separate
`npm run test:app-install` passed against the final versioned manifest link.

**Claude review follow-up — November 22, 2026 (Codex):** Reproduced the reported
two-sentence pre-tool lead-in on `77096b1`: “Sure. Let me check your files.”
consumed two answer slots. A short acknowledgement before the first successful
lookup now permits rebasing the answer; the lookup boundary is published even
for tools not predicted by the live-data guard. Successful lookups are counted
so a second lookup cannot reset the four-sentence cap after a short real answer.
Whitespace and decorative-only lines do not consume extra sentence slots.

Both audio races raised by reading were reproduced with controlled delays:
`decodeAudioData` could revive playback after a speech failure, and a late
`audio.play()` rejection could replace the failure note. Clearing audio now
invalidates pending audio work independently of the chat generation, preserving
the completed text reply. Each playback timeout belongs to its own attempt.
Decorative-only clips never go to TTS; a wholly symbolic answer remains on screen
and pauses voice without a speech request. This does not assert what the live
speech provider would return for emoji; it removes that dependency.

New regressions cover the reported lead-in, a second lookup after tiny answers,
decorations plus four answer sentences, both late-audio races and symbolic replies.
No Worker, provider, model/effort, foreground scope or spoken-interruption change.

Validation: the full `CHROME_PATH=/usr/bin/chromium npm run test:release`
completed with exit 0 on this repair, including 167 foreground checks, 61
simulated iPhone-path checks, 11 spoken-cap tests, and the full streaming/latency
suite (including narration and both second-lookup scenarios). Desktop and phone
layout checks passed. Browser speech/providers are simulated; this is not a new
physical-phone, CarPlay, or live speech-provider result.

**Voice speed and recovery hardening — November 21, 2026 (Codex):** Brady asked
for faster, more natural voice with no new paid service. The first complete
sentence now enters TTS even when shorter than 24 characters, keeping abbreviations
and initials together. **Speed claim corrected November 22:** the 6051 ms to
4143 ms result applies only to a fixture that deliberately pauses generation for
1800 ms after “Yes.” Early audio can be followed by silence while the rest arrives;
it is not a general two-second response-time improvement. Claude Code's supplied
review reported these comparisons with simulated providers:

| Reply shape | Before → after first audio | Qualification |
| --- | --- | --- |
| 1800 ms pause after “Yes.” | 5970 → 4009 ms | Followed by a 1565 ms silence |
| Same reply continuously at 280 characters/s | 4394 → 3974 ms | About 420 ms sooner; 46 ms gap |
| One sentence | 4380 → 4378 ms | No meaningful improvement |

First sentences already 24+ characters gain nothing from this threshold change.
These review measurements were supplied by Claude, not physical-phone results.
No speed gain has been measured on Brady's phone. Model, effort, Aria, recognition
grace period and audio routing are unchanged.

Two regressions were reproduced before fixing: Stop during a delayed microphone
retry could reopen capture, and a failed later speech clip could leave earlier
audio playing behind an error state. Stop now clears retry state; failed speech
or chat turns cancel queued/current audio and retain the text response. Space
interrupts an active spoken conversation and listens; Escape stops voice. These
keyboard shortcuts leave text editing and modified keys alone. Space preserves
focused control activation; Escape also stops voice from the focused skull.
The physical no-touch spoken-interruption question remains open; this change
does not listen over Aria or change the foreground-only policy.

Validation: Pages build, 167 foreground checks, 54 WebKit-path checks, 87 layout
checks, nine spoken-cap tests and the streaming/latency suite passed using
simulated recognition/providers. Includes short-answer timing, abbreviation
boundaries, delayed retry cancellation, text preservation and keyboard controls.
The final Escape/focused-skull correction was rebuilt and passed the six focused
keyboard/retry checks (`EMBER_HARDENING_ONLY=1`).
No Worker/connector/native-app change or additional paid service.
See `docs/HANDOFF-VOICE-HARDENING.md` for a focused independent-review handoff.

**Spoken stop — November 17, 2026 (Codex):** During a listening turn, a finalized
standalone “stop”, “stop listening” or “Ember, stop” ends the foreground voice
conversation through the existing Stop path. It cancels pending sends/restarts,
aborts recognition and preserves the mic-release confirmation gate. The command
never goes to chat/TTS; earlier dictation remains editable without being sent.
Interim words and longer sentences containing “stop” remain ordinary dictation;
typed chat is unchanged. Listening status now mentions the command. This is not
spoken interruption during Aria's reply: the mic still stays off during playback.
No Worker, connector, Voice Lab or audio-routing changes.
Validation: Pages build, 161 foreground voice checks, 54 WebKit-path checks and
87 layout checks passed. Coverage includes no auto-send/rearm, stale callbacks,
interim “stop” becoming a normal sentence, retained dictation, the unconfirmed
mic-release gate and spoken stop after five automatic WebKit-path turns.
Recognition/device events are simulated; this does not claim physical-device
recognition of the new command has been tested.

**Voice selection — November 17, 2026 (Codex):** Brady chose Aria after comparing
Jenny, Aria and Michelle. Main conversation speech and explicit Read reply now
use `en-US-AriaNeural` through the same existing `/api/tts`; the Voice Lab uses
Aria too. The comparison page labels Aria as current while retaining all samples.
Recognition, Web Audio handoff, timing, Fast replies and short-answer limits are
unchanged. This is a Pages-only update; Aria is already in the Worker allowlist.
Older Jenny references below describe the previous voice and its test history.
Validation: Pages build, 136 foreground checks, 51 WebKit-path checks, 50 lab
checks and 28 sample-page checks passed. These use simulated recognition/audio;
outgoing conversation requests were explicitly checked for Aria. The lab script
URL is versioned for Aria so its prior cache cannot silently keep Jenny.

**Docs routing, visible Fast replies and voice comparisons — November 17, 2026 (Codex):**
Brady reports a successful multiple-round phone conversation. Keep the working
foreground voice path; he is not being sent through another microphone test.
The Fast replies switch is now the always-visible **FAST ON/OFF** button beside
ENIGMA/SCOPE, available before opening voice. On uses Low effort on the selected
model for spoken requests; off uses the selected effort. Typed chat is unchanged.
The preference persists and cannot change during an active capture/request.

The deployed `b4114c5` code omitted Drive for “Can you access Google Docs?”, Docs
URLs and the Zapier follow-up. Ordinary chat now always requests the existing
read-only Drive connector, so availability is not determined by keywords. Docs
questions and recent document follow-ups get explicit search/read instructions;
only a successful Drive result satisfies the document guard. A premature access
denial with no Drive attempt gets one read-only retry; an actual Drive failure
does not. Zapier is not an Ember chat connector, and document creation/editing is
not enabled. This repairs routing; authenticated production document reads still
need observation before claiming the Google account's full access is verified.

`/work/voice-samples/` compares Jenny, Aria and Michelle using the same fixed text,
existing `/api/tts`, individual playback/download controls, and cancellation.
No microphone, chat request, preference change or new provider. Direct speech
provider access from this cloud computer is blocked by its hostname allowlist,
so MP3 attachments could not be generated for the chat. Samples instead run through
the user's existing Ember sign-in. No Worker, OAuth or secret change is required.
See `docs/HANDOFF-DOCS-FAST-VOICE.md` for validation and publication status.

**Spoken replies hard-capped — November 14, 2026 (Claude; Brady: "DO NOT have her dumbass voice
talk forever to tell me 12 hours worth of information"):** the "1 to 3 short sentences" spoken
rule from PR #69 was only a prompt instruction; the code still let Jenny read up to 1000
characters (about a minute). A conversation turn now stops speaking at the first of: 4 sentences
(a line break or ";" counts; a heading line ending in ":" does not), the 4th time of day ("3 PM",
"noon"; a range like "6 AM to noon" counts once), so an hour-by-hour list stops at 3 hours even
written as one sentence, or the last
sentence end inside 420 written characters. "3 p.m.", "Dr.", "Mike T.", "Aug.", "U.S." and list
numbers are not sentence ends. The live-data guard's "I didn't check" warning is never cut: it is
spoken after the kept part. Narration written before a lookup ("Let me check your calendar.") is
skipped, and a second lookup in the same turn does not reset the count. Saying "keep going" (also
"go on", "the rest", "more") right after a shortened reply reads the next part with no new
request; a tap, Stop or closing voice clears that leftover. The full reply stays on screen, the panel says "Short version spoken", and an explicit
Read reply keeps the 1000-character limit. The prompt now tells the model where Jenny stops and to
put any active weather alert first. By
voice, weather answers the question asked in one or two sentences, leading with any active alert
and using the hourly rows for wind and timing, never as a list. Typed chat keeps fuller weather
answers. An adversarial review and a stand-in model run shaped this (`docs/VOICE-REBUILD.md`,
2026-11-14).

**Live weather — November 14, 2026 (Claude; Brady: "NWS"):** Brady asked whether Ember could
"check the weather on a daily basis" from an OpenWeather key, and chose the National Weather
Service instead (free, no key, official forecast and alerts). The Worker's new `/api/weather`
route fetches api.weather.gov for Detroit Lakes server-side and returns one small report: six
forecast periods (three days), twelve hourly rows with wind, and active alerts. It is cached 10
minutes, and served stale and labelled for up to 3 hours if NWS is down. The dashboard puts the
report in every chat turn's context, so typed and spoken weather questions are answered from it
with no connector round trip (by voice: one or two sentences, see the entry above), and **Brief my day** opens with a weather line. With no report,
Ember is told to say she can't see the forecast. Forecast questions such as "how does tomorrow
look for wind" no longer force a calendar lookup; a question that names a trip or booking still
does. No screen readout was added. No secret, binding or setting changed. PROVISIONAL until the
first signed-in production answer; details in `docs/DEPLOY.md` ("Weather route").

**Fresh conversations — November 11, 2026 night (Claude; Brady: "I just want real time where it
clears the chat in between uses, so she doesn't dive back into whatever's in the chat"):** a chat
thread that has been quiet for more than 10 minutes is finished. Opening Ember, or asking the
next question (typed or spoken), then starts an empty thread, so old replies are no longer sent
to the model as context. The finished thread goes to a small on-device archive
(`ember-chat-archive`, last 20, no screen for it yet). Follow-ups inside 10 minutes keep their
context. Clear thread still works by hand. The 10 minutes is Claude's assumption, one constant
(`CHAT_IDLE_MS`). PR #69 (short spoken answers, tap to interrupt) merged the same night as main
`53589cc`.

**First real iPhone result and the next voice pass — November 11, 2026 evening (Claude):** on the
live PR #68 build (main `87c1d99`, Pages `840aff40`, Worker `69bb1abe`) Brady's iPhone Safari
held three spoken turns from one tap; both automatic restarts heard him (Workers Logs
`voice-trace`). Last word to Jenny's first sound measured 6.3–8.9 s, and her replies ran 31–46 s
with no way to cut in. Next pass (PR #69, merged as main `53589cc`): 1–3 sentence spoken answers,
tap-to-interrupt, a "checking" line for any lookup, Drive attached for files questions, and
finer timing. Audio route in the Nissan (phone speaker, then car) is unexplained and unchanged.
Details: `docs/VOICE-REBUILD.md`.

**Deaf second turn, slow replies, invented calendar — November 11, 2026 (Claude, PR #68,
merged on Brady's "merge PR #68"):** WebKit source shows PR #67's iPhone
mic check could never fire: iOS sends `audiostart` whether or not sound arrives, so only
words prove the mic works. The failure matches WebKit bug 321436 (iOS 26/27: after an
`<audio>` element plays, the next recognition session hears nothing and fires nothing).
On iPhone (WebKit with `navigator.audioSession`) Jenny now plays through one Web Audio
context opened by the tap and kept running, with the old player as fallback; an
automatic turn with no words gets one fresh restart after 3 s, then pauses. Every turn
self-reports its timeline and last-words-to-first-sound time to Workers Logs
(`/api/voice/trace`, no words). Separately, the morning's spoken replies used no
connector at all, so schedule, email, call and file questions now need a real tool result
in that turn, or Ember re-asks once and then says it couldn't check. Tested in the
container only (Chromium with an iPhone user agent; Playwright WebKit is not installed);
real-device behavior is PROVISIONAL. The voice panel also lost its lab-era Review/Send box and
test buttons; unsent words go to the Ask Ember box. Details: `docs/VOICE-REBUILD.md`.

**Second-turn mic check — November 11, 2026 (Claude):** on iPhone, Ember's automatic restart
after Jenny's first answer reported LISTENING while the phone gave it no sound (Safari mic
light off; in Chrome no second request). Jenny's player is now torn down before the restart,
and WebKit waits 800 ms. An automatic turn that shows no audio start (after one retry) or no
words within 10 s pauses with a "tap the mouth" note instead of fake LISTENING. PROVISIONAL on
device; details and the one diagnostic question are in `docs/VOICE-REBUILD.md`.

**Fast replies for spoken turns — November 10, 2026 (Claude; Brady: "make changes to improve her"):**
Workers Logs of Brady's real iPhone conversation (11-09 17:19–17:21 CST, 3 turns) show
8–14 s from Send to Jenny's first clip. Nearly all of it is Opus 5.5 thinking at High
effort before the first sentence; TTS took under 1 s. Spoken turns now run at Low effort
on whichever model he picked, and typed chat keeps his Model/Effort choice. A persistent
**Fast replies** switch in the voice panel turns this off. No Worker, connector, grace or
voice change. The gain is PROVISIONAL until his next real use is measured from the same
logs; no lab run is needed. iOS still ends the conversation when Safari is hidden or
locked, and the CarPlay fan treats Jenny as media; see `docs/VOICE-REBUILD.md`.

**iPhone voice cutoff — November 10, 2026 (recorded by Claude, from Brady's lab v6 report):**
Brady: “Cut me off on a long sentence so I didn’t get my full thought through.” iPhone
Safari 27.0.1 finalized a phrase at a pause 11.3 s into the turn and reported nothing for
750 ms, so the lab's default grace stopped capture and Ember answered half the thought. A
first turn returned no final phrase in 14.1 s and ended in Safari `aborted`; nothing was
sent. A reply kept playing through a 1.8 s page hide (v6 `playback-kept`); audibility
unrecorded. No Pass added; the five-turn gate stays 3 of 5. The dashboard's 1100 ms
auto-send grace is untested against this pause. Details: `docs/VOICE-REBUILD.md`.

**Quo root cause and deploy path — November 8, 2026, second pass (Claude, Brady: "Fix this once and for all. Go"):**
Root cause: the token owner made every failed Quo renewal a permanent, unrecorded stop,
and Quo rotates refresh tokens, so one transient fault (429, 5xx, a reply over 8 s) or a
real rejection killed the grant; the trigger itself (at or before 11-01 21:33 UTC) is
past log retention. Added on the same branch: ambiguous renewals retry the held token at
1, 5, 15, 30 and 60 minutes (about 5 hours, alarm-driven) and only Quo's refusal or the
schedule's end stops a grant; `/api/connectors/status` answers HTTP 207 (200 only when
everything is up) and logs one `connector-status` line naming what is down. Brady chose
Cloudflare **Workers Builds** for Worker deploys (production branch `main`, root
`proxy`), so a merge ships the Worker with Pages and no agent needs a Cloudflare token.
Live since 2026-11-08 23:47 CST (Worker `7736245b`, build `a157305a`); Quo reconnected
in-app at 23:50 and status read 200 with Quo, Gmail, Calendar and Drive connected. Renewal
persistence confirmed 2026-11-09: Workers Logs show four rotating Quo renewals (renewals 1→4,
08:27–21:37 UTC), each followed by status 200 with all four connectors up. The idle 12-hour
keep-alive has not fired yet (each renewal re-arms it). Evidence: Ember Handoff Log, 11-09 entries.

**Quo repair, feed truth and faster voice — November 8, 2026 (Claude Code, branch `claude/brave-tesla-xnlnr6`, NOT DEPLOYED):**
On 11-08 Ember showed a red Quo light, "Quo needs a new sign-in" and demo calls, 13 days
after the 10-26 consent. Findings: that text is the Worker's `reconnect_required` code,
which only the token owner emits after a failed Quo refresh exchange or on an earlier
durable stop; Google uses the same coordinator and stayed connected, so the binding,
routing and storage work. Workers Logs (read-only, existing Default-environment token)
show the live Worker is still `47108b31` and the Quo owner returned 503 on all 29 calls
from 11-01 21:33 UTC (start of retention) to 11-08 19:33 UTC, each in ≤329 ms, while the
Google owner returned 200 on 121 of 122: the Quo grant stopped between 10-26 and 11-01,
and the old owner recorded no reason. Claude's own Quo connector also lost its
authorization in that period, which points to a Quo-side grant loss but does not prove it. The expired
Cloudflare deploy token is unrelated: the Worker never uses it at runtime (it is still
set, invalid, in the `baxstar-booking` cloud environment). Built, tested, not deployed:
(1) the owner classifies refresh outcomes (provider rejection, rate limit kept as
retryable with the same unspent token, no reply / provider error / bad reply — durable
stop in the first pass, retry schedule since the second), records the last outcome and
logs one fixed-vocabulary line per renewal;
(2) `/api/connectors/status` returns per-connector `health` (source, connectedAt,
lastRenewedAt, renewals, rotations, failure) with no token text; (3) in-app **Reconnect
Quo / Reconnect Google**: signed-in Ember gets a 10-minute signed ticket, the provider
consent opens in a new tab, and the fresh grant is saved straight into a fixed app owner
(never the Cloudflare dashboard, never an old seed); (4) a 12-hour keep-alive alarm
renews idle grants; (5) the discovered Quo token endpoint must be an HTTPS `quo.com`
host; (6) OPS never shows sample calls beside a dead connector, names the cause and
offers Reconnect, and pre-sync sample rows are labelled SAMPLE. Also: Gmail rows and
Signal Log cards no longer show a model placeholder like "no subject returned"; Schedule
rows name their day (Today/Tomorrow), list upcoming events first, and the model is told
the Chicago dates for today and tomorrow; spoken replies start on the first sentence
while the rest is still being written (simulated end-of-speech → first audio 6550 ms →
4407 ms; real devices PROVISIONAL). Release order and the one owner action are in
`docs/DEPLOY.md` "In-app reconnect and grant health". Muse: `docs/MUSE-EVALUATION.md`.

**Ember center stage — October 31, 2026 (Claude Code):** Brady: "Change ember back to her glory days of being center stage.  Try again to be effecient with space with the goal of teh biggest p[ossible skull and a wider text window below. [...] Keep latest iteration otherwise."
Desktop OPS (≥1021px) now stacks the chamber like `fb6500e`, the version where she was
centred: the skull owns the whole upper chamber, sized by its height with no 360px
cap, over a full-width conversation. WHAT'D I MISS / BRIEF MY DAY sit beside her
(full machined plates once the chamber row is 360px+ tall), ENIGMA/SCOPE and
status/VOICE LAB take the top corners, and Model (left) and Clear thread/Effort
(right) take the bottom corners, so the old bottom rail no longer costs her height.
The conversation row has a fixed height (130–132px from 800px tall; 84px on shorter
screens), so a reply never shrinks her. Voice runs as one wide strip in the
composer's place. No page scroll at any of the five desktop sizes. Phone layout,
feeds, dock, voice flow and everything else are unchanged.

Demo-mode measurements, skull / conversation width (was): 1024×700 247 / 519px
(246 / 246); 1100×640 194 / 565 (186 / 268); 1280×720 274 / 673 (266 / 319);
1440×900 406 / 769 (360 / 366); 1920×1080 586 / 1057 (360 / 504). Live mode has no
demo note line, so she gets about 22px more. Tests now require ≥380px at 1440×900
(was ≤360) and keep the 130–180px conversation contract at 1440×900 and 1280×800.
Full `npm run test:release` exits 0.

**Quo reconnected — October 26, 2026 (Claude Code):** the coordinator cutover is live.
Worker `47108b31-7ae5-46af-982c-337eaf15eb4e` (from main `b10b1d1`, PR #60, plus
Brady's two fresh consent seeds) runs the `EmberTokenCoordinator` in required mode and
the `EMBER_VOICE_AI` binding. At 15:32 CDT Brady's signed-in page showed QUO / GMAIL /
CALENDAR lit, LIVE, a real Quo missed call, and live Inbox and Schedule rows. He
reported that the Signal Log, chat and a spoken reply all worked, and that sync is
slow (not critical). PROVISIONAL: Quo still reading Verified read after the first
access token expires. Details: `docs/DEPLOY.md` "Durable token owner".

**Conversation mode update — October 26, 2026:** mouth-started voice now automatically
sends finalized speech, speaks with Jenny and listens again within the active
foreground session. The user's new instruction supersedes older mandatory
review/Send and no-rearm requirements below. Stop/close/hidden-page/typing ends the
session; unfinished or failed turns pause for recovery. Typed questions stay
text-only. Main defaults are now Opus 5.5 / High (preferences v5), including a
one-time migration; subsequent choices persist. Desktop no-scroll and the pinned
dock are retained. See `docs/VOICE-CONVERSATION-PROOF.md` for inspected primary
sources, implementation boundaries and the outstanding physical-device proof.


**Desktop fit correction — October 26, 2026:** Brady clarified the standing
requirement: **OPS must fit the desktop viewport without page scrolling**. This
supersedes the prior foreground handoff's permission to scroll short desktops.
Recovered the viewport frame from `5d911ba` and its earlier one-screen layout
(`a890a93` / `224afe7`), retaining the new voice flow. Desktop now places chat beside
the skull, uses one bottom model/effort rail, and compacts feed previews. Four recent
messages and four returned entries per feed are rendered; saved conversation and
provider context are retained. Select a feed row to expand its excerpt. Phone
stacking and the pinned dock remain intact. The skull adapts to available space
but never shrinks because a reply arrives. No backend changes.

Validation: Pages build, 76 voice/desktop-fit checks, 132 dashboard checks, 87
layout/truth checks, 45 mobile checks and 26 chat checks pass. Desktop renders
were inspected at 1024×700, 1100×640, 1280×720, 1440×900 and 1920×1080.

**Release check green again — October 26, 2026 (Claude):** `fb6500e`, `9437856`
and `db4d7b3` reached main without a PR, so the `release` check never ran on them,
and `npm run test:release` then failed one assertion (35/36 in
`.devtest/ui-rework-check.mjs`, desktop-1440 prompt plates). The plates never
overlapped the reactor (1440×900: reactor y 159–519, plates y 525–557); the check
failed only because the cockpit plates are 32px tall. Fix keeps no-scroll desktop:
mouse desktops keep 32px plates and render pixel-identical to `db4d7b3`; a touch
pointer at desktop width (`(min-width:1021px) and (pointer:coarse)`) gets the 44px
floor back, and the skull's height budget gives up the same 12px. This follows #46,
which scoped the chat-controls 44px minimum to `(pointer:coarse)`. 44px for every
desktop was measured and rejected: page scroll stayed 0 at all five sizes, but at
1024×700, 1100×640 and 1280×720 the skull column overflowed its frame by 2px unless
the skull shrank 12px for mouse users too. The test's overlap clause is unchanged.
Its size floor is now 44px on phones and coarse pointers and 32px on fine-pointer
desktops. A new touch pass checks 44px plates, no page scroll and the skull column
inside its frame at all five desktop sizes; it fails on `db4d7b3`'s src. Full
`npm run test:release` exits 0 (UI 46/46). Touch desktops still get 28px model/effort
buttons; see `docs/KNOWN-ISSUES.md` §10.



**Foreground voice integrated into the large skull (Codex):** `useEmberVoice` now
reuses the lab's browser recognition and same-origin Jenny `/api/tts` path; the old
recording-only modal has been removed. Tap the mouth, speak, finish/review, then
Send. The reply enters regular persistent chat using the selected model/effort and
plays in Jenny's voice; blocked autoplay exposes the native Play control. No mic
starts on load or rearms after a reply. Stop/close/hidden-page/workspace changes
cancel voice, preserve received words/completed chat, and release screen wake lock.
Screen-awake acquisition/denial is visible. Long replies retain full text and label
the spoken first part explicitly to respect the existing 1000-character TTS cap.

The skull is up to 360px wide and no longer shrinks when history appears. Brief
phrases press inward with an orange hot-brand flare and ivory lettering; the
conversation scrolls in a 148px window below. Phrase timing is approximate using
clip progress, not word-level alignment. Reduced motion removes the branding
transform/particles. Phone prompt plates move below the skull to preserve its size;
the six-item pinned dock is unchanged. Phone screens can scroll; the desktop fit correction above supersedes the
previous desktop scrolling exception. Backend, OAuth, voice provider, model defaults and booking app
are untouched. This is a Pages-only release.

Validation: Pages build passes; 66 foreground voice checks, 132 dashboard checks,
26 chat, 45 mobile, 87 layout/truth, 122 alternative/graph/dock, 14 streaming-effort,
36 UI and 38 Pages gateway checks pass. Desktop and phone rendering were inspected,
including the branding impact frame. Recognition, wake locks and providers are
simulated in the browser checks; these counts do not establish physical audibility.

See [`HANDOFF-FOREGROUND-VOICE.md`](HANDOFF-FOREGROUND-VOICE.md) for the approved
scope and `docs/VOICE-REBUILD.md` for current verification. Existing foreground lab
passes are retained; the integrated phone/CarPlay surface remains **PROVISIONAL**
until Brady performs one brief foreground check. Background/app-switch/lock tests
are explicitly out of scope; older five-turn and backend-activation gates below
are historical and do not describe this approved reuse of the tested lab path.

**Main chat defaults to Medium — 2026-10-23 (Codex):** Brady requested Medium
effort. Opus 5.5 remains the default model. Preference version 4 applies Medium
once to older saved effort settings while preserving model choices from version 3.
Later manual effort choices still persist. Dashboard sync remains Haiku 5.5/Low;
the separate Voice Lab is unchanged. Build/Pages staging and 14 streaming-effort
checks pass. Browser checks verified fresh phone defaults, existing desktop
preference migration, and a saved override, including subsequent choice/reload.

**Signal Log in the dashboard — 2026-10-23 (Claude):** YOUR TOOLS → Signal Log now
opens the page in an overlay (same sheet as the Knowledge Graph, a same-origin
frame; the dock's six tiles are unchanged). Every card carries its action links:
`Open in Gmail ↗` / `Open in Google Calendar ↗` in a new tab, and **Ask Ember**,
which closes the overlay and places the card (title, summary, source fact, why, next
step) in the composer unsent; standalone it is `index.html?ask=…`. Same-origin
messages only (`ember-signal-ask`, `ember-signal-close`). The OPS Inbox and
Schedule rows got the same treatment: the sync prompt now returns each message's
Gmail id and each event's htmlLink, and a row shows `Open in Gmail ↗` /
`Open in Calendar ↗` only when the page can build or allowlist the URL itself
(Gmail id pattern; Google calendar hosts over https). Hostile values render no
link; the dashboard check proves both. The Signal Log gained a third reader, Quo
(missed calls and voicemails, 48 h, both inboxes, `source: "quo"`), with its own
health row; it reports Unavailable until the coordinator cutover restores the Quo
grant and never blocks Gmail or Calendar. Also: the Schedule panel's
one-word-per-line titles are fixed (PR #54, long calendar details wrap under the
title). Verified here: dashboard 117/117, layout 87/87, UI 36/36, Signal Log 25
browser scenarios + 31 contract tests. Worker, grants, voice and dock unchanged.

**Voice check v6 — 2026-10-22 (Claude):** switching apps mid-reply no longer cuts
Ember off; only an already-playing reply continues (mic and requests still stop).
Next physical check: start a spoken reply on CarPlay, switch to Maps, and report
whether she keeps talking. Details: `docs/VOICE-REBUILD.md`.

**Signal Log live feed — 2026-10-22 (Claude, taking over from Codex):** Codex's
`/signal-log/` page (draft PR #50) is merged onto main and now reads Gmail and
Calendar by itself when opened signed in at ember.baxstarfishing.com: one
`/api/messages` call per provider, Haiku 5.5 at low effort, bounded to 25 inbox
messages from 7 days and 40 events from −2 to +14 days, verified only by a
successful `mcp_tool_result` for that provider, projected per record into the
page's v1 contract. YOUR TOOLS gained a Signal Log link (12 links; the rail still
fits on one screen at 1440×900). Verified here: full release matrix green with the
new feed tests (24 browser scenarios, 31 contract tests). PROVISIONAL: the
signed-in read on the custom domain, recorded in Known Issues §9 once Brady
confirms it. Worker, grants, voice and the dock are unchanged.
**Voice check v5 interruption recovery — October 22, 2026 (America/Chicago):**
Brady clarified that text disappeared on return, leaving nothing to replay. v4's
hide handler aborted recognition and discarded provisional words; the interrupted
report had no finalized transcript. v5 preserves words already received as an
editable, clearly marked draft before stopping capture. Continue talking appends
to the reviewed draft only after an explicit tap; Send remains explicit. Completed
text/replies remain available after tab hiding, and playback still needs a tap.
Late result callbacks during abort cannot overwrite the recovered draft. If no words
arrived, the page explains that; it cannot recover unrecognized speech or a full
page reload. Drafts stay in memory only. Recovery is marked Limited, not a fresh
uninterrupted Pass. No Worker, voice/model, connector or dashboard activation change.
Validation: 32 timing/recovery checks, 50 browser checks and 38 Pages gateway checks
pass; Pages build passes. Desktop and phone rendering checked (phone at 3x scale).
Real tab/app-switch recovery remains to be checked when Brady returns; no more
physical testing was requested tonight. Latest main `f92be1c` was fast-forwarded
before publication, preserving Claude's model-rollout documentation correction.


**Extended Mac report — October 22, 2026 (America/Chicago):** the pasted file
extends the same `2026-10-22T07:29:36.775Z` session; do not count its first turn again.
Brady says the computer tests worked very well until tab switching, which turned
the mic off. Events preserve the first full turn's original Pass at 34840 ms and a
later Failed recording at 191722 ms; the turn's latest observation overwrites its
earlier Pass. Retain both observations. The first tab hide occurred after completed
reply playback. After returning, a new speech-only request played and a new microphone
session started, showing recognition restart without reload. A second tab hide
then aborted that capture; recognition ended 1 ms later. No subsequent full
Talk/Send/Play recovery cycle is present. The visible cutoff matches the lab's
explicit `visibilitychange` → `stopAll` behavior, not proof of an OS/browser inability
to run background audio. Background conversation remains outside this lab's scope.
No new runtime repair or repeated tab-cutoff test is needed on this evidence.


**Mac Chrome physical pass — October 22, 2026 (America/Chicago):** Brady's v4
report started at `2026-10-22T07:29:36.775Z` (02:29 CT), with notes “done on m4 mac
in chrome. worked well.” One full microphone turn records Pass, mic indicator off
and reply audible. Chrome 155 reported recognition end, complete streamed text,
HTTP 200/audio (45792 bytes), and playback ending. First reply text arrived 806 ms
after Send; playback began 971 ms after Play. Audio-session `unavailable` /
`not-applicable` is expected on this desktop path, not a failure. This is **one Mac
Chrome full pass**, separate from the two previous iPhone/CarPlay full passes.
Repeated-turn and interruption/recovery gates remain open; no runtime change is
justified by this success. The skull panel remains recording-only.

**Outstanding phone interruption evidence:** the October 21 session beginning
`13:02:27.399Z` stopped capture on tab hide and reported recognition end 48 ms later.
No text or TTS request followed. Brady's notes say the recording light went out,
but the saved result is Failed with both physical checkboxes false; retain that
conflict rather than silently marking Pass. He subsequently reported failure on
switching tabs/apps. No fresh Talk/Send/Play attempt after returning appears in that
report, so expected cancellation is observed but recovery failure/success is not
isolated. Next phone check: return to Safari and explicitly start a new turn without
reloading. Do not add automatic listening or claim background voice is supported.


**Second full v4 physical pass — 2026-10-21 UTC:** the supplied session began
at `12:59:42.536Z`, with device notes “All worked well.” In the ongoing Safari/
wireless-CarPlay test context, one microphone turn records `pass`,
`micIndicatorOff: true`, `replyAudible: true`. Recognition ended after the 750 ms
grace, streamed text completed, and reply TTS returned HTTP 200/audio (33984 bytes).
The browser accepted playback mode and emitted playing/ended, then requested auto.
The separate fixed-sentence test also completed, but is not a microphone turn.
There are now **two confirmed full v4 turns across two sessions**, not five repeated
turns. Three additional complete turns are needed for the requested five-turn count;
keep the same page open for the next turns to exercise repeated handoff. Active-turn
cancellation, interruption and recovery still need evidence. Tab hiding in this
report occurred before testing and after completed playback; it does not prove
interruption recovery. No new runtime repair is warranted by this successful report.
The integrated skull panel remains recording-only pending its release gates.


**First full v4 physical pass — 2026-10-20 UTC:** after reporting silent playback
in ChatGPT's in-app browser, Brady was asked to compare in standalone Safari and
replied **“Worked”**, supplying the v4 session begun at `02:42:06.673Z`. The successful
microphone turn explicitly records `result: pass`, `micIndicatorOff: true` and
`replyAudible: true`. Recognition ended, the streamed text completed, and the reply
returned HTTP 200/audio (75888 bytes), with accepted `playback` mode, playing/ended
events and a request to restore `auto`. This is one user-confirmed complete spoken
turn in the ongoing wireless-CarPlay test context. The report cannot identify the
physical speaker route or independently distinguish embedded from standalone Safari.
Do not attribute causality solely to either the browser switch or v4 mode request.

The initial fixed-sentence test was paused and later cleared/cancelled before Talk;
it is not a second full pass. Session state is unavailable in this browser, while
type is reported; that alone is not an error. Use standalone Safari as the current
successful test path. Next: four more complete turns for the five-turn gate, then
cancellation/interruption/recovery checks. No further speculative audio fix is
warranted by this successful report. Keep the main skull panel recording-only and
repeated-device reliability PROVISIONAL until the release gates are met.


**Wireless CarPlay handoff — 2026-10-20 UTC:** Brady's v3 report began at
02:29:15.636Z. He explicitly confirmed the initial fixed test sentence was audible
through the truck speakers before Talk. After microphone use, replies were silent.
All five speech attempts returned HTTP 200/audio (22320–40464 bytes) and emitted
playing/ended; none reported provider refusal, decode failure or autoplay rejection.
Three spoken questions produced completed text replies. One recognition attempt
aborted and the following attempt recovered. Brady witnessed the mic indicator off;
the last turn records `micIndicatorOff: true`, `replyAudible: false`. Earlier turns
are physically unrecorded. This isolates a post-capture audibility problem; it does
not identify the actual output route or prove an iOS audio-session defect.

**Bounded lab repair:** Voice check v4 feature-detects the experimental Audio Session
API on iPhone/iPad and requests `playback` before playing, only while recognition is
off. It returns to `auto` after playback, error, cancellation, page hide and before
new capture; native-player replay can reacquire playback mode. Missing/rejected APIs
fall back to the existing player. Report v4 adds allowlisted session state/type and
media-element mute/volume snapshots (not hardware volume or output-device identity).
No mic auto-arm, extra microphone acquisition, forced volume, provider/voice change,
Worker/connector deployment or dashboard voice activation. Next physical proof:
on v4, hear the fixed sentence, then complete one Talk → Send → Play turn through
the truck speakers. If still silent, stop adding speculative audio workarounds and
compare routing/volume/session evidence with one phone-only turn. Hardware outcome
remains PROVISIONAL until Brady reports it.

Validation: 27 timing checks, 46 browser checks and 38 Pages gateway checks pass;
`npm run build:pages` passes. Browser microphone/audio/session events are simulated.

Production publication verified: Pages deployment `df6104be-2984-4a77-943b-b92b33a9fec7`
completed successfully at **2026-10-20 02:40:35 UTC**, serving commit `2f955d0` on
`https://ember.baxstarfishing.com`. Worker/settings were not changed. Workspace public
probe returns HTTP 403 without a signed-in session; actual signed-in v4 playback
still requires Brady's device check. No claim of a physical CarPlay fix yet.



**Speech compatibility hotfix — 2026-10-18, 22:00 America/Chicago:** Brady's
speech-only v3 screenshot confirmed HTTP 502 / provider connection refusal. The
current edge-tts 7.3.1 client uses a v2 connection-token algorithm while the live
Worker used v1. Implementation `d9a826c` updates the canonical Worker and adds a
licensed server-only port verified against 38 independent Python reference vectors.
239 existing Worker checks and five new tests pass. The exact narrow deployment
candidate additionally passes its WebSocket/MP3/chat/host-gate test in workerd.
The application build also passes; application code and generated UI behavior are
unchanged. All speech-provider responses in these tests are synthetic.

Live Worker version **`f8d6ac15-844d-4e59-b0ed-20f8822dcf09`** is at 100%, deployment
`6f00f0b8-39bc-4078-9cc1-4f6645fdf18e`, created October 19 03:00:33 UTC. The upload
changes only the existing live Worker's token function/version plus the helper
import/module. Downloaded deployed module hashes match the tested candidate. All
12 existing bindings and runtime settings were verified unchanged; there is no
coordinator migration, new secret/provider account, alternate voice or Access change.
Jenny remains `en-US-JennyNeural`. The rest of the deployed Worker still uses the
older connector implementation; do not confuse this narrow hotfix with deploying
the canonical coordinator configuration. See Deploy for the reproducible patch.

**Phone speech confirmed — 2026-10-19 UTC:** after the deployed repair, Brady
answered the fixed-sentence **Test Ember’s voice** check: **“I hear Ember’s voice.”**
This is user-reported live provider output and physical phone audibility for one
speech-only attempt, beyond the synthetic tests above. No success report/export or
exact browser/output route was supplied. Full spoken turns, repeated cycles,
physical mic release, interruptions and wireless CarPlay playback remain unverified
after the repair. Next: one complete phone turn, then a parked CarPlay test.
Jenny remains selected; the orange mouth remains recording-only.

Latest local continuation: **2026-10-18 (America/Chicago)**. Production evidence below remains dated
2026-09-20 unless explicitly stated otherwise.

**Voice device report, 2026-10-18:** Brady reports successful microphone transcription
and text replies on his iPhone alone and through wireless CarPlay, with no audible
reply in either test. The supplied older-lab v2 report records two failures before
`audio-ready`; the generic error omits the HTTP/provider cause. This is partial
physical success, not a complete voice pass. Mic release remains unconfirmed.
The successful signed-in streamed reply supplies current connector-free Pages/Worker
chat evidence; the earlier pending typed binding probe need not be repeated.
Live Worker `6110e34c-2363-41c5-a5f6-fab751ecb717` still uses JennyNeural through the
unofficial Edge TTS service. The disabled new adapter uses a different voice and
must not silently replace Jenny. The next diagnostic isolates one speech request
without mic or chat and preserves safe failure details. No backend, credentials or
voice activation change is implied. See `docs/VOICE-REBUILD.md` for precise evidence.

**Voice check v3:** the isolated lab now has a fixed-sentence **Test Ember’s voice**
button beside phone opt-in. It uses the existing Jenny endpoint without mic/chat.
Reports preserve separate, bounded attempts with HTTP/content/stage/failure details,
including known provider rejection categories, while excluding raw response text.
Retry, cancellation and playback blocks remain distinct. The v3 script URL is
versioned to avoid the earlier cached-script ambiguity. Local verification passed
**105 focused checks** (27 phrase-grace, 40 lab/browser, 38 Pages gateway), plus
`npm run build:pages`; desktop/phone layouts were inspected. These are simulated
speech/provider checks, not a live audio repair or physical speaker pass.
Implementation `a608230ae8000771f7430938f78d686e22bb7b85` is pushed to `main` and
the alternative branch. Cloudflare production deployment
`f484ffaa-d2b5-4c90-8bcf-09fcce24eb64` completed every stage successfully at
**2026-10-18 21:35:18 America/Chicago** (October 19 02:35 UTC), with
https://ember.baxstarfishing.com as its alias. Immutable checkpoint:
https://f484ffaa.baxstar-ember.pages.dev . The actual service error and an audible
physical reply remain pending. The workspace cannot perform the signed-in request;
historical observability queries also return permission-denied with the current
deployment token. No additional token scope or Access bypass was added.


**Mission Control/mobile continuation, 2026-10-18:** Brady authorized fixing the
two-tab save conflict and mobile usability without waiting for voice testing.
Canonical saves now use revision-checked IndexedDB transactions shared by board
edits and reviewed OPS tasks. The old localStorage bytes stay as a recovery copy;
new saves never overwrite them. Losing tabs retain downloadable drafts. Commit
aborts, typing while saving, denied storage, malformed records and old-version
tabs retain explicit recovery paths. See Known Issues §5 for migration/limits.
The deterministic stale-read regression fails on untouched `dc83045` and passes
with the repair. Mobile Lake/time controls now wrap correctly, Mission Control
uses readable text and larger touch targets in portrait/landscape, and switching
tools starts at the top. The pinned six-item dock and existing visual design remain.
`CHROME_PATH=/usr/bin/chromium npm run test:release` passed with exit 0: **1008 checks
across 19 suites**, including
24 local-state, 26 chat and 45 touch-mobile checks, the unchanged backend contracts,
graph/Caption Studio regressions and simulated voice checks. Generated HTML matches
the staged Pages payload. Phone portrait/landscape screenshots were inspected.
Implementation `7ea389ad0c625fb4fcc89178d092af5ab8518842` is pushed to `main` and the
alternative branch. Production deployment `662422a8-fa47-4ef8-903f-203dcb1d27b3`
completed at **2026-10-18 02:04:46 America/Chicago** (07:04:46 UTC), with every
Cloudflare stage successful and the custom domain as its alias. Immutable URL:
https://662422a8.baxstar-ember.pages.dev . Authenticated API metadata confirms
this as the canonical production deployment. The custom domain is active; the
workspace's unauthenticated live probe still returns 403, so signed-in rendering
and real iPhone behavior are not claimed as verified here.
This is UI-only: Worker `6110e34c-2363-41c5-a5f6-fab751ecb717`, credentials, model
choice and `EMBER_VOICE_RELEASED=false` remain unchanged. Gmail/Quo fresh consent
and the signed-in gateway check still await Brady; physical iPhone/CarPlay tests
remain open. The selected female Ember voice is the intended voice (no voice clone).

**Production publication request, 2026-10-17:** Brady explicitly requested the current
website on `ember.baxstarfishing.com`. This is a Pages-only release: authenticated
inspection of the live Worker source confirms all four current model IDs are already
accepted by version `6110e34c-2363-41c5-a5f6-fab751ecb717`. No Worker, OAuth grant,
secret, coordinator, or speech-provider activation is part of this publication.
`EMBER_VOICE_RELEASED=false` keeps the mouth panel recording/playback-only on the
production hostname too. The future backend cutover remains separate. The known
intermittent Mission Control multi-tab save issue remains open; use one editing tab.
The complete release matrix passed in the preceding continuous session; the small
production voice gate receives a fresh build and focused voice verification.

**Voice continuation, 2026-10-17:** the orange mouth now opens an explicit recorded-
voice preview. Opening Ember/panel never arms the mic. Preview hosts permit local
record/playback only. The new production path records with MediaRecorder, releases
capture, transcribes through official Workers AI, reviews/sends into ordinary chat,
and requests official speech output. It does not use browser SpeechRecognition or
replace legacy `/api/tts`. New speech routes remain disabled pending an AI binding,
activation, existing backend rollout and actual provider/device proof. No live Worker
or secrets changed. See `docs/VOICE-REBUILD.md` for recovered code, Claude's corroborating
handoff, branch reconciliation, iPhone 17 Pro/iOS 27.0.1 (reported) test plan, and native
app tradeoffs. This preview is not proven hands-free voice or a production release.

**Alternative visual continuation:** `codex/ember-brass-pressure-alt` starts at the
saved handoff `108d444`; `codex/ember-command-plate-light` and its working design are
preserved. Brady supplied Argon HTML and asked for vivid warm colors, outlined/tactile
buttons, brighter text, and its knowledge graph, while explicitly retaining the large
skull and pinned six-item dock. The alternative adds that finish and an interactive
20-node/34-link Foundry atlas. Brady's newer, complete **Universal Responsive Modal
v2** upload now supplies the graph's exact node layout, coral/brass finish, glass
filters, rotating rings, and moving particles. Desktop source details become a
collapsible phone drawer. Search, domain filters, drag/pinch/wheel/keyboard zoom,
motion pause, reduced motion, and phone source selection work locally. Brady then
requested removal of the duplicate Source map tab: the overlay now offers Foundry
and The Works, with the original graph linked only in `docs/ALTERNATIVE-PREVIEW.md`.
The atlas describes reference
relationships; it does not represent live data flow or change another application's
repository. See `docs/ALTERNATIVE-PREVIEW.md` for provenance and the release checkpoint.

The earlier alternative was pushed at implementation commit `74c3ae3` and published to
**https://3ee28ad7.baxstar-ember.pages.dev**. Cloudflare's API confirms all preview
deployment stages succeeded at 2026-10-17 02:54:26 UTC. Combined local verification
is 830 passing checks and the one pre-existing concurrent-save failure described
below; this is not a production release or a fully passing release matrix.

The v2 graph continuation passes **285/285 focused browser checks** (alternative,
ecosystem, UI, layout/truth), plus the production build/Pages staging. Desktop,
phone portrait, 320 px narrow phone, and phone landscape were visually inspected.
All application source outside the graph section is unchanged. The full release
matrix was not rerun; the concurrent-save blocker remains open. See the alternative
preview document for upload provenance. Implementation `9096488` is pushed and
published at **https://1cd6c549.baxstar-ember.pages.dev**; all Cloudflare preview stages
succeeded at 2026-10-17 18:39:18 UTC. Brady subsequently signed into that preview,
reported that it looks good, and provided a styled screenshot. The latest preview
follows https://codex-ember-brass-pressure-a.baxstar-ember.pages.dev; the immutable
`1cd6c549` checkpoint retains the old third tab.

The dashboard now links to the isolated Voice Lab. Adjustable phrase grace, manual
Finish, Escape cancellation, transcript copy, and state-driven instrument lighting
are implemented there. Pages previews allow microphone/transcript testing only;
their gateway deliberately cannot send chat or TTS requests. Physical voice and the
Worker/model/fresh-consent production rollout remain open gates.

**Access rechecked, 2026-10-17 UTC:** the environment's Cloudflare API token verifies
as active, and authenticated reads confirm the Ember Worker and Pages project in
account `9d1afb55bb78592212916ec0244bd8e4`. The preserved original branch already has
a successful Pages **preview**, `https://5b56930b.baxstar-ember.pages.dev` at `108d444`.
That is distinct from a production release. The Worker still serves version
`6110e34c-2363-41c5-a5f6-fab751ecb717` from October 16; the coordinator binding/new
consent seeds are absent. This session has no signed-in production browser, and its
network proxy cannot render the preview host. Ask Jev, Drive, Registry, and Relay
tools remain unavailable. No production or booking-app changes were made.

**Newly reproduced release blocker:** full alternative validation exposed a stale
cross-tab localStorage read in the existing simultaneous-board-edit test. It also
reproduces against preserved `108d444`. Web Locks alone did not prevent the second
tab from replacing the first edit; see Known Issues §5. The persistence code is
unchanged in the visual alternative. Do not treat a later passing rerun as a repair
or release production until the regression is resolved.

**Local continuation, 2026-10-16:** branch `codex/ember-command-plate-light` contains
the command-plate design refinement and subsequent connector/sync reliability
repairs. A SQLite Durable Object now coordinates refreshes across Worker instances,
persists rotations, and prevents replay after ambiguous refreshes or restarts. The
new coordinated seed secrets require fresh consent; legacy KV is not imported.
Partial/failed syncs distinguish updated, retained, and demo feeds, with STALE
indicators after failures. These changes have not been deployed. The authenticated
cutover and production verification remain open. See `docs/DEPLOY.md`,
`HANDOFF-CINEMATIC.md`, and Known Issues §1c–1d for scope and restart steps.
Offline notes now distinguish incomplete setup, a needed sign-in, and a temporary
failure; they preserve verified data and discard unknown provider error text.
The latest continuation also repairs manual revenue parsing and Mission Control's
local persistence. Money entry preserves cents; unreadable boards are never reset
on mount. Failed or conflicting saves retain the draft across tool switches with
retry/download controls. Board edits and reviewed OPS tasks share a Web Lock where
supported. These local protections do not add cross-device sync or external writes.

**Preserved baseline validation:** full `test:release` passed with system Chromium:
771 checks across all 15 suites, including 17 local-state regressions. The unchanged
Worker/config also passed Wrangler 4.135.0 dry-run at the prior checkpoint. This
includes real workerd/SQLite with synthetic providers, not live OAuth or physical-device proof.

**Recorded production status (2026-09-20):** the desktop revival is deployed. PR #43 merged to `main` at
`add4a8c28c17f70b3463d5ad786833f5e5a7880a`; release commit
`063237de6bfc45eb562eb9dbd82a9eb8b651a6f8` is live through Pages deployment
`1f56234b-f359-43f2-ba38-c839d2e6b415`. The same-origin gateway, Worker host gate,
ordinary signed-in chat, live OPS sync, and the isolated lab's streamed text/TTS browser
path have production evidence. Data-free connector status, one controlled Drive-outbox
write, real microphone behavior, and physical speaker audibility remain pending.
Desktop voice is still an isolated experiment until Brady passes the physical five-run
Mac Chrome gate. Reliable iPhone voice is an approved experiment with a separate
physical-device gate.

## What Ember is now

Ember is Brady Baxter's desktop-first AI command center for Baxstar Fishing and Lakes
Golf Simulator. It is one daily operating system, not a set of demos:

- **OPS:** calls and voicemail, unread email, schedule, manual revenue, quick actions,
  the YOUR TOOLS row, and the WHAT'D I MISS / BRIEF MY DAY push-plates beside the
  reactor; one screen tall on desktop. Dock: OPS · Caption Studio · Knowledge Graph
  (alternative overlay: Foundry + The Works) · Google Drive · FareHarbor · Projects.
- **Chat:** a readable persisted Claude thread with streaming replies, Stop, Retry,
  Copy, Clear, keyboard controls, safe lightweight formatting, and explicit
  connector/error states.
- **Mission Control:** browser-local project state, next actions, task lists, links,
  effort estimates, decisions, and reviewable local task drafts. Saving a task does
  not send it to Quo.
- **Projects:** the lighter session-maintained progress bars and Zapier-usage summary.
- **Baxstar Studio:** Caption Studio, AI Handoff, Drive librarian, HTML Viewer, Image
  Filters, GitHub, and reusable snippets.

Live data is deliberately honest. A degraded connector response cannot replace OPS
panels or label generated/demo data as live. Revenue remains manual until a real
booking-system source is chosen.

## Voice policy

The former phone/wake-word stack is not part of the application. The new explicit
recording preview is a separate user-authorized experiment; see `docs/VOICE-REBUILD.md`. Brady's latest voice
direction, recorded in the Ember Handoff Log and Agent Relay on 2026-09-20, calls for
excellent desktop voice and chat and prefers reliable iPhone voice if feasible. The
historical removal is release history, not a permanent product prohibition.

Desktop voice may return only after the isolated probe at
`work/desktop-voice-probe/` passes five real turns in desktop Chrome. The approved
interaction is explicit and one-turn: click Talk, review/correct the transcript, send
it, then optionally play the reply. Automated tests do not prove microphone release,
recognition quality, audible playback, permission recovery, or repeated timing.

Until Brady records a pass, desktop microphone and speaker behavior is
**PROVISIONAL**. A pass permits the explicit desktop interaction tested. An opt-in iPhone
lab must separately prove repeated turns, interruptions, permission recovery, playback,
and microphone handback on that phone before integration. Neither pass establishes wake
words, background listening, automatic restart, or full duplex.
The complete historical implementation remains recoverable on
`snapshot/voice-era-final`.

## Current architecture

```text
Authenticated browser
  -> https://ember.baxstarfishing.com (Cloudflare Access)
  -> Cloudflare Pages static dist/
  -> same-origin /api/* Pages Function
  -> EMBER_API service binding
  -> ember-claude-proxy Worker
  -> Anthropic / neural TTS / approved read-only MCP connectors / Drive outbox / Google Contacts (create only)
```

- Pages builds `main` with `npm run build:pages` and publishes only `dist/`.
- `functions/api/[[path]].js` accepts the exact production hostname, the exact paths
  in its `ALLOWED_PATHS` list, and only POST/OPTIONS. Preview and lookalike hosts are denied.
- The Worker owns secrets, provider destinations, model/body limits, OAuth, TTS, the
  private Drive-outbox destination, and the server-controlled connector tool allowlist.
  Browser-supplied destinations, tokens, tools, and tool configuration are discarded.
- The local branch adds the private `EMBER_TOKEN_COORDINATOR` binding. Each grant
  has one SQLite Durable Object; Google's 3 connectors share an owner. The namespace
  and fresh-consent secrets have not been provisioned by this session.
- Ordinary chat can read the approved Quo, Gmail, and Calendar tools. The separate
  Drive librarian can search and read approved Drive data. Neither can send messages,
  create external tasks, alter mail/calendar data, or write Drive files. `/api/contacts` is
  separate from chat and can only create a contact he confirmed ([CONTACTS.md](CONTACTS.md)).
- The deployed public `workers.dev` hostname accepts only the manual OAuth
  start/callback GET routes. Forged-Origin POSTs to all four `/api/*` routes returned
  404 on both ordinary and trailing-dot host forms; Google OAuth start still redirected
  to `accounts.google.com`. `Origin` is CORS policy, not authentication.

Quo, Gmail, Calendar, and Drive credentials were all reported connected by the live
credential-status route earlier on 2026-09-20. The revived release has not yet repeated
that data-free status call. It did complete a signed-in live OPS auto-sync without
model-generated fallback: the panels reported 0 calls, 5 unread messages, and 0 calendar
events; no private item content was recorded in this repository. Main chat completed,
surfaced one transient connector-degraded response honestly, and completed the focused
follow-up without the degraded banner. That recovery is evidence of the released path,
not a blanket guarantee that every connector is continuously available.

## Verified in this revival

The historical September release matrix was green: **562/562 checks**. The preserved
October branch's complete 771-check matrix is recorded above and in
`HANDOFF-CINEMATIC.md`; alternative validation is in `docs/ALTERNATIVE-PREVIEW.md`.

- production build and exact Pages staging payload;
- Worker contract and security tests: 193/193;
- Pages gateway tests: 36/36;
- chat regressions: 26/26;
- dashboard checks: 30/30;
- layout/truth checks: 81/81;
- streaming/effort checks: 9/9;
- ecosystem graph checks: 32/32;
- UI rework checks: 34/34;
- Caption Studio browser checks: 46/46;
- desktop and opt-in phone voice-lab simulations: 24/24;
- Drive outbox tests: 27/27;
- posting-time tests: 24/24.

Browser checks cover desktop, laptop, and phone widths with intercepted external calls.
Production verification also established:

- the merged Pages build rendered successfully on the custom hostname;
- unauthenticated requests to the custom host, its `/api/messages` path, the exact production
  Pages alias, and the current deployment alias all redirected to Cloudflare Access;
- before the Worker update, a signed-in connector-free `stream:false` lab request
  completed through the Pages binding in 1.3 seconds;
- Worker version `ac3b4578-5a04-4abf-9286-8e95663517d5` deployed with existing secrets
  preserved and the server-only `OUTBOX_URL` configured;
- after the Worker update, a signed-in streamed lab reply completed in 1.4 seconds;
- explicit lab playback received neural audio, entered the browser's `playing` state,
  reached `ended`, and left the UI at `Playback ended` with the mic off;
- ordinary main chat and a count-only connector follow-up completed, live OPS sync
  populated verified panels, a Drive librarian title search found the Ember Handoff Log
  without reading its contents, and all 11 sponsor handles matched their owner source.

These checks still do not prove a real microphone, physical speaker audibility or audio
quality, continuous connector availability, or a successful Drive-outbox write.

## Remaining gates

0. (2026-10-15 release) Deploy the Worker before merging the UI that sends the new
   model IDs, then send one message per model and confirm each served-model stamp; re-check
   Quo's status (see `docs/KNOWN-ISSUES.md` §1a–1b). This branch also requires the durable
   owner/fresh-consent cutover in `docs/DEPLOY.md`; do not copy legacy refresh secrets.
1. Run the data-free signed-in `/api/connectors/status` call through the Pages binding.
   Treat the earlier all-connected report, the verified live OPS sync, and the observed
   chat recovery as separate evidence rather than substitutes for this route check.
2. Publish one controlled Caption Studio draft and confirm `/api/outbox` reports success
   only after the private Drive file exists. The Worker secret is configured; the write
   itself is not yet verified for this release.
3. Have Brady complete the five-run physical Mac Chrome voice gate. Test the opt-in
   iPhone lab separately for repeated turns, interruptions, and microphone handback.
   Integrate only the interaction and platform that passes its physical gate.

## Canonical files

| Concern | Owner |
| --- | --- |
| Application behavior, markup, and CSS | `src/baxstar-ember.jsx` |
| Anthropic, connector, OAuth, and TTS gateway | `proxy/cloudflare-worker.js` |
| Same-origin Pages API relay | `functions/api/[[path]].js` |
| Production HTML generator | `build.mjs` |
| Exact Pages payload | `scripts/stage-pages.mjs` |
| Local preview generator | `scripts/sync-standalone.py` |
| Desktop voice feasibility gate | `work/desktop-voice-probe/` |
| Design constitution | `docs/BUILD-PROMPT.md` |
| Deployment procedure | `docs/DEPLOY.md` |
| Current risks and deliberate limits | `docs/KNOWN-ISSUES.md` |
| Locked compatibility details | `HANDOFF-CINEMATIC.md` |
| Ownership and provenance | `SOURCES-OF-TRUTH.md` |

`index.html`, `_preview.html`, and `dist/` are generated outputs. Never hand-edit or
build from them.

## Rules that must not drift

- Never put API keys, OAuth tokens, refresh tokens, or other secrets in client files
  or Git.
- Keep drafts, replies, posts, and tasks reviewable before external action. General
  chat is read-only even when a prompt asks it to act. A contact is saved only by its own
  route, after his own yes.
- Preserve frozen IDs, storage keys, business contexts, connector names/routing, and
  persisted shapes unless Brady explicitly changes them and a migration is supplied.
- Preserve the warm steampunk identity and fixed CSS brass dock — including the tile
  animations (gear spin, lever throw, furnace glow, FareHarbor wheel) and the rule that no
  dock motion may draw a second outline of a painted mechanism. Fishing and golf are
  restrained engravings, not alternate themes.
- Keep hosted chat useful when optional connectors fail, while never presenting
  connector-free output as live business data.
- State local, simulated, production, and physical-device verification separately.

## Resume procedure

1. Read `AGENTS.md`, this file, `SOURCES-OF-TRUTH.md`, and the current Ember Handoff
   Log standing-truth block.
2. Inspect the branch and working tree before changing anything.
3. Edit the canonical owner, not a generated output.
4. Run `npm run test:release`; use targeted suites only for focused iteration.
5. Follow the staged production sequence in `docs/DEPLOY.md`; do not deploy the Worker
   host gate before the same-origin production gateway is proven.
6. Mark anything requiring Access, OAuth, providers, a real microphone, or speakers
   **PROVISIONAL** until it is tested there.
