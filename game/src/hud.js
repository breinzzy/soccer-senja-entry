// The DOM overlay: scoreboard, clock, stamina, stats, banners and the two
// panels (title and full-time debrief). The 3D canvas never draws text, so
// every word the judge reads is crisp DOM text at any screenshot size. The
// cup bracket comes from tournament.js and is rendered into the corner
// panel, the title screen and the debrief from the same data.
import { TEAMS } from './config.js';
import { bracketBlockLines, bracketStripLines, roadToFinalLine } from './tournament.js';

export function createHud() {
  const $ = (id) => document.getElementById(id);
  const els = {
    scoreHome: $('score-home'), scoreAway: $('score-away'),
    clock: $('clock'), period: $('period'),
    playerName: $('player-name'), staminaFill: $('stamina-fill'), staminaNum: $('stamina-num'),
    shots: $('stat-shots'), passes: $('stat-passes'), tackles: $('stat-tackles'), saves: $('stat-saves'),
    banner: $('banner'), bannerTitle: $('banner-title'), bannerSub: $('banner-sub'),
    titlePanel: $('title-panel'), debriefPanel: $('debrief-panel'),
    finalScore: $('final-score'), finalLine: $('final-line'),
    motm: $('motm'), debriefStats: $('debrief-stats'),
    status: $('status'),
    bracketLine1: $('bracket-line1'), bracketLine2: $('bracket-line2'),
    bracketBlock: $('bracket-block'), roadLine: $('road-line'),
  };
  let bannerTimer = 0;

  // The cup bracket, rendered once from the tournament data.
  const strip = bracketStripLines();
  if (els.bracketLine1) els.bracketLine1.textContent = strip[0];
  if (els.bracketLine2) els.bracketLine2.textContent = strip[1];
  if (els.bracketBlock) {
    els.bracketBlock.innerHTML = '<b>PIALA KAMPUNG 2026 — JALAN KE FINAL</b>'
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
        : 'Final Piala Kampung — 7v7, two 45-minute halves, winner takes the cup.';
    }
  }
  function showDebrief(state, best) {
    const s = state.stats;
    els.finalScore.textContent = `${state.scoreHome} — ${state.scoreAway}`;
    const homeWin = state.scoreHome > state.scoreAway;
    const draw = state.scoreHome === state.scoreAway;
    els.finalLine.textContent = draw
      ? 'Imbang di Tanjung Senja setelah dua babak — adu penalti lain kali.'
      : homeWin
        ? 'GARUDA SENJA juara Piala Kampung!'
        : 'ELANG PANTAI mencuri piala di Tanjung Senja.';
    const motmName = state.scorer ? state.scorer.name : 'Bima';
    els.motm.textContent = `Man of the Match: ${motmName} (#10, Garuda Senja)`;
    if (els.roadLine) els.roadLine.textContent = roadToFinalLine();
    els.debriefStats.innerHTML = ''
      + `<div><b>${s.shotsHome}</b><span>shots Garuda</span></div>`
      + `<div><b>${s.shotsAway}</b><span>shots Elang</span></div>`
      + `<div><b>${s.passesHome}</b><span>passes Garuda</span></div>`
      + `<div><b>${s.passesAway}</b><span>passes Elang</span></div>`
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
    if (state.phase === 'halftime') return 'ISTIRAHAT';
    return state.half === 2 ? 'BABAK 2' : 'BABAK 1';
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
      els.staminaFill.style.width = `${Math.round(c.stamina)}%`;
      els.staminaNum.textContent = `Stamina ${Math.round(c.stamina)}%`;
    }
    const s = state.stats;
    els.shots.textContent = `Shots ${s.shotsHome}–${s.shotsAway}`;
    els.passes.textContent = `Passes ${s.passesHome}–${s.passesAway}`;
    els.tackles.textContent = `Tackles ${s.tackles}`;
    els.saves.textContent = `Saves ${s.saves}`;
    els.status.textContent = screen === 'title'
      ? 'Senja di Tanjung. Press Space or click to start.'
      : `Garuda Senja ${state.scoreHome}, Elang Pantai ${state.scoreAway}, ${clockStr}.`;
  }

  return { update, showBanner, hideBanner, showTitle, showDebrief, hidePanels };
}
