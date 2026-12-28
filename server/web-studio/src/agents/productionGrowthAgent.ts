import fs from 'node:fs';
import path from 'node:path';
import type { DepartmentId, Prd } from '../types/schemas.js';

/**
 * Agent #7 (Production, SEO & Growth) — Surgical Revision Impact Classifier.
 * Routes Vietnamese/English CEO revision requests ONLY to impacted departments!
 */
export function classifyImpactedWebDepartments(instruction: string, forceDepartments?: DepartmentId[]): DepartmentId[] {
  if (forceDepartments && forceDepartments.length > 0) {
    const set = new Set<DepartmentId>(forceDepartments);
    set.add('06-qa-automation');
    return Array.from(set);
  }
  const lower = instruction.toLowerCase();
  const impacted = new Set<DepartmentId>();

  if (/màu|palette|theme|font|logo|giao diện|đẹp|tối|dark|sáng|gold|navy|ui|ux|brand|card/.test(lower)) {
    impacted.add('02-uiux-brand');
    impacted.add('03-frontend-web3d');
  }
  if (/layout|nút|button|form|modal|hiệu ứng|animation|responsive|mobile|menu|lọc|filter|code|sửa lỗi|html|css/.test(lower)) {
    impacted.add('03-frontend-web3d');
  }
  if (/nội dung|tiêu đề|headline|giá|pricing|faq|prd|tính năng|dịch vụ|mục tiêu/.test(lower)) {
    impacted.add('01-product-ba');
    impacted.add('03-frontend-web3d');
  }
  if (/api|database|sql|schema|dữ liệu|bảng/.test(lower)) {
    impacted.add('04-backend-db');
  }
  if (/docker|nginx|bảo mật|security|deploy|header|ssl/.test(lower)) {
    impacted.add('05-devops-security');
  }
  if (/seo|sitemap|meta|google|robots|từ khóa|growth|og/.test(lower)) {
    impacted.add('07-production-growth');
  }

  if (impacted.size === 0) {
    impacted.add('03-frontend-web3d');
  }
  impacted.add('06-qa-automation');
  return Array.from(impacted);
}

export function generateSeoPack(versionDir: string, prd: Prd, revisionNote?: string): string[] {
  const distDir = path.join(versionDir, 'dist');
  fs.mkdirSync(distDir, { recursive: true });

  const seoMeta = {
    title: `${prd.brandName} — ${prd.tagline}`,
    description: prd.subheadline.slice(0, 158),
    keywords: [prd.brandName, prd.siteType, 'TT GROUP', 'Web Studio', 'AI'],
    openGraph: {
      title: prd.headline,
      description: prd.tagline,
      type: 'website',
    },
    schemaOrg: {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: prd.brandName,
      description: prd.subheadline,
    },
    updatedForRevision: revisionNote || null,
  };

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.com/</loc><priority>1.0</priority></url>
  <url><loc>https://example.com/#services</loc><priority>0.8</priority></url>
  <url><loc>https://example.com/#pricing</loc><priority>0.8</priority></url>
</urlset>`;
  const robots = `User-agent: *\nAllow: /\nSitemap: https://example.com/sitemap.xml\n`;

  fs.writeFileSync(path.join(versionDir, 'seo_meta.json'), JSON.stringify(seoMeta, null, 2), 'utf8');
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemap, 'utf8');
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robots, 'utf8');

  return ['seo_meta.json', 'dist/sitemap.xml', 'dist/robots.txt'];
}
