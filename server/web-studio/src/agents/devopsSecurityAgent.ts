import fs from 'node:fs';
import path from 'node:path';
import { invokeDepartmentLlm } from '../llm/providerClient.js';
import { loadActiveSkillMarkdown } from '../skills/skillLoader.js';
import { readOrInitManifest, writeManifest } from './uiuxBrandAgent.js';
import type { DepartmentConfig, Prd } from '../types/schemas.js';

export async function runDevopsSecurityAgent(params: {
  versionDir: string;
  version: string;
  prd: Prd;
  config: DepartmentConfig;
}): Promise<{ createdFiles: string[]; passed: boolean; promptTokens: number; completionTokens: number; costUsd: number; usedModel: string; skillsChars: number }> {
  const { versionDir, version, prd, config } = params;
  const deployDir = path.join(versionDir, 'deploy');
  fs.mkdirSync(deployDir, { recursive: true });
  const skillMd = loadActiveSkillMarkdown('05-devops-security', config.tier, config.enabledSkillIds);

  const dockerfile = `FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY ../dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
`;

  const nginxConf = `server {
  listen 80;
  server_name _;
  root /usr/share/nginx/html;
  index index.html;

  gzip on;
  gzip_types text/plain text/css application/javascript application/json image/svg+xml;

  add_header X-Content-Type-Options "nosniff" always;
  add_header Referrer-Policy "strict-origin-when-cross-origin" always;
  add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;

  location / {
    try_files $uri $uri/ /index.html;
  }
}
`;

  const vercelJson = JSON.stringify(
    {
      name: prd.brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'tt-web-site',
      outputDirectory: 'dist',
      cleanUrls: true,
      headers: [
        {
          source: '/(.*)',
          headers: [
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          ],
        },
      ],
    },
    null,
    2
  );

  fs.writeFileSync(path.join(deployDir, 'Dockerfile'), dockerfile, 'utf8');
  fs.writeFileSync(path.join(deployDir, 'nginx.conf'), nginxConf, 'utf8');
  fs.writeFileSync(path.join(deployDir, 'vercel.json'), vercelJson, 'utf8');

  const distDir = path.join(versionDir, 'dist');
  let secretHits = 0;
  let totalBytes = 0;
  if (fs.existsSync(distDir)) {
    const check = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, e.name);
        if (e.isDirectory()) check(full);
        else {
          totalBytes += fs.statSync(full).size;
          if (/\.(js|html|css|json)$/.test(e.name)) {
            const content = fs.readFileSync(full, 'utf8');
            if (/sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}|AQ\.A[0-9A-Za-z_-]{20,}/.test(content)) secretHits += 1;
          }
        }
      }
    };
    check(distDir);
  }

  const llm = await invokeDepartmentLlm(
    config,
    `Bạn là DevOps & AppSec Architect. Dựa trên skill:\n${skillMd.slice(0, 1800)}\nViết đúng 2 câu nhận xét ngắn gọn bằng tiếng Việt về tình trạng bảo mật & deploy.`,
    `Dự án: ${prd.brandName}, tổng dist: ${Math.round(totalBytes / 1024)} KB, secret lộ: ${secretHits}.`,
    () => `Cấu hình Docker/Nginx và Vercel đã sẵn sàng. Không phát hiện lộ khóa bí mật trong gói dist/ (${Math.round(totalBytes / 1024)} KB).`,
    { forceMaxTokens: 320, timeoutMs: 12000 }
  );

  const audit = {
    passed: secretHits === 0,
    generatedBy: llm.usedModel,
    hardcodedSecretsFound: secretHits,
    totalDistBytes: totalBytes,
    securityHeadersConfigured: ['X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy'],
    deployTargets: ['Docker/Nginx', 'Vercel'],
    summary: llm.text.slice(0, 320),
    timestamp: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(versionDir, 'security_audit.json'), JSON.stringify(audit, null, 2), 'utf8');

  const manifest = readOrInitManifest(versionDir, version);
  manifest.entries.devops_docker = {
    id: 'devops_docker',
    type: 'deploy',
    path: 'deploy/Dockerfile',
    mimeType: 'text/plain',
    bytes: fs.statSync(path.join(deployDir, 'Dockerfile')).size,
    producedBy: '05-devops-security',
    tier: config.tier,
    description: `Cấu hình deploy Docker + Nginx + Security Headers (${llm.usedModel})`,
  };
  writeManifest(versionDir, manifest);

  return {
    createdFiles: ['deploy/Dockerfile', 'deploy/nginx.conf', 'deploy/vercel.json', 'security_audit.json'],
    passed: audit.passed,
    promptTokens: llm.promptTokens,
    completionTokens: llm.completionTokens,
    costUsd: llm.costUsd,
    usedModel: llm.usedModel,
    skillsChars: skillMd.length,
  };
}
