import fs from 'node:fs';
import path from 'node:path';
import { invokeDepartmentLlm } from '../llm/providerClient.js';
import { loadActiveSkillMarkdown } from '../skills/skillLoader.js';
import { PrdSchema, type DepartmentConfig, type Prd, type Tier, type UploadedAssetMeta } from '../types/schemas.js';

function inferSiteType(prompt: string): Prd['siteType'] {
  const lower = prompt.toLowerCase();
  if (/bán giày|giày|sneaker|nike|adidas|thời trang|bán hàng|shop|cửa hàng|ecommerce|đặt món|cà phê|coffee|trà|sản phẩm|store/.test(lower)) return 'ecommerce';
  if (/saas|phần mềm|dashboard|nền tảng|platform|ai app|cloud/.test(lower)) return 'saas';
  if (/portfolio|hồ sơ|studio|cá nhân|ảnh|kiến trúc|nội thất/.test(lower)) return 'portfolio';
  if (/công ty|tập đoàn|doanh nghiệp|corporate/.test(lower)) return 'corporate';
  return 'landing';
}

function inferPaletteMood(prompt: string): Prd['paletteMood'] {
  const lower = prompt.toLowerCase();
  if (/tối|dark|cyber|neon|đêm|midnight|obsidian/.test(lower)) return 'midnight-dark';
  if (/xanh lá|eco|sức khỏe|spa|thiên nhiên|cafe|coffee|matcha/.test(lower)) return 'emerald-eco';
  if (/công nghệ|ai|cloud|saas|tech|navy/.test(lower)) return 'navy-tech';
  if (/ấm|ẩm thực|kiến trúc|nội thất|warm|editorial|gỗ|cà phê/.test(lower)) return 'editorial-warm';
  return 'luxury-gold';
}

function buildDeterministicPrd(title: string, prompt: string, tier: Tier): Prd {
  const siteType = inferSiteType(prompt);
  const paletteMood = inferPaletteMood(prompt);
  const estMap: Record<Tier, number> = { free: 0, medium: 0.05, high: 0.28, paid: 1.1 };

  if (siteType === 'ecommerce') {
    return {
      brandName: title,
      tagline: 'Phiên bản chính hãng · Thiết kế vượt giới hạn',
      headline: `${title} — Đánh thức mọi chuyển động đỉnh cao`,
      subheadline: prompt.trim(),
      siteType,
      paletteMood,
      primaryCta: 'Mua ngay',
      secondaryCta: 'Khám phá bộ sưu tập',
      sections: ['Hero Showcase', 'Điểm khác biệt', 'Bộ sưu tập nổi bật', 'Combo & Ưu đãi', 'Cảm nhận khách hàng', 'FAQ', 'Đặt hàng'],
      valueProps: [
        { title: 'Chính hãng 100%', description: 'Kiểm định nguồn gốc từng sản phẩm, tem bảo hành điện tử và đổi trả miễn phí 30 ngày.', metric: '30 Ngày Đổi' },
        { title: 'Thiết kế công thái học', description: 'Tối ưu độ êm ái, bền bỉ và hiệu năng cho phong cách sống năng động mỗi ngày.', metric: '4.9/5 Sao' },
        { title: 'Giao siêu tốc 2 giờ', description: 'Đóng gói chuẩn boutique, giao nội thành trong 2H và miễn phí vận chuyển toàn quốc.', metric: '2H Express' },
      ],
      services: [
        { id: 'prd-01', category: 'Mới nhất', name: `${title} Air Obsidian`, description: 'Phối màu giới hạn, đệm khí đa tầng siêu nhẹ và chất liệu cao cấp thoáng khí.', priceMonthly: 189 },
        { id: 'prd-02', category: 'Bán chạy', name: `${title} Street Icon`, description: 'Form dáng kinh điển dễ phối đồ, bền bỉ vượt thời gian cho mọi hành trình.', priceMonthly: 139 },
        { id: 'prd-03', category: 'Hiệu năng', name: `${title} Velocity Pro`, description: 'Tối ưu phản hồi năng lượng cho chạy bộ, tập luyện cường độ cao.', priceMonthly: 169 },
        { id: 'prd-04', category: 'Phụ kiện', name: 'Care Kit Chăm sóc Cao cấp', description: 'Bộ dung dịch vệ sinh chuyên dụng, giữ form và màu sắc luôn sắc nét như mới.', priceMonthly: 35 },
      ],
      pricingTiers: [
        { name: 'Classic Edition', priceMonthly: 119, priceYearly: 95, features: ['1 sản phẩm dòng Classic', 'Bảo hành chính hãng 6 tháng', 'Hộp trưng bày tiêu chuẩn'], highlighted: false },
        { name: 'Pro Collector', priceMonthly: 179, priceYearly: 145, features: ['1 sản phẩm dòng Velocity Pro', 'Bộ vệ sinh Care Kit cao cấp', 'Giao siêu tốc 2H nội thành', 'Đổi size miễn phí 30 ngày'], highlighted: true },
        { name: 'Limited Vault', priceMonthly: 299, priceYearly: 249, features: ['Phiên bản giới hạn đánh số riêng', 'Bảo hành toàn diện 12 tháng', 'Túi du lịch & phụ kiện độc quyền', 'Tư vấn phối đồ 1-1'], highlighted: false },
      ],
      faq: [
        { q: 'Làm sao để chọn đúng size / phiên bản phù hợp?', a: 'Chỉ cần gửi số đo hoặc nhu cầu sử dụng qua form đặt tư vấn, chuyên viên sẽ phản hồi ngay trong 5 phút.' },
        { q: 'Có được kiểm tra hàng trước khi nhận không?', a: 'Hoàn toàn được — mở hộp kiểm tra ngoại quan, tem chống giả và chất lượng hoàn thiện trước khi thanh toán.' },
        { q: 'Chính sách đổi size và bảo hành như thế nào?', a: 'Đổi miễn phí trong 30 ngày và bảo hành chính hãng lên tới 12 tháng đối với dòng Limited Vault.' },
      ],
      dataEntities: ['products', 'categories', 'orders', 'reviews', 'leads'],
      estimatedCostUsd: estMap[tier],
    };
  }

  return {
    brandName: title,
    tagline: 'Chuẩn mực mới · Sắc nét & khác biệt',
    headline: `${title} — Nền tảng kiến tạo trải nghiệm thế hệ mới`,
    subheadline: prompt.trim(),
    siteType,
    paletteMood,
    primaryCta: 'Đặt lịch tư vấn',
    secondaryCta: 'Khám phá giải pháp',
    sections: ['Hero', 'Lợi thế nổi bật', 'Danh mục giải pháp', 'Bảng giá minh bạch', 'Đánh giá khách hàng', 'FAQ', 'Liên hệ'],
    valueProps: [
      { title: 'Tốc độ tải vượt trội', description: 'Tối ưu mã nguồn gọn nhẹ, hiển thị tức thì trên mọi thiết bị di động và máy tính.', metric: '< 1.0s LCP' },
      { title: 'Thiết kế chuẩn nhận diện', description: 'Hệ thống màu sắc, typography và layout kính mờ đồng bộ theo đúng thương hiệu.', metric: 'WCAG AA' },
      { title: 'Sẵn sàng mở rộng API', description: 'Kiến trúc API REST và schema SQL chuẩn hóa, dễ kết nối CRM/Thanh toán thực tế.', metric: '99.9% SLA' },
    ],
    services: [
      { id: 'srv-01', category: 'Chiến lược', name: 'Tư vấn & Kiến trúc Sản phẩm', description: 'Khảo sát mục tiêu kinh doanh, phân tích hành trình khách hàng và chuẩn hóa PRD.', priceMonthly: 490 },
      { id: 'srv-02', category: 'Thiết kế', name: 'UI/UX & Hệ thống Nhận diện', description: 'Thiết kế giao diện responsive, design token và prototype tương tác trực quan.', priceMonthly: 790 },
      { id: 'srv-03', category: 'Kỹ thuật', name: 'Phát triển Web Full-Stack', description: 'Xây dựng Frontend mượt 60fps, tích hợp API Backend, bảo mật và SEO kỹ thuật.', priceMonthly: 1290 },
      { id: 'srv-04', category: 'Tăng trưởng', name: 'Tối ưu Chuyển đổi & SEO', description: 'Cấu trúc JSON-LD, sitemap, kiểm thử A/B và báo cáo hiệu suất theo tuần.', priceMonthly: 590 },
    ],
    pricingTiers: [
      { name: 'Khởi đầu', priceMonthly: 29, priceYearly: 24, features: ['Trang giới thiệu chuẩn SEO', 'Responsive Desktop & Mobile', 'Form liên hệ tích hợp'], highlighted: false },
      { name: 'Chuyên nghiệp', priceMonthly: 79, priceYearly: 64, features: ['Đầy đủ danh mục & bộ lọc', 'Hệ thống Design System riêng', 'Kiểm thử Playwright tự động', 'Hỗ trợ kỹ thuật ưu tiên'], highlighted: true },
      { name: 'Doanh nghiệp', priceMonthly: 199, priceYearly: 164, features: ['Kiến trúc Backend & SQL riêng', 'Tư vấn bảo mật OWASP & Docker', 'Tối ưu tốc độ & CDN toàn cầu', 'SLA 99.9% chuyên biệt'], highlighted: false },
    ],
    faq: [
      { q: 'Thời gian triển khai một website hoàn chỉnh là bao lâu?', a: 'Phiên bản đầu tiên (v1.0) được đội ngũ 7 AI Agent hoàn thiện và kiểm thử qua 3 cổng duyệt chỉ trong vài phút.' },
      { q: 'Tôi có thể yêu cầu chỉnh sửa màu sắc hoặc nội dung sau khi duyệt không?', a: 'Hoàn toàn được! Hệ thống Surgical Revision sẽ chỉ gọi đúng phòng ban liên quan mà không làm mất phần đã duyệt.' },
      { q: 'Website có chạy tốt trên điện thoại và tối ưu SEO không?', a: 'Mọi bản build đều được Playwright kiểm thử tự động trên cả Desktop (1280px) và Mobile (390px), kèm sitemap.xml & robots.txt.' },
    ],
    dataEntities: ['services', 'pricing_tiers', 'testimonials', 'leads', 'newsletter_subscribers'],
    estimatedCostUsd: estMap[tier],
  };
}

export async function runProductBaAgent(params: {
  versionDir: string;
  title: string;
  prompt: string;
  config: DepartmentConfig;
  revisionNote?: string;
  uploadedAssets?: UploadedAssetMeta[];
}): Promise<{ prd: Prd; promptTokens: number; completionTokens: number; costUsd: number; usedModel: string; fallbackUsed: boolean; errorNote?: string; skillsChars: number }> {
  const { versionDir, title, prompt, config, revisionNote, uploadedAssets } = params;
  const skillMd = loadActiveSkillMarkdown('01-product-ba', config.tier, config.enabledSkillIds);
  const existingPath = path.join(versionDir, 'prd.json');
  const existing = fs.existsSync(existingPath) ? (JSON.parse(fs.readFileSync(existingPath, 'utf8')) as Prd) : null;

  const fallback = () => {
    const base = existing ? { ...existing } : buildDeterministicPrd(title, prompt, config.tier);
    if (revisionNote) {
      const lower = revisionNote.toLowerCase();
      if (/tối|dark|đêm/.test(lower)) base.paletteMood = 'midnight-dark';
      else if (/xanh lá|emerald|eco|spa/.test(lower)) base.paletteMood = 'emerald-eco';
      else if (/navy|xanh dương|blue|tech/.test(lower)) base.paletteMood = 'navy-tech';
      else if (/vàng|gold|luxury/.test(lower)) base.paletteMood = 'luxury-gold';
      base.subheadline = `${base.subheadline} · Cập nhật: ${revisionNote}`;
    }
    return JSON.stringify(base, null, 2);
  };

  const schemaHint = `{
  "brandName": "${title}",
  "tagline": "3-7 từ súc tích đúng ngành",
  "headline": "Tiêu đề hero giàu cảm xúc, riêng biệt cho ${title} (CẤM dùng câu sáo rỗng 'kiến tạo trải nghiệm khác biệt')",
  "subheadline": "1-2 câu mô tả lợi ích sắc bén bằng tiếng Việt tự nhiên",
  "siteType": "ecommerce | saas | portfolio | corporate | landing",
  "paletteMood": "luxury-gold | navy-tech | emerald-eco | editorial-warm | midnight-dark",
  "primaryCta": "2-4 từ",
  "secondaryCta": "2-4 từ",
  "sections": ["... 6-7 mục ..."],
  "valueProps": [ { "title": "...", "description": "...", "metric": "..." } x 3 ],
  "services": [ { "id": "item-01", "category": "Tên danh mục cụ thể", "name": "Tên sản phẩm/dịch vụ THẬT sát ngành", "description": "...", "priceMonthly": number } x 6 ],
  "pricingTiers": [ { "name": "...", "priceMonthly": number, "priceYearly": number, "features": ["..."], "highlighted": boolean } x 3 ],
  "faq": [ { "q": "...", "a": "..." } x 4 ],
  "dataEntities": ["..."],
  "estimatedCostUsd": number
}`;

  const uploadContext =
    uploadedAssets && uploadedAssets.length > 0
      ? `\n\nTài nguyên Sếp Thành đã tải lên (${uploadedAssets.length} tệp):\n${uploadedAssets
          .map((u) => `- ${u.path} (${u.kind}, ${Math.round(u.bytes / 1024)} KB)${u.textSnippet ? `\n  Trích đoạn: ${u.textSnippet.slice(0, 600)}` : ''}`)
          .join('\n')}`
      : '';

  const llm = await invokeDepartmentLlm(
    config,
    `Bạn là Principal Product Manager & BA tại TT GROUP AI Web Studio. Áp dụng đầy đủ các Skill đã cài:\n${skillMd.slice(0, 4200)}\n\nYêu cầu bắt buộc:\n- Chỉ trả về JSON hợp lệ đúng schema.\n- Toàn bộ tên sản phẩm, dịch vụ, câu hỏi FAQ, lợi thế phải 100% chuyên sâu, cụ thể, đúng lĩnh vực người dùng yêu cầu (tiếng Việt mượt mà, sang trọng).`,
    `Tên thương hiệu: ${title}\nYêu cầu của Sếp Thành: ${prompt.slice(0, 12000)}${uploadContext}${revisionNote ? `\nYêu cầu chỉnh sửa: ${revisionNote}` : ''}\n\nTrả JSON theo đúng mẫu:\n${schemaHint}`,
    fallback,
    { responseMimeType: 'application/json', forceMaxTokens: 4096 }
  );

  let prd: Prd;
  try {
    const match = llm.text.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : llm.text);
    prd = PrdSchema.parse(parsed);
  } catch {
    prd = PrdSchema.parse(JSON.parse(fallback()));
  }

  fs.mkdirSync(versionDir, { recursive: true });
  fs.writeFileSync(path.join(versionDir, 'prd.json'), JSON.stringify(prd, null, 2), 'utf8');

  return {
    prd,
    promptTokens: llm.promptTokens,
    completionTokens: llm.completionTokens,
    costUsd: llm.costUsd,
    usedModel: llm.usedModel,
    fallbackUsed: llm.fallbackUsed,
    errorNote: llm.errorNote,
    skillsChars: skillMd.length,
  };
}
