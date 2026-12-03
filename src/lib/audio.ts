/**
 * Procedural Web Audio API typewriter sound synthesizer.
 *
 * Self-authored synthesis using offline AudioBuffers (zero external copyrighted
 * samples). Pre-rendered into short PCM AudioBuffers on unlock for <30ms
 * trigger latency and clean iOS Safari AudioContext.resume() handling.
 */

export type SoundKind =
  | 'key'
  | 'space'
  | 'return'
  | 'jam'
  | 'ratchet'
  | 'bell';

interface SoundBank {
  keys: AudioBuffer[];
  space: AudioBuffer;
  carriageReturn: AudioBuffer;
  bell: AudioBuffer;
  jam: AudioBuffer;
  ratchet: AudioBuffer;
}

class TypewriterAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bank: SoundBank | null = null;
  private lastKeyVariant = -1;
  private volume = 0.65;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.bank = this.buildSoundBank(this.ctx);
    }
    return this.ctx;
  }

  public async unlock(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx) return false;

    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      // 1-sample silent trigger unlocks audio hardware reliably on iOS Safari.
      const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
      return ctx.state === 'running';
    } catch {
      return false;
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.min(1, Math.max(0, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.volume,
        this.ctx.currentTime,
        0.015
      );
    }
  }

  public play(kind: SoundKind): void {
    if (this.volume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.bank || !this.masterGain) return;

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    let buffer: AudioBuffer;
    let playbackRate = 1;

    switch (kind) {
      case 'key': {
        // Pick a non-repeating mechanical hammer variation out of 4 buffers.
        let idx = Math.floor(Math.random() * this.bank.keys.length);
        if (idx === this.lastKeyVariant) {
          idx = (idx + 1) % this.bank.keys.length;
        }
        this.lastKeyVariant = idx;
        buffer = this.bank.keys[idx];
        playbackRate = 0.97 + Math.random() * 0.06;
        break;
      }
      case 'space':
        buffer = this.bank.space;
        playbackRate = 0.98 + Math.random() * 0.04;
        break;
      case 'return':
        buffer = this.bank.carriageReturn;
        break;
      case 'bell':
        buffer = this.bank.bell;
        break;
      case 'jam':
        buffer = this.bank.jam;
        break;
      case 'ratchet':
        buffer = this.bank.ratchet;
        playbackRate = 0.96 + Math.random() * 0.08;
        break;
    }

    try {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = playbackRate;
      source.connect(this.masterGain);
      source.start(0);
    } catch {
      /* Ignore transient browser audio interruptions. */
    }
  }

  private buildSoundBank(ctx: AudioContext): SoundBank {
    return {
      keys: [
        this.synthKeyStrike(ctx, 1850, 195, 1.0),
        this.synthKeyStrike(ctx, 2120, 215, 0.94),
        this.synthKeyStrike(ctx, 1680, 182, 0.98),
        this.synthKeyStrike(ctx, 2320, 205, 0.91),
      ],
      space: this.synthSpaceThud(ctx),
      carriageReturn: this.synthCarriageReturnWithBell(ctx),
      bell: this.synthBell(ctx, 0.42),
      jam: this.synthJamThunk(ctx),
      ratchet: this.synthRatchet(ctx),
    };
  }

  private synthKeyStrike(
    ctx: AudioContext,
    clickFreq: number,
    bodyFreq: number,
    gainScale: number
  ): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 0.055);
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const noise = Math.random() * 2 - 1;
      lp = lp * 0.72 + noise * 0.28;
      // Crisp platen strike transient + brief metallic keybar ping + dampened body
      const strikeEnv = Math.exp(-t * 170);
      const snapEnv = Math.exp(-t * 280);
      const metallic = Math.sin(2 * Math.PI * clickFreq * t) * snapEnv * 0.35;
      const body = Math.sin(2 * Math.PI * bodyFreq * t) * Math.exp(-t * 95) * 0.28;
      const clack = (noise - lp) * strikeEnv * 0.65;
      data[i] = Math.tanh((metallic + body + clack) * 0.85 * gainScale);
    }
    return buf;
  }

  private synthSpaceThud(ctx: AudioContext): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 0.068);
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const noise = Math.random() * 2 - 1;
      lp = lp * 0.86 + noise * 0.14;
      const thud =
        Math.sin(2 * Math.PI * (135 - t * 380) * t) * Math.exp(-t * 75) * 0.55;
      const spring = Math.sin(2 * Math.PI * 520 * t) * Math.exp(-t * 140) * 0.16;
      const brush = lp * Math.exp(-t * 110) * 0.35;
      data[i] = Math.tanh(thud + spring + brush);
    }
    return buf;
  }

  private synthCarriageReturnWithBell(ctx: AudioContext): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 0.48);
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const noise = Math.random() * 2 - 1;
      lp = lp * 0.78 + noise * 0.22;

      // Rapid mechanical carriage zip (0 -> 140ms) with subtle gear tooth ticks
      let slide = 0;
      if (t < 0.14) {
        const slideEnv = Math.sin((t / 0.14) * Math.PI);
        const gearPulse = 0.5 + 0.5 * Math.sin(2 * Math.PI * 68 * t);
        slide = (noise - lp * 0.5) * slideEnv * (0.16 + 0.14 * gearPulse);
      }

      // Bright carriage bell starting at ~65ms
      let bell = 0;
      if (t >= 0.06) {
        const bt = t - 0.06;
        const env = Math.exp(-bt * 8.2) * (1 - Math.exp(-bt * 900));
        bell =
          (Math.sin(2 * Math.PI * 2093 * bt) * 0.5 +
            Math.sin(2 * Math.PI * 3140 * bt) * 0.25 +
            Math.sin(2 * Math.PI * 4195 * bt) * 0.14) *
          env *
          0.42;
      }

      data[i] = Math.tanh(slide + bell);
    }
    return buf;
  }

  private synthBell(ctx: AudioContext, durationSec: number): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const env = Math.exp(-t * 8.5) * (1 - Math.exp(-t * 900));
      data[i] =
        (Math.sin(2 * Math.PI * 2093 * t) * 0.5 +
          Math.sin(2 * Math.PI * 3140 * t) * 0.26 +
          Math.sin(2 * Math.PI * 4195 * t) * 0.12) *
        env *
        0.45;
    }
    return buf;
  }

  private synthJamThunk(ctx: AudioContext): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 0.11);
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const noise = Math.random() * 2 - 1;
      lp = lp * 0.9 + noise * 0.1;
      const stop = Math.sin(2 * Math.PI * 92 * t) * Math.exp(-t * 48) * 0.65;
      const latch = Math.sin(2 * Math.PI * 410 * t) * Math.exp(-t * 160) * 0.22;
      data[i] = Math.tanh(stop + latch + lp * Math.exp(-t * 60) * 0.35);
    }
    return buf;
  }

  private synthRatchet(ctx: AudioContext): AudioBuffer {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * 0.052);
    const buf = ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      // Double tiny pawl-and-gear tooth clicks spaced ~18ms apart
      const p1 = Math.exp(-t * 280) * Math.sin(2 * Math.PI * 1450 * t);
      const t2 = t - 0.018;
      const p2 =
        t2 > 0
          ? Math.exp(-t2 * 280) * Math.sin(2 * Math.PI * 1620 * t2) * 0.85
          : 0;
      data[i] = Math.tanh((p1 + p2) * 0.36);
    }
    return buf;
  }
}

export const typewriterAudio = new TypewriterAudioEngine();
