import gsap from 'gsap';
import { BLENDER_SCENES, type BlenderSceneKey } from '../../../data/blenderScenes';
import type { BlenderApp } from '../../../scene/BlenderApp';
import { webStudioApi } from '../apiClient';
import type { ModalTab } from '../components/CeoCommandCenter';
import {
  DEPARTMENT_META,
  DEPARTMENT_ORDER,
  STATUS_LABELS,
  type DepartmentId,
  type Tier,
  type WsEvent,
} from '../types';
import { buildRealtimeGreeting, type VoiceAudioEngine } from './voiceAudioEngine';
import { TOTAL_VOICE_COMMANDS, ZONE_VOICE_TARGETS } from './voiceCommandCatalog';
import { uiSoundEngine } from '../audio/uiSoundEngine';

export interface VoiceRouterDeps {
  app: BlenderApp;
  audio: VoiceAudioEngine;
  openModal: (tab: ModalTab) => void;
  closeModal: () => void;
  toggleMiniTwin: () => void;
  setMiniTwinOpen: (open: boolean) => void;
  openHelpTab: () => void;
  getWsSnapshot: () => Map<DepartmentId, WsEvent>;
  onToast: (msg: string) => void;
}

export type ListenState = 'idle' | 'listening' | 'paused_tts' | 'unsupported';

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}
interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: ArrayLike<BrowserSpeechRecognitionResult>;
}
interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function normalize(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SCENE_LABELS: Record<BlenderSceneKey, string> = {
  TT_Campus: 'toàn cảnh TT Group',
  TT_CEO_Thanh: 'phòng Giám đốc Thành',
  TT_Lobby: 'sảnh lễ tân',
  TT_WebStudio: 'khu lập trình Web Studio',
  TT_Medical: 'trung tâm y tế',
  TT_Recreation: 'khu vui chơi giải trí',
};

const TIER_LABELS: Record<Tier, string> = {
  free: 'Miễn phí (Free)',
  medium: 'Tiêu chuẩn (Trung)',
  high: 'Chuyên sâu (Cao)',
  paid: 'Trả phí (Ultra Master)',
};

export class VoiceCommandRouter {
  private deps: VoiceRouterDeps;
  private recognition: BrowserSpeechRecognition | null = null;
  private wantListening = false;
  private state: ListenState = 'idle';
  private unsupported = false;
  private restartTimer: number | null = null;
  private offSpeaking: () => void;

  private stateListeners = new Set<(state: ListenState) => void>();
  private transcriptListeners = new Set<(text: string, isFinal: boolean) => void>();
  private replyListeners = new Set<(text: string) => void>();

  constructor(deps: VoiceRouterDeps) {
    this.deps = deps;
    if (!getSpeechRecognitionCtor()) {
      this.unsupported = true;
      this.state = 'unsupported';
    }

    // Echo Guard: pause mic while TTS speaks, auto-resume right after if continuous listening is active
    this.offSpeaking = deps.audio.onSpeakingChange((speaking) => {
      if (this.unsupported) return;
      if (speaking) {
        if (this.recognition) {
          this.setState('paused_tts');
          try {
            this.recognition.abort();
          } catch {
            // ignore
          }
          this.recognition = null;
        }
      } else if (this.wantListening && deps.audio.getSettings().continuousListen) {
        this.scheduleRestart(220);
      } else if (this.state === 'paused_tts') {
        this.setState('idle');
      }
    });
  }

  public isSupported(): boolean {
    return !this.unsupported;
  }

  public getState(): ListenState {
    return this.state;
  }

  public onStateChange(cb: (state: ListenState) => void): () => void {
    this.stateListeners.add(cb);
    return () => this.stateListeners.delete(cb);
  }

  public onTranscript(cb: (text: string, isFinal: boolean) => void): () => void {
    this.transcriptListeners.add(cb);
    return () => this.transcriptListeners.delete(cb);
  }

  public onReply(cb: (text: string) => void): () => void {
    this.replyListeners.add(cb);
    return () => this.replyListeners.delete(cb);
  }

  private setState(next: ListenState): void {
    if (this.state === next) return;
    this.state = next;
    for (const cb of this.stateListeners) cb(next);
  }

  private emitTranscript(text: string, isFinal: boolean): void {
    for (const cb of this.transcriptListeners) cb(text, isFinal);
  }

  private emitReply(text: string): void {
    for (const cb of this.replyListeners) cb(text);
  }

  public toggleListening(): void {
    if (this.wantListening || this.state === 'listening') {
      this.stopListening();
    } else {
      this.startListening();
    }
  }

  public startListening(): void {
    if (this.unsupported) {
      this.deps.onToast('Trình duyệt hiện tại chưa hỗ trợ nhận dạng giọng nói. Hãy dùng Chrome/Edge hoặc ô lệnh nhanh.');
      return;
    }
    this.deps.audio.stop();
    this.wantListening = true;
    this.deps.audio.playChime('mic-on');
    this.beginRecognition();
  }

  public stopListening(): void {
    this.wantListening = false;
    if (this.restartTimer !== null) {
      window.clearTimeout(this.restartTimer);
      this.restartTimer = null;
    }
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // ignore
      }
      this.recognition = null;
    }
    this.setState(this.unsupported ? 'unsupported' : 'idle');
  }

  private scheduleRestart(delayMs: number): void {
    if (this.restartTimer !== null) window.clearTimeout(this.restartTimer);
    this.restartTimer = window.setTimeout(() => {
      this.restartTimer = null;
      if (this.wantListening && !this.deps.audio.isSpeaking()) {
        this.beginRecognition();
      }
    }, delayMs);
  }

  private beginRecognition(): void {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    if (this.recognition) {
      try {
        this.recognition.abort();
      } catch {
        // ignore
      }
      this.recognition = null;
    }

    const rec = new Ctor();
    rec.lang = 'vi-VN';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => this.setState('listening');

    rec.onresult = (ev: BrowserSpeechRecognitionEvent) => {
      let interim = '';
      let finalStr = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const res = ev.results[i];
        const txt = res[0]?.transcript ?? '';
        if (res.isFinal) finalStr += txt;
        else interim += txt;
      }
      if (interim) this.emitTranscript(interim.trim(), false);
      if (finalStr.trim()) {
        const clean = finalStr.trim();
        this.emitTranscript(clean, true);
        void this.executeCommand(clean);
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        this.wantListening = false;
        this.deps.onToast('Vui lòng cấp quyền Micro trên trình duyệt để dùng điều khiển giọng nói.');
        this.setState('idle');
      } else if (ev.error === 'no-speech' && this.wantListening && this.deps.audio.getSettings().continuousListen) {
        this.scheduleRestart(250);
      }
    };

    rec.onend = () => {
      if (this.recognition === rec) this.recognition = null;
      if (this.deps.audio.isSpeaking()) {
        this.setState('paused_tts');
        return;
      }
      if (this.wantListening && this.deps.audio.getSettings().continuousListen) {
        this.scheduleRestart(260);
      } else {
        this.wantListening = false;
        this.setState('idle');
      }
    };

    this.recognition = rec;
    try {
      rec.start();
    } catch {
      this.setState('idle');
    }
  }

  private reply(spoken: string, toastText?: string, forceVoiceId?: string): void {
    this.emitReply(spoken);
    this.deps.onToast(toastText ?? spoken);
    this.deps.audio.playChime('ack');
    void this.deps.audio.speak(spoken, {
      priority: 'urgent',
      force: true,
      voiceId: forceVoiceId,
    });
  }

  private findHudButton(match: (text: string) => boolean): HTMLButtonElement | null {
    const buttons = document.querySelectorAll<HTMLButtonElement>('#hud-root button');
    for (const btn of buttons) {
      const txt = (btn.textContent ?? '').trim();
      if (match(txt)) return btn;
    }
    return null;
  }

  private setGlassTheme(target: 'auto' | 'light' | 'dark'): boolean {
    const wantLabel = target === 'auto' ? 'Kính: Tự động' : target === 'light' ? 'Kính: Sáng' : 'Kính: Tối';
    const btn = this.findHudButton((t) => t.startsWith('Kính:'));
    if (!btn) return false;
    for (let i = 0; i < 3; i++) {
      if ((btn.textContent ?? '').includes(wantLabel)) return true;
      btn.click();
    }
    return (btn.textContent ?? '').includes(wantLabel);
  }

  private moveCameraSmooth(action: 'zoom_in' | 'zoom_out' | 'rot_left' | 'rot_right' | 'top_down'): void {
    const { camera } = this.deps.app.getThreeContext();
    const meta = this.deps.app.getState().meta;
    const pivot = meta.cameraTarget;
    const dx = camera.position.x - pivot[0];
    const dy = camera.position.y - pivot[1];
    const dz = camera.position.z - pivot[2];
    const dist = Math.hypot(dx, dy, dz);

    let nx = camera.position.x;
    let ny = camera.position.y;
    let nz = camera.position.z;

    if (action === 'zoom_in') {
      const scale = Math.max(meta.minDist, dist * 0.72) / Math.max(0.01, dist);
      nx = pivot[0] + dx * scale;
      ny = pivot[1] + dy * scale;
      nz = pivot[2] + dz * scale;
    } else if (action === 'zoom_out') {
      const scale = Math.min(meta.maxDist, dist * 1.38) / Math.max(0.01, dist);
      nx = pivot[0] + dx * scale;
      ny = pivot[1] + dy * scale;
      nz = pivot[2] + dz * scale;
    } else if (action === 'rot_left' || action === 'rot_right') {
      const angle = action === 'rot_left' ? Math.PI / 4 : -Math.PI / 4;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      nx = pivot[0] + dx * cos - dz * sin;
      nz = pivot[2] + dx * sin + dz * cos;
    } else if (action === 'top_down') {
      const r = Math.max(meta.minDist * 1.2, Math.min(meta.maxDist * 0.85, dist));
      nx = pivot[0] + 0.01;
      ny = pivot[1] + r * 0.96;
      nz = pivot[2] + r * 0.16;
    }

    gsap.killTweensOf(camera.position);
    gsap.to(camera.position, {
      x: nx,
      y: ny,
      z: nz,
      duration: 0.72,
      ease: 'power3.out',
      onUpdate: () => camera.lookAt(pivot[0], pivot[1], pivot[2]),
    });
  }

  public async executeCommand(rawText: string): Promise<string> {
    const clean = rawText.trim();
    if (!clean) return '';
    const n = normalize(clean);
    this.emitTranscript(clean, true);

    // 1. Stop / mute / silence
    if (/(im lang|dung noi|tat tieng|ngung noi|tam dung giong|^stop$)/.test(n)) {
      this.deps.audio.stop();
      this.stopListening();
      this.deps.onToast('Đã tạm dừng phản hồi giọng nói.');
      return 'Đã tắt âm thanh phản hồi.';
    }

    // 2. Help / list commands
    if (/(huong dan|danh sach lenh|nhung lenh gi|lenh nao|tro giup|^help$)/.test(n)) {
      this.deps.openHelpTab();
      const msg = `Tôi đã mở danh sách hơn ${TOTAL_VOICE_COMMANDS} lệnh mẫu. Sếp có thể điều khiển 6 khu vực, 48 phòng chi tiết, camera 3D, thời tiết 4 mùa, dự án Web Studio, Zalo và giọng đọc AI ạ.`;
      this.reply(msg);
      return msg;
    }

    // 3. Voice AI self-control (switch voice, rate, volume, continuous listen, auto narrate)
    if (/(doi giong|chon giong|chuyen giong|giong doc)/.test(n)) {
      const voices = this.deps.audio.getVoices();
      let match = voices.find((v) => {
        const vn = normalize(v.shortLabel);
        return vn && n.includes(vn);
      });
      if (!match && /(giong nam|nam)/.test(n)) {
        match = voices.find((v) => v.gender === 'male');
      } else if (!match && /(giong nu|nu)/.test(n)) {
        match = voices.find((v) => v.gender === 'female');
      }
      if (match) {
        this.deps.audio.updateSettings({ voiceId: match.id });
        const msg = `Đã chuyển sang giọng ${match.shortLabel}. ${match.sampleText}`;
        this.reply(msg, `Đã đổi giọng: ${match.label}`, match.id);
        return msg;
      }
    }
    if (/(doc nhanh|noi nhanh|tang toc do)/.test(n)) {
      const cur = this.deps.audio.getSettings().rate;
      const next = Math.min(1.4, Math.round((cur + 0.1) * 100) / 100);
      this.deps.audio.updateSettings({ rate: next });
      const msg = `Đã tăng tốc độ đọc lên ${next.toFixed(2)} lần.`;
      this.reply(msg);
      return msg;
    }
    if (/(doc cham|noi cham|giam toc do)/.test(n)) {
      const cur = this.deps.audio.getSettings().rate;
      const next = Math.max(0.85, Math.round((cur - 0.1) * 100) / 100);
      this.deps.audio.updateSettings({ rate: next });
      const msg = `Đã giảm tốc độ đọc xuống ${next.toFixed(2)} lần.`;
      this.reply(msg);
      return msg;
    }
    if (/(toc do mac dinh|toc do binh thuong)/.test(n)) {
      this.deps.audio.updateSettings({ rate: 1.0 });
      const msg = 'Đã đưa tốc độ đọc về mức mặc định 1.0.';
      this.reply(msg);
      return msg;
    }
    if (/(am luong to|noi to|tang am luong|to hon)/.test(n)) {
      const cur = this.deps.audio.getSettings().volume;
      const next = Math.min(1, Math.round((cur + 0.15) * 100) / 100);
      this.deps.audio.updateSettings({ volume: next });
      const msg = `Đã tăng âm lượng lên ${Math.round(next * 100)} phần trăm.`;
      this.reply(msg);
      return msg;
    }
    if (/(am luong nho|noi nho|giam am luong|nho lai|nho hon)/.test(n)) {
      const cur = this.deps.audio.getSettings().volume;
      const next = Math.max(0.15, Math.round((cur - 0.15) * 100) / 100);
      this.deps.audio.updateSettings({ volume: next });
      const msg = `Đã giảm âm lượng xuống ${Math.round(next * 100)} phần trăm.`;
      this.reply(msg);
      return msg;
    }
    if (/(bat nghe lien tuc|che do ranh tay)/.test(n)) {
      this.deps.audio.updateSettings({ continuousListen: true });
      const msg = 'Đã bật chế độ nghe liên tục rảnh tay.';
      this.reply(msg);
      return msg;
    }
    if (/(tat nghe lien tuc|ngung ranh tay)/.test(n)) {
      this.deps.audio.updateSettings({ continuousListen: false });
      const msg = 'Đã tắt chế độ nghe liên tục.';
      this.reply(msg);
      return msg;
    }
    if (/(tat tu bao cao|tat bao cao phong)/.test(n)) {
      this.deps.audio.updateSettings({ autoNarrateStudio: false });
      const msg = 'Đã tắt tự động báo cáo tiến độ 7 phòng.';
      this.reply(msg);
      return msg;
    }
    if (/(bat tu bao cao|bat bao cao phong)/.test(n)) {
      this.deps.audio.updateSettings({ autoNarrateStudio: true });
      const msg = 'Đã bật tự động báo cáo tiến độ 7 phòng Web Studio.';
      this.reply(msg);
      return msg;
    }

    // 4. Date / Time / Greeting
    if (/(ngay may|hom nay la|thu may|may gio|gio roi|bay gio la|chao toi|chao lai|hello|xin chao)/.test(n)) {
      if (/(ngay may|hom nay la|thu may)/.test(n)) {
        const now = new Date();
        const dateText = now.toLocaleDateString('vi-VN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        });
        const hh = now.getHours();
        const mm = now.getMinutes();
        const msg = `Hôm nay là ${dateText}, hiện tại là ${hh} giờ ${mm > 0 ? `${mm} phút` : 'đúng'}.`;
        this.reply(msg);
        return msg;
      }
      const g = buildRealtimeGreeting();
      this.reply(g.spokenText, g.headline);
      return g.spokenText;
    }

    if (/(tat am thanh ui|tat hieu ung am thanh)/.test(n)) {
      uiSoundEngine.setEnabled(false);
      const msg = 'Đã tắt âm thanh hiệu ứng giao diện.';
      this.reply(msg);
      return msg;
    }
    if (/(bat am thanh ui|bat hieu ung am thanh)/.test(n)) {
      uiSoundEngine.setEnabled(true);
      const msg = 'Đã bật âm thanh hiệu ứng giao diện.';
      this.reply(msg);
      return msg;
    }

    // 4b. Payroll voice commands (real backend + 3D money burst + voice announcement)
    if (/(mo bang luong|bang luong|quy luong|xem luong)/.test(n)) {
      this.deps.openModal('payroll');
      const msg = 'Đã mở bảng trả lương cho 7 nhân viên AI Web Studio.';
      this.reply(msg);
      return msg;
    }
    if (/(phat luong toan bo|tra luong toan bo|tra luong tat ca|phat luong ca 7|tra luong ca 7)/.test(n)) {
      try {
        await webStudioApi.paySalary({ payAll: true });
        return 'Đang phát lương cho cả 7 phòng ban.';
      } catch (err) {
        const msg = `Không thể phát lương: ${err instanceof Error ? err.message : String(err)}`;
        this.reply(msg);
        return msg;
      }
    }
    if (/(tra luong|phat luong)/.test(n)) {
      const deptMap: Array<[RegExp, DepartmentId]> = [
        [/(product|\bba\b)/, '01-product-ba'],
        [/(ui|ux|brand)/, '02-uiux-brand'],
        [/(frontend|front end|web 3d)/, '03-frontend-web3d'],
        [/(backend|back end|database)/, '04-backend-db'],
        [/(devops|dev ops|bao mat|security)/, '05-devops-security'],
        [/(\bqa\b|kiem thu)/, '06-qa-automation'],
        [/(seo|content|production|growth)/, '07-production-growth'],
      ];
      const hit = deptMap.find(([re]) => re.test(n));
      if (hit) {
        try {
          await webStudioApi.paySalary({ department: hit[1] });
          return 'Đã thực hiện lệnh trả lương.';
        } catch (err) {
          const msg = `Không thể trả lương: ${err instanceof Error ? err.message : String(err)}`;
          this.reply(msg);
          return msg;
        }
      }
    }

    // 5. Zalo Secretary Bot commands
    if (/(gui bao cao zalo|bao cao qua zalo|gui zalo)/.test(n)) {
      this.deps.openModal('zalo');
      try {
        const res = await webStudioApi.sendZaloReport({});
        const msg = `Đã gửi báo cáo dự án qua Zalo tới ${res.sentCount} người nhận ạ.`;
        this.reply(msg);
        return msg;
      } catch (err) {
        const msg = `Không gửi được báo cáo Zalo: ${err instanceof Error ? err.message : String(err)}`;
        this.reply(msg);
        return msg;
      }
    }
    if (/(kiem tra tin.*zalo|doc tin.*zalo|dong bo zalo)/.test(n)) {
      this.deps.openModal('zalo');
      try {
        const res = await webStudioApi.pollZaloNow();
        const msg = `Đã kiểm tra hộp thư Zalo: xử lý ${res.handled} tin nhắn và phản hồi ${res.replies} lượt.`;
        this.reply(msg);
        return msg;
      } catch (err) {
        const msg = `Không kiểm tra được Zalo: ${err instanceof Error ? err.message : String(err)}`;
        this.reply(msg);
        return msg;
      }
    }

    // 6. Real Web Studio Project Operations
    const createMatch = clean.match(
      /(?:tạo|làm|thiết kế|xây dựng|build)\s+(?:một\s+|cho\s+tôi\s+|giúp\s+tôi\s+)?(?:trang\s+)?(?:web|website|landing\s*page)\s*(.+)/i
    );
    if (createMatch && createMatch[1].trim().length >= 3) {
      const idea = createMatch[1].trim();
      const title = idea.length > 36 ? `${idea.slice(0, 36).trim()}…` : idea;
      const msg = `Đã nhận lệnh! Tôi đang giao 7 phòng ban AI Web Studio xây dựng website: ${title}. Tôi sẽ tự động báo cáo từng phòng khi làm xong.`;
      this.reply(msg);
      this.deps.openModal('command');
      try {
        await webStudioApi.createProject({
          title,
          prompt: `Xây dựng website hiện đại, sang trọng, chuẩn responsive desktop và mobile: ${idea}`,
          presetTier: 'high',
          runMode: 'auto_pilot',
          maxBudgetUsd: 5.0,
        });
      } catch (err) {
        const errMsg = `Xin lỗi Giám đốc Thành, không thể khởi tạo dự án lúc này: ${err instanceof Error ? err.message : String(err)}`;
        this.reply(errMsg);
        return errMsg;
      }
      return msg;
    }

    const reviseMatch = clean.match(/(?:sửa|chỉnh\s*sửa|cập\s*nhật)\s+(?:web|website|sản\s*phẩm|dự\s*án)\s*(.+)/i);
    if (reviseMatch && reviseMatch[1].trim().length >= 3) {
      const note = reviseMatch[1].trim();
      try {
        const { projects } = await webStudioApi.listProjects(false);
        const target = projects[0];
        if (!target) {
          const msg = 'Hiện chưa có dự án nào để chỉnh sửa ạ.';
          this.reply(msg);
          return msg;
        }
        this.deps.openModal('review');
        void webStudioApi.reviseProject(target.id, note).catch(() => {});
        const msg = `Đã gửi yêu cầu chỉnh sửa cho dự án ${target.title}: ${note}. Phòng liên quan đang xử lý ạ.`;
        this.reply(msg);
        return msg;
      } catch (err) {
        const msg = `Không thể gửi yêu cầu chỉnh sửa: ${err instanceof Error ? err.message : String(err)}`;
        this.reply(msg);
        return msg;
      }
    }

    if (/(duyet san pham|duyet phat hanh|dong y duyet|phe duyet)/.test(n)) {
      try {
        const { projects } = await webStudioApi.listProjects(false);
        const pending = projects.find((p) => p.pendingGate);
        if (!pending || !pending.pendingGate) {
          const msg = 'Hiện không có dự án nào đang chờ duyệt cổng ạ.';
          this.reply(msg);
          return msg;
        }
        await webStudioApi.gateDecision(pending.id, { gate: pending.pendingGate, decision: 'approve' });
        this.deps.openModal('review');
        const msg = `Đã duyệt thành công dự án ${pending.title} tại ${pending.pendingGate}.`;
        this.reply(msg);
        return msg;
      } catch (err) {
        const msg = `Lỗi khi duyệt dự án: ${err instanceof Error ? err.message : String(err)}`;
        this.reply(msg);
        return msg;
      }
    }

    if (/(danh sach du an|cac du an|bao nhieu du an|liet ke du an)/.test(n)) {
      try {
        const { projects } = await webStudioApi.listProjects(false);
        if (projects.length === 0) {
          const msg = 'Hiện chưa có dự án web nào đang lưu ạ.';
          this.reply(msg);
          return msg;
        }
        const names = projects.slice(0, 4).map((p) => p.title).join(', ');
        const msg = `Hiện có ${projects.length} dự án web đang hoạt động: ${names}.`;
        this.reply(msg);
        return msg;
      } catch {
        const msg = 'Không đọc được danh sách dự án lúc này.';
        this.reply(msg);
        return msg;
      }
    }

    if (/(tai zip|xuat zip|xuat ma nguon)/.test(n)) {
      try {
        const { projects } = await webStudioApi.listProjects(false);
        const target = projects[0];
        if (!target) {
          const msg = 'Chưa có dự án nào để tải mã nguồn ZIP ạ.';
          this.reply(msg);
          return msg;
        }
        const url = webStudioApi.exportZipUrl(target.id);
        window.open(url, '_blank', 'noopener');
        const msg = `Đang tải file ZIP mã nguồn của dự án ${target.title}.`;
        this.reply(msg);
        return msg;
      } catch {
        const msg = 'Không thể xuất file ZIP lúc này.';
        this.reply(msg);
        return msg;
      }
    }

    if (/(xoa du an|dua vao thung rac)/.test(n)) {
      try {
        const { projects } = await webStudioApi.listProjects(false);
        const target = projects[0];
        if (!target) {
          const msg = 'Không có dự án nào để xóa ạ.';
          this.reply(msg);
          return msg;
        }
        await webStudioApi.deleteProject(target.id, { permanent: false, saveAssetsToLibrary: true });
        const msg = `Đã chuyển dự án ${target.title} vào thùng rác an toàn và lưu lại toàn bộ tài nguyên.`;
        this.reply(msg);
        return msg;
      } catch (err) {
        const msg = `Không xóa được dự án: ${err instanceof Error ? err.message : String(err)}`;
        this.reply(msg);
        return msg;
      }
    }

    if (/(khoi phuc du an|lay lai du an)/.test(n)) {
      try {
        const { projects } = await webStudioApi.listProjects(true);
        const trashed = projects.find((p) => p.state === 'TRASHED');
        if (!trashed) {
          const msg = 'Thùng rác đang trống, không có dự án nào cần khôi phục.';
          this.reply(msg);
          return msg;
        }
        await webStudioApi.restoreProject(trashed.id);
        this.deps.openModal('trash');
        const msg = `Đã khôi phục dự án ${trashed.title} về danh sách làm việc.`;
        this.reply(msg);
        return msg;
      } catch (err) {
        const msg = `Không khôi phục được dự án: ${err instanceof Error ? err.message : String(err)}`;
        this.reply(msg);
        return msg;
      }
    }

    if (/(chay thu 7 phong|mo phong 7 phong|test luong|test 7 phong)/.test(n)) {
      this.deps.setMiniTwinOpen(true);
      try {
        await webStudioApi.simulateDigitalTwin();
        const msg = 'Đang chạy mô phỏng luồng phối hợp 7 phòng Web Studio và cảnh báo Phòng Giám đốc Thành.';
        this.reply(msg);
        return msg;
      } catch {
        const msg = 'Không khởi động được mô phỏng 7 phòng lúc này.';
        this.reply(msg);
        return msg;
      }
    }

    const presetMatch = n.match(/(?:chuyen goi|doi goi|chon goi|bat goi|goi)\s+(free|mien phi|trung|tieu chuan|cao|chuyen sau|tra phi|ultra)/);
    if (presetMatch) {
      const token = presetMatch[1];
      const tier: Tier =
        token === 'free' || token === 'mien phi'
          ? 'free'
          : token === 'trung' || token === 'tieu chuan'
          ? 'medium'
          : token === 'cao' || token === 'chuyen sau'
          ? 'high'
          : 'paid';
      try {
        await webStudioApi.applyPreset(tier);
        const msg = `Đã chuyển toàn bộ 7 phòng Web Studio sang gói ${TIER_LABELS[tier]}.`;
        this.reply(msg);
        return msg;
      } catch (err) {
        const msg = `Không đổi được gói: ${err instanceof Error ? err.message : String(err)}`;
        this.reply(msg);
        return msg;
      }
    }

    // 7. Live Web Studio status report
    if (/(bao cao|tien do|dang lam gi|trang thai|tinh hinh|cac phong)/.test(n)) {
      const snap = this.deps.getWsSnapshot();
      const working = DEPARTMENT_ORDER.filter((d) => snap.get(d)?.status === 'working');
      const fixing = DEPARTMENT_ORDER.filter((d) => snap.get(d)?.status === 'bug_fixing');
      const done = DEPARTMENT_ORDER.filter((d) => snap.get(d)?.status === 'done');
      const waiting = DEPARTMENT_ORDER.filter((d) => snap.get(d)?.status === 'waiting_ceo');

      let msg = '';
      if (waiting.length > 0) {
        msg = 'Dự án Web Studio đang hoàn tất và chờ Giám đốc Thành kiểm tra, duyệt phát hành ạ.';
      } else if (working.length > 0 || fixing.length > 0) {
        const parts: string[] = [];
        if (working.length > 0) {
          parts.push(`đang thực hiện: ${working.map((d) => DEPARTMENT_META[d].shortLabel).join(', ')}`);
        }
        if (fixing.length > 0) {
          parts.push(`đang tự sửa lỗi: ${fixing.map((d) => DEPARTMENT_META[d].shortLabel).join(', ')}`);
        }
        if (done.length > 0) {
          parts.push(`đã hoàn thành ${done.length} phòng`);
        }
        msg = `Báo cáo sếp, Web Studio ${parts.join('; ')}.`;
      } else if (done.length === DEPARTMENT_ORDER.length) {
        msg = 'Cả 7 phòng ban Web Studio đều đã hoàn thành nhiệm vụ. Sếp có thể mở Phòng Nghiệm Thu để kiểm tra ạ.';
      } else {
        const active = DEPARTMENT_ORDER.map(
          (d) => `${DEPARTMENT_META[d].shortLabel} (${STATUS_LABELS[snap.get(d)?.status ?? 'idle']})`
        ).slice(0, 3);
        msg = `Hiện cả 7 phòng ban AI Web Studio đang sẵn sàng nhận việc. Ví dụ: ${active.join(', ')}.`;
      }
      this.reply(msg);
      return msg;
    }

    // 8. Close / Open all 6 Web Studio tabs & Mini-Twin (checked BEFORE weather "đông")
    if (/(dong mini twin|tat mini twin|an mini twin)/.test(n)) {
      this.deps.setMiniTwinOpen(false);
      const msg = 'Đã đóng cửa sổ Mini Twin.';
      this.reply(msg);
      return msg;
    }
    if (/(mo mini twin|hien mini twin|mini twin|ban do nho|so do phong)/.test(n)) {
      this.deps.setMiniTwinOpen(true);
      const msg = 'Đã mở cửa sổ Mini Twin.';
      this.reply(msg);
      return msg;
    }
    if (/(dong bang|dong cua so|dong lai|thoat bang)/.test(n)) {
      this.deps.closeModal();
      const msg = 'Đã đóng bảng điều khiển.';
      this.reply(msg);
      return msg;
    }
    if (/(nghiem thu|duyet web|kiem tra san pham|\bgate\b)/.test(n)) {
      this.deps.openModal('review');
      const msg = 'Đã mở phòng nghiệm thu sản phẩm.';
      this.reply(msg);
      return msg;
    }
    if (/(cay phien ban|phien ban|lich su|version|rollback)/.test(n)) {
      this.deps.openModal('versions');
      const msg = 'Đã mở cây phiên bản và lịch sử khôi phục.';
      this.reply(msg);
      return msg;
    }
    if (/(thung rac|trash|thu vien asset)/.test(n)) {
      this.deps.openModal('trash');
      const msg = 'Đã mở thùng rác và kho tài nguyên công ty.';
      this.reply(msg);
      return msg;
    }
    if (/(cai dat model|chon model|cau hinh|settings|ky nang|skill)/.test(n)) {
      this.deps.openModal('settings');
      const msg = 'Đã mở bảng cấu hình Model và Skill.';
      this.reply(msg);
      return msg;
    }
    if (/(mo.*zalo|thu ky zalo|tab zalo)/.test(n)) {
      this.deps.openModal('zalo');
      const msg = 'Đã mở bảng điều khiển Thư ký Zalo.';
      this.reply(msg);
      return msg;
    }
    if (/(mo ai web|mo bang web|giao viec|bang dieu khien)/.test(n)) {
      this.deps.openModal('command');
      const msg = 'Đã mở bảng điều khiển AI Web Studio.';
      this.reply(msg);
      return msg;
    }

    // 9. Glass Theme, Fullscreen & Smart Callouts HUD
    if (/(thoat toan man hinh|thu nho man hinh)/.test(n)) {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      const msg = 'Đã thoát chế độ toàn màn hình.';
      this.reply(msg);
      return msg;
    }
    if (/(toan man hinh|full screen|fullscreen)/.test(n)) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
      const msg = 'Đã bật chế độ toàn màn hình.';
      this.reply(msg);
      return msg;
    }
    if (/(kinh sang|giao dien sang)/.test(n)) {
      this.setGlassTheme('light');
      const msg = 'Đã chuyển sang chế độ kính sáng.';
      this.reply(msg);
      return msg;
    }
    if (/(kinh toi|giao dien toi)/.test(n)) {
      this.setGlassTheme('dark');
      const msg = 'Đã chuyển sang chế độ kính tối.';
      this.reply(msg);
      return msg;
    }
    if (/(kinh tu dong|giao dien tu dong)/.test(n)) {
      this.setGlassTheme('auto');
      const msg = 'Đã chuyển sang chế độ kính tự động theo ánh sáng 3D.';
      this.reply(msg);
      return msg;
    }
    if (/(an nhan|tat nhan)/.test(n)) {
      if (this.deps.app.getState().showCallouts) this.deps.app.toggleCallouts();
      const msg = 'Đã ẩn toàn bộ nhãn 3D.';
      this.reply(msg);
      return msg;
    }
    if (/(hien nhan|bat nhan)/.test(n)) {
      if (!this.deps.app.getState().showCallouts) this.deps.app.toggleCallouts();
      const msg = 'Đã hiện các nhãn 3D.';
      this.reply(msg);
      return msg;
    }
    if (/(mo bang thoi tiet|dong bang thoi tiet|bang thoi tiet)/.test(n)) {
      const btn = this.findHudButton((t) => t.includes('Thời tiết'));
      btn?.click();
      const msg = 'Đã bật tắt bảng thời tiết 4 mùa.';
      this.reply(msg);
      return msg;
    }

    // 10. Camera 3D free control
    if (/(phong to|lai gan|zoom in)/.test(n)) {
      this.moveCameraSmooth('zoom_in');
      const msg = 'Đã phóng to góc nhìn.';
      this.reply(msg);
      return msg;
    }
    if (/(thu nho|ra xa|zoom out)/.test(n)) {
      this.moveCameraSmooth('zoom_out');
      const msg = 'Đã thu nhỏ góc nhìn.';
      this.reply(msg);
      return msg;
    }
    if (/(xoay trai|quay trai)/.test(n)) {
      this.moveCameraSmooth('rot_left');
      const msg = 'Đã xoay camera sang trái.';
      this.reply(msg);
      return msg;
    }
    if (/(xoay phai|quay phai)/.test(n)) {
      this.moveCameraSmooth('rot_right');
      const msg = 'Đã xoay camera sang phải.';
      this.reply(msg);
      return msg;
    }
    if (/(tren cao|tu tren xuong|top view|mat bang)/.test(n)) {
      this.moveCameraSmooth('top_down');
      const msg = 'Đã chuyển sang góc nhìn từ trên cao.';
      this.reply(msg);
      return msg;
    }
    if (/(dat lai goc|reset goc|goc mac dinh|reset camera)/.test(n)) {
      this.deps.app.resetCamera();
      const msg = 'Đã đặt lại góc nhìn toàn cảnh.';
      this.reply(msg);
      return msg;
    }

    // 11. Next / Previous scene sequential navigation
    if (/(khu tiep theo|tang tiep theo|canh tiep theo|phong tiep theo)/.test(n)) {
      const cur = this.deps.app.getState().currentScene;
      const idx = BLENDER_SCENES.findIndex((s) => s.key === cur);
      const next = BLENDER_SCENES[(idx + 1) % BLENDER_SCENES.length];
      void this.deps.app.switchScene(next.key);
      const msg = `Đã chuyển sang ${SCENE_LABELS[next.key]}.`;
      this.reply(msg);
      return msg;
    }
    if (/(khu truoc|tang truoc|canh truoc|phong truoc|quay lai khu)/.test(n)) {
      const cur = this.deps.app.getState().currentScene;
      const idx = BLENDER_SCENES.findIndex((s) => s.key === cur);
      const prev = BLENDER_SCENES[(idx - 1 + BLENDER_SCENES.length) % BLENDER_SCENES.length];
      void this.deps.app.switchScene(prev.key);
      const msg = `Đã quay lại ${SCENE_LABELS[prev.key]}.`;
      this.reply(msg);
      return msg;
    }

    // 12. Weather, 4 Seasons, Wind & Intensity (strict regex to avoid false hits)
    if (/(gio manh|bat gio)/.test(n)) {
      this.deps.app.setWeather({ wind: 'breezy' });
      const msg = 'Đã bật gió mạnh.';
      this.reply(msg);
      return msg;
    }
    if (/(gio em|gio nhe|tat gio)/.test(n)) {
      this.deps.app.setWeather({ wind: 'calm' });
      const msg = 'Đã chuyển sang gió êm dịu.';
      this.reply(msg);
      return msg;
    }
    if (/(thoi tiet manh|mua manh|tuyet manh)/.test(n)) {
      this.deps.app.setWeather({ intensity: 'heavy' });
      const msg = 'Đã tăng cường độ thời tiết lên mức mạnh.';
      this.reply(msg);
      return msg;
    }
    if (/(thoi tiet vua|mua vua|tuyet vua)/.test(n)) {
      this.deps.app.setWeather({ intensity: 'medium' });
      const msg = 'Đã chỉnh cường độ thời tiết ở mức vừa.';
      this.reply(msg);
      return msg;
    }
    if (/(thoi tiet nhe|mua nhe|tuyet nhe)/.test(n)) {
      this.deps.app.setWeather({ intensity: 'light' });
      const msg = 'Đã chỉnh cường độ thời tiết ở mức nhẹ.';
      this.reply(msg);
      return msg;
    }
    if (/(hoa dao|mua xuan|\bxuan\b)/.test(n)) {
      this.deps.app.setWeather({ season: 'spring', condition: 'clear' });
      const msg = 'Đã bật mùa xuân hoa đào rơi.';
      this.reply(msg);
      return msg;
    }
    if (/(tuyet roi|mua dong|\btuyet\b)/.test(n)) {
      this.deps.app.setWeather({ season: 'winter', condition: 'clear' });
      const msg = 'Đã bật mùa đông tuyết rơi.';
      this.reply(msg);
      return msg;
    }
    if (/(la vang|mua thu)/.test(n)) {
      this.deps.app.setWeather({ season: 'autumn', condition: 'clear' });
      const msg = 'Đã bật mùa thu lá vàng rơi.';
      this.reply(msg);
      return msg;
    }
    if (/(mua he|mua ha|nang he|nang am)/.test(n)) {
      this.deps.app.setWeather({ season: 'summer', condition: 'clear' });
      const msg = 'Đã bật mùa hè nắng ấm.';
      this.reply(msg);
      return msg;
    }
    if (/(giong set|sam set|con bao|\bbao\b)/.test(n)) {
      this.deps.app.setWeather({ condition: 'storm', intensity: 'heavy' });
      const msg = 'Đã bật hiệu ứng giông sét.';
      this.reply(msg);
      return msg;
    }
    if (/(mua rao|troi mua|bat mua|co mua)/.test(n)) {
      this.deps.app.setWeather({ condition: 'rain', intensity: 'medium' });
      const msg = 'Đã bật hiệu ứng mưa rào.';
      this.reply(msg);
      return msg;
    }
    if (/(dem sao|ban dem|troi toi|buoi dem)/.test(n)) {
      this.deps.app.setWeather({ condition: 'night' });
      const msg = 'Đã chuyển sang đêm sao.';
      this.reply(msg);
      return msg;
    }
    if (/(quang dang|thoi tiet mac dinh|tat mua|tat tuyet|reset thoi tiet|thoi tiet tu nhien)/.test(n)) {
      this.deps.app.resetWeather();
      const msg = 'Đã khôi phục thời tiết mặc định.';
      this.reply(msg);
      return msg;
    }

    // 13. All 48 specific 3D zone fly-to targets (supports cross-scene jump!)
    const zoneTarget = ZONE_VOICE_TARGETS.find((t) => t.keywords.test(n));
    if (zoneTarget) {
      const msg = `Đang bay tới ${zoneTarget.label}.`;
      this.reply(msg);
      if (this.deps.app.getState().currentScene !== zoneTarget.scene) {
        await this.deps.app.switchScene(zoneTarget.scene);
      }
      this.deps.app.flyToZone(zoneTarget.zoneId);
      return msg;
    }

    // 14. Top-level scene navigation (all 6 scenes)
    if (/(phong giam doc|giam doc thanh|gd thanh|penthouse|phong sep|tang tren cung)/.test(n)) {
      void this.deps.app.switchScene('TT_CEO_Thanh');
      const msg = 'Đã mở phòng Giám đốc Thành.';
      this.reply(msg);
      return msg;
    }
    if (/(web studio|khu lap trinh|lap trinh web|phong it|tang 12|khu web)/.test(n)) {
      void this.deps.app.switchScene('TT_WebStudio');
      const msg = 'Đã mở khu lập trình Web Studio.';
      this.reply(msg);
      return msg;
    }
    if (/(sanh le tan|le tan|grand lobby|sanh chinh|vao sanh|lobby)/.test(n)) {
      void this.deps.app.switchScene('TT_Lobby');
      const msg = 'Đã mở sảnh lễ tân.';
      this.reply(msg);
      return msg;
    }
    if (/(y te|benh vien|trung tam y te|medical)/.test(n)) {
      void this.deps.app.switchScene('TT_Medical');
      const msg = 'Đã mở trung tâm y tế.';
      this.reply(msg);
      return msg;
    }
    if (/(vui choi|giai tri|recreation|khu choi)/.test(n)) {
      void this.deps.app.switchScene('TT_Recreation');
      const msg = 'Đã mở khu vui chơi giải trí.';
      this.reply(msg);
      return msg;
    }
    if (/(toan canh|campus|ben ngoai|thanh pho|quay ra ngoai|tong the)/.test(n)) {
      void this.deps.app.switchScene('TT_Campus');
      const msg = 'Đã chuyển sang toàn cảnh TT Group.';
      this.reply(msg);
      return msg;
    }

    // 15. Polite instant fallback
    const fallback = `Tôi nghe rõ "${clean}". Sếp thử nói "Hướng dẫn lệnh" để xem toàn bộ hơn ${TOTAL_VOICE_COMMANDS} lệnh điều khiển nhé.`;
    this.reply(fallback);
    return fallback;
  }

  public dispose(): void {
    this.offSpeaking();
    this.stopListening();
    this.stateListeners.clear();
    this.transcriptListeners.clear();
    this.replyListeners.clear();
  }
}
