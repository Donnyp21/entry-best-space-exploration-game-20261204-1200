// rng.js — a small seeded random generator (mulberry32) so the starfield,
// the asteroid belt and the nebulae are identical on every run and every
// machine. The game never calls Math.random for world content.

// Make a generator from any integer seed.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A float in [min, max).
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// An integer in [min, max] inclusive.
export function intRange(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// Pick one element of an array.
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// A stable 0..1 wobble for twinkling: same value for the same inputs.
export function wobble(phase, t, speed) {
  return 0.5 + 0.5 * Math.sin(t * speed + phase);
}
