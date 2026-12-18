class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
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

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(520, 0.07, 'triangle', 0.06);
  }

  playApprove() {
    this.playTone(523.25, 0.14, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.08, 0.07);
    this.playTone(783.99, 0.24, 'sine', 0.09, 0.14);
  }

  playReject() {
    this.playTone(340, 0.12, 'triangle', 0.07, 0);
    this.playTone(260, 0.2, 'triangle', 0.07, 0.09);
  }

  playTick(urgent = false) {
    this.playTone(urgent ? 880 : 660, 0.05, 'sine', urgent ? 0.06 : 0.035);
  }

  playBossHit() {
    this.playTone(440, 0.12, 'sawtooth', 0.06, 0);
    this.playTone(659.25, 0.18, 'triangle', 0.09, 0.06);
    this.playTone(880, 0.26, 'sine', 0.08, 0.12);
  }

  playPlayerHurt() {
    this.playTone(190, 0.18, 'sawtooth', 0.07, 0);
    this.playTone(145, 0.26, 'triangle', 0.08, 0.1);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this.playTone(n, 0.28, 'triangle', 0.09, idx * 0.1));
  }
}

export const sound = new SoundEngine();
