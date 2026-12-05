# STARLIGHT DRIFT — a survey of the far reaches

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/cassim1030/space-exploration-game-20261204/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/cassim1030/space-exploration-game-20261204/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A complete, original space exploration game for the make.fun bounty
**best-space-exploration-game-20261204-1200** — "Make the best space
exploration game". Built with Phaser 4.2.1, vendored under
`game/vendor/phaser.min.js`; every picture in it is drawn at runtime
by code, so the art, the names and the sounds are all original.

## The game

You fly the survey ship **Starlight** across a seeded star map of ten
worlds. Thrust with **WASD / arrow keys** (the ship drifts — space
has no brakes), hold **SPACE** to brake, press **E** to scan a world
up close, and **click a planet** to mark it on your nav line.

- **Fuel is the decision.** Every burn costs fuel. Dock at the home
  station to refuel and repair, or find the old fuel depot world.
- **Time is the decision.** The mission clock gives you five minutes.
  The far worlds pay more — is the trip worth it?
- **Discoveries change the next move.** Scanning a world logs what it
  holds and banks its resources; the depot refuels you; the anomaly
  pays double.
- **The map rewards going further.** Worlds farther from the station
  are richer. Survey all ten to complete the mission.

The HUD shows fuel, the mission clock, resources, the survey count
and a running ship log; the star chart (bottom-right) tracks the
worlds you have found. **M** mutes, **P** pauses, **R** restarts with
a fresh map.

## Play it

Serve `game/` with any static server and open `game/index.html` in
desktop Chrome — no build step, no network:

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Or any static server pointed at `game/`.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with
the kit's `buildDossier`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; loads the vendored Phaser, then the game
- `game/src/main.js` — Phaser config and scenes
- `game/src/rng.js` — seeded random (reproducible maps and shots)
- `game/src/world.js` — the star map: station, worlds, asteroids
- `game/src/textures.js` — every picture, drawn at runtime
- `game/src/audio.js` — synthesised sound effects (Web Audio, no files)
- `game/src/hud.js` — fuel, clock, resources, log, star chart
- `game/src/title.js` — boot and title screen
- `game/src/game.js` — the flight itself
- `game/src/end.js` — the mission report
- `game/vendor/phaser.min.js` — Phaser 4.2.1, vendored
- `screenshots/` — real renders of the game's own code
- `shots.json` — the query for each screenshot
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
