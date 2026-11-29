# Emberfall Foundry

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Nghyuu/best-physics-sandbox-game-20261129-0300-entry-v2/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/Nghyuu/best-physics-sandbox-game-20261129-0300-entry-v2/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

A falling-sand physics sandbox: pour sand, water, oil, lava and acid, light
fires, melt glaciers, grow living vines and blow up powder kegs — every grain
is simulated on a 320×200 cellular grid where materials flow, float, burn,
dissolve and explode each other. Five goal trials (fill a cistern, melt a
glacier, torch a timber tower without felling its flagpole, grow a vine to a
sky beacon, dissolve a vault wall) sit beside an open free-play yard.

## How to play

- **Paint** materials with the mouse: sand, water, oil, timber, stone, iron,
  lava, acid, blast powder, ice, seed and fire. Keys `1`–`0` and `Q` select
  them; `[` and `]` resize the brush.
- **Tools**: Paint (`P`), Erase (`E`), Wind (`W`, drag to shove loose
  particles), Ignite (`I`, spark a flame or detonate powder), Freeze (`R`,
  water to ice, lava to stone).
- **Trials**: pick one from the Challenge menu — a progress bar and star
  rating track your solution. `Space` pauses, `C` clears, `G` returns to
  Free Play.
- **Materials combine predictably**: oil floats on water and burns; lava
  melts ice and quenches to stone in water; acid eats stone and iron; seeds
  sprout vines when watered; powder explodes when lit.

## Run it

Serve `game/` with any static server (for example `node serve.ts` in the
kit) and open `game/index.html` in desktop Chrome. It plays fully offline:
no network requests, no build step. Screenshot scenes are deterministic via
`?shot=start|play|end&seed=7`.

## Structure

- `game/src/simulation.js` — the cellular-automata world: falling, flowing,
  burning, melting, dissolving, exploding.
- `game/src/materials.js` — the material table: density, flammability, palette.
- `game/src/tools.js` — brushes: paint, erase, wind, ignite, freeze.
- `game/src/trials.js` — the five goal trials and the free-play yard.
- `game/src/render.js` — grid → canvas, sky, markers, banners.
- `game/src/audio.js` — synthesized WebAudio ticks, crackles and chimes.
- `game/src/ui.js` — toolbar, keyboard, goal panel and counters.
- `game/src/shots.js` — deterministic `?shot=` scenes for screenshots.
- `game/src/main.js` — boot, game loop and pointer input.
- `game/src/rng.js` — seeded random numbers.
