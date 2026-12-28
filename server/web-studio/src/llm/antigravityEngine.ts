import fs from 'node:fs';
import path from 'node:path';
import type { DesignSystem, Prd, UploadedAssetMeta } from '../types/schemas.js';

export type AntigravityModelId =
  | 'antigravity-pro'
  | 'antigravity-flash'
  | 'antigravity-banana'
  | 'antigravity-flash-lite';

function getLsConfig(): { address: string; csrf: string; projectId?: string } | null {
  const address = process.env.ANTIGRAVITY_LS_ADDRESS?.trim() || '';
  const csrf = process.env.ANTIGRAVITY_CSRF_TOKEN?.trim() || '';
  if (!address || !csrf) return null;
  const projectId = process.env.ANTIGRAVITY_PROJECT_ID?.trim() || undefined;
  return { address, csrf, projectId };
}

export function isAntigravityAvailable(): boolean {
  return getLsConfig() !== null;
}

function mapModelAlias(modelId: string): 'pro' | 'flash' | 'flash_lite' {
  const m = modelId.toLowerCase();
  if (m.includes('lite')) return 'flash_lite';
  if (m.includes('flash')) return 'flash';
  return 'pro';
}

async function callConversationService<T>(
  method: string,
  body: Record<string, unknown>,
  timeoutMs = 15000
): Promise<T> {
  const cfg = getLsConfig();
  if (!cfg) {
    throw new Error('Antigravity ConversationService chưa khả dụng trong tiến trình server.');
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`http://${cfg.address}/product.v1.ConversationService/${method}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Connect-Protocol-Version': '1',
        'x-antigravity-csrf-token': cfg.csrf,
      },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      const txt = (await res.text()).slice(0, 220);
      throw new Error(`ConversationService/${method} HTTP ${res.status}: ${txt}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

export async function testAntigravityConnection(): Promise<{
  ok: boolean;
  latencyMs: number;
  message: string;
  model: string;
}> {
  const start = Date.now();
  const cfg = getLsConfig();
  if (!cfg) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      model: 'antigravity-pro',
      message: 'Server hiện chưa chạy trong phiên Antigravity (thiếu ANTIGRAVITY_LS_ADDRESS / CSRF).',
    };
  }
  try {
    const resp = await callConversationService<{ conversations?: unknown[] }>('ListConversations', { pageSize: 1 }, 8000);
    const ms = Date.now() - start;
    const count = Array.isArray(resp.conversations) ? resp.conversations.length : 0;
    return {
      ok: true,
      latencyMs: ms,
      model: 'antigravity-pro',
      message: `Antigravity Master 7-in-1 kết nối thành công (${ms} ms · ${count} conv mẫu). Sẵn sàng gánh 7 phòng + Nano Banana.`,
    };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - start,
      model: 'antigravity-pro',
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

function buildMasterPrompt(params: {
  projectTitle: string;
  version: string;
  versionDir: string;
  prompt: string;
  prd: Prd;
  designSystem: DesignSystem;
  mode: 'full' | 'revise';
  revisionNote?: string;
  qaBugs?: string;
  uploadedAssets?: UploadedAssetMeta[];
  useNanoBananaImages: boolean;
}): string {
  const distHtml = path.join(params.versionDir, 'dist', 'index.html');
  const standaloneHtml = path.join(params.versionDir, 'src', 'standalone.html');
  const assetsDir = path.join(params.versionDir, 'dist', 'assets');
  const uploadedList = (params.uploadedAssets ?? [])
    .map((u) => `- ./${u.path} (${u.kind}, ${u.mimeType}, ${Math.round(u.bytes / 1024)} KB)`)
    .join('\n');

  const revisionSection =
    params.mode === 'revise' && params.revisionNote
      ? `\n## CHẾ ĐỘ SỬA ĐÚNG CHỖ (SURGICAL REVISION)\nHãy đọc tệp hiện có tại:\n- \`${distHtml}\`\nVà thực hiện chính xác yêu cầu sửa sau của Sếp Thành (KHÔNG làm hỏng các phần đang tốt):\n> ${params.revisionNote}\n`
      : '';

  const qaFixSection = params.qaBugs
    ? `\n## LỖI CẦN SỬA NGAY TỪ PLAYWRIGHT QA\nHãy sửa triệt để các lỗi sau rồi lưu lại \`${distHtml}\`:\n${params.qaBugs}\n`
    : '';

  const imageGuidance = params.useNanoBananaImages
    ? `\n## HÌNH ẢNH STUDIO (NANO BANANA / IMAGE-GENERATOR)\n- Nếu trang web cần ảnh sản phẩm / hero / nội thất / xe / đồ uống sắc nét và chưa có trong tệp tải lên, hãy dùng subagent \`image-generator\` (Nano Banana) tạo ảnh chất lượng cao, sau đó copy vào \`${assetsDir}\` và nhúng bằng đường dẫn tương đối \`./assets/<ten_file>.png\` (CẤM dùng URL ngoài chết/404).\n- Nếu có ảnh tải lên sẵn, ưu tiên dùng đúng ảnh tải lên trước.`
    : `\n## HÌNH ẢNH & ĐỒ HỌA\n- Dùng đúng tệp trong \`./assets/\` nếu có, hoặc vẽ minh họa SVG/Canvas cao cấp đồng bộ bảng màu, TUYỆT ĐỐI không dùng link ảnh ngoài lỗi 404.`;

  return `Bạn là **Antigravity Master 7-in-1** đại diện cho cả 7 phòng ban của **TT GROUP – AI WEB STUDIO** (Product & BA, UI/UX & Brand, Frontend & Web 3D, Backend & Database, DevOps & Security, Web QA & Automation, Content/SEO & Growth).

Hãy kích hoạt và vận dụng các skills phù hợp đã cài đặt:
- \`frontend-design\`, \`build-awwwards-quality-sites\`, \`no-ai-design-slop\`, \`animation-systems\`, \`ui-ux-pro-max\`

## DỰ ÁN CẦN THỰC HIỆN
- **Tên dự án:** ${params.projectTitle} (${params.version})
- **Thư mục xuất bản:** \`${params.versionDir}\`
- **Tệp đích bắt buộc:**
  1. \`${distHtml}\` (HTML đơn lẻ hoàn chỉnh, tự chạy, responsive Desktop + Mobile)
  2. \`${standaloneHtml}\` (bản sao giống hệt \`dist/index.html\`)
- **Yêu cầu gốc của Sếp Thành:**
${params.prompt}

## DỮ LIỆU PRD & DESIGN SYSTEM ĐÃ PHÂN TÍCH
- **Brand:** ${params.prd.brandName} · ${params.prd.tagline}
- **Headline:** ${params.prd.headline}
- **Mood & Màu sắc:** ${params.designSystem.mood} · ${JSON.stringify(params.designSystem.colors)}
- **Font:** ${params.designSystem.typography.headingFont} / ${params.designSystem.typography.bodyFont}
${uploadedList ? `\n## TỆP MEDIA ĐÃ TẢI LÊN\n${uploadedList}` : ''}
${imageGuidance}
${revisionSection}
${qaFixSection}

## TIÊU CHUẨN CHẤT LƯỢNG BẮT BUỘC (ZERO-ERROR)
1. **Không chồng lấn layout:** kiểm tra kỹ z-index, vị trí ảnh/chữ, header/tab không được đè lên nội dung chính trên cả Desktop (\`1440×900\`, \`1280×800\`, \`800×540\`) lẫn Mobile (\`390×844\`).
2. **Độ tương phản tuyệt đối:** KHÔNG để chữ trắng trên nền trắng (VD: nút tab active phải dùng chữ tối rõ ràng, nút tối dùng chữ sáng rõ ràng).
3. **Đúng 1 thẻ \`<h1>\`, không tràn ngang (\`scrollWidth <= clientWidth\`), 0 lỗi console JS, 0 request HTTP ≥ 400.**
4. **Đầy đủ tương tác thật:** tab chuyển mượt, slider/modal/filter/giỏ hàng hoạt động thật, giữ animation mượt bằng GPU transform.
5. **Chỉ sửa/ghi bên trong \`${params.versionDir}\`** (KHÔNG sửa bất kỳ file nào ngoài thư mục dự án này).
6. Khi hoàn tất, xác nhận \`${distHtml}\` tồn tại, dung lượng hợp lệ (> 2 KB) và kết thúc gọn.`;
}

export async function runAntigravityWebBuild(params: {
  projectId: string;
  projectTitle: string;
  version: string;
  versionDir: string;
  prompt: string;
  prd: Prd;
  designSystem: DesignSystem;
  modelId: string;
  mode: 'full' | 'revise';
  revisionNote?: string;
  qaBugs?: string;
  uploadedAssets?: UploadedAssetMeta[];
  useNanoBananaImages: boolean;
  onProgress?: (msg: string) => void;
}): Promise<{
  ok: boolean;
  conversationId?: string;
  usedModel: string;
  elapsedMs: number;
  generatedFiles: string[];
  errorNote?: string;
}> {
  const start = Date.now();
  const cfg = getLsConfig();
  if (!cfg) {
    return {
      ok: false,
      usedModel: params.modelId,
      elapsedMs: Date.now() - start,
      generatedFiles: [],
      errorNote: 'Antigravity ConversationService không khả dụng — fallback sang Gemini API.',
    };
  }

  const distDir = path.join(params.versionDir, 'dist');
  const distHtml = path.join(distDir, 'index.html');
  const srcDir = path.join(params.versionDir, 'src');
  fs.mkdirSync(path.join(distDir, 'assets'), { recursive: true });
  fs.mkdirSync(srcDir, { recursive: true });

  const prevMtime = fs.existsSync(distHtml) ? fs.statSync(distHtml).mtimeMs : 0;
  const alias = mapModelAlias(params.modelId);
  const usedModel = `antigravity-${alias}${params.useNanoBananaImages ? '+banana' : ''}`;

  try {
    params.onProgress?.(`Antigravity Master (${alias}) đang khởi tạo phiên thực thi 7-in-1...`);
    const created = await callConversationService<{ conversation?: { id?: string } }>(
      'CreateConversation',
      {
        ...(cfg.projectId ? { projectId: cfg.projectId } : {}),
        title: `[Web Studio] ${params.projectTitle} (${params.version})`,
        tags: ['web-studio-7in1', params.projectId],
        model: alias,
        prompt: [{ text: buildMasterPrompt(params) }],
      },
      25000
    );

    const conversationId = created.conversation?.id;
    if (!conversationId) {
      throw new Error('CreateConversation không trả về conversation.id');
    }

    params.onProgress?.(`Antigravity Master đang thiết kế & code (conv ${conversationId.slice(0, 8)})...`);

    const deadline = Date.now() + 240_000; // 4 minutes max
    let lastState = 'RUN_STATE_RUNNING';
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2500));
      const detail = await callConversationService<{
        conversation?: { state?: { runState?: string; summary?: string } };
      }>('GetConversation', { conversationId }, 12000);
      lastState = detail.conversation?.state?.runState || 'RUN_STATE_IDLE';
      if (lastState === 'RUN_STATE_IDLE') break;
    }

    if (lastState !== 'RUN_STATE_IDLE') {
      return {
        ok: false,
        conversationId,
        usedModel,
        elapsedMs: Date.now() - start,
        generatedFiles: [],
        errorNote: `Antigravity Master vượt quá timeout 4 phút (state=${lastState}).`,
      };
    }

    if (!fs.existsSync(distHtml)) {
      return {
        ok: false,
        conversationId,
        usedModel,
        elapsedMs: Date.now() - start,
        generatedFiles: [],
        errorNote: `Antigravity hoàn tất nhưng chưa tạo dist/index.html (conv ${conversationId.slice(0, 8)}).`,
      };
    }

    const stat = fs.statSync(distHtml);
    if (stat.size < 1000) {
      return {
        ok: false,
        conversationId,
        usedModel,
        elapsedMs: Date.now() - start,
        generatedFiles: [],
        errorNote: `dist/index.html quá nhỏ (${stat.size} bytes).`,
      };
    }

    // Mirror to src/standalone.html if missing or older
    const standalone = path.join(srcDir, 'standalone.html');
    if (!fs.existsSync(standalone) || fs.statSync(standalone).mtimeMs < stat.mtimeMs) {
      fs.copyFileSync(distHtml, standalone);
    }

    const assetsDir = path.join(distDir, 'assets');
    const assetFiles = fs.existsSync(assetsDir)
      ? fs.readdirSync(assetsDir).map((f) => `dist/assets/${f}`)
      : [];

    const unchangedNote =
      params.mode === 'revise' && prevMtime > 0 && stat.mtimeMs <= prevMtime
        ? ' (lưu ý: tệp chưa đổi mtime)'
        : '';

    return {
      ok: true,
      conversationId,
      usedModel,
      elapsedMs: Date.now() - start,
      generatedFiles: ['dist/index.html', 'src/standalone.html', ...assetFiles],
      errorNote: unchangedNote || undefined,
    };
  } catch (err) {
    return {
      ok: false,
      usedModel,
      elapsedMs: Date.now() - start,
      generatedFiles: [],
      errorNote: err instanceof Error ? err.message : String(err),
    };
  }
}
