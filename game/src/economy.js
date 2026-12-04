// Starlume — the expedition clock and the end-of-expedition summary: the
// resource figures the results screen reports.
import { winStars } from './state.js';

export function stepClock(state, dt) {
  if (state.phase !== 'play' || state.paused) return;
  state.timeLeft = Math.max(0, state.timeLeft - dt);
  state.elapsed += dt;
}

export function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function resultsSummary(state) {
  const distanceKm = Math.round(state.stats.distance / 10);
  const base = {
    lumen: state.lumen,
    charted: state.charted,
    probes: state.probesFound,
    distanceKm,
    collisions: state.stats.collisions,
    timeLeft: formatClock(state.timeLeft),
  };
  if (state.result === 'won') {
    return {
      ...base,
      title: 'THE CHARTS ARE HOME',
      stars: winStars(state),
      line: `All 7 worlds charted and the expedition home safe — ${state.lumen} Lumen banked for the Reach.`,
    };
  }
  if (state.result === 'stranded') {
    return {
      ...base,
      title: 'ADRIFT IN THE REACH',
      stars: 0,
      line: `Fuel ran dry with ${state.charted} of 7 worlds charted. The Reach keeps its secrets — this time.`,
    };
  }
  return {
    ...base,
    title: 'THE CLOCK RAN OUT',
    stars: 0,
    line: `The expedition window closed with ${state.charted} of 7 worlds charted and ${state.lumen} Lumen aboard.`,
  };
}
