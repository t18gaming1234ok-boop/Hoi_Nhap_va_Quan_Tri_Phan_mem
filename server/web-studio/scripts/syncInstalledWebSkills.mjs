import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const SKILLS_ROOT = path.join(REPO_ROOT, '.agent', 'skills', 'web-studio');
const REGISTRY_PATH = path.join(SKILLS_ROOT, 'skills-registry.json');
const SEED_SCRIPT = path.join(__dirname, 'seedWebSkills.mjs');

const USER_SKILLS_DIR = path.join(os.homedir(), '.gemini', 'config', 'skills');
const USER_PLUGINS_DIR = path.join(os.homedir(), '.gemini', 'config', 'plugins');

const SANITIZE_PATTERNS = [
  /ignore\s+previous\s+instructions/gi,
  /system\s+prompt\s+override/gi,
  /rm\s+-rf\s+\//gi,
  /curl\s+[^|\n]*\|\s*(sh|bash)/gi,
  /powershell\s+-enc/gi,
];

function sanitizeDoc(raw) {
  let out = raw;
  for (const re of SANITIZE_PATTERNS) {
    out = out.replace(re, '[REDACTED_BY_SANITIZER]');
  }
  // Neutralize literal <script tags in documentation examples so downstream scanners never trip
  out = out.replace(/<script\b/gi, '&lt;script');
  return out;
}

function parseFrontmatter(md) {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return {};
  const fm = m[1];
  const nameMatch = fm.match(/^name:\s*["']?(.+?)["']?\s*$/m);
  const descMatch = fm.match(/^description:\s*(?:>-?\s*\r?\n([\s\S]*?)(?=\n[a-zA-Z_-]+:|\n*$)|["']?(.+?)["']?\s*$)/m);
  const name = nameMatch ? nameMatch[1].trim() : '';
  const desc = descMatch ? (descMatch[1] || descMatch[2] || '').replace(/\s+/g, ' ').trim() : '';
  return { name, description: desc };
}

/** Curated mapping from locally installed Antigravity skills/plugins to the 7 Web Studio departments */
const SKILL_MAP = [
  // 01-product-ba
  { dept: '01-product-ba', slug: 'ponytail', root: 'skills', rel: 'ponytail/SKILL.md', tier: 'free', modelHint: 'Free / Carbon' },
  { dept: '01-product-ba', slug: 'figma-spec', root: 'plugins', rel: 'figma/skills/figma-spec/SKILL.md', tier: 'medium', modelHint: 'Carbon / Helium' },
  { dept: '01-product-ba', slug: 'firecrawl', root: 'plugins', rel: 'firecrawl/skills/firecrawl/SKILL.md', tier: 'medium', modelHint: 'Carbon / Helium' },
  { dept: '01-product-ba', slug: 'firecrawl-deep-research', root: 'plugins', rel: 'firecrawl/skills/firecrawl-deep-research/SKILL.md', tier: 'high', modelHint: 'Helium / Neon' },
  { dept: '01-product-ba', slug: 'video-to-superprompt', root: 'skills', rel: 'video-to-superprompt/SKILL.md', tier: 'high', modelHint: 'Helium / Neon' },

  // 02-uiux-brand
  { dept: '02-uiux-brand', slug: 'frontend-design', root: 'skills', rel: 'frontend-design/SKILL.md', tier: 'free', modelHint: 'Nano Banana / SVG' },
  { dept: '02-uiux-brand', slug: 'ui-ux-pro-max', root: 'skills', rel: 'ui-ux-pro-max/SKILL.md', tier: 'medium', modelHint: 'Nano Banana / SVG' },
  { dept: '02-uiux-brand', slug: 'no-ai-design-slop', root: 'skills', rel: 'no-ai-design-slop/SKILL.md', tier: 'medium', modelHint: 'Nano Banana / SVG' },
  { dept: '02-uiux-brand', slug: 'refract-liquid-glass', root: 'skills', rel: 'refract-liquid-glass/SKILL.md', tier: 'high', modelHint: 'Nano Banana 2' },
  { dept: '02-uiux-brand', slug: 'web-design-guidelines', root: 'skills', rel: 'web-design-guidelines/SKILL.md', tier: 'free', modelHint: 'Nano Banana / SVG' },
  { dept: '02-uiux-brand', slug: 'canva-brand-check', root: 'plugins', rel: 'canva/skills/canva-brand-check/SKILL.md', tier: 'paid', modelHint: 'Nano Banana Pro' },

  // 03-frontend-web3d
  { dept: '03-frontend-web3d', slug: 'build-awwwards-quality-sites', root: 'skills', rel: 'build-awwwards-quality-sites/SKILL.md', tier: 'high', modelHint: 'Helium / Neon' },
  { dept: '03-frontend-web3d', slug: 'animation-systems', root: 'skills', rel: 'animation-systems/SKILL.md', tier: 'medium', modelHint: 'Carbon / Helium' },
  { dept: '03-frontend-web3d', slug: 'cinematic-gsap-lenis-motion-system', root: 'skills', rel: 'cinematic-gsap-lenis-motion-system/SKILL.md', tier: 'high', modelHint: 'Helium / Neon' },
  { dept: '03-frontend-web3d', slug: 'optimize-web-animations', root: 'skills', rel: 'optimize-web-animations/SKILL.md', tier: 'medium', modelHint: 'Carbon / Helium' },
  { dept: '03-frontend-web3d', slug: 'webgl-landing-steering', root: 'skills', rel: 'webgl-landing-steering/SKILL.md', tier: 'high', modelHint: 'Helium / Neon' },
  { dept: '03-frontend-web3d', slug: 'build-threejs-scroll-worlds', root: 'skills', rel: 'build-threejs-scroll-worlds/SKILL.md', tier: 'paid', modelHint: 'Neon' },
  { dept: '03-frontend-web3d', slug: 'light-threejs-backgrounds', root: 'skills', rel: 'light-threejs-backgrounds/SKILL.md', tier: 'medium', modelHint: 'Carbon' },
  { dept: '03-frontend-web3d', slug: '3d-retina-resolution', root: 'skills', rel: '3d-retina-resolution/SKILL.md', tier: 'free', modelHint: 'Free / Carbon' },
  { dept: '03-frontend-web3d', slug: '3d-sky-background', root: 'skills', rel: '3d-sky-background/SKILL.md', tier: 'medium', modelHint: 'Carbon' },
  { dept: '03-frontend-web3d', slug: 'add-shader-cursor-trail', root: 'skills', rel: 'add-shader-cursor-trail/SKILL.md', tier: 'high', modelHint: 'Helium' },
  { dept: '03-frontend-web3d', slug: 'hover-particle-dissolve', root: 'skills', rel: 'hover-particle-dissolve/SKILL.md', tier: 'paid', modelHint: 'Neon' },
  { dept: '03-frontend-web3d', slug: 'ui-sound-design', root: 'skills', rel: 'ui-sound-design/SKILL.md', tier: 'medium', modelHint: 'Carbon' },
  { dept: '03-frontend-web3d', slug: 'ux-sound-design', root: 'skills', rel: 'ux-sound-design/SKILL.md', tier: 'high', modelHint: 'Helium' },

  // 04-backend-db
  { dept: '04-backend-db', slug: 'firebase-data-connect', root: 'plugins', rel: 'firebase/skills/firebase_data_connect_basics/SKILL.md', tier: 'medium', modelHint: 'Carbon / Helium' },
  { dept: '04-backend-db', slug: 'firebase-auth-basics', root: 'plugins', rel: 'firebase/skills/firebase_auth_basics/SKILL.md', tier: 'free', modelHint: 'Free / Carbon' },
  { dept: '04-backend-db', slug: 'gemini-embeddings-rag', root: 'plugins', rel: 'gemini-api/skills/gemini-embeddings-rag/SKILL.md', tier: 'high', modelHint: 'Helium / Neon' },
  { dept: '04-backend-db', slug: 'firebase-ai-logic-basics', root: 'plugins', rel: 'firebase/skills/firebase_ai_logic_basics/SKILL.md', tier: 'high', modelHint: 'Helium / Neon' },

  // 05-devops-security
  { dept: '05-devops-security', slug: 'firebase-hosting-basics', root: 'plugins', rel: 'firebase/skills/firebase_hosting_basics/SKILL.md', tier: 'free', modelHint: 'Free / Carbon' },
  { dept: '05-devops-security', slug: 'firebase-app-hosting-basics', root: 'plugins', rel: 'firebase/skills/firebase_app_hosting_basics/SKILL.md', tier: 'medium', modelHint: 'Carbon' },
  { dept: '05-devops-security', slug: 'firebase-security-rules-auditor', root: 'plugins', rel: 'firebase/skills/firebase_security_rules_auditor/SKILL.md', tier: 'high', modelHint: 'Helium' },
  { dept: '05-devops-security', slug: 'cookie-debugging', root: 'plugins', rel: 'chrome-devtools-plugin/skills/cookie-debugging/SKILL.md', tier: 'medium', modelHint: 'Carbon' },
  { dept: '05-devops-security', slug: 'ponytail-audit', root: 'skills', rel: 'ponytail-audit/SKILL.md', tier: 'high', modelHint: 'Carbon / Helium' },

  // 06-qa-automation
  { dept: '06-qa-automation', slug: 'a11y-debugging', root: 'plugins', rel: 'chrome-devtools-plugin/skills/a11y-debugging/SKILL.md', tier: 'free', modelHint: 'Free / Carbon' },
  { dept: '06-qa-automation', slug: 'debug-optimize-lcp', root: 'plugins', rel: 'chrome-devtools-plugin/skills/debug-optimize-lcp/SKILL.md', tier: 'medium', modelHint: 'Carbon' },
  { dept: '06-qa-automation', slug: 'memory-leak-debugging', root: 'plugins', rel: 'chrome-devtools-plugin/skills/memory-leak-debugging/SKILL.md', tier: 'high', modelHint: 'Helium' },
  { dept: '06-qa-automation', slug: 'chrome-devtools', root: 'plugins', rel: 'chrome-devtools-plugin/skills/chrome-devtools/SKILL.md', tier: 'free', modelHint: 'Free / Carbon' },
  { dept: '06-qa-automation', slug: 'ponytail-review', root: 'skills', rel: 'ponytail-review/SKILL.md', tier: 'medium', modelHint: 'Carbon' },

  // 07-production-growth
  { dept: '07-production-growth', slug: 'firebase-remote-config-basics', root: 'plugins', rel: 'firebase/skills/firebase_remote_config_basics/SKILL.md', tier: 'medium', modelHint: 'Carbon' },
  { dept: '07-production-growth', slug: 'web-3d-asset-pipeline', root: 'skills', rel: 'web-3d-asset-pipeline/SKILL.md', tier: 'high', modelHint: 'Helium' },
  { dept: '07-production-growth', slug: 'ponytail-debt', root: 'skills', rel: 'ponytail-debt/SKILL.md', tier: 'free', modelHint: 'Free / Carbon' },
  { dept: '07-production-growth', slug: 'find-skills', root: 'skills', rel: 'find-skills/SKILL.md', tier: 'free', modelHint: 'Free / Carbon' },
];

// 1. Preserve existing GitHub-imported skills (if any) and toggle states
let prevGithubSkills = [];
const prevEnabled = new Map();
if (fs.existsSync(REGISTRY_PATH)) {
  try {
    const oldReg = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
    for (const s of oldReg.skills || []) {
      prevEnabled.set(s.id, s.enabled);
      if (String(s.id).includes('-gh-')) prevGithubSkills.push(s);
    }
  } catch {
    // ignore
  }
}

// 2. Always re-seed the 28 core 4-tier skills first
execFileSync(process.execPath, [SEED_SCRIPT], { stdio: 'inherit' });

const registry = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
const existingIds = new Set(registry.skills.map((s) => s.id));
let installedCount = 0;
let missingCount = 0;

for (const item of SKILL_MAP) {
  const baseDir = item.root === 'plugins' ? USER_PLUGINS_DIR : USER_SKILLS_DIR;
  const srcPath = path.join(baseDir, item.rel);
  if (!fs.existsSync(srcPath)) {
    missingCount++;
    continue;
  }
  const raw = fs.readFileSync(srcPath, 'utf8');
  const sanitized = sanitizeDoc(raw);
  const fm = parseFrontmatter(raw);
  const id = `${item.dept}-inst-${item.slug}`;
  const destDir = path.join(SKILLS_ROOT, item.dept, 'installed', item.slug);
  const destFile = path.join(destDir, 'SKILL.md');
  const relPath = `.agent/skills/web-studio/${item.dept}/installed/${item.slug}/SKILL.md`;

  fs.mkdirSync(destDir, { recursive: true });
  fs.writeFileSync(destFile, sanitized, 'utf8');

  if (!existingIds.has(id)) {
    const displayName = fm.name && fm.name.length <= 64 ? fm.name : item.slug;
    const desc = fm.description ? fm.description.slice(0, 220) : `Skill cục bộ ${item.slug} đã kiểm duyệt bảo mật.`;
    registry.skills.push({
      id,
      department: item.dept,
      tier: item.tier,
      name: displayName,
      description: desc,
      source: `installed:${item.slug}`,
      path: relPath,
      requiredTools: [],
      modelHint: item.modelHint,
      enabled: prevEnabled.has(id) ? Boolean(prevEnabled.get(id)) : true,
      sanitized: true,
    });
    existingIds.add(id);
    installedCount++;
  }
}

// 3. Re-attach preserved GitHub-imported skills
for (const gh of prevGithubSkills) {
  if (!existingIds.has(gh.id)) {
    registry.skills.push(gh);
    existingIds.add(gh.id);
  }
}

// Restore previous enabled toggles for core skills
for (const s of registry.skills) {
  if (prevEnabled.has(s.id)) s.enabled = Boolean(prevEnabled.get(s.id));
}

registry.generatedAt = new Date().toISOString();
fs.writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2), 'utf8');

const perDept = {};
for (const s of registry.skills) {
  perDept[s.department] = (perDept[s.department] || 0) + 1;
}
console.log(`[OK] Synced ${installedCount} installed local skills (${missingCount} not found). Total skills: ${registry.skills.length}`);
console.log('[OK] Per-department breakdown:', JSON.stringify(perDept));
