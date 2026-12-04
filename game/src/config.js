// Starlume — Chart the Ember Reach
// config.js — every number that defines the Reach: the map, the seven
// worlds, the home station, depots, lost probes, the asteroid belt, and
// the tuning of the ship, the scan, the clock and the solar flares.
// Nothing here is read from the network; it is all local data.

export const MAP_W = 3600;
export const MAP_H = 2400;
export const VIEW_W = 1280;
export const VIEW_H = 720;

// An expedition lasts eight minutes of game time.
export const GAME_SECONDS = 480;

// Ship handling: acceleration, steering, drag and the soft speed cap.
export const SHIP = {
  accel: 250,
  turnRate: 2.9,
  brakeDamp: 2.4,
  drag: 0.12,
  maxSpeed: 440,
  radius: 13,
  thrustFuelPerSec: 1.1,
  startFuel: 100,
};

// Scanning: range beyond a world's edge, channel time, fuel cost.
export const SCAN = {
  rangeExtra: 150,
  seconds: 2.0,
  fuelCost: 2,
};

// The seven worlds of the Ember Reach. Lumen rewards rise the further
// a world sits from home, so the full chart is worth 385 Lumen.
export const WORLDS = [
  {
    id: 'virelle', name: 'Virelle', site: 'Glass Reefs',
    x: 580, y: 1480, radius: 96,
    color: '#2fae8f', glow: '47, 174, 143', lumen: 40,
    blurb: 'the reefs hum when the tide turns',
  },
  {
    id: 'kestrel', name: 'Kestrel', site: 'Silent Obelisk',
    x: 1560, y: 520, radius: 108,
    color: '#d96a3b', glow: '217, 106, 59', lumen: 45,
    blurb: 'a black stone, warm to the touch',
  },
  {
    id: 'threnody', name: 'Threnody', site: 'Choir Canyons',
    x: 2180, y: 1020, radius: 86,
    color: '#8f7bd8', glow: '143, 123, 216', lumen: 50,
    blurb: 'the wind sings in four-part harmony',
  },
  {
    id: 'brumal', name: 'Brumal', site: 'Mirror Sea',
    x: 2680, y: 1680, radius: 100,
    color: '#bfe3ea', glow: '191, 227, 234', lumen: 55,
    blurb: 'a frozen ocean still reflecting stars that are gone',
  },
  {
    id: 'ember', name: 'Ember', site: 'Furnace Mouth',
    x: 3080, y: 700, radius: 92,
    color: '#e04a2f', glow: '224, 74, 47', lumen: 60,
    blurb: 'a volcano that breathes light instead of ash',
  },
  {
    id: 'halcyon', name: 'Halcyon', site: 'Halo Rings',
    x: 2380, y: 1980, radius: 128,
    color: '#e8b64c', glow: '232, 182, 76', lumen: 65,
    blurb: 'the rings are singing, and they know our names',
    rings: true,
  },
  {
    id: 'nadir', name: 'Nadir', site: 'Deep Well',
    x: 3220, y: 1300, radius: 80,
    color: '#5a4a8a', glow: '90, 74, 138', lumen: 70,
    blurb: 'the darkest water in the Reach, and it glows',
  },
];

// Home: where the expedition launches from and where the charts must
// be brought back to.
export const HOME = {
  name: 'Solace Station', x: 350, y: 2030, radius: 46, dockRadius: 78,
};

// Fuel depots: drift inside the ring and the tanks refill.
export const DEPOTS = [
  { id: 'depot-a', name: 'Fuel Depot', x: 1050, y: 1950, radius: 95 },
  { id: 'depot-b', name: 'Fuel Depot', x: 2900, y: 1150, radius: 95 },
];

// Five lost survey probes. Each one recovered banks 15 Lumen and
// leaves a line in the ship's log.
export const PROBES = [
  { id: 'K-1', x: 900, y: 1200, note: 'its last photo is a sunrise over Virelle.' },
  { id: 'K-2', x: 1900, y: 700, note: "its log ends mid-sentence — '...the rings are singing'." },
  { id: 'K-3', x: 2500, y: 1400, note: 'its beacon still blinks, patient as a lighthouse.' },
  { id: 'K-4', x: 1500, y: 1800, note: 'its hull is scorched, its data intact.' },
  { id: 'K-5', x: 3050, y: 1750, note: 'it was listening to the Deep Well. It heard something back.' },
];
export const PROBE_LUMEN = 15;
export const PROBE_RADIUS = 65;

// The asteroid belt: a diagonal band of rock the route has to cross.
// Positions are generated from the seeded RNG in state.js.
export const BELT = {
  x0: 1300, y0: 1150, x1: 2750, y1: 1780,
  count: 46, minRadius: 14, maxRadius: 34,
};
export const ASTEROID_STRIKE_FUEL = 3;
export const ASTEROID_IMMUNITY_SEC = 1.2;

// Solar flares arrive on a fixed schedule and push the ship around.
export const FLARES = [
  { at: 90, duration: 12 },
  { at: 210, duration: 12 },
  { at: 330, duration: 12 },
];
export const FLARE_WARNING_SEC = 5;

// Running out of fuel strands the ship unless a depot is in reach.
export const STRANDED_GRACE_SEC = 4;

// Stars: three stars need a full chart (385 Lumen) or near it.
export function starsForLumen(lumen) {
  if (lumen >= 350) return 3;
  if (lumen >= 250) return 2;
  return 1;
}
