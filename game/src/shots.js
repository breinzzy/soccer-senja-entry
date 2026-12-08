// Staged scenes for the four screenshots (?shot=start|play|goal|end).
// Each one puts the match in a real, late-game state the game itself can
// reach, then hands the frame back to main.js, which paints it twice. The
// ball is always in the air or in the net with a seeded trail and its gold
// ring, so the shot that decided the final reads at speed in a still
// frame — and the banners are small top strips that never cover the pitch.
// Living Form is staged, not faked: each scene sets real form values on
// the players, so the Form panel, the mood pills and the "WANTS IT!"
// callout all paint from the same state the game plays with.
import { PITCH } from './config.js';

const HALF = PITCH.length / 2;

function place(players, team, number, x, z, facing) {
  const p = players.find((q) => q.team === team && q.number === number);
  if (!p) return;
  p.x = x; p.z = z; p.facing = facing; p.vx = 0; p.vz = 0;
}

function setForm(players, team, number, form) {
  const p = players.find((q) => q.team === team && q.number === number);
  if (p) p.form = form;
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
    // Kick-off, 00:00: Jack has just released a pass and the ball is in
    // the air on its way to Sam — live action, no giant banner, the whole
    // pitch and both goals in frame, and the Form panel already reads:
    // Sam Porter CONFIDENT (74), Max Webb SHAKEN (30).
    state.scoreHome = 0; state.scoreAway = 0; state.elapsed = 0;
    state.kickoffTeam = 'home';
    world.resetPositions('home');
    state.phase = 'play'; state.elapsed = 0;
    setForm(players, 'home', 10, 68);
    setForm(players, 'home', 7, 74);
    setForm(players, 'away', 2, 30);
    state.formFeed = 'Sam Porter is CONFIDENT — watch his runs';
    const jack = players.find((p) => p.team === 'home' && p.number === 10);
    const sam = players.find((p) => p.team === 'home' && p.number === 7);
    if (jack) { jack.hasBall = false; jack.x = -4; jack.z = -2; jack.facing = 0.15; }
    if (sam) { sam.x = 12; sam.z = -5; sam.facing = 0.1; }
    if (ball.owner) ball.owner.hasBall = false;
    ball.owner = null;
    ball.x = 6; ball.z = -3; ball.y = 2.0; ball.vx = 10; ball.vz = -2; ball.vy = 0;
    state.controlled = jack;
    hud.showBanner('KICK-OFF', 'Sunday League Cup Final — Muddy Boots FC vs Sunday Rovers · Living Form is live', 60000);
    return {
      screen: 'play', best: 0,
      trail: [[-4, 0.6, -2], [-1, 1.2, -2.5], [2, 1.8, -2.8], [4, 2.0, -3], [6, 2.0, -3]],
    };
  }
  if (name === 'play') {
    // 87:00, 2–1: Jack Miller is CONFIDENT (84) and on a run in behind —
    // the gold "WANTS IT!" callout floats over him — while Max Webb is
    // SHAKEN (28) and Dan Cole is pressing him. Jack has just hit a Power
    // Strike from the edge of the box: the flat rocket is in the air, low
    // and fast, and keeper Sam Reed is already starting his dive.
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
    const jack = players.find((p) => p.team === 'home' && p.number === 10);
    jack.stamina = 62;
    jack.form = 84;
    jack.running = true;
    jack.hasBall = false; ball.owner = null;
    setForm(players, 'home', 7, 72);
    setForm(players, 'away', 2, 28);
    setForm(players, 'away', 9, 48);
    state.formFeed = 'Jack Miller is CONFIDENT — the defence is hunting Max Webb';
    ball.x = 27; ball.z = 0.5; ball.y = 0.8; ball.vx = 30; ball.vz = 2; ball.vy = 0;
    const reed = players.find((p) => p.team === 'away' && p.number === 1);
    reed.dive = 0.6; reed.diveDir = 1;
    state.controlled = jack;
    state.stats.shotsHome = 8; state.stats.shotsAway = 6;
    state.stats.passesHome = 41; state.stats.passesAway = 35;
    state.stats.tackles = 14; state.stats.saves = 4;
    hud.showBanner('POWER STRIKE!', 'Jack Miller drives it low (B) — a confident finish from the edge of the box', 60000);
    return {
      screen: 'play', best: 0,
      trail: [[21, 0.6, -2], [23, 0.7, -1], [25, 0.75, 0], [26, 0.8, 0.3], [27, 0.8, 0.5]],
    };
  }
  if (name === 'goal') {
    // 89:02, 3–1: the ball is IN the net, past the line, the keeper is
    // flat on the ground mid-dive, and the crowd wave is up — the goal
    // moment itself, not a banner over it. Jack Miller finished it and his
    // form is CONFIDENT (88): the loop, visible.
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
    const jack = players.find((p) => p.team === 'home' && p.number === 10);
    jack.form = 88;
    setForm(players, 'home', 7, 76);
    setForm(players, 'away', 2, 26);
    setForm(players, 'away', 9, 44);
    state.formFeed = 'Jack Miller scores — CONFIDENT';
    const reed = players.find((p) => p.team === 'away' && p.number === 1);
    reed.dive = 1; reed.diveDir = 1;
    ball.x = HALF + 0.9; ball.z = 1.5; ball.y = 1.0;
    state.scorer = jack;
    state.stats.shotsHome = 10; state.stats.shotsAway = 6;
    state.stats.passesHome = 44; state.stats.passesAway = 37;
    state.stats.tackles = 15; state.stats.saves = 4;
    hud.showBanner("GOAL! JACK MILLER 89'", 'Curling Shot — Muddy Boots FC 3 — 1 Sunday Rovers · the crowd erupts at the Rec', 60000);
    return {
      screen: 'play', best: 0, goal: true,
      trail: [[25, 1.3, -1], [27, 1.4, -0.2], [29, 1.4, 0.6], [30.8, 1.3, 1.1], [32.2, 1.2, 1.4], [33.4, 1.1, 1.5], [34.9, 1.0, 1.5]],
    };
  }
  // end: the full-time debrief, narrower and lighter so the pitch shows
  // around it — with the form summary of who the loop lifted and who it
  // broke.
  state.scoreHome = 3; state.scoreAway = 1; state.elapsed = 150; state.half = 2;
  state.phase = 'fulltime';
  state.scorer = players.find((p) => p.team === 'home' && p.number === 10);
  state.scorer.form = 88;
  setForm(players, 'away', 9, 31);
  setForm(players, 'away', 2, 26);
  setForm(players, 'home', 7, 76);
  state.formFeed = 'Jack Miller finished CONFIDENT — Tom Reyes faded to SHAKEN';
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
