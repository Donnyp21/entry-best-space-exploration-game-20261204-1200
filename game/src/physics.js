// Starlume — flight physics: thrust, drift, braking, autopilot, gravity,
// asteroid collisions and the camera that follows the ship.
import { CONFIG, STATION } from './config.js';
import { addLog } from './state.js';

function distance(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function clampSpeed(ship) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CONFIG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CONFIG.maxSpeed;
    ship.vy = (ship.vy / speed) * CONFIG.maxSpeed;
  }
}

export function stepPhysics(state, dt, input) {
  const ship = state.ship;
  const prevX = ship.x;
  const prevY = ship.y;
  ship.thrusting = false;

  if (state.phase !== 'play' || state.paused) return;

  // Manual steering: A/D turn, W thrusts, S brakes.
  if (input.left) ship.angle -= CONFIG.turnRate * dt;
  if (input.right) ship.angle += CONFIG.turnRate * dt;

  // Autopilot: clicking a world or empty space sets a waypoint; the ship
  // turns toward it and thrusts, then cuts thrust on arrival.
  let wantThrust = input.thrust;
  if (state.waypoint) {
    const dx = state.waypoint.x - ship.x;
    const dy = state.waypoint.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const target = Math.atan2(dy, dx);
    let diff = target - ship.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = Math.max(-CONFIG.turnRate * dt, Math.min(CONFIG.turnRate * dt, diff));
    ship.angle += turn;
    if (dist < 26) {
      state.waypoint = null;
    } else if (Math.abs(diff) < 0.6) {
      wantThrust = true;
    }
  }

  if (wantThrust && state.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * CONFIG.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * CONFIG.thrustAccel * dt;
    state.fuel = Math.max(0, state.fuel - CONFIG.thrustBurn * dt);
    ship.thrusting = true;
    state.stats.thrustSeconds += dt;
    if (state.fuel <= 0) {
      addLog(state, 'Fuel empty — drifting. Reach a station or depot, or the expedition is lost.');
    }
  }
  if (input.brake) {
    ship.vx *= Math.max(0, 1 - 2.2 * dt);
    ship.vy *= Math.max(0, 1 - 2.2 * dt);
    if (Math.hypot(ship.vx, ship.vy) < 8) {
      ship.vx = 0;
      ship.vy = 0;
    }
  }

  // Halcyon's gravity bends the flight path near the ringed giant.
  const halcyon = state.worlds.find((w) => w.id === 'halcyon');
  const gDist = distance(ship.x, ship.y, halcyon.x, halcyon.y);
  if (gDist < CONFIG.halcyonGravityRange && gDist > halcyon.radius + 20) {
    const pull = CONFIG.halcyonGravityPull * (1 - gDist / CONFIG.halcyonGravityRange);
    ship.vx += ((halcyon.x - ship.x) / gDist) * pull * dt;
    ship.vy += ((halcyon.y - ship.y) / gDist) * pull * dt;
  }

  // Mild drag so a cut engine settles instead of drifting forever.
  ship.vx *= Math.max(0, 1 - CONFIG.drag * dt);
  ship.vy *= Math.max(0, 1 - CONFIG.drag * dt);
  clampSpeed(ship);

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(40, Math.min(CONFIG.worldWidth - 40, ship.x));
  ship.y = Math.max(40, Math.min(CONFIG.worldHeight - 40, ship.y));
  state.stats.distance += Math.hypot(ship.x - prevX, ship.y - prevY);

  // Asteroids drift and knock the ship: a bump costs fuel and shakes the view.
  for (const rock of state.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    const d = distance(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.r + CONFIG.shipRadius) {
      const nx = (ship.x - rock.x) / (d || 1);
      const ny = (ship.y - rock.y) / (d || 1);
      ship.x = rock.x + nx * (rock.r + CONFIG.shipRadius + 1);
      ship.y = rock.y + ny * (rock.r + CONFIG.shipRadius + 1);
      const push = 90;
      ship.vx = nx * push + rock.vx;
      ship.vy = ny * push + rock.vy;
      if (state.fuel > 0) state.fuel = Math.max(0, state.fuel - CONFIG.collisionCost);
      state.stats.collisions += 1;
      state.shake = 0.35;
      state.waypoint = null;
      addLog(state, 'Asteroid strike! Hull holds, but the impact cost 3 fuel.');
    }
  }

  // Docking at Solace Station refuels the ship; docking home with every
  // world charted ends the expedition in victory.
  const home = distance(ship.x, ship.y, STATION.x, STATION.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (home < CONFIG.stationDockRange && speed < CONFIG.stationDockSpeed) {
    if (state.fuel < CONFIG.fuelMax) {
      state.fuel = Math.min(CONFIG.fuelMax, state.fuel + CONFIG.stationRefuelRate * dt);
    }
  }

  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);

  // Camera eases toward the ship, or pulls back to the whole Reach.
  const target = state.zoomedOut
    ? { x: CONFIG.worldWidth / 2, y: CONFIG.worldHeight / 2 }
    : { x: ship.x, y: ship.y };
  const ease = 1 - Math.pow(0.001, dt);
  state.camera.x += (target.x - state.camera.x) * ease;
  state.camera.y += (target.y - state.camera.y) * ease;
}
