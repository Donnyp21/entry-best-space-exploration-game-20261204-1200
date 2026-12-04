// Starlume — scanning and discovery: hold a scan near a world to chart it,
// fly through lost probes to recover them, and the solar flares that keep
// the route honest.
import { CONFIG, STATION } from './config.js';
import { addLog, showBanner, chartedCount, allCharted } from './state.js';

function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// Begin a scan on the nearest chartable world in range. Returns a message
// for the log when nothing can be scanned.
export function tryStartScan(state) {
  if (state.phase !== 'play' || state.paused || state.scan) return;
  const ship = state.ship;
  let best = null;
  let bestD = Infinity;
  for (const world of state.worlds) {
    if (world.charted) continue;
    const d = distance(ship.x, ship.y, world.x, world.y);
    if (d < CONFIG.scanRange && d < bestD) {
      best = world;
      bestD = d;
    }
  }
  if (!best) {
    addLog(state, 'No uncharted world in scan range — fly closer to a planet.');
    return;
  }
  state.scan = { worldId: best.id, progress: 0 };
  addLog(state, `Scanning ${best.name} — hold position…`);
}

export function stepScan(state, dt) {
  if (!state.scan) return;
  const world = state.worlds.find((w) => w.id === state.scan.worldId);
  if (!world) {
    state.scan = null;
    return;
  }
  const d = distance(state.ship.x, state.ship.y, world.x, world.y);
  if (d > CONFIG.scanRange + 30) {
    // Drifted out of range: the scan aborts, progress kept for a retry.
    world.scanned = state.scan.progress;
    state.scan = null;
    addLog(state, `Scan of ${world.name} interrupted — drifted out of range.`);
    return;
  }
  state.scan.progress += dt / CONFIG.scanSeconds;
  if (state.scan.progress >= 1) {
    world.charted = true;
    world.scanned = 1;
    state.scan = null;
    state.lumen += world.lumen;
    state.fuel = Math.max(0, state.fuel - CONFIG.scanCost);
    state.stats.scans += 1;
    state.charted = chartedCount(state);
    addLog(state, world.discovery);
    showBanner(state, `${world.name} charted — ${world.site} found!`);
    if (allCharted(state)) {
      showBanner(state, 'All 7 worlds charted! Dock at Solace Station to bring the charts home.', 4.5);
      addLog(state, 'Every world is charted. Bring the charts home to Solace Station!');
    }
  }
}

// Probes are collected by flying through them.
export function stepProbes(state) {
  for (const probe of state.probes) {
    if (probe.found) continue;
    if (distance(state.ship.x, state.ship.y, probe.x, probe.y) < CONFIG.probeRadius + CONFIG.shipRadius) {
      probe.found = true;
      state.probesFound += 1;
      state.lumen += CONFIG.probeLumen;
      addLog(state, probe.note);
      showBanner(state, 'Survey probe recovered! +15 Lumen.');
    }
  }
}

// Fuel depots: drift close and a charge tops the tanks up.
export function stepDepots(state) {
  for (const depot of state.depots) {
    if (depot.charges <= 0) continue;
    if (distance(state.ship.x, state.ship.y, depot.x, depot.y) < CONFIG.depotRange) {
      depot.charges -= 1;
      state.fuel = Math.min(CONFIG.fuelMax, state.fuel + CONFIG.depotFuel);
      addLog(state, `${depot.name}: topped up ${CONFIG.depotFuel} fuel (${depot.charges} charge${depot.charges === 1 ? '' : 's'} left).`);
      showBanner(state, `${depot.name} — fuel +${CONFIG.depotFuel}`);
    }
  }
}

// Solar flares arrive on a timer: a warning, then a gust that shoves the
// ship and a small fuel drain from the shielding.
export function stepFlares(state, dt) {
  if (state.phase !== 'play' || state.paused) return;
  if (!state.flare && state.elapsed >= state.nextFlareAt) {
    state.flare = { text: 'SOLAR FLARE — brace for the gust!', until: state.elapsed + 4 };
    state.nextFlareAt = state.elapsed + 150 + Math.random() * 60;
  }
  if (state.flare) {
    const ship = state.ship;
    const gust = 60 * dt;
    ship.vx += Math.cos(state.elapsed * 1.7) * gust;
    ship.vy += Math.sin(state.elapsed * 1.7) * gust;
    if (state.elapsed >= state.flare.until) {
      state.flare = null;
      state.fuel = Math.max(0, state.fuel - 2);
      addLog(state, 'Solar flare passed. Shielding held; 2 fuel spent on the surge.');
    }
  }
}

// Win and lose checks, run every tick while playing.
export function stepEndConditions(state) {
  if (state.phase !== 'play') return;
  const ship = state.ship;
  const home = distance(ship.x, ship.y, STATION.x, STATION.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (allCharted(state) && home < CONFIG.stationDockRange && speed < CONFIG.stationDockSpeed) {
    state.phase = 'results';
    state.result = 'won';
    addLog(state, 'Docked at Solace Station. The charts are home.');
    return;
  }
  if (state.fuel <= 0 && home > CONFIG.stationDockRange && Math.hypot(ship.vx, ship.vy) < 5) {
    state.phase = 'results';
    state.result = 'stranded';
    addLog(state, 'Out of fuel, adrift in the Reach. The expedition ends here.');
    return;
  }
  if (state.timeLeft <= 0) {
    state.phase = 'results';
    state.result = 'time';
    addLog(state, 'The expedition clock ran out.');
  }
}
