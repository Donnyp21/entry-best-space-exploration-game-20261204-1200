# entry-best-space-exploration-game-20261204-1200

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Donnyp21/entry-best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Donnyp21/entry-best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

Starlume — Chart the Ember Reach: a 2D top-down space exploration game. Fly a survey skiff across a 3600×2400 star map, chart all seven original worlds of the Ember Reach, mind your fuel and the eight-minute clock, dodge the asteroid belt and solar flares, recover lost probes, and dock home to bring the charts back.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. W thrusts, A/D steer, S brakes, click sets an autopilot waypoint, E scans a nearby world, C toggles the chart view, P pauses, M toggles sound.

## How it is built

Plain static files under `game/` — no build step, no libraries, no network requests. The source is split into one file per job (`config`, `rng`, `physics`, `state`, `input`, `scan`, `economy`, `render`, `audio`, `shots`, `main`), all drawing is procedural canvas, and all sound is synthesized with WebAudio. `main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`; running it twice produces byte-identical output.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zrakk52q&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
