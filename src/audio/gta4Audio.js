/**
 * GTA IV Audio Engine
 * - Streams `assets/audio/gta4-theme.mp3` only when music is started.
 * - Synthesizes a punchy 9mm gunshot + brass shell casing clink on fire.
 */
export class Gta4AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;

    this.isPlaying = false;
    this.isMuted = false;
    this.targetVolume = 0.72;
    this.fadeTimer = null;

    this.onStateChange = null;

    // The 3 MB theme is only downloaded once someone actually starts it
    this.themeAudio = new Audio();
    this.themeAudio.preload = 'none';
    this.themeAudio.src = 'assets/audio/gta4-theme.mp3';
    this.themeAudio.loop = true;
    this.themeAudio.volume = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 0.9;
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(1.0);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  createNoiseBuffer(seconds) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  /**
   * Synthesize a heavy, cinematic pistol gunshot + slide clack + shell clink.
   */
  playGunshot() {
    this.ensureContext();
    const now = this.ctx.currentTime;

    // 1. Sub-bass punch
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(175, now);
    subOsc.frequency.exponentialRampToValueAtTime(34, now + 0.19);
    subGain.gain.setValueAtTime(1.05, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start(now);
    subOsc.stop(now + 0.25);

    // 2. Gunpowder crack + tail
    const crackSrc = this.ctx.createBufferSource();
    crackSrc.buffer = this.noiseBuffer;
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.setValueAtTime(1650, now);
    crackFilter.frequency.exponentialRampToValueAtTime(320, now + 0.55);
    crackFilter.Q.value = 0.7;

    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(1.3, now);
    crackGain.gain.exponentialRampToValueAtTime(0.18, now + 0.08);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);

    crackSrc.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.masterGain);
    crackSrc.start(now);
    crackSrc.stop(now + 0.74);

    // 3. Metallic slide clack
    const clackOsc = this.ctx.createOscillator();
    const clackGain = this.ctx.createGain();
    clackOsc.type = 'square';
    clackOsc.frequency.setValueAtTime(2400, now + 0.03);
    clackOsc.frequency.exponentialRampToValueAtTime(680, now + 0.075);
    clackGain.gain.setValueAtTime(0.001, now);
    clackGain.gain.setValueAtTime(0.18, now + 0.03);
    clackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    clackOsc.connect(clackGain);
    clackGain.connect(this.masterGain);
    clackOsc.start(now + 0.025);
    clackOsc.stop(now + 0.09);

    // 4. Spent brass shell casing bounce
    [0.36, 0.49].forEach((offset, idx) => {
      const shell = this.ctx.createOscillator();
      const shellGain = this.ctx.createGain();
      shell.type = 'sine';
      const pitch = idx === 0 ? 4150 : 4420;
      shell.frequency.setValueAtTime(pitch, now + offset);
      shell.frequency.exponentialRampToValueAtTime(pitch * 0.88, now + offset + 0.06);
      shellGain.gain.setValueAtTime(idx === 0 ? 0.08 : 0.045, now + offset);
      shellGain.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.07);
      shell.connect(shellGain);
      shellGain.connect(this.masterGain);
      shell.start(now + offset);
      shell.stop(now + offset + 0.075);
    });
  }

  /**
   * Smoothly ramp HTMLAudioElement volume without abrupt jumps.
   */
  fadeVolume(toVolume, durationMs = 900) {
    clearInterval(this.fadeTimer);
    const startVol = this.themeAudio.volume;
    const target = this.isMuted ? 0 : toVolume;
    const steps = 24;
    const stepMs = durationMs / steps;
    let step = 0;

    this.fadeTimer = window.setInterval(() => {
      step++;
      const t = step / steps;
      this.themeAudio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * t));
      if (step >= steps) {
        clearInterval(this.fadeTimer);
        this.themeAudio.volume = target;
      }
    }, stepMs);
  }

  /**
   * Start the background music. `from` jumps to a time in seconds.
   */
  startMusic({ from = null, volume = 0.72 } = {}) {
    if (from !== null) {
      this.themeAudio.currentTime = from;
    }
    this.isPlaying = true;
    this.targetVolume = volume;
    this.onStateChange?.();
    this.themeAudio.volume = 0;

    const playPromise = this.themeAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise
        .then(() => {
          this.fadeVolume(this.targetVolume, 1100);
        })
        .catch(() => {
          // Blocked or failed to load: show as off so the button can retry
          this.isPlaying = false;
          this.onStateChange?.();
        });
    } else {
      this.fadeVolume(this.targetVolume, 1100);
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.9, this.ctx.currentTime, 0.04);
    }
    this.fadeVolume(this.targetVolume, 220);
    this.onStateChange?.();
    return this.isMuted;
  }

  setMusicDuck(ducked) {
    this.targetVolume = ducked ? 0.34 : 0.72;
    if (this.isPlaying) {
      this.fadeVolume(this.targetVolume, 850);
    }
  }
}
