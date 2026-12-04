// state.js — the whole game state in one object, built fresh from a seed.
// Everything the loop, the renderer and the screenshot modes need lives
// here: the ship, the worlds and what is charted, the resource figures,
// the log, the hazards, and the phase machine (title / play / paused /
// chart / results).

import {
  MAP_W, MAP_H, WORLDS, HOME, DEPOTS, PROBES, BELT,
  GAME_SECONDS, SHIP,
} from './config.js';
import { makeRng, range, intRange } from './rng.js';

// The seed every deterministic run uses (screenshots, tests, dossier).
export const DEFAULT_SEED = 7;

// Build a brand-new game. The RNG seeds the asteroid belt, the three
// starfield layers and the nebula clouds, so two games with the same
// seed look identical.
export function createGame(seed = DEFAULT_SEED) {
  const rng = makeRng(seed);
  const asteroids = [];
  for (let i = 0; i < BELT.count; i++) {
    const along = rng();
    const across = (rng() - 0.5) * 260;
    const x = BELT.x0 + (BELT.x1 - BELT.x0) * along;
    const y = BELT.y0 + (BELT.y1 - BELT.y0) * along + across;
    asteroids.push({
      x, y,
      radius: range(rng, BELT.minRadius, BELT.maxRadius),
      spin: range(rng, -0.25, 0.25),
      rot: range(rng, 0, Math.PI * 2),
      points: buildRockPoints(rng),
    });
  }
  // A few stray rocks outside the belt so no lane is ever fully safe.
  for (let i = 0; i < 8; i++) {
    asteroids.push({
      x: range(rng, 200, MAP_W - 200),
      y: range(rng, 200, MAP_H - 200),
      radius: range(rng, 12, 24),
      spin: range(rng, -0.25, 0.25),
      rot: range(rng, 0, Math.PI * 2),
      points: buildRockPoints(rng),
    });
  }

  const stars = [
    makeStarLayer(rng, 130, 0.15, 1.0, 2.0),
    makeStarLayer(rng, 95, 0.4, 1.5, 2.6),
    makeStarLayer(rng, 55, 0.7, 2.0, 3.4),
  ];
  const nebulae = [];
  for (let i = 0; i < 5; i++) {
    nebulae.push({
      x: range(rng, 300, MAP_W - 300),
      y: range(rng, 300, MAP_H - 300),
      radius: range(rng, 420, 700),
      color: ['96, 80, 180', '40, 130, 140', '170, 80, 60', '60, 90, 170', '140, 100, 60'][i],
    });
  }

  return {
    seed,
    phase: 'title', // title | play | paused | chart | results
    result: null, // 'won' | 'lost-time' | 'lost-stranded'
    starRating: 0,
    ship: {
      x: HOME.x, y: HOME.y + 90,
      vx: 0, vy: 0, angle: -0.7,
      thrusting: false, autopilot: null,
    },
    worlds: WORLDS.map((w) => ({ ...w, charted: false })),
    probes: PROBES.map((p) => ({ ...p, found: false })),
    depots: DEPOTS.map((d) => ({ ...d, refuelling: false })),
    asteroids,
    stars,
    nebulae,
    lumen: 0,
    fuel: SHIP.startFuel,
    clockLeft: GAME_SECONDS,
    elapsed: 0,
    chartedCount: 0,
    probesFound: 0,
    strikes: 0,
    distanceKm: 0,
    scan: null, // { world, progress } while a scan channel runs
    scanRing: null, // { world, t } expanding ring after a chart
    banner: null, // { text, until } centre-screen announcement
    log: [
      'Expedition launched from Solace Station.',
      'Chart all 7 worlds, then dock home before the clock runs out.',
    ],
    flare: { active: false, warned: false, angle: 0.6, endsAt: 0 },
    strandedTimer: 0,
    immunityUntil: 0,
    chartView: false,
    muted: false,
    animTime: 0,
    frozen: false, // screenshot modes freeze the simulation
    shotMode: null,
    shotCamera: null, // { x, y, scale } fixed camera for a screenshot
    resultsStingPlayed: false,
  };
}

// One rock's outline: 7 vertices around a circle with uneven radii.
function buildRockPoints(rng) {
  const pts = [];
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    pts.push({ a, r: range(rng, 0.72, 1.08) });
  }
  return pts;
}

// One parallax layer: stars scattered across the whole map with a
// parallax factor, a size and a twinkle phase.
function makeStarLayer(rng, count, parallax, minSize, maxSize) {
  const layer = [];
  for (let i = 0; i < count; i++) {
    layer.push({
      x: range(rng, 0, MAP_W),
      y: range(rng, 0, MAP_H),
      size: range(rng, minSize, maxSize),
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.4, 1.4),
      parallax,
    });
  }
  return layer;
}

// Reset an existing state object back to a fresh expedition.
export function resetGame(state) {
  const fresh = createGame(state.seed);
  for (const key of Object.keys(fresh)) state[key] = fresh[key];
}

// Append a line to the ship's log, keeping the newest entries.
export function addLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

// Show a centre-screen banner for a few seconds.
export function showBanner(state, text, seconds = 3.5) {
  state.banner = { text, until: state.animTime + seconds };
}

// How many worlds are charted right now.
export function chartedCount(state) {
  return state.worlds.filter((w) => w.charted).length;
}

// True once every world is on the charts.
export function allCharted(state) {
  return chartedCount(state) === state.worlds.length;
}
