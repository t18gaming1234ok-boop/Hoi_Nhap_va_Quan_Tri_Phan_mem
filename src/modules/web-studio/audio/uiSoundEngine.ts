import type { BlenderApp } from '../../../scene/BlenderApp';

const STORAGE_KEY = 'tt_ui_sfx_enabled_v1';

/**
 * Programmatic Web Audio UI Sound Engine (follows `ui-sound-design` skill rules):
 * - Single shared AudioContext unlocked on first user gesture.
 * - Never calls exponentialRampToValueAtTime(0, ...) — always uses 0.001 floor.
 * - Subtle, luxury glass sound palette + celebratory "Ka-Ching" & coin shower for payroll.
 * - Respects user preference & `prefers-reduced-motion` for visual bursts.
 */
class UiSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private lastHoverAt = 0;
  private lastScene = '';
  private attached = false;
  private listeners = new Set<(enabled: boolean) => void>();
  private pointerDownHandler: ((e: PointerEvent) => void) | null = null;
  private pointerOverHandler: ((e: PointerEvent) => void) | null = null;
  private changeHandler: ((e: Event) => void) | null = null;
  private unsubscribeApp: (() => void) | null = null;

  constructor() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === '0') this.enabled = false;
    } catch {
      // default enabled
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    try {
      window.localStorage.setItem(STORAGE_KEY, val ? '1' : '0');
    } catch {
      // ignore
    }
    for (const cb of this.listeners) cb(val);
    if (val) this.playToggle(true);
  }

  public onChange(cb: (enabled: boolean) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    peakGain: number,
    type: OscillatorType = 'sine',
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + durationSec);
    }
    const safePeak = Math.max(0.002, Math.min(0.32, peakGain));
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(safePeak, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.015);
  }

  private playNoiseBurst(
    filterFreqStart: number,
    filterFreqEnd: number,
    durationSec: number,
    peakGain: number,
    filterType: BiquadFilterType = 'bandpass',
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleCount = Math.max(128, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(1.8, ctx.currentTime + delaySec);
    const t0 = ctx.currentTime + delaySec;
    filter.frequency.setValueAtTime(Math.max(120, filterFreqStart), t0);
    if (filterFreqEnd !== filterFreqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(120, filterFreqEnd), t0 + durationSec);
    }

    const gain = ctx.createGain();
    const safePeak = Math.max(0.002, Math.min(0.28, peakGain));
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(safePeak, t0 + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + durationSec + 0.015);
  }

  /** Subliminal glass hover tick (throttled so sweeping across pills stays silky). */
  public playHover(): void {
    const now = performance.now();
    if (now - this.lastHoverAt < 85) return;
    this.lastHoverAt = now;
    this.playTone(1320, 1520, 0.042, 0.022, 'sine');
  }

  /** Tactile liquid-glass tap click. */
  public playClick(): void {
    this.playTone(860, 420, 0.045, 0.055, 'triangle');
    this.playNoiseBurst(2600, 1400, 0.028, 0.035, 'bandpass');
  }

  public playToggle(on: boolean): void {
    if (on) {
      this.playTone(520, 780, 0.095, 0.06, 'sine');
    } else {
      this.playTone(680, 420, 0.095, 0.05, 'sine');
    }
  }

  public playTabSwitch(): void {
    this.playTone(660, 920, 0.065, 0.048, 'sine');
  }

  public playSceneWhoosh(): void {
    this.playNoiseBurst(380, 2100, 0.24, 0.045, 'bandpass');
    this.playTone(280, 560, 0.19, 0.025, 'sine', 0.03);
  }

  public playModalOpen(): void {
    this.playTone(420, 760, 0.13, 0.045, 'sine');
    this.playNoiseBurst(700, 2200, 0.11, 0.025, 'bandpass');
  }

  public playModalClose(): void {
    this.playTone(640, 320, 0.11, 0.04, 'sine');
  }

  public playSuccess(): void {
    this.playTone(587.33, 587.33, 0.12, 0.065, 'sine', 0);
    this.playTone(880, 880, 0.2, 0.07, 'sine', 0.08);
  }

  public playError(): void {
    this.playTone(240, 175, 0.14, 0.07, 'sawtooth', 0);
    this.playTone(190, 140, 0.16, 0.055, 'sawtooth', 0.09);
  }

  /**
   * Signature synchronized "Money Cannon / Ka-Ching + Coin Shower" SFX for AI Agent payroll.
   * Layered: crisp paper bill flutter -> classic cash register bell -> sparkling cascading coins.
   */
  public playCashShower(mode: 'single' | 'all' = 'single'): void {
    // 1. Bill dispense flutter / crisp swoosh
    const burstCount = mode === 'all' ? 5 : 2;
    for (let i = 0; i < burstCount; i++) {
      this.playNoiseBurst(1900 + i * 260, 4200, 0.055, 0.055, 'bandpass', i * 0.055);
    }

    // 2. Classic bright cash-register "Ka-Ching!" bell harmonic pair
    const bellDelay = mode === 'all' ? 0.16 : 0.08;
    this.playTone(1567.98, 1567.98, 0.42, 0.09, 'sine', bellDelay); // G6
    this.playTone(2349.32, 2349.32, 0.48, 0.055, 'triangle', bellDelay); // D7 harmonic
    this.playTone(2093.0, 2093.0, 0.52, 0.095, 'sine', bellDelay + 0.09); // C7
    this.playTone(3135.96, 3135.96, 0.42, 0.045, 'sine', bellDelay + 0.09); // G7 shimmer

    // 3. Cascading metallic gold coins
    const coinCount = mode === 'all' ? 12 : 6;
    const scale = [1760, 1975.5, 2093, 2349.3, 2637, 2793.8, 3136];
    for (let i = 0; i < coinCount; i++) {
      const f = scale[(i * 2 + (mode === 'all' ? 1 : 0)) % scale.length];
      const d = bellDelay + 0.16 + i * 0.058 + (i % 2) * 0.014;
      const g = Math.max(0.018, 0.048 - i * 0.0022);
      this.playTone(f, f * 1.03, 0.12, g, 'triangle', d);
    }
  }

  /**
   * Non-destructive delegated DOM SFX + Liquid Glass button ripple effect across the entire app
   * (covers #hud-root AND #ai-web-studio-root without modifying BlenderHUD.ts).
   */
  public attachGlobalUiSounds(app: BlenderApp): void {
    if (this.attached) return;
    this.attached = true;
    this.lastScene = app.getState().currentScene;

    this.pointerDownHandler = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest<HTMLElement>(
        'button, .callout-card, [role="tab"]'
      );
      if (!btn || (btn as HTMLButtonElement).disabled) return;

      // Spawn subtle Liquid Glass click ripple (CSS transform/opacity only)
      this.spawnRipple(btn, e.clientX, e.clientY);

      if (btn.matches('.ws-tab, .ws-voice-tab, [role="tab"], .dock-tab')) {
        this.playTabSwitch();
      } else {
        this.playClick();
      }
    };

    this.pointerOverHandler = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const btn = target.closest<HTMLElement>('button, .callout-card, .ws-voice-chip, .ws-pay-card');
      if (!btn) return;
      const related = e.relatedTarget as Node | null;
      if (related && btn.contains(related)) return;
      this.playHover();
    };

    this.changeHandler = (e: Event) => {
      const target = e.target as HTMLInputElement | null;
      if (target && target.type === 'checkbox') {
        this.playToggle(target.checked);
      }
    };

    document.addEventListener('pointerdown', this.pointerDownHandler, { passive: true });
    document.addEventListener('pointerover', this.pointerOverHandler, { passive: true });
    document.addEventListener('change', this.changeHandler, { passive: true });

    this.unsubscribeApp = app.onStateChange((snap) => {
      if (this.lastScene && snap.currentScene !== this.lastScene) {
        this.lastScene = snap.currentScene;
        this.playSceneWhoosh();
      }
    });
  }

  private spawnRipple(el: HTMLElement, clientX: number, clientY: number): void {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0 || rect.width > 520) return;
    const style = window.getComputedStyle(el);
    if (style.position === 'static') return; // Avoid altering layout flow of unpositioned nodes

    const ripple = document.createElement('span');
    ripple.className = 'ws-ui-ripple';
    const size = Math.max(rect.width, rect.height) * 1.15;
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${clientX - rect.left - size / 2}px`;
    ripple.style.top = `${clientY - rect.top - size / 2}px`;
    el.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 520);
  }

  public dispose(): void {
    if (this.pointerDownHandler) document.removeEventListener('pointerdown', this.pointerDownHandler);
    if (this.pointerOverHandler) document.removeEventListener('pointerover', this.pointerOverHandler);
    if (this.changeHandler) document.removeEventListener('change', this.changeHandler);
    this.unsubscribeApp?.();
    this.attached = false;
    this.pointerDownHandler = null;
    this.pointerOverHandler = null;
    this.changeHandler = null;
    this.unsubscribeApp = null;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.listeners.clear();
  }
}

export const uiSoundEngine = new UiSoundEngine();

/**
 * Celebratory 2D GPU-only money & coin confetti burst overlay (for instant visual punch
 * when paying salary inside the Command Center modal or 3D viewport).
 */
export function launchScreenMoneyBurst(count = 36): void {
  if (typeof document === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  const layer = document.createElement('div');
  layer.className = 'ws-money-layer';
  document.body.appendChild(layer);

  const glyphs = ['💸', '🪙', '💰', '💵', '✨'];
  const total = Math.max(12, Math.min(72, count));
  for (let i = 0; i < total; i++) {
    const el = document.createElement('span');
    el.className = 'ws-money-particle';
    el.textContent = glyphs[i % glyphs.length];
    const startX = 18 + Math.random() * 64;
    const driftX = (Math.random() - 0.5) * 320;
    const riseY = -(180 + Math.random() * 340);
    const spin = (Math.random() - 0.5) * 680;
    const delay = Math.random() * 0.28;
    const dur = 1.45 + Math.random() * 0.85;
    el.style.left = `${startX}%`;
    el.style.setProperty('--ws-dx', `${driftX.toFixed(0)}px`);
    el.style.setProperty('--ws-dy', `${riseY.toFixed(0)}px`);
    el.style.setProperty('--ws-rot', `${spin.toFixed(0)}deg`);
    el.style.animationDelay = `${delay.toFixed(2)}s`;
    el.style.animationDuration = `${dur.toFixed(2)}s`;
    el.style.fontSize = `${18 + Math.round(Math.random() * 14)}px`;
    layer.appendChild(el);
  }

  window.setTimeout(() => layer.remove(), 2700);
}
