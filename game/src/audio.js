// Super Strikers — Mini Soccer Cup: synthesized sound effects.
// WebAudio only — no audio files, no network. Everything starts after a user
// gesture, per browser autoplay policy; M toggles mute.

import { G } from './state.js';

let AC = null;

function audio() {
  if (G.muted) return null;
  try {
    if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    return AC;
  } catch (e) {
    return null;
  }
}

function beep(freq, dur, type, vol, slide) {
  const ac = audio();
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, ac.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.12, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g);
  g.connect(ac.destination);
  o.start();
  o.stop(ac.currentTime + dur);
}

function noiseBurst(dur, vol, low) {
  const ac = audio();
  if (!ac) return;
  const len = ac.sampleRate * dur;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = low ? 'lowpass' : 'bandpass';
  f.frequency.value = low ? 900 : 2400;
  const g = ac.createGain();
  g.gain.value = vol || 0.15;
  src.connect(f);
  f.connect(g);
  g.connect(ac.destination);
  src.start();
}

export function sfxKick(power) {
  noiseBurst(0.08, 0.10 + power * 0.06, true);
  beep(150, 0.09, 'triangle', 0.10, 60);
}

export function sfxWhistle(long) {
  beep(2350, long ? 0.7 : 0.25, 'square', 0.05);
  setTimeout(() => beep(2350, long ? 0.7 : 0.25, 'square', 0.05), long ? 750 : 300);
  if (long) setTimeout(() => beep(2350, 0.9, 'square', 0.05), 1500);
}

export function sfxGoal() {
  noiseBurst(1.4, 0.22, false);
  beep(523, 0.18, 'sine', 0.12);
  setTimeout(() => beep(659, 0.18, 'sine', 0.12), 160);
  setTimeout(() => beep(784, 0.35, 'sine', 0.14), 320);
}

export function sfxClick() {
  beep(700, 0.06, 'sine', 0.08);
}
