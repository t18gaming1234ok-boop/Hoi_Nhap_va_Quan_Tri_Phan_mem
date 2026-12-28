import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import {
  DEPARTMENT_META,
  DEPARTMENT_ORDER,
  type DepartmentConfig,
  type DepartmentCost,
  type DepartmentId,
  type DesignSystem,
  type Prd,
  type ProjectRecord,
  type RunMode,
  type Tier,
  type VersionNode,
} from '../types/schemas.js';
import { buildPresetSettings, loadSettings } from '../config/settingsStore.js';
import { WsHub } from '../ws/wsHub.js';
import { runProductBaAgent } from '../agents/productBaAgent.js';
import { runUiUxBrandAgent } from '../agents/uiuxBrandAgent.js';
import { runBackendDbAgent } from '../agents/backendDbAgent.js';
import { runDevopsSecurityAgent } from '../agents/devopsSecurityAgent.js';
import { runFrontendWebAgent } from '../agents/frontendWebAgent.js';
import { runQaAutomationAgent } from '../agents/qaAutomationAgent.js';
import { classifyImpactedWebDepartments, generateSeoPack } from '../agents/productionGrowthAgent.js';
import { copyStagedUploadsToVersion, listProjectUploads } from '../tools/uploadManager.js';
import { isAntigravityAvailable, runAntigravityWebBuild } from '../llm/antigravityEngine.js';

export class ProjectLockError extends Error {
  public readonly statusCode = 409;
  constructor(message: string) {
    super(message);
    this.name = 'ProjectLockError';
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const WORKSPACES_ROOT = path.resolve(__dirname, '..', '..', '..', '..', 'workspaces', 'web-studio');
const INDEX_PATH = path.join(WORKSPACES_ROOT, 'projects-index.json');
export const COMPANY_ASSETS_DIR = path.join(WORKSPACES_ROOT, '_company_assets');
const COMPANY_ASSETS_INDEX = path.join(COMPANY_ASSETS_DIR, 'index.json');

/** Strict 2-loop Circuit Breaker between QA & Engineering (per CEO Thanh's rule). */
export const MAX_QA_LOOPS = 2;

function emptyDeptCosts(): Record<DepartmentId, DepartmentCost> {
  const out = {} as Record<DepartmentId, DepartmentCost>;
  for (const d of DEPARTMENT_ORDER) {
    out[d] = { promptTokens: 0, completionTokens: 0, costUsd: 0, calls: 0 };
  }
  return out;
}

function copyDir(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function listFilesRelative(baseDir: string, current = ''): string[] {
  const dir = path.join(baseDir, current);
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = current ? `${current}/${entry.name}` : entry.name;
    if (entry.isDirectory()) results.push(...listFilesRelative(baseDir, rel));
    else results.push(rel);
  }
  return results;
}

function nextMinorVersion(versions: VersionNode[]): string {
  let maxMinor = -1;
  for (const v of versions) {
    const m = v.version.match(/^v1\.(\d+)$/);
    if (m) maxMinor = Math.max(maxMinor, Number(m[1]));
  }
  return `v1.${maxMinor + 1}`;
}

export type OrchestratorEventKind = 'onCreate' | 'onGate' | 'onRelease' | 'onRevision' | 'onAlert';
export type OrchestratorEventObserver = (kind: OrchestratorEventKind, project: ProjectRecord, detail: string) => void;

export class WebStudioOrchestrator {
  private wsHub: WsHub;
  private projects = new Map<string, ProjectRecord>();
  private activeProjectLocks = new Set<string>();
  private serverOrigin: string;
  private observer: OrchestratorEventObserver | null = null;

  constructor(wsHub: WsHub, serverOrigin = 'http://127.0.0.1:5173') {
    this.wsHub = wsHub;
    this.serverOrigin = serverOrigin;
    fs.mkdirSync(WORKSPACES_ROOT, { recursive: true });
    fs.mkdirSync(COMPANY_ASSETS_DIR, { recursive: true });
    this.loadIndex();
  }

  public setEventObserver(cb: OrchestratorEventObserver | null): void {
    this.observer = cb;
  }

  private notify(kind: OrchestratorEventKind, project: ProjectRecord, detail: string): void {
    try {
      this.observer?.(kind, project, detail);
    } catch {
      // Never break orchestration if optional reporter fails
    }
  }

  private async withProjectLock<T>(projectId: string, fn: () => Promise<T> | T): Promise<T> {
    if (this.activeProjectLocks.has(projectId)) {
      throw new ProjectLockError('Dự án này đang được xử lý, vui lòng đợi xong rồi thao tác tiếp. Các dự án khác vẫn hoạt động bình thường.');
    }
    this.activeProjectLocks.add(projectId);
    try {
      return await fn();
    } finally {
      this.activeProjectLocks.delete(projectId);
    }
  }

  public isProjectLocked(projectId: string): boolean {
    return this.activeProjectLocks.has(projectId);
  }

  private loadIndex(): void {
    if (!fs.existsSync(INDEX_PATH)) return;
    try {
      const list = JSON.parse(fs.readFileSync(INDEX_PATH, 'utf8')) as ProjectRecord[];
      let healed = 0;
      const busyStates = new Set(['FULL_BUILD', 'REVISION', 'QA_LOOP', 'DISCOVERY', 'DESIGN_ARCH']);
      for (const p of list) {
        if (busyStates.has(p.state)) {
          const distHtml = path.join(WORKSPACES_ROOT, p.id, p.activeVersion, 'dist', 'index.html');
          const hasBuild = fs.existsSync(distHtml);
          p.state = hasBuild ? 'GATE_3' : 'BLOCKED_QA';
          p.pendingGate = p.state;
          p.logs.push({
            timestamp: new Date().toISOString(),
            department: '07-production-growth',
            message: `Auto-heal sau khởi động lại server: chuyển trạng thái bị kẹt về ${p.state}.`,
          });
          healed++;
        }
        this.projects.set(p.id, p);
      }
      if (healed > 0) {
        this.saveIndex();
      }
    } catch {
      this.projects.clear();
    }
  }

  private saveIndex(): void {
    fs.mkdirSync(WORKSPACES_ROOT, { recursive: true });
    const list = Array.from(this.projects.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    fs.writeFileSync(INDEX_PATH, JSON.stringify(list, null, 2), 'utf8');
  }

  private emitAgent(
    project: ProjectRecord,
    dept: DepartmentId,
    status: 'idle' | 'working' | 'passing_asset' | 'bug_fixing' | 'waiting_ceo' | 'done',
    currentTask: string,
    progress: number,
    activeGate: ProjectRecord['pendingGate'] = null,
    targetDepartment?: DepartmentId,
    explicitActivity?: 'typing' | 'thinking' | 'communicating' | 'celebrating' | 'resting'
  ): void {
    const meta = DEPARTMENT_META[dept];
    const activity =
      explicitActivity ??
      (status === 'passing_asset' || status === 'waiting_ceo'
        ? 'communicating'
        : status === 'done'
          ? 'celebrating'
          : status === 'idle'
            ? 'resting'
            : status === 'bug_fixing'
              ? 'typing'
              : /phân tích|audit|điều phối|thiết kế|prd|playwright|suy nghĩ|review|kiểm tra/i.test(currentTask)
                ? 'thinking'
                : 'typing');
    this.wsHub.emit({
      projectId: project.id,
      agentId: meta.agentId,
      department: dept,
      roomNode: meta.roomNode,
      status,
      activity,
      currentTask,
      activeGate,
      progress,
      costUsd: project.totalCostUsd,
      targetDepartment,
      timestamp: new Date().toISOString(),
    });
  }

  private log(project: ProjectRecord, dept: DepartmentId, message: string): void {
    project.logs.push({ timestamp: new Date().toISOString(), department: dept, message });
    if (project.logs.length > 200) project.logs.splice(0, project.logs.length - 200);
    project.updatedAt = new Date().toISOString();
    this.saveIndex();
  }

  private trackUsage(project: ProjectRecord, dept: DepartmentId, promptTokens: number, completionTokens: number, costUsd: number): boolean {
    const c = project.departmentCosts[dept];
    c.promptTokens += promptTokens;
    c.completionTokens += completionTokens;
    c.costUsd = Number((c.costUsd + costUsd).toFixed(6));
    c.calls += 1;
    project.totalTokens += promptTokens + completionTokens;
    project.totalCostUsd = Number(
      Object.values(project.departmentCosts).reduce((s, x) => s + x.costUsd, 0).toFixed(6)
    );
    project.updatedAt = new Date().toISOString();
    this.saveIndex();
    return project.maxBudgetUsd > 0 && project.totalCostUsd >= project.maxBudgetUsd;
  }

  private getDeptConfig(project: ProjectRecord, dept: DepartmentId): DepartmentConfig {
    const live = loadSettings();
    const cfg = live.departments[dept];
    if (cfg) return cfg;
    return buildPresetSettings(project.presetTier).departments[dept]!;
  }

  public getVersionDir(projectId: string, version: string): string {
    return path.join(WORKSPACES_ROOT, projectId, version);
  }

  public listProjects(includeTrashed = true): ProjectRecord[] {
    return Array.from(this.projects.values())
      .filter((p) => includeTrashed || p.state !== 'TRASHED')
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  public getProject(projectId: string): ProjectRecord | undefined {
    return this.projects.get(projectId);
  }

  public getProjectArtifacts(projectId: string, version?: string) {
    const proj = this.projects.get(projectId);
    if (!proj) return null;
    const ver = version || proj.activeVersion;
    const dir = this.getVersionDir(projectId, ver);
    const readJson = (name: string) => {
      const f = path.join(dir, name);
      if (!fs.existsSync(f)) return null;
      try {
        return JSON.parse(fs.readFileSync(f, 'utf8'));
      } catch {
        return null;
      }
    };
    const readText = (name: string) => {
      const f = path.join(dir, name);
      return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
    };
    return {
      version: ver,
      prd: readJson('prd.json'),
      designSystem: readJson('design_system.json'),
      apiSpec: readJson('api_spec.json'),
      schemaSql: readText('schema.sql'),
      securityAudit: readJson('security_audit.json'),
      seoMeta: readJson('seo_meta.json'),
      manifest: readJson('asset_manifest.json'),
      qaReport: readJson('qa_report.json'),
      uploadedFiles: listProjectUploads(dir, projectId, ver),
    };
  }

  public async createProject(input: {
    title: string;
    prompt: string;
    presetTier: Tier;
    runMode: RunMode;
    maxBudgetUsd: number;
    uploadBatchId?: string;
  }): Promise<ProjectRecord> {
    const id = `web-${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();
    const version = 'v1.0';
    const verDir = this.getVersionDir(id, version);
    for (const sub of ['assets/brand', 'assets/data', 'assets/uploads', 'src', 'prototype', 'dist', 'deploy', 'qa']) {
      fs.mkdirSync(path.join(verDir, sub), { recursive: true });
    }

    const uploadedFiles = input.uploadBatchId ? copyStagedUploadsToVersion(input.uploadBatchId, verDir, id, version) : [];

    const project: ProjectRecord = {
      id,
      title: input.title,
      prompt: input.prompt,
      presetTier: input.presetTier,
      runMode: input.runMode,
      state: 'INIT',
      activeVersion: version,
      versions: [
        {
          version,
          parentVersion: null,
          summary: 'Khởi tạo dự án Web từ ý tưởng Sếp Thành',
          touchedDepartments: ['01-product-ba'],
          preservedFiles: [],
          qaPassed: null,
          loadTimeMs: null,
          consoleErrors: 0,
          previewUrl: null,
          prototypeUrl: null,
          createdAt: now,
        },
      ],
      maxBudgetUsd: input.maxBudgetUsd,
      totalCostUsd: 0,
      totalTokens: 0,
      departmentCosts: emptyDeptCosts(),
      qaLoopCount: 0,
      maxQaLoops: MAX_QA_LOOPS,
      pendingGate: null,
      lastError: null,
      logs: [],
      uploadedFiles,
      createdAt: now,
      updatedAt: now,
      trashedAt: null,
    };

    this.projects.set(id, project);
    this.log(
      project,
      '07-production-growth',
      `Khởi tạo dự án Web "${input.title}" (${input.presetTier.toUpperCase()} · ${input.runMode} · ${uploadedFiles.length} tệp đính kèm · prompt ${input.prompt.length} ký tự)`
    );
    this.notify('onCreate', project, `Khởi tạo dự án mới (${input.presetTier.toUpperCase()} · ${input.runMode === 'step_by_step' ? 'Duyệt 3 cổng' : 'Tự chạy'}).`);
    this.wsHub.resetProjectAgents(id, 'Nhận dự án Web mới');
    this.emitAgent(project, '07-production-growth', 'working', `Nhạc trưởng điều phối ${version}`, 5);

    await this.runPhaseDiscovery(project);
    return project;
  }

  private pauseForBudget(project: ProjectRecord, resumeState: ProjectRecord['state']): void {
    project.previousState = resumeState;
    project.state = 'PAUSED_BUDGET';
    project.pendingGate = 'PAUSED_BUDGET';
    this.log(project, '07-production-growth', `Chạm ngưỡng ngân sách $${project.totalCostUsd.toFixed(4)} / $${project.maxBudgetUsd.toFixed(2)}.`);
    this.notify('onAlert', project, `Chạm ngưỡng ngân sách $${project.totalCostUsd.toFixed(4)} / $${project.maxBudgetUsd.toFixed(2)} — chờ Sếp xử lý.`);
    this.emitAgent(project, '07-production-growth', 'waiting_ceo', 'Chạm ngân sách · Chờ duyệt', 50, 'PAUSED_BUDGET');
    this.saveIndex();
  }

  private async runPhaseDiscovery(project: ProjectRecord, revisionNote?: string): Promise<void> {
    const verDir = this.getVersionDir(project.id, project.activeVersion);
    project.state = 'DISCOVERY';
    project.pendingGate = null;
    this.emitAgent(project, '01-product-ba', 'working', 'Phân tích yêu cầu & sinh PRD JSON', 18);

    const res = await runProductBaAgent({
      versionDir: verDir,
      title: project.title,
      prompt: project.prompt,
      config: this.getDeptConfig(project, '01-product-ba'),
      revisionNote,
      uploadedAssets: project.uploadedFiles,
    });
    const over = this.trackUsage(project, '01-product-ba', res.promptTokens, res.completionTokens, res.costUsd);
    this.log(
      project,
      '01-product-ba',
      `[${res.usedModel} · ${res.skillsChars} chars skill] Hoàn tất prd.json${res.fallbackUsed && res.errorNote ? ` (${res.errorNote})` : ''}.`
    );
    this.emitAgent(project, '01-product-ba', 'passing_asset', 'Bàn giao prd.json sang UI/UX & Brand', 24, null, '02-uiux-brand');

    if (over) {
      this.pauseForBudget(project, 'DESIGN_ARCH');
      return;
    }

    if (project.runMode === 'step_by_step') {
      project.state = 'GATE_1';
      project.pendingGate = 'GATE_1';
      this.log(project, '07-production-growth', 'Chờ Sếp Thành duyệt Gate 1 (PRD & Sitemap).');
      this.notify('onGate', project, 'Chờ Sếp Thành duyệt Gate 1 (PRD & Sitemap).');
      this.wsHub.emitProjectAlert({
        projectId: project.id,
        activeGate: 'GATE_1',
        message: `Gate 1 chờ duyệt: PRD "${project.title}"`,
        costUsd: project.totalCostUsd,
      });
      this.saveIndex();
      return;
    }

    await this.runPhaseDesignArch(project);
  }

  private async runPhaseDesignArch(project: ProjectRecord): Promise<void> {
    const ver = project.activeVersion;
    const verDir = this.getVersionDir(project.id, ver);
    const prd = JSON.parse(fs.readFileSync(path.join(verDir, 'prd.json'), 'utf8')) as Prd;
    project.state = 'DESIGN_ARCH';
    project.pendingGate = null;

    // Agent 02: UI/UX & Brand (Nano Banana + 10 UI/UX skills)
    this.emitAgent(project, '02-uiux-brand', 'working', 'Tạo Design System & Ảnh Hero (Nano Banana)', 36);
    const uxRes = await runUiUxBrandAgent({
      versionDir: verDir,
      version: ver,
      prd,
      config: this.getDeptConfig(project, '02-uiux-brand'),
      rawPrompt: project.prompt,
      uploadedAssets: project.uploadedFiles,
    });
    this.trackUsage(project, '02-uiux-brand', uxRes.promptTokens, uxRes.completionTokens, uxRes.costUsd);
    this.log(project, '02-uiux-brand', `[${uxRes.usedModel} · ${uxRes.skillsChars} chars skill] design_system.json (${uxRes.designSystem.mood}) · ${uxRes.imageNote}`);
    this.emitAgent(project, '02-uiux-brand', 'passing_asset', 'Bàn giao Design System sang Backend & Frontend', 42, null, '03-frontend-web3d');

    // Agent 04: Backend & DB
    this.emitAgent(project, '04-backend-db', 'working', 'Sinh schema.sql, api_spec.json & dữ liệu seed', 48);
    const beRes = await runBackendDbAgent({ versionDir: verDir, version: ver, prd, config: this.getDeptConfig(project, '04-backend-db') });
    this.trackUsage(project, '04-backend-db', beRes.promptTokens, beRes.completionTokens, beRes.costUsd);
    this.log(project, '04-backend-db', `[${beRes.usedModel} · ${beRes.skillsChars} chars skill] Hoàn tất ${beRes.createdFiles.join(', ')}.`);
    this.emitAgent(project, '04-backend-db', 'passing_asset', 'Bàn giao API Data sang Frontend', 52, null, '03-frontend-web3d');

    // Agent 03: Wireframe / Prototype for Gate 2
    this.emitAgent(project, '03-frontend-web3d', 'working', 'Build Wireframe Prototype (esbuild)', 56);
    const feRes = await runFrontendWebAgent({
      versionDir: verDir,
      prd,
      designSystem: uxRes.designSystem,
      config: this.getDeptConfig(project, '03-frontend-web3d'),
      mode: 'prototype',
    });
    this.trackUsage(project, '03-frontend-web3d', feRes.promptTokens, feRes.completionTokens, feRes.costUsd);

    const verNode = project.versions.find((v) => v.version === ver);
    if (verNode) {
      verNode.prototypeUrl = `/web-studio-builds/${project.id}/${ver}/prototype/index.html`;
      for (const d of ['02-uiux-brand', '04-backend-db', '03-frontend-web3d'] as DepartmentId[]) {
        if (!verNode.touchedDepartments.includes(d)) verNode.touchedDepartments.push(d);
      }
    }
    this.log(project, '03-frontend-web3d', `Build Prototype thành công (${Math.round(feRes.bundle.bundleBytes / 1024)} KB).`);
    this.emitAgent(project, '03-frontend-web3d', 'done', 'Sẵn sàng bản Prototype', 60);

    if (project.runMode === 'step_by_step') {
      project.state = 'GATE_2';
      project.pendingGate = 'GATE_2';
      this.log(project, '07-production-growth', 'Chờ Sếp Thành duyệt Gate 2 (Design System & Prototype).');
      this.notify('onGate', project, 'Chờ Sếp Thành duyệt Gate 2 (Design System & Prototype).');
      this.wsHub.emitProjectAlert({
        projectId: project.id,
        activeGate: 'GATE_2',
        message: `Gate 2 chờ duyệt: Design & Prototype "${project.title}"`,
        costUsd: project.totalCostUsd,
      });
      this.saveIndex();
      return;
    }

    await this.runPhaseFullBuildAndQa(project);
  }

  private async runPhaseFullBuildAndQa(project: ProjectRecord, onlyDepts?: DepartmentId[], revisionNote?: string): Promise<void> {
    const ver = project.activeVersion;
    const verDir = this.getVersionDir(project.id, ver);
    const shouldRun = (d: DepartmentId) => !onlyDepts || onlyDepts.includes(d);

    let prd = JSON.parse(fs.readFileSync(path.join(verDir, 'prd.json'), 'utf8')) as Prd;
    project.state = 'FULL_BUILD';
    project.pendingGate = null;

    if (shouldRun('01-product-ba') && onlyDepts) {
      this.emitAgent(project, '01-product-ba', 'working', 'Cập nhật PRD theo ghi chú Sếp Thành', 62);
      const r = await runProductBaAgent({
        versionDir: verDir,
        title: project.title,
        prompt: project.prompt,
        config: this.getDeptConfig(project, '01-product-ba'),
        revisionNote,
      });
      prd = r.prd;
      this.trackUsage(project, '01-product-ba', r.promptTokens, r.completionTokens, r.costUsd);
      this.emitAgent(project, '01-product-ba', 'done', 'Cập nhật PRD hoàn tất', 64);
    }

    let ds: DesignSystem;
    if (shouldRun('02-uiux-brand') && onlyDepts) {
      this.emitAgent(project, '02-uiux-brand', 'working', 'Cập nhật Design Tokens & Ảnh Hero (Nano Banana)', 66);
      const ux = await runUiUxBrandAgent({
        versionDir: verDir,
        version: ver,
        prd,
        config: this.getDeptConfig(project, '02-uiux-brand'),
        revisionNote,
        rawPrompt: project.prompt,
        uploadedAssets: project.uploadedFiles,
      });
      ds = ux.designSystem;
      this.trackUsage(project, '02-uiux-brand', ux.promptTokens, ux.completionTokens, ux.costUsd);
      this.log(project, '02-uiux-brand', `[${ux.usedModel} · ${ux.skillsChars} chars skill] Cập nhật mood=${ux.designSystem.mood} · ${ux.imageNote}`);
      this.emitAgent(project, '02-uiux-brand', 'passing_asset', 'Chuyển token mới sang Frontend', 68, null, '03-frontend-web3d');
    } else {
      ds = JSON.parse(fs.readFileSync(path.join(verDir, 'design_system.json'), 'utf8')) as DesignSystem;
    }

    if (shouldRun('04-backend-db') && onlyDepts) {
      this.emitAgent(project, '04-backend-db', 'working', 'Cập nhật schema.sql & API data', 70);
      const be = await runBackendDbAgent({ versionDir: verDir, version: ver, prd, config: this.getDeptConfig(project, '04-backend-db') });
      this.trackUsage(project, '04-backend-db', be.promptTokens, be.completionTokens, be.costUsd);
      this.log(project, '04-backend-db', `[${be.usedModel} · ${be.skillsChars} chars skill] Cập nhật ${be.createdFiles.join(', ')}.`);
      this.emitAgent(project, '04-backend-db', 'done', 'Cập nhật Backend/DB hoàn tất', 72);
    }

    // Frontend full production bundle (Antigravity Master 7-in-1 + Nano Banana -> fallback Gemini API)
    const feCfg = this.getDeptConfig(project, '03-frontend-web3d');
    const uxCfg = this.getDeptConfig(project, '02-uiux-brand');
    let usedAntigravityMaster = false;
    const useNanoBananaImages =
      (uxCfg.provider === 'antigravity' && uxCfg.modelId === 'antigravity-banana') ||
      uxCfg.provider === 'nano-banana';

    try {
      if (shouldRun('03-frontend-web3d') || !onlyDepts) {
        if (feCfg.provider === 'antigravity' && isAntigravityAvailable()) {
          this.emitAgent(project, '03-frontend-web3d', 'working', 'Antigravity Master (7-in-1) đang thiết kế & code...', 74);
          const agyRes = await runAntigravityWebBuild({
            projectId: project.id,
            projectTitle: project.title,
            version: ver,
            versionDir: verDir,
            prompt: project.prompt,
            prd,
            designSystem: ds,
            modelId: feCfg.modelId,
            mode: revisionNote ? 'revise' : 'full',
            revisionNote,
            uploadedAssets: project.uploadedFiles,
            useNanoBananaImages,
            onProgress: (msg) => {
              this.emitAgent(project, '03-frontend-web3d', 'working', msg, 77);
              this.log(project, '03-frontend-web3d', msg);
            },
          });
          if (agyRes.ok) {
            usedAntigravityMaster = true;
            this.log(
              project,
              '03-frontend-web3d',
              `[${agyRes.usedModel}] Hoàn tất trong ${Math.round(agyRes.elapsedMs / 1000)}s · Files: ${agyRes.generatedFiles.join(', ')}${agyRes.errorNote ?? ''}`
            );
          } else {
            this.log(
              project,
              '03-frontend-web3d',
              `Antigravity Master không hoàn tất (${agyRes.errorNote ?? 'unknown'}) → tự động fallback sang Gemini API.`
            );
          }
        }

        if (!usedAntigravityMaster) {
          this.emitAgent(project, '03-frontend-web3d', 'working', 'Gemini đang thiết kế & code web Awwwards (17 skills)', 76);
          const fe = await runFrontendWebAgent({
            versionDir: verDir,
            prd,
            designSystem: ds,
            config: feCfg,
            mode: 'full',
            revisionNote,
            rawPrompt: project.prompt,
            uploadedAssets: project.uploadedFiles,
          });
          this.trackUsage(project, '03-frontend-web3d', fe.promptTokens, fe.completionTokens, fe.costUsd);
          if (!fe.bundle.ok) {
            project.lastError = fe.bundle.errors.join(' | ');
            this.log(project, '03-frontend-web3d', `Lỗi esbuild: ${project.lastError}`);
          } else {
            this.log(
              project,
              '03-frontend-web3d',
              `[${fe.usedModel} · ${fe.skillsChars} chars skill] Build dist/bundle.js (${Math.round(fe.bundle.bundleBytes / 1024)} KB) · ${fe.generatedByAi ? 'AI Custom Code' : 'Editorial Fallback'}.`
            );
          }
        }
        this.emitAgent(project, '03-frontend-web3d', 'passing_asset', 'Chuyển dist/ sang DevOps & QA', 80, null, '05-devops-security');
      }

      // Agent 05: DevOps & Security
      if (shouldRun('05-devops-security') || !onlyDepts) {
        this.emitAgent(project, '05-devops-security', 'working', 'Sinh Dockerfile, nginx.conf & audit bảo mật', 82);
        const ops = await runDevopsSecurityAgent({ versionDir: verDir, version: ver, prd, config: this.getDeptConfig(project, '05-devops-security') });
        this.trackUsage(project, '05-devops-security', ops.promptTokens, ops.completionTokens, ops.costUsd);
        this.log(project, '05-devops-security', `[${ops.usedModel} · ${ops.skillsChars} chars skill] Audit bảo mật: ${ops.passed ? 'PASS (0 lộ secret)' : 'CẢNH BÁO'}.`);
        this.emitAgent(project, '05-devops-security', 'done', ops.passed ? 'Deploy & Security OK' : 'Cần kiểm tra', 84);
      }

      // Agent 07: SEO pack
      if (shouldRun('07-production-growth') || !onlyDepts) {
        const seoFiles = generateSeoPack(verDir, prd, revisionNote);
        this.log(project, '07-production-growth', `Xuất SEO pack: ${seoFiles.join(', ')}.`);
      }

      const verNode = project.versions.find((v) => v.version === ver);
      if (verNode) verNode.previewUrl = `/web-studio-builds/${project.id}/${ver}/dist/index.html`;

      // QA Loop with STRICT 2-loop Circuit Breaker
      project.state = 'QA_LOOP';
      project.qaLoopCount = 0;
      const qaUrl = `${this.serverOrigin}/web-studio-builds/${project.id}/${ver}/dist/index.html`;

      for (let iter = 1; iter <= MAX_QA_LOOPS; iter++) {
        project.qaLoopCount = iter;
        this.emitAgent(project, '06-qa-automation', 'working', `Playwright Desktop+Mobile lượt ${iter}/${MAX_QA_LOOPS}`, 87 + iter * 3);
        const qaRes = await runQaAutomationAgent({ versionDir: verDir, previewUrl: qaUrl, iteration: iter });
        this.trackUsage(project, '06-qa-automation', qaRes.promptTokens, qaRes.completionTokens, qaRes.costUsd);

        if (verNode) {
          verNode.qaPassed = qaRes.report.passed;
          verNode.loadTimeMs = qaRes.report.loadTimeMs;
          verNode.consoleErrors = qaRes.report.consoleErrors.length + qaRes.report.pageErrors.length;
        }

        if (qaRes.report.passed) {
          this.log(project, '06-qa-automation', `QA PASS lượt ${iter}: ${qaRes.report.loadTimeMs}ms · Desktop & Mobile OK · 0 lỗi.`);
          this.emitAgent(project, '06-qa-automation', 'done', `PASS · ${qaRes.report.loadTimeMs}ms · 0 lỗi`, 94);
          break;
        }

        const bugSummary = qaRes.report.bugs.map((b) => b.message).join('; ').slice(0, 260);
        this.log(project, '06-qa-automation', `QA phát hiện lỗi lượt ${iter}/${MAX_QA_LOOPS}: ${bugSummary}`);

        if (iter >= MAX_QA_LOOPS) {
          project.state = 'BLOCKED_QA';
          project.pendingGate = 'BLOCKED_QA';
          project.lastError = bugSummary;
          this.log(project, '07-production-growth', `Circuit Breaker kích hoạt sau ${MAX_QA_LOOPS} vòng sửa lỗi — chờ Sếp Thành.`);
          this.notify('onAlert', project, `Circuit Breaker QA dừng ở ${MAX_QA_LOOPS}/${MAX_QA_LOOPS} vòng: ${bugSummary}`);
          this.emitAgent(project, '06-qa-automation', 'bug_fixing', `Dừng an toàn (${MAX_QA_LOOPS}/${MAX_QA_LOOPS})`, 90, 'BLOCKED_QA', '03-frontend-web3d');
          this.wsHub.emitProjectAlert({
            projectId: project.id,
            activeGate: 'BLOCKED_QA',
            message: `Circuit Breaker QA (${MAX_QA_LOOPS} vòng): "${project.title}" cần Sếp Thành duyệt`,
            costUsd: project.totalCostUsd,
          });
          this.saveIndex();
          return;
        }

        this.emitAgent(project, '03-frontend-web3d', 'bug_fixing', `Tự sửa lỗi QA (${iter}/${MAX_QA_LOOPS})`, 88, null, '06-qa-automation');
        this.emitAgent(project, '06-qa-automation', 'bug_fixing', `Báo lỗi cho Frontend`, 88, null, '03-frontend-web3d');
        if (usedAntigravityMaster && isAntigravityAvailable()) {
          const fixRes = await runAntigravityWebBuild({
            projectId: project.id,
            projectTitle: project.title,
            version: ver,
            versionDir: verDir,
            prompt: project.prompt,
            prd,
            designSystem: ds,
            modelId: feCfg.modelId,
            mode: 'revise',
            revisionNote: revisionNote || 'Sửa triệt để các lỗi Playwright QA',
            qaBugs: bugSummary,
            uploadedAssets: project.uploadedFiles,
            useNanoBananaImages: false,
          });
          if (!fixRes.ok) {
            await runFrontendWebAgent({
              versionDir: verDir,
              prd,
              designSystem: ds,
              config: feCfg,
              mode: 'full',
              revisionNote,
              qaBugs: bugSummary,
              rawPrompt: project.prompt,
              uploadedAssets: project.uploadedFiles,
            });
          }
        } else {
          await runFrontendWebAgent({
            versionDir: verDir,
            prd,
            designSystem: ds,
            config: feCfg,
            mode: 'full',
            revisionNote,
            qaBugs: bugSummary,
            rawPrompt: project.prompt,
            uploadedAssets: project.uploadedFiles,
          });
        }
      }

      for (const d of DEPARTMENT_ORDER) {
        if (d !== '07-production-growth') this.emitAgent(project, d, 'done', `Hoàn tất ${ver}`, 100);
      }

      if (project.runMode === 'auto_pilot') {
        project.state = 'RELEASED';
        project.pendingGate = null;
        this.log(project, '07-production-growth', `Auto-Pilot phát hành hoàn tất ${ver}.`);
        this.notify('onRelease', project, `Auto-Pilot đã phát hành hoàn tất ${ver}.`);
        this.emitAgent(project, '07-production-growth', 'done', `Đã phát hành ${ver}`, 100);
        this.saveIndex();
        return;
      }

      project.state = 'GATE_3';
      project.pendingGate = 'GATE_3';
      this.log(project, '07-production-growth', `Chờ Sếp Thành nghiệm thu cuối tại Gate 3 (${ver}).`);
      this.notify('onGate', project, `Chờ Sếp Thành nghiệm thu cuối tại Gate 3 (${ver}).`);
      this.wsHub.emitProjectAlert({
        projectId: project.id,
        activeGate: 'GATE_3',
        message: `Gate 3 chờ duyệt: "${project.title}" (${ver})`,
        costUsd: project.totalCostUsd,
      });
      this.saveIndex();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const hasBuild = fs.existsSync(path.join(verDir, 'dist', 'index.html'));
      project.state = hasBuild ? 'GATE_3' : 'BLOCKED_QA';
      project.pendingGate = project.state;
      project.lastError = msg;
      this.log(project, '07-production-growth', `Khôi phục an toàn sau lỗi build/QA: ${msg}`);
      this.saveIndex();
      this.wsHub.emitProjectsChanged(project.id);
      throw err;
    }
  }

  public async handleGateDecision(
    projectId: string,
    input: {
      gate: 'GATE_1' | 'GATE_2' | 'GATE_3' | 'PAUSED_BUDGET' | 'BLOCKED_QA';
      decision: 'approve' | 'revise' | 'raise_budget' | 'continue_free' | 'abort';
      note?: string;
      newBudgetUsd?: number;
      prdPatch?: Record<string, unknown>;
    }
  ): Promise<ProjectRecord> {
    return this.withProjectLock(projectId, async () => {
      const project = this.projects.get(projectId);
      if (!project) throw new Error('Không tìm thấy dự án.');

      if (input.gate === 'PAUSED_BUDGET') {
        if (input.decision === 'raise_budget' && typeof input.newBudgetUsd === 'number') {
          project.maxBudgetUsd = Math.max(project.totalCostUsd + 0.5, input.newBudgetUsd);
        } else if (input.decision === 'continue_free') {
          project.presetTier = 'free';
        } else {
          this.deleteProjectUnsafe(projectId, { permanent: false, saveAssetsToLibrary: true });
          return project;
        }
        const next = project.previousState || 'DESIGN_ARCH';
        project.previousState = undefined;
        if (next === 'DESIGN_ARCH') await this.runPhaseDesignArch(project);
        else await this.runPhaseFullBuildAndQa(project);
        return project;
      }

      if (input.gate === 'BLOCKED_QA') {
        if (input.decision === 'approve') {
          project.state = 'GATE_3';
          project.pendingGate = 'GATE_3';
          this.saveIndex();
          return project;
        }
        await this.runPhaseFullBuildAndQa(project, ['03-frontend-web3d', '06-qa-automation'], input.note);
        return project;
      }

      if (input.gate === 'GATE_1') {
        if (input.decision === 'revise') {
          await this.runPhaseDiscovery(project, input.note || 'Chỉnh lại PRD');
          return project;
        }
        if (input.prdPatch) {
          const p = path.join(this.getVersionDir(project.id, project.activeVersion), 'prd.json');
          if (fs.existsSync(p)) {
            fs.writeFileSync(p, JSON.stringify({ ...JSON.parse(fs.readFileSync(p, 'utf8')), ...input.prdPatch }, null, 2), 'utf8');
          }
        }
        this.log(project, '07-production-growth', 'Sếp Thành DUYỆT Gate 1 (PRD). Chuyển sang UI/UX, Backend & Prototype.');
        await this.runPhaseDesignArch(project);
        return project;
      }

      if (input.gate === 'GATE_2') {
        if (input.decision === 'revise') {
          await this.runPhaseDesignArch(project);
          return project;
        }
        this.log(project, '07-production-growth', 'Sếp Thành DUYỆT Gate 2 (Prototype). Bắt đầu Full Build, DevOps, SEO & Playwright QA.');
        await this.runPhaseFullBuildAndQa(project);
        return project;
      }

      // GATE_3
      if (input.decision === 'approve') {
        project.state = 'RELEASED';
        project.pendingGate = null;
        this.log(project, '07-production-growth', `Sếp Thành ĐÃ PHÁT HÀNH ${project.activeVersion}!`);
        this.notify('onRelease', project, `Sếp Thành đã duyệt phát hành ${project.activeVersion}!`);
        this.wsHub.emitProjectAlert({ projectId: project.id, activeGate: null, message: `Đã phát hành "${project.title}" (${project.activeVersion})`, costUsd: project.totalCostUsd });
        this.saveIndex();
        return project;
      }
      if (input.decision === 'revise' && input.note) {
        return this.reviseProjectUnsafe(projectId, input.note);
      }
      return project;
    });
  }

  public async reviseProject(projectId: string, instruction: string, forceDepartments?: DepartmentId[]): Promise<ProjectRecord> {
    return this.withProjectLock(projectId, () => this.reviseProjectUnsafe(projectId, instruction, forceDepartments));
  }

  private async reviseProjectUnsafe(projectId: string, instruction: string, forceDepartments?: DepartmentId[]): Promise<ProjectRecord> {
    const project = this.projects.get(projectId);
    if (!project) throw new Error('Không tìm thấy dự án.');

    const parentVersion = project.activeVersion;
    const parentDir = this.getVersionDir(project.id, parentVersion);
    const newVersion = nextMinorVersion(project.versions);
    const newDir = this.getVersionDir(project.id, newVersion);

    copyDir(parentDir, newDir);
    const impacted = classifyImpactedWebDepartments(instruction, forceDepartments);
    const allFiles = listFilesRelative(newDir);
    const preservedFiles = allFiles.filter((f) => {
      if ((f === 'schema.sql' || f === 'api_spec.json' || f.startsWith('assets/data/')) && !impacted.includes('04-backend-db')) return true;
      if ((f.startsWith('deploy/') || f === 'security_audit.json') && !impacted.includes('05-devops-security')) return true;
      if ((f === 'design_system.json' || f.startsWith('assets/brand/')) && !impacted.includes('02-uiux-brand')) return true;
      if (f === 'prd.json' && !impacted.includes('01-product-ba')) return true;
      return false;
    });

    project.state = 'REVISION';
    project.pendingGate = null;
    project.activeVersion = newVersion;
    project.versions.push({
      version: newVersion,
      parentVersion,
      summary: `Surgical Revision: ${instruction}`,
      revisionPrompt: instruction,
      touchedDepartments: impacted,
      preservedFiles,
      qaPassed: null,
      loadTimeMs: null,
      consoleErrors: 0,
      previewUrl: `/web-studio-builds/${project.id}/${newVersion}/dist/index.html`,
      prototypeUrl: `/web-studio-builds/${project.id}/${newVersion}/prototype/index.html`,
      createdAt: new Date().toISOString(),
    });

    this.log(
      project,
      '07-production-growth',
      `Surgical Revision ${parentVersion} → ${newVersion}: chỉ chạy [${impacted.join(', ')}], giữ nguyên ${preservedFiles.length} file.`
    );
    this.notify('onRevision', project, `Surgical Revision ${parentVersion} → ${newVersion}: "${instruction}" (chỉ chạy ${impacted.length} phòng, giữ nguyên ${preservedFiles.length} file).`);
    await this.runPhaseFullBuildAndQa(project, impacted, instruction);
    return project;
  }

  public rollbackProject(projectId: string, version: string): ProjectRecord {
    const project = this.projects.get(projectId);
    if (!project) throw new Error('Không tìm thấy dự án.');
    const found = project.versions.find((v) => v.version === version);
    if (!found) throw new Error(`Không tìm thấy phiên bản ${version}.`);
    const prev = project.activeVersion;
    project.activeVersion = version;
    project.state = found.qaPassed ? 'GATE_3' : 'RELEASED';
    project.pendingGate = found.qaPassed ? 'GATE_3' : null;
    this.log(project, '07-production-growth', `Rollback từ ${prev} về ${version}.`);
    this.emitAgent(project, '07-production-growth', 'done', `Đã khôi phục ${version}`, 100);
    this.saveIndex();
    return project;
  }

  public deleteProject(projectId: string, options: { permanent?: boolean; saveAssetsToLibrary?: boolean }): { deleted: boolean; permanent: boolean; savedAssets: number } {
    if (this.activeProjectLocks.has(projectId)) {
      throw new ProjectLockError('Dự án này đang được xử lý, vui lòng đợi xong rồi xóa. Các dự án khác vẫn xóa bình thường.');
    }
    return this.deleteProjectUnsafe(projectId, options);
  }

  private deleteProjectUnsafe(projectId: string, options: { permanent?: boolean; saveAssetsToLibrary?: boolean }): { deleted: boolean; permanent: boolean; savedAssets: number } {
    const project = this.projects.get(projectId);
    if (!project) throw new Error('Không tìm thấy dự án.');

    let savedAssets = 0;
    if (options.saveAssetsToLibrary) {
      const srcAssets = path.join(this.getVersionDir(project.id, project.activeVersion), 'assets');
      if (fs.existsSync(srcAssets)) {
        const dest = path.join(COMPANY_ASSETS_DIR, `${project.id}-${project.activeVersion}`);
        copyDir(srcAssets, dest);
        savedAssets = listFilesRelative(dest).length;
        project.savedAssetsToLibrary = true;
        const existingLib = fs.existsSync(COMPANY_ASSETS_INDEX)
          ? (JSON.parse(fs.readFileSync(COMPANY_ASSETS_INDEX, 'utf8')) as Array<Record<string, unknown>>)
          : [];
        existingLib.unshift({
          libraryId: `${project.id}-${project.activeVersion}`,
          projectTitle: project.title,
          version: project.activeVersion,
          assetCount: savedAssets,
          files: listFilesRelative(dest),
          savedAt: new Date().toISOString(),
        });
        fs.writeFileSync(COMPANY_ASSETS_INDEX, JSON.stringify(existingLib, null, 2), 'utf8');
      }
    }

    if (options.permanent) {
      const dir = path.join(WORKSPACES_ROOT, project.id);
      if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
      this.projects.delete(project.id);
      this.saveIndex();
      return { deleted: true, permanent: true, savedAssets };
    }

    project.previousState = project.state;
    project.state = 'TRASHED';
    project.trashedAt = new Date().toISOString();
    project.pendingGate = null;
    this.log(project, '07-production-growth', `Chuyển vào Thùng rác (lưu ${savedAssets} asset vào Thư viện công ty).`);
    this.saveIndex();
    return { deleted: true, permanent: false, savedAssets };
  }

  public restoreProject(projectId: string): ProjectRecord {
    const project = this.projects.get(projectId);
    if (!project) throw new Error('Không tìm thấy dự án.');
    project.state = project.previousState && project.previousState !== 'TRASHED' ? project.previousState : 'RELEASED';
    project.pendingGate =
      project.state === 'GATE_1' ||
      project.state === 'GATE_2' ||
      project.state === 'GATE_3' ||
      project.state === 'PAUSED_BUDGET' ||
      project.state === 'BLOCKED_QA'
        ? project.state
        : null;
    project.trashedAt = null;
    project.previousState = undefined;
    this.log(project, '07-production-growth', `Khôi phục từ Thùng rác → ${project.state}.`);
    this.saveIndex();
    return project;
  }

  public listCompanyAssets(): Array<Record<string, unknown>> {
    if (!fs.existsSync(COMPANY_ASSETS_INDEX)) return [];
    try {
      return JSON.parse(fs.readFileSync(COMPANY_ASSETS_INDEX, 'utf8')) as Array<Record<string, unknown>>;
    } catch {
      return [];
    }
  }
}
