// PRIMERA — Living Form v4: every tuning number, colour and name in one
// place. The pitch is 68 by 44 world units, goals on the east and west
// ends. One real second is 0.6 match-minutes: a 150-second game is a full
// 90'. 7-a-side: a keeper, two defenders, two midfielders, two forwards.
// The match is two 45-minute halves; at half-time the teams swap ends.
//
// Living Form: every player carries a form value (0–100, starts 55).
// 70 and up is CONFIDENT, 35 and down is SHAKEN, the rest is STEADY.
// Form moves with match events (see world.js) and bends how a player
// plays: confident feet finish tighter and run harder, shaken feet spray
// the ball and get hunted by the other side's press.
export const PITCH = { length: 68, width: 44, goalWidth: 11, goalHeight: 3.2, goalDepth: 2.4 };
export const MATCH_SECONDS = 150;
export const HALFTIME_AT = 75;
export const HALFTIME_SECONDS = 3.5;
export const STEP = 1 / 60;

export const FORM = { start: 55, confidentAt: 70, shakenAt: 35 };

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

// Sunday league, muddy pitch, part-time everything: every player has a
// day job, and the jobs show on the player card and the debrief.
export const TEAMS = {
  home: {
    id: 'home',
    name: 'MUDDY BOOTS FC',
    short: 'MDB',
    kit: 0x7a4a21,
    kitLight: 0xe8813a,
    shorts: 0x2e2a24,
    socks: 0x7a4a21,
    attackX: 1,
    players: [
      { name: 'Joe Marsh', number: 1, role: 'GK', x: -31, z: 0, job: 'Teacher' },
      { name: 'Ben Hart', number: 2, role: 'DF', x: -22, z: -11, job: 'Carpenter' },
      { name: 'Luke Ash', number: 3, role: 'DF', x: -22, z: 11, job: 'Mechanic' },
      { name: 'Dan Cole', number: 4, role: 'MF', x: -10, z: -7, job: 'Electrician' },
      { name: 'Rob Finn', number: 8, role: 'MF', x: -10, z: 7, job: 'Baker' },
      { name: 'Jack Miller', number: 10, role: 'FW', x: 2, z: -4, captain: true, job: 'Bricklayer' },
      { name: 'Sam Porter', number: 7, role: 'FW', x: 2, z: 6, job: 'Plumber' },
    ],
  },
  away: {
    id: 'away',
    name: 'SUNDAY ROVERS',
    short: 'SUN',
    kit: 0x2456a8,
    kitLight: 0x6ea8ff,
    shorts: 0xf2f0e6,
    socks: 0x2456a8,
    attackX: -1,
    players: [
      { name: 'Sam Reed', number: 1, role: 'GK', x: 31, z: 0, job: 'Nurse' },
      { name: 'Max Webb', number: 2, role: 'DF', x: 22, z: 11, job: 'Painter' },
      { name: 'Leo Grant', number: 3, role: 'DF', x: 22, z: -11, job: 'Chef' },
      { name: 'Chris Doyle', number: 6, role: 'MF', x: 10, z: 7, job: 'Driver' },
      { name: 'Pat Nolan', number: 5, role: 'MF', x: 10, z: -7, job: 'Gardener' },
      { name: 'Tom Reyes', number: 9, role: 'FW', x: -2, z: 4, captain: true, job: 'Postman' },
      { name: 'Alex Quinn', number: 11, role: 'FW', x: -2, z: -6, job: 'Barista' },
    ],
  },
};

// The two referees: one lets the game flow, the other blows for everything.
export const REFEREES = {
  lenient: { name: 'Mr. Harlow', style: 'Lenient', blurb: 'plays advantage', foulChance: 0.12 },
  strict: { name: 'Mr. Briggs', style: 'Strict', blurb: 'cards early', foulChance: 0.35 },
};

// Overcast Sunday morning: grey-blue sky, muted grass chewed up by a
// season of Sunday league, puddles on the mud, wooden stands.
export const PALETTE = {
  skyTop: '#5a6b80',
  skyMid: '#8a97a8',
  skyLow: '#b9c0c8',
  grassA: '#4d7a3e',
  grassB: '#426e37',
  mud: '#6b5233',
  puddle: '#5d6b78',
  line: '#f4f6ee',
  stand: '#6e4f2a',
  crowd: ['#c96f2e', '#3f6fb5', '#7a7a72', '#a83a32', '#d9c27a', '#4d7a3e', '#e8e4d8'],
  floodlight: '#cfd6dd',
  trail: '#fff3c4',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const BEST_KEY = 'primera-living-form.best';
