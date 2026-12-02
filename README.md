# Euclid's Elements, Book I: build it yourself

Live site: https://fenw1ck.github.io/euclid/ · The game: https://fenw1ck.github.io/euclid/game.html

## Overview

### Goals

- **Learn geometry by building it.** Each of the 48 propositions in Book I of Euclid's *Elements* is an interactive figure. The learner makes the construction with their own hands (drag, swing, sweep, pull, slide, turn) and then watches the proof play out.
- **Minimal wordage.** Intuition comes first. The figure carries the idea; words are kept short. The interactive part needs no maths and no English. Euclid's own proof is folded away under each figure for readers who want it.
- **Faithful to Euclid.** Every figure starts from the proposition's "Let…" sentence and ends matching the diagram in Fitzpatrick's translation (`Elements_Text_Fitzpatrick.pdf`).
- **The game.** *Elemental Geometry* turns the book into a house to explore: each proof is a lock on a door, and solving it opens the rooms beyond. It runs on phones as well as computers.

### Rules

1. **This file is the plan.** It has three parts: Overview (goals and rules), Road Map (a checklist of the work still to do, in order) and Completed (work that is done).
2. **When work is finished, it moves.** A finished Road Map item is ticked and moved to Completed, with the date. Work that was never on the Road Map is still added to Completed when it is done.
3. **Claude says what comes next.** At the end of every piece of work, Claude tells the user in the chat what the next chunk of the Road Map is: the next unticked items from the top, about one session's worth.
4. **The learner only makes moves that advance the proof.** The figure flashes what to touch next, with an arrow showing which way to drag. A click is not the learner's work; drags, swings, sweeps and slides are.
5. **Prompts follow the prompt rules** (NOTES.md, "Prompts"): one move, verb first, at most 14 words, pointing at what glows. Run `python3 tools/check-prompts.py` after changing any words or moves.
6. **Colour only marks equal things**, in one colour-blind-safe order (`PAL`). Anything shaded but not equal is grey.
7. **Change the build stamp whenever any `.js` file changes** (`BUILD` in `game/base.js`, the `?v=` on every script tag in `game.html` and `index.html`, and `V` in `sw.js`; a new game file also goes in `sw.js`'s list), so phones never mix old cached files with new ones.
8. **Keep phones fast.** Test on a phone-sized screen. A phone that struggles gets Simple mode (no glow), by itself if need be; every proof must still be playable without glow.
9. **Memory follows the place you are in** (`game/draw.js`):
   - Only what is on screen is built.
   - The places next to where you are are made ready while the phone is idle; everything else is let go.
   - A lock counts as a place. Next to a room are the rooms you can walk into now and the locks of its amber doors (plate drawn ahead, proof engine loaded). A covered door, whose lock is not yet available, uses no memory, nor does the room behind it.
   - While a lock is open, the only places kept are the lock and the room beyond it: finishing a lock takes you through into that room.
10. **Art in `core.js`, `tools.js`, `vines.js`, `garden.js`, `furniture.js`, `floors.js`, `bedroom.js`, `plants.js`, `items.js`, `engine.js` is copied from Art-Assets** (github.com/fenw1ck/Art-Assets). Change it there and copy it back.
11. **The details live in the notes.** `NOTES.md` is how the proof engine and the figures are built; `GAME_DESIGN.md` is how the game is built. Read the matching one before changing either.

### Files

| File | What it is |
|---|---|
| `index.html` | The Home site: the 48 proofs and the relationship map |
| `figure.js`, `figure.css` | The proof engine, shared by the site and the game's lock plates |
| `proofs.js` | Every proof's data: figure, steps, words, short versions |
| `thumbs.js` | Finished figures for the Home page (made by `tools/make-thumbs.py`) |
| `game.html`, `game/*.js` | The game, split into ten files that load in order |
| `world.js` | The fixed plan of the house (made by `tools/make-world.py`) |
| `win-messages.csv`, `tools-index.csv` | Step counts and tools per proof (made by `tools/make-win-messages.py`) |
| `prompts.csv` | Every prompt, where it appears and any rule it breaks (made by `tools/check-prompts.py`) |

## Road Map

### Mobile (top priority)
- [ ] If it is still slow, with no Mac: report the speed meter numbers; or inspect the iPhone's Safari from Windows or Linux (ios-webkit-debug-proxy, or the paid inspect.dev) and record a timeline while dragging on a lock.

- [ ] On the iPhone: install the game (Settings → Site says how), open it from the Home Screen, try it with the phone on its side, and once with Airplane Mode on.

### Proof engine
- [ ] Check all 48 finished figures against Fitzpatrick, and check the relationship map.
- [ ] Make `tools/make-thumbs.py` repeatable: a proof's delayed redraws can land before or after the snapshot (seen on 1.28 and 1.29).

### Game
- [ ] Test every lock on a real iPhone and a real Android phone after the December performance work.
- [ ] If the lock plates are still slow on real phones, draw the proof figure into the game's canvas instead of an SVG layer over it.
- [ ] Load the game in stages (title and doors first, the rest while the opening plays).
- [ ] Decide on the old top-down garden walk (`enterGreen` in `game/rooms.js`, unreachable since the glass doors lead straight to rooms): bring it back or delete it.

## Completed

### December 2026
- **1 Dec: 1.44, 76% → 91%; the sweep of watched comparison frames is done** (1.11, 1.16, 1.31, 1.44, 1.46, 1.48). In 1.44 you drag angle ABM onto GBE (vertical angles, a half turn), which shows ABM = D, instead of watching it; the frames that only repeated the construction are gone, and one closing frame shades the equal areas (the complements LB and BF, Prop 43, and triangle C). `core` keeps the construction alone for 1.45.
- **1 Dec: 1.16, 65% → 92%.** The five watched frames that only recapped what you had just done are gone: AE = EC, BE = EF, the vertical angles at E, and angle BAE = angle ECF now each take one colour the moment the move that shows them is done (`mark`), and the step notes say why. One closing frame remains, for the new part (BCG is bigger than ABC in the same way).
- **1 Dec: 1.46 by hand, 58% → 85%.** The four equal sides take one colour as DE and BE fall into place (was a frame). You drag angles BAD and ADE into a half-circle hollow (they fill it: two right angles, so ADE is right), then drag BAD onto the opposite angle DEB and ADE onto EBA (opposite angles are equal: all four are right). One closing frame shades the square. `core` keeps the construction alone for 1.47's three squares. A line that turns out already drawn now gets its `mark` too.
- **1 Dec: 1.48 by hand, 50% → 78%.** Joining D to C now colours AD and AB as equal (no frame needed), and you flip triangle BAC over AC onto DAC yourself: it fits, BC landing on DC and the angle at A on the right angle (was two watched frames). Two closing frames show why it fits (the squares, Prop 47, so DC = BC). A move's `mark` now joins an existing colour group that shares a line, so equal lines keep one colour.
- **1 Dec: 1.23 and 1.31 by hand.** 1.23 (62% → 69%): copying DE to F is now a carry you drag, like copying CE to A, instead of a tap on Prop 2 (a `use` with `{mid:1}` plays the compressed version even when it was already seen). 1.31 (57% → 71%): instead of watching the two alternate angles light up, you drag angle ADC onto angle DAE; it turns half round and fits exactly (a `gemin`), and one closing frame says EF is parallel to BC.
- **1 Dec: corrections built from a template are checked.** `tools/check-prompts.py` now checks the 8 correction templates in figure.js (``say(`…${…}`)``) like the other lines, and in all 48 propositions works out every point each template would name: it found 3 that could name a point with no letter on the figure ("Drop the line from H…" in 1.12, 1.16, 1.42, 1.44, 1.45; "Drag the triangle so N lands on…" in 1.44, 1.45; "now it swings round E" in 1.3, 1.6). Those now say a plain line instead when a point has no letter ("Drop the line straight down, through the line and past it."). A new template the script doesn't know stops it, so none goes unchecked. 255 prompts, 0 break a rule.
- **1 Dec: Settings → Offline.** Shows how much of the game is on the device ("Ready to play offline: the whole game (1.4 MB) is on this device", or "27 of 37 files…") and a **Download for offline play** button that fetches every file now, with progress, and asks the browser to keep it. An installed iPhone app keeps its own copy, apart from Safari's, so press it once inside the app. The offline copy now downloads file by file, so one failed file no longer throws the whole copy away. Settings → Site's link now reads **‹ Home: the list of proofs**.
- **1 Dec: 1.11 by hand, 43% → 75%.** New goal: "Draw a perpendicular on any line at a given point." Choose D; sweep D round C to E (CD and CE turn one colour); swing DE up into the equilateral triangle DEF; sweep D round F through E (FD and FE, radii of one circle, turn one colour); join F to C (angles DCF and FCE turn one colour: three equal sides, equal triangles); drag the two angles at C into a half-circle hollow with a bold perpendicular: "Two equal angles on a straight line are perpendicular." 6 moves by you, 2 by the engine (choosing D, one closing frame). Proofs that use 1.11 (13, 14, 46, 47, 48) still replay the short construction (`core`).
- **1 Dec: install as an app.** The game can be added to the Home Screen (Settings → Site says how; Android gets an Install button). Installed, it opens full screen with no Safari bars, so Safari's edge swipe can't leave the game, and it has its own icon (a bronze plate with Proposition 1). An offline copy of the game and the site (`sw.js`, `app.webmanifest`, `icons/`) means it works with no connection. When online it still fetches the newest build first (falling back to the copy after 3 s), so updates show at once.
- **1 Dec: a landscape layout for phones.** With the phone on its side, the buttons stand in a column on the left; the lock timer, speed meter and the plate's instructions move into the free space on the right, so nothing covers the plate, which keeps the full height. The proof on a phone's plate is drawn wider in both orientations. Buttons keep clear of the notch and rounded corners in an installed app. The computer-only hint "Press L (or hold the right mouse button)" no longer shows on a touch screen.
- **1 Dec: Battery saver keeps the music.** Each song's echo is now built into the song when it is rendered, so the live echo (the costliest sound node) is no longer used for music at all. Battery saver now leaves the music on: it switches the live echo off for sound effects, plays songs only from their rendering, and still redraws still scenes a third as often.
- **1 Dec: no accidental phone gestures.** No long-press menu or picked-up text anywhere in the game or on the site's figures; no double-tap zoom on the site's buttons; no grey flash on a tap; no pull-to-refresh or bounce. A touch that starts at the very edge of the screen on the playing area or the plate is kept by the game (Android's browser and some others start "back" there). iPhone Safari's own edge swipe is the phone's, not the page's: see the Road Map.
- **1 Dec: the screen stays awake in a lock** (Screen Wake Lock: iPhone with iOS 16.4 or later, Android Chrome), and is let go as soon as you leave the lock or switch app. **A short buzz** on Android when a step of a lock clicks into place, and a double buzz when it opens (iPhones do not let web pages vibrate).
- **1 Dec: Battery saver** (Settings → Speed): music off (nothing is played or rendered; since changed, see above), and scenes that are standing still are redrawn a third as often (front doors: 18 → 6.5 redraws a second). Turning it off brings the music back if it was playing.
- **1 Dec: one Settings.** ⚙ opens the same Settings everywhere (title, front doors, rooms, map, inside a lock), in four parts: **Sound** (music on or off, song, volume), **Controls** (Scholar or Dungeon Crawler; look by moving the phone and the touch help on a phone, the keys and mouse on a computer), **Speed** (Simple mode, Sharpness, speed meter) and **Site** (back to Elemental Geometry). The small ⚙ panel and the Bag's Settings tab are gone; the Bag keeps Inventory, Map and Solved Puzzles.
- **1 Dec: the plate's own layer is deleted.** On the iPhone, practising lock 1 gave 31 fps / slowest 49 ms / touch 33 ms without it and 31 / 37 / 35 with it (50 ms once the triangle formed): no clear gain, and it was slower in Chrome and WebKit, so it and Practise lock 1 are removed.
- **1 Dec: bigger touch targets.** On a touch screen a point, line or piece can be grabbed from at least about 24 screen pixels away on the site and on the plates (30 on the front-door locks), Apple's 44-point target, however small the figure is drawn; the snap distances at the end of a drag grow the same way, so a drag that ends near its target clicks into place. A mouse is unchanged. Tested: a touch 21 px from a point used to miss, now grabs it.
- **1 Dec: bigger proofs on a phone held upright, and pinch to zoom.** The plate already filled the width; the proof on it is now drawn a third wider (its letters with it) and the lettering round the rim is 15% larger. Two fingers on a figure (site or plate) zoom about the point between them; a move under way when the second finger lands is dropped.
- **1 Dec: a speed test you can run on the phone.** Settings → Phone has **Practise lock 1** (opens lock 1 even when solved, turns the speed meter on, changes nothing in your game) and a switch for the plate's own layer, so no web address needs typing.
- **1 Dec: iPhone check of the room controls and the vines.** Tap, hold to walk, swipe to look and Look by moving the phone all feel right; the vines no longer lag.
- **1 Dec: Menu button gone; everything is a tab in the Bag.** The Bag opens Inventory, Map, Solved Puzzles and Settings as tabs. In Scholar mode (no inventory) the same button reads Map and opens the Map tab. ⚙ → Settings opens the Settings tab; M still opens the Map. Fixed on the way: changing a setting that redraws the Settings page (the way to play, Speed, Simple) threw the music bar away.
- **1 Dec: automatic quality, second step.** When frames are still slow with Simple mode switched on by itself, the picture steps down from 2 to 1.5, then 1 canvas pixel per screen point, 3 s of slow frames apart, with a note. Settings → Phone → Sharpness (Sharpest, Medium, Low) sets it by hand, and a hand choice is never changed again by the game.
- **1 Dec: a drag no longer rebuilds the figure.** On the site and the lock plates, the line pulled out of a point and the see-through triangle being laid on another are drawn on their own thin layer; a move only updates that piece. Real drags on all 48 propositions: the figure was rebuilt 5,898 times, now 1,812 (the drags that still rebuild are other kinds of move); every proof still finishes as before.
- **1 Dec: the front-door lock plate on its own canvas (trial, off).** Locks 1 and 4 and the cut-step locks can draw on a small canvas over the plate, so the big canvas is never touched during a drag. With the CPU slowed in Chrome and in Safari's engine (WebKitGTK), drags were 5–15% slower with it, so it is off unless the address ends `?layer=1`; the Road Map asks for an iPhone test.
- **1 Dec: vines without the lag.** Growing a vine picture takes one to several seconds on a phone, whatever its size, and it used to be grown again at every strike and at every size as you walked up (and for every cut or solved door). Now each door's vine is grown once, uncut, on a background thread (a green wash shows until it is ready); each strike rubs out just the leaves it takes off; after the last strike the vine is gone, and cut or solved doors show none. A strike sends at most 14 leaves flying (was about 99), drawn from pre-made leaf pictures. Ten strikes on a phone-speed test: worst frame 3.4 s → 0.4 s, pieces in the air 236 → 36.
- **1 Dec: the Intro button is gone** (the opening still plays when a new game starts).
- **1 Dec: ⚙ settings button.** Site, ☰ Menu, ⏱ Speed, ◇ Simple and ♪ Music now sit in a small panel under ⚙; the music bar opens from ♪ instead of always taking a row. The top row is ⚙, Back, Turn round, Lock and ?, one line on a 390-pixel phone in rooms and locks. Tapping outside the panel closes it; Settings → Music still borrows the music bar and gives it back.
- **1 Dec: ⏱ Speed and ◇ Simple in the top row of buttons**, lit when on, so a phone reaches them without the menu.
- **1 Dec: menus scroll with a finger.** Settings, Inventory and Solved Puzzles could not be scrolled on a phone: every picture on the page (the Solved Puzzles tiles too) and the wardrobe hollows refused touch gestures. Now a swipe scrolls; in the bag, holding an item for a moment picks it up (it lifts), and a quick swipe over it scrolls.
- **1 Dec: hold to walk on a phone.** Hold a finger still for a moment and you walk forward; where it rests steers (right of the middle turns right, left turns left, the middle goes straight), and sliding it steers. A tap still walks to the spot or opens; a swipe still looks.
- **1 Dec: look by moving the phone** (Settings → Phone, off at first): turning round with the phone turns the view, tilting its top looks up and down. Off by default as in most mobile games, because moving the screen can make some players feel unwell; on an iPhone, Safari asks once for permission after a tap.
- **1 Dec: finishing a lock takes you through it** into the room beyond (the front doors swing open first). Replaying a solved lock still brings you back. The memory rule follows: while a lock is open, only the lock and the room beyond are kept.
- **1 Dec: memory rules** (README rule 9, `game/draw.js`). Rooms behind covered doors are no longer kept or made ready; the lock of each amber door is made ready instead (its plate drawn ahead, the proof engine loaded), so tapping it opens quickly. While a lock is open only the lock, the room beyond and the room you came from are kept; the lock's full-screen wood and plate are let go when you leave it, and the front doors' wall when you leave the doors.
- **1 Dec: swipe to look around on a phone.** In a room, a swipe turns the view (all the way round, a wall at a time) and tilts it; a tap still walks or opens. A one-time note says so.
- **1 Dec: Simple mode (no glow)** in Settings → Phone: no glow, gold shine, finger trail or fireworks, and the hints stand still. Switched on by itself, once, if the phone is clearly struggling (most frames slower than 1/20 s for three seconds); not on an ordinary phone. Every proof stays playable.
- **1 Dec: Settings on a phone** open with the Phone section (Simple mode, speed meter, how to look around); the keyboard and mouse sections are left out on a touch screen.
- **1 Dec: the rules for prompts** (NOTES.md, "Prompts"): one move, verb first; say where it ends; point at what glows; at most 14 words for a phone; plain words; corrections say what to do. `tools/check-prompts.py` checks all 248 prompts over every proof and writes `prompts.csv`; the 12 that broke a rule were fixed (mostly a 21-word "swing round its circle" line), and it caught 1.45 showing an engine name ("_9").
- **1 Dec: compressed versions of Props 42 and 44.** 42: halve the base, copy the angle, carry two lines across. 44: as in full, with each parallel carried across. 44 and 45 replay them instead of a tap, with the same finished figures (checked point by point, also with Slower). 1.44 hands-on 59% → 76%, 1.45 18% → 70%, the book 74% → 76%.
- **1 Dec: iPhone lag, second round.** Measured with Safari's engine (WebKitGTK) slowed down, where a 0.6 s drag on a proof plate took 5.4 s to answer. Pulsing rings, blinking lines and arrows moved to their own pre-made layers that the graphics chip animates, so the figure is no longer repainted 60 times a second just to make the hints glow; hints pause while a finger is down; the figure is only rebuilt when it changes; the plate's place on screen is measured once per touch. Front-door locks repaint only the plate and draw the gold shine and finger trail in 6 strokes instead of up to 720; still locks redraw 30 times a second. Songs are rendered a bar at a time when the phone is idle (no more freeze at each change of song), and nothing is played or rendered while the music is off. The lock timer is a page element under the buttons (it used to cover them). The canvas is sized to the visible window, which fixes the squashed plate on iPhone. New: the speed meter (Settings → Phone, or `game.html?perf=1`).
- **1 Dec: the proof engine is shared (no more iframe).** `figure.js` and `figure.css` hold the engine; the site and the game both use it. Lock plates and the Solved Puzzles tab draw the figure straight onto the plate instead of loading a second copy of the site.
- **1 Dec: redraw only when needed.** Rooms, doors, the map and the title redraw every frame only while something moves; when still, 15–30 times a second (was up to 60).
- **1 Dec: `game.html` split into ten files** in `game/` (base, audio, draw, intro, locks, halls, map, rooms, systems, ui), cached separately.
- **1 Dec: this README** (Overview, Road Map, Completed).
- **1 Dec: mobile lock lag fixed** (PR #60). The static plate is drawn once, the proof redraws at most once a frame, the HUD only writes what changed. Only the current and neighbouring rooms stay in memory (160 MB → 4 MB of pictures after 14 rooms). Dead code and three stale `.patch` files removed.

### November 2026
- **The game: the house.** One fixed building for every player (`world.js`), Scholar and Dungeon Crawler modes, a real 3D camera in rooms, looking all the way round, the house-plan map and minimap, the marker and the compass, the menu (Inventory, Map, Solved Puzzles, Settings, rebindable keys).
- **The game: rooms and things in them.** Corridors, libraries, bedrooms, kitchens and greenhouses with gardens; bookshelves, armchairs, floors; items, chests, the bag, the wardrobe, the statue shop, coins, potions, harvesting and cooking.
- **The game: danger.** The ax and the door vines, traps (pressure plates, the Euler path trap), ledges and jumping, creatures and combat, health, time of day, lock timers.
- **The game: locks.** Every proof is a lock. Locks 1 and 4 are cut in bronze on the front doors; all others show the Home site's proof on the plate. The opening scene, ten songs, sound effects, great minds on plaques, paintings and blueprints.
- **Art.** House style (back-lit silhouettes on `ENGINE.skeleton`), plants, vines, tools, furniture, floors and bedrooms from Art-Assets.
- **Proof engine: all 48 propositions are interactive** (Batches 1–11), with Solve, Step and Slower, zoom, Euclid's proof card, the relationship map with Joyce markers, citations, dark mode and touch.
- **Proof engine: the learner does the work.** Short and compressed versions of 1, 2, 3, 9, 10, 11, 23, 31 and 46; the pretend system; gem hollows; area tiles and the string; quick fixes (roadmap step 1); step counts and the tools index. Hands-on share across the book went from 39% to 74%.
- **Lettering and colour rules**: helper points unlabelled, I and J skipped, primes after Z, labels in the clearest spot; colour only marks equal things.
