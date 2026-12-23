# The voice speed, as a piece another build can lift

Brady, December 23, 2026: "Whatever you did to improve the voice latency was a miracle." He
wants it kept when this engine speaks in his other assistants. This page is for whoever
builds those. It says what made Ember faster, where it lives, how to prove it, and what
would quietly undo it. The lift-out code is [`voice-kit/turn-engine.mjs`](../voice-kit/turn-engine.mjs):
one file, no React, no provider, no packages.

## What it bought

| Last word to first sound of the answer | Before | After |
| --- | --- | --- |
| No lookup needed | 5.8 s | 2.7 s |
| A calendar lookup | 5.8 s | 3.2 s |

Simulated: one pretend provider with fixed delays (1.8 s to attach four connectors, 1.9 s to
first words, 0.6 s per clip), the real voice code, plain Node. In a real browser with the same
delays, 6.1 s became 2.7 s and 3.2 s. The one timed iPhone turn on the old build took 6.3 s.
A timed turn on a real phone after the change is still to be done; Brady's own ears say it worked.

## Why it is faster

A spoken turn used to be five waits in a row. Now most of them overlap.

| # | Change | Saves | Where |
| --- | --- | --- | --- |
| 1 | **Ask during the pause.** The question goes to the model 0.2 s after his last word, while the pause that proves he is done is still running. Same words: that request becomes the turn. More words: it is cancelled. | about 0.9 s | `speculate`, `speculateTurn`, `bufferedCall`, `takeSpeculation` |
| 2 | **Attach only what the question needs.** Every connector on a request is signed in to before the model starts. None are attached to "how far is a marathon". If the words did not show that a lookup was needed, the model answers `[[LOOKUP:calendar]]`, which is never shown or spoken, and is asked once more with that one. | up to 1.8 s | `serversForNeeds`, `likelyNeeds`, `lookupNeed`, `planTurn` |
| 3 | **Speak the first sentence as soon as it is written.** The first clip may even end at a comma after 45 characters. The next clips are made while the first plays. | the time to write the rest | `clipEnd`, `feedSpeech`, `queueClip` |
| 4 | **A pause that fits the words.** 0.8 s after a finished question, 1.1 s normally, 1.9 s after "and", "the" or "um". | 0.3 s, and fewer cut-offs | `voicePause` |
| 5 | **A quick model for speech.** Sonnet 5.6 at Low effort. "Think hard" uses the bigger model. | not in the table above | `voiceModel` |
| 6 | **Rules in the cache.** Tool lists and fixed rules come first in the request, with one cache mark after them. | not in the table above | `conversationSystem` in `proxy/cloudflare-worker.js` |

All of 1 to 5 are in `src/baxstar-ember.jsx`. Commits `c0dc64c` and `8ba9391`, live since
merge `4293171`. The setting is "Fast replies" (`voiceFast`), on by default. Details of each,
with talking over her: [VOICE-2.md](VOICE-2.md).

## Putting it in another assistant

`createTurn` runs one spoken turn. The app brings four functions and keeps its own microphone,
model, voice and safety rules.

```js
import { createTurn } from "./turn-engine.mjs";

const turn = createTurn({
  names: ["skipper"],                         // so "hey skipper" is not part of the question
  ask: (words, { signal, onText }) => …,      // stream the reply; call onText(whole text so far)
  clip: (text, { signal }) => …,              // one piece of text to one sound
  play: (sound, { signal }) => …,             // resolves when it has finished
  mayStartEarly: (words) => …,                // false for anything that acts
});
recognition.continuous = true; recognition.interimResults = true;
recognition.onresult = (e) => { const r = [...e.results]; turn.heard(r.map((x) => x[0].transcript).join(" "), r.every((x) => x.isFinal)); };
recognition.onspeechstart = recognition.onsoundstart = turn.speaking;
```

Check these in the build you are moving it to. Each one hides a wait:

1. **`continuous` or `interimResults` is off.** The browser then decides when he is done, and
   it is slow. Turn both on and let `voicePause` decide.
2. **`ask` returns the whole answer.** Then the first sound waits for the last word. Stream it.
3. **One clip for the whole reply.** Make a clip per piece.
4. **A signed or checked reply.** If the server will only speak text it can prove it wrote, it has
   to sign each piece as it streams, not the finished reply. Keep the check.
5. **Tools or connectors attached to every question.** Attach by need.

## Rules that must travel with it

- **Nothing that acts may start early.** An early request can be thrown away, so it must be one
  that changes nothing: no booking, hold, payment, message or saved record. `mayStartEarly`
  returns false for those and they wait for the full pause.
- **Two early requests per turn at most.** Each one thrown away still costs its input tokens. On a
  public page, count early requests against the visitor's limit too.
- **A fact from an account is spoken only after its lookup came back.** Until then she says "One
  moment, checking your calendar."
- **The spoken cap stays:** 4 sentences or 420 characters. The rest is on screen.
- **Keys stay on the server.** A public assistant never goes through Ember's private address.

## The voice itself

Ember speaks as Maven (ElevenLabs Flash v2.5, stability 0.6, similarity 0.8, speed 0.86) since December 23, 2026.
Timed on Brady's Mac that day, a clip came back in about 0.3 s from ElevenLabs and about 0.8 s from the free voice,
Aria, so a paid voice did not cost time. Two rules keep it safe in any app: a stand-in voice says the same words when
the first one refuses or takes more than 3.5 s, and after a refusal the first voice rests for 10 minutes, so a
conversation doesn't knock on a closed door at every sentence. The manner line for speech ("dry, short") is added
to spoken prompts only.

## What would undo it

| Change | What happens |
| --- | --- |
| Turning off Fast replies, or defaulting it off | Everything above is off |
| Waiting for the full reply, or for page work, before the first clip | Lever 3 is gone |
| Attaching every connector "to be safe" | Up to 1.8 s back on every question |
| Changing the words between the early request and the turn (adding a date, trimming, a new prompt) | The early request never matches, so it is always thrown away |
| A bigger model or higher effort for speech | Seconds, on every turn |
| Anything new at the top of the system rules that differs each time (a clock, a name) | The cached rules are never reused |
| Heavy drawing on the page while she listens or thinks | Late timers. Keep single tasks under 50 ms, and drop the frame rate while a turn is running |
| A service worker or proxy that buffers streams | The first sentence arrives with the last |

## Proving it

```bash
node --test .devtest/voice-kit.test.mjs   # this piece, and that it still matches Ember
node --test .devtest/voice-2.test.mjs     # Ember's own voice code, with the timing table
npm run test:voice-2                      # the same in a real browser
npm run test:voice-latency                # budget: first sound under 5.5 s
```

Before a change to the page, the browser checks read: no lookup 2.7 s, calendar 3.2 s, first
audio 1.6 s, answer after a calendar lookup 3.0 s. A change that moves these by more than
0.2 s needs a reason.

On a real device: ask "How far is a marathon", then "What's on my calendar tomorrow", and read
`lastWordsToSoundMs` in the `voice-trace` lines of Workers Logs. The old number was 6300.
