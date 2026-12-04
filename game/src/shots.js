// Starlume — screenshot staging: deterministic scenes for the 4 shots.
// Each scene is a real game state (not a mock): the same code draws it and
// the same rules apply, so the screenshots are honest renders of the game.
import { newGame, addLog, showBanner } from './state.js';
import { chartedCount } from './state.js';

function chartWorld(state, id, logLine) {
  const world = state.worlds.find((w) => w.id === id);
  world.charted = true;
  world.scanned = 1;
  state.lumen += world.lumen;
  state.charted = chartedCount(state);
  if (logLine) addLog(state, logLine);
}

export function setupShot(shot, seed) {
  const state = newGame(seed);
  state.elapsed = 42; // fixed clock so twinkles and blinks are stable

  if (shot === 'start') {
    // Title screen over the Reach, ship parked by Solace Station.
    state.phase = 'title';
    state.camera = { x: 1800, y: 1200 };
    state.zoomedOut = true;
    return state;
  }

  if (shot === 'play') {
    // Mid-flight: three worlds charted, ship thrusting past Virelle toward
    // Kestrel, log full of discoveries, fuel and clock mid-mission.
    state.phase = 'play';
    state.timeLeft = 342;
    state.fuel = 71;
    chartWorld(state, 'virelle', 'Glass Reefs of Virelle — reefs that sing when the tide turns. +40 Lumen.');
    chartWorld(state, 'kestrel', 'Silent Obelisk of Kestrel — a black monolith, warm to the touch, older than the Reach. +45 Lumen.');
    chartWorld(state, 'threnody', 'Choir Canyons of Threnody — wind through the canyons hums in four-part harmony. +50 Lumen.');
    state.probes[0].found = true;
    state.probesFound = 1;
    state.lumen += 15;
    addLog(state, 'Recovered probe K-1: its last photo is a sunrise over Virelle. +15 Lumen.');
    state.ship = { x: 1180, y: 560, vx: 120, vy: -40, angle: 0.5, thrusting: true };
    state.waypoint = { x: 1520, y: 470 };
    // Camera sits so Kestrel and its label clear the ship's-log panel (x 932+).
    state.camera = { x: 1340, y: 600 };
    showBanner(state, 'Threnody charted — the Choir Canyons found!', 999);
    return state;
  }

  if (shot === 'play2') {
    // Deep space: scanning Halcyon, the ringed giant, with the belt behind
    // and the clock pressing — the scan ring and the fuel bar tell the story.
    state.phase = 'play';
    state.timeLeft = 188;
    state.fuel = 38;
    chartWorld(state, 'virelle', 'Glass Reefs of Virelle — reefs that sing when the tide turns. +40 Lumen.');
    chartWorld(state, 'kestrel', 'Silent Obelisk of Kestrel — a black monolith, warm to the touch, older than the Reach. +45 Lumen.');
    chartWorld(state, 'threnody', 'Choir Canyons of Threnody — wind through the canyons hums in four-part harmony. +50 Lumen.');
    chartWorld(state, 'brumal', 'Mirror Sea of Brumal — a frozen ocean so still it reflects stars that are not there yet. +55 Lumen.');
    chartWorld(state, 'ember', 'Furnace Mouth of Ember — a volcano that breathes out light instead of ash. +60 Lumen.');
    state.probes[0].found = true;
    state.probes[1].found = true;
    state.probesFound = 2;
    state.lumen += 30;
    addLog(state, 'Recovered probe K-2: its log ends mid-sentence — "...the rings are singing". +15 Lumen.');
    state.ship = { x: 2290, y: 1760, vx: 12, vy: 8, angle: 0.9, thrusting: false };
    state.scan = { worldId: 'halcyon', progress: 0.62 };
    state.camera = { x: 2380, y: 1780 };
    state.flare = { text: 'SOLAR FLARE — brace for the gust!', until: 999 };
    return state;
  }

  if (shot === 'action') {
    // Mid-game danger: thrusting through the asteroid belt (ring 640–940
    // around 1800,1200 — the ship sits at radius ~671) while a solar flare
    // shoves the skiff, waypoint set for Halcyon, three worlds charted.
    state.phase = 'play';
    state.timeLeft = 260;
    state.fuel = 55;
    chartWorld(state, 'virelle', 'Glass Reefs of Virelle — reefs that sing when the tide turns. +40 Lumen.');
    chartWorld(state, 'kestrel', 'Silent Obelisk of Kestrel — a black monolith, warm to the touch, older than the Reach. +45 Lumen.');
    chartWorld(state, 'threnody', 'Choir Canyons of Threnody — wind through the canyons hums in four-part harmony. +50 Lumen.');
    state.probes[1].found = true;
    state.probesFound = 1;
    state.lumen += 15;
    addLog(state, 'Recovered probe K-2: its log ends mid-sentence — "...the rings are singing". +15 Lumen.');
    state.ship = { x: 2400, y: 1500, vx: 95, vy: -60, angle: -0.6, thrusting: true };
    state.waypoint = { x: 2380, y: 1840 };
    state.camera = { x: 2400, y: 1500 };
    state.flare = { text: 'SOLAR FLARE — brace for the gust!', until: 999 };
    return state;
  }

  if (shot === 'end') {
    // Victory results: all 7 worlds charted, 3 stars, docked home.
    state.phase = 'results';
    state.result = 'won';
    state.timeLeft = 96;
    state.fuel = 44;
    for (const w of state.worlds) chartWorld(state, w.id, null);
    state.probes[0].found = true;
    state.probes[1].found = true;
    state.probes[2].found = true;
    state.probesFound = 3;
    state.lumen += 45;
    state.stats = { thrustSeconds: 121, scans: 7, collisions: 1, distance: 18400 };
    state.ship = { x: 440, y: 1220, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false };
    state.camera = { x: 440, y: 1220 };
    addLog(state, 'Docked at Solace Station. The charts are home.');
    return state;
  }

  // Unknown shot: just play from launch.
  state.phase = 'play';
  return state;
}
