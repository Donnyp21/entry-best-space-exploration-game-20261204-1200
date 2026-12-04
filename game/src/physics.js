// physics.js — how the skiff moves: thrust and drift, steering, braking,
// the autopilot that flies a clicked waypoint, Halcyon's gravity well,
// the map edge, and asteroid collisions. No rendering lives here.

import { MAP_W, MAP_H, SHIP } from './config.js';

// Clamp a value into [min, max].
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

// Distance between two points with x/y.
export function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

// Angle from (ax, ay) toward (bx, by).
export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

// Shortest signed turn from angle `from` to angle `to`, in (-PI, PI].
export function angleDiff(from, to) {
  let d = to - from;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

// One simulation step for the ship. `keys` is the live input state,
// `env` carries the flare state and Halcyon's pull for this frame.
export function stepShip(ship, keys, env, dt) {
  const flarePush = env.flareActive ? 0.55 : 1;

  if (ship.autopilot) {
    steerAutopilot(ship, env, dt, flarePush);
  } else {
    if (keys.left) ship.angle -= SHIP.turnRate * dt;
    if (keys.right) ship.angle += SHIP.turnRate * dt;
    if (keys.thrust) {
      ship.vx += Math.cos(ship.angle) * SHIP.accel * flarePush * dt;
      ship.vy += Math.sin(ship.angle) * SHIP.accel * flarePush * dt;
      ship.thrusting = true;
    } else {
      ship.thrusting = false;
    }
    if (keys.brake) {
      const damp = Math.exp(-SHIP.brakeDamp * dt);
      ship.vx *= damp;
      ship.vy *= damp;
    }
  }

  // Halcyon's gravity well tugs the ship when it flies close.
  if (env.gravity) {
    const g = env.gravity;
    const d = dist(ship.x, ship.y, g.x, g.y);
    if (d > g.inner && d < g.outer) {
      const pull = g.strength * (1 - (d - g.inner) / (g.outer - g.inner));
      const a = angleTo(ship.x, ship.y, g.x, g.y);
      ship.vx += Math.cos(a) * pull * dt;
      ship.vy += Math.sin(a) * pull * dt;
    }
  }

  // A solar flare shoves the ship sideways while it blows.
  if (env.flareActive) {
    ship.vx += Math.cos(env.flareAngle) * 26 * dt;
    ship.vy += Math.sin(env.flareAngle) * 26 * dt;
  }

  // Drag keeps the top speed in check without a hard clamp.
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // The map edge is a soft wall: bounce back in, never escape.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > MAP_W - 20) { ship.x = MAP_W - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > MAP_H - 20) { ship.y = MAP_H - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  return Math.hypot(ship.vx, ship.vy);
}

// Autopilot: turn toward the waypoint, thrust when lined up, and cut
// the engines once the ship arrives.
function steerAutopilot(ship, env, dt, flarePush) {
  const target = ship.autopilot;
  const d = dist(ship.x, ship.y, target.x, target.y);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (d < 34) {
    ship.autopilot = null;
    ship.thrusting = false;
    const damp = Math.exp(-SHIP.brakeDamp * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    return;
  }
  const want = angleTo(ship.x, ship.y, target.x, target.y);
  const turn = angleDiff(ship.angle, want);
  const maxTurn = SHIP.turnRate * dt;
  ship.angle += clamp(turn, -maxTurn, maxTurn);
  // Ease off the throttle as the ship closes in, so it does not orbit.
  const aligned = Math.abs(angleDiff(ship.angle, want)) < 0.45;
  const near = d < 260;
  if (aligned && !(near && speed > 150)) {
    ship.vx += Math.cos(ship.angle) * SHIP.accel * flarePush * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.accel * flarePush * dt;
    ship.thrusting = true;
  } else {
    ship.thrusting = false;
  }
  if (near && speed > 170) {
    const damp = Math.exp(-1.1 * dt);
    ship.vx *= damp;
    ship.vy *= damp;
  }
}

// First asteroid the ship overlaps, or null. The caller applies the
// strike and the immunity window.
export function findAsteroidHit(ship, asteroids) {
  for (const rock of asteroids) {
    const d = dist(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.radius + SHIP.radius) return rock;
  }
  return null;
}
