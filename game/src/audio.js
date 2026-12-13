// audio.js — synthesised WebAudio: cast whoosh, splash, bite plip, reel
// clicks, line strain and a catch chime that rises with rarity. No assets.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, { type = 'sine', gain = 0.12, slide = 0, delay = 0 } = {}) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, { gain = 0.1, freq = 900, delay = 0 } = {}) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const filter = c.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  cast()   { noise(0.35, { gain: 0.06, freq: 1400 }); },
  splash() { noise(0.28, { gain: 0.14, freq: 700 }); tone(320, 0.18, { slide: -180, gain: 0.05 }); },
  nibble() { tone(660, 0.07, { type: 'triangle', gain: 0.05 }); },
  bite()   { tone(880, 0.12, { type: 'triangle', gain: 0.14 }); tone(1174, 0.16, { type: 'triangle', gain: 0.12, delay: 0.09 }); noise(0.2, { gain: 0.1, freq: 900 }); },
  hook()   { tone(520, 0.1, { type: 'square', gain: 0.05, slide: 260 }); },
  reel()   { tone(1500 + Math.random() * 500, 0.03, { type: 'square', gain: 0.015 }); },
  strain() { tone(190, 0.22, { type: 'sawtooth', gain: 0.035, slide: 60 }); },
  snap()   { noise(0.12, { gain: 0.18, freq: 2400 }); tone(1400, 0.25, { slide: -1100, gain: 0.08 }); },
  escape() { noise(0.4, { gain: 0.12, freq: 600 }); tone(392, 0.3, { slide: -140, gain: 0.07 }); },
  coin()   { tone(1318, 0.09, { type: 'triangle', gain: 0.09 }); tone(1760, 0.14, { type: 'triangle', gain: 0.09, delay: 0.07 }); },
  buy()    { tone(1046, 0.09, { type: 'triangle', gain: 0.1 }); tone(1568, 0.16, { type: 'triangle', gain: 0.1, delay: 0.08 }); },
  denied() { tone(220, 0.16, { type: 'square', gain: 0.05 }); },
  catchChime(rarity) {
    const base = { common: 523, uncommon: 587, rare: 659, legendary: 784 }[rarity] || 523;
    const notes = rarity === 'legendary' ? [1, 1.25, 1.5, 2, 2.5] : rarity === 'rare' ? [1, 1.25, 1.5, 2] : [1, 1.25, 1.5];
    notes.forEach((m, i) => tone(base * m, 0.34, { type: 'triangle', gain: 0.11, delay: i * 0.11 }));
    noise(0.3, { gain: 0.1, freq: 800 });
  },
  unlock() { [659, 880, 1174].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.1, delay: i * 0.1 })); },
  dayEnd(good) {
    const seq = good ? [523, 659, 784, 1046] : [392, 330, 262];
    seq.forEach((f, i) => tone(f, 0.4, { type: 'triangle', gain: 0.1, delay: i * 0.16 }));
  },
};
