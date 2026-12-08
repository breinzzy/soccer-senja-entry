// The match itself, with no drawing and no browser in it: 7-a-side soccer
// on a 68 by 44 pitch, two real 45-minute halves with a half-time break and
// the teams swapping ends, a ball with height, gravity and bend, stamina,
// passing, through-ball runs, pressing, tackles, diving keepers, three named
// special shots (curve, chip, driven — see specials.js), a referee with a
// personality, and the Living Form loop: every player's form (0–100) moves
// with match events and bends how he plays — confident feet finish
// tighter and run harder, shaken feet spray the ball and get hunted by the
// other side's press. step() advances one fixed step and returns what
// happened as bit flags.
import { BALL, FORM, HALFTIME_AT, HALFTIME_SECONDS, MATCH_SECONDS, PITCH, PLAYER, REFEREES, TEAMS } from './config.js';
import { computeChipShot, computeDrivenShot, EVENT_CHIP, EVENT_DRIVEN, aimSpread } from './specials.js';

export { EVENT_CHIP, EVENT_DRIVEN } from './specials.js';

export const EVENT_KICK = 1;
export const EVENT_PASS = 2;
export const EVENT_GOAL = 4;
export const EVENT_SAVE = 8;
export const EVENT_POST = 16;
export const EVENT_FULLTIME = 32;
export const EVENT_TACKLE = 64;
export const EVENT_OUT = 128;
export const EVENT_CURVE = 256;
export const EVENT_HALFTIME = 512;
export const EVENT_FOUL = 4096;

const HALF = PITCH.length / 2;
const HALFW = PITCH.width / 2;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function dist(ax, az, bx, bz) { return Math.hypot(ax - bx, az - bz); }

// Living Form, read from anywhere (the HUD and the renderer both do):
// 70 and up is CONFIDENT, 35 and down is SHAKEN, the rest is STEADY.
export function formStateOf(p) {
  if (p.form >= FORM.confidentAt) return 'CONFIDENT';
  if (p.form <= FORM.shakenAt) return 'SHAKEN';
  return 'STEADY';
}

// Which side the momentum is with: each team's average form.
export function momentumOf(state) {
  const avg = (team) => {
    const ps = state.players.filter((p) => p.team === team);
    return ps.reduce((s, p) => s + p.form, 0) / ps.length;
  };
  return { home: avg('home'), away: avg('away') };
}

// The referee is drawn once per match from the seeded random: one lets
// the game flow, the other blows for everything.
function pickRef(random) {
  const ref = random() < 0.5 ? REFEREES.lenient : REFEREES.strict;
  return { name: ref.name, style: ref.style, blurb: ref.blurb, foulChance: ref.foulChance };
}

export function createWorld(random) {
  const players = [];
  for (const side of ['home', 'away']) {
    const team = TEAMS[side];
    for (const def of team.players) {
      players.push({
        team: side, name: def.name, number: def.number, role: def.role,
        job: def.job, form: FORM.start,
        homeX: def.x, homeZ: def.z, x: def.x, z: def.z,
        vx: 0, vz: 0, facing: team.attackX > 0 ? 0 : Math.PI,
        stamina: PLAYER.staminaMax, hasBall: false, tackleCd: 0,
        captain: Boolean(def.captain), running: false, dive: 0, diveDir: 1,
      });
    }
  }
  const ball = {
    x: 0, z: 0, y: BALL.radius, vx: 0, vz: 0, vy: 0,
    owner: null, freeTimer: 0, curve: 0,
  };
  const state = {
    players, ball,
    scoreHome: 0, scoreAway: 0,
    elapsed: 0, half: 1, phase: 'kickoff', phaseTimer: 0,
    attackDir: { home: 1, away: -1 },
    scorer: null, lastEvent: '', runner: null,
    ref: pickRef(random),
    formFeed: 'Form starts even — every touch can swing it.',
    stats: { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, tackles: 0, saves: 0, fouls: 0 },
    controlled: players.find((p) => p.captain),
    kickoffTeam: 'home',
  };

  function attackX(team) { return state.attackDir[team]; }
  function goalX(team) { return HALF * attackX(team); }

  function resetPositions(kickoffTeam) {
    for (const p of players) {
      p.x = p.homeX; p.z = p.homeZ; p.vx = 0; p.vz = 0;
      p.stamina = PLAYER.staminaMax; p.hasBall = false; p.tackleCd = 0;
      p.running = false; p.dive = 0;
      p.facing = attackX(p.team) > 0 ? 0 : Math.PI;
    }
    ball.x = 0; ball.z = 0; ball.y = BALL.radius;
    ball.vx = 0; ball.vz = 0; ball.vy = 0; ball.owner = null; ball.freeTimer = 0; ball.curve = 0;
    state.runner = null;
    const kicker = players.find((p) => p.team === kickoffTeam && p.role === 'FW' && p.number === 10)
      || players.find((p) => p.team === kickoffTeam && p.role === 'FW');
    if (kicker) {
      kicker.x = -0.9 * attackX(kickoffTeam); kicker.z = 0;
      kicker.hasBall = true;
      ball.owner = kicker;
    }
    state.controlled = players.find((p) => p.captain);
  }

  // Move one player's form, and note it in the feed when his visible
  // state flips — that flip is what the crowd and the HUD react to.
  function bumpForm(p, delta, why) {
    const before = formStateOf(p);
    p.form = clamp(p.form + delta, 0, 100);
    const after = formStateOf(p);
    if (before !== after && why) state.formFeed = why;
  }

  function resetMatch() {
    state.scoreHome = 0; state.scoreAway = 0; state.elapsed = 0;
    state.half = 1; state.phase = 'kickoff'; state.phaseTimer = 0;
    state.attackDir = { home: 1, away: -1 };
    state.scorer = null; state.lastEvent = ''; state.runner = null;
    state.ref = pickRef(random);
    state.formFeed = 'Form starts even — every touch can swing it.';
    state.stats = { shotsHome: 0, shotsAway: 0, passesHome: 0, passesAway: 0, tackles: 0, saves: 0, fouls: 0 };
    state.kickoffTeam = 'home';
    for (const p of players) p.form = FORM.start;
    resetPositions('home');
  }

  // Half-time: the whistle blows at 45:00, the teams swap ends, and the
  // second half kicks off with the other team.
  function startHalftime() {
    state.phase = 'halftime'; state.phaseTimer = 0;
    state.lastEvent = 'HALF TIME';
    if (ball.owner) ball.owner.hasBall = false;
    ball.owner = null; ball.vx = 0; ball.vz = 0; ball.vy = 0; ball.curve = 0;
    return EVENT_HALFTIME;
  }
  function swapEnds() {
    state.attackDir = { home: -state.attackDir.home, away: -state.attackDir.away };
    state.half = 2;
    state.kickoffTeam = 'away';
    resetPositions('away');
    state.phase = 'kickoff'; state.phaseTimer = 0;
  }

  function teamHasBall(team) { return ball.owner && ball.owner.team === team; }
  function nearestTo(team, x, z, exclude) {
    let best = null; let bestD = Infinity;
    for (const p of players) {
      if (p.team !== team || p === exclude || p.role === 'GK') continue;
      const d = dist(p.x, p.z, x, z);
      if (d < bestD) { bestD = d; best = p; }
    }
    return best;
  }
  function deepestDefender(team) {
    let best = null; let bestX = team === 'home' ? Infinity : -Infinity;
    for (const p of players) {
      if (p.team !== team || p.role === 'GK') continue;
      if (team === 'home' ? p.x < bestX : p.x > bestX) { bestX = p.x; best = p; }
    }
    return best;
  }

  function giveBall(p) {
    if (ball.owner) ball.owner.hasBall = false;
    ball.owner = p; p.hasBall = true;
    ball.vx = 0; ball.vz = 0; ball.vy = 0; ball.freeTimer = 0; ball.curve = 0;
  }

  function looseBall(vx, vz, vy) {
    if (ball.owner) ball.owner.hasBall = false;
    ball.owner = null;
    ball.vx = vx; ball.vz = vz; ball.vy = vy; ball.freeTimer = 0;
  }

  function shoot(shooter) {
    const gx = goalX(shooter.team);
    // Form bends the finish: a confident striker picks a corner, a shaken
    // one sprays it — the same shot, a different spread.
    const aimZ = (random() - 0.5) * (PITCH.goalWidth - 2.4) * aimSpread(shooter);
    const d = dist(shooter.x, shooter.z, gx, aimZ);
    const speed = BALL.shootSpeed * clamp(0.75 + d / 60, 0.75, 1.15);
    const dx = gx - shooter.x;
    const dz = aimZ - shooter.z;
    const len = Math.hypot(dx, dz) || 1;
    looseBall((dx / len) * speed, (dz / len) * speed, 2.2 + d * 0.06);
    ball.curve = 0;
    state.scorer = shooter;
    if (shooter.team === 'home') state.stats.shotsHome += 1; else state.stats.shotsAway += 1;
    return EVENT_KICK;
  }

  // The special shot: Curling Shot. The ball leaves the foot fast
  // and high, then bends sideways towards the far post — a shot the keeper
  // reads late. Aim it at the near post and let the bend do the rest.
  function shootCurved(shooter) {
    const gx = goalX(shooter.team);
    const bendTo = random() < 0.5 ? -1 : 1;
    const aimZ = bendTo * (PITCH.goalWidth / 2 - 1.6);
    const d = dist(shooter.x, shooter.z, gx, aimZ);
    const speed = BALL.curveShotSpeed * clamp(0.85 + d / 70, 0.85, 1.1);
    const dx = gx - shooter.x;
    const dz = aimZ - shooter.z;
    const len = Math.hypot(dx, dz) || 1;
    looseBall((dx / len) * speed, (dz / len) * speed, BALL.curveShotArc * 0.55 + d * 0.04);
    // Aim at one post, bend towards the other: the sign flips with the aim.
    // A confident striker bends it harder.
    ball.curve = -bendTo * BALL.curveRate * (0.85 + shooter.form / 200);
    state.scorer = shooter;
    if (shooter.team === 'home') state.stats.shotsHome += 1; else state.stats.shotsAway += 1;
    return EVENT_KICK | EVENT_CURVE;
  }

  // Chip Shot (V): a lob over the keeper that drops under the bar.
  // Best from the edge of the box, where the keeper cannot reach the drop.
  function shootChip(shooter) {
    const shot = computeChipShot(shooter, goalX(shooter.team), random);
    looseBall(shot.vx, shot.vz, shot.vy);
    ball.curve = shot.curve;
    state.scorer = shooter;
    if (shooter.team === 'home') state.stats.shotsHome += 1; else state.stats.shotsAway += 1;
    return EVENT_KICK | EVENT_CHIP;
  }

  // Power Strike (B): a flat rocket at the corner, too fast for the
  // keeper to set himself. No arc, no bend — pure pace along the grass.
  function shootDriven(shooter) {
    const shot = computeDrivenShot(shooter, goalX(shooter.team), random);
    looseBall(shot.vx, shot.vz, shot.vy);
    ball.curve = shot.curve;
    state.scorer = shooter;
    if (shooter.team === 'home') state.stats.shotsHome += 1; else state.stats.shotsAway += 1;
    return EVENT_KICK | EVENT_DRIVEN;
  }

  function pass(from, target) {
    const mates = players.filter((p) => p.team === from.team && p !== from && p.role !== 'GK');
    let best = null; let bestScore = -Infinity;
    for (const m of mates) {
      const dx = m.x - from.x; const dz = m.z - from.z;
      const d = Math.hypot(dx, dz) || 1;
      let score = -d * 0.5;
      if (state.runner === m) score += 9;
      // Living Form: the ball finds confident feet and avoids shaken ones.
      score += (m.form - FORM.start) * 0.06;
      if (target) {
        const tdx = target.x - from.x; const tdz = target.z - from.z;
        const tl = Math.hypot(tdx, tdz) || 1;
        score += ((dx * tdx + dz * tdz) / (d * tl)) * 14;
        score -= dist(m.x, m.z, target.x, target.z) * 0.6;
      } else {
        score += (dx * attackX(from.team)) * 0.9;
        if (m.role === 'FW') score += 3;
        if (m.running) score += 5;
      }
      if (score > bestScore) { bestScore = score; best = m; }
    }
    if (!best) return 0;
    const dx = best.x - from.x; const dz = best.z - from.z;
    const d = Math.hypot(dx, dz) || 1;
    looseBall((dx / d) * BALL.passSpeed, (dz / d) * BALL.passSpeed, 0.6);
    if (from.team === 'home') state.stats.passesHome += 1; else state.stats.passesAway += 1;
    return EVENT_PASS;
  }

  function keeperFor(team) { return players.find((p) => p.team === team && p.role === 'GK'); }

  function aiMove(p, dt, events) {
    const dir = attackX(p.team);
    const hasIt = teamHasBall(p.team);
    const ballX = ball.x; const ballZ = ball.z;
    p.running = false;
    let tx = p.homeX; let tz = p.homeZ; let speed = PLAYER.speed * 0.72;
    if (p.role === 'GK') {
      const gx = -HALF * dir;
      tx = gx + dir * 2.2;
      tz = clamp(ballZ * 0.45, -4.5, 4.5);
      speed = PLAYER.speed * 0.9;
      const ballComing = ball.owner === null && Math.sign(ball.vx) === dir * -1
        && Math.abs(ballX - gx) < 14 && Math.abs(ballZ) < 7;
      if (ballComing) {
        tx = gx + dir * 1.2;
        tz = clamp(ballZ, -5, 5);
        speed = PLAYER.sprintSpeed;
      }
    } else if (hasIt) {
      if (ball.owner === p) {
        // The carrier drives at goal, veering away from the nearest marker.
        const marker = nearestTo(p.team === 'home' ? 'away' : 'home', p.x, p.z);
        tx = HALF * dir;
        tz = p.z + (marker && Math.abs(marker.z - p.z) < 3 ? (p.z > marker.z ? 4 : -4) : 0);
        speed = PLAYER.dribbleSpeed * 1.05;
        const goalD = dist(p.x, p.z, HALF * dir, 0);
        if (goalD < 16 && random() < dt * 0.9) events.value |= shoot(p);
      } else {
        tx = p.homeX + dir * (ballX * 0.45);
        tz = clamp(p.homeZ + ballZ * 0.3, -HALFW + 3, HALFW - 3);
        if (p.role === 'FW') {
          // A forward makes a run in behind: past the deepest defender,
          // on the far side of the carrier, so a through ball finds him.
          const inFinalThird = ballX * dir > 6;
          const deepest = deepestDefender(p.team === 'home' ? 'away' : 'home');
          // A shaken forward hides; a confident one demands the ball.
          if (inFinalThird && deepest && ball.owner && ball.owner.team === p.team && formStateOf(p) !== 'SHAKEN') {
            const ahead = deepest.x + dir * 5;
            const isRunner = state.runner === null || state.runner === p;
            if (isRunner) {
              state.runner = p;
              p.running = true;
              tx = ahead;
              tz = clamp(ballZ + (p.number === 9 ? 7 : -7), -HALFW + 3, HALFW - 3);
              speed = PLAYER.runSpeed;
              p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt * 0.7);
            }
          } else {
            tx += dir * 8;
            tz = clamp(tz + (p.number === 9 ? 5 : -5), -HALFW + 3, HALFW - 3);
          }
        }
        if (p.role === 'MF') { tx += dir * 4; }
      }
    } else {
      const closest = nearestTo(p.team, ballX, ballZ);
      if (closest === p) {
        tx = ballX; tz = ballZ; speed = PLAYER.sprintSpeed * 0.92;
        // The press hunts a shaken carrier: the whole defence smells fear.
        if (ball.owner && formStateOf(ball.owner) === 'SHAKEN') speed = PLAYER.sprintSpeed;
      } else {
        tx = p.homeX + dir * (ballX * 0.35);
        tz = clamp(p.homeZ * 0.8 + ballZ * 0.25, -HALFW + 3, HALFW - 3);
      }
    }
    // Form sets the legs: confident players are a step quicker, shaken
    // ones a step slower — visible body language, not a hidden number.
    if (formStateOf(p) === 'SHAKEN') speed *= 0.88;
    if (formStateOf(p) === 'CONFIDENT') speed *= 1.06;
    movePlayer(p, tx, tz, speed, dt);
  }

  function movePlayer(p, tx, tz, speed, dt) {
    const dx = tx - p.x; const dz = tz - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) { p.vx = 0; p.vz = 0; return; }
    const s = Math.min(speed, (d / dt) * 0.9);
    p.vx = (dx / d) * s; p.vz = (dz / d) * s;
    p.x += p.vx * dt; p.z += p.vz * dt;
    p.x = clamp(p.x, -HALF - 2, HALF + 2);
    p.z = clamp(p.z, -HALFW - 1, HALFW + 1);
    p.facing = Math.atan2(-p.vz, p.vx);
  }

  function tryTackle(defender, dt) {
    if (!ball.owner || ball.owner.team === defender.team || defender.tackleCd > 0) return 0;
    const carrier = ball.owner;
    if (dist(defender.x, defender.z, carrier.x, carrier.z) < PLAYER.tackleRange) {
      defender.tackleCd = 1.1;
      // A shaken carrier is easier to rob: the tackle lands more often,
      // and the duel swings both players' form.
      const carrierShaken = formStateOf(carrier) === 'SHAKEN';
      const chance = 0.55 + dt * 8 + (carrierShaken ? 0.18 : 0);
      if (random() < chance) {
        // Captain-on-captain duels swing form twice as far: rivalry.
        const rivalry = defender.captain && carrier.captain ? 2 : 1;
        bumpForm(defender, 3 * rivalry, `${defender.name} wins the duel — ${formStateOf(defender)}`);
        bumpForm(carrier, -5 * rivalry, `${carrier.name} loses the ball — shaken`);
        giveBall(defender);
        state.stats.tackles += 1;
        return EVENT_TACKLE;
      }
      // A failed tackle can be a foul: a strict ref blows far more often
      // than a lenient one, who plays advantage. The fouled team keeps it.
      if (random() < state.ref.foulChance) {
        const mate = nearestTo(carrier.team, carrier.x, carrier.z, carrier)
          || players.find((p) => p.team === carrier.team && p.role !== 'GK');
        if (mate) giveBall(mate);
        state.stats.fouls += 1;
        state.lastEvent = 'FOUL';
        state.formFeed = `Foul — Ref ${state.ref.name} (${state.ref.style}) blows the whistle`;
        return EVENT_FOUL;
      }
    }
    return 0;
  }

  function stepBall(dt) {
    if (ball.owner) {
      const o = ball.owner;
      const fx = Math.cos(o.facing); const fz = -Math.sin(o.facing);
      ball.x = o.x + fx * 1.05; ball.z = o.z + fz * 1.05; ball.y = BALL.radius;
      return 0;
    }
    ball.freeTimer += dt;
    // A bending ball turns a little every step, then straightens out.
    if (ball.curve !== 0) {
      const sp = Math.hypot(ball.vx, ball.vz);
      if (sp > 1) {
        const ang = Math.atan2(ball.vz, ball.vx) + ball.curve * dt;
        ball.vx = Math.cos(ang) * sp; ball.vz = Math.sin(ang) * sp;
      }
      ball.curve *= Math.max(0, 1 - 0.85 * dt);
      if (Math.abs(ball.curve) < 0.02) ball.curve = 0;
    }
    ball.x += ball.vx * dt; ball.z += ball.vz * dt;
    ball.y += ball.vy * dt;
    ball.vy -= BALL.gravity * dt;
    if (ball.y < BALL.radius) {
      ball.y = BALL.radius;
      if (Math.abs(ball.vy) > 2) {
        // A real bounce off the grass: lose some vertical and horizontal pace.
        ball.vy = -ball.vy * 0.42;
        ball.vx *= 0.82; ball.vz *= 0.82;
      } else {
        // Rolling along the grass: keep rolling, friction alone slows it.
        // (v2 charged the bounce penalty every step while rolling, so any
        // low ball — a pass, a driven shot — died a few units out.)
        ball.vy = 0;
      }
    }
    const sp = Math.hypot(ball.vx, ball.vz);
    if (sp > 0.1) {
      const f = Math.max(0, 1 - BALL.friction * dt * 2.4);
      ball.vx *= f; ball.vz *= f;
    }
    // Goal: crosses the line inside the posts and under the bar. The team
    // that scores is the one attacking that end this half.
    if (Math.abs(ball.x) >= HALF && Math.abs(ball.z) < PITCH.goalWidth / 2 && ball.y < PITCH.goalHeight) {
      return EVENT_GOAL;
    }
    // Post: clips the frame.
    if (Math.abs(ball.x) >= HALF - 0.4 && Math.abs(Math.abs(ball.z) - PITCH.goalWidth / 2) < 0.7 && ball.y < PITCH.goalHeight + 0.4) {
      ball.vx = -ball.vx * 0.6;
      ball.x = Math.sign(ball.x) * (HALF - 0.5);
      return EVENT_POST;
    }
    // Out over the end line: a goal kick, ball to the defending keeper.
    if (Math.abs(ball.x) > HALF + 3) {
      const defending = (ball.x > 0) === (attackX('home') > 0) ? 'away' : 'home';
      const gk = keeperFor(defending);
      ball.x = clamp(ball.x, -HALF + 4, HALF - 4);
      ball.z = clamp(ball.z, -8, 8);
      giveBall(gk);
      return EVENT_OUT;
    }
    // Sidelines: the ball stays in, bouncing softly, street-soccer style.
    if (Math.abs(ball.z) > HALFW) {
      ball.z = Math.sign(ball.z) * HALFW;
      ball.vz = -ball.vz * 0.55;
    }
    // A free ball is picked up by the nearest player who reaches it.
    if (ball.freeTimer > 0.12 && ball.y < 1.2) {
      let best = null; let bestD = 1.5;
      for (const p of players) {
        const d = dist(p.x, p.z, ball.x, ball.z);
        if (d < bestD) { bestD = d; best = p; }
      }
      if (best) {
        giveBall(best);
        state.runner = null;
      }
    }
    return 0;
  }

  function step(dt, dir, actions, clickTarget) {
    let events = 0;
    if (state.phase === 'fulltime') return 0;
    if (state.phase === 'kickoff') {
      state.phaseTimer += dt;
      if (state.phaseTimer > 1.1) { state.phase = 'play'; state.phaseTimer = 0; }
      return 0;
    }
    if (state.phase === 'halftime') {
      state.phaseTimer += dt;
      for (const p of players) { p.vx = 0; p.vz = 0; }
      if (state.phaseTimer > HALFTIME_SECONDS) swapEnds();
      return 0;
    }
    if (state.phase === 'goal') {
      state.phaseTimer += dt;
      for (const p of players) { p.vx = 0; p.vz = 0; }
      if (state.phaseTimer > 2.6) {
        state.kickoffTeam = state.scorer && state.scorer.team === 'home' ? 'away' : 'home';
        resetPositions(state.kickoffTeam);
        state.phase = 'kickoff'; state.phaseTimer = 0;
      }
      return 0;
    }

    state.elapsed += dt;
    if (state.half === 1 && state.elapsed >= HALFTIME_AT) {
      state.elapsed = HALFTIME_AT;
      return startHalftime();
    }
    if (state.elapsed >= MATCH_SECONDS) {
      state.elapsed = MATCH_SECONDS;
      state.phase = 'fulltime';
      state.lastEvent = 'FULL TIME';
      return EVENT_FULLTIME;
    }

    // The human plays as the captain; control follows the ball on turnovers.
    if (ball.owner && ball.owner.team === 'home' && state.controlled !== ball.owner && ball.owner.role !== 'GK') {
      state.controlled = ball.owner;
    } else if (!ball.owner || ball.owner.team === 'away') {
      const chaser = nearestTo('home', ball.x, ball.z);
      if (chaser && state.controlled !== chaser && chaser.role !== 'GK') state.controlled = chaser;
    }
    const ctrl = state.controlled;

    // Human actions, only with the ball at his feet.
    if (ctrl && ball.owner === ctrl) {
      if (actions & 64) events |= shootCurved(ctrl);
      else if (actions & 128) events |= shootChip(ctrl);
      else if (actions & 256) events |= shootDriven(ctrl);
      else if (actions & 1) events |= shoot(ctrl);
      else if (actions & 2) events |= pass(ctrl, clickTarget);
      else if (clickTarget) events |= pass(ctrl, clickTarget);
    } else if (clickTarget && ctrl) {
      movePlayer(ctrl, clickTarget.x, clickTarget.z, PLAYER.speed, dt);
    }

    // Human movement, with sprint draining stamina.
    if (ctrl) {
      const sprinting = (actions & 4) && ctrl.stamina > 4 && (dir.x !== 0 || dir.z !== 0);
      const speed = sprinting ? PLAYER.sprintSpeed : (ball.owner === ctrl ? PLAYER.dribbleSpeed : PLAYER.speed);
      if (sprinting) ctrl.stamina = Math.max(0, ctrl.stamina - PLAYER.sprintDrain * dt);
      else ctrl.stamina = Math.min(PLAYER.staminaMax, ctrl.stamina + PLAYER.staminaRegen * dt);
      if (dir.x !== 0 || dir.z !== 0) {
        const tx = ctrl.x + dir.x * 6; const tz = ctrl.z + dir.z * 6;
        movePlayer(ctrl, tx, tz, speed, dt);
      } else { ctrl.vx = 0; ctrl.vz = 0; }
      if (dir.x !== 0 || dir.z !== 0) ctrl.facing = Math.atan2(-dir.z, dir.x);
    }

    const evRef = { value: 0 };
    for (const p of players) {
      if (p.tackleCd > 0) p.tackleCd -= dt;
      if (p.dive > 0) p.dive = Math.max(0, p.dive - dt * 1.4);
      if (p === ctrl) continue;
      if (p.role !== 'GK') p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt * 0.6);
      aiMove(p, dt, evRef);
    }
    events |= evRef.value;

    for (const p of players) {
      if (p.team === 'away' || p === ctrl) events |= tryTackle(p, dt);
      if (p.team === 'home' && p !== ctrl) events |= tryTackle(p, dt);
    }

    const ballEvent = stepBall(dt);
    if (ballEvent === EVENT_GOAL) {
      const scoringTeam = (ball.x > 0) === (attackX('home') > 0) ? 'home' : 'away';
      if (scoringTeam === 'home') state.scoreHome += 1; else state.scoreAway += 1;
      // The scorer is the player who shot (shoot() records him); the
      // fallback only fires for a goal no shot produced.
      const shooter = (state.scorer && state.scorer.team === scoringTeam)
        ? state.scorer
        : players.find((p) => p.team === scoringTeam && p.role === 'FW');
      state.scorer = shooter;
      // Living Form: the goal lifts the scorer and his team, and sinks the
      // defenders who were beaten — the loop turns on the next kick-off.
      if (shooter) {
        bumpForm(shooter, 8, `${shooter.name} scores — CONFIDENT`);
        for (const p of players) {
          if (p !== shooter && p.team === scoringTeam) bumpForm(p, 3);
        }
        const beaten = scoringTeam === 'home' ? 'away' : 'home';
        for (const p of players) {
          if (p.team === beaten && p.role === 'DF') bumpForm(p, -6, `${p.name} beaten at the back — shaken`);
        }
      }
      state.phase = 'goal'; state.phaseTimer = 0;
      state.lastEvent = `GOAL — ${state.scorer ? state.scorer.name : ''}`;
      if (ball.owner) ball.owner.hasBall = false;
      ball.owner = null;
      ball.vx = 0; ball.vz = 0; ball.vy = 0; ball.curve = 0;
      ball.x = Math.sign(ball.x) * (HALF - 0.6); ball.z = clamp(ball.z, -4, 4); ball.y = 1.2;
      return EVENT_GOAL;
    }
    if (ballEvent === EVENT_POST) events |= EVENT_POST;
    if (ballEvent === EVENT_OUT) events |= EVENT_OUT;
    // A keeper smothering a fast ball on his line dives for it: that is a save.
    const gk = keeperFor((ball.x > 0) === (attackX('home') > 0) ? 'away' : 'home');
    if (ball.owner === null && gk && dist(gk.x, gk.z, ball.x, ball.z) < 1.3 && Math.hypot(ball.vx, ball.vz) > 8) {
      gk.dive = 1; gk.diveDir = ball.z >= gk.z ? 1 : -1;
      giveBall(gk);
      state.stats.saves += 1;
      bumpForm(gk, 6, `${gk.name} saves it — growing in confidence`);
      events |= EVENT_SAVE;
    }
    return events;
  }

  function matchClock() {
    const total = state.elapsed * 0.6;
    const m = Math.floor(total);
    const s = Math.floor((total - m) * 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  resetMatch();
  return { state, resetMatch, resetPositions, step, matchClock, shoot, shootCurved, shootChip, shootDriven, pass, formStateOf, momentumOf };
}
