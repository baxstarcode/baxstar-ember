# Ember — Known Issues and Deliberate Limits

**December 28, 2026 · His voice drops out on monitor or USB speakers; cause not proven.** Brady hears the sound drop
partway through a reply while the page reports it played to the end. The talk-over microphone no longer opens during a
reply (see [CURRENT-STATE.md](CURRENT-STATE.md)), which removes the one thing Ember did to the sound system mid-sentence.
Not proven to be the cause: no test here has his speakers, and it was never tried with Talk over Ember off. The voice
trace now carries `ear` and `dev` so the next drop can be read against them. Also open: Chrome's speech service answered
"network" 7 times on December 28 (2:23 and 3:11 AM CT); the backup microphone covers it, the cause is unknown.

**December 24, 2026 · Adding a contact is not proven on the real account yet.** Every check used a stand-in Google. Not
seen: Google's own consent page, the People API switched on in the Cloud project, a real create and read-back, and a yes
spoken on the iPhone. Google's contacts permission also covers editing and deleting; Ember's code is what limits it to
creating. Limits on purpose are in [CONTACTS.md](CONTACTS.md).

**December 22, 2026 · Ember 2.0.** Not proven on a device yet: voice speed on the iPhone,
talking over her on the Mac, two devices matching boards, and the new model IDs. The exact
checks are at the end of [VOICE-2.md](VOICE-2.md). Known limits, on purpose:

- Ember cannot ring a phone, so "remind me" saves a plan and offers Add to Google.
- Plans repeat by day of the week only. "Every month" is kept once and says so.
- The focus timer's sound plays only while Ember is open on screen.
- A counter tapped on two devices before they match keeps the newer count.
- Asked in unusual words, a private question costs one extra request before the lookup.
- The board is saved in the browser. Clearing site data clears it unless matching is on or
  a copy was saved from Settings.

**December 13, 2026 · Live web checks pending.** Current provider schemas and
simulated results cover web research. An org restriction, empty result or
tool error can still prevent verification. Research can take longer than
a normal answer. A paused turn needs a narrower request. See
[research limits and checks](RESEARCH-AND-WORKSPACE.md).

**Current foreground voice boundary:** the main skull uses automatic foreground
turns with Aria or the selected ElevenLabs voice and visible wake-lock state. Browser
and regression checks cover the integration; the new physical phone/CarPlay check
remains provisional. Background listening is not supported or required. The old
recording-only modal, full Worker activation requirement, and five-turn integration
hold below are historical; Brady authorized the narrower foreground integration.
See `docs/VOICE-REBUILD.md`. Aria's unofficial Edge TTS service remains an existing
availability dependency. Full replies are kept in chat. Since 2026-11-14 a conversation turn
speaks at most 4 sentences, 3 times of day or 420 characters ("Short version spoken"; "keep going"
reads on); an explicit Read reply is labeled when the 1000-character endpoint limit is exceeded.


Last updated from the working repository on **2026-10-26 (America/Chicago)**. Recorded production
verification remains dated 2026-09-20 unless stated otherwise. This is the active
ledger; Git history and the Ember Handoff Log preserve the closed issue record.

## 0. Alternative preview and voice verification boundaries

**Recorded voice update (2026-10-17):** Brady authorized a new explicit recording
preview behind the orange mouth. It can record and play locally on preview hosts;
it never auto-arms and does not use SpeechRecognition. Official transcription/speech
adapters are implemented but disabled until the AI binding and existing production
rollout are ready. iPhone 17 Pro/iOS 27.0.1 (reported) with wireless GMC CarPlay still
needs physical proof. See `docs/VOICE-REBUILD.md`; the legacy probe below is a separate
historical path, not the only permitted experiment.


**Status: PREVIEW ONLY — production and physical-device gates still open**

`codex/ember-brass-pressure-alt` preserves the original branch while adding Brady's
requested button finish and Foundry graph. See `docs/ALTERNATIVE-PREVIEW.md` for its
validation and deployment checkpoint. Cloudflare API authentication now works;
the historical lack of a token is resolved. The session still lacks a signed-in
browser, and preview HTML requests are blocked by its network proxy, so successful
Cloudflare deployment metadata is separate from a live browser/device check.

The production-only Pages gateway denies preview chat/TTS. The preview Voice Lab
therefore explicitly offers recognition and transcript copying with Send/Play
disabled, and links to the existing live lab. Adjustable pauses and explicit Finish
cannot override a browser's own recognition ending. A real Mac microphone/speaker
test is still required before dashboard voice integration; mocked speech and audio
events are not that proof. The alternative is not a shortcut around §1a–1d's
Worker/model/coordinator/fresh-consent sequence.

The supplied graph is a reference map, not a live inventory. Descriptions do not
claim that its booking, data, or communication systems are connected. Only known
source links are offered. Editing this map does not identify or change the separate
booking application's repository.

## 1. Final connector-status and Drive-outbox checks remain

**Status: OPEN — post-release verification**

The revived Pages build and Worker boundary are live. PR #43 merged at
`add4a8c28c17f70b3463d5ad786833f5e5a7880a`; Pages deployment
`1f56234b-f359-43f2-ba38-c839d2e6b415` served the merged UI; Worker version
`ac3b4578-5a04-4abf-9286-8e95663517d5` deployed with its secrets preserved. Cloudflare
Access challenged the custom host, custom `/api/messages`, exact Pages alias, and the
current deployment alias before application/API access.

The paired boundary checks passed: a pre-Worker non-streaming `/api/messages` request
proved the binding, a post-Worker streamed lab reply completed, all eight forged-Origin
public-host POST probes returned 404, and Google OAuth start still redirected to the
provider. Main chat and a count-only connector follow-up completed; live OPS sync
populated provider-derived panels. One transient connector-degraded chat response was
shown honestly and the focused follow-up completed without that banner.

Still required:

1. call signed-in `/api/connectors/status` through the Pages binding and record only the
   data-free state;
2. publish one controlled Caption Studio draft and verify the private Drive file exists
   before accepting `/api/outbox` success.

The staged order remains the required procedure for future releases; see
`docs/DEPLOY.md`.

## 1a. The model update needs the Worker deployed before the UI ships

**Status: RESOLVED (2026-10-16/17); old IDs deliberately kept until the voice gate closes**

Brady pasted the PR #49 Worker into a fresh dashboard editor and deployed it on
2026-10-16 (version `6110e34c-2363-41c5-a5f6-fab751ecb717`), then chat answered
on the live page; PR #49 merged the same evening and the current UI was published
to the custom domain on 2026-10-17. Codex's authenticated read of the live Worker
source confirmed all four 5.x IDs are accepted. The pre-5.5 IDs stay in
`ALLOWED_MODELS` on purpose (2026-10-22): the live voice lab
(`work/desktop-voice-probe/probe.js`) still asks for `claude-sonnet-4-6`, and Brady is
mid-way through its five-turn physical gate; changing the lab's model would
contaminate that series. Retire the old IDs and move the lab to a 5.x model with an
explicit low effort in one change after the gate closes. Saved dashboard preferences
migrate through `MODEL_SUCCESSOR`. Still **PROVISIONAL**: a per-model served-model
stamp check (one message each with Haiku, Sonnet, Opus, Fable) has not been recorded.

## 1b. Quo is offline

**Status: FIXED 2026-11-08 23:50 CST.** PR #64 merged (`a41d6cb`), Worker `7736245b` deployed by
Cloudflare Workers Builds, Quo reconnected in-app; status 200 with all four connectors
connected and a read-only Quo chat read verified. **Renewal persistence confirmed 2026-11-09**
(Workers Logs, read-only, recorded in the Ember Handoff Log): the Quo app owner `4dc0acb8`
logged `token-owner` `outcome:"renewed"`, `rotated:true` at 08:27:52, 14:08:58, 16:14:41 and
21:37:23 UTC (renewals 1→4), each followed by `/app/access` 200 and status 200, with no
`deferred` or `stopped` lines. **PROVISIONAL:** the idle 12-hour keep-alive alarm; each
renewal re-arms it, so it first fires only after 12 hours without Ember use. Minor: the
Google app-owner lookup (`055913ff`) answers 404 on every check because no in-app Google
grant exists, and the Worker then uses the working Google seed owner; harmless, but it
doubles Google owner calls and adds 404s to the logs. History of the reopen follows.

**Reopened 2026-11-08 — repair built on `claude/brave-tesla-xnlnr6` (deployed the same night).**
Brady saw a red Quo light, "Quo needs a new sign-in" and demo calls 13 days after the
10-26 consent. The 1-hour recheck from 10-26 was never answered, so persistence was
never confirmed. **Live evidence (read-only, 2026-11-08, Workers Logs via the existing
Default-environment Cloudflare token):** live Worker is still `47108b31` (deployed
2026-10-26 20:25 UTC; bindings intact). In the full 7-day log window (2026-11-01 21:33 →
2026-11-08 20:27 UTC, 212 events) the Quo token owner (Durable Object `cd190472…`, one
call per status check) answered **503 on all 29 calls**, each in ≤329 ms — so none was a
provider call timing out; it was already durably stopped before 11-01 21:33. The Google
owner (`bf01835c…`) answered 200 on 121 of 122. No exceptions or CPU/memory limits. The
grant therefore stopped between 10-26 ~20:32 UTC (last confirmed working) and 11-01
21:33 UTC, outside log retention, and the old owner stored no reason — whether Quo
rejected a renewal (expired/revoked/rotated) or a renewal reply was lost cannot be told.
Claude's separate Quo connector also lost authorization in the same period (weak
evidence of a Quo-side grant loss: Quo's MCP docs also ask connections authorized before
2026-10-16 to reauthorize, which alone could explain Claude's).

**Root cause (second 11-08 pass, Claude):** the token owner turned **every** failed
renewal into a permanent stop and recorded nothing. Quo rotates refresh tokens (its MCP
docs: persist the newest rotated token atomically, serialize refreshes per grant), so a
single renewal that met a 429, a Quo 5xx, a reply slower than 8 s, or a real rejection
ended the grant for good. The stored record is the bare `{phase:"refreshing"}` marker
(the only state that answers `reconnect_required` without calling Quo), so which of
those four happened at or before 11-01 21:33 UTC (first retained log) is unrecoverable.
Ruled out: Google-side or binding/storage faults (Google's owner kept answering 200),
and loss of Ember's Quo client registration (11-08 ~22:45 CT the existing client id
still reached Quo's "Connect Ember to Quo?" consent page). **Fix:** ambiguous renewals
now retry the held token on a ~5-hour schedule instead of stopping; only Quo's own
refusal (400/401/403) or an exhausted schedule ends a grant, and either one is recorded,
logged, shown in status (HTTP 207 + `health`) and recovered with one-tap Reconnect. The "needs a new sign-in" wording Brady saw can
also come from the Signal Log, which said it for any read without a successful Quo tool
result; that text now distinguishes "offline" from "no tool result this time". The fix records and logs every outcome, retries a rate-limited or ambiguous renewal
with the token it holds, renews idle grants every 12 hours, answers 207 with `health` in
status while anything is down, and adds one-tap in-app Reconnect that saves the fresh
grant server-side. Deploy steps and
verification: `docs/DEPLOY.md` "In-app reconnect and grant health". OPS now names a dead
connector instead of showing sample calls.

**Earlier status: FIXED 2026-10-26. The persistence recheck after token expiry is PROVISIONAL.**
The coordinator cutover went live (Worker `0283d68b`, then `47108b31` with both fresh
consent seeds; see `docs/DEPLOY.md`, "Durable token owner"). Brady's signed-in page at
15:32 CDT showed the Quo light lit and a real Quo missed call, and he reported the
Signal Log check passed. Open: confirm Quo still reads Verified read after the first
access token expires. The history below is kept for the record.

**Original status: OPEN (2026-10-15)**

Brady's signed-in `/api/connectors/status`: gmail, calendar, gdrive connected; quo
offline. Quo's account had run out of credits around the same time and was topped up
that afternoon — re-check status before anything else. If it is still offline, the
likeliest cause (unverified) is refresh-token rotation: Ember's Quo client is public and
the Worker used to discard a rotated token. The branch now includes a durable refresh
owner; follow the fresh-consent cutover in `docs/DEPLOY.md`, then re-check the live
account. Creating KV alone is insufficient for safe coordination across instances.
OPS syncs per feed, so Quo being down no longer blanks Inbox and Schedule.

## 1c. A token-store read failure replays a retired refresh token

**Status: COORDINATED REPAIR DEPLOYED 2026-10-26 with fresh consent (Worker `47108b31`); see 1b**

Before the repair, `currentRefresh` caught `EMBER_TOKENS.get` failures and returned
the original secret. After rotation, `tokenCache` held the replacement refresh token, so that fallback
also misses the still-valid cached access token. The next request sends the retired
secret to the provider. This contradicts the intended no-reuse protection and can
drop Quo; revocation of a grant depends on the provider's reuse policy and was not
tested live.

Reproduction used only synthetic fixtures: refresh Quo once, return a new refresh
token and an access token valid for 3600 seconds, save the rotation, then make the
KV read throw 1 second later. The second status request sent the original token
again; the fixture rejected it and status changed from connected to offline.
The original rotation tests used an immediately readable Map and missed this case.

The follow-up repair now checks a credential-bound access cache before reading KV,
keeps the newest refresh token in memory even if persistence fails, retries failed
saves, and refuses cold unreadable/malformed storage instead of using the original
secret. It ignores tokens this isolate already knows were retired. Concurrent calls
share one refresh; overlapping re-consent waits so an old request cannot overwrite
the replacement grant. Regression coverage exercises these cases and fails against
the previous Worker.

The first repair was **isolate-local**, not global refresh serialization. Cloudflare's
[KV consistency documentation](https://developers.cloudflare.com/kv/concepts/how-kv-works/#consistency)
confirms stale values and cached negative lookups can survive across locations.
Different or restarted isolates on that legacy path can still read an older token;
a failed persistence write can also outlive the isolate holding the only newer copy.

The next continuation adds `EmberTokenCoordinator`, a SQLite Durable Object per grant,
and routes all coordinated refreshes through it. Separate Workers now share one owner;
Google's three connectors share one grant. New seed secrets require fresh consent
instead of importing uncertain KV state. Storage persists an intent marker before
OAuth and the replacement before access is returned. Lost responses and interrupted
saves cannot cause an automatic replay after restart; they may require re-consent.

Verified with synthetic providers in real workerd/SQLite: overlapping caller Workers,
expiry, persistent access after full runtime restart, Google sharing, an ambiguous
refresh surviving restart, and recovery with fresh consent. Failure injection also
covers unavailable storage/binding, failed final writes, malformed state/responses,
timeouts, and wrong-owner requests. Wrangler accepted the binding/migration in a dry
run. No remote namespace was created, no consent was performed, and live rollout is
still unverified. See `docs/DEPLOY.md` for cutover and rollback requirements.

## 1d. Partial first sync displays contradictory error text

**Status: FIXED AND VERIFIED LOCALLY (2026-10-16)**

Before the repair, on a first sync where Gmail returned verified results but
Quo/Calendar did not, `syncLive` updated the email panel and `feedLive`, then threw
for the other feeds. Its catch still read the pre-request `live` value and appended
"Showing the demo preview; no live data was loaded." The same screen correctly said
"Live: email" and displayed the returned email. A browser fixture reproduced both
statements.

The follow-up repair builds the summary from the feeds that actually landed,
previously retained feeds, and remaining demo panels. Failed attempts mark retained
feeds as stale in the note, connector lights, and header instead of leaving green
LIVE indicators. Desktop and phone regressions cover first failure, partial success,
later failure, complete recovery, and all-offline status after live data was loaded.
Offline notes also distinguish incomplete setup, a required new sign-in, and a
temporary failure. Only fixed reason codes are rendered; successful sync removes
stale recovery guidance without discarding the previously verified data.

## 2. Desktop and iPhone microphone/speaker reliability is unproven

**Status: PROVISIONAL — Brady's physical gate required**

**November 11 evening, first device result:** tapless turns work on iPhone Safari 27.0.1 (two of
two automatic restarts heard Brady; `voice-trace` lines). Open: 6.3–8.9 s from his last word to
Jenny's first sound (mostly the model and connector setup); no voice barge-in (one tap
interrupts instead); in a Bluetooth car the first reply came from the phone speaker and the car
kept showing a call screen after he left Safari.

**November 11, later (branch `claude/ember-voice-debugging-t0ezm0`):** the PR #67 audio-start
check cannot detect a dead mic on iPhone (WebKit fires `audiostart` regardless; proven
from source). Likely cause: WebKit bug 321436, a deaf recognition session after `<audio>`
playback. Jenny now plays through Web Audio on WebKit, an automatic turn that hears nothing
gets one fresh restart after 3 s, and each turn writes a `voice-trace` line to Workers
Logs. Whether iPhone now keeps going without a tap is PROVISIONAL until those lines show
`trigger:"auto"` turns with `outcome:"spoke"`. If both automatic attempts keep ending
`no-words` while taps work, the web page needs one tap per turn on iPhone.

**November 11 second-turn restart:** on iPhone (Safari and Chrome) the automatic restart after
Jenny's first answer reported LISTENING with no sound reaching it. Automatic turns now pause
with a "tap the mouth" note when no audio start (after one retry) or no words arrive within
10 s. Whether the longer handoff restores tapless back-and-forth on iPhone is PROVISIONAL.

**November 10 iPhone lab runs (v6):** one turn cut Brady off mid-sentence (Safari
finalized a phrase at a pause and reported nothing for 750 ms). A later run carried a long
paragraph cleanly at 750 ms (Limited: mic off, reply audible). Locking the screen stops
capture: iOS ends a hidden page's microphone, and no web page can avoid that. Only a native
path such as the prepared Shortcut (draft PR #48) works locked. Over CarPlay the truck
lowers its fan for iPhone voice sessions but treats Jenny's `playback` media session like
music. That is inference, untested, and left unchanged because `play-and-record` risks the
audibility v4 fixed. No further lab test is requested; see the Voice Rebuild entries for
2026-11-10.

**October 22 background playback (v6):** switching apps no longer cuts off a reply
that is already playing; the mic and in-flight requests still stop. Whether iOS
keeps a backgrounded Safari reply audible over CarPlay is the next physical check.
See the newest Voice Rebuild entry.

**October 22 interruption fix:** v5 retains received provisional words as an editable
interrupted draft, supports explicit Continue talking, and blocks late abort results
from replacing it. Completed replies remain replayable after returning. No automatic
mic restart or background audio; a full reload still clears the in-memory lab.
120 focused checks pass. Physical recovery remains provisional; see Voice Rebuild.

**October 22 update (America/Chicago):** one M4 Mac / Chrome 155 v4 full turn
physically passed (mic off, reply audible). Keep this separate from phone passes.
The October 21 phone interruption report stopped recognition on tab hide and made
no text/TTS request. A fresh turn after return is absent; Brady reports switching
apps/tabs failed, so recovery remains unresolved. See newest Voice Rebuild evidence.

**Latest result, October 21:** another v4 microphone turn physically passed, with
mic indicator off and audible reply; device notes say “All worked well.” This is
two full turns across two sessions. The fixed voice-test sentences do not count
as microphone turns. Repeated handoff and active interruption/recovery remain open.

**Latest result, October 20:** Brady reports “Worked” after the standalone Safari
comparison and supplies a v4 full microphone turn marked Pass, mic indicator off,
reply audible. This is the first complete physical pass in the ongoing truck test;
four further turns and interruption/recovery proof remain. In-app browser playback
had failed; the report does not establish the browser switch as the sole cause.
See the newest Voice Rebuild entry for exact evidence and limits.

**October 20 CarPlay evidence:** fixed-sentence Jenny audio was heard through truck
speakers before Talk; subsequent reply audio was silent after recognition. Five
HTTP 200/audio attempts played to browser completion. Mic indicator off was physically
confirmed on the final turn. Voice check v4 adds a feature-detected playback-mode
handoff and safe session/media diagnostics; its physical fix is unproven. The
previous provider refusal is not present in this report. See Voice Rebuild.

**Post-repair phone result, 2026-10-19 UTC:** Brady heard Ember in the fixed-sentence
speech-only test after the v2 compatibility hotfix. This closes the single-attempt
phone audibility check. Full spoken turns, repeated cycles, physical mic release,
interruptions and wireless CarPlay playback still need post-repair device evidence.

**October 18 follow-up (America/Chicago):** the speech-only v3 screenshot confirms provider connection
refusal (HTTP 502), before playback. A concrete protocol mismatch was found: the
live code uses v1 while current edge-tts 7.3.1 uses v2. A narrowly scoped server
compatibility repair preserves Jenny. See Voice Rebuild/Deploy for validation,
deployment scope and the stop rule if the real provider continues refusing it.

**October 18 device evidence:** Brady reports working microphone transcription and
text replies on the phone and wireless CarPlay, but no spoken audio on either.
The supplied older-lab v2 report fails twice before `audio-ready`; its generic error
does not identify the HTTP/provider failure or prove an autoplay problem. Physical
mic release remains unconfirmed. Live `/api/tts` still uses JennyNeural through the
unofficial Edge service. See `docs/VOICE-REBUILD.md` for the evidence and next proof.
The earlier successful browser cycle below is historical, not a current device pass.

The isolated page at `work/desktop-voice-probe/` has automated simulation coverage. Those
mocks cannot prove the actual Mac microphone, Chrome speech service, recognition
accuracy, microphone release, MP3 decoding, speaker audibility, permission recovery,
or five repeated listen/request/play cycles.

The deployed lab has now returned a complete signed-in streamed reply and neural audio.
The browser reported `playing`, then `ended`, and the UI returned to `Playback ended`
with the mic off. That proves the released text/TTS browser path, not that Brady heard
the audio, that its quality is acceptable, or that any physical microphone behavior
works.

Brady must run the production probe in desktop Chrome five times and record the gate
in its README. Any failed row blocks integration into Ember. A pass applies only to an
explicit desktop one-turn design.

Brady's current direction also permits an isolated iPhone experiment. It must separately
prove repeated turns, interruption recovery, playback, and microphone handback before
phone integration. The old implementation stays removed pending that proof; iPhone
voice is not permanently banned. Wake words, background capture, automatic restart,
and full duplex are outside the current experiment.

## 3. Existing Google OAuth grant may still be broader than the new consent

**Status: OPEN — security maintenance, currently bounded by server tools**

Future Google consent asks only for Gmail read, Calendar list/event/free-busy read,
and Drive read. The current refresh grant was created under the older broad scope set;
changing scope strings in source does not narrow an already-issued token.

**2026-10-26:** Brady's fresh Google consent requested only the narrow scopes above. Its
seed (`MCP_COORDINATED_REFRESH_GOOGLE`) is now the grant the Worker uses. The older grant
was not revoked, and its `MCP_REFRESH_*` secrets remain on the Worker unused, so this item
stays open until that revoke is done and verified.

Until Brady revokes and re-consents, the Worker's explicit read-only tool allowlist is
the active write barrier. It disables all unreviewed/new provider tools by default.
Do not describe the existing token itself as least-privilege until the revoke/re-consent
cycle is completed and verified.

## 4. Local preview is not a live-API release environment

**Status: DELIBERATE LIMIT**

`./start-ember.sh` remains the fast Python preview for UI work. Its generated page uses
same-origin `/api/messages`; the static Python server has no API relay, so local live
chat/TTS are unavailable there. Use intercepted tests or authenticated production for
those checks. Direct non-OAuth `workers.dev` calls are denied by the new Worker gate.

Do not weaken the host gate or expand `ALLOWED_ORIGINS` to make local live calls work.
Use intercepted tests for local behavior and the authenticated custom hostname for
production API and physical voice checks.

## 5. Mission Control and Projects are not a shared authority

**Status: DELIBERATE LIMIT / PRODUCT DECISION PENDING**

Mission Control lives in this browser's IndexedDB after its first edit; local tasks do not sync to Quo or
another device. The Projects bars are maintained in the source `PROJECTS` constant.
Both views are useful, but neither is a durable shared project database.

**Local preservation repair (2026-10-16, awaiting deployment):** opening the board
used to overwrite unreadable saved JSON with defaults. It now validates the saved
record and writes only after an edit. Read errors leave the original bytes intact;
write failures retain the draft across tool switches and offer retry/download.
Loading another saved version requires an explicit discard, and a failed recovery
read keeps the draft. Missing optional lists in older records remain supported;
unknown root/project/task metadata is preserved.

**Transaction repair, 2026-10-18:** board saves now compare a shared revision and
write the next record within one IndexedDB readwrite transaction. OPS task drafts
append inside the same transaction boundary. Web Locks retain ordering where
available but are not the correctness mechanism. A losing tab keeps its draft and
download/recovery controls; the saved board is not replaced. A save is acknowledged
only after transaction completion, and text entered while it waits stays dirty
until its own save commits. Storage denial/abort never falls back to unsafe writes.

The original `localStorage['ember-mc']` bytes remain untouched. The first successful
edit imports them into database `ember-local`, store `boards`, key `ember-mc`.
Opening a board never writes a board record. Old tabs can still change the legacy
copy, but cannot overwrite the current database record. Ember flags that separate
copy and offers both downloads; **Keep current board** acknowledges it without
discarding either stored version. Close older tabs after updating. No cloud backend,
cross-device sync, external tasks, or new paid service was added.

Clearing all site data or losing the browser profile still removes local data.
Browser termination can lose an unsaved in-memory draft; the leave warning is best
effort, so download the copy when storage is failing. Physical iPhone/Safari keyboard
behavior remains unverified; automated touch Chromium checks cover phone layouts.

**Historical reproduction, 2026-10-17 UTC:** the existing
`simultaneous board edits serialize and preserve the losing tab as a recoverable draft`
browser test failed during alternative validation. Two tabs queue edits behind one
held `ember-mc` lock. After release, the first writes its edit; the second acquires
the lock but reads the old localStorage snapshot and writes its own edit about 1 ms
later. Both tabs then show the second edit as saved, so the first draft is lost.
Instrumented synthetic fixtures confirmed the stale read. The identical test also
failed against preserved source at `108d444` (second repeated baseline attempt),
establishing that this is not a new visual/voice logic change. The earlier 771-pass
run did not establish reliable cross-tab atomicity.

The October 18 repair was verified against permanently stale legacy reads and
actual IndexedDB transactions, including concurrent tabs without Web Locks, abort
after a successful put, typing during a pending commit, and concurrent OPS appends.
The forced-stale-read regression fails against untouched `dc83045` and passes with
the repair; this is not a retry-until-green result. Full release evidence belongs
in `docs/CURRENT-STATE.md`.

Do not silently add a backend or turn local task drafts into external actions. Brady
must choose the shared owner and migration path first.

## 6. Revenue is manual

**Status: DELIBERATE LIMIT / DATA-SOURCE DECISION PENDING**

Today's revenue persists on the device but is entered by hand. No verified booking or
accounting source is wired to Ember. The app must never invent a revenue value or imply
that manual revenue is synced.

**Entry repair (2026-10-16, awaiting deployment):** the old parser changed `$12.50`
to `$1,250` and `-100` to `$100`. Entry now validates the complete amount, accepts
optional dollar/comma formatting and up to two decimal places, and preserves cents
in the existing `{ n, d }` dollar/date shape. Invalid input keeps both the previous
amount and the open editor; empty input explicitly clears it. The supported entry
range is $0–$999,999.99. Desktop/phone checks cover formatting, invalid input,
reload, clearing, and instrument fit. Previously mis-entered amounts cannot be
reconstructed from the saved number and need manual correction.

## 7. Caption publishing still has an external review boundary

**Status: PROVISIONAL pending one controlled production write**

Caption Studio prepares images and text and sends them through Access-protected,
same-origin `/api/outbox`. The Worker owns the Apps Script destination and optional
shared token; neither is present in the browser bundle or storage. Local relay and
Apps Script tests are green, the deployed Worker has its server-only `OUTBOX_URL`
configured, and the public Worker host is closed. This revival has not yet re-verified
one controlled production Drive write or any downstream posting automation. Ember does
not publish directly to social media.

The controlled release test stopped at the browser automation file picker: selection
did not return, and no Generate, review, or Publish action occurred. A metadata check
of the existing outbox found no new files. This is a verification-tool limitation,
not evidence that the application upload or relay failed. A future signed-in manual
test can use the disposable `EMBER RELEASE TEST — DO NOT POST` image; inspect the
review-outbox JPEG and text sidecar before calling this route verified.

Keep the private-outbox review step. Test any downstream automation with a disposable
item before enabling it.

## 8. Provider and live-feed claims require a signed-in check

**Status: PARTIALLY VERIFIED in the revived release**

Quo, Gmail, Calendar, and Drive credentials were all reported connected by the live
status route earlier on 2026-09-20. The revived release has not yet repeated the
data-free status call, so do not turn that earlier report into a fresh all-connected
claim.

A signed-in OPS auto-sync did complete as LIVE and populated provider-derived panels
with counts only: 0 calls, 5 unread messages, and 0 calendar events. Main chat completed;
one response exposed the connector-degraded banner and the focused count-only follow-up
completed without it. The Drive librarian also found the Ember Handoff Log by title;
no file contents were read. This verifies honest failure/recovery behavior and bounded
live provider reads, not uninterrupted availability of all four providers. Run the dedicated
`/api/connectors/status` check before recording current per-provider state. Do not infer
provider availability from local mocks, secret names, or an HTTP 200 from another route.

## 9. Signal Log live feed is wired; the signed-in production read is unconfirmed

**Status: SHIPPED 2026-10-22. On 2026-10-26 Brady reported the signed-in Signal Log check passed after the Quo reconnection (no Signal Log screenshot was captured).**

`/signal-log/` (YOUR TOOLS → Signal Log) now reads Gmail and Calendar through the
same Access → Pages → Worker gateway the dashboard uses, one provider per call,
with Haiku 5.5 at low effort projecting bounded results into the page's v1 contract
(`signal-log/ember-feed.mjs`). A provider is labelled `VERIFIED READ` only when the
reply carried a successful `mcp_tool_result` for it; a connector-free fallback is
reported as "no successful tool result" and prior cards are kept and labelled stale.
Verified in this container with intercepted gateway replies (24 browser scenarios,
31 contract tests). Not yet verified: one signed-in read on the custom domain —
the container has no Access session. What a real read depends on: Gmail and
Calendar connector health (same as OPS; Quo is not involved) and Haiku following
the JSON contract; a malformed card is dropped, never the whole read. Limits: the
account label is the Worker's single configured Google grant, not a per-request
attestation; card classification is the model's judgment of the source text; each
refresh costs two short Haiku calls.

2026-10-23: the page now opens in a dashboard overlay from YOUR TOOLS (same-origin
frame, no dock change), every card carries `Open in Gmail/Calendar ↗` and
**Ask Ember** (hands the card to the composer unsent; `?ask=` deep link standalone).
Escape inside the framed page closes the overlay because the page relays it; the
same-origin frame is not subject to the cross-origin limit noted below. The OPS
Inbox and Schedule rows link to their Gmail message / Calendar event the same way
(id and htmlLink returned by the sync; URL built or allowlisted by the page). If a
live sync returns rows without links, Haiku omitted the id/htmlLink for that row;
the row still renders, just without the link. The Signal Log also reads **Quo**
now (missed calls + voicemails, 48 h, both inboxes); per-provider health means the
Quo row simply reads Unavailable until the coordinator cutover (§1b) brings the
grant back, and Gmail/Calendar cards are unaffected.

## 10. Touch at desktop width: the Model/Effort buttons are 28px

**Status: OPEN (2026-10-26) — found while restoring the prompt-plate release check**

#46 gave `.chat-controls` buttons a 44px minimum under `(pointer:coarse)`. The
2026-10-26 no-scroll cockpit's `.ops-fit .chat-controls .seg { min-height:28px }`
is more specific, so on a touch pointer at ≥1021px wide (tablet landscape) the
Haiku…Fable and Low…Xtra buttons measure 28px (measured at 1440×900 with touch
emulation). Mouse desktops are unaffected, as are phones (<1021px). The prompt plates
next to them were fixed the same way on 2026-10-26 (`docs/CURRENT-STATE.md`). Since
2026-10-31 the buttons sit as 2×2 grids in the bottom corners beside the skull, not
in a bottom rail. At 44px each grid grows from about 80px to 112px tall, which fits
from 1024×700 up but would meet the plate in the right flank at 1100×640. A fix needs
the plates or Clear thread repositioned on short touch screens, a five-size fit check
and a test.

## 11. November 8 feed and voice findings

**Status: FIXED 2026-11-08 and deployed with PR #64 (Pages from `a41d6cb`); real-device voice timing stays PROVISIONAL.**

- **"no subject returned" on Gmail cards.** No Ember code writes that text; the model did.
  Neither prompt said to read the Subject header, and the Signal Log ignored a `subject`
  field. Both prompts now ask for the header verbatim and forbid placeholders; OPS shows
  `(no subject line)` and Signal Log falls back to the subject or the signal for a
  placeholder title. Confirm on the next live read (the exact Gmail tool call Haiku made
  on 11-08 was not captured).
- **Schedule vs "tomorrow".** The panel spans Chicago today and tomorrow but rows carried
  only a time, in model order, and only four show, so at night today's finished events
  read as tomorrow's and hid them. Rows now name their day, upcoming events come first,
  the sync asks for each event's start and gives Chicago local bounds too, and every
  model call is told today's and tomorrow's Chicago dates. Open for Brady: BRIEF MY DAY's
  prompt has said "Brief me on tomorrow" since August while its label says "my day";
  left unchanged.
- **Draft PR #59 (`codex/signal-feed-reliability`), assessed, not merged.** Useful and not
  on main: feed timeouts covering the body, a 512 KiB reply cap, code-enforced record
  caps, "Partial read" and stale-card states, provider-host link checks, and the weekly
  Claude-report import. It conflicts only in `docs/CURRENT-STATE.md`; on main+PR the
  Signal Log suites passed 44/44 and 28/28 (2026-11-08, scratch copy). Before merging:
  rebase onto current main and drop its merge commit `89b7154`; bring its ROADMAP/README
  "signed-in acceptance pending" line in line with §9; drop the two synthetic JPGs
  (~864 KiB) and the logs that cite private `/workspace` paths; rebase over this branch's
  small `signal-log/ember-feed.mjs` subject fix; run the release check (all its commits
  were `[skip ci]`). Its no-retry/backoff choice differs from ROADMAP item 134 and needs
  Brady's sign-off.
- **Voice speed.** Spoken replies now stream sentence by sentence (see CURRENT-STATE).
  **2026-11-10:** Brady's real 11-09 iPhone conversation still took 8–14 s from Send to
  Jenny's first clip, almost all of it High-effort thinking, and he asked for her to be
  improved. Spoken turns now run at Low effort on the chosen model (Fast replies switch
  in the voice panel; typed chat unchanged). The gain is PROVISIONAL until his next real
  use is measured from Workers Logs. The 1100 ms end-of-speech grace is unchanged.

## 12. Spoken replies stated calendar facts without a lookup (2026-11-11)

**Status: guard built on branch `claude/ember-voice-debugging-t0ezm0`; PROVISIONAL live.**
A spoken reply listed events and birthdays, and a later reply said they "were not from a
real lookup". Connectors were attached to every turn, but the 11-11 spoken turns finished in
2.5–5 s against 15–20 s for tool-using calls: the model answered from memory. The streamed
parser now keeps tool blocks; a live-data question (schedule, email, calls/texts, files,
"what did I miss") must get a real connector result in that turn, or Ember re-asks once and
then says "I couldn't get a live result from your … just now, so I won't guess." Spoken
answers wait for the result. Limits: the question patterns are keyword-based (drafting and
how-to questions are exempt), so an unusual phrasing can slip past. A miss there gets the
reply-side "I didn't check" caveat only when the reply names meetings, voicemail or similar.
Live check: the `voice-trace` line's `reply.guard` (`ok`, `retried`, `refused`, `caveat`).

## 13. Live weather is unverified on the signed-in site (2026-11-14)

**Status: PROVISIONAL**

`/api/weather` and the weather block in chat context are tested with recorded National Weather
Service replies and a stubbed model. Spoken length is enforced in code (4 sentences, 3 times of
day or 420 characters per turn), and stand-in models reading the exact instruction text were
measured before merge (`docs/VOICE-REBUILD.md`, 2026-11-14). Not yet observed: a real signed-in
answer, how the live model words a forecast aloud, and Jenny's real spoken length (420 written
characters was estimated, not timed; units like "mph" run longer aloud). After a shortened
streamed reply the mic waits until the model finishes writing the unspoken rest. The forecast is for Detroit Lakes only (one grid point), covers
about three days, and has no lake-specific data such as water temperature or ice thickness.
`api.weather.gov` has occasional outages; Ember then says she can't see the forecast.

## Expected behavior that is not a bug

- In the Knowledge Graph overlay, Escape closes it unless focus is inside the embedded
  Knowledge Foundry: browsers never pass keystrokes from a cross-origin frame to the page
  around it. The ✕ button and a click or tap outside the sheet always close it.

- Preview Pages hosts return 404 for `/api/*`; only the exact production hostname is
  allowed through the Pages Function. The static `pages.dev` production and preview
  aliases must still remain behind Cloudflare Access so application HTML is not public.
- General chat cannot send messages, create Quo tasks, change mail/calendar records,
  or write Drive files. Drafting is allowed; external action is not. "Add a contact" is
  answered by its own card, not by chat.
- A connector-degraded response can still answer from conversation context, but it
  must say live business data was not checked.
- OPS keeps its last live data or demo preview after a failed sync instead of replacing
  it with model-generated emptiness.
- The service worker never caches API POSTs.
- Google Fonts may fall back to a system serif if the stylesheet is unavailable; React,
  ReactDOM, the app, and used Tailwind utilities are compiled/inlined in production.

## Closed claims that must not return

- `index.html` is not the source and is not hand-edited. `build.mjs` owns it.
- Production does not depend on runtime React, Babel, Tailwind, or unpkg CDNs.
- Quo is not “unsupported” or “authorization pending”; its credential was reported
  connected on 2026-09-20.
- Vercel is not an active deployment alternative. The checked-in adapter is historical
  only; Cloudflare Pages + Worker is the supported production path.
- The old standalone `voice/` rigs and blanket “restore voice” notes are historical.
  The explicit recorded-voice preview and older isolated probe have separate physical
  gates; see `docs/VOICE-REBUILD.md`.
- `baxstar-ember.pages.dev` is not the production origin. The custom Access-protected
  hostname is `ember.baxstarfishing.com`.
