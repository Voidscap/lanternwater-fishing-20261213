// Synthesized sound: every noise is made with WebAudio oscillators and filtered
// noise, so the game ships no audio files. Sounds start after the first input,
// as browsers require, and M mutes them.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function ensure() {
  if (ctx) return ctx;
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.1, delay = 0, type = 'lowpass') {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 1800, 0.06, 0, 'bandpass'); },
  splash(big = false) { noise(big ? 0.5 : 0.28, big ? 700 : 1100, big ? 0.16 : 0.09); tone(320, 0.18, 'sine', 0.05, 140); },
  nibble() { tone(880, 0.07, 'sine', 0.05, 660); },
  bite() { tone(1180, 0.1, 'triangle', 0.14, 880); tone(1560, 0.14, 'triangle', 0.12, 1180, 0.07); },
  hook() { noise(0.15, 2400, 0.08, 0, 'highpass'); tone(520, 0.12, 'triangle', 0.1, 780); },
  reel() { tone(2100, 0.03, 'square', 0.015); },
  strain() { tone(140, 0.2, 'sawtooth', 0.03, 110); },
  snap() { noise(0.12, 3000, 0.14, 0, 'highpass'); tone(900, 0.25, 'sine', 0.08, 220); },
  catchJingle(rarity = 1) {
    const base = 523 + rarity * 40;
    [0, 4, 7, 12].forEach((semi, i) => tone(base * Math.pow(2, semi / 12), 0.34, 'triangle', 0.11, null, i * 0.09));
  },
  coin() { tone(1320, 0.09, 'square', 0.05); tone(1760, 0.16, 'square', 0.05, null, 0.07); },
  buy() { tone(784, 0.1, 'triangle', 0.1); tone(1046, 0.18, 'triangle', 0.1, null, 0.08); },
  denied() { tone(196, 0.18, 'square', 0.06, 147); },
  birdsong() { tone(2400, 0.09, 'sine', 0.025, 3000); tone(2800, 0.08, 'sine', 0.02, 2300, 0.12); },
};
