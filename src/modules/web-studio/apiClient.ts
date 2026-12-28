import type {
  CompanyAssetEntry,
  DepartmentId,
  GateId,
  MaskedSecretsMap,
  PayrollHistoryEntry,
  PayrollState,
  ProjectArtifacts,
  ProjectRecord,
  ProviderId,
  RunMode,
  SecretKeyName,
  SkillEntry,
  StudioSettings,
  Tier,
  UploadedAssetMeta,
  ZaloEventKind,
  ZaloStatusResponse,
} from './types';

const BASE = '/api/web-studio';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & { ok?: boolean; error?: string };
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

export const webStudioApi = {
  health() {
    return requestJson<{
      ok: boolean;
      service: string;
      port: number;
      wsPath: string;
      maxQaLoops: number;
      skillsCount: number;
      projectsCount: number;
    }>('/health');
  },

  listSkills() {
    return requestJson<{ ok: boolean; skills: SkillEntry[] }>('/skills');
  },

  toggleSkill(id: string, enabled: boolean) {
    return requestJson<{ ok: boolean; skill: SkillEntry }>(`/skills/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    });
  },

  importGithubSkill(payload: { url: string; department: DepartmentId; tier: Tier; name?: string }) {
    return requestJson<{ ok: boolean; skill: SkillEntry; skills: SkillEntry[] }>('/skills/import-github', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteSkill(id: string) {
    return requestJson<{ ok: boolean; skills: SkillEntry[] }>(`/skills/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  getZaloStatus(refresh = false) {
    return requestJson<ZaloStatusResponse>(`/zalo/status${refresh ? '?refresh=true' : ''}`);
  },

  updateZaloConfig(patch: {
    enabled?: boolean;
    pollingEnabled?: boolean;
    autoReportEvents?: Partial<Record<ZaloEventKind, boolean>>;
    addChatId?: { id: string; displayName?: string };
    removeChatId?: string;
  }) {
    return requestJson<ZaloStatusResponse>('/zalo/config', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  },

  sendZaloReport(payload: { chatId?: string; projectId?: string }) {
    return requestJson<{ ok: boolean; sentCount: number; message: string }>('/zalo/send-report', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  pollZaloNow() {
    return requestJson<{ ok: boolean; handled: number; replies: number; note?: string; status: ZaloStatusResponse }>(
      '/zalo/poll-now',
      { method: 'POST' }
    );
  },

  getSettings() {
    return requestJson<{ ok: boolean; settings: StudioSettings; secrets: MaskedSecretsMap }>('/settings');
  },

  saveSettings(settings: StudioSettings) {
    return requestJson<{ ok: boolean; settings: StudioSettings; secrets: MaskedSecretsMap }>('/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  },

  applyPreset(tier: Tier) {
    return requestJson<{ ok: boolean; settings: StudioSettings; secrets: MaskedSecretsMap }>('/settings/preset', {
      method: 'POST',
      body: JSON.stringify({ tier }),
    });
  },

  saveKeys(keys: Partial<Record<SecretKeyName, string>>) {
    return requestJson<{ ok: boolean; secrets: MaskedSecretsMap }>('/settings/keys', {
      method: 'PUT',
      body: JSON.stringify({ keys }),
    });
  },

  testConnection(payload: {
    provider: ProviderId;
    modelId: string;
    customBaseUrl?: string;
    secretKeyName?: SecretKeyName;
    inlineApiKey?: string;
  }) {
    return requestJson<{ ok: boolean; latencyMs: number; message: string; model?: string }>(
      '/settings/test-connection',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  listProjects(includeTrashed = true) {
    return requestJson<{ ok: boolean; projects: ProjectRecord[] }>(
      `/projects?includeTrashed=${includeTrashed ? 'true' : 'false'}`
    );
  },

  async uploadStagedFile(batchId: string, file: File) {
    const qs = new URLSearchParams({ batchId, filename: file.name }).toString();
    const res = await fetch(`${BASE}/uploads?${qs}`, {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; file: UploadedAssetMeta; files: UploadedAssetMeta[] };
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },

  deleteStagedFile(batchId: string, filename: string) {
    return requestJson<{ ok: boolean; files: UploadedAssetMeta[] }>(
      `/uploads/${encodeURIComponent(batchId)}/${encodeURIComponent(filename)}`,
      { method: 'DELETE' }
    );
  },

  async uploadProjectFile(projectId: string, file: File) {
    const qs = new URLSearchParams({ filename: file.name }).toString();
    const res = await fetch(`${BASE}/projects/${encodeURIComponent(projectId)}/uploads?${qs}`, {
      method: 'POST',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    });
    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; file: UploadedAssetMeta; files: UploadedAssetMeta[] };
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  },

  createProject(payload: {
    title: string;
    prompt: string;
    presetTier: Tier;
    runMode: RunMode;
    maxBudgetUsd: number;
    uploadBatchId?: string;
  }) {
    return requestJson<{ ok: boolean; project: ProjectRecord; artifacts: ProjectArtifacts | null }>('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getProject(id: string, version?: string) {
    const qs = version ? `?version=${encodeURIComponent(version)}` : '';
    return requestJson<{ ok: boolean; project: ProjectRecord; artifacts: ProjectArtifacts | null }>(
      `/projects/${encodeURIComponent(id)}${qs}`
    );
  },

  gateDecision(
    id: string,
    payload: {
      gate: GateId;
      decision: 'approve' | 'revise' | 'raise_budget' | 'continue_free' | 'abort';
      note?: string;
      newBudgetUsd?: number;
      prdPatch?: Record<string, unknown>;
    }
  ) {
    return requestJson<{ ok: boolean; project: ProjectRecord; artifacts: ProjectArtifacts | null }>(
      `/projects/${encodeURIComponent(id)}/gate`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    );
  },

  reviseProject(id: string, instruction: string, forceDepartments?: DepartmentId[]) {
    return requestJson<{ ok: boolean; project: ProjectRecord; artifacts: ProjectArtifacts | null }>(
      `/projects/${encodeURIComponent(id)}/revise`,
      {
        method: 'POST',
        body: JSON.stringify({ instruction, forceDepartments }),
      }
    );
  },

  rollbackProject(id: string, version: string) {
    return requestJson<{ ok: boolean; project: ProjectRecord; artifacts: ProjectArtifacts | null }>(
      `/projects/${encodeURIComponent(id)}/rollback`,
      {
        method: 'POST',
        body: JSON.stringify({ version }),
      }
    );
  },

  deleteProject(id: string, opts: { permanent?: boolean; saveAssetsToLibrary?: boolean }) {
    const qs = new URLSearchParams({
      permanent: opts.permanent ? 'true' : 'false',
      saveAssetsToLibrary: opts.saveAssetsToLibrary ? 'true' : 'false',
    }).toString();
    return requestJson<{ ok: boolean; deleted: boolean; permanent: boolean; savedAssets: number }>(
      `/projects/${encodeURIComponent(id)}?${qs}`,
      {
        method: 'DELETE',
        body: JSON.stringify(opts),
      }
    );
  },

  restoreProject(id: string) {
    return requestJson<{ ok: boolean; project: ProjectRecord }>(`/projects/${encodeURIComponent(id)}/restore`, {
      method: 'POST',
    });
  },

  listCompanyAssets() {
    return requestJson<{ ok: boolean; assets: CompanyAssetEntry[] }>('/company-assets');
  },

  simulateDigitalTwin() {
    return requestJson<{ ok: boolean; started: boolean; projectId: string; projectTitle: string }>('/ws/simulate', {
      method: 'POST',
    });
  },

  getPayroll() {
    return requestJson<{ ok: boolean; payroll: PayrollState }>('/payroll');
  },

  paySalary(payload: { department?: DepartmentId; payAll?: boolean; bonusVnd?: number; note?: string }) {
    return requestJson<{ ok: boolean; payroll: PayrollState; entry: PayrollHistoryEntry }>('/payroll/pay', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  topUpPayroll(amountVnd = 200_000_000) {
    return requestJson<{ ok: boolean; payroll: PayrollState }>('/payroll/topup', {
      method: 'POST',
      body: JSON.stringify({ amountVnd }),
    });
  },

  resetPayrollCycle() {
    return requestJson<{ ok: boolean; payroll: PayrollState }>('/payroll/reset-cycle', {
      method: 'POST',
    });
  },

  exportZipUrl(projectId: string, version?: string): string {
    const qs = version ? `?version=${encodeURIComponent(version)}` : '';
    return `${BASE}/projects/${encodeURIComponent(projectId)}/export${qs}`;
  },
};
