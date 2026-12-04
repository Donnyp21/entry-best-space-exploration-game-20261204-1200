// Starlume — all canvas drawing: the Reach itself (stars, nebulae, worlds),
// the ship, the HUD with its resource figures, the discovery log, and the
// title / results screens. Nothing is loaded from a file: every planet is
// drawn from its own palette in config.js.
import { CONFIG, STATION } from './config.js';
import { formatClock, resultsSummary } from './economy.js';
import { chartedCount } from './state.js';

const W = CONFIG.canvasWidth;
const H = CONFIG.canvasHeight;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function worldToScreen(state, wx, wy) {
  const scale = state.zoomedOut ? 0.32 : 1;
  return {
    x: W / 2 + (wx - state.camera.x) * scale,
    y: H / 2 + (wy - state.camera.y) * scale,
  };
}

export function drawWorlds(ctx, state) {
  const t = state.elapsed;
  for (const world of state.worlds) {
    const p = worldToScreen(state, world.x, world.y);
    const scale = state.zoomedOut ? 0.32 : 1;
    const r = world.radius * scale;
    if (p.x < -r - 80 || p.x > W + r + 80 || p.y < -r - 80 || p.y > H + r + 80) continue;

    // Atmosphere glow: a wide soft halo plus a tighter bright one, drawn
    // behind the body so the planet pops against the starfield even in a
    // small thumbnail.
    const halo = ctx.createRadialGradient(p.x, p.y, r * 0.5, p.x, p.y, r * 2.6);
    halo.addColorStop(0, world.colors.glow + '44');
    halo.addColorStop(1, world.colors.glow + '00');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 2.6, 0, Math.PI * 2);
    ctx.fill();
    const glow = ctx.createRadialGradient(p.x, p.y, r * 0.7, p.x, p.y, r * 1.7);
    glow.addColorStop(0, world.colors.glow + '99');
    glow.addColorStop(1, world.colors.glow + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Body.
    const body = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.35, r * 0.1, p.x, p.y, r);
    body.addColorStop(0, world.colors.land);
    body.addColorStop(0.55, world.colors.sea);
    body.addColorStop(1, shade(world.colors.sea, -40));
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();

    // Surface character, per kind.
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.clip();
    if (world.kind === 'ocean') {
      ctx.fillStyle = world.colors.land;
      for (let i = 0; i < 4; i++) {
        const a = t * 0.02 + i * 1.7;
        ctx.beginPath();
        ctx.ellipse(p.x + Math.cos(a) * r * 0.4, p.y + Math.sin(a * 1.3) * r * 0.45, r * 0.34, r * 0.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (world.kind === 'desert') {
      ctx.strokeStyle = world.colors.glow + 'aa';
      ctx.lineWidth = Math.max(1, r * 0.06);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(p.x, p.y + (i - 1) * r * 0.5, r * 0.8, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    } else if (world.kind === 'storm') {
      ctx.strokeStyle = world.colors.glow + '99';
      ctx.lineWidth = Math.max(1.5, r * 0.09);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r * (0.35 + i * 0.22), t * 0.3 + i, t * 0.3 + i + Math.PI * 1.2);
        ctx.stroke();
      }
    } else if (world.kind === 'ice') {
      ctx.strokeStyle = '#ffffffcc';
      ctx.lineWidth = Math.max(1, r * 0.05);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.9 + 0.4;
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * r * 0.2, p.y + Math.sin(a) * r * 0.2);
        ctx.lineTo(p.x + Math.cos(a + 0.7) * r * 0.95, p.y + Math.sin(a + 0.7) * r * 0.95);
        ctx.stroke();
      }
    } else if (world.kind === 'lava') {
      ctx.strokeStyle = world.colors.glow;
      ctx.lineWidth = Math.max(1.5, r * 0.07);
      ctx.beginPath();
      ctx.moveTo(p.x - r * 0.7, p.y + r * 0.2);
      ctx.lineTo(p.x - r * 0.1, p.y - r * 0.3);
      ctx.lineTo(p.x + r * 0.4, p.y + r * 0.35);
      ctx.lineTo(p.x + r * 0.8, p.y - r * 0.1);
      ctx.stroke();
    } else if (world.kind === 'ringed') {
      ctx.strokeStyle = world.colors.glow + 'bb';
      ctx.lineWidth = Math.max(2, r * 0.1);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = world.colors.land + '88';
      ctx.lineWidth = Math.max(1, r * 0.05);
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, r * 1.45, r * 0.34, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    } else if (world.kind === 'rogue') {
      ctx.fillStyle = world.colors.glow + '33';
      ctx.beginPath();
      ctx.arc(p.x - r * 0.3, p.y - r * 0.3, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Scan-range ring while the ship is close enough to scan.
    const shipD = Math.hypot(state.ship.x - world.x, state.ship.y - world.y);
    if (!world.charted && shipD < CONFIG.scanRange + 60) {
      ctx.strokeStyle = shipD < CONFIG.scanRange ? '#7fe7d2' : '#7fe7d255';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, CONFIG.scanRange * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Scan progress ring.
    if (state.scan && state.scan.worldId === world.id) {
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, (world.radius + 12) * scale, -Math.PI / 2, -Math.PI / 2 + state.scan.progress * Math.PI * 2);
      ctx.stroke();
    }

    // Name label + charted mark. No labels on the title screen: the chart
    // behind the title text stays clean instead of a busy label pile-up.
    // HUD text never drops below 11px, so it stays legible when the shot is
    // shrunk to a contact-sheet thumbnail.
    if (state.phase !== 'title') {
      ctx.font = `600 ${Math.max(12, 15 * scale + 4)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = world.charted ? '#8ff5c8' : '#eaf2ff';
      const label = world.charted ? `✓ ${world.name}` : world.name;
      ctx.fillText(label, p.x, p.y + r + 20);
      if (!world.charted) {
        ctx.font = `${Math.max(11, 11 * scale + 3)}px system-ui, sans-serif`;
        ctx.fillStyle = '#9db8d8';
        ctx.fillText(world.site, p.x, p.y + r + 36);
      }
    }
  }
}

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}

function drawStation(ctx, state) {
  const p = worldToScreen(state, STATION.x, STATION.y);
  const scale = state.zoomedOut ? 0.32 : 1;
  const r = STATION.radius * scale;
  const t = state.elapsed;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(t * 0.15);
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = Math.max(2, 3 * scale);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(2, 5 * scale), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#2c4a6b';
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7fe7d2';
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  // No label on the title screen — same reason as the world labels above.
  if (state.phase !== 'title') {
    ctx.font = `600 ${Math.max(12, 15 * scale + 4)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Solace Station — HOME', p.x, p.y + r + 20);
  }
}

function drawShip(ctx, state) {
  const p = worldToScreen(state, state.ship.x, state.ship.y);
  const scale = state.zoomedOut ? 0.32 : 1;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(state.ship.angle + Math.PI / 2);
  const s = Math.max(0.4, scale);
  // Engine flame.
  if (state.ship.thrusting) {
    const flick = 14 + Math.sin(state.elapsed * 40) * 4;
    ctx.fillStyle = '#ff9a3d';
    ctx.beginPath();
    ctx.moveTo(-5 * s, 12 * s);
    ctx.lineTo(0, (12 + flick) * s);
    ctx.lineTo(5 * s, 12 * s);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart with twin pods — the Starlume survey skiff.
  ctx.fillStyle = '#dfe9f5';
  ctx.beginPath();
  ctx.moveTo(0, -18 * s);
  ctx.lineTo(7 * s, 10 * s);
  ctx.lineTo(3 * s, 7 * s);
  ctx.lineTo(-3 * s, 7 * s);
  ctx.lineTo(-7 * s, 10 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3f6ea8';
  ctx.beginPath();
  ctx.moveTo(0, -18 * s);
  ctx.lineTo(4 * s, 6 * s);
  ctx.lineTo(-4 * s, 6 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7fe7d2';
  ctx.beginPath();
  ctx.arc(0, -6 * s, 3.2 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fa8c8';
  ctx.fillRect(-11 * s, 4 * s, 4 * s, 8 * s);
  ctx.fillRect(7 * s, 4 * s, 4 * s, 8 * s);
  ctx.restore();
}

function drawMinimap(ctx, state) {
  const mw = 210;
  const mh = 140;
  const x0 = W - mw - 16;
  const y0 = H - mh - 16;
  ctx.fillStyle = 'rgba(8, 16, 32, 0.72)';
  roundRect(ctx, x0, y0, mw, mh, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127, 231, 210, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  const sx = mw / CONFIG.worldWidth;
  const sy = mh / CONFIG.worldHeight;
  const dot = (wx, wy) => ({ x: x0 + wx * sx, y: y0 + wy * sy });
  ctx.fillStyle = '#ffd27a';
  const st = dot(STATION.x, STATION.y);
  ctx.beginPath();
  ctx.arc(st.x, st.y, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const world of state.worlds) {
    const p = dot(world.x, world.y);
    ctx.fillStyle = world.charted ? '#8ff5c8' : world.colors.glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, world.charted ? 3.5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const depot of state.depots) {
    if (depot.charges <= 0) continue;
    const p = dot(depot.x, depot.y);
    ctx.fillStyle = '#9db8d8';
    ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
  }
  const ship = dot(state.ship.x, state.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, 6, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#9db8d8';
  ctx.fillText('CHART — C to zoom', x0 + 8, y0 + 14);
}

function drawHud(ctx, state) {
  // Top bar.
  ctx.fillStyle = 'rgba(6, 12, 26, 0.78)';
  ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = '#7fe7d2';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`◆ LUMEN ${state.lumen}`, 18, 36);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#eaf2ff';
  ctx.fillText(`CHARTED ${chartedCount(state)} / 7`, 230, 35);
  // Fuel bar.
  ctx.fillStyle = '#22344f';
  roundRect(ctx, 380, 18, 170, 20, 5);
  ctx.fill();
  const fuelW = 170 * (state.fuel / CONFIG.fuelMax);
  ctx.fillStyle = state.fuel < 25 ? '#ff6b5e' : '#ffb347';
  roundRect(ctx, 380, 18, Math.max(0, fuelW), 20, 5);
  ctx.fill();
  ctx.fillStyle = '#eaf2ff';
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(`FUEL ${Math.round(state.fuel)}`, 388, 33);
  // Clock.
  ctx.fillStyle = state.timeLeft < 60 ? '#ff6b5e' : '#eaf2ff';
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`⏱ ${formatClock(state.timeLeft)}`, W - 18, 36);
  ctx.textAlign = 'left';

  // Objective line under the bar.
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#ffd27a';
  const objective = chartedCount(state) >= 7
    ? 'All worlds charted — dock at Solace Station to bring the charts home!'
    : `Chart the ${7 - chartedCount(state)} remaining world${7 - chartedCount(state) === 1 ? '' : 's'}, then dock home.`;
  ctx.fillText(objective, 18, 78);

  // Discovery log, right side. Height is measured from the wrapped lines
  // so long discoveries never spill out of the panel.
  const lx = W - 348;
  const ly = 92;
  const logLines = [];
  for (const line of state.log.slice(-5)) {
    logLines.push(...wrapLines(ctx, line, 308));
  }
  const logH = 30 + logLines.length * 17;
  ctx.fillStyle = 'rgba(6, 12, 26, 0.72)';
  roundRect(ctx, lx, ly, 332, logH, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127, 231, 210, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillStyle = '#7fe7d2';
  ctx.fillText('▸ SHIP’S LOG — WHAT WAS FOUND', lx + 12, ly + 20);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#d7e4f5';
  logLines.forEach((line, i) => {
    ctx.fillText(line, lx + 12, ly + 42 + i * 17);
  });

  // Flare warning.
  if (state.flare) {
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff9a3d';
    ctx.fillText(state.flare.text, W / 2, 112);
    ctx.textAlign = 'left';
  }

  // Discovery banner.
  if (state.banner && state.elapsed < state.banner.until) {
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(6, 12, 26, 0.7)';
    const bw = ctx.measureText(state.banner.text).width + 48;
    roundRect(ctx, W / 2 - bw / 2, H - 128, bw, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(state.banner.text, W / 2, H - 99);
    ctx.textAlign = 'left';
  }

  // Bottom hint.
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(234, 242, 255, 0.75)';
  ctx.fillText('W thrust · A/D steer · Click to autopilot · E scan · C chart view · P pause · M sound', 18, H - 16);
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 8, 18, 0.82)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7fe7d2';
  ctx.font = '700 64px system-ui, sans-serif';
  ctx.fillText('STARLUME', W / 2, 190);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '600 26px system-ui, sans-serif';
  ctx.fillText('Chart the Ember Reach', W / 2, 232);
  ctx.fillStyle = '#d7e4f5';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText('Seven uncharted worlds. One small survey skiff. Eight minutes of fuel and nerve.', W / 2, 282);
  ctx.fillText('Fly out, scan every world, recover the lost probes — and bring the charts home.', W / 2, 308);
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillStyle = '#eaf2ff';
  const lines = [
    'W / ↑ thrust      A D / ← → steer      Click a world to autopilot there',
    'E scan a world in range      S brake      C chart view      P pause      M sound',
    'Fuel burns when you thrust. Dock at Solace Station or a depot to refuel.',
    'Asteroids hurt. Halcyon pulls. Solar flares shove. The Reach rewards the bold.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 380 + i * 30));
  ctx.fillStyle = '#7fe7d2';
  ctx.font = '700 22px system-ui, sans-serif';
  const pulse = 0.7 + Math.sin(state.elapsed * 3) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText('— Click or press Enter to launch —', W / 2, 560);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

function drawResults(ctx, state) {
  const summary = resultsSummary(state);
  ctx.fillStyle = 'rgba(4, 8, 18, 0.86)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = state.result === 'won' ? '#8ff5c8' : '#ff9a7a';
  ctx.font = '700 44px system-ui, sans-serif';
  ctx.fillText(summary.title, W / 2, 150);
  if (summary.stars > 0) {
    ctx.font = '44px system-ui, sans-serif';
    ctx.fillStyle = '#ffd27a';
    ctx.fillText('★'.repeat(summary.stars) + '☆'.repeat(3 - summary.stars), W / 2, 210);
  }
  ctx.fillStyle = '#d7e4f5';
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText(summary.line, W / 2, 260);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = '#eaf2ff';
  const rows = [
    `Lumen banked: ${summary.lumen}      Worlds charted: ${summary.charted} / 7      Probes recovered: ${summary.probes} / 5`,
    `Distance flown: ${summary.distanceKm} km      Asteroid strikes: ${summary.collisions}      Clock left: ${summary.timeLeft}`,
  ];
  rows.forEach((row, i) => ctx.fillText(row, W / 2, 320 + i * 32));
  ctx.fillStyle = '#7fe7d2';
  ctx.font = '700 20px system-ui, sans-serif';
  const pulse = 0.7 + Math.sin(state.elapsed * 3) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText('— Press R to fly again —', W / 2, 440);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

// Deterministic 0..1 hash — no state, so the starfield is identical on
// every run and in every screenshot.
function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Multi-layered parallax starfield: three depths of stars drift past at
// different fractions of the camera speed, so the Reach feels deep even in
// a still frame and the dark stretches between worlds are never empty.
// Screen-space and wrapped, so it fills every corner of the frame.
function drawParallaxStars(ctx, state) {
  const layers = [
    { count: 90, parallax: 0.12, rMin: 0.6, rMax: 1.1, alpha: 0.45 },
    { count: 60, parallax: 0.3, rMin: 1.0, rMax: 1.7, alpha: 0.65 },
    { count: 36, parallax: 0.55, rMin: 1.4, rMax: 2.3, alpha: 0.9 },
  ];
  const spanX = W + 48;
  const spanY = H + 48;
  for (let l = 0; l < layers.length; l++) {
    const layer = layers[l];
    const ox = (state.camera.x * layer.parallax) % spanX;
    const oy = (state.camera.y * layer.parallax) % spanY;
    for (let i = 0; i < layer.count; i++) {
      const seed = l * 1000 + i * 7;
      let x = hash01(seed) * spanX - ox - 24;
      let y = hash01(seed + 1) * spanY - oy - 24;
      if (x < -24) x += spanX;
      if (y < -24) y += spanY;
      const tw = 0.6 + 0.4 * Math.sin(state.elapsed * 1.2 + hash01(seed + 2) * Math.PI * 2);
      ctx.globalAlpha = layer.alpha * tw;
      ctx.fillStyle = hash01(seed + 3) > 0.75 ? '#ffd9a0' : '#dfe9ff';
      ctx.beginPath();
      ctx.arc(x, y, layer.rMin + hash01(seed + 4) * (layer.rMax - layer.rMin), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function render(ctx, state) {
  ctx.clearRect(0, 0, W, H);
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#050a18');
  bg.addColorStop(1, '#0a1226');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Parallax starfield first, so nebulae and worlds sit on top of it.
  drawParallaxStars(ctx, state);

  // Nebulae, fixed in world space so they parallax with the camera.
  const scale = state.zoomedOut ? 0.32 : 1;
  const nebulae = [
    { x: 700, y: 500, r: 420, color: 'rgba(90, 60, 160, 0.20)' },
    { x: 2900, y: 1800, r: 520, color: 'rgba(30, 110, 120, 0.18)' },
    { x: 1800, y: 2100, r: 380, color: 'rgba(160, 60, 60, 0.14)' },
  ];
  for (const neb of nebulae) {
    const p = worldToScreen(state, neb.x, neb.y);
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, neb.r * scale);
    g.addColorStop(0, neb.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, neb.r * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  // Stars, twinkling on the mission clock.
  for (const star of state.stars) {
    const p = worldToScreen(state, star.x, star.y);
    if (p.x < -4 || p.x > W + 4 || p.y < -4 || p.y > H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(state.elapsed * 1.5 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = star.warm ? '#ffd9a0' : '#dfe9ff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, star.r * (state.zoomedOut ? 0.8 : 1), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Asteroid belt.
  for (const rock of state.asteroids) {
    const p = worldToScreen(state, rock.x, rock.y);
    if (p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H + 30) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#6b7280';
    ctx.beginPath();
    ctx.moveTo(-rock.r * scale, -rock.r * 0.4 * scale);
    ctx.lineTo(-rock.r * 0.4 * scale, -rock.r * scale);
    ctx.lineTo(rock.r * 0.7 * scale, -rock.r * 0.7 * scale);
    ctx.lineTo(rock.r * scale, rock.r * 0.3 * scale);
    ctx.lineTo(rock.r * 0.2 * scale, rock.r * scale);
    ctx.lineTo(-rock.r * 0.8 * scale, rock.r * 0.6 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a93a3';
    ctx.beginPath();
    ctx.arc(-rock.r * 0.2 * scale, -rock.r * 0.2 * scale, rock.r * 0.3 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Waypoint marker.
  if (state.waypoint) {
    const p = worldToScreen(state, state.waypoint.x, state.waypoint.y);
    const ship = worldToScreen(state, state.ship.x, state.ship.y);
    ctx.strokeStyle = 'rgba(127, 231, 210, 0.5)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#7fe7d2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x - 14, p.y);
    ctx.lineTo(p.x + 14, p.y);
    ctx.moveTo(p.x, p.y - 14);
    ctx.lineTo(p.x, p.y + 14);
    ctx.stroke();
  }

  // Depots. Off-screen depots are skipped entirely so their labels can
  // never bleed in from past the screen edge.
  for (const depot of state.depots) {
    if (depot.charges <= 0) continue;
    const p = worldToScreen(state, depot.x, depot.y);
    if (p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) continue;
    const blink = 0.6 + 0.4 * Math.sin(state.elapsed * 2.5);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#9db8d8';
    ctx.fillRect(p.x - 8, p.y - 8, 16, 16);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#9db8d8';
    ctx.lineWidth = 2;
    ctx.strokeRect(p.x - 12, p.y - 12, 24, 24);
    // No label on the title screen — same reason as the world labels.
    if (state.phase !== 'title') {
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#9db8d8';
      ctx.fillText(`${depot.name} · FUEL ×${depot.charges}`, p.x, p.y + 30);
      ctx.textAlign = 'left';
    }
  }

  // Lost probes, blinking softly.
  for (const probe of state.probes) {
    if (probe.found) continue;
    const p = worldToScreen(state, probe.x, probe.y);
    const blink = 0.5 + 0.5 * Math.sin(state.elapsed * 3 + probe.x);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  drawWorlds(ctx, state);
  drawStation(ctx, state);
  if (state.phase !== 'title') drawShip(ctx, state);
  if (!state.zoomedOut) drawMinimap(ctx, state);

  if (state.phase === 'play' || state.phase === 'results') drawHud(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'results') drawResults(ctx, state);
  if (state.paused && state.phase === 'play') {
    ctx.fillStyle = 'rgba(4, 8, 18, 0.6)';
    ctx.fillRect(0, 0, W, H);
    ctx.font = '700 36px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#eaf2ff';
    ctx.fillText('PAUSED — press P to resume', W / 2, H / 2);
    ctx.textAlign = 'left';
  }
}
