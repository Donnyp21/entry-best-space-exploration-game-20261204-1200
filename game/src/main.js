// main.js — the game loop. Wires input, physics, scanning, economy,
// audio and rendering together, runs the phase machine, and exposes a
// tiny debug handle the automated play-tests drive (teleporting the
// ship between worlds so the full win path can be verified quickly).

import {
  HOME, DEPOTS, WORLDS, SHIP, FLARES, FLARE_WARNING_SEC,
  STRANDED_GRACE_SEC, PROBE_RADIUS,
} from './config.js';
import { createGame, resetGame, addLog, allCharted, showBanner } from './state.js';
import { createInput } from './input.js';
import { stepShip, dist, findAsteroidHit } from './physics.js';
import { beginScan, updateScan } from './scan.js';
import {
  burnThrustFuel, bankProbe, applyStrike, refuelTick,
  clockLeft, starsFor,
} from './economy.js';
import { createAudio } from './audio.js';
import { drawGame, computeCamera } from './render.js';
import { applyShot, shotFromUrl } from './shots.js';

const HALCYON = WORLDS.find((w) => w.id === 'halcyon');

function seedFromUrl() {
  try {
    const s = Number(new URLSearchParams(window.location.search).get('seed'));
    return Number.isFinite(s) && s > 0 ? Math.floor(s) : 7;
  } catch (err) {
    return 7;
  }
}

export function startGame() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const state = createGame(seedFromUrl());
  const sfx = createAudio();

  const input = createInput(canvas, {
    toWorld(sx, sy) {
      // Convert a screen click into world coordinates through the
      // current camera, so clicks keep working in the zoomed-out view.
      const cam = computeCamera(state);
      return { x: cam.x + sx / cam.scale, y: cam.y + sy / cam.scale };
    },
    onWaypoint(point) {
      if (state.phase !== 'play' || state.frozen) return;
      // Snap the waypoint onto a world when the click lands on one.
      let target = point;
      for (const w of WORLDS) {
        if (dist(point.x, point.y, w.x, w.y) < w.radius + 50) {
          target = { x: w.x, y: w.y };
          break;
        }
      }
      state.ship.autopilot = target;
      sfx.unlock();
    },
    onScan() {
      if (state.phase === 'play') beginScan(state);
    },
    onChart() {
      if (state.phase === 'play') state.chartView = !state.chartView;
    },
    onPause() {
      if (state.phase === 'play') state.phase = 'paused';
      else if (state.phase === 'paused') state.phase = 'play';
    },
    onMute() {
      state.muted = !state.muted;
      sfx.setMuted(state.muted);
      addLog(state, state.muted ? 'Sound off.' : 'Sound on.');
    },
    onStart() {
      if (state.phase === 'title') {
        state.phase = 'play';
        sfx.unlock();
        showBanner(state, 'Chart all 7 worlds, then dock home!');
      }
    },
    onRestart() {
      if (state.phase === 'results' || state.phase === 'paused') {
        resetGame(state);
        state.phase = 'play';
        sfx.unlock();
      }
    },
  });

  // The shot mode is applied once, before the first frame.
  const mode = shotFromUrl();
  if (mode) applyShot(state, mode);

  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!state.frozen) update(state, dt, input, sfx);
    drawGame(ctx, state);
    if (!window.__STARLUME_READY__) window.__STARLUME_READY__ = true;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // A small handle for the automated play-tests. It moves the ship and
  // reads state; it never plays the game on its own.
  window.__STARLUME_DEBUG__ = {
    state,
    teleport(x, y) {
      state.ship.x = x;
      state.ship.y = y;
      state.ship.vx = 0;
      state.ship.vy = 0;
      state.ship.autopilot = null;
    },
    launch() {
      if (state.phase === 'title') state.phase = 'play';
    },
  };

  return { state, input, sfx };
}

// One simulation step: clock, flares, ship, fuel, pickups, hazards,
// scans and the win/lose conditions.
function update(state, dt, input, sfx) {
  state.animTime += dt;

  if (state.phase === 'title' || state.phase === 'results') {
    if (state.scanRing) advanceRing(state, dt);
    return;
  }
  if (state.phase === 'paused') return;

  state.elapsed += dt;
  state.clockLeft = clockLeft(state);
  if (state.clockLeft <= 0) {
    lose(state, 'lost-time', 'The eight-minute clock ran out.', sfx);
    return;
  }

  updateFlare(state);

  const env = {
    flareActive: state.flare.active,
    flareAngle: state.flare.angle,
    gravity: {
      x: HALCYON.x, y: HALCYON.y,
      inner: 210, outer: 540, strength: 55,
    },
  };
  const speed = stepShip(state.ship, input.keys, env, dt);
  state.distanceKm += (speed * dt) / 10;

  if (state.ship.thrusting && input.keys.thrust) {
    burnThrustFuel(state, dt, SHIP.thrustFuelPerSec);
  }

  for (const rock of state.asteroids) {
    rock.rot += rock.spin * dt;
  }
  if (state.animTime > state.immunityUntil) {
    const hit = findAsteroidHit(state.ship, state.asteroids);
    if (hit) {
      applyStrike(state);
      const away = Math.atan2(state.ship.y - hit.y, state.ship.x - hit.x);
      state.ship.vx += Math.cos(away) * 150;
      state.ship.vy += Math.sin(away) * 150;
      state.immunityUntil = state.animTime + 1.2;
      sfx.strike();
    }
  }

  for (const probe of state.probes) {
    if (!probe.found && dist(state.ship.x, state.ship.y, probe.x, probe.y) < PROBE_RADIUS) {
      probe.found = true;
      bankProbe(state, probe);
      sfx.probe();
    }
  }

  for (const depot of state.depots) {
    const near = dist(state.ship.x, state.ship.y, depot.x, depot.y) < depot.radius;
    if (near && !depot.refuelling) {
      addLog(state, 'Docked at a fuel depot — tanks refilling.');
    }
    depot.refuelling = near;
    if (near) refuelTick(state, dt);
  }

  updateScan(state, dt, sfx);
  if (state.scanRing) advanceRing(state, dt);

  // Running dry strands the ship unless a depot is within reach.
  if (state.fuel <= 0) {
    const nearDepot = state.depots.some(
      (d) => dist(state.ship.x, state.ship.y, d.x, d.y) < d.radius,
    );
    if (nearDepot) {
      state.strandedTimer = 0;
    } else {
      state.strandedTimer += dt;
      if (state.strandedTimer > STRANDED_GRACE_SEC) {
        lose(state, 'lost-stranded', 'The tanks ran dry far from any depot.', sfx);
        return;
      }
    }
  } else {
    state.strandedTimer = 0;
  }

  // All seven charted and home again: the expedition is won.
  if (allCharted(state) && dist(state.ship.x, state.ship.y, HOME.x, HOME.y) < HOME.dockRadius) {
    state.phase = 'results';
    state.result = 'won';
    state.starRating = starsFor(state);
    addLog(state, 'Docked at Solace Station. The charts are home.');
    sfx.winFanfare();
  }
}

function advanceRing(state, dt) {
  state.scanRing.t += dt;
  if (state.scanRing.t > 1.2) state.scanRing = null;
}

// Solar flares follow the fixed schedule: a warning, then the gust.
function updateFlare(state) {
  let active = false;
  let warned = false;
  for (const f of FLARES) {
    if (state.elapsed >= f.at && state.elapsed < f.at + f.duration) active = true;
    if (state.elapsed >= f.at - FLARE_WARNING_SEC && state.elapsed < f.at + f.duration) warned = true;
  }
  if (active && !state.flare.active) {
    state.flare.angle = 0.6 + state.elapsed * 0.05;
  }
  state.flare.active = active;
  state.flare.warned = warned;
}

function lose(state, result, line, sfx) {
  state.phase = 'results';
  state.result = result;
  state.starRating = 0;
  addLog(state, line);
  if (sfx) sfx.loseTone();
}

startGame();
