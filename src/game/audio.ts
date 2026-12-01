class SoundEngine {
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

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.06, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTick() {
    this.tone(520, 0.08, 'triangle', 0.045, 0);
    this.tone(780, 0.1, 'sine', 0.04, 0.06);
  }

  playScan() {
    this.tone(660, 0.11, 'sine', 0.05, 0);
    this.tone(990, 0.14, 'sine', 0.04, 0.09);
  }

  playWarp() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.24);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playSuccess() {
    this.tone(523.25, 0.11, 'triangle', 0.05, 0);
    this.tone(659.25, 0.12, 'triangle', 0.05, 0.08);
    this.tone(783.99, 0.18, 'sine', 0.055, 0.16);
  }

  playAlert() {
    this.tone(240, 0.14, 'sawtooth', 0.05, 0);
    this.tone(185, 0.18, 'sawtooth', 0.045, 0.12);
  }

  playPromotion() {
    this.tone(440, 0.12, 'triangle', 0.055, 0);
    this.tone(554.37, 0.12, 'triangle', 0.055, 0.09);
    this.tone(659.25, 0.14, 'triangle', 0.055, 0.18);
    this.tone(880, 0.28, 'sine', 0.065, 0.28);
  }

  playTrade() {
    this.tone(740, 0.07, 'sine', 0.045, 0);
    this.tone(920, 0.09, 'sine', 0.04, 0.055);
  }
}

export const sfx = new SoundEngine();
