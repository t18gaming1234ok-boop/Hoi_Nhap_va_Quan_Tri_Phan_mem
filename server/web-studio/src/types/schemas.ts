import { z } from 'zod';

export const TierSchema = z.enum(['free', 'medium', 'high', 'paid']);
export type Tier = z.infer<typeof TierSchema>;

export const DepartmentIdSchema = z.enum([
  '01-product-ba',
  '02-uiux-brand',
  '03-frontend-web3d',
  '04-backend-db',
  '05-devops-security',
  '06-qa-automation',
  '07-production-growth',
]);
export type DepartmentId = z.infer<typeof DepartmentIdSchema>;

export const DEPARTMENT_ORDER: readonly DepartmentId[] = [
  '01-product-ba',
  '02-uiux-brand',
  '03-frontend-web3d',
  '04-backend-db',
  '05-devops-security',
  '06-qa-automation',
  '07-production-growth',
] as const;

export const DEPARTMENT_META: Record<
  DepartmentId,
  { agentId: string; label: string; shortLabel: string; roomNode: string; cardTitle: string; anchor: [number, number, number]; modelTier: 'strong' | 'light' }
> = {
  '01-product-ba': {
    agentId: 'ws-agent-01-ba',
    label: 'Phòng Product & BA',
    shortLabel: 'Product/BA',
    roomNode: 'ws-ba',
    cardTitle: '1. PRODUCT & BA',
    anchor: [-9.77, 1.6, -8.03],
    modelTier: 'strong',
  },
  '02-uiux-brand': {
    agentId: 'ws-agent-02-ux',
    label: 'Phòng UI/UX & Brand',
    shortLabel: 'UI/UX',
    roomNode: 'ws-ux',
    cardTitle: '2. UI/UX & BRAND',
    anchor: [-2.99, 1.8, -8.25],
    modelTier: 'strong',
  },
  '03-frontend-web3d': {
    agentId: 'ws-agent-03-fe',
    label: 'Phòng Frontend & Web 3D',
    shortLabel: 'Frontend',
    roomNode: 'ws-fe',
    cardTitle: '3. FRONTEND & WEB 3D',
    anchor: [8.51, 2.2, -9.09],
    modelTier: 'strong',
  },
  '04-backend-db': {
    agentId: 'ws-agent-04-be',
    label: 'Phòng Backend & Database',
    shortLabel: 'Backend/DB',
    roomNode: 'ws-be',
    cardTitle: '4. BACKEND & DATABASE',
    anchor: [-8.85, 1.6, 6.77],
    modelTier: 'strong',
  },
  '05-devops-security': {
    agentId: 'ws-agent-05-ops',
    label: 'Phòng DevOps & Security',
    shortLabel: 'DevOps',
    roomNode: 'ws-ops',
    cardTitle: '5. DEVOPS & SECURITY',
    anchor: [7.89, 2.4, -1.9],
    modelTier: 'light',
  },
  '06-qa-automation': {
    agentId: 'ws-agent-06-qa',
    label: 'Phòng Web QA & Automation',
    shortLabel: 'QA Auto',
    roomNode: 'ws-qa',
    cardTitle: '6. WEB QA & AUTOMATION',
    anchor: [2.66, 1.5, 8.03],
    modelTier: 'light',
  },
  '07-production-growth': {
    agentId: 'ws-agent-07-prod',
    label: 'Phòng Production, SEO & Growth',
    shortLabel: 'Prod/SEO',
    roomNode: 'ws-seo',
    cardTitle: '7. CONTENT, SEO & GROWTH',
    anchor: [10.4, 1.7, 6.77],
    modelTier: 'light',
  },
};

export const ProviderIdSchema = z.enum(['antigravity', 'gemini', 'nano-banana', 'free-local']);
export type ProviderId = z.infer<typeof ProviderIdSchema>;

export const DepartmentConfigSchema = z.object({
  department: DepartmentIdSchema,
  tier: TierSchema,
  provider: ProviderIdSchema,
  modelId: z.string().min(1).max(160),
  fallbackModelId: z.string().max(160).default('free-local-core-v1'),
  temperature: z.number().min(0).max(2).default(0.35),
  maxTokens: z.number().int().min(256).max(32768).default(4096),
  customBaseUrl: z.string().max(300).optional().default(''),
  enabledSkillIds: z.array(z.string()).default([]),
});
export type DepartmentConfig = z.infer<typeof DepartmentConfigSchema>;

export const StudioSettingsSchema = z.object({
  globalPreset: TierSchema,
  defaultBudgetUsd: z.number().min(0).max(1000).default(2.0),
  departments: z.record(DepartmentIdSchema, DepartmentConfigSchema),
});
export type StudioSettings = z.infer<typeof StudioSettingsSchema>;

export const SecretKeyNameSchema = z.enum([
  'gemini',
  'imageGen',
  'zaloBotToken',
]);
export type SecretKeyName = z.infer<typeof SecretKeyNameSchema>;

export const SkillEntrySchema = z.object({
  id: z.string(),
  department: DepartmentIdSchema,
  tier: TierSchema,
  name: z.string(),
  description: z.string(),
  source: z.string(),
  path: z.string(),
  requiredTools: z.array(z.string()),
  modelHint: z.string(),
  enabled: z.boolean(),
  sanitized: z.boolean(),
});
export type SkillEntry = z.infer<typeof SkillEntrySchema>;

export const PrdSchema = z.object({
  brandName: z.string().min(1),
  tagline: z.string().min(1),
  headline: z.string().min(1),
  subheadline: z.string().min(1),
  siteType: z.enum(['landing', 'saas', 'ecommerce', 'portfolio', 'corporate']),
  paletteMood: z.enum(['luxury-gold', 'navy-tech', 'emerald-eco', 'editorial-warm', 'midnight-dark']).default('luxury-gold'),
  primaryCta: z.string().min(1),
  secondaryCta: z.string().min(1),
  sections: z.array(z.string()).min(3),
  valueProps: z.array(z.object({ title: z.string(), description: z.string(), metric: z.string() })).min(3),
  services: z.array(z.object({ id: z.string(), category: z.string(), name: z.string(), description: z.string(), priceMonthly: z.number().nonnegative() })).min(3),
  pricingTiers: z.array(z.object({ name: z.string(), priceMonthly: z.number().nonnegative(), priceYearly: z.number().nonnegative(), features: z.array(z.string()), highlighted: z.boolean() })).min(3),
  faq: z.array(z.object({ q: z.string(), a: z.string() })).min(3),
  dataEntities: z.array(z.string()).min(2),
  estimatedCostUsd: z.number().min(0),
});
export type Prd = z.infer<typeof PrdSchema>;

export const DesignSystemSchema = z.object({
  mood: z.string(),
  colors: z.object({
    bg: z.string(),
    surface: z.string(),
    surfaceAlt: z.string(),
    ink: z.string(),
    muted: z.string(),
    accent: z.string(),
    accentStrong: z.string(),
    border: z.string(),
  }),
  typography: z.object({
    headingFont: z.string(),
    bodyFont: z.string(),
    radiusCard: z.string(),
    radiusPill: z.string(),
  }),
  logoPath: z.string(),
  heroVisualPath: z.string(),
});
export type DesignSystem = z.infer<typeof DesignSystemSchema>;

export const AssetManifestEntrySchema = z.object({
  id: z.string(),
  type: z.enum(['brand', 'data', 'deploy', 'seo', 'code']),
  path: z.string(),
  mimeType: z.string(),
  bytes: z.number().int().nonnegative(),
  producedBy: DepartmentIdSchema,
  tier: TierSchema,
  description: z.string(),
});

export const AssetManifestSchema = z.object({
  version: z.string(),
  generatedAt: z.string(),
  entries: z.record(z.string(), AssetManifestEntrySchema),
});
export type AssetManifest = z.infer<typeof AssetManifestSchema>;

export const QaBugSchema = z.object({
  severity: z.enum(['critical', 'high', 'medium', 'low']),
  message: z.string(),
  targetDepartment: DepartmentIdSchema,
});

export const QaReportSchema = z.object({
  iteration: z.number().int().min(1),
  passed: z.boolean(),
  browserEngine: z.string(),
  urlTested: z.string(),
  loadTimeMs: z.number().nonnegative(),
  desktopOverflow: z.boolean(),
  mobileOverflow: z.boolean(),
  headingCount: z.number().int().nonnegative(),
  interactiveTested: z.array(z.string()),
  consoleErrors: z.array(z.string()),
  pageErrors: z.array(z.string()),
  failedRequests: z.array(z.string()),
  screenshots: z.array(z.string()),
  bugs: z.array(QaBugSchema),
  timestamp: z.string(),
});
export type QaReport = z.infer<typeof QaReportSchema>;

export const ProjectStateSchema = z.enum([
  'INIT',
  'DISCOVERY',
  'GATE_1',
  'DESIGN_ARCH',
  'GATE_2',
  'FULL_BUILD',
  'QA_LOOP',
  'GATE_3',
  'RELEASED',
  'REVISION',
  'TRASHED',
  'PAUSED_BUDGET',
  'BLOCKED_QA',
]);
export type ProjectState = z.infer<typeof ProjectStateSchema>;

export const RunModeSchema = z.enum(['step_by_step', 'auto_pilot']);
export type RunMode = z.infer<typeof RunModeSchema>;

export const AgentStatusSchema = z.enum([
  'idle',
  'working',
  'passing_asset',
  'bug_fixing',
  'waiting_ceo',
  'done',
]);
export type AgentStatus = z.infer<typeof AgentStatusSchema>;

export const AgentActivitySchema = z.enum([
  'typing',
  'thinking',
  'communicating',
  'celebrating',
  'resting',
]);
export type AgentActivity = z.infer<typeof AgentActivitySchema>;

export const WsEventSchema = z.object({
  projectId: z.string(),
  agentId: z.string(),
  department: DepartmentIdSchema,
  roomNode: z.string(),
  status: AgentStatusSchema,
  activity: AgentActivitySchema.optional(),
  currentTask: z.string(),
  activeGate: z.enum(['GATE_1', 'GATE_2', 'GATE_3', 'PAUSED_BUDGET', 'BLOCKED_QA']).nullable(),
  progress: z.number().min(0).max(100),
  costUsd: z.number().min(0),
  targetDepartment: DepartmentIdSchema.optional(),
  timestamp: z.string(),
});
export type WsEvent = z.infer<typeof WsEventSchema>;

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
  pendingGate: 'GATE_1' | 'GATE_2' | 'GATE_3' | 'PAUSED_BUDGET' | 'BLOCKED_QA' | null;
  lastError: string | null;
  logs: Array<{ timestamp: string; department: DepartmentId; message: string }>;
  uploadedFiles?: UploadedAssetMeta[];
  createdAt: string;
  updatedAt: string;
  trashedAt?: string | null;
  savedAssetsToLibrary?: boolean;
}

export const CreateProjectInputSchema = z.object({
  title: z.string().trim().min(2).max(160),
  prompt: z.string().trim().min(5).max(100000),
  presetTier: TierSchema.default('paid'),
  runMode: RunModeSchema.default('step_by_step'),
  maxBudgetUsd: z.number().min(0).max(1000).default(5.0),
  uploadBatchId: z.string().max(80).optional(),
});

export const GateDecisionInputSchema = z.object({
  gate: z.enum(['GATE_1', 'GATE_2', 'GATE_3', 'PAUSED_BUDGET', 'BLOCKED_QA']),
  decision: z.enum(['approve', 'revise', 'raise_budget', 'continue_free', 'abort']),
  note: z.string().max(20000).optional().default(''),
  newBudgetUsd: z.number().min(0).max(1000).optional(),
  prdPatch: z.record(z.unknown()).optional(),
});

export const ReviseProjectInputSchema = z.object({
  instruction: z.string().trim().min(3).max(50000),
  forceDepartments: z.array(DepartmentIdSchema).optional(),
});

export const RollbackInputSchema = z.object({
  version: z.string().regex(/^v\d+\.\d+$/),
});

export const TestConnectionInputSchema = z.object({
  provider: ProviderIdSchema,
  modelId: z.string().min(1).max(160),
  customBaseUrl: z.string().max(300).optional().default(''),
  secretKeyName: SecretKeyNameSchema.optional(),
  inlineApiKey: z.string().max(400).optional(),
});
