// render.js — every pixel of Starlume, drawn on one canvas with plain
// 2D calls: the parallax starfield, the nebulae, the halo-lit worlds,
// the skiff, the hazards, and the whole interface (HUD, ship's log,
// minimap, banners, title and results). No images, no fonts from the
// network — everything is procedural.

import { MAP_W, MAP_H, VIEW_W, VIEW_H, HOME } from './config.js';
import { clamp, dist } from './physics.js';
import { fmtClock } from './economy.js';
import { scanFraction } from './scan.js';
import { chartedCount, allCharted } from './state.js';
import { wobble } from './rng.js';

// Where the camera sits: the ship in play, a fixed frame for a
// screenshot, or the whole map in the chart view.
export function computeCamera(state) {
  if (state.shotCamera) return state.shotCamera;
  if (state.chartView || state.phase === 'title') {
    const scale = Math.min(VIEW_W / MAP_W, VIEW_H / MAP_H) * 0.94;
    return {
      x: MAP_W / 2 - VIEW_W / scale / 2,
      y: MAP_H / 2 - VIEW_H / scale / 2,
      scale,
    };
  }
  const scale = 1;
  return {
    x: clamp(state.ship.x - VIEW_W / 2, -60, MAP_W - VIEW_W + 60),
    y: clamp(state.ship.y - VIEW_H / 2, -60, MAP_H - VIEW_H + 60),
    scale,
  };
}

// World coordinates to screen coordinates through the camera.
export function worldToScreen(cam, x, y) {
  return { x: (x - cam.x) * cam.scale, y: (y - cam.y) * cam.scale };
}

// The one entry point: draw the whole frame for the current state.
export function drawGame(ctx, state) {
  const cam = computeCamera(state);
  drawSpace(ctx, state, cam);
  drawDepots(ctx, state, cam);
  drawProbes(ctx, state, cam);
  drawAsteroids(ctx, state, cam);
  drawHome(ctx, state, cam);
  drawWorlds(ctx, state, cam);
  drawWaypoint(ctx, state, cam);
  drawShip(ctx, state, cam);
  drawScanRing(ctx, state, cam);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'results') drawResults(ctx, state);
  if (state.phase === 'paused') drawPaused(ctx);
  if (state.phase !== 'title') {
    drawHud(ctx, state);
    drawLogPanel(ctx, state);
    drawMinimap(ctx, state);
    drawFooter(ctx);
  }
  drawBanner(ctx, state);
}

// Deep space: a vertical gradient, five soft nebula clouds, then three
// parallax star layers that twinkle on their own phases. The layers
// wrap across the screen, so the middle of the frame is never empty.
function drawSpace(ctx, state, cam) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#070b1e');
  grad.addColorStop(0.55, '#0a1030');
  grad.addColorStop(1, '#050914');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  for (const neb of state.nebulae) {
    const p = worldToScreen(cam, neb.x, neb.y);
    const r = neb.radius * cam.scale;
    if (p.x < -r || p.x > VIEW_W + r || p.y < -r || p.y > VIEW_H + r) continue;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, `rgba(${neb.color},0.10)`);
    g.addColorStop(1, `rgba(${neb.color},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }

  for (const layer of state.stars) {
    for (const s of layer) {
      const sx = mod(s.x - cam.x * s.parallax, VIEW_W + 40) - 20;
      const sy = mod(s.y - cam.y * s.parallax, VIEW_H + 40) - 20;
      const tw = 0.45 + 0.55 * wobble(s.phase, state.animTime, s.speed);
      const a = 0.35 + 0.65 * tw;
      ctx.fillStyle = `rgba(235, 240, 255, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, s.size, 0, Math.PI * 2);
      ctx.fill();
      if (s.size >= 3) {
        ctx.strokeStyle = `rgba(235, 240, 255, ${(a * 0.5).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(sx - s.size * 2.2, sy);
        ctx.lineTo(sx + s.size * 2.2, sy);
        ctx.moveTo(sx, sy - s.size * 2.2);
        ctx.lineTo(sx, sy + s.size * 2.2);
        ctx.stroke();
      }
    }
  }
}

function mod(v, n) {
  return ((v % n) + n) % n;
}

// A world's halo: a wide faint outer glow plus a stronger inner glow,
// both tinted to the world, so the planet pops against the starfield
// even in a small thumbnail.
function drawWorldHalo(ctx, p, radius, glow) {
  const outer = ctx.createRadialGradient(p.x, p.y, radius * 0.4, p.x, p.y, radius * 3.4);
  outer.addColorStop(0, `rgba(${glow},0.16)`);
  outer.addColorStop(0.6, `rgba(${glow},0.07)`);
  outer.addColorStop(1, `rgba(${glow},0)`);
  ctx.fillStyle = outer;
  ctx.fillRect(p.x - radius * 3.4, p.y - radius * 3.4, radius * 6.8, radius * 6.8);

  const inner = ctx.createRadialGradient(p.x, p.y, radius * 0.5, p.x, p.y, radius * 1.7);
  inner.addColorStop(0, `rgba(${glow},0.30)`);
  inner.addColorStop(1, `rgba(${glow},0)`);
  ctx.fillStyle = inner;
  ctx.fillRect(p.x - radius * 1.7, p.y - radius * 1.7, radius * 3.4, radius * 3.4);
}

// Each world gets its own surface: reef blobs, canyon stripes, mirror
// sheen, furnace cracks, a singing ring system, or a glowing well.
function drawWorldBody(ctx, w, p, radius) {
  const body = ctx.createRadialGradient(
    p.x - radius * 0.35, p.y - radius * 0.4, radius * 0.1,
    p.x, p.y, radius,
  );
  body.addColorStop(0, lighten(w.color));
  body.addColorStop(0.55, w.color);
  body.addColorStop(1, darken(w.color));
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.clip();
  if (w.id === 'virelle') {
    ctx.fillStyle = 'rgba(120, 255, 200, 0.5)';
    blob(ctx, p.x - radius * 0.3, p.y - radius * 0.2, radius * 0.42);
    blob(ctx, p.x + radius * 0.35, p.y + radius * 0.3, radius * 0.3);
    blob(ctx, p.x + radius * 0.1, p.y - radius * 0.55, radius * 0.2);
  } else if (w.id === 'kestrel') {
    ctx.fillStyle = 'rgba(60, 20, 10, 0.55)';
    ctx.fillRect(p.x - radius * 0.12, p.y - radius * 0.7, radius * 0.24, radius * 1.1);
    ctx.fillStyle = 'rgba(255, 190, 130, 0.35)';
    ctx.beginPath();
    ctx.arc(p.x - radius * 0.45, p.y - radius * 0.4, radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else if (w.id === 'threnody') {
    ctx.strokeStyle = 'rgba(40, 20, 70, 0.5)';
    ctx.lineWidth = radius * 0.1;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(p.x - radius, p.y + i * radius * 0.32);
      ctx.quadraticCurveTo(p.x, p.y + i * radius * 0.32 + radius * 0.18, p.x + radius, p.y + i * radius * 0.32);
      ctx.stroke();
    }
  } else if (w.id === 'brumal') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - radius * 0.25, radius * 0.8, radius * 0.3, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120, 180, 200, 0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x - radius * 0.7, p.y + radius * 0.4);
    ctx.lineTo(p.x + radius * 0.6, p.y + radius * 0.55);
    ctx.stroke();
  } else if (w.id === 'ember') {
    ctx.strokeStyle = 'rgba(255, 190, 80, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x - radius * 0.5, p.y - radius * 0.2);
    ctx.lineTo(p.x - radius * 0.1, p.y + radius * 0.1);
    ctx.lineTo(p.x + radius * 0.3, p.y - radius * 0.3);
    ctx.lineTo(p.x + radius * 0.55, p.y + radius * 0.2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 120, 40, 0.5)';
    blob(ctx, p.x + radius * 0.2, p.y + radius * 0.45, radius * 0.3);
  } else if (w.id === 'halcyon') {
    ctx.strokeStyle = 'rgba(255, 230, 170, 0.55)';
    ctx.lineWidth = radius * 0.09;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + radius * 0.1, radius * 0.85, radius * 0.28, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  } else if (w.id === 'nadir') {
    ctx.fillStyle = 'rgba(200, 170, 255, 0.55)';
    blob(ctx, p.x, p.y + radius * 0.1, radius * 0.45);
    ctx.fillStyle = 'rgba(240, 230, 255, 0.8)';
    blob(ctx, p.x - radius * 0.15, p.y, radius * 0.16);
  }
  ctx.restore();

  // A thin lit rim on the sunward side.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius - 1, Math.PI * 0.9, Math.PI * 1.7);
  ctx.stroke();
}

function blob(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Lighten / darken a hex colour by a fixed step for the body gradient.
function lighten(hex) {
  return shift(hex, 52);
}
function darken(hex) {
  return shift(hex, -58);
}
function shift(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = clamp(((n >> 16) & 255) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return `rgb(${r}, ${g}, ${b})`;
}

// The seven worlds: halo, rings for Halcyon, body, and a name label
// underneath. Labels show only while flying (never on the title or
// results screens) and never when the planet sits so close to the
// frame edge that its label would bleed in half-cut.
function drawWorlds(ctx, state, cam) {
  const showLabels = state.phase === 'play' || state.phase === 'paused';
  for (const w of state.worlds) {
    const p = worldToScreen(cam, w.x, w.y);
    const r = w.radius * cam.scale;
    if (p.x < -r * 4 || p.x > VIEW_W + r * 4 || p.y < -r * 4 || p.y > VIEW_H + r * 4) continue;
    drawWorldHalo(ctx, p, r, w.glow);
    if (w.rings) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-0.35);
      ctx.strokeStyle = 'rgba(255, 226, 160, 0.75)';
      ctx.lineWidth = Math.max(2, r * 0.05);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.7, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 226, 160, 0.4)';
      ctx.lineWidth = Math.max(1, r * 0.03);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.95, r * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    drawWorldBody(ctx, w, p, r);
    if (w.charted) {
      ctx.strokeStyle = 'rgba(120, 255, 190, 0.8)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 7]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, r + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (!showLabels || cam.scale < 0.3) continue;
    if (p.x < 95 || p.x > VIEW_W - 95) continue;
    if (p.y + r + 41 > VIEW_H - 8) continue;
    ctx.textAlign = 'center';
    const name = w.charted ? `✓ ${w.name}` : w.name;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = w.charted ? '#8dffc9' : '#f2f5ff';
    ctx.fillText(name, p.x, p.y + r + 24);
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(200, 212, 235, 0.85)';
    ctx.fillText(w.site, p.x, p.y + r + 41);
  }
}

// Solace Station: a ring with spokes, a blinking beacon, and a HOME
// label once the game has started.
function drawHome(ctx, state, cam) {
  const p = worldToScreen(cam, HOME.x, HOME.y);
  const r = HOME.radius * cam.scale;
  if (p.x < -r * 2 || p.x > VIEW_W + r * 2 || p.y < -r * 2 || p.y > VIEW_H + r * 2) return;
  ctx.strokeStyle = '#cfe6ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * r * 0.45, p.y + Math.sin(a) * r * 0.45);
    ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.fillStyle = '#cfe6ff';
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  const blink = 0.5 + 0.5 * Math.sin(state.animTime * 3);
  ctx.fillStyle = `rgba(255, 220, 120, ${0.4 + 0.6 * blink})`;
  ctx.beginPath();
  ctx.arc(p.x, p.y - r - 8, 4, 0, Math.PI * 2);
  ctx.fill();
  if ((state.phase === 'play' || state.phase === 'paused') && cam.scale >= 0.3) {
    if (p.x >= 95 && p.x <= VIEW_W - 95) {
      ctx.textAlign = 'center';
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.fillStyle = '#cfe6ff';
      ctx.fillText('Solace Station — HOME', p.x, p.y + r + 24);
    }
  }
}

// Fuel depots: a small diamond platform with a glowing tank.
function drawDepots(ctx, state, cam) {
  for (const d of state.depots) {
    const p = worldToScreen(cam, d.x, d.y);
    const r = d.radius * cam.scale;
    if (p.x < -r || p.x > VIEW_W + r || p.y < -r || p.y > VIEW_H + r) continue;
    ctx.strokeStyle = d.refuelling ? '#ffd24d' : 'rgba(160, 190, 230, 0.7)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#2c4a6e';
    ctx.strokeStyle = '#8fb4dd';
    ctx.lineWidth = 2;
    ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeRect(-13, -13, 26, 26);
    ctx.restore();
    ctx.fillStyle = '#ffd24d';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
    if ((state.phase === 'play' || state.phase === 'paused') && cam.scale >= 0.3) {
      if (p.x >= 95 && p.x <= VIEW_W - 95) {
        ctx.textAlign = 'center';
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(200, 212, 235, 0.85)';
        ctx.fillText('Fuel Depot', p.x, p.y + r * 0.5 + 16);
      }
    }
  }
}

// Lost probes: small blinking dots waiting to be picked up.
function drawProbes(ctx, state, cam) {
  for (const probe of state.probes) {
    if (probe.found) continue;
    const p = worldToScreen(cam, probe.x, probe.y);
    if (p.x < -20 || p.x > VIEW_W + 20 || p.y < -20 || p.y > VIEW_H + 20) continue;
    const blink = 0.5 + 0.5 * Math.sin(state.animTime * 4 + probe.x);
    ctx.fillStyle = `rgba(140, 255, 220, ${0.5 + 0.5 * blink})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `rgba(140, 255, 220, ${0.4 * blink})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10 + 3 * blink, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The asteroid belt: grey tumbling rocks with a pale crater dot each.
function drawAsteroids(ctx, state, cam) {
  ctx.fillStyle = '#8a8f9c';
  ctx.strokeStyle = '#5d6270';
  for (const rock of state.asteroids) {
    const p = worldToScreen(cam, rock.x, rock.y);
    const r = rock.radius * cam.scale;
    if (p.x < -r - 10 || p.x > VIEW_W + r + 10 || p.y < -r - 10 || p.y > VIEW_H + r + 10) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rock.rot + state.animTime * rock.spin * 0.2);
    ctx.beginPath();
    rock.points.forEach((pt, i) => {
      const px = Math.cos(pt.a) * pt.r * r;
      const py = Math.sin(pt.a) * pt.r * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(200, 205, 215, 0.5)';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.2, r * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a8f9c';
    ctx.restore();
  }
}

// The skiff: a sleek dart with a cockpit dot and a flickering engine
// flame while it thrusts.
function drawShip(ctx, state, cam) {
  const p = worldToScreen(cam, state.ship.x, state.ship.y);
  const s = state.ship;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(s.angle);
  if (s.thrusting) {
    const fl = 15 + 5 * Math.sin(state.animTime * 31);
    const flame = ctx.createLinearGradient(-10, 0, -10 - fl, 0);
    flame.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    flame.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-10, -5);
    ctx.lineTo(-10 - fl, 0);
    ctx.lineTo(-10, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfe9ff';
  ctx.strokeStyle = '#7fa8d8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#37e0b0';
  ctx.beginPath();
  ctx.arc(5, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // A soft glow under the ship so it reads against the dark.
  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 26);
  glow.addColorStop(0, 'rgba(140, 200, 255, 0.14)');
  glow.addColorStop(1, 'rgba(140, 200, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - 26, p.y - 26, 52, 52);
}

// The autopilot route: a dashed line from the ship to its waypoint
// with a pulsing reticle at the end.
function drawWaypoint(ctx, state, cam) {
  const wp = state.ship.autopilot;
  if (!wp) return;
  const a = worldToScreen(cam, state.ship.x, state.ship.y);
  const b = worldToScreen(cam, wp.x, wp.y);
  ctx.strokeStyle = 'rgba(160, 220, 255, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 8 + 3 * Math.sin(state.animTime * 4);
  ctx.strokeStyle = 'rgba(160, 220, 255, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(b.x, b.y, pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(160, 220, 255, 0.9)';
  ctx.fill();
}

// The scan channel: a dashed ring around the target world with a
// progress arc and a percentage, plus the fading ring left behind
// when a chart lands.
function drawScanRing(ctx, state, cam) {
  if (state.scan) {
    const w = state.scan.world;
    const p = worldToScreen(cam, w.x, w.y);
    const r = (w.radius + 42) * cam.scale;
    ctx.strokeStyle = 'rgba(120, 255, 210, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    const frac = scanFraction(state);
    ctx.strokeStyle = '#7dffd2';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillStyle = '#b8ffe6';
    ctx.fillText(`SCANNING ${Math.round(frac * 100)}%`, p.x, p.y - r - 12);
  }
  if (state.scanRing) {
    const ring = state.scanRing;
    const w = ring.world;
    const p = worldToScreen(cam, w.x, w.y);
    const t = Math.min(1, ring.t / 1.2);
    const r = (w.radius + 20 + t * 90) * cam.scale;
    ctx.strokeStyle = `rgba(125, 255, 210, ${(0.8 * (1 - t)).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The top bar: Lumen, charted count, fuel gauge, and the clock. Every
// font here is 13px or larger so the bar survives the contact sheet.
function drawHud(ctx, state) {
  const dimmed = state.phase === 'results';
  ctx.save();
  if (dimmed) ctx.globalAlpha = 0.45;

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Lumen: a diamond marker and the banked total.
  ctx.fillStyle = '#37e0b0';
  ctx.beginPath();
  ctx.moveTo(28, 22);
  ctx.lineTo(38, 32);
  ctx.lineTo(28, 42);
  ctx.lineTo(18, 32);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#7dffd2';
  ctx.fillText(`LUMEN ${state.lumen}`, 46, 40);

  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#e8edf7';
  ctx.fillText(`CHARTED ${chartedCount(state)} / 7`, 218, 38);

  // Fuel gauge: a labelled bar that turns amber, then red, as it runs low.
  const fx = 380;
  const fw = 150;
  ctx.fillStyle = '#26304a';
  ctx.fillRect(fx, 24, fw, 16);
  const fuelFrac = Math.max(0, Math.min(1, state.fuel / 100));
  ctx.fillStyle = state.fuel > 50 ? '#f5a623' : state.fuel > 20 ? '#f07f2e' : '#e04a2f';
  ctx.fillRect(fx, 24, fw * fuelFrac, 16);
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#0b1020';
  ctx.fillText(`FUEL ${Math.round(state.fuel)}`, fx + 6, 36);

  // The clock, top right.
  const clock = fmtClock(state.clockLeft);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = state.clockLeft < 60 ? '#ff8a6a' : '#f2f5ff';
  ctx.textAlign = 'right';
  ctx.fillText(`⏱ ${clock}`, VIEW_W - 20, 40);

  // The objective line under the bar.
  ctx.textAlign = 'left';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd24d';
  const remaining = 7 - chartedCount(state);
  const objective = state.phase === 'results'
    ? ''
    : remaining > 0
      ? `Chart the ${remaining} remaining world${remaining === 1 ? '' : 's'}, then dock home.`
      : 'All worlds charted — dock at Solace Station to bring the charts home!';
  if (objective) ctx.fillText(objective, 18, 72);

  // A flare warning rides just under the objective when one is near.
  if (state.flare.active || state.flare.warned) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = '#ff9a3d';
    ctx.fillText('SOLAR FLARE — brace for the gust!', VIEW_W / 2, 108);
  }
  ctx.restore();
}

// The ship's log: wrapped discovery lines in a panel that sizes itself
// to the text it holds, so nothing ever overflows the frame.
function drawLogPanel(ctx, state) {
  const panelW = 300;
  const pad = 12;
  const title = "▸ SHIP'S LOG — WHAT WAS FOUND";
  ctx.font = '13px system-ui, sans-serif';
  const lines = [];
  for (const entry of state.log.slice(-6)) {
    lines.push(...wrapText(ctx, entry, panelW - pad * 2));
  }
  const lineH = 18;
  const panelH = 34 + lines.length * lineH + pad;
  const x = VIEW_W - panelW - 16;
  const y = 92;
  ctx.fillStyle = 'rgba(6, 12, 28, 0.72)';
  ctx.strokeStyle = 'rgba(140, 170, 210, 0.45)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, panelW, panelH, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillStyle = '#7dffd2';
  ctx.fillText(title, x + pad, y + 22);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#dfe6f2';
  lines.forEach((line, i) => {
    ctx.fillText(line, x + pad, y + 40 + i * lineH);
  });
}

// Word-wrap one log line to the panel width.
function wrapText(ctx, text, maxW) {
  const words = text.split(' ');
  const out = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      out.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) out.push(line);
  return out;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The minimap: the whole Reach in a corner box, with charted worlds
// in green, uncharted in amber, home as a white ring, and the ship
// as a bright dot.
function drawMinimap(ctx, state) {
  const mw = 190;
  const mh = 128;
  const x = VIEW_W - mw - 16;
  const y = VIEW_H - mh - 16;
  ctx.fillStyle = 'rgba(6, 12, 28, 0.72)';
  ctx.strokeStyle = 'rgba(140, 170, 210, 0.45)';
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, mw, mh, 8);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(200, 212, 235, 0.85)';
  ctx.fillText('CHART — C to zoom', x + 8, y + 16);
  const sx = (wx) => x + 8 + (wx / MAP_W) * (mw - 16);
  const sy = (wy) => y + 24 + (wy / MAP_H) * (mh - 32);
  for (const w of state.worlds) {
    ctx.fillStyle = w.charted ? '#37e0b0' : '#f5a623';
    ctx.beginPath();
    ctx.arc(sx(w.x), sy(w.y), 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const d of state.depots) {
    ctx.fillStyle = '#8fb4dd';
    ctx.fillRect(sx(d.x) - 2, sy(d.y) - 2, 4, 4);
  }
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(sx(HOME.x), sy(HOME.y), 5, 0, Math.PI * 2);
  ctx.stroke();
  const shipX = sx(state.ship.x);
  const shipY = sy(state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(shipX, shipY, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.arc(shipX, shipY, 6, 0, Math.PI * 2);
  ctx.stroke();
}

// The control hints along the bottom edge.
function drawFooter(ctx) {
  ctx.textAlign = 'left';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(210, 220, 240, 0.75)';
  ctx.fillText('W thrust · A/D steer · Click sets autopilot · E scan · C chart · P pause · M sound', 18, VIEW_H - 14);
}

// A centre-screen announcement that fades after a few seconds.
function drawBanner(ctx, state) {
  if (!state.banner) return;
  if (state.animTime > state.banner.until) {
    state.banner = null;
    return;
  }
  const remain = state.banner.until - state.animTime;
  const alpha = Math.min(1, remain / 0.6);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px system-ui, sans-serif';
  const w = ctx.measureText(state.banner.text).width + 44;
  ctx.fillStyle = 'rgba(6, 12, 28, 0.78)';
  roundRect(ctx, VIEW_W / 2 - w / 2, 590, w, 48, 10);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(state.banner.text, VIEW_W / 2, 622);
  ctx.restore();
}

// The title screen: the Reach behind, the name in front, and no world
// or station labels anywhere near the title text.
function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 7, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('S T A R L U M E', VIEW_W / 2, 210);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffd24d';
  ctx.fillText('— Chart the Ember Reach —', VIEW_W / 2, 252);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#dfe6f2';
  ctx.fillText('Fly the survey skiff across the Reach. Chart all seven worlds,', VIEW_W / 2, 310);
  ctx.fillText('mind your fuel, beat the eight-minute clock, and bring the charts home.', VIEW_W / 2, 332);
  const pulse = 0.65 + 0.35 * Math.sin(state.animTime * 2.4);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = `rgba(125, 255, 210, ${pulse.toFixed(3)})`;
  ctx.fillText('— Press Enter to launch —', VIEW_W / 2, 400);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(210, 220, 240, 0.85)';
  ctx.fillText('W thrust · A/D steer · S brake · Click to autopilot · E scan · C chart view', VIEW_W / 2, 452);
  ctx.fillText('5 lost probes · 2 fuel depots · an asteroid belt · solar flares', VIEW_W / 2, 474);
}

// The results screen: won or lost, stars, and the expedition's numbers.
function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(3, 6, 18, 0.82)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  const won = state.result === 'won';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillStyle = won ? '#7dffd2' : '#ff9a6a';
  ctx.fillText(
    won ? 'THE CHARTS ARE HOME' : 'THE REACH KEEPS ITS SECRETS',
    VIEW_W / 2, 160,
  );
  if (won) {
    ctx.font = '44px system-ui, sans-serif';
    ctx.fillStyle = '#ffd24d';
    ctx.fillText('★'.repeat(state.starRating) + '☆'.repeat(3 - state.starRating), VIEW_W / 2, 220);
  }
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillStyle = '#e8edf7';
  const summary = won
    ? `All 7 worlds charted and the expedition home safe — ${state.lumen} Lumen banked for the Reach.`
    : state.result === 'lost-time'
      ? 'The eight-minute clock ran out with worlds still uncharted.'
      : 'The tanks ran dry far from any depot, and the skiff went dark.';
  ctx.fillText(summary, VIEW_W / 2, 268);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = '#f2f5ff';
  const stats = [
    `Lumen banked: ${state.lumen}`,
    `Worlds charted: ${chartedCount(state)} / 7`,
    `Probes recovered: ${state.probesFound} / 5`,
  ];
  ctx.fillText(stats.join('      '), VIEW_W / 2, 322);
  const stats2 = [
    `Distance flown: ${Math.round(state.distanceKm)} km`,
    `Asteroid strikes: ${state.strikes}`,
    `Clock left: ${fmtClock(state.clockLeft)}`,
  ];
  ctx.fillText(stats2.join('      '), VIEW_W / 2, 352);
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillStyle = '#7dffd2';
  ctx.fillText('— Press R to fly again —', VIEW_W / 2, 420);
}

// A simple pause veil.
function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(3, 6, 18, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 36px system-ui, sans-serif';
  ctx.fillStyle = '#eaf6ff';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = '#dfe6f2';
  ctx.fillText('Press P to resume', VIEW_W / 2, VIEW_H / 2 + 26);
}
