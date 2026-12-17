import { SoundKind } from '../game/types';

/**
 * Zero-asset procedural Web Audio API synthesizer for sci-fi combat SFX
 * and an optional subtle ambient bridge drone.
 */
export class SynthAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientOsc: OscillatorNode | null = null;
  private ambientGain: GainNode | null = null;
  private lastPlayed = new Map<SoundKind, number>();
  public sfxEnabled = true;
  public ambientEnabled = false;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.24;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.syncAmbient();
  }

  public setAmbient(enabled: boolean): void {
    this.ambientEnabled = enabled;
    this.syncAmbient();
  }

  private syncAmbient(): void {
    if (!this.ctx || !this.masterGain) return;
    if (this.ambientEnabled && !this.ambientOsc) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      filter.type = 'lowpass';
      filter.frequency.value = 140;
      gain.gain.value = 0.08;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      osc.start();
      this.ambientOsc = osc;
      this.ambientGain = gain;
    } else if (!this.ambientEnabled && this.ambientOsc) {
      try {
        this.ambientOsc.stop();
        this.ambientOsc.disconnect();
        this.ambientGain?.disconnect();
      } catch {
        // Ignore
      }
      this.ambientOsc = null;
      this.ambientGain = null;
    }
  }

  public play(kind: SoundKind): void {
    if (!this.sfxEnabled || !this.ctx || !this.masterGain) return;
    if (this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    const minGap = kind === 'laser' || kind === 'interceptor' ? 0.055 : 0.03;
    const prev = this.lastPlayed.get(kind) ?? 0;
    if (now - prev < minGap) return;
    this.lastPlayed.set(kind, now);

    switch (kind) {
      case 'laser':
        this.tone(now, 'triangle', 920, 360, 0.07, 0.14);
        break;
      case 'interceptor':
        this.tone(now, 'square', 1240, 620, 0.055, 0.09);
        break;
      case 'torpedo':
        this.tone(now, 'sawtooth', 320, 140, 0.14, 0.16);
        break;
      case 'artillery_fire':
        this.tone(now, 'sine', 180, 58, 0.24, 0.3);
        break;
      case 'artillery_hit':
        this.noiseBurst(now, 0.34, 420, 0.35);
        this.tone(now, 'sine', 130, 36, 0.32, 0.35);
        break;
      case 'tesla':
        this.tone(now, 'sawtooth', 1600, 420, 0.09, 0.14);
        break;
      case 'warp_in':
        this.tone(now, 'sine', 140, 680, 0.32, 0.26);
        this.tone(now + 0.08, 'triangle', 320, 960, 0.24, 0.15);
        break;
      case 'explosion_small':
        this.noiseBurst(now, 0.15, 700, 0.18);
        break;
      case 'explosion_large':
        this.noiseBurst(now, 0.42, 320, 0.36);
        this.tone(now, 'sine', 95, 28, 0.38, 0.32);
        break;
      case 'crystal':
        this.tone(now, 'sine', 740, 1120, 0.14, 0.16);
        break;
      case 'blossom':
        this.tone(now, 'sawtooth', 220, 980, 0.45, 0.3);
        this.noiseBurst(now + 0.1, 0.55, 520, 0.35);
        break;
      case 'hit_flagship':
        this.tone(now, 'sawtooth', 110, 48, 0.22, 0.32);
        break;
      case 'wave':
        this.tone(now, 'triangle', 330, 440, 0.22, 0.18);
        break;
      case 'victory':
        this.tone(now, 'triangle', 440, 440, 0.18, 0.2);
        this.tone(now + 0.16, 'triangle', 554, 554, 0.18, 0.2);
        this.tone(now + 0.32, 'triangle', 659, 880, 0.36, 0.24);
        break;
      case 'defeat':
        this.tone(now, 'sawtooth', 260, 110, 0.55, 0.26);
        break;
      case 'ui_click':
        this.tone(now, 'sine', 640, 760, 0.04, 0.12);
        break;
    }
  }

  private tone(
    start: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    dur: number,
    vol: number,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + dur);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private noiseBurst(start: number, dur: number, cutoff: number, vol: number): void {
    if (!this.ctx || !this.masterGain) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, start);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(start);
  }
}
