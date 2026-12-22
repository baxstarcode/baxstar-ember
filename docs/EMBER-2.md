# Ember 2.0

Brady asked on 2026-12-22 for a version with "more functionality and far more power": keep
the original so he can revert, keep and improve voice, "useful tools at my disposal on
load", parts that motivate "small steps toward a larger goal", and "a picker system to
choose between multiple ui skins". This page says what was built, where it lives and how to
undo it. Voice has its own page, [VOICE-2.md](VOICE-2.md).

## Getting the original back

| Want | Do |
| --- | --- |
| Use Ember 1.0 right now | Open `/classic/`, or pick "Original Ember 1.0" under Change the look |
| Open on the old console every time | Settings, "Ember opens on", The console |
| Roll the site back | Cloudflare Pages, project `baxstar-ember`, roll back to deployment `9f393b3f`; Worker `ember-claude-proxy`, version `57f2eeed` |
| Rebuild from the old code, or fork it | Branch `snapshot/ember-1.0-original` (commit `ea2f518`) |

`classic/index.html` is the 1.0 page with two additions, a `<base>` tag and a small tab that
leads back. `.devtest/ember2-classic.test.mjs` removes both and checks the SHA-256 of what is
left against the original. It uses the same saved chats and settings, and today's Worker.

## Where things are

`src/ember2/*.jsx` are joined in name order into the same scope as
`src/baxstar-ember.jsx` by `build.mjs` and `scripts/sync-standalone.py`. No imports, and no
name may be declared twice.

| File | Holds |
| --- | --- |
| `00-bridge` | Which views are new, and which opens first |
| `05-logic` | Dates in plain English, sorting a brain dump, sun, ice, merging. No screen, no storage |
| `10-board` | His board: storage, undo, focus timer, sync |
| `15-intent` | Commands answered on the device, by voice or typing; what the model may read from and add to the board |
| `20-parts` | Buttons, faders, sheets, toast |
| `30-skins` | The five looks, their orbs, wide-screen layouts and the picker |
| `40-today` … `75-settings` | The rooms, kit and settings |
| `80-shell` | Header, voice dock, bottom bar, workshop |
| `90-css`, `92-css-skins` | Structure, then one section per look |

The main file hands the rooms one object, `e2Host`. The console, Caption Studio, Projects,
Mission Control, Knowledge Graph and Signal Log are unchanged and open from Workshop. The
voice panel holds the only `<audio>`, so its element is moved between rooms, never remade.

## Rules that are easy to break

- **This repository is public.** Starter content is generic and labeled as an example. No
  health, money, family, customer or school matter goes in code, tests or pictures.
- The new rooms never show the console's sample feed. A feed is live, or the last real sync
  with its time, or "not loaded".
- Weather comes from the National Weather Service route. Ice figures are the Minnesota DNR's
  for new, clear ice. A reading is never called enough until he says clear or white, and
  cars, trucks and wheelhouses are left to the DNR's own chart, which goes by weight.
- A command runs on the device only if the words are plainly one. "Check my email" is a
  question; "check off email Cam" is a command. When in doubt it goes to the model.
  `.devtest/ember2-logic.test.mjs` lists the phrases that must never be taken.
- The model may only add to the board (`@@add`, `@@block`, `@@step`, `@@note`), at most six
  lines, from the end of its own reply, and only when his message asked for something to be
  kept. The same characters quoted higher up are just text. It cannot edit, delete or send.
- Ember cannot ring his phone and says so. "Add to Google" opens a filled-in event for him
  to save.
- The steampunk design law in `CLAUDE.md` covers the console and the Foundry look. The other
  looks are Brady's request and each follows its own section of `92-css-skins.jsx`.

## What is saved, and where

| Key in the browser | What |
| --- | --- |
| `ember2-board` | Lists, plans, goals, counts, notes, ice readings |
| `ember2-settings` | Look, start room, text size, hidden blocks, sync on or off |
| `ember2-feeds`, `ember2-week` | The last sync of calls, email and calendar, shown for 16 and 20 hours |
| `ember2-cleared`, `ember2-timer`, `ember2-dump` | Cleared rows, running timer, unsorted text |

"Match my phone and computer" is off until he turns it on. It then keeps one copy in Workers
KV (`EMBER_BOARD`, namespace `ember-board`) through `/api/board`, behind the same Access
sign-in, and refuses a request with no signed-in person. The newest copy of each record
wins, except that goal steps from both devices are kept. A counter tapped on two devices
before they match keeps the newer count, not the sum. Both devices keep working offline.
Undo takes back one change and leaves everything else alone, the other device's work too.

## Checks

`npm run test:ember2` runs the Node tests (no install needed) and then a real browser over
every room, look and size. `EMBER_SHOTS=dir` also saves pictures.
