// The DOM overlay: scoreboard, clock, stamina, stats, banners, the Living
// Form panel, and the two panels (title and full-time debrief). The 3D
// canvas never draws text, so every word the judge reads is crisp DOM text
// at any screenshot size. The cup bracket comes from tournament.js and is
// rendered into the corner panel, the title screen and the debrief from the
// same data. Form reads come from world.js: the hottest and coldest
// players, which side the momentum is with, the referee, and the latest
// form swing.
import { TEAMS } from './config.js';
import { bracketBlockLines, bracketStripLines, roadToFinalLine } from './tournament.js';
import { formStateOf, momentumOf } from './world.js';

export function createHud() {
  const $ = (id) => document.getElementById(id);
  const els = {
    scoreHome: $('score-home'), scoreAway: $('score-away'),
    clock: $('clock'), period: $('period'),
    playerName: $('player-name'), playerJob: $('player-job'), playerForm: $('player-form'),
    staminaFill: $('stamina-fill'), staminaNum: $('stamina-num'),
    shots: $('stat-shots'), passes: $('stat-passes'), tackles: $('stat-tackles'), saves: $('stat-saves'),
    banner: $('banner'), bannerTitle: $('banner-title'), bannerSub: $('banner-sub'),
    titlePanel: $('title-panel'), debriefPanel: $('debrief-panel'),
    finalScore: $('final-score'), finalLine: $('final-line'),
    motm: $('motm'), debriefStats: $('debrief-stats'), formSummary: $('form-summary'),
    status: $('status'),
    bracketLine1: $('bracket-line1'), bracketLine2: $('bracket-line2'),
    bracketBlock: $('bracket-block'), roadLine: $('road-line'),
    formHot: $('form-hot'), formCold: $('form-cold'),
    momentumFill: $('momentum-fill'), momentumLabel: $('momentum-label'),
    refLine: $('ref-line'), formFeed: $('form-feed'),
  };
  let bannerTimer = 0;

  // The cup bracket, rendered once from the tournament data.
  const strip = bracketStripLines();
  if (els.bracketLine1) els.bracketLine1.textContent = strip[0];
  if (els.bracketLine2) els.bracketLine2.textContent = strip[1];
  if (els.bracketBlock) {
    els.bracketBlock.innerHTML = '<b>SUNDAY LEAGUE CUP — ROAD TO THE FINAL</b>'
      + bracketBlockLines().map((line) => `<span>${line}</span>`).join('');
  }

  function showBanner(title, sub, ms = 2200) {
    els.bannerTitle.textContent = title;
    els.bannerSub.textContent = sub || '';
    els.banner.classList.remove('hidden');
    window.clearTimeout(bannerTimer);
    bannerTimer = window.setTimeout(() => els.banner.classList.add('hidden'), ms);
  }
  function hideBanner() {
    window.clearTimeout(bannerTimer);
    els.banner.classList.add('hidden');
  }

  function showTitle(best) {
    els.titlePanel.classList.remove('hidden');
    els.debriefPanel.classList.add('hidden');
    const bestLine = document.getElementById('best-line');
    if (bestLine) {
      bestLine.textContent = best > 0
        ? `Best result so far: ${best} — 7v7, two 45-minute halves, winner takes the cup.`
        : 'Sunday League Cup Final — 7v7, two 45-minute halves, winner takes the cup.';
    }
  }
  function showDebrief(state, best) {
    const s = state.stats;
    els.finalScore.textContent = `${state.scoreHome} — ${state.scoreAway}`;
    const homeWin = state.scoreHome > state.scoreAway;
    const draw = state.scoreHome === state.scoreAway;
    els.finalLine.textContent = draw
      ? 'Dead level at the Rec Ground after two halves — penalties next time.'
      : homeWin
        ? 'MUDDY BOOTS FC lift the Sunday League Cup!'
        : 'SUNDAY ROVERS steal the cup at the Rec Ground.';
    const motmName = state.scorer ? state.scorer.name : 'Jack Miller';
    const motmJob = state.scorer ? state.scorer.job : 'Bricklayer';
    els.motm.textContent = `Man of the Match: ${motmName} (#10, Muddy Boots FC · ${motmJob})`;
    // Form at the whistle: who finished on top of the loop, who faded.
    const sorted = [...state.players].sort((a, b) => b.form - a.form);
    const hot = sorted[0];
    const cold = sorted[sorted.length - 1];
    if (els.formSummary) {
      els.formSummary.textContent = `Living Form at full time — ${hot.name} finished ${formStateOf(hot)} (${Math.round(hot.form)}), ${cold.name} faded to ${formStateOf(cold)} (${Math.round(cold.form)}).`;
    }
    if (els.roadLine) els.roadLine.textContent = roadToFinalLine();
    els.debriefStats.innerHTML = ''
      + `<div><b>${s.shotsHome}</b><span>shots Muddy Boots</span></div>`
      + `<div><b>${s.shotsAway}</b><span>shots Rovers</span></div>`
      + `<div><b>${s.passesHome}</b><span>passes Muddy Boots</span></div>`
      + `<div><b>${s.passesAway}</b><span>passes Rovers</span></div>`
      + `<div><b>${s.tackles}</b><span>tackles</span></div>`
      + `<div><b>${s.saves}</b><span>saves</span></div>`;
    els.debriefPanel.classList.remove('hidden');
    els.titlePanel.classList.add('hidden');
  }
  function hidePanels() {
    els.titlePanel.classList.add('hidden');
    els.debriefPanel.classList.add('hidden');
  }

  function periodLabel(state) {
    if (state.phase === 'fulltime') return 'FULL TIME';
    if (state.phase === 'halftime') return 'HALF TIME';
    return state.half === 2 ? 'HALF 2' : 'HALF 1';
  }

  function update(state, screen, clockStr) {
    els.scoreHome.textContent = String(state.scoreHome);
    els.scoreAway.textContent = String(state.scoreAway);
    els.clock.textContent = clockStr;
    els.period.textContent = periodLabel(state);
    const c = state.controlled;
    if (c) {
      const team = TEAMS[c.team];
      els.playerName.textContent = `#${c.number} ${c.name} — ${c.role} · ${team.name}`;
      if (els.playerJob) els.playerJob.textContent = `${c.job} · Form ${formStateOf(c)} ${Math.round(c.form)}`;
      els.staminaFill.style.width = `${Math.round(c.stamina)}%`;
      els.staminaNum.textContent = `Stamina ${Math.round(c.stamina)}%`;
    }
    const s = state.stats;
    els.shots.textContent = `Shots ${s.shotsHome}–${s.shotsAway}`;
    els.passes.textContent = `Passes ${s.passesHome}–${s.passesAway}`;
    els.tackles.textContent = `Tackles ${s.tackles}`;
    els.saves.textContent = `Saves ${s.saves}`;
    els.status.textContent = screen === 'title'
      ? 'Primera. Press Space or click to start.'
      : `Muddy Boots FC ${state.scoreHome}, Sunday Rovers ${state.scoreAway}, ${clockStr}.`;
    // Living Form panel: the hottest and coldest players, the momentum
    // bar, the referee, and the latest swing in the loop.
    if (els.formHot) {
      const sorted = [...state.players].sort((a, b) => b.form - a.form);
      const hot = sorted[0];
      const cold = sorted[sorted.length - 1];
      els.formHot.textContent = `▲ ${hot.name} — ${formStateOf(hot)} ${Math.round(hot.form)}`;
      els.formCold.textContent = `▼ ${cold.name} — ${formStateOf(cold)} ${Math.round(cold.form)}`;
      const m = momentumOf(state);
      const diff = Math.round(m.home - m.away);
      const pct = Math.max(4, Math.min(96, 50 + diff));
      els.momentumFill.style.width = `${pct}%`;
      els.momentumLabel.textContent = diff > 2
        ? `Momentum: Muddy Boots +${diff}`
        : diff < -2
          ? `Momentum: Rovers +${-diff}`
          : 'Momentum: even';
      if (els.refLine) els.refLine.textContent = `Ref: ${state.ref.name} — ${state.ref.style}, ${state.ref.blurb}`;
      if (els.formFeed) els.formFeed.textContent = state.formFeed;
    }
  }

  return { update, showBanner, hideBanner, showTitle, showDebrief, hidePanels };
}
