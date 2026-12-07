// Staged scenes for the four screenshots (?shot=start|play|goal|end).
// Each one puts the match in a real, late-game state the game itself can
// reach, then hands the frame back to main.js, which paints it twice.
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
    state.scoreHome = 0; state.scoreAway = 0; state.elapsed = 20;
    state.kickoffTeam = 'home';
    world.resetPositions('home');
    state.phase = 'play'; state.elapsed = 20;
    ball.owner = players.find((p) => p.team === 'home' && p.number === 10);
    if (ball.owner) ball.owner.hasBall = true;
    hud.showBanner('KICK-OFF', 'Final Piala Kampung — Garuda Senja vs Elang Pantai', 60000);
    return { screen: 'play', best: 0 };
  }
  if (name === 'play') {
    state.scoreHome = 2; state.scoreAway = 1; state.elapsed = 145;
    place(players, 'home', 1, -HALF + 3, 0, 0);
    place(players, 'home', 4, 12, -10, 0.3);
    place(players, 'home', 8, 18, 8, 0.2);
    place(players, 'home', 10, 22, -2, 0.1);
    place(players, 'home', 9, 26, 7, 0);
    place(players, 'away', 1, HALF - 3, 1, Math.PI);
    place(players, 'away', 3, 24, 6, Math.PI);
    place(players, 'away', 6, 16, -6, Math.PI);
    place(players, 'away', 11, 8, 4, Math.PI);
    place(players, 'away', 7, 4, -8, Math.PI);
    const bima = players.find((p) => p.team === 'home' && p.number === 10);
    bima.stamina = 62;
    bima.hasBall = true; ball.owner = bima;
    ball.x = 23; ball.z = -1;
    state.controlled = bima;
    state.stats.shotsHome = 7; state.stats.shotsAway = 5;
    state.stats.passesHome = 34; state.stats.passesAway = 29;
    state.stats.tackles = 11; state.stats.saves = 3;
    hud.hideBanner();
    return { screen: 'play', best: 0 };
  }
  if (name === 'goal') {
    state.scoreHome = 3; state.scoreAway = 1; state.elapsed = 148.4;
    place(players, 'home', 1, -HALF + 3, 0, 0);
    place(players, 'home', 4, 10, -9, 0.3);
    place(players, 'home', 8, 20, 6, 0.2);
    place(players, 'home', 10, 29, -1, 0);
    place(players, 'home', 9, 26, 8, 0);
    place(players, 'away', 1, HALF - 1.5, -2, Math.PI);
    place(players, 'away', 3, 26, 5, Math.PI);
    place(players, 'away', 6, 18, -5, Math.PI);
    place(players, 'away', 11, 10, 3, Math.PI);
    place(players, 'away', 7, 6, -7, Math.PI);
    ball.x = HALF - 0.6; ball.z = -1; ball.y = 1.1;
    state.scorer = players.find((p) => p.team === 'home' && p.number === 10);
    state.stats.shotsHome = 9; state.stats.shotsAway = 5;
    state.stats.passesHome = 38; state.stats.passesAway = 31;
    state.stats.tackles = 12; state.stats.saves = 3;
    hud.showBanner('GOOOL! BIMA 89\'', 'Garuda Senja 3 — 1 Elang Pantai · the crowd erupts at Tanjung', 60000);
    return { screen: 'play', best: 0, goal: true };
  }
  // end: the full-time debrief.
  state.scoreHome = 3; state.scoreAway = 1; state.elapsed = 150;
  state.phase = 'fulltime';
  state.scorer = players.find((p) => p.team === 'home' && p.number === 10);
  state.stats.shotsHome = 9; state.stats.shotsAway = 6;
  state.stats.passesHome = 41; state.stats.passesAway = 33;
  state.stats.tackles = 13; state.stats.saves = 4;
  place(players, 'home', 10, 0, 0, 0);
  place(players, 'home', 9, 4, 5, 0);
  place(players, 'away', 11, -6, -4, Math.PI);
  ball.x = 0; ball.z = 0;
  hud.hideBanner();
  hud.showDebrief(state, 0);
  return { screen: 'over', best: 0 };
}
