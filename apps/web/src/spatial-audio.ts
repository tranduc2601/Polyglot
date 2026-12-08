/**
 * Polyglot Platform - Spatial Audio & Micro-Haptics Engine
 * Provides synthesized tactile soundscapes, physical mechanical clicks,
 * resonant 3D click shockwaves, and acoustic pitch contour synthesis
 * using zero-overhead native Web Audio API (no audio files required).
 *
 * Automatically silent in Basic mode or when muted.
 */

class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private volume: number = 0.18; // Soft, ambient, non-intrusive volume
  private sources = new Set<OscillatorNode>();
  private nodes = new Set<AudioNode>();
  private onVisibility = () => {
    if (document.hidden) this.closeContext();
  };

  public activate() {
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", this.onVisibility);
  }

  private closeContext() {
    for (const source of this.sources) {
      source.onended = null;
      try { source.stop(); } catch {}
    }
    this.sources.clear();
    this.nodes.forEach((node) => node.disconnect());
    this.nodes.clear();
    const ctx = this.ctx;
    this.ctx = null;
    if (ctx && ctx.state !== "closed") void ctx.close().catch(() => {});
  }

  public dispose() {
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", this.onVisibility);
    this.closeContext();
  }

  private track(oscillator: OscillatorNode, ...nodes: AudioNode[]) {
    this.sources.add(oscillator);
    [oscillator, ...nodes].forEach((node) => this.nodes.add(node));
    oscillator.onended = () => {
      this.sources.delete(oscillator);
      for (const node of [oscillator, ...nodes]) {
        node.disconnect();
        this.nodes.delete(node);
      }
      oscillator.onended = null;
    };
  }

  constructor() {
    if (typeof window !== "undefined") {
      try {
        this.muted = localStorage.getItem("polyglot.spatial-audio.muted") === "true";
      } catch {}
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined" || typeof document === "undefined") return null;
    if (this.muted || document.hidden || this.sources.size >= 24) return null;
    if (document.documentElement.getAttribute("data-presentation-mode") !== "cinematic") {
      return null;
    }

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try { this.ctx = new AudioCtx(); } catch { return null; }
      }
    }

    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean) {
    this.muted = mute;
    if (mute) this.closeContext();
    try {
      localStorage.setItem("polyglot.spatial-audio.muted", String(mute));
    } catch {}
    if (typeof window !== "undefined") window.dispatchEvent(new Event("polyglot:spatial-audio"));
  }

  public toggleMuted(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  /**
   * Tactile mechanical switch click on button press
   */
  public playClickSound() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(80, now + 0.035);

      gain.gain.setValueAtTime(this.volume * 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

      osc.connect(gain);
      gain.connect(ctx.destination);

      this.track(osc, gain);

      osc.start(now);
      osc.stop(now + 0.035);
    } catch {}
  }

  /**
   * Deep acoustic sub-bass pulse on whole-interface 3D shockwave
   */
  public playShockwaveSound() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(85, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.28);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(140, now);
      filter.frequency.exponentialRampToValueAtTime(40, now + 0.28);

      gain.gain.setValueAtTime(this.volume * 0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      this.track(osc, filter, gain);

      osc.start(now);
      osc.stop(now + 0.28);
    } catch {}
  }

  /**
   * Resonant snap when Hanzi 3D radicals separate or converge
   */
  public playRadicalSnapSound(ratio: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const baseFreq = 260 + ratio * 320;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.7, now + 0.06);

      gain.gain.setValueAtTime(this.volume * 0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.connect(gain);
      gain.connect(ctx.destination);

      this.track(osc, gain);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch {}
  }

  /**
   * Synthesize Vietnamese 6-tone pitch trajectory (F0 frequency contour)
   */
  public playToneContour(toneKey: string) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      const duration = 0.32;

      switch (toneKey.toLowerCase()) {
        case "sắc":
        case "sac":
          // Tone 5: Sharp rise (35 → 45) e.g., 220Hz → 340Hz
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(350, now + duration);
          break;
        case "huyền":
        case "huyen":
          // Tone 2: Low falling (21) e.g., 220Hz → 165Hz
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(160, now + duration);
          break;
        case "hỏi":
        case "hoi":
          // Tone 4: Dipping-rising (313) e.g., 210Hz → 155Hz → 230Hz
          osc.frequency.setValueAtTime(210, now);
          osc.frequency.exponentialRampToValueAtTime(155, now + duration * 0.5);
          osc.frequency.exponentialRampToValueAtTime(230, now + duration);
          break;
        case "ngã":
        case "nga":
          // Tone 3: Rising glottalized (35 glottal)
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(270, now + duration * 0.4);
          osc.frequency.exponentialRampToValueAtTime(340, now + duration);
          break;
        case "nặng":
        case "nang":
          // Tone 6: Short dropping with abrupt stop (21 drop)
          osc.frequency.setValueAtTime(200, now);
          osc.frequency.exponentialRampToValueAtTime(130, now + 0.18);
          break;
        default:
          // Tone 1 Ngang (mid-level steady ~220Hz)
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.setValueAtTime(220, now + duration);
          break;
      }

      gain.gain.setValueAtTime(this.volume * 0.5, now);
      const effectiveDuration =
        toneKey === "nặng" || toneKey === "nang" ? 0.18 : duration;
      gain.gain.exponentialRampToValueAtTime(0.001, now + effectiveDuration);

      osc.connect(gain);
      gain.connect(ctx.destination);

      this.track(osc, gain);

      osc.start(now);
      osc.stop(now + effectiveDuration);
    } catch {}
  }
}

export const spatialAudio = new SpatialAudioEngine();
