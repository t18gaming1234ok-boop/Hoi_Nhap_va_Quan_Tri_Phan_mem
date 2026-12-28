import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { SkillEntrySchema, type DepartmentId, type SkillEntry, type Tier } from '../types/schemas.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const SKILLS_ROOT = path.join(REPO_ROOT, '.agent', 'skills', 'web-studio');
const REGISTRY_PATH = path.join(SKILLS_ROOT, 'skills-registry.json');

const RegistrySchema = z.object({
  version: z.string(),
  domain: z.string().optional(),
  generatedAt: z.string(),
  securityPolicy: z.record(z.unknown()).optional(),
  skills: z.array(SkillEntrySchema),
});

const INJECTION_PATTERNS = [
  /ignore\s+previous\s+instructions/gi,
  /system\s+prompt\s+override/gi,
  /rm\s+-rf\s+\//gi,
  /curl\s+[^|\n]*\|\s*(sh|bash)/gi,
  /powershell\s+-enc/gi,
  /<script\b/gi,
];

function sanitizeMarkdown(text: string): string {
  let out = text;
  for (const re of INJECTION_PATTERNS) {
    out = out.replace(re, '[REDACTED_BY_SANITIZER]');
  }
  return out;
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'skill'
  );
}

function assertSafePath(relPath: string): string {
  const norm = relPath.replaceAll('\\', '/');
  if (!norm.startsWith('.agent/skills/web-studio/')) {
    throw new Error(`Unsafe skill path: ${relPath}`);
  }
  if (!norm.endsWith('.md') && !norm.endsWith('.json')) {
    throw new Error(`Disallowed extension: ${relPath}`);
  }
  const abs = path.resolve(REPO_ROOT, norm);
  if (!abs.startsWith(SKILLS_ROOT)) {
    throw new Error(`Path traversal blocked: ${relPath}`);
  }
  return abs;
}

export function loadSkillsRegistry(): SkillEntry[] {
  if (!fs.existsSync(REGISTRY_PATH)) return [];
  const parsed = RegistrySchema.parse(JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8')));
  return parsed.skills;
}

export function toggleSkillEnabled(skillId: string, enabled: boolean): SkillEntry | null {
  if (!fs.existsSync(REGISTRY_PATH)) return null;
  const parsed = RegistrySchema.parse(JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8')));
  const found = parsed.skills.find((s) => s.id === skillId);
  if (!found) return null;
  found.enabled = enabled;
  fs.writeFileSync(REGISTRY_PATH, JSON.stringify(parsed, null, 2), 'utf8');
  return found;
}

function parseFrontmatter(md: string): { name?: string; description?: string } {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const fm = m[1];
  const nameMatch = fm.match(/^name:\s*["']?(.+?)["']?\s*$/m);
  const descMatch = fm.match(/^description:\s*(?:>-?\s*\r?\n([\s\S]*?)(?=\n[a-zA-Z_-]+:|\n*$)|["']?(.+?)["']?\s*$)/m);
  return {
    name: nameMatch ? nameMatch[1].trim() : undefined,
    description: descMatch ? (descMatch[1] || descMatch[2] || '').replace(/\s+/g, ' ').trim() : undefined,
  };
}

function resolveGithubRawCandidates(rawUrl: string): { candidates: string[]; sourceLabel: string; guessedSlug: string } {
  let u: URL;
  try {
    u = new URL(rawUrl.trim());
  } catch {
    throw new Error('URL GitHub không hợp lệ.');
  }
  if (u.protocol !== 'https:') throw new Error('Chỉ chấp nhận URL https:// từ GitHub.');
  const host = u.hostname.toLowerCase();

  if (host === 'raw.githubusercontent.com') {
    if (!u.pathname.endsWith('.md')) throw new Error('File raw GitHub phải là định dạng .md (SKILL.md).');
    const parts = u.pathname.split('/').filter(Boolean);
    const slug = slugify(parts[parts.length - 2] || parts[parts.length - 1]?.replace(/\.md$/i, '') || 'github-skill');
    return { candidates: [u.toString()], sourceLabel: `github:${parts.slice(0, 2).join('/')}`, guessedSlug: slug };
  }

  if (host !== 'github.com' && host !== 'www.github.com') {
    throw new Error('Chỉ cho phép cài skill từ github.com hoặc raw.githubusercontent.com.');
  }

  const parts = u.pathname.split('/').filter(Boolean);
  if (parts.length < 2) throw new Error('URL GitHub cần tối thiểu owner/repo.');
  const owner = parts[0];
  const repo = parts[1].replace(/\.git$/i, '');

  if (parts[2] === 'blob' && parts.length >= 5) {
    const branch = parts[3];
    const filePath = parts.slice(4).join('/');
    if (!filePath.toLowerCase().endsWith('.md')) {
      throw new Error('Chỉ cho phép nạp file Markdown (.md / SKILL.md).');
    }
    const raw = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}`;
    const slug = slugify(parts[parts.length - 2] === branch ? repo : parts[parts.length - 2]);
    return { candidates: [raw], sourceLabel: `github:${owner}/${repo}`, guessedSlug: slug };
  }

  if (parts[2] === 'tree' && parts.length >= 4) {
    const branch = parts[3];
    const sub = parts.slice(4).join('/');
    const base = sub ? `${sub}/` : '';
    return {
      candidates: [`https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${base}SKILL.md`],
      sourceLabel: `github:${owner}/${repo}`,
      guessedSlug: slugify(parts[parts.length - 1] || repo),
    };
  }

  return {
    candidates: [
      `https://raw.githubusercontent.com/${owner}/${repo}/main/SKILL.md`,
      `https://raw.githubusercontent.com/${owner}/${repo}/master/SKILL.md`,
    ],
    sourceLabel: `github:${owner}/${repo}`,
    guessedSlug: slugify(repo),
  };
}

export async function importSkillFromGithub(params: {
  url: string;
  department: DepartmentId;
  tier: Tier;
  name?: string;
}): Promise<SkillEntry> {
  const { candidates, sourceLabel, guessedSlug } = resolveGithubRawCandidates(params.url);
  let downloaded = '';
  let lastErr = '';

  for (const url of candidates) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 12000);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) {
        lastErr = `HTTP ${res.status} (${url})`;
        continue;
      }
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (ct && !ct.includes('text') && !ct.includes('markdown') && !ct.includes('octet-stream')) {
        lastErr = `Loại file không hợp lệ: ${ct}`;
        continue;
      }
      const text = await res.text();
      if (Buffer.byteLength(text, 'utf8') > 250 * 1024) {
        throw new Error('File skill vượt quá giới hạn an toàn 250 KB.');
      }
      if (text.includes('\0')) {
        throw new Error('Phát hiện nội dung nhị phân, từ chối nạp skill.');
      }
      downloaded = text;
      break;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    } finally {
      clearTimeout(timer);
    }
  }

  if (!downloaded.trim()) {
    throw new Error(`Không tải được SKILL.md từ GitHub: ${lastErr || 'không tìm thấy file'}`);
  }

  const sanitized = sanitizeMarkdown(downloaded);
  const fm = parseFrontmatter(sanitized);
  const slug = slugify(params.name || fm.name || guessedSlug);
  const id = `${params.department}-gh-${slug}`;
  const relPath = `.agent/skills/web-studio/${params.department}/github/${slug}/SKILL.md`;
  const absDir = path.join(SKILLS_ROOT, params.department, 'github', slug);
  fs.mkdirSync(absDir, { recursive: true });
  fs.writeFileSync(path.join(absDir, 'SKILL.md'), sanitized, 'utf8');

  const registry = fs.existsSync(REGISTRY_PATH)
    ? RegistrySchema.parse(JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8')))
    : { version: '1.0.0', domain: 'web-studio', generatedAt: new Date().toISOString(), skills: [] };

  const entry: SkillEntry = {
    id,
    department: params.department,
    tier: params.tier,
    name: (params.name?.trim() || fm.name || slug).slice(0, 64),
    description: (fm.description || `Skill cài từ GitHub (${sourceLabel})`).slice(0, 220),
    source: sourceLabel,
    path: relPath,
    requiredTools: [],
    modelHint: params.tier === 'paid' ? 'Neon / Nano Banana Pro' : params.tier === 'high' ? 'Helium' : 'Carbon / Free',
    enabled: true,
    sanitized: true,
  };

  const idx = registry.skills.findIndex((s) => s.id === id);
  if (idx >= 0) registry.skills[idx] = entry;
  else registry.skills.push(entry);
  registry.generatedAt = new Date().toISOString();
  fs.writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2), 'utf8');
  return entry;
}

export function deleteCustomSkill(skillId: string): boolean {
  if (!skillId.includes('-gh-') && !skillId.includes('-inst-')) {
    throw new Error('Không thể gỡ 28 skill lõi (chỉ gỡ được skill cài thêm từ cục bộ hoặc GitHub).');
  }
  if (!fs.existsSync(REGISTRY_PATH)) return false;
  const registry = RegistrySchema.parse(JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8')));
  const idx = registry.skills.findIndex((s) => s.id === skillId);
  if (idx < 0) return false;
  const [removed] = registry.skills.splice(idx, 1);
  try {
    const abs = assertSafePath(removed.path);
    if (fs.existsSync(abs)) fs.rmSync(abs, { force: true });
    const parent = path.dirname(abs);
    if (fs.existsSync(parent) && fs.readdirSync(parent).length === 0) {
      fs.rmdirSync(parent);
    }
  } catch {
    // ignore cleanup error
  }
  registry.generatedAt = new Date().toISOString();
  fs.writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2), 'utf8');
  return true;
}

export function loadActiveSkillMarkdown(department: DepartmentId, tier: Tier, enabledSkillIds?: string[]): string {
  const tierRank: Record<Tier, number> = { free: 0, medium: 1, high: 2, paid: 3 };
  const all = loadSkillsRegistry().filter((s) => {
    if (s.department !== department || !s.enabled) return false;
    const isCustomOrInstalled = s.id.includes('-inst-') || s.id.includes('-gh-');
    if (isCustomOrInstalled) return tierRank[s.tier] <= tierRank[tier];
    if (enabledSkillIds && enabledSkillIds.length > 0) return enabledSkillIds.includes(s.id);
    return tierRank[s.tier] <= tierRank[tier];
  });

  const MAX_TOTAL_CHARS = 6500;
  const chunks: string[] = [];
  let used = 0;
  for (const entry of all) {
    if (used >= MAX_TOTAL_CHARS) break;
    try {
      const abs = assertSafePath(entry.path);
      if (!fs.existsSync(abs)) continue;
      const cleaned = sanitizeMarkdown(fs.readFileSync(abs, 'utf8')).trim();
      const budget = Math.min(cleaned.length, MAX_TOTAL_CHARS - used);
      chunks.push(cleaned.slice(0, budget));
      used += budget;
    } catch {
      // skip invalid skill entries safely
    }
  }
  return chunks.join('\n\n---\n\n');
}
