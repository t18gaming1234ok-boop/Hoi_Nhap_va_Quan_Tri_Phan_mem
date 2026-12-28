import { webStudioApi } from '../apiClient';
import { LiveMiniTwin } from './LiveMiniTwin';
import { ModelSkillSettings } from './ModelSkillSettings';
import { ZaloSecretaryPanel } from './ZaloSecretaryPanel';
import { PayrollPanel } from './PayrollPanel';
import { uiSoundEngine } from '../audio/uiSoundEngine';
import {
  DEPARTMENT_META,
  DEPARTMENT_ORDER,
  GATE_BADGE_TEXT,
  GATE_TITLE_MAP,
  SHORT_TIER_LABELS,
  STATE_LABELS,
  STATUS_LABELS,
  type CompanyAssetEntry,
  type DepartmentId,
  type GateId,
  type ProjectArtifacts,
  type ProjectRecord,
  type RunMode,
  type Tier,
  type UploadedAssetMeta,
  type WsEvent,
} from '../types';

function makeBatchId(): string {
  return `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatBytes(b: number): string {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

function kindIcon(kind: UploadedAssetMeta['kind']): string {
  if (kind === 'video') return '🎬';
  if (kind === 'audio') return '🎵';
  if (kind === 'model3d') return '🧊';
  if (kind === 'font') return '🔤';
  if (kind === 'data') return '📄';
  return '🖼️';
}

export type ModalTab = 'command' | 'review' | 'versions' | 'trash' | 'payroll' | 'settings' | 'zalo';
type ReviewSubTab = 'preview' | 'prd' | 'design' | 'backend' | 'qa' | 'logs';

function normalizeBuildUrl(url: string | null | undefined): string {
  if (!url) return '';
  try {
    if (url.startsWith('http://127.0.0.1:4174')) {
      return url.replace('http://127.0.0.1:4174', '');
    }
    if (url.startsWith('http://localhost:4174')) {
      return url.replace('http://localhost:4174', '');
    }
  } catch {
    // ignore
  }
  return url;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatUsd(n: number): string {
  return n < 0.01 && n > 0 ? `$${n.toFixed(4)}` : `$${n.toFixed(3)}`;
}

export interface CeoCommandCenterOptions {
  wsConnected: boolean;
  onActiveGateChange: (gate: GateId | null) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
  onWatch3DMoney?: () => void;
}

export class CeoCommandCenter {
  public readonly el: HTMLElement;
  private bodyEl: HTMLElement;
  private tabsEl: HTMLElement;
  private wsDotEl: HTMLElement;
  private wsTextEl: HTMLElement;

  private activeTab: ModalTab = 'command';
  private reviewSubTab: ReviewSubTab = 'preview';
  private previewMode: 'desktop' | 'mobile' = 'desktop';
  private isOpen = false;
  private creatingProject = false;
  private busyProjectIds = new Set<string>();

  private projects: ProjectRecord[] = [];
  private companyAssets: CompanyAssetEntry[] = [];
  private selectedProjectId: string | null = null;
  private selectedArtifacts: ProjectArtifacts | null = null;
  private agentStates = new Map<DepartmentId, WsEvent>();

  // Draft form state preserved across re-renders
  private draftTitle = 'TT Cloud Platform';
  private draftPrompt =
    'Xây dựng website SaaS nền tảng đám mây AI cho doanh nghiệp Việt Nam, phong cách sang trọng sáng kính mờ vàng gold, bảng giá tháng/năm, danh mục dịch vụ có lọc và form tư vấn.';
  private draftTier: Tier = 'paid';
  private draftRunMode: RunMode = 'step_by_step';
  private draftBudgetUsd = 5.0;
  private uploadBatchId = makeBatchId();
  private stagedFiles: UploadedAssetMeta[] = [];
  private uploading = false;
  private revisionNotes = new Map<string, string>();
  private saveAssetsOnDelete = true;

  private miniTwin: LiveMiniTwin;
  private settingsPanel: ModelSkillSettings;
  private zaloPanel: ZaloSecretaryPanel;
  private payrollPanel: PayrollPanel;
  private unpaidCount = 7;
  private opts: CeoCommandCenterOptions;

  constructor(opts: CeoCommandCenterOptions) {
    this.opts = opts;
    this.el = document.createElement('div');
    this.el.className = 'ws-backdrop';
    this.el.style.display = 'none';
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.close();
    });

    const modal = document.createElement('div');
    modal.className = 'ws-modal';

    const header = document.createElement('div');
    header.className = 'ws-header';
    header.innerHTML = `
      <div class="ws-brand">
        <div class="ws-brand__badge">WS</div>
        <div>
          <div class="ws-brand__title">TT GROUP · AI Web Studio Command Center</div>
          <div class="ws-brand__sub">
            <span class="ws-dot ${opts.wsConnected ? 'ws-dot--online' : 'ws-dot--offline'}" id="ws-modal-dot"></span>
            <span id="ws-modal-ws-text">${opts.wsConnected ? 'WebSocket Live · 7 AI Agents' : 'Đang kết nối WebSocket...'}</span>
            <span>·</span>
            <span>Circuit Breaker QA tối đa <strong>2 vòng</strong></span>
          </div>
        </div>
      </div>
      <div class="ws-row">
        <button type="button" class="ws-btn ws-btn--sm" id="ws-refresh-btn">Làm mới</button>
        <button type="button" class="ws-btn ws-btn--navy ws-btn--sm" id="ws-close-btn">Đóng (Esc)</button>
      </div>
    `;
    this.wsDotEl = header.querySelector('#ws-modal-dot')!;
    this.wsTextEl = header.querySelector('#ws-modal-ws-text')!;
    header.querySelector('#ws-refresh-btn')?.addEventListener('click', () => this.refreshAll());
    header.querySelector('#ws-close-btn')?.addEventListener('click', () => this.close());

    this.tabsEl = document.createElement('div');
    this.tabsEl.className = 'ws-tabs';

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'ws-body';

    modal.append(header, this.tabsEl, this.bodyEl);
    this.el.appendChild(modal);

    this.miniTwin = new LiveMiniTwin({
      onOpenCeoGate: () => {
        this.activeTab = 'review';
        this.renderTabs();
        this.renderBody();
      },
      onSimulateDone: () => {
        this.opts.onToast('Đang phát mô phỏng luồng 7 phòng Web Studio + Penthouse GĐ Thành!');
      },
    });

    this.settingsPanel = new ModelSkillSettings(opts.onToast);
    this.zaloPanel = new ZaloSecretaryPanel(opts.onToast);
    this.payrollPanel = new PayrollPanel({
      onToast: opts.onToast,
      onWatch3D: () => {
        this.close();
        opts.onWatch3DMoney?.();
      },
      onCountChange: (count) => {
        this.unpaidCount = count;
        this.renderTabs();
      },
    });
    this.renderTabs();
  }

  public setWsConnected(connected: boolean): void {
    this.wsDotEl.className = `ws-dot ${connected ? 'ws-dot--online' : 'ws-dot--offline'}`;
    this.wsTextEl.textContent = connected ? 'WebSocket Live · 7 AI Agents' : 'Mất kết nối WS · đang thử lại...';
  }

  public pushWsEvent(ev: WsEvent): void {
    this.agentStates.set(ev.department, ev);
    this.miniTwin.pushEvent(ev);
    if (this.isOpen && this.activeTab === 'command') {
      this.renderPipelineStripOnly();
    }
  }

  public open(tab?: ModalTab, preferGateProject = false): void {
    if (tab) this.activeTab = tab;
    if (preferGateProject) {
      const pending = this.projects.find((p) => p.state !== 'TRASHED' && p.pendingGate);
      if (pending) this.selectedProjectId = pending.id;
    }
    this.isOpen = true;
    this.el.style.display = 'flex';
    uiSoundEngine.playModalOpen();
    this.renderTabs();
    void this.refreshAll();
  }

  public async handleRemoteProjectsChanged(): Promise<void> {
    if (!this.isOpen) {
      try {
        const pRes = await webStudioApi.listProjects(true);
        this.projects = pRes.projects;
        this.opts.onActiveGateChange(this.getActiveGate());
      } catch {
        // ignore transient network errors
      }
      return;
    }
    // Avoid interrupting active typing inside inputs while still syncing latest statuses
    const activeEl = document.activeElement;
    const isTyping =
      activeEl instanceof HTMLInputElement ||
      activeEl instanceof HTMLTextAreaElement;
    if (isTyping) {
      try {
        const pRes = await webStudioApi.listProjects(true);
        this.projects = pRes.projects;
        this.opts.onActiveGateChange(this.getActiveGate());
        this.renderTabs();
      } catch {
        // ignore
      }
      return;
    }
    await this.refreshAll();
  }

  public close(): void {
    if (this.isOpen) uiSoundEngine.playModalClose();
    this.isOpen = false;
    this.el.style.display = 'none';
    this.opts.onClose();
  }

  public isOpened(): boolean {
    return this.isOpen;
  }

  public getActiveGate(): GateId | null {
    const active = this.getActiveProject();
    if (active?.pendingGate) return active.pendingGate;
    const anyGate = this.projects.find((p) => p.state !== 'TRASHED' && p.pendingGate);
    return anyGate?.pendingGate ?? null;
  }

  private getActiveProject(): ProjectRecord | undefined {
    if (this.selectedProjectId) {
      const found = this.projects.find((p) => p.id === this.selectedProjectId && p.state !== 'TRASHED');
      if (found) return found;
    }
    return this.projects.find((p) => p.state !== 'TRASHED');
  }

  public async refreshAll(): Promise<void> {
    try {
      const [pRes, aRes] = await Promise.all([
        webStudioApi.listProjects(true),
        webStudioApi.listCompanyAssets(),
      ]);
      this.projects = pRes.projects;
      this.companyAssets = aRes.assets;

      const active = this.getActiveProject();
      this.selectedProjectId = active?.id ?? null;
      if (active) {
        const detail = await webStudioApi.getProject(active.id);
        this.selectedArtifacts = detail.artifacts;
      } else {
        this.selectedArtifacts = null;
      }

      this.opts.onActiveGateChange(this.getActiveGate());
      this.miniTwin.updateFromMap(this.agentStates, this.getActiveGate());

      if (this.isOpen) {
        this.zaloPanel.setProjects(this.projects);
        this.renderTabs();
        this.renderBody();
        if (this.activeTab === 'settings') {
          await this.settingsPanel.load();
        } else if (this.activeTab === 'zalo') {
          await this.zaloPanel.load(false);
        } else if (this.activeTab === 'payroll') {
          await this.payrollPanel.load();
        }
      }
    } catch (err) {
      this.opts.onToast(`Không kết nối được server :5173: ${err instanceof Error ? err.message : String(err)}`);
      if (this.isOpen) this.renderBody();
    }
  }

  private renderTabs(): void {
    const gate = this.getActiveGate();
    const trashedCount = this.projects.filter((p) => p.state === 'TRASHED').length;
    const tabs: Array<{ id: ModalTab; label: string; badge?: string }> = [
      { id: 'command', label: 'Giao việc & Twin' },
      { id: 'review', label: 'Nghiệm thu (3 Gates)', badge: gate ? GATE_BADGE_TEXT[gate] : undefined },
      { id: 'versions', label: 'Cây phiên bản' },
      { id: 'trash', label: 'Thùng rác & Asset', badge: trashedCount ? String(trashedCount) : undefined },
      { id: 'payroll', label: 'Trả lương', badge: this.unpaidCount > 0 ? String(this.unpaidCount) : undefined },
      { id: 'settings', label: 'Model & Skills' },
      { id: 'zalo', label: 'Thư ký Zalo' },
    ];
    this.tabsEl.innerHTML = tabs
      .map(
        (t) => `
      <button type="button" class="ws-tab ${this.activeTab === t.id ? 'ws-tab--active' : ''}" data-tab="${t.id}">
        <span>${t.label}</span>
        ${t.badge ? `<span class="ws-gate-chip" style="animation:none;padding:1px 6px;">${t.badge}</span>` : ''}
      </button>
    `
      )
      .join('');
    this.tabsEl.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab as ModalTab;
        this.renderTabs();
        this.renderBody();
        if (this.activeTab === 'settings') void this.settingsPanel.load();
        if (this.activeTab === 'zalo') {
          this.zaloPanel.setProjects(this.projects);
          void this.zaloPanel.load(false);
        }
        if (this.activeTab === 'payroll') {
          void this.payrollPanel.load();
        }
      });
    });
  }

  private renderBody(): void {
    this.bodyEl.innerHTML = '';
    if (this.activeTab === 'command') this.renderCommandTab();
    else if (this.activeTab === 'review') this.renderReviewTab();
    else if (this.activeTab === 'versions') this.renderVersionsTab();
    else if (this.activeTab === 'trash') this.renderTrashTab();
    else if (this.activeTab === 'payroll') {
      this.bodyEl.appendChild(this.payrollPanel.el);
      void this.payrollPanel.load();
    } else if (this.activeTab === 'zalo') {
      this.zaloPanel.setProjects(this.projects);
      this.bodyEl.appendChild(this.zaloPanel.el);
      void this.zaloPanel.load(false);
    } else {
      this.bodyEl.appendChild(this.settingsPanel.el);
      void this.settingsPanel.load();
    }
  }

  private renderPipelineStripHtml(): string {
    return DEPARTMENT_ORDER.map((d) => {
      const meta = DEPARTMENT_META[d];
      const ev = this.agentStates.get(d);
      const st = ev?.status ?? 'idle';
      return `
        <div class="ws-dept-chip ws-dept-chip--${st}">
          <div class="ws-dept-chip__name">#${meta.index} ${meta.shortLabel}</div>
          <div class="ws-row" style="gap:4px;">
            <span class="ws-badge ${meta.modelTier === 'strong' ? 'ws-badge--strong' : 'ws-badge--light'}" style="font-size:8.5px;padding:1px 5px;">${meta.modelTier === 'strong' ? 'Mạnh' : 'Nhẹ'}</span>
            <span style="font-size:9.5px;font-weight:700;color:#334155;">${STATUS_LABELS[st]}</span>
          </div>
          <div class="ws-dept-chip__task" title="${escapeHtml(ev?.currentTask ?? meta.roleSummary)}">${escapeHtml(ev?.currentTask ?? meta.roleSummary)}</div>
        </div>
      `;
    }).join('');
  }

  private renderPipelineStripOnly(): void {
    const strip = this.bodyEl.querySelector('#ws-pipeline-strip');
    if (strip) strip.innerHTML = this.renderPipelineStripHtml();
  }

  private renderCommandTab(): void {
    const active = this.getActiveProject();
    const liveProjects = this.projects.filter((p) => p.state !== 'TRASHED');

    // 1. 7-Department live strip
    const stripCard = document.createElement('div');
    stripCard.className = 'ws-card';
    stripCard.style.marginBottom = '14px';
    stripCard.innerHTML = `
      <div class="ws-card__title">
        <span>Trạng thái trực tiếp 7 AI Agent Web Studio (Đồng bộ tầng 12)</span>
        <span class="ws-badge ws-badge--gold">Nhạc trưởng: #7 Production</span>
      </div>
      <div class="ws-grid-7" id="ws-pipeline-strip">${this.renderPipelineStripHtml()}</div>
    `;
    this.bodyEl.appendChild(stripCard);

    // 2. Main 2-column grid
    const grid = document.createElement('div');
    grid.className = 'ws-grid-2';

    // Left: Create project form + Project list
    const left = document.createElement('div');
    left.className = 'ws-stack';

    const formCard = document.createElement('div');
    formCard.className = 'ws-card';
    formCard.innerHTML = `
      <div class="ws-card__title">
        <span>Giao việc dự án Web mới (CEO Thanh)</span>
        <span class="ws-badge ws-badge--ok">Free chạy thật $0</span>
      </div>
      <div class="ws-field">
        <label class="ws-label">Tên dự án Website</label>
        <input class="ws-input" id="ws-inp-title" value="${escapeHtml(this.draftTitle)}" placeholder="VD: TT Cloud Platform">
      </div>
      <div class="ws-field">
        <div class="ws-row" style="justify-content:space-between;margin-bottom:2px;">
          <label class="ws-label" style="margin:0;">Ý tưởng / Super-Prompt Sếp Thành</label>
          <span class="ws-small" id="ws-prompt-count">${this.draftPrompt.length.toLocaleString('en-US')} / 100.000 ký tự</span>
        </div>
        <textarea class="ws-textarea" id="ws-inp-prompt" style="min-height:110px;">${escapeHtml(this.draftPrompt)}</textarea>
      </div>
      <div class="ws-field">
        <div class="ws-row" style="justify-content:space-between;margin-bottom:2px;">
          <label class="ws-label" style="margin:0;">Tài nguyên đính kèm cho AI (${this.stagedFiles.length} tệp)</label>
          <span class="ws-small">Ảnh · Video · Âm thanh · 3D GLB · Font · JSON/CSV/MD/PDF</span>
        </div>
        <div class="ws-dropzone" id="ws-dropzone">
          <div class="ws-dropzone__title">${this.uploading ? 'Đang tải tệp lên server...' : '📎 Kéo thả tệp vào đây hoặc bấm để chọn nhiều tệp'}</div>
          <div class="ws-dropzone__sub">Tự động gắn vào <code>./assets/&lt;tên_file&gt;</code> · tối đa 60 MB/tệp · hỗ trợ .md/.txt nạp nhanh vào prompt</div>
          <input type="file" id="ws-file-input" multiple accept="image/*,video/*,audio/*,.glb,.gltf,.hdr,.woff2,.woff,.ttf,.otf,.json,.csv,.md,.txt,.pdf" style="display:none;">
        </div>
        ${
          this.stagedFiles.length > 0
            ? `<div class="ws-upload-grid">
                ${this.stagedFiles
                  .map(
                    (f) => `
                  <div class="ws-upload-chip">
                    ${
                      f.kind === 'image'
                        ? `<img class="ws-upload-thumb" src="${f.url}" alt="${escapeHtml(f.name)}" />`
                        : `<div class="ws-upload-thumb">${kindIcon(f.kind)}</div>`
                    }
                    <div style="min-width:0;flex:1;">
                      <div style="font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${escapeHtml(f.path)}">${escapeHtml(f.name)}</div>
                      <div style="font-size:9.5px;color:#64748b;">${formatBytes(f.bytes)} · <code>./${escapeHtml(f.path)}</code></div>
                    </div>
                    ${
                      f.textSnippet && (f.name.endsWith('.md') || f.name.endsWith('.txt'))
                        ? `<button type="button" class="ws-btn ws-btn--sm" data-use-prompt="${escapeHtml(f.name)}" style="padding:2px 6px;font-size:9.5px;">Nạp</button>`
                        : ''
                    }
                    <button type="button" data-rm-upload="${escapeHtml(f.name)}" style="border:none;background:rgba(239,68,68,0.12);color:#b91c1c;border-radius:6px;padding:2px 6px;font-size:11px;font-weight:700;cursor:pointer;">×</button>
                  </div>
                `
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>
      <div class="ws-field">
        <label class="ws-label">Gói Skill & Model mặc định</label>
        <div class="ws-tier-row">
          ${(['free', 'medium', 'high', 'paid'] as Tier[])
            .map(
              (t) => `<button type="button" class="ws-tier-btn ${this.draftTier === t ? 'ws-tier-btn--active' : ''}" data-tier="${t}">${SHORT_TIER_LABELS[t]}</button>`
            )
            .join('')}
        </div>
      </div>
      <div class="ws-row" style="margin-bottom:12px;">
        <label class="ws-small" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="radio" name="ws-mode" value="step_by_step" ${this.draftRunMode === 'step_by_step' ? 'checked' : ''}>
          <strong>Duyệt 3 cổng</strong> (Step-by-Step)
        </label>
        <label class="ws-small" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="radio" name="ws-mode" value="auto_pilot" ${this.draftRunMode === 'auto_pilot' ? 'checked' : ''}>
          <strong>Tự chạy</strong> (Auto-Pilot)
        </label>
        <span class="ws-spacer"></span>
        <label class="ws-small" style="display:flex;align-items:center;gap:5px;">
          Hạn mức ($)
          <input type="number" step="0.5" min="0" max="1000" class="ws-input" id="ws-inp-budget" style="width:76px;padding:5px 8px;" value="${this.draftBudgetUsd}">
        </label>
      </div>
      <button type="button" class="ws-btn ws-btn--gold" id="ws-create-btn" style="width:100%;" ${this.creatingProject ? 'disabled' : ''}>
        ${this.creatingProject ? 'Đang khởi chạy 7 AI Agents...' : '🚀 Giao việc cho 7 AI Agent Web Studio'}
      </button>
    `;
    formCard.querySelector('#ws-inp-title')?.addEventListener('input', (e) => {
      this.draftTitle = (e.target as HTMLInputElement).value;
    });
    formCard.querySelector('#ws-inp-prompt')?.addEventListener('input', (e) => {
      this.draftPrompt = (e.target as HTMLTextAreaElement).value;
      const cnt = formCard.querySelector('#ws-prompt-count');
      if (cnt) cnt.textContent = `${this.draftPrompt.length.toLocaleString('en-US')} / 100.000 ký tự`;
    });
    const dz = formCard.querySelector<HTMLElement>('#ws-dropzone');
    const fi = formCard.querySelector<HTMLInputElement>('#ws-file-input');
    const handleFiles = async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      this.uploading = true;
      this.renderBody();
      let okCount = 0;
      for (const file of Array.from(fileList)) {
        try {
          const res = await webStudioApi.uploadStagedFile(this.uploadBatchId, file);
          this.stagedFiles = res.files;
          okCount++;
        } catch (err) {
          this.opts.onToast(`Lỗi tải "${file.name}": ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      this.uploading = false;
      if (okCount > 0) this.opts.onToast(`Đã tải lên ${okCount} tệp đính kèm (sẵn sàng giao cho AI).`);
      this.renderBody();
    };
    dz?.addEventListener('click', () => fi?.click());
    fi?.addEventListener('change', () => void handleFiles(fi.files));
    dz?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dz.classList.add('ws-dropzone--over');
    });
    dz?.addEventListener('dragleave', () => dz.classList.remove('ws-dropzone--over'));
    dz?.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('ws-dropzone--over');
      void handleFiles(e.dataTransfer?.files ?? null);
    });
    formCard.querySelectorAll<HTMLButtonElement>('[data-rm-upload]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const res = await webStudioApi.deleteStagedFile(this.uploadBatchId, btn.dataset.rmUpload!);
          this.stagedFiles = res.files;
          this.renderBody();
        } catch (err) {
          this.opts.onToast(`Lỗi gỡ tệp: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    });
    formCard.querySelectorAll<HTMLButtonElement>('[data-use-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = this.stagedFiles.find((x) => x.name === btn.dataset.usePrompt);
        if (f?.textSnippet) {
          this.draftPrompt = f.textSnippet;
          this.opts.onToast(`Đã nạp nội dung "${f.name}" vào ô Super-Prompt.`);
          this.renderBody();
        }
      });
    });
    formCard.querySelector('#ws-inp-budget')?.addEventListener('change', (e) => {
      this.draftBudgetUsd = Number((e.target as HTMLInputElement).value || 0);
    });
    formCard.querySelectorAll<HTMLButtonElement>('[data-tier]').forEach((b) => {
      b.addEventListener('click', () => {
        this.draftTier = b.dataset.tier as Tier;
        this.renderBody();
      });
    });
    formCard.querySelectorAll<HTMLInputElement>('input[name="ws-mode"]').forEach((r) => {
      r.addEventListener('change', () => {
        this.draftRunMode = r.value as RunMode;
      });
    });
    formCard.querySelector('#ws-create-btn')?.addEventListener('click', () => this.handleCreateProject());
    left.appendChild(formCard);

    // Active Projects list
    const listCard = document.createElement('div');
    listCard.className = 'ws-card';
    listCard.innerHTML = `
      <div class="ws-card__title">
        <span>Dự án đang quản lý (${liveProjects.length})</span>
      </div>
      <div class="ws-stack" style="gap:8px;">
        ${
          liveProjects.length === 0
            ? `<div class="ws-muted">Chưa có dự án Web nào. Bấm nút vàng ở trên để giao việc đầu tiên!</div>`
            : liveProjects
                .map(
                  (p) => `
              <div class="ws-proj-item ${active?.id === p.id ? 'ws-proj-item--active' : ''}" data-select-proj="${p.id}">
                <div style="min-width:0;flex:1;">
                  <div style="font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(p.title)} <span class="ws-badge ws-badge--muted">${p.activeVersion}</span></div>
                  <div class="ws-small">${STATE_LABELS[p.state]} · QA ${p.qaLoopCount}/${p.maxQaLoops} · ${formatUsd(p.totalCostUsd)}</div>
                </div>
                <div class="ws-row" style="gap:5px;flex-wrap:nowrap;">
                  ${p.pendingGate ? `<span class="ws-gate-chip">${GATE_BADGE_TEXT[p.pendingGate]}</span>` : `<span class="ws-badge ws-badge--ok">${SHORT_TIER_LABELS[p.presetTier]}</span>`}
                  <button type="button" class="ws-btn ws-btn--sm" data-open-proj="${p.id}">Xem</button>
                  <button type="button" class="ws-btn ws-btn--danger ws-btn--sm" data-del-proj="${p.id}" title="Chuyển vào Thùng rác">Xóa</button>
                </div>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;
    listCard.querySelectorAll<HTMLElement>('[data-select-proj]').forEach((item) => {
      item.addEventListener('click', async () => {
        this.selectedProjectId = item.dataset.selectProj!;
        await this.refreshAll();
      });
    });
    listCard.querySelectorAll<HTMLButtonElement>('[data-open-proj]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        this.selectedProjectId = btn.dataset.openProj!;
        this.activeTab = 'review';
        this.renderTabs();
        await this.refreshAll();
      });
    });
    listCard.querySelectorAll<HTMLButtonElement>('[data-del-proj]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const target = liveProjects.find((p) => p.id === btn.dataset.delProj);
        if (!target) return;
        await this.handleSoftDelete(target, false);
      });
    });
    left.appendChild(listCard);

    // Right: Budget Guard & Cost Breakdown + Live Mini-Twin
    const right = document.createElement('div');
    right.className = 'ws-stack';

    const budgetCard = document.createElement('div');
    budgetCard.className = 'ws-card';
    if (active) {
      const pct = active.maxBudgetUsd > 0 ? Math.min(100, (active.totalCostUsd / active.maxBudgetUsd) * 100) : 0;
      const warn = pct >= 80;
      budgetCard.innerHTML = `
        <div class="ws-card__title">
          <span>Thanh theo dõi Chi phí & An toàn vòng lặp</span>
          <span class="ws-badge ${active.qaLoopCount >= active.maxQaLoops ? 'ws-badge--err' : 'ws-badge--ok'}">Circuit Breaker QA: ${active.qaLoopCount}/${active.maxQaLoops} vòng</span>
        </div>
        <div class="ws-row" style="margin-bottom:6px;">
          <strong style="font-size:16px;">${formatUsd(active.totalCostUsd)}</strong>
          <span class="ws-small">/ hạn mức ${formatUsd(active.maxBudgetUsd)} · ${active.totalTokens.toLocaleString('en-US')} tokens</span>
          <span class="ws-spacer"></span>
          <span class="ws-badge ws-badge--gold">${active.activeVersion}</span>
        </div>
        <div class="ws-bar" style="margin-bottom:12px;">
          <div class="ws-bar__fill ${warn ? 'ws-bar__fill--warn' : ''}" style="width:${Math.max(pct, active.totalCostUsd === 0 ? 4 : pct)}%"></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;">
          ${DEPARTMENT_ORDER.map((d) => {
            const c = active.departmentCosts[d];
            const meta = DEPARTMENT_META[d];
            return `
              <div style="display:flex;align-items:center;justify-content:space-between;padding:5px 8px;border-radius:10px;background:rgba(15,35,61,0.035);font-size:11px;">
                <span><strong>${meta.shortLabel}</strong> <span class="ws-small">(${c.calls})</span></span>
                <span>${formatUsd(c.costUsd)}</span>
              </div>
            `;
          }).join('')}
        </div>
        ${
          active.pendingGate
            ? `<button type="button" class="ws-btn ws-btn--navy" style="width:100%;margin-top:12px;" id="ws-jump-review">Mở ${GATE_TITLE_MAP[active.pendingGate]} →</button>`
            : ''
        }
      `;
      budgetCard.querySelector('#ws-jump-review')?.addEventListener('click', () => {
        this.activeTab = 'review';
        this.renderTabs();
        this.renderBody();
      });
    } else {
      budgetCard.innerHTML = `
        <div class="ws-card__title">
          <span>Thanh theo dõi Chi phí & An toàn</span>
          <span class="ws-badge ws-badge--ok">QA tối đa 2 vòng</span>
        </div>
        <div class="ws-muted">Tạo dự án Web đầu tiên để theo dõi token, chi phí từng phòng ban và cổng duyệt thời gian thực.</div>
      `;
    }
    right.appendChild(budgetCard);

    const twinCard = document.createElement('div');
    twinCard.className = 'ws-card';
    twinCard.style.padding = '12px 12px 6px';
    twinCard.innerHTML = `<div class="ws-card__title" style="padding:0 4px;"><span>Live 2.5D Digital Twin (WebSocket)</span><span class="ws-badge ws-badge--light">Tầng 12 ↔ GĐ Thành</span></div>`;
    twinCard.appendChild(this.miniTwin.el);
    right.appendChild(twinCard);

    grid.append(left, right);
    this.bodyEl.appendChild(grid);
  }

  private renderProductSwitcherBar(active: ProjectRecord): HTMLElement {
    const liveProjects = this.projects.filter((p) => p.state !== 'TRASHED');
    const bar = document.createElement('div');
    bar.className = 'ws-card ws-product-switcher';
    bar.style.marginBottom = '12px';
    bar.style.padding = '10px 14px';
    bar.innerHTML = `
      <div class="ws-row" style="gap:8px;align-items:center;">
        <span class="ws-label" style="margin:0;white-space:nowrap;">Sản phẩm Web (${liveProjects.length}):</span>
        <div class="ws-switcher-list">
          ${liveProjects
            .map(
              (p) => `
            <button type="button" class="ws-switcher-pill ${p.id === active.id ? 'ws-switcher-pill--active' : ''}" data-switch-proj="${p.id}">
              <span>${escapeHtml(p.title)}</span>
              <span class="ws-badge ws-badge--muted" style="font-size:9px;padding:1px 5px;">${p.activeVersion}</span>
              ${this.busyProjectIds.has(p.id) ? `<span class="ws-badge ws-badge--warn" style="font-size:9px;padding:1px 5px;">⏳ Đang chạy</span>` : ''}
              ${!this.busyProjectIds.has(p.id) && p.pendingGate ? `<span class="ws-gate-chip" style="animation:none;font-size:9px;padding:1px 5px;">${GATE_BADGE_TEXT[p.pendingGate]}</span>` : ''}
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `;
    bar.querySelectorAll<HTMLButtonElement>('[data-switch-proj]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextId = btn.dataset.switchProj!;
        if (nextId === this.selectedProjectId) return;
        this.selectedProjectId = nextId;
        await this.refreshAll();
      });
    });
    return bar;
  }

  private renderReviewTab(): void {
    const project = this.getActiveProject();
    if (!project) {
      this.bodyEl.innerHTML = `<div class="ws-card"><p class="ws-muted">Chưa có dự án nào để nghiệm thu. Sang tab <strong>Giao việc & Twin</strong> để tạo dự án đầu tiên.</p></div>`;
      return;
    }
    this.bodyEl.appendChild(this.renderProductSwitcherBar(project));
    const verNode = project.versions.find((v) => v.version === project.activeVersion) ?? project.versions[project.versions.length - 1];
    const previewUrl = normalizeBuildUrl(verNode?.previewUrl || verNode?.prototypeUrl);
    const art = this.selectedArtifacts;
    const qa = art?.qaReport;
    const isProjBusy = this.busyProjectIds.has(project.id);
    const projRevisionNote = this.revisionNotes.get(project.id) ?? '';

    // Gate Action Banner
    const banner = document.createElement('div');
    banner.className = 'ws-card';
    banner.style.marginBottom = '14px';
    banner.style.background = project.pendingGate
      ? 'linear-gradient(135deg, rgba(255, 250, 232, 0.96), rgba(255, 243, 206, 0.9))'
      : 'rgba(255,255,255,0.82)';
    banner.innerHTML = `
      <div class="ws-row">
        <div>
          <div style="font-size:14px;font-weight:800;">
            ${escapeHtml(project.title)} · <span class="ws-badge ws-badge--gold">${project.activeVersion}</span>
            <span class="ws-badge ${isProjBusy ? 'ws-badge--warn' : project.pendingGate ? 'ws-badge--warn' : 'ws-badge--ok'}">${isProjBusy ? '⏳ Đang xử lý...' : project.pendingGate ? GATE_TITLE_MAP[project.pendingGate] : STATE_LABELS[project.state]}</span>
          </div>
          <div class="ws-small" style="margin-top:3px;">
            Chi phí: <strong>${formatUsd(project.totalCostUsd)}</strong> / ${formatUsd(project.maxBudgetUsd)} ·
            QA Loop: <strong>${project.qaLoopCount}/${project.maxQaLoops}</strong> ·
            ${qa ? `Playwright: ${qa.passed ? 'PASS' : 'BUG'} (${qa.loadTimeMs}ms, ${qa.consoleErrors.length} lỗi console)` : 'Chưa chạy QA'}
          </div>
        </div>
        <span class="ws-spacer"></span>
        ${
          project.pendingGate === 'GATE_1'
            ? `<button class="ws-btn ws-btn--gold" id="ws-g-approve" ${isProjBusy ? 'disabled' : ''}>${isProjBusy ? 'Đang xử lý...' : 'Duyệt PRD → Sang Thiết kế'}</button>`
            : ''
        }
        ${
          project.pendingGate === 'GATE_2'
            ? `<button class="ws-btn ws-btn--gold" id="ws-g-approve" ${isProjBusy ? 'disabled' : ''}>${isProjBusy ? 'Đang xử lý...' : 'Duyệt Prototype → Build Full & QA'}</button>`
            : ''
        }
        ${
          project.pendingGate === 'GATE_3'
            ? `<button class="ws-btn ws-btn--gold" id="ws-g-approve" ${isProjBusy ? 'disabled' : ''}>${isProjBusy ? 'Đang xử lý...' : 'Duyệt phát hành'}</button>`
            : ''
        }
        ${
          project.pendingGate === 'PAUSED_BUDGET'
            ? `<button class="ws-btn ws-btn--gold" id="ws-g-raise" ${isProjBusy ? 'disabled' : ''}>Tăng hạn mức +$5</button>
               <button class="ws-btn" id="ws-g-free" ${isProjBusy ? 'disabled' : ''}>Chạy tiếp Free ($0)</button>`
            : ''
        }
        ${
          project.pendingGate === 'BLOCKED_QA'
            ? `<button class="ws-btn ws-btn--gold" id="ws-g-approve" ${isProjBusy ? 'disabled' : ''}>${isProjBusy ? 'Đang xử lý...' : 'Chấp nhận tạm thời'}</button>`
            : ''
        }
        ${
          verNode?.previewUrl
            ? `<a class="ws-btn ws-btn--navy" href="${webStudioApi.exportZipUrl(project.id, project.activeVersion)}" target="_blank" rel="noopener">Xuất ZIP Build</a>`
            : ''
        }
        <button type="button" class="ws-btn ws-btn--danger ws-btn--sm" id="ws-top-del-btn" ${isProjBusy ? 'disabled' : ''}>Xóa sản phẩm</button>
      </div>
    `;
    banner.querySelector('#ws-g-approve')?.addEventListener('click', () => {
      if (!project.pendingGate) return;
      void this.handleGate(project, project.pendingGate, 'approve');
    });
    banner.querySelector('#ws-g-raise')?.addEventListener('click', () => {
      void this.handleGate(project, 'PAUSED_BUDGET', 'raise_budget', project.maxBudgetUsd + 5);
    });
    banner.querySelector('#ws-g-free')?.addEventListener('click', () => {
      void this.handleGate(project, 'PAUSED_BUDGET', 'continue_free');
    });
    banner.querySelector('#ws-top-del-btn')?.addEventListener('click', () => {
      void this.handleSoftDelete(project, true);
    });
    this.bodyEl.appendChild(banner);

    // Sub-tabs + Desktop/Mobile toggle
    const subBar = document.createElement('div');
    subBar.className = 'ws-row';
    subBar.style.marginBottom = '10px';
    const subTabs: Array<{ id: ReviewSubTab; label: string }> = [
      { id: 'preview', label: 'Preview Website' },
      { id: 'prd', label: 'PRD & Sitemap' },
      { id: 'design', label: 'Design & Assets' },
      { id: 'backend', label: 'Backend & DevOps' },
      { id: 'qa', label: 'QA Report (Desktop/Mobile)' },
      { id: 'logs', label: `Nhật ký AI (${project.logs.length})` },
    ];
    subBar.innerHTML = `
      ${subTabs.map((s) => `<button type="button" class="ws-btn ws-btn--sm ${this.reviewSubTab === s.id ? 'ws-btn--navy' : ''}" data-sub="${s.id}">${s.label}</button>`).join('')}
      <span class="ws-spacer"></span>
      ${
        this.reviewSubTab === 'preview'
          ? `
        <button type="button" class="ws-btn ws-btn--sm ${this.previewMode === 'desktop' ? 'ws-btn--gold' : ''}" data-vp="desktop">Desktop 100%</button>
        <button type="button" class="ws-btn ws-btn--sm ${this.previewMode === 'mobile' ? 'ws-btn--gold' : ''}" data-vp="mobile">Mobile 390px</button>
        ${previewUrl ? `<a class="ws-btn ws-btn--sm" href="${previewUrl}" target="_blank" rel="noopener">Mở tab mới ↗</a>` : ''}
      `
          : ''
      }
    `;
    subBar.querySelectorAll<HTMLButtonElement>('[data-sub]').forEach((b) => {
      b.addEventListener('click', () => {
        this.reviewSubTab = b.dataset.sub as ReviewSubTab;
        this.renderBody();
      });
    });
    subBar.querySelectorAll<HTMLButtonElement>('[data-vp]').forEach((b) => {
      b.addEventListener('click', () => {
        this.previewMode = b.dataset.vp as 'desktop' | 'mobile';
        this.renderBody();
      });
    });
    this.bodyEl.appendChild(subBar);

    // Sub-tab Content
    const content = document.createElement('div');
    content.className = 'ws-card';
    content.style.marginBottom = '14px';
    if (this.reviewSubTab === 'preview') {
      if (previewUrl) {
        content.innerHTML = `
          <div class="ws-preview-stage">
            <iframe class="ws-preview-frame ${this.previewMode === 'mobile' ? 'ws-preview-frame--mobile' : ''}"
                    src="${previewUrl}?p=${encodeURIComponent(project.id)}&v=${encodeURIComponent(project.activeVersion)}&t=${Date.now()}"
                    sandbox="allow-scripts allow-same-origin allow-forms"></iframe>
          </div>
        `;
      } else {
        content.innerHTML = `<div class="ws-muted" style="padding:20px;text-align:center;">Đang ở <strong>${STATE_LABELS[project.state]}</strong>. Duyệt Gate 1 để xem Prototype &amp; Gate 2 để xem Website hoàn chỉnh.</div>`;
      }
    } else if (this.reviewSubTab === 'prd') {
      content.innerHTML = `<pre class="ws-code-box">${escapeHtml(JSON.stringify(art?.prd ?? { message: 'Chưa có prd.json' }, null, 2))}</pre>`;
    } else if (this.reviewSubTab === 'design') {
      const ds = art?.designSystem;
      const entries = Object.values(art?.manifest?.entries ?? {});
      const uploaded = project.uploadedFiles ?? [];
      content.innerHTML = `
        <div class="ws-stack">
          <div class="ws-row" style="justify-content:space-between;">
            <span class="ws-label" style="margin:0;">Tài nguyên Media của dự án (${uploaded.length} tệp tải lên)</span>
            <label class="ws-btn ws-btn--gold ws-btn--sm" style="cursor:pointer;">
              + Tải thêm file (Ảnh/Video/Âm thanh/3D)
              <input type="file" id="ws-proj-upload-input" multiple accept="image/*,video/*,audio/*,.glb,.gltf,.hdr,.woff2,.woff,.ttf,.otf,.json,.csv,.md,.txt,.pdf" style="display:none;">
            </label>
          </div>
          ${
            uploaded.length > 0
              ? `<div class="ws-upload-grid">
                  ${uploaded
                    .map(
                      (u) => `
                    <div class="ws-upload-chip">
                      ${u.kind === 'image' ? `<img class="ws-upload-thumb" src="${u.url}" alt="${escapeHtml(u.name)}" />` : `<div class="ws-upload-thumb">${kindIcon(u.kind)}</div>`}
                      <div style="min-width:0;flex:1;">
                        <div style="font-size:11px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(u.name)}</div>
                        <div style="font-size:9.5px;color:#64748b;">${formatBytes(u.bytes)} · <code>./${escapeHtml(u.path)}</code></div>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>`
              : `<div class="ws-small">Chưa có tệp tải lên riêng. Bấm nút vàng bên phải để bổ sung ảnh <code>.webp/.png</code>, video <code>.mp4</code>, âm thanh <code>.mp3</code> hoặc file 3D <code>.glb</code>.</div>`
          }
          ${
            ds
              ? `<div class="ws-row">
                  <span class="ws-badge ws-badge--gold">Mood: ${escapeHtml(ds.mood)}</span>
                  ${Object.entries(ds.colors)
                    .map(
                      ([k, hex]) =>
                        `<span class="ws-badge" style="background:${hex};color:${k === 'bg' || k === 'surface' || k === 'surfaceAlt' || k === 'border' ? '#0f172a' : '#fff'};border:1px solid rgba(0,0,0,0.12);">${k}: ${hex}</span>`
                    )
                    .join('')}
                </div>`
              : '<div class="ws-muted">Chưa có Design System.</div>'
          }
          <pre class="ws-code-box">${escapeHtml(JSON.stringify(entries, null, 2))}</pre>
        </div>
      `;
      const pfi = content.querySelector<HTMLInputElement>('#ws-proj-upload-input');
      pfi?.addEventListener('change', async () => {
        if (!pfi.files || pfi.files.length === 0) return;
        let cnt = 0;
        for (const file of Array.from(pfi.files)) {
          try {
            await webStudioApi.uploadProjectFile(project.id, file);
            cnt++;
          } catch (err) {
            this.opts.onToast(`Lỗi tải "${file.name}": ${err instanceof Error ? err.message : String(err)}`);
          }
        }
        if (cnt > 0) {
          this.opts.onToast(`Đã thêm ${cnt} tệp media vào "${project.title}" (mirrored vào dist/assets/).`);
          await this.refreshAll();
        }
      });
    } else if (this.reviewSubTab === 'backend') {
      content.innerHTML = `
        <div class="ws-grid-2">
          <div>
            <div class="ws-label" style="margin-bottom:6px;">schema.sql (PostgreSQL)</div>
            <pre class="ws-code-box">${escapeHtml(art?.schemaSql ?? '-- Chưa sinh schema.sql')}</pre>
          </div>
          <div>
            <div class="ws-label" style="margin-bottom:6px;">api_spec.json / security_audit.json / seo_meta.json</div>
            <pre class="ws-code-box">${escapeHtml(JSON.stringify({ apiSpec: art?.apiSpec, securityAudit: art?.securityAudit, seoMeta: art?.seoMeta }, null, 2))}</pre>
          </div>
        </div>
      `;
    } else if (this.reviewSubTab === 'logs') {
      const logsHtml = project.logs
        .slice()
        .reverse()
        .map((l) => {
          const m = DEPARTMENT_META[l.department];
          return `
            <div style="display:flex;gap:10px;padding:8px 10px;border-radius:10px;background:rgba(15,35,61,0.035);font-size:12px;align-items:flex-start;">
              <span class="ws-badge ws-badge--light" style="flex-shrink:0;">#${m?.index ?? '?'} ${m?.shortLabel ?? l.department}</span>
              <span style="flex:1;word-break:break-word;">${escapeHtml(l.message)}</span>
              <span class="ws-small" style="flex-shrink:0;">${new Date(l.timestamp).toLocaleTimeString('vi-VN')}</span>
            </div>
          `;
        })
        .join('');
      content.innerHTML = `<div class="ws-stack" style="gap:6px;max-height:420px;overflow-y:auto;">${logsHtml || '<div class="ws-muted">Chưa có nhật ký AI.</div>'}</div>`;
    } else {
      if (!qa) {
        content.innerHTML = `<div class="ws-muted">Chưa có báo cáo Playwright QA.</div>`;
      } else {
        const shots = (qa.screenshots ?? []).map((s) =>
          s.startsWith('http') || s.startsWith('/') ? normalizeBuildUrl(s) : `/web-studio-builds/${project.id}/${project.activeVersion}/${s}`
        );
        content.innerHTML = `
          <div class="ws-stack">
            <div class="ws-row">
              <span class="ws-badge ${qa.passed ? 'ws-badge--ok' : 'ws-badge--err'}">${qa.passed ? 'PASS' : 'FAILED'}</span>
              <span class="ws-badge ws-badge--muted">Engine: ${escapeHtml(qa.browserEngine)}</span>
              <span class="ws-badge ws-badge--muted">Load: ${qa.loadTimeMs}ms</span>
              <span class="ws-badge ${qa.desktopOverflow ? 'ws-badge--err' : 'ws-badge--ok'}">Desktop Overflow: ${qa.desktopOverflow ? 'Có' : 'Không'}</span>
              <span class="ws-badge ${qa.mobileOverflow ? 'ws-badge--err' : 'ws-badge--ok'}">Mobile Overflow: ${qa.mobileOverflow ? 'Có' : 'Không'}</span>
              <span class="ws-badge ws-badge--muted">Console errors: ${qa.consoleErrors.length}</span>
            </div>
            <div class="ws-small">Tương tác đã kiểm thử: ${escapeHtml(qa.interactiveTested.join(' · ') || '—')}</div>
            <div class="ws-grid-2">
              ${shots
                .map(
                  (src, idx) => `
                <div>
                  <div class="ws-label" style="margin-bottom:5px;">Screenshot #${idx + 1} (${idx === 0 ? 'Desktop 1280×800' : 'Mobile 390×844'})</div>
                  <img src="${src}?t=${Date.now()}" alt="QA screenshot ${idx + 1}" style="width:100%;max-height:360px;object-fit:contain;border-radius:12px;border:1px solid rgba(15,35,61,0.12);background:#fff;" />
                </div>
              `
                )
                .join('')}
            </div>
            ${
              qa.consoleErrors.length > 0 || qa.bugs.length > 0
                ? `<pre class="ws-code-box">${escapeHtml(JSON.stringify({ consoleErrors: qa.consoleErrors, pageErrors: qa.pageErrors, bugs: qa.bugs }, null, 2))}</pre>`
                : ''
            }
          </div>
        `;
      }
    }
    this.bodyEl.appendChild(content);

    // Surgical Revision & Soft Delete Bar
    const revCard = document.createElement('div');
    revCard.className = 'ws-card';
    revCard.innerHTML = `
      <div class="ws-card__title">
        <span>Chỉnh sửa đúng chỗ (Surgical Revision) &amp; Xóa mềm</span>
        <span class="ws-badge ws-badge--light">Chỉ gọi đúng phòng ban bị ảnh hưởng</span>
      </div>
      <div class="ws-row" style="align-items:stretch;">
        <input class="ws-input" style="flex:1;min-width:260px;" id="ws-rev-input" value="${escapeHtml(projRevisionNote)}"
               placeholder="Góp ý riêng cho ${escapeHtml(project.title)} (không ảnh hưởng sản phẩm khác)...">
        <button type="button" class="ws-btn ws-btn--navy" id="ws-rev-btn" ${isProjBusy ? 'disabled' : ''}>${isProjBusy ? 'Đang sửa...' : 'Surgical Revision →'}</button>
      </div>
      <div class="ws-row" style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(15,35,61,0.08);">
        <label class="ws-small" style="display:flex;align-items:center;gap:6px;cursor:pointer;">
          <input type="checkbox" id="ws-save-assets-cb" ${this.saveAssetsOnDelete ? 'checked' : ''}>
          Lưu lại Asset vào Thư viện công ty trước khi chuyển vào Thùng rác
        </label>
        <span class="ws-spacer"></span>
        <button type="button" class="ws-btn ws-btn--danger ws-btn--sm" id="ws-soft-del-btn" ${isProjBusy ? 'disabled' : ''}>Xóa mềm (Chuyển vào Thùng rác)</button>
      </div>
    `;
    revCard.querySelector('#ws-rev-input')?.addEventListener('input', (e) => {
      this.revisionNotes.set(project.id, (e.target as HTMLInputElement).value);
    });
    revCard.querySelector('#ws-save-assets-cb')?.addEventListener('change', (e) => {
      this.saveAssetsOnDelete = (e.target as HTMLInputElement).checked;
    });
    revCard.querySelector('#ws-rev-btn')?.addEventListener('click', () => this.handleRevise(project));
    revCard.querySelector('#ws-soft-del-btn')?.addEventListener('click', () => this.handleSoftDelete(project));
    this.bodyEl.appendChild(revCard);
  }

  private renderVersionsTab(): void {
    const project = this.getActiveProject();
    if (!project) {
      this.bodyEl.innerHTML = `<div class="ws-card"><p class="ws-muted">Chưa có dự án nào.</p></div>`;
      return;
    }
    this.bodyEl.appendChild(this.renderProductSwitcherBar(project));
    const card = document.createElement('div');
    card.className = 'ws-card';
    card.innerHTML = `
      <div class="ws-card__title">
        <span>Cây phiên bản — ${escapeHtml(project.title)}</span>
        <span class="ws-badge ws-badge--gold">Active: ${project.activeVersion}</span>
      </div>
      <div class="ws-stack">
        ${[...project.versions]
          .reverse()
          .map(
            (v) => `
          <div style="border:1px solid ${v.version === project.activeVersion ? '#d9a036' : 'rgba(15,35,61,0.1)'};border-radius:16px;padding:12px 14px;background:${v.version === project.activeVersion ? 'rgba(255,251,235,0.9)' : 'rgba(255,255,255,0.82)'};">
            <div class="ws-row">
              <strong>${v.version}</strong>
              ${v.parentVersion ? `<span class="ws-small">← ${v.parentVersion}</span>` : ''}
              <span class="ws-badge ${v.qaPassed ? 'ws-badge--ok' : v.qaPassed === false ? 'ws-badge--err' : 'ws-badge--muted'}">${v.qaPassed ? 'QA PASS' : v.qaPassed === false ? 'QA BUG' : 'Chưa QA'}</span>
              ${v.loadTimeMs ? `<span class="ws-small">${v.loadTimeMs}ms · ${v.consoleErrors} lỗi</span>` : ''}
              <span class="ws-spacer"></span>
              ${
                v.version === project.activeVersion
                  ? `<span class="ws-badge ws-badge--gold">Đang dùng</span>`
                  : `<button type="button" class="ws-btn ws-btn--navy ws-btn--sm" data-rollback="${v.version}">Rollback về ${v.version}</button>`
              }
            </div>
            <div style="font-size:12px;margin-top:5px;">${escapeHtml(v.summary)}</div>
            ${
              v.revisionPrompt
                ? `<div class="ws-small" style="margin-top:3px;">Yêu cầu sửa: “${escapeHtml(v.revisionPrompt)}”</div>`
                : ''
            }
            <div class="ws-row" style="margin-top:6px;">
              <span class="ws-small">Phòng đã chạy:</span>
              ${v.touchedDepartments.map((d) => `<span class="ws-badge ws-badge--light">${DEPARTMENT_META[d]?.shortLabel ?? d}</span>`).join('')}
            </div>
            ${
              v.preservedFiles.length > 0
                ? `<div class="ws-small" style="margin-top:4px;color:#047857;">Đã bảo toàn không chạy lại (${v.preservedFiles.length} file): ${escapeHtml(v.preservedFiles.slice(0, 6).join(', '))}${v.preservedFiles.length > 6 ? '...' : ''}</div>`
                : ''
            }
          </div>
        `
          )
          .join('')}
      </div>
    `;
    card.querySelectorAll<HTMLButtonElement>('[data-rollback]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const ver = btn.dataset.rollback!;
        try {
          await webStudioApi.rollbackProject(project.id, ver);
          this.opts.onToast(`Đã rollback "${project.title}" về ${ver}.`);
          await this.refreshAll();
        } catch (err) {
          this.opts.onToast(`Lỗi rollback: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    });
    this.bodyEl.appendChild(card);
  }

  private renderTrashTab(): void {
    const trashed = this.projects.filter((p) => p.state === 'TRASHED');
    const grid = document.createElement('div');
    grid.className = 'ws-grid-2';

    const trashCard = document.createElement('div');
    trashCard.className = 'ws-card';
    trashCard.innerHTML = `
      <div class="ws-card__title">
        <span>Thùng rác dự án (Xóa mềm)</span>
        <span class="ws-badge ws-badge--muted">${trashed.length}</span>
      </div>
      <div class="ws-stack">
        ${
          trashed.length === 0
            ? `<div class="ws-muted">Thùng rác trống.</div>`
            : trashed
                .map(
                  (p) => `
              <div class="ws-proj-item" style="cursor:default;">
                <div style="min-width:0;">
                  <div style="font-size:12.5px;font-weight:800;">${escapeHtml(p.title)} <span class="ws-badge ws-badge--muted">${p.activeVersion}</span></div>
                  <div class="ws-small">${p.savedAssetsToLibrary ? 'Đã lưu Asset vào Thư viện' : 'Chưa lưu Asset'} · ${p.trashedAt ? new Date(p.trashedAt).toLocaleString('vi-VN') : ''}</div>
                </div>
                <div class="ws-row">
                  <button type="button" class="ws-btn ws-btn--gold ws-btn--sm" data-restore="${p.id}">Khôi phục</button>
                  <button type="button" class="ws-btn ws-btn--danger ws-btn--sm" data-perm-del="${p.id}">Xóa vĩnh viễn</button>
                </div>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;
    trashCard.querySelectorAll<HTMLButtonElement>('[data-restore]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await webStudioApi.restoreProject(btn.dataset.restore!);
          this.opts.onToast('Đã khôi phục dự án từ Thùng rác (giữ nguyên trạng thái Gate).');
          await this.refreshAll();
        } catch (err) {
          this.opts.onToast(`Lỗi khôi phục: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    });
    trashCard.querySelectorAll<HTMLButtonElement>('[data-perm-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('Xóa vĩnh viễn dự án này? Không thể hoàn tác.')) return;
        try {
          await webStudioApi.deleteProject(btn.dataset.permDel!, { permanent: true });
          this.opts.onToast('Đã xóa vĩnh viễn dự án.');
          await this.refreshAll();
        } catch (err) {
          this.opts.onToast(`Lỗi xóa: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    });

    const libCard = document.createElement('div');
    libCard.className = 'ws-card';
    libCard.innerHTML = `
      <div class="ws-card__title">
        <span>Thư viện Asset công ty đã bảo lưu</span>
        <span class="ws-badge ws-badge--gold">${this.companyAssets.length} bộ</span>
      </div>
      <div class="ws-stack">
        ${
          this.companyAssets.length === 0
            ? `<div class="ws-muted">Chưa có bộ Asset nào được lưu lại từ các dự án đã xóa mềm.</div>`
            : this.companyAssets
                .map(
                  (a) => `
              <div style="border:1px solid rgba(15,35,61,0.08);border-radius:14px;padding:10px 12px;background:rgba(255,255,255,0.8);">
                <div style="font-size:12px;font-weight:800;">${escapeHtml(a.projectTitle)} · <span class="ws-badge ws-badge--gold">${a.version}</span></div>
                <div class="ws-small">${a.assetCount} file · ${new Date(a.savedAt).toLocaleString('vi-VN')}</div>
                <div class="ws-small" style="margin-top:4px;word-break:break-all;">${escapeHtml(a.files.slice(0, 6).join(', '))}</div>
              </div>
            `
                )
                .join('')
        }
      </div>
    `;

    grid.append(trashCard, libCard);
    this.bodyEl.appendChild(grid);
  }

  private async handleCreateProject(): Promise<void> {
    if (this.creatingProject) return;
    if (this.draftTitle.trim().length < 2 || this.draftPrompt.trim().length < 5) {
      this.opts.onToast('Nhập tên dự án và mô tả ý tưởng rõ ràng.');
      return;
    }
    this.creatingProject = true;
    this.renderBody();
    try {
      const res = await webStudioApi.createProject({
        title: this.draftTitle.trim(),
        prompt: this.draftPrompt.trim(),
        presetTier: this.draftTier,
        runMode: this.draftRunMode,
        maxBudgetUsd: this.draftBudgetUsd,
        uploadBatchId: this.stagedFiles.length > 0 ? this.uploadBatchId : undefined,
      });
      this.selectedProjectId = res.project.id;
      this.stagedFiles = [];
      this.uploadBatchId = makeBatchId();
      const totalCount = this.projects.filter((p) => p.state !== 'TRASHED').length + (this.projects.some((p) => p.id === res.project.id) ? 0 : 1);
      this.opts.onToast(`Đã tạo sản phẩm mới "${res.project.title}" → ${STATE_LABELS[res.project.state]} (Tổng: ${totalCount} sản phẩm web).`);
      this.activeTab = 'review';
      await this.refreshAll();
    } catch (err) {
      this.opts.onToast(`Lỗi tạo dự án: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      this.creatingProject = false;
      this.renderTabs();
      this.renderBody();
    }
  }

  private async handleGate(
    project: ProjectRecord,
    gate: GateId,
    decision: 'approve' | 'revise' | 'raise_budget' | 'continue_free' | 'abort',
    newBudgetUsd?: number
  ): Promise<void> {
    if (this.busyProjectIds.has(project.id)) {
      this.opts.onToast(`"${project.title}" đang được xử lý — vui lòng đợi xong.`);
      return;
    }
    this.busyProjectIds.add(project.id);
    this.renderBody();
    try {
      const res = await webStudioApi.gateDecision(project.id, { gate, decision, newBudgetUsd });
      this.opts.onToast(`${project.title}: ${STATE_LABELS[res.project.state]}`);
      await this.refreshAll();
    } catch (err) {
      this.opts.onToast(`Lỗi xử lý Gate (${project.title}): ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      this.busyProjectIds.delete(project.id);
      this.renderTabs();
      this.renderBody();
    }
  }

  private async handleRevise(project: ProjectRecord): Promise<void> {
    if (this.busyProjectIds.has(project.id)) {
      this.opts.onToast(`"${project.title}" đang được sửa — các sản phẩm khác vẫn thao tác bình thường.`);
      return;
    }
    const instruction = (this.revisionNotes.get(project.id) ?? '').trim();
    if (instruction.length < 3) {
      this.opts.onToast('Nhập nội dung cần chỉnh sửa (VD: đổi theme midnight-dark).');
      return;
    }
    this.busyProjectIds.add(project.id);
    this.renderBody();
    try {
      const res = await webStudioApi.reviseProject(project.id, instruction);
      this.revisionNotes.delete(project.id);
      this.opts.onToast(`Surgical Revision "${project.title}" hoàn tất → ${res.project.activeVersion}`);
      await this.refreshAll();
    } catch (err) {
      this.opts.onToast(`Lỗi Surgical Revision (${project.title}): ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      this.busyProjectIds.delete(project.id);
      this.renderTabs();
      this.renderBody();
    }
  }

  private async handleSoftDelete(project: ProjectRecord, jumpToTrash = true): Promise<void> {
    if (this.busyProjectIds.has(project.id)) {
      this.opts.onToast(`"${project.title}" đang được xử lý — vui lòng đợi xong rồi xóa.`);
      return;
    }
    this.busyProjectIds.add(project.id);
    this.renderBody();
    try {
      const res = await webStudioApi.deleteProject(project.id, {
        permanent: false,
        saveAssetsToLibrary: this.saveAssetsOnDelete,
      });
      this.revisionNotes.delete(project.id);
      if (this.selectedProjectId === project.id) this.selectedProjectId = null;
      this.opts.onToast(`Đã xóa "${project.title}" vào Thùng rác (lưu ${res.savedAssets} asset vào Thư viện).`);
      if (jumpToTrash) this.activeTab = 'trash';
      await this.refreshAll();
    } catch (err) {
      this.opts.onToast(`Lỗi xóa mềm (${project.title}): ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      this.busyProjectIds.delete(project.id);
      this.renderTabs();
      this.renderBody();
    }
  }

  public dispose(): void {
    this.el.remove();
  }
}
