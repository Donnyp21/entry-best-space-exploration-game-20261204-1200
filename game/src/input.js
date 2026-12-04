// input.js — keyboard and mouse for the skiff. W thrusts, A/D steer,
// S brakes, click sets an autopilot waypoint, E scans, C toggles the
// chart view, P pauses, M mutes, Enter launches, R flies again.
// The module only records intent; the loop acts on it.

export function createInput(canvas, hooks) {
  const keys = {
    thrust: false, left: false, right: false, brake: false,
  };
  let waypoint = null;

  const down = (e) => {
    if (e.repeat) return;
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        keys.thrust = true; e.preventDefault(); break;
      case 'KeyA':
      case 'ArrowLeft':
        keys.left = true; e.preventDefault(); break;
      case 'KeyD':
      case 'ArrowRight':
        keys.right = true; e.preventDefault(); break;
      case 'KeyS':
      case 'ArrowDown':
        keys.brake = true; e.preventDefault(); break;
      case 'KeyE': hooks.onScan(); break;
      case 'KeyC': hooks.onChart(); break;
      case 'KeyP': hooks.onPause(); break;
      case 'KeyM': hooks.onMute(); break;
      case 'Enter': hooks.onStart(); break;
      case 'KeyR': hooks.onRestart(); break;
      default: break;
    }
  };
  const up = (e) => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp': keys.thrust = false; break;
      case 'KeyA':
      case 'ArrowLeft': keys.left = false; break;
      case 'KeyD':
      case 'ArrowRight': keys.right = false; break;
      case 'KeyS':
      case 'ArrowDown': keys.brake = false; break;
      default: break;
    }
  };

  // A click anywhere on the canvas becomes an autopilot waypoint in
  // world coordinates; the hook converts screen to world with the
  // camera, so clicks keep working in the zoomed-out chart view.
  const click = (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
    waypoint = hooks.toWorld(sx, sy);
    hooks.onWaypoint(waypoint);
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('click', click);

  return {
    keys,
    get waypoint() { return waypoint; },
    set waypoint(v) { waypoint = v; },
    detach() {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      canvas.removeEventListener('click', click);
    },
  };
}
