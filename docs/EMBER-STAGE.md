# Ember: the stage

One page, ten places. This file says what the ten places are, how the page is put together, and how to add a
place without asking anyone. It is written for the next builder.

Status on this branch: the shared page, the engine, place 1 (The Furnace Throne) and place 2 (The Ice House)
are built. Places 3 to 10 are designs only. A place appears in the picker only when `built: true` is set for it
in `src/ember2/30-stage.jsx`.

The voice path is not part of any of this. Nothing here may change `useEmberVoice`, `voicePause`, `planTurn`,
`speculateTurn`, `bufferedCall`, `sendCommand`, `callClaude`, the Worker, or anything `docs/VOICE-ENGINE.md` lists.

---

## 1. The page, the same in every place

Always on screen, on a phone and on a computer, with no scrolling of the page:

1. **Ember**, large. All of her is the talk control (`button.e2-orb.e2-ember`). A plate under her says in words
   what she is doing.
2. **The text window** (`.e2-win`): one open box. `/` or simply typing puts the cursor in it. Enter sends,
   Shift+Enter breaks the line, and it grows to several lines. Her answers and the whole conversation appear in the
   same window above the box. Model, effort, deep search, past chats, new chat, text size and a bigger window are
   small controls that sit on the window's frame.
3. **What matters now**, three readings kept together (`.e2-col.l`): the next thing on the calendar with the time
   to it, how many people need him (people first, see below), and the one small step. On a computer a second group
   (`.e2-col.r`) holds the instruments: the time with whether the feeds are live, and whatever dials the place has.

Everything else is one tap away and opens on the same page in **the drawer** (`aside.e2-drawer`, one per page):
the day, needs you, to-do (top 3, also today, clear your head), goals and the small step, week, your mix (the
faders), counts, outside (weather and ice), kit (reply helper, class kit, ice check, focus timer, notes, Caption
Studio, links) and more (workshop rooms, settings, places, sync). A second tool opened while one is open takes its
place in the same drawer.

Where the drawer goes is each place's own decision, inside three rules:

- On a computer it never covers the three readings, the text window or Ember's face. It may cover the
  instruments. If it has to stand where Ember is, Ember steps aside (the place narrows her box, see the flagship
  in a squarer window).
- On a phone it takes the text window's place, so Ember, the readings and the keys stay.
- The drawer and the big window ("Bigger window") are never open together. In the big window Ember may be
  covered; a Talk control appears on the window's frame, and the readings still stay.

The glass of the drawer and of the big window is drawn by the stage, below the page's words. So anything one of
them does cover must leave: the shell marks it `data-under` after every layout, CSS hides it, and the engine fades
its frame. A place does not have to list what is covered.

"Needs you" puts people first. `e2NeedsSplit` in `src/ember2/05-logic.jsx` is a pure function: store ads, receipts
and anything from an address nobody reads go behind a quiet "N others", and never get a "Draft a reply" button.
Its tests are in `.devtest/ember2-logic.test.mjs`.

Only one text box is open in the resting view. "Clear your head" lives in the to-do drawer, so the box under Ember
never changes its meaning.

Figures stand on counter wheels (`E2Odo`: one cell a character, and a wheel rolls when its figure changes): the
time, the number of people waiting, and the figure a key can carry at its far end where the key is long enough
(how many things are still ahead today, people waiting, open to-dos, goals, the temperature outside). A key with
nothing to tell shows nothing: no zeros. Its lamp glows when it has something, and is full when its drawer is open.

### Shapes

The page lays itself out by the shape of the window, not by one fixed picture:

| shape | when | layout in the flagship |
|---|---|---|
| `wide` | width at least 1100 and 1.25 times the height | Ember center; the three readings down the left, the time and two round instruments down the right; key chests left and right of the text window; the drawer swings out over the instruments |
| `square` | between 0.8 and 1.25, or narrower than 1100 | the same, the text window full width, ten keys in one row under it; Ember steps aside for the drawer |
| `tall` | a phone upright | Ember on top, the three readings in a row, the text window, five keys (four tools and More); the drawer comes up in the window's place |
| `low` | a phone on its side | Ember left; readings, window and keys right |

`data-shape`, `data-place`, `data-phase`, `data-talking`, `data-chat` (a conversation is showing), `data-tall` (the
big window), `data-drawer` (`open` or `none`), `data-kb` (on-screen keyboard up) and `data-live` (the engine has
drawn) are set on `.e2.e2-stage`. A place's CSS hangs its layout on them. The same four shapes reach a scene as
`f.view.shape`, so a scene and its stylesheet can follow one rule.

---

## 2. The ten places

Each is a different place with its own composition, light, materials, type and motion, not a recolour. Lines that
start "Rests on" give the owner's own words or known tastes the choice stands on; anything marked *guess* is the
builder's bet.

### 1. The Furnace Throne (built, the flagship) `throne`
- **The place.** A foundry hall the size of a cathedral. A brass skull as big as a building, with a furnace in her
  chest, sits enthroned at the end of it.
- **Wide.** Ember dead center, as tall as the screen allows above the text window; the furnace door meets the
  window's top edge. The three readings down the left; the time, her fire gauge and a clock down the right, on
  brass posts. Two chests of five keys beside the window. A riveted iron console under everything and a brass
  housing around the whole screen. The drawer swings out from the right edge over the instruments.
- **Square.** The same, with the window full width and the ten keys in one row under it. For the drawer she steps
  aside: her box narrows to the space between the readings and the drawer, and she glides there.
- **Tall.** Ember fills the top two fifths; three readings; the window; five keys.
- **Ember.** Center. **Text window.** Under her, wide.
- **What moves.** Idle: the furnace breathes, embers drift up, her head follows the pointer, she blinks.
  Listening: the fire drops low, her eyes go to full, her head tilts and holds still. Thinking: the gear on her
  temple spins, steam rolls off the collar, her eyes scan, the fire needle climbs and trembles. Speaking: her jaw
  moves with the syllables of the phrase she is on, sparks burst from the furnace, the needle kicks. Error: the
  fire dies to embers, the eyes gutter, a red light comes up from below, steam bursts.
- **Light.** One source: the furnace. Red to amber on black. Brass catches it and the hall's skylights.
- **Type.** Cinzel capitals for labels and numerals, Inter for reading.
- **Rests on.** His words: "center stage ... the biggest possible skull and a wider text window below"; the build he
  called "this is the version" (reactor core, instrument panels, full brass frame, corner clock faces, big
  numerals); blacks, red-to-amber glow, brass, one accent.
- **Made of.** Hall plate, skull bust with a transparent background, a "fire roaring" edit of the same bust, a depth
  map edit. Jaw and throat masks traced by hand in `scripts/stage/bake_throne.py`.

### 2. The Ice House (built) `icehouse`
- **The place.** A fish house on the lake at night. Ember is the stove: a potbelly with a brass skull for a door.
  An ice hole glows at her feet. The window shows the northern lights, and they move.
- **Wide.** Not symmetric: the stove fills the right third from floor to ceiling, its pipe leaving through the top
  of the screen. The left two thirds are the window with the lights (kept clear), the readings hanging in a row
  from the rafters, and at the bottom the logbook with the keys in one row under it. The drawer is a shutter that
  swings shut over the window, between the readings and the logbook; the logbook goes back to its resting height
  to make room.
- **Square.** The stove right of center, the readings across the top, the logbook full width, keys under it. The
  shutter covers the left of the window and the stove moves over a little.
- **Tall.** The stove's body in front of the window, readings, logbook, keys.
- **Ember.** Right. **Text window.** Bottom left: the logbook, paper lit by a lantern, dark ink. It is the one
  bright surface in a dark room.
- **What moves.** Idle: the fire flickers behind her teeth, mist rises off the open water, light crawls in the
  hole, the lights drift in the window, ice dust hangs in the air. Listening: the fire drops, her lenses blaze, the
  northern lights brighten. Thinking: the lights quicken, the mist rises faster. Speaking: fire and sparks pulse
  with the syllables. Error: the fire goes out, the lantern gutters, the sky turns rose.
- **Light.** Three sources that disagree on purpose: orange fire, turquoise water, a warm lantern on the paper,
  under a cold green sky.
- **Type.** A typewriter face (Special Elite) for labels, a slab serif (Zilla Slab) for reading.
- **Rests on.** Owner likes ice fishing. *Guess*: that a quiet cabin is the right opposite to the furnace hall.
- **Made of.** Cabin plate, stove with a transparent background, fire edit, depth edit. A mask of the window glass
  is cut from the plate by colour in `scripts/stage/bake_icehouse.py`; two small shaders of the place's own draw
  the moving lights and the water.

### 3. The Valve Room `valves`
- **The place.** A recording room built into a tube amplifier: walls of glowing valves, meters, patch cords.
- **Wide.** The left third is Ember, floor to ceiling. The right two thirds are a mixing desk seen from the chair:
  the six faders of "your mix" are real, always on the page, and drag. The tape-machine panel stands above the
  desk. Readings are needle meters in the meter bridge.
- **Square.** Ember left of center, the tape panel full width under her, the fader bank as one strip between the
  panel and the keys.
- **Tall.** Ember on top, the three meters in a row, the tape panel, and the faders as short throws in the More
  drawer's place when it is closed.
- **Ember.** Left: the biggest valve in the room, a glass skull with the filament inside.
  **Text window.** Upper right on a computer, under her on a phone: the tape machine's front panel, cream enamel
  with dark lettering.
- **What moves.** Idle: the filament breathes, needles rest and tremble, a reel creeps. Listening: the room dims,
  her filament drops to a thread and the big meter follows what she hears arrive. Thinking: both reels turn, the
  valves along the wall warm from dull red to orange in a wave. Speaking: the big needle swings with the syllables
  and the valves pulse. Error: one valve flashes white and goes dark, the needles fall to the pin.
- **Light.** Valve orange on charcoal and cream; one green "on" lamp. **Type.** Condensed grotesque capitals,
  tape-label handwriting for his own words.
- **Rests on.** Owner likes mixer faders, and the app already draws "your mix" as faders. *Guess*: tube
  amplifiers as his kind of machine.
- **Made of.** Desk plate, valve-skull hero, fire and depth edits. Faders are furniture (new skin kind: a slot and a
  cap that follows `data-stage-value`).

### 4. The Night Train `train`
- **The place.** The cab of a locomotive at speed. The firebox door is her face. Night goes by the windows.
- **Wide.** Low camera. Ember center and low in the backhead among gauges and pipes, a cab window on each side with
  the dark land streaming past. The brass order board runs along the bottom. Keys are the levers along the sill.
- **Square.** Firebox above, one window beside her, the order board full width below.
- **Tall.** The firebox fills the top, a strip of window above it, gauges as the three readings, order board, keys.
- **Ember.** Center, low: the firebox door with a brass skull cast into it.
  **Text window.** Bottom, full width of the cab: the order board, black slate in a brass frame.
- **What moves.** Idle: the view outside scrolls (three plates at different speeds), the cab sways a hair, the fire
  flickers behind the door. Listening: the fire door closes to a slit, the cab goes dark and quiet, the land slows.
  Thinking: the regulator lever moves, pressure gauges climb, steam passes the windows. Speaking: the firebox doors
  breathe open with the syllables. Error: the fire sinks, the gauges fall back, a red lamp swings.
- **Light.** Firebox orange below, cold moonlight through the windows. **Type.** Railway plate lettering.
- **Rests on.** It is often used with busy hands, so everything is large and low. *Guess*: a train cab.
- **Made of.** Cab plate with the windows cut out, firebox hero with fire and depth edits, one wide strip of night
  country that scrolls.

### 5. The Clock Tower `clock`
- **The place.** Behind the glass dial of a great tower clock, inside the movement.
- **Wide.** The dial fills the back of the screen, lit from outside, and shows the real time, read from inside.
  Ember hangs in front of it. The clockmaker's bench runs along the bottom. The day is drawn as hours on the dial:
  his events sit on the rim where they happen.
- **Square.** The dial above with Ember in its center, the bench full width below.
- **Tall.** The lower half of the dial with Ember, readings as three small subdials, bench, keys.
- **Ember.** Center, in front of the dial: the escapement, a skull-shaped anchor that rocks.
  **Text window.** Bottom: the bench, a leather top under a work lamp.
- **What moves.** Idle: wheels turn at their true ratios, the pendulum swings with weight, the hands are right.
  Listening: the anchor holds still between two ticks and the dial's light comes up. Thinking: the train of wheels
  runs fast. Speaking: the strike hammer taps with the syllables. Error: the escapement stops and the pendulum
  hangs.
- **Light.** Milky backlight through the dial, brass and blued steel in silhouette. **Type.** Roman numerals,
  engraved small capitals.
- **Rests on.** "Corner clock faces" in the build he liked; owner likes history. *Guess*: clockwork.
- **Made of.** Dial plate, escapement hero, a set of wheel sprites that the scene turns. No blaze picture: the
  second look is the dial lit versus dark.

### 6. The Map Room (built) `maps`
- **The place.** A chart room at night that is also a war room: dark panelling, an arched window full of stars,
  two oil lamps, plan chests, racks of rolled charts, a sextant, a telescope, a terrestrial globe on its stand, a
  glazed cabinet with a machine in it, and a chart table across the foot. No map in it carries a word.
- **Wide.** Ember is in the middle in front of the window, with the orrery round her: a ring of 180 teeth as tall
  as the room, a sunburst behind her head, six planets on arms. The readings hang as enamel plates in the top
  corners (next and needs you on the left, the small step and the time on the right) with the fire dial and the
  chronometer under their outer ends. The chart is in the middle of the foot. The keys are the drawers of two
  plan chests, five each side of it. The cabinet and its machine show on the left, the globe on the right.
- **Square.** The four plates in one row across the top, the chart the full width, the ten drawers in a row under
  it. With the drawer open she moves aside.
- **Tall.** Window and orrery on top: here the ring is a halo that just fits the width, with a pinion and wheel in
  each lower corner. Then three plates, the chart, the keys.
- **Ember.** Center: the sun of the orrery, a skull of polished brass engraved with star lines, lamps for eyes.
  **Text window.** The chart itself: pale paper, dark ink, a faint graticule, coast and compass rose drawn by
  the scene. This is the second place with a light text surface.
- **What moves.** At rest: the planets go round at their true rates against each other (Earth once in 90 seconds,
  Mercury in 22, Saturn hardly at all) and the Moon goes round the Earth; the ring of 180 creeps, a steel pinion
  of 12 in mesh with it spins, and a spoked wheel of 20 turns on the pinion; the sunburst turns very slowly. In
  the cabinet the tide-predicting machine works: a wheel of 36 drives crank wheels of 16 and 20, each crank works
  a pulley up and down, one wire runs over them all to a pen, and the paper drum under the pen turns, so the
  curve on it is the sum of the two motions as it happened. The globe turns inside its painted rings and stand.
  Lamps breathe, stars twinkle, dust drifts. Listening: the lamps go down and the room with them, the night in
  the window comes up, the machinery all but stops, her eyes and the sunburst are the light. Thinking: the
  orrery's lamp throws a net of hour circles and stars across the walls that turns about her, the room dims
  under it, and everything runs four times as fast. Speaking: the room warms and brightens with each word, her
  jaw works. Error: the lamps go out, the room turns the grey blue of the window, the machinery coasts to rest.
- **Light.** Lamp gold on wood and brass, deep blue in the window and the enamel. The drawn machinery is lit by
  the light the room was painted in (warm, upper left) and mirrors the room's own picture, blurred.
- **Type.** IM Fell English SC for labels and figures, Spectral for reading.
- **Rests on.** Owner likes maps and geography. *Guess*: an orrery; that a tide machine is his kind of thing.
- **Made of.** Room plate, skull hero with fire edit and depth edit, a world map with no words for the globe, a
  small mask of where the globe's ball shows between its rings and stand. `scripts/stage/bake_maps.py`. Three
  programs of its own in the scene file: `room` (the plate, the stars in its window, the turning globe, the
  thrown sky), `mech` (gears, the toothed ring, rods, balls, Saturn's ring, the paper drum and its trace, the
  sunburst, all from distance fields, each batch one draw; parts behind the cabinet's glass are clipped to its
  two doors) and `chart` (what is drawn on the paper of the text window, in `front()`).

### 7. The Deep (built) `deep`
- **The place.** The bridge of a brass and iron submarine on the bottom of a northern lake, under the ice. One
  great porthole. The fish of the north go by outside: walleye, pike, muskie, both bass, perch in a school.
- **Wide.** The porthole takes the center and Ember stands in front of its lower half, so the water over her head
  is clear. The readings hang as two rails along the top, one each side of the porthole (next and needs you on the
  left, the small step and the time on the right); the depth gauge and the chronometer are bolted to the bulkheads
  under the outer ends of the rails. The plotting glass is in the middle of the foot with the ten keys in one row
  under it. Beside its top corners sit two round instruments: the sonar on the left, the reduction gear on the
  right. The drawer is a hatch on the right, under the rail.
- **Square.** One rail across the top, the porthole under it, the plotting glass two thirds of the width so the
  sonar and the gear keep their corners. With the hatch open she leans aside.
- **Tall.** The porthole on top with the helm rising into it, readings, plotting glass, keys. The sonar and the
  reduction gear are small here, let into the rim at the top corners of her part of the screen.
- **Ember.** Center: the helm, a diving-helmet skull of riveted brass with lamp eyes, a depth gauge and a pressure
  gauge on her shoulders and a ballast wheel under each. **Text window.** Bottom: the plotting glass, dark with
  pale green writing.
- **What moves.** At rest: fish swim (a wave runs down each body), weeds lean, shafts of daylight wander, bubbles
  rise from the vents; the sonar's beam goes round and shows a blip for every fish that is really outside; the
  reduction gear turns behind its glass (8 teeth driving 18 driving 8, and a wheel of 9); a ring of 180 teeth
  creeps round the flange of the porthole, driven by a pinion of 12; the painted handwheels on the bulkheads and
  the two on her shoulders are worked a little, held, and worked back; the gauge hands breathe; the chronometer
  ticks. Listening: the room goes dark, daylight floods the glass, the machinery all but stops, her lamps go to
  full. Thinking: the boat's lamp sweeps the water, the sonar's ring goes out through it, everything runs faster.
  Speaking: the bulkhead warms with each word, bubbles burst from the vents, her jaw works. Error: red battle
  lamps, the water goes dark, the sweep stops, fish bolt.
- **Light.** Green from the water, amber from her lamps. The machinery the place draws is lit by the light the
  bulkhead was painted in (soft, warm, upper left) so it sits with the picture; the room's lamps only add to it.
- **Type.** Stencil (Allerta Stencil) for labels and figures, Barlow for reading.
- **Rests on.** Owner is a master angler. *Guess*: a submarine; that he wants to watch fish more than gauges.
- **Made of.** Bulkhead plate (its glass is cut out in the shader as a circle, measured by the bake), a lake plate
  behind it, helm hero with fire edit and depth edit, a sheet of six fish with transparent background.
  `scripts/stage/bake_deep.py` (and after `stills.py deep`, `bake_deep.py --still` draws the marks and hands of her
  two gauges onto the still picture of her, which the page draws itself when live). Four programs of its own in
  the scene file: `water`, `fish` (the swimming wave and the haze of distance), `wall` (the hole, handwheels that
  turn inside their painted rims, gauge hands) and `mech`, which draws gears, rings, rods, hands and the sonar
  from distance fields, all parts in one draw.

### 8. The Cipher Desk `cipher`
- **The place.** A wooden desk under one lamp, and on it a typing machine with rotors and a lamp board.
- **Wide.** Seen from the chair. The machine fills the lower middle. Paper rises out of it up the middle of the
  screen. Readings are index cards pinned left; keys are the drawer pulls of the desk.
- **Square.** The same, closer: the machine and its paper fill the screen.
- **Tall.** The lamp board on top, the paper, the keyboard row, keys.
- **Ember.** Center: the machine. Its lamp board is her face, two lamps for eyes.
  **Text window.** Center, above her: the paper is the conversation, and the box he types in is the keyboard row.
- **What moves.** Idle: the lamp sways a little, dust in its light, one lamp of the board glows and fades.
  Listening: the rotors stop, the eye lamps go to full. Thinking: rotors turn, lamps run across the board. Speaking:
  her answer is struck onto the paper letter by letter, type bars moving and the carriage stepping, lamps flashing
  under the letters. Error: a type bar jams up, the board goes dark but for one red lamp.
- **Light.** One green-shaded lamp, dark room. **Type.** Typewriter for her, his own words in pencil hand.
- **Rests on.** Owner likes technology and history; his words: "I need a text window to type in". *Guess*: a
  cipher machine.
- **Made of.** Desk plate, machine hero with depth, type-bar sprites. Text stays HTML: the "strike" is a per-letter
  reveal with a short offset, never a picture of text.

### 9. The Footlights `footlights`
- **The place.** A theater seen from the wings: boards, ropes, the dark house beyond the footlights.
- **Wide.** The stage runs left to right with the house beyond it. Ember stands in a spotlight. The stage
  manager's desk is in the near corner. Keys are the rope cleats along the fly rail.
- **Square.** Stage above, prompt desk full width below.
- **Tall.** Ember in the spot on top, readings as cue lights, prompt book, keys.
- **Ember.** Center stage: a skull on a brass stand, like a microphone.
  **Text window.** Near corner, bottom right: the prompt book on the stage manager's desk, paper under a blue lamp.
- **What moves.** Idle: dust in the beam, the curtain's edge stirs. Listening: the house lights fall and the spot
  tightens on her. Thinking: the fly ropes run. Speaking: the footlights swell with the syllables. Error: the spot
  cuts to a work light.
- **Light.** White spot, warm footlights, deep red curtain. **Type.** Playbill wood type.
- **Rests on.** Owner likes the stage and a microphone. *Guess*: he would enjoy seeing it from the wings.
- **Made of.** Stage plate, stand-and-skull hero, a beam shader, curtain sprite.

### 10. The Airship Helm `airship`
- **The place.** The control car of an airship above the clouds at sunrise. The one bright place.
- **Wide.** A band of windows all the way across, sun low on the left, clouds below. The pedestal stands in the
  middle. The chart desk runs under the windows. Brass is polished, not black.
- **Square.** Windows above with Ember against the sky, desk below.
- **Tall.** Ember against the sky on top, readings as three small dials on the sill, desk, keys.
- **Ember.** Center: the brass compass-and-engine pedestal, a skull in a glass dome.
  **Text window.** Bottom: the chart desk, dark text on light paper.
- **What moves.** Idle: clouds pass at two depths, the horizon tips a degree with the pointer, the sun flares on
  brass. Listening: the engines throttle back, the dome's lamp goes to full. Thinking: the engine telegraphs
  swing. Speaking: the dome's lamp pulses and the telegraph bell arm taps with the syllables. Error: the engine
  lamps go red and the horizon drops.
- **Light.** Daylight: gold and pale blue. **Type.** Art-deco capitals.
- **Rests on.** *Guess*: that he would want one place for a bright window on a winter morning; "another place may
  justify another light".
- **Made of.** Car plate with the windows cut out, sky plate and two cloud strips, pedestal hero.

Dropped from the first list: the lightning laboratory (too close to the furnace in mood).

---

## 3. How a place is drawn

```
assets/ember/stage/
  boot.mjs      the door from the page (a classic script) into the stage (modules)
  engine.mjs    the browser: WebGL2, measuring the page, the loop, pointer and tilt
  core.mjs      decides what a frame is: no DOM, no WebGL. Springs, her states, camera, furniture, particles
  shaders.mjs   every shared program as text
  places/<id>/  scene.mjs, its pictures, still.webp, still-hero.webp, thumb.jpg
scripts/stage/  bake_<id>.py (originals to web pictures), frame.mjs + render.py (a frame without a browser),
                stills.py (still.webp and still-hero.webp, drawn by the same code as the page),
                check-shaders.mjs (compile every program)
```

The page loads `boot.mjs?v=<build>` after it is usable, and every other stage file is fetched under the same
build stamp, so a new page never runs against an older engine left in the offline cache. Pictures carry the
place's own `assets` number instead, so they are fetched again only when the art changes.

A frame, in order: the place's `build()` (far plate, Ember, its own extras), particles behind the furniture, a
ladder of four blurs of the scene, the furniture (a shadow and a panel for each piece), the place's `front()` and
the near particles, then one pass for bloom, grade, vignette and grain. Colours are premultiplied everywhere.
Positions are CSS pixels from the top left. The fourth channel of the scene picture is a mask: only furniture
writes it, and the last pass holds the glow of the scene back there, so a lamp behind a plate does not shine
through the plate.

### Furniture is HTML that the engine draws around

The words are real text. The engine draws the frame, glass, metal and shadow of a piece at the exact box of an
HTML element, then moves all the HTML with the camera so the words stay glued to their glass.

| attribute | on | meaning |
|---|---|---|
| `data-stage-box="ember"` | one element | the free space Ember may use; the place turns it into her picture's box. `window` is the text window (places may light it) |
| `data-stage-part="<skin>"` | any element | draw this piece with that skin of the place. A name ending `-s` is the small-screen version and falls back to the plain name |
| `data-stage-id` | parts | a name that stays the same between renders, so the piece keeps its motion |
| `data-stage-hinge="left\|right\|bottom\|top\|fade"` and `data-stage-open="0\|1"` | the drawer | swings (left, right), slides (bottom, top) or comes up and in (fade) with weight; the HTML follows with the same matrix. The shell uses the place's `hinge` from `E2_PLACES` on a computer and `fade` on a phone |
| `data-under` (set by the shell, not by a place) | readings, dials, the plate under Ember, the window, keys | a drawer or the big window covers this piece: CSS hides it and the engine fades its frame |
| `data-broad` (set by the shell) | the drawer | it is at least 680px wide: its tools lay out side by side |
| `data-stage-lamp="0..1"` | keys | how bright the jewel lamp of the skin is |
| `data-stage-value`, `data-stage-feed="fire"` | dials | the needle (0 to 1), or let her fire drive it; for a clock, minutes since midnight |
| `data-stage-fixed` | housing | does not move with the camera |
| `data-stage-tilt="deg"` | any | stands at an angle |

Three rules: never position a stage part, or anything it sits in, with a CSS transform (the engine reads
offsets); keep the frame widths in the place's CSS tokens (`--stage-<skin>-frame`) equal to the skins in its scene
file; and keep the place's drawer inside the three rules of section 1 at every shape. The browser check holds a
place to the last one: with every drawer open it looks for words showing through, for her face (the scene's
`face` box) on the screen and uncovered, and for the three readings.

### A scene file

`places/<id>/scene.mjs` exports one object. It imports nothing.

```js
export default {
  id, name, assets: 1,
  heroRect(box, shape) { return [x, y, w, h]; }, // where her whole picture sits for the free space the page gives her
  face: [x, y, w, h],                            // her face inside that picture, as fractions: what must stay in view
  textures: { hall: { src, phone, size: [w, h], mips, premul, repeat }, ... },
  ambient: [r, g, b], sky: [r, g, b],            // room light, and what metal mirrors
  camera: { x: 30, y: 18, glass: 1 },            // how far the view travels with the pointer, in px at 900 high
  grade: { exposure, contrast, saturation, bloom, vignette, vignetteReach, grain, lift, gain },
  moods: { listening: { heat: 0.14 } },          // change what a state asks of her (see below)
  skins: { window: {...}, reading: {...}, key: {...}, ... },
  shaders: (GLSL) => ({ name: { vs, fs } }),     // programs of its own, built from the engine's GLSL pieces
  lights(f) { return [{ x, y, z, reach, color, power }]; },   // up to four
  build(f) { ... },        // far to near, behind the furniture
  front(f) { ... },        // in front of the furniture (optional)
  setup(core) { core.emitter({...}); },          // particles
  update(core, dt) { ... } // optional
};
```

What `build(f)` gets:

- `f.plate({ tex, size, rect, focus, depth, zoom, gain, tint, soft, light, fog, haze, fade, clear })` a picture that
  covers a rectangle, cropped around `focus`, moving `depth` of the camera's travel.
- `f.hero({ rect, size, tex, blaze, aux, depth, distance, pivot, turn, regions, jaw, inner, innerTex, spin, hot,
  cool })` Ember: her picture raised into a relief by its depth map, turned in 3D toward the pointer, and
  relit by fading toward the "blaze" picture inside four ellipses (`regions`: furnace, mouth, two eyes) as her
  heat, eyes and mouth channels rise.
- `f.sprite({ tex, rect, uv, turn, tint, alpha, add, depth })` a flat piece; `f.custom(prog, { rect, u, tex, blend })`
  a rectangle drawn with one of the place's own programs.
- `f.part(id)` a piece of the page's furniture by its `data-stage-id`: `{ x, y, w, h, show }` as measured, or null. A scene
  uses it to draw machinery that belongs to a piece (a sweep inside a round glass, pipes to a frame). Add `f.glass`
  to stay with it, and fade with `show`.
- `f.box(name)` a measured box (it glides with a spring when the page moves it, which is how she steps aside),
  `f.view` (`w`, `h`, `shape`), `f.t`, `f.tier` (`desk` or `phone`), `f.shift(depth)`, `f.cam`, `f.pose`.
- `f.ch` her channels, each 0 to 1 and each with mass: `heat`, `eye`, `work`, `lean`, `alarm`, `voice`, `hear`,
  `kick`, `breath`, `jaw`, `mouth`.

Her states are `idle`, `open`, `listening`, `thinking`, `speaking`, `error`. Each sets targets for the channels
(`MOODS` in core.mjs). The page also sends what is happening: `phrase` (the words she is speaking: the jaw and the
voice channel follow their syllables), `heard`, `delta` (text arriving), `sent`. Nothing measures sound.

A skin: `{ metal: "brass"|"iron"|"copper"|"wood"|"steel", rough, wear, patina, tint, radius, frame, bevel, bead,
rivet: { pitch, r, inset, kind }, gusset: { len, bolt }, fill: { kind: "none"|"glass"|"frost"|"paper"|"wood"|
"plate"|"enamel"|"dial", color, opacity, sheen, scale, extra, clock }, shadow: { x, y, blur, a }, lamp: { x, y, r,
rh, color }, press }`. `radius: 999` makes a round piece. `fill.scale` above 40 on a plate is the distance between
seams. A lamp is `r` px, or `rh` of the piece's height where that is more, so it grows with a taller key. The page
sets how bright it is (`data-stage-lamp`, 0 to 1).

### Rules the engine keeps

- First paint is CSS only: `still.webp` (the far wall) and `still-hero.webp` (Ember), placed by the same layout.
  The engine fades in over them when it has drawn. Without WebGL2 the still stays and plain CSS frames stand in
  for the furniture; every control still works.
- Reduced motion: the scene is drawn, but only when something changes, with no drift, no particles in flight and no
  second hand.
- Drawing stops while the tab is hidden.
- While `data-talking` is true it draws at most 30 frames a second, and it never starts loading or compiling in
  the middle of a voice turn. Otherwise 60 while something moves under the hand and 30 at rest. `stage.stats()`
  gives `ms` (the page's own work for a frame, averaged) and `peak`; the browser check reads them in a voice turn
  on the real clock. (Its other pages run on a fake clock, which also fakes animation frames, so nothing about
  speed may be measured there.)
- A machine that cannot keep up gets fewer pixels and fewer particles, never a slower voice.
- Budgets, checked by `.devtest/ember2-check.mjs`: at most 3.5 MB for a place on a computer and 1.8 MB on a phone,
  code and first paint included.

---

## 4. Adding a place

1. **Pictures** (ElevenLabs image tool, model `gemini-nano-banana-3`; about 612 credits a place at the prices seen
   in December 2026): the far plate at 16:9 and 2K (153); Ember with `background: "transparent"` at 2K (153); an
   edit of that Ember with the fire roaring, 1K is enough (153); an edit of it into a depth map, 1K (153). The two
   edits come back aligned to the pixel with the original. Ask for no text, no people, no logos. Keep the
   originals out of the repo.
2. **Bake**: copy `scripts/stage/bake_icehouse.py` to `bake_<id>.py`. It writes two sizes of everything into
   `assets/ember/stage/places/<id>/`. Measure where her eyes, mouth and fire are on her picture (fractions of
   width and height) for `regions`.
3. **Scene**: copy `places/icehouse/scene.mjs`. Write `heroRect(box, shape)` (how her picture sits in the free
   space for each shape), `face`, the skins, the lights and `build()`.
4. **See it without a browser**: `node scripts/stage/frame.mjs --place <id> --size 1440x900 --phase speaking --out
   /tmp/f.json` then `python3 scripts/stage/render.py /tmp/f.json out.png`. `--layout file.json` takes a layout the
   browser check measured (`layout-<place>-<size>.json` beside its pictures), so the furniture is exactly where
   the page puts it. `node scripts/stage/check-shaders.mjs <id>` compiles every program. (render.py needs
   moderngl and a Mesa EGL; check-shaders needs glslangValidator.)
5. **Tokens and layout**: make `src/ember2/93-place-<id>.jsx` with one line, ``E2_CSS_PLACES.push(`...`);``, holding: the `--e-*` colours and fonts, the still's
   address, `--hero-aspect`, the `--stage-*-frame` widths, then whatever the shapes need. Her button
   (`.e2-orb.e2-ember`) must cover the same box as `heroRect()`: the flagship does it with `--hero-fit`, the ice
   house with `--hero-k`, `--hero-up` and `--hero-cx`; both use container units of `.e2-ember-box`. Decide where
   the drawer stands at `wide` and `square` (set `--dw`, and `left`/`right`/`top`/`bottom` of `.e2-drawer`), and
   the `hinge` for the place in `E2_PLACES`. A light surface in a dark place (the logbook) resets the ink tokens on
   that element.
6. **Stills**: `python3 scripts/stage/stills.py <id>` writes both from the live scene standing still: `still.webp`
   is the place with nobody in the room, `still-hero.webp` is Ember alone, lit as she is at rest, on a clear
   background (it needs moderngl; see the top of `render.py`). A picture for a check or a still is never taken in
   the middle of a blink (`core.blinking()`). `thumb.jpg` is 480 by 300: the browser check saves one as
   `thumb-<id>.jpg` beside its pictures.
7. **Switch it on**: `built: true` in `E2_PLACES`, and the words people may say for it in `E2_PLACE_NAMES`
   (`src/ember2/15-intent.jsx`).
8. **Prove it**: push. The browser check runs every built place at eight window sizes with real clicks, measures
   contrast on the picture, and saves pictures. Look at them at full size.
