export type Tier = 'free' | 'medium' | 'high' | 'paid';

export type DepartmentId =
  | '01-product-ba'
  | '02-uiux-brand'
  | '03-frontend-web3d'
  | '04-backend-db'
  | '05-devops-security'
  | '06-qa-automation'
  | '07-production-growth';

export type ProviderId = 'antigravity' | 'gemini' | 'nano-banana' | 'free-local';

export type SecretKeyName =
  | 'gemini'
  | 'imageGen'
  | 'zaloBotToken';

export type AgentStatus =
  | 'idle'
  | 'working'
  | 'passing_asset'
  | 'bug_fixing'
  | 'waiting_ceo'
  | 'done';

export type AgentActivity =
  | 'typing'
  | 'thinking'
  | 'communicating'
  | 'celebrating'
  | 'resting';

export type GateId = 'GATE_1' | 'GATE_2' | 'GATE_3' | 'PAUSED_BUDGET' | 'BLOCKED_QA';

export type ProjectState =
  | 'INIT'
  | 'DISCOVERY'
  | 'GATE_1'
  | 'DESIGN_ARCH'
  | 'GATE_2'
  | 'FULL_BUILD'
  | 'QA_LOOP'
  | 'GATE_3'
  | 'RELEASED'
  | 'REVISION'
  | 'TRASHED'
  | 'PAUSED_BUDGET'
  | 'BLOCKED_QA';

export type RunMode = 'step_by_step' | 'auto_pilot';

export interface DepartmentMeta {
  id: DepartmentId;
  index: number;
  agentId: string;
  label: string;
  shortLabel: string;
  roomNode: string;
  cardTitle: string;
  anchor: [number, number, number];
  modelTier: 'strong' | 'light';
  roleSummary: string;
  accent: string;
}

export const DEPARTMENT_ORDER: readonly DepartmentId[] = [
  '01-product-ba',
  '02-uiux-brand',
  '03-frontend-web3d',
  '04-backend-db',
  '05-devops-security',
  '06-qa-automation',
  '07-production-growth',
] as const;

export const DEPARTMENT_META: Record<DepartmentId, DepartmentMeta> = {
  '01-product-ba': {
    id: '01-product-ba',
    index: 1,
    agentId: 'ws-agent-01-ba',
    label: 'Phòng Product & BA',
    shortLabel: 'Product/BA',
    roomNode: 'ws-ba',
    cardTitle: '1. PRODUCT & BA',
    anchor: [-9.77, 1.6, -8.03],
    modelTier: 'strong',
    roleSummary: 'Phân tích yêu cầu, PRD, sitemap & định giá',
    accent: '#2563eb',
  },
  '02-uiux-brand': {
    id: '02-uiux-brand',
    index: 2,
    agentId: 'ws-agent-02-ux',
    label: 'Phòng UI/UX & Brand',
    shortLabel: 'UI/UX',
    roomNode: 'ws-ux',
    cardTitle: '2. UI/UX & BRAND',
    anchor: [-2.99, 1.8, -8.25],
    modelTier: 'strong',
    roleSummary: 'Design System, tokens, logo SVG & visual hero',
    accent: '#8b5cf6',
  },
  '03-frontend-web3d': {
    id: '03-frontend-web3d',
    index: 3,
    agentId: 'ws-agent-03-fe',
    label: 'Phòng Frontend & Web 3D',
    shortLabel: 'Frontend',
    roomNode: 'ws-fe',
    cardTitle: '3. FRONTEND & WEB 3D',
    anchor: [8.51, 2.2, -9.09],
    modelTier: 'strong',
    roleSummary: 'Code HTML/CSS/JS, esbuild bundle & tương tác',
    accent: '#0891b2',
  },
  '04-backend-db': {
    id: '04-backend-db',
    index: 4,
    agentId: 'ws-agent-04-be',
    label: 'Phòng Backend & Database',
    shortLabel: 'Backend/DB',
    roomNode: 'ws-be',
    cardTitle: '4. BACKEND & DATABASE',
    anchor: [-8.85, 1.6, 6.77],
    modelTier: 'strong',
    roleSummary: 'OpenAPI spec, PostgreSQL schema & migration',
    accent: '#059669',
  },
  '05-devops-security': {
    id: '05-devops-security',
    index: 5,
    agentId: 'ws-agent-05-ops',
    label: 'Phòng DevOps & Security',
    shortLabel: 'DevOps',
    roomNode: 'ws-ops',
    cardTitle: '5. DEVOPS & SECURITY',
    anchor: [7.89, 2.4, -1.9],
    modelTier: 'light',
    roleSummary: 'Dockerfile, CI/CD, security headers & audit',
    accent: '#d97706',
  },
  '06-qa-automation': {
    id: '06-qa-automation',
    index: 6,
    agentId: 'ws-agent-06-qa',
    label: 'Phòng Web QA & Automation',
    shortLabel: 'QA Auto',
    roomNode: 'ws-qa',
    cardTitle: '6. WEB QA & AUTOMATION',
    anchor: [2.66, 1.5, 8.03],
    modelTier: 'light',
    roleSummary: 'Playwright Desktop/Mobile, console & overflow',
    accent: '#dc2626',
  },
  '07-production-growth': {
    id: '07-production-growth',
    index: 7,
    agentId: 'ws-agent-07-prod',
    label: 'Phòng Production, SEO & Growth',
    shortLabel: 'Prod/SEO',
    roomNode: 'ws-seo',
    cardTitle: '7. CONTENT, SEO & GROWTH',
    anchor: [10.4, 1.7, 6.77],
    modelTier: 'light',
    roleSummary: 'Nhạc trưởng State Machine, SEO & Version Tree',
    accent: '#b48322',
  },
};

export const SHORT_TIER_LABELS: Record<Tier, string> = {
  free: 'Free',
  medium: 'Trung',
  high: 'Cao',
  paid: 'Trả phí',
};

export const FULL_TIER_LABELS: Record<Tier, string> = {
  free: 'Free · Miễn phí ($0)',
  medium: 'Trung · Tiêu chuẩn',
  high: 'Cao · Chuyên sâu',
  paid: 'Trả phí · Ultra Master',
};

export const STATUS_LABELS: Record<AgentStatus, string> = {
  idle: 'Sẵn sàng',
  working: 'Đang làm',
  passing_asset: 'Chuyển giao',
  bug_fixing: 'Sửa lỗi',
  waiting_ceo: 'Chờ Sếp duyệt',
  done: 'Hoàn tất',
};

export const STATE_LABELS: Record<ProjectState, string> = {
  INIT: 'Khởi tạo',
  DISCOVERY: 'Phân tích PRD',
  GATE_1: 'Chờ Gate 1 (PRD)',
  DESIGN_ARCH: 'Thiết kế & DB',
  GATE_2: 'Chờ Gate 2 (Prototype)',
  FULL_BUILD: 'Đang build bản full',
  QA_LOOP: 'Đang kiểm thử QA',
  GATE_3: 'Chờ Gate 3 (Nghiệm thu)',
  RELEASED: 'Đã phát hành',
  REVISION: 'Đang chỉnh sửa',
  TRASHED: 'Trong thùng rác',
  PAUSED_BUDGET: 'Tạm dừng (Ngân sách)',
  BLOCKED_QA: 'Dừng QA (2/2 vòng)',
};

export const GATE_BADGE_TEXT: Record<GateId, string> = {
  GATE_1: 'G1',
  GATE_2: 'G2',
  GATE_3: 'G3',
  PAUSED_BUDGET: '$$',
  BLOCKED_QA: 'QA',
};

export const GATE_TITLE_MAP: Record<GateId, string> = {
  GATE_1: 'Gate 1 · Duyệt PRD & Sitemap',
  GATE_2: 'Gate 2 · Duyệt Prototype & Design System',
  GATE_3: 'Gate 3 · Nghiệm thu website hoàn chỉnh',
  PAUSED_BUDGET: 'Cảnh báo vượt hạn mức ngân sách',
  BLOCKED_QA: 'Circuit Breaker · QA chạm 2/2 vòng',
};

export const PROVIDER_LABELS: Record<ProviderId, string> = {
  antigravity: 'Antigravity Master (7-in-1 · Full Skills + Nano Banana)',
  gemini: 'Google Gemini (4 Neon / Helium / Carbon / 3 Flash)',
  'nano-banana': 'Nano Banana (Tạo ảnh Gemini)',
  'free-local': 'Offline Fallback ($0)',
};

export interface CuratedModelOption {
  id: string;
  label: string;
}

export const CURATED_MODELS_BY_PROVIDER: Record<ProviderId, CuratedModelOption[]> = {
  antigravity: [
    { id: 'antigravity-pro', label: 'Antigravity Master Pro (Full Skills · Cao/Trả phí)' },
    { id: 'antigravity-flash', label: 'Antigravity Master Flash (Nhanh · Tiêu chuẩn)' },
    { id: 'antigravity-banana', label: 'Antigravity + Nano Banana (Sinh ảnh & UI/UX)' },
    { id: 'antigravity-flash-lite', label: 'Antigravity Flash Lite (Siêu nhanh)' },
  ],
  gemini: [
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Flagship · Trả phí)' },
    { id: 'gemini-4-helium', label: 'Gemini 4 Helium (Chuyên sâu · Cao)' },
    { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Cân bằng · Trung)' },
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Nhanh · Tối ưu)' },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
    { id: 'gemini-3-flash-preview', label: 'Gemini 3 Flash (Hỗ trợ Free Tier)' },
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Hỗ trợ Free Tier)' },
    { id: 'gemini-3.1-flash-lite', label: 'Gemini 3.1 Flash-Lite (Hỗ trợ Free Tier)' },
    { id: 'gemini-3.1-pro-preview', label: 'Gemini 3.1 Pro' },
  ],
  'nano-banana': [
    { id: 'gemini-nano-banana-3', label: 'Nano Banana 3 (Mới nhất · Ultra)' },
    { id: 'gemini-nano-banana-2.1', label: 'Nano Banana 2.1 (Cao · Sắc nét)' },
    { id: 'gemini-3.1-flash-image', label: 'Nano Banana 2 (Tiêu chuẩn)' },
    { id: 'gemini-3.1-flash-lite-image', label: 'Nano Banana 2 Lite (Nhanh)' },
    { id: 'gemini-3-pro-image', label: 'Nano Banana Pro (Studio Pro)' },
    { id: 'gemini-2.5-flash-image', label: 'Nano Banana Classic' },
  ],
  'free-local': [
    { id: 'free-local-fallback', label: 'Offline Fallback ($0)' },
  ],
};

export const SECRET_KEY_META: Record<SecretKeyName, { label: string; hint: string }> = {
  gemini: { label: 'Gemini API Key (Dùng cho cả 7 Agent)', hint: 'AIza... hoặc AQ.A...' },
  imageGen: { label: 'Nano Banana Key (tùy chọn — mặc định chung Gemini Key)', hint: 'Để trống nếu dùng chung Gemini API Key' },
  zaloBotToken: { label: 'Zalo Bot Token (Thư ký)', hint: '1966174...:SpRNF...' },
};

export interface DepartmentConfig {
  department: DepartmentId;
  tier: Tier;
  provider: ProviderId;
  modelId: string;
  fallbackModelId: string;
  temperature: number;
  maxTokens: number;
  customBaseUrl?: string;
  enabledSkillIds: string[];
}

export interface StudioSettings {
  globalPreset: Tier;
  defaultBudgetUsd: number;
  departments: Record<DepartmentId, DepartmentConfig>;
}

export interface MaskedSecretStatus {
  hasKey?: boolean;
  configured?: boolean;
  masked: string;
}

export type MaskedSecretsMap = Record<SecretKeyName, MaskedSecretStatus>;

export interface SkillEntry {
  id: string;
  department: DepartmentId;
  tier: Tier;
  name: string;
  description: string;
  source: string;
  path: string;
  requiredTools: string[];
  modelHint: string;
  enabled: boolean;
  sanitized: boolean;
}

export interface WsEvent {
  projectId: string;
  agentId: string;
  department: DepartmentId;
  roomNode: string;
  status: AgentStatus;
  activity?: AgentActivity;
  currentTask: string;
  activeGate: GateId | null;
  progress: number;
  costUsd: number;
  targetDepartment?: DepartmentId;
  timestamp: string;
}

export interface VersionNode {
  version: string;
  parentVersion: string | null;
  summary: string;
  revisionPrompt?: string;
  touchedDepartments: DepartmentId[];
  preservedFiles: string[];
  qaPassed: boolean | null;
  loadTimeMs: number | null;
  consoleErrors: number;
  previewUrl: string | null;
  prototypeUrl: string | null;
  createdAt: string;
}

export interface DepartmentCost {
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  calls: number;
}

export interface UploadedAssetMeta {
  name: string;
  path: string;
  kind: 'image' | 'video' | 'audio' | 'model3d' | 'font' | 'data';
  mimeType: string;
  bytes: number;
  url: string;
  textSnippet?: string;
}

export interface ProjectRecord {
  id: string;
  title: string;
  prompt: string;
  presetTier: Tier;
  runMode: RunMode;
  state: ProjectState;
  previousState?: ProjectState;
  activeVersion: string;
  versions: VersionNode[];
  maxBudgetUsd: number;
  totalCostUsd: number;
  totalTokens: number;
  departmentCosts: Record<DepartmentId, DepartmentCost>;
  qaLoopCount: number;
  maxQaLoops: number;
  pendingGate: GateId | null;
  lastError: string | null;
  logs: Array<{ timestamp: string; department: DepartmentId; message: string }>;
  uploadedFiles?: UploadedAssetMeta[];
  createdAt: string;
  updatedAt: string;
  trashedAt?: string | null;
  savedAssetsToLibrary?: boolean;
}

export interface QaReport {
  iteration: number;
  passed: boolean;
  browserEngine: string;
  urlTested: string;
  loadTimeMs: number;
  desktopOverflow: boolean;
  mobileOverflow: boolean;
  headingCount: number;
  interactiveTested: string[];
  consoleErrors: string[];
  pageErrors: string[];
  failedRequests: string[];
  screenshots: string[];
  bugs: Array<{ severity: string; message: string; targetDepartment: DepartmentId }>;
  timestamp: string;
}

export interface ProjectArtifacts {
  version: string;
  prd: Record<string, unknown> | null;
  designSystem: {
    mood: string;
    colors: Record<string, string>;
    typography: Record<string, string>;
    logoPath: string;
    heroVisualPath: string;
  } | null;
  apiSpec: Record<string, unknown> | null;
  schemaSql: string | null;
  securityAudit: Record<string, unknown> | null;
  seoMeta: Record<string, unknown> | null;
  manifest: {
    version: string;
    generatedAt: string;
    entries: Record<
      string,
      {
        id: string;
        type: string;
        path: string;
        mimeType: string;
        bytes: number;
        producedBy: DepartmentId;
        tier: Tier;
        description: string;
      }
    >;
  } | null;
  qaReport: QaReport | null;
}

export interface CompanyAssetEntry {
  libraryId: string;
  projectTitle: string;
  version: string;
  assetCount: number;
  files: string[];
  savedAt: string;
}

export type ZaloEventKind = 'onCreate' | 'onGate' | 'onRelease' | 'onRevision' | 'onAlert';

export interface ZaloStatusResponse {
  ok: boolean;
  hasToken: boolean;
  maskedToken: string;
  online: boolean;
  pollingActive: boolean;
  lastPollAt: string | null;
  lastPollError: string | null;
  botInfo: {
    id: string;
    account_name: string;
    display_name: string;
    account_type?: string;
    can_join_groups?: boolean;
  } | null;
  config: {
    enabled: boolean;
    pollingEnabled: boolean;
    autoReportEvents: Record<ZaloEventKind, boolean>;
    chatIds: Array<{ id: string; displayName: string; chatType: string; lastSeenAt: string }>;
    sentHistory: Array<{
      timestamp: string;
      chatId: string;
      kind: string;
      preview: string;
      ok: boolean;
      error?: string;
    }>;
  };
  reportPreview: string;
}

export interface PayrollEmployee {
  department: DepartmentId;
  name: string;
  title: string;
  avatarEmoji: string;
  accent: string;
  baseSalaryVnd: number;
  paidThisCycle: boolean;
  lastPaidAt: string | null;
  lastBonusVnd: number;
  totalReceivedVnd: number;
  payCount: number;
}

export interface PayrollHistoryEntry {
  id: string;
  departments: DepartmentId[];
  employeeNames: string[];
  baseTotalVnd: number;
  bonusTotalVnd: number;
  totalVnd: number;
  note: string;
  timestamp: string;
}

export interface PayrollState {
  cycleLabel: string;
  treasuryVnd: number;
  totalDisbursedVnd: number;
  employees: PayrollEmployee[];
  history: PayrollHistoryEntry[];
}

export interface PayrollPaidEvent {
  departments: DepartmentId[];
  employeeNames: string[];
  baseTotalVnd: number;
  bonusTotalVnd: number;
  totalVnd: number;
  note: string;
  timestamp: string;
}
