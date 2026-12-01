class SoundFX {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.08, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  buy() {
    this.playTone(523.25, 0.11, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.08, 0.06);
  }

  sell(isProfit: boolean) {
    if (isProfit) {
      this.playTone(587.33, 0.1, 'sine', 0.08, 0);
      this.playTone(783.99, 0.18, 'sine', 0.09, 0.07);
    } else {
      this.playTone(392.0, 0.12, 'triangle', 0.07, 0);
      this.playTone(311.13, 0.18, 'triangle', 0.07, 0.08);
    }
  }

  stopLoss() {
    this.playTone(440, 0.1, 'sine', 0.09, 0);
    this.playTone(554.37, 0.14, 'sine', 0.09, 0.07);
    this.playTone(659.25, 0.2, 'sine', 0.08, 0.14);
  }

  news() {
    this.playTone(740, 0.09, 'sine', 0.06, 0);
    this.playTone(880, 0.12, 'sine', 0.06, 0.09);
  }

  crash() {
    this.playTone(220, 0.18, 'sawtooth', 0.05, 0);
    this.playTone(174.61, 0.26, 'sawtooth', 0.05, 0.12);
  }

  upgrade() {
    this.playTone(523.25, 0.1, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.1, 'triangle', 0.08, 0.08);
    this.playTone(783.99, 0.12, 'triangle', 0.08, 0.16);
    this.playTone(1046.5, 0.24, 'triangle', 0.09, 0.24);
  }

  roundEnd() {
    this.playTone(493.88, 0.12, 'sine', 0.07, 0);
    this.playTone(659.25, 0.14, 'sine', 0.07, 0.1);
    this.playTone(783.99, 0.24, 'sine', 0.08, 0.2);
  }

  limitFill() {
    this.playTone(587.33, 0.1, 'triangle', 0.08, 0);
    this.playTone(740.0, 0.12, 'triangle', 0.08, 0.07);
    this.playTone(880.0, 0.18, 'triangle', 0.08, 0.14);
  }

  bos() {
    this.playTone(440.0, 0.09, 'sine', 0.06, 0);
    this.playTone(659.25, 0.14, 'sine', 0.06, 0.07);
  }

  sweep() {
    this.playTone(622.25, 0.08, 'sine', 0.06, 0);
    this.playTone(523.25, 0.14, 'sine', 0.06, 0.07);
  }
}

export const soundFX = new SoundFX();
