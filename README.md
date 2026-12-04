# Starlume — Chart the Ember Reach

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Donnyp21/entry-best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Donnyp21/entry-best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

A complete space exploration game for make.fun's **best-space-exploration-game-20261204-1200** bounty, built as @donny-permana. Fly a small survey skiff across the Ember Reach, scan all seven uncharted worlds, recover the lost survey probes, and bring the charts home to Solace Station before the eight-minute expedition clock runs out.

## How it plays

- **7 original worlds, each with a site worth reaching:** Virelle's Glass Reefs, Kestrel's Silent Obelisk, Threnody's Choir Canyons, Brumal's Mirror Sea, Ember's Furnace Mouth, Halcyon's Halo Rings, Nadir's Quiet Beacon. Fly close and press `E` to scan — a finished scan charts the world, banks its Lumen, and writes its discovery into the ship's log.
- **Fuel makes every route a decision:** thrust burns fuel; dock at Solace Station or spend a charge at a fuel depot to refuel. Run dry far from home and the expedition ends adrift.
- **Time presses:** an 8:00 clock. Chart all 7 worlds, then dock home in time to win — with 1–3 stars by Lumen banked.
- **A map that rewards going further:** 5 lost survey probes drift between the worlds (+15 Lumen each), an asteroid belt punishes careless flight, Halcyon's gravity bends your course, and solar flares shove the ship without warning.
- **Keyboard + mouse:** `W` thrust, `A`/`D` steer, `S` brake, click anywhere to autopilot there, `E` scan, `C` chart view, `P` pause, `M` sound, `R` fly again.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network: `game/` is plain static files and all art and sound are drawn/synthesised in code.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — the page (1280×720 canvas)
- `game/src/config.js` — worlds, tuning, fiction
- `game/src/rng.js` — seeded RNG for the starfield and belt
- `game/src/state.js` — expedition state, log, banners
- `game/src/physics.js` — thrust, drift, autopilot, gravity, collisions
- `game/src/scan.js` — scanning, probes, depots, flares, win/lose
- `game/src/economy.js` — expedition clock and results summary
- `game/src/audio.js` — synthesised sound effects
- `game/src/render.js` — all canvas drawing, HUD, log, screens
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — deterministic scenes for the screenshots
- `game/src/main.js` — boot and game loop
- `screenshots/` — 4 real renders of the game (cover first)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
