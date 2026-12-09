# NOW: Euclid game

The quick read. Read this first; open the longer notes only for the part your work touches.

Updated: 8 Dec 2026

## Goal

Learn Book I of Euclid's *Elements* by building it: each of the 48 propositions is an interactive figure the learner constructs by hand, then watches the proof play out. The game, *Elemental Geometry*, turns the book into a house where each proof is a lock on a door. Both run on phones.

## Rules

- Every figure starts from the proposition's "Let…" and ends matching Fitzpatrick's diagram (`Elements_Text_Fitzpatrick.pdf`).
- The learner only makes moves that advance the proof, by hand (drag, swing, sweep, pull, slide, turn); a click is not the learner's work. A move must show how the result is made.
- Prompts: one move, verb first, at most 14 words, pointing at what glows. Run `python3 tools/check-prompts.py` after changing any words or moves.
- Colour only marks equal things, in the `PAL` order; anything shaded but not equal is grey.
- Change the build stamp whenever any `.js` file changes (`BUILD` in `game/base.js`, every `?v=`, `V` in `sw.js`).
- One scrollbar per screen; effects never delay a tap; sans-serif type (8 Dec 2026).
- Statue fragments must come before statues: run `python3 tools/check-frags.py` after changing heaps, statues or locks.
- Keep phones fast; every proof must play without glow (Simple mode).
- Scenes follow the 60-30-10 colour rule (Art-Assets style guide).
- Art files copied from Art-Assets (`core.js`, `plants.js`, `engine.js` and the rest) are changed there and copied back, never edited here.

## Next up (at most five)

The top of README.md's Road Map. When one is done, tick it and move it to Completed in README.md, then bring the next one up here.

1. Phone layout: thumbstick bottom-left, minimap top-left mirroring health top-right, right thumb Attack / Jump / Sprint / Use, the tray as the Inventory button (owner to see a sketch or go ahead).
2. Colour: 60-30-10 fixes for the rooms (owner to approve the suggestions in README, World).
3. Typography: sans-serif throughout; a title font with character, a plain body font.
4. Hold to confirm (drop, destroy, reveal the next step) in place of pop-ups.
5. Wall pictures: fixed aspect ratios and set sizes, never stretched.

## Where the rest lives

- `README.md`: the full rules (with reasons), the whole Road Map, and everything Completed.
- `NOTES.md`: how the proof engine and the figures are built; design, colour and prompt rules in full.
- `GAME_DESIGN.md`: how the game is built (house, locks, items, sound, phones).
