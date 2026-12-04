// Starlume — Chart the Ember Reach: tuning, world layout and fiction.
// Every number the game balances on lives here, so a single read shows the
// whole design: seven worlds, one home station, two fuel depots, a drifting
// asteroid belt, five lost probes, and an eight-minute expedition clock.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  worldWidth: 3600,
  worldHeight: 2400,
  missionSeconds: 480, // 8:00 on the expedition clock
  shipRadius: 14,
  thrustAccel: 150, // world units per second squared
  maxSpeed: 270,
  drag: 0.10, // gentle space drag so the ship settles
  turnRate: 3.4, // radians per second
  fuelMax: 100,
  thrustBurn: 3.2, // fuel per second of thrust
  scanCost: 2,
  scanRange: 150, // must be this close to a world's centre to scan
  scanSeconds: 2.5,
  collisionCost: 3,
  stationDockRange: 110,
  stationDockSpeed: 45,
  stationRefuelRate: 25, // fuel per second while docked
  depotRange: 90,
  depotFuel: 50, // fuel per depot charge
  depotCharges: 2,
  probeRadius: 16,
  probeLumen: 15,
  halcyonGravityRange: 520,
  halcyonGravityPull: 26,
  asteroidCount: 64,
  beltCentre: { x: 1800, y: 1200 },
  beltInner: 640,
  beltOuter: 940,
  stars: 3, // win stars: lumen >= 300 / 200 / else
};

// The seven worlds of the Ember Reach. Each has one site worth reaching, a
// discovery line for the log, and a lumen value for charting it. Names, art
// and stories are original to this game.
export const WORLDS = [
  {
    id: 'virelle', name: 'Virelle', kind: 'ocean',
    x: 900, y: 640, radius: 62,
    colors: { sea: '#1d7f8c', land: '#3fb98a', glow: '#7fe7d2' },
    site: 'the Glass Reefs',
    discovery: 'Glass Reefs of Virelle — reefs that sing when the tide turns. +40 Lumen.',
    lumen: 40,
  },
  {
    id: 'kestrel', name: 'Kestrel', kind: 'desert',
    x: 1520, y: 470, radius: 54,
    colors: { sea: '#b3542e', land: '#e08a4c', glow: '#ffc27a' },
    site: 'the Silent Obelisk',
    discovery: 'Silent Obelisk of Kestrel — a black monolith, warm to the touch, older than the Reach. +45 Lumen.',
    lumen: 45,
  },
  {
    id: 'threnody', name: 'Threnody', kind: 'storm',
    x: 2120, y: 780, radius: 58,
    colors: { sea: '#6a3fb0', land: '#a06ad8', glow: '#d9a7ff' },
    site: 'the Choir Canyons',
    discovery: 'Choir Canyons of Threnody — wind through the canyons hums in four-part harmony. +50 Lumen.',
    lumen: 50,
  },
  {
    id: 'brumal', name: 'Brumal', kind: 'ice',
    x: 2820, y: 560, radius: 56,
    colors: { sea: '#bfe6f2', land: '#e8f6fb', glow: '#9fd8ff' },
    site: 'the Mirror Sea',
    discovery: 'Mirror Sea of Brumal — a frozen ocean so still it reflects stars that are not there yet. +55 Lumen.',
    lumen: 55,
  },
  {
    id: 'ember', name: 'Ember', kind: 'lava',
    x: 3230, y: 1420, radius: 60,
    colors: { sea: '#8c1d12', land: '#e0562e', glow: '#ffb347' },
    site: 'the Furnace Mouth',
    discovery: 'Furnace Mouth of Ember — a volcano that breathes out light instead of ash. +60 Lumen.',
    lumen: 60,
  },
  {
    id: 'halcyon', name: 'Halcyon', kind: 'ringed',
    x: 2380, y: 1840, radius: 92,
    colors: { sea: '#c98f3d', land: '#e8c07a', glow: '#ffe9a8' },
    site: 'the Halo Rings',
    discovery: 'Halo Rings of Halcyon — ice in the rings spells out a star chart in a dead language. +70 Lumen.',
    lumen: 70,
  },
  {
    id: 'nadir', name: 'Nadir', kind: 'rogue',
    x: 880, y: 1920, radius: 48,
    colors: { sea: '#2a2f45', land: '#4d5578', glow: '#8f9bd8' },
    site: 'the Quiet Beacon',
    discovery: 'Quiet Beacon of Nadir — a lighthouse that has been flashing the same three notes for a thousand years. +65 Lumen.',
    lumen: 65,
  },
];

export const STATION = {
  name: 'Solace Station', x: 400, y: 1200, radius: 46,
};

export const DEPOTS = [
  { id: 'depot-a', name: 'Depot Anselm', x: 1620, y: 1620 },
  { id: 'depot-b', name: 'Depot Brine', x: 3050, y: 1020 },
];

// Five lost survey probes, drifting between the worlds. Flying through one
// recovers its black box: +15 Lumen and a log line each.
export const PROBES = [
  { id: 'probe-1', x: 1250, y: 1050, note: 'Recovered probe K-1: its last photo is a sunrise over Virelle. +15 Lumen.' },
  { id: 'probe-2', x: 1900, y: 1250, note: 'Recovered probe K-2: its log ends mid-sentence — "...the rings are singing". +15 Lumen.' },
  { id: 'probe-3', x: 2650, y: 1150, note: 'Recovered probe K-3: star charts, hand-annotated, signed "M." +15 Lumen.' },
  { id: 'probe-4', x: 1450, y: 1850, note: 'Recovered probe K-4: a pressed flower from a world with no flowers. +15 Lumen.' },
  { id: 'probe-5', x: 2950, y: 1650, note: 'Recovered probe K-5: a lullaby recorded in a language nobody speaks. +15 Lumen.' },
];

export const CONTROLS_TEXT = [
  'W / Up — thrust      A D / Left Right — steer',
  'Click a world — fly there (autopilot)      E — scan a world in range',
  'S / Down — brake      M — sound      P — pause',
  'Chart all 7 worlds, then dock home at Solace Station before the clock runs out.',
];
