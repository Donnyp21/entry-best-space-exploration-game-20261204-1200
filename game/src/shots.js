// shots.js — deterministic screenshot scenes. `?shot=cover|scan|action|
// victory` in the page URL freezes the simulation and stages one exact
// moment of the game, so a screenshot is the same render every time it
// is taken. The scenes are real game states, not mock drawings: the
// same state object the loop plays with, posed and frozen.

import { HOME } from './config.js';
import { addLog, showBanner } from './state.js';

export const SHOT_MODES = ['cover', 'scan', 'action', 'victory'];

// Read the shot mode from the page URL, if one was asked for.
export function shotFromUrl() {
  try {
    const mode = new URLSearchParams(window.location.search).get('shot');
    return SHOT_MODES.includes(mode) ? mode : null;
  } catch (err) {
    return null;
  }
}

function worldById(state, id) {
  return state.worlds.find((w) => w.id === id);
}

function chart(state, id, logLine) {
  const w = worldById(state, id);
  w.charted = true;
  state.lumen += w.lumen;
  state.chartedCount += 1;
  addLog(state, logLine);
}

// Stage one scene. After this returns the state is frozen: the clock
// does not tick and the ship does not move, so the render is stable.
export function applyShot(state, mode) {
  state.phase = 'play';
  state.frozen = true;
  state.shotMode = mode;
  state.animTime = 6.4;
  state.scan = null;
  state.scanRing = null;
  state.banner = null;

  if (mode === 'cover') {
    // Mid-flight between Virelle and Kestrel, three worlds charted,
    // the log full, a waypoint set on Kestrel, and the camera pulled
    // back so both haloed worlds and the starfield fill the frame.
    chart(state, 'virelle', 'Glass Reefs of Virelle — the reefs hum when the tide turns. +40 Lumen.');
    chart(state, 'kestrel', 'Silent Obelisk of Kestrel — a black stone, warm to the touch. +45 Lumen.');
    chart(state, 'threnody', 'Choir Canyons of Threnody — the wind sings in four-part harmony. +50 Lumen.');
    state.lumen = 150;
    addLog(state, 'Recovered probe K-1: its last photo is a sunrise over Virelle. +15 Lumen.');
    state.probesFound = 1;
    state.probes[0].found = true;
    state.fuel = 70;
    state.clockLeft = 342;
    state.elapsed = 138;
    state.ship.x = 1060;
    state.ship.y = 1000;
    state.ship.vx = 60;
    state.ship.vy = -20;
    state.ship.angle = -0.5;
    state.ship.autopilot = { x: 1560, y: 520 };
    state.shotCamera = { x: -40, y: 400, scale: 0.55 };
    showBanner(state, 'Threnody charted — the Choir Canyons found!', 999);
  } else if (mode === 'scan') {
    // A scan channel running on ringed Halcyon at 62%, a flare warning
    // up, fuel low, five worlds already on the charts.
    chart(state, 'virelle', 'Glass Reefs of Virelle — the reefs hum when the tide turns. +40 Lumen.');
    chart(state, 'kestrel', 'Silent Obelisk of Kestrel — a black stone, warm to the touch. +45 Lumen.');
    chart(state, 'threnody', 'Choir Canyons of Threnody — the wind sings in four-part harmony. +50 Lumen.');
    chart(state, 'brumal', 'Mirror Sea of Brumal — a frozen ocean still reflecting stars that are gone. +55 Lumen.');
    chart(state, 'ember', 'Furnace Mouth of Ember — a volcano that breathes light instead of ash. +60 Lumen.');
    state.lumen = 280;
    addLog(state, 'Recovered probe K-1: its last photo is a sunrise over Virelle. +15 Lumen.');
    addLog(state, 'Recovered probe K-2: its log ends mid-sentence — \'...the rings are singing\'. +15 Lumen.');
    state.probesFound = 2;
    state.probes[0].found = true;
    state.probes[1].found = true;
    state.fuel = 38;
    state.clockLeft = 188;
    state.elapsed = 292;
    state.ship.x = 2210;
    state.ship.y = 1840;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = -2.2;
    state.scan = { world: worldById(state, 'halcyon'), progress: 0.62 };
    state.flare.active = true;
    state.flare.warned = true;
    state.shotCamera = { x: 1820, y: 1560, scale: 1 };
  } else if (mode === 'action') {
    // Thrusting through the asteroid belt with a flare blowing, a
    // waypoint set, a strike already in the log, Halcyon rising at the
    // bottom edge of the frame.
    chart(state, 'virelle', 'Glass Reefs of Virelle — the reefs hum when the tide turns. +40 Lumen.');
    chart(state, 'kestrel', 'Silent Obelisk of Kestrel — a black stone, warm to the touch. +45 Lumen.');
    chart(state, 'threnody', 'Choir Canyons of Threnody — the wind sings in four-part harmony. +50 Lumen.');
    state.lumen = 150;
    addLog(state, 'Recovered probe K-2: its log ends mid-sentence — \'...the rings are singing\'. +15 Lumen.');
    addLog(state, 'Asteroid strike! Hull holds, but the impact cost 3 fuel.');
    state.probesFound = 1;
    state.probes[1].found = true;
    state.strikes = 1;
    state.fuel = 52;
    state.clockLeft = 260;
    state.elapsed = 220;
    state.ship.x = 1880;
    state.ship.y = 1480;
    state.ship.vx = 150;
    state.ship.vy = 60;
    state.ship.angle = 0.35;
    state.ship.thrusting = true;
    state.ship.autopilot = { x: 3220, y: 1300 };
    state.flare.active = true;
    state.flare.warned = true;
    state.shotCamera = { x: 1310, y: 1200, scale: 1 };
  } else if (mode === 'victory') {
    // The expedition home: all seven charted, docked, three stars,
    // 385 Lumen banked, and the clock barely touched.
    for (const w of state.worlds) {
      w.charted = true;
      state.lumen += w.lumen;
    }
    state.chartedCount = 7;
    state.lumen = 385;
    state.fuel = 44;
    state.clockLeft = 462;
    state.elapsed = 18;
    state.distanceKm = 1840;
    state.strikes = 1;
    state.probesFound = 0;
    state.log = [
      'Expedition launched from Solace Station.',
      'Chart all 7 worlds, then dock home before the clock runs out.',
      'Docked at Solace Station. The charts are home.',
    ];
    state.ship.x = HOME.x;
    state.ship.y = HOME.y + 90;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = -0.7;
    state.phase = 'results';
    state.result = 'won';
    state.starRating = 3;
    state.shotCamera = { x: -290, y: 1670, scale: 1 };
  }
}
