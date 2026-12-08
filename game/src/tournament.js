// PRIMERA — Sunday League Cup: the road to this final. The bracket is
// data, not prose: the HUD, the title screen and the full-time debrief all
// render these same lines, so the cup structure reads in every screenshot.
export const TOURNAMENT = {
  name: 'SUNDAY LEAGUE CUP',
  semifinals: [
    { home: 'Muddy Boots', away: 'Dockers', homeGoals: 2, awayGoals: 0 },
    { home: 'Sunday Rovers', away: 'Mechanics', homeGoals: 1, awayGoals: 0 },
  ],
  final: { home: 'Muddy Boots', away: 'Sunday Rovers' },
};

// Two short lines for the corner bracket panel that sits over the sky in
// every screenshot: the semifinals, then today's final. Short team names
// so each line fits on one line in the panel.
export function bracketStripLines() {
  const sf = TOURNAMENT.semifinals
    .map((m) => `${m.home.split(' ')[0]} ${m.homeGoals}–${m.awayGoals} ${m.away.split(' ')[0]}`)
    .join(' · ');
  return [`SF · ${sf}`, `FINAL — Muddy Boots vs Sunday Rovers · today`];
}

// One block for the title screen: every semifinal on its own line, then
// the final this match decides.
export function bracketBlockLines() {
  const lines = TOURNAMENT.semifinals.map(
    (m) => `Semifinal · ${m.home} ${m.homeGoals}–${m.awayGoals} ${m.away}`,
  );
  lines.push(`FINAL · ${TOURNAMENT.final.home} vs ${TOURNAMENT.final.away} — today at the Rec Ground`);
  return lines;
}

// One line for the full-time debrief: how the finalists got here.
export function roadToFinalLine() {
  const sf = TOURNAMENT.semifinals
    .map((m) => `${m.home} ${m.homeGoals}–${m.awayGoals} ${m.away}`)
    .join(' · ');
  return `Road to the final — SF: ${sf}.`;
}
