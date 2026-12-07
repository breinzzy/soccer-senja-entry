// All sound is synthesised with WebAudio: a kick thump, a referee whistle,
// a crowd swell and a goal horn. No audio files are shipped, nothing loads
// over the network, and every call is safe before the first user gesture.
export function createAudio() {
  let ctx = null;
  let crowdGain = null;
  let crowdOn = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 480;
      filter.Q.value = 0.6;
      crowdGain = ctx.createGain();
      crowdGain.gain.value = 0.0;
      noise.connect(filter).connect(crowdGain).connect(ctx.destination);
      noise.start();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function blip(freq, dur, type, vol, when = 0) {
    const ac = ensure();
    if (!ac) return;
    try {
      const t = ac.currentTime + when;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch { /* sound is decoration, never a crash */ }
  }

  function kick(power = 1) {
    const ac = ensure();
    if (!ac) return;
    try {
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      gain.gain.setValueAtTime(0.5 * power, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    } catch { /* ignore */ }
  }

  function whistle(times = 1) {
    for (let i = 0; i < times; i += 1) {
      blip(2350, 0.22, 'square', 0.12, i * 0.3);
      blip(2470, 0.22, 'square', 0.08, i * 0.3);
    }
  }

  function setCrowd(level) {
    const ac = ensure();
    if (!ac || !crowdGain) return;
    try {
      if (ac.state === 'suspended') void ac.resume();
      crowdGain.gain.setTargetAtTime(level, ac.currentTime, 0.4);
      crowdOn = level > 0.01;
    } catch { /* ignore */ }
  }

  function cheer() {
    setCrowd(0.5);
    blip(523, 0.5, 'sawtooth', 0.06);
    blip(659, 0.5, 'sawtooth', 0.06);
    blip(784, 0.6, 'sawtooth', 0.07);
    window.setTimeout(() => setCrowd(crowdOn ? 0.12 : 0.0), 2400);
  }

  function goalHorn() {
    blip(220, 0.7, 'sawtooth', 0.12);
    blip(277, 0.7, 'sawtooth', 0.1);
    blip(330, 0.9, 'sawtooth', 0.12, 0.1);
  }

  // The bending shot whistles past: a rising filtered-noise swish.
  function swish() {
    const ac = ensure();
    if (!ac) return;
    try {
      const t = ac.currentTime;
      const dur = 0.45;
      const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      const noise = ac.createBufferSource();
      noise.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(500, t);
      filter.frequency.exponentialRampToValueAtTime(2600, t + dur);
      filter.Q.value = 1.4;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      noise.connect(filter).connect(gain).connect(ac.destination);
      noise.start(t);
    } catch { /* sound is decoration, never a crash */ }
  }

  return { ensure, kick, whistle, cheer, goalHorn, swish, setCrowd };
}
