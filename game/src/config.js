// SENJA DI TANJUNG v2 — every tuning number, colour and name in one place.
// The pitch is 68 by 44 world units, goals on the east and west ends.
// One real second is 0.6 match-minutes: a 150-second game is a full 90'.
// v2 is 7-a-side: a keeper, two defenders, two midfielders, two forwards.
// The match is two 45-minute halves; at half-time the teams swap ends.
export const PITCH = { length: 68, width: 44, goalWidth: 11, goalHeight: 3.2, goalDepth: 2.4 };
export const MATCH_SECONDS = 150;
export const HALFTIME_AT = 75;
export const HALFTIME_SECONDS = 3.5;
export const STEP = 1 / 60;

export const PLAYER = {
  speed: 9.2,
  sprintSpeed: 12.6,
  dribbleSpeed: 7.6,
  runSpeed: 12.2,
  radius: 0.85,
  staminaMax: 100,
  sprintDrain: 26,
  staminaRegen: 13,
  tackleRange: 1.5,
};

export const BALL = {
  radius: 0.55,
  friction: 0.55,
  passSpeed: 17,
  shootSpeed: 26,
  maxShotArc: 3.4,
  gravity: 18,
  curveRate: 0.62,
  curveShotSpeed: 24,
  curveShotArc: 4.6,
};

// v3 special shots (see src/specials.js): chip lobs over the keeper, the
// driven shot is the fastest flat ball in the game.
export const SPECIALS = {
  chipSpeed: 20,
  chipArc: 9,
  drivenSpeed: 32,
  drivenArc: 0.9,
};

export const TEAMS = {
  home: {
    id: 'home',
    name: 'GARUDA SENJA',
    short: 'GSJ',
    kit: 0xd9382b,
    kitLight: 0xff6a3d,
    shorts: 0x1d2a4a,
    socks: 0xd9382b,
    attackX: 1,
    players: [
      { name: 'Raka', number: 1, role: 'GK', x: -31, z: 0 },
      { name: 'Joko', number: 2, role: 'DF', x: -22, z: -11 },
      { name: 'Dedi', number: 4, role: 'DF', x: -22, z: 11 },
      { name: 'Agus', number: 8, role: 'MF', x: -10, z: -7 },
      { name: 'Rian', number: 7, role: 'MF', x: -10, z: 7 },
      { name: 'Bima', number: 10, role: 'FW', x: 2, z: -4, captain: true },
      { name: 'Fajar', number: 9, role: 'FW', x: 2, z: 6 },
    ],
  },
  away: {
    id: 'away',
    name: 'ELANG PANTAI',
    short: 'ELP',
    kit: 0x0e7d7b,
    kitLight: 0x2fd4c8,
    shorts: 0xf2f0e6,
    socks: 0x0e7d7b,
    attackX: -1,
    players: [
      { name: 'Yusuf', number: 1, role: 'GK', x: 31, z: 0 },
      { name: 'Bagas', number: 2, role: 'DF', x: 22, z: 11 },
      { name: 'Rizky', number: 3, role: 'DF', x: 22, z: -11 },
      { name: 'Ilham', number: 6, role: 'MF', x: 10, z: 7 },
      { name: 'Eko', number: 8, role: 'MF', x: 10, z: -7 },
      { name: 'Dimas', number: 11, role: 'FW', x: -2, z: 4 },
      { name: 'Sandi', number: 7, role: 'FW', x: -2, z: -6 },
    ],
  },
};

export const PALETTE = {
  skyTop: '#2b3a6e',
  skyMid: '#e8804a',
  skyLow: '#f7b267',
  grassA: '#2f9e4f',
  grassB: '#2a8f47',
  line: '#f4f6ee',
  stand: '#7a5230',
  crowd: ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f4f6ee', '#ff9f1c'],
  floodlight: '#fff3c4',
  trail: '#fff3c4',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const BEST_KEY = 'senja-di-tanjung.best';
