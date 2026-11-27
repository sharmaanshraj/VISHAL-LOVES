/**
 * Dual-mode Web Audio + HTMLAudio music & SFX engine.
 * - Never autoplays on mount; requires explicit user interaction.
 * - Supports custom licensed MP3 files (via config URL or local file upload).
 * - Falls back seamlessly to a warm procedural Starlight Music Box & Pad synthesizer
 *   so music always works offline and without external 404 audio dependencies.
 */
class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private audioEl: HTMLAudioElement | null = null;
  private customObjectUrl: string | null = null;
  private hasCustomTrack = false;

  private isPlaying = false;
  private isMuted = false;
  private sfxEnabled = true;
  private volume = 0.55;

  private melodyTimer: number | null = null;
  private stepIndex = 0;

  // Dreamy F#maj9 / D#m9 anime-ballad pentatonic music box sequence (Hz)
  private readonly melodyNotes = [
    554.37, 659.25, 739.99, 987.77, 880.0, 739.99, 659.25, 493.88,
    440.0, 554.37, 659.25, 880.0, 739.99, 659.25, 554.37, 493.88,
    587.33, 739.99, 880.0, 1108.73, 987.77, 880.0, 739.99, 659.25,
    493.88, 659.25, 739.99, 880.0, 739.99, 659.25, 554.37, 440.0,
  ];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.masterGain.gain.value = this.isMuted ? 0 : this.volume;
      this.musicGain.gain.value = 0.65;
      this.sfxGain.gain.value = this.sfxEnabled ? 0.8 : 0;

      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public initCustomUrl(url: string | null): void {
    if (!url) return;
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.loop = true;
      this.audioEl.preload = 'auto';
    }
    this.audioEl.src = url;
    this.audioEl.volume = this.isMuted ? 0 : this.volume;
    this.hasCustomTrack = true;
  }

  public loadLocalAudioFile(file: File): string {
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    const url = URL.createObjectURL(file);
    this.customObjectUrl = url;
    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.loop = true;
    }
    this.audioEl.src = url;
    this.audioEl.volume = this.isMuted ? 0 : this.volume;
    this.hasCustomTrack = true;

    if (this.isPlaying) {
      this.stopSynthLoop();
      void this.audioEl.play().catch(() => {});
    }
    return file.name.replace(/\.[^/.]+$/, '');
  }

  public clearCustomTrack(): void {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
    }
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
      this.customObjectUrl = null;
    }
    this.hasCustomTrack = false;
    if (this.isPlaying) {
      this.startSynthLoop();
    }
  }

  public async playMusic(): Promise<boolean> {
    this.ensureContext();
    this.isPlaying = true;
    if (this.hasCustomTrack && this.audioEl) {
      this.stopSynthLoop();
      try {
        this.audioEl.volume = this.isMuted ? 0 : this.volume;
        await this.audioEl.play();
        return true;
      } catch {
        // Fallback to synth if custom MP3 fails
        this.startSynthLoop();
        return true;
      }
    } else {
      this.startSynthLoop();
      return true;
    }
  }

  public pauseMusic(): void {
    this.isPlaying = false;
    this.stopSynthLoop();
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.audioEl) {
      this.audioEl.volume = muted ? 0 : this.volume;
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.audioEl) {
      this.audioEl.volume = this.isMuted ? 0 : this.volume;
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(enabled ? 0.8 : 0, this.ctx.currentTime, 0.04);
    }
  }

  private startSynthLoop(): void {
    this.stopSynthLoop();
    const triggerStep = () => {
      if (!this.isPlaying) return;
      const ctx = this.ensureContext();
      if (ctx && this.musicGain && !this.isMuted) {
        const freq = this.melodyNotes[this.stepIndex % this.melodyNotes.length];
        this.playCelestaNote(ctx, freq, 0.22);
        // Add warm bass pad every 8 notes
        if (this.stepIndex % 8 === 0) {
          const bassFreqs = [185.0, 146.83, 196.0, 164.81];
          const bass = bassFreqs[Math.floor(this.stepIndex / 8) % bassFreqs.length];
          this.playWarmPad(ctx, bass, 3.6);
        }
      }
      this.stepIndex++;
    };

    triggerStep();
    this.melodyTimer = window.setInterval(triggerStep, 580);
  }

  private stopSynthLoop(): void {
    if (this.melodyTimer !== null) {
      clearInterval(this.melodyTimer);
      this.melodyTimer = null;
    }
  }

  private playCelestaNote(ctx: AudioContext, freq: number, gainPeak: number): void {
    if (!this.musicGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.15, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(this.musicGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.65);
    overtone.stop(now + 1.65);
  }

  private playWarmPad(ctx: AudioContext, freq: number, duration: number): void {
    if (!this.musicGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.8);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  public playSfx(
    type:
      | 'arrowShoot'
      | 'heartBurst'
      | 'gateOpen'
      | 'shootingStar'
      | 'cardFlip'
      | 'waxSeal'
      | 'sparkle'
      | 'starlight',
    pitchIndex = 0,
  ): void {
    if (this.isMuted || !this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (type === 'arrowShoot') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.24);
      env.gain.setValueAtTime(0.18, now);
      env.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.26);
    } else if (type === 'heartBurst') {
      const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      chord.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.045);
        env.gain.setValueAtTime(0.001, now + idx * 0.045);
        env.gain.exponentialRampToValueAtTime(0.16, now + idx * 0.045 + 0.02);
        env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 1.4);
        osc.connect(env);
        env.connect(this.sfxGain!);
        osc.start(now + idx * 0.045);
        osc.stop(now + idx * 0.045 + 1.45);
      });
    } else if (type === 'gateOpen') {
      const notes = [293.66, 440.0, 587.33, 880.0];
      notes.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, now + i * 0.14);
        env.gain.setValueAtTime(0.001, now + i * 0.14);
        env.gain.linearRampToValueAtTime(0.15, now + i * 0.14 + 0.12);
        env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 2.1);
        osc.connect(env);
        env.connect(this.sfxGain!);
        osc.start(now + i * 0.14);
        osc.stop(now + i * 0.14 + 2.15);
      });
    } else if (type === 'shootingStar') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1240, now);
      osc.frequency.exponentialRampToValueAtTime(1760, now + 0.18);
      env.gain.setValueAtTime(0.12, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.58);
    } else if (type === 'cardFlip' || type === 'waxSeal') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(type === 'waxSeal' ? 420 : 540, now);
      osc.frequency.exponentialRampToValueAtTime(type === 'waxSeal' ? 680 : 720, now + 0.12);
      env.gain.setValueAtTime(0.12, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.27);
    } else if (type === 'sparkle') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77 + Math.random() * 440, now);
      env.gain.setValueAtTime(0.08, now);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
      osc.connect(env);
      env.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.38);
    } else if (type === 'starlight') {
      const scale = [880.0, 987.77, 1108.73, 1318.51, 1479.98, 1661.22, 1760.0];
      const baseFreq = scale[Math.abs(pitchIndex) % scale.length];

      const osc = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const env = ctx.createGain();
      const shimmerGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(baseFreq * 2, now);

      shimmerGain.gain.setValueAtTime(0.18, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.065, now + 0.025);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

      osc.connect(env);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(env);
      env.connect(this.sfxGain);

      osc.start(now);
      shimmer.start(now);
      osc.stop(now + 0.75);
      shimmer.stop(now + 0.75);
    }
  }
}

export const audioEngine = new RomanticAudioEngine();
