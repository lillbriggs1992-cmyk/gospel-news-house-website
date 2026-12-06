// Harmonic worship synth preview player used when a track has no uploaded MP3 file yet.
class WorshipSynthPreview {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private timer: number | null = null;
  private activeOscs: OscillatorNode[] = [];
  private isPlaying = false;
  private volume = 0.65;

  private chords: number[][] = [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [174.61, 220.0, 261.63, 349.23], // Fmaj7
    [196.0, 246.94, 293.66, 392.0],  // G6
  ];
  private step = 0;

  public start(seedOffset = 0) {
    this.stop();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.value = 0.08 * this.volume;
    this.gainNode.connect(this.ctx.destination);
    this.isPlaying = true;
    this.step = seedOffset % this.chords.length;

    const triggerChord = () => {
      if (!this.ctx || !this.gainNode || !this.isPlaying) return;
      this.clearOscs();
      const chord = this.chords[this.step % this.chords.length];
      this.step += 1;
      const now = this.ctx.currentTime;

      chord.forEach((freq, idx) => {
        if (!this.ctx || !this.gainNode) return;
        const osc = this.ctx.createOscillator();
        const voiceGain = this.ctx.createGain();
        osc.type = idx === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);

        voiceGain.gain.setValueAtTime(0.001, now);
        voiceGain.gain.exponentialRampToValueAtTime(0.22 / chord.length, now + 0.35);
        voiceGain.gain.exponentialRampToValueAtTime(0.08 / chord.length, now + 2.2);

        osc.connect(voiceGain);
        voiceGain.connect(this.gainNode);
        osc.start(now);
        osc.stop(now + 2.35);
        this.activeOscs.push(osc);
      });
    };

    triggerChord();
    this.timer = window.setInterval(triggerChord, 2300);
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(0.08 * this.volume, this.ctx.currentTime, 0.05);
    }
  }

  private clearOscs() {
    for (const osc of this.activeOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    }
    this.activeOscs = [];
  }

  public stop() {
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.clearOscs();
    if (this.ctx) {
      this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
    this.gainNode = null;
  }
}

export const synthPreview = new WorshipSynthPreview();
