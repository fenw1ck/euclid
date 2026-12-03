# NOW: Euclid game

The quick read. Read this first; open the longer notes only for the part your work touches.

Updated: 2 Dec 2026

## Goal

Learn Book I of Euclid's *Elements* by building it: each of the 48 propositions is an interactive figure the learner constructs by hand, then watches the proof play out. The game, *Elemental Geometry*, turns the book into a house where each proof is a lock on a door. Both run on phones.

## Rules

- Every figure starts from the proposition's "Let…" and ends matching Fitzpatrick's diagram (`Elements_Text_Fitzpatrick.pdf`).
- The learner only makes moves that advance the proof, by hand (drag, swing, sweep, pull, slide, turn); a click is not the learner's work. A move must show how the result is made.
- Prompts: one move, verb first, at most 14 words, pointing at what glows. Run `python3 tools/check-prompts.py` after changing any words or moves.
- Colour only marks equal things, in the `PAL` order; anything shaded but not equal is grey.
- Change the build stamp whenever any `.js` file changes (`BUILD` in `game/base.js`, every `?v=`, `V` in `sw.js`).
- Keep phones fast; every proof must play without glow (Simple mode).
- Art files copied from Art-Assets (`core.js`, `plants.js`, `engine.js` and the rest) are changed there and copied back, never edited here.

## Next up (at most three)

The top of README.md's Road Map. When one is done, tick it and move it to Completed in README.md, then bring the next one up here.

1. Mobile: if locks are still slow, report the speed meter numbers or record a Safari timeline while dragging on a lock (needs the owner's iPhone).
2. Check finished figures 1.25–1.36 against Fitzpatrick, as batches 1 and 2 were (NOTES.md). 1.15's B waits for a decision.
3. Test every lock on a real iPhone and a real Android phone after the December performance work (needs the owner's phones).

## Where the rest lives

- `README.md`: the full rules (with reasons), the whole Road Map, and everything Completed.
- `NOTES.md`: how the proof engine and the figures are built; design, colour and prompt rules in full.
- `GAME_DESIGN.md`: how the game is built (house, locks, items, sound, phones).
