# Voice and answers in Ember 2.0

What changed in Ember 2.0 (December 22, 2026), how each part works, what was measured, what was
only simulated, and the checks that still need Brady's own phone and Mac. Everything a
device has not confirmed is marked PROVISIONAL.

Moving this speed into another assistant: [VOICE-ENGINE.md](VOICE-ENGINE.md).

## Where the time went

From Workers Logs and one spoken iPhone turn on 2026-11-11 (measured, on the old build):

| Step | Time |
| --- | --- |
| Last word to "he is done" (fixed pause) | 1.1 s |
| Sent to the model's first words, no lookup | 4.6 s |
| First speech clip | 0.6 s |
| **Last word to first sound** | **6.3 s** |

The provider took 2.3 to 2.9 s to start answering with three or four connectors attached,
and 0.5 to 1.1 s with none.

## The levers (spoken turns, Fast replies on)

| Lever | Where | What it does |
| --- | --- | --- |
| Only the connectors needed | `serversForNeeds`, `planTurn` | "What's on my calendar" attaches Calendar. "How far is a marathon" attaches none. |
| Likely connectors | `likelyNeeds` | "Who am I fishing with tomorrow" or "has Dan written back" does not name an account, so it attaches the likely one without making it a rule. If she then says there is nothing and never looked, she adds that she didn't check. |
| Lookup marker | `lookupNeed`, `visibleReply`, `sendCommand` | If the words did not show a lookup was needed, the model answers `[[LOOKUP:email]]`. Ember never shows or speaks it, says "One moment, checking your email." and asks once more with that connector added. |
| Early start | `speculateTurn`, `bufferedCall`, `takeSpeculation` | The request starts 0.2 s into his pause. Same words: the turn takes it over, and everything it already said is replayed through the same guards, hold line and spoken cap. More words or Stop: cancelled. Two thrown away per turn at most. |
| Pause that fits the words | `voicePause` | 0.8 s after a finished question or request, 1.1 s normally, 1.9 s after "and", "the", "um", "to". Words that would be saved as they are ("remind me to call Mike") get 1.5 s, in case "tomorrow at 3" is coming. |
| First clip at a clause | `clipEnd` | With no sentence end yet, the first clip may stop at a comma, colon, semicolon or dash after 45 characters. Later clips and the 4-sentence cap are unchanged. |
| Quicker model for speech | `voiceModel`, setting `voiceBrain` | `auto`: Sonnet 5.6 at Low. "Think hard", "take your time" or "deep dive" uses his picked model and effort. `same`: his picked model at Low. Or a family by name. |
| Cached rules | `conversationSystem` in the Worker | Connector tool lists and fixed rules come first and carry one cache mark, so a repeated question does not re-read them. |

Fast replies **off** is the earlier behavior: every connector, a flat 1.1 s pause, no early
start, his picked model at his picked effort. Typed chat always keeps every connector.

Nothing starts early for "stop", "keep going", typed chat, a stale forecast, or a local
command. `e2Intent` may act, so it is asked ahead of time only when `e2Intent.dryRun === true`,
and then as `e2Intent(q, { dry: true })`, which must change nothing. Without that flag a
list of command words decides.

An early request that is thrown away still costs its input tokens. All connectors are
read-only, so it can have changed nothing.

## Talking over her

`talkOver` is `"on"` or `"off"`. When his words are sent, while she is still thinking, Ember
opens one microphone track with echo cancellation (never once her sound has started: on
monitor or USB speakers that was suspected of cutting her voice out, 2026-12-28). When her
sound starts it gives that track to a second recognizer. What it hears
is compared with the clip she is speaking (`isEcho`, `cutsIn`). Two words that are his, or
"stop", "wait", "hold on", "Ember" or "no", silence her at once. That same recognizer then
becomes his next turn, so his words are not lost to a restart. "Stop" ends the
conversation. "Wait" alone just quiets her.

- On by default only in Chrome 135 or newer on a Mac. Other desktop Chromium browsers can
  turn it on. MDN lists recognizer input from a track as limited availability, and there is
  no way to ask the browser, so the version decides.
- Off on every iPhone browser and in Safari. An open microphone during playback degrades
  the sound there (WebKit 326286) and the next recognizer can go deaf (WebKit 321436).
- If the microphone or the track is refused, tapping her still works and nothing is said.
- With the setting off, no microphone is open while she speaks.
- `voice.talkOverState`: `off`, `ready`, `listening` or `unsupported`.

## Answers and search

- Models: Haiku 5.5, Sonnet 5.6, Opus 5.6, Fable 5.2. Typed chat still starts on Opus at
  High. If the provider does not know a new ID, Ember asks once with that family's previous
  ID and stays on it until the page reloads.
- Typed replies: the answer in the first line, then short bullets with a bold lead word;
  tables only to compare.
- Deep search: `sendCommand(q, { deep: true })`. Typed only. His picked model at High or
  above, up to 8 searches and 5 pages. The Worker sets those limits; a normal turn keeps 3
  and 2. An answer without a source is not passed off as research.
- Searches are ranked for Detroit Lakes, Minnesota. That is fixed in the Worker; no device
  location is read.

## Saved settings

`ember-prefs` keeps version 5. `voiceBrain` and `talkOver` are new and the Ember 1.0 page
ignores them. It would drop them when it saves its own settings, so they are also kept
under `ember2-voice`. `chatModel` is saved as the
previous ID of the same family, because that is the one Ember 1.0 knows.

## Board sync

`POST /api/board` (`proxy/board.mjs`) stores one board per signed-in person in Workers KV
with a revision number. The namespace is `ember-board`, bound as `EMBER_BOARD` in
`proxy/wrangler.toml`; without that binding it answers 503 `not_configured`. The person
comes from the headers Cloudflare Access adds; a request without them gets 401.
KV can take up to a minute to show a write in another place, so it suits one person moving
between devices, not two people editing at once.

## Tests

- `node --test .devtest/voice-2.test.mjs`: the real hook and chat pipeline, cut from the
  source, in plain Node with fake recognizer, track, audio and provider. No install.
- `node .devtest/voice-2-check.mjs`: the same rules on the rendered app in a browser.
- `npm run test:board`, `npm run test:worker`, `npm run test:pages`.

**Simulated, not a device measurement.** One provider with the fixed delays above (1.8 s to
set up four connectors, 1.9 s to first words, 0.6 s for the first clip), run in Node:

| Last word to first sound of the answer | Fast replies off | Fast replies on |
| --- | --- | --- |
| No lookup | 5.8 s | 2.7 s |
| Calendar question | 5.8 s | 3.2 s |

Both columns use the same model delay, so this does not count Sonnet answering sooner than
Opus, or the cached rules. A question that needs the lookup marker makes two requests and
is not in this table.

## Checks left on real devices (PROVISIONAL until done)

1. **iPhone, Safari:** open Ember, tap the face, ask "How far is a marathon". Then ask
   "What's on my calendar tomorrow". In Workers Logs, `voice-trace` lines show
   `lastWordsToSoundMs`, `pauseMs` and `reply.early`. Compare with 6300 ms.
2. **iPhone:** pause in the middle of a sentence after "and". She should wait about two
   seconds, not cut in.
3. **iPhone:** ask something private in words that do not say so ("Is the marina good
   with slip three"). She should say "One moment, checking your email." and then answer.
4. **Mac, Chrome, speakers on, no headphones:** ask for something long. Stay silent: she
   must finish without stopping herself. Then talk over her: she must stop within about
   half a second and answer what you said.
5. **Mac, Chrome:** the orange microphone light should be on while she speaks with
   `talkOver` on, and off with it off.
6. **Cached rules:** ask two typed questions within five minutes. In the browser's network
   panel, the second reply's `message_start` should show `cache_read_input_tokens` above 0.
7. **New models:** each reply is stamped with the model that served it. If a stamp shows a
   5.5 or 5.1 ID, the provider refused the new one and the fallback ran.
8. **Board on two devices:** turn on "Match my phone and computer" in Settings on both,
   add a to-do on one, and open the other within a minute or so. This is the first real
   proof that the Access header and the KV binding work together in production.
