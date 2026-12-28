import fs from 'node:fs';
import path from 'node:path';
import { invokeDepartmentLlm } from '../llm/providerClient.js';
import { loadActiveSkillMarkdown } from '../skills/skillLoader.js';
import { bundleWebWorkspace, type BundleResult } from '../tools/bundler.js';
import type { DepartmentConfig, DesignSystem, Prd, UploadedAssetMeta } from '../types/schemas.js';

function buildFallbackCss(ds: DesignSystem, isPrototype: boolean): string {
  const c = ds.colors;
  if (isPrototype) {
    return `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{font-family:system-ui,-apple-system,sans-serif;background:#f1f5f9;color:#0f172a;line-height:1.5;overflow-x:hidden}
.container{width:min(1120px,92%);margin:0 auto}
header{padding:18px 0;border-bottom:2px dashed #94a3b8;background:#fff}
.nav{display:flex;align-items:center;justify-content:space-between;gap:12px}
.hero{padding:48px 0;display:grid;grid-template-columns:1.1fr 0.9fr;gap:28px;align-items:center}
.wf-box{border:2px dashed #64748b;border-radius:14px;padding:18px;background:#fff}
.btn{padding:10px 18px;border-radius:999px;border:1.5px solid #0f172a;background:#0f172a;color:#fff;font-weight:600;cursor:pointer}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;padding:24px 0}
.tag{display:inline-block;padding:4px 10px;background:#e2e8f0;border-radius:999px;font-size:11px;font-weight:700;margin-bottom:10px}
@media(max-width:760px){.hero,.grid{grid-template-columns:1fr}}
`;
  }

  return `
:root{
  --bg:${c.bg};
  --surface:${c.surface};
  --surface-alt:${c.surfaceAlt};
  --ink:${c.ink};
  --muted:${c.muted};
  --accent:${c.accent};
  --accent-strong:${c.accentStrong};
  --border:${c.border};
  --r-card:${ds.typography.radiusCard};
  --r-pill:${ds.typography.radiusPill};
}
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
html{scroll-behavior:smooth}
body{
  font-family:${ds.typography.bodyFont};
  background:
    radial-gradient(900px 520px at 88% -8%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 62%),
    radial-gradient(760px 460px at 10% 6%, color-mix(in srgb, var(--ink) 8%, transparent), transparent 65%),
    var(--bg);
  color:var(--ink);
  line-height:1.58;
  overflow-x:hidden;
  -webkit-font-smoothing:antialiased;
}
.container{width:min(1200px,92%);margin:0 auto}
a{color:inherit;text-decoration:none}

.site-header{
  position:sticky;top:14px;z-index:20;margin:14px auto 0;width:min(1200px,92%);
  padding:10px 18px;border-radius:var(--r-pill);
  background:color-mix(in srgb, var(--surface) 76%, transparent);
  border:1px solid color-mix(in srgb, var(--surface) 70%, var(--border));
  backdrop-filter:blur(22px) saturate(170%);
  -webkit-backdrop-filter:blur(22px) saturate(170%);
  box-shadow:0 14px 36px rgba(10,20,38,0.10), inset 0 1px 0 rgba(255,255,255,0.65);
  display:flex;align-items:center;justify-content:space-between;gap:14px;
}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:15px}
.brand img{width:34px;height:34px;border-radius:10px;display:block}
.nav-links{display:flex;align-items:center;gap:22px;font-size:13px;font-weight:600;color:var(--muted)}
.nav-links a:hover{color:var(--ink)}

.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:8px;
  padding:12px 24px;border-radius:var(--r-pill);border:1px solid transparent;
  font-family:inherit;font-size:13.5px;font-weight:700;cursor:pointer;
  transition:transform .22s cubic-bezier(.22,1,.36,1), box-shadow .22s ease;
}
.btn:hover{transform:translateY(-2px)}
.btn-primary{
  background:linear-gradient(135deg,var(--accent),var(--accent-strong));
  color:#fff;box-shadow:0 12px 28px color-mix(in srgb, var(--accent-strong) 34%, transparent);
}
.btn-ghost{background:color-mix(in srgb, var(--surface) 78%, transparent);border-color:var(--border);color:var(--ink);backdrop-filter:blur(12px)}

.hero{
  padding:68px 0 46px;display:grid;grid-template-columns:1.05fr 0.95fr;gap:42px;align-items:center;
}
.eyebrow{
  display:inline-flex;align-items:center;gap:7px;padding:6px 14px;border-radius:var(--r-pill);
  background:color-mix(in srgb, var(--accent) 16%, transparent);
  border:1px solid color-mix(in srgb, var(--accent) 30%, transparent);
  color:var(--accent-strong);font-size:11.5px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;margin-bottom:16px;
}
.hero h1{font-family:${ds.typography.headingFont};font-size:clamp(34px,4.5vw,56px);line-height:1.06;letter-spacing:-0.03em;margin-bottom:16px}
.hero p{font-size:16px;color:var(--muted);max-width:52ch;margin-bottom:26px}
.hero-actions{display:flex;flex-wrap:wrap;gap:12px}
.hero-stage{
  position:relative;padding:12px;border-radius:30px;
  background:linear-gradient(155deg, color-mix(in srgb, var(--surface) 88%, transparent), color-mix(in srgb, var(--surface-alt) 62%, transparent));
  border:1px solid color-mix(in srgb, var(--surface) 60%, var(--border));
  backdrop-filter:blur(18px);
  box-shadow:0 32px 72px rgba(10,20,38,0.16), inset 0 1px 0 rgba(255,255,255,0.65);
}
.hero-stage img{width:100%;height:auto;display:block;border-radius:22px}
.hero-float{
  position:absolute;left:-14px;bottom:24px;padding:10px 14px;border-radius:16px;
  background:color-mix(in srgb, var(--surface) 86%, transparent);
  backdrop-filter:blur(18px);border:1px solid var(--border);
  box-shadow:0 14px 32px rgba(10,20,38,0.14);font-size:12px;font-weight:700;
}

section{padding:48px 0}
.sec-head{display:flex;align-items:end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:24px}
.sec-head h2{font-size:clamp(24px,3vw,36px);letter-spacing:-0.025em}
.sec-head p{font-size:14.5px;color:var(--muted);max-width:52ch}

.bento{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}
.grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.card{
  background:color-mix(in srgb, var(--surface) 84%, transparent);
  backdrop-filter:blur(14px);
  border:1px solid var(--border);border-radius:var(--r-card);padding:24px;
  box-shadow:0 12px 32px rgba(10,20,38,0.06);display:flex;flex-direction:column;gap:10px;
  transition:transform .2s ease, border-color .2s ease;
}
.card:hover{transform:translateY(-3px);border-color:color-mix(in srgb, var(--accent) 45%, var(--border))}
.metric{font-size:30px;font-weight:800;color:var(--accent-strong);letter-spacing:-0.03em}
.card h3{font-size:17px}
.card p{font-size:13.5px;color:var(--muted)}
.card-highlight{border:2px solid var(--accent);box-shadow:0 20px 46px color-mix(in srgb, var(--accent) 20%, transparent)}

.filter-bar{display:flex;gap:8px;flex-wrap:wrap}
.pill-btn{
  padding:8px 16px;border-radius:var(--r-pill);border:1px solid var(--border);
  background:var(--surface);color:var(--muted);font-size:12.5px;font-weight:700;cursor:pointer;
}
.pill-btn.is-active{background:var(--ink);color:var(--bg);border-color:var(--ink)}

.price-num{font-size:36px;font-weight:800;letter-spacing:-0.03em}
.feat-list{list-style:none;display:flex;flex-direction:column;gap:8px;font-size:13.5px;color:var(--muted);margin:6px 0 10px}
.feat-list li::before{content:'✓ ';color:var(--accent-strong);font-weight:800}

details.faq-item{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:16px 20px;margin-bottom:10px}
details.faq-item summary{font-weight:700;font-size:14.5px;cursor:pointer}
details.faq-item p{font-size:13.5px;color:var(--muted);margin-top:8px}

.cta-band{
  margin:28px 0 44px;padding:40px;border-radius:28px;
  background:linear-gradient(135deg,#0d1f36,#1b3557);color:#fff;
  display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;
  box-shadow:0 24px 60px rgba(10,20,38,0.22);
}
.cta-band p{color:rgba(255,255,255,0.78);font-size:14.5px;margin-top:6px}
footer{padding:24px 0 38px;border-top:1px solid var(--border);font-size:12.5px;color:var(--muted);text-align:center}

.modal-backdrop{
  position:fixed;inset:0;z-index:50;background:rgba(8,14,26,0.52);
  backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px;
}
.modal-backdrop.is-hidden{display:none}
.modal{
  width:min(460px,100%);background:var(--surface);color:var(--ink);
  border-radius:24px;padding:24px;border:1px solid var(--border);
  box-shadow:0 26px 64px rgba(0,0,0,0.26);display:flex;flex-direction:column;gap:12px;
}
.input{width:100%;padding:11px 14px;border-radius:12px;border:1px solid var(--border);background:var(--bg);color:var(--ink);font-family:inherit;font-size:13.5px}
@media(max-width:860px){
  .nav-links{display:none}
  .hero,.bento,.grid-2{grid-template-columns:1fr}
  .hero{padding:36px 0 24px}
  .hero-float{display:none}
}
`;
}

function buildFallbackAppTs(prd: Prd, ds: DesignSystem, isPrototype: boolean): string {
  const embeddedPrd = JSON.stringify(prd);
  const embeddedMood = JSON.stringify(ds.mood);
  const heroPath = JSON.stringify(ds.heroVisualPath || 'assets/brand/hero-visual.svg');

  return `// Fallback Editorial Template — TT GROUP AI Web Studio
const PRD = ${embeddedPrd};
const MOOD = ${embeddedMood};
const HERO_VISUAL_PATH = ${heroPath};
const IS_PROTO = ${isPrototype ? 'true' : 'false'};

let billing: 'monthly' | 'yearly' = 'monthly';
let activeCat = 'Tất cả';
const app = document.getElementById('app') ?? document.body;

function render() {
  const cats = ['Tất cả', ...Array.from(new Set(PRD.services.map((s) => s.category)))];
  const filtered = activeCat === 'Tất cả' ? PRD.services : PRD.services.filter((s) => s.category === activeCat);

  if (IS_PROTO) {
    app.innerHTML = \`
      <header><div class="container nav"><strong>[WIREFRAME · GATE 2] \${PRD.brandName}</strong><span class="tag">\${MOOD}</span></div></header>
      <main class="container">
        <section class="hero">
          <div class="wf-box"><span class="tag">\${PRD.siteType.toUpperCase()}</span><h1>\${PRD.headline}</h1><p style="margin:12px 0 18px;color:#475569">\${PRD.subheadline}</p><button class="btn" data-qa="open-contact">\${PRD.primaryCta}</button></div>
          <div class="wf-box" style="text-align:center"><img src="./assets/brand/logo.svg" alt="\${PRD.brandName}" style="width:68px;height:68px;margin-bottom:10px" /><img src="./\${HERO_VISUAL_PATH}" alt="Preview" style="width:100%;border-radius:12px" /></div>
        </section>
        <div class="grid">\${PRD.valueProps.map((v) => \`<div class="wf-box"><strong>\${v.metric}</strong><h3>\${v.title}</h3><p style="font-size:13px;color:#475569">\${v.description}</p></div>\`).join('')}</div>
      </main>
    \`;
    return;
  }

  app.innerHTML = \`
    <header class="site-header">
      <a class="brand" href="#top"><img src="./assets/brand/logo.svg" alt="\${PRD.brandName}" /><span>\${PRD.brandName}</span></a>
      <nav class="nav-links"><a href="#features">Điểm mạnh</a><a href="#services">Danh mục</a><a href="#pricing">Bảng giá</a><a href="#faq">FAQ</a></nav>
      <button type="button" class="btn btn-primary" data-qa="open-contact">\${PRD.primaryCta}</button>
    </header>
    <main id="top" class="container">
      <section class="hero">
        <div>
          <span class="eyebrow">● \${PRD.tagline}</span>
          <h1>\${PRD.headline}</h1>
          <p>\${PRD.subheadline}</p>
          <div class="hero-actions">
            <button type="button" class="btn btn-primary" data-qa="open-contact">\${PRD.primaryCta}</button>
            <a class="btn btn-ghost" href="#services">\${PRD.secondaryCta} →</a>
          </div>
        </div>
        <div class="hero-stage">
          <img src="./\${HERO_VISUAL_PATH}" alt="\${PRD.brandName}" />
          <div class="hero-float">✦ \${PRD.valueProps[0]?.metric ?? 'Premium'} · \${PRD.valueProps[0]?.title ?? ''}</div>
        </div>
      </section>
      <section id="features"><div class="bento">\${PRD.valueProps.map((v) => \`<article class="card"><div class="metric">\${v.metric}</div><h3>\${v.title}</h3><p>\${v.description}</p></article>\`).join('')}</div></section>
      <section id="services">
        <div class="sec-head">
          <div><h2>Danh mục nổi bật</h2><p>Lọc theo từng nhóm để khám phá chi tiết.</p></div>
          <div class="filter-bar">\${cats.map((c) => \`<button type="button" class="pill-btn \${activeCat === c ? 'is-active' : ''}" data-qa="filter-btn" data-cat="\${c}">\${c}</button>\`).join('')}</div>
        </div>
        <div class="grid-2">\${filtered.map((s) => \`<article class="card"><span class="eyebrow" style="margin-bottom:4px;width:fit-content">\${s.category}</span><h3>\${s.name}</h3><p>\${s.description}</p><div style="margin-top:auto;padding-top:8px;display:flex;justify-content:space-between;align-items:center"><strong>$\${s.priceMonthly}</strong><button type="button" class="pill-btn" data-qa="open-contact">Chọn ngay →</button></div></article>\`).join('')}</div>
      </section>
      <section id="pricing">
        <div class="sec-head">
          <div><h2>Bảng giá linh hoạt</h2><p>Chuyển đổi gói tháng hoặc năm tiết kiệm 20%.</p></div>
          <button type="button" class="pill-btn is-active" data-qa="billing-toggle">\${billing === 'monthly' ? 'Đang xem: Theo tháng (Đổi năm -20%)' : 'Đang xem: Theo năm (Đổi tháng)'}</button>
        </div>
        <div class="bento">\${PRD.pricingTiers.map((p) => \`<article class="card \${p.highlighted ? 'card-highlight' : ''}"><h3>\${p.name}</h3><div class="price-num">$\${billing === 'monthly' ? p.priceMonthly : p.priceYearly}<span style="font-size:13px;font-weight:500;color:var(--muted)"> / gói</span></div><ul class="feat-list">\${p.features.map((f) => \`<li>\${f}</li>\`).join('')}</ul><button type="button" class="btn \${p.highlighted ? 'btn-primary' : 'btn-ghost'}" style="margin-top:auto" data-qa="open-contact">\${PRD.primaryCta}</button></article>\`).join('')}</div>
      </section>
      <section id="faq"><div class="sec-head"><h2>Câu hỏi thường gặp</h2></div>\${PRD.faq.map((f) => \`<details class="faq-item"><summary>\${f.q}</summary><p>\${f.a}</p></details>\`).join('')}</section>
      <div class="cta-band"><div><h2>Sẵn sàng trải nghiệm \${PRD.brandName}?</h2><p>Liên hệ ngay để nhận tư vấn và ưu đãi độc quyền hôm nay.</p></div><button type="button" class="btn btn-primary" data-qa="open-contact">\${PRD.primaryCta} →</button></div>
    </main>
    <footer>© \${new Date().getFullYear()} \${PRD.brandName} · Crafted by TT GROUP AI Web Studio</footer>
    <div class="modal-backdrop is-hidden" data-qa="contact-modal">
      <div class="modal">
        <div style="display:flex;justify-content:space-between;align-items:center"><h3>\${PRD.primaryCta}</h3><button type="button" class="pill-btn" data-qa="close-contact">Đóng</button></div>
        <input class="input" type="text" placeholder="Họ và tên" id="lead-name" />
        <input class="input" type="email" placeholder="Email hoặc số điện thoại" id="lead-email" />
        <button type="button" class="btn btn-primary" id="lead-submit">Gửi yêu cầu</button>
        <div id="lead-ok" style="font-size:12.5px;color:#059669;font-weight:700"></div>
      </div>
    </div>
  \`;

  app.querySelectorAll<HTMLButtonElement>('[data-qa="filter-btn"]').forEach((b) => {
    b.addEventListener('click', () => { activeCat = b.dataset.cat ?? 'Tất cả'; render(); });
  });
  app.querySelector('[data-qa="billing-toggle"]')?.addEventListener('click', () => {
    billing = billing === 'monthly' ? 'yearly' : 'monthly';
    render();
  });
  const modal = app.querySelector<HTMLElement>('[data-qa="contact-modal"]');
  app.querySelectorAll('[data-qa="open-contact"]').forEach((b) => b.addEventListener('click', () => modal?.classList.remove('is-hidden')));
  app.querySelector('[data-qa="close-contact"]')?.addEventListener('click', () => modal?.classList.add('is-hidden'));
  app.querySelector('#lead-submit')?.addEventListener('click', () => {
    const ok = app.querySelector('#lead-ok');
    if (ok) ok.textContent = '✓ Đã ghi nhận yêu cầu thành công!';
  });
}

render();
`;
}

function parseAiWebJson(raw: string): { css: string; html: string; script: string } | null {
  try {
    const cleaned = raw.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    const match = cleaned.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : cleaned) as { css?: string; html?: string; script?: string };
    if (typeof parsed.css === 'string' && typeof parsed.html === 'string' && parsed.html.length > 200) {
      return {
        css: parsed.css,
        html: parsed.html,
        script: typeof parsed.script === 'string' ? parsed.script : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function copyDirSimple(src: string, dest: string): void {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const item of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, item.name);
    const d = path.join(dest, item.name);
    if (item.isDirectory()) copyDirSimple(s, d);
    else fs.copyFileSync(s, d);
  }
}

function listAssetsRelative(versionDir: string): string[] {
  const root = path.join(versionDir, 'assets');
  if (!fs.existsSync(root)) return [];
  const out: string[] = [];
  const walk = (dir: string, rel = '') => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) walk(path.join(dir, e.name), r);
      else out.push(`assets/${r}`);
    }
  };
  walk(root);
  return out;
}

function extractStandaloneHtml(raw: string): string | null {
  const cleaned = raw.replace(/```(?:html)?/gi, '').replace(/```/g, '').trim();
  const start = cleaned.search(/<!doctype\s+html|<html/i);
  const end = cleaned.toLowerCase().lastIndexOf('</html>');
  if (start >= 0 && end > start) {
    const html = cleaned.slice(start, end + 7);
    if (html.length > 800) return html;
  }
  return null;
}

export async function runFrontendWebAgent(params: {
  versionDir: string;
  prd: Prd;
  designSystem: DesignSystem;
  config: DepartmentConfig;
  mode: 'prototype' | 'full';
  revisionNote?: string;
  qaBugs?: string;
  rawPrompt?: string;
  uploadedAssets?: UploadedAssetMeta[];
}): Promise<{
  bundle: BundleResult;
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  usedModel: string;
  skillsChars: number;
  generatedByAi: boolean;
}> {
  const { versionDir, prd, designSystem, config, mode, revisionNote, qaBugs, rawPrompt, uploadedAssets } = params;
  const srcDir = path.join(versionDir, 'src');
  fs.mkdirSync(srcDir, { recursive: true });

  const skillMd = loadActiveSkillMarkdown('03-frontend-web3d', config.tier, config.enabledSkillIds);
  const heroPath = `./${designSystem.heroVisualPath || 'assets/brand/hero-visual.svg'}`;
  const logoPath = `./${designSystem.logoPath || 'assets/brand/logo.svg'}`;
  const existingAssets = listAssetsRelative(versionDir);
  const fullSpec = (rawPrompt || prd.subheadline || '').trim();
  const isSuperPromptSingleHtml =
    mode === 'full' &&
    (fullSpec.length > 900 || /một tệp html duy nhất|single html|hero slider|full-?screen/i.test(fullSpec));

  let cssCode = buildFallbackCss(designSystem, mode === 'prototype');
  let appTsCode = buildFallbackAppTs(prd, designSystem, mode === 'prototype');
  let usedModel = 'fallback-editorial';
  let promptTokens = 280;
  let completionTokens = 420;
  let costUsd = 0;
  let generatedByAi = false;

  // MODE A: Super-Prompt Standalone Single-File HTML (e.g. Vị Việt Hero Slider)
  if (isSuperPromptSingleHtml) {
    const assetRules = `DANH SÁCH FILE THẬT ĐANG CÓ TRONG THƯ MỤC assets/ (CHỈ ĐƯỢC TRỎ src="./..." TỚI ĐÚNG CÁC FILE NÀY, CẤM TRỎ TỚI FILE KHÔNG CÓ):
${existingAssets.map((a) => `- ./${a}`).join('\n') || '(Chưa có ảnh/video upload nào)'}

QUY TẮC ZERO-404 CỰC KỲ QUAN TRỌNG:
- Nếu file ảnh/video nhắc trong prompt CHƯA có trong danh sách file thật ở trên (ví dụ .webp/.mp4 chưa được Sếp upload), **TUYỆT ĐỐI KHÔNG** tạo thẻ <img src="assets/..."> hoặc <video src="assets/..."> trỏ tới file đó (sẽ gây lỗi 404!).
- Thay vào đó, hãy vẽ **TÁC PHẨM MINH HỌA STUDIO ĐỘ PHÂN GIẢI CAO BẰNG INLINE SVG + GRADIENT + BÓNG ĐỔ + HIỆU ỨNG CHUYỂN ĐỘNG CSS/CANVAS** đúng chính xác từng chi tiết của từng slide (ví dụ: lon cao + ly đá cạnh nhau ở chính giữa, nguyên liệu bay lơ lửng trượt ra khi vào slide, 2 lon mờ hai mép, giọt nước ngưng tụ, bọt gas sủi tăm...).
- Riêng khi một file thật CÓ trong danh sách (ví dụ Sếp đã upload ảnh/video/âm thanh), hãy ưu tiên gắn đúng "./assets/<tên_file>"!`;

    const sysSingle = `Bạn là Principal Awwwards Creative Technologist & Senior Motion Engineer tại TT GROUP AI Web Studio.
Áp dụng đầy đủ các Skill đã cài:
${skillMd.slice(0, 4200)}

NHIỆM VỤ: Xây dựng **MỘT TỆP HTML DUY NHẤT HOÀN CHỈNH** (<!doctype html>...</html>, toàn bộ CSS + JS inline trong 1 file) bám sát TUYỆT ĐỐI từng chi tiết bố cục, màu sắc, typography, công thức scale, animation, slider, fly-to-cart, mobile responsive và prefers-reduced-motion trong prompt của Sếp Thành.

${assetRules}

CHECKLIST KỸ THUẬT BẮT BUỘC:
1. Chỉ trả về MÃ HTML THUẦN từ <!doctype html> đến </html> (không giải thích, không bọc JSON).
2. Tải Google Fonts đúng theo yêu cầu (hỗ trợ đầy đủ dấu tiếng Việt).
3. Có ĐÚNG 1 thẻ <h1> (trên slide 1), các slide sau dùng <h2>.
4. Có đầy đủ id/class tương tác: #prev, #next, #dashes (role="tablist"), nút .btn.fill ("Mua Ngay") tạo hiệu ứng bay vào nút .cart + squish WAAPI + span.badge đếm số lượng.
5. Responsive 100% ở Desktop 1280×800 và Mobile 390×844, html/body { overflow: hidden; max-width: 100%; } — ZERO tràn ngang!
6. Zero lỗi JS runtime, zero lỗi console, zero HTTP 404!`;

    const userSingle = `TÊN DỰ ÁN: ${prd.brandName}\n\nĐẶC TẢ CHI TIẾT CỦA SẾP THÀNH:\n${fullSpec.slice(0, 18000)}${uploadedAssets?.length ? `\n\nTỆP ĐÃ TẢI LÊN:\n${uploadedAssets.map((u) => `- ./${u.path} (${u.kind})`).join('\n')}` : ''}${revisionNote ? `\n\nYÊU CẦU CHỈNH SỬA:\n${revisionNote}` : ''}${qaBugs ? `\n\nCÁC LỖI PLAYWRIGHT QA CẦN SỬA TRIỆT ĐỂ:\n${qaBugs}` : ''}`;

    const llm = await invokeDepartmentLlm(config, sysSingle, userSingle, () => '', {
      forceMaxTokens: 28000,
      timeoutMs: 95000,
    });
    usedModel = llm.usedModel;
    promptTokens = llm.promptTokens;
    completionTokens = llm.completionTokens;
    costUsd = llm.costUsd;

    const standaloneHtml = llm.text ? extractStandaloneHtml(llm.text) : null;
    if (standaloneHtml) {
      const distDir = path.join(versionDir, 'dist');
      fs.mkdirSync(distDir, { recursive: true });
      copyDirSimple(path.join(versionDir, 'assets'), path.join(distDir, 'assets'));
      for (const jf of ['prd.json', 'design_system.json', 'asset_manifest.json', 'seo_meta.json']) {
        const p = path.join(versionDir, jf);
        if (fs.existsSync(p)) fs.copyFileSync(p, path.join(distDir, jf));
      }
      const outHtml = path.join(distDir, 'index.html');
      fs.writeFileSync(outHtml, standaloneHtml, 'utf8');
      fs.writeFileSync(path.join(srcDir, 'standalone.html'), standaloneHtml, 'utf8');
      const bundleBytes = Buffer.byteLength(standaloneHtml, 'utf8');
      return {
        bundle: { ok: true, entryHtml: outHtml, bundlePath: outHtml, bundleBytes, errors: [] },
        promptTokens,
        completionTokens,
        costUsd,
        usedModel,
        skillsChars: skillMd.length,
        generatedByAi: true,
      };
    }
  }

  // MODE B: Standard Bespoke AI JSON ({ css, html, script }) -> esbuild bundle

  if (mode === 'full') {
    const systemPrompt = `Bạn là Principal Awwwards Web Designer & Senior Frontend Engineer tại TT GROUP AI Web Studio.
Áp dụng đầy đủ các Skill cao cấp đã cài (frontend-design, build-awwwards-quality-sites, animation-systems, refract-liquid-glass, web-design-guidelines):
${skillMd.slice(0, 4800)}

QUY TẮC BẮT BUỘC (KHÔNG ĐƯỢC VI PHẠM):
1. CHỈ trả về JSON hợp lệ dạng: { "css": "...", "html": "...", "script": "..." } (không bọc markdown).
2. Thiết kếwebsite ĐẲNG CẤP AWWWARDS — hiện đại, giàu chiều sâu ánh sáng, typography táo bạo, glassmorphism tinh tế, bento grid không đối xứng, floating hero badges, micro-interactions mượt, scroll reveal bằng IntersectionObserver, tôn trọng prefers-reduced-motion. Thiết kế riêng biệt cho ngành của "${prd.brandName}" (${prd.siteType}), TUYỆT ĐỐI không làm layout thẻ phẳng nhàm chán!
3. Phải có ĐÚNG 1 thẻ <h1> duy nhất (chuẩn SEO).
4. Phải dùng đúng đường dẫn ảnh nội bộ: logo là "${logoPath}", ảnh Hero là "${heroPath}". CẤM dùng URL ảnh ngoài (unsplash, pexels, placeholder...) để tránh lỗi 404.
5. Phải giữ đầy đủ thuộc tính kiểm thử Playwright sau:
   - Nút đổi chu kỳ tháng/năm: data-qa="billing-toggle"
   - Các nút lọc danh mục: data-qa="filter-btn" (ít nhất 2 nút)
   - Nút mở modal đặt lịch/mua hàng: data-qa="open-contact"
   - Khối modal: data-qa="contact-modal" (mặc định có class is-hidden với display:none)
   - Nút đóng modal: data-qa="close-contact"
6. Responsive 100% trên Desktop (1280px) và Mobile (390px), BẮT BUỘC đặt html, body { overflow-x: hidden; max-width: 100%; } để 0 tràn ngang!
7. Trong "script": chỉ viết JS thuần an toàn (không dùng TypeScript type annotation, không import/export, không lỗi runtime null).`;

    const userPrompt = `Thương hiệu: ${prd.brandName}
Tagline: ${prd.tagline}
Headline: ${prd.headline}
Mô tả: ${prd.subheadline}
Loại web: ${prd.siteType} | Mood: ${designSystem.mood}
Palette bắt buộc: ${JSON.stringify(designSystem.colors)}
ValueProps: ${JSON.stringify(prd.valueProps)}
Sản phẩm/Dịch vụ: ${JSON.stringify(prd.services)}
Bảng giá: ${JSON.stringify(prd.pricingTiers)}
FAQ: ${JSON.stringify(prd.faq)}
CTA chính: "${prd.primaryCta}" | CTA phụ: "${prd.secondaryCta}"
${revisionNote ? `YÊU CẦU CHỈNH SỬA MỚI: ${revisionNote}` : ''}
${qaBugs ? `SỬA CÁC LỖI PLAYWRIGHT QA SAU: ${qaBugs}` : ''}

Hãy xuất JSON { "css", "html", "script" } chất lượng studio đẳng cấp cao nhất!`;

    const llm = await invokeDepartmentLlm(
      config,
      systemPrompt,
      userPrompt,
      () => '',
      { responseMimeType: 'application/json', forceMaxTokens: 16384, timeoutMs: 65000 }
    );

    usedModel = llm.usedModel;
    promptTokens = llm.promptTokens;
    completionTokens = llm.completionTokens;
    costUsd = llm.costUsd;

    const parsed = llm.text ? parseAiWebJson(llm.text) : null;
    if (parsed) {
      const safeCss = `html,body{overflow-x:hidden;max-width:100%}\n.is-hidden{display:none!important}\n${parsed.css}`;
      const wrappedTs = `// Generated by ${llm.usedModel} with ${skillMd.length} chars of Web Studio skills
const rootEl = document.getElementById('app') || document.body;
rootEl.innerHTML = ${JSON.stringify(parsed.html)};
try {
${parsed.script}
} catch (err) {
  console.warn('UI init warning:', err);
}
// Safe modal & basic QA hook fallback guarantee
(() => {
  const modal = rootEl.querySelector('[data-qa="contact-modal"]');
  rootEl.querySelectorAll('[data-qa="open-contact"]').forEach((btn) => {
    btn.addEventListener('click', () => { if (modal) { modal.classList.remove('is-hidden'); (modal as HTMLElement).style.display = 'flex'; } });
  });
  const close = rootEl.querySelector('[data-qa="close-contact"]');
  if (close && modal) {
    close.addEventListener('click', () => { modal.classList.add('is-hidden'); (modal as HTMLElement).style.display = 'none'; });
  }
})();
`;
      cssCode = safeCss;
      appTsCode = wrappedTs;
      generatedByAi = true;
    }
  }

  const cssFile = mode === 'prototype' ? 'prototype.css' : 'styles.css';
  const tsFile = mode === 'prototype' ? 'prototype.ts' : 'app.ts';
  const cssPath = path.join(srcDir, cssFile);
  const entryTsPath = path.join(srcDir, tsFile);

  fs.writeFileSync(cssPath, cssCode, 'utf8');
  fs.writeFileSync(entryTsPath, appTsCode, 'utf8');

  let bundle = await bundleWebWorkspace({
    versionDir,
    entryTsPath,
    cssPath,
    outDirName: mode === 'prototype' ? 'prototype' : 'dist',
    title: prd.brandName,
    description: prd.subheadline,
  });

  // If AI-generated JS failed esbuild compilation, safely fall back to upgraded editorial template
  if (!bundle.ok && generatedByAi) {
    cssCode = buildFallbackCss(designSystem, false);
    appTsCode = buildFallbackAppTs(prd, designSystem, false);
    fs.writeFileSync(cssPath, cssCode, 'utf8');
    fs.writeFileSync(entryTsPath, appTsCode, 'utf8');
    bundle = await bundleWebWorkspace({
      versionDir,
      entryTsPath,
      cssPath,
      outDirName: 'dist',
      title: prd.brandName,
      description: prd.subheadline,
    });
    generatedByAi = false;
  }

  return { bundle, promptTokens, completionTokens, costUsd, usedModel, skillsChars: skillMd.length, generatedByAi };
}
