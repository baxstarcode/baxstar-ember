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

### 3. The Valve Room (built) `valves`
- **The place.** A recording room built inside a giant tube amplifier. Behind everything is a wall of glowing
  valves, five shelves high. Ember stands on the left behind the mixing desk. The rest of the page is one rack of
  machines: a bridge of four meters, the tape transport, the conversation behind smoked glass, a row of keys.
- **Wide.** Left two fifths: Ember from the top of the screen down, the desk in front of her foot. Right three
  fifths, top to bottom: the meter bridge (the three readings and the time, each a backlit card under a needle),
  the tape transport, the conversation, ten keys in one row. The drawer is the steel door of the transport's bay:
  it swings shut over the transport and the conversation goes back to its resting height. The big window grows
  up over the transport as far as the meters.
- **Square.** The meters run across the top and the conversation and keys across the bottom. Between them Ember
  stands on the left, and on the right the transport with the desk in front of it. In a conversation both get
  lower: the desk hides the transport's foot, never the tops of its reels. A drawer or the big window covers the
  right side and the desk steps out of sight for it.
- **Tall and low.** Her head in front of the valves, three meters, the conversation, five keys. No transport
  and no desk: the faders are in the mix drawer there.
- **Ember.** Left: the biggest valve in the room. A brass skull under a glass dome with the filament where her
  brain would be, amber lenses, a jaw on two small gears.
  **Text window.** Lower right: dark smoked glass in a steel housing. The valves behind it show as a dim glow in
  its depth. Light type.
- **The desk.** The six faders of "your mix" are on the page and drag (`E2VrFader` in `93-place-valves.jsx`):
  the same areas and the same `e2Do.want()` as the mix drawer. The cap follows the pointer and settles into the
  nearest whole number when let go. Beside each slot a ladder of lamps shows what got done in the last seven
  days. The names are written on a strip of console tape.
- **What moves at rest.** On the transport: both reels, the flywheel, its pulley, the belt's splice going round,
  three rollers (each carries a mark so its turning shows), the figures of the tape counter rolling, the needle of
  the pressure gauge. In the bridge: four needles with the weight of a meter's needle. On the wall: every valve
  breathes on its own. On her: the filament, her eyes, and while she speaks her jaw and the gears it hangs on.
- **What each state does to the whole room** (`ROOM` in the scene). Listening: the room and the valves dim, the
  red lamp on the transport and the sign under her light red, the tape runs at recording speed, the needles follow
  what she hears. Thinking: the tape winds fast, the flywheel runs up, a wave of heat travels along the shelves,
  the needles climb and waver, the amber lamp blinks. Speaking: the valves and the meters' lamps are at their
  brightest and beat with the syllables, the needles dance, the amber lamp and the sign glow. Error: one valve
  flashes and every valve dies down, the light turns cold, the needles fall to the pin, the reels coast to a stop,
  the red lamp blinks.
- **Light.** Valve orange and filament gold on black steel; warm cream only on the meter cards; one red.
  **Type.** Oswald capitals for legends and keys, Inter for reading, a marker hand (Permanent Marker) on the tape.
- **Rests on.** Owner is an old-school guitar player who likes mixer faders, and the app already keeps "your mix".
  *Guess*: that tube gear and tape are his kind of machine.
- **Made of.** Three generated pictures (the wall, the transport photographed flat, the skull on a clear
  background) and two edits of the skull (lit from inside, depth). `scripts/stage/bake_valves.py` cuts her jaw and
  writes the textures. The scene brings four programs of its own: `vwall` gives every valve its own heat, `vdeck`
  turns the wheels inside their rims (the paint turns, the light on it stays), draws the counter, the lamps and
  the gauge's needle, `vglow` fills her dome, and `panel` replaces the stock furniture program for this place:
  satin black steel worn at the edges, aged brass, bakelite keys, backlit meter cards, the fader slots and caps.
  The fourth light of the scene carries no light: it hands the furniture the state of the room (programme needle,
  meter lamps, red lamp, alarm).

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

### 6. The Map Room `maps`
- **The place.** A chart room: plan chests, a globe, a brass orrery under a skylight.
- **Wide.** The orrery stands left of center. The right is a chart table seen from above at an angle: readings
  are brass paperweights on it, and the week is a course drawn across it.
- **Square.** Orrery above, the chart full width below.
- **Tall.** Orrery on top, three paperweights in a row, the chart, keys.
- **Ember.** Left of center: the orrery's sun, a lit skull at the center of rings and arms.
  **Text window.** Right and low: the chart itself, pale paper with dark ink.
- **What moves.** Idle: planets ride their arms at different rates, the rings tip with the pointer, a compass
  needle settles. Listening: everything slows almost to a stop and the sun brightens. Thinking: the arms sweep.
  Speaking: the sun pulses with the syllables. Error: the sun goes dark and the arms coast to rest.
- **Light.** Lamp gold on parchment, deep blue outside. This is the second place with a light text surface.
- **Type.** Chart hand and a serif with real italics.
- **Rests on.** Owner likes maps and geography. *Guess*: an orrery.
- **Made of.** Room plate, orrery hero with depth, arm and planet sprites turned by the scene, paper furniture.

### 7. The Deep `deep`
- **The place.** The bridge of a small submarine on the lake bottom. One great porthole.
- **Wide.** The porthole takes the center: green water, weeds, fish going by, the surface ice far above. The helm
  stands under it among depth gauges. The plotting glass runs along the bottom.
- **Square.** Porthole above, helm and plotting glass below.
- **Tall.** Porthole on top with the helm rising into it, gauges as readings, plotting glass, keys.
- **Ember.** Center, under the porthole: the helm unit, a skull between two depth gauges.
  **Text window.** Bottom: the plotting glass, dark with pale green writing.
- **What moves.** Idle: light shafts wander, fish cross, bubbles rise. Listening: the lamps go down, the water
  outside brightens, a hydrophone needle follows what arrives. Thinking: the sonar sweeps (it pings once when a
  person needs him). Speaking: the lamps pulse and bubbles burst with the syllables. Error: red battle lamps, the
  sweep stops.
- **Light.** Green from the water, small amber instrument lamps. **Type.** Stencil numerals.
- **Rests on.** Owner likes fishing. *Guess*: a submarine.
- **Made of.** Bridge plate with the porthole cut out, an underwater plate behind it, helm hero, fish sprites,
  a caustics shader like the Ice House's water.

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

### 9. The Footlights (built) `footlights`
- **The place.** An old theatre seen from the wings. Ember stands centre stage in the limelight, the row of shell
  footlights and the dark house behind her, the red curtain above. Beside the stage the fly wall goes away from
  the eye toward the proscenium, so its near end is the larger: five sheaves, a counterweight in its rails, the
  winch with three gears, the thunder run, the pin rail. Under her is the prompt desk.
- **Wide.** Left three fifths: the stage with her skull filling it, then the desk: four cue boards in a row (the
  three readings and the time), the slate you write on, and ten keys on an oak sill along the whole foot of the
  page. Right two fifths: the fly wall at full height, an end post where it meets the stage. The drawer is the
  call board (green baize in oak): it comes down from above beside her, over the wall; her face, the boards and
  the slate stay clear. The big window takes the stage; the boards move to the top and the wall keeps working.
- **Square.** The same, with the wall shorter: she and the wall share the top, the boards, the slate and the keys
  run the full width.
- **Tall and low.** The house behind her, a strip of the five sheaves over her head (three of them turning), three
  cue boards, the slate, five keys, all on the timber of the desk.
- **Ember.** A great brass skull with the grille of a vintage microphone for a mouth, in a microphone's yoke.
  **Text window.** A slate in an oak frame with brass corners. Light type.
- **What moves at rest.** On the wall: the counterweight travels up and down its rails; its two ropes, the fall at
  the edge and the two falls to the winch run with it; three sheaves turn the way their rope goes; the brass
  gear, its pinion and the third gear turn in mesh (61, 18 and 14 teeth); the drum winds and its gear's teeth
  pass. On the stage: each footlight has its own slight life, the curtain sways, dust drifts in the beam.
- **What each state does to the whole theatre** (`ROOM` in the scene). Listening: the house goes down to a
  glimmer and the limelight narrows on her, the wall stops, every cue lamp and the sign go red. Thinking: the
  wall is lit and the winch runs up, the counterweight travels fast, amber cue lamps run from board to board.
  Speaking: house lights and footlights full, the footlights beat with her voice, green cue lamps, her jaw moves.
  Error: every warm light is cut and the cold working light comes on, a ball goes down the thunder run, the cue
  lamps flash red.
- **Light.** Footlight amber and limelight on brass, curtain red, black house; cue lamps are the only other colour.
  **Type.** Zilla Slab capitals for legends and keys, Alfa Slab One for the figures, Inter for reading.
- **Rests on.** Owner is a stage performer and lead vocalist. *Guess*: that the view from the wings is the one a
  performer knows best.
- **Made of.** Three generated pictures (the house, the fly wall, the skull on a clear background), two edits of
  the skull (lit from inside, depth) and one edit of the wall with the moving pieces taken off.
  `scripts/stage/bake_footlights.py` cuts her jaw, joins the wall, and cuts the gear, the pinion, a sheave, the
  counterweight and a length of rope into one sheet of parts. The timber of the desk, the sill and the end post
  is the wall picture's own head beam. Pieces only this place has: `E2FootlightsParts` in
  `93-place-footlights.jsx` (four spaces the scene draws in).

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
