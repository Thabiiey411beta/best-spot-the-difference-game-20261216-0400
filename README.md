# Second Look

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Thabiiey411beta/best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Thabiiey411beta/best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Two pictures. One of them is lying. **Second Look** is a spot-the-difference
game with six hand-built illustrated scenes — a harbour at dawn, a market
street, a forest camp, an observatory hill, a bakery window and a garden
railway — each rendered from preloaded PixiJS sprites with GSAP motion.

Entry for the make.fun competition
[best-spot-the-difference-game-20261216-0400](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).

## How to play

Open `game/index.html` in a desktop browser. No build step, no network:
PixiJS and GSAP are vendored under `game/vendor/`.

- Click a difference on **either** picture. Found differences are ringed on
  both panels and counted down in the HUD.
- Wrong clicks cost points and time, and break your streak. Fast consecutive
  finds build a combo multiplier.
- **H** or the Hint button pulses a shrinking ring around an unfound
  difference, at a score cost. **P** pauses, **M** mutes, **Esc** goes back.

## Modes and depth

- **Campaign** — 12 levels across the six scenes, unlocking as you clear
  them, each scored with 1-3 stars and saved progress.
- **Timed Rush** — 90 seconds, scene after scene, every find buys time.
- **Zen** — no timer, no penalties, just looking.
- **Daily** — one seeded puzzle per calendar day, same for everyone.
- Three difficulty tiers (Casual, Sharp, Eagle Eye) change the difference
  count, how subtle the mutations are, the clock and the hint budget.
- Differences are generated from seven mutation types: removed, added,
  recoloured, moved, resized, rotated and pattern-swapped objects, seeded
  per level so every level is stable and replayable.
- Persistent stats: games played, finds, accuracy, best streak, best times
  per scene, achievements, and a recent-history log.

## Rendering and sound

All entities are preloaded PixiJS Sprites. Every object in every scene is
painted once at load into a texture (`game/src/textures.js`, Graphics baked
via `generateTexture`); after that the game only moves, tints, anchors and
tweens sprites. GSAP drives panel transitions, marker pops, particle bursts,
floating score text, squash-and-stretch and micro-shake, so every tap
answers with motion and light. Sound is pitched Web Audio synthesis: finds
climb a pentatonic ladder with your streak, misses thud low, hints shimmer.
No emojis anywhere in the UI.

## Layout

- `main.ts` — entry point; copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` with the kit's `buildDossier`.
- `vendor/makefun-game.ts` — the competition kit, copied unchanged.
- `game/` — the playable game as static files.
  - `game/src/game.js` — state machine: menu, levels, play, rush, results.
  - `game/src/scenes.js` — the six scene definitions and mutation engine.
  - `game/src/textures.js` — every sprite texture, baked at load.
  - `game/src/audio.js` — pitched Web Audio sound effects.
  - `game/src/rng.js` — seeded random source.
- `screenshots/` — real renders of the game's own code.
