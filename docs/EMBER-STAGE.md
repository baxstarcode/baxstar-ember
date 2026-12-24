# Ember: the stage

One page, ten places. This file says what the ten places are, how the page is put together, and how to add a
place without asking anyone. It is written for the next builder.

Status: all ten are built and in the picker. The Engine Room is the flagship, the one a new visitor sees. A place
appears in the picker only when `built: true` is set for it in `src/ember2/30-stage.jsx`. The Original Ember 1.0 is
one more choice there and opens `/classic/`.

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

`data-shape`, `data-place`, `data-phase`, `data-talking`, `data-turn`, `data-chat` (a conversation is showing), `data-tall` (the
big window), `data-drawer` (`open` or `none`), `data-kb` (on-screen keyboard up) and `data-live` (the engine has
drawn) are set on `.e2.e2-stage`. A place's CSS hangs its layout on them. The same four shapes reach a scene as
`f.view.shape`, so a scene and its stylesheet can follow one rule.

---

## 2. The eleven places

Each is a different place with its own composition, light, materials, type and motion, not a recolour. Lines that
start "Rests on" give the owner's own words or known tastes the choice stands on; anything marked *guess* is the
builder's bet.

### 1. The Engine Room (built, the flagship) `engine`
- **The place.** The owner's first test plate, as the page: he saw it and asked whether the gears
  in the picture itself could move. That same brass skull with red lens eyes, that same furnace door in her chest, in a bay of riveted aged
  brass with copper pipes, gauges, hand-wheels, glass tubes and levers. Every picture is an edit of that one plate,
  so she stays her; she is recomposed, not repainted: her skull is bigger in the frame than on the plate (her chest
  is drawn at three quarters of its size and tucked up under her chin).
- **Wide.** She stands dead center on the console, crown to the top of the screen. Behind her a far wall of dark
  iron and copper pipes with two pairs of gears in mesh and a valve wheel each side of her jaw. The bay's two side
  walls stand at an angle (20 degrees) and carry the page's columns turned to the same angle: on the left a row of
  three gauges and two hand-wheels over the three readings; on the right the same row over the time, her fire gauge
  and the clock side by side, and under them a small horizontal engine (cylinder, crosshead, connecting rod,
  flywheel). Between a side wall and her the far wall shows, as on the plate. The console is a brass fascia: the
  text window wide in the middle, and five keys standing each side of it. Every key is a dark module with a glass
  tube on top (its tip reaches over the console's edge) and a toggle lever under it; a key with something behind it
  shows its figure in its tube, the others glow by their filaments, and a key's lever is thrown while its drawer is
  open. The page's columns end beside the window, never over it, so the window can grow for a conversation, and
  the big window can open, without covering a reading. The drawer swings out from the right over the instruments.
- **Square.** The same bay, narrower walls (15 degrees) that hide the pipes rising from her ears, three of the row's
  five instruments, the window full width and the ten keys in one row under it (small plates, a tube at the near
  end of each). The columns end above the window however tall it is. She steps aside for the drawer.
- **Tall.** She fills the top two fifths against the far wall with its gears; three readings; the window; five keys
  with their tubes. No side walls.
- **Ember.** Center. In a short box (a conversation has opened the window, or a phone) she keeps her size instead
  of shrinking to fit: her crown stays at the top and her chest goes down behind the window, never further than
  under her collar, so the top of the furnace still glows over the window's edge. `heroRect(box, shape, view)` holds
  the sum and the stylesheet repeats it for her button (`--u`); a unit test keeps the two the same.
  **Text window.** Under her, wide (56 of 100 across, to 1000 px).
- **What moves.** Everything turns off one shaft with weight: it spins up in a second and coasts for several, so
  gears stay in mesh and the room speeds up and runs down as one machine. At rest: the flywheel, rod, crosshead and
  piston rod; four gears in two meshing pairs (48 and 16 teeth, 40 and 16); two valve wheels by her jaw and one on
  each wall's pipe; four hand-wheels on the walls and three on her chest turning in place; the escapement gear on her
  forehead, a tooth at a time; eight pointers (her two chest gauges read heat and pressure; the left wall reads how
  near the next thing is, how many people wait, and heat; the right reads work, voice and the shaft); the page's
  fire gauge and clock; a tube on every key, flickering; the fire behind the grate; steam at her shoulders;
  sparks; her shutter blink; her eyes following the pointer.
  Listening: the room goes dark, the shaft coasts to a stop, her eyes go to full and light the brass around them.
  Thinking: the shaft runs three times as fast, steam rolls from her shoulders and jets from the valves, the tubes
  on the keys light one after another, her eyes scan. Speaking: the furnace roars, its light pulses on the whole
  room with her syllables, her jaw moves, the voice pointer kicks. Error: the fire goes out to coals, the room goes
  cold and grey under a red lamp from below, every pointer falls to zero, steam bursts, the shaft stops.
- **Light.** At rest a soft lamp overhead shows the brass as brass; her fire and her eyes take over as they rise.
- **Type.** Cinzel capitals for labels and numerals, Inter for reading.
- **Rests on.** His words about the plate (above) and from October: "center stage ... the biggest possible skull and
  a wider text window below"; blacks, red-to-amber glow, brass, big numerals.
- **Made of.** Six edits of the plate (`scripts/stage/bake_engine.py` lists them): her figure on a clear
  background, the same with every fire up, its depth map, the far wall, one side wall, a sheet of spare parts. The
  skull's outline, jaw and bite line are traced by hand in the bake. Its furniture is made of the side wall's own
  brass (`brass.webp`, the skins' `mat`).

### 2. The Furnace Throne (built) `throne`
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
- **The wall at her back.** No longer a soft dark hall: a riveted engine wall the width of the screen, with an
  arch behind her head and a vertical steam engine at each shoulder. Its riveted plates repeat outward, so the
  readings and dials are bolted to plate, not hung in the dark.
- **What works at rest.** On each side: a flywheel turning on its bearing, a crosshead sliding in its guide with
  the piston rod above it and the connecting rod down to the crank pin, a governor whose balls swing out with
  speed, a hand wheel on the steam line, three gauge needles. With them, as before: the furnace breathes, embers
  drift up, her head follows the pointer, she blinks.
- **Her states are the whole hall's.** Listening: the engines drop to a crawl, the governors' balls hang, the fire
  drops low, her eyes go to full, her head tilts and holds still. Thinking: the engines run at more than three
  times their pace, the governors fly out, the hand wheels open, needles climb, the gear on her temple spins,
  steam rolls off the collar. Speaking: the engines run with her voice, her jaw moves with the syllables, sparks
  burst from the furnace, the needles kick. Error: both engines stop where they are, the fire dies to embers, the
  eyes gutter, a red light comes up from below, steam bursts.
- **Light.** One source: the furnace. Red to amber on black. Brass catches it and the hall's skylights.
- **Type.** Cinzel capitals for labels and numerals, Inter for reading.
- **Rests on.** His words: "center stage ... the biggest possible skull and a wider text window below"; the build he
  called "this is the version" (reactor core, instrument panels, full brass frame, corner clock faces, big
  numerals); blacks, red-to-amber glow, brass, one accent.
- **Made of.** Skull bust with a transparent background, a "fire roaring" edit of the same bust, a depth map edit;
  jaw and throat masks traced by hand in `scripts/stage/bake_throne.py`. The wall is one more generated picture
  (one engine, mirrored for the other side), baked by `scripts/stage/bake_throne_wall.py`: the flywheel is cut out
  as a sprite and the ground behind it filled, the crosshead's slot, the rods and the governor are cleared, the
  needles are taken off the gauges. The place's `wall` program draws the picture and, on it, everything that
  moves, from one crank angle: the wheel (its light kept in place), the pin, the connecting rod, the crosshead,
  the rod, the governor's arms and balls, the needles, the hand wheel.

### 3. The Ice House (built) `icehouse`
- **The place.** A fish house on the lake at night. Ember is the stove: a potbelly with a brass skull for a door.
  An ice hole glows at her feet. The window shows the northern lights, and they move.
- **Wide.** Not symmetric: the stove fills the right third from floor to ceiling, its pipe leaving through the top
  of the screen. The left two thirds are the window with the lights (kept clear), the readings hanging in a row
  from the rafters, and at the bottom the logbook with the keys in one row under it. The drawer is a shutter that
  swings shut over the window, between the readings and the logbook; the logbook goes back to its resting height
  to make room.
- **Square.** The stove right of center, the readings across the top, the logbook full width, keys under it. The
  shutter covers the left of the window and the stove moves over a little.
- **Tall.** Her face fills the top of the screen (two and a half times the box's height of stove, so the skull is
  about four tenths of a phone's width), the stove around it; readings, logbook, keys.
- **Ember.** Right. **Text window.** Bottom left: the logbook, paper lit by a lantern, dark ink. It is the one
  bright surface in a dark room.
- **What works at rest.** On the shelf under the window a brass skeleton clock: at each beat (one a second) its
  anchor and crutch rock over and the escape wheel goes on by half a tooth, behind the frame. Beside it a
  barograph: the chart drum goes round under the pen, the brass clip of the chart coming round with it. On the
  wall the needle of the stove's gauge and the thread of the thermometer. On the stove's flank two hand wheels
  that hunt a few degrees. At her feet the gear of the tip-up reel, creeping as the line settles. With them, as
  before: the fire behind her teeth, mist off the open water, light crawling in the hole, the northern lights,
  ice dust in the lantern's light.
- **Her states are the whole cabin's.** Listening: the lantern and the room go down and blue, the sky comes up,
  the fire drops, her lenses blaze, the clock slows to half and the reel stands. Thinking: the reel runs, the drum
  and the clock go at more than twice their pace, the hand wheels open the draught and steam wisps from a stem,
  the lights in the window quicken, the mist rises faster, the gauge climbs. Speaking: the room warms, fire and
  sparks pulse with the syllables, the gauge's needle rides high and quivers. Error: the fire goes out, the
  lantern gutters, the sky turns rose, the room goes cold and dim, the clock and the reel stop and the needle
  falls to its pin.
- **Light.** Three sources that disagree on purpose: orange fire, turquoise water, a warm lantern on the paper,
  under a cold green sky.
- **Type.** A typewriter face (Special Elite) for labels, a slab serif (Zilla Slab) for reading.
- **Rests on.** Owner likes ice fishing. *Guess*: that a quiet cabin is the right opposite to the furnace hall.
- **Made of.** Cabin plate, stove with a transparent background, fire edit, depth edit. A mask of the window glass
  is cut from the plate by colour in `scripts/stage/bake_icehouse.py`; two small shaders of the place's own draw
  the moving lights and the water. The clock and the barograph come from one more generated sheet
  (`scripts/stage/bake_icehouse_props.py`): the escape wheel is rebuilt whole from the two sectors of it that
  nothing covers (one spoke with its rim, one tooth), the anchor and crutch are lifted off as steel, and the frame
  is left without them, so the three are drawn as layers that move on their own. The same bake takes the painted
  needle off the wall gauge. The shelf things are drawn in the cabin picture's own pixels by the place's `props`
  program, so they sit in it and drift with it. The stove has a program of its own (the engine's hero program with
  `turned()` in place of `spin()`): the hand wheels and the reel's gear are seen from the side, so they turn in
  ovals fitted to the picture; the gear's teeth are never taken from more than one tooth away, its spokes pass
  over whatever shows between them, and what the upright hides is taken from the next spoke round.

### 4. The Valve Room (built) `valves`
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

### 5. The Night Train (built) `train`
- **The place.** The cab of a locomotive at speed, at night. The firebox door in the middle of the backhead is her
  face. A wall with two panes stands at each end of the screen and the dark country goes by in them.
- **Wide and square.** The four readings hang in one row under the roof, so both walls stay in sight. Her door is
  in the middle of the backhead among seven gauges, six handwheels and two gauge glasses. A governor stands on the
  post at the left and a small upright steam engine on the post at the right; a signal lantern hangs in front of
  the left pane and the whistle cord in front of the right one. The order board (the text window) is under her,
  with the keys beside it. On a window narrower than the cab each wall slides in over the edge of the backhead,
  and what is bolted to a wall goes with it. In a square window she steps left for the drawer.
- **Tall.** Her door fills the top with a pane of each wall beside it; the governor and the engine stand smaller in
  front of the panes. **Low.** Her door at the left, the page at the right; no room for the two machines.
- **Ember.** A brass skull cast into the iron firebox door, with a hinged jaw and the fire behind her eyes and teeth.
  **Text window.** Under her: dark slate in a black iron frame.
- **What moves.** Idle: the country streams past (far mountains hardly, villages slowly, poles and sagging wires
  fast, the bank fastest), the cab rocks and takes a knock at each rail joint, the lantern and the cord swing
  against it, seven needles tremble at their marks, the water stands in the glasses with bubbles rising, the
  handwheels turn a little now and then, the governor spins with its two wheels in mesh (16 and 30 teeth), the
  engine runs: crank, connecting rod, crosshead between its guides, piston rod, flywheel. Listening: she slows to
  a crawl, the lamp goes down, the cab is cold and moonlit and her eyes blaze. Thinking: she gathers speed, the
  governor's balls fly out and lift the sleeve and its lever, the needles climb, the fire takes over from the lamp,
  steam goes by the panes. Speaking: her jaw and the fire in her mouth follow the syllables, sparks blow out
  between her teeth. Error: she stands, the governor hangs, the needles fall back, the red lantern lights the cab.
- **Light.** The cab lamp overhead, the fire in the door, the moon through the left panes, the red lantern.
- **Type.** Oswald for labels and figures, Barlow to read.
- **Rests on.** It is often used with busy hands, so everything is large and low. *Guess*: a train cab.
- **Made of.** Two generated pictures: the door with her skull (with a "fire roaring" edit and a depth edit) and
  the cab. `scripts/stage/bake_train.py` traces her jaw, takes the painted needles off the gauge faces and makes
  the mask of the panes. The cab's picture is drawn once (`cab`); a handwheel, a gauge glass, a needle and each
  wall's panes are small pieces over it (`hand`, `glass`, `needle`, `night`), each in its own box, so no pixel
  pays for what it does not show. The governor, the engine, the lantern and the cord are drawn by `gear` and `bar`
  (the Clock Tower's two programs, with a ball and a red self-glow added). The night is all arithmetic.
- **Its own sums.** `heroRect` and `--hero-fit` (.965, .94 on a phone upright); `stageOf()` maps the cab picture
  to the screen from her box (`SCALE`, `DOOR`, `WALL`) and gives `PP` (a point of the picture), `PPL` and `PPR` (a
  point that belongs to a wall); `placing()` picks the size and place of the two machines from the room beside
  her door.

### 6. The Clock Tower (built) `clock`
- **The place.** Behind the glass dial of a great tower clock, inside the movement. Gears are the whole show.
- **Wide.** The dial fills the back of the room between the side columns and tells the real time, read from
  behind: the numerals are mirrored and the hands are soft shadows thrown on the glass from outside. Ember is at
  its hub. The great wheel (100 teeth) turns around her head; four idlers carry its motion out between the hours
  to a train of wheels on an iron upright at each side. Bell, hammer and fly stand at the top of the right
  upright. A big wheel (64 teeth) stands in the foreground behind the desk at the left, driven by the last wheel
  of the left train. The three readings hang on a post at the left; at the right the time, a setting dial with
  the real time the right way round, and under it the pendulum. More trains turn far back in the dark at both
  sides.
- **Square.** The four readings in a row across the top, the dial and both trains under them, the window full
  width. For the drawer she steps to the left.
- **Tall.** Her skull and the ring of numerals fill the top; the great wheel and the four idlers show around her.
  **Low.** Her skull and the dial at the left, the page at the right.
- **Ember.** Center: a brass skull, with the escape wheel and its anchor in a round window in her forehead.
  **Text window.** Under her, wide: dark glass in a japanned iron frame.
- **What moves.** Idle: every wheel turns at its true ratio (tooth counts are in `scene.mjs`; a wheel's speed is
  its driver's speed times the ratio of their teeth), the whole movement advances a little on every tick, the
  escape wheel lets one tooth go a second and recoils, the anchor rocks, the pendulum swings, the fly turns, the
  hands are right. Listening: the clock holds its breath (pendulum and train stop where they are) and the dial
  comes up to white. Thinking: the dial sinks to amber and the trains run fast, the fly whirling. Speaking: her
  jaw and the fire in her mouth follow the syllables, the hammer lifts between them and falls on the bell, the
  dial pulses. Error: everything stops, the pendulum hangs, the dial goes dark and cold and a red light comes up
  from the floor.
- **Light.** The dial behind (its colour is the state), a keeper's lamp low in the middle of the room, her eyes.
  Brass, bronze, oiled steel and black iron, worn at the edges; nothing glows that is not a lamp.
- **Type.** Marcellus SC for labels, Playfair Display figures on the counter wheels, Source Serif 4 to read.
- **Rests on.** "Corner clock faces" in the build he liked; his wish to see gears move inside the picture;
  owner likes history. *Guess*: clockwork.
- **Made of.** Two generated pictures: her skull (with a "lit" edit and a depth edit) and the dial's glass in its
  iron frame. Everything that turns is drawn by the scene's own two programs, `gear` (a wheel from its tooth
  count, also pinion, escape wheel, fly, bell and bob) and `bar` (rods, levers, the uprights with their bolts
  and bosses), so the light stays put while a part turns. `scripts/stage/bake_clock.py` casts the numerals into
  the wide band of glass (and takes the glazing bars out of that band), and makes the brick and grime tiles.
- **Its own sums.** `heroRect` and `--hero-fit` (.97, .90 on a phone upright); the side columns' width
  (`--col`) is repeated in `stageOf()` to hang the pendulum and the far trains; the right post's height in
  `93-place-clock.jsx` ends it behind the setting dial so nothing stands in front of the pendulum's bob.
  For a picture with a fixed time: `EMBER_CLOCK=10:09:30` in the environment of `frame.mjs`.

### 7. The Map Room (built) `maps`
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
  The frames on the wall are not drawn by the stage: two blank generated plates, cut to stretch as nine pieces by
  `scripts/stage/bake_wall.py`, with the lamp beside them laid over in CSS (`90-css.jsx`, `65-wall.jsx`).
  They hang on the painted wall, not on the page's glass: the scene's `wall(f)` says how far that wall moves, how
  bright the room is and what stands in front of it (the cabinet, the globe), and the engine gives the same move, the
  same light and the same edges to every element marked `data-stage-wall`. A word or a picture is never covered.
  While pieces hang there the painted barometer, sextant and small chart give way to plain panelling
  (`wall-bare.webp`, `scripts/stage/bake_bare.py`).

### 8. The Deep (built) `deep`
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

### 9. The Cipher Desk (built) `cipher`
- **The place.** A code room at night: two banks of glass-fronted cabinets full of code wheels, flywheels and
  leather belts at the sides, one lamp over the middle. Under the lamp a great brass cipher and typing machine.
- **Ember.** She is the crown of the machine: a brass skull as wide as the machine itself, lamp eyes, two tape
  reels at her temples, eight rotor wheels in two banks at her cheeks, and under her jaw the lamp board (two rows
  of twelve), which is her face's lower half. Her jaw is the machine's own.
- **Text window.** The paper. It rises out of the machine's carriage right under her, cream, dark ink, very
  readable; what he asked is in red ink with a rule at its left, her answers in black. The box he types in is the
  bottom line of the same sheet, in red, with a rule under it. All text that has arrived is on the page at once;
  nothing waits for an animation.
- **Typing is the pleasure.** Each key he presses throws a type bar from the basket up to the platen, steps the
  carriage and its pointer along the ivory scale, turns a ribbon spool, lights the lamp of that letter on her
  board and steps a rotor wheel (every sixth notch carries to the next). Sending returns the carriage: the lever
  swings, the platen knobs turn, the rotors take a turn each.
- **Wide.** Crown in the middle over the paper; three compact plates down the left (next, needs you, one small
  step), the time and two dials on the right; the ten keys are round typewriter keys in one row under the paper.
- **Square (his window).** The crown as large as the height allows; four plates sit on the machine's body (two
  each side of her jaw); the paper full width under her; the keys in one row.
- **Tall.** The crown fills the top (her skull the width of the phone), the paper under it with a slim platen,
  five keys as pills.
- **What works at rest.** Two tape reels turn and feed punched tape over four rollers; eight rotor wheels tick on
  like a counter; thirty code drums turn in the cabinets, each row at its own speed; two flywheels; two belts with
  their lacing running; a wandering lamp on the board; dust in the lamp's light.
- **Her states are the whole room's.** Listening: everything in the room stops, the lamp over the desk dims, her
  eye lamps go to full and the board shows a level meter of his voice. Thinking: the wheels and belts run at more
  than four times their pace, light comes up inside the cabinets row by row, a comet of lamps chases round the
  board, the rotors spin. Speaking: her jaw moves with the syllables, lamps flash in patterns, type bars fly, the
  lamp over the desk lifts with her voice. Error: the room stops dead, the lamp gutters, one red lamp burns on the
  board, the light on her turns red.
- **Light.** One lamp over the desk, warm; the lamp board and her eyes; cool spill from the cabinets' glass.
- **Type.** Courier Prime on the paper, Oswald for labels and numerals.
- **Rests on.** His words: "I need a text window to type in"; owner likes technology and history. *Guess*: that a
  machine he types on, which answers on the same paper, is the right frame for that sentence.
- **Made of.** Two generated pictures (the crown on a clear background with its "lamps on" edit and a depth edit;
  the room), baked by `scripts/stage/bake_cipher.py`: jaw and bite traced by hand, the middle of the room cut out
  behind her. Three programs of the place's own: `hero` (the crown: reels and rollers turn inside their rims with
  the slow light kept in place, rotor teeth scroll round a cylinder, each lamp is relit from the "on" picture by
  its own level, the jaw is a second pass over a procedural throat), `room` (drums, flywheels, belt lacing) and
  `desk` (the strip between her and the paper: basket, type bars in flight, ribbon spools, platen, scale and
  pointer, return lever; all drawn, not painted, so they can move). The paper is the furniture's own paper fill.
  A capture-phase listener on the text box sends each key to the stage as the signal `key`; the engine passes
  signals to a place that asks for them (`scene.signal`).

### 10. The Footlights (built) `footlights`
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

### 11. The Silo `silo`

Launch control, sixty feet down, some time in the Cold War. In place of Ember two officers answer (the crew:
`35-crew.jsx`), each on his own camera. Rests on the owner's ask for a look to show people: dark, a little
cryptic, a missile silo with two officers whose faces are seen, green screens, toggle switches, red launch keys, a
status board blinking 3, and a real 8-inch disk slid into a drive by a hand; "real estate is key".

- **Composition.** The capsule is a photograph seen down its middle, the blast door dead centre under a turning
  red lamp, racks of lamps down both walls (each lamp is worked by itself from a map, `lamps.webp`). In front of
  it stands the scope unit, a second photograph; its round tube is the talk control and the scene draws what it
  shows. The readings hang as a rail along the top, either side of the door. A monitor hangs under each end of
  the rail. Along the foot: the status board and ten keys, the terminal (the text window), and the drive bay in
  the right corner.
- **The tube says what the wire is doing.** At rest a sweep with a few returns; listening, a trace that moves on
  "heard" events, never on a sound level; thinking, five-letter groups typed out in a dot font; speaking, a carrier
  ring with the words being said in its dark middle (HTML, `.silo-phrase`); no copy, snow. The state word sits on
  the dark foot of the glass.
- **Two men, two monitors.** Each is a button with a name ("Talk to the commander"). A tap gives that man the
  floor (`e2CrewCall`) and does what the scope does. The one with the floor comes forward: on a computer his
  monitor grows to about twice its size, down and inward over the machine, never over the tube, the readings, the
  terminal, the keys, the board or a drawer; with a drawer open (it covers the right-hand monitor) he is shown on
  the left one; on a phone there is one small monitor, the man with the floor. Where nothing may move the window
  only lights up. Their pictures are six silent film loops (work, look, talk for each man: `loops_silo.sh`),
  fetched whole after the scene is up and never during a turn, kept as blobs, with a still behind each. A film
  is in the page only where it is seen: not under a drawer, not while a room covers the page, not where motion
  is reduced. **Lips are not matched to words and nothing claims they are**: it is a small monitor with scan lines.
- **The disk.** When a turn goes to work the page tells the scene (`signal("disk", label)`): a lookup at once,
  any other turn after 700 ms of thinking, never twice within four seconds. A hand in a blue sleeve brings an
  8-inch disk in from the corner, pushes it home, thumbs the bar and leaves (1.8 s); the lamp in the bar lights
  and flickers while the thinking lasts; when the answer is whole (`signal("done")`) the disk comes out an inch,
  and is taken away later or pushed back in if the same kind of errand comes again. The label on the disk says
  what the errand is (mail, schedule, calls, weather, files, web, today, misc), in marker. The disk is moved in
  its own plane by a homography baked from the drive's photograph; the slot clips it. The hand never delays an
  answer. With reduced motion the disk is simply in.
- **Its own stylesheet.** The page has a ceiling on its weight (1190 KB) that was all but reached before this
  place. So only the colour tokens and the still's position are in the page (`93-place-silo.jsx`); everything
  else is `assets/ember/stage/places/silo/place.css`, asked for when the place is on, shipped by
  `scripts/stage-pages.mjs` and counted in the place's budget with the films. The furniture stays out of sight
  until it is in (300 ms at most).
- **Honest to the period, and to nobody in particular.** Invented faces, no unit patches, seals, code words or
  procedure; no brand lettering. Small jokes for people who look: "DO NOT DISTURB" in marker on the eight-ton
  door, "Days since last end of the world: 0" on the status board, "IT STILL WORKS" on label tape over the drive.
- **Made by** `scripts/stage/bake_silo.py` (pictures) and `scripts/stage/loops_silo.sh` (films). Pieces only this
  place has: `E2SiloParts`. The scene answers `drive()` so the browser check can see where the disk is.
- **The drive bay** stands a fifth of the console's height above it in a wide window (`--up` in the stylesheet), so
  the disk going in is seen; it steps down while a drawer hangs over it. A work lamp over it comes up for the hand.
- **Never lay a playing `<video>` over the stage.** It took Chrome on Brady's MacBook Pro from 120 frames a second to
  about 20, with the films hidden straight back to 120. `E2SiloFilm` plays them unseen and copies each frame to a small
  canvas.
- **Not checked by a machine:** the films. The check's browser cannot play H.264, so its pictures show the stills.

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
                clip.mjs + render.py --seq (a moving picture without a browser),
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
| `data-stage-tilt="deg"` | any | stands at an angle, turned about its own near edge |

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
  stateLook: { listening: [0.74, 0.92, 0.18, 1, 1, 1] },   // optional: what a state does to the whole picture, or false
  skins: { window: {...}, reading: {...}, key: {...}, ... },
  shaders: (GLSL) => ({ name: { vs, fs } }),     // programs of its own, built from the engine's GLSL pieces
  lights(f) { return [{ x, y, z, reach, color, power }]; },   // up to four
  build(f) { ... },        // far to near, behind the furniture
  front(f) { ... },        // in front of the furniture (optional)
  setup(core) { core.emitter({...}); },          // particles
  update(core, dt) { ... }, // optional
  arrange(parts, boxes, view) { ... },           // optional: change how the page's pieces stand before they are drawn
  stillLayout(w, h) { return { view, boxes, parts }; }   // optional: a layout for still.webp, when the room needs one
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
- `f.part(id)` one piece of the page as measured, with where its motion is now (`x`, `y`, `w`, `h`, `skin`, `tilt`,
  `value`, `lamp`, `lit`, `press`, `hover`, `open`, `show`; `lamp` is eased and swings a little past its ends, `lit`
  is the level as the page set it), `f.partIds()` all of them in page order, `f.partMatrix(id)` the
  matrix the piece stands in. With these a scene draws on the page's own pieces (The Engine Room's tubes and levers
  on the keys) or builds the room around them (its side walls follow the reading columns).
- `f.push({ prog, target: "scene", mesh, blend, tex, u, depth, layer })` any draw. `mesh` is `"quad"`, `{ grid: [nx,
  ny] }` or `{ dyn: Float32Array, attrs, count }`: 14 numbers a corner (`aA` 4, `aB` 4, `aC` 4, `aD` 2), the shape
  the particles use, so one draw can carry many pieces. `layer: "plate" | "hero"` says which still a draw belongs to
  when its program's name does not (`frame.mjs --only`).

`arrange(parts, boxes, view)` runs each time the page is measured, before the pieces are stored. It may set `tilt`
(degrees) and `tiltAt` (the page x of the upright line the piece turns about) on any piece: pieces that share a
`tiltAt` stand in one plane, and the engine moves their HTML with the same matrix. A scene that stands a picture
in that plane itself uses the same sum (see `wallPlane` in the Engine Room's scene).
- `f.ch` her channels, each 0 to 1 and each with mass: `heat`, `eye`, `work`, `lean`, `alarm`, `voice`, `hear`,
  `kick`, `breath`, `jaw`, `mouth`.

Her states are `idle`, `open`, `listening`, `thinking`, `speaking`, `error`. Each sets targets for the channels
(`MOODS` in core.mjs). The page also sends what is happening: `phrase` (the words she is speaking: the jaw and the
voice channel follow their syllables), `heard`, `delta` (text arriving), `sent`. Nothing measures sound.

A state must be nameable from across the room, so each one also changes the whole picture a little even in a place
that only changes Ember herself: listening hushes the room (darker, more vignette), thinking is brighter and a
little cooler, speaking brighter and warmer, error dark and grey with a little red (`LOOKS` in core.mjs: exposure,
saturation, added vignette, gain for red, green, blue). A place gives its own numbers for any state in
`stateLook`, or sets `stateLook: false` when it lights its states itself, as The Engine Room does.

A skin: `{ metal: "brass"|"iron"|"copper"|"wood"|"steel", rough, wear, patina, tint, radius, frame, bevel, bead,
rivet: { pitch, r, inset, kind }, gusset: { len, bolt }, fill: { kind: "none"|"glass"|"frost"|"paper"|"wood"|
"plate"|"enamel"|"dial", color, opacity, sheen, scale, extra, clock }, shadow: { x, y, blur, a }, lamp: { x, y, r,
rh, color }, press }`. `radius: 999` makes a round piece. `fill.scale` above 40 on a plate is the distance between
seams. A lamp is `r` px, or `rh` of the piece's height where that is more, so it grows with a taller key. The page
sets how bright it is (`data-stage-lamp`, 0 to 1).

Brass is old brass everywhere: a muted yellow-brown that wanders toward olive and copper, grime in the corners,
bare metal only on worn edges, a broad shine. A coloured lamp tints it less than it tints the air, so a frame next
to a fire is still brass and not an orange outline. A skin may also be made of the place's own metal: `mat` names a
repeating texture of the scene, `matScale` the px of one repeat (360), `matGain` its brightness (1.5), `matMix` how
much of the metal's colour it replaces (1). On a `plate` fill, `extra: 1` asks for a clean face (dirt only along the
rim) instead of a recessed, grimy one.

### Rules the engine keeps

- First paint is CSS only: `still.webp` (the far wall) and `still-hero.webp` (Ember), placed by the same layout.
  The engine fades in over them when it has drawn. Without WebGL2 the still stays and plain CSS frames stand in
  for the furniture; every control still works.
- Reduced motion: the scene is drawn, but only when something changes, with no drift, no particles in flight and no
  second hand.
- Drawing stops while the tab is hidden.
- `data-turn` is the stage's word for a voice turn: `busy` while she thinks or speaks, `open` while she listens or
  waits, absent otherwise. While it is there the stage draws at most 30 frames a second, and while it is `busy` it
  never starts loading or compiling. (`data-talking` is about layout only: it stays while the voice panel is open, so
  a look picked after a conversation must not wait for it.) Otherwise 60 while something moves under the hand and 30 at rest. `stage.stats()`
  gives `ms` (the page's own work for a frame, averaged) and `peak`; the browser check reads them in a voice turn
  on the real clock. (Its other pages run on a fake clock, which also fakes animation frames, so nothing about
  speed may be measured there.)
- A machine that cannot keep up gets fewer pixels and fewer particles, never a slower voice. A steady 30 frames a
  second, what a phone in Low Power Mode gives, counts as keeping up, and after a good stretch the full picture is
  tried again.
- Looks can be flipped quickly: the page belongs to the last one asked for (`root.__stageOwner`), and an older one
  that finishes late takes itself away without touching it. A graphics context that was lost shows the still until
  every picture is back. A load that failed on weak signal is tried again, on a fresh canvas.
  `.devtest/stage-engine.test.mjs` holds all of this, and `.devtest/page-shell.test.mjs` the window's shape, the
  on-screen keyboard and the offline copy.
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
3. **Scene**: copy `places/icehouse/scene.mjs`. Write `heroRect(box, shape, view)` (how her picture sits in the
   free space for each shape; `view` is the page's size and may be missing: the stills and the tools call it
   without one), `face`, the skins, the lights and `build()`.
4. **See it without a browser**: `node scripts/stage/frame.mjs --place <id> --size 1440x900 --phase speaking --out
   /tmp/f.json` then `python3 scripts/stage/render.py /tmp/f.json out.png`. `--layout file.json` takes a layout the
   browser check measured (`layout-<place>-<size>.json` beside its pictures), so the furniture is exactly where
   the page puts it. `node scripts/stage/check-shaders.mjs <id>` compiles every program. (render.py needs
   moderngl and a Mesa EGL; check-shaders needs glslangValidator.)
   A moving picture: `node scripts/stage/clip.mjs --place <id> --size 1440x900 --layout file.json --fps 24 --script
   idle:3,thinking:2.5,speaking:2.5 --out dir` writes one frame file for each picture, the place stepping through
   the script on its own clock; `python3 scripts/stage/render.py --seq dir out-dir` draws them; ffmpeg makes the
   film (`-c:v libx264 -pix_fmt yuv420p`). About a second a picture on the software renderer.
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
   contrast on the picture, and saves pictures. Look at them at full size. The check notes how fast each place
   draws there ("speed here"), and stops itself after 37 minutes (`EMBER_CHECK_MINUTES`) so that a slow or stuck run
   still keeps its log and pictures: a job that GitHub cuts off at its own limit keeps nothing. While a place is
   being built, `.devtest/only-places.txt` and `.devtest/only-sizes.txt` (comma separated) keep a run short.
