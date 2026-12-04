// Starlume — keyboard and mouse input: manual flight, click-to-autopilot,
// scanning, chart view, pause, sound, and the title/results keys.
import { CONFIG } from './config.js';
import { tryStartScan } from './scan.js';
import { audio } from './audio.js';

export function createInput(state, canvas, onRestart) {
  const input = { thrust: false, left: false, right: false, brake: false };

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const sx = ((clientX - rect.left) / rect.width) * CONFIG.canvasWidth;
    const sy = ((clientY - rect.top) / rect.height) * CONFIG.canvasHeight;
    const scale = state.zoomedOut ? 0.32 : 1;
    return {
      x: state.camera.x + (sx - CONFIG.canvasWidth / 2) / scale,
      y: state.camera.y + (sy - CONFIG.canvasHeight / 2) / scale,
    };
  }

  function startGame() {
    if (state.phase !== 'title') return;
    state.phase = 'play';
    audio.unlock();
    audio.click();
  }

  function handleKeyDown(event) {
    const key = event.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(key)) {
      event.preventDefault();
    }
    if (state.phase === 'title' && (key === 'Enter' || key === 'Space')) {
      startGame();
      return;
    }
    if (state.phase === 'results' && key === 'KeyR') {
      onRestart();
      return;
    }
    if (key === 'KeyW' || key === 'ArrowUp') input.thrust = true;
    if (key === 'KeyA' || key === 'ArrowLeft') input.left = true;
    if (key === 'KeyD' || key === 'ArrowRight') input.right = true;
    if (key === 'KeyS' || key === 'ArrowDown') input.brake = true;
    if (key === 'KeyE' && state.phase === 'play' && !event.repeat) {
      tryStartScan(state);
      audio.scanStart();
    }
    if (key === 'KeyC' && !event.repeat) {
      state.zoomedOut = !state.zoomedOut;
      audio.click();
    }
    if (key === 'KeyP' && !event.repeat && state.phase === 'play') {
      state.paused = !state.paused;
      audio.click();
    }
    if (key === 'KeyM' && !event.repeat) {
      state.sound = !state.sound;
      if (!state.sound) audio.thrustStop();
    }
  }

  function handleKeyUp(event) {
    const key = event.code;
    if (key === 'KeyW' || key === 'ArrowUp') input.thrust = false;
    if (key === 'KeyA' || key === 'ArrowLeft') input.left = false;
    if (key === 'KeyD' || key === 'ArrowRight') input.right = false;
    if (key === 'KeyS' || key === 'ArrowDown') input.brake = false;
  }

  function handleClick(event) {
    audio.unlock();
    if (state.phase === 'title') {
      startGame();
      return;
    }
    if (state.phase !== 'play' || state.paused) return;
    const world = screenToWorld(event.clientX, event.clientY);
    // Clicking near a world sets the waypoint on it; anywhere else, on the point.
    let target = world;
    for (const w of state.worlds) {
      if (Math.hypot(w.x - world.x, w.y - world.y) < w.radius + 60) {
        target = { x: w.x, y: w.y };
        break;
      }
    }
    state.waypoint = target;
    audio.click();
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  canvas.addEventListener('click', handleClick);

  return input;
}
