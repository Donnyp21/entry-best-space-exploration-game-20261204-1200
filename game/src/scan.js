// scan.js — charting a world. Stand close, hold the channel, and the
// world joins the charts: its Lumen banks, its discovery is logged, and
// a ring blooms out from it. Drift out of range and the channel fades.

import { SCAN } from './config.js';
import { dist } from './physics.js';
import { addLog, showBanner, chartedCount } from './state.js';
import { bankScan } from './economy.js';

// The nearest world close enough to scan, preferring uncharted ones.
export function nearestScannable(state) {
  const ship = state.ship;
  let best = null;
  let bestD = Infinity;
  for (const w of state.worlds) {
    const d = dist(ship.x, ship.y, w.x, w.y) - w.radius;
    if (d <= SCAN.rangeExtra && d < bestD) {
      best = w;
      bestD = d;
    }
  }
  return best;
}

// Begin a scan channel if a world is in range. Returns a short status
// string the loop can show in the log when nothing is in range.
export function beginScan(state) {
  if (state.phase !== 'play' || state.scan) return;
  const world = nearestScannable(state);
  if (!world) {
    addLog(state, 'No world in scan range — fly closer to chart it.');
    return;
  }
  if (world.charted) {
    addLog(state, `${world.name} is already on the charts.`);
    return;
  }
  state.scan = { world, progress: 0 };
}

// Advance the running channel. Completing it charts the world.
export function updateScan(state, dt, sfx) {
  if (!state.scan) return;
  const { world } = state.scan;
  const d = dist(state.ship.x, state.ship.y, world.x, world.y) - world.radius;
  if (d > SCAN.rangeExtra) {
    // Drifted out of range: the channel fades instead of snapping off.
    state.scan.progress -= (dt / SCAN.seconds) * 2;
    if (state.scan.progress <= 0) {
      state.scan = null;
      addLog(state, `Scan of ${world.name} lost — hold position to chart it.`);
    }
    return;
  }
  state.scan.progress += dt / SCAN.seconds;
  if (state.scan.progress >= 1) {
    completeScan(state, world, sfx);
  }
}

// The moment a chart lands: bank the Lumen, log the discovery, bloom
// the ring, and announce it.
function completeScan(state, world, sfx) {
  state.scan = null;
  world.charted = true;
  state.chartedCount = chartedCount(state);
  bankScan(state, world);
  addLog(
    state,
    `${world.site} of ${world.name} — ${world.blurb}. +${world.lumen} Lumen.`,
  );
  showBanner(state, `${world.name} charted — the ${world.site} found!`);
  state.scanRing = { world, t: 0 };
  if (sfx) sfx.discovery();
}

// Fraction 0..1 of the running channel, for the progress arc.
export function scanFraction(state) {
  return state.scan ? Math.min(1, Math.max(0, state.scan.progress)) : 0;
}
