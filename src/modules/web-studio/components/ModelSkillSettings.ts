import { webStudioApi } from '../apiClient';
import {
  CURATED_MODELS_BY_PROVIDER,
  DEPARTMENT_META,
  DEPARTMENT_ORDER,
  FULL_TIER_LABELS,
  PROVIDER_LABELS,
  SECRET_KEY_META,
  SHORT_TIER_LABELS,
  type DepartmentId,
  type MaskedSecretsMap,
  type ProviderId,
  type SecretKeyName,
  type SkillEntry,
  type StudioSettings,
  type Tier,
} from '../types';

const TIERS: Tier[] = ['free', 'medium', 'high', 'paid'];
const PROVIDERS: ProviderId[] = ['antigravity', 'gemini', 'nano-banana'];
const SECRET_KEYS: SecretKeyName[] = ['gemini', 'imageGen', 'zaloBotToken'];

function defaultModelForProvider(provider: ProviderId, deptId: DepartmentId): string {
  const isStrong = DEPARTMENT_META[deptId].modelTier === 'strong';
  if (provider === 'antigravity') {
    return deptId === '02-uiux-brand' ? 'antigravity-banana' : 'antigravity-pro';
  }
  if (provider === 'nano-banana') return 'gemini-nano-banana-3';
  return isStrong ? 'gemini-4-neon' : 'gemini-4-helium';
}

export class ModelSkillSettings {
  public readonly el: HTMLElement;
  private settings: StudioSettings | null = null;
  private secrets: MaskedSecretsMap | null = null;
  private skills: SkillEntry[] = [];
  private testStatus = new Map<DepartmentId, { ok: boolean; text: string }>();
  private expandedSkills = new Set<DepartmentId>();
  private customModelMode = new Set<DepartmentId>();
  private draftKeys: Partial<Record<SecretKeyName, string>> = {};
  private draftGhUrl = '';
  private draftGhDept: DepartmentId = '02-uiux-brand';
  private draftGhTier: Tier = 'medium';
  private draftGhName = '';
  private onToast: (msg: string) => void;
  private loading = false;

  constructor(onToast: (msg: string) => void) {
    this.onToast = onToast;
    this.el = document.createElement('div');
    this.el.className = 'ws-stack';
  }

  public async load(): Promise<void> {
    if (this.loading) return;
    this.loading = true;
    try {
      const [sRes, kRes] = await Promise.all([webStudioApi.getSettings(), webStudioApi.listSkills()]);
      this.settings = sRes.settings;
      this.secrets = sRes.secrets;
      this.skills = kRes.skills;
      this.render();
    } catch (err) {
      this.el.innerHTML = `<div class="ws-card"><p class="ws-muted">Không tải được cấu hình backend: ${err instanceof Error ? err.message : String(err)}</p></div>`;
    } finally {
      this.loading = false;
    }
  }

  private async flushDraftKeys(): Promise<number> {
    const payload: Partial<Record<SecretKeyName, string>> = {};
    for (const k of SECRET_KEYS) {
      const val = (this.draftKeys[k] ?? '').trim();
      if (val) payload[k] = val;
    }
    const count = Object.keys(payload).length;
    if (count === 0) return 0;
    const res = await webStudioApi.saveKeys(payload);
    this.secrets = res.secrets;
    for (const k of Object.keys(payload) as SecretKeyName[]) {
      delete this.draftKeys[k];
    }
    return count;
  }

  private render(): void {
    if (!this.settings || !this.secrets) return;
    const settings = this.settings;
    const secrets = this.secrets;

    this.el.innerHTML = '';

    // 1. Global Preset Card
    const presetCard = document.createElement('div');
    presetCard.className = 'ws-card';
    presetCard.innerHTML = `
      <div class="ws-card__title">
        <span>Cấu hình nhanh toàn Studio (4 cấp độ Skill &amp; Model)</span>
        <div class="ws-row" style="gap:6px;">
          <span class="ws-badge ws-badge--ok">${this.skills.filter((s) => s.enabled).length}/${this.skills.length} skills đang bật</span>
          <span class="ws-badge ws-badge--gold">${FULL_TIER_LABELS[settings.globalPreset]}</span>
        </div>
      </div>
      <div class="ws-tier-row" style="margin-bottom:10px;">
        ${TIERS.map(
          (t) => `<button type="button" class="ws-tier-btn ${settings.globalPreset === t ? 'ws-tier-btn--active' : ''}" data-preset="${t}">${SHORT_TIER_LABELS[t]}</button>`
        ).join('')}
      </div>
      <div class="ws-row">
        <span class="ws-small"><strong>Chế độ Antigravity Master (7-in-1):</strong> Bên ngoài giữ nguyên <strong>7 AI Agent</strong> &amp; 7 nhân vật 3D Poly Molly; bên trong gộp toàn bộ 7 phòng về <strong>Antigravity Master + 70 Skills</strong> (+ <strong>Nano Banana</strong> tạo ảnh tại phòng #2 UI/UX). Vẫn có thể đổi riêng sang Gemini API bất kỳ lúc nào.</span>
        <span class="ws-spacer"></span>
        <button type="button" class="ws-btn ws-btn--gold ws-btn--sm" id="ws-apply-agy-7in1">⚡ Gắn Antigravity Master (7-in-1 + Nano Banana)</button>
        <label class="ws-small" style="display:flex;align-items:center;gap:6px;">
          Ngân sách mặc định ($)
          <input type="number" step="0.5" min="0" max="1000" class="ws-input" style="width:92px;padding:5px 8px;" id="ws-default-budget" value="${settings.defaultBudgetUsd}">
        </label>
        <button type="button" class="ws-btn ws-btn--navy ws-btn--sm" id="ws-save-all">Lưu toàn bộ cấu hình</button>
      </div>
    `;
    presetCard.querySelector('#ws-apply-agy-7in1')?.addEventListener('click', async () => {
      try {
        for (const deptId of DEPARTMENT_ORDER) {
          const dc = settings.departments[deptId];
          dc.provider = 'antigravity';
          dc.modelId = deptId === '02-uiux-brand' ? 'antigravity-banana' : 'antigravity-pro';
          dc.fallbackModelId = deptId === '02-uiux-brand' ? 'gemini-nano-banana-3' : 'gemini-3-flash-preview';
        }
        const res = await webStudioApi.saveSettings(settings);
        this.settings = res.settings;
        this.secrets = res.secrets;
        this.onToast('Đã gắn Antigravity Master (7-in-1 + Nano Banana) cho cả 7 phòng ban!');
        this.render();
      } catch (err) {
        this.onToast(`Lỗi gắn Antigravity Master: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
    presetCard.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const tier = btn.dataset.preset as Tier;
        try {
          const res = await webStudioApi.applyPreset(tier);
          this.settings = res.settings;
          this.secrets = res.secrets;
          this.onToast(`Đã áp dụng gói ${SHORT_TIER_LABELS[tier]} cho cả 7 phòng Web Studio.`);
          this.render();
        } catch (err) {
          this.onToast(`Lỗi áp preset: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    });
    presetCard.querySelector('#ws-default-budget')?.addEventListener('change', (e) => {
      settings.defaultBudgetUsd = Number((e.target as HTMLInputElement).value || 0);
    });
    presetCard.querySelector('#ws-save-all')?.addEventListener('click', async () => {
      try {
        const savedKeys = await this.flushDraftKeys();
        const res = await webStudioApi.saveSettings(settings);
        this.settings = res.settings;
        this.secrets = res.secrets;
        this.onToast(
          savedKeys > 0
            ? `Đã lưu cấu hình 7 phòng + ${savedKeys} API Key bảo mật vào server.`
            : 'Đã lưu cấu hình Model & Skills cho 7 phòng ban.'
        );
        this.render();
      } catch (err) {
        this.onToast(`Lỗi lưu cấu hình: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
    this.el.appendChild(presetCard);

    // 2. Masked API Keys Vault
    const keyCard = document.createElement('div');
    keyCard.className = 'ws-card';
    keyCard.innerHTML = `
      <div class="ws-card__title">
        <span>Kho API Keys (Lưu bảo mật phía server · gitignored)</span>
        <span class="ws-badge ws-badge--ok">Chỉ trả bản che mặt nạ</span>
      </div>
      <div class="ws-grid-3">
        ${SECRET_KEYS.map((k) => {
          const st = secrets[k];
          const isSet = Boolean(st?.configured || st?.hasKey);
          const draft = this.draftKeys[k] ?? '';
          const meta = SECRET_KEY_META[k];
          return `
            <div class="ws-field" style="margin-bottom:0;">
              <label class="ws-label" style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                <span>${meta.label}</span>
                ${
                  isSet
                    ? `<span style="display:inline-flex;align-items:center;gap:5px;color:#047857;text-transform:none;">
                        <span>✓ Đã lưu: ${st.masked}</span>
                        <button type="button" data-clear-key="${k}" style="border:none;background:rgba(239,68,68,0.12);color:#b91c1c;border-radius:6px;padding:1px 6px;font-size:10px;font-weight:700;cursor:pointer;">Xóa</button>
                      </span>`
                    : `<span style="color:#94a3b8;text-transform:none;">Chưa nhập</span>`
                }
              </label>
              <input type="password" class="ws-input" data-secret-key="${k}" value="${draft.replace(/"/g, '&quot;')}" placeholder="${isSet ? 'Để trống nếu giữ nguyên' : meta.hint}">
              ${draft.trim() ? `<span style="font-size:10px;color:#b45309;font-weight:700;">Chưa lưu — bấm "Cập nhật API Keys" hoặc "Lưu toàn bộ cấu hình"</span>` : ''}
            </div>
          `;
        }).join('')}
      </div>
      <div class="ws-row" style="margin-top:10px;">
        <span class="ws-small">Các key lưu trong <code>server/web-studio/data/secrets.json</code> (đã nằm trong <code>.gitignore</code>). Mức <strong>Free</strong> chạy 100% không cần key.</span>
        <span class="ws-spacer"></span>
        <button type="button" class="ws-btn ws-btn--gold ws-btn--sm" id="ws-save-keys">Cập nhật API Keys</button>
      </div>
    `;
    keyCard.querySelectorAll<HTMLInputElement>('[data-secret-key]').forEach((input) => {
      input.addEventListener('input', () => {
        const k = input.dataset.secretKey as SecretKeyName;
        this.draftKeys[k] = input.value;
      });
    });
    keyCard.querySelectorAll<HTMLButtonElement>('[data-clear-key]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const k = btn.dataset.clearKey as SecretKeyName;
        if (!window.confirm(`Xóa ${SECRET_KEY_META[k].label} đã lưu?`)) return;
        try {
          const res = await webStudioApi.saveKeys({ [k]: '' });
          this.secrets = res.secrets;
          delete this.draftKeys[k];
          this.onToast(`Đã xóa ${SECRET_KEY_META[k].label}.`);
          this.render();
        } catch (err) {
          this.onToast(`Lỗi xóa key: ${err instanceof Error ? err.message : String(err)}`);
        }
      });
    });
    keyCard.querySelector('#ws-save-keys')?.addEventListener('click', async () => {
      try {
        const count = await this.flushDraftKeys();
        if (count === 0) {
          this.onToast('Nhập ít nhất 1 API key mới để cập nhật.');
          return;
        }
        this.onToast(`Đã lưu ${count} API Key bảo mật vào server.`);
        this.render();
      } catch (err) {
        this.onToast(`Lỗi lưu key: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
    this.el.appendChild(keyCard);

    // 2b. GitHub SKILL.md Importer Card
    const ghCard = document.createElement('div');
    ghCard.className = 'ws-card';
    ghCard.innerHTML = `
      <div class="ws-card__title">
        <span>Cài thêm Skill từ GitHub (SKILL.md · Đã kiểm duyệt bảo mật)</span>
        <span class="ws-badge ws-badge--light">Chỉ nhận .md &amp; lọc prompt injection</span>
      </div>
      <div style="display:grid;grid-template-columns:1.8fr 1fr 0.7fr 0.9fr auto;gap:8px;align-items:end;">
        <div class="ws-field" style="margin-bottom:0;">
          <label class="ws-label">URL GitHub (repo hoặc SKILL.md)</label>
          <input type="url" class="ws-input" id="ws-gh-url" value="${this.draftGhUrl.replace(/"/g, '&quot;')}" placeholder="https://github.com/owner/repo/blob/main/SKILL.md">
        </div>
        <div class="ws-field" style="margin-bottom:0;">
          <label class="ws-label">Gắn cho phòng ban</label>
          <select class="ws-select" id="ws-gh-dept">
            ${DEPARTMENT_ORDER.map((d) => `<option value="${d}" ${this.draftGhDept === d ? 'selected' : ''}>#${DEPARTMENT_META[d].index} ${DEPARTMENT_META[d].shortLabel}</option>`).join('')}
          </select>
        </div>
        <div class="ws-field" style="margin-bottom:0;">
          <label class="ws-label">Cấp độ</label>
          <select class="ws-select" id="ws-gh-tier">
            ${TIERS.map((t) => `<option value="${t}" ${this.draftGhTier === t ? 'selected' : ''}>${SHORT_TIER_LABELS[t]}</option>`).join('')}
          </select>
        </div>
        <div class="ws-field" style="margin-bottom:0;">
          <label class="ws-label">Tên gợi nhớ (tùy chọn)</label>
          <input type="text" class="ws-input" id="ws-gh-name" value="${this.draftGhName.replace(/"/g, '&quot;')}" placeholder="VD: seo-master">
        </div>
        <button type="button" class="ws-btn ws-btn--gold" id="ws-gh-install" style="height:38px;">Cài Skill</button>
      </div>
    `;
    ghCard.querySelector('#ws-gh-url')?.addEventListener('input', (e) => {
      this.draftGhUrl = (e.target as HTMLInputElement).value;
    });
    ghCard.querySelector('#ws-gh-dept')?.addEventListener('change', (e) => {
      this.draftGhDept = (e.target as HTMLSelectElement).value as DepartmentId;
    });
    ghCard.querySelector('#ws-gh-tier')?.addEventListener('change', (e) => {
      this.draftGhTier = (e.target as HTMLSelectElement).value as Tier;
    });
    ghCard.querySelector('#ws-gh-name')?.addEventListener('input', (e) => {
      this.draftGhName = (e.target as HTMLInputElement).value;
    });
    ghCard.querySelector('#ws-gh-install')?.addEventListener('click', async () => {
      const url = this.draftGhUrl.trim();
      if (!url) {
        this.onToast('Dán URL GitHub của SKILL.md trước khi bấm Cài.');
        return;
      }
      try {
        const res = await webStudioApi.importGithubSkill({
          url,
          department: this.draftGhDept,
          tier: this.draftGhTier,
          name: this.draftGhName.trim() || undefined,
        });
        this.skills = res.skills;
        this.draftGhUrl = '';
        this.draftGhName = '';
        this.expandedSkills.add(this.draftGhDept);
        this.onToast(`Đã cài skill "${res.skill.name}" vào ${DEPARTMENT_META[this.draftGhDept].shortLabel}!`);
        this.render();
      } catch (err) {
        this.onToast(`Lỗi cài skill GitHub: ${err instanceof Error ? err.message : String(err)}`);
      }
    });
    this.el.appendChild(ghCard);

    // 3. 7 Per-Department Config Cards
    for (const deptId of DEPARTMENT_ORDER) {
      const meta = DEPARTMENT_META[deptId];
      const cfg = settings.departments[deptId];
      if (!cfg) continue;
      const deptSkills = this.skills.filter((s) => s.department === deptId);
      const tStat = this.testStatus.get(deptId);
      const isExpanded = this.expandedSkills.has(deptId);
      const curated = CURATED_MODELS_BY_PROVIDER[cfg.provider] ?? [];
      const inCurated = curated.some((m) => m.id === cfg.modelId);
      const useCustomInput = this.customModelMode.has(deptId) || (curated.length > 0 && !inCurated);

      const card = document.createElement('div');
      card.className = 'ws-card';
      card.innerHTML = `
        <div class="ws-card__title">
          <div class="ws-row" style="gap:8px;">
            <span style="width:10px;height:10px;border-radius:999px;background:${meta.accent};display:inline-block;"></span>
            <span>#${meta.index} ${meta.label}</span>
            <span class="ws-badge ${meta.modelTier === 'strong' ? 'ws-badge--strong' : 'ws-badge--light'}">${meta.modelTier === 'strong' ? 'Model Mạnh' : 'Model Nhẹ'}</span>
            ${deptId === '02-uiux-brand' ? '<span class="ws-badge ws-badge--gold">🍌 Tạo ảnh: Nano Banana</span>' : ''}
            <span class="ws-badge ws-badge--gold">${SHORT_TIER_LABELS[cfg.tier]}</span>
          </div>
          <div class="ws-row" style="gap:6px;">
            ${tStat ? `<span class="ws-badge ${tStat.ok ? 'ws-badge--ok' : 'ws-badge--err'}">${tStat.text}</span>` : ''}
            <button type="button" class="ws-btn ws-btn--sm" data-test="${deptId}">Test Connection</button>
            <button type="button" class="ws-btn ws-btn--sm" data-toggle-skills="${deptId}">${isExpanded ? 'Ẩn' : 'Skills'} (${deptSkills.filter((s) => s.enabled).length}/${deptSkills.length})</button>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:0.85fr 1.2fr 1.5fr 0.8fr 0.6fr 0.65fr;gap:8px;">
          <div class="ws-field" style="margin-bottom:0;">
            <label class="ws-label">Cấp Skill</label>
            <select class="ws-select" data-field="tier">
              ${TIERS.map((t) => `<option value="${t}" ${cfg.tier === t ? 'selected' : ''}>${SHORT_TIER_LABELS[t]}</option>`).join('')}
            </select>
          </div>
          <div class="ws-field" style="margin-bottom:0;">
            <label class="ws-label">Provider</label>
            <select class="ws-select" data-field="provider">
              ${PROVIDERS.map((p) => `<option value="${p}" ${cfg.provider === p ? 'selected' : ''}>${PROVIDER_LABELS[p]}</option>`).join('')}
            </select>
          </div>
          <div class="ws-field" style="margin-bottom:0;">
            <label class="ws-label">Model ID ${useCustomInput && curated.length > 0 ? `<button type="button" data-pick-preset-model="${deptId}" style="margin-left:6px;border:none;background:none;color:#9c6b15;font-weight:700;cursor:pointer;font-size:10px;padding:0;">↩ Danh sách</button>` : ''}</label>
            ${
              useCustomInput
                ? `<input type="text" class="ws-input" data-field="modelId" value="${cfg.modelId}" placeholder="Nhập Model ID...">`
                : `<select class="ws-select" data-model-select="${deptId}">
                    ${curated.map((m) => `<option value="${m.id}" ${cfg.modelId === m.id ? 'selected' : ''}>${m.label}</option>`).join('')}
                    <option value="__custom__">Tùy chỉnh Model ID...</option>
                  </select>`
            }
          </div>
          <div class="ws-field" style="margin-bottom:0;">
            <label class="ws-label">Fallback</label>
            <input type="text" class="ws-input" data-field="fallbackModelId" value="${cfg.fallbackModelId}">
          </div>
          <div class="ws-field" style="margin-bottom:0;">
            <label class="ws-label">Temp</label>
            <input type="number" step="0.05" min="0" max="2" class="ws-input" data-field="temperature" value="${cfg.temperature}">
          </div>
          <div class="ws-field" style="margin-bottom:0;">
            <label class="ws-label">Max Tokens</label>
            <input type="number" step="256" min="256" max="32768" class="ws-input" data-field="maxTokens" value="${cfg.maxTokens}">
          </div>
        </div>
        ${
          isExpanded
            ? `<div style="margin-top:10px;padding-top:10px;border-top:1px solid rgba(15,35,61,0.08);display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">
                ${deptSkills
                  .map((sk) => {
                    const isCustom = sk.id.includes('-gh-') || sk.id.includes('-inst-');
                    const srcTag = sk.id.includes('-gh-') ? 'GitHub' : sk.id.includes('-inst-') ? 'Installed' : 'Core';
                    const tagClass = sk.id.includes('-gh-') ? 'ws-badge--ok' : sk.id.includes('-inst-') ? 'ws-badge--light' : 'ws-badge--muted';
                    return `
                  <div style="display:flex;gap:8px;align-items:flex-start;padding:8px 10px;border-radius:12px;background:rgba(15,35,61,0.03);">
                    <input type="checkbox" data-skill-id="${sk.id}" ${sk.enabled ? 'checked' : ''} style="margin-top:3px;cursor:pointer;">
                    <div style="min-width:0;flex:1;">
                      <div style="font-size:11.5px;font-weight:700;display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
                        <span>${sk.name}</span>
                        <span class="ws-badge ws-badge--gold" style="font-size:9px;padding:1px 5px;">${SHORT_TIER_LABELS[sk.tier]}</span>
                        <span class="ws-badge ${tagClass}" style="font-size:9px;padding:1px 5px;">${srcTag}</span>
                      </div>
                      <div class="ws-small">${sk.description}</div>
                    </div>
                    ${isCustom ? `<button type="button" data-del-skill="${sk.id}" style="border:none;background:rgba(239,68,68,0.12);color:#b91c1c;border-radius:6px;padding:2px 6px;font-size:10px;font-weight:700;cursor:pointer;">Gỡ</button>` : ''}
                  </div>
                `;
                  })
                  .join('')}
              </div>`
            : ''
        }
      `;

      card.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-field]').forEach((el) => {
        el.addEventListener('change', () => {
          const field = el.dataset.field as keyof typeof cfg;
          if (field === 'temperature' || field === 'maxTokens') {
            (cfg[field] as number) = Number(el.value);
          } else {
            (cfg[field] as string) = el.value;
          }
          if (field === 'provider') {
            this.customModelMode.delete(deptId);
            cfg.modelId = defaultModelForProvider(cfg.provider, deptId);
            this.render();
          }
        });
      });

      card.querySelector<HTMLSelectElement>(`[data-model-select="${deptId}"]`)?.addEventListener('change', (e) => {
        const val = (e.target as HTMLSelectElement).value;
        if (val === '__custom__') {
          this.customModelMode.add(deptId);
          this.render();
        } else {
          cfg.modelId = val;
        }
      });

      card.querySelector(`[data-pick-preset-model="${deptId}"]`)?.addEventListener('click', () => {
        this.customModelMode.delete(deptId);
        if (!curated.some((m) => m.id === cfg.modelId)) {
          cfg.modelId = defaultModelForProvider(cfg.provider, deptId);
        }
        this.render();
      });

      card.querySelector(`[data-toggle-skills="${deptId}"]`)?.addEventListener('click', () => {
        if (this.expandedSkills.has(deptId)) this.expandedSkills.delete(deptId);
        else this.expandedSkills.add(deptId);
        this.render();
      });

      card.querySelector(`[data-test="${deptId}"]`)?.addEventListener('click', async () => {
        this.testStatus.set(deptId, { ok: true, text: 'Đang test...' });
        this.render();
        try {
          const secretMap: Partial<Record<ProviderId, SecretKeyName>> = {
            'nano-banana': 'imageGen',
            gemini: 'gemini',
          };
          const secretName = secretMap[cfg.provider];
          const inlineApiKey = secretName ? (this.draftKeys[secretName] ?? '').trim() || undefined : undefined;
          const res = await webStudioApi.testConnection({
            provider: cfg.provider,
            modelId: cfg.modelId,
            customBaseUrl: cfg.customBaseUrl,
            secretKeyName: secretName,
            inlineApiKey,
          });
          this.testStatus.set(deptId, {
            ok: res.ok,
            text: res.ok ? `OK · ${res.latencyMs}ms` : res.message.slice(0, 32),
          });
          if (!res.ok) this.onToast(`Test ${meta.shortLabel} lỗi: ${res.message}`);
        } catch (err) {
          this.testStatus.set(deptId, { ok: false, text: err instanceof Error ? err.message.slice(0, 32) : 'Lỗi' });
        }
        this.render();
      });

      card.querySelectorAll<HTMLButtonElement>('[data-del-skill]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.delSkill!;
          try {
            const res = await webStudioApi.deleteSkill(id);
            this.skills = res.skills;
            this.onToast('Đã gỡ skill khỏi phòng ban.');
            this.render();
          } catch (err) {
            this.onToast(`Lỗi gỡ skill: ${err instanceof Error ? err.message : String(err)}`);
          }
        });
      });

      card.querySelectorAll<HTMLInputElement>('[data-skill-id]').forEach((cb) => {
        cb.addEventListener('change', async () => {
          const id = cb.dataset.skillId!;
          try {
            const res = await webStudioApi.toggleSkill(id, cb.checked);
            const idx = this.skills.findIndex((s) => s.id === id);
            if (idx >= 0) this.skills[idx] = res.skill;
            this.onToast(`${cb.checked ? 'Bật' : 'Tắt'} skill ${res.skill.name}.`);
          } catch (err) {
            cb.checked = !cb.checked;
            this.onToast(`Lỗi cập nhật skill: ${err instanceof Error ? err.message : String(err)}`);
          }
        });
      });

      this.el.appendChild(card);
    }
  }
}
