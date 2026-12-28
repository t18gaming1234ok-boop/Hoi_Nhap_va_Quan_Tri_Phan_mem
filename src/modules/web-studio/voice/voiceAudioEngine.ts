import {
  DEFAULT_NEURAL_VOICES,
  loadVoiceSettings,
  saveVoiceSettings,
  type VoiceProfile,
  type VoiceSettings,
} from './voiceTypes';

export type SpeakPriority = 'urgent' | 'normal';

interface QueueItem {
  text: string;
  voiceId: string;
  rate: number;
  priority: SpeakPriority;
}

export interface GreetingPayload {
  periodLabel: string;
  timeStr: string;
  headline: string;
  spokenText: string;
}

export function buildRealtimeGreeting(now: Date = new Date()): GreetingPayload {
  const h = now.getHours();
  const m = now.getMinutes();
  const totalMin = h * 60 + m;
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const timeStr = `${hh}:${mm}`;

  if (totalMin >= 300 && totalMin < 690) {
    return {
      periodLabel: 'Chào buổi sáng',
      timeStr,
      headline: `Chào buổi sáng, Giám đốc Thành! (${timeStr})`,
      spokenText: `Chào buổi sáng Giám đốc Thành! Bây giờ là ${h} giờ ${m > 0 ? `${m} phút` : 'đúng'}. Chúc anh một ngày mới tràn đầy năng lượng và gặt hái thật nhiều thành công cùng TT Group.`,
    };
  }
  if (totalMin >= 690 && totalMin < 810) {
    return {
      periodLabel: 'Chào buổi trưa',
      timeStr,
      headline: `Chào buổi trưa, Giám đốc Thành! (${timeStr})`,
      spokenText: `Chào buổi trưa Giám đốc Thành! Hiện tại là ${h} giờ ${m > 0 ? `${m} phút` : 'đúng'}. Chúc anh dùng bữa ngon miệng và nghỉ ngơi thoải mái trước phiên làm việc chiều ạ.`,
    };
  }
  if (totalMin >= 810 && totalMin < 1080) {
    return {
      periodLabel: 'Chào buổi chiều',
      timeStr,
      headline: `Chào buổi chiều, Giám đốc Thành! (${timeStr})`,
      spokenText: `Chào buổi chiều Giám đốc Thành! Bây giờ là ${h} giờ ${m > 0 ? `${m} phút` : 'đúng'}. Chúc anh một buổi chiều làm việc hiệu quả và bứt phá cùng đội ngũ AI Web Studio.`,
    };
  }
  if (totalMin >= 1080 && totalMin < 1320) {
    return {
      periodLabel: 'Chào buổi tối',
      timeStr,
      headline: `Chào buổi tối, Giám đốc Thành! (${timeStr})`,
      spokenText: `Chào buổi tối Giám đốc Thành! Bây giờ là ${h} giờ ${m > 0 ? `${m} phút` : 'đúng'}. Chúc anh có một buổi tối thư thái, ấm áp và nhiều cảm hứng sáng tạo tại TT Group.`,
    };
  }
  return {
    periodLabel: 'Chào đêm khuya',
    timeStr,
    headline: `Chúc buổi tối muộn an lành, Giám đốc Thành! (${timeStr})`,
    spokenText: `Bây giờ đã là ${h} giờ ${m > 0 ? `${m} phút` : 'đúng'} rồi, Giám đốc Thành vẫn đang làm việc sao ạ? Anh nhớ giữ gìn sức khỏe và nghỉ ngơi sớm nhé.`,
  };
}

const CLIENT_CACHE_LIMIT = 80;
const FETCH_TIMEOUT_MS = 4500;
const MAX_NORMAL_QUEUE = 1;

export class VoiceAudioEngine {
  private settings: VoiceSettings;
  private voices: VoiceProfile[] = [...DEFAULT_NEURAL_VOICES];
  private blobCache = new Map<string, string>();
  private currentAudio: HTMLAudioElement | null = null;
  private activeAudios = new Set<HTMLAudioElement>();
  private currentAbort: AbortController | null = null;
  private queue: QueueItem[] = [];
  private playGen = 0;
  private draining = false;
  private speaking = false;
  private audioCtx: AudioContext | null = null;
  private disposed = false;

  private speakingListeners = new Set<(speaking: boolean, text: string | null) => void>();
  private anySpeakListeners = new Set<() => void>();
  private settingsListeners = new Set<(settings: VoiceSettings) => void>();
  private voicesListeners = new Set<(voices: VoiceProfile[]) => void>();

  constructor() {
    this.settings = loadVoiceSettings();
    void this.refreshVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener?.('voiceschanged', () => {
        this.mergeBrowserVoices();
      });
    }
  }

  public getSettings(): VoiceSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<VoiceSettings>): void {
    this.settings = { ...this.settings, ...partial };
    saveVoiceSettings(this.settings);
    if (this.currentAudio) {
      this.currentAudio.volume = this.settings.volume;
    }
    if (!this.settings.enabled) {
      this.stop();
    }
    for (const cb of this.settingsListeners) cb(this.getSettings());
  }

  public onSettingsChange(cb: (settings: VoiceSettings) => void): () => void {
    this.settingsListeners.add(cb);
    return () => this.settingsListeners.delete(cb);
  }

  public getVoices(): VoiceProfile[] {
    return [...this.voices];
  }

  public onVoicesChange(cb: (voices: VoiceProfile[]) => void): () => void {
    this.voicesListeners.add(cb);
    return () => this.voicesListeners.delete(cb);
  }

  public onSpeakingChange(cb: (speaking: boolean, text: string | null) => void): () => void {
    this.speakingListeners.add(cb);
    return () => this.speakingListeners.delete(cb);
  }

  public onAnySpeak(cb: () => void): () => void {
    this.anySpeakListeners.add(cb);
    return () => this.anySpeakListeners.delete(cb);
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  private emitSpeaking(speaking: boolean, text: string | null): void {
    if (this.speaking === speaking && !text) return;
    this.speaking = speaking;
    for (const cb of this.speakingListeners) cb(speaking, text);
  }

  private emitVoices(): void {
    for (const cb of this.voicesListeners) cb(this.getVoices());
  }

  public async refreshVoices(): Promise<void> {
    try {
      const res = await fetch('/api/web-studio/tts/voices');
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          voices?: Array<Omit<VoiceProfile, 'source'>>;
        };
        if (data.ok && Array.isArray(data.voices) && data.voices.length > 0) {
          const neural = data.voices.map((v) => ({
            id: v.id,
            label: v.label,
            shortLabel: v.shortLabel,
            role: v.role,
            gender: v.gender,
            accent: v.accent,
            sampleText: v.sampleText,
            fallbackPlaybackRate: v.fallbackPlaybackRate,
            source: 'neural' as const,
          }));
          this.voices = neural;
        }
      }
    } catch {
      // Keep built-in neural voice list metadata
    }
    this.mergeBrowserVoices();
    this.emitVoices();
  }

  private mergeBrowserVoices(): void {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const native = window.speechSynthesis.getVoices();
    const viNative = native.filter((v) => v.lang.toLowerCase().startsWith('vi'));
    const neuralOnly = this.voices.filter((v) => v.source === 'neural');
    const extras: VoiceProfile[] = viNative.slice(0, 4).map((v) => ({
      id: `browser:${v.name}`,
      label: `${v.name} (Thiết bị)`,
      shortLabel: v.name.replace(/Microsoft\s*/i, '').slice(0, 14),
      role: `Giọng cục bộ · ${v.lang}`,
      gender: /female|an|hoai|linh|mai|my/i.test(v.name) ? 'female' : 'male',
      accent: '#64748b',
      sampleText: 'Xin chào Giám đốc Thành, đây là giọng đọc trực tiếp trên trình duyệt.',
      source: 'browser',
      browserVoiceName: v.name,
    }));
    this.voices = [...neuralOnly, ...extras];
    this.emitVoices();
  }

  public playChime(kind: 'mic-on' | 'ack' | 'done' = 'ack'): void {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!this.audioCtx) this.audioCtx = new AC();
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume().catch(() => {});
      }
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      if (kind === 'mic-on') {
        osc.frequency.setValueAtTime(587.3, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
      } else if (kind === 'done') {
        osc.frequency.setValueAtTime(659.2, now);
        osc.frequency.setValueAtTime(880, now + 0.07);
        osc.frequency.setValueAtTime(1046.5, now + 0.14);
      } else {
        osc.frequency.setValueAtTime(698.4, now);
        osc.frequency.exponentialRampToValueAtTime(523.2, now + 0.07);
      }
      const peak = Math.max(0.01, Math.min(0.08, this.settings.volume * 0.07));
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'done' ? 0.28 : 0.14));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (kind === 'done' ? 0.3 : 0.16));
    } catch {
      // Non-fatal if AudioContext unavailable
    }
  }

  public stop(): void {
    // Bump monotonic generation token FIRST so every in-flight fetch/audio immediately self-cancels
    this.playGen += 1;
    this.queue = [];
    if (this.currentAbort) {
      this.currentAbort.abort();
      this.currentAbort = null;
    }
    for (const a of this.activeAudios) {
      try {
        a.pause();
        a.currentTime = 0;
        a.src = '';
      } catch {
        // ignore
      }
    }
    this.activeAudios.clear();
    this.currentAudio = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
    this.emitSpeaking(false, null);
  }

  /**
   * Speaks immediately when priority === 'urgent' (interrupting any current clip via playGen mutex).
   * Resolves to `{ ok, blocked }` where `blocked === true` means browser autoplay policy blocked playback.
   */
  public async speak(
    text: string,
    opts?: {
      priority?: SpeakPriority;
      voiceId?: string;
      rate?: number;
      force?: boolean;
    }
  ): Promise<{ ok: boolean; blocked: boolean }> {
    if (this.disposed) return { ok: false, blocked: false };
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return { ok: false, blocked: false };
    if (!this.settings.enabled && !opts?.force) return { ok: false, blocked: false };

    // Notify listeners (e.g., disarm pending first-gesture boot greeting)
    for (const cb of this.anySpeakListeners) cb();

    const item: QueueItem = {
      text: clean,
      voiceId: opts?.voiceId ?? this.settings.voiceId,
      rate: opts?.rate ?? this.settings.rate,
      priority: opts?.priority ?? 'urgent',
    };

    if (item.priority === 'urgent') {
      this.stop();
      const myGen = this.playGen;
      return this.playSingle(item, myGen);
    }

    // Normal priority: keep only the single latest pending report so narration never piles up
    if (this.queue.length >= MAX_NORMAL_QUEUE) {
      this.queue.shift();
    }
    this.queue.push(item);
    if (!this.draining && !this.speaking) {
      void this.drainQueue();
    }
    return { ok: true, blocked: false };
  }

  public previewVoice(voiceId: string): Promise<{ ok: boolean; blocked: boolean }> {
    const profile = this.voices.find((v) => v.id === voiceId) ?? this.voices[0];
    return this.speak(profile.sampleText, {
      voiceId: profile.id,
      priority: 'urgent',
      force: true,
    });
  }

  private async drainQueue(): Promise<void> {
    if (this.draining) return;
    this.draining = true;
    try {
      while (this.queue.length > 0 && !this.disposed) {
        const next = this.queue.shift()!;
        const myGen = ++this.playGen;
        await this.playSingle(next, myGen);
      }
    } finally {
      this.draining = false;
    }
  }

  private setBlobCache(key: string, url: string): void {
    if (this.blobCache.has(key)) {
      this.blobCache.delete(key);
    }
    this.blobCache.set(key, url);
    if (this.blobCache.size > CLIENT_CACHE_LIMIT) {
      const oldestKey = this.blobCache.keys().next().value;
      if (oldestKey) {
        const oldUrl = this.blobCache.get(oldestKey);
        this.blobCache.delete(oldestKey);
        if (oldUrl) URL.revokeObjectURL(oldUrl);
      }
    }
  }

  private async fetchNeuralAudioUrl(item: QueueItem): Promise<{ url: string; engine: string }> {
    const cacheKey = `${item.voiceId}|${item.rate.toFixed(2)}|${item.text}`;
    const hit = this.blobCache.get(cacheKey);
    if (hit) {
      this.setBlobCache(cacheKey, hit);
      return { url: hit, engine: 'cache' };
    }

    const ac = new AbortController();
    this.currentAbort = ac;
    const timer = window.setTimeout(() => ac.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch('/api/web-studio/tts/speak', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: item.text,
          voiceId: item.voiceId,
          rate: item.rate,
        }),
        signal: ac.signal,
      });
      if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
      const engine = res.headers.get('X-TTS-Engine') || 'edge-neural';
      const blob = await res.blob();
      if (blob.size < 256) throw new Error('TTS audio empty');
      const url = URL.createObjectURL(blob);
      this.setBlobCache(cacheKey, url);
      return { url, engine };
    } finally {
      window.clearTimeout(timer);
      if (this.currentAbort === ac) this.currentAbort = null;
    }
  }

  private async playSingle(item: QueueItem, gen: number): Promise<{ ok: boolean; blocked: boolean }> {
    if (this.disposed || gen !== this.playGen) return { ok: false, blocked: false };
    this.emitSpeaking(true, item.text);

    // Ensure browser speechSynthesis is completely silent before starting a new turn
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }

    // Explicit browser voice selected
    if (item.voiceId.startsWith('browser:')) {
      const ok = await this.playBrowserFallback(item, gen);
      if (gen === this.playGen) this.emitSpeaking(false, null);
      return { ok, blocked: false };
    }

    // Tier 1: Server Vietnamese TTS (Azure Neural fast-path + ~160ms MP3 fallback)
    try {
      const { url, engine } = await this.fetchNeuralAudioUrl(item);
      if (this.disposed || gen !== this.playGen) return { ok: false, blocked: false };

      const audio = new Audio(url);
      audio.volume = this.settings.volume;
      if (engine === 'gtts') {
        const profile = this.voices.find((v) => v.id === item.voiceId);
        const fRate = (profile?.fallbackPlaybackRate ?? 1.0) * item.rate;
        (audio as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = false;
        audio.playbackRate = Math.max(0.82, Math.min(1.25, fRate));
      }
      this.activeAudios.add(audio);
      this.currentAudio = audio;

      const outcome = await new Promise<{ ok: boolean; blocked: boolean }>((resolve) => {
        let done = false;
        const finish = (ok: boolean, blocked = false) => {
          if (done) return;
          done = true;
          this.activeAudios.delete(audio);
          if (this.currentAudio === audio) this.currentAudio = null;
          resolve({ ok, blocked });
        };
        audio.addEventListener('ended', () => finish(true, false));
        audio.addEventListener('error', () => finish(false, false));
        audio.play().catch((err: unknown) => {
          const name = (err as { name?: string })?.name;
          if (name === 'NotAllowedError') {
            finish(false, true);
          } else {
            finish(false, false);
          }
        });
      });

      if (gen !== this.playGen) return { ok: false, blocked: false };
      this.emitSpeaking(false, null);
      if (outcome.blocked || outcome.ok) return outcome;
    } catch {
      // CRITICAL: If superseded by a newer command, bail out immediately — NEVER overlap via fallback!
      if (this.disposed || gen !== this.playGen) {
        return { ok: false, blocked: false };
      }
    }

    // Tier 2: Instant browser Web Speech API fallback (only when this generation is still active)
    if (this.disposed || gen !== this.playGen) return { ok: false, blocked: false };
    const fallbackOk = await this.playBrowserFallback(item, gen);
    if (gen === this.playGen) this.emitSpeaking(false, null);
    return { ok: fallbackOk, blocked: false };
  }

  private playBrowserFallback(item: QueueItem, gen: number): Promise<boolean> {
    if (this.disposed || gen !== this.playGen) return Promise.resolve(false);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return Promise.resolve(false);
    }
    return new Promise<boolean>((resolve) => {
      try {
        window.speechSynthesis.cancel();
        if (gen !== this.playGen) {
          resolve(false);
          return;
        }
        const utter = new SpeechSynthesisUtterance(item.text);
        utter.lang = 'vi-VN';
        utter.rate = Math.max(0.85, Math.min(1.4, item.rate));
        utter.volume = this.settings.volume;

        const voices = window.speechSynthesis.getVoices();
        if (item.voiceId.startsWith('browser:')) {
          const want = item.voiceId.slice('browser:'.length);
          const match = voices.find((v) => v.name === want);
          if (match) utter.voice = match;
        } else {
          const vi = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
          if (vi) utter.voice = vi;
        }

        let settled = false;
        const safety = window.setTimeout(() => {
          if (settled) return;
          settled = true;
          resolve(true);
        }, 12000);
        utter.onend = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(safety);
          resolve(true);
        };
        utter.onerror = () => {
          if (settled) return;
          settled = true;
          window.clearTimeout(safety);
          resolve(false);
        };
        window.speechSynthesis.speak(utter);
      } catch {
        resolve(false);
      }
    });
  }

  public dispose(): void {
    this.disposed = true;
    this.stop();
    for (const url of this.blobCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.blobCache.clear();
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.speakingListeners.clear();
    this.anySpeakListeners.clear();
    this.settingsListeners.clear();
    this.voicesListeners.clear();
  }
}
