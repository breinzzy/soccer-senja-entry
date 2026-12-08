// PRIMERA — Living Form v4: Sunday League Final. Boot and the one loop:
// input is read every frame, the world advances in fixed 1/60 s steps, the
// Three.js renderer paints the pitch and the DOM HUD paints the words. The
// game moves between five screens: title, play, half-time, paused and full
// time. ?seed=N fixes the match randomness. ?shot=start|play|goal|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import {
  createWorld, EVENT_CHIP, EVENT_CURVE, EVENT_DRIVEN, EVENT_FOUL, EVENT_FULLTIME, EVENT_GOAL, EVENT_HALFTIME,
  EVENT_KICK, EVENT_OUT, EVENT_PASS, EVENT_POST, EVENT_SAVE, EVENT_TACKLE,
} from './world.js';
import { specialBanner } from './specials.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_REMATCH, ACTION_SHOOT, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer } from './render3d.js';
import { createHud } from './hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(mulberry32(seed));
const renderer = createRenderer(canvas);
const hud = createHud();
const audio = createAudio();

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; }
  catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private mode */ }
}

function runShot(name) {
  const scene = stageShot(name, world, hud);
  if (scene.goal) renderer.setExcitement(1);
  if (scene.trail) renderer.seedTrail(scene.trail);
  hud.update(world.state, scene.screen, world.matchClock());
  let painted = 0;
  function paint() {
    renderer.render(world.state, scene.screen, 1 / 60);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = 'title';
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let pendingClick = null;

  function announce(message) { status.textContent = message; }

  function startGame() {
    world.resetMatch();
    accumulator = 0;
    screen = 'play';
    hud.hidePanels();
    hud.showBanner('KICK-OFF', 'Sunday League Cup Final — Muddy Boots FC vs Sunday Rovers · 7v7, two 45-minute halves');
    audio.ensure();
    audio.setCrowd(0.1);
    audio.whistle(1);
    announce('Playing. Muddy Boots FC versus Sunday Rovers.');
  }

  function endGame() {
    screen = 'over';
    audio.whistle(3);
    audio.setCrowd(0.05);
    if (world.state.scoreHome > world.state.scoreAway && world.state.scoreHome > best) {
      best = world.state.scoreHome;
      saveBest(best);
    }
    hud.showDebrief(world.state, best);
    announce(`Full time. Muddy Boots FC ${world.state.scoreHome}, Sunday Rovers ${world.state.scoreAway}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_GOAL) {
      const s = world.state;
      audio.cheer();
      audio.goalHorn();
      renderer.setExcitement(1);
      hud.showBanner(`GOAL! ${s.scorer ? s.scorer.name.toUpperCase() : ''}`, `Muddy Boots FC ${s.scoreHome} — ${s.scoreAway} Sunday Rovers · ${world.matchClock()}`, 2600);
      announce(`Goal. ${s.scoreHome} to ${s.scoreAway}.`);
      window.setTimeout(() => renderer.setExcitement(0.15), 2600);
    }
    if (events & EVENT_CURVE) {
      audio.swish();
      const b = specialBanner('curve');
      hud.showBanner(b.title, b.sub, 1400);
      announce('Curved shot — Curling Shot.');
    }
    if (events & EVENT_CHIP) {
      audio.swish();
      const b = specialBanner('chip');
      hud.showBanner(b.title, b.sub, 1600);
      announce('Chip shot — Chip Shot, lob over the keeper.');
    }
    if (events & EVENT_DRIVEN) {
      audio.kick(1);
      const b = specialBanner('driven');
      hud.showBanner(b.title, b.sub, 1600);
      announce('Driven shot — Power Strike, flat and fast.');
    }
    if (events & EVENT_FOUL) {
      audio.whistle(1);
      hud.showBanner('FOUL!', world.state.formFeed, 1800);
      announce('Foul. The referee blows the whistle.');
    }
    if (events & EVENT_HALFTIME) {
      const s = world.state;
      audio.whistle(2);
      audio.setCrowd(0.15);
      hud.showBanner('HALF TIME — FIRST HALF OVER', `Muddy Boots FC ${s.scoreHome} — ${s.scoreAway} Sunday Rovers · second half, teams swap ends`, 3400);
      announce('Half time. The teams swap ends.');
    }
    if (events & EVENT_SAVE) { audio.kick(0.5); announce('Saved by the keeper.'); }
    if (events & EVENT_POST) { audio.kick(0.7); hud.showBanner('OFF THE POST!', '', 1200); }
    if (events & EVENT_PASS) audio.kick(0.35);
    if (events & EVENT_KICK) audio.kick(1);
    if (events & EVENT_TACKLE) announce('Tackle won.');
    if (events & EVENT_OUT) audio.whistle(1);
    if (events & EVENT_FULLTIME) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const click = input.takeClick();
    if (click) {
      if (screen === 'title' || screen === 'over') { startGame(); pendingClick = null; }
      else pendingClick = renderer.screenToPitch(click.x / click.w, click.y / click.h);
    }
    if ((actions & (ACTION_CONFIRM | ACTION_SHOOT)) && (screen === 'title' || screen === 'over')) startGame();
    else if (actions & ACTION_REMATCH && screen === 'over') startGame();
    else if (actions & ACTION_PAUSE && screen === 'play') {
      screen = 'paused';
      hud.showBanner('PAUSED', 'Press P to resume', 60000);
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === 'paused') {
      screen = 'play';
      hud.hideBanner();
      announce('Playing.');
    }
    if (screen === 'play') {
      while (accumulator >= STEP) {
        const events = world.step(STEP, input.direction(), actions, pendingClick);
        pendingClick = null;
        handleEvents(events);
        accumulator -= STEP;
        if (screen !== 'play') break;
      }
    } else {
      accumulator = 0;
    }
    hud.update(world.state, screen, world.matchClock());
    renderer.render(world.state, screen, 1 / 60);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'play') {
      screen = 'paused';
      hud.showBanner('PAUSED', 'Press P to resume', 60000);
      announce('Paused.');
    }
  });

  hud.showTitle(best);
  hud.update(world.state, screen, world.matchClock());
  announce('Primera. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
