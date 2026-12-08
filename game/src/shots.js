// Staged scenes for the four screenshots (?shot=start|play|goal|end).
// Each one puts the match in a real, late-game state the game itself can
// reach, then hands the frame back to main.js, which paints it twice. The
// ball is always in the air or in the net with a seeded trail and its gold
// ring, so the shot that decided the final reads at speed in a still
// frame — and the banners are small top strips that never cover the pitch.
import { PITCH } from './config.js';

const HALF = PITCH.length / 2;

function place(players, team, number, x, z, facing) {
  const p = players.find((q) => q.team === team && q.number === number);
  if (!p) return;
  p.x = x; p.z = z; p.facing = facing; p.vx = 0; p.vz = 0;
}

export function stageShot(name, world, hud) {
  const { state } = world;
  hud.hidePanels();
  const players = state.players;
  const ball = state.ball;
  state.phase = 'play';
  state.phaseTimer = 0;
  state.scorer = null;
  if (ball.owner) ball.owner.hasBall = false;
  ball.owner = null; ball.vx = 0; ball.vz = 0; ball.vy = 0; ball.y = 0.55;

  if (name === 'start') {
    // Kick-off, 00:00: Bima has just released a pass and the ball is in
    // the air on its way to Fajar — live action, no giant banner, the
    // whole pitch and both goals in frame.
    state.scoreHome = 0; state.scoreAway = 0; state.elapsed = 0;
    state.kickoffTeam = 'home';
    world.resetPositions('home');
    state.phase = 'play'; state.elapsed = 0;
    const bima = players.find((p) => p.team === 'home' && p.number === 10);
    const fajar = players.find((p) => p.team === 'home' && p.number === 9);
    if (bima) { bima.hasBall = false; bima.x = -4; bima.z = -2; bima.facing = 0.15; }
    if (fajar) { fajar.x = 12; fajar.z = -5; fajar.facing = 0.1; }
    if (ball.owner) ball.owner.hasBall = false;
    ball.owner = null;
    ball.x = 6; ball.z = -3; ball.y = 2.0; ball.vx = 10; ball.vz = -2; ball.vy = 0;
    state.controlled = bima;
    hud.showBanner('KICK-OFF', 'Final Piala Kampung — Garuda Senja vs Elang Pantai · 7v7, 2 babak 45 menit', 60000);
    return {
      screen: 'play', best: 0,
      trail: [[-4, 0.6, -2], [-1, 1.2, -2.5], [2, 1.8, -2.8], [4, 2.0, -3], [6, 2.0, -3]],
    };
  }
  if (name === 'play') {
    // 87:00, 2–1: Bima has just hit a Tembakan Keras from the edge of the
    // box — the flat rocket is in the air, low and fast, and keeper Yusuf
    // is already starting his dive.
    state.scoreHome = 2; state.scoreAway = 1; state.elapsed = 145; state.half = 2;
    place(players, 'home', 1, -HALF + 3, 0, 0);
    place(players, 'home', 2, 6, -13, 0.3);
    place(players, 'home', 4, 8, 12, 0.3);
    place(players, 'home', 8, 14, -9, 0.2);
    place(players, 'home', 7, 16, 10, 0.2);
    place(players, 'home', 10, 21, -2, 0.1);
    place(players, 'home', 9, 27, 7, 0);
    place(players, 'away', 1, HALF - 3, 1, Math.PI);
    place(players, 'away', 2, 25, 9, Math.PI);
    place(players, 'away', 3, 24, -8, Math.PI);
    place(players, 'away', 6, 16, -6, Math.PI);
    place(players, 'away', 8, 12, 6, Math.PI);
    place(players, 'away', 11, 6, 3, Math.PI);
    place(players, 'away', 7, 2, -9, Math.PI);
    const bima = players.find((p) => p.team === 'home' && p.number === 10);
    bima.stamina = 62;
    bima.hasBall = false; ball.owner = null;
    ball.x = 27; ball.z = 0.5; ball.y = 0.8; ball.vx = 30; ball.vz = 2; ball.vy = 0;
    const yusuf = players.find((p) => p.team === 'away' && p.number === 1);
    yusuf.dive = 0.6; yusuf.diveDir = 1;
    state.controlled = bima;
    state.stats.shotsHome = 8; state.stats.shotsAway = 6;
    state.stats.passesHome = 41; state.stats.passesAway = 35;
    state.stats.tackles = 14; state.stats.saves = 4;
    hud.showBanner('TEMBAKAN KERAS!', 'Tembakan mendatar kencang (B) — Bima menyerang dari kotak penalti', 60000);
    return {
      screen: 'play', best: 0,
      trail: [[21, 0.6, -2], [23, 0.7, -1], [25, 0.75, 0], [26, 0.8, 0.3], [27, 0.8, 0.5]],
    };
  }
  if (name === 'goal') {
    // 89:02, 3–1: the ball is IN the net, past the line, the keeper is
    // flat on the ground mid-dive, and the crowd wave is up — the goal
    // moment itself, not a banner over it.
    state.scoreHome = 3; state.scoreAway = 1; state.elapsed = 148.4; state.half = 2;
    place(players, 'home', 1, -HALF + 3, 0, 0);
    place(players, 'home', 2, 10, -9, 0.3);
    place(players, 'home', 4, 12, 11, 0.3);
    place(players, 'home', 8, 20, 6, 0.2);
    place(players, 'home', 7, 18, -8, 0.2);
    place(players, 'home', 10, 28, 0.5, 0);
    place(players, 'home', 9, 26, 8, 0);
    place(players, 'away', 1, HALF - 1.5, 1.5, Math.PI);
    place(players, 'away', 2, 26, 5, Math.PI);
    place(players, 'away', 3, 24, -6, Math.PI);
    place(players, 'away', 6, 18, -5, Math.PI);
    place(players, 'away', 8, 14, 7, Math.PI);
    place(players, 'away', 11, 10, 3, Math.PI);
    place(players, 'away', 7, 6, -7, Math.PI);
    const yusuf = players.find((p) => p.team === 'away' && p.number === 1);
    yusuf.dive = 1; yusuf.diveDir = 1;
    ball.x = HALF + 0.9; ball.z = 1.5; ball.y = 1.0;
    state.scorer = players.find((p) => p.team === 'home' && p.number === 10);
    state.stats.shotsHome = 10; state.stats.shotsAway = 6;
    state.stats.passesHome = 44; state.stats.passesAway = 37;
    state.stats.tackles = 15; state.stats.saves = 4;
    hud.showBanner('GOOOL! BIMA 89\'', 'Tendangan Melengkung — Garuda Senja 3 — 1 Elang Pantai · the crowd erupts at Tanjung', 60000);
    return {
      screen: 'play', best: 0, goal: true,
      trail: [[25, 1.3, -1], [27, 1.4, -0.2], [29, 1.4, 0.6], [30.8, 1.3, 1.1], [32.2, 1.2, 1.4], [33.4, 1.1, 1.5], [34.9, 1.0, 1.5]],
    };
  }
  // end: the full-time debrief, narrower and lighter so the pitch shows
  // around it.
  state.scoreHome = 3; state.scoreAway = 1; state.elapsed = 150; state.half = 2;
  state.phase = 'fulltime';
  state.scorer = players.find((p) => p.team === 'home' && p.number === 10);
  state.stats.shotsHome = 10; state.stats.shotsAway = 6;
  state.stats.passesHome = 47; state.stats.passesAway = 39;
  state.stats.tackles = 16; state.stats.saves = 5;
  place(players, 'home', 10, 0, 0, 0);
  place(players, 'home', 9, 4, 5, 0);
  place(players, 'away', 11, -6, -4, Math.PI);
  ball.x = 0; ball.z = 0;
  hud.hideBanner();
  hud.showDebrief(state, 0);
  return { screen: 'over', best: 0 };
}
