// client/src/utils/soundFx.js
// Web Audio API Synthesized Hydro-Chimes & Feedback FX (no external MP3 assets required)

let audioCtx = null;
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
let dropNoteIdx = 0;

function ensureContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(freq, duration = 0.12, type = 'sine', gainVal = 0.045, enabled = true) {
  if (!enabled) return;
  try {
    const ctx = ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  } catch (e) {
    // Audio playback blocked before interaction or unsupported
  }
}

export function playDropChime(enabled = true) {
  const freq = PENTATONIC[dropNoteIdx % PENTATONIC.length];
  dropNoteIdx += 1;
  playTone(freq, 0.14, 'sine', 0.035, enabled);
}

export function playStarChime(enabled = true) {
  playTone(880, 0.15, 'triangle', 0.055, enabled);
  setTimeout(() => playTone(1174, 0.18, 'sine', 0.05, enabled), 70);
}

export function playVictoryFanfare(enabled = true) {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    setTimeout(() => playTone(freq, 0.25, 'triangle', 0.055, enabled), i * 110);
  });
}

export function playAlertTone(enabled = true) {
  playTone(170, 0.12, 'sawtooth', 0.03, enabled);
}
