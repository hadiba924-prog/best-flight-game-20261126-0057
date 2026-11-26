// Cinder Peak Courier — config.js
// One clear job: every tunable number, place and mission definition in one place.

const CPC = {};

// --- world scale (1 unit is about 1 metre) ---
CPC.ISLAND_RADIUS = 950;
CPC.SEA_LEVEL = 0;
CPC.VOLCANO = { x: -180, z: -260, height: 210, crater: 55 };
CPC.TOWN = { x: 430, z: 240, count: 42 };

// --- runways: name, centre, heading (deg, 0 = north / -z), length, width ---
CPC.RUNWAYS = [
  { id: 'main', name: 'Ember Bay', x: 430, z: 430, heading: 90, length: 260, width: 26 },
  { id: 'north', name: 'Ash Ridge', x: -420, z: -560, heading: 20, length: 220, width: 22 },
  { id: 'south', name: 'Palm South', x: 120, z: 640, heading: 340, length: 230, width: 22 },
];

// --- ring run course: 8 glowing rings around the island ---
CPC.RINGS = [
  { x: 430, y: 70, z: 300 },
  { x: 640, y: 90, z: -80 },
  { x: 380, y: 120, z: -480 },
  { x: -120, y: 150, z: -520 },
  { x: -520, y: 110, z: -260 },
  { x: -620, y: 80, z: 180 },
  { x: -260, y: 70, z: 520 },
  { x: 180, y: 60, z: 560 },
];
CPC.RING_RADIUS = 26;

// --- flight model tuning ---
CPC.MAX_SPEED = 95;        // units / s at full throttle
CPC.MIN_FLY_SPEED = 26;    // below this the wing stops lifting and she sinks
CPC.ACCEL = 14;            // speed change per second toward throttle target
CPC.PITCH_RATE = 0.55;     // rad / s at full stick
CPC.ROLL_RATE = 1.15;      // rad / s at full stick
CPC.TURN_FROM_BANK = 0.55; // heading change per second per radian of bank
CPC.YAW_RATE = 0.28;       // rudder, rad / s
CPC.CLIMB_FROM_PITCH = 1.0;
CPC.SINK_RATE = 9;         // sink when stalled or idle
CPC.BRAKE_RATE = 26;       // airbrake deceleration

// --- fuel and damage ---
CPC.FUEL_MAX = 100;
CPC.FUEL_DRAIN = 0.55;     // per second at full throttle
CPC.FUEL_DRAIN_IDLE = 0.12;
CPC.DAMAGE_HARD_HIT = 34;  // hard ground hit
CPC.DAMAGE_SCRAPE = 12;    // rough touchdown
CPC.DAMAGE_MAX = 100;

// --- missions ---
CPC.MISSIONS = [
  {
    id: 'rings',
    name: 'Ring Run',
    tag: 'RACE THE SUN',
    blurb: 'Thread all 8 sunset rings around Cinder Peak before the clock runs out. Smooth turns win — every wobble costs seconds.',
    goal: 'Fly through all 8 rings in order.',
  },
  {
    id: 'hop',
    name: 'Island Hop',
    tag: 'THREE LANDINGS',
    blurb: 'Airmail run: touch down gently on Ember Bay, Ash Ridge and Palm South. Land slow, level and on the strip — a hard arrival bends the airframe.',
    goal: 'Land on all 3 airstrips in order.',
  },
  {
    id: 'storm',
    name: 'Storm Cargo',
    tag: 'LOW FUEL · ROUGH AIR',
    blurb: 'One crate of medicine, half a tank, and a storm cell sitting over the south coast. Nurse the throttle, ride the gusts, put her down soft at Palm South.',
    goal: 'Deliver the cargo to Palm South with fuel to spare.',
  },
];

// --- scoring ---
CPC.SCORE_RING = 250;
CPC.SCORE_LANDING = 400;
CPC.SCORE_DELIVERY = 900;
CPC.TIME_BONUS_RATE = 6;   // points per second under par, ring run par 240 s

// --- sunset palette (one coherent low-poly look) ---
CPC.PALETTE = {
  skyTop: 0x2b1e5e,
  skyMid: 0xb64a6b,
  skyLow: 0xff9a52,
  sun: 0xffd27a,
  sea: 0x27355e,
  seaSun: 0xe26a4f,
  sand: 0xe8c98a,
  grass: 0x5d8a4a,
  rock: 0x7d5a48,
  ash: 0x54423a,
  townRoof: 0xc96a4a,
  planeCream: 0xf2e6c8,
  planeTeal: 0x2e7f86,
  planeOrange: 0xe8703a,
};

// --- keyboard map (also shown on the start screen) ---
CPC.KEY_HELP = [
  ['↑ / ↓', 'Pitch down / up'],
  ['← / →', 'Bank left / right'],
  ['A / D', 'Rudder (yaw)'],
  ['W / S', 'Throttle up / down'],
  ['Shift / Ctrl', 'Full / idle throttle'],
  ['Space', 'Airbrake'],
  ['C', 'Chase / cockpit camera'],
  ['M', 'Mute sound'],
  ['P', 'Pause'],
  ['R', 'Restart sortie'],
];
