// audio.js — tiny WebAudio synth: every sound is made here, no files, no network.
let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!enabled) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.08, delay = 0) {
  if (!enabled) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const amp = ac.createGain();
  amp.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export function sfx(name) {
  switch (name) {
    case 'card': tone(620, 0.09, 'triangle', 0.07, 880); break;
    case 'hit': noise(0.14, 0.14); tone(150, 0.16, 'square', 0.07, 70); break;
    case 'bigHit': noise(0.24, 0.2); tone(110, 0.3, 'square', 0.1, 45); break;
    case 'block': tone(320, 0.14, 'sine', 0.1, 210); tone(480, 0.1, 'triangle', 0.05, 380, 0.03); break;
    case 'glow': tone(880, 0.22, 'sine', 0.07, 1320); tone(1174, 0.26, 'sine', 0.05, 1568, 0.07); break;
    case 'heal': tone(523, 0.2, 'sine', 0.08); tone(659, 0.2, 'sine', 0.08, null, 0.1); tone(784, 0.3, 'sine', 0.08, null, 0.2); break;
    case 'coin': tone(1318, 0.09, 'square', 0.05); tone(1760, 0.16, 'square', 0.05, null, 0.07); break;
    case 'draw': noise(0.06, 0.04); break;
    case 'hurt': tone(220, 0.2, 'sawtooth', 0.09, 110); break;
    case 'die': tone(392, 0.3, 'triangle', 0.09, 196); noise(0.3, 0.08, 0.05); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.09, null, i * 0.13)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, null, i * 0.17)); break;
    case 'click': tone(740, 0.05, 'triangle', 0.05); break;
    case 'turn': tone(440, 0.12, 'triangle', 0.06, 554); break;
    default: break;
  }
}
