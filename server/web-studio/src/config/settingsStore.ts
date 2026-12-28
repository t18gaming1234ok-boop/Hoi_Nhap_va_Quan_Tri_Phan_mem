import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DEPARTMENT_META,
  DEPARTMENT_ORDER,
  StudioSettingsSchema,
  type DepartmentConfig,
  type DepartmentId,
  type SecretKeyName,
  type StudioSettings,
  type Tier,
} from '../types/schemas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '..', '..', 'data');
const SETTINGS_PATH = path.join(DATA_DIR, 'settings.json');
const SECRETS_PATH = path.join(DATA_DIR, 'secrets.json');

type SecretsMap = Partial<Record<SecretKeyName, string>>;

const LEGACY_MODEL_IDS = new Set([
  'gemini-neon-high',
  'gemini-neon-medium',
  'gemini-neon-low',
  'gemini-neon-xhigh',
  'gemini-helium-high',
  'gemini-helium-medium',
  'gemini-helium-low',
  'gemini-helium-xhigh',
  'gemini-carbon-high',
  'gemini-carbon-medium',
  'gemini-carbon-low',
  'gemini-2.0-flash',
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-pro',
  'free-local-core-v1',
  'free-local-lite-v1',
]);

function buildPresetDeptConfig(dept: DepartmentId, tier: Tier): DepartmentConfig {
  const isStrong = DEPARTMENT_META[dept].modelTier === 'strong';
  const isImageAgent = dept === '02-uiux-brand';
  const enabledSkillIds =
    tier === 'free'
      ? [`${dept}-free`]
      : tier === 'medium'
        ? [`${dept}-free`, `${dept}-medium`]
        : tier === 'high'
          ? [`${dept}-free`, `${dept}-medium`, `${dept}-high`]
          : [`${dept}-free`, `${dept}-medium`, `${dept}-high`, `${dept}-paid`];

  // Agent #2 (UI/UX & Image Gen) — Antigravity Master + Nano Banana
  if (isImageAgent) {
    return {
      department: dept,
      tier,
      provider: 'antigravity',
      modelId: 'antigravity-banana',
      fallbackModelId: 'gemini-nano-banana-3',
      temperature: 0.45,
      maxTokens: 16384,
      customBaseUrl: '',
      enabledSkillIds,
    };
  }

  // Other 6 Agents — Antigravity Master 7-in-1 (externally 7 distinct rooms/agents)
  const agyModel = tier === 'free' || tier === 'medium' ? 'antigravity-flash' : 'antigravity-pro';
  return {
    department: dept,
    tier,
    provider: 'antigravity',
    modelId: agyModel,
    fallbackModelId: isStrong ? 'gemini-3-flash-preview' : 'gemini-3.5-flash-lite',
    temperature: isStrong ? 0.45 : 0.3,
    maxTokens: isStrong ? 24576 : 12288,
    customBaseUrl: '',
    enabledSkillIds,
  };
}

export function buildPresetSettings(tier: Tier, defaultBudgetUsd?: number): StudioSettings {
  const departments = {} as Record<DepartmentId, DepartmentConfig>;
  for (const dept of DEPARTMENT_ORDER) {
    departments[dept] = buildPresetDeptConfig(dept, tier);
  }
  const budgetMap: Record<Tier, number> = {
    free: 0.5,
    medium: 2.0,
    high: 8.0,
    paid: 25.0,
  };
  return {
    globalPreset: tier,
    defaultBudgetUsd: defaultBudgetUsd ?? budgetMap[tier],
    departments,
  };
}

function ensureDataDir(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function needsMigration(raw: unknown): Tier | null {
  if (!raw || typeof raw !== 'object') return 'paid';
  const obj = raw as { globalPreset?: Tier; departments?: Record<string, { provider?: string; modelId?: string }> };
  const tier: Tier =
    obj.globalPreset === 'free' || obj.globalPreset === 'medium' || obj.globalPreset === 'high' || obj.globalPreset === 'paid'
      ? obj.globalPreset
      : 'paid';
  if (!obj.departments) return tier;
  for (const d of DEPARTMENT_ORDER) {
    const dc = obj.departments[d];
    if (!dc) return tier;
    if (dc.provider !== 'antigravity' && dc.provider !== 'gemini' && dc.provider !== 'nano-banana') return tier;
    if (!dc.modelId || LEGACY_MODEL_IDS.has(dc.modelId)) return tier;
  }
  return null;
}

export function loadSettings(): StudioSettings {
  ensureDataDir();
  if (!fs.existsSync(SETTINGS_PATH)) {
    const initial = buildPresetSettings('paid', 5.0);
    saveSettings(initial);
    return initial;
  }
  try {
    const rawText = fs.readFileSync(SETTINGS_PATH, 'utf8').replace(/^\uFEFF/, '');
    const rawJson = JSON.parse(rawText);
    const migrateTier = needsMigration(rawJson);
    if (migrateTier) {
      const migrated = buildPresetSettings(migrateTier, Number(rawJson.defaultBudgetUsd) || 5.0);
      saveSettings(migrated);
      return migrated;
    }
    return StudioSettingsSchema.parse(rawJson);
  } catch {
    const fallback = buildPresetSettings('paid', 5.0);
    saveSettings(fallback);
    return fallback;
  }
}

export function saveSettings(next: StudioSettings): StudioSettings {
  ensureDataDir();
  const parsed = StudioSettingsSchema.parse(next);
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(parsed, null, 2), 'utf8');
  return parsed;
}

export function applyGlobalPreset(tier: Tier): StudioSettings {
  const current = loadSettings();
  return saveSettings(buildPresetSettings(tier, current.defaultBudgetUsd));
}

function loadSecretsRaw(): SecretsMap {
  ensureDataDir();
  if (!fs.existsSync(SECRETS_PATH)) return {};
  try {
    const raw = fs.readFileSync(SECRETS_PATH, 'utf8').replace(/^\uFEFF/, '');
    return JSON.parse(raw) as SecretsMap;
  } catch {
    return {};
  }
}

export function saveSecrets(patch: Partial<Record<SecretKeyName, string>>): void {
  ensureDataDir();
  const curr = loadSecretsRaw();
  for (const [k, v] of Object.entries(patch)) {
    const key = k as SecretKeyName;
    if (typeof v !== 'string') continue;
    const trimmed = v.trim();
    if (trimmed === '') delete curr[key];
    else curr[key] = trimmed;
  }
  fs.writeFileSync(SECRETS_PATH, JSON.stringify(curr, null, 2), 'utf8');
}

export function getSecretKey(name: SecretKeyName): string {
  const envMap: Record<SecretKeyName, string[]> = {
    gemini: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
    imageGen: ['NANO_BANANA_API_KEY', 'IMAGE_GEN_API_KEY', 'GEMINI_API_KEY', 'GOOGLE_API_KEY'],
    zaloBotToken: ['ZALO_BOT_TOKEN'],
  };
  const secrets = loadSecretsRaw();
  const stored = secrets[name];
  if (stored && stored.trim().length > 0) return stored.trim();
  if (name === 'imageGen' && secrets.gemini && secrets.gemini.trim().length > 0) {
    return secrets.gemini.trim();
  }
  for (const envName of envMap[name] ?? []) {
    const val = process.env[envName];
    if (val && val.trim().length > 0) return val.trim();
  }
  return '';
}

export function maskSecret(value: string): string {
  if (!value) return '';
  if (value.length <= 8) return '****';
  return `${value.slice(0, 4)}****${value.slice(-4)}`;
}

export function getMaskedSecretsStatus(): Record<SecretKeyName, { hasKey: boolean; configured: boolean; masked: string }> {
  const names: SecretKeyName[] = ['gemini', 'imageGen', 'zaloBotToken'];
  const out = {} as Record<SecretKeyName, { hasKey: boolean; configured: boolean; masked: string }>;
  for (const name of names) {
    const val = getSecretKey(name);
    const ok = Boolean(val);
    out[name] = { hasKey: ok, configured: ok, masked: maskSecret(val) };
  }
  return out;
}
