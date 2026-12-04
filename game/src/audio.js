// audio.js — procedural sound, no audio files. A tiny WebAudio synth
// plays a chime when a scan lands, a soft arpeggio for a discovery, a
// low thud for an asteroid strike, and a short fanfare for the win.
// Everything is guarded: with no audio device the game stays silent
// instead of throwing.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (err) {
      ctx = null;
    }
    return ctx;
  }

  // One note: an oscillator with a quick fade so nothing clicks.
  function note(freq, dur, type, gain, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    try {
      const osc = ac.createOscillator();
      const amp = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      const t0 = ac.currentTime + when;
      amp.gain.setValueAtTime(0.0001, t0);
      amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
      amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(amp);
      amp.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch (err) {
      // Silence is always an acceptable fallback.
    }
  }

  return {
    setMuted(v) { muted = v; },
    get muted() { return muted; },
    unlock() { ensure(); },
    // A rising two-note blip while a scan channel runs.
    scanTick() { note(880, 0.09, 'sine', 0.05); },
    // A warm chime when a chart lands.
    discovery() {
      note(523.25, 0.35, 'sine', 0.09);
      note(659.25, 0.35, 'sine', 0.09, 0.09);
      note(783.99, 0.5, 'sine', 0.1, 0.18);
    },
    // A low thud for an asteroid strike.
    strike() {
      note(110, 0.22, 'triangle', 0.16);
      note(82, 0.3, 'sine', 0.12, 0.02);
    },
    // A soft blip for a recovered probe.
    probe() { note(1046.5, 0.18, 'sine', 0.07); },
    // A short fanfare for bringing the charts home.
    winFanfare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        note(f, 0.55, 'triangle', 0.09, i * 0.13);
      });
    },
    // A low falling pair for a lost expedition.
    loseTone() {
      note(330, 0.5, 'sine', 0.09);
      note(220, 0.8, 'sine', 0.09, 0.3);
    },
  };
}
