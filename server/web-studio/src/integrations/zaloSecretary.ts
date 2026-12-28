import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSecretKey, maskSecret } from '../config/settingsStore.js';
import { loadSkillsRegistry } from '../skills/skillLoader.js';
import { DEPARTMENT_META, DEPARTMENT_ORDER, type ProjectRecord } from '../types/schemas.js';
import type { WebStudioOrchestrator } from '../orchestrator/stateMachine.js';
import type { WsHub } from '../ws/wsHub.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const CONFIG_PATH = path.join(DATA_DIR, 'zalo-secretary.json');

const ZALO_HOSTS = ['https://bot-api.zapps.me', 'https://bot-api.zaloplatforms.com'];

export interface ZaloRecipient {
  id: string;
  displayName: string;
  chatType: string;
  lastSeenAt: string;
}

export interface ZaloSentLog {
  timestamp: string;
  chatId: string;
  kind: string;
  preview: string;
  ok: boolean;
  error?: string;
}

export type ZaloEventKind = 'onCreate' | 'onGate' | 'onRelease' | 'onRevision' | 'onAlert';

export interface ZaloSecretaryConfig {
  enabled: boolean;
  pollingEnabled: boolean;
  autoReportEvents: Record<ZaloEventKind, boolean>;
  chatIds: ZaloRecipient[];
  sentHistory: ZaloSentLog[];
}

export interface ZaloBotInfo {
  id: string;
  account_name: string;
  display_name: string;
  account_type?: string;
  can_join_groups?: boolean;
}

const DEFAULT_CONFIG: ZaloSecretaryConfig = {
  enabled: true,
  pollingEnabled: true,
  autoReportEvents: {
    onCreate: true,
    onGate: true,
    onRelease: true,
    onRevision: true,
    onAlert: true,
  },
  chatIds: [],
  sentHistory: [],
};

const STATE_VI: Record<string, string> = {
  INIT: 'Khởi tạo',
  DISCOVERY: 'Phân tích PRD',
  GATE_1: 'Chờ duyệt Gate 1 (PRD)',
  DESIGN_ARCH: 'Thiết kế & DB',
  GATE_2: 'Chờ duyệt Gate 2 (Prototype)',
  FULL_BUILD: 'Đang build bản full',
  QA_LOOP: 'Đang kiểm thử QA',
  GATE_3: 'Chờ duyệt Gate 3 (Nghiệm thu)',
  RELEASED: 'Đã phát hành',
  REVISION: 'Đang chỉnh sửa',
  TRASHED: 'Trong thùng rác',
  PAUSED_BUDGET: 'Tạm dừng (Ngân sách)',
  BLOCKED_QA: 'Dừng QA (2/2 vòng)',
};

const STATUS_VI: Record<string, string> = {
  idle: 'Sẵn sàng',
  working: 'Đang làm',
  passing_asset: 'Chuyển giao',
  bug_fixing: 'Sửa lỗi',
  waiting_ceo: 'Chờ Sếp duyệt',
  done: 'Hoàn tất',
};

function chunkText(text: string, maxLen = 1900): string[] {
  if (text.length <= maxLen) return [text];
  const chunks: string[] = [];
  let rest = text;
  while (rest.length > maxLen) {
    let idx = rest.lastIndexOf('\n', maxLen);
    if (idx < 400) idx = maxLen;
    chunks.push(rest.slice(0, idx).trim());
    rest = rest.slice(idx).trim();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

function fmtUsd(n: number): string {
  return n < 0.01 && n > 0 ? `$${n.toFixed(4)}` : `$${n.toFixed(3)}`;
}

export class ZaloSecretary {
  private orchestrator: WebStudioOrchestrator;
  private wsHub: WsHub;
  private config: ZaloSecretaryConfig;
  private botInfoCache: { info: ZaloBotInfo; fetchedAt: number } | null = null;
  private processedMessageIds = new Set<string>();
  private pollingActive = false;
  private pollTimer: ReturnType<typeof setTimeout> | null = null;
  private lastPollError: string | null = null;
  private lastPollAt: string | null = null;
  private serverOrigin: string;

  constructor(orchestrator: WebStudioOrchestrator, wsHub: WsHub, serverOrigin = 'http://127.0.0.1:5173') {
    this.orchestrator = orchestrator;
    this.wsHub = wsHub;
    this.serverOrigin = serverOrigin;
    this.config = this.loadConfig();
  }

  private loadConfig(): ZaloSecretaryConfig {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(CONFIG_PATH)) {
      this.saveConfigRaw(DEFAULT_CONFIG);
      return structuredClone(DEFAULT_CONFIG);
    }
    try {
      const raw = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8')) as Partial<ZaloSecretaryConfig>;
      return {
        enabled: raw.enabled ?? true,
        pollingEnabled: raw.pollingEnabled ?? true,
        autoReportEvents: { ...DEFAULT_CONFIG.autoReportEvents, ...(raw.autoReportEvents ?? {}) },
        chatIds: Array.isArray(raw.chatIds) ? raw.chatIds : [],
        sentHistory: Array.isArray(raw.sentHistory) ? raw.sentHistory.slice(0, 30) : [],
      };
    } catch {
      return structuredClone(DEFAULT_CONFIG);
    }
  }

  private saveConfigRaw(cfg: ZaloSecretaryConfig): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf8');
  }

  private getToken(): string {
    return getSecretKey('zaloBotToken');
  }

  private async callZaloApi<T>(method: string, body: Record<string, unknown> = {}, timeoutMs = 12000): Promise<T> {
    const token = this.getToken();
    if (!token) throw new Error('Chưa cấu hình Zalo Bot Token (zaloBotToken).');

    let lastErr = '';
    for (const host of ZALO_HOSTS) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), timeoutMs);
      try {
        const res = await fetch(`${host}/bot${token}/${method}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: ctrl.signal,
        });
        const text = await res.text();
        let json: { ok?: boolean; result?: T; error_code?: number; description?: string };
        try {
          json = JSON.parse(text);
        } catch {
          throw new Error(`Phản hồi Zalo không hợp lệ (HTTP ${res.status})`);
        }
        if (json.ok) return json.result as T;
        // 408 is normal long-polling timeout, never retry on second host
        if (json.error_code === 408) {
          throw Object.assign(new Error('Request timeout'), { code: 408 });
        }
        lastErr = json.description || `Zalo API error_code=${json.error_code ?? res.status}`;
        if (res.status >= 400 && res.status < 500) break;
      } catch (err: unknown) {
        if (err && typeof err === 'object' && 'code' in err && (err as { code?: number }).code === 408) {
          throw err;
        }
        lastErr = err instanceof Error ? err.message : String(err);
      } finally {
        clearTimeout(timer);
      }
    }
    throw new Error(lastErr || `Không gọi được Zalo API /${method}`);
  }

  public async getMe(force = false): Promise<ZaloBotInfo | null> {
    if (!this.getToken()) return null;
    if (!force && this.botInfoCache && Date.now() - this.botInfoCache.fetchedAt < 60_000) {
      return this.botInfoCache.info;
    }
    try {
      const info = await this.callZaloApi<ZaloBotInfo>('getMe', {}, 8000);
      this.botInfoCache = { info, fetchedAt: Date.now() };
      return info;
    } catch {
      return null;
    }
  }

  private pushHistory(entry: ZaloSentLog): void {
    this.config.sentHistory.unshift(entry);
    if (this.config.sentHistory.length > 30) {
      this.config.sentHistory = this.config.sentHistory.slice(0, 30);
    }
    this.saveConfigRaw(this.config);
  }

  public async sendMessage(chatId: string, text: string, kind = 'manual'): Promise<{ ok: boolean; error?: string }> {
    const cleanId = chatId.trim();
    if (!cleanId) return { ok: false, error: 'Thiếu chat_id người nhận.' };
    const chunks = chunkText(text, 1900);
    try {
      for (const part of chunks) {
        await this.callZaloApi('sendMessage', { chat_id: cleanId, text: part }, 10000);
      }
      this.pushHistory({
        timestamp: new Date().toISOString(),
        chatId: cleanId,
        kind,
        preview: text.slice(0, 140),
        ok: true,
      });
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      this.pushHistory({
        timestamp: new Date().toISOString(),
        chatId: cleanId,
        kind,
        preview: text.slice(0, 140),
        ok: false,
        error: msg,
      });
      return { ok: false, error: msg };
    }
  }

  public buildExecutiveSummaryReport(projectId?: string): string {
    const skills = loadSkillsRegistry();
    const enabledSkills = skills.filter((s) => s.enabled).length;
    const all = this.orchestrator.listProjects(true);
    const live = all.filter((p) => p.state !== 'TRASHED');
    const trashed = all.length - live.length;
    const nowStr = new Date().toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });

    if (projectId) {
      const p = all.find((x) => x.id === projectId);
      if (!p) return `❌ Không tìm thấy dự án mã ${projectId}.`;
      const ver = p.versions.find((v) => v.version === p.activeVersion);
      const deptLines = DEPARTMENT_ORDER.map((d) => {
        const c = p.departmentCosts[d];
        return `• ${DEPARTMENT_META[d].shortLabel}: ${c.calls} lượt · ${fmtUsd(c.costUsd)}`;
      }).join('\n');
      return [
        `📋 BÁO CÁO CHI TIẾT DỰ ÁN — TT GROUP`,
        `⏰ ${nowStr}`,
        `━━━━━━━━━━━━━━━━━━`,
        `🌐 Tên: ${p.title} (${p.activeVersion})`,
        `📌 Trạng thái: ${STATE_VI[p.state] ?? p.state}`,
        `🧪 QA Circuit Breaker: ${p.qaLoopCount}/${p.maxQaLoops} vòng${ver?.qaPassed ? ' (PASS)' : ''}`,
        `💰 Chi phí: ${fmtUsd(p.totalCostUsd)} / ${fmtUsd(p.maxBudgetUsd)} (${p.totalTokens.toLocaleString('en-US')} tokens)`,
        `📦 Gói: ${p.presetTier.toUpperCase()} · Chế độ: ${p.runMode === 'step_by_step' ? 'Duyệt 3 cổng' : 'Tự chạy'}`,
        ver?.previewUrl ? `🔗 Xem web: ${this.serverOrigin}${ver.previewUrl}` : '',
        `━━━━━━━━━━━━━━━━━━`,
        `7 PHÒNG BAN:`,
        deptLines,
        `━━━━━━━━━━━━━━━━━━`,
        `🖥️ Command Center: ${this.serverOrigin}/`,
      ]
        .filter(Boolean)
        .join('\n');
    }

    const pendingGates = live.filter((p) => Boolean(p.pendingGate));
    const released = live.filter((p) => p.state === 'RELEASED');
    const totalCost = live.reduce((s, p) => s + p.totalCostUsd, 0);
    const totalTokens = live.reduce((s, p) => s + p.totalTokens, 0);

    const lines = [
      `📊 BÁO CÁO TỔNG HỢP — TT GROUP AI WEB STUDIO`,
      `⏰ ${nowStr}`,
      `━━━━━━━━━━━━━━━━━━`,
      `• Dự án hoạt động: ${live.length} (Thùng rác: ${trashed})`,
      `• Đang chờ Sếp duyệt (Gate 1/2/3): ${pendingGates.length}`,
      `• Đã phát hành: ${released.length}`,
      `• Tổng chi phí API: ${fmtUsd(totalCost)} (${totalTokens.toLocaleString('en-US')} tokens)`,
      `• Kho Skills đang bật: ${enabledSkills}/${skills.length} skills`,
      `━━━━━━━━━━━━━━━━━━`,
      `DANH SÁCH DỰ ÁN:`,
    ];

    if (live.length === 0) {
      lines.push('• Chưa có dự án nào.');
    } else {
      for (const p of live.slice(0, 10)) {
        const flag = p.pendingGate ? ` [${p.pendingGate}]` : '';
        lines.push(`• ${p.title} (${p.activeVersion})${flag} — ${STATE_VI[p.state] ?? p.state} · ${fmtUsd(p.totalCostUsd)}`);
      }
      if (live.length > 10) lines.push(`• ... và ${live.length - 10} dự án khác.`);
    }

    if (pendingGates.length > 0) {
      lines.push('━━━━━━━━━━━━━━━━━━');
      lines.push('🔔 CẦN SẾP THÀNH XỬ LÝ:');
      for (const g of pendingGates.slice(0, 5)) {
        lines.push(`→ ${g.title}: đang chờ tại ${g.pendingGate}`);
      }
    }

    lines.push('━━━━━━━━━━━━━━━━━━');
    lines.push(`🖥️ Mở điều khiển: ${this.serverOrigin}/`);
    lines.push('Gõ: "báo cáo" | "dự án" | "chờ duyệt" | "chi phí" | "trạng thái"');
    return lines.join('\n');
  }

  private buildStatus7Rooms(): string {
    const snap = this.wsHub.getSnapshot();
    const lines = ['🏢 TRẠNG THÁI 7 PHÒNG WEB STUDIO (REALTIME)', '━━━━━━━━━━━━━━━━━━'];
    DEPARTMENT_ORDER.forEach((d, idx) => {
      const ev = snap.find((x) => x.department === d);
      const m = DEPARTMENT_META[d];
      lines.push(`• #${idx + 1} ${m.shortLabel}: ${ev ? STATUS_VI[ev.status] ?? ev.status : 'Sẵn sàng'} — ${ev?.currentTask.slice(0, 52) ?? ''}`);
    });
    return lines.join('\n');
  }

  private registerRecipient(id: string, displayName: string, chatType = 'PRIVATE'): void {
    const existing = this.config.chatIds.find((c) => c.id === id);
    const now = new Date().toISOString();
    if (existing) {
      if (displayName) existing.displayName = displayName;
      existing.chatType = chatType;
      existing.lastSeenAt = now;
    } else {
      this.config.chatIds.unshift({
        id,
        displayName: displayName || `Zalo User ${id.slice(-4)}`,
        chatType,
        lastSeenAt: now,
      });
    }
    this.saveConfigRaw(this.config);
  }

  public async handleIncomingUpdate(raw: unknown): Promise<{ handled: number; replies: number }> {
    const items = Array.isArray(raw) ? raw : raw ? [raw] : [];
    let handled = 0;
    let replies = 0;

    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as {
        event_name?: string;
        message?: {
          message_id?: string;
          text?: string;
          chat?: { id?: string; chat_type?: string };
          from?: { id?: string; display_name?: string; is_bot?: boolean };
        };
      };
      const msg = obj.message;
      if (!msg?.chat?.id || msg.from?.is_bot) continue;
      const mid = msg.message_id || `${msg.chat.id}:${msg.text ?? ''}`;
      if (this.processedMessageIds.has(mid)) continue;
      this.processedMessageIds.add(mid);
      if (this.processedMessageIds.size > 300) {
        const first = this.processedMessageIds.values().next().value;
        if (first) this.processedMessageIds.delete(first);
      }

      const chatId = String(msg.chat.id);
      const displayName = msg.from?.display_name || '';
      this.registerRecipient(chatId, displayName, msg.chat.chat_type || 'PRIVATE');
      handled++;

      const text = (msg.text || '').trim().toLowerCase();
      let reply = '';
      if (/^\/?(start|help|menu|hướng dẫn|huong dan)$/.test(text)) {
        reply = [
          `👋 Xin chào ${displayName || 'Sếp Thành'}!`,
          'Tôi là Thư ký AI của hệ thống TT GROUP · AI Web Studio.',
          'Tôi đã tự động lưu Chat ID của Sếp để gửi báo cáo tiến độ & cảnh báo duyệt Gate 1/2/3.',
          '',
          '📌 Lệnh nhanh:',
          '• báo cáo / /baocao — Tổng hợp toàn bộ dự án',
          '• dự án / /duan — Danh sách & link web',
          '• chờ duyệt / /gate — Các cổng Gate đang chờ',
          '• chi phí / /chiphi — Token & ngân sách API',
          '• trạng thái / /trangthai — Tình hình 7 phòng ban',
        ].join('\n');
      } else if (/baocao|báo cáo|tổng hợp|tong hop|report/.test(text)) {
        reply = this.buildExecutiveSummaryReport();
      } else if (/duan|dự án|danh sách|danh sach/.test(text)) {
        const live = this.orchestrator.listProjects(false);
        reply =
          live.length === 0
            ? '📭 Hiện chưa có dự án Web nào.'
            : ['🌐 DANH SÁCH DỰ ÁN WEB:', ...live.slice(0, 12).map((p) => `• ${p.title} (${p.activeVersion}) — ${STATE_VI[p.state] ?? p.state}`)].join('\n');
      } else if (/gate|chờ duyệt|cho duyet/.test(text)) {
        const pending = this.orchestrator.listProjects(false).filter((p) => p.pendingGate);
        reply =
          pending.length === 0
            ? '✅ Không có dự án nào đang chờ duyệt Gate.'
            : ['🔔 ĐANG CHỜ SẾP THÀNH DUYỆT:', ...pending.map((p) => `• ${p.title} (${p.activeVersion}) → ${p.pendingGate}`)].join('\n');
      } else if (/chiphi|chi phí|ngân sách|ngan sach|cost|token/.test(text)) {
        const live = this.orchestrator.listProjects(false);
        const totalCost = live.reduce((s, p) => s + p.totalCostUsd, 0);
        const totalTokens = live.reduce((s, p) => s + p.totalTokens, 0);
        reply = `💰 TỔNG CHI PHÍ API: ${fmtUsd(totalCost)}\n🔢 Tổng Tokens: ${totalTokens.toLocaleString('en-US')}\n📦 Số dự án: ${live.length}`;
      } else if (/trangthai|trạng thái|7 phong|7 phòng/.test(text)) {
        reply = this.buildStatus7Rooms();
      } else {
        reply = `✅ Thư ký TT GROUP đã kết nối Chat ID của ${displayName || 'Sếp'}!\n\n${this.buildExecutiveSummaryReport()}`;
      }

      const sent = await this.sendMessage(chatId, reply, 'auto_reply');
      if (sent.ok) replies++;
    }
    return { handled, replies };
  }

  public async pollOnce(timeoutSec = 8): Promise<{ ok: boolean; handled: number; replies: number; note?: string }> {
    if (!this.getToken()) return { ok: false, handled: 0, replies: 0, note: 'Chưa có Zalo Bot Token.' };
    this.lastPollAt = new Date().toISOString();
    try {
      const result = await this.callZaloApi<unknown>('getUpdates', { timeout: String(timeoutSec) }, (timeoutSec + 6) * 1000);
      this.lastPollError = null;
      const stats = await this.handleIncomingUpdate(result);
      return { ok: true, ...stats };
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'code' in err && (err as { code?: number }).code === 408) {
        this.lastPollError = null;
        return { ok: true, handled: 0, replies: 0, note: 'Không có tin nhắn mới (408 timeout bình thường).' };
      }
      const msg = err instanceof Error ? err.message : String(err);
      this.lastPollError = msg;
      return { ok: false, handled: 0, replies: 0, note: msg };
    }
  }

  public startPolling(): void {
    if (this.pollingActive) return;
    this.pollingActive = true;
    const loop = async () => {
      if (!this.pollingActive) return;
      let delayMs = 1500;
      if (this.config.enabled && this.config.pollingEnabled && this.getToken()) {
        const res = await this.pollOnce(15);
        delayMs = res.ok ? 600 : 6000;
      } else {
        delayMs = 5000;
      }
      if (this.pollingActive) {
        this.pollTimer = setTimeout(() => void loop(), delayMs);
      }
    };
    this.pollTimer = setTimeout(() => void loop(), 1200);
  }

  public stopPolling(): void {
    this.pollingActive = false;
    if (this.pollTimer) {
      clearTimeout(this.pollTimer);
      this.pollTimer = null;
    }
  }

  public async notifyProjectEvent(kind: ZaloEventKind, project: ProjectRecord, detail: string): Promise<void> {
    if (!this.config.enabled || !this.config.autoReportEvents[kind] || !this.getToken()) return;
    if (this.config.chatIds.length === 0) return;
    const icon = kind === 'onAlert' ? '⚠️' : kind === 'onGate' ? '🔔' : kind === 'onRelease' ? '🎉' : kind === 'onRevision' ? '🛠️' : '🚀';
    const text = [
      `${icon} [TT GROUP · ${project.title} ${project.activeVersion}]`,
      detail,
      `Trạng thái: ${STATE_VI[project.state] ?? project.state} · Chi phí: ${fmtUsd(project.totalCostUsd)}`,
      `Xem nhanh: ${this.serverOrigin}/`,
    ].join('\n');
    for (const r of this.config.chatIds) {
      void this.sendMessage(r.id, text, kind);
    }
  }

  public async sendReportNow(options?: { chatId?: string; projectId?: string }): Promise<{ ok: boolean; sentCount: number; message: string }> {
    if (!this.getToken()) {
      return { ok: false, sentCount: 0, message: 'Chưa cấu hình Zalo Bot Token.' };
    }
    const targets = options?.chatId?.trim()
      ? [options.chatId.trim()]
      : this.config.chatIds.map((c) => c.id);

    if (targets.length === 0) {
      return {
        ok: false,
        sentCount: 0,
        message: 'Chưa có Chat ID người nhận. Mở Zalo nhắn "báo cáo" cho Bot Trợ Lý Của Văn Thành 1 lần để tự nhận Chat ID, hoặc nhập tay Chat ID ở bên dưới.',
      };
    }

    const report = this.buildExecutiveSummaryReport(options?.projectId);
    let okCount = 0;
    let lastErr = '';
    for (const cid of targets) {
      const r = await this.sendMessage(cid, report, 'manual_report');
      if (r.ok) okCount++;
      else lastErr = r.error || 'Lỗi gửi tin';
    }
    return {
      ok: okCount > 0,
      sentCount: okCount,
      message:
        okCount > 0
          ? `Đã gửi báo cáo tổng hợp lên Zalo (${okCount}/${targets.length} người nhận).`
          : `Gửi báo cáo thất bại: ${lastErr}`,
    };
  }

  public updateConfig(patch: {
    enabled?: boolean;
    pollingEnabled?: boolean;
    autoReportEvents?: Partial<Record<ZaloEventKind, boolean>>;
    addChatId?: { id: string; displayName?: string };
    removeChatId?: string;
  }): ZaloSecretaryConfig {
    if (typeof patch.enabled === 'boolean') this.config.enabled = patch.enabled;
    if (typeof patch.pollingEnabled === 'boolean') this.config.pollingEnabled = patch.pollingEnabled;
    if (patch.autoReportEvents) {
      this.config.autoReportEvents = { ...this.config.autoReportEvents, ...patch.autoReportEvents };
    }
    if (patch.addChatId?.id?.trim()) {
      this.registerRecipient(patch.addChatId.id.trim(), patch.addChatId.displayName?.trim() || 'Sếp Thành', 'PRIVATE');
    }
    if (patch.removeChatId) {
      this.config.chatIds = this.config.chatIds.filter((c) => c.id !== patch.removeChatId);
    }
    this.saveConfigRaw(this.config);
    return this.config;
  }

  public async getStatus(forceRefresh = false) {
    const token = this.getToken();
    const botInfo = token ? await this.getMe(forceRefresh) : null;
    return {
      ok: true,
      hasToken: Boolean(token),
      maskedToken: maskSecret(token),
      botInfo,
      online: Boolean(botInfo),
      pollingActive: this.pollingActive && this.config.enabled && this.config.pollingEnabled && Boolean(token),
      lastPollAt: this.lastPollAt,
      lastPollError: this.lastPollError,
      config: this.config,
      reportPreview: this.buildExecutiveSummaryReport(),
    };
  }
}
