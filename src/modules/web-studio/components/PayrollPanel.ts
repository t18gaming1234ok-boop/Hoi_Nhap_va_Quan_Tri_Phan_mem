import { webStudioApi } from '../apiClient';
import { uiSoundEngine } from '../audio/uiSoundEngine';
import type { DepartmentId, PayrollState } from '../types';

const BONUS_OPTIONS = [
  { label: 'Không thưởng', vnd: 0 },
  { label: '+5 triệu', vnd: 5_000_000 },
  { label: '+10 triệu', vnd: 10_000_000 },
  { label: '+20 triệu', vnd: 20_000_000 },
];

function fmtVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}₫`;
}

export class PayrollPanel {
  public readonly el: HTMLDivElement;
  private state: PayrollState | null = null;
  private selectedBonusVnd = 0;
  private busy = false;
  private onToast: (msg: string) => void;
  private onWatch3D: () => void;
  private onCountChange: (unpaidCount: number) => void;

  constructor(opts: {
    onToast: (msg: string) => void;
    onWatch3D: () => void;
    onCountChange: (unpaidCount: number) => void;
  }) {
    this.onToast = opts.onToast;
    this.onWatch3D = opts.onWatch3D;
    this.onCountChange = opts.onCountChange;
    this.el = document.createElement('div');
    this.el.className = 'ws-pay-wrap';
  }

  public async load(): Promise<void> {
    try {
      const res = await webStudioApi.getPayroll();
      this.state = res.payroll;
      this.notifyUnpaid();
      this.render();
    } catch (err) {
      this.el.innerHTML = `<div class="ws-empty">Không tải được bảng lương: ${
        err instanceof Error ? err.message : String(err)
      }</div>`;
    }
  }

  public getUnpaidCount(): number {
    if (!this.state) return 7;
    return this.state.employees.filter((e) => !e.paidThisCycle).length;
  }

  private notifyUnpaid(): void {
    this.onCountChange(this.getUnpaidCount());
  }

  private async handlePay(opts: { department?: DepartmentId; payAll?: boolean }): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.render();
    try {
      const res = await webStudioApi.paySalary({
        department: opts.department,
        payAll: opts.payAll,
        bonusVnd: this.selectedBonusVnd,
      });
      this.state = res.payroll;
      this.notifyUnpaid();
      // Immediate local UI feedback (sound/burst/voice also trigger cleanly via WebSocket payroll_paid)
      this.onToast(
        opts.payAll
          ? `💸 Đã phát lương toàn bộ: ${fmtVnd(res.entry.totalVnd)}`
          : `💸 Đã trả lương ${res.entry.employeeNames[0]}: ${fmtVnd(res.entry.totalVnd)}`
      );
    } catch (err) {
      uiSoundEngine.playError();
      this.onToast(`Lỗi trả lương: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      this.busy = false;
      this.render();
    }
  }

  private async handleTopUp(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const res = await webStudioApi.topUpPayroll(200_000_000);
      this.state = res.payroll;
      uiSoundEngine.playSuccess();
      this.onToast('Đã nạp thêm +200.000.000₫ vào quỹ công ty TT Group!');
      this.render();
    } catch (err) {
      uiSoundEngine.playError();
      this.onToast(`Lỗi nạp quỹ: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      this.busy = false;
    }
  }

  private async handleResetCycle(): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      const res = await webStudioApi.resetPayrollCycle();
      this.state = res.payroll;
      this.notifyUnpaid();
      uiSoundEngine.playSuccess();
      this.onToast(`Đã mở kỳ lương mới (${res.payroll.cycleLabel}) — cả 7 nhân viên sẵn sàng nhận lương!`);
      this.render();
    } catch (err) {
      uiSoundEngine.playError();
      this.onToast(`Lỗi mở kỳ mới: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      this.busy = false;
    }
  }

  private render(): void {
    const s = this.state;
    if (!s) {
      this.el.innerHTML = '<div class="ws-empty">Đang tải quỹ lương TT Group…</div>';
      return;
    }
    const unpaid = s.employees.filter((e) => !e.paidThisCycle);
    const estAll = (unpaid.length > 0 ? unpaid : s.employees).reduce(
      (sum, e) => sum + (e.paidThisCycle && unpaid.length === 0 ? 0 : e.baseSalaryVnd) + this.selectedBonusVnd,
      0
    );

    this.el.innerHTML = `
      <div class="ws-pay-hero">
        <div class="ws-pay-treasury">
          <div class="ws-pay-label">QUỸ LƯƠNG CÔNG TY · ${s.cycleLabel.toUpperCase()}</div>
          <div class="ws-pay-amount">${fmtVnd(s.treasuryVnd)}</div>
          <div class="ws-pay-sub">
            Đã chi lũy kế: <b>${fmtVnd(s.totalDisbursedVnd)}</b> · Chưa nhận kỳ này: <b>${unpaid.length}/7</b> nhân viên
          </div>
        </div>
        <div class="ws-pay-hero-actions">
          <button type="button" class="ws-btn ws-btn--sm" id="ws-pay-topup">+ Nạp 200tr</button>
          <button type="button" class="ws-btn ws-btn--sm" id="ws-pay-reset">Kỳ lương mới</button>
          <button type="button" class="ws-btn ws-btn--sm" id="ws-pay-watch3d">🎥 Xem 3D bắn tiền</button>
        </div>
      </div>

      <div class="ws-pay-toolbar">
        <div class="ws-pay-bonus">
          <span class="ws-pay-bonus-label">Mức thưởng nóng / người:</span>
          <div class="ws-pay-bonus-chips">
            ${BONUS_OPTIONS.map(
              (o) => `
              <button type="button" class="ws-pay-chip ${this.selectedBonusVnd === o.vnd ? 'is-active' : ''}" data-bonus="${o.vnd}">
                ${o.label}
              </button>
            `
            ).join('')}
          </div>
        </div>
        <button type="button" class="ws-btn ws-btn--gold ws-pay-all-btn" id="ws-pay-all" ${this.busy ? 'disabled' : ''}>
          💰 Phát lương cả 7 phòng (${fmtVnd(estAll)})
        </button>
      </div>

      <div class="ws-pay-grid">
        ${s.employees
          .map((e) => {
            const totalNow = e.baseSalaryVnd + this.selectedBonusVnd;
            return `
          <div class="ws-pay-card ${e.paidThisCycle ? 'is-paid' : ''}" style="--emp-accent:${e.accent}">
            <div class="ws-pay-card__top">
              <div class="ws-pay-avatar">${e.avatarEmoji}</div>
              <div class="ws-pay-info">
                <div class="ws-pay-name">${e.name}</div>
                <div class="ws-pay-role">${e.title}</div>
              </div>
              <span class="ws-pay-badge ${e.paidThisCycle ? 'is-paid' : ''}">
                ${e.paidThisCycle ? 'Đã nhận' : 'Chờ phát'}
              </span>
            </div>
            <div class="ws-pay-stats">
              <div><span>Lương cơ bản</span><b>${fmtVnd(e.baseSalaryVnd)}</b></div>
              <div><span>Đã nhận tổng</span><b>${fmtVnd(e.totalReceivedVnd)}</b></div>
            </div>
            <button type="button" class="ws-btn ${e.paidThisCycle ? 'ws-btn--sm' : 'ws-btn--gold ws-btn--sm'} ws-pay-btn" data-dept="${e.department}" ${this.busy ? 'disabled' : ''}>
              💸 ${e.paidThisCycle ? `Thưởng thêm (${fmtVnd(totalNow)})` : `Trả lương (${fmtVnd(totalNow)})`}
            </button>
          </div>
        `;
          })
          .join('')}
      </div>

      <div class="ws-pay-history">
        <div class="ws-pay-section-title">Lịch sử chi trả lương (${s.history.length})</div>
        ${
          s.history.length === 0
            ? '<div class="ws-pay-history-empty">Chưa có giao dịch trả lương nào. Hãy bấm Trả lương để kích hoạt bắn tiền 3D, âm thanh Ka-Ching và giọng đọc thông báo!</div>'
            : `<div class="ws-pay-history-list">
                ${s.history
                  .slice(0, 10)
                  .map(
                    (h) => `
                  <div class="ws-pay-history-row">
                    <div>
                      <b>${h.note}</b>
                      <span class="ws-pay-history-meta">${h.employeeNames.join(', ')} · ${new Date(h.timestamp).toLocaleTimeString('vi-VN')}</span>
                    </div>
                    <span class="ws-pay-history-amt">-${fmtVnd(h.totalVnd)}</span>
                  </div>
                `
                  )
                  .join('')}
              </div>`
        }
      </div>
    `;

    this.el.querySelector('#ws-pay-topup')?.addEventListener('click', () => void this.handleTopUp());
    this.el.querySelector('#ws-pay-reset')?.addEventListener('click', () => void this.handleResetCycle());
    this.el.querySelector('#ws-pay-watch3d')?.addEventListener('click', () => this.onWatch3D());
    this.el.querySelector('#ws-pay-all')?.addEventListener('click', () => void this.handlePay({ payAll: true }));
    this.el.querySelectorAll<HTMLButtonElement>('[data-bonus]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedBonusVnd = Number(btn.dataset.bonus ?? 0);
        this.render();
      });
    });
    this.el.querySelectorAll<HTMLButtonElement>('[data-dept]').forEach((btn) => {
      btn.addEventListener('click', () => {
        void this.handlePay({ department: btn.dataset.dept as DepartmentId });
      });
    });
  }
}
