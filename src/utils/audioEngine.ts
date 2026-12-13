/**
 * Web Audio API engine for optional original ambient pad music and subtle UI chimes.
 * Never autoplays without explicit user interaction.
 */

class StudyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;

  private ambientPlaying = false;
  private ambientVolume = 0.28;
  private sfxVolume = 0.45;
  private sfxEnabled = true;

  private chordTimer: number | null = null;
  private activeOscs: OscillatorNode[] = [];
  private dataArray: Uint8Array<ArrayBuffer> | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 1;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.85;
      this.dataArray = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.ambientVolume;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? this.sfxVolume : 0;

      this.ambientGain.connect(this.analyser);
      this.sfxGain.connect(this.analyser);
      this.analyser.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  public isSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext,
    );
  }

  public setAmbientVolume(vol: number) {
    this.ambientVolume = Math.max(0, Math.min(1, vol));
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.ambientVolume, this.ctx.currentTime, 0.08);
    }
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.sfxGain && this.ctx) {
      const target = this.sfxEnabled ? this.sfxVolume : 0;
      this.sfxGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    }
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    if (this.sfxGain && this.ctx) {
      const target = enabled ? this.sfxVolume : 0;
      this.sfxGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
    }
  }

  public isAmbientPlaying(): boolean {
    return this.ambientPlaying;
  }

  public startAmbient() {
    if (this.ambientPlaying) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain) return;

    this.ambientPlaying = true;
    // Gentle warm ambient chords (Cmaj9 -> Am9 -> Fmaj7 -> G6)
    const chords = [
      [130.81, 196.0, 246.94, 293.66],
      [110.0, 164.81, 220.0, 246.94],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 329.63],
    ];
    let step = 0;

    const triggerChord = () => {
      if (!this.ambientPlaying || !this.ctx || !this.ambientGain) return;
      const now = this.ctx.currentTime;
      const freqs = chords[step % chords.length];
      step += 1;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(640, now);
      filter.Q.value = 0.6;

      const chordEnv = this.ctx.createGain();
      chordEnv.gain.setValueAtTime(0.0001, now);
      chordEnv.gain.linearRampToValueAtTime(0.11, now + 1.8);
      chordEnv.gain.setValueAtTime(0.11, now + 3.6);
      chordEnv.gain.exponentialRampToValueAtTime(0.0001, now + 6.2);

      filter.connect(chordEnv);
      chordEnv.connect(this.ambientGain);

      freqs.forEach((f, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        osc.detune.setValueAtTime((idx - 1.5) * 4, now);
        osc.connect(filter);
        osc.start(now);
        osc.stop(now + 6.3);
        this.activeOscs.push(osc);
        osc.onended = () => {
          this.activeOscs = this.activeOscs.filter((o) => o !== osc);
        };
      });
    };

    triggerChord();
    this.chordTimer = window.setInterval(triggerChord, 5200);
  }

  public stopAmbient() {
    this.ambientPlaying = false;
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    const ctx = this.ctx;
    if (ctx) {
      this.activeOscs.forEach((osc) => {
        try {
          osc.stop(ctx.currentTime + 0.05);
        } catch {
          // ignore already stopped
        }
      });
    }
    this.activeOscs = [];
  }

  public playChime(kind: 'start' | 'complete' | 'switch' = 'start') {
    if (!this.sfxEnabled || this.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime;
    const notes =
      kind === 'complete'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'switch'
          ? [587.33, 783.99]
          : [440, 554.37, 659.25];

    notes.forEach((freq, i) => {
      const startAt = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(0.16, startAt + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.65);

      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(startAt);
      osc.stop(startAt + 0.7);
    });
  }

  public getWaveformBars(barCount = 24): number[] {
    if (!this.analyser || !this.dataArray || !this.ambientPlaying) {
      return Array.from({ length: barCount }, () => 0);
    }
    this.analyser.getByteFrequencyData(this.dataArray);
    const out: number[] = [];
    const len = this.dataArray.length;
    for (let i = 0; i < barCount; i++) {
      const idx = Math.min(len - 1, Math.floor((i / barCount) * (len * 0.75)));
      out.push(this.dataArray[idx] / 255);
    }
    return out;
  }
}

export const studyAudio = new StudyAudioEngine();
