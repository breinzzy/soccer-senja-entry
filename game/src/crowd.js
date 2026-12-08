// The bamboo stand's crowd: a Mexican wave that sweeps the stand when a
// goal goes in, and a low idle sway otherwise. Pure functions of time and
// seat index, so the renderer only paints what this module decides — the
// wave crest travels along the stand, each seat jumping as it passes.
export function crowdJumpY(excitement, time, seatIndex) {
  const idle = Math.sin(time * 1.4 + seatIndex) * 0.05;
  if (excitement <= 0.05) return idle;
  const wave = Math.sin(time * 7 - seatIndex * 0.22);
  const crest = Math.max(0, wave);
  return idle + crest * crest * excitement * 1.7;
}

export function crowdWaveHeight(excitement) {
  return excitement > 0.05 ? 1.7 * excitement : 0;
}
