// Starlume — game state: one fresh expedition per newGame(seed). The state
// is plain data; physics, scanning and the economy mutate it, render reads it.
import { CONFIG, WORLDS, STATION, DEPOTS, PROBES } from './config.js';
import { mulberry32, range } from './rng.js';

export function newGame(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: rng() * CONFIG.worldWidth,
      y: rng() * CONFIG.worldHeight,
      r: range(rng, 0.6, 2.2),
      twinkle: range(rng, 0, Math.PI * 2),
      warm: rng() < 0.22,
    });
  }
  const asteroids = [];
  for (let i = 0; i < CONFIG.asteroidCount; i++) {
    const angle = rng() * Math.PI * 2;
    const radius = range(rng, CONFIG.beltInner, CONFIG.beltOuter);
    asteroids.push({
      x: CONFIG.beltCentre.x + Math.cos(angle) * radius,
      y: CONFIG.beltCentre.y + Math.sin(angle) * radius * 0.62,
      r: range(rng, 7, 20),
      rot: rng() * Math.PI * 2,
      spin: range(rng, -0.4, 0.4),
      vx: -Math.sin(angle) * range(rng, 4, 10),
      vy: Math.cos(angle) * range(rng, 4, 10),
    });
  }
  return {
    seed,
    phase: 'title', // title | play | results
    result: null, // 'won' | 'stranded' | 'time' once phase === 'results'
    timeLeft: CONFIG.missionSeconds,
    elapsed: 0,
    lumen: 0,
    fuel: CONFIG.fuelMax,
    charted: 0,
    probesFound: 0,
    ship: {
      x: STATION.x + 90, y: STATION.y + 40,
      vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false,
    },
    waypoint: null, // {x, y} set by clicking; autopilot flies there
    worlds: WORLDS.map((w) => ({ ...w, charted: false, scanned: 0 })),
    depots: DEPOTS.map((d) => ({ ...d, charges: CONFIG.depotCharges })),
    probes: PROBES.map((p) => ({ ...p, found: false })),
    asteroids,
    stars,
    log: [
      'Expedition launched from Solace Station.',
      'Chart all 7 worlds, then dock home before the clock runs out.',
    ],
    banner: null, // {text, until} — big centre message after a discovery
    scan: null, // {worldId, progress} while a scan is running
    shake: 0,
    flare: null, // {text, until} — solar flare warning
    nextFlareAt: 150,
    stats: { thrustSeconds: 0, scans: 0, collisions: 0, distance: 0 },
    sound: true,
    paused: false,
    camera: { x: STATION.x, y: STATION.y },
    zoomedOut: false,
  };
}

export function addLog(state, text) {
  state.log.push(text);
  if (state.log.length > 6) state.log.shift();
}

export function showBanner(state, text, seconds = 3.2) {
  state.banner = { text, until: state.elapsed + seconds };
}

export function chartedCount(state) {
  return state.worlds.filter((w) => w.charted).length;
}

export function allCharted(state) {
  return chartedCount(state) === WORLDS.length;
}

export function winStars(state) {
  if (state.lumen >= 300) return 3;
  if (state.lumen >= 200) return 2;
  return 1;
}
