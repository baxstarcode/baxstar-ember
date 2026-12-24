# The Silo: officers whose lips follow their own words

When an officer speaks, his mouth makes the words that are heard. Nothing is asked of a server for it, it costs nothing per
minute, and **the voice never waits for it**: a clip is told to the lips only after it has begun to play.

## What happens on the page

`assets/ember/stage/places/silo/lips.mjs` (loaded by `E2SiloParts` once the place is up and quiet) does all of it.

1. The spoken clip is already here, whole, when it starts to play. It is taken apart at 16 kHz into 32 bands of loudness, a
   hundred times a second.
2. A small net (480 in, 128, 22 out; trained on these two voices only) says which of 22 mouth-sounds is being made.
3. Every sound pulls on the lips, some harder and longer than others (`pull`): how far they are apart, how wide, how low the
   lower lip, how much of the teeth. Lips lead the sound by 55 ms, as on a real face. M, B and P always meet.
4. Of 200 real pictures of his mouth it takes the run that comes closest to those lips and still moves the way a mouth moves
   (nothing is charged for a picture that followed in life; the less two look alike, the more a cut costs).
5. Each mouth is laid, through a soft oval, over a film of the man looking at you, where his head is at that moment.

The first 1.6 seconds of a clip take about 20 ms and are done first, once it plays. The rest is worked through in bites of 5 ms
between two frames of the scene. The second and later clips of an answer are done before their turn comes.

A man who is not in `lips.json`, and a browser that cannot run this, keep the old film loops (`*-look.mp4`, `*-talk.mp4`).
Where nothing may move there are stills. A phone takes the half-size films and mouths (`-s`).

## The hooks in the voice code (`src/baxstar-ember.jsx`)

- `lips(blob, clock)` right after `src.start()` (Web Audio) or after the audio element is given its clip. `clock` says how far
  the clip is, in seconds, less what the speakers lag, or `null` when it is over.
- `window.__emberLips?.hear(blob)` when a later clip of an answer comes in.

Both do nothing in every other look. Neither is ever awaited; `.devtest/silo-lips.test.mjs` holds that.

## How the men were made

Invented faces (pictures made for this), ElevenLabs voices (Michael and Jerry B., `eleven_flash_v2_5`). Each man was filmed
saying about a minute of lines that hold every sound, with ElevenLabs' image and sound to video (HeyGen Avatar 6 Turbo):
66 seconds of the commander, 64 of the deputy. The footage is not in the repo; `scripts/stage/lips/` turns such footage into
the page's files:

| step | what it does |
|---|---|
| `ear.py align`, `ear.py train` | where each sound falls in the known lines; the net |
| `face.py cmd A` | where his face is in every picture of a clip |
| `make.py pool`, `pick`, `bake`, `pack` | measure the mouths, choose 200, write the sheet, the film and `lips.json` |
| `preview.py cmd line.mp3 out.mp4` | the page's own picture as a film with sound, to judge by eye and ear |

If a voice changes, that man needs new lines in the new voice for the net (about 4 minutes of clips); his pictures can stay.

## Measured (December 23, 2026)

- On a line that neither the net nor the pictures came from, the right mouth-sound is heard about 77% of the time for both men.
- Lips that must meet do so on 11 of 12 M, B and P sounds, for each man (`make.py pick`).
- On the build machine: the opening 1.6 s in 20 ms, a 20 second clip in 0.25 s all told.
- Weight: a computer loads about 3.1 MB for this place in all, a phone 1.6 MB (`.devtest/ember2-check.mjs` holds both under 3.5 and 1.8).
