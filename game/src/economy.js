// economy.js — the expedition's numbers: Lumen banked per chart and per
// probe, fuel spent on thrust and scans, the clock, and the star rating
// a finished expedition earns. Every figure the HUD shows comes from
// here, so the win route always adds up the same way.

import {
  SCAN, PROBE_LUMEN, ASTEROID_STRIKE_FUEL,
  GAME_SECONDS, starsForLumen,
} from './config.js';
import { addLog } from './state.js';

// Bank a world's Lumen when its scan completes, and pay the scan's
// fuel cost.
export function bankScan(state, world) {
  state.lumen += world.lumen;
  state.fuel = Math.max(0, state.fuel - SCAN.fuelCost);
}

// Bank a recovered probe's Lumen.
export function bankProbe(state, probe) {
  state.lumen += PROBE_LUMEN;
  state.probesFound += 1;
  addLog(state, `Recovered probe ${probe.id}: ${probe.note} +${PROBE_LUMEN} Lumen.`);
}

// Fuel burned while the main engine is lit.
export function burnThrustFuel(state, dt, ratePerSec) {
  state.fuel = Math.max(0, state.fuel - ratePerSec * dt);
}

// An asteroid strike costs fuel and is logged in the ship's own words.
export function applyStrike(state) {
  state.fuel = Math.max(0, state.fuel - ASTEROID_STRIKE_FUEL);
  state.strikes += 1;
  addLog(state, 'Asteroid strike! Hull holds, but the impact cost 3 fuel.');
}

// Refuel while the ship sits inside a depot's ring.
export function refuelTick(state, dt) {
  if (state.fuel >= 100) return;
  state.fuel = Math.min(100, state.fuel + 28 * dt);
}

// Seconds left on the expedition clock.
export function clockLeft(state) {
  return Math.max(0, GAME_SECONDS - state.elapsed);
}

// "8:00", "5:42", "0:37" — the clock as the HUD prints it.
export function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${m}:${String(rest).padStart(2, '0')}`;
}

// Stars for a finished expedition, from its banked Lumen.
export function starsFor(state) {
  return starsForLumen(state.lumen);
}
