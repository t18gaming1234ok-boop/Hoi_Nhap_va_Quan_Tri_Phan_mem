import fs from 'node:fs';
import path from 'node:path';
import { getSecretKey } from '../config/settingsStore.js';
import { generateNanoBananaImage, invokeDepartmentLlm } from '../llm/providerClient.js';
import { loadActiveSkillMarkdown } from '../skills/skillLoader.js';
import { DesignSystemSchema, type AssetManifest, type DepartmentConfig, type DesignSystem, type Prd, type UploadedAssetMeta } from '../types/schemas.js';

export function readOrInitManifest(versionDir: string, version: string): AssetManifest {
  const p = path.join(versionDir, 'asset_manifest.json');
  if (fs.existsSync(p)) {
    try {
      return JSON.parse(fs.readFileSync(p, 'utf8')) as AssetManifest;
    } catch {
      // re-init
    }
  }
  return { version, generatedAt: new Date().toISOString(), entries: {} };
}

export function writeManifest(versionDir: string, manifest: AssetManifest): void {
  manifest.generatedAt = new Date().toISOString();
  fs.writeFileSync(path.join(versionDir, 'asset_manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
}

function paletteForMood(mood: Prd['paletteMood']): DesignSystem['colors'] {
  if (mood === 'midnight-dark') {
    return {
      bg: '#080d18',
      surface: '#101829',
      surfaceAlt: '#162138',
      ink: '#f8fafc',
      muted: '#94a3b8',
      accent: '#f5be58',
      accentStrong: '#d9931e',
      border: 'rgba(255,255,255,0.12)',
    };
  }
  if (mood === 'emerald-eco') {
    return {
      bg: '#f2f7f4',
      surface: '#ffffff',
      surfaceAlt: '#e4efe9',
      ink: '#0e2920',
      muted: '#48665c',
      accent: '#1a8b66',
      accentStrong: '#10664a',
      border: 'rgba(14,41,32,0.11)',
    };
  }
  if (mood === 'navy-tech') {
    return {
      bg: '#f2f6fb',
      surface: '#ffffff',
      surfaceAlt: '#e3ecf7',
      ink: '#0d213a',
      muted: '#4e627d',
      accent: '#2563eb',
      accentStrong: '#1d4ed8',
      border: 'rgba(13,33,58,0.11)',
    };
  }
  if (mood === 'editorial-warm') {
    return {
      bg: '#f7f1e8',
      surface: '#fffcf7',
      surfaceAlt: '#ede2d2',
      ink: '#261a12',
      muted: '#6c5646',
      accent: '#c06533',
      accentStrong: '#964920',
      border: 'rgba(38,26,18,0.11)',
    };
  }
  return {
    bg: '#f5f6f9',
    surface: '#ffffff',
    surfaceAlt: '#ebedf3',
    ink: '#0f1f36',
    muted: '#53647a',
    accent: '#d99e36',
    accentStrong: '#b27816',
    border: 'rgba(15,31,54,0.10)',
  };
}

function buildLogoSvg(brandName: string, colors: DesignSystem['colors']): string {
  const initials =
    brandName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? '')
      .join('') || 'TT';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <defs>
    <linearGradient id="lgA" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${colors.accent}"/>
      <stop offset="100%" stop-color="${colors.accentStrong}"/>
    </linearGradient>
    <linearGradient id="lgB" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${colors.ink}"/>
      <stop offset="100%" stop-color="#1d3557"/>
    </linearGradient>
  </defs>
  <rect x="6" y="6" width="108" height="108" rx="30" fill="url(#lgB)"/>
  <rect x="13" y="13" width="94" height="94" rx="23" fill="none" stroke="url(#lgA)" stroke-width="3" opacity="0.92"/>
  <circle cx="92" cy="28" r="5" fill="${colors.accent}"/>
  <text x="60" y="73" text-anchor="middle" font-family="'Plus Jakarta Sans',system-ui,sans-serif" font-size="38" font-weight="800" fill="url(#lgA)" letter-spacing="-1">${initials}</text>
</svg>`;
}

function buildFallbackHeroSvg(brandName: string, prd: Prd, colors: DesignSystem['colors']): string {
  const safeName = brandName.replace(/[<>&"]/g, '').slice(0, 24);
  const safeTag = prd.tagline.replace(/[<>&"]/g, '').slice(0, 38);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 560" width="800" height="560">
  <defs>
    <radialGradient id="glow1" cx="72%" cy="28%" r="55%">
      <stop offset="0%" stop-color="${colors.accent}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${colors.accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${colors.ink}"/>
      <stop offset="100%" stop-color="#182a45"/>
    </linearGradient>
    <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${colors.accent}"/>
      <stop offset="100%" stop-color="${colors.accentStrong}"/>
    </linearGradient>
  </defs>
  <rect width="800" height="560" rx="34" fill="url(#bgGrad)"/>
  <rect width="800" height="560" rx="34" fill="url(#glow1)"/>
  <g opacity="0.14" stroke="#ffffff" stroke-width="1">
    <line x1="80" y1="0" x2="80" y2="560"/><line x1="240" y1="0" x2="240" y2="560"/>
    <line x1="400" y1="0" x2="400" y2="560"/><line x1="560" y1="0" x2="560" y2="560"/>
    <line x1="0" y1="140" x2="800" y2="140"/><line x1="0" y1="280" x2="800" y2="280"/>
    <line x1="0" y1="420" x2="800" y2="420"/>
  </g>
  <circle cx="520" cy="270" r="158" fill="none" stroke="url(#goldGrad)" stroke-width="2" opacity="0.45"/>
  <circle cx="520" cy="270" r="118" fill="url(#goldGrad)" opacity="0.16"/>
  <polygon points="520,130 638,200 638,340 520,410 402,340 402,200" fill="rgba(255,255,255,0.06)" stroke="url(#goldGrad)" stroke-width="2.5"/>
  <polygon points="520,175 598,220 598,312 520,358 442,312 442,220" fill="url(#goldGrad)" opacity="0.88"/>
  <rect x="44" y="42" width="166" height="32" rx="16" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.22)"/>
  <text x="64" y="62" font-family="system-ui,sans-serif" font-size="11.5" font-weight="700" fill="#fff" letter-spacing="1.2">SIGNATURE EDITION</text>
  <text x="48" y="468" font-family="system-ui,sans-serif" font-size="40" font-weight="800" fill="#ffffff" letter-spacing="-0.8">${safeName}</text>
  <text x="48" y="502" font-family="system-ui,sans-serif" font-size="16" fill="rgba(255,255,255,0.72)">${safeTag}</text>
</svg>`;
}

function extractCleanSvg(raw: string): string | null {
  const cleaned = raw.replace(/```(?:svg|xml|html)?/gi, '').replace(/```/g, '').trim();
  const match = cleaned.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return null;
  let svg = match[0];
  // Strict safety check: strip any script or event handlers
  if (/<script|javascript:|onerror=|onload=/i.test(svg)) return null;
  if (!/xmlns=/i.test(svg)) {
    svg = svg.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  return svg;
}

export async function runUiUxBrandAgent(params: {
  versionDir: string;
  version: string;
  prd: Prd;
  config: DepartmentConfig;
  revisionNote?: string;
  rawPrompt?: string;
  uploadedAssets?: UploadedAssetMeta[];
}): Promise<{
  designSystem: DesignSystem;
  createdFiles: string[];
  promptTokens: number;
  completionTokens: number;
  costUsd: number;
  usedModel: string;
  imageNote: string;
  skillsChars: number;
}> {
  const { versionDir, version, prd, config, revisionNote, rawPrompt, uploadedAssets } = params;
  const brandDir = path.join(versionDir, 'assets', 'brand');
  fs.mkdirSync(brandDir, { recursive: true });

  const skillMd = loadActiveSkillMarkdown('02-uiux-brand', config.tier, config.enabledSkillIds);

  let mood = prd.paletteMood;
  const lower = (revisionNote || '').toLowerCase();
  if (/tối|dark|đêm/.test(lower)) mood = 'midnight-dark';
  else if (/xanh lá|emerald|eco|spa/.test(lower)) mood = 'emerald-eco';
  else if (/navy|xanh dương|blue|tech/.test(lower)) mood = 'navy-tech';
  else if (/ấm|warm|editorial/.test(lower)) mood = 'editorial-warm';
  else if (/vàng|gold|luxury/.test(lower)) mood = 'luxury-gold';

  let colors = paletteForMood(mood);
  let heroImagePrompt = `Studio luxury commercial product hero photography for "${prd.brandName}" (${prd.siteType}). Subject: ${(rawPrompt || prd.subheadline).slice(0, 600)}. Aesthetic mood: ${mood}. Clean architectural composition, soft volumetric lighting, high-craft frosted glass & metallic accents matching ${colors.accent}, zero embedded text, 16:10 widescreen.`;
  const hasUploadedMedia = Boolean(uploadedAssets && uploadedAssets.some((u) => u.kind === 'image' || u.kind === 'video'));
  let totalPromptTok = 0;
  let totalCompTok = 0;
  let totalCost = 0;
  let usedModel = config.modelId;

  // Step A: Invoke live Gemini with all 10 UI/UX skills to craft intentional Design System + Nano Banana art prompt
  const dsRes = await invokeDepartmentLlm(
    config,
    `Bạn là Executive Creative Director tại TT GROUP AI Web Studio. Vận dụng các Skill UI/UX đã cài:\n${skillMd.slice(0, 3800)}\nTrả về JSON duy nhất gồm: mood, colors (bg, surface, surfaceAlt, ink, muted, accent, accentStrong, border — đảm bảo tương phản WCAG AA), typography (headingFont, bodyFont, radiusCard, radiusPill), heroImagePrompt (tiếng Anh chi tiết chuẩn nhiếp ảnh studio cho Nano Banana).`,
    `Thương hiệu: ${prd.brandName}\nLoại web: ${prd.siteType}\nMô tả: ${prd.subheadline}\nMood gợi ý: ${mood}${revisionNote ? `\nYêu cầu sửa: ${revisionNote}` : ''}`,
    () =>
      JSON.stringify({
        mood,
        colors,
        typography: {
          headingFont: "'Plus Jakarta Sans', system-ui, sans-serif",
          bodyFont: "'Be Vietnam Pro', 'Plus Jakarta Sans', system-ui, sans-serif",
          radiusCard: '22px',
          radiusPill: '999px',
        },
        heroImagePrompt,
      }),
    { responseMimeType: 'application/json', forceMaxTokens: 2048 }
  );
  totalPromptTok += dsRes.promptTokens;
  totalCompTok += dsRes.completionTokens;
  totalCost += dsRes.costUsd;
  usedModel = dsRes.usedModel;

  let typography = {
    headingFont: "'Plus Jakarta Sans', system-ui, sans-serif",
    bodyFont: "'Be Vietnam Pro', 'Plus Jakarta Sans', system-ui, sans-serif",
    radiusCard: '22px',
    radiusPill: '999px',
  };
  try {
    const m = dsRes.text.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(m ? m[0] : dsRes.text) as {
      mood?: string;
      colors?: DesignSystem['colors'];
      typography?: DesignSystem['typography'];
      heroImagePrompt?: string;
    };
    if (parsed.colors?.bg && parsed.colors?.ink && parsed.colors?.accent) {
      colors = { ...colors, ...parsed.colors };
    }
    if (parsed.typography?.headingFont && parsed.typography?.bodyFont) {
      typography = { ...typography, ...parsed.typography };
    }
    if (parsed.mood) mood = parsed.mood as Prd['paletteMood'];
    if (parsed.heroImagePrompt && parsed.heroImagePrompt.length > 20) {
      heroImagePrompt = parsed.heroImagePrompt;
    }
  } catch {
    // keep curated palette
  }

  const logoAbs = path.join(brandDir, 'logo.svg');
  fs.writeFileSync(logoAbs, buildLogoSvg(prd.brandName, colors), 'utf8');

  const heroSvgAbs = path.join(brandDir, 'hero-visual.svg');
  let finalHeroRel = 'assets/brand/hero-visual.svg';
  let finalHeroAbs = heroSvgAbs;
  let finalHeroMime = 'image/svg+xml';
  let finalHeroDesc = `Minh họa Hero SVG (${mood})`;
  let imageNote = '';
  const createdFiles = ['design_system.json', 'assets/brand/logo.svg'];

  if (hasUploadedMedia) {
    imageNote = `Đã nhận ${uploadedAssets!.length} tệp media tải lên từ Sếp Thành — ưu tiên sử dụng trực tiếp trong giao diện.`;
  }

  // Step B: Try real Nano Banana image generation first!
  if (!hasUploadedMedia && config.provider === 'nano-banana' && (getSecretKey('imageGen') || getSecretKey('gemini'))) {
    try {
      const generated = await generateNanoBananaImage({ modelId: config.modelId, prompt: heroImagePrompt });
      const fileName = `hero-visual.${generated.ext}`;
      const absOut = path.join(brandDir, fileName);
      fs.writeFileSync(absOut, generated.buffer);
      finalHeroRel = `assets/brand/${fileName}`;
      finalHeroAbs = absOut;
      finalHeroMime = generated.mimeType;
      finalHeroDesc = `Ảnh Hero tạo bởi Nano Banana (${generated.usedModel})`;
      imageNote = `Nano Banana (${generated.usedModel}) đã tạo ảnh thật (${Math.round(generated.buffer.length / 1024)} KB).`;
      totalCost += generated.costUsd;
      usedModel = generated.usedModel;
      createdFiles.push(finalHeroRel);
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      imageNote = `Nano Banana chưa tạo được ảnh (${reason.slice(0, 160)}) → Đang dùng Gemini Art Director vẽ Hero SVG nghệ thuật theo đúng chủ đề.`;
    }
  } else {
    imageNote = 'Chưa bật Nano Banana hoặc thiếu key → Dùng Gemini Art Director vẽ Hero SVG nghệ thuật.';
  }

  // Step C: If Nano Banana didn't emit a raster image, invoke live Gemini SVG Art Director (bespoke topic-specific illustration!)
  if (finalHeroRel === 'assets/brand/hero-visual.svg') {
    const svgRes = await invokeDepartmentLlm(
      config,
      `Bạn là Senior Vector Art Director đẳng cấp Awwwards. Hãy thiết kế MỘT file <svg viewBox="0 0 800 560" xmlns="http://www.w3.org/2000/svg"> minh họa SẢN PHẨM/CHỦ ĐỀ THỰC TẾ của thương hiệu (TUYỆT ĐỐI KHÔNG vẽ 3 ô dashboard chung chung!). Dùng gradients mượt, ánh sáng khối, glass layers, bóng đổ, hình dáng sản phẩm nhận diện rõ (VD: đôi giày sneaker 3D khí động học nếu bán giày, ly cold brew phát sáng nếu bán cà phê, cụm node AI/cloud kính mờ nếu SaaS). KHÔNG chứa <script>. Chỉ trả về mã SVG thuần bắt đầu bằng <svg và kết thúc bằng </svg>.`,
      `Thương hiệu: ${prd.brandName}\nLoại web: ${prd.siteType}\nChủ đề chi tiết: ${prd.subheadline}\nBảng màu: nền tối/sáng ${colors.ink} / ${colors.bg}, nhấn ${colors.accent} -> ${colors.accentStrong}.`,
      () => buildFallbackHeroSvg(prd.brandName, prd, colors),
      { forceMaxTokens: 4096, timeoutMs: 40000 }
    );
    totalPromptTok += svgRes.promptTokens;
    totalCompTok += svgRes.completionTokens;
    totalCost += svgRes.costUsd;
    const validSvg = extractCleanSvg(svgRes.text);
    if (validSvg) {
      fs.writeFileSync(heroSvgAbs, validSvg, 'utf8');
      finalHeroDesc = `Hero Vector nghệ thuật thiết kế bởi ${svgRes.usedModel}`;
    } else {
      fs.writeFileSync(heroSvgAbs, buildFallbackHeroSvg(prd.brandName, prd, colors), 'utf8');
      finalHeroDesc = `Hero Vector nghệ thuật (${mood})`;
    }
    createdFiles.push('assets/brand/hero-visual.svg');
  }

  const designSystem: DesignSystem = DesignSystemSchema.parse({
    mood,
    colors,
    typography,
    logoPath: 'assets/brand/logo.svg',
    heroVisualPath: finalHeroRel,
  });
  fs.writeFileSync(path.join(versionDir, 'design_system.json'), JSON.stringify(designSystem, null, 2), 'utf8');

  const manifest = readOrInitManifest(versionDir, version);
  manifest.entries.brand_logo = {
    id: 'brand_logo',
    type: 'brand',
    path: 'assets/brand/logo.svg',
    mimeType: 'image/svg+xml',
    bytes: fs.statSync(logoAbs).size,
    producedBy: '02-uiux-brand',
    tier: config.tier,
    description: `Logo SVG thương hiệu (${mood})`,
  };
  manifest.entries.hero_visual = {
    id: 'hero_visual',
    type: 'brand',
    path: finalHeroRel,
    mimeType: finalHeroMime,
    bytes: fs.statSync(finalHeroAbs).size,
    producedBy: '02-uiux-brand',
    tier: config.tier,
    description: finalHeroDesc,
  };
  writeManifest(versionDir, manifest);

  return {
    designSystem,
    createdFiles,
    promptTokens: totalPromptTok,
    completionTokens: totalCompTok,
    costUsd: Number(totalCost.toFixed(6)),
    usedModel,
    imageNote,
    skillsChars: skillMd.length,
  };
}
