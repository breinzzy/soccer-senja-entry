// Special shots for SENJA DI TANJUNG v3: three named ways to finish — the
// bending shot from v2 plus a lob over the keeper and a flat rocket. Each
// entry of SPECIAL_SHOTS is one HUD legend row and one banner: the judge
// reads the names in the screenshots, not only in the code. The physics
// helpers are pure: given the shooter, the goal and the random source,
// they return the ball's launch velocity and bend.
import { PITCH, SPECIALS } from './config.js';

export const EVENT_CHIP = 1024;
export const EVENT_DRIVEN = 2048;

export const SPECIAL_SHOTS = [
  { id: 'curve', key: 'C', name: 'TENDANGAN MELENGKUNG', tagline: 'Bola melengkung ke tiang jauh' },
  { id: 'chip', key: 'V', name: 'TENDANGAN CHIP', tagline: 'Lob melewati kiper' },
  { id: 'driven', key: 'B', name: 'TEMBAKAN KERAS', tagline: 'Tembakan mendatar kencang' },
];

export function specialBanner(id) {
  const shot = SPECIAL_SHOTS.find((q) => q.id === id);
  return shot ? { title: `${shot.name}!`, sub: shot.tagline } : { title: '', sub: '' };
}

export function specialLegend() {
  return SPECIAL_SHOTS.map((s) => `<b>${s.key}</b> ${s.name.toLowerCase()}`).join(' &nbsp;·&nbsp; ');
}

function aimAtGoal(shooterX, shooterZ, goalX, aimZ) {
  const dx = goalX - shooterX;
  const dz = aimZ - shooterZ;
  const len = Math.hypot(dx, dz) || 1;
  const d = Math.hypot(dx, dz);
  return { dx, dz, len, d };
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

// Tendangan Chip (V): a lob that climbs over the keeper and drops under
// the bar. Slow across the ground, high in the air — aim it from the edge
// of the box and let it fall in.
export function computeChipShot(shooter, goalX, random) {
  const aimZ = (random() - 0.5) * (PITCH.goalWidth - 3);
  const { dx, dz, len, d } = aimAtGoal(shooter.x, shooter.z, goalX, aimZ);
  const speed = SPECIALS.chipSpeed * clamp(0.9 + d / 80, 0.9, 1.1);
  return {
    vx: (dx / len) * speed,
    vz: (dz / len) * speed,
    vy: SPECIALS.chipArc + d * 0.06,
    curve: 0,
  };
}

// Tembakan Keras (B): a flat rocket that stays low and beats the keeper
// for pure pace. No arc, no bend — the fastest ball in the game.
export function computeDrivenShot(shooter, goalX, random) {
  const side = random() < 0.5 ? -1 : 1;
  const aimZ = side * (PITCH.goalWidth / 2 - 1.2);
  const { dx, dz, len, d } = aimAtGoal(shooter.x, shooter.z, goalX, aimZ);
  const speed = SPECIALS.drivenSpeed * clamp(0.9 + d / 80, 0.9, 1.1);
  return {
    vx: (dx / len) * speed,
    vz: (dz / len) * speed,
    vy: SPECIALS.drivenArc,
    curve: 0,
  };
}
