import { DEPARTMENT_META, type AgentStatus, type DepartmentId, type GateId, type WsEvent } from '../types';
import type { VoiceAudioEngine } from './voiceAudioEngine';

const DEPT_SPOKEN_NAME: Record<DepartmentId, string> = {
  '01-product-ba': 'Phòng Product và BA',
  '02-uiux-brand': 'Phòng UI UX và Brand',
  '03-frontend-web3d': 'Phòng Frontend và Web 3D',
  '04-backend-db': 'Phòng Backend và Database',
  '05-devops-security': 'Phòng DevOps và Bảo mật',
  '06-qa-automation': 'Phòng QA kiểm thử',
  '07-production-growth': 'Phòng Production và SEO',
};

const GATE_SPOKEN_MSG: Record<GateId, string> = {
  GATE_1: 'Thiết kế sản phẩm đã sẵn sàng tại Cổng 1. Mời Giám đốc Thành kiểm tra và duyệt ạ.',
  GATE_2: 'Giao diện và kiến trúc kỹ thuật đã xong tại Cổng 2. Mời Giám đốc Thành duyệt để tiếp tục build bản hoàn chỉnh.',
  GATE_3: 'Tất cả 7 phòng ban đã hoàn thành website! Mời Giám đốc Thành vào Phòng Nghiệm Thu kiểm tra và duyệt phát hành ạ.',
  BLOCKED_QA: 'Cảnh báo: Phòng QA chạm giới hạn tự sửa lỗi. Mời Giám đốc Thành kiểm tra log và chỉ đạo tiếp.',
  PAUSED_BUDGET: 'Cảnh báo: Dự án chạm hạn mức ngân sách. Mời Giám đốc Thành xem xét trước khi tiếp tục.',
};

/**
 * Debounced WebSocket narrator for the 7 Web Studio departments:
 * - Suppresses initial historical snapshot replay (first 1.5s).
 * - Batches rapid bursts with a 450ms debounce so departments never talk over each other.
 * - Immediately clears pending normal narration when an urgent Gate alert fires.
 */
export class WebStudioNarrator {
  private audio: VoiceAudioEngine;
  private onToast: (msg: string) => void;
  private onOpenReviewHint?: () => void;

  private prevStatus = new Map<DepartmentId, AgentStatus>();
  private lastSpokenAt = new Map<string, number>();
  private lastGateKey = '';
  private mountedAt = performance.now();
  private pendingNormalTimer: number | null = null;
  private pendingNormalMsg: string | null = null;

  constructor(audio: VoiceAudioEngine, onToast: (msg: string) => void, onOpenReviewHint?: () => void) {
    this.audio = audio;
    this.onToast = onToast;
    this.onOpenReviewHint = onOpenReviewHint;
  }

  private canSpeak(key: string, cooldownMs = 2600): boolean {
    const now = performance.now();
    const prev = this.lastSpokenAt.get(key) ?? 0;
    if (now - prev < cooldownMs) return false;
    this.lastSpokenAt.set(key, now);
    return true;
  }

  private cleanTaskText(raw: string): string {
    return raw
      .replace(/[_*`#]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 64);
  }

  private clearPendingNormal(): void {
    if (this.pendingNormalTimer !== null) {
      window.clearTimeout(this.pendingNormalTimer);
      this.pendingNormalTimer = null;
    }
    this.pendingNormalMsg = null;
  }

  private scheduleNormal(msg: string): void {
    this.pendingNormalMsg = msg;
    if (this.pendingNormalTimer !== null) {
      window.clearTimeout(this.pendingNormalTimer);
    }
    this.pendingNormalTimer = window.setTimeout(() => {
      const toSay = this.pendingNormalMsg;
      this.pendingNormalTimer = null;
      this.pendingNormalMsg = null;
      if (toSay && !this.audio.isSpeaking()) {
        void this.audio.speak(toSay, { priority: 'normal' });
      }
    }, 450);
  }

  public handleWsEvent(ev: WsEvent): void {
    const dept = ev.department;
    const prev = this.prevStatus.get(dept);
    this.prevStatus.set(dept, ev.status);

    // Ignore historical snapshot right after page load
    if (performance.now() - this.mountedAt < 1500) {
      if (ev.activeGate) {
        this.lastGateKey = `${ev.projectId}:${ev.activeGate}`;
      }
      return;
    }

    const settings = this.audio.getSettings();
    if (!settings.enabled || !settings.autoNarrateStudio) return;

    const deptLabel = DEPT_SPOKEN_NAME[dept] ?? DEPARTMENT_META[dept]?.label ?? dept;

    // 1. Gate / Final completion reminder (urgent: cancels pending chatter immediately)
    if (ev.activeGate && ev.status === 'waiting_ceo') {
      const gateKey = `${ev.projectId}:${ev.activeGate}`;
      if (gateKey !== this.lastGateKey && this.canSpeak(gateKey, 6000)) {
        this.lastGateKey = gateKey;
        this.clearPendingNormal();
        const msg = GATE_SPOKEN_MSG[ev.activeGate] ?? 'Dự án đang chờ Giám đốc Thành kiểm tra và duyệt.';
        this.audio.playChime('done');
        this.onToast(msg);
        void this.audio.speak(msg, { priority: 'urgent' });
        this.onOpenReviewHint?.();
      }
      return;
    }

    if (ev.status === 'working' && dept === '01-product-ba') {
      this.lastGateKey = '';
    }

    if (prev === ev.status) return;

    // 2. Department started working (debounced so bursts don't collide)
    if (ev.status === 'working') {
      if (this.canSpeak(`work:${dept}`, 3500)) {
        const task = this.cleanTaskText(ev.currentTask);
        const msg =
          task && !/^(sẵn sàng|chờ lệnh|idle)/i.test(task)
            ? `${deptLabel} đang thực hiện: ${task}.`
            : `${deptLabel} đang bắt đầu làm việc.`;
        this.scheduleNormal(msg);
      }
      return;
    }

    // 3. Bug-fixing loop between QA & Frontend
    if (ev.status === 'bug_fixing') {
      if (this.canSpeak('bug_fixing', 5500)) {
        this.scheduleNormal('Phòng QA phát hiện lỗi, đang phối hợp Phòng Frontend tự động sửa.');
      }
      return;
    }

    // 4. Department finished task
    if (ev.status === 'done' && (prev === 'working' || prev === 'bug_fixing' || prev === 'passing_asset')) {
      if (this.canSpeak(`done:${dept}`, 3000)) {
        this.scheduleNormal(`${deptLabel} đã hoàn thành nhiệm vụ.`);
      }
    }
  }

  public dispose(): void {
    this.clearPendingNormal();
  }
}
