// Starlume — boot and game loop: fixed-step simulation, render, and the
// debug handles the screenshot runner and play-tests use.
import { newGame } from './state.js';
import { stepPhysics } from './physics.js';
import { stepScan, stepProbes, stepDepots, stepFlares, stepEndConditions } from './scan.js';
import { stepClock } from './economy.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { setupShot } from './shots.js';
import { audio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? '7') || 7;

let state = shot ? setupShot(shot, seed) : newGame(seed);
let input = createInput(state, canvas, restart);
let lastCollisionCount = state.stats.collisions;
let lastLumen = state.lumen;
let wasScanning = false;
let resultsStingPlayed = false;

function restart() {
  state = newGame(seed);
  input = createInput(state, canvas, restart);
  lastCollisionCount = 0;
  lastLumen = 0;
  wasScanning = false;
  resultsStingPlayed = false;
}

let lastTime = performance.now();
let shotReadyAt = null;

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state.phase === 'play' && !state.paused) {
    stepClock(state, dt);
    stepPhysics(state, dt, input);
    stepScan(state, dt);
    stepProbes(state, dt);
    stepDepots(state, dt);
    stepFlares(state, dt);
    stepEndConditions(state);

    // Sound follows the flight: thrust hum, bumps, discoveries.
    if (state.sound) {
      if (state.ship.thrusting) audio.thrustStart();
      else audio.thrustStop();
    }
    if (state.stats.collisions > lastCollisionCount) {
      lastCollisionCount = state.stats.collisions;
      if (state.sound) audio.bump();
    }
    if (state.lumen > lastLumen) {
      const gained = state.lumen - lastLumen;
      lastLumen = state.lumen;
      if (state.sound) audio.discovery();
      void gained;
    }
    if (state.scan && !wasScanning && state.sound) audio.scanStart();
    wasScanning = !!state.scan;
    if (state.phase === 'results' && state.sound && !resultsStingPlayed) {
      resultsStingPlayed = true;
      if (state.result === 'won') audio.win();
      else audio.lose();
    }
  } else if (state.ship.thrusting) {
    audio.thrustStop();
  }

  render(ctx, state);

  if (shot && shotReadyAt === null) shotReadyAt = now;
  if (shot && now - shotReadyAt > 400) window.__shotReady = true;

  requestAnimationFrame(frame);
}

// Debug handle for play-tests: real state, live.
window.__starlume = {
  get state() {
    return state;
  },
  restart,
};

requestAnimationFrame(frame);
