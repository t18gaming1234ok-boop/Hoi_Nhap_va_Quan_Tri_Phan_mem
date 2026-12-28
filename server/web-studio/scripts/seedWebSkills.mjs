import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const SKILLS_ROOT = path.join(REPO_ROOT, '.agent', 'skills', 'web-studio');

const FORBIDDEN_PATTERNS = [
  /ignore\s+previous\s+instructions/i,
  /system\s+prompt\s+override/i,
  /rm\s+-rf\s+\//i,
  /curl\s+.*\|\s*(sh|bash)/i,
  /powershell\s+-enc/i,
  /<script\b/i,
];

function sanitizeMarkdown(content, id) {
  for (const re of FORBIDDEN_PATTERNS) {
    if (re.test(content)) {
      throw new Error(`Security check failed for skill ${id}: matched ${re}`);
    }
  }
  return content;
}

const DEPARTMENTS = [
  {
    id: '01-product-ba',
    label: 'Phòng Product & BA',
    roomNode: 'ws-ba',
    baseSource: 'anthropics/skills + vercel-labs/agent-skills',
    tiers: {
      free: {
        name: 'PRD & Sitemap Architect (Free)',
        description: 'Phân tích ý tưởng Sếp Thành thành PRD JSON có cấu trúc, sitemap, persona, tính năng lõi và luồng chuyển đổi, chi phí $0.',
        requiredTools: ['prd-json-generator'],
        modelHint: 'free-local / Gemini Free / Ollama',
        rules: [
          'Convert any CEO brief into a strictly typed PRD JSON with brandName, siteType, valueProps, features, pricingTiers, faq, and dataEntities.',
          'Define a clear primary conversion goal (Book Demo, Contact Lead, Start Trial, or Order) visible above the fold.',
          'Keep information architecture focused: 5-7 scannable sections with zero filler copy.',
        ],
      },
      medium: {
        name: 'Product Strategist & Funnel Designer (Trung)',
        description: 'Bổ sung user stories, hành trình khách hàng, copywriting thuyết phục và bảng ước tính chi phí từng phòng.',
        requiredTools: ['prd-json-generator', 'user-story-mapper'],
        modelHint: 'Gemini Carbon (Medium) / Claude Haiku / GPT-mini',
        rules: [
          'Write crisp benefit-first headlines and concrete proof points tailored to the target industry.',
          'Specify interactive flows (category filters, billing toggle, booking/contact modal) with validation rules.',
          'Include a realistic production cost estimate across all 7 departments before Gate 1 approval.',
        ],
      },
      high: {
        name: 'Lead Business Analyst & CRO Architect (Cao)',
        description: 'Tối ưu chuyển đổi (CRO), thiết kế schema nghiệp vụ liên kết Frontend ↔ Backend và ma trận tiêu chí nghiệm thu.',
        requiredTools: ['prd-json-generator', 'user-story-mapper', 'cro-audit'],
        modelHint: 'Gemini Helium (High) / Claude Sonnet / OpenAI Reasoning',
        rules: [
          'Structure objections handling in FAQ and trust badges aligned to enterprise buyer psychology.',
          'Map every interactive widget to an explicit REST endpoint and relational table in Backend & DB.',
          'Emit measurable Gate 1/2/3 acceptance criteria for CEO review.',
        ],
      },
      paid: {
        name: 'Principal Product Director (Trả phí)',
        description: 'Chiến lược sản phẩm cấp doanh nghiệp: định vị thương hiệu, kế hoạch tăng trưởng, đo lường funnel và đa ngôn ngữ.',
        requiredTools: ['prd-json-generator', 'user-story-mapper', 'cro-audit', 'market-positioning'],
        modelHint: 'Gemini Neon (High/XHigh) / Claude Opus / OpenAI Flagship',
        rules: [
          'Synthesize executive positioning, competitive differentiation, and phased roadmap (MVP -> Scale -> Enterprise).',
          'Define analytics event taxonomy (hero_cta_click, pricing_toggle, lead_submit_success).',
          'Ensure zero ambiguity between brand tone, UX hierarchy, and engineering scope.',
        ],
      },
    },
  },
  {
    id: '02-uiux-brand',
    label: 'Phòng UI/UX & Brand',
    roomNode: 'ws-ux',
    baseSource: 'local:frontend-design + local:ui-ux-pro-max + local:no-ai-design-slop + local:refract-liquid-glass',
    tiers: {
      free: {
        name: 'Design Tokens & SVG Brand Kit (Free)',
        description: 'Tạo hệ màu Quiet Luxury / theo mood, typography pairing, logo SVG sắc nét và visual hero vector không cần API phí.',
        requiredTools: ['design-tokens-gen', 'svg-brand-kit'],
        modelHint: 'free-local / Gemini Free / Ollama',
        rules: [
          'Avoid generic purple AI gradients; pick an intentional industry-aligned palette with WCAG AA (>= 4.5:1) contrast.',
          'Export crisp scalable logo.svg and hero-visual.svg into assets/brand/ and register in asset_manifest.json.',
          'Define spacing, radius, shadow, glass blur, and font scale tokens inside design_system.json.',
        ],
      },
      medium: {
        name: 'Modern UI/UX System Designer (Trung)',
        description: 'Bổ sung state hover/focus/active, micro-interaction tokens, icon system thống nhất và tạo ảnh Hero bằng Nano Banana.',
        requiredTools: ['design-tokens-gen', 'svg-brand-kit', 'nano-banana-image', 'component-spec'],
        modelHint: 'Nano Banana (gemini-2.5-flash-image) + SVG fallback',
        rules: [
          'Generate hero imagery with Nano Banana (gemini-2.5-flash-image) when API key is available, falling back cleanly to crisp SVG art.',
          'Design mobile-first responsive grids (390px, 768px, 1280px+) with zero horizontal overflow.',
          'Use clean editorial hierarchy: generous whitespace, balanced rhythm, strong display-to-body contrast.',
          'Apply frosted Liquid Glass subtly with crisp 1px specular borders and soft layered shadows.',
        ],
      },
      high: {
        name: 'Lead Brand & Design Systems Architect (Cao)',
        description: 'Thiết kế hệ thống token đa theme, motion curves Apple/Linear/Stripe và tạo ảnh sắc nét bằng Nano Banana 2.',
        requiredTools: ['design-tokens-gen', 'svg-brand-kit', 'nano-banana-2-image', 'component-spec', 'anti-slop-audit'],
        modelHint: 'Nano Banana 2 (gemini-3.1-flash-image-preview) + SVG fallback',
        rules: [
          'Generate high-clarity editorial visuals via Nano Banana 2 (gemini-3.1-flash-image-preview) with automatic SVG fallback.',
          'Eliminate generic template defaults, cluttered card walls, and low-contrast muted text on glass surfaces.',
          'Specify exact cubic-bezier easing curves and hover/reveal choreography tokens.',
          'Validate every color token for both light and dark surface legibility.',
        ],
      },
      paid: {
        name: 'Executive Creative Director (Trả phí)',
        description: 'Chỉ đạo nghệ thuật đẳng cấp Awwwards: kết nối Nano Banana Pro (Studio Ultra) kèm fallback SVG thủ công sắc nét.',
        requiredTools: ['design-tokens-gen', 'svg-brand-kit', 'nano-banana-pro-image', 'anti-slop-audit'],
        modelHint: 'Nano Banana Pro (gemini-3-pro-image-preview) + SVG fallback',
        rules: [
          'Generate bespoke flagship hero imagery with Nano Banana Pro (gemini-3-pro-image-preview); fall back cleanly to crisp SVG art otherwise.',
          'Craft signature visual identity unifying logo mark, hero centerpiece, typography pairing, and CTA treatment.',
          'Tag reusable brand assets for the TT GROUP Company Asset Library.',
        ],
      },
    },
  },
  {
    id: '03-frontend-web3d',
    label: 'Phòng Frontend & Web 3D',
    roomNode: 'ws-fe',
    baseSource: 'vercel-labs/agent-skills + local:build-awwwards-quality-sites + local:animation-systems + local:web-design-guidelines',
    tiers: {
      free: {
        name: 'Responsive TS + esbuild Frontend (Free)',
        description: 'Lập trình website HTML5/CSS3/TypeScript strict chạy mượt, tương tác đầy đủ (filter, billing toggle, modal form, canvas hero) và bundle bằng esbuild.',
        requiredTools: ['esbuild-bundler', 'dom-sandbox'],
        modelHint: 'free-local / Gemini Free / Ollama',
        rules: [
          'Build semantic, responsive HTML/CSS/TypeScript consuming prd.json, design_system.json, assets/brand/*, and assets/data/api_data.json.',
          'Include real interactive flows: mobile menu, category filter, monthly/yearly pricing toggle, FAQ accordion, and validated contact modal.',
          'Expose window.__WEB_QA_HOOK__ for automated Playwright verification (sections, interactive state, zero overflow).',
        ],
      },
      medium: {
        name: 'Interactive Motion & UI Engineer (Trung)',
        description: 'Tích hợp Canvas ambient visual mượt 60fps, IntersectionObserver scroll reveal và state management sạch sẽ.',
        requiredTools: ['esbuild-bundler', 'dom-sandbox', 'motion-engine'],
        modelHint: 'Gemini Carbon (Medium) / Claude Haiku / DeepSeek',
        rules: [
          'Use GPU-composited transform/opacity animations only and respect prefers-reduced-motion.',
          'Keep first-paint instant with zero layout shift (explicit aspect ratios and clean typography loading).',
          'Handle empty/error fetch states gracefully with clean inline UI fallbacks.',
        ],
      },
      high: {
        name: 'Senior Web Performance & 3D Engineer (Cao)',
        description: 'Tối ưu Core Web Vitals (LCP/CLS), micro-interactions tinh tế, accessibility keyboard focus và tự vá lỗi theo QA log.',
        requiredTools: ['esbuild-bundler', 'dom-sandbox', 'motion-engine', 'qa-patch-loop'],
        modelHint: 'Gemini Helium (High) / Claude Sonnet / OpenAI Reasoning',
        rules: [
          'Guarantee full keyboard navigation, ARIA labels on interactive controls, and crisp HiDPI canvas DPR capping (<= 2).',
          'Keep production JS bundle lean and dependency-clean with zero runtime console errors.',
          'When triggered by the 2-loop Circuit Breaker QA report, patch ONLY the failing selector/layout/runtime issue.',
        ],
      },
      paid: {
        name: 'Principal Awwwards & WebGL Architect (Trả phí)',
        description: 'Kiến trúc web cấp flagship: interactive 3D/shader hero, choreography cuộn mượt và chuẩn tối ưu thương mại.',
        requiredTools: ['esbuild-bundler', 'dom-sandbox', 'motion-engine', 'qa-patch-loop', 'perf-profiler'],
        modelHint: 'Gemini Neon (High/XHigh) / Claude Opus / OpenAI Flagship',
        rules: [
          'Balance cinematic visual polish with fast LCP (< 1.5s) and clean responsive degradation on mobile.',
          'Provide clean teardown hooks and zero memory leaks across live preview iframe reloads.',
          'Ship self-contained dist/index.html with zero broken relative paths.',
        ],
      },
    },
  },
  {
    id: '04-backend-db',
    label: 'Phòng Backend & Database',
    roomNode: 'ws-be',
    baseSource: 'anthropics/skills + local:web-design-guidelines',
    tiers: {
      free: {
        name: 'REST Spec, SQL Schema & Mock Data (Free)',
        description: 'Sinh tài liệu API REST (`api_spec.json`), schema SQL chuẩn hóa (`schema.sql`) và dữ liệu JSON động (`api_data.json`).',
        requiredTools: ['sql-schema-gen', 'api-spec-gen'],
        modelHint: 'free-local / Gemini Free / Ollama',
        rules: [
          'Design normalized relational tables (users, leads, services, testimonials, newsletter_subscribers) with timestamps and indexes.',
          'Emit OpenAPI-style endpoint specs (method, path, requestSchema, responseSchema, auth) in api_spec.json.',
          'Export consistent seed data in assets/data/api_data.json so Frontend renders live content without 404s.',
        ],
      },
      medium: {
        name: 'API & Validation Architect (Trung)',
        description: 'Bổ sung Zod/JSON validation contract, pagination/filtering, error envelope chuẩn hóa và idempotency keys.',
        requiredTools: ['sql-schema-gen', 'api-spec-gen', 'validation-contracts'],
        modelHint: 'Gemini Carbon (Medium) / Claude Haiku / DeepSeek',
        rules: [
          'Standardize API error envelopes ({ ok, error, code, details }) and input sanitization rules.',
          'Define rate-limiting and CSRF/CORS guidance for public lead submission endpoints.',
        ],
      },
      high: {
        name: 'Senior Distributed Data Engineer (Cao)',
        description: 'Thiết kế indexing chiến lược, migration plan, audit logging và caching layer (Redis/CDN) cho traffic lớn.',
        requiredTools: ['sql-schema-gen', 'api-spec-gen', 'validation-contracts', 'perf-indexing'],
        modelHint: 'Gemini Helium (High) / Claude Sonnet',
        rules: [
          'Prevent N+1 queries and include explicit composite indexes on hot filter/sort columns.',
          'Separate personally identifiable lead data cleanly with retention & soft-delete columns.',
        ],
      },
      paid: {
        name: 'Principal Backend & Security Data Lead (Trả phí)',
        description: 'Kiến trúc high-availability multi-region, RBAC phân quyền chi tiết, backup PITR và SLO observability.',
        requiredTools: ['sql-schema-gen', 'api-spec-gen', 'validation-contracts', 'perf-indexing', 'ha-blueprint'],
        modelHint: 'Gemini Neon (High/XHigh) / Claude Opus / OpenAI Flagship',
        rules: [
          'Specify zero-downtime migration strategy, read replicas, and strict tenant/RBAC boundaries.',
          'Document end-to-end telemetry and alerting thresholds for production launch.',
        ],
      },
    },
  },
  {
    id: '05-devops-security',
    label: 'Phòng DevOps & Security',
    roomNode: 'ws-ops',
    baseSource: 'vercel-labs/agent-skills + anthropics/skills',
    tiers: {
      free: {
        name: 'Deploy Kit & Static Security Audit (Free)',
        description: 'Sinh Dockerfile, nginx.conf, vercel.json và kiểm tra bảo mật tĩnh (CSP, kích thước bundle, không lộ secret).',
        requiredTools: ['deploy-config-gen', 'security-static-audit'],
        modelHint: 'free-local / Gemini Free / Ollama',
        rules: [
          'Generate ready-to-use deploy/Dockerfile, deploy/nginx.conf (gzip + cache headers + SPA fallback), and deploy/vercel.json.',
          'Scan generated frontend files to guarantee zero hardcoded API keys or inline dangerous eval patterns.',
          'Produce security_audit.json verifying CSP headers, bundle weight, and asset manifest integrity.',
        ],
      },
      medium: {
        name: 'CI/CD & Cloud Security Engineer (Trung)',
        description: 'Thêm header HSTS/X-Frame-Options/Referrer-Policy, asset caching chiến lược và healthcheck readiness.',
        requiredTools: ['deploy-config-gen', 'security-static-audit', 'headers-hardener'],
        modelHint: 'Gemini Carbon (Low) / Claude Haiku / GPT-mini',
        rules: [
          'Enforce strict HTTP security headers (nosniff, Referrer-Policy, Permissions-Policy, CSP).',
          'Configure immutable cache headers for hashed assets and no-cache for index.html.',
        ],
      },
      high: {
        name: 'Senior SRE & AppSec Architect (Cao)',
        description: 'Thiết kế hardening OWASP Top 10, container non-root, observability logs và rollback pipeline.',
        requiredTools: ['deploy-config-gen', 'security-static-audit', 'headers-hardener', 'owasp-check'],
        modelHint: 'Gemini Carbon (Medium) / Claude Sonnet',
        rules: [
          'Use multi-stage minimal Docker builds running under a non-root user with read-only root guidance.',
          'Document OWASP checklist covering XSS, CSRF, SSRF, and dependency hygiene.',
        ],
      },
      paid: {
        name: 'Principal Platform & Cloud Architect (Trả phí)',
        description: 'Kiến trúc Edge CDN toàn cầu, WAF rules, automated canary deploy và DR SLA.',
        requiredTools: ['deploy-config-gen', 'security-static-audit', 'headers-hardener', 'owasp-check', 'sre-sla'],
        modelHint: 'Gemini Helium (Medium) / Claude Opus',
        rules: [
          'Define blue/green or canary rollback gates tied directly to Playwright QA and Core Web Vitals checks.',
          'Include full compliance and incident response runbook summary.',
        ],
      },
    },
  },
  {
    id: '06-qa-automation',
    label: 'Phòng Web QA & Automation',
    roomNode: 'ws-qa',
    baseSource: 'local:a11y-debugging + local:debug-optimize-lcp + vercel-labs/agent-skills',
    tiers: {
      free: {
        name: 'Playwright Desktop & Mobile QA (Free)',
        description: 'Mở website thật trong Chrome headless ở 1280×800 & 390×844, bắt 100% lỗi console/pageerror/404, kiểm tra overflow và chụp ảnh.',
        requiredTools: ['playwright-web-qa'],
        modelHint: 'free-local / Gemini Free / Ollama',
        rules: [
          'Open real built dist/index.html over local HTTP in headless Chromium via playwright-core.',
          'Fail immediately on any console.error, pageerror, HTTP >= 400 asset failure, or horizontal scroll overflow.',
          'Test real interactive clicks (pricing toggle, category filter, contact modal open/submit) and save qa_desktop.png & qa_mobile.png.',
        ],
      },
      medium: {
        name: 'Functional & Responsive QA Engineer (Trung)',
        description: 'Bổ sung đo thời gian load, kiểm tra độ sắc nét hình SVG/logo và phân loại lỗi chính xác theo phòng ban.',
        requiredTools: ['playwright-web-qa', 'responsive-audit'],
        modelHint: 'Gemini Carbon (Low) / Claude Haiku / GPT-mini',
        rules: [
          'Verify all visible <img> assets load cleanly with non-zero naturalWidth.',
          'Route every defect precisely to 03-frontend-web3d, 02-uiux-brand, or 04-backend-db.',
        ],
      },
      high: {
        name: 'Lead A11y & Core Web Vitals QA (Cao)',
        description: 'Kiểm tra accessibility (heading hierarchy, alt text, ARIA, button labels), LCP timing và keyboard focus.',
        requiredTools: ['playwright-web-qa', 'responsive-audit', 'a11y-lcp-audit'],
        modelHint: 'Gemini Carbon (Medium) / Claude Sonnet',
        rules: [
          'Assert single semantic <h1>, landmark regions (header/main/footer), and interactive button accessible names.',
          'Report load timing and DOM complexity warnings inside qa_report.json.',
        ],
      },
      paid: {
        name: 'Full Regression & Release Gate QA (Trả phí)',
        description: 'Kiểm thử hồi quy chéo sau Surgical Revision, xác nhận 2-loop Circuit Breaker an toàn và ký biên bản Gate 3.',
        requiredTools: ['playwright-web-qa', 'responsive-audit', 'a11y-lcp-audit', 'regression-diff'],
        modelHint: 'Gemini Helium (Medium) / Claude Opus',
        rules: [
          'Verify zero regressions between parent version and revised version after every Surgical Revision.',
          'Trigger Circuit Breaker BLOCKED_QA strictly after 2 failed QA <-> Engineering loops with complete screenshot evidence.',
        ],
      },
    },
  },
  {
    id: '07-production-growth',
    label: 'Phòng Production, SEO & Growth',
    roomNode: 'ws-seo',
    baseSource: 'anthropics/skills + local:web-design-guidelines',
    tiers: {
      free: {
        name: 'Orchestrator DAG, SEO & Snapshot (Free)',
        description: 'Nhạc trưởng Agent #7 điều phối State Machine, sinh sitemap.xml/robots.txt/seo_meta.json, Version Tree, Soft Delete và xuất ZIP.',
        requiredTools: ['dag-orchestrator', 'seo-pack-gen', 'version-snapshot', 'zip-exporter'],
        modelHint: 'free-local / Gemini Free / Ollama',
        rules: [
          'Enforce strict State Machine transitions (INIT -> DISCOVERY -> GATE_1 -> DESIGN_ARCH -> GATE_2 -> FULL_BUILD -> QA_LOOP -> GATE_3 -> RELEASED).',
          'Hard-cap QA <-> Engineering self-repair loops at exactly 2 iterations (MAX_QA_LOOPS = 2).',
          'Generate valid seo_meta.json, dist/sitemap.xml, and dist/robots.txt for every build.',
        ],
      },
      medium: {
        name: 'Surgical Revision & Growth Producer (Trung)',
        description: 'Tự động lọc đúng phòng ban liên quan khi Sếp Thành yêu cầu sửa (không chạy lại từ đầu), bảo toàn file đã duyệt.',
        requiredTools: ['dag-orchestrator', 'revision-classifier', 'seo-pack-gen', 'version-snapshot', 'zip-exporter'],
        modelHint: 'Gemini Carbon (Low) / Claude Haiku / GPT-mini',
        rules: [
          'Classify Vietnamese/English CEO revision instructions into the minimal impacted department set.',
          'Record touchedDepartments and preservedFiles transparently inside every version snapshot (v1.0 -> v1.1).',
          'Always re-run 06-qa-automation after any surgical revision.',
        ],
      },
      high: {
        name: 'Senior Technical SEO & Budget Lead (Cao)',
        description: 'Giám sát ngân sách token/USD realtime, phân tầng model mạnh/nhẹ theo độ khó và chuẩn hóa JSON-LD structured data.',
        requiredTools: ['dag-orchestrator', 'revision-classifier', 'budget-guard', 'seo-pack-gen', 'version-snapshot'],
        modelHint: 'Gemini Carbon (Medium) / Claude Sonnet',
        rules: [
          'Enforce maxBudgetUsd per project; pause into PAUSED_BUDGET before exceeding caps.',
          'Assign strong models to Product/Frontend/Backend/UIUX and light/fast models to Production/QA/DevOps.',
          'Produce clean Open Graph & Schema.org metadata inside seo_meta.json.',
        ],
      },
      paid: {
        name: 'Executive Producer & Growth Director (Trả phí)',
        description: 'Tổng chỉ huy phát hành toàn diện: báo cáo nghiệm thu Gate 1/2/3 cấp C-level và đóng gói ZIP sẵn sàng deploy.',
        requiredTools: ['dag-orchestrator', 'revision-classifier', 'budget-guard', 'seo-pack-gen', 'release-audit', 'zip-exporter'],
        modelHint: 'Gemini Helium (Medium) / Claude Opus',
        rules: [
          'Deliver executive summaries covering UX quality, SEO readiness, security audit, QA screenshots, and exact cost breakdown.',
          'Guarantee lossless version rollback and Soft Delete asset preservation into Company Library.',
        ],
      },
    },
  },
];

const TIER_ORDER = ['free', 'medium', 'high', 'paid'];
const registry = {
  version: '1.0.0',
  domain: 'web-studio',
  generatedAt: new Date().toISOString(),
  securityPolicy: {
    allowedExtensions: ['.md', '.json'],
    promptInjectionSanitized: true,
    blockedPatterns: FORBIDDEN_PATTERNS.map((p) => p.source),
  },
  skills: [],
};

fs.mkdirSync(SKILLS_ROOT, { recursive: true });

for (const dept of DEPARTMENTS) {
  for (const tier of TIER_ORDER) {
    const spec = dept.tiers[tier];
    const skillId = `${dept.id}-${tier}`;
    const relDir = path.join(dept.id, tier).replaceAll('\\', '/');
    const absDir = path.join(SKILLS_ROOT, dept.id, tier);
    const absFile = path.join(absDir, 'SKILL.md');
    const relFile = `.agent/skills/web-studio/${relDir}/SKILL.md`;

    const md = sanitizeMarkdown(
      `---
id: ${skillId}
name: "${spec.name}"
department: ${dept.id}
departmentLabel: "${dept.label}"
roomNode: ${dept.roomNode}
tier: ${tier}
source: "${dept.baseSource}"
requiredTools: [${spec.requiredTools.map((t) => `"${t}"`).join(', ')}]
modelHint: "${spec.modelHint}"
sanitized: true
---

# ${spec.name}

> **Phòng ban:** ${dept.label} (\`${dept.id}\`)  
> **Cấp độ:** \`${tier.toUpperCase()}\`  
> **Model khuyến nghị:** ${spec.modelHint}  
> **Nguồn tham khảo đã kiểm duyệt:** ${dept.baseSource}

## Mục tiêu
${spec.description}

## Công cụ thực thi bắt buộc
${spec.requiredTools.map((t) => `- \`${t}\``).join('\n')}

## Nguyên tắc & Tiêu chuẩn kỹ thuật
${spec.rules.map((r, i) => `${i + 1}. ${r}`).join('\n')}

## Hợp đồng đầu ra (Output Contract)
- Dữ liệu JSON tuân thủ strict Zod schema của backend \`server/web-studio\`.
- Tài nguyên được lưu tại \`workspaces/web-studio/<projectId>/<version>/\` và đăng ký trong \`asset_manifest.json\`.
- Bảo toàn nguyên vẹn file đã duyệt của các phòng ban không liên quan khi chạy **Surgical Revision**.
- Fallback an toàn về chế độ \`FREE\` khi chưa có API Key hoặc tool ngoài timeout.
`,
      skillId
    );

    fs.mkdirSync(absDir, { recursive: true });
    fs.writeFileSync(absFile, md, 'utf8');

    registry.skills.push({
      id: skillId,
      department: dept.id,
      tier,
      name: spec.name,
      description: spec.description,
      source: dept.baseSource,
      path: relFile,
      requiredTools: spec.requiredTools,
      modelHint: spec.modelHint,
      enabled: true,
      sanitized: true,
    });
  }
}

const registryPath = path.join(SKILLS_ROOT, 'skills-registry.json');
fs.writeFileSync(registryPath, JSON.stringify(registry, null, 2), 'utf8');
console.log(`[OK] Seeded ${registry.skills.length} sanitized Web Studio skills -> ${registryPath}`);
