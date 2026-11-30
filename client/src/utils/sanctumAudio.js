// client/src/utils/sanctumAudio.js
// Adaptive Procedural Web Audio Soundscape & Chime Engine for PRANA: Living Oasis
// Morphs harmonically from expectant minor/sus2 drone -> luminous major-9th Sanctuary chord as the aquifer heals

class SanctumAudioEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.ambientRunning = false;
    this.masterGain = null;
    this.padOscs = [];
    this.padGains = [];
    this.rainNode = null;
    this.rainGain = null;
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.45, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (!this.enabled) {
      this.stopAmbient();
    } else {
      this.startAmbient();
    }
  }

  startAmbient() {
    if (!this.enabled || this.ambientRunning) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;

      // Soft warm ambient chord (4 harmonic sine/triangle voices through gentle lowpass)
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, ctx.currentTime);
      filter.connect(this.masterGain);

      // Start with suspended Csus2 voicing: C3, G3, D4, F4
      const initFreqs = [130.81, 196.0, 293.66, 349.23];
      this.padOscs = [];
      this.padGains = [];

      initFreqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        g.gain.setValueAtTime(idx === 0 ? 0.045 : 0.022, ctx.currentTime);
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.padOscs.push(osc);
        this.padGains.push(g);
      });

      // Soft monsoon rain noise generator (filtered white noise buffer)
      const bufferSize = ctx.sampleRate * 2;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = noiseBuffer;
      rainSrc.loop = true;

      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.setValueAtTime(1150, ctx.currentTime);
      rainFilter.Q.setValueAtTime(0.65, ctx.currentTime);

      const rainGain = ctx.createGain();
      rainGain.gain.setValueAtTime(0.0, ctx.currentTime);

      rainSrc.connect(rainFilter);
      rainFilter.connect(rainGain);
      rainGain.connect(this.masterGain);
      rainSrc.start();

      this.rainNode = rainSrc;
      this.rainGain = rainGain;
      this.ambientRunning = true;
    } catch (e) {
      // Autoplay policies may defer until pointer gesture
    }
  }

  /**
   * Smoothly morph harmonic chord & rain volume based on aquifer health (0..100) and rain intensity (0..1)
   */
  updateMood(aquiferHealth = 45, rainIntensity = 0.15) {
    if (!this.enabled) return;
    if (!this.ambientRunning) return;
    try {
      const ctx = this.ctx;
      if (!ctx) return;
      const now = ctx.currentTime;

      // Tension (<40): C - G - D - Eb (minor), Healing (40-75): C - G - D - E (add9), Sanctuary (>75): C - G - B - E (maj7/9)
      let targetFreqs = [130.81, 196.0, 293.66, 311.13]; // Cm9
      if (aquiferHealth >= 75) {
        targetFreqs = [130.81, 196.0, 246.94, 329.63]; // Cmaj7 ethereal shimmer
      } else if (aquiferHealth >= 42) {
        targetFreqs = [130.81, 196.0, 293.66, 329.63]; // Cadd9 uplifting
      }

      this.padOscs.forEach((osc, i) => {
        osc.frequency.setTargetAtTime(targetFreqs[i], now, 0.8);
      });

      if (this.rainGain) {
        const vol = Math.max(0.002, Math.min(0.055, rainIntensity * 0.05));
        this.rainGain.gain.setTargetAtTime(vol, now, 0.25);
      }
    } catch (e) {
      // ignore closed audio context
    }
  }

  stopAmbient() {
    this.ambientRunning = false;
    try {
      this.padOscs.forEach((o) => {
        try { o.stop(); o.disconnect(); } catch (e) {}
      });
      if (this.rainNode) {
        try { this.rainNode.stop(); this.rainNode.disconnect(); } catch (e) {}
      }
    } catch (e) {
      // ignore
    }
    this.padOscs = [];
    this.padGains = [];
    this.rainNode = null;
    this.rainGain = null;
  }

  playTone(freq, duration = 0.18, type = 'sine', gainVal = 0.07, delaySec = 0) {
    if (!this.enabled) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(gainVal, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + duration);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    } catch (e) {
      // ignore
    }
  }

  playComboChime(combo = 1) {
    // Ascending C-major pentatonic intervals so combos feel musical & rewarding
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
    const freq = scale[Math.min(scale.length - 1, Math.max(0, combo - 1))];
    this.playTone(freq, 0.22, 'sine', 0.08);
    if (combo >= 4) {
      this.playTone(freq * 1.5, 0.25, 'triangle', 0.04, 0.05);
    }
  }

  playBuildChime() {
    [392.0, 523.25, 659.25].forEach((f, idx) => {
      this.playTone(f, 0.26, 'triangle', 0.065, idx * 0.06);
    });
  }

  playCloudBurst() {
    [659.25, 783.99, 987.77].forEach((f, idx) => {
      this.playTone(f, 0.2, 'sine', 0.05, idx * 0.045);
    });
  }

  playVarshaBlessing() {
    // Goosebumps shimmering Cmaj9 arpeggio swell
    [261.63, 392.0, 493.88, 587.33, 659.25, 783.99, 987.77, 1318.51].forEach((f, idx) => {
      this.playTone(f, 0.65, idx % 2 === 0 ? 'sine' : 'triangle', 0.075, idx * 0.07);
    });
  }

  playSanctuaryCrescendo() {
    [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51].forEach((f, idx) => {
      this.playTone(f, 0.9, 'triangle', 0.08, idx * 0.08);
    });
  }

  playAlertPulse() {
    this.playTone(185, 0.14, 'sawtooth', 0.035);
  }
}

export const sanctumAudio = new SanctumAudioEngine();
