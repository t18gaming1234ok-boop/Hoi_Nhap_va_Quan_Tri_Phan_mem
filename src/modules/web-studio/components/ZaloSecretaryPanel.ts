import { webStudioApi } from '../apiClient';
import type { ProjectRecord, ZaloEventKind, ZaloStatusResponse } from '../types';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const EVENT_LABELS: Array<{ key: ZaloEventKind; label: string }> = [
  { key: 'onCreate', label: 'Dự án mới khởi tạo' },
  { key: 'onGate', label: 'Chờ duyệt Gate 1 / 2 / 3' },
  { key: 'onRelease', label: 'Phát hành website' },
  { key: 'onRevision', label: 'Surgical Revision (v1.0 → v1.1)' },
  { key: 'onAlert', label: 'Cảnh báo Ngân sách / QA 2/2' },
];

export class ZaloSecretaryPanel {
  public readonly el: HTMLElement;
  private status: ZaloStatusResponse | null = null;
  private projects: ProjectRecord[] = [];
  private selectedProjectId = '';
  private draftChatId = '';
  private draftChatName = '';
  private busy = false;
  private onToast: (msg: string) => void;

  constructor(onToast: (msg: string) => void) {
    this.onToast = onToast;
    this.el = document.createElement('div');
    this.el.className = 'ws-stack';
  }

  public setProjects(projects: ProjectRecord[]): void {
    this.projects = projects.filter((p) => p.state !== 'TRASHED');
  }

  public async load(refresh = false): Promise<void> {
    try {
      this.status = await webStudioApi.getZaloStatus(refresh);
      this.render();
    } catch (err) {
      this.el.innerHTML = `<div class="ws-card"><p class="ws-muted">Không tải được trạng thái Zalo Bot: ${escapeHtml(err instanceof Error ? err.message : String(err))}</p></div>`;
    }
  }

  private render(): void {
    const st = this.status;
    if (!st) return;
    const cfg = st.config;
    const botName = st.botInfo?.display_name ?? 'Chưa kết nối';
    const botAccount = st.botInfo?.account_name ?? '';

    this.el.innerHTML = '';

    // 1. Bot Status & Auto-Report Settings
    const statusCard = document.createElement('div');
    statusCard.className = 'ws-card';
    statusCard.innerHTML = `
      <div class="ws-card__title">
        <div class="ws-row" style="gap:8px;">
          <span>🤖 Thư ký AI Zalo — ${escapeHtml(botName)}</span>
          ${botAccount ? `<span class="ws-badge ws-badge--muted">@${escapeHtml(botAccount)}</span>` : ''}
          <span class="ws-badge ${st.online ? 'ws-badge--ok' : 'ws-badge--err'}">${st.online ? 'Online' : 'Offline'}</span>
        </div>
        <div class="ws-row" style="gap:6px;">
          <span class="ws-badge ws-badge--gold">Token: ${st.hasToken ? escapeHtml(st.maskedToken) : 'Chưa nhập'}</span>
          <button type="button" class="ws-btn ws-btn--sm" id="ws-zalo-poll" ${this.busy ? 'disabled' : ''}>Kiểm tra tin nhắn mới</button>
          <button type="button" class="ws-btn ws-btn--sm" id="ws-zalo-refresh" ${this.busy ? 'disabled' : ''}>Làm mới</button>
        </div>
      </div>

      <div class="ws-row" style="gap:16px;margin-bottom:10px;">
        <label class="ws-small" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="ws-zalo-enabled" ${cfg.enabled ? 'checked' : ''}>
          <strong>Bật Thư ký Zalo</strong>
        </label>
        <label class="ws-small" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="ws-zalo-polling" ${cfg.pollingEnabled ? 'checked' : ''}>
          <strong>Tự động lắng nghe tin nhắn (Long-Polling)</strong>
        </label>
        <span class="ws-spacer"></span>
        <span class="ws-small">Trạng thái lắng nghe: <strong>${st.pollingActive ? 'Đang trực' : 'Tạm dừng'}</strong></span>
      </div>

      <div class="ws-label" style="margin-bottom:6px;">Tự động gửi báo cáo khi xảy ra sự kiện:</div>
      <div class="ws-row" style="gap:12px;margin-bottom:12px;">
        ${EVENT_LABELS.map(
          (ev) => `
          <label class="ws-small" style="display:flex;align-items:center;gap:5px;padding:5px 10px;border-radius:999px;background:rgba(15,35,61,0.04);cursor:pointer;">
            <input type="checkbox" data-zalo-ev="${ev.key}" ${cfg.autoReportEvents[ev.key] ? 'checked' : ''}>
            ${ev.label}
          </label>
        `
        ).join('')}
      </div>

      <div class="ws-row">
        <span class="ws-small">
          ${st.lastPollError ? `<span style="color:#b91c1c;">Lỗi poll: ${escapeHtml(st.lastPollError)}</span>` : 'Lệnh hỗ trợ trên Zalo: <code>báo cáo</code> · <code>dự án</code> · <code>chờ duyệt</code> · <code>chi phí</code> · <code>trạng thái</code>'}
        </span>
        <span class="ws-spacer"></span>
        <button type="button" class="ws-btn ws-btn--navy ws-btn--sm" id="ws-zalo-save" ${this.busy ? 'disabled' : ''}>Lưu cài đặt Zalo</button>
      </div>
    `;

    statusCard.querySelector('#ws-zalo-refresh')?.addEventListener('click', () => void this.load(true));
    statusCard.querySelector('#ws-zalo-poll')?.addEventListener('click', async () => {
      this.busy = true;
      this.render();
      try {
        const res = await webStudioApi.pollZaloNow();
        this.status = res.status;
        this.onToast(
          res.handled > 0
            ? `Đã nhận ${res.handled} tin nhắn & phản hồi ${res.replies} tin!`
            : res.note || 'Chưa có tin nhắn mới.'
        );
      } catch (err) {
        this.onToast(`Lỗi kiểm tra Zalo: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        this.busy = false;
        this.render();
      }
    });
    statusCard.querySelector('#ws-zalo-save')?.addEventListener('click', async () => {
      const enabled = (statusCard.querySelector('#ws-zalo-enabled') as HTMLInputElement).checked;
      const pollingEnabled = (statusCard.querySelector('#ws-zalo-polling') as HTMLInputElement).checked;
      const autoReportEvents: Partial<Record<ZaloEventKind, boolean>> = {};
      statusCard.querySelectorAll<HTMLInputElement>('[data-zalo-ev]').forEach((cb) => {
        autoReportEvents[cb.dataset.zaloEv as ZaloEventKind] = cb.checked;
      });
      try {
        this.status = await webStudioApi.updateZaloConfig({ enabled, pollingEnabled, autoReportEvents });
        this.onToast('Đã lưu cài đặt Thư ký Zalo.');
        this.render();
      } catch (err) {
        this.onToast(`Lỗi lưu Zalo: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
    this.el.appendChild(statusCard);

    // 2. Recipients + Send Report Now
    const sendCard = document.createElement('div');
    sendCard.className = 'ws-card';
    sendCard.innerHTML = `
      <div class="ws-card__title">
        <span>Người nhận báo cáo (Chat ID) &amp; Gửi báo cáo ngay</span>
        <span class="ws-badge ws-badge--light">${cfg.chatIds.length} người nhận</span>
      </div>
      <div class="ws-small" style="margin-bottom:10px;padding:8px 12px;border-radius:12px;background:rgba(232,184,92,0.16);color:#713f12;">
        <strong>Cách kết nối siêu nhanh:</strong> Mở Zalo, nhắn chữ <code>báo cáo</code> vào bot <strong>${escapeHtml(botName)}</strong> 1 lần — hệ thống sẽ <strong>tự động lưu Chat ID</strong> của Sếp Thành và trả lời báo cáo ngay lập tức!
      </div>
      <div class="ws-row" style="margin-bottom:10px;">
        <input class="ws-input" style="flex:1;min-width:180px;" id="ws-zalo-add-id" value="${escapeHtml(this.draftChatId)}" placeholder="Hoặc nhập tay Chat ID...">
        <input class="ws-input" style="width:180px;" id="ws-zalo-add-name" value="${escapeHtml(this.draftChatName)}" placeholder="Tên gợi nhớ (VD: Sếp Thành)">
        <button type="button" class="ws-btn ws-btn--sm" id="ws-zalo-add-btn">Thêm Chat ID</button>
      </div>
      <div class="ws-stack" style="gap:6px;margin-bottom:12px;">
        ${
          cfg.chatIds.length === 0
            ? `<div class="ws-muted">Chưa có Chat ID nào. Hãy nhắn 1 tin cho bot trên Zalo hoặc nhập tay ở trên.</div>`
            : cfg.chatIds
                .map(
                  (c) => `
                <div class="ws-proj-item" style="cursor:default;padding:8px 12px;">
                  <div>
                    <strong style="font-size:12px;">${escapeHtml(c.displayName)}</strong>
                    <span class="ws-small" style="margin-left:6px;">ID: <code>${escapeHtml(c.id)}</code></span>
                  </div>
                  <button type="button" class="ws-btn ws-btn--danger ws-btn--sm" data-rm-cid="${escapeHtml(c.id)}">Gỡ</button>
                </div>
              `
                )
                .join('')
        }
      </div>
      <div class="ws-row">
        <select class="ws-select" style="flex:1;min-width:200px;" id="ws-zalo-proj">
          <option value="">Báo cáo tổng hợp toàn bộ dự án</option>
          ${this.projects
            .map(
              (p) =>
                `<option value="${p.id}" ${this.selectedProjectId === p.id ? 'selected' : ''}>Chi tiết: ${escapeHtml(p.title)} (${p.activeVersion})</option>`
            )
            .join('')}
        </select>
        <button type="button" class="ws-btn ws-btn--gold" id="ws-zalo-send-now" ${this.busy ? 'disabled' : ''}>
          📤 Gửi Báo cáo Tổng hợp lên Zalo ngay
        </button>
      </div>
    `;
    sendCard.querySelector('#ws-zalo-add-id')?.addEventListener('input', (e) => {
      this.draftChatId = (e.target as HTMLInputElement).value;
    });
    sendCard.querySelector('#ws-zalo-add-name')?.addEventListener('input', (e) => {
      this.draftChatName = (e.target as HTMLInputElement).value;
    });
    sendCard.querySelector('#ws-zalo-proj')?.addEventListener('change', (e) => {
      this.selectedProjectId = (e.target as HTMLSelectElement).value;
    });
    sendCard.querySelector('#ws-zalo-add-btn')?.addEventListener('click', async () => {
      const id = this.draftChatId.trim();
      if (!id) {
        this.onToast('Nhập Chat ID trước khi thêm.');
        return;
      }
      try {
        this.status = await webStudioApi.updateZaloConfig({
          addChatId: { id, displayName: this.draftChatName.trim() || 'Sếp Thành' },
        });
        this.draftChatId = '';
        this.draftChatName = '';
        this.onToast('Đã thêm Chat ID người nhận báo cáo.');
        this.render();
      } catch (err) {
        this.onToast(`Lỗi thêm Chat ID: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
    sendCard.querySelectorAll<HTMLButtonElement>('[data-rm-cid]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          this.status = await webStudioApi.updateZaloConfig({ removeChatId: btn.dataset.rmCid! });
          this.onToast('Đã gỡ Chat ID.');
          this.render();
        } catch (err) {
          this.onToast(`Lỗi gỡ Chat ID: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    });
    sendCard.querySelector('#ws-zalo-send-now')?.addEventListener('click', async () => {
      this.busy = true;
      this.render();
      try {
        const res = await webStudioApi.sendZaloReport({
          projectId: this.selectedProjectId || undefined,
        });
        this.onToast(res.message);
        await this.load(false);
      } catch (err) {
        this.onToast(`Lỗi gửi báo cáo Zalo: ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        this.busy = false;
        this.render();
      }
    });
    this.el.appendChild(sendCard);

    // 3. Report Preview & Sent History
    const grid = document.createElement('div');
    grid.className = 'ws-grid-2';

    const previewCard = document.createElement('div');
    previewCard.className = 'ws-card';
    previewCard.innerHTML = `
      <div class="ws-card__title"><span>Xem trước Báo cáo Thư ký</span></div>
      <pre class="ws-code-box" style="max-height:300px;">${escapeHtml(st.reportPreview)}</pre>
    `;

    const historyCard = document.createElement('div');
    historyCard.className = 'ws-card';
    historyCard.innerHTML = `
      <div class="ws-card__title"><span>Lịch sử gửi tin (${cfg.sentHistory.length})</span></div>
      <div class="ws-stack" style="gap:6px;max-height:300px;overflow-y:auto;">
        ${
          cfg.sentHistory.length === 0
            ? `<div class="ws-muted">Chưa có tin nhắn nào được gửi.</div>`
            : cfg.sentHistory
                .map(
                  (h) => `
                <div style="padding:8px 10px;border-radius:12px;background:rgba(15,35,61,0.035);font-size:11px;">
                  <div class="ws-row">
                    <span class="ws-badge ${h.ok ? 'ws-badge--ok' : 'ws-badge--err'}">${h.ok ? 'ĐÃ GỬI' : 'LỖI'}</span>
                    <strong>${escapeHtml(h.kind)}</strong>
                    <span class="ws-spacer"></span>
                    <span class="ws-small">${new Date(h.timestamp).toLocaleTimeString('vi-VN')}</span>
                  </div>
                  <div class="ws-small" style="margin-top:3px;">${escapeHtml(h.error ? h.error : h.preview)}</div>
                </div>
              `
                )
                .join('')
        }
      </div>
    `;

    grid.append(previewCard, historyCard);
    this.el.appendChild(grid);
  }
}
